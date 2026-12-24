// The world above the clouds, at three times of day. Flat cloud banks with lit rims, one light, a path of 32 stepping clouds.
import { rng, lerp, clamp, pt, path, line, curve, limb, lump, cloud, cloudTones, cloudBank, bankTones, grass, gradient } from './draw.js';
import { cathedral } from './castle.js';

/** Every color of the world. clouds: [rim, light, middle, belly], far to near. sky: from the top down to the horizon. */
export const HOURS = {
  dawn: {
    clouds: { far: ['#fff3d6', '#fde0bd', '#eec4ae', '#d9b0ac'], gate: ['#fff0cc', '#fbcfa6', '#e09f92', '#b98a9a'], mid: ['#ffe0b8', '#eeae93', '#b27f92', '#6d6d8f'], near: ['#ffc59b', '#cf8886', '#7d6486', '#37597a'], close: ['#f3a184', '#8b607f', '#454e78', '#1f4560'] },
    sky: ['#0e3a48', '#15505e', '#2b7f88', '#7dbcae', '#d8dcae', '#ffd394'], deep: ['#ffd2a2', '#efb7a0', '#a88a9f', '#4d7191', '#1f4a63'], sheets: ['#f8d2b4', '#b893a4', '#55789a'],
    star: '#ffeccb', halo: ['#fff3c4', '#ffe3a4', '#ffcf8e'], body: '#fffbe6', bird: '#1f4a5a', stone: ['#fbe3d0', '#dcbfc0', '#a596b0'], lit: ['#fffdf0', '#ffe2a0', '#f6ab74'], grass: ['#4a5470', '#23374f', '#a8646c', '#14253a'], bank: '#14253a', dusk: '8, 58, 84', dim: [.78, .74, .66, .54, .36, .1], glow: '#fff3c8',
  },
  night: {
    clouds: { far: ['#d9c08a', '#6f7f9c', '#46587a', '#2f4063'], gate: ['#f0d69a', '#8b93a8', '#50608a', '#33456b'], mid: ['#e3c583', '#66779a', '#3b4c74', '#223358'], near: ['#c9aa6c', '#4a5c84', '#2a3a60', '#172647'], close: ['#a88c58', '#33446c', '#1c2a4c', '#0f1c38'] },
    sky: ['#070d1c', '#0b1529', '#14253f', '#24405c', '#4a6274', '#a89468'], deep: ['#a8946c', '#6f7488', '#3f4f74', '#22335a', '#101d3a'], sheets: ['#a9a08f', '#5d6d90', '#30436c'],
    star: '#f4e6bf', halo: ['#f3dc9c', '#d9b869', '#8a7a58'], body: '#f0d793', bird: '#0c1830', stone: ['#c5cbd6', '#8792ab', '#56648a'], lit: ['#fff6dc', '#f0d793', '#c79a4b'], grass: ['#22304f', '#141f3a', '#5a5138', '#0a1326'], bank: '#0a1326', dusk: '4, 9, 22', dim: [.66, .62, .54, .42, .28, .08], glow: '#f0d793',
  },
  day: {
    clouds: { far: ['#fffdf5', '#fdf1de', '#f3dcc6', '#e6c8b8'], gate: ['#fffdf2', '#fdeccf', '#f2cdb0', '#dfb0a4'], mid: ['#fffaf0', '#fbe3cb', '#eac0ab', '#cf9f9e'], near: ['#fff6e6', '#f6d6bf', '#dcaca4', '#b48c98'], close: ['#ffeeda', '#ecc3b0', '#c4949a', '#8f7c92'] },
    sky: ['#a9cfc9', '#bcd9cd', '#d3e2cd', '#e9e6cb', '#f7e3c2', '#fdd9b0'], deep: ['#fde2c3', '#f6cfb8', '#e0b3ab', '#bf9aa4', '#93889f'], sheets: ['#fdeeda', '#efd0c0', '#d3aeb0'],
    star: '#fffaf0', halo: ['#fffbe8', '#fff0cc', '#fde2bd'], body: '#fffdf2', bird: '#3c5a66', stone: ['#ffffff', '#f7e0d2', '#d9b3b0'], lit: ['#ffffff', '#ffe9b8', '#f2a77c'], grass: ['#7c8a8c', '#4e6470', '#c17f74', '#22404e'], bank: '#22404e', dusk: '120, 160, 165', dim: [.5, .44, .36, .27, .16, 0], glow: '#fff6d8',
  },
};
const bird = (x, y, k, a = 0, fill = '#1f4a5a') => `<path transform="translate(${pt(x, y)}) rotate(${a}) scale(${k})" d="M-13 -5C-9 -9 -4 -7 0 -1C4 -8 10 -9 15 -4C10 -5 5 -3 2 3C0 5 -2 4 -3 2C-5 -3 -9 -5 -13 -5Z" fill="${fill}"/>`;

/** Sam's ringed planet, half in gold leaf like the Atlas cover, with its ring passing in front and behind. */
export function ringedPlanet(x, y, R, C) {
  const ring = (w) => `M${pt(-R * 1.95, 0)}A${R * 1.95} ${R * .46} 0 0 ${w} ${pt(R * 1.95, 0)}L${pt(R * 1.62, 0)}A${R * 1.62} ${R * .33} 0 0 ${1 - w} ${pt(-R * 1.62, 0)}Z`;
  const bands = [[-.52, .09], [-.2, .05], [.16, .12], [.5, .06]].map(([a, h]) => { const w = Math.sqrt(1 - a * a) * R; return `M${pt(-w, a * R)}Q${pt(0, (a + .1) * R)} ${pt(w, a * R)}L${pt(w * .985, (a + h) * R)}Q${pt(0, (a + h + .1) * R)} ${pt(-w * .985, (a + h) * R)}Z`; }).join('');
  return `<g transform="translate(${pt(x, y)}) rotate(-22)">${path(ring(1), '#a9843f')}<circle r="${R}" fill="#e9c878"/>${path(bands, '#c99f52')}${path(`M${pt(0, -R)}A${R} ${R} 0 0 1 ${pt(0, R)}A${R * .72} ${R} 0 0 0 ${pt(0, -R)}Z`, '#7c5a35', 'opacity=".42"')}${path(ring(0), '#f6e2ab')}</g>`;
}

/** A small half-lit moon for Sam's sky, where Matthew has his balloon. */
const littleMoon = (x, y, k) => `<g transform="translate(${pt(x, y - 22 * k)}) scale(${k})"><circle r="11" fill="#e6d9b4"/><path d="M0 -11A11 11 0 0 1 0 11A7 11 0 0 0 0 -11Z" fill="#8f7f62"/>${path(lump(rng(5), -4.500, -3, 2.300, 2) + lump(rng(6), -3, 4.500, 1.700, 1.500), '#c9b98e')}</g>`;

/** The balloon that is also a moon, far off to one side. */
/** Matthew's balloon is a moon: craters, seams, and a woven basket with a small flame over it. */
export const balloon = (x, y, k) => {
  const skin = 'M0 -51C12.500 -51 19 -42 19 -32C19 -19 8 -10 5.500 -2.500H-5.500C-8 -10 -19 -19 -19 -32C-19 -42 -12.500 -51 0 -51Z', id = `ball${Math.round(x)}${Math.round(y)}`;
  const seam = (a) => `M0 -51C${pt(a * 1.3, -50)} ${pt(a * 1.9, -40)} ${pt(a * 1.9, -32)}C${pt(a * 1.9, -19)} ${pt(a * .8, -10)} ${pt(a * .55, -2.5)}`;
  const crater = (seed, cx, cy, r) => path(lump(rng(seed), cx, cy, r, r * .84), '#e6cfb2') + path(lump(rng(seed), cx + r * .16, cy + r * .18, r * .78, r * .64), '#efdcc0');
  return `<g transform="translate(${pt(x, y)}) scale(${k})"><clipPath id="${id}"><path d="${skin}"/></clipPath><circle cx="0" cy="3" r="9" fill="#ffd98f" opacity=".3"/>`
    + path(skin, '#f8ebcf') + `<g clip-path="url(#${id})">` + crater(5, 6, -39, 4.6) + crater(6, 11, -27, 2.8) + crater(9, -1, -25, 3.4) + crater(12, 1.5, -14, 1.8)
    + path('M-20 -52H2C-9 -46 -13 -36 -11 -25C-9 -14 -4 -8 -2 0H-20Z', '#b58d98', 'opacity=".55"') + path('M-20 -52H-7C-15 -45 -17 -36 -15 -26C-13 -16 -7 -9 -5 0H-20Z', '#94708a', 'opacity=".5"')
    + line(seam(-7.5) + seam(-3) + seam(3) + seam(7.5), '#a98a86', .55, 'opacity=".55"') + line('M12 -47C18 -42 19.500 -31 15 -22C12 -16 8 -11 6 -5', '#fffaf0', 1.7) + '</g>'
    + path('M-6.200 -4H6.200L5.400 -.8H-5.400Z', '#a4483f') + path('M1 -4H6.200L5.400 -.8H1Z', '#c9604d')
    + line('M-5 -1L-4 7M-1.800 -1L-1.500 7M1.800 -1L1.500 7M5 -1L4 7', '#4c4670', .6) + path('M0 -1.500C2 1 1.600 3.400 0 4C-1.600 3.400 -2 1 0 -1.500Z', '#ffb84f') + path('M0 .6C.9 2 .8 3.300 0 3.600C-.8 3.300 -.9 2 0 .6Z', '#fff1c4')
    + path('M-4.800 7H4.800L3.900 14C3.700 15 -3.700 15 -3.900 14Z', '#8a5440') + path('M1 7H4.800L3.900 14C3.800 14.600 2.500 14.800 1 14.800Z', '#a86a4c') + line('M-4.500 9.400H4.500M-4.200 11.800H4.200M-2.200 7.500L-1.800 14.500M.4 7.500V14.600M2.800 7.500L2.300 14.500', '#5f3630', .45) + line('M-5 7H5', '#d99a63', 1.3) + '</g>';
};

export function cloudWorld({ W, H, bank, head, hz, near, u, wide, stones, door }, hour = 'dawn', { trail = true, sam = false, castle = false } = {}) {
  const C = { ...HOURS[hour], ring: sam }, T = C.clouds, L = {}, svg = (s, defs = '') => `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><defs>${defs}</defs>${s}</svg>`;
  const dx = door.x, sun = [dx, hz - 30 * u], room = bank - head;
  const put = (r, x, y, w, h, tone, peak = .5) => cloud(r, { x, y, w, h, tone, peak, side: x < dx ? -1 : 1 });
  const tones = (...k) => cloudTones(Object.fromEntries(k.map((n) => [n, T[n]])));
  const at = (list, tone, r) => list.map(([x, y, w, h, p]) => put(r, x * W, y, w * u, h * u, tone, p)).join('');
  // Thin sheets of cloud, flat below and barely curved above.
  const sheet = (x, y, w, h, fill, o = 1) => path(curve([[x - w / 2, y], [x - w * .3, y - h * .7], [x - w * .05, y - h], [x + w * .22, y - h * .6], [x + w / 2, y], [x + w * .2, y + h * .25], [x - w * .2, y + h * .2]], true), fill, `opacity="${o}"`);
  let r = rng(12), s;

  // 1. Sky, stars, sun.
  s = `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  let st = ''; for (let i = 0; i < (wide ? 90 : 46); i++) { const z = r() ** 3, x = r() * W, y = head + 6 + r() * (hz - head) * .5, q = .6 + z * 1.4; st += z > .5 ? `M${pt(x - q * 2, y)}L${pt(x, y - q * .4)}L${pt(x + q * 2, y)}L${pt(x, y + q * .4)}ZM${pt(x, y - q * 2)}L${pt(x + q * .4, y)}L${pt(x, y + q * 2)}L${pt(x - q * .4, y)}Z` : `M${pt(x - q, y)}L${pt(x, y - q)}L${pt(x + q, y)}L${pt(x, y + q)}Z`; }
  L.far = svg(s, gradient('sky', [0, head / hz, lerp(head / hz, 1, .32), lerp(head / hz, 1, .58), lerp(head / hz, 1, .78), 1].map((o, i) => [o, C.sky[i]]), `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${hz}"`));
  L.stars = svg(path(st, C.star));
  L.sun = svg(`<circle cx="${sun[0]}" cy="${sun[1]}" r="${150 * u}" fill="url(#halo)"/>` + (castle ? cathedral(sun[0], hz - 8 * u, u * (wide ? .92 : .8), hour) : C.ring ? ringedPlanet(sun[0], sun[1] - 22 * u, 30 * u, C) : path(lump(rng(2), sun[0], sun[1], 33 * u, 33 * u, .008, 16), C.body)), gradient('halo', [[0, C.halo[0], hour === 'night' ? .6 : .95], [.3, C.halo[1], hour === 'night' ? .3 : .6], [1, C.halo[2], 0]], '', 'radialGradient'));

  // 2. Far towers, open in the middle, and the two banks that hide the sun until the song is named.
  L.house = svg(at(wide ? [[.05, hz + 6, 430, 150, .4], [.3, hz + 4, 330, 118, .45], [.84, hz + 4, 330, 150, .6], [1.01, hz + 6, 340, 196, .6]] : [[.03, hz + 4, 230, 170, .4], [.36, hz + 2, 130, 60, .4], [1.0, hz + 4, 210, 150, .65]], 'far', rng(31)), tones('far'));
  const gate = (seed, a, b, y, h) => svg(cloudBank(rng(seed), { x0: a, x1: b, y, h, tone: 'g' + seed, ridges: 4 }), bankTones('g' + seed, y, h, T.gate));
  L.gateL = gate(41, dx - 128 * u, dx + 26 * u, hz + 2 * u, 74 * u); L.gateR = gate(47, dx - 22 * u, dx + 142 * u, hz + 4 * u, 88 * u);

  // 3. The floor of cloud: banks that part for the path, with calm sheets between them.
  r = rng(52); s = `<rect y="${hz}" width="${W}" height="${H - hz}" fill="url(#deep)"/>`;
  const pathAt = (y) => stones.reduce((m, p) => (Math.abs(p.y - y) < Math.abs(m.y - y) ? p : m)), Y = (t) => lerp(hz, near, t);
  for (let i = 0; i < (wide ? 26 : 13); i++) { const t = .06 + r() * .94; s += sheet(r() * W, Y(t), (60 + r() * 150) * u * lerp(.6, 1.2, t), 7 * u * lerp(.5, 1.3, t), t < .25 ? C.sheets[0] : t < .55 ? C.sheets[1] : C.sheets[2], t < .25 ? .8 : .45); }
  let defs = '', id = 0;
  // [how near, which side of the path, gap to the path, width, height, tones]
  const low = (t, dir, off, w, h, tone, ridges) => {
    const y = Y(t), q = pathAt(y), a = q.x + dir * (q.w * .6 + off * u), b = a + dir * w * u; id++;
    defs += bankTones('b' + id, y, h * u, T[tone]); return cloudBank(r, { x0: Math.min(a, b), x1: Math.max(a, b), y, h: h * u, tone: 'b' + id, ridges });
  };
  const far = wide
    ? [[.05, -1, 20, 420, 34, 'gate'], [.05, 1, 30, 420, 38, 'gate'], [.2, 1, 90, 520, 56, 'gate'], [.27, -1, 70, 560, 66, 'mid'], [.44, 1, 190, 560, 84, 'mid'], [.56, -1, 110, 520, 84, 'near']]
    : [[.05, -1, 10, 230, 30, 'gate'], [.05, 1, 12, 190, 32, 'gate'], [.2, 1, 34, 220, 46, 'gate'], [.27, -1, 26, 190, 50, 'mid'], [.5, 1, 26, 240, 66, 'mid'], [.62, -1, 44, 230, 58, 'near']];
  for (const b of far) s += low(...b);
  if (trail) for (const p of [...stones].reverse()) s += puff(p, C.stone);
  for (const b of wide ? [[.94, -1, 150, 620, 104, 'close'], [.86, 1, 230, 760, 104, 'near'], [1, 1, 120, 900, 70, 'close']] : [[.86, 1, 46, 330, 74, 'near'], [1, -1, 34, 160, 56, 'close'], [1.02, 1, 96, 300, 52, 'close']]) s += low(...b);
  L.floor = svg(s, defs + gradient('deep', [0, .12, .36, .66, 1].map((o, i) => [o, C.deep[i]]), `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${hz}" y2="${bank}"`));

  // 4. Company on the way.
  L.mid = '';
  L.birds = svg([[.3, .3, 1, -8], [.36, .25, .8, 4], [.43, .29, .62, -4], [.24, .38, .55, 6], [.74, .2, .7, 8], [.8, .24, .5, 0]].map(([x, y, z, a]) => bird(x * W, head + (hz - head) * y * 1.4, z * u * .72, a, C.bird)).join(''));
  L.balloon = svg((sam ? littleMoon : balloon)(W * (wide ? .43 : .25), head + (hz - head) * .6, u * (wide ? 1.2 : .9)));

  return L;
}
/** The hilltop he set out from: long grass, dark against the light. Its top is at y = 70. */
export function hill(W, u, hour = 'dawn') {
  const [g0, g1, g2, g3] = HOURS[hour].grass;
  const r = rng(83), by = (x) => 70 + 7 * Math.sin(x / W * 4.4 + 2.2) + 2.5 * Math.sin(x / 41), p = []; for (let i = 0; i <= 16; i++) p.push([W * (i / 16 * 1.1 - .05), by(W * i / 16)]);
  const s = grass(r, -8, W + 8, by, 26 * u, 3.2, g0, .55) + grass(r, -8, W + 8, (x) => by(x) + 2, 22 * u, 3, g1, .55) + grass(r, W * .86, W + 6, by, 56 * u, 9, g2, -.7) + grass(r, W * .84, W + 6, by, 60 * u, 6, g3, -.7) + path(curve(p) + `L${W + 40} 100L-40 100Z`, g3);
  return `<svg viewBox="0 0 ${W} 90" width="${W}" height="90" aria-hidden="true">${s}</svg>`;
}
/** One stepping cloud, flat underneath. */
export function puff(p, tones = ['#fbe3d0', '#dcbfc0', '#a596b0'], more = '') {
  const r = rng(p.n * 131 + 7), w = p.w * .5, h = p.w * .3; let a = '', b = '';
  const m = [[-.62, .5, .42], [-.18, .3, .62], [.3, .42, .54], [.68, .62, .34]].map(([x, y, q]) => [x * w * (.9 + r() * .2), -h * (1 - y) * .8, q * h * (.9 + r() * .3)]);
  for (const [x, y, q] of m) { const sd = Math.floor(r() * 1e6) + 1; a += lump(rng(sd), p.x + x, p.y + y, q * 1.25, q, .05, 8); b += lump(rng(sd), p.x + x - q * .12, p.y + y + q * .3, q * 1.1, q * .74, .05, 8); }
  const c = curve([[-1, .1], [-.7, -.12], [-.2, -.2], [.4, -.16], [.85, -.06], [1.05, .1], [.6, .2], [0, .24], [-.6, .2]].map(([x, y]) => [p.x + x * w, p.y + y * h * 1.4]), true);
  return path(a, tones[0], more) + path(b, tones[1], more) + path(c, tones[2], more);
}
export const litStone = (p, hour = 'dawn') => { const w = p.w; return `<svg viewBox="${pt(p.x - w, p.y - w * .55)} ${pt(w * 2, w * .9)}" width="${w * 2}" height="${w * .9}" aria-hidden="true">${puff(p, HOURS[hour].lit)}</svg>`; };
