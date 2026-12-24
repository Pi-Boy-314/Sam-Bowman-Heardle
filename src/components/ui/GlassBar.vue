<script setup>
// The strip of stained glass: time heard, for listening (never a countdown).
// Props: edges (where panes meet, 0-1), heard (0-1, fully lit), ready (0-1, faintly lit), still (hides the marker).
import { computed, onMounted, ref, watch } from 'vue';
import { glassStrip, setStrip } from '@/world/glass.js';
import { who } from '@/sky';

const props = defineProps({ edges: Array, heard: { type: Number, default: 0 }, ready: { type: Number, default: 0 }, still: Boolean });
const box = ref();
const strip = computed(() => glassStrip(who, props.edges));
const paint = () => setStrip(box.value, props.heard, props.ready);
onMounted(paint);
watch(() => [props.heard, props.ready, strip.value], paint, { flush: 'post' });
</script>

<template>
  <span ref="box" class="glass-box" :class="{ still }" v-html="strip"/>
</template>
