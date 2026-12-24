import { calm } from '../prefs.js';
// Drafting tools: every line on the chart comes from here. Angles are in degrees, clockwise from 12 o'clock.
export const n = (v) => +v.toFixed(2);
export const pol = (cx, cy, r, deg) => [n(cx + r * Math.sin(deg * Math.PI / 180)), n(cy - r * Math.cos(deg * Math.PI / 180))];
export const clamp = (lo, v, hi) => Math.max(lo, Math.min(v, hi));
export const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function arc(cx, cy, r, a, b) {
  const [x, y] = pol(cx, cy, r, a);
  if (Math.abs(b - a) > 359.9) { const [u, v] = pol(cx, cy, r, a + 180); return `M${x} ${y}A${n(r)} ${n(r)} 0 1 1 ${u} ${v}A${n(r)} ${n(r)} 0 1 1 ${x} ${y}`; }
  const [u, v] = pol(cx, cy, r, b);
  return `M${x} ${y}A${n(r)} ${n(r)} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${u} ${v}`;
}
export const line = (x1, y1, x2, y2, c = '') => `<path class="${c}" d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}"/>`;
export const radial = (cx, cy, r1, r2, deg, c = '') => line(...pol(cx, cy, r1, deg), ...pol(cx, cy, r2, deg), c);
export const circle = (x, y, r, c = '') => `<circle class="${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
export const text = (x, y, s, c = '', size, more = '') => `<text class="${c}" x="${n(x)}" y="${n(y)}" font-size="${n(size)}" ${more}>${s}</text>`;

/** The four-point star of Sam's covers: 1 wide to 1.62 tall, sides curving in. `h` is half its height. */
export function starPath(x, y, h, w = h / 1.62, k = 0.2) {
  const q = (cx, cy, ex, ey) => `Q${n(x + cx)} ${n(y + cy)} ${n(x + ex)} ${n(y + ey)}`;
  return `M${n(x)} ${n(y - h)}${q(w * k, -h * k, w, 0)}${q(w * k, h * k, 0, h)}${q(-w * k, h * k, -w, 0)}${q(-w * k, -h * k, 0, -h)}Z`;
}
export const star = (x, y, h, c = 'fill') => `<path class="${c}" d="${starPath(x, y, h)}"/>`;

/** A map's scale bar bent round a circle: one block a second, inked and blank by turns. */
export function scaleBar(cx, cy, r, w, from, step, count, first = 0) {
  let solid = '';
  for (let i = 0; i < count; i++) if ((i + first) % 2 === 0) solid += arc(cx, cy, r, from + i * step, from + (i + 1) * step);
  const end = from + count * step, full = count * step > 359.9;
  return `<path class="bar-ground" stroke-width="${n(w)}" d="${arc(cx, cy, r, from, end)}"/><path class="bar" stroke-width="${n(w)}" d="${solid}"/>`
    + `<path class="thin" d="${arc(cx, cy, r - w / 2, from, end)}${arc(cx, cy, r + w / 2, from, end)}"/>`
    + (full ? '' : radial(cx, cy, r - w / 2, r + w / 2, from, 'thin') + radial(cx, cy, r - w / 2 - 3, r + w / 2 + 3, end, 'line'));
}
/** Ticks round a limb. `inner(i)` is a tick's inner radius, or 0 to leave it out. */
export function ticks(cx, cy, outer, from, step, count, inner, c = 'thin') {
  let d = '';
  for (let i = 0; i <= count; i++) { const r = inner(i); if (r) { const [a, b] = pol(cx, cy, outer, from + i * step), [u, v] = pol(cx, cy, r, from + i * step); d += `M${a} ${b}L${u} ${v}`; } }
  return `<path class="${c}" d="${d}"/>`;
}
/** A vertical rule that ends in an arrow, as on the Atlas cover. */
export const arrow = (x, y1, y2) => { const s = y2 < y1 ? 1 : -1; return line(x, y1, x, y2, 'thin') + `<path class="fill" d="M${n(x)} ${n(y2 - 1 * s)}L${n(x - 2.6)} ${n(y2 + 6 * s)}L${n(x + 2.6)} ${n(y2 + 6 * s)}Z"/>`; };

/** How a try went: an engraved cross for a miss, an open circle for a skip, a star for the answer. */
export function mark(kind, x, y, r) {
  if (kind === 'right') return `<g class="mark">${circle(x, y, r * 1.15, 'ground')}${star(x, y, r * 1.6)}</g>`;
  const k = r * 0.5;
  return `<g class="mark">${circle(x, y, r, 'ground line')}${kind === 'wrong' ? `<path class="heavy" d="M${n(x - k)} ${n(y - k)}L${n(x + k)} ${n(y + k)}M${n(x + k)} ${n(y - k)}L${n(x - k)} ${n(y + k)}"/>` : ''}</g>`;
}

/** Runs step(0..1) for `ms`, eased; at once when the player prefers less motion. Returns a stop function. */
export function tween(ms, step, done = () => {}) {
  if (calm()) { step(1); done(); return () => {}; }
  const t0 = performance.now(); let id;
  const run = (t) => { const p = clamp(0, (t - t0) / ms, 1); step(1 - (1 - p) ** 3); if (p < 1) id = requestAnimationFrame(run); else done(); };
  id = requestAnimationFrame(run);
  return () => cancelAnimationFrame(id);
}

/** Calls fn after `el` changes size. Returns a stop function. */
export function onResize(el, fn) {
  let w = el.clientWidth, h = el.clientHeight, id;
  const watch = new ResizeObserver(() => { cancelAnimationFrame(id); id = requestAnimationFrame(() => { if (w === el.clientWidth && h === el.clientHeight) return; w = el.clientWidth; h = el.clientHeight; fn(); }); });
  watch.observe(el);
  return () => { cancelAnimationFrame(id); watch.disconnect(); };
}

/** Shrinks a plate of radius R until a small disc fits off its corner, clear of both the plate and the page.
    `up` is the room above the plate's center; `size(R)` is the disc's radius. Returns [R, { r, dx, dy }]. */
export function withCorner(W, up, R, size) {
  let spot = null;
  for (; R > 60 && !spot; R -= spot ? 0 : 2) spot = corner(W, up, R, size(R));
  return [Math.max(R, 60), spot ?? { r: 34, dx: 0, dy: 0 }]; // the page has no size yet, and will be drawn again when it has
}
function corner(W, up, R, r) {
  const away = R + r + 7, mx = W / 2 - 7 - r, my = up - 4 - r;
  let dx = Math.min(away * Math.SQRT1_2, mx), dy = Math.sqrt(away * away - dx * dx);
  if (dy > my) { dy = Math.max(0, my); dx = Math.sqrt(away * away - dy * dy); }
  return dx <= mx + 0.5 ? { r, dx, dy } : null;
}
