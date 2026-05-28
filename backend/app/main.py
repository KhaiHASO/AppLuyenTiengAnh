from fastapi import FastAPI, Depends, HTTPException, Query, Body
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional, Any
from .database import get_db, engine, Base
from . import crud, schemas, models

# Synchronize tables (creates new user tracking tables, doesn't modify existing tables)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="VSTEP B2 Buddy API",
    description="Backend services for VSTEP B2 Buddy English Learning App",
    version="1.0.0"
)

# Enable CORS for React Frontend (typically running on localhost:5173 or localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # allow all origins for local development simplicity
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Root route
@app.get("/")
def read_root():
    return {"message": "Welcome to VSTEP B2 Buddy API. PostgreSQL seed completed successfully."}

# 1. Daily Mission (Home/Dashboard)
@app.get("/api/words/today", response_model=schemas.DailyMissionResponse)
def get_daily_mission(db: Session = Depends(get_db)):
    # Defaulting user_id = 1
    return crud.get_daily_mission(db, user_id=1)

# 2. Word List / Search (Library)
@app.get("/api/words", response_model=List[schemas.WordCardSchema])
def list_words(
    q: Optional[str] = Query(None, description="Search query"),
    cefr: Optional[str] = Query(None, description="CEFR Level"),
    db: Session = Depends(get_db)
):
    query = db.query(models.Word)
    if cefr and cefr != "ALL":
        query = query.filter(models.Word.cefr_level == cefr)
    if q:
        query = query.filter(models.Word.word.ilike(f"%{q}%"))
    words = query.order_by(desc(models.Word.priority_score)).limit(60).all()
    return words

# 2b. Word Details (lookup)
@app.get("/api/words/{word_id}", response_model=schemas.WordResponseSchema)
def get_word_by_id(word_id: int, db: Session = Depends(get_db)):
    word = db.query(models.Word).filter(models.Word.id == word_id).first()
    if not word:
        raise HTTPException(status_code=404, detail="Word not found")
    return word

# 3. User Sentence Submission (Deep Word Study write own sentence)
@app.post("/api/user-sentences", response_model=schemas.UserSentenceResponse)
def submit_user_sentence(sentence_in: schemas.UserSentenceCreate, db: Session = Depends(get_db)):
    return crud.create_user_sentence(db, user_id=1, sentence_in=sentence_in)

# 4. Spaced Repetition Answer
@app.post("/api/reviews/answer")
def submit_review_answer(review_in: schemas.ReviewAnswer, db: Session = Depends(get_db)):
    crud.update_word_review(db, user_id=1, review_in=review_in)
    return {"status": "success", "message": "Review recorded successfully"}

# 5. Error Notebook (Get Mistakes list)
@app.get("/api/mistakes", response_model=List[schemas.MistakeResponse])
def get_mistakes_list(db: Session = Depends(get_db)):
    return crud.get_mistakes(db, user_id=1)

# 6. Add Custom Mistake to Notebook
@app.post("/api/mistakes", response_model=schemas.MistakeResponse)
def add_custom_mistake(mistake_in: schemas.MistakeCreate, db: Session = Depends(get_db)):
    return crud.create_mistake(db, user_id=1, mistake_in=mistake_in)

# 7. VSTEP Practice Questions
@app.get("/api/vstep/questions", response_model=List[schemas.VstepQuestionResponse])
def get_vstep_questions(
    skill: Optional[str] = Query(None, description="Filter questions by skill: reading, listening, writing, speaking"),
    db: Session = Depends(get_db)
):
    return crud.get_vstep_questions(db, skill=skill)

# 8. User Progress Overview
@app.get("/api/progress/overview", response_model=schemas.ProgressOverview)
def get_progress_overview(db: Session = Depends(get_db)):
    return crud.get_progress_overview(db, user_id=1)

# 9. VSTEP Diagnostic Questions
@app.get("/api/vstep/diagnostic", response_model=List[schemas.VstepQuestionResponse])
def get_diagnostic_questions(db: Session = Depends(get_db)):
    return crud.get_diagnostic_questions(db)

# 10. Submit Diagnostic Test
@app.post("/api/vstep/diagnostic/submit", response_model=schemas.DiagnosticResult)
def submit_diagnostic_test(submission: schemas.DiagnosticSubmission, db: Session = Depends(get_db)):
    return crud.evaluate_diagnostic(db, user_id=1, submission=submission)

# 11. B2 Skill Roadmap Progress
@app.get("/api/progress/roadmap")
def get_progress_roadmap(db: Session = Depends(get_db)):
    return crud.get_user_skill_profile(db, user_id=1)

# 12. Phrase Bank
@app.get("/api/vstep/phrases", response_model=List[schemas.PhraseBankResponse])
def get_phrase_bank(db: Session = Depends(get_db)):
    return crud.get_phrase_bank(db)

# 13. Idea Bank
@app.get("/api/vstep/ideas", response_model=List[schemas.IdeaBankResponse])
def get_idea_bank(db: Session = Depends(get_db)):
    return crud.get_idea_bank(db)

# 14. Writing Coach Evaluation
@app.post("/api/writing/evaluate", response_model=schemas.WritingEvaluationResponse)
def evaluate_writing(req: schemas.WritingEvaluationRequest, db: Session = Depends(get_db)):
    return crud.evaluate_writing(db, user_id=1, req=req)

# 15. Speaking Coach Evaluation
@app.post("/api/speaking/evaluate", response_model=schemas.SpeakingEvaluationResponse)
def evaluate_speaking(req: schemas.SpeakingEvaluationRequest, db: Session = Depends(get_db)):
    return crud.evaluate_speaking(db, user_id=1, req=req)

# 16. Mistake Quiz (Error Notebook Practice)
@app.get("/api/mistakes/quiz", response_model=List[schemas.MistakeQuizQuestion])
def get_mistake_quiz(db: Session = Depends(get_db)):
    return crud.get_mistake_quiz(db, user_id=1)

# 17. Get Today's Daily Plan
@app.get("/api/today/plan", response_model=Optional[schemas.DailyPlanSchema])
def get_today_plan(db: Session = Depends(get_db)):
    return crud.get_today_plan(db, user_id=1)

# 18. Start Today's Daily Plan
@app.post("/api/today/plan/start", response_model=schemas.DailyPlanSchema)
def start_today_plan(req: schemas.DailyPlanStartRequest, db: Session = Depends(get_db)):
    return crud.start_today_plan(db, user_id=1, energy_mode=req.energy_mode)

# 19. Complete a Plan Step
@app.post("/api/today/plan/items/{step_order}/complete", response_model=schemas.DailyPlanSchema)
def complete_plan_item(step_order: int, payload: Any = Body(...), db: Session = Depends(get_db)):
    plan = crud.complete_plan_item(db, step_order=step_order, payload_data=payload, user_id=1)
    if not plan:
        raise HTTPException(status_code=404, detail="Daily plan or item not found")
    return plan

# 20. Finish Today's Daily Plan
@app.post("/api/today/plan/finish", response_model=schemas.DailyPlanSchema)
def finish_today_plan(db: Session = Depends(get_db)):
    plan = crud.finish_today_plan(db, user_id=1)
    if not plan:
        raise HTTPException(status_code=404, detail="Daily plan not found")
    return plan

# 21. Revert/Go Back to a Plan Step
@app.post("/api/today/plan/back", response_model=schemas.DailyPlanSchema)
def revert_plan_step(db: Session = Depends(get_db)):
    plan = crud.revert_plan_step(db, user_id=1)
    if not plan:
        raise HTTPException(status_code=400, detail="Cannot go back (already at step 1 or plan not found)")
    return plan


