<script setup>
// Mashup: two songs play at once, name both. Rules: mashup.js.
// After Check each song plays on its own for a moment. The night turns into day over the eight rounds,
// and every round with both songs right lights a window.
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue';
import settings from '@/settings/settings.json';
import extras from '@/settings/extras.json';
import audio from '@/settings/game-audio.json';
import { BEST, ROUND, choices, deal, points, shareText, toggle } from '@/mashup';
import { moment, special } from '@/clips';
import { choiceFor, playable } from '@/pool';
import { without } from '@/reported';
import { seeded } from '@/today';
import { note } from '@/playtest';
import { named } from '@/named';
import { inks } from '@/sky';
import { readSaved, writeSaved } from '@/storage';
import { shareOrCopy } from '@/share';
import * as sound from '@/sound';
import Icon from '@/components/ui/Icon.vue';
import ClockLine from '@/components/ui/ClockLine.vue';
import StartCard from '@/components/ui/StartCard.vue';
import EndCard from '@/components/ui/EndCard.vue';
import SkyView from '@/components/ui/SkyView.vue';
import FeedbackBox from '@/components/FeedbackBox.vue';
import SongReport from '@/components/SongReport.vue';
import { finish as record } from '@/stats';

// Settings. Mashups need both of their songs, so a choice is enough only if it always makes a whole game.
const choice = choiceFor('mashup', (songs) => Array.from({ length: 20 }, (_, i) => i).every((i) => deal(audio.mashups, songs, seeded(`fits${i}`)).length >= ROUND));
const SOLO = 3000; // how long each song is heard on its own
const ROLES = ['The beat', 'The voice'];
const WRONG = ['One drowns the other', 'They clash', 'Beats don’t line up', 'Cut off or broken'];
const LINES = ['Two songs play at once: the beat of one, the voice of the other.', 'Pick both titles from six.', 'Eight rounds, one point a song.'];

const phase = ref('ready'); // ready, play, over, error
const round = shallowRef(null);
const picks = ref([]), checked = ref(false), on = ref(false), solo = ref(-1);
const scores = ref([]), history = shallowRef([]), heard = ref(-1);
const best = ref(readSaved(choice.key('mashupBest'), 0));
const isNew = ref(false), copied = ref(false);
const upcoming = shallowRef(null); // the next mashup, loaded and ready
let songs = [], deck = [], coming, timer, checkedAt = 0, shownAt = 0, run = 0, alive = true;
const urls = new Set();

/** The clip as an address held in memory, so it starts at once and loops without loading again. */
async function load(address) {
  const reply = await fetch(address);
  if (!reply.ok) throw new Error(String(reply.status));
  const url = URL.createObjectURL(await reply.blob());
  if (!alive) URL.revokeObjectURL(url);
  else urls.add(url);
  return url;
}
function drop(...list) {
  list.forEach((url) => { URL.revokeObjectURL(url); urls.delete(url); });
}

/** Loads the next mashup early. One that will not load is swapped for a spare. */
function prepare() {
  upcoming.value = null;
  const mine = ++run;
  coming = (async () => {
    for (let failed = 0; failed < 3 && deck.length; failed++) {
      const { ids, file } = deck.shift();
      try {
        const item = { ids, file, url: await load(special(file)) };
        if (mine === run) upcoming.value = item;
        return item;
      } catch { /* try a spare */ }
    }
    if (mine === run && alive) phase.value = 'error';
    return null;
  })();
}
function newDeck() {
  songs = choice.only(playable());
  deck = choice.first(deal(without('mashup', audio.mashups, (m) => m.file, ROUND * 3), songs), (mashup) => mashup.ids);
  prepare();
}

function silence() {
  clearTimeout(timer);
  sound.stop();
  on.value = false;
  solo.value = heard.value = -1;
}
function loop() {
  silence();
  on.value = true;
  sound.play(round.value.url, {
    next: () => 0,
    onError: (e) => { on.value = false; if (e?.name !== 'NotAllowedError' && phase.value === 'play') phase.value = 'error'; },
  });
}
const flip = () => on.value ? silence() : loop();

function ask(item) {
  // Each song's own clip for the reveal is fetched now; until it arrives, the plain address does.
  const solos = item.ids.map((id) => moment(id, 2));
  solos.forEach((address, i) => load(address).then((url) => { solos[i] = url; }, () => {}));
  round.value = { ...item, solos, options: choices(item.ids, songs, extras.released) };
  picks.value = [];
  checked.value = false;
  shownAt = Date.now();
  loop();
  if (scores.value.length < ROUND - 1) prepare();
}

function forget() {
  drop(...history.value.map((r) => r.url));
  history.value = [];
}
function start() {
  if (!upcoming.value) return;
  if (isNew.value) best.value = total.value;
  forget();
  scores.value = [];
  isNew.value = copied.value = false;
  phase.value = 'play';
  ask(upcoming.value);
}

function choose(id) {
  if (!checked.value) picks.value = toggle(picks.value, id);
}

function check() {
  if (checked.value || picks.value.length !== 2) return;
  const { ids, file, url, options } = round.value;
  const got = points(picks.value, ids);
  checked.value = true;
  checkedAt = Date.now();
  scores.value = [...scores.value, got];
  history.value = [...history.value, { url, got, clip: file, titles: ids.map((id) => options.find((s) => s.id === id).title) }];
  ids.filter((id) => picks.value.includes(id)).forEach(named);
  note('Mashup', { songs: history.value.at(-1).titles, said: picks.value.map((id) => options.find((s) => s.id === id).title), right: got, ms: Date.now() - shownAt });
  reveal(0);
}

/** The beat by itself, then the voice, then on to the next round. */
function reveal(i) {
  silence();
  if (i === 2) return document.hidden ? undefined : next(true);
  solo.value = i;
  const then = (ms) => { clearTimeout(timer); timer = setTimeout(reveal, ms, i + 1); };
  then(SOLO * 2); // in case it never starts
  sound.play(round.value.solos[i], { onStart: () => then(SOLO), onError: () => then(SOLO / 2) });
}

let moving = false;
async function next(auto) {
  // A double tap on "Check" must not skip the reveal.
  if (!checked.value || moving || phase.value !== 'play' || (!auto && Date.now() - checkedAt < 400)) return;
  if (scores.value.length === ROUND) return finish();
  moving = true;
  silence();
  const item = upcoming.value ?? await coming;
  moving = false;
  if (item && alive && phase.value === 'play') ask(item);
}

function finish() {
  silence();
  phase.value = 'over';
  note('Mashup', { result: `${total.value} of ${BEST}, ${perfect.value} perfect pairs` });
  record('mashup', { score: total.value, own: choice.own });
  isNew.value = total.value > best.value;
  if (isNew.value) writeSaved(choice.key('mashupBest'), total.value);
  newDeck();
}

/** Plays a mashup again from the end card. */
function again(i) {
  const was = heard.value;
  silence();
  if (was === i) return;
  heard.value = i;
  sound.play(history.value[i].url, { onError: () => { heard.value = -1; } });
  timer = setTimeout(silence, 10500);
}

async function share() {
  copied.value = await shareOrCopy(shareText(settings['heardle-name'], scores.value, settings['site-url']), choice.mark);
}

const total = computed(() => scores.value.reduce((a, b) => a + b, 0));
const perfect = computed(() => scores.value.filter((s) => s === 2).length);
const last = computed(() => scores.value.at(-1));
const number = computed(() => Math.min(ROUND, scores.value.length + (checked.value ? 0 : 1)));
const rows = computed(() => !round.value ? [] : round.value.options.map((song) => {
  const role = round.value.ids.indexOf(song.id), chosen = picks.value.includes(song.id);
  const kind = !checked.value ? (chosen ? 'chosen' : '') : role < 0 ? (chosen ? 'wrong' : 'dim') : chosen ? 'right' : 'unpicked';
  return { id: song.id, title: song.title, kind, chosen, role: checked.value && role >= 0 ? ROLES[role] : '', sounding: role >= 0 && role === solo.value };
}));
const pose = computed(() => phase.value === 'over' ? (isNew.value ? 'delight' : 'stand') : phase.value !== 'play' ? 'stand'
  : !checked.value ? 'listen' : ['puzzled', 'stand', 'delight'][last.value]);

watch(phase, (p) => { if (p !== 'play') silence(); });
// The clock's words follow the sky, which is still turning for a moment after each round.
watch(scores, () => setTimeout(inks, 1300));

function keys(e) {
  if (phase.value !== 'play' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const song = round.value.options[Number(e.key) - 1];
  if (song) return choose(song.id);
  // Enter on a title (or on nothing) checks or moves on; other buttons keep their own Enter.
  const at = document.activeElement;
  if (e.key !== 'Enter' || (at !== document.body && !at?.closest('.choices'))) return;
  if (checked.value) { e.preventDefault(); next(); }
  else if (picks.value.length === 2) { e.preventDefault(); check(); }
}
onMounted(() => { document.addEventListener('keydown', keys); newDeck(); });
onUnmounted(() => {
  alive = false;
  silence();
  drop(...urls);
  document.removeEventListener('keydown', keys);
});
function retry() { silence(); phase.value = 'ready'; newDeck(); }
</script>

<template>
  <main class="game mashup" :class="{ 'play play-area has-button': phase === 'play' }">
    <template v-if="phase === 'play'">
      <h1 class="sr">Mashup</h1>
      <ClockLine :score="`${total} ${total === 1 ? 'point' : 'points'}`" :seconds="`${number}/${ROUND}`" :hurry="false" :best="best ? `Best ${best}` : ''" :share="scores.length / ROUND"/>
      <SkyView class="view orb" clear :hour="scores.length / ROUND" :glass="Math.min(7, perfect)" :pose="pose" :playing="on || solo >= 0">
        <div v-if="checked" class="count">
          <p role="status"><span>{{ ['Not this time', 'One song', 'Both songs'][last] }}</span><b v-if="last">+{{ last }}</b></p>
          <SongReport :key="round.file" game="Mashup" :song="history.at(-1).titles.join(' + ')" from="mashup" :clip="round.file" :about="round.file" :reasons="WRONG"/>
        </div>
        <button v-else class="play" :class="{ on }" :aria-label="on ? 'Stop' : 'Play'" @click="flip"><Icon :name="on ? 'stop' : 'play'"/></button>
      </SkyView>
      <div class="choices" role="group" aria-label="Pick two songs">
        <button v-for="(r, i) in rows" :key="r.id" :class="[r.kind, { sounding: r.sounding }]" :aria-pressed="checked ? undefined : r.chosen" :aria-disabled="checked || undefined" @click="choose(r.id)">
          <kbd aria-hidden="true">{{ i + 1 }}</kbd>
          <span class="text">{{ r.title }}</span>
          <small v-if="r.role" class="role">{{ r.role }}</small>
          <template v-if="r.kind === 'right' || r.kind === 'wrong'">
            <Icon :name="r.kind === 'right' ? 'tick' : 'cross'"/>
            <span class="sr">{{ r.kind === 'right' ? 'Right answer' : 'Your answer, wrong' }}</span>
          </template>
          <template v-else-if="r.kind === 'unpicked'"><Icon name="tick"/><span class="sr">Right answer, not picked</span></template>
        </button>
      </div>
      <button v-if="checked" class="btn go" @click="next(false)">{{ scores.length === ROUND ? 'See your score' : 'Next' }}</button>
      <button v-else class="btn go" :disabled="picks.length !== 2" @click="check">Check</button>
    </template>

    <template v-else-if="phase === 'over'">
      <SkyView class="view" key="over" :hour="1" :fade="1" open :pose="pose"/>
      <EndCard title="Eight mashups" :number="total" :word="`of ${BEST} points`" :best="best ? `Best ${best}` : ''" :is-new="isNew" @again="start">
        <p>{{ perfect }} perfect {{ perfect === 1 ? 'pair' : 'pairs' }}</p>
        <template #actions><button class="btn" @click="share">{{ copied ? 'Copied' : 'Share score' }}</button></template>
        <template #after>
          <FeedbackBox game="Mashup"/>
          <section class="card">
            <h3>Your eight mashups</h3>
            <ol class="song-rows">
              <li v-for="(r, i) in history" :key="i">
                <span class="name">{{ r.titles[0] }} + {{ r.titles[1] }}</span>
                <small>{{ r.got }} of 2</small>
                <button class="hear" :aria-label="`${heard === i ? 'Stop' : 'Play'} mashup ${i + 1}`" @click="again(i)"><Icon :name="heard === i ? 'stop' : 'play'"/></button>
                <SongReport game="Mashup" :song="r.titles.join(' + ')" from="mashup" :clip="r.clip" :about="r.clip" :reasons="WRONG"/>
              </li>
            </ol>
          </section>
        </template>
      </EndCard>
    </template>

    <template v-else>
      <SkyView class="view" key="ready" :hour="0" :fade="1.4" :glass="0"/>
      <div v-if="phase === 'error'" class="intro card">
        <h1>Mashup</h1>
        <p>The clips aren't loading. Check your connection and try again.</p>
        <button class="btn go" @click="retry">Try again</button>
      </div>
      <StartCard v-else name="Mashup" :lines="LINES" :best="best ? `Best ${best}` : ''" keys :waiting="!upcoming" :songs="choice.note" @start="start"/>
    </template>
  </main>
</template>

<style scoped>
/* Only what picking two songs needs: the song playing on its own, and the one that was not picked */
.choices .sounding{border:2px solid var(--text);padding:0 13px}
.choices .unpicked{border:2px solid var(--right);padding:0 13px}
.choices .unpicked.sounding{border-color:var(--text)}
.count p{display:contents}
.count .flag{margin:-8px -8px -8px -4px}
/* As the hint on a puzzle row */
.role{flex:none;font-size:14px;font-weight:400;white-space:nowrap}
/* On a short screen the result is smaller, so it stays inside the picture */
@media (max-height:600px){
  .mashup .view .count{gap:0;padding:4px 12px;font-size:15px}
  .mashup .view .count b{font-size:24px}
}
/* Phone on its side: the long end page starts at the top, so the score is seen first */
@media (max-height:500px) and (min-width:560px){
  main.game.mashup:not(.play):has(.song-rows){align-content:start;align-items:start;padding-top:8px}
}
</style>
