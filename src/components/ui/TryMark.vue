<script setup>
// The symbol of one try. Props: i (0-5, which try), kind ('skip' | 'wrong' | 'right'; unused tries show their own little body).
import { computed } from 'vue';
import { body, tryMark } from '@/world/chart.js';
import { who } from '@/sky';

const props = defineProps({ i: { type: Number, default: 0 }, kind: String });
const drawing = computed(() => props.kind ? tryMark(props.kind) : body(who, props.i));
</script>

<template>
  <span class="ink mk" :class="kind ?? 'body'" aria-hidden="true" v-html="drawing"/>
</template>
