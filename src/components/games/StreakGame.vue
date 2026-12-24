<script setup>
// Sam or Matthew?: every question has its own countdown, and one miss ends the run.
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue';
import settings from '@/settings/settings.json';
import { note } from '@/playtest';
import { readSaved, writeSaved } from '@/storage';
import { shareOrCopy } from '@/share';
import { choiceFor } from '@/pool';
import * as sound from '@/sound';
import ClockLine from '@/components/ui/ClockLine.vue';
import AnswerList from '@/components/ui/AnswerList.vue';
import StartCard from '@/components/ui/StartCard.vue';
import EndCard from '@/components/ui/EndCard.vue';
import SkyView from '@/components/ui/SkyView.vue';
import FeedbackBox from '@/components/FeedbackBox.vue';
import { finish as record } from '@/stats';

const props = defineProps({ mode: Object });
const { mode } = props;
const choice = choiceFor(mode.key); // Settings
const bestKey = choice.key(mode.key + 'Best');

const phase = ref('ready'); // ready, play, over, error
const pool = shallowRef(null);
const question = shallowRef(null);
const picked = ref(null); // the option chosen, '' when time ran out, null while asking
const score = ref(0), total = ref(1), left = ref(1), best = ref(readSaved(bestKey, 0)), isNew = ref(false), copied = ref(false), last = shallowRef(null);
let deck = [], timer, later, until = 0, shownAt = 0, failures = 0;

function ask() {
  if (!deck.length) deck = mode.deck(pool.value, choice.first);
  const q = mode.ask(deck.pop(), score.value, pool.value);
  question.value = q;
  picked.value = null;
  total.value = left.value = mode.secondsFor(score.value) * 1000;
  until = 0;
  // The countdown starts when the clip is heard, or after a moment if it never says so.
  const begin = () => { if (question.value === q && !until && picked.value === null) { shownAt = Date.now(); until = shownAt + total.value; } };
  clearTimeout(later);
  later = setTimeout(begin, 2500);
  sound.play(q.url, {
    part: q.part, next: q.next,
    onStart: () => { failures = 0; begin(); },
    onError: (e) => {
      if (e?.name === 'NotAllowedError' || ++failures >= 3) return finish('error');
      ask();
    },
  });
}
function start() {
  if (!pool.value) return;
  if (isNew.value) best.value = score.value;
  score.value = failures = 0;
  isNew.value = copied.value = false;
  phase.value = 'play';
  ask();
  clearInterval(timer);
  timer = setInterval(tick, 50);
}
function tick() {
  if (picked.value !== null || !until) return;
  left.value = Math.max(0, until - Date.now());
  if (!left.value) choose('');
}
function choose(id) {
  if (picked.value !== null) return;
  if (id && until && Date.now() > until) id = '';
  const q = question.value, right = id === q.right;
  const name = (wanted) => q.options.find((o) => o.id === wanted)?.label ?? 'nothing';
  picked.value = id;
  clearTimeout(later);
  note(mode.name, { song: `${q.song.title} = ${name(q.right)}`, said: name(id), right, ms: Date.now() - (shownAt || Date.now()) });
  if (right) score.value++;
  else { last.value = q; sound.stop(); }
  later = setTimeout(() => (right ? ask() : finish('over')), right ? 900 : 2000);
}
function finish(result) {
  clearInterval(timer);
  clearTimeout(later);
  sound.stop();
  phase.value = result;
  if (result !== 'over') return;
  record(mode.key, { score: score.value, own: choice.own });
  note(mode.name, { result: `${score.value} in a row` });
  isNew.value = score.value > best.value;
  if (isNew.value) writeSaved(bestKey, score.value);
}
async function share() {
  copied.value = await shareOrCopy(`${settings['heardle-name']} Heardle: ${mode.name} ⚡ ${score.value} in a row\n${settings['site-url']}`, choice.mark);
}

const locked = computed(() => picked.value !== null);
const pose = computed(() => phase.value === 'over' ? (isNew.value ? 'delight' : 'stand') : phase.value !== 'play' ? 'stand'
  : !locked.value ? 'listen' : picked.value === question.value.right ? 'delight' : 'puzzled');

async function load() {
  try { pool.value = await mode.load(choice); deck = []; } catch { phase.value = 'error'; }
}
function retry() { phase.value = 'ready'; if (!pool.value) load(); }
onMounted(load);
onUnmounted(() => { clearInterval(timer); clearTimeout(later); sound.stop(); });
</script>

<template>
  <main class="game" :class="{ 'play play-area': phase === 'play' }">
    <template v-if="phase === 'play'">
      <h1 class="sr">{{ mode.title }}</h1>
      <ClockLine :score="`${score} in a row`" :seconds="Math.ceil(left / 1000)" :best="best ? `Best ${best}` : ''" :share="left / total" :hurry="left < 3000"/>
      <SkyView class="view" clear :hour="Math.min(1, score / 20)" :glass="Math.min(7, score)" :pose="pose">
        <p v-if="locked" class="said" role="status">{{ picked === '' ? 'Time’s up. ' : '' }}{{ question.reveal }}</p>
      </SkyView>
      <h2 class="about">Whose song is this?</h2>
      <AnswerList :options="question.options" :right="question.right" :picked="picked ?? ''" :locked="locked" @pick="choose"/>
    </template>

    <template v-else-if="phase === 'over'">
      <SkyView class="view" key="over" :open="isNew" :pose="pose"/>
      <EndCard title="Not this time" :number="score" word="in a row" :best="best ? `Best ${best}` : ''" :is-new="isNew" @again="start">
        <p v-if="last">{{ last.reveal }} ({{ last.options.find((o) => o.id === last.right).label }}).</p>
        <template #actions><button class="btn" @click="share">{{ copied ? 'Copied' : 'Share score' }}</button></template>
        <template #after><FeedbackBox :game="mode.name"/></template>
      </EndCard>
    </template>

    <template v-else>
      <SkyView class="view" key="ready" :glass="0"/>
      <div v-if="phase === 'error'" class="intro card">
        <h1>{{ mode.title }}</h1>
        <p>The clips aren't loading. Check your connection and try again.</p>
        <button class="btn go" @click="retry">Try again</button>
      </div>
      <StartCard v-else :name="mode.title" :lines="mode.lines" :best="best ? `Best ${best}` : ''" keys :waiting="!pool" :songs="choice.note" @start="start"/>
    </template>
  </main>
</template>
