from sqlalchemy.orm import Session
from sqlalchemy import desc, and_, or_
from datetime import datetime, timedelta
from typing import Any
from . import models, schemas
import re

# Mock AI English Grammar and Collocation Checker
def analyze_user_sentence(word: str, sentence: str) -> dict:
    sentence_lower = sentence.lower()
    word_lower = word.lower()
    
    # 1. Check if word is present
    if word_lower not in sentence_lower:
        # Check lemma or variants
        word_stem = word_lower[:-3] if word_lower.endswith('ing') else word_lower
        if word_stem not in sentence_lower:
            return {
                "corrected_sentence": sentence,
                "feedback_vi": f"⚠️ Vui lòng viết câu có chứa từ cần học: '{word}'.",
                "quality_score": 50
            }

    # 2. Check for common prepositions and collocations
    if word_lower == "adaptable":
        if "adaptable with" in sentence_lower:
            corrected = re.sub(r"\badaptable with\b", "adaptable to", sentence, flags=re.IGNORECASE)
            return {
                "corrected_sentence": corrected,
                "feedback_vi": "💡 Điểm ngữ pháp: Từ 'adaptable' thường đi với giới từ 'to', không đi với 'with'. Hãy dùng 'adaptable to'.",
                "quality_score": 75
            }
        elif "adaptable to" in sentence_lower:
            return {
                "corrected_sentence": sentence,
                "feedback_vi": "✅ Câu viết rất tốt! Đã sử dụng đúng cụm collocation 'adaptable to'.",
                "quality_score": 100
            }
            
    # Check for too short sentences
    word_count = len(sentence.split())
    if word_count < 4:
        return {
            "corrected_sentence": sentence,
            "feedback_vi": "📝 Câu của bạn hơi ngắn. Hãy cố gắng viết câu dài hơn để diễn đạt rõ ý nghĩa của từ nhé.",
            "quality_score": 65
        }
        
    # Default success case
    return {
        "corrected_sentence": sentence,
        "feedback_vi": f"🌟 AI Coach: Câu của bạn trông rất ổn! Đã dùng từ '{word}' một cách tự nhiên. Hãy tiếp tục phát huy nhé.",
        "quality_score": 90
    }

def get_daily_mission(db: Session, user_id: int = 1):
    # 1. Fetch user states
    states = db.query(models.UserWordState).filter(models.UserWordState.user_id == user_id).all()
    learning_word_ids = {s.word_id for s in states}
    
    # 2. Get 3 Deep Words (High priority, not started)
    deep_words = db.query(models.Word)\
        .filter(models.Word.cefr_level.in_(["B1", "B2"]))\
        .filter(~models.Word.id.in_(learning_word_ids))\
        .order_by(desc(models.Word.priority_score))\
        .limit(3).all()
        
    deep_word_ids = {w.id for w in deep_words}
    
    # 3. Get 12 Quick Words (Next high priority, not started, excluding deep words)
    quick_words = db.query(models.Word)\
        .filter(models.Word.cefr_level.in_(["B1", "B2"]))\
        .filter(~models.Word.id.in_(learning_word_ids))\
        .filter(~models.Word.id.in_(deep_word_ids))\
        .order_by(desc(models.Word.priority_score))\
        .limit(12).all()
        
    # 4. Get Review Words (next_review_at <= now)
    now = datetime.utcnow()
    review_states = db.query(models.UserWordState)\
        .filter(models.UserWordState.user_id == user_id)\
        .filter(models.UserWordState.next_review_at <= now)\
        .limit(15).all()
        
    review_word_ids = [s.word_id for s in review_states]
    review_words = db.query(models.Word).filter(models.Word.id.in_(review_word_ids)).all() if review_word_ids else []
    
    # Build statistics
    total_words = db.query(models.Word).count()
    mastered_count = db.query(models.UserWordState).filter(and_(models.UserWordState.user_id == user_id, models.UserWordState.status == "mastered")).count()
    learning_count = db.query(models.UserWordState).filter(and_(models.UserWordState.user_id == user_id, models.UserWordState.status == "learning")).count()
    reviewing_count = db.query(models.UserWordState).filter(and_(models.UserWordState.user_id == user_id, models.UserWordState.status == "reviewing")).count()
    
    stats = {
        "mastered": mastered_count,
        "learning": learning_count,
        "reviewing": reviewing_count,
        "total": total_words,
        "progress_percent": round((mastered_count / total_words) * 100, 2) if total_words > 0 else 0
    }
    
    return {
        "deep_words": deep_words,
        "quick_words": quick_words,
        "review_words": review_words,
        "stats": stats
    }

def create_user_sentence(db: Session, user_id: int, sentence_in: schemas.UserSentenceCreate):
    # Fetch word info
    word_obj = db.query(models.Word).filter(models.Word.id == sentence_in.word_id).first()
    word_str = word_obj.word if word_obj else "word"
    
    # Analyze sentence with AI coach
    ai_feedback = analyze_user_sentence(word_str, sentence_in.sentence)
    
    # Save sentence
    db_sentence = models.UserSentence(
        user_id=user_id,
        word_id=sentence_in.word_id,
        sentence=sentence_in.sentence,
        corrected_sentence=ai_feedback["corrected_sentence"],
        feedback_vi=ai_feedback["feedback_vi"],
        quality_score=ai_feedback["quality_score"]
    )
    db.add(db_sentence)
    
    # Update word status to 'learning'
    state = db.query(models.UserWordState).filter(
        and_(models.UserWordState.user_id == user_id, models.UserWordState.word_id == sentence_in.word_id)
    ).first()
    
    now = datetime.utcnow()
    if not state:
        state = models.UserWordState(
            user_id=user_id,
            word_id=sentence_in.word_id,
            status="learning",
            familiarity_score=1,
            last_seen_at=now,
            next_review_at=now + timedelta(days=1)
        )
        db.add(state)
    else:
        state.status = "learning"
        state.last_seen_at = now
        state.next_review_at = now + timedelta(days=1)
        state.correct_count += 1
        
    # If the sentence had an error (quality score < 80), log a mistake for the notebook!
    if ai_feedback["quality_score"] < 80:
        db_mistake = models.Mistake(
            user_id=user_id,
            skill="writing",
            mistake_type="collocation" if "collocation" in ai_feedback["feedback_vi"].lower() else "grammar",
            original_text=sentence_in.sentence,
            corrected_text=ai_feedback["corrected_sentence"],
            explanation_vi=ai_feedback["feedback_vi"],
            source_type="user_sentence",
            next_review_at=now + timedelta(days=1)
        )
        db.add(db_mistake)
        
    db.commit()
    db.refresh(db_sentence)
    return db_sentence

def update_word_review(db: Session, user_id: int, review_in: schemas.ReviewAnswer):
    state = db.query(models.UserWordState).filter(
        and_(models.UserWordState.user_id == user_id, models.UserWordState.word_id == review_in.word_id)
    ).first()
    
    now = datetime.utcnow()
    
    # Calculate next review date based on rating (SM-2 simplification)
    # Ratings: 'again', 'hard', 'good', 'easy'
    rating = review_in.rating.lower()
    
    if rating == 'again':
        days = 0 # study again today
        status = "learning"
        score_change = -1
    elif rating == 'hard':
        days = 1
        status = "reviewing"
        score_change = 0
    elif rating == 'good':
        days = 4
        status = "reviewing"
        score_change = 1
    else: # easy
        days = 14
        status = "mastered"
        score_change = 2
        
    next_review = now + timedelta(days=days)
    
    if not state:
        state = models.UserWordState(
            user_id=user_id,
            word_id=review_in.word_id,
            status=status,
            familiarity_score=max(0, 1 + score_change),
            last_seen_at=now,
            next_review_at=next_review,
            correct_count=1 if rating != 'again' else 0,
            wrong_count=1 if rating == 'again' else 0
        )
        db.add(state)
    else:
        state.status = status
        state.familiarity_score = max(0, state.familiarity_score + score_change)
        state.last_seen_at = now
        state.next_review_at = next_review
        if rating == 'again':
            state.wrong_count += 1
        else:
            state.correct_count += 1
            
    db.commit()
    db.refresh(state)
    return state

def get_mistakes(db: Session, user_id: int = 1):
    return db.query(models.Mistake).filter(models.Mistake.user_id == user_id).order_by(desc(models.Mistake.created_at)).all()

def create_mistake(db: Session, user_id: int, mistake_in: schemas.MistakeCreate):
    db_mistake = models.Mistake(
        user_id=user_id,
        skill=mistake_in.skill,
        mistake_type=mistake_in.mistake_type,
        original_text=mistake_in.original_text,
        corrected_text=mistake_in.corrected_text,
        explanation_vi=mistake_in.explanation_vi,
        next_review_at=datetime.utcnow() + timedelta(days=1)
    )
    db.add(db_mistake)
    db.commit()
    db.refresh(db_mistake)
    return db_mistake

def get_vstep_questions(db: Session, skill: str = None):
    query = db.query(models.VstepQuestion)
    if skill:
        query = query.filter(models.VstepQuestion.skill == skill.lower())
    return query.all()

def get_progress_overview(db: Session, user_id: int = 1):
    total_words = db.query(models.Word).count()
    mastered = db.query(models.UserWordState).filter(and_(models.UserWordState.user_id == user_id, models.UserWordState.status == "mastered")).count()
    learning = db.query(models.UserWordState).filter(and_(models.UserWordState.user_id == user_id, models.UserWordState.status == "learning")).count()
    reviewing = db.query(models.UserWordState).filter(and_(models.UserWordState.user_id == user_id, models.UserWordState.status == "reviewing")).count()
    
    mistakes_count = db.query(models.Mistake).filter(models.Mistake.user_id == user_id).count()
    
    # Calculate streak (mock value for MVP)
    streak = 7
    
    return {
        "words_mastered": mastered,
        "words_learning": learning,
        "words_reviewing": reviewing,
        "words_total": total_words,
        "grammar_progress_pct": 15.0,  # 15% placeholder
        "total_study_time_minutes": 120, # 120 mins placeholder
        "mistakes_count": mistakes_count,
        "streaks": streak
    }

def get_diagnostic_questions(db: Session):
    return db.query(models.VstepQuestion).filter(models.VstepQuestion.is_diagnostic == 1).all()

def evaluate_diagnostic(db: Session, user_id: int, submission: schemas.DiagnosticSubmission):
    answers = submission.answers
    diagnostic_qs = db.query(models.VstepQuestion).filter(models.VstepQuestion.is_diagnostic == 1).all()
    
    vocab_correct = 0
    grammar_correct = 0
    reading_correct = 0
    listening_correct = 0
    
    vocab_total = 0
    grammar_total = 0
    reading_total = 0
    listening_total = 0
    
    writing_text = ""
    speaking_text = ""
    
    for q in diagnostic_qs:
        ans_val = answers.get(str(q.id)) or ""
        if q.question_type == "vocabulary":
            vocab_total += 1
            if ans_val.strip().upper() == q.answer.strip().upper():
                vocab_correct += 1
        elif q.question_type == "grammar":
            grammar_total += 1
            if ans_val.strip().upper() == q.answer.strip().upper():
                grammar_correct += 1
        elif q.skill == "reading" and q.question_type != "vocabulary" and q.question_type != "grammar":
            reading_total += 1
            if ans_val.strip().upper() == q.answer.strip().upper():
                reading_correct += 1
        elif q.skill == "listening":
            listening_total += 1
            if ans_val.strip().upper() == q.answer.strip().upper():
                listening_correct += 1
        elif q.skill == "writing":
            writing_text = ans_val
        elif q.skill == "speaking":
            speaking_text = ans_val

    # Grade MCQs between 1.0 and 10.0
    vocab_score = round((vocab_correct / vocab_total) * 10, 1) if vocab_total > 0 else 4.0
    grammar_score = round((grammar_correct / grammar_total) * 10, 1) if grammar_total > 0 else 4.0
    
    # Heuristics for short tests
    reading_score = 7.0 if reading_correct == 2 else (5.0 if reading_correct == 1 else 3.0)
    listening_score = 7.0 if listening_correct == 2 else (5.0 if listening_correct == 1 else 3.0)
    
    # Grade Writing
    writing_words = len(writing_text.split())
    if writing_words > 120 and any(w in writing_text.lower() for w in ["however", "therefore", "benefit", "addition", "consequently"]):
        writing_score = 6.0 # B2
    elif writing_words > 80:
        writing_score = 4.5 # B1
    else:
        writing_score = 3.0 # A2
        
    # Grade Speaking
    speaking_words = len(speaking_text.split())
    if speaking_words > 60 and any(w in speaking_text.lower() for w in ["hometown", "perspective", "recommend", "because", "addition"]):
        speaking_score = 6.0
    elif speaking_words > 30:
        speaking_score = 4.5
    else:
        speaking_score = 3.0

    avg_score = (reading_score + listening_score + writing_score + speaking_score) / 4.0
    
    if avg_score >= 6.0:
        level = "B2"
    elif avg_score >= 5.0:
        level = "B1+"
    elif avg_score >= 4.0:
        level = "B1"
    else:
        level = "B1-"
        
    # Save/Update profile
    profile = db.query(models.UserSkillProfile).filter(models.UserSkillProfile.user_id == user_id).first()
    if not profile:
        profile = models.UserSkillProfile(
            user_id=user_id,
            reading_score=reading_score,
            listening_score=listening_score,
            writing_score=writing_score,
            speaking_score=speaking_score,
            vocab_score=vocab_score,
            grammar_score=grammar_score,
            estimated_level=level
        )
        db.add(profile)
    else:
        profile.reading_score = reading_score
        profile.listening_score = listening_score
        profile.writing_score = writing_score
        profile.speaking_score = speaking_score
        profile.vocab_score = vocab_score
        profile.grammar_score = grammar_score
        profile.estimated_level = level
        profile.updated_at = datetime.utcnow()
        
    test_result = models.MockTestResult(
        user_id=user_id,
        test_type="diagnostic",
        reading_score=reading_score,
        listening_score=listening_score,
        writing_score=writing_score,
        speaking_score=speaking_score,
        overall_score=round(avg_score, 1)
    )
    db.add(test_result)
    db.commit()
    db.refresh(profile)
    
    skills = [
        ("reading", reading_score),
        ("listening", listening_score),
        ("writing", writing_score),
        ("speaking", speaking_score)
    ]
    skills_sorted = sorted(skills, key=lambda x: x[1])
    weaknesses = [f"{s[0].capitalize()} (Điểm VSTEP: {s[1]})" for s in skills_sorted[:2]]
    
    weakest_skill = skills_sorted[0][0]
    if weakest_skill == "reading":
        next_action = "Luyện tập kỹ năng Đọc hiểu (Reading Passage 1) về chủ đề Environment."
    elif weakest_skill == "listening":
        next_action = "Luyện tập kỹ năng Nghe (Listening Part 1) về ga tàu điện ngầm."
    elif weakest_skill == "writing":
        next_action = "Luyện viết thư apologetic email (Writing Task 1) mẫu chuẩn B2."
    else:
        next_action = "Thực hành trả lời Speaking Part 2 tình huống sinh nhật tại nhà."
        
    return {
        "reading_score": reading_score,
        "listening_score": listening_score,
        "vocab_score": vocab_score,
        "grammar_score": grammar_score,
        "writing_score": writing_score,
        "speaking_score": speaking_score,
        "estimated_level": level,
        "weaknesses": weaknesses,
        "next_best_action": next_action
    }

def get_phrase_bank(db: Session):
    return db.query(models.PhraseBank).all()

def get_idea_bank(db: Session):
    return db.query(models.IdeaBank).all()

def get_user_skill_profile(db: Session, user_id: int = 1):
    profile = db.query(models.UserSkillProfile).filter(models.UserSkillProfile.user_id == user_id).first()
    if not profile:
        profile = models.UserSkillProfile(
            user_id=user_id,
            reading_score=4.0,
            listening_score=4.0,
            writing_score=4.0,
            speaking_score=4.5,
            vocab_score=4.0,
            grammar_score=4.0,
            estimated_level="B1-"
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
        
    skills = [
        ("reading", float(profile.reading_score)),
        ("listening", float(profile.listening_score)),
        ("writing", float(profile.writing_score)),
        ("speaking", float(profile.speaking_score))
    ]
    skills_sorted = sorted(skills, key=lambda x: x[1])
    weaknesses = [f"{s[0].capitalize()}" for s in skills_sorted[:2]]
    
    weakest_skill = skills_sorted[0][0]
    if weakest_skill == "reading":
        next_action = "Luyện kỹ năng Scanning và Vocabulary in context."
    elif weakest_skill == "listening":
        next_action = "Nghe chép chính tả (Dictation) bài Egypt."
    elif weakest_skill == "writing":
        next_action = "Tự viết essay Task 2 và kiểm tra lỗi lặp từ."
    else:
        next_action = "Luyện nói Speaking Part 2 phản xạ 1.5 phút."
        
    return {
        "profile": profile,
        "weaknesses": weaknesses,
        "next_best_action": next_action
    }

def evaluate_writing(db: Session, user_id: int, req: schemas.WritingEvaluationRequest):
    text = req.essay_text
    words = text.split()
    word_count = len(words)
    
    score_tr = 4.0
    score_cc = 4.0
    score_lr = 4.0
    score_gr = 4.0
    
    strong_points = []
    problems = []
    
    if req.task_type == "task1":
        if word_count >= 120:
            score_tr = 6.5
            strong_points.append("Độ dài bài viết đạt chuẩn Task 1 VSTEP (120+ từ).")
        elif word_count >= 90:
            score_tr = 5.0
            strong_points.append("Độ dài bài viết ở mức tương đối ổn.")
        else:
            score_tr = 3.5
            problems.append("Bài viết quá ngắn so với yêu cầu Task 1 (thiếu từ).")
    else:
        if word_count >= 250:
            score_tr = 6.5
            strong_points.append("Độ dài bài viết đạt chuẩn Task 2 VSTEP (250+ từ).")
        elif word_count >= 200:
            score_tr = 5.0
            strong_points.append("Độ dài tạm ổn nhưng nên bổ sung thêm ý phân tích.")
        else:
            score_tr = 3.5
            problems.append("Bài viết chưa đạt độ dài tối thiểu 250 từ cho bài luận.")

    linkers = ["however", "therefore", "moreover", "furthermore", "in addition", "consequently", "on the other hand", "to sum up", "for instance"]
    linker_count = sum(1 for l in linkers if l in text.lower())
    if linker_count >= 4:
        score_cc = 6.5
        strong_points.append("Sử dụng đa dạng các từ liên kết (linking words) để kết nối ý.")
    elif linker_count >= 2:
        score_cc = 5.0
    else:
        score_cc = 3.5
        problems.append("Bài viết thiếu từ liên kết, các câu rời rạc và thiếu tính liên kết logic.")
        
    b2_vocab = ["efficient", "adaptable", "substantial", "significant", "digital", "distraction", "sedentary", "replicate", "enhance", "promote"]
    b2_vocab_count = sum(1 for v in b2_vocab if v in text.lower())
    if b2_vocab_count >= 3:
        score_lr = 6.5
        strong_points.append("Sử dụng được một số từ vựng nâng cao cấp độ B2.")
    elif b2_vocab_count >= 1:
        score_lr = 5.0
    else:
        score_lr = 4.0
        problems.append("Từ vựng còn đơn giản ở mức A2/B1, lặp từ lặp ý nhiều.")

    spelling_errors = []
    text_lower = text.lower()
    if "importent" in text_lower:
        spelling_errors.append(("importent", "important", "Spelling", "Viết sai chính tả từ 'important'."))
    if "becouse" in text_lower:
        spelling_errors.append(("becouse", "because", "Spelling", "Viết sai chính tả từ 'because'."))
    if "adaptable with" in text_lower:
        spelling_errors.append(("adaptable with change", "adaptable to change", "Collocation", "Giới từ đi kèm 'adaptable' là 'to', không dùng 'with'."))
        
    if spelling_errors:
        score_gr = 4.5
        for orig, corr, err_type, exp in spelling_errors:
            db_mistake = models.Mistake(
                user_id=user_id,
                skill="writing",
                mistake_type=err_type.lower(),
                original_text=orig,
                corrected_text=corr,
                explanation_vi=exp,
                source_type="writing_submission"
            )
            db.add(db_mistake)
        problems.append(f"Phát hiện {len(spelling_errors)} lỗi chính tả/collocation đã lưu vào Sổ Tay Lỗi Sai.")
    else:
        score_gr = 6.0
        strong_points.append("Đảm bảo không mắc lỗi chính tả và kiểm soát tốt các thì cơ bản.")

    score_overall = round((score_tr + score_cc + score_lr + score_gr) / 4.0, 1)
    
    if score_overall >= 6.0:
        level = "B2"
    elif score_overall >= 5.0:
        level = "B1+"
    elif score_overall >= 4.0:
        level = "B1"
    else:
        level = "B1-"
        
    profile = db.query(models.UserSkillProfile).filter(models.UserSkillProfile.user_id == user_id).first()
    if profile:
        profile.writing_score = score_overall
        profile.updated_at = datetime.utcnow()
        
    test_result = models.MockTestResult(
        user_id=user_id,
        test_type="writing",
        writing_score=score_overall,
        overall_score=score_overall
    )
    db.add(test_result)
    db.commit()
    
    if req.task_type == "task2":
        upgrade = "Nâng cấp câu viết mẫu B2:\nB1: 'Technology is good. It helps students learn online.'\nB2: 'From my perspective, digital technology plays a vital role in modern education by enabling students to access online courses easily and study at their own pace.'"
    else:
        upgrade = "Nâng cấp câu viết mẫu B2:\nB1: 'I write this letter to say sorry because I lost your book.'\nB2: 'I am writing this email to sincerely apologize for losing the textbook you lent me last week. I will buy a new one for you.'"

    return {
        "estimated_level": level,
        "score_overall": score_overall,
        "score_task_response": score_tr,
        "score_coherence": score_cc,
        "score_vocabulary": score_lr,
        "score_grammar": score_gr,
        "strong_points": strong_points,
        "problems": problems,
        "upgrade_suggestion": upgrade
    }

def evaluate_speaking(db: Session, user_id: int, req: schemas.SpeakingEvaluationRequest):
    text = req.transcript
    words = text.split()
    word_count = len(words)
    duration = req.speaking_duration_seconds
    
    wpm = (word_count / duration) * 60 if duration > 0 else 0
    
    score_fc = 4.0
    score_lr = 4.0
    score_gr = 4.0
    score_pr = 5.0
    
    fillers = ["uhm", "uh", "err", "like", "hmmm", "ah"]
    filler_count = sum(text.lower().count(f) for f in fillers)
    
    if wpm >= 90 and filler_count <= 3:
        score_fc = 6.5
    elif wpm >= 60:
        score_fc = 5.0
    else:
        score_fc = 3.5
        
    b2_vocab = ["recommend", "hometown", "atmosphere", "convenient", "perspective", "drawback", "benefit", "adjust", "cozy"]
    vocab_count = sum(1 for v in b2_vocab if v in text.lower())
    if vocab_count >= 2:
        score_lr = 6.0
    else:
        score_lr = 4.5
        
    if "because" in text.lower() or "so" in text.lower() or "which" in text.lower():
        score_gr = 5.5
    else:
        score_gr = 4.0
        
    score_overall = round((score_fc + score_lr + score_gr + score_pr) / 4.0, 1)
    
    if score_overall >= 6.0:
        level = "B2"
    elif score_overall >= 5.0:
        level = "B1+"
    elif score_overall >= 4.0:
        level = "B1"
    else:
        level = "B1-"
        
    profile = db.query(models.UserSkillProfile).filter(models.UserSkillProfile.user_id == user_id).first()
    if profile:
        profile.speaking_score = score_overall
        profile.updated_at = datetime.utcnow()
        
    test_result = models.MockTestResult(
        user_id=user_id,
        test_type="speaking",
        speaking_score=score_overall,
        overall_score=score_overall
    )
    db.add(test_result)
    db.commit()

    fluency_details = f"Tốc độ phát âm trung bình đạt {int(wpm)} từ/phút (WPM). Bạn mắc lỗi đệm 'uhm/ah' khoảng {filler_count} lần. Tốc độ tương đối ổn, hãy cố gắng giảm số lần ngập ngừng."
    grammar_details = "Ngữ pháp ở mức ổn định, khuyến khích sử dụng thêm câu điều kiện hoặc mệnh đề quan hệ để tăng tính đa dạng."
    vocabulary_details = f"Đã sử dụng được {vocab_count} từ vựng B2 thích hợp. Nên ghép nối thêm các collocations để nâng chất lượng câu nói."

    sample = "Sample Answer:\n\n'Well, from my perspective, my hometown is Hanoi, which is a bustling capital city. What I appreciate most about Hanoi is the lively street food culture and friendly people. Therefore, I strongly recommend tourists to visit Hanoi at least once to experience its unique atmosphere.'"

    return {
        "estimated_level": level,
        "score_overall": score_overall,
        "score_fluency": score_fc,
        "score_vocabulary": score_lr,
        "score_grammar": score_gr,
        "score_pronunciation": score_pr,
        "fluency_details": fluency_details,
        "grammar_details": grammar_details,
        "vocabulary_details": vocabulary_details,
        "sample_answer": sample
    }

def get_mistake_quiz(db: Session, user_id: int = 1):
    mistakes_list = db.query(models.Mistake).filter(models.Mistake.user_id == user_id).limit(10).all()
    quiz_questions = []
    
    for idx, m in enumerate(mistakes_list, 1):
        if "with" in m.original_text.lower() and "to" in m.corrected_text.lower():
            q_text = "Hoàn thành câu sau bằng cách chọn collocation chính xác:\n\nEmployees need to be adaptable _______ change."
            options = ["with", "to", "for", "about"]
            correct = "to"
            explanation = "Collocation chính xác là 'adaptable to' (thích hợp, dễ thích nghi với điều gì)."
            q_type = "cloze"
        else:
            q_text = f"Sửa lại câu tiếng Anh bị viết sai sau đây cho đúng chuẩn ngữ pháp:\n\n👉 Error: \"{m.original_text}\""
            options = [m.original_text, m.corrected_text, m.original_text.lower(), m.corrected_text + " (incorrect)"]
            correct = m.corrected_text
            explanation = m.explanation_vi or "Hãy sửa lại câu cho đúng cấu trúc ngữ pháp và chính tả tiếng Anh."
            q_type = "correction"
            
        quiz_questions.append({
            "id": idx,
            "mistake_id": m.id,
            "type": q_type,
            "question": q_text,
            "options": options,
            "correct_answer": correct,
            "explanation": explanation
        })
        
    return quiz_questions

def get_today_plan(db: Session, user_id: int = 1):
    today = datetime.utcnow().date()
    plan = db.query(models.DailyPlan).filter(
        models.DailyPlan.user_id == user_id,
        models.DailyPlan.plan_date == today
    ).first()
    return plan

def start_today_plan(db: Session, user_id: int = 1, energy_mode: str = "15min"):
    today = datetime.utcnow().date()
    # Check if today's plan already exists
    plan = db.query(models.DailyPlan).filter(
        models.DailyPlan.user_id == user_id,
        models.DailyPlan.plan_date == today
    ).first()
    if plan:
        return plan

    # Create new DailyPlan
    plan = models.DailyPlan(
        user_id=user_id,
        plan_date=today,
        energy_mode=energy_mode,
        current_step=1,
        status="in_progress"
    )
    db.add(plan)
    db.flush()

    import json
    # 1. Warm-up Review: Fetch words to review
    now = datetime.utcnow()
    review_states = db.query(models.UserWordState)\
        .filter(models.UserWordState.user_id == user_id)\
        .filter(models.UserWordState.next_review_at <= now)\
        .limit(10).all()
    review_word_ids = [s.word_id for s in review_states]
    
    if len(review_word_ids) < 3:
        fill_states = db.query(models.UserWordState)\
            .filter(models.UserWordState.user_id == user_id)\
            .filter(~models.UserWordState.word_id.in_(review_word_ids))\
            .limit(5 - len(review_word_ids)).all()
        review_word_ids.extend([s.word_id for s in fill_states])
    
    if not review_word_ids:
        random_words = db.query(models.Word).filter(models.Word.cefr_level.in_(["B1", "B2"])).limit(5).all()
        review_word_ids = [w.id for w in random_words]

    review_words_list = db.query(models.Word).filter(models.Word.id.in_(review_word_ids)).all()
    review_words_payload = [{
        "id": w.id,
        "word": w.word,
        "pos": w.pos,
        "vietnamese_meaning": w.vietnamese_meaning,
        "ipa": w.ipa,
        "cefr_level": w.cefr_level
    } for w in review_words_list]

    # 2. Learn 3 Core Words
    states = db.query(models.UserWordState).filter(models.UserWordState.user_id == user_id).all()
    learning_word_ids = {s.word_id for s in states}
    
    core_words = db.query(models.Word)\
        .filter(models.Word.cefr_level.in_(["B1", "B2"]))\
        .filter(~models.Word.id.in_(learning_word_ids))\
        .order_by(desc(models.Word.priority_score))\
        .limit(3).all()
        
    if len(core_words) < 3:
        core_words = db.query(models.Word).order_by(desc(models.Word.priority_score)).limit(3).all()

    core_words_payload = []
    for w in core_words:
        collocations = [{
            "id": c.id,
            "phrase": c.phrase,
            "translation": c.translation,
            "example": c.example
        } for c in w.collocations]
        examples = [{
            "id": ex.id,
            "sentence_en": ex.sentence_en,
            "sentence_vi": ex.sentence_vi,
            "level": ex.level
        } for ex in w.examples]
        
        core_words_payload.append({
            "id": w.id,
            "word": w.word,
            "pos": w.pos,
            "vietnamese_meaning": w.vietnamese_meaning,
            "ipa": w.ipa,
            "cefr_level": w.cefr_level,
            "topic": w.topic,
            "priority_score": float(w.priority_score) if w.priority_score else None,
            "collocations": collocations,
            "examples": examples
        })

    # 3. Use the Words
    use_words_payload = [{
        "id": w["id"],
        "word": w["word"],
        "vietnamese_meaning": w["vietnamese_meaning"],
        "submitted_sentence": None,
        "feedback": None,
        "score": None,
        "status": "pending"
    } for w in core_words_payload]

    # 4. VSTEP Skill Sprint
    profile = db.query(models.UserSkillProfile).filter(models.UserSkillProfile.user_id == user_id).first()
    weakest_skill = "reading"
    if profile:
        skills = {
            "reading": float(profile.reading_score),
            "listening": float(profile.listening_score),
            "writing": float(profile.writing_score),
            "speaking": float(profile.speaking_score)
        }
        weakest_skill = min(skills, key=skills.get)
        
    question = db.query(models.VstepQuestion)\
        .filter(models.VstepQuestion.skill == weakest_skill)\
        .filter(models.VstepQuestion.is_diagnostic == 0)\
        .order_by(desc(models.VstepQuestion.id))\
        .first()
        
    if not question:
        question = db.query(models.VstepQuestion).first()

    question_payload = {}
    if question:
        question_payload = {
            "id": question.id,
            "skill": question.skill,
            "part": question.part,
            "question_type": question.question_type,
            "prompt": question.prompt,
            "options": question.options,
            "answer": question.answer,
            "explanation_vi": question.explanation_vi,
            "level": question.level,
            "user_answer": None,
            "is_correct": None,
            "feedback": None
        }

    # 5. Recap
    recap_payload = {
        "words_reviewed_count": len(review_words_payload),
        "words_learned_count": len(core_words_payload),
        "sentences_written_count": 0,
        "skill_sprint_score": None,
        "errors_logged": []
    }

    items = [
        models.DailyPlanItem(
            daily_plan_id=plan.id,
            step_order=1,
            item_type="review",
            title="Warm-up Review",
            payload_json=json.dumps(review_words_payload),
            status="current"
        ),
        models.DailyPlanItem(
            daily_plan_id=plan.id,
            step_order=2,
            item_type="learn",
            title="Learn 3 Core Words",
            payload_json=json.dumps(core_words_payload),
            status="locked"
        ),
        models.DailyPlanItem(
            daily_plan_id=plan.id,
            step_order=3,
            item_type="practice",
            title="Use the Words",
            payload_json=json.dumps(use_words_payload),
            status="locked"
        ),
        models.DailyPlanItem(
            daily_plan_id=plan.id,
            step_order=4,
            item_type="sprint",
            title="VSTEP Skill Sprint",
            payload_json=json.dumps(question_payload),
            status="locked"
        ),
        models.DailyPlanItem(
            daily_plan_id=plan.id,
            step_order=5,
            item_type="recap",
            title="Recap & Next Review",
            payload_json=json.dumps(recap_payload),
            status="locked"
        )
    ]
    db.add_all(items)
    db.commit()
    db.refresh(plan)
    return plan

def complete_plan_item(db: Session, step_order: int, payload_data: Any, user_id: int = 1):
    today = datetime.utcnow().date()
    plan = db.query(models.DailyPlan).filter(
        models.DailyPlan.user_id == user_id,
        models.DailyPlan.plan_date == today
    ).first()
    if not plan:
        return None
        
    item = db.query(models.DailyPlanItem).filter(
        models.DailyPlanItem.daily_plan_id == plan.id,
        models.DailyPlanItem.step_order == step_order
    ).first()
    if not item:
        return None
        
    import json
    item.status = "completed"
    item.completed_at = datetime.utcnow()
    item.payload_json = json.dumps(payload_data)
    
    # Unlock the next item
    next_item = db.query(models.DailyPlanItem).filter(
        models.DailyPlanItem.daily_plan_id == plan.id,
        models.DailyPlanItem.step_order == step_order + 1
    ).first()
    if next_item:
        next_item.status = "current"
        plan.current_step = step_order + 1
    else:
        plan.status = "completed"
        
    db.commit()
    db.refresh(plan)
    return plan

def finish_today_plan(db: Session, user_id: int = 1):
    today = datetime.utcnow().date()
    plan = db.query(models.DailyPlan).filter(
        models.DailyPlan.user_id == user_id,
        models.DailyPlan.plan_date == today
    ).first()
    if not plan:
        return None
        
    plan.status = "completed"
    for item in plan.items:
        if item.status != "completed":
            item.status = "completed"
            item.completed_at = datetime.utcnow()
            
    db.commit()
    db.refresh(plan)
    return plan

def revert_plan_step(db: Session, user_id: int = 1):
    today = datetime.utcnow().date()
    plan = db.query(models.DailyPlan).filter(
        models.DailyPlan.user_id == user_id,
        models.DailyPlan.plan_date == today
    ).first()
    if not plan or plan.current_step <= 1:
        return None
        
    current_step = plan.current_step
    
    # Set the current step item status back to pending
    current_item = db.query(models.DailyPlanItem).filter(
        models.DailyPlanItem.daily_plan_id == plan.id,
        models.DailyPlanItem.step_order == current_step
    ).first()
    if current_item:
        current_item.status = "pending"
        current_item.completed_at = None
        
    # Set the previous step item status to current
    prev_item = db.query(models.DailyPlanItem).filter(
        models.DailyPlanItem.daily_plan_id == plan.id,
        models.DailyPlanItem.step_order == current_step - 1
    ).first()
    if prev_item:
        prev_item.status = "current"
        prev_item.completed_at = None
        
    plan.current_step = current_step - 1
    plan.status = "pending"
    
    db.commit()
    db.refresh(plan)
    return plan

