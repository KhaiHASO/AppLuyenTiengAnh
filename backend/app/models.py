from sqlalchemy import Column, Integer, String, Float, Text, ForeignKey, DateTime, Numeric, Date
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base

class Word(Base):
    __tablename__ = "words"

    id = Column(Integer, primary_key=True, index=True)
    word = Column(String(255), nullable=False)
    lemma = Column(String(255))
    pos = Column(String(100))
    cefr_level = Column(String(50))
    frequency_zipf = Column(Numeric(5, 2))
    priority_score = Column(Numeric(5, 2))
    topic = Column(String(255))
    vietnamese_meaning = Column(Text)
    ipa = Column(String(255))
    source = Column(String(255))

    examples = relationship("WordExample", back_populates="word", cascade="all, delete-orphan")
    collocations = relationship("WordCollocation", back_populates="word", cascade="all, delete-orphan")

class WordExample(Base):
    __tablename__ = "word_examples"

    id = Column(Integer, primary_key=True, index=True)
    word_id = Column(Integer, ForeignKey("words.id", ondelete="CASCADE"))
    sentence_en = Column(Text, nullable=False)
    sentence_vi = Column(Text)
    level = Column(String(50))
    source = Column(String(255))
    is_verified = Column(Integer)

    word = relationship("Word", back_populates="examples")

class WordCollocation(Base):
    __tablename__ = "word_collocations"

    id = Column(Integer, primary_key=True, index=True)
    word_id = Column(Integer, ForeignKey("words.id", ondelete="CASCADE"))
    phrase = Column(String(500), nullable=False)
    translation = Column(Text)
    example = Column(Text)

    word = relationship("Word", back_populates="collocations")

class GrammarPoint(Base):
    __tablename__ = "grammar_points"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    cefr_level = Column(String(50))
    explanation_vi = Column(Text)
    example = Column(Text)

class VstepQuestion(Base):
    __tablename__ = "vstep_questions"

    id = Column(Integer, primary_key=True, index=True)
    skill = Column(String(50), nullable=False)
    part = Column(String(100))
    question_type = Column(String(100))
    prompt = Column(Text, nullable=False)
    options = Column(Text)  # JSON string
    answer = Column(Text)
    explanation_vi = Column(Text)
    level = Column(String(50))
    is_diagnostic = Column(Integer, default=0)

class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer)
    word_id = Column(Integer, ForeignKey("words.id", ondelete="CASCADE"))
    ease_factor = Column(Numeric(5, 2))
    interval_days = Column(Integer)
    next_review_at = Column(DateTime)
    correct_count = Column(Integer)
    wrong_count = Column(Integer)

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255))
    target_level = Column(String(50), default="B2")
    current_level = Column(String(50), default="B1")
    daily_goal_minutes = Column(Integer, default=45)
    created_at = Column(DateTime, default=datetime.utcnow)

class UserWordState(Base):
    __tablename__ = "user_word_state"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    word_id = Column(Integer, ForeignKey("words.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(50), default="new")  # new, learning, reviewing, mastered
    familiarity_score = Column(Integer, default=0)
    last_seen_at = Column(DateTime)
    next_review_at = Column(DateTime)
    wrong_count = Column(Integer, default=0)
    correct_count = Column(Integer, default=0)

class UserSentence(Base):
    __tablename__ = "user_sentences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer)
    word_id = Column(Integer, ForeignKey("words.id", ondelete="CASCADE"))
    sentence = Column(Text, nullable=False)
    corrected_sentence = Column(Text)
    feedback_vi = Column(Text)
    quality_score = Column(Integer)
    created_at = Column(DateTime, default=datetime.utcnow)

class Mistake(Base):
    __tablename__ = "mistakes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer)
    skill = Column(String(50))
    mistake_type = Column(String(100))  # grammar, spelling, collocation, vocabulary, sentence structure
    original_text = Column(Text)
    corrected_text = Column(Text)
    explanation_vi = Column(Text)
    source_type = Column(String(100))
    source_id = Column(Integer)
    review_count = Column(Integer, default=0)
    next_review_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)

class StudySession(Base):
    __tablename__ = "study_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer)
    session_type = Column(String(100))  # e.g., 5min, 15min, 30min, 60min
    started_at = Column(DateTime, default=datetime.utcnow)
    ended_at = Column(DateTime)
    duration_seconds = Column(Integer)
    completed_items = Column(Integer, default=0)
    mood = Column(String(50))
    difficulty_feedback = Column(Text)

class PhraseBank(Base):
    __tablename__ = "phrase_bank"

    id = Column(Integer, primary_key=True, index=True)
    phrase = Column(String(500), nullable=False)
    meaning_vi = Column(Text)
    function = Column(String(100))
    topic = Column(String(100))
    level = Column(String(50))
    example = Column(Text)

class IdeaBank(Base):
    __tablename__ = "idea_bank"

    id = Column(Integer, primary_key=True, index=True)
    topic = Column(String(100), nullable=False)
    question = Column(Text, nullable=False)
    ideas_en = Column(Text)
    ideas_vi = Column(Text)

class UserSkillProfile(Base):
    __tablename__ = "user_skill_profile"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False, unique=True)
    reading_score = Column(Numeric(4, 2), default=0.0)
    listening_score = Column(Numeric(4, 2), default=0.0)
    writing_score = Column(Numeric(4, 2), default=0.0)
    speaking_score = Column(Numeric(4, 2), default=0.0)
    vocab_score = Column(Numeric(4, 2), default=0.0)
    grammar_score = Column(Numeric(4, 2), default=0.0)
    estimated_level = Column(String(50), default="B1-")
    updated_at = Column(DateTime, default=datetime.utcnow)

class MockTestResult(Base):
    __tablename__ = "mock_test_results"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    test_type = Column(String(100))
    reading_score = Column(Numeric(4, 2))
    listening_score = Column(Numeric(4, 2))
    writing_score = Column(Numeric(4, 2))
    speaking_score = Column(Numeric(4, 2))
    overall_score = Column(Numeric(4, 2))
    created_at = Column(DateTime, default=datetime.utcnow)

class DailyPlan(Base):
    __tablename__ = "daily_plans"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=False)
    plan_date = Column(Date, nullable=False)
    energy_mode = Column(String(50), default="15min")
    current_step = Column(Integer, default=1)
    status = Column(String(50), default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)

    items = relationship("DailyPlanItem", back_populates="daily_plan", cascade="all, delete-orphan")

class DailyPlanItem(Base):
    __tablename__ = "daily_plan_items"

    id = Column(Integer, primary_key=True, index=True)
    daily_plan_id = Column(Integer, ForeignKey("daily_plans.id", ondelete="CASCADE"), nullable=False)
    step_order = Column(Integer, nullable=False)
    item_type = Column(String(100), nullable=False)
    title = Column(String(255), nullable=False)
    payload_json = Column(Text)
    status = Column(String(50), default="pending")
    completed_at = Column(DateTime)

    daily_plan = relationship("DailyPlan", back_populates="items")
