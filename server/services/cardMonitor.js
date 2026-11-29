import fetch from 'node-fetch';
import Groq from 'groq-sdk';
import Card from '../models/Card.js';
import Alert from '../models/Alert.js';

async function scrapeText(url) {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CardPerksBot/1.0)' },
      timeout: 15000,
    });
    if (!res.ok) return null;
    const html = await res.text();
    // Strip HTML tags to get plain text
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 8000);
  } catch {
    return null;
  }
}

async function checkCardForChanges(card) {
  if (!card.source) return null;

  const pageText = await scrapeText(card.source);
  if (!pageText) return null;

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const currentData = `
Name: ${card.name}
Issuer: ${card.issuer}
Joining Fee: ₹${card.fees.joining}
Annual Fee: ₹${card.fees.annual}
Base Reward: ${card.rewards.base_rate}
Categories: ${(card.rewards.categories || []).map(c => `${c.merchant}: ${c.rate}`).join(', ')}
Perks: ${(card.perks || []).join('; ')}
`.trim();

  const prompt = `You are a credit card data analyst. Compare the CURRENT stored data for a card with the LIVE page text scraped from the bank's website.

CURRENT STORED DATA:
${currentData}

LIVE PAGE TEXT (scraped):
${pageText}

Identify if any of the following have CHANGED on the live page compared to stored data:
- Joining fee or annual fee
- Reward rates or cashback percentages
- Bonus categories or merchants
- Key perks (lounge access, fuel waiver, etc.)

Respond with ONLY one of these two formats:
1. If NO significant changes detected: respond with exactly: NO_CHANGES
2. If changes detected: respond with a brief bullet list of what changed (max 3 bullets, plain text, no markdown)`;

  try {
    const completion = await groq.chat.completions.create({
      model: 'qwen/qwen3.8-27b',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      max_tokens: 300,
    });

    const raw = completion.choices[0]?.message?.content?.trim() || '';
    const result = raw.replace(/<think>[\s\S]*?<\/think>/g, '').trim();

    if (result === 'NO_CHANGES' || result.includes('NO_CHANGES')) return null;
    return result;
  } catch {
    return null;
  }
}

export async function runCardMonitor() {
  console.log('[Monitor] Starting weekly card check...');
  const cards = await Card.find({ source: { $ne: '' } });
  let detected = 0;

  for (const card of cards) {
    // Skip if already has a pending alert for this card
    const existing = await Alert.findOne({ cardId: card._id, status: 'pending' });
    if (existing) continue;

    const changes = await checkCardForChanges(card);
    if (changes) {
      await Alert.create({
        cardId:   card._id,
        cardName: card.name,
        changes,
      });
      detected++;
      console.log(`[Monitor] Changes detected for: ${card.name}`);
    }

    // Small delay between requests to avoid rate limiting
    await new Promise(r => setTimeout(r, 1500));
  }

  console.log(`[Monitor] Done. ${detected} change(s) detected out of ${cards.length} cards checked.`);
  return detected;
}
