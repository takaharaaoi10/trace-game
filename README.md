# TRACE

Cover every tile before you trap yourself.

Move a dot across a grid — tiles vanish the moment you leave them. Score = % of tiles visited. 100% is a perfect run.

## Run locally

```bash
npm install
npm start
# → http://localhost:3000
```

> **Open via `http://localhost:3000`** — not by double-clicking the HTML file, or score saving won't work.

## Levels

| # | Name | Grid | Notes |
|---|------|------|-------|
| 1 | ROOKIE | 4×4 | Easy start, 5 undos |
| 2 | STANDARD | 6×6 | Classic, 3 undos |
| 3 | EXPERT | 6×6 | Obstacles, random start |
| 4 | NIGHTMARE | 7×7 | Unlocks at 50% on Expert |
| 5 | ABYSS | 8×8 | 90s timer, no undo — unlocks at 50% on Nightmare |

## Stack

- Node.js + Express
- Vanilla JS / Web Audio API
- No build step — single HTML file

## Notes

- On Vercel, scores are stored in memory and reset on cold starts. For persistent leaderboards, swap the `save()`/`load()` functions in `server.js` for a database (e.g. Vercel KV / PlanetScale).
