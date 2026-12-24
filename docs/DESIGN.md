# Design notes

Read this before making or changing any page or game for Sam Bowman Heardle or Matthew Parker Heardle. Both games share this design and this file.

Working example: `design-lab/r3-pick/` (kept on the owner's computer, not in git). When these notes and the example disagree, follow the notes.

## The idea in one line

A plain, clear daily puzzle, standing in front of a beautiful sky.

- **Puzzle first.** It should read like a good newspaper puzzle: rows, boxes, one main button.
- **World second.** One illustrated sky lives behind every page. It rewards you by changing. It never competes with the game.
- **Small figure, big world.** The person or knight is small, and the sky is large and mostly empty.

## The five rules

1. **The game is clearer than the art.** Time left, answers and the main button are the strongest things on the page. If a decoration pulls the eye first, make it quieter or remove it.
2. **Words sit on something solid, or on open sky.** Text goes on a solid box. The only text allowed straight on the sky is the page header, a page's large title and a game's clock line, and only where there are no clouds behind it.
3. **Tidy, not compact.** Give things room and line them up. If it doesn't fit, take something out. Don't shrink it.
4. **One look is enough.** Anyone should know what a symbol or screen is without studying it. One idea per symbol, and one main action per screen.
5. **Little rewards make it feel alive.** A right answer lights a window. Time passing turns night into day. Small, quick, and always caused by the player.

## Already tried and turned down

| Don't | Why |
|---|---|
| Round grey cards, pill buttons, emoji as icons | "Feels like playdoh design" |
| One accent color on black | Generic |
| Dials, orbits or maps as the timer | "Really busy" |
| Artwork filling the screen with the game on top | "The game gets lost in it" |
| Rainbow colors at full strength on bars | Too loud. Use the faded set |
| A patch of night sky behind the clock during the day | Looks like a mistake. Turn the text dark instead |
| A search box that jumps when you type | Annoying. It never moves |
| A decorated play button | It has to look like a play button |
| Ghosts in Sam's game | Not his world. A beluga whale hides there instead (`"hidden"` in `settings.json`). Fine in Matthew's |
| Castles floating in the air | Everything stands on a cloud or on the ground |

## The two worlds

| | Sam Bowman | Matthew Parker |
|---|---|---|
| Starts at | Night | First light |
| Lives there | Knight in white with a red plume, castle with stained glass, ringed planet | Traveler with a yellow backpack, balloon |
| Sky details | Gold stars, thin constellations, planets from the Atlas covers | Cream stars, butterfly, balloon, swirl |
| Main color | Gold | Peach |

Stained glass uses all seven colors: red, orange, yellow, green, blue, indigo, violet. Each will get its own song, so never leave one out.

## Colors

Always use the names. Never write a new color into a page.

| Name | Used for | Sam | Matthew |
|---|---|---|---|
| `--page` | Boxes, plain buttons, page color | `#0a1326` | `#14253a` |
| `--filled` | Answers you can press, used rows | `#16243f` | `#1f3a54` |
| `--border` | Box edges | `#3c4b6b` | `#4b6b82` |
| `--field` | Edge of a text box | `#7c89a8` | `#7d9db2` |
| `--well` | Empty part of a bar | `#2a3a5c` | `#33536d` |
| `--text` | Main text | `#fff8e6` | `#fff3e2` |
| `--quiet` | Second-level text | `#b7bfd0` | `#bccfd6` |
| `--ink` | Symbols, scores in lists, clock bar | `#f0d793` | `#ffe3c2` |
| `--main` | The one main button | `#f0d793` | `#f3a07a` |
| `--on-main` | Text on the main button | `#0a1326` | `#14253a` |
| `--right` | Right answer, with white text and a tick | `#2b7d4a` | same |
| `--wrong` | Wrong answer, with white text and a cross | `#a5322b` | same |
| `--wrong-light` | Wrong marks and messages on dark | `#ff9d8c` | same |

- Color never carries meaning alone. Right and wrong always have a tick or a cross too.
- One `--main` button per screen.
- Text on the sky is `--text` at night. When the sky behind it gets light it turns navy (`#0a1326`). `sky.light(y)` tells you when: above `0.19`, use navy.
- The last ten seconds: `#ffb37a` on a dark sky, `#8f1f14` on a light one.

## Type

Libre Franklin for everything, with numbers of equal width (`font-variant-numeric: tabular-nums`).

| Where | Size | Weight |
|---|---|---|
| Clock number | 52px, 68px on a computer | 800 |
| Final score | 72px | 800 |
| Page title | 30 to 32px | 800 |
| Card title | 26px | 800 |
| Section title | 22px | 800 |
| Game name in a list | 18px | 700 |
| Buttons and text boxes | 17px | 700, text boxes 400 |
| Answers | 17px | 600 |
| Reading text | 16px | 400 |
| Second-level text | 15px | 400 |
| Smallest allowed | 14px | |

Text boxes must be 16px or larger, or iPhones zoom in. Write titles exactly as the artist does: "PERSEPHONE", "hero".

## Shapes and spacing

- Corners: 3px on buttons, rows and answers, 4px on cards. The play button is the only round one.
- Edges: 1px. The active row or text box gets 2px in `--text`.
- No shadows, glows, glass blur or gradients on game parts. Those belong to the sky.
- Page edge 16px. Widest column 560px, or 520px for the puzzle on a computer. The games list goes to 640px.
- Card padding 20px. Between cards 12px, between rows 6 to 8px, between buttons 10px.
- Buttons and text boxes 48px tall. Answers 40 to 52px. Nothing you tap is under 40px.

## Pieces to reuse

Use these before inventing something. A new game should need at most one new piece.

| Piece | What it looks like |
|---|---|
| **Header** | Name and number at left. Games, Stats and Help at right as plain words. See-through in timed games |
| **Row** | One per try: symbol, song, and the time at right. Current row has the bright edge |
| **Play button** | Solid `--main` circle, 80px, dark triangle, dark ring around it. A thin ring pulses until first use |
| **Glass bar** | Time already heard, as faded stained glass panes. For listening, not for countdowns |
| **Clock** | One line on the open sky: score left, big seconds in the middle, best at right. Plain 8px bar under it |
| **Answers** | Full-width boxes, text at left. Keys 1 to 6 on a computer, shown as small key caps |
| **Text box** | Never moves. Its list opens above it on the puzzle, below it in a race |
| **Switch** | Name, a short line under it, square switch at right |
| **Start card** | Name, 2 to 4 short lines of rules, best score, options. Then Start and All games below |
| **End card** | One big number and a word. "New best" if it is. Then Play again and All games |
| **Next song in** | Small solid box with a live 3, 2, 1 after a miss |
| **Game in a list** | Symbol, name, one-line pitch, score or state at right |

Order on a phone, top to bottom: header, clock or tries, picture, answers, main button. The thumb gets the bottom.

## Every game is built on the puzzle or on Rapid

The owner, on the first versions: "some games don't look like the others and don't fit in the site." So a new game starts as one of these two pages and changes as little as it can. Never invent a box size, font size, badge, marker for lives or "picked" look for one game.

**Puzzle page** (daily games): `PuzzleBoard`. Try rows 36 to 46px, 80px play button, the deck (67px: glass bar and one line of text), the 48px search box, Skip and Submit. Backwards and Stems only change the words and the panes of the bar. Blurry Cover keeps everything but turns the six rows into one row of six.

**Rapid page** (all others), from top to bottom:

| Piece | Rule |
|---|---|
| Top line | `ClockLine`. Left: points, or "3 misses left". Middle, 52px: the one number that matters (seconds, `3/8`, songs placed). Right: "Best 12". The bar under it: time, progress or misses left. `:hurry="false"` when it is no clock |
| Said in the picture | `.count` (big number and a word) or `.said` (a sentence). Nothing else floats there |
| Question | `.about` |
| Answers | `AnswerList` or `.choices`: 52px rows, 17px/600, 8px apart, number key at the left |
| Picked, not yet checked | class `chosen`: light box, dark words |
| Buttons below | `.btn`, `.pair` or `.three` as a direct child of `main`; add `has-button` to `main` when six answers and a button must fit |
| Play one clip in a list | `.hear`, 40px |
| Songs in a card | `.song-rows` |
| Start and end | `StartCard`, `EndCard` |
| A flag to report one song or clip | `SongReport` (with `from` and `clip`, the player never gets it again) |

**When the answers are not titles**, they fill the same place and keep the same top line: windows (Pairs), two covers (Showdown), the pieces of one cover (Broken Glass). They still use the `chosen` look, the same radius and gaps, and never make the page scroll.

Check a new game by photographing it next to `#puzzle` and `#rapid` at the same size. The edges of the boxes must line up.

## Playing rules shared by all games

- A miss locks answers for 3 real seconds with a live 3, 2, 1. The clock keeps running and never jumps.
- After a right answer the next question comes in about a third of a second.
- Always show the right answer after a miss.
- Enter does the obvious thing: pick the marked song, submit, or start.
- Number keys answer on a computer. Don't mention keys on a phone.
- Options such as hard mode are off to begin with. Remember the choice, and keep a separate best score.
- Sound starts only after a tap. iPhones block it otherwise. Use the shared player.
- Never give the answer away: not in the page title, file names, alt text or anything hidden on the page. Never give away the day's song in another game before it has been played.

## The sky

One scene stays behind every page and is never redrawn between pages. Moving to another page moves the camera, so don't make a page with its own background.

```js
const sky = stageFor(who);          // 'sam' or 'matthew'
sky.look(y, { clear });             // put the horizon at y. clear: keep clouds out above this height
sky.stand(x, y, size);              // where the figure stands
sky.pose('listen');                 // stand, listen, delight, puzzled, sleep
sky.hour(t);                        // 0 night, 0.5 first light, 1 day. sky.rest is the artist's normal hour
sky.level(n);                       // 0 to 5: how much of the castle or sky is revealed
sky.glass(n);                       // timed games: how many windows are lit. null when you leave
sky.open();                         // the big finish
sky.light(y);                       // how light the sky is at y, 0 to 1
sky.playing(true);                  // gentle sway while music plays
```

- **Timed games** go from night to day across the round. Keep the opening between clock and answers for the picture.
- **Daily games** stay at the artist's normal hour and open up on a win.
- **Lists and reading pages** look up into the high sky, with the figure small in a corner.
- Leave the middle open. The figure goes left and the castle or balloon goes right.
- Clean up when you leave: `sky.glass(null)`, stop timers, remove key listeners.

The world has a life of its own. Keep these rare, and never behind a running clock:

- Snow in December, tonight's real moon in the high sky, one great star from December 17 to January 6.
- A shooting star every minute or so. Tapped, it breaks into the seven window colors.
- Tapped, the figure waves (`sky.tap`; a tap on the open sky is passed on by `src/sky.js`).
- Naming the song sends pieces of colored glass up from the clouds. Only for a win (`open()` with the pose `delight`).

### Drawing new artwork

- Flat shapes in 3 or 4 tones, with one thin bright edge where the light hits. No outlines all the way around, no 3D shading, no soft airbrush.
- Everything is drawn in code as SVG, so it stays sharp and can change with the hour. Give new artwork night, first light and day colors (`HOURS` in `clouds.js`).
- Light comes from the sun or moon in the middle, so edges facing the middle are bright.
- Everything stands on something. Show the base sitting in the cloud, with cloud in front of it.
- Closer means darker and more detailed. Farther means paler and simpler.
- It must read as what it is at 60px tall. Check it small before adding detail.

### Symbols

- Drawn in a 100 by 100 box, usually inside one ring, in `--ink`. One idea, 1 to 5 shapes, readable at 40px.
- Use the shapes in `ink.js`. Look at `games.js` for the set, and match its line weights.
- Test: show it without its label. If it takes more than a second to guess, draw it again.

## Movement

- Answers and buttons: 0.15 seconds. Page changes: 0.5. Camera: 1.5. The win: about 2.
- Movement never delays the player and never moves something they are about to tap.
- Only one thing loops at a time, and slowly.
- With reduced motion turned on, everything simply appears.

## Words

- Short and plain. "Pick its title from six." "A miss locks you out for 3 seconds."
- Buttons say what happens: Start, Submit, Skip, Play again, Share result.
- Say "song", "try", "right" and "best". Avoid "track ID", "round over", "incorrect", "high score".
- No exclamation marks, no emoji in the page, no jokes at the player's expense. Emoji squares are fine in shared results.
- Kind when they lose: "Not this time".

## Sizes to check

| Screen | Size |
|---|---|
| Small iPhone | 320 × 568, 375 × 548 |
| Normal iPhone in Safari | 390 × 664 |
| iPhone on its side | 844 × 390 |
| iPad | 820 × 1180 |
| Computer | 1280 × 800, 1920 × 1080 |

A game never scrolls while you play it. Start cards, results and lists may scroll. The page also has to work with a phone keyboard open, so put the text box and its list above the keyboard.

## Before calling it done

- [ ] You can tell what to do within three seconds
- [ ] The clock, answers and main button stand out more than the art
- [ ] Every word is readable at night, first light and day
- [ ] Both artists look right, with long titles and odd ones such as "(>_<) sad shade of blue ~ interlude"
- [ ] All the sizes above fit, with nothing cut off
- [ ] Works by tap, mouse and keyboard, with a visible focus outline and names for screen readers
- [ ] Start, play, miss, win, lose, play again and leave halfway all work, with no sound left playing
- [ ] Scores are still there after a reload
- [ ] Nothing gives away an answer
- [ ] No errors in the browser console

## Scoring a game

For the reviewer. The reviewer never built what they score, and plays it before scoring. 1 to 10 each:

| | A 10 means |
|---|---|
| **Fun** | You want another round straight away |
| **Clear** | Nobody needs the rules explained |
| **Tidy** | Calm, lined up, with room to breathe |
| **Belongs** | Looks and moves like the main puzzle |
| **Alive** | Small rewards at the right moments |
| **Solid** | Nothing breaks on any screen or with odd input |

**Pass:** 8 or more in every row. Below that, name the three changes that would help most, each with a place and a fix. Report what you saw, not guesses.

## Brief for a sub-agent

Copy this, fill it in, and send nothing else. One agent makes one game.

```text
Read docs/DESIGN.md first and follow it. Then build: <game>.
Play: <two or three sentences: what you hear or see, what you do, how it ends>
How often: <daily, weekly or any time>
Data: <files and fields it uses>
Start from: <the closest finished game>
Your files: <only these may change>
Reuse: <pieces from the list>. One new piece allowed: <what>
Sky: <hour, pose and reward>
Check with: <command>. Then run the "Before calling it done" list.
Don't: install packages, download audio, deploy, commit, or change shared files.
Report in under 150 words: what works, what doesn't, and anything shared you needed changed.
```
