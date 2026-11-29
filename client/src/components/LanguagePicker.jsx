import { useState, useRef, useEffect } from 'react';

const LANGUAGES = [
  { code: 'en',    label: 'English',    flag: '🇬🇧' },
  { code: 'hi',    label: 'हिंदी',       flag: '🇮🇳' },
  { code: 'ta',    label: 'தமிழ்',       flag: '🇮🇳' },
  { code: 'te',    label: 'తెలుగు',      flag: '🇮🇳' },
  { code: 'kn',    label: 'ಕನ್ನಡ',       flag: '🇮🇳' },
  { code: 'ml',    label: 'മലയാളം',     flag: '🇮🇳' },
  { code: 'bn',    label: 'বাংলা',       flag: '🇮🇳' },
  { code: 'as',    label: 'অসমীয়া',     flag: '🇮🇳' },
  { code: 'mr',    label: 'मराठी',       flag: '🇮🇳' },
  { code: 'gu',    label: 'ગુજરાતી',     flag: '🇮🇳' },
  { code: 'pa',    label: 'ਪੰਜਾਬੀ',      flag: '🇮🇳' },
  { code: 'ur',    label: 'اردو',        flag: '🇵🇰' },
  { code: 'fr',    label: 'Français',   flag: '🇫🇷' },
  { code: 'de',    label: 'Deutsch',    flag: '🇩🇪' },
  { code: 'es',    label: 'Español',    flag: '🇪🇸' },
  { code: 'ar',    label: 'العربية',    flag: '🇸🇦' },
  { code: 'zh-CN', label: '中文',        flag: '🇨🇳' },
  { code: 'ja',    label: '日本語',      flag: '🇯🇵' },
  { code: 'ko',    label: '한국어',      flag: '🇰🇷' },
];

export default function LanguagePicker() {
  const [open, setOpen] = useState(false);
  const ref             = useRef(null);

  // Read active language from Google Translate cookie on mount
  const getActiveLang = () => {
    const cookie = document.cookie.split(';').find(c => c.trim().startsWith('googtrans='));
    if (!cookie) return LANGUAGES[0];
    const code = cookie.trim().split('/').pop(); // googtrans=/en/bn → bn
    return LANGUAGES.find(l => l.code === code) || LANGUAGES[0];
  };

  const [current, setCurrent] = useState(getActiveLang);

  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  function select(lang) {
    setCurrent(lang);
    setOpen(false);
    if (lang.code === 'en') {
      // Reset to original
      const cookie = document.cookie.split(';').find(c => c.trim().startsWith('googtrans='));
      if (cookie) {
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=' + window.location.hostname;
      }
      window.location.reload();
    } else {
      window.translateTo(lang.code);
    }
  }

  return (
    <div className="lang-picker notranslate" ref={ref}>
      <button className="lang-trigger" onClick={() => setOpen(o => !o)}>
        <span className="lang-flag">{current.flag}</span>
        <span className="lang-label">{current.label}</span>
        <span className="lang-arrow">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="lang-dropdown">
          <div className="lang-dropdown-title">Select Language</div>
          <div className="lang-list">
            {LANGUAGES.map(lang => (
              <button
                key={lang.code}
                className={`lang-option${current.code === lang.code ? ' active' : ''}`}
                onClick={() => select(lang)}
              >
                <span className="lang-flag">{lang.flag}</span>
                <span>{lang.label}</span>
                {current.code === lang.code && <span className="lang-check">✓</span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
