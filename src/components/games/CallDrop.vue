<script setup>
// Call the Drop: a song builds and goes silent. Tap when the drop should hit, and it hits on your tap. Rules: drop.js.
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue';
import music from '@/settings/music.json';
import settings from '@/settings/settings.json';
import audioList from '@/settings/game-audio.json';
import { countIn, cut, points, ROUND, shareText, silence, verdict } from '@/drop';
import { RATE, samples, wav } from '@/wav';
import { shuffled } from '@/rapid';
import { special } from '@/clips';
import { choiceFor, playable } from '@/pool';
import { without } from '@/reported';
import { note } from '@/playtest';
import { readSaved, writeSaved } from '@/storage';
import { shareOrCopy } from '@/share';
import * as sound from '@/sound';
import { volume } from '@/prefs';
import Icon from '@/components/ui/Icon.vue';
import ClockLine from '@/components/ui/ClockLine.vue';
import StartCard from '@/components/ui/StartCard.vue';
import EndCard from '@/components/ui/EndCard.vue';
import SkyView from '@/components/ui/SkyView.vue';
import FeedbackBox from '@/components/FeedbackBox.vue';
import SongReport from '@/components/SongReport.vue';
import { finish as record } from '@/stats';

const NAME = 'Call the Drop', SPAN = 0.65; // seconds either side of the drop on the bar
const WRONG = ['Not the real drop', 'Timing is off', 'Cut off or broken', 'Wrong song'];
// Settings. Only some songs have a drop, so a choice may not reach a whole game.
const choice = choiceFor('drop', (songs) => audioList.drops.filter((d) => songs.some((s) => s.id === d.id)).length >= ROUND);
const songs = new Map(music.map((s) => [s.id, s]));
const art = (song) => song.art.replace(/\/\d+x\d+-/, '/500x500-');

const phase = ref('ready'); // ready, play, over, error
const stage = ref('build'); // build (heard), hush (silent, waiting for the tap), done
const question = shallowRef(null), upcoming = shallowRef(null);
const off = ref(null); // seconds from the drop of the last tap; null: no tap came
const fill = ref(0), lively = ref(false), hasty = ref(false), listening = ref(null);
const results = ref([]); // { song, off, points, full }
const best = ref(readSaved(choice.key('dropBest'), 0)), isNew = ref(false), copied = ref(false);
// The drop has its own <audio>, ready to go off the moment the tap lands.
const hit = new Audio();
hit.volume = volume();
let deck = [], coming, timers = [], frame, began = 0, doneAt = 0, run = 0, moving = false, alive = true;

async function make(entry, n) {
  const { build, drop, full } = cut(await samples(special(entry.clip)), entry.at, RATE);
  const song = songs.get(entry.id), quiet = silence(entry.beat, n, entry.at);
  new Image().src = art(song);
  return { song, clip: `${entry.clip} at ${entry.at}`, quiet, at: build.length / RATE, count: wav(countIn(build, drop, quiet, RATE)), drop: wav(drop), full: wav(full) };
}
const free = (q, all = true) => q && [q.count, q.drop, ...(all ? [q.full] : [])].forEach((s) => URL.revokeObjectURL(s.url));
/** Makes the next question early. A song that will not load is swapped for another. */
function prepare(n) {
  upcoming.value = null;
  const mine = ++run;
  coming = (async () => {
    for (let failed = 0; failed < 3 && deck.length; failed++) {
      try {
        const q = await make(deck.shift(), n);
        if (mine !== run || !alive) return free(q), null;
        return (upcoming.value = q);
      } catch { /* try another */ }
    }
    if (mine === run && alive) phase.value = 'error';
    return null;
  })();
}
function newDeck() {
  const ids = new Set(choice.only(playable()).map((s) => s.id));
  deck = choice.first(shuffled(without('drop', audioList.drops.filter((d) => ids.has(d.id)), (d) => d.clip, ROUND)));
  prepare(0);
}

const later = (seconds, act) => timers.push(setTimeout(act, seconds * 1000));
function hush() {
  timers.forEach(clearTimeout);
  timers = [];
  cancelAnimationFrame(frame);
  sound.stop();
  hit.pause();
  lively.value = false;
  listening.value = null;
}
function fail(e) { hush(); if (e?.name !== 'NotAllowedError') phase.value = 'error'; }

/** The build from its beginning, then silence. Everything after goes by the sound's own clock. */
function count() {
  hush();
  const q = question.value;
  stage.value = 'build';
  fill.value = 0;
  off.value = null;
  began = 0;
  hit.src = q.drop.url;
  hit.load();
  sound.play(q.count.url, { onStart: () => { if (!began) { began = performance.now(); watchSound(); } }, onError: fail });
}
function watchSound() {
  const q = question.value, t = sound.time();
  if (stage.value === 'build') {
    fill.value = Math.min(1, t / (q.at - q.quiet));
    if (t >= q.at - q.quiet) stage.value = 'hush';
  }
  if (stage.value === 'hush' && t >= q.at + 1.45) return land(null); // it comes by itself, from the same clip
  if (stage.value !== 'done') frame = requestAnimationFrame(watchSound);
}
function tap(e) {
  if (phase.value !== 'play' || e.target?.closest?.('.top, dialog')) return;
  if (stage.value === 'build') { hasty.value = true; later(1.2, () => (hasty.value = false)); return; }
  if (stage.value !== 'hush') return;
  e.preventDefault();
  const at = sound.time() - question.value.at;
  sound.stop();
  hit.play().catch(() => {});
  land(at);
}
function land(at) {
  cancelAnimationFrame(frame);
  stage.value = 'done';
  doneAt = Date.now();
  off.value = at;
  hasty.value = false;
  const q = question.value, got = at === null ? 0 : points(at);
  results.value = [...results.value, { song: q.song, clip: q.clip, off: at, points: got, full: q.full }];
  note(NAME, { song: q.song.title, said: at === null ? 'no tap' : `${Math.round(at * 1000)} ms`, right: got >= 40 });
  lively.value = got > 0;
  later(5, hush);
  if (results.value.length < ROUND) prepare(results.value.length);
}
function again() {
  hush();
  lively.value = false;
  const q = question.value;
  sound.play(q.full.url, { onStart: () => { hushAfter(q.full.seconds); later(q.at, () => (lively.value = true)); }, onError: fail });
}
const hushAfter = (seconds) => later(seconds + .1, hush);

function ask(q) {
  question.value = q;
  count();
}
function start() {
  if (!upcoming.value) return;
  if (isNew.value) best.value = score.value;
  results.value.forEach((r) => URL.revokeObjectURL(r.full.url));
  results.value = [];
  isNew.value = copied.value = false;
  phase.value = 'play';
  ask(upcoming.value); // inside the tap, so iPhones allow the sound
}
async function onward() {
  // The tap that called the drop must not skip the answer.
  if (stage.value !== 'done' || moving || Date.now() - doneAt < 700) return;
  hush();
  if (results.value.length === ROUND) return finish();
  moving = true;
  const q = upcoming.value ?? await coming;
  moving = false;
  if (!q || !alive || phase.value !== 'play') return;
  free(question.value, false); // its whole clip is kept for the list at the end
  ask(q);
}
function finish() {
  phase.value = 'over';
  free(question.value, false);
  note(NAME, { result: `${score.value} points` });
  record('drop', { score: score.value, own: choice.own });
  isNew.value = score.value > best.value;
  if (isNew.value) writeSaved(choice.key('dropBest'), score.value);
  newDeck();
}
function replay(i) {
  const same = listening.value === i, clip = results.value[i].full;
  hush();
  if (same) return;
  listening.value = i;
  sound.play(clip.url, { onStart: () => hushAfter(clip.seconds), onError: fail });
}
async function share() { copied.value = await shareOrCopy(shareText(settings['heardle-name'], results.value.map((r) => r.points), settings['site-url']), choice.mark); }

const score = computed(() => results.value.reduce((sum, r) => sum + r.points, 0));
const number = computed(() => Math.min(ROUND, results.value.length + (stage.value === 'done' ? 0 : 1)));
const last = computed(() => results.value.at(-1));
const message = computed(() => stage.value === 'done' ? verdict(off.value) : hasty.value ? 'Not yet. Wait for the silence.' : stage.value === 'hush' ? 'Keep counting…' : 'Listen, and count along');
const pose = computed(() => phase.value === 'over' ? (isNew.value ? 'delight' : 'stand') : phase.value !== 'play' ? 'stand'
  : stage.value !== 'done' ? 'listen' : last.value.points >= 40 ? 'delight' : 'puzzled');
// Dark while it is silent; the drop brings the light.
const hour = computed(() => stage.value === 'done' ? Math.max(.25, last.value.points / 100) : 0);
const glass = computed(() => stage.value === 'done' ? Math.round(last.value.points / 100 * 7) : stage.value === 'hush' ? 0 : Math.floor(fill.value * 4));
const mark = computed(() => 50 + Math.max(-1, Math.min(1, (off.value ?? SPAN) / SPAN)) * 50);

function keys(e) {
  if (phase.value !== 'play' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (stage.value === 'done') { if (e.key === 'Enter' && document.activeElement === document.body) { e.preventDefault(); onward(); } return; }
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tap(e); }
}
// Leaving the page in the middle of a count starts it over.
function seen() {
  if (phase.value !== 'play') { if (document.hidden) hush(); return; }
  if (document.hidden) { if (stage.value === 'done') hush(); else { hush(); stage.value = 'build'; } }
  else if (stage.value !== 'done') count();
}
onMounted(() => {
  document.addEventListener('keydown', keys);
  document.addEventListener('visibilitychange', seen);
  newDeck();
});
onUnmounted(() => {
  alive = false;
  hush();
  free(question.value, !results.value.length);
  free(upcoming.value);
  results.value.forEach((r) => URL.revokeObjectURL(r.full.url));
  document.removeEventListener('keydown', keys);
  document.removeEventListener('visibilitychange', seen);
});
function retry() { phase.value = 'ready'; stage.value = 'build'; newDeck(); }
</script>

<template>
  <main class="game drop" :class="{ 'play play-area has-button': phase === 'play', dark: stage === 'hush' }" @pointerdown="tap">
    <template v-if="phase === 'play'">
      <h1 class="sr">{{ NAME }}</h1>
      <ClockLine :score="`${score} points`" :seconds="`${number}/${ROUND}`" :hurry="false" :best="best ? `Best ${best}` : ''" :share="results.length / ROUND"/>
      <SkyView key="play" class="view" clear :hour="hour" :fade="stage === 'done' ? .5 : .9" :glass="glass" :pose="pose" :playing="lively || stage === 'build'">
        <div v-if="stage === 'done'" class="said"><img :src="art(question.song)" alt=""><p>{{ question.song.title }}</p><SongReport :key="question.clip" :game="NAME" :song="question.song.title" from="drop" :clip="question.clip.split(' ')[0]" :about="question.clip" :reasons="WRONG"/></div>
      </SkyView>
      <div class="deck">
        <!-- Counting: the build fills the bar. Afterwards: where the drop was (the line) and where the tap landed (the star). -->
        <div class="time" aria-hidden="true">
          <template v-if="stage === 'done'"><span>Early</span><div class="fill"><b/><svg viewBox="0 0 20 20" :style="{ left: `${mark}%` }"><path d="M10 0L12.500 7.500L20 10L12.500 12.500L10 20L7.500 12.500L0 10L7.500 7.500Z"/></svg></div><span class="length">Late</span></template>
          <template v-else><div class="fill"><i :style="{ transform: `scaleX(${fill})` }"/></div></template>
        </div>
        <p class="message" :class="{ bad: stage === 'done' && last.points < 40 }" role="status">{{ message }}</p>
      </div>
      <div v-if="stage === 'done'" class="pair">
        <button class="btn" @click="again">Hear it whole</button>
        <button class="btn go" @click="onward">{{ results.length === ROUND ? 'See your score' : 'Next song' }}</button>
      </div>
      <button v-else class="btn go call" :disabled="stage === 'build'">{{ stage === 'build' ? 'Wait for the silence' : 'Tap anywhere for the drop' }}</button>
    </template>

    <template v-else-if="phase === 'over'">
      <SkyView class="view" key="over" :hour="1" :fade="1" open :pose="pose" :playing="listening !== null"/>
      <EndCard title="Five drops" :number="score" :word="`of ${ROUND * 100} points`" :best="best ? `Best ${best}` : ''" :is-new="isNew" @again="start">
        <ol class="song-rows" aria-label="Your five songs">
          <li v-for="(r, i) in results" :key="r.song.id">
            <img :src="art(r.song)" alt="" width="40" height="40">
            <span class="name">{{ r.song.title }}<br><small>{{ r.off === null ? 'No tap' : verdict(r.off) }}</small></span>
            <b>{{ r.points }}</b>
            <button class="hear" :aria-label="`${listening === i ? 'Stop' : 'Play'} ${r.song.title}`" @click="replay(i)"><Icon :name="listening === i ? 'stop' : 'play'"/></button>
            <SongReport :game="NAME" :song="r.song.title" from="drop" :clip="r.clip.split(' ')[0]" :about="r.clip" :reasons="WRONG"/>
          </li>
        </ol>
        <template #actions><button class="btn" @click="share">{{ copied ? 'Copied' : 'Share score' }}</button></template>
        <template #after><FeedbackBox :game="NAME"/></template>
      </EndCard>
    </template>

    <template v-else>
      <SkyView class="view" key="ready" :hour="0" :fade="1.4" :glass="0"/>
      <div v-if="phase === 'error'" class="intro card">
        <h1>{{ NAME }}</h1>
        <p>The clips aren’t loading. Check your connection and try again.</p>
        <button class="btn go" @click="retry">Try again</button>
      </div>
      <StartCard v-else :name="NAME" :lines="['A song builds up, then goes silent.', 'Keep counting, and tap when the drop should hit.', 'Five songs, 100 points each.']" :best="best ? `Best ${best}` : ''" :waiting="!upcoming" :songs="choice.note" @start="start">
        <p class="tip">Wireless headphones play a little late, so the speaker is fairer.</p>
      </StartCard>
    </template>
  </main>
</template>

<style scoped>
.drop.play{touch-action:manipulation;user-select:none;-webkit-user-select:none}
.fill{position:relative;flex:1;height:14px;background:var(--well)}
.fill i{display:block;height:100%;background:var(--ink);transform-origin:left}
.fill b{position:absolute;left:50%;top:-4px;bottom:-4px;width:2px;margin-left:-1px;background:var(--text)}
.fill svg{position:absolute;top:-6px;width:26px;height:26px;margin-left:-13px;fill:var(--ink);stroke:var(--page);stroke-width:1.500;animation:land .35s cubic-bezier(.2,1.6,.4,1)}
@keyframes land{from{transform:scale(2.4);opacity:0}}
.drop>.deck{max-width:560px}
.intro .tip{font-size:15px;color:var(--quiet)}
.song-rows b{min-width:32px;text-align:right}
/* The silence: the light goes out of the picture */
.drop .view::before{content:"";position:fixed;inset:0;background:var(--page);opacity:0;transition:opacity .5s;pointer-events:none}
.drop.dark .view::before{opacity:.72}
.drop.play>:not(.view){position:relative}
.said .flag{margin:-8px 0 -10px}
.view .said{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
.said img{width:clamp(56px,13dvh,120px);aspect-ratio:1;border-radius:3px}
@media (max-height:500px) and (min-width:560px){
  .drop.play .view{min-height:0}
  .view .said{right:0;padding:8px}
  .said img{width:56px}
  main.game.drop.play>.clock{grid-row:1}
  main.game.drop.play .view{grid-row:2/4}
  main.game.drop.play>.deck{grid-column:2;grid-row:2;align-self:end;width:100%;max-width:none;margin:0 0 8px}
  main.game.drop.play>:is(.call,.pair){grid-column:2;grid-row:3;width:100%;max-width:none;margin:0}
}
</style>
