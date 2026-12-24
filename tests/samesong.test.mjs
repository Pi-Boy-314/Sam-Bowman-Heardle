import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHOICES, deck, lookalikes, makeQuestion, ROUND, seconds, shareText } from '../src/samesong.js';
import { baseTitle } from '../src/rapid.js';
import music from '../src/settings/music.json' with { type: 'json' };
import extras from '../src/settings/extras.json' with { type: 'json' };

test('four snippets of four songs, one of them another part of the answer', () => {
    for (let go = 0; go < 30; go++) deck(music).forEach((answer, n) => {
        const q = makeQuestion(answer, music, n, extras.released);
        assert.equal(q.options.length, CHOICES);
        assert.equal(new Set(q.options.map((o) => baseTitle(o.song.title))).size, CHOICES);
        const right = q.options.filter((o) => o.song.id === answer.id);
        assert.equal(right.length, 1);
        assert.notEqual(right[0].part, q.part);
        for (const o of q.options) assert.ok(o.part >= 1 && o.part <= 3);
    });
});
test('it gets harder', () => {
    assert.ok(seconds(7) < seconds(0));
    assert.ok(lookalikes(7) > lookalikes(0));
});
test('eight different songs', () => assert.equal(new Set(deck(music).map((s) => baseTitle(s.title))).size, ROUND));
test('share text', () => assert.equal(shareText('Sam Bowman', [true, false], 'https://x'), 'Sam Bowman Heardle: Same Song 1/8\n🟩🟥\nhttps://x'));
