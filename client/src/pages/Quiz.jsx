import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getQuizRecommendation } from '../api';

const STEPS = [
  {
    id: 'spending',
    question: 'What do you spend the most on?',
    subtitle: 'Select all that apply',
    multi: true,
    options: ['Fuel', 'Groceries', 'Dining', 'Travel', 'Online Shopping', 'Movies & Entertainment'],
  },
  {
    id: 'income',
    question: 'What is your monthly income?',
    subtitle: 'This helps us filter eligible cards',
    multi: false,
    options: ['Below ₹25,000', '₹25,000 – ₹50,000', '₹50,000 – ₹1,00,000', 'Above ₹1,00,000'],
  },
  {
    id: 'bank',
    question: 'Do you prefer a specific bank?',
    subtitle: 'Or we can recommend across all banks',
    multi: false,
    options: ['No preference', 'SBI', 'HDFC', 'ICICI', 'Axis'],
  },
  {
    id: 'purpose',
    question: 'What matters most to you?',
    subtitle: 'Pick your top priority',
    multi: false,
    options: ['Cashback', 'Reward Points', 'Lounge Access', 'Low / No Fees'],
  },
];

export default function Quiz() {
  const navigate = useNavigate();
  const [step, setStep]       = useState(0);
  const [answers, setAnswers] = useState({ spending: [], income: '', bank: '', purpose: '' });
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError]     = useState(null);

  const current = STEPS[step];

  function toggle(option) {
    if (current.multi) {
      setAnswers(prev => {
        const arr = prev.spending.includes(option)
          ? prev.spending.filter(x => x !== option)
          : [...prev.spending, option];
        return { ...prev, spending: arr };
      });
    } else {
      setAnswers(prev => ({ ...prev, [current.id]: option }));
    }
  }

  function isSelected(option) {
    if (current.multi) return answers.spending.includes(option);
    return answers[current.id] === option;
  }

  function canNext() {
    if (current.multi) return answers.spending.length > 0;
    return !!answers[current.id];
  }

  async function handleNext() {
    if (step < STEPS.length - 1) {
      setStep(s => s + 1);
    } else {
      setLoading(true);
      setError(null);
      try {
        const data = await getQuizRecommendation(answers);
        if (data.recommendations) setResults(data.recommendations);
        else setError(data.message || 'Could not get recommendations.');
      } catch {
        setError('Something went wrong. Please try again.');
      } finally {
        setLoading(false);
      }
    }
  }

  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="quiz-page">
      <a href="/" className="quiz-back-link">← Back to Home</a>

      {!results && !loading && (
        <>
          <div className="quiz-header">
            <h1 className="quiz-title">Find Your Best Card</h1>
            <p className="quiz-subtitle-text">Answer 4 quick questions and we'll recommend the top cards for you.</p>
          </div>

          <div className="quiz-progress-wrap">
            <div className="quiz-progress-bar" style={{ width: `${progress}%` }} />
          </div>
          <div className="quiz-step-label">Step {step + 1} of {STEPS.length}</div>

          <div className="quiz-step">
            <h2 className="quiz-question">{current.question}</h2>
            <p className="quiz-step-subtitle">{current.subtitle}</p>
            <div className="quiz-options">
              {current.options.map(opt => (
                <button
                  key={opt}
                  className={`quiz-pill${isSelected(opt) ? ' selected' : ''}`}
                  onClick={() => toggle(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="quiz-nav">
            {step > 0 && (
              <button className="quiz-btn-back" onClick={() => setStep(s => s - 1)}>
                ← Back
              </button>
            )}
            <button
              className="quiz-btn-next"
              onClick={handleNext}
              disabled={!canNext()}
            >
              {step === STEPS.length - 1 ? 'Get Recommendations →' : 'Next →'}
            </button>
          </div>
        </>
      )}

      {loading && (
        <div className="quiz-loading">
          <div className="quiz-spinner" />
          <p>Finding the best cards for you…</p>
        </div>
      )}

      {error && (
        <div className="quiz-error">
          <p>{error}</p>
          <button className="quiz-btn-next" onClick={() => { setError(null); setStep(0); }}>
            Try Again
          </button>
        </div>
      )}

      {results && (
        <div className="quiz-results">
          <h2 className="quiz-results-title">Your Top 3 Card Picks</h2>
          <p className="quiz-results-sub">Based on your spending habits and preferences</p>
          <div className="quiz-rec-list">
            {results.map((rec, i) => (
              <div key={rec.slug || i} className="quiz-rec-card">
                <div className="quiz-rec-rank">#{i + 1}</div>
                <div className="quiz-rec-body">
                  <div className="quiz-rec-name">{rec.name}</div>
                  <div className="quiz-rec-reason">{rec.reason}</div>
                </div>
                <button
                  className="quiz-rec-cta"
                  onClick={() => navigate(`/?card=${rec.slug}`)}
                >
                  View Card
                </button>
              </div>
            ))}
          </div>
          <button className="quiz-restart" onClick={() => { setResults(null); setStep(0); setAnswers({ spending: [], income: '', bank: '', purpose: '' }); }}>
            ↺ Retake Quiz
          </button>
        </div>
      )}
    </div>
  );
}
