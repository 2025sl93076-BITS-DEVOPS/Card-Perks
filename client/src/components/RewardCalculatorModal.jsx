import { useState, useEffect, useMemo } from 'react';
import { fetchCards } from '../api';

const CATEGORIES = [
  { key: 'fuel',     label: 'Fuel',              keywords: ['fuel', 'petrol', 'hpcl', 'bpcl', 'indianoil'] },
  { key: 'grocery',  label: 'Groceries',          keywords: ['grocer', 'supermarket', 'bigbasket', 'blinkit', 'dunzo'] },
  { key: 'dining',   label: 'Dining & Food',      keywords: ['dining', 'food', 'restaurant', 'swiggy', 'zomato', 'eat'] },
  { key: 'online',   label: 'Online Shopping',    keywords: ['online', 'amazon', 'flipkart', 'myntra', 'ecommerce', 'e-com'] },
  { key: 'travel',   label: 'Travel',             keywords: ['travel', 'flight', 'hotel', 'irctc', 'makemytrip', 'lounge', 'airline'] },
  { key: 'other',    label: 'Other Spends',       keywords: [] },
];

function extractRate(rateStr = '') {
  const match = rateStr.match(/(\d+(?:\.\d+)?)\s*%/);
  return match ? parseFloat(match[1]) / 100 : 0;
}

function matchCategory(merchantStr = '') {
  const lower = merchantStr.toLowerCase();
  for (const cat of CATEGORIES) {
    if (cat.keywords.some(kw => lower.includes(kw))) return cat.key;
  }
  return 'other';
}

function calcAnnualValue(card, spends) {
  const baseRate = extractRate(card.rewards?.base_rate || '');
  const catRates = {};
  for (const cat of (card.rewards?.categories || [])) {
    const key = matchCategory(cat.merchant);
    const rate = extractRate(cat.rate);
    if (rate > (catRates[key] || 0)) catRates[key] = rate;
  }

  let annualReward = 0;
  for (const cat of CATEGORIES) {
    const monthlySpend = spends[cat.key] || 0;
    const rate = catRates[cat.key] ?? baseRate;
    annualReward += monthlySpend * rate * 12;
  }

  const annualFee = (card.fees?.annual || 0);
  return { annualReward: Math.round(annualReward), annualFee, netValue: Math.round(annualReward - annualFee) };
}

export default function RewardCalculatorModal({ open, onClose }) {
  const [cards, setCards]   = useState([]);
  const [loading, setLoading] = useState(false);
  const [spends, setSpends] = useState({ fuel: 0, grocery: 0, dining: 0, online: 0, travel: 0, other: 0 });

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetchCards()
      .then(setCards)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [open, onClose]);

  const ranked = useMemo(() => {
    if (!cards.length) return [];
    return cards
      .map(card => ({ card, ...calcAnnualValue(card, spends) }))
      .sort((a, b) => b.netValue - a.netValue)
      .slice(0, 8);
  }, [cards, spends]);

  const maxReward = ranked[0]?.annualReward || 1;

  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="calc-box">
        <div className="calc-header">
          <span className="calc-title">🧮 Reward Calculator</span>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="calc-body">
          {/* Left — inputs */}
          <div className="calc-inputs">
            <p className="calc-inputs-label">Monthly Spend (₹)</p>
            {CATEGORIES.map(cat => (
              <div key={cat.key} className="calc-input-row">
                <label className="calc-input-label">{cat.label}</label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  className="calc-input"
                  value={spends[cat.key] || ''}
                  placeholder="0"
                  onChange={e => setSpends(prev => ({ ...prev, [cat.key]: parseInt(e.target.value) || 0 }))}
                />
              </div>
            ))}
          </div>

          {/* Right — results */}
          <div className="calc-results">
            <p className="calc-results-label">Estimated Annual Value</p>
            {loading && <div className="calc-loading">Loading cards…</div>}
            {!loading && ranked.map(({ card, annualReward, annualFee, netValue }, i) => (
              <div key={card._id} className="calc-row">
                <div className="calc-row-rank">#{i + 1}</div>
                <div className="calc-row-info">
                  <div className="calc-row-name">{card.name}</div>
                  <div className="calc-row-issuer">{card.issuer}</div>
                  <div className="calc-bar-wrap">
                    <div
                      className="calc-bar"
                      style={{ width: `${Math.max(4, (annualReward / maxReward) * 100)}%` }}
                    />
                  </div>
                </div>
                <div className="calc-row-values">
                  <div className={`calc-net ${netValue >= 0 ? 'positive' : 'negative'}`}>
                    {netValue >= 0 ? '+' : ''}₹{netValue.toLocaleString('en-IN')}
                  </div>
                  <div className="calc-gross">₹{annualReward.toLocaleString('en-IN')} rewards</div>
                  {annualFee > 0 && <div className="calc-fee">−₹{annualFee.toLocaleString('en-IN')} fee</div>}
                </div>
              </div>
            ))}
            {!loading && ranked.length === 0 && (
              <p className="calc-empty">Enter your monthly spend to see rankings.</p>
            )}
          </div>
        </div>

        <div className="calc-footer">
          <span>* Estimates based on reward rates from card data. Actual rewards may vary.</span>
        </div>
      </div>
    </div>
  );
}
