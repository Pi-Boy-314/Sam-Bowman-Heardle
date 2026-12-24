// Mashup: two songs at once, name both. The rules, kept apart from the screen.
import { baseTitle, closest, shuffled } from './rapid.js';

export const ROUND = 8;
export const BEST = ROUND * 2;
const SQUARES = ['🟥', '🟨', '🟩'];

/**
 * Every mashup that can follow the ones before it without a song coming back, in random order.
 * The first ROUND are the game, the rest are spares. `songs` is what may be used today.
 */
export function deal(mashups, songs, random = Math.random) {
    const byId = new Map(songs.map((s) => [s.id, s])), used = new Set();
    return shuffled(mashups, random).filter(({ ids: [a, b] }) => {
        if (!byId.has(a) || !byId.has(b) || used.has(a) || used.has(b)) return false;
        if (baseTitle(byId.get(a).title) === baseTitle(byId.get(b).title)) return false;
        used.add(a).add(b);
        return true;
    });
}

/** Six choices: both songs, and two that are easy to mix up with each. No two share a base title. */
export function choices(ids, songs, released = {}, random = Math.random) {
    const truth = ids.map((id) => songs.find((s) => s.id === id));
    const used = new Set(truth.map((s) => baseTitle(s.title))), out = [...truth];
    for (const answer of truth) {
        let wanted = 2;
        for (const song of [...closest(answer, songs, released, random), ...shuffled(songs, random)]) {
            if (!wanted) break;
            if (used.has(baseTitle(song.title))) continue;
            used.add(baseTitle(song.title));
            out.push(song);
            wanted--;
        }
    }
    return shuffled(out, random);
}

/** Tapping a chosen title takes it back. A third title takes the place of the first one chosen. */
export const toggle = (picks, id) => picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id].slice(-2);

export const points = (picks, ids) => ids.filter((id) => picks.includes(id)).length;

export const shareText = (name, scores, url) =>
    `${name} Heardle: Mashup ${scores.reduce((a, b) => a + b, 0)}/${BEST}\n${scores.map((s) => SQUARES[s]).join('')}\n${url}`;
