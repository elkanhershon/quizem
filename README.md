# Quiz'Em

*A daily quiz & games portfolio – nine puzzles, one masthead.*

Quiz'Em is a NYT-inspired daily puzzle app with a burgundy, editorial design. Every game refreshes daily, keeps per-device streaks, stats and an archive of past plays.

## The games

| # | Game | What it is |
|---|------|------------|
| 1 | **Speed'Em** | 10 general-knowledge questions, 10 seconds each |
| 2 | **Connect'Em** | The Wall – find four groups of four (owner-set daily) |
| 3 | **Map'Em** | Five clues, one country. Guess early, score more |
| 4 | **Cast'Em** | One film, name one actor – 200 points if quick, 100 minimum |
| 5 | **Chart'Em** | Popmaster-style music quiz, every decade, Gen-Z friendly |
| 6 | **Film'Em** | The 3×3 movie matrix: where the row meets the column |
| 7 | **Verse'Em** | Complete the poetry line + bonus poet point |
| 8 | **Name'Em** | Pointless-style scoring – name 3 things, go niche, score low |
| 9 | **Relig'Em** | Five questions on faith, ancient to modern |

## Install (Android APK)

1. Go to **Releases** on GitHub and open the **Latest build** release.
2. Download `QuizEm.apk` and open it on your phone.
3. Android will ask to allow installs from your browser ("Install unknown apps") – allow it once, then install.
4. The app auto-serves each day's puzzles; content updates arrive over the air – you never need to reinstall for new puzzles.

## Web app + Puzzle Builder

- App: `https://<owner>.github.io/quizem/`
- Builder (owner admin): `https://<owner>.github.io/quizem/builder.html`

## How content works

- The APK/PWA is the *engine*. Daily content lives in `content/banks/*.json` in this repo.
- Each day, the app deterministically selects puzzles from the bank for that date (seeded by the date), so every day is different and two players get the same puzzle.
- **Owner overrides:** any game for any date can be overridden. Use the **Puzzle Builder** – a form-based editor (no JSON required):
  1. Pick the game and the date.
  2. Fill in the form, hit *Validate*, then *Download*.
  3. Upload the file on GitHub to `content/daily/<game>/<date>.json` (the builder links you straight to the right upload page).
  4. The app picks it up automatically next launch.
- `Connect'Em` (The Wall) is intended to be owner-set daily – the bundled bank is the fallback.

## For contributors (that's you, setting puzzles)

```bash
npm install
npm run dev        # app at http://localhost:5173, builder at /builder.html
npm run validate   # sanity-check all content banks
```

## Publishing a new build

Every push to `main`:
- rebuilds the APK and attaches it to the **Latest build** release,
- redeploys the web app + builder to GitHub Pages.

> **Note:** Name'Em point values are our own estimates of a 100-person survey, not real survey data.

## Credits

- Puzzle icons: hand-drawn artwork supplied by the site owner, embedded as data URIs (see `scripts/process-user-icons.mjs`).
- Display & reading font: [Cooper*](https://github.com/indestructibletype/Cooper) by Owen Earl (Indestructible Type), SIL Open Font License 1.1 – see `licenses/Cooper-OFL.txt`.
- Cat artwork (header, app icon, animated mascots): supplied by the site owner, embedded as data URIs (see `scripts/process-cats.mjs`).
