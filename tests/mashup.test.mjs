import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BEST, choices, deal, points, shareText, toggle } from '../src/mashup.js';
import { baseTitle } from '../src/rapid.js';

const songs = Array.from({ length: 20 }, (_, i) => ({ id: `s${i}`, title: `Song ${i}`, album: i < 10 ? 'A' : 'B' }));
songs.push({ id: 'remix', title: 'Song 0 (Remix)', album: 'A' });
const mashups = songs.slice(0, 20).flatMap((a, i) => [1, 3].map((n) => ({ ids: [a.id, `s${(i + n) % 20}`], file: `${i}-${n}` })));

test('no song comes back, and songs held back are left out', () => {
    for (let n = 0; n < 50; n++) {
        const deck = deal(mashups, songs.filter((s) => s.id !== 's3'));
        const ids = deck.flatMap((m) => m.ids);
        assert.equal(new Set(ids).size, ids.length);
        assert.ok(!ids.includes('s3'));
    }
    assert.equal(deal([{ ids: ['s0', 'remix'] }], songs).length, 0);
});

test('six choices with both songs and different base titles', () => {
    for (let n = 0; n < 50; n++) {
        const list = choices(['s0', 's12'], songs);
        assert.equal(list.length, 6);
        assert.ok(['s0', 's12'].every((id) => list.some((s) => s.id === id)));
        assert.equal(new Set(list.map((s) => baseTitle(s.title))).size, 6);
    }
});

test('picking, points and sharing', () => {
    assert.deepEqual(toggle(['a'], 'b'), ['a', 'b']);
    assert.deepEqual(toggle(['a', 'b'], 'a'), ['b']);
    assert.deepEqual(toggle(['a', 'b'], 'c'), ['b', 'c']);
    assert.equal(points(['a', 'c'], ['a', 'b']), 1);
    assert.equal(BEST, 16);
    assert.equal(shareText('X', [2, 1, 0], 'x.y'), 'X Heardle: Mashup 3/16\n🟩🟨🟥\nx.y');
});
