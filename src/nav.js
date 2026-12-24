// Which page is showing. The address holds it (#games, #rapid ...), so the browser's Back button works.
import { ref } from 'vue';
import { currentGameState } from '@/game';
import { games } from '@/games';

function read() {
    const key = location.hash.slice(1).split('?')[0]; // what follows "?" belongs to the page (a challenge)
    if (['games', 'settings', 'about'].includes(key) || games.some((game) => game.key === key && game.component)) return key;
    return currentGameState.value.isFinished ? 'result' : 'daily';
}

export const view = ref(read());
export const leaving = ref(false); // the old page's words fade first, then the camera moves on
let timer;

function show() {
    clearTimeout(timer);
    leaving.value = read() !== view.value;
    if (leaving.value) timer = setTimeout(() => { view.value = read(); leaving.value = false; scrollTo(0, 0); }, 170);
}

/** go() is the daily puzzle (or its result); go('games'), go('settings'), go('rapid') ... */
export function go(key = '') {
    if (location.hash.slice(1) !== key) history.pushState(null, '', key ? `#${key}` : location.pathname + location.search);
    show();
}
addEventListener('popstate', show);
