<script setup>
// One cover a day, the same for everyone, shown as big blocks of color that sharpen with each try.
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import music from '@/settings/music.json';
import extras from '@/settings/extras.json';
import settings from '@/settings/settings.json';
import { blocksFor, covers, hint, isRight, options, squares, TRIES } from '@/cover';
import { calm } from '@/prefs';
import { dayId, puzzleNumber, SelectedMusic } from '@/game';
import { todays } from '@/today';
import { moment } from '@/clips';
import * as sound from '@/sound';
import { note } from '@/playtest';
import { shareOrCopy } from '@/share';
import { readSaved, writeSaved } from '@/storage';
import { go } from '@/nav';
import SkyView from '@/components/ui/SkyView.vue';
import TitleBox from '@/components/ui/TitleBox.vue';
import TryMark from '@/components/ui/TryMark.vue';
import FeedbackBox from '@/components/FeedbackBox.vue';
import { finish } from '@/stats';

const NAME = 'Blurry Cover';
const cover = todays(covers(music, extras.released), 'cover', (c) => c.songs.map((s) => s.id));
const choices = options(music);
const song = cover.songs.find((s) => s.id !== SelectedMusic.id) ?? cover.songs[0];
const clip = moment(song.id, 2);

const saved = readSaved('cover', null);
const tries = ref(saved?.day === dayId && Array.isArray(saved.tries) ? saved.tries : []); // choice ids, or '' for a skip
const rows = computed(() => tries.value.map((id) => {
  const said = choices.find((o) => o.id === id);
  return id ? { kind: isRight(cover, said) ? 'right' : 'wrong', title: said?.title ?? id } : { kind: 'skip' };
}));
const won = computed(() => rows.value.some((r) => r.kind === 'right'));
const done = computed(() => won.value || tries.value.length >= TRIES);
watch(tries, () => writeSaved('cover', { day: dayId, tries: tries.value, done: done.value, won: won.value }), { deep: true });

const revealed = ref(done.value); // the answer's page, a moment after the last try
const notice = ref(''), copied = ref(false), playing = ref(false), puzzled = ref(false);
const status = computed(() => {
  const n = tries.value.length, last = rows.value.at(-1), left = TRIES - n;
  if (done.value) return { text: won.value ? 'Right.' : 'Not this time.' };
  const tail = left === 1 ? 'Last try.' : `${left} tries left.`;
  if (!n) return { text: 'Name the album or single.' };
  return last.kind === 'wrong' ? { cut: `Not ${last.title}`, text: `. ${tail}` } : { text: tail };
});

// The picture. It is only ever drawn, never read back (it comes from another site).
const SIZE = 720;
const canvas = ref(), picture = ref('loading');
const img = new Image();
let fade = 0, shown = false;

/** The picture as `n` blocks across, averaged by halving, then blown up with hard edges. 0: all of it. */
function mosaic(n) {
  const out = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const pen = out.getContext('2d');
  pen.imageSmoothingQuality = 'high';
  if (!n) { pen.drawImage(img, 0, 0, SIZE, SIZE); return out; }
  let from = img, w = img.naturalWidth;
  while (w > n) {
    w = Math.max(n, Math.floor(w / 2));
    const half = Object.assign(document.createElement('canvas'), { width: w, height: w });
    const small = half.getContext('2d');
    small.imageSmoothingQuality = 'high';
    small.drawImage(from, 0, 0, w, w);
    from = half;
  }
  pen.imageSmoothingEnabled = false;
  pen.drawImage(from, 0, 0, SIZE, SIZE);
  return out;
}
function draw() {
  if (!canvas.value || picture.value !== 'ready') return;
  cancelAnimationFrame(fade);
  const pen = canvas.value.getContext('2d'), next = mosaic(blocksFor(tries.value.length, done.value));
  if (!shown || calm()) { shown = true; return pen.drawImage(next, 0, 0); }
  let start;
  const step = (now) => {
    const t = Math.min(1, (now - (start ??= now)) / 500);
    pen.globalAlpha = t * t; // laid over itself each frame, so this eases in
    pen.drawImage(next, 0, 0);
    pen.globalAlpha = 1;
    if (t < 1) fade = requestAnimationFrame(step);
  };
  fade = requestAnimationFrame(step);
}
function load() {
  picture.value = 'loading';
  img.onload = () => { picture.value = 'ready'; draw(); };
  img.onerror = () => (picture.value = 'error');
  img.src = cover.art.replace(/\/\d+x\d+-/, '/500x500-');
}
watch(tries, draw, { deep: true, flush: 'post' });

let quiet, finishing, calming, shownAt = Date.now();
function stop() {
  clearTimeout(quiet);
  sound.stop();
  playing.value = false;
}
/** The reward. Must start straight from a tap. */
function listen() {
  stop();
  notice.value = '';
  playing.value = true;
  sound.play(clip, {
    onStart: () => (quiet = setTimeout(stop, 10500)), // the clips are ten seconds long
    onError: () => { stop(); notice.value = "The clip didn't load. Try again."; },
  });
}

const box = ref();
function guess(id) {
  if (done.value) return;
  if (id && tries.value.includes(id)) return (notice.value = 'You already tried that one.');
  notice.value = '';
  box.value.clear();
  tries.value.push(id);
  const last = rows.value.at(-1);
  note(NAME, { song: cover.name, said: last.title ?? 'Skipped', right: last.kind === 'right', ms: Date.now() - shownAt });
  shownAt = Date.now();
  clearTimeout(calming);
  puzzled.value = last.kind === 'wrong';
  calming = setTimeout(() => (puzzled.value = false), 1300);
  if (!done.value) return;
  note(NAME, { result: won.value ? `got it in ${tries.value.length}` : 'missed it' });
  finish('cover', { won: won.value, tries: tries.value.length });
  listen();
  finishing = setTimeout(() => (revealed.value = true), won.value ? 2400 : 1600);
}

async function share() {
  const score = won.value ? tries.value.length : 'X';
  copied.value = await shareOrCopy(`${settings['heardle-name']} Heardle: ${NAME} #${puzzleNumber} ${score}/${TRIES}\n${squares(rows.value.map((r) => r.kind))}\n${settings['site-url']}`);
}

// The figure stands in the open sky left of the cover, level with its foot.
function place(el, sky) {
  const rect = (el.querySelector('.frame') ?? el).getBoundingClientRect(), box = el.getBoundingClientRect();
  const sideways = matchMedia('(max-height: 500px) and (min-width: 560px)').matches;
  const gap = sideways ? rect.left - box.left : rect.left;
  const size = Math.max(34, Math.min(sky.wide ? 92 : 64, gap * .9));
  const x = sky.wide ? rect.left - Math.min(gap / 2, 130) : rect.left - gap / 2;
  return { y: rect.bottom - 30, x, foot: rect.bottom, size };
}
const endPlace = (el, sky) => {
  const rect = el.querySelector('.frame').getBoundingClientRect();
  const gap = sky.wide ? 260 : rect.left;
  return { y: rect.bottom - 30, x: rect.left - gap / 2, foot: rect.bottom, size: Math.max(34, Math.min(sky.wide ? 92 : 64, gap * .9)) };
};

const rejected = ref(false);

onMounted(() => { load(); fetch(clip).catch(() => {}); });
onUnmounted(() => {
  cancelAnimationFrame(fade);
  clearTimeout(finishing);
  clearTimeout(calming);
  img.onload = img.onerror = null;
  stop();
});
</script>

<template>
  <main v-if="!revealed" class="puzzle play-area cover-game" :class="{ won: done && won }">
    <h1 class="sr">{{ NAME }}</h1>
    <ol class="tries" aria-label="Your tries">
      <li v-for="i in TRIES" :key="i" class="row" :class="rows[i - 1]?.kind ?? (i - 1 === tries.length && !done ? 'now' : 'unused')"
          :aria-current="i - 1 === tries.length && !done ? 'step' : undefined">
        <TryMark :i="i - 1" :kind="rows[i - 1]?.kind"/>
        <span class="sr">Try {{ i }}: {{ !rows[i - 1] ? 'not used' : rows[i - 1].kind === 'skip' ? 'skipped' : `${rows[i - 1].title}, ${rows[i - 1].kind}` }}</span>
      </li>
    </ol>
    <SkyView class="pic" :pose="done ? (won ? 'delight' : 'sleep') : puzzled ? 'puzzled' : 'stand'" :level="done ? 5 : tries.length" :open="done && won" :place="place">
      <div class="frame">
        <canvas ref="canvas" :width="SIZE" :height="SIZE" role="img" aria-label="Today's cover, very blurry"/>
        <div v-if="picture !== 'ready'" class="waiting" role="status">
          <template v-if="picture === 'error'">
            <p>The cover didn't load.</p>
            <button class="btn" @click="load">Try again</button>
          </template>
          <p v-else>Loading…</p>
        </div>
      </div>
    </SkyView>
    <div class="deck">
      <p class="message" :class="{ bad: notice || rejected }" aria-live="polite">
        <template v-if="notice">{{ notice }}</template>
        <template v-else-if="rejected">Pick a name from the list.</template>
        <template v-else><span v-if="status.cut" class="cut">{{ status.cut }}</span><span>{{ status.text }}</span></template>
      </p>
      <p class="message clue" :class="{ given: tries.length >= 3 }" aria-live="polite">{{ done ? '' : hint(cover, tries.length) }}</p>
    </div>
    <div class="answer">
      <div class="slot"><TitleBox ref="box" :songs="choices" hint="Album or single name" :disabled="done" @pick="guess($event.id)" @miss="rejected = true" @edit="rejected = false; notice = ''"/></div>
      <div class="pair">
        <button class="btn" :disabled="done" @click="guess('')">{{ tries.length >= TRIES - 1 ? 'Skip to answer' : 'Skip' }}</button>
        <button class="btn go" :disabled="done" @click="box.submit()">Submit</button>
      </div>
    </div>
  </main>

  <main v-else class="result cover-end">
    <SkyView class="stage" :pose="won ? 'delight' : 'sleep'" :open="won" :place="endPlace">
      <img class="frame" :src="cover.art.replace(/\/\d+x\d+-/, '/500x500-')" :alt="`Cover of ${cover.name}`" width="220" height="220">
    </SkyView>
    <div class="card answer-card">
      <h1>{{ won ? `You got it in ${tries.length} ${tries.length === 1 ? 'try' : 'tries'}` : 'Not this time' }}</h1>
      <div class="song-card">
        <h2>{{ cover.name }}</h2>
        <p>{{ cover.album ? 'Album' : 'Single' }}{{ cover.year && `, ${cover.year}` }}</p>
        <a :href="song.url" target="_blank" rel="noopener noreferrer">Open on YouTube</a>
      </div>
      <ol class="squares" aria-label="How your tries went">
        <li v-for="i in TRIES" :key="i" :class="rows[i - 1]?.kind ?? 'unused'" role="img" :aria-label="`Try ${i}: ${rows[i - 1]?.kind ?? 'not used'}`"><TryMark :i="i - 1" :kind="rows[i - 1]?.kind"/></li>
      </ol>
      <p v-if="notice" class="problem" role="alert">{{ notice }}</p>
      <button class="btn" @click="playing ? stop() : listen()">{{ playing ? 'Stop' : 'Play a clip' }}</button>
      <button class="btn go" @click="share">{{ copied ? 'Copied' : 'Share result' }}</button>
    </div>
    <p class="card">A new one arrives with tomorrow's puzzle.</p>
    <FeedbackBox :game="NAME"/>
    <button class="btn" @click="go('games')">All games</button>
  </main>
</template>

<style scoped>
.tries { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; width: 100%; max-width: 592px; padding: 8px 16px 0; margin: 0 auto; list-style: none; }
.tries .row, .tries .row.now { justify-content: center; padding: 0; }
.pic { flex: 1; min-height: 0; display: flex; align-items: flex-end; justify-content: center; container-type: size; margin: 10px 0 14px; }
/* As large a square as the opening allows */
.frame { border: 1px solid var(--ink); border-radius: 3px; }
.pic .frame { position: relative; width: min(250px, 100cqh, 100cqw - 96px); aspect-ratio: 1; background: var(--page); }
canvas { display: block; width: 100%; height: 100%; }
.waiting { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 8px; text-align: center; font-size: 15px; }
.deck { display: grid; align-content: center; min-height: 67px; }
.message.clue.given { color: var(--text); font-weight: 600; }
.cover-end .squares { flex-wrap: nowrap; gap: min(8px, 2vw); }
.cover-end .squares li { flex: 0 1 40px; }
.cover-end .stage { display: flex; justify-content: center; align-items: flex-end; height: auto; min-height: 0; padding: 16px 0 6px; }
.cover-end img.frame { display: block; width: min(220px, 62vw); height: auto; aspect-ratio: 1; }
@media (min-width: 700px) and (min-height: 501px) {
  .tries { max-width: 520px; padding: 12px 0 0; }
  .pic { margin-bottom: 20px; }
  .pic .frame { width: min(340px, 100cqh, 100cqw - 96px); }
}
/* Phone on its side: the cover on the left, everything you press on the right */
@media (max-height: 500px) and (min-width: 560px) {
  main.puzzle.cover-game .pic { grid-column: 1; grid-row: 1 / 4; margin: 4px 0; align-items: center; }
  main.puzzle.cover-game .tries { grid-column: 2; grid-row: 1; align-self: end; padding: 0 0 10px; --row: 36px; }
  main.puzzle.cover-game .tries .mk { width: 28px; height: 28px; }
}
</style>
