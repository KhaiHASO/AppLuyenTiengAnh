import os
import csv
import json
import sqlite3
import re
import math

def clean_word(w):
    return w.strip().lower()

def clean_sentence_words(sentence):
    # Keep only alphanumeric characters and apostrophes for matching
    s = re.sub(r"[^\w\s']", " ", sentence.lower())
    return set(s.split())

def parse_anhviet_dict(filepath):
    print("Parsing anhviet109K.txt...")
    word_dict = {}
    
    current_word = None
    current_ipa = ""
    meanings = []
    examples = []
    
    def save_word(word, ipa, ms, exs):
        wl = clean_word(word)
        if not wl:
            return
        
        # Format meanings nicely
        formatted_meanings = []
        for m in ms:
            m = m.strip()
            if m:
                formatted_meanings.append(m)
                
        # Format examples nicely
        formatted_examples = []
        for en, vi in exs:
            en = en.strip()
            vi = vi.strip()
            if en:
                formatted_examples.append((en, vi))
                
        if wl in word_dict:
            word_dict[wl]["meanings"].extend(formatted_meanings)
            word_dict[wl]["examples"].extend(formatted_examples)
            if not word_dict[wl]["ipa"] and ipa:
                word_dict[wl]["ipa"] = ipa
        else:
            word_dict[wl] = {
                "word": word,
                "ipa": ipa,
                "meanings": formatted_meanings,
                "examples": formatted_examples
            }

    with open(filepath, "r", encoding="utf-8") as f:
        for line_num, line in enumerate(f, 1):
            if line_num % 100000 == 0:
                print(f"  Processed {line_num} lines...")
            line = line.strip()
            if not line:
                continue
            if line.startswith('@'):
                # Save previous word
                if current_word:
                    save_word(current_word, current_ipa, meanings, examples)
                
                # Parse new word and IPA
                content = line[1:].strip()
                if '/' in content:
                    parts = content.split('/', 1)
                    current_word = parts[0].strip()
                    current_ipa = '/' + parts[1].strip()
                    if not current_ipa.endswith('/'):
                        current_ipa += '/'
                else:
                    current_word = content
                    current_ipa = ""
                meanings = []
                examples = []
            elif line.startswith('-'):
                meanings.append(line[1:].strip())
            elif line.startswith('='):
                example_text = line[1:].strip()
                if '+' in example_text:
                    en, vi = example_text.split('+', 1)
                    examples.append((en, vi))
                else:
                    examples.append((example_text, ""))
            elif line.startswith('*'):
                meanings.append(f"({line[1:].strip()})")
                
        # Save last word
        if current_word:
            save_word(current_word, current_ipa, meanings, examples)
            
    print(f"Parsed {len(word_dict)} unique words from dictionary.")
    return word_dict

def init_db(db_path):
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Create tables
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS words (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        word TEXT NOT NULL,
        lemma TEXT,
        pos TEXT,
        cefr_level TEXT,
        frequency_zipf REAL,
        priority_score REAL,
        topic TEXT,
        vietnamese_meaning TEXT,
        ipa TEXT,
        source TEXT
    )
    """)
    
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS word_examples (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        word_id INTEGER,
        sentence_en TEXT NOT NULL,
        sentence_vi TEXT,
        level TEXT,
        source TEXT,
        is_verified INTEGER,
        FOREIGN KEY (word_id) REFERENCES words(id)
    )
    """)
    
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS word_collocations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        word_id INTEGER,
        phrase TEXT NOT NULL,
        translation TEXT,
        example TEXT,
        FOREIGN KEY (word_id) REFERENCES words(id)
    )
    """)
    
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS grammar_points (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        cefr_level TEXT,
        explanation_vi TEXT,
        example TEXT
    )
    """)
    
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS vstep_questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        skill TEXT NOT NULL,
        part TEXT,
        question_type TEXT,
        prompt TEXT NOT NULL,
        options TEXT,
        answer TEXT,
        explanation_vi TEXT,
        level TEXT
    )
    """)
    
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        word_id INTEGER,
        ease_factor REAL,
        interval_days INTEGER,
        next_review_at TEXT,
        correct_count INTEGER,
        wrong_count INTEGER,
        FOREIGN KEY (word_id) REFERENCES words(id)
    )
    """)
    
    conn.commit()
    return conn

# VSTEP Topics Keyword Mapping
VSTEP_TOPICS = {
    "work": ["work", "job", "company", "career", "salary", "employee", "business", "manager", "staff", "office", "meeting", "professional", "hire", "boss", "resume", "apply", "industry", "công việc", "làm việc", "công ty", "nghiệp", "nhân viên", "giám đốc", "văn phòng"],
    "education": ["school", "study", "learn", "teacher", "student", "university", "college", "exam", "test", "course", "class", "degree", "knowledge", "educate", "science", "trường", "học", "giáo viên", "học sinh", "thi", "kiểm tra", "lớp", "bằng", "kiến thức", "khoa học"],
    "technology": ["computer", "phone", "internet", "software", "hardware", "tech", "online", "digital", "network", "data", "system", "device", "mobile", "screen", "máy tính", "điện thoại", "công nghệ", "mạng", "dữ liệu", "hệ thống", "thiết bị", "màn hình"],
    "environment": ["nature", "environment", "pollution", "climate", "green", "earth", "planet", "animal", "plant", "forest", "energy", "waste", "recycle", "protect", "tự nhiên", "môi trường", "ô nhiễm", "khí hậu", "trái đất", "động vật", "thực vật", "rừng", "năng lượng", "rác", "bảo vệ"],
    "health": ["health", "doctor", "medicine", "hospital", "sick", "ill", "disease", "virus", "cure", "pain", "drug", "physical", "exercise", "body", "patient", "sức khỏe", "bác sĩ", "thuốc", "bệnh viện", "bệnh", "đau", "thể chất", "tập thể dục", "cơ thể", "bệnh nhân"],
    "personality": ["kind", "friendly", "angry", "happy", "sad", "brave", "honest", "lazy", "smart", "polite", "rude", "quiet", "loud", "calm", "active", "shy", "tính cách", "thân thiện", "tốt bụng", "giận", "vui", "buồn", "dũng cảm", "trung thực", "lười", "thông minh", "lịch sự", "yên tĩnh", "bình tĩnh", "năng động"]
}

def determine_topic(word, vi_meanings):
    word_lower = word.lower()
    vi_text = " ".join(vi_meanings).lower()
    
    matched_topics = []
    for topic, keywords in VSTEP_TOPICS.items():
        if word_lower in keywords:
            matched_topics.append(topic)
            continue
        
        for kw in keywords:
            if kw in vi_text:
                matched_topics.append(topic)
                break
                
    if matched_topics:
        return "/".join(matched_topics)
    return "general"

def translate_grammar_item(item, notes):
    item_l = item.lower()
    notes_l = notes.lower() if notes else ""
    
    # Simple mapping heuristics
    if "passive" in item_l or "passive" in notes_l:
        return "Thể bị động"
    elif "comparative" in item_l or "comparative" in notes_l:
        return "So sánh hơn"
    elif "superlative" in item_l or "superlative" in notes_l:
        return "So sánh nhất"
    elif "conditional" in item_l or "conditional" in notes_l or "if" in item_l:
        return "Câu điều kiện"
    elif "wish" in item_l or "wish" in notes_l:
        return "Câu ước"
    elif "relative clause" in item_l or "relative clause" in notes_l:
        return "Mệnh đề quan hệ"
    elif "present perfect" in item_l:
        return "Thì hiện tại hoàn thành"
    elif "past perfect" in item_l:
        return "Thì quá khứ hoàn thành"
    elif "present simple" in item_l:
        return "Thì hiện tại đơn"
    elif "past simple" in item_l:
        return "Thì quá khứ đơn"
    elif "present continuous" in item_l or "present progressive" in item_l:
        return "Thì hiện tại tiếp diễn"
    elif "past continuous" in item_l:
        return "Thì quá khứ tiếp diễn"
    elif "future simple" in item_l or "will" in item_l:
        return "Thì tương lai đơn"
    elif "modal" in item_l or "modal" in notes_l:
        return "Động từ khuyết thiếu"
    elif "reported speech" in item_l or "indirect speech" in item_l:
        return "Câu tường thuật gián tiếp"
    elif "gerund" in item_l or "gerund" in notes_l:
        return "Danh động từ (V-ing)"
    elif "infinitive" in item_l or "infinitive" in notes_l:
        return "Động từ nguyên thể (To V)"
    elif "question tag" in item_l or "tag question" in item_l:
        return "Câu hỏi đuôi"
    elif "conjunction" in item_l or "conjunction" in notes_l:
        return "Liên từ"
    elif "preposition" in item_l or "preposition" in notes_l:
        return "Giới từ"
    
    return "Cấu trúc ngữ pháp"

def insert_vstep_questions(conn):
    cursor = conn.cursor()
    
    questions = [
        # READING PASSAGE 1
        {
            "skill": "reading",
            "part": "Reading Passage 1",
            "question_type": "main idea",
            "prompt": "Climate change is posing significant challenges to agriculture in Vietnam, particularly in the Mekong Delta, which is often referred to as the country's rice bowl. Rising sea levels have led to increased soil salinity, making large areas of land unsuitable for traditional rice cultivation. To adapt, local farmers are increasingly turning to alternative crops, such as shrimp farming or salt-tolerant rice varieties. However, these adaptations require substantial financial investment and technical expertise, which many smallholder farmers lack. Government initiatives are underway to build dykes and irrigation channels, but experts warn that long-term sustainable solutions must also involve community-based water management and agricultural diversification.\n\nQuestion: What is the passage mainly about?",
            "options": json.dumps([
                "The history of rice cultivation in Vietnam.",
                "Adapting to climate change in Vietnamese agriculture.",
                "The role of the government in building dykes.",
                "The economic impact of shrimp farming."
            ]),
            "answer": "B",
            "explanation_vi": "Đoạn văn chủ yếu bàn về các thách thức của biến đổi khí hậu đối với nông nghiệp Việt Nam và các biện pháp thích ứng.",
            "level": "B2"
        },
        {
            "skill": "reading",
            "part": "Reading Passage 1",
            "question_type": "vocabulary",
            "prompt": "According to the passage, the word 'substantial' in paragraph 1 is closest in meaning to:",
            "options": json.dumps([
                "minor",
                "temporary",
                "significant",
                "superficial"
            ]),
            "answer": "C",
            "explanation_vi": "'Substantial' có nghĩa là lớn, đáng kể, đồng nghĩa với 'significant'.",
            "level": "B2"
        },
        {
            "skill": "reading",
            "part": "Reading Passage 1",
            "question_type": "detail",
            "prompt": "What challenge do smallholder farmers face when trying to adapt to rising soil salinity?",
            "options": json.dumps([
                "Lack of support from local communities.",
                "A shortage of land for shrimp farming.",
                "Insufficient money and technical knowledge.",
                "Opposition from the government."
            ]),
            "answer": "C",
            "explanation_vi": "Đoạn văn nêu rõ: 'these adaptations require substantial financial investment and technical expertise, which many smallholder farmers lack.'",
            "level": "B2"
        },
        
        # LISTENING PART 1
        {
            "skill": "listening",
            "part": "Listening Part 1",
            "question_type": "detail",
            "prompt": "[Audio transcript: Attention passengers, the 10:15 train to Hanoi has been delayed by 20 minutes due to unexpected track maintenance. It will now depart from Platform 3 instead of Platform 5. We apologize for the inconvenience.]\n\nQuestion: Why is the train delayed?",
            "options": json.dumps([
                "Due to bad weather conditions.",
                "Due to track maintenance.",
                "Due to technical problems with the engine.",
                "Due to a shortage of staff."
            ]),
            "answer": "B",
            "explanation_vi": "Thông báo nói rõ: 'delayed by 20 minutes due to unexpected track maintenance' (trì hoãn do bảo trì đường ray).",
            "level": "B1"
        },
        {
            "skill": "listening",
            "part": "Listening Part 1",
            "question_type": "detail",
            "prompt": "[Audio transcript: Attention passengers, the 10:15 train to Hanoi has been delayed by 20 minutes due to unexpected track maintenance. It will now depart from Platform 3 instead of Platform 5.]\n\nQuestion: Which platform will the train depart from?",
            "options": json.dumps([
                "Platform 5",
                "Platform 10",
                "Platform 3",
                "Platform 15"
            ]),
            "answer": "C",
            "explanation_vi": "Thông báo nói rõ: 'depart from Platform 3 instead of Platform 5'.",
            "level": "B1"
        },

        # WRITING TASK 1
        {
            "skill": "writing",
            "part": "Writing Task 1",
            "question_type": "email writing",
            "prompt": "You received an email from your English friend, Lucy. She wants to know about your plans for the summer vacation. Write an email (about 120 words) to reply to Lucy. In your email, you should:\n- Tell her where you are going\n- Explain who you are going with and why\n- Suggest that she joins you for part of the trip.",
            "options": None,
            "answer": "Dear Lucy,\n\nI was so glad to receive your email! I'd love to tell you about my summer vacation plans. This summer, I am planning to go to Da Nang, a beautiful coastal city in central Vietnam.\n\nI am going there with my family. We decided on this destination because the beaches are fantastic, and we all want to relax after a busy year of work and study. Moreover, the food there is delicious and very affordable.\n\nSince you are also free in July, why don't you join us for a few days? We could explore the ancient town of Hoi An together. It would be wonderful to catch up in person.\n\nLet me know if you can make it!\n\nBest wishes,\n[Your Name]",
            "explanation_vi": "Đề bài yêu cầu viết một bức thư phản hồi cho bạn bè về kế hoạch kỳ nghỉ hè, cần bao gồm đầy đủ 3 ý của đề bài và độ dài khoảng 120 từ.",
            "level": "B1"
        },
        
        # WRITING TASK 2
        {
            "skill": "writing",
            "part": "Writing Task 2",
            "question_type": "essay writing",
            "prompt": "Write an essay (about 250 words) on the following topic:\n\nSome people believe that online learning is more effective than traditional classroom learning. Others disagree. Discuss both views and give your opinion.",
            "options": None,
            "answer": "In recent years, the advancement of technology has transformed the field of education, giving rise to online learning as a popular alternative to traditional schooling. While online education offers unmatched convenience, I believe that traditional classroom learning remains more effective due to its interactive nature.\n\nOn the one hand, online learning provides students with flexibility. Learners can access lectures and materials from anywhere at any time, allowing them to balance their studies with personal or professional commitments. In addition, online education saves travel time and is often more cost-effective. Students can learn at their own pace, repeating difficult lessons until they fully understand the content.\n\nOn the other hand, traditional classroom learning offers crucial benefits that online platforms cannot replicate. First and foremost, physical classrooms facilitate direct interaction between teachers and students. This face-to-face feedback allows educators to clarify misunderstandings immediately. Furthermore, studying alongside peers fosters a collaborative environment, helping students develop essential social skills such as teamwork, communication, and empathy. The structured schedule of traditional schools also teaches discipline and prevents procrastination, which is a major challenge in self-guided online learning.\n\nIn conclusion, while online learning is highly beneficial for its flexibility and convenience, traditional classroom education provides a richer learning experience through human interaction and collaborative learning. In my opinion, a hybrid model that combines the strengths of both methods is the ideal solution for modern education.",
            "explanation_vi": "Bài luận yêu cầu thảo luận cả 2 mặt của vấn đề (học trực tuyến và học truyền thống) và đưa ra quan điểm cá nhân. Cần chia rõ cấu trúc mở bài, thân bài (2 đoạn tương ứng 2 quan điểm), và kết bài.",
            "level": "B2"
        },
        
        # SPEAKING PART 1
        {
            "skill": "speaking",
            "part": "Speaking Part 1",
            "question_type": "social interaction",
            "prompt": "Topic: Hobbies\n1. What do you like to do in your free time?\n2. Do you prefer indoor or outdoor activities? Why?\n3. How much time do you spend on your hobbies every week?",
            "options": None,
            "answer": "Suggested Answer:\n1. In my free time, I really enjoy reading English books and listening to pop music. It helps me relax and expand my vocabulary at the same time.\n2. I prefer outdoor activities, especially playing football with my friends. It keeps me healthy and allows me to enjoy fresh air and social interaction.\n3. I usually spend about 5 hours a week on my hobbies, mostly during weekends when I don't have classes.",
            "explanation_vi": "Speaking Part 1 gồm các câu hỏi tương tác xã hội đơn giản về đời sống cá nhân. Nên trả lời ngắn gọn, tự nhiên từ 2-3 câu cho mỗi câu hỏi.",
            "level": "B1"
        },

        # SPEAKING PART 2
        {
            "skill": "speaking",
            "part": "Speaking Part 2",
            "question_type": "solution discussion",
            "prompt": "Situation: A group of friends wants to celebrate a birthday party. There are three options: celebrating at a restaurant, holding a picnic at a park, or having a party at home. Discuss the advantages and disadvantages of each option and choose the best one.",
            "options": None,
            "answer": "Suggested Outline:\n- Option 1 (Restaurant): Convenient, professional service, but expensive and lacks privacy.\n- Option 2 (Picnic at Park): Fun, close to nature, spacious, but depends heavily on the weather and requires preparation.\n- Option 3 (At home): Cozy, private, cheap, but requires cleaning up afterwards and cooking.\n- Decision: Celebrating at home is the best because it is cozy, cost-effective, and provides a private space to talk and play games.",
            "explanation_vi": "Speaking Part 2 yêu cầu so sánh 3 lựa chọn và quyết định lựa chọn tốt nhất. Cần giải thích lý do chọn và lý do loại bỏ các phương án còn lại.",
            "level": "B2"
        }
    ]
    
    for q in questions:
        cursor.execute("""
        INSERT INTO vstep_questions (skill, part, question_type, prompt, options, answer, explanation_vi, level)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (q["skill"], q["part"], q["question_type"], q["prompt"], q["options"], q["answer"], q["explanation_vi"], q["level"]))
        
    conn.commit()
    print(f"Inserted {len(questions)} high-quality VSTEP mock questions.")

def main():
    db_path = "database/app_data.db"
    vocab_csv_path = "database/sources/cefrj-vocab.csv"
    grammar_csv_path = "database/sources/cefrj-grammar.csv"
    dict_txt_path = "database/sources/anhviet109K.txt"
    subtlex_json_path = "database/sources/subtlex-us.json"
    tatoeba_txt_path = "database/sources/vie.txt"
    
    # 1. Parse dictionary
    dict_map = parse_anhviet_dict(dict_txt_path)
    
    # 2. Parse SUBTLEX-US frequency
    print("Loading SUBTLEX-US word frequencies...")
    with open(subtlex_json_path, "r", encoding="utf-8") as f:
        subtlex_data = json.load(f)
        
    total_count = sum(item["count"] for item in subtlex_data)
    subtlex_map = {item["word"].lower(): item["count"] for item in subtlex_data}
    
    def get_zipf(word):
        count = subtlex_map.get(word.lower(), 0)
        if count == 0:
            return 1.5 # default fallback
        freq_per_million = (count / total_count) * 1000000
        zipf = math.log10(freq_per_million) + 3
        return round(zipf, 2)
        
    # 3. Parse Tatoeba sentences
    print("Loading Tatoeba sentence pairs...")
    sentence_pairs = []
    sentence_index = {}
    with open(tatoeba_txt_path, "r", encoding="utf-8") as f:
        for line in f:
            parts = line.strip().split("\t")
            if len(parts) >= 2:
                en = parts[0].strip()
                vi = parts[1].strip()
                sentence_pairs.append((en, vi))
                
                # Build word-to-sentence index for quick search
                words_in_sentence = clean_sentence_words(en)
                for w in words_in_sentence:
                    if w not in sentence_index:
                        sentence_index[w] = []
                    sentence_index[w].append((en, vi))
                    
    print(f"Loaded {len(sentence_pairs)} bilingual sentence pairs.")
    
    # 4. Initialize Database
    print(f"Initializing SQLite database at {db_path}...")
    conn = init_db(db_path)
    cursor = conn.cursor()
    
    # 5. Import CEFR-J Vocabulary words
    print("Importing CEFR-J Vocabulary list and merging with Dictionary and Frequency data...")
    inserted_words_count = 0
    skipped_words_count = 0
    
    # Track word ids
    word_to_id_map = {} # word_lower -> db_id
    
    with open(vocab_csv_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            headword = row["headword"]
            pos = row["pos"]
            level = row["CEFR"]
            
            # Split variants (e.g. a.m./A.M./am/AM -> a.m., A.M., am, AM)
            variants = [w.strip() for w in headword.split("/") if w.strip()]
            
            for word_variant in variants:
                wl = clean_word(word_variant)
                if not wl:
                    continue
                    
                # Skip duplicate variants if already inserted
                if wl in word_to_id_map:
                    continue
                
                # Retrieve meaning, IPA, and dictionary examples
                dict_entry = dict_map.get(wl)
                ipa = ""
                vi_meanings = []
                dict_examples = []
                
                if dict_entry:
                    ipa = dict_entry["ipa"]
                    vi_meanings = dict_entry["meanings"]
                    dict_examples = dict_entry["examples"]
                
                vietnamese_meaning = "; ".join(vi_meanings) if vi_meanings else ""
                
                # Calculate Zipf
                zipf = get_zipf(wl)
                
                # Determine topic
                topic = determine_topic(wl, vi_meanings)
                
                # Priority Score calculation: CEFR Level (50) + Zipf Frequency (35) + Topic Bonus (15)
                # Map CEFR level to score
                cefr_score_map = {
                    "A1": 10, "A2": 20, "B1": 45, "B2": 50, "C1": 15, "C2": 10
                }
                # Handle sub-levels like B1.1, B1.2 -> B1
                level_prefix = level[:2].upper()
                cefr_score = cefr_score_map.get(level_prefix, 10)
                
                freq_score = zipf * 5 # Zipf 1-7 -> Score 5-35
                
                topic_bonus = 15 if topic != "general" else 0
                
                priority_score = round(cefr_score + freq_score + topic_bonus, 2)
                if priority_score > 100:
                    priority_score = 100.0
                
                # Insert word
                cursor.execute("""
                INSERT INTO words (word, lemma, pos, cefr_level, frequency_zipf, priority_score, topic, vietnamese_meaning, ipa, source)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (word_variant, word_variant, pos, level, zipf, priority_score, topic, vietnamese_meaning, ipa, "CEFR-J + Wiktionary"))
                
                word_id = cursor.lastrowid
                word_to_id_map[wl] = word_id
                inserted_words_count += 1
                
                # --- Insert examples and collocations ---
                # A. Dictionary Collocations/Examples
                for dict_en, dict_vi in dict_examples:
                    # Clean and check
                    if dict_en:
                        if len(dict_en.split()) <= 4:
                            # collocation
                            cursor.execute("""
                            INSERT INTO word_collocations (word_id, phrase, translation, example)
                            VALUES (?, ?, ?, ?)
                            """, (word_id, dict_en, dict_vi, dict_en))
                        else:
                            # example sentence
                            cursor.execute("""
                            INSERT INTO word_examples (word_id, sentence_en, sentence_vi, level, source, is_verified)
                            VALUES (?, ?, ?, ?, ?, ?)
                            """, (word_id, dict_en, dict_vi, level, "Wiktionary", 1))
                            
                # B. Tatoeba Examples
                # Find matching sentences from Tatoeba index
                matching_tatoeba = sentence_index.get(wl, [])
                # Filter/Sort and take top 3
                # Take sentences with reasonable length (5 to 15 words) if possible
                sorted_sentences = sorted(
                    matching_tatoeba,
                    key=lambda x: abs(len(x[0].split()) - 9) # prefer sentences close to 9 words in length
                )
                
                added_tatoeba_count = 0
                for en_s, vi_s in sorted_sentences:
                    if added_tatoeba_count >= 3:
                        break
                    
                    # Sentence level heuristic based on length
                    word_count = len(en_s.split())
                    s_level = "A1/A2" if word_count < 8 else ("B1" if word_count <= 15 else "B2")
                    
                    cursor.execute("""
                    INSERT INTO word_examples (word_id, sentence_en, sentence_vi, level, source, is_verified)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """, (word_id, en_s, vi_s, s_level, "Tatoeba", 1))
                    added_tatoeba_count += 1

    conn.commit()
    print(f"Successfully imported {inserted_words_count} vocabulary entries and their matched examples/collocations.")
    
    # 6. Import Grammar Profile
    print("Importing CEFR-J Grammar points...")
    grammar_inserted = 0
    with open(grammar_csv_path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            title = row["Grammatical Item"]
            cefr_level = row["CEFR-J Level"] or row["FREQ*DISP"] or "A1"
            notes = row["Notes"]
            
            # Map explanation to Vietnamese
            explanation_vi = translate_grammar_item(title, notes)
            if notes:
                explanation_vi += f" ({notes})"
                
            example = row["Sentence Type"] # use Sentence Type or Shorthand Code as base example
            
            cursor.execute("""
            INSERT INTO grammar_points (title, cefr_level, explanation_vi, example)
            VALUES (?, ?, ?, ?)
            """, (title, cefr_level, explanation_vi, example))
            grammar_inserted += 1
            
    conn.commit()
    print(f"Successfully imported {grammar_inserted} grammar points.")
    
    # 7. Insert VSTEP mock questions
    insert_vstep_questions(conn)
    
    # Verify DB counts
    cursor.execute("SELECT COUNT(*) FROM words")
    total_words = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM word_examples")
    total_examples = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM word_collocations")
    total_collocations = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM grammar_points")
    total_grammar = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM vstep_questions")
    total_vstep = cursor.fetchone()[0]
    
    print("\n--- DATABASE SUMMARY ---")
    print(f"Total Words: {total_words}")
    print(f"Total Sentence Examples: {total_examples}")
    print(f"Total Word Collocations: {total_collocations}")
    print(f"Total Grammar Points: {total_grammar}")
    print(f"Total VSTEP Practice Questions: {total_vstep}")
    print("------------------------\n")
    
    conn.close()
    print("Build complete. Database file created successfully.")

if __name__ == "__main__":
    main()
