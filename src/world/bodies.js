// The two sets of artwork. Bodies are drawn about 0,0 for a plate of radius 180 and scaled with it.
import { n, pol, arc, circle, line, star, arrow } from './ink.js';

/** Sam's ringed planet, measured from the cover of "A Colossus, Alone". Drawn in a 100 unit box about 0,0. */
export const ringed = (size, c = 'line') => {
  const cx = 6.7, cy = 7.2;
  return `<g class="logo" transform="scale(${n(size / 100)})"><g class="${c}">
    <path d="${arc(cx, cy, 26.7, 60, 221)}${arc(cx, cy, 26.7, 232, 409)}"/><path d="${arc(-8.7, -8.6, 18.8, 214, 413)}"/>
    <path transform="rotate(-39.8)" d="M27.7 -11A57.6 12.5 0 1 1 -26.1 -11.1"/></g></g>`;
};

const cloudLine = (bumps) => { let d = 'M0 0'; for (const [x, y] of bumps) { const r = Math.hypot(x, y) * 0.54; d += `a${n(r)} ${n(r)} 0 0 1 ${x} ${y}`; } return d; };
/** An engraved cloud: scalloped edge, flat foot, shading lines that follow each scallop. */
export function cloud(x, y, k, bumps, flip = 1) {
  let shade = '', px = 0, py = 0;
  for (const [dx, dy] of bumps) {
    const len = Math.hypot(dx, dy), r = len * 0.54, mx = px + dx / 2, my = py + dy / 2, a = Math.atan2(dx, -dy) * 180 / Math.PI - 90;
    for (const [s, from, to] of [[0.74, -48, 62], [0.5, -20, 66]]) shade += arc(mx, my, r * s, a + from, a + to);
    px += dx; py += dy;
  }
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k * flip)} ${n(k)})"><path class="cloud" d="${cloudLine(bumps)}Z"/><path class="line" d="${cloudLine(bumps)}"/><path class="thin" d="${shade}M${n(px * 0.04)} 0H${n(px * 0.42)}M${n(px * 0.5)} 0H${n(px * 0.96)}M${n(px * 0.14)} 4H${n(px * 0.66)}M${n(px * 0.72)} 4H${n(px * 0.84)}M${n(px * 0.3)} 8H${n(px * 0.56)}"/></g>`;
}
export const bank = [[14, -15], [21, -13], [30, -2], [25, 9], [21, 6], [17, 15]];
export const wisp = [[11, -10], [22, -8], [22, 5], [15, 13]];

export const butterfly = `<g transform="rotate(24)"><path class="fill" d="M-.6 -1C-3 -9 -9.5 -10.5 -10 -6.5C-10.3 -3 -6 .4 -.6 1ZM.6 -1C3 -9 9.5 -10.5 10 -6.5C10.3 -3 6 .4 .6 1ZM-.8 1.4C-5 1.4 -7.6 4 -6.4 7C-5.2 9.4 -1.4 6.6 -.6 2ZM.8 1.4C5 1.4 7.6 4 6.4 7C5.2 9.4 1.4 6.6 .6 2Z"/><path class="line" d="M0 -3.4V5.4"/></g>`;
const spiral = (r) => { let d = ''; for (const off of [0, 180]) for (let i = 0; i <= 28; i++) { const [x, y] = pol(0, 0, r * (0.08 + 0.92 * i / 28), off + 330 * i / 28); d += `${i ? 'L' : 'M'}${x} ${y}`; } return d; };
export const balloon = `<path class="ground line" d="M-7 -3.4A7 7 0 1 1 7 -3.4C7 0 3.4 3 2.4 5.4H-2.4C-3.4 3 -7 0 -7 -3.4Z"/><path class="thin" d="M0 -10.4V5.4M-2.4 5.4C-3.6 0 -3.8 -5 0 -10.4C3.8 -5 3.6 0 2.4 5.4M-2 5.4L-1.6 8M2 5.4L1.6 8"/><path class="fill" d="M-2.2 8H2.2L1.7 11.4H-1.7Z"/>`;

/** Craters: center, radius. They flatten toward the edge of the moon, as they would on a globe. */
const craters = [[-25, -25, 10], [-6, -37, 6], [18, -31, 8], [37, -14, 6.5], [39, 7, 4], [27, 26, 11], [3, 38, 6.5], [-17, 31, 5], [-35, 12, 9], [-39, -8, 3.5], [24, -18, 2.4], [-24, 22, 2.4], [-14, -24, 2], [8, 28, 2.2]];
const crater = ([x, y, r]) => { const d = Math.hypot(x, y) / 46, squash = Math.sqrt(1 - d * d * 0.8), a = Math.atan2(y, x) * 180 / Math.PI; return `<g transform="translate(${x} ${y}) rotate(${n(a)}) scale(${n(squash)} 1)">${circle(0, 0, r, 'crater')}<path class="rim" d="${arc(0, 0, r, 190 - a, 335 - a)}"/></g>`; };

export const art = {
  sam: {
    // The six bodies of a classical orrery.
    names: ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn'],
    bodies: [
      circle(0, 0, 4, 'fill'),
      circle(0, 0, 5.4, 'ground line') + `<path class="fill" d="M0 -5.4A5.4 5.4 0 0 1 0 5.4Z"/>`,
      circle(0, 0, 5.6, 'ground line') + `<path class="thin" d="M-5.6 0H5.6M0 -5.6V5.6"/>` + circle(8.2, -6.2, 1.7, 'fill'),
      circle(0, 0, 5, 'ground line') + `<path class="line" d="M-4.6 1.8L1.8 -4.6M-3.3 3.7L3.7 -3.3M-.9 4.9L4.9 -.9"/>`,
      circle(0, 0, 7.6, 'ground line') + `<path class="fill" d="M-7.3 -2.2A7.6 7.6 0 0 1 -6.2 -4.4H6.2A7.6 7.6 0 0 1 7.3 -2.2ZM-7.5 1.2H7.5A7.6 7.6 0 0 1 6.6 3.8H-6.6A7.6 7.6 0 0 1 -7.5 1.2Z"/>`,
      circle(1.7, 1.8, 6.7, 'ground') + ringed(25),
    ],
    core: circle(0, 0, 46, 'core') + `<path class="core-line" d="${[0.62, 0.74, 0.84, 0.92, 0.975].map((t) => `M0 -43A${n(43 * t)} 43 0 0 0 0 43`).join('')}"/>` + circle(0, 0, 43, 'core-line'),
    /** What stands above and below the plate. `gap` is the space there. */
    around({ cx, cy, R, gap }) {
      if (gap < 34) return '';
      const r = Math.min(64 * R / 180, gap * 0.78), s = r * 0.62, rim = Math.sqrt(r * r - s * s), top = cy - R, foot = cy + R;
      return circle(cx, top, r, 'line') + circle(cx, foot, r, 'line')
        + [-1, 1].map((k) => arrow(cx + k * r, top, top - gap + 17) + arrow(cx + k * s, top - rim, top - gap + 4) + arrow(cx + k * r, foot, foot + gap - 17) + arrow(cx + k * s, foot + rim, foot + gap - 4)).join('')
        + `<g transform="translate(${n(cx)} ${n(top - r * 0.47)})">${ringed(r * 0.74)}</g>`;
    },
    corners: (x, y, k) => star(x, y, 9 * k) + circle(x - 13 * k, y, 1.4, 'fill') + circle(x + 13 * k, y, 1.4, 'fill'),
    /** How far below the plate its seconds are written. */
    readout: (R, gap) => Math.min(64 * R / 180, gap * 0.78) * 0.45,
  },
  matthew: {
    names: ['comet', 'butterfly', 'cloud', 'winged ship', 'galaxy', 'balloon'],
    bodies: [
      `<g transform="rotate(8)"><path class="line" d="M-2 -2.6L-13 -4.4M-3 0H-16M-2 2.6L-12 4.4"/>${circle(0, 0, 3.9, 'fill')}</g>`,
      butterfly,
      cloud(-10, 5, 0.29, wisp),
      `<path class="fill" d="M-3 -2C-6 -8 -12 -10 -15 -9C-12 -7.4 -12.6 -5.6 -10 -4.8C-10.8 -3.4 -8 -1.6 -3.4 .6ZM3 -2C6 -8 12 -10 15 -9C12 -7.4 12.6 -5.6 10 -4.8C10.8 -3.4 8 -1.6 3.4 .6Z"/>` + circle(0, 0, 5, 'ground line') + circle(0, 0, 1.9, 'fill') + `<path class="line" d="M-2 6.8L0 4.8L2 6.8"/>`,
      circle(0, 0, 8.4, 'ground') + `<path class="line" d="${spiral(8.4)}"/>` + circle(0, 0, 1.8, 'fill'),
      balloon,
    ],
    core: circle(0, 0, 46, 'core') + craters.map(crater).join(''),
    around({ cx, cy, R, gap, W }) {
      const k = R / 180, foot = cy + R, low = cy + R * 0.86;
      let s = cloud(cx - R * 1.24, low + 26 * k, 1.05 * k, bank) + cloud(cx + R * 1.22, cy - R * 0.74, 1 * k, bank, -1);
      if (gap < 34) return s;
      const b = Math.min(gap - 5, 76 * k), w = 44 * k, h = 27 * k, rim = foot + b - h; // the plate is the balloon's envelope; its basket carries the seconds
      for (const side of [-1, 1]) [[19, 0.5], [25, 0.68], [31, 0.84], [37, 1]].forEach(([a, u]) => { s += line(...pol(cx, cy, R, 180 + side * a), cx - side * w * u, rim, 'thin'); });
      return s + `<path class="ground line" d="M${n(cx - w)} ${n(rim)}H${n(cx + w)}L${n(cx + w * 0.86)} ${n(foot + b)}H${n(cx - w * 0.86)}Z"/>${line(cx - w - 4 * k, rim, cx + w + 4 * k, rim, 'heavy')}`
        + `<g transform="translate(${n(cx)} ${n(cy - R - gap * 0.5)}) scale(${n(1.35 * k)})">${butterfly}</g>`;
    },
    corners: (x, y, k) => star(x - 34 * k, y - 52 * k, 7 * k) + star(x - 12 * k, y - 66 * k, 4 * k) + star(x + 14 * k, y + 34 * k, 5 * k),
    readout: (R, gap) => Math.min(gap - 5, 76 * R / 180) - 13 * R / 180,
  },
};
