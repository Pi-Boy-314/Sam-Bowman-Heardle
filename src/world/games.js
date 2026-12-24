// The game symbols of round two: one plain idea each, readable at a glance from 40px. "Original or Remix?" and "Sam or Matthew?" stay as they were.
import { circle, line, star, starPath } from './ink.js';
import { figure } from './symbols.js';
const ring = circle(50, 50, 46, 'line'), dot = (x, y, r) => circle(x, y, r, 'fill'), solid = (d) => `<path class="fill" d="${d}"/>`;
const pill = (x, h, w = 7, y = 50) => `<rect class="fill" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${w / 2}"/>`;
let id = 0;
const DRAW = {
  // a stopwatch, a third of it gone
  rapid: () => circle(50, 55, 40, 'line') + solid('M43 4H57V10H43Z') + line(50, 10, 50, 15, 'heavy') + line(80, 25, 85, 20, 'heavy') + solid('M50 55V25A30 30 0 0 1 76 70Z'),
  // press play
  daily: () => ring + solid('M38 28L74 50L38 72Z'),
  // a night with one bright star
  sky: () => ring + star(46, 54, 26) + dot(74, 30, 4) + dot(24, 30, 3) + dot(76, 70, 3),
  // rewind
  backwards: () => ring + solid('M50 50L72 35V65ZM26 50L48 35V65Z'),
  // a small ghost
  ghost: () => ring + '<path class="line" d="M32 75V46a18 18 0 0 1 36 0V75L59 68L50 75L41 68Z"/>' + dot(43, 47, 4) + dot(57, 47, 4),
  // a small whale
  beluga: () => ring + '<path class="line" d="M17 55C16 51 18 48 22 47C21 36 30 29 41 30C55 31 66 38 75 47C78 42 80 37 86 34C88 40 86 45 81 49C86 51 88 55 87 60C81 60 77 57 74 54C65 62 54 68 42 68C30 68 19 63 17 55Z"/><path class="line" d="M44 60C43 67 46 73 52 76C56 71 56 65 53 60"/>' + dot(34, 47, 3.4),
  // a record with the wind behind it
  speedrun: () => circle(60, 50, 37, 'line') + circle(60, 50, 24, 'thin') + dot(60, 50, 11) + circle(60, 50, 2.5, 'ground') + line(8, 32, 22, 32, 'heavy') + line(2, 50, 16, 50, 'heavy') + line(8, 68, 22, 68, 'heavy'),
  // three moments on a line, the newest one filled
  timeline: () => ring + line(4, 50, 96, 50, 'line') + circle(24, 50, 8, 'ground line') + circle(50, 50, 8, 'ground line') + dot(76, 50, 9),
  // one short sound in the silence
  blip: () => ring + dot(20, 50, 3) + dot(34, 50, 3) + pill(50, 46, 8) + dot(66, 50, 3) + dot(80, 50, 3),
  // three alike and one that is not
  oddone: () => ring + circle(35, 35, 10, 'line') + circle(65, 35, 10, 'line') + circle(35, 65, 10, 'line') + star(65, 65, 15),
  // a cover still out of focus
  cover: () => { const n = `soft${++id}`; return `<defs><radialGradient id="${n}"><stop offset=".25" style="stop-color:var(--ink)"/><stop offset="1" style="stop-color:var(--ink);stop-opacity:0"/></radialGradient></defs><rect class="line" x="8" y="8" width="84" height="84" rx="4"/><circle cx="50" cy="50" r="34" style="fill:url(#${n})"/>`; },
  // four stars that belong together
  connections: () => ring + '<path class="line" d="M30 34L62 26L74 60L42 72Z"/>' + [[30, 34], [62, 26], [74, 60], [42, 72]].map(([x, y]) => star(x, y, 10)).join(''),
  // the layers of a song
  stems: () => ring + pill(29, 22) + pill(43, 44) + pill(57, 32) + pill(71, 52),
  // one song plus another
  mashup: () => ring + circle(28, 50, 11, 'line') + line(44, 50, 56, 50, 'heavy') + line(50, 44, 50, 56, 'heavy') + dot(72, 50, 11),
  // it builds, and then
  drop: () => ring + pill(22, 10) + pill(34, 20) + pill(46, 32) + dot(68, 50, 14),
  // two halves of one record
  match: () => ring + solid('M46 24A26 26 0 0 0 46 76Z') + '<path class="line" d="M54 24A26 26 0 0 1 54 76Z"/>',
  // two windows, one of them lit
  pairs: () => ring + solid('M24 72V42Q24 32 36 26Q48 32 48 42V72Z') + '<path class="line" d="M54 72V42Q54 32 66 26Q78 32 78 42V72Z"/>',
  // a cover in pieces
  glass: () => '<rect class="line" x="10" y="10" width="80" height="80" rx="4"/>' + solid('M10 10H56L40 48L10 40Z') + '<path class="line" d="M56 10L40 48L10 40M40 48L58 64L90 46M58 64L48 90"/>',
  // two meet, one goes on
  showdown: () => ring + '<path class="line" d="M24 32H46V68H24M46 50H58"/>' + star(72, 50, 14),
  // look closely
  hunt: () => circle(42, 42, 32, 'line') + line(65, 65, 88, 88, 'heavy') + star(42, 42, 15),
  // a page of the calendar
  year: () => '<rect class="line" x="12" y="18" width="76" height="72" rx="4"/>' + line(12, 36, 88, 36, 'line') + line(32, 10, 32, 24, 'heavy') + line(68, 10, 68, 24, 'heavy') + star(50, 63, 17),
  // two links of a chain
  links: () => '<g transform="rotate(-35 50 50)"><rect class="heavy" x="8" y="36" width="50" height="28" rx="14"/><rect class="heavy" x="42" y="36" width="50" height="28" rx="14"/></g>',
};
export const gameIcon = (key, who) => (DRAW[key] ? `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${DRAW[key]()}</svg>` : figure(key, who));
export const gameKeys = Object.keys(DRAW);
