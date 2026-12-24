// The one world behind every page, and whose it is.
import settings from '@/settings/settings.json';
import { stageFor } from '@/world/stage.js';
import { prefs } from '@/prefs';

export const who = settings.artist === 'matthew' ? 'matthew' : 'sam';
document.documentElement.dataset.artist = who;
document.querySelector('meta[name=theme-color]')?.setAttribute('content', who === 'sam' ? '#0a1326' : '#14253a');
export const sky = stageFor(who);

/** "Less movement" and "Plain sky" from Settings (stage.css). A phone that asks for less movement has it anyway. */
export function applyLook({ still, plain } = prefs()) {
    document.documentElement.classList.toggle('calm', still);
    document.documentElement.classList.toggle('plain', plain);
}
applyLook();

/** Words on the open sky (anything marked data-ink, and the header when see-through) turn navy where the sky behind them is light. */
export function inks() {
    document.querySelectorAll('.top, [data-ink]').forEach((e) => {
        const box = e.getBoundingClientRect();
        e.classList.toggle('by-day', !e.matches('.top:not(.clear)') && sky.light(box.top + box.height / 2) > .19);
    });
}

// A tap on the open sky: the figure waves back, and a shooting star can be caught. Never on anything that has a use of its own.
addEventListener('click', (e) => { if (!e.target.closest('a, button, input, select, textarea, label, dialog, .card, .top, .ghost-spot')) sky.tap(e.clientX, e.clientY); });

/** For SkyView on lists and reading pages: looking up into the high sky, the figure small in a corner. */
export const highSky = () => ({ y: sky.VH * 1.25, x: sky.wide ? sky.W / 2 + 270 : sky.W * .86, foot: 158, size: 54 });
