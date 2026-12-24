// Sam's "She Will Be Clothed In White" era: a cathedral on the clouds and a knight in a white cloak.
// The windows take the shape and the slanted bars of the Morgana's Melody, How the Mighty Fall and
// Knights of Pantego covers, in all seven colors of the rainbow, as every color is expected to get a song.
import { pt, path, line } from './draw.js';
import { starPath } from './ink.js';

const STONE = {
  night: { face: '#31436c', side: '#22315a', dark: '#17233f', edge: '#8c9cc0', roof: '#1b294a', lead: '#0d1730', off: '#111d38', moon: '#f5e6bb', spot: '#dfca94' },
  day: { face: '#e3bfae', side: '#c4958f', dark: '#9c7178', edge: '#fff3e2', roof: '#7d8fa0', lead: '#4a5a6b', off: '#8b97a3', moon: '#fffdf2', spot: '#fbeed2' },
};
// Red, orange, yellow, green, blue, indigo, violet: [light, full]. One more lights with every try; violet waits for the right answer.
const GLASS = [['#ffb9ab', '#dc4840'], ['#ffd6a3', '#ef8c35'], ['#fff6b8', '#ecd046'], ['#d0f0c8', '#5cba79'], ['#c2dcff', '#4c86de'], ['#c6c5fb', '#5b57c8'], ['#eecbf8', '#a75fcc']];
// The panes of the cover's window, between its bars: [color, corners].
const PANES = [[0, '-96 -203L-8 -240L-42 -345L-60 -370H-96'], [1, '-42 -345L-8 -240L96 -283V-370H-60'], [2, '28 -255L96 -283V-160'], [2, '-96 -203L-58 -215L-92 -82H-96'], [3, '-36 -228L28 -255L76 -190L43 -135'], [4, '-58 -215L-36 -220L43 -135L-2 -74L-96 -63L-92 -82'], [5, '76 -190L96 -160V-84L2 -74L43 -135'], [6, '-96 -63L-32 -70L12 0H-96'], [6, '-32 -70L96 -84V0H12']];
const arch = (x, y, w, h) => { const a = w / 2, s = h - w * .95; return `M${pt(x - a, y)}V${y - s}C${pt(x - a, y - s - w * .42)} ${pt(x - a * .42, y - h + w * .1)} ${pt(x, y - h)}C${pt(x + a * .42, y - h + w * .1)} ${pt(x + a, y - s - w * .42)} ${pt(x + a, y - s)}V${y}Z`; };
// The bars of the cover, in a window 192 wide and 365 tall with its foot at 0,0.
const BARS = [[-96, -203, 96, -283, 21], [-42, -338, -8, -248, 19], [28, -262, 96, -160, 17], [-36, -212, 46, -130, 17], [-58, -200, -92, -82, 17], [76, -190, -2, -76, 19], [-96, -63, 96, -84, 19], [-32, -60, 12, 0, 19]];
const LANCETS = [[-40, -66, 9, 30], [40, -62, 9, 30], [0, -94, 12, 16], [-40, -18, 9, 26], [40, -18, 9, 26], [-66, -8, 7, 19], [66, -8, 7, 19]];

/** Foot of the building at x,y; 1 unit of k is a building about 185 tall. Windows are <g class="s-lit" data-n="0..5">: hidden until lit. */
export function cathedral(x, y, k, hour = 'night', moon = true) {
  const S = STONE[hour] ?? STONE.night, on = (n, s) => `<g class="s-lit" data-n="${n}">${s}</g>`; let s = '';
  const spire = (cx, w, base, top) => path(`M${pt(cx - w / 2 - 1.5, base)}L${pt(cx, top)}L${pt(cx + w / 2 + 1.5, base)}Z`, S.roof) + path(`M${pt(cx - w / 2 - 1.5, base)}L${pt(cx, top)}L${pt(cx - 1, base)}Z`, S.edge, 'opacity=".28"') + path([.3, .46, .62, .78, .92].map((t) => { const yy = top + (base - top) * t, a = (w / 2 + 1.5) * t; return `M${pt(cx - a, yy)}L${pt(cx - 1, yy + 1.6)}L${pt(cx + a, yy)}L${pt(cx - 1, yy + .7)}Z`; }).join(''), S.lead, 'opacity=".5"') + line(`M${pt(cx, top + 1)}V${top - 9}M${pt(cx - 3, top - 5)}H${cx + 3}`, S.edge, 1.2);
  const tower = (cx, w, top) => path(`M${pt(cx - w / 2, 14)}V${top}H${cx + w / 2}V14Z`, S.face) + path(`M${pt(cx + w * .2, 14)}V${top}H${cx + w / 2}V14Z`, S.side) + path(`M${pt(cx - w / 2 - 1.8, top - 3)}H${cx + w / 2 + 1.8}V${top + 1.5}H${cx - w / 2 - 1.8}ZM${pt(cx - w / 2 - 1.2, -52)}H${cx + w / 2 + 1.2}V-49.500H${cx - w / 2 - 1.2}Z`, S.edge, 'opacity=".55"') + line(`M${pt(cx - w / 2 + .5, 12)}V${top}`, S.edge, 1);
  // Low side aisles with buttresses, then the two towers, then the gable between them.
  for (const d of [-1, 1]) {
    s += path(`M${pt(d * 50, 14)}V-46L${pt(d * 80, -30)}V14Z`, d < 0 ? S.face : S.side) + path(`M${pt(d * 50, -52)}L${pt(d * 83, -32)}V-28L${pt(d * 50, -46)}Z`, S.roof);
    for (const b of [60, 72]) s += path(`M${pt(d * b - 2, 14)}V${-44 + (b - 50) * .55}H${d * b + 2}V14Z`, S.dark, 'opacity=".55"');
  }
  const uid = `${hour}${Math.round(x)}${Math.round(y)}`, stones = (list) => path(list.map(([a, b, w]) => `M${pt(a, b)}h${w}v2.4h${-w}Z`).join(''), S.edge, 'opacity=".13"');
  // Small pinnacles end the side walls.
  for (const d of [-1, 1]) s += path(`M${pt(d * 80 - 3, 14)}V-38H${d * 80 + 3}V14Z`, d < 0 ? S.face : S.side) + path(`M${pt(d * 80 - 4.2, -37)}L${pt(d * 80, -52)}L${pt(d * 80 + 4.2, -37)}Z`, S.roof) + path(`M${pt(d * 80 - 4.2, -39)}h8.4v2h-8.4Z`, S.edge, 'opacity=".5"');
  s += tower(-40, 24, -112) + tower(40, 24, -104) + spire(-40, 24, -113, -178) + spire(40, 24, -105, -160);
  s += path('M-28 14V-84L0 -122L28 -84V14Z', S.face) + path('M10 14V-108.500L28 -84V14Z', S.side) + path('M-31 -81L0 -124L31 -81L28 -78L0 -116L-28 -78Z', S.edge, 'opacity=".7"');
  s += stones([[-50, -106, 5], [-37, -101, 4], [-49, -60, 4], [-34, -57, 5], [-50, -36, 4], [-48, -4, 6], [-36, 4, 5], [31, -98, 5], [45, -88, 4], [30, -56, 4], [43, -42, 5], [30, -6, 5], [44, 5, 4], [-24, -72, 5], [-25, -30, 4], [-24, 2, 6], [17, -78, 4], [19, 4, 6], [20, -14, 4], [-9, -104, 4], [5, -101, 4], [-74, 2, 5], [66, 6, 5]]);
  // Each lit window throws a little of its color on the stone around it.
  const halo = (n, id, c, a, shape) => `<radialGradient id="${id}${uid}"><stop offset=".25" stop-color="${c}" stop-opacity="${hour === 'day' ? a * .45 : a}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>` + on(n, `<ellipse ${shape} fill="url(#${id}${uid})"/>`);
  LANCETS.forEach(([gx, gy, w, h], n) => { s += halo(n, `g${n}`, GLASS[n][1], .5, `cx="${gx}" cy="${gy - h / 2}" rx="${h * .8}" ry="${h * .9}"`); });
  s += halo(9, 'gw', '#ffe9b8', .42, 'cx="0" cy="-50" rx="36" ry="46"');
  // The door: a round of stone, and steps down into the clouds.
  s += path('M-12.500 14V-3C-12.500 -14 -6 -19 0 -22.500C6 -19 12.500 -14 12.500 -3V14Z', S.side) + line('M-12.500 9V-3C-12.500 -14 -6 -19 0 -22.500C6 -19 12.500 -14 12.500 -3V9', S.edge, .9, 'opacity=".6"');
  s += path('M-9 14V-2C-9 -11 -4 -15 0 -18C4 -15 9 -11 9 -2V14Z', S.dark) + path('M-17 11.500H17V14H-17Z', S.edge, 'opacity=".5"') + path('M-14 9H14V11.500H-14Z', S.edge, 'opacity=".3"');
  s += on(9, path('M-6.500 14V-2C-6.500 -9 -3 -12 0 -14.500C3 -12 6.500 -9 6.500 -2V14Z', '#ffe3a0'));
  // Unlit glass, then each lit window over it.
  const big = arch(0, -24, 28, 53), id = `sw${hour}${Math.round(x)}${Math.round(y)}`;
  for (const [wx, wy, w, h] of LANCETS) s += path(arch(wx, wy, w + 2.4, h + 2), S.lead) + path(arch(wx, wy - .6, w, h), S.off);
  s += path(arch(0, -22.500, 31.500, 57), S.lead) + path(big, S.off);
  LANCETS.forEach(([wx, wy, w, h], n) => { s += on(n, path(arch(wx, wy - .6, w, h), GLASS[n][1]) + path(arch(wx - w * .12, wy - .6, w * .5, h * .86), GLASS[n][0], 'opacity=".75"') + line(`M${pt(wx - w / 2, wy - h * .3)}L${pt(wx + w / 2, wy - h * .45)}M${pt(wx + w * .1, wy - h * .4)}L${pt(wx - w * .15, wy - h * .85)}`, S.lead, 1.3)); });
  const inside = (q) => `<g clip-path="url(#${id})">${q}</g>`, pane = (d) => `<g transform="translate(0 -24) scale(.1458)"><path d="M${d}Z"`;
  s += `<clipPath id="${id}"><path d="${big}"/></clipPath>`;
  for (const [n, d] of PANES) s += on(n, inside(`${pane(d)} fill="${GLASS[n][1]}"/></g>`));
  s += on(9, inside(path('M-14 -80V-40L4 -80Z', '#fff', 'opacity=".22"')));
  s += `<g clip-path="url(#${id}b)"><clipPath id="${id}b"><path d="${big}"/></clipPath>${BARS.map(([a, b, c, d, w]) => line(`M${pt(a * .1458, -24 + b * .1458)}L${pt(c * .1458, -24 + d * .1458)}`, S.lead, w * .1458)).join('')}</g>`;
  return `<g transform="translate(${pt(x, y)}) scale(${k})">${moon ? `<circle cx="38" cy="-122" r="50" fill="${S.moon}"/><circle cx="58" cy="-138" r="9" fill="${S.spot}"/><circle cx="66" cy="-112" r="5" fill="${S.spot}"/><circle cx="24" cy="-150" r="6" fill="${S.spot}"/>` : ''}${s}</g>`;
}

// The knight, told in five poses. Feet are at 0,0 and he stands about 100 tall, seen from behind like Matthew's boy.
const K = { cloak: '#fbf7ec', fold: '#d3d7e4', deep: '#a9b1c9', steel: '#93a0bb', lit: '#c3cce0', dark: '#56617f', gold: '#e3bd63', leather: '#5c4636' };
const leg = (x, bend = 0) => path(`M${pt(x - 5, -30)}L${pt(x - 4.500 + bend, -4)}L${pt(x - 6 + bend, 0)}H${x + 6 + bend}L${pt(x + 4 + bend, -5)}L${pt(x + 5, -30)}Z`, K.dark) + path(`M${pt(x - 5, -30)}L${pt(x - 4.500 + bend, -4)}H${x - 1 + bend}L${pt(x - .5, -30)}Z`, K.steel);
const helm = (x, y, a = 0) => `<g transform="translate(${pt(x, y)}) rotate(${a})">${path('M-1 -20C1 -37 23 -41 31 -17C24 -27 14 -28 5 -20Z', '#a5333a')}${path('M0 -20C6 -34 24 -30 27 -5C20 -18 13 -21 5 -17Z', '#cf4a45')}${path('M1 -19C9 -26 20 -19 19 3C14 -9 10 -13 4 -14Z', '#ee8272')}${line('M4 -24C12 -31 22 -28 28 -20M6 -21C14 -26 21 -19 24 -10M5 -17C11 -20 16 -12 17.500 -4', '#ffc3b0', .9, 'opacity=".7"')}${path('M-9.500 1C-10 6 -11 8 -13 10C-5 13 6 13 13 10C11 8 10 6 9.500 1Z', K.dark)}${path('M-11 3C-13 -12 -8 -22 0 -23C8 -22 13 -12 11 3C6 7 -6 7 -11 3Z', K.steel)}${path('M2 -23C9 -21 13 -12 11 3C8 5.500 5 6 2 6.300C5 -4 5 -15 2 -23Z', K.dark)}${path('M-8 0C-9 -10 -6 -17 -2 -19C-5 -12 -5 -5 -5 2Z', K.lit)}${line('M1 -22.500C3 -14 3 -5 1.500 4', K.lit, 1, 'opacity=".5"')}${line('M-11.200 1.500C-5 5.200 5 5.200 11.200 1.500', K.gold, 1.4)}</g>`;
const badge = (x, y, h) => path(starPath(x, y, h), K.gold);
const pad = (x, y) => path(`M${pt(x - 8, y + 4)}C${pt(x - 9, y - 6)} ${pt(x + 9, y - 6)} ${pt(x + 8, y + 4)}C${pt(x + 4, y + 7)} ${pt(x - 4, y + 7)} ${pt(x - 8, y + 4)}Z`, K.steel) + path(`M${pt(x - 7, y + 1)}C${pt(x - 5, y - 4)} ${pt(x + 2, y - 4)} ${pt(x + 4, y - 2)}C${pt(x, y - 1)} ${pt(x - 4, y)} ${pt(x - 7, y + 1)}Z`, K.lit);
const blade = (x, y, a, len = 44) => `<g transform="translate(${pt(x, y)}) rotate(${a})">${path(`M-2.200 0V${-len}L0 ${-len - 6}L2.200 ${-len}V0Z`, K.lit)}${path(`M0 0V${-len - 6}L2.200 ${-len}V0Z`, K.steel)}${path('M-8 -1.500H8V1.500H-8Z', K.gold)}${path('M-1.600 1.500H1.600V10H-1.600Z', K.leather)}<circle cy="11.500" r="2.400" fill="${K.gold}"/></g>`;
const cloak = path('M-13 -74C-18 -58 -22 -32 -23 -13C-15 -8 -8 -11 -2 -8C6 -6 14 -11 23 -13C21 -34 18 -58 13 -74C5 -78 -5 -78 -13 -74Z', K.cloak) + path('M6 -75C10 -56 12 -30 11 -9C16 -10 20 -12 23 -13C21 -34 18 -58 13 -74Z', K.fold) + path('M-9 -52C-13 -38 -14 -22 -13 -10C-10 -10 -8 -10 -6 -9C-8 -22 -8 -38 -9 -52ZM1 -44C3 -32 4 -18 3 -8L6 -7.500C7 -20 5 -34 1 -44Z', K.fold) + path('M13 -60C16 -44 18 -28 18 -11L23 -13C21.500 -30 18.500 -48 13 -60Z', K.deep, 'opacity=".5"') + line('M-22.600 -15.500C-15 -10.500 -8 -13.500 -2 -10.500C6 -8.500 14 -13.500 22.700 -15.500', K.gold, 1.5) + line('M-13 -72C-17.500 -57 -21.500 -33 -22.500 -17', '#fff', 1.2);
const poses = {
  stand: () => blade(-19, -42, 200, 32) + leg(-7) + leg(7) + cloak + pad(-14, -72) + pad(14, -72) + helm(0, -80) + badge(0, -52, 9),
  listen: () => `<g transform="rotate(-6)">${blade(-19, -42, 200, 32) + leg(-7) + leg(7) + cloak + pad(-14, -72)}${path('M12 -74C22 -72 25 -80 17 -89L12 -86C15 -81 14 -78 9 -77Z', K.steel)}${helm(0, -80, -8) + badge(0, -52, 9)}</g>`,
  puzzled: () => blade(-19, -42, 200, 32) + leg(-7) + leg(7, 2) + cloak + pad(-14, -72) + pad(14, -72) + helm(1, -80, 15) + badge(0, -52, 9),
  // A greeting, when he is tapped.
  wave: () => `<g class="s-wave" style="transform-origin:-12px -72px">${path('M-10 -72C-20 -74 -26 -85 -29 -97L-36 -95C-34 -81 -27 -68 -14 -64Z', K.steel) + path('M-28 -96C-26 -101 -27 -108 -30 -109C-31 -106 -31 -104 -32 -102C-32 -106 -34 -111 -36 -110C-37 -107 -36 -104 -36 -102C-38 -104 -40 -105 -41 -103C-40 -99 -38 -96 -36 -94Z', K.lit) + line('M-28 -95L-36.500 -93', K.gold, 1.6)}</g>` + leg(-7) + leg(7) + cloak + pad(-14, -72) + pad(14, -72) + helm(0, -80, -7) + badge(0, -52, 9),
  delight: () => `<g transform="translate(0 -9)">${leg(-9, -7)}${leg(8, 8)}${path('M-12 -74C-24 -62 -38 -48 -47 -30C-36 -30 -28 -20 -18 -19C-8 -18 4 -12 17 -16C18 -36 16 -58 13 -74C5 -78 -5 -78 -12 -74Z', K.cloak)}${line('M-45.500 -32C-36 -32 -28 -22.500 -18 -21.500C-8 -20.500 4 -14.500 17 -18.500', K.gold, 1.5)}${path('M-10 -58C-20 -46 -30 -36 -38 -29C-32 -27 -28 -22 -23 -20C-20 -34 -15 -46 -10 -58ZM5 -75C9 -56 10 -34 9 -15L17 -16C18 -36 16 -58 13 -74Z', K.fold)}${pad(-14, -72)}${path('M10 -72C20 -76 24 -88 24 -98L31 -97C32 -84 26 -70 14 -64Z', K.steel)}${blade(28, -99, 8, 40)}${helm(1, -80, 6)}${badge(-3, -50, 9)}</g>`,
  sleep: () => blade(33, -40, 180, 34) + path('M-27 0C-34 -14 -25 -44 -8 -53C6 -58 20 -48 25 -30C29 -17 30 -6 27 0Z', K.cloak) + path('M8 -53C16 -38 18 -16 14 0H27C30 -6 29 -17 25 -30C21 -42 15 -51 8 -53ZM-14 -34C-19 -22 -20 -10 -18 0H-13C-14 -12 -14 -24 -14 -34Z', K.fold) + line('M-26.800 -3H26.800', K.gold, 1.5) + line('M-26.500 -8C-31 -20 -23 -43 -9 -51', '#fff', 1.2) + pad(12, -46) + path('M14 -46C24 -46 32 -44 34 -40L30 -36C24 -38 18 -38 13 -39Z', K.steel) + helm(13, -53, 30) + badge(-4, -28, 8),
};
export const knight = (pose) => `<svg viewBox="-62 -124 124 132" aria-hidden="true">${poses[pose]()}</svg>`;

/** The great window alone, all lit, 30 wide and 57 tall with its foot at 0,0. For the icon. */
export const greatWindow = () => {
  const lead = STONE.night.lead, big = arch(0, -1.5, 28, 53);
  return path(arch(0, 0, 31.5, 57), lead) + `<clipPath id="great"><path d="${big}"/></clipPath><g clip-path="url(#great)">` + PANES.map(([n, d]) => `<g transform="translate(0 -1.5) scale(.1458)"><path d="M${d}Z" fill="${GLASS[n][1]}"/></g>`).join('')
    + path('M-14 -56V-16L5 -56Z', '#fff', 'opacity=".2"') + BARS.map(([a, b, c, d, w]) => line(`M${pt(a * .1458, -1.5 + b * .1458)}L${pt(c * .1458, -1.5 + d * .1458)}`, lead, w * .1458)).join('') + '</g>';
};
