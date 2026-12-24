<script setup>
// About: what this is, where to hear more of the artist, who made it, and what it keeps.
import music from '@/settings/music.json';
import settings from '@/settings/settings.json';
import { games } from '@/games';
import { siteUrl } from '@/playtest';
import { highSky } from '@/sky';
import { go } from '@/nav';
import FeedbackBox from '@/components/FeedbackBox.vue';
import SkyView from '@/components/ui/SkyView.vue';

const name = settings['heardle-name'];
const many = games.filter((game) => !game.keepsake).length;
const out = { target: '_blank', rel: 'noopener noreferrer' };
</script>

<template>
  <main class="games-screen about-page">
    <SkyView :place="highSky"/>
    <div class="strip" data-ink><h1>About</h1></div>

    <section class="card">
      <p>A music guessing game with songs by {{ name }}: one puzzle every day, and {{ many - 1 }} more games made from {{ music.length }} songs.</p>
      <p>It is a fan project. {{ name }} doesn’t run it.</p>
    </section>

    <section class="card" aria-labelledby="about-more">
      <h2 id="about-more">Hear more from {{ name }}</h2>
      <ul class="stack">
        <li v-for="link in settings.links" :key="link.url">
          <a class="btn link" :href="link.url" v-bind="out"><b>{{ link.name }}</b><span>{{ link.detail }}</span></a>
        </li>
      </ul>
    </section>

    <section class="card" aria-labelledby="about-made">
      <h2 id="about-made">Made by</h2>
      <p><a href="https://github.com/pi-boy-314" v-bind="out">Pi Boy 314</a> built this version. Questions or ideas: @pi_boy_314 on Discord.</p>
      <ul class="stack">
        <li><a class="btn link" :href="settings.repo" v-bind="out"><b>The code</b><span>On GitHub</span></a></li>
      </ul>
      <h3>Thanks to</h3>
      <p><a href="https://github.com/s4pph1r3-dev/Heardle-Base" v-bind="out">Heardle-Base</a> by s4pph1r3-dev, the starting point.</p>
      <p>The original Heardle, which started it all.</p>
    </section>

    <a v-for="other in settings['related-heardles']" :key="other.url" class="btn sister" :href="siteUrl(other.url)">Play {{ other.name.split(' ')[0] }}’s Heardle</a>

    <section class="card" aria-labelledby="about-keeps">
      <h2 id="about-keeps">What this site keeps</h2>
      <p>Your results, best scores and settings stay on this device.</p>
      <p>Ratings and notes you send go to the maker, with no name: just the game, your score and the kind of device.</p>
      <p>No ads, and nothing that tracks you. The font comes from Google, the covers from Deezer or Apple and the full song after the daily puzzle from YouTube, so they see those requests as they would from any website.</p>
    </section>

    <section class="card note" aria-labelledby="about-say">
      <h2 id="about-say">Tell the maker</h2>
      <FeedbackBox game="The whole site" words/>
    </section>

    <div class="below"><button class="btn" @click="go('games')">All games</button></div>
  </main>
</template>

<style scoped>
.sister { margin-top: 12px; }
p + p, h2 + p { margin-top: 8px; }
h2 + .stack { margin-top: 14px; }
h3 { margin-top: 20px; }
.stack { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
/* A long handle goes under the name on a narrow phone. */
.link { flex-wrap: wrap; justify-content: space-between; column-gap: 12px; row-gap: 0; height: auto; min-height: 48px; padding: 6px 14px; line-height: 1.3; background: var(--filled); }
.link span { font-size: 15px; font-weight: 400; color: var(--quiet); }
.note :deep(.rating) { margin-top: 12px; padding: 0; border: 0; text-align: left; }
</style>
