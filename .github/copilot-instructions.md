# Notes for coding agents: Sam Bowman Heardle

Vue 3 + Vite. The only server code is `api/feedback.js`, which saves players' feedback. The two sister games (Sam Bowman, Matthew Parker) share all code. Only `src/settings/`, `tools/artist.json`, `index.html`, `public/` and the docs differ, so mirror every other change into both.

- **Daily song:** `src/daily.js` reads `schedule.json`. Never reorder it or remove from it; add with `tools/schedule.mjs`, which protects today and the next 14 days.
- **Saved data:** everything a player has done is in localStorage, through `src/storage.js` (`userStats`, `record`, `named`, `prefs` and one key per game). Never rename a key or change `start-date`: streaks and the sky depend on them.
- **Bonus games:** listed in `src/games.js`, one file each in `src/components/games/`. Releasing a game is the owner's call.
- **Look:** read `docs/DESIGN.md` before changing a page.
- **Audio:** `tools/build_audio.mjs` makes `public/audio/*.m4a` (not in git) and `src/settings/audio.json` (in git). `build-checks.js` fails the build when they don't match.
- **Publishing:** only `vercel --prod`, from a folder that has the clips, and only when the owner asks. Git pushes must not deploy.
- **Before finishing:** `npm test` and `npm run build`.
