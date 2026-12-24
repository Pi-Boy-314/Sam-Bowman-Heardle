<script>
// The hidden ghost of Ghost Hunt, and what every copy of it shares.
import { reactive, ref } from 'vue';
import audio from '@/settings/game-audio.json';
import { dayId, SelectedMusic } from '@/game';
import { special } from '@/clips';
import { dealt, seeded } from '@/today';
import { readSaved, writeSaved } from '@/storage';
import { games } from '@/games';
import { find, placeOn, placesFor, read } from '@/ghost';
import { hider } from '@/hider';
import { volume } from '@/prefs';

const names = () => Object.fromEntries(games.map((g) => [g.key, g.name]));
export const hunt = reactive(read(readSaved('ghost', null), dayId));
let chosen;
/** Today's hiding place. (Worked out on first use: games.js and this file meet in a circle.) */
export const hiding = () => (chosen ??= { place: placeOn(dayId, placesFor(names()), seeded), names: names() });

// The mashup of the day: never one with today's daily song in it.
const clean = (audio.mashups ?? []).filter((m) => !m.ids.includes(SelectedMusic.id));
export const mashup = clean.length ? dealt(clean, 'ghost-mashup', dayId) : null;
const clip = new Audio();
clip.volume = volume();
export const playing = ref(false), broken = ref(false);
clip.onplay = () => (playing.value = true);
clip.onpause = clip.onended = () => (playing.value = false);
/** Call straight from a tap, so iPhones allow it. */
export function hear() {
  if (!mashup) return;
  broken.value = false;
  if (!clip.getAttribute('src')) clip.src = special(mashup.file);
  clip.currentTime = 0;
  clip.play().catch((e) => { if (e?.name !== 'AbortError') { broken.value = true; clip.removeAttribute('src'); } });
}
export const hush = () => clip.pause();
document.addEventListener('visibilitychange', () => { if (document.hidden) clip.pause(); });
</script>

<script setup>
// <GhostSpot place="..."/> shows the ghost only if it hides there today. <GhostSpot art/> is just the drawing.
// Props: place, art, closed (eyes shut), whole (all of it, for whoever has more than a head to show).
import { computed, onUnmounted, ref } from 'vue';
import { go } from '@/nav';
import PopUp from '@/components/ui/PopUp.vue';
import { finish } from '@/stats';

const props = defineProps({ place: String, art: Boolean, closed: Boolean, whole: Boolean });
// Never during play, nor over a puzzle that is not finished (Stats and Help can open there).
const here = !props.art && hiding().place.key === props.place && !document.querySelector('.play-area');
const spot = ref(), awake = ref(false), box = ref(false);
const asleep = computed(() => hunt.found && !awake.value);
let timer;

function wake() {
  if (hunt.found) return;
  Object.assign(hunt, find(readSaved('ghost', null), dayId));
  writeSaved('ghost', { ...hunt });
  finish('ghost');
  awake.value = true;
  timer = setTimeout(() => (box.value = true), 1100); // after its happy float
}
function rest() {
  box.value = awake.value = false;
}
function listen() {
  hear();
  spot.value.closest('dialog')?.close(); // from Stats or Help, shut that too
  rest();
  go('ghost');
}
onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <svg v-if="art && hider.art" class="ghost-art" :class="{ closed, whole }" :viewBox="whole ? '0 0 124 72' : '0 0 34 44'" aria-hidden="true" v-html="whole ? hider.art.swim() : hider.art.peek(closed)"/>
  <svg v-else-if="art" class="ghost-art" :class="{ closed }" viewBox="0 0 34 44" aria-hidden="true">
    <path class="body" d="M3 42V17C3 8.7 9.3 3 17 3s14 5.7 14 14v25l-4.7-4-4.7 4-4.6-4-4.7 4-4.6-4Z"/>
    <g v-if="closed" class="shut"><path d="M9 18q3 3 6 0M19 18q3 3 6 0"/></g>
    <g v-else class="eyes"><ellipse cx="12" cy="18" rx="2.6" ry="3.8"/><ellipse cx="22" cy="18" rx="2.6" ry="3.8"/></g>
  </svg>
  <div v-else-if="here" ref="spot" class="ghost-spot" :class="[`at-${place}`, { start: hiding().place.game, asleep, awake, whale: hider.art }]">
    <component :is="hunt.found ? 'span' : 'button'" class="touch" :aria-label="hunt.found ? undefined : `A ${hider.one}!`" :aria-hidden="hunt.found || undefined" @click="wake">
      <span class="peek"><GhostSpot art :closed="asleep"/></span>
      <svg v-if="place === 'sky'" class="puff" viewBox="0 0 64 24" aria-hidden="true"><path d="M4 23C0 17 5 11 12 13 13 5 25 3 29 10 34 3 47 5 48 13 57 10 64 17 60 23Z"/></svg>
    </component>
    <Teleport to="body">
      <PopUp v-if="box" title="You found it!" @close="rest">
        <p class="lead">{{ hider.one[0].toUpperCase() + hider.one.slice(1) }} {{ hunt.total }}</p>
        <button v-if="mashup" class="btn go ghost-hear" @click="listen">Hear the mashup of the day</button>
      </PopUp>
    </Teleport>
  </div>
</template>

<style>
/* The ghost leans on whatever holds it, without taking any room. */
:not(dialog):has(> .ghost-spot) { position: relative; }
.ghost-hear { width: 100%; white-space: normal; }

.ghost-art { display: block; width: 34px; height: 44px; overflow: visible; }
.ghost-art .body { fill: #fff8e6; stroke: #0a1326; stroke: var(--page); stroke-width: 1.6; stroke-linejoin: round; }
.ghost-art .eyes { fill: #0a1326; fill: var(--page); transform-box: fill-box; transform-origin: center; animation: ghost-blink 5s infinite; }
.ghost-art .blink { transform-box: fill-box; transform-origin: center; animation: ghost-blink 5s infinite; }
.ghost-art .shut { fill: none; stroke: var(--page); stroke-width: 1.6; stroke-linecap: round; }
@keyframes ghost-blink { 0%, 93%, 100% { transform: none; } 96% { transform: scaleY(.1); } }

.ghost-spot { position: absolute; z-index: 3; width: 44px; height: 44px; line-height: 0; }
.ghost-spot .touch { position: relative; display: block; width: 100%; height: 100%; padding: 0; }
.ghost-spot .peek { position: absolute; left: 5px; bottom: 0; width: 34px; height: 34px; overflow: hidden; }
.ghost-spot .peek .ghost-art { animation: ghost-bob 3s ease-in-out infinite; }
@keyframes ghost-bob { 50% { transform: translateY(2px); } }
.ghost-spot.asleep { pointer-events: none; opacity: .45; }
.ghost-spot.asleep .ghost-art { animation: none; }
.ghost-spot.awake { pointer-events: none; }
.ghost-spot.awake .peek { overflow: visible; }
.ghost-spot.awake .peek .ghost-art { animation: ghost-float 1.1s ease-in-out; }
@keyframes ghost-float { 30% { transform: translateY(-14px) rotate(-10deg); } 60% { transform: translateY(-8px) rotate(10deg); } 80% { transform: translateY(-12px) rotate(-4deg); } }

/* A whale leaps clear out of the water. */
.ghost-spot.whale.awake .peek .ghost-art { animation-name: whale-leap; }
@keyframes whale-leap { 35% { transform: translate(-16px, -46px) rotate(-14deg); } 55% { transform: translate(-26px, -50px) rotate(-44deg); } 85%, 100% { transform: translate(-44px, -8px) rotate(-104deg); } }

/* A start card: over its top edge */
.ghost-spot.start { right: 18px; bottom: calc(100% + 1px); }
/* Games: over the "By ear" card, in the gap under the last daily game */
.ghost-spot.at-games { right: 24px; top: -27px; }
.ghost-spot.at-games .peek { top: 0; bottom: auto; height: 26px; }
/* Stats: hanging from the top of the dialog */
.ghost-spot.at-stats { left: 50%; top: 0; }
.ghost-spot.at-stats .peek { top: 0; bottom: auto; transform: rotate(180deg); }
/* Help: peeking up at the very end */
.ghost-end { position: relative; height: 0; }
.ghost-spot.at-help { right: 4px; top: 0; }
/* Your sky: behind a little cloud */
.ghost-spot.at-sky { right: 92px; bottom: 14px; width: 64px; height: 48px; }
.ghost-spot.at-sky .peek { left: 15px; bottom: 10px; }
.ghost-spot .puff { position: absolute; left: 0; bottom: 0; width: 64px; height: 24px; fill: var(--filled); stroke: var(--field); stroke-width: 1; }
/* The answer's page: over the cover's top edge */
.ghost-spot.at-result { left: 88px; bottom: 139px; }
@media (min-width: 700px) and (min-height: 501px) { .ghost-spot.at-result { left: 126px; bottom: 179px; } }
@media (max-height: 500px) and (min-width: 560px) { .ghost-spot.at-result { left: 70px; bottom: 119px; } }
</style>
