import './assets/main.css'
import './world/stage.css'
import './world/time.css'

import { createApp } from 'vue'

// A tab left open while a new version goes up asks for files that are gone. Load the new version, but not over and over.
addEventListener('vite:preloadError', () => {
    if (Date.now() - Number(sessionStorage.getItem('reloaded') ?? 0) < 20000) return;
    sessionStorage.setItem('reloaded', Date.now());
    location.reload();
});

// The world is measured once, so wait until the page's styles are in.
async function start() {
    const { default: App } = await import('./App.vue');
    createApp(App).mount('#app');
}
if (document.readyState === 'complete') start();
else addEventListener('load', start, { once: true });
