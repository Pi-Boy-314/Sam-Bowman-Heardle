// The star chart's small things, each a ready <svg> string. Wrap them in an element with class="ink" and set --ink and --plate.
import { art, ringed, butterfly, balloon, cloud, bank, wisp } from './bodies.js';
import { star, starPath, circle, line, ticks, scaleBar, mark, arc, pol, radial, arrow, text } from './ink.js';
import { figure, tally, alignment } from './symbols.js';
const wrap = (box, body, cls = '') => `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;

/** The six little bodies, one per try. Sam: Mercury to Saturn. Matthew: comet, butterfly, cloud, winged ship, galaxy, balloon. */
export const body = (who, i) => wrap('-16 -16 32 32', art[who].bodies[i % 6]);
export const bodyNames = (who) => art[who].names;
/** The big round body behind the play button: Sam's is a dark globe of crescents, Matthew's the cratered moon. Colors --core, --core-line. */
export const globe = (who) => wrap('-47 -47 94 94', art[who].core);
/** One symbol per game, in a circle, for any size from 44px. Unknown keys get a plain orbit. */
export const gameSymbol = (key, who) => figure(key, who);
/** kind: 'skip' an open circle, 'wrong' a crossed circle, 'right' a star, 'open' an outlined star. */
export const tryMark = (kind) => wrap('-12 -12 24 24', kind === 'open' ? star(0, 0, 10.5, 'line') : kind === 'right' ? star(0, 0, 10.5) : mark(kind, 0, 0, 7.5));
export const smallStar = () => wrap('-6 -6 12 12', star(0, 0, 5.6));
/** A map's scale bar, W by 12: one block for each of the 32 seconds, inked and blank by turns up to `solid`. Taller ticks at 1, 2, 4, 8, 16, 32. */
export function ruler(W, solid = 32, h = 12) {
  const s = W / 32, blocks = Array.from({ length: Math.ceil(solid / 2) }, (_, i) => `<path class="fill" d="M${i * 2 * s} ${h - 5}h${s}v5h${-s}z"/>`).join('');
  const tick = Array.from({ length: 33 }, (_, i) => `M${i * s} ${h}V${[0, 1, 2, 4, 8, 16, 32].includes(i) ? 0 : h - 5}`).join('');
  return `<svg viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" aria-hidden="true">${blocks}<path class="thin" d="M0 ${h - 5}H${W}M0 ${h}H${W}${tick}"/></svg>`;
}
export { art, ringed, butterfly, balloon, cloud, bank, wisp, star, starPath, circle, line, ticks, scaleBar, mark, arc, pol, radial, arrow, text, tally, alignment };
