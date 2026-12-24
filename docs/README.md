# Sam Bowman Heardle

A daily music guessing game for Sam Bowman's songs, based on [Heardle-Base](https://github.com/s4pph1r3-dev/Heardle-Base). Live at https://sam-bowman-heardle.vercel.app/

- **Daily puzzle:** one song a day, six guesses, new at midnight Central Time
- **More games:** some new every day, others to play any time, all on the Games page. See [Bonus games](SETUP.md#bonus-games)
- **Feedback** from every page, read with `npm run feedback`
- Streaks, stats and shareable results

## Where things are

- `src/components/` - what you see on screen
- `src/game.js`, `src/daily.js` - the daily puzzle's rules. Each other game has a file of its own beside them
- `src/games.js` - the list of games
- `src/world/` - the drawn sky and everyone in it
- `api/` - receives feedback on the published site
- `src/players/` - our own clips during the game, YouTube after it
- `src/settings/` - songs, calendar, settings, colors
- `tools/` - adding songs, checking and cutting audio
- `tests/` - run with `npm test`

Read the [design notes](DESIGN.md) before changing a page or making a game.

See the [setup guide](SETUP.md) for running, adding songs and publishing.

## Legal Notice

The audio download and album art scraping tools included in this repository are provided for convenience when working with music you legally own or have permission to use. 

**You are responsible for:**
- Ensuring you have rights or permission to use all music content
- Complying with YouTube, SoundCloud, and Deezer Terms of Service
- Respecting copyright laws in your jurisdiction
- Obtaining proper licenses before any public deployment

**This project is NOT intended for:**
- Piracy or unauthorized distribution of copyrighted material
- Commercial use without proper licensing
- Violating platform Terms of Service

By using the tools in this repository, you agree that the authors assume **no liability** for any misuse or legal violations.
