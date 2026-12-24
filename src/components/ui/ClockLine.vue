<script setup>
// The top line of every game that is not a puzzle, standing on the open sky: a clock, a round ("3/8") or a count.
// Props: score (text at left), seconds (the big number or time), best (text at right), share (0-1, the bar),
//        hurry (the last moments; default: 10 seconds or fewer; false when the big number is no clock).
import { computed, onMounted, onUnmounted, watch } from 'vue';
import { inks } from '@/sky';

const props = defineProps({ score: String, seconds: [Number, String], best: String, share: { type: Number, default: 1 }, hurry: { type: Boolean, default: undefined } });
const late = computed(() => props.hurry ?? (typeof props.seconds === 'number' && props.seconds <= 10));
// While a clock runs the header is see-through, and its words follow the sky too.
const header = (clear) => document.querySelector('.top')?.classList.toggle('clear', clear);
onMounted(() => { header(true); requestAnimationFrame(inks); });
onUnmounted(() => header(false));
watch(() => [props.seconds, late.value], inks, { flush: 'post' });
</script>

<template>
  <div class="clock" :class="{ hurry: late }">
    <p class="line" data-ink><span>{{ score }}</span><b class="left" :role="hurry === false ? undefined : 'timer'">{{ seconds }}</b><span>{{ best }}</span></p>
    <div class="drain" data-ink aria-hidden="true"><i :style="{ transform: `scaleX(${share})` }"/></div>
  </div>
</template>
