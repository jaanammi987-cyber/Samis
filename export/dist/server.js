require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL_DEFAULT = process.env.ANTHROPIC_MODEL_DEFAULT || 'claude-sonnet-4-5-20250929';
const MODEL_COMPLEX = process.env.ANTHROPIC_MODEL_COMPLEX || 'claude-opus-4-1-20250805';

// Simple in-memory rate limiter (per IP) so one visitor can't run up your API bill.
// For real public hosting, replace this with a proper rate-limit/auth layer.
const hits = new Map();
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 10;
function rateLimited(ip) {
  const now = Date.now();
  const record = hits.get(ip) || { count: 0, reset: now + WINDOW_MS };
  if (now > record.reset) { record.count = 0; record.reset = now + WINDOW_MS; }
  record.count += 1;
  hits.set(ip, record);
  return record.count > MAX_PER_WINDOW;
}

app.post('/api/draft', async (req, res) => {
  try {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    if (rateLimited(ip)) {
      return res.status(429).json({ error: 'Too many drafting requests from this connection. Please wait a minute and try again.' });
    }

    if (!API_KEY) {
      return res.status(500).json({ error: 'Server is not configured with an ANTHROPIC_API_KEY. Set it in your .env file.' });
    }

    const { prompt, modelTier } = req.body || {};
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Missing prompt.' });
    }
    if (prompt.length > 60000) {
      return res.status(400).json({ error: 'Prompt is too long.' });
    }

    const model = modelTier === 'complex' ? MODEL_COMPLEX : MODEL_DEFAULT;

    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        messages: [{ role: 'user', content: prompt }]
      })
    });

    if (!anthropicRes.ok) {
      const errText = await anthropicRes.text();
      console.error('Anthropic API error:', anthropicRes.status, errText);
      return res.status(502).json({ error: 'The AI drafting service returned an error. Check the server logs and your API key / model names.' });
    }

    const data = await anthropicRes.json();
    const text = (data.content || [])
      .filter((b) => b.type === 'text')
      .map((b) => b.text)
      .join('\n');

    res.json({ text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Unexpected server error.' });
  }
});

app.get('/healthz', (req, res) => res.send('ok'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`SAMIS Draft AI is running at http://localhost:${PORT}`);
  if (!API_KEY) {
    console.warn('WARNING: ANTHROPIC_API_KEY is not set. AI drafting and review will not work until you set it in .env');
  }
});
