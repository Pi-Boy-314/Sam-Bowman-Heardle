<script setup>
// Pairs: twelve dark windows, six songs. Each window plays a snippet; find the two of each song. Rules: pairs.js.
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue';
import settings from '@/settings/settings.json';
import { begin, close, deal, PAIRS, shareText, tap, verdict } from '@/pairs';
import { choiceFor, playable } from '@/pool';
import { titles } from '@/prefs';
import { moment } from '@/clips';
import { named } from '@/named';
import { note } from '@/playtest';
import { shareOrCopy } from '@/share';
import { readSaved, writeSaved } from '@/storage';
import { who } from '@/sky';
import { GLASS } from '@/world/glass';
import * as sound from '@/sound';
import Icon from '@/components/ui/Icon.vue';
import ClockLine from '@/components/ui/ClockLine.vue';
import StartCard from '@/components/ui/StartCard.vue';
import EndCard from '@/components/ui/EndCard.vue';
import SkyView from '@/components/ui/SkyView.vue';
import FeedbackBox from '@/components/FeedbackBox.vue';
import { finish } from '@/stats';

const NAME = 'Pairs', SECONDS = 2.5;
const choice = choiceFor('pairs', (songs) => titles(songs) >= PAIRS); // Settings
const ARCH = 'M4 97V38Q5 14 50 3Q95 14 96 38V97Z';
const phase = ref('ready'); // ready, play, over
const state = shallowRef(begin([]));
const now = ref(null); // what plays: a window number, or a song id on the end page
const said = ref('tap'); // tap, match, miss
const broken = ref(false);
const best = ref(readSaved(choice.key('pairsBest'), 0)), isNew = ref(false), copied = ref(false);
const grid = ref();
let timer, shine;

const art = (song) => song.art?.replace(/\/\d+x\d+-/, '/250x250-');
const found = computed(() => state.value.done.length / 2);
const songs = computed(() => state.value.done.filter((_, i) => i % 2 === 0).map((i) => state.value.cards[i].song));
const shown = computed(() => state.value.cards.map((card, i) => {
  const at = state.value.done.indexOf(i);
  if (at >= 0) return { card, paired: true, color: GLASS[who][at >> 1][1], label: `Window ${i + 1}, ${card.song.title}, paired` };
  const lit = state.value.open.includes(i);
  return { card, lit, label: `Window ${i + 1}, ${lit ? 'lit' : 'dark'}` };
}));

function hush() { clearTimeout(timer); sound.stop(); now.value = null; }
/** Plays a short snippet. Call straight from a tap, so iPhones allow it. */
function listen(key, song, part, then) {
  hush();
  broken.value = false;
  now.value = key;
  sound.play(moment(song.id, part), {
    onStart: () => { clearTimeout(timer); timer = setTimeout(() => { hush(); then?.(); }, SECONDS * 1000); },
    onError: (e) => { hush(); broken.value = e?.name !== 'NotAllowedError'; if (then) timer = setTimeout(then, 1500); },
  });
}
const darken = () => { state.value = close(state.value); };

function start() {
  clearTimeout(shine);
  hush();
  if (isNew.value) best.value = state.value.turns;
  const cards = deal(choice.only(playable()), Math.random, choice.first);
  for (const c of cards) fetch(moment(c.song.id, c.part)).catch(() => {}); // early, so each starts with the tap
  state.value = begin(cards);
  said.value = 'tap';
  isNew.value = copied.value = broken.value = false;
  phase.value = 'play';
}
function press(i) {
  const [next, what] = tap(state.value, i), card = next.cards[i];
  state.value = next;
  listen(i, card.song, card.part, what === 'miss' || (what === 'replay' && next.open.length === 2) ? darken : null);
  if (what === 'replay') return;
  said.value = what === 'first' ? 'tap' : what;
  if (what === 'first') return;
  note(NAME, { song: card.song.title, right: what === 'match', turn: next.turns });
  if (what !== 'match') return;
  named(card.song.id);
  if (found.value === PAIRS) shine = setTimeout(over, 1400);
}
function over() {
  hush();
  const turns = state.value.turns;
  phase.value = 'over';
  note(NAME, { result: `${turns} turns` });
  finish('pairs', { score: turns, own: choice.own });
  isNew.value = !best.value || turns < best.value;
  if (isNew.value) writeSaved(choice.key('pairsBest'), turns);
}
const replay = (song) => now.value === song.id ? hush() : listen(song.id, song, state.value.cards.find((c) => c.song.id === song.id).part);
async function share() { copied.value = await shareOrCopy(shareText(settings['heardle-name'], state.value.turns, settings['site-url']), choice.mark); }

const pose = computed(() => phase.value === 'over' ? (isNew.value ? 'delight' : 'stand') : phase.value !== 'play' ? 'stand'
  : said.value === 'match' ? 'delight' : now.value !== null ? 'listen' : 'stand');

/** Where the picture goes. On a phone the windows leave no room for the figure, so it steps out of the clock's way. */
function place(el, sky) {
  const rect = el.getBoundingClientRect(), side = sky.wide ? sky.W / 2 - Math.min(sky.W * .3, 400) : sky.W * .17;
  const foot = rect.bottom - (sky.wide ? 60 : 30);
  const tight = rect.height < 80; // then the horizon goes lower, so the clock stands in open sky
  return { y: tight ? foot + sky.VH * .3 : foot, x: tight ? -200 : side, foot: foot + (sky.wide ? 26 : 14), size: sky.wide ? 92 : 62 };
}
/** Arrow keys walk the windows, however many stand in a row. Enter and Space are the buttons' own. */
function keys(e) {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[e.key];
  if (phase.value !== 'play' || !step || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  const all = [...grid.value.children], at = all.indexOf(document.activeElement);
  const across = all.filter((el) => el.offsetTop === all[0].offsetTop).length;
  const to = at < 0 ? 0 : at + (Math.abs(step) === 2 ? Math.sign(step) * across : step);
  e.preventDefault();
  all[to]?.focus();
}
onMounted(() => document.addEventListener('keydown', keys));
onUnmounted(() => { document.removeEventListener('keydown', keys); clearTimeout(shine); hush(); });
</script>

<template>
  <main class="game pairs" :class="{ 'play play-area': phase === 'play' }">
    <template v-if="phase === 'play'">
      <h1 class="sr">{{ NAME }}</h1>
      <ClockLine :score="`Turns ${state.turns}`" :seconds="`${found}/${PAIRS}`" :hurry="false" :best="best ? `Best ${best}` : ''" :share="found / PAIRS"/>
      <SkyView key="play" class="view" clear :place="place" :hour="found / PAIRS" :glass="found" :pose="pose" :playing="now !== null"/>
      <h2 class="about" aria-live="polite">
        <template v-if="broken">That clip isn’t loading. Tap it again.</template>
        <template v-else-if="said === 'match'">Pair: <b>{{ songs.at(-1).title }}</b></template>
        <template v-else-if="said === 'miss'">Not a pair.</template>
        <template v-else>Tap two windows.</template>
      </h2>
      <div ref="grid" class="panes" :class="{ all: found === PAIRS }" role="group" aria-label="Windows">
        <button v-for="(w, i) in shown" :key="i" :class="{ lit: w.lit, paired: w.paired, on: now === i }" :style="w.paired ? { '--glass': w.color } : null" :aria-label="w.label" @click="press(i)">
          <svg class="arch" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path class="frame" :d="ARCH"/><path class="lead" :d="ARCH"/><path class="glass" :d="ARCH"/>
            <path class="sheen" d="M14 70V39Q16 22 42 13Q28 30 27 52Z"/>
          </svg>
          <img v-if="w.paired" :src="art(w.card.song)" alt="">
          <svg v-else-if="w.lit" class="wave" viewBox="0 0 40 24" aria-hidden="true"><path v-for="(h, n) in [8, 16, 22, 14, 6]" :key="n" :d="`M${4 + n * 8} ${12 - h / 2}v${h}`"/></svg>
        </button>
      </div>
    </template>

    <template v-else-if="phase === 'over'">
      <SkyView class="view" key="over" :hour="1" :fade="1" open :pose="pose" :playing="now !== null"/>
      <EndCard :title="verdict(state.turns)" :number="state.turns" word="turns" :best="best ? `Best ${best}` : ''" :is-new="isNew" @again="start">
        <template #actions><button class="btn" @click="share">{{ copied ? 'Copied' : 'Share score' }}</button></template>
        <template #after>
          <div class="card list">
            <ol class="song-rows" aria-label="Your six songs">
              <li v-for="song in songs" :key="song.id">
                <img :src="art(song)" alt="" width="40" height="40">
                <span class="name">{{ song.title }}</span>
                <button class="hear" :aria-label="`${now === song.id ? 'Stop' : 'Play'} ${song.title}`" @click="replay(song)"><Icon :name="now === song.id ? 'stop' : 'play'"/></button>
              </li>
            </ol>
          </div>
          <FeedbackBox :game="NAME"/>
        </template>
      </EndCard>
    </template>

    <template v-else>
      <SkyView class="view" key="ready" :hour="0" :fade="1.4" :glass="0"/>
      <StartCard :name="NAME" :lines="['Each window plays a bit of a song.', 'Find the two windows with the same song.', 'Six pairs. Fewest turns wins.']" :best="best ? `Best ${best} turns` : ''" :songs="choice.note" @start="start"/>
    </template>
  </main>
</template>

<style scoped>
.panes{flex:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:clamp(62px,calc((100dvh - var(--head) - 196px)/4),112px);gap:8px;width:calc(100% - 32px);max-width:560px;margin:0 auto}
.panes button{position:relative;min-width:0;padding:0}
.panes button:focus-visible{outline:2px solid var(--text);outline-offset:1px}
.arch{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.arch path{vector-effect:non-scaling-stroke;stroke-linejoin:round}
/* A thin light edge outside a dark lead border */
.frame{fill:none;stroke:var(--border);stroke-width:7}
.lead{fill:none;stroke:var(--page);stroke-width:4.5}
.glass{fill:var(--filled);transition:fill .15s}
.sheen{fill:#fff;opacity:.06;pointer-events:none}
.lit .glass{fill:var(--ink)}
.paired .glass{fill:var(--glass)}
.lit .sheen,.paired .sheen{opacity:.3}
.on .frame{stroke:var(--text)}
@media (hover:hover){.panes button:hover .frame{stroke:var(--text)}}
.panes img{position:absolute;left:50%;bottom:11%;height:56%;max-width:76%;aspect-ratio:1;object-fit:cover;transform:translateX(-50%);border:2px solid var(--page);border-radius:3px}
.wave{position:absolute;left:50%;top:58%;width:40px;height:24px;transform:translate(-50%,-50%);stroke:var(--page);stroke-width:4;stroke-linecap:round;fill:none}
.on .wave path{transform-origin:center;transform-box:fill-box;animation:wave .7s ease-in-out infinite alternate}
.on .wave path:nth-child(even){animation-delay:-.35s}
@keyframes wave{to{transform:scaleY(.45)}}
.all{animation:shine 1.2s ease-in-out}
@keyframes shine{40%{filter:brightness(1.35) drop-shadow(0 0 8px var(--ink))}}
.card.list{padding:4px 16px}
.list .song-rows li:first-child{border-top:0}
@media (min-width:700px) and (min-height:501px){
  .panes{grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:clamp(110px,22dvh,150px)}
}
/* Phone on its side: the windows take the right half */
@media (max-height:500px) and (min-width:560px){
  main.game.play>.panes{grid-column:2;grid-row:1/4;align-self:center;width:100%;max-width:none;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:clamp(60px,calc((100dvh - var(--head) - 32px)/3),104px)}
}
@media (max-height:500px) and (min-width:760px){
  main.game.play>.panes{grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:clamp(90px,calc((100dvh - var(--head) - 32px)/2),140px)}
}
@media (prefers-reduced-motion:reduce){.on .wave path,.all{animation:none}}
</style>
