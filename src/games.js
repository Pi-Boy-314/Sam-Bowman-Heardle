// Every bonus game. To add one: a component in components/games/ and one entry here.
// Daily games also say whether today's is `finished`, which lights a window on the games page.
// `key` is its address (#key) and picks its symbol in world/games.js.
import { quizModes } from '@/modes';
import { currentGameState, dayId } from '@/game';
import { allNamed } from '@/named';
import music from '@/settings/music.json';
import { readSaved } from '@/storage';
import { weekId } from '@/today';
import { read } from '@/ghost';
import { hider } from '@/hider';
import { reviewYear } from '@/year';
import settings from '@/settings/settings.json';

const best = (key) => () => { const n = readSaved(key, 0); return n ? `Best ${n}` : 'New'; };
/** Daily games save { day, tries, done, won } under their key. */
const daily = (key) => () => { const s = readSaved(key, null); return s?.day !== dayId ? 'Ready today' : !s.done ? 'In progress' : s.won ? `Got it in ${s.tries.length}` : 'Missed today'; };
const done = (key) => () => { const s = readSaved(key, null); return s?.day === dayId && !!s.done; };
const first = (name) => name?.split(' ')[0];
const friend = settings['related-heardles'][0]?.name.replace(' Heardle', '');
const timed = () => import('@/components/games/TimedGame.vue');

/** The replayable games, in the order the Games page shows them. */
export const groups = { ear: 'By ear', mind: 'By heart', play: 'Just for fun' };

export const games = [
    { key: 'daily', name: "Today’s song", pitch: 'Six tries to name it.', daily: true, page: true, finished: () => currentGameState.value.isFinished,
        status: () => currentGameState.value.isFinished ? 'Done' : currentGameState.value.guessed.length ? 'In progress' : 'Ready today' },
    { key: 'rapid', group: 'ear', name: 'Rapid', pitch: 'Name as many songs as you can.', status: best('rapidBest'), component: timed, props: { mode: quizModes.rapid } },
    { key: 'backwards', name: 'Backwards', pitch: 'One song a day, played in reverse.', daily: true, finished: () => { const s = readSaved('backwards', null); return s?.day === dayId && (s.won || s.tries.length >= 4); },
        status: () => { const s = readSaved('backwards', null); return s?.day !== dayId || !s.tries.length ? 'Ready today' : s.won ? `Got it in ${s.tries.length}` : s.tries.length < 4 ? 'In progress' : 'Missed today'; },
        component: () => import('@/components/games/BackwardsGame.vue') },
    { key: 'speedrun', group: 'mind', name: 'Album Speedrun', pitch: 'Tap an album in track order, fast.',
        status: () => { const n = Object.keys(readSaved('albumBests', {})).length; return n ? `${n} ${n === 1 ? 'record' : 'records'}` : 'New'; },
        component: () => import('@/components/games/AlbumRun.vue') },
    { key: 'versions', group: 'ear', name: 'Original or Remix?', pitch: 'Which version are you hearing?', status: best('versionsBest'), component: timed, props: { mode: quizModes.versions } },
    ...(quizModes.duel ? [{ key: 'duel', group: 'ear', name: `${first(settings['heardle-name'])} or ${first(friend)}?`, pitch: 'Whose song is it? One miss ends it.', status: best('duelBest'),
        component: () => import('@/components/games/StreakGame.vue'), props: { mode: quizModes.duel } }] : []),
    { key: 'cover', name: 'Blurry Cover', pitch: 'It gets sharper with each try.', daily: true, finished: done('cover'), status: daily('cover'), component: () => import('@/components/games/BlurryCover.vue') },
    { key: 'stems', name: 'Stems', pitch: 'Drums first, then bass, then melody.', daily: true, finished: done('stems'), status: daily('stems'), component: () => import('@/components/games/Stems.vue') },
    { key: 'connections', name: 'Weekly Connections', pitch: 'Sort 16 songs into 4 groups.', weekly: true, finished: () => { const s = readSaved('connections', null); return s?.week === weekId && !!s.done; },
        status: () => { const s = readSaved('connections', null); return s?.week !== weekId ? 'New this week' : s.done ? (s.won ? 'Solved' : 'Finished') : 'In progress'; },
        component: () => import('@/components/games/Connections.vue') },
    { key: 'ghost', symbol: hider.symbol, name: hider.name, pitch: hider.pitch, daily: true,
        finished: () => read(readSaved('ghost', null), dayId).found, status: () => read(readSaved('ghost', null), dayId).found ? 'Found' : 'Ready today',
        component: () => import('@/components/games/GhostHunt.vue') },
    { key: 'timeline', group: 'mind', name: 'Timeline', pitch: 'Put songs in the order they came out.', status: best('timelineBest'), component: () => import('@/components/games/Timeline.vue') },
    { key: 'blip', group: 'ear', name: 'Blip', pitch: 'Name a song from half a second.', status: best('blipBest'), component: () => import('@/components/games/Blip.vue') },
    { key: 'oddone', group: 'mind', name: 'Odd One Out', pitch: 'Three belong together. One doesn’t.', status: best('oddoneBest'), component: () => import('@/components/games/OddOne.vue') },
    { key: 'mashup', group: 'ear', name: 'Mashup', pitch: 'Two songs at once. Name both.', status: best('mashupBest'), component: () => import('@/components/games/Mashup.vue') },
    { key: 'match', group: 'ear', name: 'Same Song', pitch: 'Two snippets, one song. Find the pair.', status: best('matchBest'), component: () => import('@/components/games/SameSong.vue') },
    { key: 'drop', group: 'ear', name: 'Call the Drop', pitch: 'It builds. Tap when the drop should hit.', status: best('dropBest'), component: () => import('@/components/games/CallDrop.vue') },
    { key: 'pairs', group: 'play', name: 'Pairs', pitch: 'A memory game you play by ear.', status: () => { const n = readSaved('pairsBest', 0); return n ? `Best ${n} turns` : 'New'; }, component: () => import('@/components/games/Pairs.vue') },
    { key: 'glass', group: 'play', name: 'Broken Glass', pitch: 'Put a shattered cover back together.', status: () => { const n = Object.keys(readSaved('glassDone', {})).length; return n ? `${n} mended` : 'New'; }, component: () => import('@/components/games/BrokenGlass.vue') },
    { key: 'showdown', group: 'play', name: 'Showdown', pitch: 'Sixteen songs. Only your favorite is left.', status: () => { const s = readSaved('showdownLast', null); return s?.name ?? 'New'; }, component: () => import('@/components/games/Showdown.vue') },
    ...(reviewYear() ? [{ key: 'year', name: 'Year in Review', pitch: 'Your year of songs, on one page.', keepsake: true,
        status: () => String(reviewYear()), component: () => import('@/components/games/YearReview.vue') }] : []),
    { key: 'sky', name: 'Your sky', pitch: 'Every song you name becomes a star.', keepsake: true,
        status: () => `${Object.keys(allNamed()).length} of ${music.length}`, component: () => import('@/components/games/YourSky.vue') },
];
