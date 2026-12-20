// Capture documentation screenshots from the built single-file game.
// Usage: node tools/screenshots.mjs
// Spawns its own static server on 127.0.0.1:4199 unless BASE_URL is set.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const PORT = 4199;
const base = process.env.BASE_URL || `http://127.0.0.1:${PORT}`;
let server = null;
if (!process.env.BASE_URL) {
  server = spawn(process.execPath, ['tools/debug-server.mjs', String(PORT)], { stdio: 'ignore' });
  await sleep(500);
}
mkdirSync('docs', { recursive: true });
const env = { ...process.env }; delete env.DISPLAY;
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'], env });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(base + '/index.html');
  await page.waitForFunction(() => !!window.__sw, null, { timeout: 30000 });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: 'docs/title.jpg', type: 'jpeg', quality: 86 });

  await page.locator('#startBtn').click();
  await page.waitForFunction(() => window.__sw.G.state === 'playing');
  await page.waitForTimeout(600);
  // dressed builder with the collie beside a finished cabin
  await page.evaluate(() => {
    const s = window.__sw;
    s.wearAll(); s.give('axe', 1);
    s.forceCabin({ footing: true, walls: 8, poles: 5, roof: true, hearth: true, bed: true, door: true, windows: true, lantern: true });
    s.G.dog.found = true; s.G.dog.state = 'follow';
    s.teleport(4.1, 9.3, 0);
    s.face(-0.44); s.Player.camPitch = -0.16; s.Player.camDist = 7.4;
  });
  await page.waitForTimeout(5200);
  await page.screenshot({ path: 'docs/cabin.jpg', type: 'jpeg', quality: 86 });

  // high snow country in full furs, looking back down the valley
  await page.evaluate(() => {
    const s = window.__sw;
    s.teleport(-2, -67, 0); s.Player.camYaw = 2.85; s.Player.camPitch = -0.10; s.Player.camDist = 8.4; s.Player.facing = 0.3;
  });
  await page.waitForTimeout(2600);
  await page.screenshot({ path: 'docs/snow.jpg', type: 'jpeg', quality: 86 });

  // the camp and the border collie
  await page.evaluate(() => {
    const s = window.__sw;
    s.G.dog.found = false; s.G.dog.state = 'wait';
    const cp = s.World.campDogPos; s.G.dog.x = cp.x; s.G.dog.z = cp.z; s.G.dog.sitT = 1;
    s.teleport(-20.8, 25.6, 0); s.Player.camYaw = -1.13; s.Player.camPitch = -0.2; s.Player.camDist = 5.6;
  });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: 'docs/camp.jpg', type: 'jpeg', quality: 86 });
  await page.close();

  // phone layout
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const m = await context.newPage();
  m.on('pageerror', e => errors.push(e.message));
  await m.goto(base + '/index.html');
  await m.waitForFunction(() => !!window.__sw, null, { timeout: 30000 });
  await m.waitForTimeout(1000);
  await m.screenshot({ path: 'docs/mobile-title.jpg', type: 'jpeg', quality: 86 });
  await m.locator('#startBtn').tap();
  await m.waitForFunction(() => window.__sw.G.state === 'playing');
  await m.evaluate(() => { const s = window.__sw; s.give('sticks', 3); s.teleport(0, 31, 0); s.refresh(); });
  await m.waitForTimeout(1200);
  await m.screenshot({ path: 'docs/mobile.jpg', type: 'jpeg', quality: 86 });
  await context.close();
  console.log('Saved docs/title.jpg, docs/cabin.jpg, docs/snow.jpg, docs/camp.jpg, docs/mobile.jpg');
  if (errors.length) { console.error('Page errors:', errors); process.exitCode = 1; }
} finally {
  await browser.close();
  if (server) server.kill();
}
