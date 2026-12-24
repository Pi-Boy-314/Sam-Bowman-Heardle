// One tall world that stays behind every screen. The page never swaps its picture: a camera glides through it.
//   const g = stageFor('sam');           // one per page; kept when the screen changes, rebuilt for another artist
//   g.look(y, { fast })                  put the horizon y px below the top of the window (more than the height: we look up at the stars)
//   g.stand(x, y, size)                  the knight or the boy, on his own small cloud: feet at x,y in the window for the current look()
//   g.pose('stand'|'listen'|'puzzled'|'delight'|'sleep')
//   g.level(0..5)                        one step per try: the world wakes and one more color lights in the cathedral
//   g.open()                             the song was named: clouds part, planet or sun rises, violet and the door light up
//   g.glass(0..7)                        light so many colors of the cathedral by hand (Rapid: one per right answer)
//   g.hour(t, seconds)                   0 night, .5 dawn, 1 day, fading there in so many seconds (0: at once, for a running clock); g.rest is where this artist lives
//   g.playing(bool)                      small movements while there is sound
//   g.tap(x, y)                          someone tapped the open sky: the figure waves back, a shooting star bursts
//   Snow falls in December, a great star stands until January 6, the high sky has tonight's real moon, and now and then a star shoots by.
//   g.W, g.VH, g.wide, g.u               window size, wide layout or not, unit
// Sam: night, ringed planet, cathedral and knight. Matthew: dawn, sun, balloon and boy. By day both have the sun.
import { place } from './world.js';
import { cloudWorld, HOURS, balloon } from './clouds.js';
import { cathedral, knight } from './castle.js';
import { walker } from './figures.js';
import { rng, cloudBank, bankTones } from './draw.js';
import { starPath } from './ink.js';
import { body } from './chart.js';
import { calm } from '../prefs.js';

const POSES = ['stand', 'listen', 'puzzled', 'delight', 'sleep', 'wave'], NAMES = ['night', 'dawn', 'day'];
const div = (cls, html = '', style = '') => `<div class="${cls}" style="${style}">${html}</div>`;
// The sky's colors from top to horizon at any hour. It goes on below the horizon, so that nothing opens up while the camera moves.
const SKY = [0, .5, .68, .82, .92, 1], rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const DUSK = [[0, .3], [.44, .3], [.62, 1], [.66, 1], [.78, .86], [.9, .5], [1, 0]]; // how deep the shade is, top to bottom, as in stage.css
const luma = (c) => c.map((v) => ((v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const blend = (i, t) => { const n = t < .5 ? 0 : 1, a = rgb(HOURS[NAMES[n]].sky[i]), b = rgb(HOURS[NAMES[n + 1]].sky[i]), k = t * 2 - n; return `rgb(${a.map((v, c) => Math.round(v + (b[c] - v) * k))})`; };
let speckle;
const grain = () => speckle ??= (() => {
  const c = document.createElement('canvas'), n = (c.width = c.height = 256), x = c.getContext('2d'), d = x.createImageData(n, n), r = rng(3);
  for (let i = 0; i < d.data.length; i += 4) { const v = r(), k = r() > .5 ? 255 : 0; d.data[i] = d.data[i + 1] = k; d.data[i + 2] = k * .85; d.data[i + 3] = v ** 3 * 18; }
  x.putImageData(d, 0, 0); return `url(${c.toDataURL()})`;
})();

/** Tonight's moon, from 0 (new) over .5 (full) to 1. A known new moon and the length of a moon month are all it takes. */
export const moonAge = (now = Date.now()) => (((now - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1 + 1) % 1;
export function moon(age = moonAge()) {
  const w = 40 * Math.cos(age * 2 * Math.PI), grow = age < .5; // the edge of the shadow, a half ellipse
  const lit = `M0 -40A40 40 0 0 ${grow ? 1 : 0} 0 40A${Math.abs(w).toFixed(1)} 40 0 0 ${(w > 0) === grow ? 0 : 1} 0 -40Z`;
  return `<svg viewBox="-50 -50 100 100" aria-hidden="true"><clipPath id="g-lit"><path d="${lit}"/></clipPath><circle r="40" fill="#f4e6bf" opacity=".13"/><g clip-path="url(#g-lit)"><circle r="40" fill="#f6e8c3"/><g fill="#dcc794"><circle cx="-13" cy="-14" r="8.500"/><circle cx="14" cy="-20" r="5"/><circle cx="17" cy="9" r="9.500"/><circle cx="-9" cy="17" r="6"/><circle cx="-25" cy="6" r="4"/><circle cx="3" cy="-2" r="3"/></g></g></svg>`;
}
/** Three curtains of snow. Each holds its flakes twice, one above the other, so it can fall forever. */
function snow(W, VH) {
  const r = rng(29);
  return [[1.1, 20], [1.7, 14], [2.6, 8]].map(([size, n], i) => {
    let d = ''; const count = Math.round(n * Math.max(1, W / 520));
    for (let k = 0; k < count; k++) { const x = r() * W, y = r() * VH, q = size * (.8 + r() * .5); for (const o of [0, VH]) d += `M${(x - q).toFixed(1)} ${(y + o).toFixed(1)}a${q.toFixed(1)} ${q.toFixed(1)} 0 1 0 ${(q * 2).toFixed(1)} 0a${q.toFixed(1)} ${q.toFixed(1)} 0 1 0 ${(-q * 2).toFixed(1)} 0Z`; }
    return `<div class="g-flakes f${i}" style="top:${-VH}px;--fall:${VH}px"><svg viewBox="0 0 ${W} ${VH * 2}" width="${W}" height="${VH * 2}" aria-hidden="true"><path d="${d}" fill="#fff"/></svg></div>`;
  }).join('');
}

/** The high sky: stars everywhere, a few constellations in thin lines, and the artist's own bodies from the star chart. */
function heavens(W, S, VH, who, wide) {
  const r = rng(77), all = ['', '', ''], N = Math.round(W * S / (wide ? 9000 : 4600));
  for (let i = 0; i < N; i++) {
    const z = r() ** 3, x = r() * W, y = r() * (S - VH * .36), q = .55 + z * 1.5;
    all[i % 3] += z > .45 ? starPath(x, y, q * 2.6) : `M${x - q} ${y}L${x} ${y - q}L${x + q} ${y}L${x} ${y + q}Z`;
  }
  const figures = [[[0, 0], [38, -16], [70, 6], [112, -8], [128, 30], [92, 44], [70, 6]], [[0, 0], [22, 34], [60, 40], [84, 12], [120, 22]], [[0, 0], [30, 22], [22, 58], [58, 74], [30, 22]]];
  const spots = wide ? [[.08, .1, 0], [.8, .16, 1], [.62, .06, 2], [.12, .42, 1], [.86, .46, 0]] : [[.06, .2, 0], [.55, .33, 1], [.7, .5, 2]];
  let lines = '', dots = '';
  for (const [fx, fy, k] of spots) { const X = fx * W, Y = fy * S + VH * .02; lines += 'M' + figures[k].map(([a, b]) => `${X + a} ${Y + b}`).join('L'); for (const [a, b] of figures[k]) dots += starPath(X + a, Y + b, 4.2); }
  const svg = (s) => `<svg viewBox="0 0 ${W} ${S}" width="${W}" height="${S}" aria-hidden="true">${s}</svg>`, C = '#f4e6bf';
  const mark = (i, x, y, size) => `<span class="ink g-body" style="left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px">${body(who, i)}</span>`;
  const bodies = wide ? mark(5, W * .3, S * .13, 120) + mark(2, W * .92, S * .3, 80) + mark(4, W * .06, S * .3, 90) : mark(5, W * .6, S * .13, 62) + mark(3, W * .9, S * .25, 34);
  const mx = wide ? W * .7 : W * .2, my = S * (wide ? .24 : .3), ms = wide ? 84 : 52, tonight = div('g-tonight', moon(), `left:${mx - ms / 2}px;top:${my - ms / 2}px;width:${ms}px;height:${ms}px`);
  return tonight + all.map((d, i) => div(`g-stars t${i}`, svg(`<path d="${d}" fill="${C}"/>`))).join('') + div('g-lines', svg(`<path d="${lines}" fill="none" stroke="${C}" stroke-opacity=".38" stroke-width=".9"/><path d="${dots}" fill="${C}"/>`) + bodies);
}

function build(host, who) {
  const W = host.clientWidth, VH = Math.max(host.clientHeight, 320), sam = who === 'sam';
  const S = Math.round(VH * 1.3), B = Math.round(VH * .92), H = S + B, P = place(W, VH, VH, 0), from = P.hz, k = (B - 22) / (P.near - from);
  P.stones.forEach((p) => { p.y = S + (p.y - from) * k; });
  Object.assign(P, { H, bank: H, head: S - Math.round(VH * .62), hz: S, near: S + B - 22, door: { x: W * .5, y: S, s: P.door.s } });
  const { u, wide } = P, layer = (s, defs = '') => `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><defs>${defs}</defs>${s}</svg>`;
  const keepX = wide ? W * .5 + Math.min(W * .3, 400) : W * .83, keepK = u * (wide ? .95 : .61);
  // From December 17 to January 6 one great star stands over the keep.
  const now = new Date(), feast = (now.getMonth() === 11 && now.getDate() > 16) || (now.getMonth() === 0 && now.getDate() < 7);
  const fx = wide ? keepX - 150 * u : W * .63, fy = S - (wide ? 235 : 205) * u, beam = (h, w, o) => `<path d="M${fx} ${fy - h}L${fx + w} ${fy}L${fx} ${fy + h * 1.5}L${fx - w} ${fy}Z" fill="#fff6d8" opacity="${o}"/>`;
  const feastStar = feast && layer(`<circle cx="${fx}" cy="${fy}" r="${62 * u}" fill="url(#feast)"/>` + beam(46 * u, 1.6 * u, .8) + `<path d="${starPath(fx, fy, 21 * u)}" fill="#fff6d8"/>`, '<radialGradient id="feast"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".75"/><stop offset=".3" stop-color="#ffe2a0" stop-opacity=".22"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient>');
  const hour = (name) => {
    const C = HOURS[name], L = cloudWorld(P, name, { trail: false, sam: sam && name === 'night' });
    const id = (s) => s.replace(/(id="|url\(#)/g, `$1${name}-`);
    // The castle's own cloud bank: high at the sides, low before the door. It stays put while the castle rises behind it.
    const bank = (n, a, z, y, h, tone, ridges) => cloudBank(rng(n), { x0: keepX + a * keepK, x1: keepX + z * keepK, y: S + y * keepK, h: h * keepK, tone: `keep${n}`, ridges }), tint = (n, y, h, tone) => bankTones(`keep${n}`, S + y * keepK, h * keepK, HOURS[name].clouds[tone]);
    const foot = sam && layer(bank(64, 34, 150, 30, 58, 'gate', 3) + bank(61, -148, -14, 32, 74, 'gate', 3) + bank(67, -128, 132, 44, 34, 'gate', 4), tint(64, 30, 58, 'gate') + tint(61, 32, 74, 'gate') + tint(67, 44, 34, 'gate'));
    return div(`g-hour ${name}`, id([div('g-sun', L.sun), sam && name === 'night' && div('g-sun g-moon', cloudWorld(P, name, { trail: false }).sun), name !== 'day' && feastStar && div('g-feast', feastStar), div('g-house', L.house), div('s-gate l', L.gateL), div('s-gate r', L.gateR), div('g-keep', layer(sam ? cathedral(keepX, S - 2 * keepK, keepK, name, false) : `<g class="g-float">${balloon(wide ? W * .72 : W * .82, S - 40 * u, u * 1.05)}</g>`)), L.floor, foot && div('g-foot', foot), div('g-birds', L.birds)].filter(Boolean).join('')));
  };
  const cloud = NAMES.map((name) => `<svg class="g-cloud ${name}" viewBox="-62 -30 124 60" aria-hidden="true"><defs>${bankTones(`own-${name}`, 20, 36, HOURS[name].clouds.gate)}</defs>${cloudBank(rng(23), { x0: -58, x1: 58, y: 20, h: 36, tone: `own-${name}`, ridges: 3 })}</svg>`).join('');
  // From back to front: sky, stars, then the clouds and everything that stands on them.
  host.innerHTML = div('g-cam', div('g-ground', '', `height:${H}px`)) + div('g-sky', heavens(W, S, VH, who, wide)) + div('g-cam', NAMES.map(hour).join('') + div('s-dusk', '', `height:${H}px`))
    + div('g-cam g-front', div('s-who', cloud + POSES.map((p) => `<i data-pose="${p}">${sam ? knight(p) : walker(p)}</i>`).join(''))) + (new Date().getMonth() === 11 ? div('g-snow', snow(W, VH)) : '') + div('g-grain', '', `background-image:${grain()}`);
  return { W, VH, S, H, u, wide, P };
}

function createStage(who) {
  const host = Object.assign(document.createElement('div'), { className: 'stage-world' }), sam = who === 'sam', rest = sam ? 0 : .5;
  host.setAttribute('aria-hidden', 'true'); document.body.prepend(host);
  host.style.setProperty('--dusk', HOURS[sam ? 'night' : 'dawn'].dusk);
  const born = performance.now();
  let g, small = 1, shadeTop = 0, horizon = 0, spot = [0, 0, 60], state = { n: 0, open: false, t: rest, pose: 'stand', on: false, glass: null }, listeners = new Set();
  const $ = (q) => host.querySelector(q), all = (q) => host.querySelectorAll(q);
  const set = (q, style) => all(q).forEach((e) => Object.assign(e.style, style));
  const paint = () => {
    const { n, open, t } = state, { P, u, S, H } = g, dim = HOURS[sam ? 'night' : 'dawn'].dim[n];
    const edge = open ? S * .4 : S + [250, 190, 130, 80, 40, 20][n] * u;
    shadeTop = edge - H;
    set('.s-dusk', { transform: `translateY(${shadeTop}px)`, opacity: open ? 0 : dim * (sam ? 1 - t : 1) });
    // By day the sun climbs with the clock; at night the planet waits behind the clouds until the song is named.
    const lift = t > rest ? 24 - (t - rest) / (1 - rest) * 104 : open ? -22 : 34 - n * 5;
    set('.g-sun', { transform: `translateY(${lift * u}px)` });
    set('.g-keep', { transform: `translateY(${(sam ? (open ? 0 : 58 - n * 10) : (open ? -14 : -4 * (state.glass ?? 0))) * u}px)${sam ? '' : ` scale(${small})`}` });
    // No lines, moon or snow behind a running clock.
    set('.g-tonight', { opacity: state.glass != null ? 0 : 1 }); set('.g-snow', { opacity: state.glass != null ? 0 : 1 });
    set('.g-lines', { opacity: state.glass != null ? 0 : 1 });
    // Timed games have the plain moon in place of the ringed planet, so that it can turn into the sun.
    if (sam) { set('.night .g-sun', { opacity: state.glass != null ? 0 : 1 }); set('.g-moon', { opacity: state.glass != null ? 1 : 0 }); }
    const gap = open ? 74 * u : (n * 4 + (t > rest ? 40 : 0)) * u; set('.s-gate.l', { transform: `translateX(${-gap}px)` }); set('.s-gate.r', { transform: `translateX(${gap}px)` });
    all('.s-lit').forEach((e) => { const i = +e.dataset.n; e.classList.toggle('on', state.glass != null ? i < state.glass || (i === 9 && state.glass > 6) : open || i <= n); });
    all('.g-birds').forEach((e) => e.classList.toggle('on', open || n > 1));
  };
  // The hours are faded by hand, so that a running clock and a change of screen use the same path.
  let shown = rest, tween;
  const mix = (t) => {
    shown = t;
    for (const [name, o] of [['dawn', Math.min(1, t * 2)], ['day', Math.max(0, t * 2 - 1)]]) { set(`.g-hour.${name}`, { display: o ? 'block' : 'none', opacity: o }); set(`.g-cloud.${name}`, { opacity: o }); }
    set('.g-ground', { background: `linear-gradient(${SKY.map((at, i) => `${blend(i, t)} ${Math.round(at * g.S)}px`)})` });
    set('.g-sky', { opacity: Math.max(0, sam ? 1 - t * 1.6 : 1 - Math.max(0, t - .1) * 1.25) });
  };
  const hours = (t, s) => {
    state.t = t; cancelAnimationFrame(tween);
    if (!s || Math.abs(t - shown) < .02 || calm()) return mix(t);
    const from = shown, begun = performance.now();
    const step = (now) => { const p = Math.max(0, Math.min(1, (now - begun) / s / 1000)); mix(from + (t - from) * p * p * (3 - 2 * p)); if (p < 1) tween = requestAnimationFrame(step); };
    tween = requestAnimationFrame(step);
  };
  const camera = () => { set('.g-cam', { transform: `translateY(${horizon - g.S}px)` }); set('.g-sky', { transform: `translateY(${(horizon - g.S) * .82}px)` }); };
  const figure = () => { const [x, y, size] = spot; set('.s-who', { transform: `translate(${x}px,${y - horizon + g.S}px) scale(${size / 100})` }); };
  const still = (fn) => { host.classList.add('still'); fn(); void host.offsetWidth; requestAnimationFrame(() => host.classList.remove('still')); };
  const make = () => { g = build(host, who); still(() => { hours(state.t, 0); paint(); view.pose(state.pose); camera(); figure(); }); };
  const view = {
    who, rest, shoot: () => shoot(), get W() { return g.W; }, get VH() { return g.VH; }, get wide() { return g.wide; }, get u() { return g.u; },
    /** clear: how far down the page stays open sky, without clouds, for a clock to stand in. */
    look(y, { fast, clear = 0 } = {}) {
      const at = clear - y + g.S, mask = clear ? `linear-gradient(transparent ${at - 24}px, #000 ${at + 56}px)` : '';
      set('.g-house', { webkitMaskImage: mask, maskImage: mask }); set('.s-gate', { webkitMaskImage: mask, maskImage: mask }); set('.g-birds', { webkitMaskImage: mask, maskImage: mask });
      if (!sam) { // the balloon hangs lower and smaller when a clock leaves little sky
        small = clear ? Math.max(.6, Math.min(1, (y - clear - 6) / ((104 + 4 * (state.glass ?? 0)) * g.u))) : 1;
        set('.g-keep', { transformOrigin: `${g.W * (g.wide ? .72 : .82)}px ${g.S}px` }); paint();
      }
      host.classList.toggle('low', y < (g.wide ? 240 : 210) * g.u + 150); // no room for the great star under the clock
      horizon = y; fast ? still(camera) : camera(); figure(); },
    stand(x, y, size, { fast } = {}) { spot = [x, y, size]; fast ? still(figure) : figure(); },
    pose(name) { state.pose = name; clearTimeout(greeting); show(name); },
    level(n) { state.n = Math.max(0, Math.min(5, n)); state.open = false; paint(); },
    open() {
      const fresh = !state.open && performance.now() - born > 2500 && !calm();
      state.n = 5; state.open = true; paint();
      if (fresh) setTimeout(() => state.pose === 'delight' && shards(), 260);
    },
    glass(n) { state.glass = n; paint(); },
    hour(t, s = 1.2) { hours(t, s); paint(); },
    /** How light the sky is behind a height on the page, 0 to 1, so that words can turn dark by day. */
    light(y, t = state.t) {
      const at = (y - horizon + g.S) / g.S, i = Math.max(0, Math.min(SKY.length - 2, SKY.findIndex((v) => v > at) - 1)), k = Math.max(0, Math.min(1, (at - SKY[i]) / (SKY[i + 1] - SKY[i])));
      const [a, b] = [i, i + 1].map((n) => blend(n, t).match(/\d+/g).map(Number));
      // The shade that lies over the picture until the song is named (.s-dusk in stage.css).
      const shade = state.open ? 0 : HOURS[sam ? 'night' : 'dawn'].dim[state.n] * (sam ? 1 - t : 1), p = (y - horizon + g.S - shadeTop) / g.H;
      const j = Math.max(1, DUSK.findIndex(([d]) => d >= p)), [p0, a0] = DUSK[j - 1], [p1, a1] = DUSK[j], over = p >= 1 ? 0 : shade * (a0 + (a1 - a0) * Math.max(0, Math.min(1, (p - p0) / (p1 - p0))));
      const dusk = getComputedStyle(host).getPropertyValue('--dusk').split(',').map(Number);
      return luma(a.map((v, c) => v + (b[c] - v) * k).map((v, c) => v + (dusk[c] - v) * over));
    },
    playing(on) { host.classList.toggle('s-playing', on); },
    tap(x, y) {
      const [fx, fy, size] = spot;
      if (star && Math.hypot(star.x + star.dx * star.at() - x, star.y + star.dy * star.at() - y) < 64) { burst(x, y); greet('delight', 1600); return true; }
      if (Math.abs(x - fx) < Math.max(26, size * .42) && y > fy - size * 1.15 - 8 && y < fy + 14) { greet('wave', 1500); return true; }
      return false;
    },
    /** fn runs after the world was rebuilt for a new window size, so that a screen can place things again. */
    onBuild(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    destroy() { removeEventListener('resize', resize); clearTimeout(nextStar); clearTimeout(greeting); host.remove(); },
  };
  // The figure greets, then goes back to what it was doing.
  let greeting;
  const show = (name) => all('.s-who i').forEach((e) => e.classList.toggle('on', e.dataset.pose === name));
  const greet = (name, ms) => { clearTimeout(greeting); show(name); greeting = setTimeout(() => show(state.pose), ms); };
  // A shooting star, now and then, where the night sky is open. Never while a clock runs.
  let star, nextStar;
  const shoot = () => {
    const left = Math.random() < .5, len = 190 + Math.random() * 120, a = .35 + Math.random() * .25;
    const x = g.W * (left ? .08 + Math.random() * .3 : .62 + Math.random() * .3), y = 70 + Math.random() * Math.min(150, Math.max(20, horizon * .4)), dx = (left ? 1 : -1) * len, dy = len * a, begun = performance.now();
    const e = Object.assign(document.createElement('div'), { className: 'g-shoot', innerHTML: '<i></i>' });
    e.style.cssText = `left:${x}px;top:${y}px;--dx:${dx}px;--dy:${dy}px;--a:${Math.atan2(dy, dx)}rad`;
    host.append(e); star = { x, y, dx, dy, at: () => Math.min(1, (performance.now() - begun) / 1500) };
    setTimeout(() => { e.remove(); star = null; }, 2100);
  };
  const plan = () => { nextStar = setTimeout(() => { if (!document.hidden && !calm() && state.glass == null && !state.open && state.t < (sam ? .3 : .55)) shoot(); plan(); }, 35e3 + Math.random() * 50e3); };
  plan();
  // Caught one: it breaks into the seven colors of the windows.
  const burst = (x, y) => {
    const e = Object.assign(document.createElement('div'), { className: 'g-burst', innerHTML: ['#ff8f86', '#ffb25e', '#ffe873', '#86dc9c', '#83b4ff', '#9a97ff', '#dc9bf5'].map((c, i) => `<i style="--x:${Math.cos(i * .9 - .6) * 62}px;--y:${Math.sin(i * .9 - .6) * 62}px;background:${c}"></i>`).join('') });
    e.style.cssText = `left:${x}px;top:${y}px`; host.append(e); setTimeout(() => e.remove(), 1500);
    host.querySelector('.g-shoot')?.remove(); star = null;
  };
  // The song was named: pieces of colored glass fly up from behind the clouds.
  const shards = () => {
    const x = g.wide ? g.W / 2 : g.W * .5, y = Math.max(140, horizon - 40 * g.u), r = Math.random;
    const e = Object.assign(document.createElement('div'), { className: 'g-shards', innerHTML: Array.from({ length: 28 }, (_, i) => {
      const a = -Math.PI / 2 + (i / 27 - .5) * 2.5 + (r() - .5) * .2, far = (110 + r() * 170) * Math.min(1.5, g.u), s = 7 + r() * 9;
      return `<i style="--x:${Math.cos(a) * far}px;--y:${Math.sin(a) * far}px;--t:${(r() - .5) * 900}deg;width:${s}px;height:${s * 1.25}px;background:${['#ff8f86', '#ffb25e', '#ffe873', '#86dc9c', '#83b4ff', '#9a97ff', '#dc9bf5'][i % 7]};clip-path:polygon(${['20% 0,100% 30%,70% 100%,0 70%', '50% 0,100% 100%,0 80%', '0 0,100% 20%,60% 100%'][i % 3]});animation-delay:${r() * .12}s"></i>`;
    }).join('') });
    e.style.cssText = `left:${x}px;top:${y}px`; host.querySelector('.g-front').before(e); setTimeout(() => e.remove(), 2600);
  };
  const resize = () => {
    if (document.activeElement?.tagName === 'INPUT') return;
    if (host.clientWidth !== g.W || Math.abs(host.clientHeight - g.VH) > 120) make();
    listeners.forEach((fn) => fn());
  };
  addEventListener('resize', resize);
  // The first sight is the high sky; the first look() comes down from there.
  horizon = host.clientHeight * 1.25; make();
  return view;
}
let current;
export function stageFor(who) { if (current?.who !== who) { current?.destroy(); current = createStage(who); } return current; }
