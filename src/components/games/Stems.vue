<script setup>
// One song a day, taken apart: drums, then bass, melody and voice. Same song for everyone.
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import music from '@/settings/music.json';
import settings from '@/settings/settings.json';
import schedule from '@/settings/schedule.json';
import extras from '@/settings/extras.json';
import { fromWhere } from '@/hint';
import gameAudio from '@/settings/game-audio.json';
import { clearOf, inPlay, LAYERS, mixName, ROW_TEXT, skipLabel, squares, TRIES, unlocked } from '@/stems';
import { songIdForDay } from '@/daily';
import { dayId, puzzleNumber, SelectedMusic } from '@/game';
import { todays } from '@/today';
import { moment, special } from '@/clips';
import { note } from '@/playtest';
import { shareOrCopy } from '@/share';
import { volume } from '@/prefs';
import { named } from '@/named';
import { readSaved, writeSaved } from '@/storage';
import { go } from '@/nav';
import PuzzleBoard from '@/components/ui/PuzzleBoard.vue';
import GlassBar from '@/components/ui/GlassBar.vue';
import SkyView from '@/components/ui/SkyView.vue';
import TryMark from '@/components/ui/TryMark.vue';
import FeedbackBox from '@/components/FeedbackBox.vue';
import SongReport from '@/components/SongReport.vue';
import { finish } from '@/stats';

const NAME = 'Stems';
const SONG = TRIES; // what is playing: a mix 0-3, or the song itself
const TIMES = Array(TRIES).fill(8); // every clip is 8 seconds

// Never today's daily song, nor the one Backwards plays today.
const avoid = [SelectedMusic.id, songIdForDay(schedule, dayId + Math.floor(schedule.order.length / 2))];
const songs = inPlay(gameAudio.stems, dayId);
const pick = clearOf(songs, todays(songs, 'stems', (s) => [s.id]), avoid);
const song = music.find((s) => s.id === pick.id);
const urls = [...pick.files.map(special), moment(pick.id, 2)];

const saved = readSaved('stems', null);
const tries = ref(saved?.day === dayId && Array.isArray(saved.tries) ? saved.tries : []); // song ids, or '' for a skip
const won = computed(() => tries.value.includes(song.id));
const done = computed(() => won.value || tries.value.length >= TRIES);
watch(tries, () => writeSaved('stems', { day: dayId, tries: tries.value, done: done.value, won: won.value }), { deep: true });

const rows = computed(() => tries.value.map((id) => id
  ? { kind: id === song.id ? 'right' : 'wrong', title: music.find((s) => s.id === id)?.title ?? id }
  : { kind: 'skip' }));
const level = computed(() => unlocked(tries.value, done.value));

const audio = new Audio();
audio.volume = volume();
const playing = ref(-1), at = ref(0), copied = ref(false), notice = ref('');
const lit = computed(() => playing.value >= 0 && playing.value < SONG ? playing.value : level.value); // layers you hear
let frame = 0, finishing, gone = false, shownAt = Date.now();
const revealed = ref(done.value); // the answer's page, a moment after the last try

// All the sound is fetched at once, so changing mix never waits.
const loaded = [];
function load() {
  urls.forEach(async (url, i) => {
    if (loaded[i]) return;
    try {
      const reply = await fetch(url);
      if (!reply.ok) return;
      const blob = await reply.blob();
      if (!gone) loaded[i] = URL.createObjectURL(blob);
    } catch { /* pressing play asks for it again */ }
  });
}

function stop() {
  cancelAnimationFrame(frame);
  audio.pause();
  playing.value = -1;
}
function failed(error) {
  if (error?.name === 'AbortError') return; // another mix took over
  stop();
  notice.value = "The clip didn't load. Press play to try again.";
  load();
}
/** Plays mix `which` from `from` seconds in. */
function play(which, from = 0) {
  cancelAnimationFrame(frame);
  notice.value = '';
  audio.src = loaded[which] ?? urls[which];
  audio.currentTime = from;
  playing.value = which;
  at.value = from;
  audio.play().catch(failed);
  const tick = () => {
    if (audio.ended) return stop();
    at.value = audio.currentTime;
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}
audio.onerror = () => failed();

const press = (which) => (playing.value === which ? stop() : play(which));
/** A lane: the same moment, another mix. */
function lane(i) {
  if (i > level.value) return;
  if (playing.value === i) return stop();
  play(i, playing.value >= 0 && playing.value < SONG ? audio.currentTime : 0);
}
const laneLabel = (i) => i > level.value ? `${LAYERS[i]}, not heard yet` : `${playing.value === i ? 'Stop' : 'Play'} ${mixName(i)}`;

function guess(id) {
  if (done.value) return;
  if (id && tries.value.includes(id)) return (notice.value = 'You already tried that one.');
  const from = playing.value >= 0 ? audio.currentTime : null;
  notice.value = '';
  tries.value.push(id);
  note(NAME, { song: song.title, said: rows.value.at(-1).title ?? 'Skipped', right: id === song.id, ms: Date.now() - shownAt });
  shownAt = Date.now();
  if (!done.value) { if (from !== null) play(level.value, from); return; } // the new layer joins where you were
  if (won.value) named(song.id);
  note(NAME, { result: won.value ? `got it in ${tries.value.length}` : 'missed it' });
  finish('stems', { won: won.value, tries: tries.value.length });
  play(TRIES - 1, from ?? 0); // the payoff: all of it
  finishing = setTimeout(() => (revealed.value = true), won.value ? 2300 : 1100);
}

async function share() {
  copied.value = await shareOrCopy(`${settings['heardle-name']} Heardle: Stems 🥁 #${puzzleNumber} ${won.value ? tries.value.length : 'X'}/${TRIES}\n${squares(tries.value, song.id)}\n${settings['site-url']}`);
}

// Number keys 1-4 play the mixes, except while typing.
function key(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, dialog')) return;
  const i = '1234'.indexOf(e.key);
  if (i >= 0) lane(i);
}
const hidden = () => { if (document.hidden) stop(); };
onMounted(() => { load(); document.addEventListener('visibilitychange', hidden); window.addEventListener('keydown', key); });
onUnmounted(() => {
  gone = true;
  clearTimeout(finishing);
  audio.onerror = null;
  stop();
  document.removeEventListener('visibilitychange', hidden);
  window.removeEventListener('keydown', key);
  loaded.forEach((url) => url && URL.revokeObjectURL(url));
});
</script>

<template>
  <PuzzleBoard v-if="!revealed" label="Stems" :times="TIMES" :row-text="ROW_TEXT" :skip-label="skipLabel(tries.length)"
               :tries="rows" :done="done" :won="won" :playing="playing >= 0" :notice="notice" :hint="done ? '' : tries.length < 3 ? '' : fromWhere(song, extras.released)"
               @toggle="playing >= 0 ? stop() : play(level)" @skip="guess('')" @guess="guess($event.id)">
    <template #bar>
      <div class="time">
        <span>0:0{{ playing >= 0 ? Math.min(8, Math.floor(at)) : 0 }}</span>
        <GlassBar :edges="[.25, .5, .75]" :heard="playing >= 0 ? (lit + 1) / 4 : 0" :ready="(level + 1) / 4" still/>
        <span class="length">0:08</span>
      </div>
    </template>
  </PuzzleBoard>
  <main v-else class="result stems-end">
    <SkyView class="stage short" :pose="won ? 'delight' : 'sleep'" :open="won" :playing="playing >= 0"
             :place="(el, sky) => ({ y: el.getBoundingClientRect().bottom - 40, x: sky.wide ? sky.W / 2 + 90 : sky.W * .72, foot: el.getBoundingClientRect().bottom - 24, size: sky.wide ? 92 : 64 })">
      <img v-if="song.art" class="cover" :src="song.art.replace(/\/\d+x\d+-/, '/500x500-')" :alt="`Cover of ${song.album}`" width="140" height="140">
    </SkyView>
    <div class="card answer-card">
      <h1>{{ won ? `You got it in ${tries.length} ${tries.length === 1 ? 'try' : 'tries'}` : 'Not this time' }}</h1>
      <div class="song-card">
        <h2>{{ song.title }}</h2>
        <p>{{ song.album }}</p>
        <a :href="song.url" target="_blank" rel="noopener noreferrer">Open on YouTube</a>
      </div>
      <ol class="squares" aria-label="How your tries went">
        <li v-for="(_, i) in LAYERS" :key="i" :class="rows[i]?.kind ?? 'unused'" role="img" :aria-label="`Try ${i + 1}: ${rows[i]?.kind ?? 'not used'}`"><TryMark :i="i" :kind="rows[i]?.kind"/></li>
      </ol>
      <p v-if="notice" class="problem" role="alert">{{ notice }}</p>
      <div class="mixes" role="group" aria-label="Hear the layers">
        <button v-for="(name, i) in LAYERS" :key="name" class="btn" :class="{ chosen: playing === i }" :aria-label="laneLabel(i)" :aria-pressed="playing === i" @click="lane(i)">{{ i ? `+ ${name}` : name }}</button>
      </div>
      <button class="btn" @click="press(SONG)">{{ playing === SONG ? 'Stop' : 'Hear the song' }}</button>
      <button class="btn go" @click="share">{{ copied ? 'Copied' : 'Share result' }}</button>
    </div>
    <p class="card">A new one arrives with tomorrow's puzzle.</p>
    <FeedbackBox :game="NAME"/>
    <SongReport words :game="NAME" :song="song.title" :about="song.id" :reasons="['Layers sound wrong', 'A layer is silent', 'Too quiet', 'Cut off or broken']"/>
    <button class="btn" @click="go('games')">All games</button>
  </main>
</template>

<style scoped>
.mixes{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.stems-end .stage{display:flex;justify-content:center;align-items:flex-end;height:auto;min-height:0;padding:16px 0 6px}
.stems-end img.cover{position:static;display:block;width:min(220px,62vw);height:auto;aspect-ratio:1}
</style>
