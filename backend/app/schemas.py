from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, date
from decimal import Decimal

# Base schemas
class WordCollocationSchema(BaseModel):
    id: int
    phrase: str
    translation: Optional[str] = None
    example: Optional[str] = None

    class Config:
        from_attributes = True

class WordExampleSchema(BaseModel):
    id: int
    sentence_en: str
    sentence_vi: Optional[str] = None
    level: Optional[str] = None
    source: Optional[str] = None
    is_verified: Optional[int] = None

    class Config:
        from_attributes = True

class WordResponseSchema(BaseModel):
    id: int
    word: str
    lemma: Optional[str] = None
    pos: Optional[str] = None
    cefr_level: Optional[str] = None
    frequency_zipf: Optional[float] = None
    priority_score: Optional[float] = None
    topic: Optional[str] = None
    vietnamese_meaning: Optional[str] = None
    ipa: Optional[str] = None
    source: Optional[str] = None
    collocations: List[WordCollocationSchema] = []
    examples: List[WordExampleSchema] = []

    class Config:
        from_attributes = True

class WordCardSchema(BaseModel):
    id: int
    word: str
    pos: Optional[str] = None
    vietnamese_meaning: Optional[str] = None
    ipa: Optional[str] = None
    cefr_level: Optional[str] = None
    topic: Optional[str] = None
    priority_score: Optional[float] = None

    class Config:
        from_attributes = True

class DailyMissionResponse(BaseModel):
    deep_words: List[WordResponseSchema]
    quick_words: List[WordCardSchema]
    review_words: List[WordCardSchema]
    stats: dict

class UserSentenceCreate(BaseModel):
    word_id: int
    sentence: str

class UserSentenceResponse(BaseModel):
    id: int
    word_id: int
    sentence: str
    corrected_sentence: Optional[str] = None
    feedback_vi: Optional[str] = None
    quality_score: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ReviewAnswer(BaseModel):
    word_id: int
    # ease button pressed: 'again' (1), 'hard' (2), 'good' (3), 'easy' (4)
    rating: str 

class MistakeCreate(BaseModel):
    skill: str
    mistake_type: str
    original_text: str
    corrected_text: str
    explanation_vi: Optional[str] = None

class MistakeResponse(BaseModel):
    id: int
    skill: str
    mistake_type: str
    original_text: str
    corrected_text: str
    explanation_vi: Optional[str] = None
    review_count: int
    created_at: datetime

    class Config:
        from_attributes = True

class VstepQuestionResponse(BaseModel):
    id: int
    skill: str
    part: Optional[str] = None
    question_type: Optional[str] = None
    prompt: str
    options: Optional[str] = None  # JSON string
    answer: Optional[str] = None
    explanation_vi: Optional[str] = None
    level: Optional[str] = None

    class Config:
        from_attributes = True

class ProgressOverview(BaseModel):
    words_mastered: int
    words_learning: int
    words_reviewing: int
    words_total: int
    grammar_progress_pct: float
    total_study_time_minutes: int
    mistakes_count: int
    streaks: int

class PhraseBankResponse(BaseModel):
    id: int
    phrase: str
    meaning_vi: Optional[str] = None
    function: Optional[str] = None
    topic: Optional[str] = None
    level: Optional[str] = None
    example: Optional[str] = None

    class Config:
        from_attributes = True

class IdeaBankResponse(BaseModel):
    id: int
    topic: str
    question: str
    ideas_en: Optional[str] = None
    ideas_vi: Optional[str] = None

    class Config:
        from_attributes = True

class UserSkillProfileResponse(BaseModel):
    id: int
    user_id: int
    reading_score: float
    listening_score: float
    writing_score: float
    speaking_score: float
    vocab_score: float
    grammar_score: float
    estimated_level: str
    updated_at: datetime

    class Config:
        from_attributes = True

class MockTestResultResponse(BaseModel):
    id: int
    user_id: int
    test_type: str
    reading_score: Optional[float] = None
    listening_score: Optional[float] = None
    writing_score: Optional[float] = None
    speaking_score: Optional[float] = None
    overall_score: float
    created_at: datetime

    class Config:
        from_attributes = True

class DiagnosticSubmission(BaseModel):
    # Dictionary mapping question_id (as string) to selected answer/written text
    answers: dict

class DiagnosticResult(BaseModel):
    reading_score: float
    listening_score: float
    vocab_score: float
    grammar_score: float
    writing_score: float
    speaking_score: float
    estimated_level: str
    weaknesses: List[str]
    next_best_action: str

class WritingEvaluationRequest(BaseModel):
    task_type: str # 'task1' or 'task2'
    prompt: str
    essay_text: str

class WritingEvaluationResponse(BaseModel):
    estimated_level: str
    score_overall: float
    score_task_response: float
    score_coherence: float
    score_vocabulary: float
    score_grammar: float
    strong_points: List[str]
    problems: List[str]
    upgrade_suggestion: str

class SpeakingEvaluationRequest(BaseModel):
    part: str # 'part1', 'part2', or 'part3'
    prompt: str
    transcript: str
    speaking_duration_seconds: int

class SpeakingEvaluationResponse(BaseModel):
    estimated_level: str
    score_overall: float
    score_fluency: float
    score_vocabulary: float
    score_grammar: float
    score_pronunciation: float
    fluency_details: str
    grammar_details: str
    vocabulary_details: str
    sample_answer: str

class MistakeQuizQuestion(BaseModel):
    id: int # sequential quiz index
    mistake_id: int
    type: str # 'cloze' or 'correction'
    question: str
    options: Optional[List[str]] = None
    correct_answer: str
    explanation: str

class DailyPlanItemSchema(BaseModel):
    id: int
    daily_plan_id: int
    step_order: int
    item_type: str
    title: str
    payload_json: Optional[str] = None
    status: str
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class DailyPlanSchema(BaseModel):
    id: int
    user_id: int
    plan_date: date
    energy_mode: str
    current_step: int
    status: str
    created_at: datetime
    items: List[DailyPlanItemSchema] = []

    class Config:
        from_attributes = True

class DailyPlanStartRequest(BaseModel):
    energy_mode: str = "15min"


