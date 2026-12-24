<script setup>
// The puzzle: rows for the tries, the play button, the glass bar, the search and Skip / Submit.
// Used by the daily puzzle and Backwards.
// Props: times (seconds unlocked per try), tries [{ kind: 'skip'|'wrong'|'right', title }], done, won,
//        playing, heard (seconds), label (screen reader title), notice (a problem to show), hint (added to the status),
//        level, hour (for the sky).
//        rowText (a word per row instead of its seconds) and skipLabel (instead of "Skip (+Ns)").
// Slot: bar, in place of the clock and glass bar.
// Emits: toggle (play/stop), skip, guess(song).
import { computed, onUnmounted, ref, watch } from 'vue';
import music from '@/settings/music.json';
import TitleBox from '@/components/ui/TitleBox.vue';
import GlassBar from '@/components/ui/GlassBar.vue';
import SkyView from '@/components/ui/SkyView.vue';
import TryMark from '@/components/ui/TryMark.vue';
import Icon from '@/components/ui/Icon.vue';

const props = defineProps({ times: Array, tries: Array, done: Boolean, won: Boolean, playing: Boolean, heard: { type: Number, default: 0 }, label: String, notice: String, hint: String, level: Number, rowText: Array, skipLabel: String });
const emit = defineEmits(['toggle', 'skip', 'guess']);

const total = computed(() => props.times.at(-1));
const unlocked = computed(() => props.times[Math.min(props.tries.length, props.times.length - 1)]);
const secs = (n) => `${n} second${n === 1 ? '' : 's'}`;
const clock = (s) => `0:${String(Math.floor(s)).padStart(2, '0')}`;
const skipText = computed(() => {
  if (props.skipLabel) return props.skipLabel;
  const n = props.tries.length;
  return n >= props.times.length - 1 ? 'Skip to answer' : `Skip (+${props.times[n + 1] - props.times[n]}s)`;
});

const box = ref(), play = ref(), rejected = ref(false), puzzled = ref(false), used = ref(props.tries.length > 0);
const shown = props.tries.length; // rows already there when the page opened do not animate
const status = computed(() => {
  const n = props.tries.length, left = props.times.length - n, last = props.tries[n - 1];
  if (props.done) return { text: props.won ? 'Right.' : 'Not this time.' };
  const tail = left === 1 ? 'Last try.' : `${left} tries left.`;
  if (!n) return { text: 'Listen, then name the song.' };
  return last.kind === 'wrong' ? { cut: `Not ${last.title}`, text: `. ${tail}` } : { text: tail };
});

let timer;
watch(() => props.tries.length, (n) => {
  box.value.clear();
  clearTimeout(timer);
  puzzled.value = props.tries[n - 1]?.kind === 'wrong';
  timer = setTimeout(() => (puzzled.value = false), 1300);
});
watch(() => props.playing, (on) => { if (on) used.value = true; });
onUnmounted(() => clearTimeout(timer));

const pose = computed(() => props.done ? (props.won ? 'delight' : 'sleep') : puzzled.value ? 'puzzled' : props.playing ? 'listen' : 'stand');
// The figure stands on the horizon, wherever the layout has put the button.
function place(el, sky) {
  const rect = play.value.getBoundingClientRect(), foot = rect.bottom - rect.height * .06;
  const sideways = matchMedia('(max-height: 500px) and (min-width: 560px)').matches;
  const side = sky.wide ? Math.min(sky.W * .3, 400) : sky.W * .335;
  return { y: foot, x: sideways ? rect.left - 70 : sky.W / 2 - side, foot: foot + (sky.wide ? 26 : 15), size: sky.wide ? 92 : Math.min(66, rect.height * .78) };
}
</script>

<template>
  <main class="puzzle play-area" :class="{ won: done && won }">
    <h1 class="sr">{{ label }}</h1>
    <ol class="rows" aria-label="Your tries">
      <template v-for="(t, i) in times" :key="i">
        <li v-if="tries[i]" class="row" :class="[tries[i].kind, { new: i >= shown }]">
          <TryMark :i="i" :kind="tries[i].kind"/>
          <span v-if="tries[i].kind === 'skip'" class="label">Skipped</span>
          <template v-else><span class="sr">{{ tries[i].kind === 'right' ? 'Right:' : 'Wrong:' }}</span><span class="song">{{ tries[i].title }}</span></template>
        </li>
        <li v-else class="row" :class="i === tries.length && !done ? 'now' : 'unused'" :aria-current="i === tries.length && !done ? 'step' : undefined">
          <TryMark :i="i"/>
          <span class="label">{{ i === tries.length && !done ? `Try ${i + 1}` : '' }}</span>
          <span class="hint">{{ rowText?.[i] ?? secs(t) }}</span>
        </li>
      </template>
    </ol>
    <SkyView class="orb" :pose="pose" :level="done ? 5 : level ?? tries.length" :open="done && won" :playing="playing" :place="place">
      <button ref="play" class="play" :class="{ on: playing, beckon: !used && !playing, gone: done && won }"
              :aria-label="playing ? 'Stop' : `Play ${secs(unlocked)}`" @click="emit('toggle')"><Icon :name="playing ? 'stop' : 'play'"/></button>
    </SkyView>
    <div class="deck">
      <slot name="bar"><div class="time">
        <span>{{ clock(playing ? heard : 0) }}</span>
        <GlassBar :edges="times.slice(0, -1).map((x) => x / total)" :heard="playing ? heard / total : 0" :ready="unlocked / total" :still="!playing"/>
        <span class="length">{{ clock(unlocked) }}</span>
      </div></slot>
      <p class="message" :class="{ bad: notice || rejected, wraps: notice || hint }" aria-live="polite">
        <template v-if="notice">{{ notice }}</template>
        <template v-else-if="rejected">Pick a song from the list.</template>
        <template v-else-if="hint">{{ status.text.replace(/^\. /, '') }} {{ hint }}</template>
        <template v-else><span v-if="status.cut" class="cut">{{ status.cut }}</span><span>{{ status.text }}</span></template>
      </p>
    </div>
    <div class="answer">
      <div class="slot"><TitleBox ref="box" :songs="music" :disabled="done" @pick="emit('guess', $event)" @miss="rejected = true" @edit="rejected = false"/></div>
      <div class="pair">
        <button class="btn" :disabled="done" @click="box.clear(); emit('skip')">{{ skipText }}</button>
        <button class="btn go" :disabled="done" @click="box.submit()">Submit</button>
      </div>
    </div>
  </main>
</template>
