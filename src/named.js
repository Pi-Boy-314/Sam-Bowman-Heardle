// Every song the player has ever named, in any game: { song id: day number }. "Your sky" draws them as stars.
import { readSaved, writeSaved } from '@/storage';
import { dayId } from '@/game';

export function allNamed() {
    const named = readSaved('named', {});
    // Daily puzzles won before this list existed count too.
    for (const g of readSaved('userStats', [])) if (g?.isFinished && g.song && g.guessed?.at?.(-1)?.isCorrect) named[g.song] ??= g.id;
    return named;
}

/** Call this whenever the player gets a song right. Returns true the first time. */
export function named(id) {
    const list = readSaved('named', {});
    if (id in list) return false;
    writeSaved('named', { ...list, [id]: dayId });
    return true;
}
