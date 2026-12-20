// Quick scripted debug playthrough against the built index.html.
// Usage: node tools/playtest.mjs [--mobile] [--headed]
// Spawns its own static server on 127.0.0.1:4198 unless BASE_URL is set.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const PORT = 4198;
const base = process.env.BASE_URL || `http://127.0.0.1:${PORT}`;
const mobile = process.argv.includes('--mobile');
const headed = process.argv.includes('--headed');
let server = null;
if (!process.env.BASE_URL) {
  server = spawn(process.execPath, ['tools/debug-server.mjs', String(PORT)], { stdio: 'ignore' });
  await sleep(500);
}
const env = { ...process.env }; if (!headed) delete env.DISPLAY;
const browser = await chromium.launch({ headless: !headed, args: ['--enable-unsafe-swiftshader'], env });
const context = await browser.newContext(mobile
  ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }
  : { viewport: { width: 1280, height: 760 } });
const page = await context.newPage();
const pageErrors = [];
page.on('pageerror', e => pageErrors.push(e.message));
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const waitFor = (fn, arg, timeout = 20000) => page.waitForFunction(fn, arg, { timeout });
const snap = () => page.evaluate(() => window.__sw.snapshot());
const run = (fn, arg) => page.evaluate(fn, arg);

try {
  await page.goto(base + '/index.html?debug=1');
  await waitFor(() => !!window.__sw, null, 30000);
  await page.waitForTimeout(700);
  check('boot', (await page.locator('#fatal').textContent()).trim() === '');
  if (mobile) { await page.locator('#startBtn').tap(); } else { await page.locator('#startBtn').click(); }
  await waitFor(() => window.__sw.G.state === 'playing');
  check('started', true, `mode=${(await snap()).mode}`);

  // 1. first pickup
  await run(() => window.__sw.teleport(-2.8, 36.2, 0));
  await waitFor(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Pick up stick', null, 8000);
  await run(() => window.__sw.interact());
  check('pick up starter stick', (await snap()).inv.sticks === 1);

  // 2. trap cycle
  await run(() => { const s = window.__sw; s.give('sticks', 6); s.craft('trap'); s.teleport(-10.5, 28.5, 0); s.Player.facing = Math.atan2(-3.5, 4.5); s.Player.camYaw = 0.6; });
  await waitFor(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Set snare', null, 8000);
  await run(() => window.__sw.interact());
  await run(() => window.__sw.timeScale(3));
  await waitFor(() => window.__sw.snapshot().traps.some(t => t.state === 'caught'), null, 40000);
  await run(() => window.__sw.timeScale(1));
  await waitFor(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Collect hare', null, 8000);
  await run(() => window.__sw.interact());
  let s = await snap();
  check('snare catches hare -> pelts + meat', s.inv.pelts >= 1 && s.inv.meat >= 1 && s.inv.traps >= 1);

  // 3. furs + axe
  await run(() => { const s = window.__sw; s.give('pelts', 6); s.wearAll(); s.give('sharp', 1); s.give('sticks', 20); s.craft('axe'); });
  s = await snap();
  check('axe + full furs', s.inv.axe === 1 && Object.values(s.wear).every(Boolean));

  // 4. dog
  await run(() => window.__sw.teleport(-21.8, 25.8, -1.3));
  await waitFor(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Say hello', null, 8000);
  await run(() => window.__sw.interact());
  await run(() => window.__sw.teleport(0, 24, 0));
  await waitFor(() => { const s = window.__sw.snapshot(); return s.dog.found && Math.hypot(s.dog.x - s.pos.x, s.dog.z - s.pos.z) < 6.5; }, null, 25000);
  check('border collie joins and follows', true);

  // 5. chop a tree, take log, footing, walls, poles
  await run(() => { const s = window.__sw; s.teleport(-11, 17, 0); s.Player.facing = Math.PI; });
  await waitFor(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Chop tree', null, 8000);
  for (let i = 0; i < 4; i++) {
    await run(() => window.__sw.interact());
    await waitFor((n) => window.__sw.World.trees[0].hits === n, i + 1, 8000);
    await waitFor(() => window.__sw.Player.actionT <= 0.001, null, 8000);
  }
  await waitFor(() => window.__sw.World.items.some(i => i.type === 'log' && i.active), null, 15000);
  const log = await run(() => { const it = window.__sw.World.items.find(i => i.type === 'log' && i.active); return { x: it.x, z: it.z }; });
  await run((p) => window.__sw.teleport(p.x - 0.9, p.z + 0.9, 0), log);
  await waitFor(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Take log', null, 8000);
  await run(() => window.__sw.interact());
  await run(() => { const s = window.__sw; s.give('stones', 5); s.teleport(0, 6.5, 0); });
  await waitFor(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Lay stone footing', null, 8000);
  await run(() => window.__sw.interact());
  await waitFor(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Place log on wall', null, 8000);
  await run(() => window.__sw.interact());
  for (let i = 0; i < 7; i++) await run(() => { const s = window.__sw; s.G.carry = 'log'; s.Player.pos.x = 0; s.Player.pos.z = 6.5; s.interact(); });
  for (let i = 0; i < 5; i++) await run(() => { const s = window.__sw; s.G.carry = 'pole'; s.Player.pos.x = 0; s.Player.pos.z = 6.5; s.interact(); });
  s = await snap();
  check('footing, 8-log walls, 5-pole roof', s.cabin.footing && s.cabin.walls === 8 && s.cabin.poles === 5 && s.cabin.roof);

  // 6. five cabin fittings -> ending
  await run(() => { const s = window.__sw; s.give('sticks', 20); s.give('stones', 10); s.give('pelts', 4); s.give('ironstone', 3); s.give('quartz', 5); s.openCraft({ cabin: true }); });
  for (const id of ['hearth', 'bed', 'door', 'windows', 'lantern']) {
    const b = page.locator(`[data-act="build"][data-id="${id}"]`);
    if (await b.isEnabled()) { if (mobile) await b.tap(); else await b.click(); }
    await waitFor((k) => !!window.__sw.World.cabin[k], id, 8000);
  }
  await waitFor(() => window.__sw.G.modal === 'ending' || window.__sw.G.ended, null, 25000);
  check('all five fittings built -> ending', await page.locator('#ending').isVisible());
  await page.locator('#endBtn').click();
  await waitFor(() => window.__sw.G.modal === null);

  // 7. snow gating + mining
  await run(() => { const s = window.__sw; s.setWear({ boots: false, pants: false, shirt: false, hat: false, gloves: false }); s.teleport(0, -68, 0); s.G.warmth = 100; s.G.health = 100; });
  await waitFor(() => window.__sw.G.warmth < 85, null, 10000);
  const cold = await snap();
  check('snow bites without furs', cold.coldZone && cold.warmth < 85);
  await run(() => { const s = window.__sw; s.wearAll(); s.teleport(0, -67, 0); s.G.warmth = 100; s.G.health = 100; });
  await page.waitForTimeout(2500);
  s = await snap();
  check('furs protect in the snow', !s.dead && s.warmth > 95);
  const node = await run(() => { const it = window.__sw.World.items.find(i => i.type === 'quartz' && i.active); return { x: it.x, z: it.z }; });
  await run((p) => { const s = window.__sw; s.teleport(p.x - 1.2, p.z + 1.0, 0); s.Player.facing = Math.atan2(p.x - s.Player.pos.x, p.z - s.Player.pos.z); s.Player.camYaw = 0.6; }, node);
  await waitFor(() => window.__sw.Player.prompt && window.__sw.Player.prompt.icon === 'quartz', null, 8000);
  const q0 = s.inv.quartz;
  await run(() => window.__sw.interact());
  await waitFor(() => window.__sw.Player.actionT <= 0.001, null, 8000);
  await run(() => window.__sw.interact());
  await page.waitForTimeout(300);
  s = await snap();
  check('mine quartz with the axe', s.inv.quartz >= q0 + 2);

  check('no uncaught page errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
} catch (err) {
  check('playtest completed', false, err.message.split('\n')[0]);
  await page.screenshot({ path: 'test-results/playtest-failure.png' }).catch(() => { });
} finally {
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed${failed ? ' — FAILED' : ''}`);
  await browser.close();
  if (server) server.kill();
  process.exitCode = failed ? 1 : 0;
}
