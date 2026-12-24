<script setup>
// Today's answer: how it went, sharing, the full song from YouTube, the countdown, statistics and more games.
import { onMounted, onUnmounted, ref } from 'vue';
import settings from '@/settings/settings.json';
import extras from '@/settings/extras.json';
import { currentGameState, isStale, puzzleNumber, SelectedMusic } from '@/game';
import { secondsToNextDay } from '@/daily';
import { YoutubeMusicPlayer } from '@/players/YoutubePlayer';
import { copyText, shareOrCopy } from '@/share';
import { games } from '@/games';
import { dateIn, onThisDay } from '@/onthisday';
import music from '@/settings/music.json';
import { go } from '@/nav';
import { forSharing, prefs } from '@/prefs';
import SkyView from '@/components/ui/SkyView.vue';
import TryMark from '@/components/ui/TryMark.vue';
import StatsBlock from '@/components/StatsBlock.vue';
import GameList from '@/components/GameList.vue';
import FeedbackBox from '@/components/FeedbackBox.vue';
import GhostSpot from '@/components/GhostSpot.vue';
import SongReport from '@/components/SongReport.vue';

const guessed = currentGameState.value.guessed;
const total = settings['guess-number'];
const won = !!guessed.at(-1)?.isCorrect;
const kind = (i) => { const g = guessed[i]; return g && (g.isCorrect ? 'right' : g.name === 'Skipped' ? 'skip' : 'wrong'); };
const names = { skip: 'skipped', wrong: 'wrong', right: 'right' };
// Deezer serves the same cover at any size; ask for one that is sharp at this size.
const cover = SelectedMusic.art?.replace(/\/\d+x\d+-/, '/500x500-');
const year = extras.released[SelectedMusic.id]?.slice(0, 4);
// The daily games still open today, then Rapid.
const more = [...games.filter((g) => (g.daily || g.weekly) && !g.finished()), ...games.filter((g) => g.group)].slice(0, 3);
const birthday = onThisDay(dateIn(settings.timezone), music, extras.released);

// 🟩 correct, 🟥 wrong, ⬛ skipped, ⬜ unused
const pattern = Array.from({ length: total }, (_, i) => ({ skip: '⬛', wrong: '🟥', right: '🟩' })[kind(i)] ?? '⬜').join('');
const shareText = `${settings['heardle-name']} Heardle #${puzzleNumber} - ${won ? guessed.length : 'X'}/${total}\n${pattern}\n${settings['site-url']}`;
const copied = ref(false), byHand = ref(false);
let copiedTimer;
async function share() {
  // Phones get their own share menu; computers copy. If copying fails, the text is shown to copy by hand.
  const phone = navigator.share && matchMedia('(pointer: coarse)').matches;
  const ok = phone ? await shareOrCopy(shareText) : await copyText(shareText);
  byHand.value = !phone && !ok;
  if (!ok) return;
  copied.value = true;
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => (copied.value = false), 2000);
}

// The full song, through a hidden YouTube player.
const playing = ref(false), failed = ref(false);
let player;
function stop() { playing.value = false; player?.StopMusic(); }
function again() {
  if (playing.value) return stop();
  failed.value = false;
  playing.value = true;
  player.PlayMusicUntilEnd(null, stop);
}
const hidden = () => { if (document.hidden && playing.value) stop(); };

const remaining = ref(secondsToNextDay(settings.timezone));
const countdown = () => [remaining.value / 3600, remaining.value % 3600 / 60, remaining.value % 60]
  .map((n) => String(Math.floor(n)).padStart(2, '0')).join(':');
let timer;
onMounted(() => {
  player = new YoutubeMusicPlayer(SelectedMusic.url);
  player.onMediaKey = again;
  player.onError = () => { if (playing.value) { stop(); failed.value = true; } };
  document.addEventListener('visibilitychange', hidden);
  timer = setInterval(() => {
    if (isStale()) window.location.reload();
    else remaining.value = secondsToNextDay(settings.timezone);
  }, 1000);
});
onUnmounted(() => {
  clearInterval(timer);
  clearTimeout(copiedTimer);
  document.removeEventListener('visibilitychange', hidden);
  player.Destroy();
});

// The cover stands on the horizon, the figure beside it.
function place(el, sky) {
  const image = el.querySelector('img')?.getBoundingClientRect() ?? el.getBoundingClientRect(), foot = el.getBoundingClientRect().bottom + scrollY;
  return { y: foot - (sky.wide ? 70 : 46), x: sky.wide ? image.right + 70 : image.right + 44, foot: foot - (sky.wide ? 44 : 32), size: sky.wide ? 92 : 64 };
}
</script>

<template>
  <main class="result">
    <SkyView class="stage" :pose="won ? 'delight' : 'sleep'" :open="won" :place="place">
      <img class="cover" :src="cover" :alt="`Cover of ${SelectedMusic.album}`" width="140" height="140">
      <GhostSpot place="result"/>
    </SkyView>
    <div class="card answer-card">
      <h1>{{ won ? `You got it in ${guessed.length} ${guessed.length === 1 ? 'try' : 'tries'}` : 'Not this time' }}</h1>
      <div class="song-card">
        <h2>{{ SelectedMusic.title }}</h2>
        <p>{{ SelectedMusic.album }}<template v-if="year"><br>{{ year }}</template></p>
        <a :href="SelectedMusic.url" target="_blank" rel="noopener noreferrer">Open on YouTube</a>
      </div>
      <ol class="squares" aria-label="How your tries went">
        <li v-for="(_, i) in total" :key="i" :class="kind(i) ?? 'unused'" role="img" :aria-label="`Try ${i + 1}: ${names[kind(i)] ?? 'not used'}`"><TryMark :i="i" :kind="kind(i)"/></li>
      </ol>
      <p v-if="failed" class="problem" role="alert">This video won't play here. Open it on YouTube.</p>
      <div class="pair">
        <button class="btn go" @click="share">{{ copied ? 'Copied' : 'Share result' }}</button>
        <button class="btn" @click="again">{{ playing ? 'Stop' : 'Listen again' }}</button>
      </div>
      <textarea v-if="byHand" :value="forSharing(shareText, '', settings['site-url'], prefs().link)" readonly rows="4" aria-label="Result to copy"></textarea>
    </div>
    <p class="next card"><span>Next song in</span> <b role="timer">{{ countdown() }}</b></p>
    <p v-if="birthday" class="card birthday"><span><b>{{ birthday.name }}</b> came out on this day, {{ birthday.years === 1 ? 'one year' : `${birthday.years} years` }} ago.</span></p>
    <section class="card"><h2>Statistics</h2><StatsBlock/></section>
    <FeedbackBox game="Today’s song" :score="`No. ${puzzleNumber}, ${won ? `got it in ${guessed.length}` : 'missed it'}`"/>
    <SongReport words game="Today’s song" :song="SelectedMusic.title" :about="SelectedMusic.id" :reasons="['Wrong song', 'Wrong version', 'Starts too late', 'Doesn’t play well']"/>
    <section class="more">
      <h2>More games</h2>
      <GameList :list="more"/>
      <button class="btn" @click="go('games')">All games</button>
    </section>
  </main>
</template>
