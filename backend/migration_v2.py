import psycopg2
from datetime import datetime

def run_migration():
    print("Running migration v2 to update PostgreSQL database...")
    try:
        conn = psycopg2.connect(
            host="localhost",
            port=5432,
            user="postgres",
            password="postgres",
            database="appluyende_local"
        )
        conn.autocommit = True
        cursor = conn.cursor()
        
        # 1. Alter vstep_questions
        print("  Altering vstep_questions table...")
        cursor.execute("ALTER TABLE vstep_questions ADD COLUMN IF NOT EXISTS is_diagnostic INT DEFAULT 0;")
        
        # Reset sequence to prevent duplicate key collision from manual SQL inserts
        cursor.execute("SELECT setval(pg_get_serial_sequence('vstep_questions', 'id'), coalesce(max(id), 1)) FROM vstep_questions;")
        
        # 2. Create phrase_bank table
        print("  Creating phrase_bank table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS phrase_bank (
            id SERIAL PRIMARY KEY,
            phrase VARCHAR(500) NOT NULL,
            meaning_vi TEXT,
            function VARCHAR(100),
            topic VARCHAR(100),
            level VARCHAR(50),
            example TEXT
        );
        """)
        
        # 3. Create idea_bank table
        print("  Creating idea_bank table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS idea_bank (
            id SERIAL PRIMARY KEY,
            topic VARCHAR(100) NOT NULL,
            question TEXT NOT NULL,
            ideas_en TEXT,
            ideas_vi TEXT
        );
        """)
        
        # 4. Create user_skill_profile table
        print("  Creating user_skill_profile table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS user_skill_profile (
            id SERIAL PRIMARY KEY,
            user_id INT NOT NULL UNIQUE,
            reading_score NUMERIC(4, 2) DEFAULT 0.0,
            listening_score NUMERIC(4, 2) DEFAULT 0.0,
            writing_score NUMERIC(4, 2) DEFAULT 0.0,
            speaking_score NUMERIC(4, 2) DEFAULT 0.0,
            vocab_score NUMERIC(4, 2) DEFAULT 0.0,
            grammar_score NUMERIC(4, 2) DEFAULT 0.0,
            estimated_level VARCHAR(50) DEFAULT 'B1-',
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        
        # 5. Create mock_test_results table
        print("  Creating mock_test_results table...")
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS mock_test_results (
            id SERIAL PRIMARY KEY,
            user_id INT NOT NULL,
            test_type VARCHAR(100),
            reading_score NUMERIC(4, 2),
            listening_score NUMERIC(4, 2),
            writing_score NUMERIC(4, 2),
            speaking_score NUMERIC(4, 2),
            overall_score NUMERIC(4, 2),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """)
        
        # 6. Seed default user_skill_profile for user_id = 1
        print("  Seeding default user_skill_profile...")
        cursor.execute("""
        INSERT INTO user_skill_profile (user_id, reading_score, listening_score, writing_score, speaking_score, vocab_score, grammar_score, estimated_level)
        VALUES (1, 4.0, 4.0, 4.0, 4.5, 4.0, 4.0, 'B1-')
        ON CONFLICT (user_id) DO NOTHING;
        """)
        
        # 7. Seed phrase_bank with B2 useful transitions
        print("  Seeding phrase_bank...")
        phrases = [
            ("From my perspective", "Theo góc nhìn của tôi", "opinion", "general", "B2", "From my perspective, studying online is highly convenient for busy people."),
            ("On the other hand", "Mặt khác", "contrast", "general", "B2", "On the other hand, traditional classes offer more human interaction."),
            ("One major benefit is that", "Một lợi ích lớn là", "advantages", "general", "B2", "One major benefit of technology is that it saves time."),
            ("A possible drawback is", "Một bất lợi có thể là", "disadvantages", "general", "B2", "A possible drawback of working from home is isolation."),
            ("To sum up", "Tóm lại", "conclusion", "general", "B2", "To sum up, both online and offline learning have distinct advantages."),
            ("In addition", "Ngoài ra", "adding", "general", "B2", "In addition, using public transport reduces carbon emissions."),
            ("This can lead to", "Điều này dẫn tới", "cause-effect", "general", "B2", "A sedentary lifestyle can lead to severe health issues.")
        ]
        cursor.execute("SELECT COUNT(*) FROM phrase_bank")
        if cursor.fetchone()[0] == 0:
            for p, m, f, t, l, ex in phrases:
                cursor.execute("""
                INSERT INTO phrase_bank (phrase, meaning_vi, function, topic, level, example)
                VALUES (%s, %s, %s, %s, %s, %s)
                """, (p, m, f, t, l, ex))
                
        # 8. Seed idea_bank with key topic ideas
        print("  Seeding idea_bank...")
        ideas = [
            ("technology", "Is technology good for students?", 
             "1. Allows instant access to educational materials.\n2. Provides flexible learning schedules.\n3. Can cause distractions (games, social networks).",
             "1. Cho phép truy cập tức thì vào tài liệu học tập.\n2. Cung cấp lịch trình học linh hoạt.\n3. Có thể gây xao nhãng (chơi game, mạng xã hội)."),
            ("environment", "How can individuals protect the environment?",
             "1. Reduce single-use plastic waste.\n2. Save electricity and water at home.\n3. Use public transport instead of personal cars.",
             "1. Giảm thiểu rác thải nhựa dùng một lần.\n2. Tiết kiệm điện nước tại nhà.\n3. Sử dụng phương tiện công cộng thay thế xe cá nhân."),
            ("education", "Should university education be free?",
             "1. Creates equal opportunities for poor students.\n2. High student debt delays economic independence.\n3. Can overload national tax resources.",
             "1. Tạo cơ hội bình đẳng cho sinh viên nghèo.\n2. Nợ học phí kéo dài sự độc lập kinh tế.\n3. Có thể gây quá tải nguồn lực thuế quốc gia.")
        ]
        cursor.execute("SELECT COUNT(*) FROM idea_bank")
        if cursor.fetchone()[0] == 0:
            for t, q, ie, iv in ideas:
                cursor.execute("""
                INSERT INTO idea_bank (topic, question, ideas_en, ideas_vi)
                VALUES (%s, %s, %s, %s)
                """, (t, q, ie, iv))
                
        # 9. Seed Diagnostic Test questions in vstep_questions
        # We need: 5 Vocab, 5 Grammar, 1 Reading passage (3 Qs), 1 Listening item (2 Qs), 1 Writing task, 1 Speaking task
        print("  Seeding Diagnostic Test questions...")
        
        # Check if diagnostic questions already exist
        cursor.execute("SELECT COUNT(*) FROM vstep_questions WHERE is_diagnostic = 1")
        if cursor.fetchone()[0] == 0:
            diagnostic_qs = [
                # Vocabulary (is_diagnostic = 1)
                ("reading", "Diagnostic Vocab Q1", "vocabulary", "Choose the word closest in meaning to the bold word:\n\nEmployees need to be **flexible** in order to adapt to the new schedule.", 
                 '["rigid", "adaptable", "stubborn", "indifferent"]', "B", "Từ 'flexible' đồng nghĩa với 'adaptable' (dễ thích nghi, linh hoạt).", "B2", 1),
                ("reading", "Diagnostic Vocab Q2", "vocabulary", "Fill in the blank:\n\nThe company will _______ a new policy next month.", 
                 '["implement", "complement", "supplement", "segment"]', "A", "Từ 'implement' (thi hành, áp dụng) phù hợp với ngữ cảnh 'a new policy'.", "B2", 1),
                ("reading", "Diagnostic Vocab Q3", "vocabulary", "Choose the correct collocation:\n\nShe is highly adaptable ______ changes in the industry.", 
                 '["with", "to", "for", "about"]', "B", "Collocation: 'adaptable to' (thích nghi với).", "B1", 1),
                ("reading", "Diagnostic Vocab Q4", "vocabulary", "Fill in the blank:\n\nHe worked hard to _______ his English speaking skills before the interview.", 
                 '["abandon", "efficient", "improve", "support"]', "C", "'Improve' (cải thiện) là lựa chọn hợp lý nhất cho 'speaking skills'.", "B1", 1),
                ("reading", "Diagnostic Vocab Q5", "vocabulary", "Fill in the blank:\n\nA very cold winter can lead to energy _______.", 
                 '["surplus", "abundance", "shortages", "excess"]', "C", "'Shortages' (sự thiếu hụt) phù hợp với bối cảnh năng lượng mùa đông lạnh.", "B2", 1),
                
                # Grammar (is_diagnostic = 1)
                ("reading", "Diagnostic Grammar Q1", "grammar", "Identify the correct structure:\n\n_______ the heavy rain, they decided to go hiking.", 
                 '["Although", "Despite of", "In spite", "Despite"]', "D", "'Despite' đứng trước Cụm danh từ. 'Although' đứng trước Mệnh đề. 'Despite of' và 'In spite' là sai ngữ pháp.", "B1", 1),
                ("reading", "Diagnostic Grammar Q2", "grammar", "Choose the correct verb form:\n\nIf she _______ harder, she would pass the exam.", 
                 '["studies", "studied", "will study", "had studied"]', "B", "Câu điều kiện loại 2 (giả định ở hiện tại): If + S + V-ed, S + would + V.", "B1", 1),
                ("reading", "Diagnostic Grammar Q3", "grammar", "Choose the correct option:\n\nI look forward to _______ from you soon.", 
                 '["hear", "hearing", "heard", "be heard"]', "B", "Cấu trúc: 'look forward to + V-ing' (trông đợi điều gì).", "B1", 1),
                ("reading", "Diagnostic Grammar Q4", "grammar", "Choose the correct option:\n\nThe project _______ by the team by next Friday.", 
                 '["will complete", "is completing", "will be completed", "has completed"]', "C", "Dạng bị động tương lai đơn: 'will be completed'.", "B2", 1),
                ("reading", "Diagnostic Grammar Q5", "grammar", "Choose the correct option:\n\nBy the time we arrived, the train _______.", 
                 '["left", "has left", "had left", "was leaving"]', "C", "Hành động xảy ra trước một hành động khác trong quá khứ dùng Thì Quá khứ Hoàn thành: 'had left'.", "B2", 1),
                 
                # Reading Passage (is_diagnostic = 1)
                ("reading", "Diagnostic Reading Passage", "main idea", 
                 "READ THE PASSAGE AND ANSWER THE QUESTIONS:\n\nArtificial Intelligence (AI) is rapidly altering the job market globally. Many repetitive and manual jobs are being automated, raising concerns about high unemployment rates. However, economists argue that AI also creates new fields of employment, such as data analysis, AI maintenance, and software engineering. Therefore, instead of fearing technological displacement, workers should focus on upgrading their digital skills and soft skills, which are harder for machines to replicate.\n\nQuestion: What is the primary purpose of the passage?",
                 '["To explain how software engineering works.", "To warn workers about global job losses.", "To discuss the dual impact of AI on jobs and recommend skill upgrading.", "To argue that robots are superior to humans."]', 
                 "C", "Đoạn văn phân tích cả hai mặt (mất việc cũ và tạo việc mới) và khuyên người học nâng cấp kỹ năng.", "B2", 1),
                ("reading", "Diagnostic Reading Passage", "detail", 
                 "According to the passage, what type of skills should workers focus on upgrading?",
                 '["Only programming languages.", "Digital skills and soft skills.", "Manual labor and typing.", "None, AI will do everything."]', 
                 "B", "Đoạn văn nêu rõ: 'workers should focus on upgrading their digital skills and soft skills'.", "B1", 1),
                 
                # Listening Item (is_diagnostic = 1)
                ("listening", "Diagnostic Listening Item", "detail", 
                 "[Listening Script: Good morning, everyone. Today's history lecture on Ancient Egypt will begin at 9:30 AM in Room 102. Please ensure you have read chapter 4 of your textbook before entering.]\n\nQuestion: What time will the lecture start?",
                 '["9:00 AM", "9:30 AM", "10:00 AM", "10:20 AM"]', "B", "Script nêu rõ: 'lecture on Ancient Egypt will begin at 9:30 AM'.", "B1", 1),
                ("listening", "Diagnostic Listening Item", "detail", 
                 "[Listening Script: Good morning, everyone. Today's history lecture on Ancient Egypt will begin at 9:30 AM in Room 102. Please ensure you have read chapter 4 of your textbook before entering.]\n\nQuestion: What are students expected to do before entering the lecture?",
                 '["Submit an essay.", "Read chapter 4 of their textbook.", "Form study groups.", "Register for Room 102."]', "B", "Script nêu rõ: 'Please ensure you have read chapter 4 of your textbook before entering'.", "B1", 1),
                 
                # Writing Prompt (is_diagnostic = 1)
                ("writing", "Diagnostic Writing Task 1", "email writing",
                 "DIAGNOSTIC WRITING:\n\nYou received a letter from your English friend, Peter, asking about your country's traditional festivals. Write an email (about 100-120 words) to Peter. Describe one traditional festival in your country, when it happens, and what activities people do.",
                 None, "Sample Answer:\n\nDear Peter,\n\nI was so happy to get your letter. I'd love to tell you about Tet, which is the most important traditional festival in Vietnam. It usually takes place in late January or early February, marking the arrival of spring.\n\nDuring Tet, people return home for family reunions. We clean and decorate our houses with peach blossoms or kumquat trees. We also cook traditional food like 'Chung cake'. Children look forward to receiving lucky money in red envelopes from their elders. It is a time of joy and new beginnings.\n\nI hope you can visit Vietnam during Tet someday!\n\nBest wishes,\n[Your Name]", 
                 "Tiêu chí chấm thi: Viết một bức thư mô tả lễ hội dài khoảng 120 từ, chia bố cục rõ ràng.", "B1", 1),
                 
                # Speaking Prompt (is_diagnostic = 1)
                ("speaking", "Diagnostic Speaking Part 1", "social interaction",
                 "DIAGNOSTIC SPEAKING:\n\nAnswer the following three questions about your hometown:\n1. Where is your hometown located?\n2. What do you like most about your hometown?\n3. Would you recommend tourists to visit your hometown? Why?",
                 None, "Sample Answer:\n1. My hometown is Hanoi, which is the capital city of Vietnam located in the north.\n2. What I like most is the rich history and delicious street food, especially Pho.\n3. Yes, I highly recommend tourists to visit because Hanoi is a perfect mix of ancient culture and modern lifestyle.", 
                 "Speaking Part 1: Trả lời ngắn gọn từ 2-3 câu cho mỗi câu hỏi một cách tự nhiên.", "B1", 1)
            ]
            for skill, part, q_type, prompt, options, answer, exp, level, is_diag in diagnostic_qs:
                cursor.execute("""
                INSERT INTO vstep_questions (skill, part, question_type, prompt, options, answer, explanation_vi, level, is_diagnostic)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """, (skill, part, q_type, prompt, options, answer, exp, level, is_diag))
                
        cursor.close()
        conn.close()
        print("Migration v2 complete.")
    except Exception as e:
        print(f"Error during migration v2: {e}")

if __name__ == "__main__":
    run_migration()
