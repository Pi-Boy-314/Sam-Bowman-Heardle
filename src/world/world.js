// Where things stand. The path has 32 stones, one for each second of the song, drawn in real perspective,
// so the six stops at 1, 2, 4, 8, 16 and 32 seconds come out evenly spaced.
import { lerp, follow, clamp } from './draw.js';
export const STOPS = [1, 2, 4, 8, 16, 32];
export function place(W, H, bank, head) {
  const wide = W / (bank - head) > 1.35, room = bank - head;
  const hz = head + room * (wide ? .43 : .4), near = bank - (wide ? 34 : 22) * clamp(room / 420, .5, 1.3), u = clamp(room / 440, .5, 1.35) * (wide ? 1.05 : clamp(W / 390, .8, 1.1));
  const short = room < 250, c = 8, f = (d) => c / (d + c), g = (d) => (f(d) - f(32)) / (f(1) - f(32));
  const door = { x: W * (wide ? .64 : .6), y: hz, s: u * (wide ? .72 : .6) };
  const swing = short ? [[0, .64], [.1, .625], [.19, .56], [.435, .45], [.68, .52], [.87, .43], [1, .34]] : wide ? [[0, .64], [.1, .63], [.19, .58], [.435, .47], [.68, .56], [.87, .5], [1, .41]] : [[0, .61], [.1, .615], [.19, .6], [.435, .54], [.68, .68], [.87, .7], [1, .62]];
  const y0 = hz + 24 * door.s, stones = [];
  for (let n = 1; n <= 32; n++) {
    const k = g(n), s = lerp(.13, 1, k ** 1.15), stop = STOPS.includes(n);
    stones.push({ n, k, s: s * u, stop, x: follow(swing, k) * W, y: lerp(y0, near, k), w: 58 * s * u * (stop ? 1.12 : .82) * (wide ? 1.15 : 1) });
  }
  return { W, H, bank, head, hz, near, u, wide, door, stones, size: (k) => lerp(.5, 1, k) * 76 * u };
}
