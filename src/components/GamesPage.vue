<script setup>
// All the games, the friend's Heardle, and a word about the whole site.
import settings from '@/settings/settings.json';
import { games, groups } from '@/games';
import { siteUrl } from '@/playtest';
import { go } from '@/nav';
import { highSky } from '@/sky';
import GameList from '@/components/GameList.vue';
import FeedbackBox from '@/components/FeedbackBox.vue';
import GhostSpot from '@/components/GhostSpot.vue';
import SkyView from '@/components/ui/SkyView.vue';

// Each game of the day that is done lights a window. All of them light the lot.
const today = games.filter((g) => g.daily || g.weekly), lit = today.map((g) => g.finished()), all = lit.every(Boolean);
const COLORS = ['#c96a63', '#cf935a', '#d9c069', '#6fa77b', '#6590c4', '#6a6bb8', '#9a72b8'];
</script>

<template>
  <main class="games-screen">
    <SkyView :place="highSky"/>
    <div class="strip" data-ink><h1>Games</h1></div>
    <div class="today card">
      <h2>Today</h2>
      <svg class="windows" :viewBox="`0 0 ${today.length * 26} 40`" :style="{ width: `${today.length * 26}px` }" :class="{ all }" aria-hidden="true">
        <path v-for="(on, i) in lit" :key="i" :d="`M${i * 26 + 4} 38V16Q${i * 26 + 4} 7 ${i * 26 + 13} 2Q${i * 26 + 22} 7 ${i * 26 + 22} 16V38Z`" :style="on ? { fill: COLORS[i % 7] } : null"/>
      </svg>
      <span>{{ all ? 'All done' : `${lit.filter(Boolean).length} of ${lit.length}` }}</span>
    </div>
    <GameList :list="today"/>
    <template v-for="(name, key, i) in groups" :key="key">
      <h2 class="group card">{{ name }}<GhostSpot v-if="!i" place="games"/></h2>
      <GameList :list="games.filter((g) => g.group === key)"/>
    </template>
    <h2 class="group card">Yours</h2>
    <GameList :list="games.filter((g) => g.keepsake)"/>
    <div class="below">
      <a v-for="other in settings['related-heardles']" :key="other.url" class="btn" :href="siteUrl(other.url)">Play {{ other.name.split(' ')[0] }}’s Heardle</a>
      <FeedbackBox game="The whole site" keepsake/>
      <button class="btn" @click="go('about')">About this site</button>
    </div>
  </main>
</template>

<style scoped>
.today { display: flex; align-items: center; gap: 14px; margin-bottom: 10px; padding: 12px 16px; }
.today span { margin-left: auto; font-size: 15px; font-weight: 600; color: var(--quiet); }
.windows { height: 40px; }
.windows path { fill: var(--well); stroke: var(--field); stroke-width: 1.2; transition: fill .6s; }
.windows.all { filter: drop-shadow(0 0 6px var(--ink)); }
.group { margin: 26px 0 10px; padding: 12px 16px; font-size: 22px; }
</style>
