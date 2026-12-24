// Who hides on the site each day. "hidden" in settings.json picks one. The game itself is the same for each.
import settings from '@/settings/settings.json';
import * as beluga from '@/world/beluga.js';

const all = {
    ghost: { name: 'Ghost Hunt', one: 'ghost', many: 'ghosts', emoji: '👻', symbol: 'ghost', pitch: 'A small ghost hides on the site every day.' },
    beluga: { name: 'Beluga Watch', one: 'beluga', many: 'belugas', emoji: '🐋', symbol: 'beluga', pitch: 'A small whale hides on the site every day.', art: beluga },
};
export const hider = all[settings.hidden] ?? all.ghost;
