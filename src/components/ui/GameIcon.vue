<script setup>
// A game's symbol. Props: game (its key in games.js).
import { computed } from 'vue';
import { gameIcon } from '@/world/games.js';
import { who } from '@/sky';
import { games } from '@/games';

const props = defineProps({ game: String });
const drawing = computed(() => gameIcon(games.find((g) => g.key === props.game)?.symbol ?? props.game, who));
</script>

<template>
  <span class="ink figure" aria-hidden="true" v-html="drawing"/>
</template>
