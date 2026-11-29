import { Router } from 'express';
import Groq from 'groq-sdk';

const router = Router();

// POST /api/define  { word, language }
router.post('/', async (req, res) => {
  const { word, language = 'English' } = req.body;
  if (!word?.trim()) return res.status(400).json({ message: 'No word provided' });

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

  const prompt = `Define the word or phrase "${word.trim()}" clearly in 1-2 sentences.
Then translate that definition into ${language}.

Respond in this exact JSON format with no extra text:
{
  "definition": "English definition here",
  "translation": "Definition translated into ${language} here"
}

If the language is English, set translation to the same as definition.`;

  try {
    const completion = await groq.chat.completions.create({
      model: 'qwen/qwen3.8-27b',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      max_tokens: 300,
    });

    const raw = completion.choices[0]?.message?.content?.trim() || '';
    const noThink = raw.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    const jsonStr = noThink.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    const result = JSON.parse(jsonStr);

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: `Definition failed: ${err.message}` });
  }
});

export default router;
