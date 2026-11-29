import { Router } from 'express';
import Groq from 'groq-sdk';
import Card from '../models/Card.js';

const router = Router();

// POST /api/quiz
router.post('/', async (req, res) => {
  const { answers } = req.body;
  if (!answers) return res.status(400).json({ message: 'No answers provided' });

  try {
    const cards = await Card.find({}, 'name issuer network fees rewards perks');

    const cardList = cards.map(c => {
      const joiningFee = c.fees.joining === 0 ? 'Free' : `₹${c.fees.joining}`;
      const annualFee  = c.fees.annual  === 0 ? 'Free' : `₹${c.fees.annual}`;
      const categories = (c.rewards.categories || [])
        .slice(0, 4)
        .map(cat => `${cat.merchant}: ${cat.rate}`)
        .join('; ');
      const topPerks = (c.perks || []).slice(0, 3).join('; ') || 'N/A';
      return `- slug:"${c._id}" name:"${c.name}" issuer:"${c.issuer}" joining:${joiningFee} annual:${annualFee} base:"${c.rewards.base_rate}" categories:[${categories}] perks:[${topPerks}]`;
    }).join('\n');

    const { spending = [], income = '', bank = '', purpose = '' } = answers;

    const systemPrompt = `You are a credit card recommendation engine for Indian cards.
Based on the user's profile and the available cards, return EXACTLY a JSON array of the top 3 card recommendations.
Return ONLY raw JSON, no explanation, no markdown, no code fences.

Format:
[
  { "slug": "card-slug", "name": "Card Name", "reason": "One sentence why this card fits the user" },
  { "slug": "...", "name": "...", "reason": "..." },
  { "slug": "...", "name": "...", "reason": "..." }
]

Available cards:
${cardList}`;

    const userPrompt = `User profile:
- Primary spending categories: ${spending.join(', ') || 'General'}
- Monthly income: ${income || 'Not specified'}
- Preferred bank: ${bank || 'No preference'}
- Main purpose: ${purpose || 'General use'}

Recommend the best 3 cards from the list for this user.`;

    const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

    const completion = await groq.chat.completions.create({
      model: 'qwen/qwen3.8-27b',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 600,
    });

    const raw = completion.choices[0]?.message?.content?.trim() || '[]';
    const noThink = raw.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    const jsonStr = noThink.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    const recommendations = JSON.parse(jsonStr);

    res.json({ recommendations });
  } catch (err) {
    res.status(500).json({ message: `Quiz failed: ${err.message}` });
  }
});

export default router;
