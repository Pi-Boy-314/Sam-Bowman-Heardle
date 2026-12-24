import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAP, KINDS, LIVES, answer, defensible, groups, isOver, newRun, nextQuestion, tier } from '../src/oddone.js';
import { baseTitle } from '../src/rapid.js';
import music from '../src/settings/music.json' with { type: 'json' };
import extras from '../src/settings/extras.json' with { type: 'json' };
import settings from '../src/settings/settings.json' with { type: 'json' };

const data = { released: extras.released, together: extras.together, friend: settings['related-heardles']?.[0]?.name.replace(/ Heardle$/, '') };
const seeded = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test('thousands of questions: one odd song, no secret, no repeats, every kind', () => {
    const kinds = new Set();
    for (let seed = 1; seed <= 100; seed++) {
        const random = seeded(seed), secret = music[seed % music.length].id;
        const songs = music.filter((s) => s.id !== secret);
        const all = Object.fromEntries(KINDS.map((k) => [k, groups(k, songs, data)]));
        let run = newRun();
        for (let n = 0; n < 40; n++) {
            const q = nextQuestion(run, songs, data, random);
            assert.ok(q, `seed ${seed} question ${n}`);
            kinds.add(q.kind);
            if (n < 6) assert.ok(['album', 'remix', 'together'].includes(q.kind), `${q.kind} too early at ${n}`);
            if (n < 9) assert.ok(tier(n).includes(q.kind), `${q.kind} out of turn at ${n}`);
            const ids = q.songs.map((s) => s.id);
            assert.equal(new Set(ids).size, 4);
            assert.ok(!ids.includes(secret));
            assert.equal(new Set(q.songs.map((s) => baseTitle(s.title))).size, 4);
            const inside = new Set(all[q.kind].find((g) => g.reason === q.reason).inside.map((s) => s.id));
            assert.deepEqual(q.songs.filter((s) => !inside.has(s.id)), [q.odd]);
            assert.ok(defensible(q.songs, q.songs.indexOf(q.odd), data));
            const recent = new Set(run.asked.slice(-GAP).flatMap((x) => x.songs.map((s) => s.id)));
            assert.ok(!ids.some((id) => recent.has(id)), `repeat at seed ${seed} question ${n}`);
            assert.ok(!run.asked.some((x) => x.group === q.group));
            run = answer(run, q, q.odd.id);
        }
    }
    assert.deepEqual([...kinds].sort(), [...KINDS].sort());
});

test('another trait pointing elsewhere is turned down', () => {
    const song = (id, title, album) => ({ id, title, album });
    const four = [song('a', 'one two', 'X'), song('b', 'three four', 'X'), song('c', 'five six (Y Remix)', 'X'), song('d', 'seven eight', 'Z')];
    assert.equal(defensible(four, 3, {}), false);
    four[2].title = 'five six';
    assert.equal(defensible(four, 3, {}), true);
});

test('three misses end the run and do not reset the score', () => {
    const random = seeded(7);
    let run = newRun();
    let q = nextQuestion(run, music, data, random);
    run = answer(run, q, q.odd.id);
    for (let i = 0; i < LIVES; i++) {
        assert.ok(!isOver(run));
        q = nextQuestion(run, music, data, random);
        run = answer(run, q, q.songs.find((s) => s !== q.odd).id);
    }
    assert.ok(isOver(run));
    assert.equal(run.score, 1);
});
