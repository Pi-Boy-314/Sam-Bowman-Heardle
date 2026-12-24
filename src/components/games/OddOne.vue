<script setup>
// Odd One Out: three titles belong together, tap the one that doesn't. Rules: oddone.js.
// No clock. The odd song's clip is the reward, the night turns to day, and three misses end the run.
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue';
import extras from '@/settings/extras.json';
import settings from '@/settings/settings.json';
import { answer, isOver, LIVES, newRun, nextQuestion } from '@/oddone';
import { choiceFor, playable } from '@/pool';
import { moment } from '@/clips';
import { randomPart } from '@/rapid';
import { note } from '@/playtest';
import { shareOrCopy } from '@/share';
import { readSaved, writeSaved } from '@/storage';
import { inks } from '@/sky';
import * as sound from '@/sound';
import Icon from '@/components/ui/Icon.vue';
import ClockLine from '@/components/ui/ClockLine.vue';
import AnswerList from '@/components/ui/AnswerList.vue';
import StartCard from '@/components/ui/StartCard.vue';
import EndCard from '@/components/ui/EndCard.vue';
import SkyView from '@/components/ui/SkyView.vue';
import FeedbackBox from '@/components/FeedbackBox.vue';
import SongReport from '@/components/SongReport.vue';
import { finish as record } from '@/stats';

const NAME = 'Odd One Out';
const DAY = 12; // right answers until full daylight
const data = {
  released: extras.released, together: extras.together,
  friend: settings['related-heardles']?.[0]?.name.replace(/ Heardle$/, ''),
};
// Settings. A choice is enough when a dozen questions can be made from it.
const choice = choiceFor('oddone', (songs) => {
  let trial = newRun();
  for (let i = 0; i < 12; i++) {
    const q = nextQuestion(trial, songs, data);
    if (!q) return false;
    trial = answer(trial, q, q.odd.id);
  }
  return true;
});
if (choice.newer) data.lean = (list) => choice.first(list);

const phase = ref('ready'); // ready, play, over
const run = shallowRef(newRun());
const question = shallowRef(null);
const picked = ref('');
const playing = ref(''); // id of the song playing
const broken = ref(false);
const best = ref(readSaved(choice.key('oddoneBest'), 0)), isNew = ref(false), copied = ref(false);
const next = ref();
let songs = [], part = 1, shownAt = 0, sunrise;

const art = (song) => song.art?.replace(/\/\d+x\d+-/, '/250x250-');

function hush() { sound.stop(); playing.value = ''; }
/** Call straight from a tap or key, so iPhones allow it. */
function listen(song, at) {
  broken.value = false;
  playing.value = song.id;
  sound.play(moment(song.id, at), {
    next: () => { setTimeout(hush); return at; }, // one clip, then quiet
    onError: (e) => { hush(); broken.value = e?.name !== 'NotAllowedError'; },
  });
}
const toggle = (song, at) => playing.value === song.id ? hush() : listen(song, at);

function ask() {
  hush();
  const q = nextQuestion(run.value, songs, data);
  if (!q) return finish();
  question.value = q;
  picked.value = '';
  broken.value = false;
  part = randomPart();
  shownAt = Date.now();
  fetch(moment(q.odd.id, part)).catch(() => {}); // early, so it starts with the tap
}

function start() {
  if (isNew.value) best.value = run.value.score;
  songs = choice.only(playable());
  run.value = newRun();
  isNew.value = copied.value = false;
  phase.value = 'play';
  ask();
}

function choose(id) {
  if (picked.value) return;
  const q = question.value;
  picked.value = id;
  run.value = answer(run.value, q, id, { part });
  if (run.value.score > best.value) writeSaved(choice.key('oddoneBest'), run.value.score); // kept even if the run is left
  note(NAME, { song: q.odd.title, said: q.songs.find((s) => s.id === id)?.title, right: id === q.odd.id, ms: Date.now() - shownAt });
  listen(q.odd, part);
  shownAt = Date.now();
  nextTick(() => next.value?.focus({ preventScroll: true }));
}

function onward() {
  // A double tap on an answer must not skip the reason.
  if (!picked.value || Date.now() - shownAt < 400) return;
  if (isOver(run.value)) finish(); else ask();
}

function finish() {
  hush();
  const { score, asked } = run.value;
  phase.value = 'over';
  note(NAME, { result: `${score} of ${asked.length}` });
  record('oddone', { score, own: choice.own });
  isNew.value = score > best.value;
  if (isNew.value) writeSaved(choice.key('oddoneBest'), score);
}

async function share() {
  const squares = run.value.asked.map((q) => q.right ? '🟩' : '🟥').join('');
  copied.value = await shareOrCopy(`${settings['heardle-name']} Heardle: ${NAME} 🧩 ${run.value.score} right\n${squares}\n${settings['site-url']}`, choice.mark);
}

const options = computed(() => question.value?.songs.map((s) => ({ id: s.id, label: s.title })) ?? []);
const right = computed(() => picked.value === question.value?.odd.id);
const hour = computed(() => phase.value === 'ready' ? 0 : Math.min(1, run.value.score / DAY));
const glass = computed(() => phase.value === 'ready' ? 0 : Math.min(7, run.value.score));
const pose = computed(() => phase.value === 'over' ? (isNew.value ? 'delight' : 'stand') : phase.value !== 'play' ? 'stand'
  : !picked.value ? 'listen' : right.value ? 'delight' : 'puzzled');

// The words on the sky change color once the hour has finished fading.
watch(hour, () => { clearTimeout(sunrise); sunrise = setTimeout(inks, 1300); });
watch(phase, async () => {
  await nextTick();
  inks();
});

function keys(e) {
  if (e.key !== 'Enter' || e.repeat || phase.value !== 'play' || !picked.value || document.querySelector('dialog[open]')) return;
  const on = document.activeElement;
  if (on !== document.body && !on.closest('.oddone')) return;
  e.preventDefault();
  onward();
}
onMounted(() => document.addEventListener('keydown', keys));
onUnmounted(() => {
  document.removeEventListener('keydown', keys);
  clearTimeout(sunrise);
  sound.stop();
});
</script>

<template>
  <main class="game oddone" :class="{ 'play play-area has-button': phase === 'play' }">
    <template v-if="phase === 'play'">
      <h1 class="sr">{{ NAME }}</h1>
      <ClockLine :score="`${run.lives} ${run.lives === 1 ? 'miss' : 'misses'} left`" :seconds="run.score" :hurry="false" :best="best ? `Best ${best}` : ''" :share="run.lives / LIVES"/>
      <SkyView key="play" class="view orb" clear :hour="hour" :fade="1.2" :glass="glass" :pose="pose" :playing="!!playing">
        <button v-if="picked" class="play" :class="{ on: playing }" :aria-label="`${playing ? 'Stop' : 'Play'} ${question.odd.title}`" @click="toggle(question.odd, part)"><Icon :name="playing ? 'stop' : 'play'"/></button>
      </SkyView>
      <h2 class="about" aria-live="polite">
        <template v-if="picked">{{ right ? 'Right.' : 'Not this time.' }} {{ question.reason }}.<template v-if="broken"> No sound.</template></template>
        <template v-else>Which one doesn’t belong?</template>
      </h2>
      <AnswerList :key="question.group" :options="options" :right="question.odd.id" :picked="picked" :locked="!!picked" @pick="choose"/>
      <button ref="next" class="btn go" :class="{ waiting: !picked }" @click="onward">{{ isOver(run) ? 'See your score' : 'Next' }}</button>
    </template>

    <template v-else-if="phase === 'over'">
      <SkyView class="view" key="over" :hour="hour" :fade="1" :glass="glass" :pose="pose"/>
      <EndCard :title="run.lives ? 'Every question asked' : 'Three misses'" :number="run.score" word="right" :best="best ? `Best ${best}` : ''" :is-new="isNew" @again="start">
        <template #actions><button class="btn" @click="share">{{ copied ? 'Copied' : 'Share score' }}</button></template>
        <template #after>
          <FeedbackBox :game="NAME"/>
          <section class="card">
            <h3>The odd ones</h3>
            <ol class="song-rows">
              <li v-for="(q, i) in run.asked" :key="i">
                <img :src="art(q.odd)" alt="" width="40" height="40">
                <span class="name"><a :href="q.odd.url" target="_blank" rel="noopener noreferrer">{{ q.odd.title }}</a><br><small>{{ q.reason }}</small></span>
                <Icon :name="q.right ? 'tick' : 'cross'" :class="q.right ? 'tick' : 'cross'"/><span class="sr">{{ q.right ? 'Right' : 'Missed' }}</span>
                <button class="hear" :aria-label="`${playing === q.odd.id ? 'Stop' : 'Play'} ${q.odd.title}`" @click="toggle(q.odd, q.part)"><Icon :name="playing === q.odd.id ? 'stop' : 'play'"/></button>
                <SongReport :game="NAME" :song="q.odd.title" :about="`${q.odd.id} ${q.reason}`" :reasons="['Answer seems wrong', 'More than one fits', 'Wrong song', 'Cut off or broken']"/>
              </li>
            </ol>
          </section>
        </template>
      </EndCard>
    </template>

    <template v-else>
      <SkyView class="view" key="ready" :hour="0" :fade="1.4" :glass="0"/>
      <StartCard :name="NAME" :lines="['Three song titles belong together.', 'Tap the one that doesn’t.', 'Three misses end the run.']" :best="best ? `Best ${best}` : ''" :keys="4" :songs="choice.note" @start="start"/>
    </template>
  </main>
</template>

<style scoped>
/* Next keeps its place before the answer, so the titles never move */
.btn.waiting{visibility:hidden}
/* Phone on its side: the four titles two by two, and Next under them (the question line has the left corner) */
@media (max-height:500px) and (min-width:560px){
  main.game.play.oddone>.choices{grid-row:1/3;grid-template-rows:repeat(2,64px)}
  main.game.play.oddone>.btn{grid-column:2}
  .oddone.play .view{justify-content:flex-end}  /* clear of the figure */
  main.game.play.oddone>.about{align-self:end}
}
/* Phone on its side: the long end page starts at the top, so the score is seen first */
@media (max-height:500px) and (min-width:560px){
  main.game.oddone:not(.play):has(.song-rows){align-content:start;align-items:start;padding-top:8px}
}
</style>
