// Stained glass for version three. Every try has its own color: in the round window, on the time strip and in the squares.
//   rose(who)                        a round window with a clear middle (42% of its width) for the play button. Panes: <g class="r-pane" data-n="0..6">
//   lightRose(el, n, { all, now })   lights panes 0..n (all: every pane, the small ones too); now: the pane that is sounding, brighter
//   glassStrip(who, edges)           the time bar as a strip of glass. edges: where the panes meet, 0..1. Daily: [1,2,4,8,16].map(s => s / 32); Rapid: none, seven equal panes
//   setStrip(el, share, ready)       share 0..1 fully lit, ready 0..1 lit faintly
//   pane(who, i)                     one small pane, for a square or a row
export const GLASS = {
  sam: [['#ffb9ab', '#dc4840'], ['#ffd6a3', '#ef8c35'], ['#fff6b8', '#ecd046'], ['#d0f0c8', '#5cba79'], ['#c2dcff', '#4c86de'], ['#c6c5fb', '#5b57c8'], ['#eecbf8', '#a75fcc']],
  matthew: [['#ffd9c9', '#ee7f62'], ['#ffe2bd', '#f5a55e'], ['#fff3d2', '#f3d486'], ['#dcefdc', '#8dbf9f'], ['#cfe9ef', '#5fa5b4'], ['#d9d5ee', '#8379b0'], ['#f8d5df', '#c97f9d']],
};
const pol = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`; };
// The strip wears the same colors, faded, so that it stays quieter than the words around it.
const SOFT = { sam: ['#d9736a', '#e39a63', '#e6cf7d', '#86bb8c', '#6f9bcb', '#7d79bd', '#b183bd'], matthew: GLASS.matthew.map((c) => c[1]) };
let id = 0;
export function rose(who) {
  const sam = who === 'sam', G = GLASS[who], key = `rose${++id}`; let clips = '', out = '', off = '', lead = '';
  for (let i = 0; i < 6; i++) {
    const a = i * 60, d = sam
      ? `M${pol(47, a - 25)}L${pol(66, a - 25.5)}C${pol(78, a - 22)} ${pol(86, a - 9)} ${pol(90, a)}C${pol(86, a + 9)} ${pol(78, a + 22)} ${pol(66, a + 25.5)}L${pol(47, a + 25)}A47 47 0 0 0 ${pol(47, a - 25)}Z`
      : `M${pol(47, a - 27)}L${pol(80, a - 28)}C${pol(95, a - 20)} ${pol(95, a + 20)} ${pol(80, a + 28)}L${pol(47, a + 27)}A47 47 0 0 0 ${pol(47, a - 27)}Z`;
    // Each pane is cut once on the slant, light above and full color below, like the window on the covers.
    clips += `<clipPath id="${key}${i}"><path d="${d}"/></clipPath>`;
    off += `<path class="r-off" d="${d}"/>`;
    out += `<g class="r-pane" data-n="${i}"><path fill="${G[i][1]}" d="${d}"/><path clip-path="url(#${key}${i})" fill="${G[i][0]}" d="M${pol(40, a - 40)}L${pol(100, a - 34)}L${pol(98, a + 4)}L${pol(58, a - 10)}Z"/></g>`;
    lead += `<path class="r-lead" d="${d}"/><path class="r-lead thin" clip-path="url(#${key}${i})" d="M${pol(98, a + 4)}L${pol(58, a - 10)}L${pol(40, a - 40)}"/>`;
    const c = pol(sam ? 80 : 88, a + 30).split(' '), r = sam ? 6.4 : 4;
    off += `<circle class="r-off" cx="${c[0]}" cy="${c[1]}" r="${r}"/>`; out += `<g class="r-pane" data-n="6"><circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="${G[6][1]}"/></g>`; lead += `<circle class="r-lead" cx="${c[0]}" cy="${c[1]}" r="${r}"/>`;
  }
  return `<svg class="rose" viewBox="-100 -100 200 200" aria-hidden="true" focusable="false"><defs>${clips}</defs><circle class="r-stone" r="98"/><circle class="r-ground" r="${sam ? 92.5 : 95}"/>${off}${out}${lead}<circle class="r-stone" r="46"/><circle class="r-ground" r="43"/></svg>`;
}
export const lightRose = (el, n, { all = false, now = -1 } = {}) => el.querySelectorAll('.r-pane').forEach((p) => { const i = +p.dataset.n; p.classList.toggle('on', all || (i < 6 && i <= n)); p.classList.toggle('now', i === now); });
export function glassStrip(who, edges = [1, 2, 3, 4, 5, 6].map((i) => i / 7)) {
  const G = SOFT[who], e = [0, ...edges, 1], paint = `linear-gradient(90deg,${e.slice(1).map((z, i) => `${G[i]} ${e[i] * 100}% ${z * 100}%`).join(',')})`;
  return `<div class="strip-glass" aria-hidden="true"><div class="g-well"><i class="g-ready" style="background:${paint}"></i><i class="g-lit" style="background:${paint}"></i>${edges.map((x) => `<i class="g-bar" style="left:${x * 100}%"></i>`).join('')}</div><i class="g-head"></i></div>`;
}
export function setStrip(el, share, ready = 0) {
  el.querySelector('.g-lit').style.clipPath = `inset(0 ${(1 - share) * 100}% 0 0)`; el.querySelector('.g-ready').style.clipPath = `inset(0 ${(1 - ready) * 100}% 0 0)`;
  el.querySelector('.g-head').style.left = `clamp(2px, ${share * 100}%, calc(100% - 2px))`;
}
export const pane = (who, i) => { const [a, b] = GLASS[who][i]; return `<svg class="pane" viewBox="0 0 24 24" aria-hidden="true"><path fill="${b}" d="M4 22V11C4 6 8 3 12 1C16 3 20 6 20 11V22Z"/><path fill="${a}" d="M4 15V11C4 6 8 3 12 1C14 2 16 3.200 17.600 5Z"/><path class="r-lead" d="M4 22V11C4 6 8 3 12 1C16 3 20 6 20 11V22ZM4 15L17.600 5"/></svg>`; };
