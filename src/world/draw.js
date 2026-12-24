// Drawing tools. Every shape in the two worlds is drawn from these: tapered limbs, leaves, ferns, puffs of cloud.
export const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const n1 = (n) => Math.round(n * 10) / 10;
export const pt = (x, y) => `${n1(x)} ${n1(y)}`;
export const path = (d, fill, more = '') => (d ? `<path d="${d}" fill="${fill}" ${more}/>` : '');
export const line = (d, stroke, w, more = '') => (d ? `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>` : '');

/** A smooth curve through points. */
export function curve(p, closed = false) {
  const at = (i) => (closed ? p[(i + p.length) % p.length] : p[clamp(i, 0, p.length - 1)]);
  let d = 'M' + pt(...p[0]);
  for (let i = 0; i < p.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${pt(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6)} ${pt(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6)} ${pt(...c)}`;
  }
  return closed ? d + 'Z' : d;
}
/** Read a smooth curve of [key, value] stops at `k`. */
export function follow(stops, k) {
  let i = 0; while (i < stops.length - 2 && k > stops[i + 1][0]) i++;
  const v = (j) => stops[clamp(j, 0, stops.length - 1)][1], t = clamp((k - stops[i][0]) / (stops[i + 1][0] - stops[i][0]));
  const [a, b, c, e] = [v(i - 1), v(i), v(i + 1), v(i + 2)];
  return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3);
}
/** A line that has thickness: half-widths `ws` along the points `p`. `side` keeps only part of it, for a lit edge. */
export function limb(p, ws, from = -1, to = 1) {
  const L = [], R = [];
  p.forEach((c, i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l;
    L.push([c[0] + nx * ws[i] * from, c[1] + ny * ws[i] * from]); R.push([c[0] + nx * ws[i] * to, c[1] + ny * ws[i] * to]);
  });
  return curve([...L, ...R.reverse()], true);
}
/** One pointed leaf. */
export function leaf(x, y, a, len, w = .34, bend = 0) {
  const c = Math.cos(a), s = Math.sin(a), q = (u, v) => pt(x + c * u - s * v, y + s * u + c * v);
  return `M${n1(x)} ${n1(y)}C${q(len * .25, -len * w)} ${q(len * .65, -len * w * .8 + bend * len)} ${q(len, bend * len)}C${q(len * .6, len * w * .75 + bend * len)} ${q(len * .22, len * w)} ${pt(x, y)}Z`;
}
const half = (x, y, a, len, w, bend) => {
  const c = Math.cos(a), s = Math.sin(a), q = (u, v) => pt(x + c * u - s * v, y + s * u + c * v);
  return `M${n1(x)} ${n1(y)}C${q(len * .25, -len * w)} ${q(len * .65, -len * w * .8 + bend * len)} ${q(len, bend * len)}Q${q(len * .5, bend * len * .2)} ${pt(x, y)}Z`;
};
/** A stem of paired leaves, each split along its rib into a lit and a shaded half. */
export function sprig(r, x, y, a, len, pairs, size, [dark, lit, stem], droop = .5) {
  const p = [[x, y]], n = pairs + 1; let ang = a, D = '', L = '', V = '';
  for (let i = 1; i <= n; i++) { ang += droop / n; p.push([p[i - 1][0] + Math.cos(ang) * len / n, p[i - 1][1] + Math.sin(ang) * len / n]); }
  for (let i = 1; i <= n; i++) {
    const [px, py] = p[i], dir = Math.atan2(py - p[i - 1][1], px - p[i - 1][0]), s = size * (.72 + .4 * Math.sin((i / n) * Math.PI)) * (.9 + r() * .2);
    for (const k of i === n ? [0] : [-1, 1]) {
      const la = dir + k * (.95 + r() * .25), b = k * -.08 + (r() - .5) * .08;
      D += leaf(px, py, la, s, .33, b); L += half(px, py, la, s, .33, b);
      V += `M${pt(px, py)}L${pt(px + Math.cos(la) * s * .9, py + Math.sin(la) * s * .9)}`;
    }
  }
  return path(D, dark) + path(L, lit) + line(curve(p), stem, Math.max(1, size * .05));
}
/** A tree: a trunk that leans and forks into real branches. Returns its shape, its lit edge and its twig ends. */
export function tree(r, { x, y, h, w, lean = 0, depth = 3, spread = .75, first = .4, kids = 3, light = 1, up = .05, flare = 1.7 }) {
  let d = '', lit = ''; const tips = [];
  const grow = (x0, y0, a, len, w0, k) => {
    const n = k ? 5 : 8, p = [[x0, y0]], ws = [w0]; let ang = a;
    for (let i = 1; i <= n; i++) {
      ang += (r() - .5) * (k ? .34 : .13) + (-Math.PI / 2 - ang) * (k ? up : .04);
      p.push([p[i - 1][0] + Math.cos(ang) * len / n, p[i - 1][1] + Math.sin(ang) * len / n]);
      ws.push(Math.max(.35, w0 * (1 - (i / n) * (k ? .72 : .5))));
    }
    if (!k) { ws[0] = w0 * flare; ws[1] = w0 * 1.08; }
    d += limb(p, ws);
    if (k < 2) lit += light > 0 ? limb(p, ws, .38, 1) : limb(p, ws, -1, -.38);
    if (k >= depth) { tips.push([...p[n], ang]); return; }
    const c = k ? 2 + (r() < .5) : kids;
    for (let j = 0; j < c; j++) {
      const t = k ? .35 + .65 * (j + 1) / c : first + (1 - first) * (j + .6) / c, i = clamp(Math.round(t * n), 1, n);
      grow(...p[i], ang + (j % 2 ? 1 : -1) * (.3 + r() * spread), len * (k ? .55 + r() * .22 : .3 + r() * .22), ws[i] * (k ? .72 : .55), k + 1);
    }
    if (k) tips.push([...p[n], ang]);
  };
  grow(x, y, -Math.PI / 2 + lean, h, w, 0);
  return { d, lit, tips };
}
/** A mass of leaves: a solid body with a leafy edge, and lighter leaves on the side facing the light. */
export function foliage(r, x, y, rx, ry, size, [body, lit], from = [1, .2], amount = 1) {
  const n = 14, p = [], k = r() * 6; let edge = '', hi = '';
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, q = .8 + .13 * Math.sin(a * 3 + k) + r() * .12; p.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]); }
  const m = Math.round((rx + ry) / size * 5 * amount);
  for (let i = 0; i < m; i++) { const a = r() * 6.283, q = .72 + r() * .3; edge += leaf(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, a * .5 + (Math.sin(a) > 0 ? .9 : -.5) + (r() - .5) * 1.6, size * (.7 + r() * .7), .3); }
  for (let i = 0; i < m * .55; i++) {
    const a = r() * 6.283, q = Math.sqrt(r()) * .85, ux = Math.cos(a) * q, uy = Math.sin(a) * q;
    if (ux * from[0] + uy * from[1] < .05 + r() * .35) continue;
    hi += leaf(x + ux * rx, y + uy * ry, r() * 1.6 - .2, size * (.55 + r() * .5), .3);
  }
  return path(curve(p, true) + edge, body) + (lit ? path(hi, lit) : '');
}
/** A fern: fronds that arch out of one root. */
export function fern(r, x, y, size, [dark, lit], fan = [-2.7, -.45], fronds = 6) {
  let A = '', B = '';
  for (let f = 0; f < fronds; f++) {
    const a0 = lerp(fan[0], fan[1], (f + .5) / fronds) + (r() - .5) * .2, len = size * (.75 + r() * .4), n = 15, bend = Math.cos(a0) * 1.15; let ang = a0, px = x, py = y, d = ''; const p = [[x, y]];
    for (let i = 1; i <= n; i++) {
      ang += bend / n; px += Math.cos(ang) * len / n; py += Math.sin(ang) * len / n; p.push([px, py]);
      const t = i / n, l = len * .3 * Math.sin(Math.PI * Math.pow(t, .62)) + .6;
      if (t > .1) for (const s of [-1, 1]) d += leaf(px, py, ang + s * (1.15 - t * .35), l, .17, s * .1);
    }
    d += limb(p, p.map((_, i) => Math.max(.3, size * .012 * (1 - i / n))));
    if (f % 2) B += d; else A += d;
  }
  return path(A, dark) + path(B, lit);
}
/** Blades of grass along a curve y(x). */
export function grass(r, x0, x1, y, h, step, fill, lean = .3) {
  let d = '';
  for (let x = x0; x < x1; x += step * (.4 + r() * 1.2)) { const l = h * (.35 + r() ** 2 * 1.1), b = (r() - .5 + lean) * l * .9, w = Math.max(.8, h * .05), g = y(x) + 2; d += `M${pt(x - w, g)}Q${pt(x + b * .2, g - l * .6)} ${pt(x + b, g - l)}Q${pt(x + b * .3 + w, g - l * .5)} ${pt(x + w, g)}Z`; }
  return path(d, fill);
}
/** A nearly round, slightly uneven lump. */
export function lump(r, x, y, rx, ry = rx, wob = .07, n = 9) { const p = [], k = r() * 6; for (let i = 0; i < n; i++) { const a = k + (i / n) * 6.283, q = 1 - wob + r() * wob * 2; p.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]); } return curve(p, true); }

const disc = (x, y, r) => `M${pt(x - r, y)}a${n1(r)} ${n1(r)} 0 1 1 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 1 ${n1(-2 * r)} 0Z`;
/**
 * A cumulus cloud with a flat base at `y`: a pile of lobes, each with a knobbly crown, painted top to bottom so
 * every bright crown stands in front of the shaded belly of the one behind. `tone` names a pair of gradients from
 * cloudTones(); the light always comes from the middle of the picture, so `side` is -1 left of it and 1 right of it.
 */
export function cloud(r, { x, y, w, h, tone, side = -1, peak = .5 }) {
  const base = Math.min(h * .3, w * .26), rows = Math.max(2, Math.round((h - 1.5 * base) / (base * .9)) + 1);
  const id = `c${Math.floor(r() * 1e9)}`; let s = '';
  const lobe = (cx, cy, R) => {
    const seed = Math.floor(r() * 1e6) + 1, make = (ox, oy, q) => {
      const t = rng(seed), X = cx + ox, Y = cy + oy; let d = lump(t, X, Y, R * 1.12 * q, R * q, .04, 9);
      for (let i = 0; i < 11; i++) {
        const a = -Math.PI * (1.12 - i / 10 * 1.24) + (t() - .5) * .2, b = R * (.17 + t() * .25), bx = X + Math.cos(a) * R * 1.02 * q, by = Y + Math.sin(a) * R * .9 * q;
        d += disc(bx, by, b * q);
        if (t() < .7) { const e = a + (t() - .5) * 1.3, c = b * (.35 + t() * .25); d += disc(bx + Math.cos(e) * b, by + Math.sin(e) * b, c); }
      }
      return d;
    };
    s += path(make(0, 0, 1), `url(#${tone}r)`) + path(make(side * R * .035, R * .05, .985), `url(#${tone}${side < 0 ? 'L' : 'R'})`);
  };
  for (let j = 0; j < rows; j++) {
    const v = j / (rows - 1), n = Math.max(1, Math.round(lerp(1, w / base * .55 + 1, v))), wide = w * lerp(.3, 1, v), R0 = base * lerp(.85, 1.1, v), order = [...Array(n).keys()].sort(() => r() - .5);
    for (const i of order) {
      const u = (i + .5) / n - .5, R = R0 * (.75 + r() * .45) * (1 - Math.abs(u) * .75), cx = x + lerp((peak - .5) * w * .7, 0, v) + u * wide + (r() - .5) * w * .05;
      lobe(cx, lerp(y - h + R * 1.1, y - R * .5, v) + (r() - .5) * h * .05 + Math.abs(u) * h * .16 * (1 - v), R);
    }
  }
  return `<clipPath id="${id}"><path d="M${pt(x - w, y - h * 1.5)}H${n1(x + w)}V${n1(y)}H${n1(x - w)}Z"/></clipPath><g clip-path="url(#${id})">${s}</g>`;
}
/** A long low bank of cloud: ridges of uneven humps, one in front of another, melting into the haze below. */
export function cloudBank(r, { x0, x1, y, h, tone, ridges = 3 }) {
  let s = ''; const w = x1 - x0;
  for (let j = 0; j < ridges; j++) {
    const v = j / ridges, a = x0 + w * (r() * .22) * (j ? 1 : .3), b = x1 - w * (r() * .22) * (j ? 1 : .3), Y = y + h * .3 * v, H = h * (1 - v * .42), k = r() * 6; let d = '', x = a;
    const top = (q) => Math.pow(Math.sin(Math.PI * clamp(q)), .7) * (.62 + .38 * Math.sin(q * 7 + k));
    const p = [[a - h * .9, Y + h * .06], [a - h * .3, Y - h * .02]]; for (let i = 0; i <= 10; i++) p.push([lerp(a, b, i / 10), Y - H * .72 * top(i / 10)]); p.push([b + h * .3, Y - h * .02], [b + h * .9, Y + h * .06]);
    while (x < b) { const q = (x - a) / (b - a), R = H * (.12 + r() * .2) * (.45 + top(q)); d += disc(x, Y - H * .72 * top(q) + R * .25, R); if (r() < .5) d += disc(x + R * .7, Y - H * .72 * top(q) - R * .35, R * .45); x += R * (.7 + r() * .7); }
    const f = curve([...p, [b - w * .08, Y + h * .26], [(a + b) / 2, Y + h * .42], [a + w * .08, Y + h * .26]], true) + d;
    s += `<g transform="translate(0 ${n1(-Math.max(.8, h * .035))})">${path(f, `url(#${tone}t)`)}</g>` + path(f, `url(#${tone}b)`);
  }
  return s;
}
/** The gradients of one bank. They run in picture units, from the tops to the haze. */
export const bankTones = (id, y, h, [rim, light, mid, belly]) => gradient(id + 'b', [[0, light], [.3, light], [.62, mid], [.86, belly, .85], [1, belly, 0]], `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${n1(y - h * .95)}" y2="${n1(y + h * .5)}"`) + gradient(id + 't', [[0, rim], [.55, rim], [.72, rim, 0]], `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${n1(y - h * .95)}" y2="${n1(y + h * .5)}"`);
/** tones: [rim, light, middle, belly] */
export const cloudTones = (sets) => Object.entries(sets).map(([k, [rim, light, mid, belly]]) => [['L', .95, .15], ['R', .05, .85]].map(([d, a, b]) => gradient(k + d, [[0, light], [.3, light], [.62, mid], [1, belly]], `x1="${a}" y1="0" x2="${b}" y2=".95"`)).join('') + gradient(k + 'r', [[0, rim], [.45, rim], [.8, mid], [1, belly]])).join('');
export const gradient = (id, stops, attrs = 'x1="0" y1="0" x2="0" y2="1"', tag = 'linearGradient') => `<${tag} id="${id}" ${attrs}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</${tag}>`;
