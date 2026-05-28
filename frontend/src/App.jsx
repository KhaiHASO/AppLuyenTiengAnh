import React, { useState, useEffect } from 'react';
import './App.css';

const API_BASE = 'http://localhost:8000';

function App() {
  const [currentTab, setCurrentTab] = useState('dashboard'); // dashboard, quick, review, mistakes, practice, diagnostic, roadmap, coach, phrase_bank
  const [selectedWord, setSelectedWord] = useState(null); // when learning a word deeply
  
  // Data States
  const [deepWords, setDeepWords] = useState([]);
  const [quickWords, setQuickWords] = useState([]);
  const [reviewWords, setReviewWords] = useState([]);
  const [dbStats, setDbStats] = useState({ mastered: 0, learning: 0, reviewing: 0, total: 7020, progress_percent: 0 });
  const [progressOverview, setProgressOverview] = useState({ words_mastered: 0, words_learning: 0, words_reviewing: 0, words_total: 7020, grammar_progress_pct: 15, total_study_time_minutes: 120, mistakes_count: 0, streaks: 7 });
  const [mistakes, setMistakes] = useState([]);
  const [vstepQuestions, setVstepQuestions] = useState([]);
  
  // V2 Additions
  const [roadmapData, setRoadmapData] = useState(null);
  const [phraseBank, setPhraseBank] = useState([]);
  const [ideaBank, setIdeaBank] = useState([]);
  const [diagnosticQs, setDiagnosticQs] = useState([]);
  const [mistakeQuiz, setMistakeQuiz] = useState([]);

  // Session / UI States
  const [energyMode, setEnergyMode] = useState('15min'); // 5min, 15min, 30min, 60min
  const [loading, setLoading] = useState(true);
  const [isFlipped, setIsFlipped] = useState(false);
  const [activeQuickIndex, setActiveQuickIndex] = useState(0);
  const [activeReviewIndex, setActiveReviewIndex] = useState(0);
  
  // Custom Sentence Study
  const [customSentence, setCustomSentence] = useState('');
  const [coachFeedback, setCoachFeedback] = useState(null);
  const [writingLoading, setWritingLoading] = useState(false);
  
  // Practice UI
  const [selectedSkill, setSelectedSkill] = useState('reading');
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);

  // Diagnostic Test UI States
  const [diagnosticAnswers, setDiagnosticAnswers] = useState({});
  const [diagnosticResult, setDiagnosticResult] = useState(null);
  const [diagnosticSubmitting, setDiagnosticSubmitting] = useState(false);

  // Coach Writing/Speaking UI States
  const [coachMode, setCoachMode] = useState('writing'); // writing, speaking
  const [writingType, setWritingType] = useState('task1'); // task1, task2
  const [writingPrompt, setWritingPrompt] = useState('Write an email to invite your friend to your birthday party next Sunday.');
  const [writingText, setWritingText] = useState('');
  const [writingEvalResult, setWritingEvalResult] = useState(null);
  const [writingEvalLoading, setWritingEvalLoading] = useState(false);

  const [speakingPart, setSpeakingPart] = useState('part1');
  const [speakingPrompt, setSpeakingPrompt] = useState('Do you enjoy learning English? Why?');
  const [speakingText, setSpeakingText] = useState('');
  const [speakingEvalResult, setSpeakingEvalResult] = useState(null);
  const [speakingEvalLoading, setSpeakingEvalLoading] = useState(false);
  const [speakingSeconds, setSpeakingSeconds] = useState(45);

  // Error Training Quiz States
  const [quizScore, setQuizScore] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Daily Plan Guided Flow States
  const [dailyPlan, setDailyPlan] = useState(null);
  const [isStudySessionActive, setIsStudySessionActive] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [vocabSearch, setVocabSearch] = useState('');
  const [vocabCefr, setVocabCefr] = useState('ALL');
  const [vocabList, setVocabList] = useState([]);

  // Session-specific step progress states
  const [learnWordIndex, setLearnWordIndex] = useState(0);
  const [practiceSentences, setPracticeSentences] = useState({ 0: '', 1: '', 2: '' });
  const [practiceFeedbacks, setPracticeFeedbacks] = useState({ 0: null, 1: null, 2: null });
  const [practiceLoading, setPracticeLoading] = useState({ 0: false, 1: false, 2: false });
  const [sprintAnswer, setSprintAnswer] = useState('');
  const [sprintFeedback, setSprintFeedback] = useState(null);
  const [sprintLoading, setSprintLoading] = useState(false);

  // Completed task checkboxes state
  const [checkedTasks, setCheckedTasks] = useState({
    deep: false,
    quick: false,
    review: false,
    sprint: false
  });

  const loadVocabList = async (searchVal = vocabSearch, cefrVal = vocabCefr) => {
    try {
      const res = await fetch(`${API_BASE}/api/words?q=${searchVal}&cefr=${cefrVal}`);
      if (res.ok) {
        const data = await res.json();
        setVocabList(data);
      }
    } catch (e) {
      console.error("Error loading vocab list:", e);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      // Fetch Daily Plan
      const resPlan = await fetch(`${API_BASE}/api/today/plan`);
      if (resPlan.ok) {
        const planData = await resPlan.json();
        setDailyPlan(planData);
      }
      
      // Fetch Daily Mission
      const resToday = await fetch(`${API_BASE}/api/words/today`);
      if (resToday.ok) {
        const data = await resToday.json();
        setDeepWords(data.deep_words);
        setQuickWords(data.quick_words);
        setReviewWords(data.review_words);
        setDbStats(data.stats);
      }
      
      // Fetch Progress Overview
      const resProgress = await fetch(`${API_BASE}/api/progress/overview`);
      if (resProgress.ok) {
        const data = await resProgress.json();
        setProgressOverview(data);
      }

      // Fetch Mistakes
      const resMistakes = await fetch(`${API_BASE}/api/mistakes`);
      if (resMistakes.ok) {
        const data = await resMistakes.json();
        setMistakes(data);
      }

      // Fetch VSTEP Questions
      const resQuestions = await fetch(`${API_BASE}/api/vstep/questions`);
      if (resQuestions.ok) {
        const data = await resQuestions.json();
        setVstepQuestions(data.filter(q => !q.is_diagnostic));
      }

      // V2 Loads
      const resRoadmap = await fetch(`${API_BASE}/api/progress/roadmap`);
      if (resRoadmap.ok) {
        const data = await resRoadmap.json();
        setRoadmapData(data);
      }

      const resPhrases = await fetch(`${API_BASE}/api/vstep/phrases`);
      if (resPhrases.ok) {
        const data = await resPhrases.json();
        setPhraseBank(data);
      }

      const resIdeas = await fetch(`${API_BASE}/api/vstep/ideas`);
      if (resIdeas.ok) {
        const data = await resIdeas.json();
        setIdeaBank(data);
      }

      const resDiag = await fetch(`${API_BASE}/api/vstep/diagnostic`);
      if (resDiag.ok) {
        const data = await resDiag.json();
        setDiagnosticQs(data);
      }

      const resQuiz = await fetch(`${API_BASE}/api/mistakes/quiz`);
      if (resQuiz.ok) {
        const data = await resQuiz.json();
        setMistakeQuiz(data);
      }
    } catch (error) {
      console.error("Error loading data from backend:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const startDailyPlan = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/today/plan/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ energy_mode: energyMode })
      });
      if (res.ok) {
        const planData = await res.json();
        setDailyPlan(planData);
        setIsStudySessionActive(true);
        setActiveQuickIndex(0);
        setActiveReviewIndex(0);
        setSelectedAnswer(null);
        setShowAnswer(false);
        setLearnWordIndex(0);
        setPracticeSentences({ 0: '', 1: '', 2: '' });
        setPracticeFeedbacks({ 0: null, 1: null, 2: null });
        setPracticeLoading({ 0: false, 1: false, 2: false });
        setSprintAnswer('');
        setSprintFeedback(null);
        setSprintLoading(false);
      }
    } catch (error) {
      console.error("Error starting daily plan:", error);
    } finally {
      setLoading(false);
    }
  };

  const completePlanStep = async (stepOrder, payload) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/today/plan/items/${stepOrder}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const planData = await res.json();
        setDailyPlan(planData);
        if (stepOrder === 5) {
          await finishDailyPlan();
        } else {
          setActiveQuickIndex(0);
          setActiveReviewIndex(0);
          setSelectedAnswer(null);
          setShowAnswer(false);
          setLearnWordIndex(0);
          setPracticeSentences({ 0: '', 1: '', 2: '' });
          setPracticeFeedbacks({ 0: null, 1: null, 2: null });
          setPracticeLoading({ 0: false, 1: false, 2: false });
          setSprintAnswer('');
          setSprintFeedback(null);
          setSprintLoading(false);
        }
      }
    } catch (error) {
      console.error("Error completing step:", error);
    } finally {
      setLoading(false);
    }
  };

  const revertPlanStep = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/today/plan/back`, {
        method: 'POST'
      });
      if (res.ok) {
        const planData = await res.json();
        setDailyPlan(planData);
        setActiveQuickIndex(0);
        setActiveReviewIndex(0);
        setSelectedAnswer(null);
        setShowAnswer(false);
        setLearnWordIndex(0);
        setPracticeSentences({ 0: '', 1: '', 2: '' });
        setPracticeFeedbacks({ 0: null, 1: null, 2: null });
        setPracticeLoading({ 0: false, 1: false, 2: false });
        setSprintAnswer('');
        setSprintFeedback(null);
        setSprintLoading(false);
      }
    } catch (error) {
      console.error("Error reverting plan step:", error);
    } finally {
      setLoading(false);
    }
  };


  const finishDailyPlan = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/today/plan/finish`, {
        method: 'POST'
      });
      if (res.ok) {
        const planData = await res.json();
        setDailyPlan(planData);
        setIsStudySessionActive(false);
        await loadData();
        alert("Chúc mừng! Bạn đã hoàn thành toàn bộ bài học hôm nay 🎉");
      }
    } catch (error) {
      console.error("Error finishing daily plan:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleWordSelect = async (wordId) => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/words/${wordId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedWord(data);
        setCoachFeedback(null);
        setCustomSentence('');
      }
    } catch (error) {
      console.error("Error fetching word details:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSentenceSubmit = async (e) => {
    e.preventDefault();
    if (!customSentence.trim() || !selectedWord) return;
    
    try {
      setWritingLoading(true);
      const res = await fetch(`${API_BASE}/api/user-sentences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          word_id: selectedWord.id,
          sentence: customSentence
        })
      });
      if (res.ok) {
        const data = await res.json();
        setCoachFeedback(data);
        loadData();
      }
    } catch (error) {
      console.error("Error submitting sentence:", error);
    } finally {
      setWritingLoading(false);
    }
  };

  const handleReviewScore = async (wordId, rating) => {
    try {
      const res = await fetch(`${API_BASE}/api/reviews/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word_id: wordId, rating: rating })
      });
      if (res.ok) {
        if (currentTab === 'quick') {
          if (activeQuickIndex < quickWords.length - 1) {
            setActiveQuickIndex(prev => prev + 1);
            setIsFlipped(false);
          } else {
            setCheckedTasks(prev => ({ ...prev, quick: true }));
            alert("Chúc mừng! Bạn đã hoàn thành chế độ học nhanh hôm nay 🎉");
            setCurrentTab('dashboard');
          }
        } else if (currentTab === 'review') {
          if (activeReviewIndex < reviewWords.length - 1) {
            setActiveReviewIndex(prev => prev + 1);
            setIsFlipped(false);
          } else {
            setCheckedTasks(prev => ({ ...prev, review: true }));
            alert("Tuyệt vời! Bạn đã hoàn thành toàn bộ bài ôn tập hôm nay 🌟");
            setCurrentTab('dashboard');
          }
        }
        loadData();
      }
    } catch (error) {
      console.error("Error submitting review rating:", error);
    }
  };

  const handleDiagnosticSubmit = async (e) => {
    e.preventDefault();
    try {
      setDiagnosticSubmitting(true);
      const res = await fetch(`${API_BASE}/api/vstep/diagnostic/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: diagnosticAnswers })
      });
      if (res.ok) {
        const data = await res.json();
        setDiagnosticResult(data);
        loadData();
      }
    } catch (error) {
      console.error("Error submitting diagnostic:", error);
    } finally {
      setDiagnosticSubmitting(false);
    }
  };

  const handleWritingEval = async (e) => {
    e.preventDefault();
    if (!writingText.trim()) return;
    try {
      setWritingEvalLoading(true);
      const res = await fetch(`${API_BASE}/api/writing/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task_type: writingType,
          prompt: writingPrompt,
          essay_text: writingText
        })
      });
      if (res.ok) {
        const data = await res.json();
        setWritingEvalResult(data);
        loadData();
      }
    } catch (error) {
      console.error("Error evaluating writing:", error);
    } finally {
      setWritingEvalLoading(false);
    }
  };

  const handleSpeakingEval = async (e) => {
    e.preventDefault();
    if (!speakingText.trim()) return;
    try {
      setSpeakingEvalLoading(true);
      const res = await fetch(`${API_BASE}/api/speaking/evaluate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          part: speakingPart,
          prompt: speakingPrompt,
          transcript: speakingText,
          speaking_duration_seconds: speakingSeconds
        })
      });
      if (res.ok) {
        const data = await res.json();
        setSpeakingEvalResult(data);
        loadData();
      }
    } catch (error) {
      console.error("Error evaluating speaking:", error);
    } finally {
      setSpeakingEvalLoading(false);
    }
  };

  const submitQuizAnswers = () => {
    let score = 0;
    mistakeQuiz.forEach(q => {
      if ((quizAnswers[q.id] || '').trim().toLowerCase() === q.correct_answer.trim().toLowerCase()) {
        score += 1;
      }
    });
    setQuizScore(score);
    setQuizSubmitted(true);
  };

  const renderStep1Review = (item) => {
    const reviewList = JSON.parse(item.payload_json || '[]');
    if (reviewList.length === 0) {
      return (
        <div className="glass-card step-container" style={{ padding: '2rem', textAlign: 'center' }}>
          <p>Không có từ nào cần ôn tập hôm nay!</p>
          <button className="btn-primary" onClick={() => completePlanStep(1, reviewList)}>Tiếp tục bước tiếp theo</button>
        </div>
      );
    }
    
    const currentWord = reviewList[activeReviewIndex];
    const isFinished = activeReviewIndex >= reviewList.length;

    if (isFinished) {
      return (
        <div className="glass-card step-container finished-step" style={{ padding: '2rem', textAlign: 'center' }}>
          <div className="success-icon" style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎉</div>
          <h3>Tuyệt vời! Bạn đã hoàn thành Warm-up Review.</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Đã ôn tập {reviewList.length} từ để khởi động trí nhớ.</p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button 
              style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}
              onClick={() => {
                setActiveReviewIndex(reviewList.length - 1);
                setIsFlipped(false);
              }}
            >
              ← Xem lại thẻ cuối
            </button>
            <button className="btn-primary" onClick={() => completePlanStep(1, reviewList)}>
              Tiếp tục: Học từ mới ➔
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="step-container" style={{ textAlign: 'center' }}>
        <h3>Bước 1/5: Warm-up Review</h3>
        <p style={{ color: 'var(--text-secondary)' }}>Lật thẻ và chọn mức độ nhớ để khởi động.</p>
        <div className="card-counter" style={{ fontSize: '0.9rem', color: 'var(--text-muted)', margin: '0.5rem 0 1rem 0' }}>Từ số {activeReviewIndex + 1} / {reviewList.length}</div>
        
        <div className={`glass-card flashcard-outer ${isFlipped ? 'flipped' : ''}`} onClick={() => setIsFlipped(!isFlipped)}>
          <div className="flashcard-inner">
            <div className="glass-card flashcard-front">
              <div className="flashcard-word">{currentWord.word}</div>
              <div style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>{currentWord.pos}</div>
              <div className="flashcard-tip">Nhấn để lật thẻ</div>
            </div>
            <div className="glass-card flashcard-back">
              <div className="flashcard-meaning">{currentWord.vietnamese_meaning}</div>
              <div className="flashcard-collo">Phát âm: {currentWord.ipa || '/.../'}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                CEFR: {currentWord.cefr_level || 'B2'}
              </div>
            </div>
          </div>
        </div>

        <div className="review-actions-container" onClick={(e) => e.stopPropagation()} style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
          <button className="review-btn again" onClick={() => { handleReviewScore(currentWord.id, 'again'); setIsFlipped(false); setActiveReviewIndex(prev => prev + 1); }}>Học lại</button>
          <button className="review-btn hard" onClick={() => { handleReviewScore(currentWord.id, 'hard'); setIsFlipped(false); setActiveReviewIndex(prev => prev + 1); }}>Khó</button>
          <button className="review-btn good" onClick={() => { handleReviewScore(currentWord.id, 'good'); setIsFlipped(false); setActiveReviewIndex(prev => prev + 1); }}>Nhớ tốt</button>
          <button className="review-btn easy" onClick={() => { handleReviewScore(currentWord.id, 'easy'); setIsFlipped(false); setActiveReviewIndex(prev => prev + 1); }}>Rất dễ</button>
        </div>
        {activeReviewIndex > 0 && (
          <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'center' }}>
            <button onClick={() => { setActiveReviewIndex(prev => prev - 1); setIsFlipped(false); }} style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
              ← Quay lại thẻ trước
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderStep2Learn = (item) => {
    const learnList = JSON.parse(item.payload_json || '[]');
    if (learnList.length === 0) {
      return (
        <div className="glass-card step-container" style={{ padding: '2rem', textAlign: 'center' }}>
          <p>Không có từ mới nào để học hôm nay!</p>
          <button className="btn-primary" onClick={() => completePlanStep(2, learnList)}>Tiếp tục bước tiếp theo</button>
        </div>
      );
    }

    const isFinished = learnWordIndex >= learnList.length;

    if (isFinished) {
      return (
        <div className="glass-card step-container finished-step" style={{ padding: '2rem', textAlign: 'center' }}>
          <div className="success-icon" style={{ fontSize: '3rem', marginBottom: '1rem' }}>📚</div>
          <h3>Hoàn thành xem 3 từ cốt lõi!</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Bạn đã nắm được phát âm, collocations và câu ví dụ chuẩn B2.</p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button 
              style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}
              onClick={() => {
                setLearnWordIndex(learnList.length - 1);
              }}
            >
              ← Xem lại từ cuối
            </button>
            <button className="btn-primary" onClick={() => completePlanStep(2, learnList)}>
              Tiếp tục: Viết câu tự luyện ➔
            </button>
          </div>
        </div>
      );
    }

    const currentWord = learnList[learnWordIndex];

    return (
      <div className="step-container learn-section-flow">
        <h3 style={{ textAlign: 'center' }}>Bước 2/5: Learn 3 Core Words</h3>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>Học kỹ phát âm, collocations và ví dụ của từ sau:</p>
        <div className="card-counter" style={{ textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Từ số {learnWordIndex + 1} / {learnList.length}</div>

        <div className="glass-card word-learning-card" style={{ padding: '1.75rem', textAlign: 'left', marginTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '2rem', margin: 0, color: 'var(--primary)' }}>{currentWord.word}</h2>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <span className="tag-cefr">{currentWord.cefr_level || 'B2'}</span>
              <span className="tag-pos">{currentWord.pos}</span>
            </div>
          </div>
          <p style={{ fontSize: '1rem', margin: '0.5rem 0 1.5rem 0', color: 'var(--text-secondary)' }}>
            Phát âm: <strong>{currentWord.ipa || '/.../'}</strong>
          </p>

          <div style={{ marginBottom: '1.25rem' }}>
            <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--accent)' }}>Nghĩa Tiếng Việt:</h4>
            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem 1rem', borderRadius: '8px', borderLeft: '3px solid var(--accent)' }}>
              {currentWord.vietnamese_meaning}
            </div>
          </div>

          {currentWord.collocations && currentWord.collocations.length > 0 && (
            <div style={{ marginBottom: '1.25rem' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--primary)' }}>Collocations gợi ý:</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {currentWord.collocations.map((col, idx) => (
                  <div key={idx} style={{ background: 'rgba(99, 102, 241, 0.04)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.9rem' }}>
                    <strong>{col.phrase}</strong>: {col.translation}
                  </div>
                ))}
              </div>
            </div>
          )}

          {currentWord.examples && currentWord.examples.length > 0 && (
            <div style={{ marginBottom: '1.25rem' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--success)' }}>Ví dụ thực hành:</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {currentWord.examples.map((ex, idx) => (
                  <div key={idx} style={{ background: 'rgba(16, 185, 129, 0.04)', padding: '0.75rem', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
                    <div style={{ color: 'var(--text-primary)', fontWeight: '500' }}>"{ex.sentence_en}"</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>{ex.sentence_vi}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2rem' }}>
            {learnWordIndex > 0 ? (
              <button onClick={() => setLearnWordIndex(prev => prev - 1)} style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
                ← Từ trước đó
              </button>
            ) : <div />}
            <button className="btn-primary" onClick={() => setLearnWordIndex(prev => prev + 1)}>
              {learnWordIndex === learnList.length - 1 ? 'Xem xong' : 'Từ tiếp theo ➔'}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderStep3Use = (item) => {
    const practiceList = JSON.parse(item.payload_json || '[]');
    
    const handlePracticeSubmit = async (idx, wordId, wordStr) => {
      const sentence = practiceSentences[idx] || '';
      if (!sentence.trim()) return;

      try {
        setPracticeLoading(prev => ({ ...prev, [idx]: true }));
        const res = await fetch(`${API_BASE}/api/user-sentences`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ word_id: wordId, sentence: sentence })
        });
        if (res.ok) {
          const data = await res.json();
          setPracticeFeedbacks(prev => ({ ...prev, [idx]: data }));
          
          practiceList[idx].submitted_sentence = sentence;
          practiceList[idx].feedback = data.feedback_vi;
          practiceList[idx].score = data.quality_score;
          practiceList[idx].status = "completed";
          
          item.payload_json = JSON.stringify(practiceList);
        }
      } catch (error) {
        console.error("Error submitting practice sentence:", error);
      } finally {
        setPracticeLoading(prev => ({ ...prev, [idx]: false }));
      }
    };

    const allDone = practiceList.every((w, idx) => practiceFeedbacks[idx] || w.status === 'completed');

    return (
      <div className="step-container" style={{ width: '100%' }}>
        <h3 style={{ textAlign: 'center' }}>Bước 3/5: Use the Words</h3>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>Tự đặt câu với mỗi từ. AI Coach sẽ chấm điểm và gợi ý sửa lỗi ngay lập tức.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem', width: '100%' }}>
          {practiceList.map((wordObj, idx) => {
            const feedback = practiceFeedbacks[idx] || (wordObj.submitted_sentence ? {
              corrected_sentence: wordObj.submitted_sentence,
              feedback_vi: wordObj.feedback,
              quality_score: wordObj.score
            } : null);
            const isSubmitting = practiceLoading[idx];

            return (
              <div key={idx} className="glass-card" style={{ padding: '1.25rem', textAlign: 'left', width: '100%', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <h4 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--primary)' }}>Từ {idx + 1}: {wordObj.word}</h4>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>({wordObj.vietnamese_meaning})</span>
                </div>

                {!feedback ? (
                  <div>
                    <textarea
                      placeholder={`Viết một câu tiếng Anh hoàn chỉnh chứa từ "${wordObj.word}"...`}
                      value={practiceSentences[idx] || ''}
                      onChange={(e) => setPracticeSentences(prev => ({ ...prev, [idx]: e.target.value }))}
                      style={{ width: '100%', padding: '0.75rem', background: '#0f172a', border: '1px solid var(--border-card)', borderRadius: '8px', color: 'white', minHeight: '60px', marginBottom: '0.75rem', resize: 'vertical', boxSizing: 'border-box' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button 
                        className="btn-primary" 
                        onClick={() => handlePracticeSubmit(idx, wordObj.id, wordObj.word)}
                        disabled={isSubmitting || !(practiceSentences[idx] || '').trim()}
                      >
                        {isSubmitting ? 'Đang phân tích...' : 'Nộp bài (AI Coach)'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ fontStyle: 'italic', background: 'rgba(255,255,255,0.02)', padding: '0.5rem 0.75rem', borderRadius: '6px', fontSize: '0.95rem' }}>
                      Câu của bạn: "{wordObj.submitted_sentence || practiceSentences[idx]}"
                    </div>
                    <div className="feedback-result" style={{ background: 'rgba(99, 102, 241, 0.04)', padding: '0.75rem 1rem', borderRadius: '8px', borderLeft: '4px solid var(--primary)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '600', marginBottom: '0.5rem' }}>
                        <span>Điểm số ngữ pháp:</span>
                        <span style={{ color: feedback.quality_score >= 80 ? 'var(--success)' : 'var(--warning)' }}>{feedback.quality_score}/100</span>
                      </div>
                      <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', lineHeight: '1.5' }}>{feedback.feedback_vi}</p>
                      {feedback.corrected_sentence && feedback.corrected_sentence !== (wordObj.submitted_sentence || practiceSentences[idx]) && (
                        <div style={{ fontSize: '0.9rem', color: 'var(--success)' }}>
                          <strong>Câu đề xuất:</strong> "{feedback.corrected_sentence}"
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {allDone && (
          <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'center' }}>
            <button className="btn-primary btn-large" onClick={() => completePlanStep(3, practiceList)}>
              Tiếp tục: VSTEP Skill Sprint ➔
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderStep4Sprint = (item) => {
    const question = JSON.parse(item.payload_json || '{}');
    if (!question || !question.id) {
      return (
        <div className="glass-card step-container" style={{ padding: '2rem', textAlign: 'center' }}>
          <p>Không có câu hỏi VSTEP Skill Sprint nào hôm nay!</p>
          <button className="btn-primary" onClick={() => completePlanStep(4, question)}>Tiếp tục bước tiếp theo</button>
        </div>
      );
    }

    const optionsList = question.options ? JSON.parse(question.options) : [];
    const hasAnswered = sprintFeedback !== null || question.user_answer !== null;

    const handleSprintSubmit = async (e) => {
      e.preventDefault();
      if (!sprintAnswer.trim()) return;

      const isCorrect = sprintAnswer.trim().toLowerCase() === question.answer.trim().toLowerCase();
      
      question.user_answer = sprintAnswer;
      question.is_correct = isCorrect;
      question.feedback = isCorrect ? "🌟 Chính xác! Bạn trả lời rất tốt." : `❌ Chưa chính xác. Đáp án đúng là: ${question.answer}`;
      
      setSprintFeedback({
        isCorrect,
        userAnswer: sprintAnswer,
        explanation: question.explanation_vi
      });

      item.payload_json = JSON.stringify(question);
    };

    const handleAIEvaluation = async (taskType, promptText, answerText) => {
      try {
        setSprintLoading(true);
        const res = await fetch(`${API_BASE}/api/writing/evaluate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            task_type: taskType,
            prompt: promptText,
            essay_text: answerText
          })
        });
        if (res.ok) {
          const evalRes = await res.json();
          
          question.user_answer = answerText;
          question.is_correct = evalRes.score_overall >= 6.0;
          question.feedback = `Cấp độ: ${evalRes.estimated_level} (${evalRes.score_overall}/10). ${evalRes.upgrade_suggestion}`;
          
          setSprintFeedback({
            isCorrect: evalRes.score_overall >= 6.0,
            userAnswer: answerText,
            explanation: evalRes.upgrade_suggestion,
            detailedEval: evalRes
          });

          item.payload_json = JSON.stringify(question);
        }
      } catch (error) {
        console.error("Error evaluating VSTEP writing sprint:", error);
      } finally {
        setSprintLoading(false);
      }
    };

    return (
      <div className="step-container" style={{ textAlign: 'left', width: '100%', boxSizing: 'border-box' }}>
        <h3>Bước 4/5: VSTEP Skill Sprint</h3>
        <p style={{ color: 'var(--text-secondary)' }}>Thực hành một câu hỏi mẫu cấp tốc dựa trên điểm yếu của bạn ({question.skill?.toUpperCase()}).</p>

        <div className="glass-card" style={{ padding: '1.5rem', marginTop: '1.5rem', width: '100%', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span className="tag-cefr" style={{ background: 'var(--primary-glow)', color: 'var(--primary)', textTransform: 'uppercase' }}>{question.skill} Sprint</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Phần: {question.part || 'Tổng quát'}</span>
          </div>

          <div className="question-prompt" style={{ fontSize: '1.05rem', fontWeight: '500', marginBottom: '1.5rem', whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
            {question.prompt}
          </div>

          {!hasAnswered ? (
            <div>
              {optionsList.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                  {optionsList.map((opt, idx) => (
                    <label key={idx} className="glass-card option-label" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem 1rem', cursor: 'pointer', transition: 'all 0.2s', border: sprintAnswer === opt ? '1.5px solid var(--primary)' : '1px solid var(--border-card)', background: sprintAnswer === opt ? 'var(--primary-glow)' : 'transparent', boxSizing: 'border-box' }}>
                      <input 
                        type="radio" 
                        name="sprint-opt" 
                        value={opt} 
                        checked={sprintAnswer === opt} 
                        onChange={(e) => setSprintAnswer(e.target.value)} 
                        style={{ display: 'none' }}
                      />
                      <span className="option-index" style={{ width: '24px', height: '24px', borderRadius: '50%', background: sprintAnswer === opt ? 'var(--primary)' : 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: '600' }}>
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </label>
                  ))}
                  
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                    <button className="btn-primary" onClick={handleSprintSubmit} disabled={!sprintAnswer}>
                      Nộp bài
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <textarea
                    placeholder="Viết đoạn văn ngắn hoặc câu trả lời tiếng Anh tại đây..."
                    value={sprintAnswer}
                    onChange={(e) => setSprintAnswer(e.target.value)}
                    style={{ width: '100%', minHeight: '120px', padding: '0.75rem', background: '#0f172a', color: 'white', border: '1px solid var(--border-card)', borderRadius: '8px', marginBottom: '1rem', resize: 'vertical', boxSizing: 'border-box' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button 
                      className="btn-primary" 
                      onClick={() => handleAIEvaluation(question.skill === 'writing' ? 'task1' : 'part1', question.prompt, sprintAnswer)}
                      disabled={sprintLoading || !sprintAnswer.trim()}
                    >
                      {sprintLoading ? 'Đang chấm điểm...' : 'Chấm điểm bằng AI Coach'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="feedback-result" style={{ background: 'rgba(99, 102, 241, 0.05)', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid var(--primary)' }}>
                <h4 style={{ margin: '0 0 0.5rem 0' }}>Kết quả:</h4>
                <p style={{ margin: '0 0 0.5rem 0', fontWeight: '500' }}>
                  {question.feedback || (sprintFeedback?.isCorrect ? "🌟 Chính xác!" : "❌ Chưa chính xác.")}
                </p>
                {question.answer && (
                  <p style={{ margin: '0 0 0.5rem 0' }}>
                    <strong>Đáp án đúng:</strong> <span style={{ color: 'var(--success)' }}>{question.answer}</span>
                  </p>
                )}
                {(question.explanation_vi || sprintFeedback?.explanation) && (
                  <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    <strong>Giải thích chi tiết:</strong> {question.explanation_vi || sprintFeedback?.explanation}
                  </p>
                )}
              </div>
              
              {sprintFeedback?.detailedEval && (
                <div className="glass-card" style={{ padding: '1.25rem', border: '1px solid var(--border-card)', width: '100%', boxSizing: 'border-box' }}>
                  <h4 style={{ margin: '0 0 1rem 0', color: 'var(--accent)' }}>Chi tiết tiêu chí Rubric VSTEP:</h4>
                  <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                    <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '0.5rem 1rem', borderRadius: '8px', flex: 1, minWidth: '80px' }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Từ vựng</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--primary)' }}>{sprintFeedback.detailedEval.score_vocabulary}/10</div>
                    </div>
                    <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '0.5rem 1rem', borderRadius: '8px', flex: 1, minWidth: '80px' }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Ngữ pháp</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--accent)' }}>{sprintFeedback.detailedEval.score_grammar}/10</div>
                    </div>
                    <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.02)', padding: '0.5rem 1rem', borderRadius: '8px', flex: 1, minWidth: '80px' }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Mạch lạc</div>
                      <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--success)' }}>{sprintFeedback.detailedEval.score_coherence}/10</div>
                    </div>
                  </div>
                  <div>
                    <strong>Điểm mạnh:</strong>
                    <ul style={{ margin: '0.5rem 0', paddingLeft: '1.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {sprintFeedback.detailedEval.strong_points?.map((pt, i) => <li key={i}>{pt}</li>)}
                    </ul>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                <button 
                  style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}
                  onClick={() => {
                    setSprintFeedback(null);
                    setSprintAnswer('');
                    question.user_answer = null;
                    question.feedback = null;
                    question.is_correct = null;
                  }}
                >
                  ← Làm lại câu hỏi
                </button>
                <button className="btn-primary" onClick={() => completePlanStep(4, question)}>
                  Tiếp tục: Xem tổng kết ➔
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderStep5Recap = (item) => {
    const recap = JSON.parse(item.payload_json || '{}');
    
    const practiceItem = dailyPlan.items.find(i => i.step_order === 3);
    const practiceList = practiceItem ? JSON.parse(practiceItem.payload_json || '[]') : [];
    const lowScorePhrases = practiceList.filter(w => w.score !== null && w.score < 80);

    return (
      <div className="step-container finished-step" style={{ textAlign: 'center' }}>
        <div className="success-icon" style={{ fontSize: '4rem', marginBottom: '1rem' }}>🏆</div>
        <h2>Buổi học hoàn thành!</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem', marginBottom: '2rem' }}>
          Bạn đã kiên trì hoàn thành 5 bước của ngày học hôm nay. Dưới đây là tổng kết thành quả:
        </p>

        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'left', maxWidth: '600px', margin: '0 auto 2rem auto', width: '100%', boxSizing: 'border-box' }}>
          <h4 style={{ margin: '0 0 1rem 0', color: 'var(--accent)' }}>Thành quả hôm nay:</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '1rem' }}>
            <div>✅ <strong>Khởi động:</strong> Ôn tập {recap.words_reviewed_count || reviewWords.length} từ vựng cũ.</div>
            <div>✅ <strong>Từ cốt lõi:</strong> Học thêm 3 từ vựng mới cấp độ B2.</div>
            <div>✅ <strong>Thực hành viết:</strong> Hoàn thành {practiceList.length} câu tự luận chuẩn B2.</div>
            <div>✅ <strong>Thử thách:</strong> Hoàn thành 1 bài VSTEP Skill Sprint.</div>
          </div>

          {lowScorePhrases.length > 0 && (
            <div style={{ borderTop: '1px solid var(--border-card)', marginTop: '1.25rem', paddingTop: '1.25rem' }}>
              <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--error)' }}>Lỗi ngữ pháp cần tránh:</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {lowScorePhrases.map((w, idx) => (
                  <div key={idx} style={{ background: 'var(--error-glow)', padding: '0.6rem 0.8rem', borderRadius: '6px', fontSize: '0.85rem' }}>
                    <strong>{w.word}</strong>: "{w.submitted_sentence}" → Hãy lưu ý để tránh lặp lại lỗi.
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--border-card)', marginTop: '1.25rem', paddingTop: '1.25rem', fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
            💡 <strong>Spaced Repetition:</strong> Hệ thống đã tự động lên lịch ôn tập cho các từ mới này để giúp bạn nhớ lâu hơn.
          </div>
        </div>

        <button className="btn-primary btn-large" style={{ padding: '1rem 2.5rem', fontSize: '1.1rem' }} onClick={() => completePlanStep(5, recap)}>
          Hoàn thành buổi học hôm nay
        </button>
      </div>
    );
  };

  const renderStudySession = () => {
    if (!dailyPlan) return null;
    const currentStep = dailyPlan.current_step;
    const stepItem = dailyPlan.items.find(i => i.step_order === currentStep);
    
    const getCurrentStepTitle = () => {
      if (currentStep === 1) return "Warm-up Review (Ôn từ cũ)";
      if (currentStep === 2) return "Learn 3 Core Words (Học từ cốt lõi)";
      if (currentStep === 3) return "Use the Words (Tự viết câu)";
      if (currentStep === 4) return "VSTEP Skill Sprint (Luyện đề mẫu)";
      if (currentStep === 5) return "Recap & Next Review (Tổng kết)";
      return "";
    };

    return (
      <div className="study-session-container" style={{ width: '100%', boxSizing: 'border-box' }}>
        {/* SESSION HEADER */}
        <div className="study-session-header glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span className="session-mode-badge" style={{ background: 'var(--primary)', color: 'white', padding: '0.2rem 0.6rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: '600', marginRight: '0.5rem' }}>Focused Session</span>
            <h3 style={{ margin: '0.25rem 0 0 0', fontSize: '1.2rem' }}>Bước {currentStep}/5: {getCurrentStepTitle()}</h3>
          </div>
          <div className="session-progress-container" style={{ flex: 1, minWidth: '150px', maxWidth: '300px' }}>
            <div className="session-progress-label" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
              <span>Tiến trình</span>
              <strong>{Math.round(((currentStep - 1) / 5) * 100)}%</strong>
            </div>
            <div className="progress-bar-container" style={{ margin: '0.25rem 0 0 0' }}>
              <div className="progress-bar-fill" style={{ width: `${(currentStep - 1) * 20}%` }}></div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {currentStep > 1 && (
              <button 
                className="session-back-btn" 
                onClick={revertPlanStep}
                style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--text-secondary)', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer' }}
              >
                ← Quay lại bước trước
              </button>
            )}
            <button className="session-quit-btn" onClick={() => {
              if (confirm("Lưu ý: Trạng thái buổi học sẽ được lưu. Bạn chắc muốn tạm dừng?")) {
                setIsStudySessionActive(false);
                loadData();
              }
            }} style={{ background: 'rgba(244, 63, 94, 0.1)', color: 'var(--error)', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px' }}>
              Tạm dừng
            </button>
          </div>
        </div>

        {/* STUDY CONTENT BOX */}
        <div className="study-session-main-box" style={{ maxWidth: '700px', margin: '0 auto', padding: '1rem 0' }}>
          {currentStep === 1 && stepItem && renderStep1Review(stepItem)}
          {currentStep === 2 && stepItem && renderStep2Learn(stepItem)}
          {currentStep === 3 && stepItem && renderStep3Use(stepItem)}
          {currentStep === 4 && stepItem && renderStep4Sprint(stepItem)}
          {currentStep === 5 && stepItem && renderStep5Recap(stepItem)}
        </div>
      </div>
    );
  };

  const getFilteredQuickWordsCount = () => {
    if (energyMode === '5min') return 3;
    if (energyMode === '15min') return 6;
    if (energyMode === '30min') return 10;
    return quickWords.length;
  };

  const activeQuickList = quickWords.slice(0, getFilteredQuickWordsCount());
  const activeVstepList = vstepQuestions.filter(q => q.skill === selectedSkill);
  const currentQuestion = activeVstepList[activeQuestionIndex];

  return (
    <div className={`app-container ${isStudySessionActive ? 'session-mode' : ''}`}>
      {/* MOBILE TOP BAR */}
      {!isStudySessionActive && (
        <div className="mobile-header-bar">
          <button className="hamburger-btn" onClick={() => setMobileSidebarOpen(true)}>
            ☰
          </button>
          <div className="mobile-logo" onClick={() => { setCurrentTab('dashboard'); setSelectedWord(null); }}>
            <span className="logo-icon-small">B2</span>
            <span>VSTEP Coach</span>
          </div>
          <div style={{ width: '24px' }}></div>
        </div>
      )}

      {/* MOBILE BACKDROP OVERLAY */}
      {!isStudySessionActive && mobileSidebarOpen && (
        <div className="sidebar-backdrop" onClick={() => setMobileSidebarOpen(false)}></div>
      )}

      {/* SIDEBAR NAVIGATION */}
      {!isStudySessionActive && (
        <aside className={`sidebar ${mobileSidebarOpen ? 'mobile-open' : ''}`}>
          <div>
            <div className="logo" onClick={() => { setCurrentTab('dashboard'); setSelectedWord(null); setMobileSidebarOpen(false); }} style={{ cursor: 'pointer' }}>
              <div className="logo-icon">B2</div>
              <span>VSTEP Coach</span>
            </div>
            <nav className="menu-items">
              <button className={`menu-item ${currentTab === 'dashboard' ? 'active' : ''}`} onClick={() => { setCurrentTab('dashboard'); setSelectedWord(null); setMobileSidebarOpen(false); }}>
                🏠 Today
              </button>
              <button className={`menu-item ${currentTab === 'roadmap' ? 'active' : ''}`} onClick={() => { setCurrentTab('roadmap'); setSelectedWord(null); setMobileSidebarOpen(false); }}>
                🧭 My B2 Roadmap
              </button>
              <button className={`menu-item ${currentTab === 'diagnostic' ? 'active' : ''}`} onClick={() => { setCurrentTab('diagnostic'); setSelectedWord(null); setDiagnosticResult(null); setDiagnosticAnswers({}); setMobileSidebarOpen(false); }}>
                🧪 Mock Test
              </button>
              <button className={`menu-item ${currentTab === 'progress' ? 'active' : ''}`} onClick={() => { setCurrentTab('progress'); setSelectedWord(null); setMobileSidebarOpen(false); }}>
                📊 Progress
              </button>

              <div className="menu-section-header">Library</div>

              <button className={`menu-item ${currentTab === 'vocabulary' ? 'active' : ''}`} onClick={() => { setCurrentTab('vocabulary'); setSelectedWord(null); setMobileSidebarOpen(false); loadVocabList(); }}>
                📚 Vocabulary
              </button>
              <button className={`menu-item ${currentTab === 'phrase_bank' ? 'active' : ''}`} onClick={() => { setCurrentTab('phrase_bank'); setSelectedWord(null); setMobileSidebarOpen(false); }}>
                💡 Phrase / Idea Bank
              </button>
              <button className={`menu-item ${currentTab === 'mistakes' ? 'active' : ''}`} onClick={() => { setCurrentTab('mistakes'); setSelectedWord(null); setQuizSubmitted(false); setQuizScore(null); setQuizAnswers({}); setMobileSidebarOpen(false); }}>
                📓 Error Notebook
              </button>
            </nav>
          </div>
          <div style={{ padding: '1rem 0', borderTop: '1px solid var(--border-card)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Học viên: ID #1
          </div>
        </aside>
      )}

      {/* MAIN VIEW CONTROLLER */}
      <main className="main-content">
        
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem', fontSize: '1.2rem', color: 'var(--text-secondary)' }}>
            Đang tải dữ liệu từ PostgreSQL...
          </div>
        )}

        {!loading && (
          <>
            {/* STUDY SESSION VIEW */}
            {isStudySessionActive && renderStudySession()}

            {/* DEEP WORD DETAIL VIEW */}
            {!isStudySessionActive && selectedWord && (
              <div className="word-detail-container">
                <button className="back-btn" onClick={() => setSelectedWord(null)}>
                  ← Trở về Nhiệm vụ
                </button>
                
                <div className="glass-card" style={{ padding: '2rem', marginBottom: '2rem' }}>
                  <div className="word-title-section">
                    <div className="word-header">
                      <h2>{selectedWord.word}</h2>
                      <div className="word-meta">
                        <span className="tag-cefr">{selectedWord.cefr_level || 'B2'}</span>
                        <span className="tag-pos">{selectedWord.pos || 'adjective'}</span>
                        <span className="tag-topic">🎯 {selectedWord.topic || 'general'}</span>
                      </div>
                    </div>
                    <div className="priority-badge">
                      Ưu tiên VSTEP: {selectedWord.priority_score || 85}/100
                    </div>
                  </div>
                  
                  <div className="ipa-text" style={{ marginBottom: '1.5rem' }}>
                    Phát âm: <strong>{selectedWord.ipa || '/əˈdæptəbl/'}</strong>
                  </div>

                  <div className="word-block-section">
                    <h3>Nghĩa của từ</h3>
                    <div className="glass-card definition-box">
                      {selectedWord.vietnamese_meaning || 'dễ thích nghi, có thể biến đổi cho phù hợp'}
                    </div>
                  </div>

                  {selectedWord.collocations && selectedWord.collocations.length > 0 && (
                    <div className="word-block-section">
                      <h3>Cụm từ hay gặp (Collocations)</h3>
                      <div className="collocations-list">
                        {selectedWord.collocations.map((col, idx) => (
                          <div key={col.id || idx} className="glass-card collocation-item">
                            <div className="collocation-phrase">{col.phrase}</div>
                            <div className="collocation-translation">{col.translation}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedWord.examples && selectedWord.examples.length > 0 && (
                    <div className="word-block-section">
                      <h3>Câu ví dụ học thi</h3>
                      <div className="examples-list">
                        {selectedWord.examples.map((ex, idx) => (
                          <div key={ex.id || idx} className="glass-card example-item">
                            <span className="example-level-badge">{ex.level || 'B2 Sentence'}</span>
                            <div className="example-en">"{ex.sentence_en}"</div>
                            <div className="example-vi">{ex.sentence_vi}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="word-block-section">
                    <h3>Thực hành: Tự viết câu của bạn</h3>
                    <div className="glass-card sentence-writer-box">
                      <form onSubmit={handleSentenceSubmit}>
                        <textarea
                          placeholder={`Viết một câu của bạn bằng tiếng Anh có chứa từ "${selectedWord.word}" (Ví dụ: "I am an adaptable person...")`}
                          value={customSentence}
                          onChange={(e) => setCustomSentence(e.target.value)}
                        />
                        <button type="submit" className="btn-primary" disabled={writingLoading}>
                          {writingLoading ? 'AI Coach đang chấm...' : 'Nộp câu viết cho AI Coach 🤖'}
                        </button>
                      </form>

                      {coachFeedback && (
                        <div className={`coach-feedback ${coachFeedback.quality_score >= 80 ? 'success' : 'warning'}`}>
                          <div className="coach-score">
                            Điểm Đánh Giá: {coachFeedback.quality_score}/100 
                            {coachFeedback.quality_score >= 80 ? ' 🎉 Đạt tiêu chuẩn VSTEP!' : ' ⚠️ Cần lưu ý'}
                          </div>
                          <div className="coach-text">{coachFeedback.feedback_vi}</div>
                          {coachFeedback.corrected_sentence && coachFeedback.corrected_sentence !== customSentence && (
                            <div className="coach-corrected">
                              <strong>Gợi ý sửa lỗi:</strong> {coachFeedback.corrected_sentence}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* DASHBOARD VIEW */}
            {!isStudySessionActive && !selectedWord && currentTab === 'dashboard' && (
              <div>
                <header className="dashboard-header">
                  <div className="welcome-msg">
                    <h1>Chào bạn Học Viên VSTEP! 👋</h1>
                    <p>Hôm nay bạn cần đi qua luồng học để đạt B2 nhanh nhất.</p>
                  </div>
                  <div className="header-stats">
                    <div className="stat-chip">
                      <span>🔥 Streak:</span>
                      <span className="stat-val">{progressOverview.streaks} ngày</span>
                    </div>
                    <div className="stat-chip">
                      <span>📓 Trình độ ước lượng:</span>
                      <span className="stat-val" style={{ color: 'var(--accent)' }}>
                        {roadmapData?.profile?.estimated_level || 'B1-'}
                      </span>
                    </div>
                  </div>
                </header>

                {!dailyPlan ? (
                  // PLAN NOT CREATED YET
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    <div className="energy-selector-container glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
                      <h2 style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}>Bắt đầu ngày học mới của bạn</h2>
                      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Chọn mức độ năng lượng học tập hôm nay và để AI Coach lên kế hoạch:</p>
                      
                      <div className="energy-options" style={{ maxWidth: '700px', margin: '0 auto 2rem auto', display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                        <button className={`energy-btn ${energyMode === '5min' ? 'active' : ''}`} onClick={() => setEnergyMode('5min')} style={{ flex: '1', minWidth: '150px' }}>
                          🔋 Low (5 phút)
                        </button>
                        <button className={`energy-btn ${energyMode === '15min' ? 'active' : ''}`} onClick={() => setEnergyMode('15min')} style={{ flex: '1', minWidth: '150px' }}>
                          ⚡ Bình thường (15 phút)
                        </button>
                        <button className={`energy-btn ${energyMode === '30min' ? 'active' : ''}`} onClick={() => setEnergyMode('30min')} style={{ flex: '1', minWidth: '150px' }}>
                          🚀 Sung sức (30 phút)
                        </button>
                      </div>

                      <button className="btn-primary btn-large" style={{ padding: '1rem 3rem', fontSize: '1.2rem', borderRadius: '12px' }} onClick={startDailyPlan}>
                        Bắt đầu Daily Flow ➔
                      </button>
                    </div>

                    {/* Previews of steps */}
                    <div className="glass-card" style={{ padding: '1.5rem', opacity: 0.8 }}>
                      <h3 style={{ margin: '0 0 1.25rem 0' }}>Daily Flow Gồm 5 Bước Tiêu Chuẩn:</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                          <span style={{ fontSize: '1.5rem' }}>1️⃣</span>
                          <div>
                            <strong>Warm-up Review:</strong> Ôn nhanh các từ cũ để khởi động bộ não.
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                          <span style={{ fontSize: '1.5rem' }}>2️⃣</span>
                          <div>
                            <strong>Learn 3 Core Words:</strong> Học sâu 3 từ vựng cốt lõi hôm nay.
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                          <span style={{ fontSize: '1.5rem' }}>3️⃣</span>
                          <div>
                            <strong>Use the Words:</strong> Tự viết câu với 3 từ trên và được AI chấm điểm.
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                          <span style={{ fontSize: '1.5rem' }}>4️⃣</span>
                          <div>
                            <strong>VSTEP Skill Sprint:</strong> Thực hành 1 câu hỏi mẫu nhanh.
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                          <span style={{ fontSize: '1.5rem' }}>5️⃣</span>
                          <div>
                            <strong>Recap:</strong> Xem lại lỗi sai và hẹn lịch ôn tập tiếp theo.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  // PLAN ACTIVE
                  <div className="dashboard-grid">
                    <div className="daily-missions-section">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <h3 className="progress-header" style={{ margin: 0 }}>Hành Trình Học Hôm Nay ({dailyPlan.energy_mode})</h3>
                        <span style={{ fontSize: '0.9rem', color: 'var(--accent)', fontWeight: '600' }}>
                          Kế hoạch: {dailyPlan.status === 'completed' ? 'Đã hoàn thành' : 'Đang thực hiện'}
                        </span>
                      </div>

                      <div className="session-progress-container-dashboard glass-card" style={{ padding: '1rem 1.5rem', marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.5rem', fontWeight: '500' }}>
                          <span>Tiến độ Guided Flow:</span>
                          <strong>{dailyPlan.status === 'completed' ? '5/5' : `${dailyPlan.current_step - 1}/5`} bước ({dailyPlan.status === 'completed' ? '100%' : `${(dailyPlan.current_step - 1) * 20}%`})</strong>
                        </div>
                        <div className="progress-bar-container">
                          <div className="progress-bar-fill" style={{ width: dailyPlan.status === 'completed' ? '100%' : `${(dailyPlan.current_step - 1) * 20}%` }}></div>
                        </div>
                      </div>

                      <div className="mission-list">
                        {dailyPlan.items.map((item) => {
                          const isCompleted = item.status === 'completed' || dailyPlan.status === 'completed';
                          const isCurrent = item.status === 'current' && dailyPlan.status !== 'completed';
                          const isLocked = item.status === 'locked' && dailyPlan.status !== 'completed';

                          return (
                            <div 
                              key={item.id} 
                              className={`glass-card mission-card ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''} ${isLocked ? 'locked' : ''}`}
                              onClick={() => {
                                if (isCurrent) {
                                  setIsStudySessionActive(true);
                                }
                              }}
                              style={{ 
                                opacity: isLocked ? 0.5 : 1, 
                                cursor: isCurrent ? 'pointer' : 'default',
                                border: isCurrent ? '1.5px solid var(--primary)' : '1px solid var(--border-card)',
                                background: isCurrent ? 'var(--primary-glow)' : 'var(--bg-card)'
                              }}
                            >
                              <div className="mission-info">
                                <div className="mission-checkbox" style={{ background: isCompleted ? 'var(--success)' : 'transparent', borderColor: isCompleted ? 'transparent' : 'var(--text-muted)' }}>
                                  {isCompleted && '✓'}
                                  {isLocked && '🔒'}
                                  {isCurrent && '▶'}
                                </div>
                                <div>
                                  <div className="mission-title" style={{ textDecoration: isCompleted ? 'line-through' : 'none', color: isLocked ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                                    {item.title}
                                  </div>
                                  <div className="mission-subtitle">
                                    {item.step_order === 1 && "Ôn lại các từ cũ hạn chế việc quên lãng."}
                                    {item.step_order === 2 && "Học sâu collocations & nghĩa từ cốt lõi."}
                                    {item.step_order === 3 && "Đặt câu để khắc ghi từ vựng sâu hơn."}
                                    {item.step_order === 4 && "Luyện 1 dạng câu thi VSTEP sát sườn."}
                                    {item.step_order === 5 && "Tổng kết lỗi sai và lên lịch ôn tập."}
                                  </div>
                                </div>
                              </div>
                              {isCurrent && (
                                <button className="btn-primary" style={{ padding: '0.4rem 1rem', fontSize: '0.85rem' }}>
                                  Vào Học ➔
                                </button>
                              )}
                              {isCompleted && <span className="mission-badge" style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>Đã xong</span>}
                              {isLocked && <span className="mission-badge" style={{ background: 'rgba(255,255,255,0.02)', color: 'var(--text-muted)' }}>Đang khóa</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="progress-panel">
                      <div className="glass-card" style={{ padding: '1.5rem' }}>
                        <div className="progress-header">Lộ Trình Đạt B2 VSTEP</div>
                        
                        <div style={{ marginBottom: '1.25rem' }}>
                          <div className="progress-stat-row">
                            <span>Từ vựng đã thuộc (Mastered)</span>
                            <strong>{dbStats.mastered} / {dbStats.total} từ</strong>
                          </div>
                          <div className="progress-bar-container">
                            <div className="progress-bar-fill" style={{ width: `${dbStats.progress_percent}%` }}></div>
                          </div>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Tiến độ: {dbStats.progress_percent}%</span>
                        </div>

                        {roadmapData && (
                          <div style={{ borderTop: '1px solid var(--border-card)', paddingTop: '1rem', marginTop: '1rem' }}>
                            <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--accent)' }}>Khuyến nghị từ AI Coach:</h4>
                            <div style={{ fontSize: '0.9rem', lineHeight: '1.5', marginBottom: '1rem' }}>
                              Bạn đang yếu kỹ năng <strong>{roadmapData.weaknesses?.join(', ') || 'Reading'}</strong>. {roadmapData.next_best_action}
                            </div>
                            <button 
                              className="btn-primary" 
                              style={{ width: '100%', padding: '0.6rem', fontSize: '0.9rem' }}
                              disabled={dailyPlan.status !== 'completed'}
                              onClick={() => {
                                setCurrentTab('practice');
                                const weakSkill = roadmapData.weaknesses && roadmapData.weaknesses.length > 0 ? roadmapData.weaknesses[0] : 'reading';
                                setSelectedSkill(weakSkill);
                              }}
                              title={dailyPlan.status !== 'completed' ? "Hãy hoàn thành Daily Flow trước khi luyện thêm" : ""}
                            >
                              Luyện dạng này sau Daily Flow
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* PROGRESS TAB */}
            {!isStudySessionActive && currentTab === 'progress' && (
              <div>
                <h2>📊 Kết Quả Học Tập & Tiến Độ B2</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                  Theo dõi tiến độ tích lũy từ vựng, ngữ pháp và điểm số VSTEP chi tiết qua các ngày.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
                  <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>🔥</div>
                    <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.5rem' }}>{progressOverview.streaks} ngày</h3>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>Streak học tập liên tục</p>
                  </div>
                  <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📚</div>
                    <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.5rem' }}>{dbStats.mastered} từ</h3>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>Từ vựng đã thuộc sâu</p>
                  </div>
                  <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>⏱️</div>
                    <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.5rem' }}>{progressOverview.total_study_time_minutes} phút</h3>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>Tổng thời gian học tập</p>
                  </div>
                  <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center' }}>
                    <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📓</div>
                    <h3 style={{ margin: '0 0 0.25rem 0', fontSize: '1.5rem' }}>{progressOverview.mistakes_count} lỗi</h3>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>Lỗi sai trong Error Notebook</p>
                  </div>
                </div>

                <div className="glass-card" style={{ padding: '2rem' }}>
                  <h3 style={{ margin: '0 0 1.5rem 0' }}>Tình trạng Học Từ Vựng</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div>
                      <div className="progress-stat-row">
                        <span>Đã làm chủ (Mastered)</span>
                        <strong>{dbStats.mastered} / {dbStats.total} từ ({dbStats.progress_percent}%)</strong>
                      </div>
                      <div className="progress-bar-container" style={{ height: '12px' }}>
                        <div className="progress-bar-fill" style={{ width: `${dbStats.progress_percent}%` }}></div>
                      </div>
                    </div>
                    <div>
                      <div className="progress-stat-row">
                        <span>Đang ôn tập (Reviewing)</span>
                        <strong>{progressOverview.words_reviewing} từ</strong>
                      </div>
                    </div>
                    <div>
                      <div className="progress-stat-row">
                        <span>Đang làm quen (Learning)</span>
                        <strong>{progressOverview.words_learning} từ</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VOCABULARY LIBRARY TAB */}
            {!isStudySessionActive && currentTab === 'vocabulary' && (
              <div>
                <h2>📚 Thư Viện Từ Vựng VSTEP B1-B2</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                  Tra cứu toàn bộ {dbStats.total} từ vựng học thuật cấp độ B1, B2 để xem collocations, câu mẫu và tập viết câu.
                </p>

                <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    placeholder="Tìm kiếm từ vựng (ví dụ: adapt, significant...)"
                    value={vocabSearch}
                    onChange={(e) => {
                      setVocabSearch(e.target.value);
                      loadVocabList(e.target.value, vocabCefr);
                    }}
                    style={{ flex: 1, minWidth: '200px', padding: '0.75rem 1rem', background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '10px', color: 'white' }}
                  />
                  <select
                    value={vocabCefr}
                    onChange={(e) => {
                      setVocabCefr(e.target.value);
                      loadVocabList(vocabSearch, e.target.value);
                    }}
                    style={{ padding: '0.75rem 1.5rem', background: 'var(--bg-card)', border: '1px solid var(--border-card)', borderRadius: '10px', color: 'white' }}
                  >
                    <option value="ALL">Mọi cấp độ</option>
                    <option value="B1">Cấp độ B1</option>
                    <option value="B2">Cấp độ B2</option>
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.25rem' }}>
                  {vocabList.map((wordObj) => (
                    <div 
                      key={wordObj.id} 
                      className="glass-card" 
                      onClick={() => handleWordSelect(wordObj.id)}
                      style={{ padding: '1.25rem', textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '120px' }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--primary)' }}>{wordObj.word}</span>
                          <span className="tag-cefr" style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem' }}>{wordObj.cefr_level || 'B2'}</span>
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic', margin: '0.25rem 0' }}>
                          {wordObj.pos || 'noun'} | {wordObj.ipa}
                        </div>
                      </div>
                      <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {wordObj.vietnamese_meaning}
                      </div>
                    </div>
                  ))}
                </div>

                {vocabList.length === 0 && (
                  <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                    Không tìm thấy từ vựng nào khớp với điều kiện lọc.
                  </p>
                )}
              </div>
            )}

            {/* DIAGNOSTIC TEST TAB */}
            {!isStudySessionActive && currentTab === 'diagnostic' && (
              <div>
                <h2>🩺 Diagnostic Test — Bài Kiểm Tra Đánh Giá Đầu Vào</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                  Bài kiểm tra giúp đo chính xác năng lực hiện tại của bạn để cá nhân hóa lộ trình ôn thi B2 VSTEP.
                </p>

                {!diagnosticResult ? (
                  <form onSubmit={handleDiagnosticSubmit} className="glass-card" style={{ padding: '2rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                      
                      {diagnosticQs.map((q, idx) => (
                        <div key={q.id} style={{ borderBottom: '1px solid var(--border-card)', paddingBottom: '1.5rem' }}>
                          <h4 style={{ margin: '0 0 0.75rem 0', color: 'var(--primary)' }}>
                            Câu hỏi {idx + 1}: [{q.skill.toUpperCase()} - {q.question_type.toUpperCase()}]
                          </h4>
                          <p style={{ whiteSpace: 'pre-wrap', fontWeight: '500', fontSize: '1.05rem', margin: '0 0 1rem 0' }}>{q.prompt}</p>
                          
                          {q.options ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {JSON.parse(q.options).map((opt, oIdx) => {
                                const letters = ['A', 'B', 'C', 'D'];
                                const letter = letters[oIdx];
                                const isSelected = diagnosticAnswers[q.id] === letter;
                                return (
                                  <button
                                    key={oIdx}
                                    type="button"
                                    className={`option-btn ${isSelected ? 'selected' : ''}`}
                                    onClick={() => setDiagnosticAnswers(prev => ({ ...prev, [q.id]: letter }))}
                                    style={{ width: '100%', textAlign: 'left' }}
                                  >
                                    <strong>{letter}.</strong> {opt}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <textarea
                              style={{ width: '100%', minHeight: '120px', padding: '1rem', background: '#0f172a', border: '1px solid var(--border-card)', color: 'white', borderRadius: '8px' }}
                              placeholder="Nhập phần trả lời tiếng Anh của bạn tại đây..."
                              value={diagnosticAnswers[q.id] || ''}
                              onChange={(e) => setDiagnosticAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                            />
                          )}
                        </div>
                      ))}

                      <button type="submit" className="btn-primary" style={{ padding: '1rem', fontSize: '1.1rem' }} disabled={diagnosticSubmitting}>
                        {diagnosticSubmitting ? 'AI đang chấm bài...' : 'Nộp bài và phân tích năng lực đầu vào 📝'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="glass-card" style={{ padding: '2rem' }}>
                    <h3 style={{ color: 'var(--success)', margin: '0 0 1.5rem 0' }}>🎉 Kết Quả Phân Tích Đầu Vào</h3>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', marginBottom: '2rem' }}>
                      <div className="glass-card" style={{ padding: '1rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Trình độ hiện tại</div>
                        <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--accent)', marginTop: '0.25rem' }}>{diagnosticResult.estimated_level}</div>
                      </div>
                      <div className="glass-card" style={{ padding: '1rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Điểm thi Đọc (Reading)</div>
                        <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--primary)', marginTop: '0.25rem' }}>{diagnosticResult.reading_score}/10</div>
                      </div>
                      <div className="glass-card" style={{ padding: '1rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Điểm thi Nghe (Listening)</div>
                        <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--primary)', marginTop: '0.25rem' }}>{diagnosticResult.listening_score}/10</div>
                      </div>
                      <div className="glass-card" style={{ padding: '1rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Điểm Viết (Writing)</div>
                        <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--primary)', marginTop: '0.25rem' }}>{diagnosticResult.writing_score}/10</div>
                      </div>
                      <div className="glass-card" style={{ padding: '1rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Điểm Nói (Speaking)</div>
                        <div style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--primary)', marginTop: '0.25rem' }}>{diagnosticResult.speaking_score}/10</div>
                      </div>
                      <div className="glass-card" style={{ padding: '1rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Từ vựng & Ngữ pháp</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--warning)', marginTop: '0.5rem' }}>
                          V: {diagnosticResult.vocab_score} | G: {diagnosticResult.grammar_score}
                        </div>
                      </div>
                    </div>

                    <div style={{ borderTop: '1px solid var(--border-card)', paddingTop: '1.5rem' }}>
                      <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--warning)' }}>Kỹ năng bạn còn yếu nhất:</h4>
                      <ul>
                        {diagnosticResult.weaknesses.map((w, idx) => <li key={idx} style={{ marginBottom: '0.25rem' }}>{w}</li>)}
                      </ul>
                      
                      <div style={{ background: 'rgba(99, 102, 241, 0.08)', padding: '1rem', borderRadius: '8px', marginTop: '1rem' }}>
                        <strong>Khuyến nghị học hôm nay:</strong> {diagnosticResult.next_best_action}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* B2 ROADMAP TAB */}
            {!isStudySessionActive && currentTab === 'roadmap' && (
              <div>
                <h2>🗺️ B2 Skill Roadmap — Bản Đồ Đo Năng Lực Học Viên</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                  Bản đồ năng lực thời gian thực đánh giá mức độ sẵn sàng thi B2 của bạn dựa trên điểm số thực tế.
                </p>

                {roadmapData && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    
                    {/* Level Readiness Box */}
                    <div className="glass-card" style={{ padding: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <h3 style={{ margin: '0 0 0.5rem 0' }}>Trình độ hiện tại: <span style={{ color: 'var(--accent)', fontSize: '1.5rem' }}>{roadmapData.profile.estimated_level}</span></h3>
                        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Hệ thống tự động chấm điểm và kiểm tra năng lực sau mỗi bài nộp tự luận viết/nói.</p>
                      </div>
                      <div style={{ background: 'var(--primary)', color: 'white', padding: '1rem 2rem', borderRadius: '12px', fontWeight: '700', fontSize: '1.1rem' }}>
                        Độ sẵn sàng B2: {Math.min(100, intval(roadmapData.profile.reading_score*10 + roadmapData.profile.listening_score*10)/2)}%
                      </div>
                    </div>

                    {/* Progress Chart Heuristics */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                      <div className="glass-card" style={{ padding: '1.5rem' }}>
                        <h4 style={{ margin: '0 0 1rem 0' }}>Điểm số chi tiết 4 Kỹ năng VSTEP</h4>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                          <div>
                            <div className="progress-stat-row">
                              <span>📚 Reading (Đọc)</span>
                              <strong>{roadmapData.profile.reading_score}/10</strong>
                            </div>
                            <div className="progress-bar-container">
                              <div className="progress-bar-fill" style={{ width: `${roadmapData.profile.reading_score * 10}%` }}></div>
                            </div>
                          </div>
                          <div>
                            <div className="progress-stat-row">
                              <span>🎧 Listening (Nghe)</span>
                              <strong>{roadmapData.profile.listening_score}/10</strong>
                            </div>
                            <div className="progress-bar-container">
                              <div className="progress-bar-fill" style={{ width: `${roadmapData.profile.listening_score * 10}%` }}></div>
                            </div>
                          </div>
                          <div>
                            <div className="progress-stat-row">
                              <span>✍️ Writing (Viết)</span>
                              <strong>{roadmapData.profile.writing_score}/10</strong>
                            </div>
                            <div className="progress-bar-container">
                              <div className="progress-bar-fill" style={{ width: `${roadmapData.profile.writing_score * 10}%` }}></div>
                            </div>
                          </div>
                          <div>
                            <div className="progress-stat-row">
                              <span>🗣️ Speaking (Nói)</span>
                              <strong>{roadmapData.profile.speaking_score}/10</strong>
                            </div>
                            <div className="progress-bar-container">
                              <div className="progress-bar-fill" style={{ width: `${roadmapData.profile.speaking_score * 10}%` }}></div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="glass-card" style={{ padding: '1.5rem' }}>
                        <h4 style={{ margin: '0 0 1rem 0', color: 'var(--warning)' }}>Điểm nền tảng bổ trợ</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                          <div className="progress-stat-row">
                            <span>Từ vựng B2 (CEFR-J)</span>
                            <strong>{roadmapData.profile.vocab_score}/10</strong>
                          </div>
                          <div className="progress-stat-row">
                            <span>Ngữ pháp cấu trúc</span>
                            <strong>{roadmapData.profile.grammar_score}/10</strong>
                          </div>
                        </div>

                        <div style={{ borderTop: '1px solid var(--border-card)', paddingTop: '1rem' }}>
                          <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--accent)' }}>Phân tích & Hành động tiếp theo:</h4>
                          <ul style={{ margin: '0 0 1rem 0', paddingLeft: '1.25rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                            <li>Kỹ năng yếu: {roadmapData.weaknesses.join(' và ')}</li>
                          </ul>
                          <div style={{ background: 'rgba(99, 102, 241, 0.08)', padding: '0.75rem 1rem', borderRadius: '8px', fontSize: '0.9rem' }}>
                            <strong>Hành động hôm nay:</strong> {roadmapData.next_best_action}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* QUICK LEARN FLASHCARDS */}
            {!isStudySessionActive && currentTab === 'quick' && (
              <div style={{ textAlign: 'center' }}>
                <h2>⚡ Chế độ Học Nhanh Flashcard</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Từ số {activeQuickIndex + 1} / {activeQuickList.length}</p>
                {activeQuickList.length > 0 ? (
                  <div>
                    <div className={`glass-card flashcard-outer ${isFlipped ? 'flipped' : ''}`} onClick={() => setIsFlipped(!isFlipped)}>
                      <div className="flashcard-inner">
                        <div className="glass-card flashcard-front">
                          <div className="flashcard-word">{activeQuickList[activeQuickIndex].word}</div>
                          <div style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>{activeQuickList[activeQuickIndex].pos}</div>
                          <div className="flashcard-tip">Lật thẻ xem giải nghĩa</div>
                        </div>
                        <div className="glass-card flashcard-back">
                          <div className="flashcard-meaning">{activeQuickList[activeQuickIndex].vietnamese_meaning || 'Đang tải...'}</div>
                          <div className="flashcard-collo">Phát âm: {activeQuickList[activeQuickIndex].ipa || '/.../'}</div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
                            CEFR: {activeQuickList[activeQuickIndex].cefr_level} | Topic: {activeQuickList[activeQuickIndex].topic}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="review-actions-container">
                      <button className="review-btn again" onClick={() => handleReviewScore(activeQuickList[activeQuickIndex].id, 'again')}>Chưa thuộc</button>
                      <button className="review-btn hard" onClick={() => handleReviewScore(activeQuickList[activeQuickIndex].id, 'hard')}>Mơ hồ</button>
                      <button className="review-btn good" onClick={() => handleReviewScore(activeQuickList[activeQuickIndex].id, 'good')}>Đã biết</button>
                    </div>
                    {activeQuickIndex > 0 && (
                      <div style={{ marginTop: '1.25rem' }}>
                        <button onClick={() => { setActiveQuickIndex(prev => prev - 1); setIsFlipped(false); }} style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
                          ← Quay lại thẻ trước
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <p>Hôm nay không có từ mới nào để học nhanh.</p>
                )}
              </div>
            )}

            {/* SPACED REPETITION REVIEW TAB */}
            {!isStudySessionActive && currentTab === 'review' && (
              <div style={{ textAlign: 'center' }}>
                <h2>🔄 Ôn tập từ vựng: Spaced Repetition</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Từ số {activeReviewIndex + 1} / {reviewWords.length}</p>
                {reviewWords.length > 0 ? (
                  <div>
                    <div className={`glass-card flashcard-outer ${isFlipped ? 'flipped' : ''}`} onClick={() => setIsFlipped(!isFlipped)}>
                      <div className="flashcard-inner">
                        <div className="glass-card flashcard-front">
                          <div className="flashcard-word">{reviewWords[activeReviewIndex].word}</div>
                          <div style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>{reviewWords[activeReviewIndex].pos}</div>
                          <div className="flashcard-tip">Lật thẻ để kiểm tra</div>
                        </div>
                        <div className="glass-card flashcard-back">
                          <div className="flashcard-meaning">{reviewWords[activeReviewIndex].vietnamese_meaning}</div>
                          <div className="flashcard-collo">Phát âm: {reviewWords[activeReviewIndex].ipa}</div>
                          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
                            CEFR: {reviewWords[activeReviewIndex].cefr_level} | Topic: {reviewWords[activeReviewIndex].topic}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="review-actions-container">
                      <button className="review-btn again" onClick={() => handleReviewScore(reviewWords[activeReviewIndex].id, 'again')}>Học lại</button>
                      <button className="review-btn hard" onClick={() => handleReviewScore(reviewWords[activeReviewIndex].id, 'hard')}>Khó</button>
                      <button className="review-btn good" onClick={() => handleReviewScore(reviewWords[activeReviewIndex].id, 'good')}>Nhớ tốt</button>
                      <button className="review-btn easy" onClick={() => handleReviewScore(reviewWords[activeReviewIndex].id, 'easy')}>Rất Dễ</button>
                    </div>
                    {activeReviewIndex > 0 && (
                      <div style={{ marginTop: '1.25rem' }}>
                        <button onClick={() => { setActiveReviewIndex(prev => prev - 1); setIsFlipped(false); }} style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}>
                          ← Quay lại thẻ trước
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="glass-card" style={{ padding: '2rem', maxDouble: '500px', margin: '2rem auto' }}>
                    <p>🎉 Tuyệt vời! Bạn không còn từ nào đến hạn cần ôn tập hôm nay.</p>
                  </div>
                )}
              </div>
            )}

            {/* WRITING & SPEAKING COACH TAB */}
            {!isStudySessionActive && currentTab === 'coach' && (
              <div>
                <h2>🤖 AI Writing & Speaking Rubric Coach</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                  Huấn luyện viên AI chấm điểm viết luận/nói hội thoại theo chuẩn thang điểm thi VSTEP.
                </p>

                <div className="energy-selector-container glass-card" style={{ padding: '1.25rem 1.5rem', marginBottom: '2rem' }}>
                  <div className="energy-options">
                    <button className={`energy-btn ${coachMode === 'writing' ? 'active' : ''}`} onClick={() => setCoachMode('writing')}>
                      ✍️ Writing Coach (Viết luận)
                    </button>
                    <button className={`energy-btn ${coachMode === 'speaking' ? 'active' : ''}`} onClick={() => setCoachMode('speaking')}>
                      🗣️ Speaking Coach (Nói tự luận)
                    </button>
                  </div>
                </div>

                {coachMode === 'writing' ? (
                  <div className="dashboard-grid">
                    <form onSubmit={handleWritingEval} className="glass-card" style={{ padding: '1.5rem' }}>
                      <h4 style={{ margin: '0 0 1rem 0' }}>Bảng nộp bài viết tự luận</h4>
                      
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Loại bài thi:</label>
                      <select 
                        value={writingType} 
                        onChange={(e) => {
                          setWritingType(e.target.value);
                          setWritingPrompt(e.target.value === 'task1' ? 'Write an email to apologize to your friend for losing the book you borrowed from him.' : 'Some people believe that technology makes students lazy. Do you agree or disagree?');
                          setWritingEvalResult(null);
                        }}
                        style={{ width: '100%', padding: '0.75rem', background: '#0f172a', color: 'white', border: '1px solid var(--border-card)', borderRadius: '8px', marginBottom: '1rem' }}
                      >
                        <option value="task1">Writing Task 1 (Email - 120 từ)</option>
                        <option value="task2">Writing Task 2 (Essay - 250 từ)</option>
                      </select>

                      <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', borderLeft: '3px solid var(--primary)' }}>
                        <strong>Đề bài VSTEP:</strong> {writingPrompt}
                      </div>

                      <textarea
                        value={writingText}
                        onChange={(e) => setWritingText(e.target.value)}
                        placeholder="Hãy nhập toàn bộ bài luận tiếng Anh của bạn tại đây (AI sẽ tự chấm và tìm ra các lỗi chính tả/collocations)..."
                        style={{ width: '100%', minHeight: '200px', background: '#0f172a', border: '1px solid var(--border-card)', borderRadius: '8px', padding: '1rem', color: 'white', boxSizing: 'border-box', marginBottom: '1rem' }}
                      />

                      <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={writingEvalLoading}>
                        {writingEvalLoading ? 'AI Coach đang phân tích...' : 'Nộp bài và chấm điểm Writing 🤖'}
                      </button>
                    </form>

                    {/* Writing Result */}
                    <div className="progress-panel">
                      {writingEvalResult ? (
                        <div className="glass-card" style={{ padding: '1.5rem' }}>
                          <h3 style={{ color: 'var(--success)', margin: '0 0 1rem 0' }}>Kết Quả Đánh Giá Rubric</h3>
                          
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '0.75rem', borderRadius: '8px', textAlign: 'center' }}>
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Ước lượng level</span>
                              <div style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--accent)' }}>{writingEvalResult.estimated_level}</div>
                            </div>
                            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '0.75rem', borderRadius: '8px', textAlign: 'center' }}>
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Điểm overall</span>
                              <div style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--primary)' }}>{writingEvalResult.score_overall}/10</div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', marginBottom: '1rem' }}>
                            <div className="progress-stat-row"><span>Task Response:</span> <strong>{writingEvalResult.score_task_response}</strong></div>
                            <div className="progress-stat-row"><span>Coherence (Từ nối):</span> <strong>{writingEvalResult.score_coherence}</strong></div>
                            <div className="progress-stat-row"><span>Vocabulary (Từ vựng B2):</span> <strong>{writingEvalResult.score_vocabulary}</strong></div>
                            <div className="progress-stat-row"><span>Grammar & Spelling:</span> <strong>{writingEvalResult.score_grammar}</strong></div>
                          </div>

                          <div style={{ borderTop: '1px solid var(--border-card)', paddingTop: '1rem', fontSize: '0.9rem' }}>
                            <strong style={{ color: 'var(--success)' }}>Ưu điểm:</strong>
                            <ul style={{ margin: '0.25rem 0 1rem 0', paddingLeft: '1.25rem' }}>
                              {writingEvalResult.strong_points.map((p, i) => <li key={i}>{p}</li>)}
                            </ul>

                            <strong style={{ color: 'var(--error)' }}>Nhược điểm & lỗi cần sửa:</strong>
                            <ul style={{ margin: '0.25rem 0 1rem 0', paddingLeft: '1.25rem' }}>
                              {writingEvalResult.problems.map((p, i) => <li key={i}>{p}</li>)}
                            </ul>

                            <div style={{ background: 'rgba(99, 102, 241, 0.08)', padding: '0.75rem', borderRadius: '8px', whiteSpace: 'pre-wrap' }}>
                              <strong>Gợi ý nâng cấp câu B2:</strong><br/>
                              {writingEvalResult.upgrade_suggestion}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                          Chưa có bài chấm nào. Hãy nhập bài luận bên trái.
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  // SPEAKING COACH UI
                  <div className="dashboard-grid">
                    <form onSubmit={handleSpeakingEval} className="glass-card" style={{ padding: '1.5rem' }}>
                      <h4 style={{ margin: '0 0 1rem 0' }}>Bảng nộp bài Nói (Speaking)</h4>
                      
                      <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Phần thi Nói:</label>
                      <select 
                        value={speakingPart} 
                        onChange={(e) => {
                          setSpeakingPart(e.target.value);
                          setSpeakingPrompt(e.target.value === 'part1' ? 'Do you enjoy learning English? Why?' : 'Some friends want to organize a birthday party: at a restaurant, holding a picnic, or at home. Discuss the choices and decide which is best.');
                          setSpeakingEvalResult(null);
                        }}
                        style={{ width: '100%', padding: '0.75rem', background: '#0f172a', color: 'white', border: '1px solid var(--border-card)', borderRadius: '8px', marginBottom: '1rem' }}
                      >
                        <option value="part1">Speaking Part 1 (Hội thoại ngắn)</option>
                        <option value="part2">Speaking Part 2 (Thảo luận giải pháp)</option>
                      </select>

                      <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', borderLeft: '3px solid var(--primary)' }}>
                        <strong>Đề bài Nói VSTEP:</strong> {speakingPrompt}
                      </div>

                      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                        <div style={{ flex: 1 }}>
                          <label style={{ display: 'block', marginBottom: '0.25rem', fontSize: '0.85rem' }}>Thời lượng nói (giây):</label>
                          <input 
                            type="number" 
                            value={speakingSeconds}
                            onChange={(e) => setSpeakingSeconds(parseInt(e.target.value))}
                            style={{ width: '100%', padding: '0.5rem', background: '#0f172a', color: 'white', border: '1px solid var(--border-card)', borderRadius: '6px' }}
                          />
                        </div>
                      </div>

                      <textarea
                        value={speakingText}
                        onChange={(e) => setSpeakingText(e.target.value)}
                        placeholder="Hãy nhập bản ký âm transcript bài nói tiếng Anh của bạn tại đây để AI Coach kiểm tra mức độ trôi chảy (fluency) và từ vựng..."
                        style={{ width: '100%', minHeight: '150px', background: '#0f172a', border: '1px solid var(--border-card)', borderRadius: '8px', padding: '1rem', color: 'white', boxSizing: 'border-box', marginBottom: '1rem' }}
                      />

                      <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={speakingEvalLoading}>
                        {speakingEvalLoading ? 'AI Coach đang phân tích...' : 'Nộp bài và chấm điểm Speaking 🗣️'}
                      </button>
                    </form>

                    {/* Speaking Result */}
                    <div className="progress-panel">
                      {speakingEvalResult ? (
                        <div className="glass-card" style={{ padding: '1.5rem' }}>
                          <h3 style={{ color: 'var(--success)', margin: '0 0 1rem 0' }}>Kết Quả Nói VSTEP</h3>
                          
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '0.75rem', borderRadius: '8px', textAlign: 'center' }}>
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Ước lượng level</span>
                              <div style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--accent)' }}>{speakingEvalResult.estimated_level}</div>
                            </div>
                            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '0.75rem', borderRadius: '8px', textAlign: 'center' }}>
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Điểm overall</span>
                              <div style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--primary)' }}>{speakingEvalResult.score_overall}/10</div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', marginBottom: '1rem' }}>
                            <div className="progress-stat-row"><span>Fluency & Coherence:</span> <strong>{speakingEvalResult.score_fluency}</strong></div>
                            <div className="progress-stat-row"><span>Lexical Resource (Từ B2):</span> <strong>{speakingEvalResult.score_vocabulary}</strong></div>
                            <div className="progress-stat-row"><span>Grammatical Range:</span> <strong>{speakingEvalResult.score_grammar}</strong></div>
                            <div className="progress-stat-row"><span>Pronunciation:</span> <strong>{speakingEvalResult.score_pronunciation}</strong></div>
                          </div>

                          <div style={{ borderTop: '1px solid var(--border-card)', paddingTop: '1rem', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <div><strong>Độ trôi chảy:</strong> <span style={{ color: 'var(--text-secondary)' }}>{speakingEvalResult.fluency_details}</span></div>
                            <div><strong>Từ vựng:</strong> <span style={{ color: 'var(--text-secondary)' }}>{speakingEvalResult.vocabulary_details}</span></div>
                            <div><strong>Ngữ pháp:</strong> <span style={{ color: 'var(--text-secondary)' }}>{speakingEvalResult.grammar_details}</span></div>
                            
                            <div style={{ background: 'rgba(99, 102, 241, 0.08)', padding: '0.75rem', borderRadius: '8px', whiteSpace: 'pre-wrap' }}>
                              <strong>Câu trả lời mẫu khuyên dùng:</strong><br/>
                              {speakingEvalResult.sample_answer}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="glass-card" style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                          Chưa có kết quả chấm nói. Hãy nhập transcript bài nói bên trái.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ERROR NOTEBOOK & ERROR TRAINING TAB */}
            {!isStudySessionActive && currentTab === 'mistakes' && (
              <div>
                <h2>📓 Sổ Tay Lỗi Sai & Error Training Quiz</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                  Biến các lỗi sai chính tả/ngữ pháp của bạn thành các câu hỏi luyện tập tương tác (Error Training).
                </p>

                <div className="energy-selector-container glass-card" style={{ padding: '1.25rem 1.5rem', marginBottom: '2rem' }}>
                  <div className="energy-options" style={{ display: 'flex', justifyContent: 'center' }}>
                    <button className="btn-primary" onClick={() => { setQuizSubmitted(false); setQuizScore(null); setQuizAnswers({}); }} style={{ padding: '0.75rem 2rem' }}>
                      🔄 Tạo Bài Trắc Nghiệm Ôn Lập Lỗi Sai Ngay!
                    </button>
                  </div>
                </div>

                {/* Render Interactive Mistake Quiz */}
                {mistakeQuiz.length > 0 && !quizSubmitted && quizScore === null && (
                  <div className="glass-card" style={{ padding: '2rem', marginBottom: '2rem' }}>
                    <h3>🎯 Bài kiểm tra lỗi sai cá nhân</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
                      {mistakeQuiz.map((q, qidx) => (
                        <div key={q.id} style={{ borderBottom: '1px solid var(--border-card)', paddingBottom: '1rem' }}>
                          <p style={{ fontWeight: '600', fontSize: '1.05rem', margin: '0 0 0.75rem 0' }}>
                            Câu {qidx + 1}: {q.question}
                          </p>
                          {q.options ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {q.options.map((opt, oidx) => {
                                const isSelected = quizAnswers[q.id] === opt;
                                return (
                                  <button
                                    key={oidx}
                                    type="button"
                                    className={`option-btn ${isSelected ? 'selected' : ''}`}
                                    onClick={() => setQuizAnswers(prev => ({ ...prev, [q.id]: opt }))}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <input
                              type="text"
                              style={{ width: '100%', padding: '0.75rem', background: '#0f172a', border: '1px solid var(--border-card)', color: 'white', borderRadius: '6px' }}
                              placeholder="Nhập phần câu viết đã sửa lỗi tại đây..."
                              value={quizAnswers[q.id] || ''}
                              onChange={(e) => setQuizAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                            />
                          )}
                        </div>
                      ))}
                      <button className="btn-primary" onClick={submitQuizAnswers} style={{ padding: '1rem', fontSize: '1.1rem' }}>
                        Nộp bài trắc nghiệm sửa lỗi
                      </button>
                    </div>
                  </div>
                )}

                {/* Show quiz result */}
                {quizSubmitted && quizScore !== null && (
                  <div className="glass-card" style={{ padding: '2rem', marginBottom: '2rem' }}>
                    <h3 style={{ color: 'var(--success)' }}>🎉 Điểm Số Trắc Nghiệm: {quizScore} / {mistakeQuiz.length}</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
                      {mistakeQuiz.map((q, qidx) => {
                        const userAns = quizAnswers[q.id] || '';
                        const isCorrect = userAns.trim().toLowerCase() === q.correct_answer.trim().toLowerCase();
                        return (
                          <div key={q.id} style={{ borderBottom: '1px solid var(--border-card)', paddingBottom: '1rem' }}>
                            <p style={{ fontWeight: '600' }}>Câu {qidx + 1}: {q.question}</p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.95rem' }}>
                              <div style={{ color: isCorrect ? 'var(--success)' : 'var(--error)' }}>
                                {isCorrect ? '✅ Bạn chọn chính xác' : `❌ Câu trả lời của bạn: "${userAns}"`}
                              </div>
                              <div style={{ color: 'var(--success)' }}>
                                Đáp án đúng: <strong>{q.correct_answer}</strong>
                              </div>
                              <div style={{ fontStyle: 'italic', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                                💡 Giải thích: {q.explanation}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Fallback show static notebook */}
                {(!mistakeQuiz || mistakeQuiz.length === 0) && (
                  <div className="error-notebook-grid">
                    {mistakes.length > 0 ? (
                      mistakes.map((mis) => (
                        <div key={mis.id} className="glass-card error-card">
                          <div className="error-meta-row">
                            <span className="error-badge-type">{mis.mistake_type}</span>
                            <span className="error-badge-skill">{mis.skill}</span>
                          </div>
                          <div className="error-content-compare">
                            <div className="error-line wrong">
                              <span>❌</span>
                              <span>{mis.original_text}</span>
                            </div>
                            <div className="error-line correct">
                              <span>✅</span>
                              <span>{mis.corrected_text}</span>
                            </div>
                          </div>
                          {mis.explanation_vi && (
                            <div className="error-explanation">
                              <strong>Chi tiết sửa lỗi:</strong> {mis.explanation_vi}
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
                        <p>🌟 Tuyệt vời! Bạn chưa mắc lỗi nào trong hệ thống.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* PHRASE & IDEA BANK TAB */}
            {!isStudySessionActive && currentTab === 'phrase_bank' && (
              <div>
                <h2>💡 B2 Phrase Bank & VSTEP Idea Bank</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                  Kho lưu trữ các cụm từ B2 nâng cấp (Phrase Bank) và Ngân hàng ý tưởng (Idea Bank) để viết bài luận/nói trôi chảy.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: '2rem' }}>
                  
                  {/* Phrase Bank */}
                  <div className="glass-card" style={{ padding: '1.5rem' }}>
                    <h3 style={{ margin: '0 0 1rem 0', color: 'var(--primary)' }}>🔗 Useful B2 Transition Phrases</h3>
                    <div style={{ display: 'flex', flexParagraph: 'column', gap: '1rem', flexDirection: 'column' }}>
                      {phraseBank.map(p => (
                        <div key={p.id} style={{ borderBottom: '1px solid var(--border-card)', paddingBottom: '0.75rem' }}>
                          <div style={{ fontWeight: '700', color: 'var(--accent)' }}>{p.phrase}</div>
                          <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>Nghĩa: {p.meaning_vi} | Chức năng: {p.function}</div>
                          <div style={{ fontStyle: 'italic', fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                            Ví dụ: "{p.example}"
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Idea Bank */}
                  <div className="glass-card" style={{ padding: '1.5rem' }}>
                    <h3 style={{ margin: '0 0 1rem 0', color: 'var(--warning)' }}>💡 VSTEP Brainstorming Idea Bank</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      {ideaBank.map(idea => (
                        <div key={idea.id} style={{ borderBottom: '1px solid var(--border-card)', paddingBottom: '1rem' }}>
                          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                            <span className="tag-cefr" style={{ background: 'var(--warning)', color: '#0f172a', padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}>
                              {idea.topic.toUpperCase()}
                            </span>
                          </div>
                          <div style={{ fontWeight: '600', fontSize: '1.05rem', marginBottom: '0.75rem' }}>
                            Question: "{idea.question}"
                          </div>
                          
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.9rem' }}>
                            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '6px' }}>
                              <strong style={{ color: 'var(--accent)' }}>English Ideas:</strong>
                              <p style={{ whiteSpace: 'pre-wrap', margin: '0.25rem 0 0 0' }}>{idea.ideas_en}</p>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.75rem', borderRadius: '6px' }}>
                              <strong style={{ color: 'var(--text-secondary)' }}>Ý tưởng Tiếng Việt:</strong>
                              <p style={{ whiteSpace: 'pre-wrap', margin: '0.25rem 0 0 0' }}>{idea.ideas_vi}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* VSTEP PRACTICE TAB */}
            {!isStudySessionActive && currentTab === 'practice' && (
              <div>
                <h2 style={{ marginBottom: '0.5rem' }}>📝 Luyện Tập Đề Thi VSTEP Mẫu</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                  Thực hành với các câu hỏi mô phỏng cấu trúc thi thực tế của VSTEP 3-5 (B1-B2).
                </p>

                <div className="practice-container">
                  <div className="practice-sidebar">
                    <button className={`skill-tab-btn ${selectedSkill === 'reading' ? 'active' : ''}`} onClick={() => { setSelectedSkill('reading'); setSelectedAnswer(null); setShowAnswer(false); setActiveQuestionIndex(0); }}>
                      📚 Reading Kỹ Năng
                    </button>
                    <button className={`skill-tab-btn ${selectedSkill === 'listening' ? 'active' : ''}`} onClick={() => { setSelectedSkill('listening'); setSelectedAnswer(null); setShowAnswer(false); setActiveQuestionIndex(0); }}>
                      🎧 Listening Nghe
                    </button>
                    <button className={`skill-tab-btn ${selectedSkill === 'writing' ? 'active' : ''}`} onClick={() => { setSelectedSkill('writing'); setSelectedAnswer(null); setShowAnswer(false); setActiveQuestionIndex(0); }}>
                      ✍️ Writing Viết tự luận
                    </button>
                    <button className={`skill-tab-btn ${selectedSkill === 'speaking' ? 'active' : ''}`} onClick={() => { setSelectedSkill('speaking'); setSelectedAnswer(null); setShowAnswer(false); setActiveQuestionIndex(0); }}>
                      🗣️ Speaking Nói hội thoại
                    </button>
                  </div>

                  <div className="glass-card" style={{ padding: '2rem' }}>
                    {currentQuestion ? (
                      <div className="practice-content-area">
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '0.9rem', borderBottom: '1px solid var(--border-card)', paddingBottom: '0.5rem' }}>
                          <span>{currentQuestion.part}</span>
                          <span>Độ khó VSTEP: {currentQuestion.level}</span>
                        </div>
                        
                        <div className="question-prompt">
                          {currentQuestion.prompt}
                        </div>

                        {currentQuestion.options ? (
                          <div className="options-list">
                            {JSON.parse(currentQuestion.options).map((opt, idx) => {
                              const letters = ['A', 'B', 'C', 'D'];
                              const letter = letters[idx];
                              const isCorrect = letter === currentQuestion.answer;
                              const isSelected = letter === selectedAnswer;
                              
                              let optClass = '';
                              if (showAnswer) {
                                if (isCorrect) optClass = 'correct';
                                else if (isSelected) optClass = 'wrong';
                              } else if (isSelected) {
                                optClass = 'selected';
                              }

                              return (
                                <button 
                                  key={idx}
                                  className={`option-btn ${optClass}`}
                                  onClick={() => !showAnswer && handleSelectOption(idx)}
                                  disabled={showAnswer}
                                >
                                  <strong>{letter}.</strong> {opt}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div style={{ marginTop: '1rem' }}>
                            <button className="btn-primary" onClick={() => setShowAnswer(true)} style={{ width: '100%' }}>
                              {showAnswer ? 'Đang hiển thị đáp án gợi ý' : 'Hiển thị câu mẫu / Dàn ý chi tiết'}
                            </button>
                          </div>
                        )}

                        {showAnswer && (
                          <div className="practice-explanation-box glass-card">
                            <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--accent)' }}>
                              🎯 {currentQuestion.options ? `Đáp án chính xác: ${currentQuestion.answer}` : 'Dàn ý và câu mẫu:'}
                            </h4>
                            <div style={{ color: 'var(--text-primary)', marginBottom: '1rem', fontStyle: currentQuestion.options ? 'normal' : 'italic', whiteSpace: 'pre-wrap' }}>
                              {currentQuestion.options ? '' : currentQuestion.answer}
                            </div>
                            <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '0.75rem', fontSize: '0.95rem', color: 'var(--text-secondary)' }}>
                              <strong>Giải nghĩa / Giải thích:</strong> {currentQuestion.explanation_vi}
                            </div>
                            
                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
                              {activeQuestionIndex > 0 && (
                                <button 
                                  style={{ flex: 1, background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)' }}
                                  onClick={() => {
                                    setActiveQuestionIndex(prev => prev - 1);
                                    setSelectedAnswer(null);
                                    setShowAnswer(false);
                                  }}
                                >
                                  ← Câu trước đó
                                </button>
                              )}
                              <button 
                                className="btn-primary" 
                                style={{ flex: 1 }}
                                onClick={() => {
                                  setCheckedTasks(prev => ({ ...prev, sprint: true }));
                                  alert("Bạn đã hoàn thành luyện tập bài VSTEP này! Tiếp tục ôn tập từ vựng nhé.");
                                  setCurrentTab('dashboard');
                                }}
                              >
                                Đánh dấu Hoàn thành bài tập
                              </button>
                              {activeQuestionIndex < activeVstepList.length - 1 && (
                                <button 
                                  style={{ flex: 1 }}
                                  onClick={() => {
                                    setActiveQuestionIndex(prev => prev + 1);
                                    setSelectedAnswer(null);
                                    setShowAnswer(false);
                                  }}
                                >
                                  Câu tiếp theo →
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                        Không tìm thấy câu hỏi luyện tập cho kỹ năng này.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

          </>
        )}
      </main>
    </div>
  );
}

// Utility helper to safely cast numeric parse inside mapping
function intval(val) {
  const parsed = parseInt(val);
  return isNaN(parsed) ? 0 : parsed;
}

export default App;
