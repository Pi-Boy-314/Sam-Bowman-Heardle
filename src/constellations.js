// Where the stars of "Your sky" go. No Vue and no imports, so it can be tested on its own.
//
// A drawn figure (settings/constellations.json) is:
//   latin   its name on the chart, and `what` it is: both said once the album is whole
//   notes   where the drawing comes from in the album, for us (never shown)
//   size    [width, height] of its box
//   stars   song spots, in the order the songs take them
//   joints  extra bends that are not songs
//   lines   [a, b] pairs into stars followed by joints
//   bright  the spot of its one brightest star
//   seats   { song title: spot }, for songs that belong at one place in the drawing
//   art     the engraving behind the stars, in parts. Each has paths by kind of line (wash, glow, ink, bold,
//           pen, fine), and a part that moves once the album is whole says how, about which point, how far and how slowly.

export const WIDTH = 340;
const EDGE = 22, APART = 34, STEP = 48;

const far = (stars, x, y) => stars.every((s) => Math.hypot(s.x - x, s.y - y) >= APART);

/** The spots that `count` songs take. Too few songs spread along the figure, and always hold its brightest star. */
function taken({ stars, bright }, count) {
  if (count >= stars.length) return [...stars.keys()];
  const spots = Array.from({ length: count }, (_, i) => Math.floor((i + .5) * stars.length / count));
  if (count && bright !== undefined && !spots.includes(bright)) spots[spots.reduce((best, s, i) => (Math.abs(s - bright) < Math.abs(spots[best] - bright) ? i : best), 0)] = bright;
  return spots;
}

/** An album's songs in the order of the stars: those with a seat of their own first, the others around them as they come. */
export function seat(songs, figure) {
  if (!figure?.seats) return songs;
  const spots = taken(figure, songs.length), left = [...songs], out = Array(songs.length).fill(null);
  for (const [title, spot] of Object.entries(figure.seats)) {
    const star = spots.indexOf(spot), song = left.findIndex((s) => s.title === title);
    if (star >= 0 && song >= 0) out[star] = left.splice(song, 1)[0];
  }
  return out.map((song) => song ?? left.shift());
}

/** A figure holding `count` songs: stars[i] is where song i goes. */
function drawn(figure, count, rand) {
  const [w, h] = figure.size, dx = (WIDTH - w) / 2;
  const nodes = [...figure.stars, ...(figure.joints ?? [])].map(([x, y]) => ({ x: x + dx, y }));
  const spots = taken(figure, count); // the ones left over become joints
  const songAt = new Map(spots.map((spot, i) => [spot, i]));
  const stars = spots.map((spot) => ({ ...nodes[spot], size: spot === figure.bright ? 13 : 6.2 + rand() * 1.8 }));
  const joints = [], at = nodes.map((node, i) => songAt.has(i) ? { star: songAt.get(i) } : { joint: joints.push(node) - 1 });
  const lines = figure.lines.map(([a, b]) => [at[a], at[b]]);
  let height = h;

  // With too many, the extras sit in the middle of the longest lines, and failing that in rows underneath.
  const point = (ref) => ref.star === undefined ? joints[ref.joint] : stars[ref.star];
  const length = ([a, b]) => Math.hypot(point(a).x - point(b).x, point(a).y - point(b).y);
  let below = 0;
  while (stars.length < count) {
    const middle = lines.map((line) => ({ line, x: (point(line[0]).x + point(line[1]).x) / 2, y: (point(line[0]).y + point(line[1]).y) / 2, long: length(line) }))
      .filter(({ x, y }) => far(stars, x, y) && x >= EDGE && x <= WIDTH - EDGE && y >= EDGE && y <= h - EDGE)
      .sort((a, b) => b.long - a.long)[0];
    if (middle) {
      const ref = { star: stars.push({ x: middle.x, y: middle.y, size: 6 + rand() }) - 1 }, end = middle.line[1];
      middle.line[1] = ref;
      lines.push([ref, end]);
    } else {
      const perRow = Math.floor((WIDTH - 2 * EDGE) / STEP) + 1, row = Math.floor(below / perRow);
      stars.push({ x: EDGE + (below % perRow) * STEP + (row % 2) * 4, y: h + 20 + row * STEP, size: 6 + rand() });
      height = h + 20 + row * STEP + EDGE;
      below++;
    }
  }
  const index = (ref) => ref.star === undefined ? stars.length + ref.joint : ref.star;
  return { width: WIDTH, height, stars, joints, lines: lines.map(([a, b]) => [index(a), index(b)]), art: figure.art ?? [], shift: dx, latin: figure.latin ?? '', what: figure.what ?? '' };
}

/** No drawn figure: a short album is a zigzag, a longer one a loop. Loose songs are scattered in rows. */
function plain(count, joined, r) {
  const loop = joined && count > 7, rows = joined ? 1 : Math.ceil(count / 6);
  const height = loop ? 128 + count * 7 : joined ? 104 : 60 + (rows - 1) * 54, turn = r() * 6.3;
  const spot = (i) => {
    if (loop) {
      const a = turn + i / count * Math.PI * 2, out = .8 + (i % 2 ? .2 : -.12) * (count > 10 ? 1 : .7) + (r() - .5) * .14;
      return [WIDTH / 2 + Math.cos(a) * (WIDTH / 2 - 26) * out, height / 2 + Math.sin(a) * (height / 2 - 16) * out];
    }
    if (joined) return [30 + (i + .5) / count * (WIDTH - 60) + (r() - .5) * 12, height / 2 + (i % 2 ? 1 : -1) * (10 + r() * 24)];
    const row = Math.floor(i / 6), inRow = Math.min(6, count - row * 6);
    return [24 + (i % 6 + .5) / inRow * (WIDTH - 48) + (r() - .5) * 18, 30 + row * 54 + (r() - .5) * 26];
  };
  const stars = Array.from({ length: count }, (_, i) => { const [x, y] = spot(i); return { x, y, size: 6.5 + r() * 3.5 }; });
  const lines = joined ? stars.map((_, i) => [i, i + 1]).filter(([, b]) => b < count) : [];
  if (loop) lines.push([count - 1, 0]);
  return { width: WIDTH, height, stars, joints: [], lines, art: [], shift: 0, latin: '', what: '' };
}

/** `rand` is a seeded 0..1 generator, so that a sky looks the same every time. */
export function layout({ figure, count, rand, joined = true }) {
  return figure && joined ? drawn(figure, count, rand) : plain(count, joined, rand);
}

/** Which lines light up, given which songs are named: those with named stars, or a way through joints to one, at both ends. */
export function lit({ stars, lines }, on) {
  if (on.every(Boolean)) return lines.map(() => true);
  const next = new Map();
  lines.forEach(([a, b], i) => { for (const [from, to] of [[a, b], [b, a]]) next.set(from, [...(next.get(from) ?? []), [to, i]]); });
  // true: a named star is reached; false: only unnamed ones; null: a loose end with no star beyond it.
  const reach = (start, without) => {
    if (start < stars.length) return on[start];
    const seen = new Set([start]), queue = [start];
    let found = null;
    while (queue.length) for (const [to, i] of next.get(queue.pop()) ?? []) {
      if (i === without || seen.has(to)) continue;
      seen.add(to);
      if (to >= stars.length) queue.push(to); else if (on[to]) return true; else found = false;
    }
    return found;
  };
  return lines.map(([a, b], i) => { const u = reach(a, i), v = reach(b, i); return u !== false && v !== false && (u === true || v === true); });
}
