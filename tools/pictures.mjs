// Draws public/share.png (the picture under a shared link) and the icons from the site's own artwork.
//   node tools/pictures.mjs            with the dev server running (npm run dev); needs Playwright: npx playwright install webkit
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { webkit } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core');
const settings = JSON.parse(readFileSync('src/settings/settings.json')), who = settings.artist === 'matthew' ? 'matthew' : 'sam', name = settings['heardle-name'];
const browser = await webkit.launch(), base = process.env.BASE ?? 'http://localhost:5173/';
const page = async (width, height, body, script) => {
  const p = await browser.newPage({ viewport: { width, height } });
  await p.route('**/blank.html', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><link rel=stylesheet href="https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@600;800&display=block"><style>body{margin:0;overflow:hidden;font-family:"Libre Franklin";color:#fff7e4}</style>${body}` }));
  await p.goto(`${base}blank.html`);
  await p.evaluate(script, who);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(2500);
  return p;
};
const share = await page(1200, 630, `<div style="position:relative;z-index:2;padding:52px 64px;${who === 'sam' ? '' : 'color:#fffaf0;'}"><div style="font-size:92px;font-weight:800;line-height:1;letter-spacing:-.02em">${name}<br>Heardle</div><div style="margin-top:20px;font-size:34px;font-weight:600">Name the song from its first second.</div></div>`, async (who) => {
  await import('/src/world/stage.css');
  const { stageFor } = await import('/src/world/stage.js'), sky = stageFor(who);
  document.querySelectorAll('.g-snow, .g-feast, .g-lines, .g-birds').forEach((e) => e.remove());
  sky.look(500); sky.open(); sky.pose('delight'); sky.stand(who === 'sam' ? 660 : 640, 530, 150);
});
await share.screenshot({ path: 'public/share.png' });
// The icon: Sam's window in its seven colors, Matthew's balloon in front of the sun.
const icon = await page(512, 512, '<svg id="i" viewBox="0 0 100 100" width="512" height="512"></svg>', async (who) => {
  const i = document.getElementById('i');
  if (who === 'sam') {
    const { greatWindow } = await import('/src/world/castle.js');
    i.innerHTML = `<defs><radialGradient id="b" cy=".5"><stop offset="0" stop-color="#4a68a6"/><stop offset="1" stop-color="#0d1a33"/></radialGradient></defs><rect width="100" height="100" fill="url(#b)"/><g transform="translate(50 91) scale(1.44)">${greatWindow()}</g>`;
  } else {
    const { balloon } = await import('/src/world/clouds.js');
    i.innerHTML = `<defs><linearGradient id="b" x2="0" y2="1"><stop offset="0" stop-color="#1c5a66"/><stop offset=".55" stop-color="#7fae9d"/><stop offset="1" stop-color="#f6c79a"/></linearGradient></defs><rect width="100" height="100" fill="url(#b)"/><circle cx="50" cy="60" r="33" fill="#fff0cf"/>${balloon(50, 70, 1.25)}`;
  }
});
for (const [file, size] of [['icon-512', 512], ['icon-180', 180]]) {
  await icon.setViewportSize({ width: size, height: size });
  await icon.evaluate((s) => { const i = document.getElementById('i'); i.setAttribute('width', s); i.setAttribute('height', s); i.style.display = 'block'; }, size);
  await icon.screenshot({ path: `public/${file}.png` });
}
await browser.close();
