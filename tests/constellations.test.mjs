import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layout, lit, seat, WIDTH } from '../src/constellations.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../src/settings/${name}.json`, import.meta.url)));
const figures = read('constellations'), music = read('music');
const albums = {}, titles = {};
for (const song of music) if (song.album !== 'Single') { albums[song.album] = (albums[song.album] ?? 0) + 1; (titles[song.album] ??= []).push(song.title); }
const rand = () => .5;
const nearest = (stars) => Math.min(Infinity, ...stars.flatMap((a, i) => stars.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y))));

function sound(chart, count, label) {
  assert.equal(chart.stars.length, count, `${label}: a song was dropped`);
  const nodes = chart.stars.length + chart.joints.length;
  for (const line of chart.lines) for (const end of line) assert.ok(Number.isInteger(end) && end >= 0 && end < nodes, `${label}: a line to nowhere`);
  for (const s of chart.stars) assert.ok(s.x >= 22 && s.x <= WIDTH - 22 && s.y >= 16 && s.y <= chart.height - 16, `${label}: star at ${s.x},${s.y} outside ${chart.height}`);
  for (const j of chart.joints) assert.ok(j.x >= 0 && j.x <= WIDTH && j.y >= 0 && j.y <= chart.height, `${label}: joint outside`);
}

test('every album with more than two songs has a figure', () => {
  const missing = Object.entries(albums).filter(([name, n]) => n > 2 && !figures[name]).map(([name]) => name);
  assert.deepEqual(missing, []);
});

test('figures are well formed, and their songs are far enough apart to tap', () => {
  for (const [name, figure] of Object.entries(figures)) {
    const points = figure.stars.length + figure.joints.length;
    for (const line of figure.lines) for (const end of line) assert.ok(end >= 0 && end < points, `${name}: a line to nowhere`);
    assert.ok(Number.isInteger(figure.bright) && figure.stars[figure.bright], `${name}: no brightest star`);
    const count = albums[name] ?? figure.stars.length, chart = layout({ figure, count, rand });
    sound(chart, count, name);
    assert.ok(nearest(chart.stars) >= 30, `${name}: songs ${nearest(chart.stars).toFixed(1)} apart`);
  }
});

test('a figure copes with one song up to twice as many', () => {
  for (const [name, figure] of Object.entries(figures)) {
    for (let count = 1; count <= 2 * Math.max(albums[name] ?? 0, figure.stars.length); count++) {
      const chart = layout({ figure, count, rand });
      sound(chart, count, `${name} with ${count}`);
      assert.ok(nearest(chart.stars) >= 30, `${name} with ${count}: songs ${nearest(chart.stars).toFixed(1)} apart`);
    }
  }
});

test('however many songs there are, one star is the brightest', () => {
  for (const [name, figure] of Object.entries(figures)) {
    for (let count = 1; count <= 2 * figure.stars.length; count++) assert.equal(layout({ figure, count, rand }).stars.filter((s) => s.size === 13).length, 1, `${name} with ${count}`);
  }
});

test('songs with a place in the drawing sit there, and no song is lost or doubled', () => {
  const figure = { stars: [[30, 30], [90, 30], [150, 30]], bright: 1, seats: { Moon: 1, Gone: 0 } };
  const songs = ['Sun', 'Sea', 'Moon'].map((title) => ({ title }));
  assert.deepEqual(seat(songs, figure).map((s) => s.title), ['Sun', 'Moon', 'Sea']);
  assert.deepEqual(seat(songs.slice(2), figure).map((s) => s.title), ['Moon']);
  assert.deepEqual(seat(songs, undefined), songs);
  assert.deepEqual(songs.map((s) => s.title), ['Sun', 'Sea', 'Moon'], 'the list it was given is left alone');
  for (const [name, { seats, stars, ...rest }] of Object.entries(figures)) {
    for (const [title, spot] of Object.entries(seats)) assert.ok(titles[name].includes(title) && stars[spot], `${name}: no song or star for the seat of ${title}`);
    assert.equal(new Set(Object.values(seats)).size, Object.keys(seats).length, `${name}: two songs in one seat`);
    const songs = titles[name].map((title, id) => ({ title, id }));
    for (let count = 0; count <= songs.length; count++) {
      const sat = seat(songs.slice(0, count), { seats, stars, ...rest });
      assert.deepEqual(sat.map((s) => s.id).sort((a, b) => a - b), songs.slice(0, count).map((s) => s.id), `${name} with ${count}`);
    }
    const all = seat(songs, { seats, stars, ...rest });
    if (songs.length >= stars.length) for (const [title, spot] of Object.entries(seats)) assert.equal(all[spot].title, title, name);
  }
});

test('every figure has a name of its own and an engraving the page can draw', () => {
  const css = readFileSync(new URL('../src/components/games/YourSky.vue', import.meta.url), 'utf8');
  const names = Object.values(figures).flatMap((f) => [f.latin, f.what]);
  assert.equal(new Set(names).size, names.length, 'two figures share a name');
  for (const [name, figure] of Object.entries(figures)) {
    assert.ok(figure.latin && figure.what && figure.notes, `${name}: nothing to say`);
    assert.ok(figure.art.length, `${name}: no engraving`);
    for (const { how, at, by, time, twin, ...paths } of figure.art) {
      if (how) assert.ok(css.includes(`.go-${how}`), `${name}: the page does not know how to ${how}`);
      for (const n of [...(at ?? []), by ?? 0, time ?? 0, twin ?? 0]) assert.ok(Number.isFinite(n), `${name}: a movement without numbers`);
      for (const [layer, d] of Object.entries(paths)) {
        assert.ok(['wash', 'glow', 'ink', 'bold', 'pen', 'fine'].includes(layer), `${name}: unknown layer ${layer}`);
        assert.match(d, /^M[-\d MmLlCcz]+$/, `${name}: a broken path in ${layer}`);
      }
    }
    assert.ok(JSON.stringify(figure).length < 20000, `${name}: heavier than a figure should be`);
  }
});

test('an album with no figure, and the loose songs, still get a sky', () => {
  for (let count = 1; count <= 40; count++) {
    sound(layout({ figure: figures['No such album'], count, rand }), count, `plain ${count}`);
    const loose = layout({ count, rand, joined: false });
    sound(loose, count, `loose ${count}`);
    assert.deepEqual(loose.lines, []);
  }
});

test('lines light between named songs, through joints, and all of them once whole', () => {
  // star 0 - joint 2 - joint 3 - star 1, and a loose end past star 1
  const chart = { stars: [{}, {}], lines: [[0, 2], [2, 3], [3, 1], [1, 4]] };
  assert.deepEqual(lit(chart, [false, false]), [false, false, false, false]);
  assert.deepEqual(lit(chart, [true, false]), [false, false, false, false]);
  assert.deepEqual(lit(chart, [false, true]), [false, false, false, true]);
  assert.deepEqual(lit(chart, [true, true]), [true, true, true, true]);
  for (const [name, figure] of Object.entries(figures)) {
    const chart = layout({ figure, count: figure.stars.length, rand });
    assert.ok(lit(chart, chart.stars.map(() => true)).every(Boolean), name);
    assert.ok(!lit(chart, chart.stars.map(() => false)).some(Boolean), name);
  }
});
