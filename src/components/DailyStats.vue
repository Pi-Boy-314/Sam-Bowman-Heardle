<script setup>
// The daily puzzle's statistics, for the Stats dialog and the result page.
import Tally from '@/components/Tally.vue';
import { getStats } from '@/stats';
import { currentGameState } from '@/game';
import { starPath } from '@/world/ink.js';

const { played, won, streak, maxStreak, distribution } = getStats();
const state = currentGameState.value;
const today = !state.isFinished ? -1 : state.guessed.at(-1)?.isCorrect ? state.guess : distribution.length - 1;
const bars = distribution.map((n, i) => ({ label: i < distribution.length - 1 ? i + 1 : 'Missed', n, today: i === today }));
const numbers = [[played, 'Played'], [played ? Math.round(won / played * 100) : 0, 'Won %'], [streak, 'Streak'], [maxStreak, 'Best streak']];
</script>

<template>
  <Tally :numbers="numbers" title="Guess distribution" :bars="bars"/>
  <p v-if="distribution[0]" class="club"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path :d="starPath(10, 10, 10)"/></svg>One-second club: {{ distribution[0] }} {{ distribution[0] === 1 ? 'song' : 'songs' }}</p>
</template>
