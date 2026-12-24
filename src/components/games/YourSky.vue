<script setup>
// Every song the player has named is a star here, and every album a constellation.
// Each album's figure is drawn in settings/constellations.json: stars and lines over an engraving that
// is barely there at first, comes up with every song named, and is whole when the album is.
import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue';
import music from '@/settings/music.json';
import extras from '@/settings/extras.json';
import settings from '@/settings/settings.json';
import figures from '@/settings/constellations.json';
import { layout, lit, seat } from '@/constellations';
import { allNamed } from '@/named';
import { moment } from '@/clips';
import { seeded } from '@/today';
import { shareOrCopy } from '@/share';
import { highSky } from '@/sky';
import { go } from '@/nav';
import * as sound from '@/sound';
import { starPath } from '@/world/ink.js';
import SkyView from '@/components/ui/SkyView.vue';
import FeedbackBox from '@/components/FeedbackBox.vue';
import GhostSpot from '@/components/GhostSpot.vue';

const named = allNamed();
const when = (id) => extras.released?.[id] ?? '9999';

/** Where a line leaves a star: a little outside it, so that the star stands free. Joints have no size and get no gap. */
function edge(from, to) {
  const long = Math.hypot(to.x - from.x, to.y - from.y) || 1, k = from.size ? Math.min(from.size * .9 + 2, long * .3) / long : 0;
  return [from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k];
}
function shape(name, songs, joined) {
  const figure = joined ? figures[name] : null, chart = layout({ figure, count: songs.length, rand: seeded(name), joined });
  const stars = seat(songs, figure).map((song, i) => ({ song, on: song.id in named, ...chart.stars[i] }));
  const nodes = [...stars, ...chart.joints], on = lit(chart, stars.map((s) => s.on));
  const lines = chart.lines.map(([a, b], i) => ({ from: edge(nodes[a], nodes[b]), to: edge(nodes[b], nodes[a]), on: on[i] }));
  const got = stars.filter((s) => s.on).length, whole = joined && got === songs.length;
  return { ...chart, name, stars, lines, got, whole, shown: whole ? 1 : .13 + .42 * got / songs.length };
}
const LAYERS = ['wash', 'glow', 'ink', 'bold', 'pen', 'fine'];
/** A mirrored part of an engraving (the other wing) is drawn from the same paths. */
const sides = (part) => part.twin ? [undefined, `translate(${part.twin} 0) scale(-1 1)`] : [undefined];
/** How a part moves once the album is whole: about which point, how far, how slowly. The rest is in the styles below. */
const motion = ({ at = [0, 0], by = 0, time = 5 }) => ({ transformOrigin: `${at[0]}px ${at[1]}px`, '--by': by, '--time': `${time / 2}s` });
const groups = Object.entries(Object.groupBy?.(music, (s) => s.album) ?? music.reduce((all, s) => ({ ...all, [s.album]: [...(all[s.album] ?? []), s] }), {}));
const order = new Map((extras.albums ?? []).flatMap((a) => a.songs.map((id, i) => [id, i])));
const albums = groups.filter(([name, songs]) => name !== 'Single' && songs.length > 2)
  .map(([name, songs]) => shape(name, [...songs].sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99) || when(a.id).localeCompare(when(b.id))), true))
  .sort((a, b) => b.got / b.stars.length - a.got / a.stars.length || when(b.stars[0].song.id).localeCompare(when(a.stars[0].song.id)));
const loose = groups.filter(([name, songs]) => name === 'Single' || songs.length <= 2).flatMap(([, songs]) => songs).sort((a, b) => when(b.id).localeCompare(when(a.id)));
const skies = [...albums, ...(loose.length ? [shape('Singles', loose, false)] : [])];
const total = computed(() => music.filter((s) => s.id in named).length);
const whole = albums.filter((a) => a.whole).length;

const chosen = shallowRef(null), copied = ref(false);
function choose(star) {
  sound.stop();
  if (chosen.value === star) return (chosen.value = null);
  chosen.value = star;
  if (star.on) sound.play(moment(star.song.id));
}
async function share() {
  copied.value = await shareOrCopy(`My ${settings['heardle-name']} sky: ${total.value} of ${music.length} songs named${whole ? `, ${whole} whole ${whole === 1 ? 'album' : 'albums'}` : ''} ✨\n${settings['site-url']}`);
}
// The world's own stars step back, so that every star you see is one you earned, and its moon does not stand behind a figure.
onMounted(() => document.documentElement.classList.add('own-sky'));
onUnmounted(() => { sound.stop(); document.documentElement.classList.remove('own-sky'); });
</script>

<template>
  <main class="games-screen sky-page">
    <SkyView :place="highSky" :hour="0"/>
    <div class="strip"><h1>Your sky</h1><GhostSpot place="sky"/></div>
    <div class="card about-sky">
      <p class="final"><b>{{ total }}</b> of {{ music.length }} songs</p>
      <p>{{ total ? 'Every song you name, in any game, becomes a star. Name a whole album and it shines.' : 'Name a song in any game and it becomes a star here. Name a whole album and it shines.' }}</p>
    </div>
    <svg class="defs" width="0" height="0" aria-hidden="true"><radialGradient id="star-glow"><stop offset=".2" stop-opacity=".34"/><stop offset="1" stop-opacity="0"/></radialGradient></svg>
    <div class="skies">
      <section v-for="sky in skies" :key="sky.name" :class="{ whole: sky.whole }">
        <div class="map" :style="{ aspectRatio: `${sky.width} / ${sky.height}` }">
          <svg :viewBox="`0 0 ${sky.width} ${sky.height}`" aria-hidden="true">
            <g :opacity="sky.shown" :transform="`translate(${sky.shift} 0) scale(.25)`">
              <template v-for="(part, i) in sky.art" :key="i">
                <g v-for="(side, k) in sides(part)" :key="k" :transform="side">
                  <g :class="part.how && ['moves', `go-${part.how}`]" :style="part.how && motion(part)">
                    <template v-for="layer in LAYERS" :key="layer"><path v-if="part[layer]" :d="part[layer]" :class="layer"/></template>
                  </g>
                </g>
              </template>
            </g>
            <line v-for="(l, i) in sky.lines" :key="i" :x1="l.from[0]" :y1="l.from[1]" :x2="l.to[0]" :y2="l.to[1]" :class="{ on: l.on }"/>
            <template v-for="(s, i) in sky.stars" :key="i">
              <circle v-if="chosen === s" :cx="s.x" :cy="s.y" :r="Math.max(15, s.size + 6)" class="ring"/>
              <circle v-if="sky.whole" :cx="s.x" :cy="s.y" :r="s.size * 1.9" fill="url(#star-glow)"/>
              <path v-if="s.on" :d="starPath(s.x, s.y, sky.whole ? s.size * 1.15 : s.size)" class="lit"/>
              <circle v-else :cx="s.x" :cy="s.y" r="1.9" class="dark"/>
            </template>
          </svg>
          <button v-for="(s, i) in sky.stars" :key="s.song.id" :style="{ left: `${s.x / sky.width * 100}%`, top: `${s.y / sky.height * 100}%` }" :aria-pressed="chosen === s"
                  :aria-label="s.on ? s.song.title : `${sky.name}, song ${i + 1}, not named yet`" @click="choose(s)"/>
        </div>
        <h2>{{ sky.name }}</h2>
        <p v-if="sky.whole && sky.latin"><span lang="la">{{ sky.latin }}</span>, {{ sky.what }}</p>
        <p v-else>{{ sky.whole ? 'All named' : `${sky.got} of ${sky.stars.length}` }}</p>
      </section>
    </div>
    <div class="below">
      <button class="btn go" @click="share">{{ copied ? 'Copied' : 'Share my sky' }}</button>
      <FeedbackBox game="Your sky" keepsake/>
      <button class="btn" @click="go('games')">All games</button>
    </div>
    <div v-if="chosen" class="told" role="status">
      <div><b>{{ chosen.on ? chosen.song.title : 'Not named yet' }}</b><span>{{ chosen.song.album === 'Single' ? 'Single' : chosen.song.album }}</span></div>
      <button class="btn" @click="choose(chosen)">Close</button>
    </div>
  </main>
</template>

<style>
.g-stars, .g-lines, .g-tonight { transition: opacity .8s; }
.own-sky :is(.g-lines, .g-snow, .g-feast, .g-tonight) { opacity: 0 !important; }
.own-sky .g-stars { opacity: .16; animation: none !important; }
</style>

<style scoped>
.about-sky { margin-bottom: 26px; }
.about-sky .final { display: flex; align-items: baseline; gap: 8px; font-size: 20px; font-weight: 700; }
.about-sky .final b { font-size: 44px; font-weight: 800; line-height: 1.1; }
.about-sky p + p { margin-top: 6px; color: var(--quiet); }
.skies { display: grid; grid-template-columns: 1fr; gap: 30px 28px; align-items: end; }
.defs { position: absolute; }
.defs stop { stop-color: var(--ink); }
/* A figure out of sight is neither drawn nor moved. */
.skies section { text-align: center; content-visibility: auto; contain-intrinsic-height: auto 400px; }
.map { position: relative; width: 100%; max-width: 340px; margin: 0 auto; }
.map svg { width: 100%; height: 100%; display: block; overflow: visible; }
.map button { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; }
.lit { fill: var(--ink); }
.dark { fill: var(--text); opacity: .42; }
.ring { fill: none; stroke: var(--text); stroke-width: 1.5; }
line { stroke: var(--text); stroke-width: .8; stroke-linecap: round; opacity: .19; }
line.on { stroke: var(--ink); stroke-width: 1; opacity: .6; }
.whole line { stroke-width: 1.1; opacity: .85; }
/* The engraving: soft tones, drawn lines that swell, and three weights of plain ones. It is drawn at four times its size. */
.wash, .glow, .ink { fill: var(--ink); }
.wash { opacity: .09; }
.glow { opacity: .14; }
.ink { opacity: .62; }
.bold, .pen, .fine { fill: none; stroke: var(--ink); stroke-linecap: round; stroke-linejoin: round; }
.bold { stroke-width: 6; opacity: .6; }
.pen { stroke-width: 3.8; opacity: .52; }
.fine { stroke-width: 2.4; opacity: .42; }
.go-glow { opacity: .5; }
/* One small thing in each figure lives once the album is whole. Every movement starts from the drawing as it is. */
@media (prefers-reduced-motion: no-preference) {
  .whole .moves { animation: var(--time) ease-in-out infinite alternate; }
  .whole :is(.go-sway, .go-swing, .go-wag, .go-nod, .go-tide, .go-buzz) { animation-name: turn; }
  .whole :is(.go-bob, .go-hover, .go-rise, .go-fall) { animation-name: lift; }
  .whole .go-fall { --up: -1; }
  .whole .go-drift { animation-name: drift; }
  .whole .go-ride { animation-name: ride; }
  .whole .go-breeze { animation-name: lean; }
  .whole :is(.go-flap, .go-orbit, .go-pulse) { animation-name: narrow; }
  .whole :is(.go-flicker, .go-breathe) { animation-name: stretch; }
  .whole .go-beat { animation-name: grow; }
  .whole :is(.go-glow, .go-hum) { animation-name: shine; }
  .whole .go-hum { --lit: .4; }
  .whole .go-tear { animation-name: drop; animation-direction: normal; animation-duration: calc(var(--time) * 2); }
}
@keyframes turn { to { transform: rotate(calc(var(--by) * 1deg)); } }
@keyframes lift { to { transform: translateY(calc(var(--by) * var(--up, 1) * -4px)); } }
@keyframes drift { to { transform: translateX(calc(var(--by) * 4px)); } }
@keyframes ride { to { transform: translateY(calc(var(--by) * -4px)) rotate(calc(var(--by) * .4deg)); } }
@keyframes lean { to { transform: skewX(calc(var(--by) * 1deg)); } }
@keyframes narrow { to { transform: scaleX(calc(1 - var(--by) * .01)); } }
@keyframes stretch { to { transform: scaleY(calc(1 + var(--by) * .01)); } }
@keyframes grow { to { transform: scale(calc(1 + var(--by) * .01)); } }
@keyframes shine { to { opacity: var(--lit, .9); } }
@keyframes drop { 60% { transform: none; opacity: 1; } 85%, 90% { transform: translateY(calc(var(--by) * 4px)); opacity: 0; } 91% { transform: none; opacity: 0; } }
section h2 { margin-top: 8px; font-size: 17px; font-weight: 700; line-height: 1.3; text-wrap: balance; }
section p { font-size: 15px; color: var(--quiet); text-wrap: balance; }
.whole p { color: var(--ink); font-weight: 600; }
.below { margin-top: 32px; }
.told { position: sticky; bottom: 12px; z-index: 3; display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 16px; padding: 10px 10px 10px 16px; background: var(--page); border: 1px solid var(--text); border-radius: 4px; }
.told div { min-width: 0; }
.told b, .told span { display: block; overflow-wrap: anywhere; }
.told span { font-size: 15px; color: var(--quiet); }
.told .btn { flex: none; padding: 0 16px; }
@media (min-width: 700px) { .skies { grid-template-columns: 1fr 1fr; } }
</style>
