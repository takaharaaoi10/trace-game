const express = require('express');
const path    = require('path');
const fs      = require('fs');

const app  = express();
const PORT = process.env.PORT || 3000;
const SCORES_FILE = path.join(__dirname, 'scores.json');
const IS_VERCEL   = !!process.env.VERCEL;

app.use(express.json());

// ── Data helpers ──────────────────────────────────────────────────
// Vercel serverless: filesystem is read-only so keep scores in memory.
// Local dev: persist to scores.json so data survives restarts.
let memStore = { scores: [], daily: {} };

function load() {
  if (IS_VERCEL) return memStore;
  try {
    const raw = JSON.parse(fs.readFileSync(SCORES_FILE, 'utf8'));
    return Array.isArray(raw) ? { scores: raw, daily: {} }
                              : { scores: raw.scores || [], daily: raw.daily || {} };
  } catch { return { scores: [], daily: {} }; }
}
function save(data) {
  if (IS_VERCEL) { memStore = data; return; }
  try { fs.writeFileSync(SCORES_FILE, JSON.stringify(data, null, 2)); }
  catch(e) { console.error('Save error:', e.message); }
}

// ── API routes ────────────────────────────────────────────────────

// GET /api/scores?level=N[&all=1]
app.get('/api/scores', (req, res) => {
  try {
    const level  = parseInt(req.query.level) || 1;
    const all    = req.query.all === '1';
    const sorted = load().scores
      .filter(s => s.level === level)
      .sort((a, b) => b.pct - a.pct || a.moves - b.moves);
    res.json(all ? sorted : sorted.slice(0, 10));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// POST /api/scores
app.post('/api/scores', (req, res) => {
  try {
    const { name, level, pct, moves } = req.body || {};
    if (!name || typeof pct !== 'number' || typeof level !== 'number')
      return res.status(400).json({ error: 'invalid body', got: req.body });

    const data  = load();
    const entry = {
      name: String(name).slice(0, 18).trim() || 'anon',
      level: parseInt(level), pct, moves,
      date: new Date().toISOString(),
    };
    data.scores.push(entry);
    save(data);

    const sorted = data.scores
      .filter(s => s.level === entry.level)
      .sort((a, b) => b.pct - a.pct || a.moves - b.moves);
    const rank = sorted.findIndex(
      s => s.name === entry.name && s.pct === pct && s.moves === moves
    ) + 1;
    res.json({ rank, total: sorted.length });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// GET /api/daily
app.get('/api/daily', (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const seed  = today.split('-').reduce((a, n) => a * 1000 + parseInt(n), 0);
  res.json({ date: today, seed });
});

// GET /api/daily/scores[?all=1]
app.get('/api/daily/scores', (req, res) => {
  try {
    const all    = req.query.all === '1';
    const today  = new Date().toISOString().slice(0, 10);
    const sorted = (load().daily[today] || [])
      .sort((a, b) => b.pct - a.pct || a.moves - b.moves);
    res.json({ date: today, scores: all ? sorted : sorted.slice(0, 10) });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// POST /api/daily/scores
app.post('/api/daily/scores', (req, res) => {
  try {
    const { name, pct, moves } = req.body || {};
    if (!name || typeof pct !== 'number')
      return res.status(400).json({ error: 'invalid body', got: req.body });

    const today = new Date().toISOString().slice(0, 10);
    const data  = load();
    if (!data.daily[today]) data.daily[today] = [];
    const entry = { name: String(name).slice(0, 18).trim() || 'anon', pct, moves };
    data.daily[today].push(entry);
    save(data);

    const sorted = data.daily[today].sort((a, b) => b.pct - a.pct || a.moves - b.moves);
    const rank   = sorted.findIndex(
      s => s.name === entry.name && s.pct === pct && s.moves === moves
    ) + 1;
    res.json({ rank, total: sorted.length });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// Static files — only used in local dev (Vercel serves public/ directly)
if (!IS_VERCEL) {
  app.use(express.static(path.join(__dirname, 'public')));
}

// 404 catch-all
app.use((req, res) => {
  res.status(404).json({ error: 'not found', method: req.method, path: req.path });
});

app.listen(PORT, () => {
  console.log(`\n  TRACE  →  http://localhost:${PORT}\n`);
});

module.exports = app;
