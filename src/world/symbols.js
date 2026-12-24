// The smaller drawings: a figure for each game, the plate behind a finished round, and the tally of past rounds.
import { n, pol, arc, circle, line, radial, star, ticks, mark, arrow, text } from './ink.js';
import { art, ringed } from './bodies.js';

const at = (x, y, s, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
const moon = (r) => circle(0, 0, r, 'fill') + [[-0.4, -0.35, 0.24], [0.35, 0.1, 0.3], [-0.25, 0.5, 0.17]].map(([x, y, s]) => circle(x * r, y * r, s * r, 'bite')).join('');
const head = (x, y, deg) => `<path class="fill" transform="translate(${x} ${y}) rotate(${deg})" d="M0 -4.4L3.4 3.4H-3.4Z"/>`;

/** One figure per game, each about its own rules, in a 100 unit box. A game with no drawing yet gets a plain orbit. */
export function figure(key, artist) {
  const b = art[artist].bodies, o = ['versions', 'cover'].includes(key) ? [] : [circle(50, 50, 47, 'ground')];
  const f = {
    rapid() {
      o.push(circle(50, 50, 47, 'line'), circle(50, 50, 41.5, 'thin'), ticks(50, 50, 47, 0, 6, 59, (i) => (i % 5 ? 44 : 38)));
      for (let i = 0; i < 41; i += 2) o.push(`<path class="bar" stroke-width="5.5" d="${arc(50, 50, 44.2, i * 6, i * 6 + 6)}"/>`);
      o.push(circle(50, 50, 27, 'thin'), radial(50, 50, 0, 38, 246, 'heavy'), circle(50, 50, 2.6, 'fill'), star(...pol(50, 50, 27, 30), 6), star(...pol(50, 50, 27, 96), 6), mark('wrong', ...pol(50, 50, 27, 150), 4.4), star(...pol(50, 50, 27, 206), 6));
    },
    backwards() {
      o.push(circle(50, 50, 46, 'line'), circle(50, 50, 31, 'thin dash'), `<path class="heavy" d="${arc(50, 50, 31, 80, -150)}"/>`, head(...pol(50, 50, 31, -152), 120), at(...pol(50, 50, 31, 80), b[1], 1.1), `<path class="fill" d="M42 50L57 41.5V58.5Z"/>`);
    },
    speedrun() {
      const p = [[16, 68], [33, 30], [50, 58], [68, 22], [84, 50]];
      o.push(circle(50, 50, 46, 'line'), `<path class="line" d="M${p.map((q) => q.join(' ')).join('L')}"/>`, ...p.map(([x, y], i) => (i < 3 ? star(x, y, 8) : circle(x, y, 4, 'ground line'))));
    },
    versions() {
      o.push(circle(36, 50, 32, 'line ground'), circle(64, 50, 32, 'line dash'));
      let d = ''; for (let y = 26; y <= 74; y += 4) { const h = Math.sqrt(32 * 32 - (y - 50) ** 2), a = 64 - h, z = 36 + h; if (z > a) d += `M${n(a)} ${y}H${n(z)}`; }
      o.push(`<path class="thin" d="${d}"/>`, circle(36, 50, 2, 'fill'), circle(64, 50, 2, 'fill'));
    },
    duel() {
      o.push(circle(50, 50, 46, 'line'), arrow(50, 78, 8), arrow(50, 22, 92), at(27, 48, ringed(38)), at(73, 50, moon(12)));
    },
    timeline() {
      o.push(circle(50, 50, 46, 'line'), line(4.5, 58, 95.5, 58, 'line'), ticks(50, 50, 0, 0, 0, 0, () => 0));
      for (let x = 14; x <= 86; x += 6) o.push(line(x, 58, x, (x - 14) % 18 ? 62 : 67, 'thin'));
      o.push(at(32, 58, circle(0, 0, 9, 'ground') + b[1], 1.1), at(68, 58, circle(0, 0, 9, 'ground') + b[4], 1), line(50, 33, 50, 56, 'thin dash'), at(50, 26, b[3], 1.15), circle(50, 58, 2, 'fill'));
    },
    blip() {
      o.push(circle(50, 50, 46, 'line'));
      [8, 15.5, 23, 30.5, 38].forEach((r, i) => { const e = 11.25 * 2 ** i; o.push(circle(50, 50, r, 'thin dash'), `<path class="${i ? 'line' : 'line'}" d="${arc(50, 50, r, 0, e)}"/>`, radial(50, 50, r - 2.4, r + 2.4, e, 'line')); });
      o.push(line(50, 42, 50, 4, 'thin'), circle(50, 50, 3, 'fill'), circle(50, 42, 2.4, 'fill'));
    },
    oddone() {
      o.push(circle(50, 50, 46, 'line'), circle(50, 50, 30, 'thin'));
      [0, 90, 180, 270].forEach((a) => { const [x, y] = pol(50, 50, 30, a); o.push(circle(x, y, a === 90 ? 13 : 9, a === 90 ? 'ground line' : 'ground'), star(x, y, 11, a === 90 ? 'ground line' : 'fill')); });
    },
    cover() {
      o.push(`<path class="ground line" d="M12 12H88V88H12Z"/>`);
      for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) { const x = 17 + i * 6.6, y = 17 + j * 6.6, u = Math.abs(x - 50) / 26, v = Math.abs(y - 50) / 36, d = Math.sqrt(u) + Math.sqrt(v); o.push(circle(x, y, d < 1.02 ? 3.1 : d < 1.3 ? 1.9 : 0.8, 'fill')); }
    },
    connections() {
      o.push(circle(50, 50, 46, 'line'));
      const p = (i) => [26 + (i % 4) * 16, 26 + (i >> 2) * 16];
      [[0, 1, 5, 8], [2, 3, 7, 6], [4, 9, 12, 13], [10, 11, 15, 14]].forEach((q, i) => { o.push(`<path class="${i < 1 ? 'heavy' : 'thin'}" d="M${q.map((v) => p(v).join(' ')).join('L')}"/>`); q.forEach((v) => o.push(i < 1 ? star(...p(v), 6.4) : circle(...p(v), 2.6, 'ground line'))); });
    },
  }[key];
  if (f) f(); else o.push(circle(50, 50, 46, 'line'), circle(50, 50, 26, 'thin'), at(...pol(50, 50, 26, 40), b[4]));
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${o.join('')}</svg>`;
}

/** A finished round. The cover is the central body. Won: every planet lines up. Lost: they stay scattered. */
export function alignment(W, H, artist, state) {
  const wide = W > 760, c = wide ? Math.min(H - 60, 340) : Math.min(H - 30, W * 0.4), left = wide ? 64 : 16, cx = left + c / 2, cy = H / 2, k = wide ? 2.5 : 1.12;
  const r0 = c * 0.7071 + (wide ? 34 : 14), r5 = W - (wide ? 84 : 24) - cx, o = [], low = (wide ? 78 : 36), sway = [-0.66, 0.56, -0.3, 0.72, 0.3, -0.6];
  o.push(line(left + c, cy, W - 6, cy, state.won ? 'heavy' : 'thin dash'), line(W - 6, cy - 6, W - 6, cy + 6, 'line'));
  for (let i = 0; i < 6; i++) {
    const r = r0 + (r5 - r0) * i / 5, t = state.tries[i], deg = (y) => 90 + Math.asin(y / r) * 57.2958;
    o.push(circle(cx, cy, r, t ? 'line' : 'thin dash'));
    if (t) o.push(mark(t.kind, ...pol(cx, cy, r, state.won ? deg(low) : 90), (wide ? 11 : 6.6)));
    const [x, y] = pol(cx, cy, r, state.won ? 90 : deg(sway[i] * H / 2));
    o.push(`<g transform="translate(${x} ${y}) scale(${k})"><circle class="ground" r="${state.won ? (wide ? 8.6 : 7.8) : 0}"/>${art[artist].bodies[i]}</g>`);
  }
  o.push(`<g id="hand" class="hand" opacity="0">${line(cx, cy - r0 + 8, cx, cy - r5 - 60, 'line')}</g>`);
  return { left, top: cy - c / 2, size: c, cx, cy, svg: `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${o.join('')}</svg>` };
}

/** How many rounds ended on each try: measured lines, today's topped with a star. */
export function tally(W, H, list, today) {
  const max = Math.max(...list), step = (W - 20) / (list.length - 1), base = H - 19, o = [line(0, base, W, base, 'line')], fs = H > 130 ? 15 : 12.5;
  list.forEach((v, i) => {
    const x = 10 + i * step, y = base - (base - 26) * v / max, on = i === today;
    o.push(line(x, base, x, y, on ? 'heavy' : 'line'), on ? star(x, y, 8) : circle(x, y, 2.4, 'fill'), text(x, y - (on ? 11 : 7), v, 'np mid', fs), text(x, H - 4, i === 6 ? 'X' : i + 1, `np mid ${on ? 'bold' : ''}`, fs + 1));
  });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${list.map((v, i) => `${i === 6 ? 'Missed' : `Try ${i + 1}`}: ${v}`).join(', ')}">${o.join('')}</svg>`;
}
