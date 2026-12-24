# Sam Bowman Heardle: setup guide

## Legal Notice

**READ THIS BEFORE DOWNLOADING AUDIO**

The tools provided in this repository (`tools/build_audio.mjs` and `tools/scrape_deezer.py`) are for **educational and personal use only**.

**You must ensure:**
- You own the rights to all music being downloaded
- You have explicit permission from copyright holders
- You are complying with all applicable laws and Terms of Service

**Using these tools to download copyrighted content without permission is illegal.** The authors assume no liability for misuse.

For safer alternatives:
- Use official streaming APIs (Spotify Web Playback SDK, YouTube IFrame API)
- Obtain proper licenses for public deployment
- Use Creative Commons or public domain music

---

## What you need

- **Node.js** 20 or newer, and **Python** 3.8 or newer
- **yt-dlp** and **ffmpeg**: `brew install yt-dlp ffmpeg` on a Mac, `choco install yt-dlp ffmpeg` on Windows
- **Vercel CLI**, only for publishing: `npm install -g vercel`

Then, once: `npm install`

## Run it on your computer

```bash
npm run dev
```

Open http://localhost:5173. `npm run dev-host` also lets phones on your Wi-Fi open it.

## Add new songs

See what is new, without changing anything:

```bash
npm run songs
```

Add everything it found:

```bash
npm run songs:add
```

That second command:

1. adds each new song to `src/settings/music.json`, using Deezer for the song list and YouTube for the link
2. gives it a place on the calendar (`src/settings/schedule.json`)
3. downloads it, checks it is the right recording, and cuts its clips
4. updates the album track lists and release dates the bonus games use (`src/settings/extras.json`)

It leaves today and the next 14 days exactly as they were, and prints the date to publish by.

If it suggests something you don't want, add the title to `neverAdd` in `tools/artist.json`.

## Check that songs have the right sound

`tools/build_audio.mjs` compares each YouTube video with Deezer's official 30-second preview. Right matches have scored 0.7 or more, and wrong ones 0.2 or less. It catches wrong videos, remixes swapped with originals, and livestreams.

```bash
npm run songs:check                                # show the last results
node tools/build_audio.mjs                         # do any new or changed songs
node tools/build_audio.mjs --only some-id --force  # redo one song
python3 tools/sync_music.py --repair               # find new links for removed videos
```

To fix a wrong song, change its `url` in `music.json` and run `node tools/build_audio.mjs`. If a video has talking before the music, add the start time to the link, like `&t=7s`.

The clips are in `public/audio/`. They are **not** in git, so keep a backup or rebuild them with the command above.

## Publish

```bash
vercel --prod
```

Run it from the project folder on a computer that has the clips. This is the only way to publish. Pushing to GitHub does nothing on purpose, because GitHub doesn't have the clips. If any clip is missing, the build stops with a list of what is missing, and the live site stays as it is.

**Size limit:** free Vercel accounts can upload 100 MB at a time. Each song takes about 0.43 MB. Check with `du -sh public/audio`.

## Bonus games

Every game is one entry in `src/games.js` and one file in `src/components/games/`. All of them are open to everyone, on the Games page. To hide one, take its entry out and publish.

To try the site on your computer and phone before publishing, run `npm run playtest` and open `http://localhost:4173`. For a phone on the same Wi-Fi, use the "Network" address it prints.

### Feedback

Every game, today's answer, Help and the Games page have a small feedback form: a few ratings and room for a note. Swear words are masked before anything is saved, and no name or address is kept.

Read it with:

```bash
npm run feedback
```

**While testing at home** (`npm run playtest`), it lands in the `feedback/` folder on this computer, along with how each round went.

**On the published site** it goes to a private Vercel Blob store. Set this up once, before publishing:

1. `vercel blob create-store heardle-feedback --access private`, and connect it to this project when asked.
2. To read it here: `vercel env pull .env.local --environment production`, then `npm run feedback`. That access runs out after about 12 hours; pull again when it does.
3. In the Vercel dashboard, under Firewall, add a rate limit of 10 requests a minute for the path `/api/feedback`.

Without the store nothing breaks: phones keep their feedback and try again on the next visit. The free plan takes about 2,000 messages a month and never charges; past that, storage pauses for 30 days and the game itself carries on.

"Sam or Matthew?" plays clips from the other Heardle's site, so publish both sites together.

### New songs in the bonus games

Most games pick up a new song by themselves. These need the full songs once, [uv](https://docs.astral.sh/uv/) (it fetches the Python packages by itself) and some patience:

```bash
node tools/build_audio.mjs --force --keep songs-full      # downloads the full songs
alias tool='uv run --python 3.12 --with demucs --with beat-this --with einops --with rotary-embedding-torch --with torchaudio --with python-stretch --with soundfile --with scipy python'
tool tools/build_game_audio.py songs-full                 # Stems
tool tools/build_drops.py songs-full --work songs-parts   # Call the Drop
tool tools/build_mashups.py songs-full --work songs-parts # Mashup, and the clips the hidden animal plays
```

Delete `songs-full` and `songs-parts` afterwards. Weekly Connections has its own hand-made puzzles in `src/settings/connections.json`; they start over when they run out.

### Pictures

`node tools/pictures.mjs` (while `npm run dev` runs) draws the picture under a shared link and the icons from the site's own artwork.

## Settings

`src/settings/settings.json`:

| Setting | What it does |
|---|---|
| `artist`, `hidden` | Which drawn world the site uses (`sam` or `matthew`), and who hides in it each day (`beluga` or `ghost`) |
| `heardle-name`, `site-url` | Name and address shown in the game and in shared results |
| `start-date`, `timezone` | Day 1, and whose midnight starts a new puzzle (Central Time). **Don't change these:** saved streaks depend on them |
| `guess-number`, `times`, `separator` | Number of guesses, seconds unlocked by each, and where the marks sit on the play bar |
| `now-playing` | What the lock screen shows while a clip plays |
| `related-heardles` | Links to the other Heardle |
| `links` | Where to hear the artist, shown behind the heart button |

`schedule.json` is the order of daily songs. Let `tools/schedule.mjs` edit it. Never remove a song from it: every day after that would shift.

## If something goes wrong

| Problem | Fix |
|---|---|
| "This build would not work" | It lists the problem and the command that fixes it |
| Downloads fail with 403 | Update yt-dlp, wait a few minutes, run the command again. It carries on where it stopped |
| A song has the wrong sound | Fix its link as described above |
| "SOUNDS DIFFERENT" for a song | Listen to the link. It is usually a remix or a different song |

## Making one for another artist

1. **Copy the project** and choose the look to start from: `"artist"` in `settings.json` is `"sam"` (night sky and castle) or `"matthew"` (dusk and clouds). Colors for both are at the top of `src/assets/base.css`, and the colors of the play bar are in `src/world/glass.js`.
2. **Name it.** In `settings.json`, change `heardle-name`, `site-url`, `now-playing`, `links`, `start-date` and `timezone`, and empty `related-heardles` (`[]`). Change the names and addresses in `index.html`, `package.json`, `public/site.webmanifest`, `public/robots.txt` and `public/sitemap.xml`. In `index.html`, remove the `google-site-verification` line.
3. **Name the artist** in `tools/artist.json`, with their number from their page on Deezer.
4. **Empty the old songs** in `src/settings/`: `music.json` (`[]`), `audio.json` (`{}`), `schedule.json` (`{"firstDay": 0, "order": []}`), `extras.json` (`{"albums": [], "together": [], "released": {}}`) and `game-audio.json` (`{"stems": [], "drops": [], "mashups": []}`).
5. **Add their songs** with `npm run songs:add`, and make the sounds for [the bonus games](#new-songs-in-the-bonus-games).
6. **Make what is made by hand:** the weekly puzzles in `connections.json` and the drawings of "Your sky" in `constellations.json` belong to the old artist. Take a game you have nothing for out of `src/games.js`.
7. Draw new [pictures](#pictures), run `npm test`, play every game, then publish.
