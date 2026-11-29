import { useState, useEffect, useCallback, useRef } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function getActiveLang() {
  const cookie = document.cookie.split(';').find(c => c.trim().startsWith('googtrans='));
  if (!cookie) return 'English';
  const code = cookie.trim().split('/').pop();
  const MAP = {
    hi: 'Hindi', ta: 'Tamil', te: 'Telugu', kn: 'Kannada', ml: 'Malayalam',
    bn: 'Bengali', as: 'Assamese', mr: 'Marathi', gu: 'Gujarati', pa: 'Punjabi',
    ur: 'Urdu', fr: 'French', de: 'German', es: 'Spanish', ar: 'Arabic',
    'zh-CN': 'Chinese', ja: 'Japanese', ko: 'Korean',
  };
  return MAP[code] || 'English';
}

export default function WordMeaningPopup() {
  const [hint, setHint]       = useState(null);  // { x, y, word } — small "Define?" button
  const [popup, setPopup]     = useState(null);  // { x, y, word } — full definition popup
  const [result, setResult]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  const popupRef              = useRef(null);
  const hintRef               = useRef(null);

  const handleMouseUp = useCallback((e) => {
    // Ignore clicks inside our own UI
    if (popupRef.current?.contains(e.target)) return;
    if (hintRef.current?.contains(e.target)) return;

    setTimeout(() => {
      const selection = window.getSelection();
      const word = selection?.toString().trim();
      if (!word || word.split(/\s+/).length > 5) {
        setHint(null);
        return;
      }
      const range = selection.getRangeAt(0);
      const rect  = range.getBoundingClientRect();
      setHint({
        x: rect.left + rect.width / 2 + window.scrollX,
        y: rect.top + window.scrollY - 8,
        word,
      });
      setPopup(null);
      setResult(null);
    }, 10);
  }, []);

  function handleDefineClick() {
    if (!hint) return;
    setPopup(hint);
    setHint(null);
    setResult(null);
    setError(null);
    setLoading(true);

    const language = getActiveLang();
    fetch(`${API_BASE}/api/define`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ word: hint.word, language }),
    })
      .then(r => r.json())
      .then(data => {
        if (data.definition) setResult(data);
        else setError(data.message || 'Could not find definition.');
      })
      .catch(() => setError('Something went wrong.'))
      .finally(() => setLoading(false));
  }

  // Close popup on outside click
  useEffect(() => {
    const handler = e => {
      if (popupRef.current && !popupRef.current.contains(e.target)) setPopup(null);
      if (hintRef.current && !hintRef.current.contains(e.target)) setHint(null);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    document.addEventListener('mouseup', handleMouseUp);
    return () => document.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseUp]);

  const language = getActiveLang();
  const showTranslation = result && language !== 'English' && result.translation !== result.definition;

  return (
    <>
      {/* Small "Define?" hint button */}
      {hint && (
        <button
          ref={hintRef}
          className="word-hint-btn notranslate"
          style={{ left: hint.x, top: hint.y }}
          onClick={handleDefineClick}
        >
          📖 Define
        </button>
      )}

      {/* Full definition popup */}
      {popup && (
        <div
          ref={popupRef}
          className="word-popup notranslate"
          style={{ left: popup.x, top: popup.y }}
        >
          <div className="word-popup-arrow" />
          <div className="word-popup-header">
            <span className="word-popup-word">"{popup.word}"</span>
            <button className="word-popup-close" onClick={() => setPopup(null)}>✕</button>
          </div>

          {loading && (
            <div className="word-popup-loading">
              <span className="word-popup-dot" /><span className="word-popup-dot" /><span className="word-popup-dot" />
            </div>
          )}
          {error && <div className="word-popup-error">{error}</div>}
          {result && (
            <div className="word-popup-body">
              <div className="word-popup-section">
                <div className="word-popup-label">English</div>
                <div className="word-popup-text">{result.definition}</div>
              </div>
              {showTranslation && (
                <div className="word-popup-section">
                  <div className="word-popup-label">{language}</div>
                  <div className="word-popup-text">{result.translation}</div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
