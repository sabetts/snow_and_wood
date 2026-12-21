import { test, expect } from '@playwright/test';
import { loadGame, expectClean, start, sw, snap, waitActionDone } from './helpers.js';

test.describe('Snow & Wood — desktop', () => {
  test('boots cleanly, shows the title, and starts into the world', async ({ page }) => {
    await loadGame(page);
    await expect(page.locator('#intro')).toBeVisible();
    await expect(page.locator('#intro h1')).toContainText('Snow');
    await expect(page.locator('#introControls')).toContainText('move');
    await expect(page.locator('#introControls')).toContainText('craft');
    await expect(page.locator('#hud')).toBeHidden();
    const s0 = await snap(page);
    expect(s0.state).toBe('intro');
    expect(s0.inv.sticks).toBe(0);
    expect(Object.values(s0.wear).every(v => v === false)).toBe(true);
    await start(page);
    await expect(page.locator('#intro')).toBeHidden();
    await expect(page.locator('#hud')).toBeVisible();
    const s1 = await snap(page);
    expect(s1.started).toBe(true);
    expect(s1.cabin.footing).toBe(false);
    expect(s1.treeCount || s1.staticTreeCount).toBeGreaterThan(150);
    expect(s1.treesStanding).toBeGreaterThan(20);
    // starts empty-handed: no phantom axe at boot, and carrying a log before owning an axe doesn't show one either
    const hands = await page.evaluate(() => {
      const s = window.__sw, calls = s.getPlayerCalls(0);
      const idle = { axe: calls.some(c => c.mesh === s.Rigs.player.armR), noAxe: calls.some(c => c.mesh === s.Rigs.player.armRNoAxe), distinct: s.Rigs.player.armRNoAxe !== s.Rigs.player.armR };
      s.G.carry = 'log'; const carryCalls = s.getPlayerCalls(0);
      const carrying = { axe: carryCalls.some(c => c.mesh === s.Rigs.player.armR), log: carryCalls.some(c => c.mesh === s.Rigs.carryLog) };
      s.G.carry = null; return { idle, carrying };
    });
    expect(hands.idle.distinct).toBe(true);
    expect(hands.idle.axe).toBe(false);
    expect(hands.idle.noAxe).toBe(true);
    expect(hands.carrying.axe).toBe(false);
    expect(hands.carrying.log).toBe(true);
    await expectClean(page);
  });

  test('WASD moves relative to the camera, mouse look orbits, space jumps', async ({ page }) => {
    await loadGame(page);
    await start(page);
    await page.waitForTimeout(400);
    const before = await snap(page);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(1500);
    await page.keyboard.up('KeyW');
    const afterW = await snap(page);
    expect(afterW.pos.z).toBeLessThan(before.pos.z - 0.35);
    // orbit with the mouse (first press captures pointer lock; drag is the fallback)
    const yaw0 = afterW.yaw;
    const box = await page.locator('#scene').boundingBox();
    await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.55 + 160, box.y + box.height * 0.5 + 20, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(250);
    const afterLook = await snap(page);
    expect(Math.abs(afterLook.yaw - yaw0)).toBeGreaterThan(0.25);
    // jump
    await page.keyboard.press('Space');
    await page.waitForFunction(() => !window.__sw.Player.grounded || window.__sw.Player.vel.y > 0.5, null, { timeout: 3000 });
    await expectClean(page);
  });

  test('gathers a stick, crafts and sets a snare, catches a hare, and collects pelt + meat', async ({ page }) => {
    await loadGame(page);
    await start(page);
    await sw(page, () => window.__sw.teleport(-2.8, 36.2, 0));
    await page.waitForFunction(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Pick up stick', null, { timeout: 5000 });
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__sw.G.inv.sticks === 1);
    await sw(page, () => { window.__sw.give('sticks', 2); window.__sw.refresh(); });
    await page.keyboard.press('KeyC');
    await expect(page.locator('#modal')).toBeVisible();
    await page.locator('[data-act="craft"][data-id="trap"]').click();
    await expect.poll(async () => (await snap(page)).inv.traps).toBe(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('#modal')).toBeHidden();
    // stand in the meadow by the western warren and face it
    await sw(page, () => {
      const s = window.__sw;
      s.teleport(-10.5, 28.5, 0);
      s.Player.facing = Math.atan2(-14 + 10.5, 33 - 28.5);
      s.Player.camYaw = 0.6;
    });
    await page.waitForFunction(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Set snare', null, { timeout: 5000 });
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__sw.snapshot().traps.length === 1, null, { timeout: 5000 });
    await sw(page, () => window.__sw.timeScale(3));
    await page.waitForFunction(() => window.__sw.snapshot().traps.some(t => t.state === 'caught'), null, { timeout: 40_000 });
    await sw(page, () => window.__sw.timeScale(1));
    await page.waitForFunction(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Collect hare', null, { timeout: 8000 });
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__sw.G.inv.pelts === 1);
    const s = await snap(page);
    expect(s.inv.meat).toBe(1);
    expect(s.inv.traps).toBe(1); // the snare is picked back up
    expect(s.stats.hares).toBe(1);
    expect(s.traps.length).toBe(0);
    await expect(page.locator('#chips')).toContainText('1');
    await expectClean(page);
  });

  test('finds the border collie at the old camp and it follows as a companion', async ({ page }) => {
    await loadGame(page);
    await start(page);
    await sw(page, () => window.__sw.teleport(-21.8, 25.8, -1.3));
    await page.waitForFunction(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Say hello', null, { timeout: 5000 });
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__sw.G.dog.found === true);
    await sw(page, () => window.__sw.teleport(0, 22, 0));
    await page.waitForFunction(() => {
      const s = window.__sw.snapshot();
      return s.dog.found && Math.hypot(s.dog.x - s.pos.x, s.dog.z - s.pos.z) < 6.5;
    }, null, { timeout: 25_000 });
    const s = await snap(page);
    expect(s.dog.found).toBe(true);
    await expectClean(page);
  });

  test('crafts an axe, fells a tree, carries one log, lays the footing, raises walls and roof', async ({ page }) => {
    await loadGame(page);
    await start(page);
    await sw(page, () => { const s = window.__sw; s.give('sharp', 1); s.give('sticks', 8); s.craft('axe'); s.teleport(-11, 17, 0); s.Player.facing = Math.PI; });
    await page.waitForFunction(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Chop tree', null, { timeout: 5000 });
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('KeyE');
      await page.waitForFunction((n) => window.__sw.World.trees[0].hits === n, i + 1, { timeout: 6000 });
      await waitActionDone(page);
    }
    await page.waitForFunction(() => window.__sw.World.items.some(i => i.type === 'log' && i.active), null, { timeout: 12000 });
    const log = await sw(page, () => { const it = window.__sw.World.items.find(i => i.type === 'log' && i.active); return { x: it.x, z: it.z }; });
    await sw(page, (p) => window.__sw.teleport(p.x - 0.9, p.z + 0.9, 0), log);
    await page.waitForFunction(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Take log', null, { timeout: 5000 });
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__sw.G.carry === 'log');
    expect((await snap(page)).treesStanding).toBe(30);
    // the carried log is actually drawn over the player's shoulder (and the axe is stowed)
    const carryVis = await page.evaluate(() => {
      const s = window.__sw, calls = s.getPlayerCalls(0);
      return { log: calls.some(c => c.mesh === s.Rigs.carryLog), axeMesh: calls.some(c => c.mesh === s.Rigs.player.armR) };
    });
    expect(carryVis.log).toBe(true);
    expect(carryVis.axeMesh).toBe(false);
    // footing
    await sw(page, () => { const s = window.__sw; s.give('stones', 5); s.teleport(0, 6.5, 0); });
    await page.waitForFunction(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Lay stone footing', null, { timeout: 5000 });
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__sw.World.cabin.footing === true);
    expect((await snap(page)).inv.stones).toBe(0);
    // first wall log via real prompt
    await page.waitForFunction(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Place log on wall', null, { timeout: 5000 });
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__sw.World.cabin.walls === 1);
    expect((await snap(page)).carry).toBe(null);
    // remaining logs / poles through the same placement logic (inventory staging shortcut)
    for (let i = 0; i < 7; i++) await sw(page, () => { const s = window.__sw; s.G.carry = 'log'; s.Player.pos.x = 0; s.Player.pos.z = 6.5; s.interact(); });
    await page.waitForFunction(() => window.__sw.World.cabin.walls === 8);
    for (let i = 0; i < 5; i++) await sw(page, () => { const s = window.__sw; s.G.carry = 'pole'; s.Player.pos.x = 0; s.Player.pos.z = 6.5; s.interact(); });
    await page.waitForFunction(() => window.__sw.World.cabin.roof === true);
    const s = await snap(page);
    expect(s.cabin.walls).toBe(8);
    expect(s.cabin.poles).toBe(5);
    // indoors, an extreme overhead camera is clamped and kept below the roof
    await sw(page, () => { const s = window.__sw; s.teleport(0.3, 0.2, 0); s.Player.pos.y = 3.94; s.Player.camPitch = -0.95; });
    await page.waitForTimeout(900);
    const cam = await sw(page, () => { const s = window.__sw; return { y: s.Player.camPos.y, pitch: s.Player.camPitch, roofUnder: s.SITE.floorY + s.SITE.wallTop + s.SITE.ridgeH - 0.3 }; });
    expect(cam.pitch).toBeGreaterThanOrEqual(-0.37);
    expect(cam.y).toBeLessThan(cam.roofUnder);
    await expectClean(page);
  });

  test('the high snow country is lethal without furs, safe in them, and yields quartz + ironstone', async ({ page }) => {
    test.setTimeout(150_000);
    await loadGame(page);
    await start(page);
    // naked in the snow: cold drains fast, then health, then respawn
    await sw(page, () => { const s = window.__sw; s.teleport(0, -68, 0); s.G.warmth = 100; s.G.health = 100; });
    await page.waitForFunction(() => window.__sw.G.coldZone && window.__sw.G.warmth < 90, null, { timeout: 10_000 });
    await page.waitForFunction(() => window.__sw.snapshot().stats.deaths === 1, null, { timeout: 60_000 });
    await page.waitForFunction(() => { const s = window.__sw.snapshot(); return !s.dead && s.pos.z > 30 && s.health > 90; }, null, { timeout: 60_000 });
    const back = await snap(page);
    expect(back.pos.z).toBeGreaterThan(30);
    expect(back.warmth).toBeGreaterThan(90);
    // axe or not, snow nodes cannot be worked while underdressed
    await sw(page, () => { const s = window.__sw; s.give('axe', 1); const it = s.World.items.find(i => i.type === 'quartz' && i.active); s.teleport(it.x - 1.2, it.z + 1.0, 0); s.Player.facing = Math.atan2(it.x - s.Player.pos.x, it.z - s.Player.pos.z); s.G.health = 100; s.G.warmth = 100; });
    await page.waitForFunction(() => window.__sw.Player.prompt && window.__sw.Player.prompt.icon === 'quartz', null, { timeout: 5000 });
    const gated = await sw(page, () => { const p = window.__sw.prompt(); const before = window.__sw.G.inv.quartz; window.__sw.interact(); window.__sw.interact(); return { enabled: p.enabled, sub: p.sub, gained: window.__sw.G.inv.quartz - before }; });
    expect(gated.enabled).toBe(false);
    expect(gated.sub).toContain('furs');
    expect(gated.gained).toBe(0);
    // dressed: warm and safe in the same place
    await sw(page, () => { const s = window.__sw; s.wearAll(); s.teleport(0, -68, 0); s.G.warmth = 100; s.G.health = 100; });
    await page.waitForTimeout(3200);
    const warm = await snap(page);
    expect(warm.coldZone).toBe(true);
    expect(warm.dead).toBe(false);
    expect(warm.warmth).toBeGreaterThan(95);
    // cooked meat warms you even at full health
    const warmed = await sw(page, () => { const s = window.__sw; s.G.health = 100; s.G.warmth = 40; s.give('cooked', 1); const ok = s.eat('cooked'); return { ok, warmth: s.G.warmth, health: s.G.health, left: s.G.inv.cooked }; });
    expect(warmed.ok).toBe(true);
    expect(warmed.warmth).toBe(100);
    expect(warmed.left).toBe(0);
    await sw(page, () => { const s = window.__sw; s.G.health = 100; s.G.warmth = 100; });
    // mine quartz and ironstone with the axe
    for (const type of ['quartz', 'iron']) {
      const n = await sw(page, (t) => { const it = window.__sw.World.items.find(i => i.type === t && i.active); return { x: it.x, z: it.z }; }, type);
      await sw(page, (p) => {
        const s = window.__sw; s.teleport(p.x - 1.2, p.z + 1.0, 0);
        s.Player.facing = Math.atan2(p.x - s.Player.pos.x, p.z - s.Player.pos.z); s.Player.camYaw = 0.6;
      }, n);
      await page.waitForFunction((t) => window.__sw.Player.prompt && window.__sw.Player.prompt.label.startsWith('Break') && window.__sw.Player.prompt.icon === t, type, { timeout: 5000 });
      await waitActionDone(page); // let any previous swing finish before the first hit
      await page.keyboard.press('KeyE');
      await waitActionDone(page);
      await page.keyboard.press('KeyE');
      await page.waitForFunction((cnt) => window.__sw.G.inv[cnt] >= 2, type === 'quartz' ? 'quartz' : 'ironstone', { timeout: 6000 });
    }
    const s = await snap(page);
    expect(s.inv.quartz).toBeGreaterThanOrEqual(2);
    expect(s.inv.ironstone).toBeGreaterThanOrEqual(2);
    await expectClean(page);
  });

  test('the bear chases and mauls when approached too closely', async ({ page }) => {
    await loadGame(page);
    await start(page);
    await sw(page, () => {
      const s = window.__sw; const b = s.G.bear;
      s.teleport(b.x + 5.2, b.z + 2.2, 0); s.face(2.2);
    });
    await page.waitForFunction(() => window.__sw.G.bear.state === 'chase', null, { timeout: 15_000 });
    await page.waitForFunction(() => window.__sw.G.health < 100, null, { timeout: 45_000 });
    const s = await snap(page);
    expect(s.health).toBeLessThanOrEqual(75);
    expect(['chase', 'return']).toContain(s.bear.state);
    await expectClean(page);
  });

  test('bear chase is frame-rate independent, catches a walker, and detours around the cabin', async ({ page }) => {
    await loadGame(page);
    await start(page);
    const res = await page.evaluate(() => {
      const s = window.__sw, G = s.G, P = s.Player;
      // freeze the normal simulation and step the bear deterministically
      G.modal = 'test';
      for (const c of s.World.colliders) c.r = 0; // open arena isolates bear chase kinematics
      const resetChase = (px, pz, bx, bz) => {
        G.health = 100000; G.dead = false; G.invuln = 0;
        P.pos.x = px; P.pos.z = pz; P.vel.x = P.vel.y = P.vel.z = 0;
        const b = G.bear; s.resetBear(false);
        b.x = bx; b.z = bz; b.y = s.H(bx, bz); b.state = 'chase'; b.chaseT = 0; b.attackCD = 0; b.coolT = 0;
        b.stallT = 0; b.blockedT = 0; b.detourT = 0; b.detour = null; b.speed = 0; b.lastDistP = 1e9;
      };
      const out = {};
      // 1) 144 Hz display, stationary player in the open: must keep chasing and land at least two bites
      resetChase(0, 40, -8, 40);
      for (let i = 0; i < Math.round(4.2 * 144); i++) { G.invuln = 0; s.updateBear(1 / 144); }
      out.hf = { hits: (100000 - G.health) / 30, state: G.bear.state };
      // 2) 60 Hz, player walks straight away at 4.45 m/s: the 5.15 m/s bear must catch them instead of giving up
      resetChase(0, 40, -8, 40);
      let caughtAt = -1;
      for (let i = 0; i < Math.round(16 * 60); i++) {
        P.pos.x += 4.45 / 60; G.invuln = 0; s.updateBear(1 / 60);
        if (caughtAt < 0 && G.health < 100000) caughtAt = i / 60;
      }
      out.walk = { caughtAt: +caughtAt.toFixed(2), hits: (100000 - G.health) / 30 };
      // 3) finished shell, player pinned directly behind the cabin, bear at the front: detour around and land a bite
      s.forceCabin({ footing: true, walls: 8, poles: 5, roof: true, door: true });
      resetChase(0, -3.55, 0, 5.2);
      let inside = false;
      for (let i = 0; i < Math.round(9 * 60); i++) {
        G.invuln = 0; s.updateBear(1 / 60);
        const b = G.bear;
        if (Math.abs(b.x) < s.SITE.hw + 0.5 && Math.abs(b.z) < s.SITE.hd + 0.5) inside = true;
      }
      out.detour = { hits: (100000 - G.health) / 30, inside };
      G.health = 100; G.modal = null;
      return out;
    });
    expect(res.hf.hits).toBeGreaterThanOrEqual(2);
    expect(res.hf.state).toBe('chase');
    expect(res.walk.caughtAt).toBeGreaterThan(0);
    expect(res.walk.caughtAt).toBeLessThan(15.5);
    expect(res.detour.hits).toBeGreaterThanOrEqual(1);
    expect(res.detour.inside).toBe(false);
    await expectClean(page);
  });

  test('mesh normals stay outward under rotation and non-uniform scale (boxes, roof, squashed ellipsoid)', async ({ page }) => {
    await loadGame(page);
    const res = await page.evaluate(() => {
      const chkFlat = (build) => {
        const mb = new MeshBuilder(); build(mb);
        let bad = 0, total = 0;
        for (let t = 0; t < mb.I.length; t += 3) {
          const ids = [mb.I[t], mb.I[t + 1], mb.I[t + 2]];
          const P = ids.map(i => [mb.P[i * 3], mb.P[i * 3 + 1], mb.P[i * 3 + 2]]);
          const N = ids.map(i => [mb.N[i * 3], mb.N[i * 3 + 1], mb.N[i * 3 + 2]]);
          const e1 = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]];
          const e2 = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]];
          const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
          const gl = Math.hypot(g[0], g[1], g[2]); if (gl < 1e-9) continue;
          for (let k = 0; k < 3; k++) {
            const nl = Math.hypot(N[k][0], N[k][1], N[k][2]);
            const d = (g[0] * N[k][0] + g[1] * N[k][1] + g[2] * N[k][2]) / (gl * nl);
            if (d < 0.999) bad++;
            total++;
          }
        }
        return { bad, total };
      };
      // analytic check: normals on a rotated, non-uniformly scaled sphere must be R * S^-1 * u
      const cy = Math.cos(0.7), sy = Math.sin(0.7), cx = Math.cos(0.35), sx = Math.sin(0.35), S = [0.5, 0.8, 0.2];
      const rot = (v) => { const y1 = v[1] * cx - v[2] * sx, z1 = v[1] * sx + v[2] * cx; return [v[0] * cy + z1 * sy, y1, -v[0] * sy + z1 * cy]; };
      const invR = (v) => { const x1 = v[0] * cy - v[2] * sy, z1 = v[0] * sy + v[2] * cy; return [x1, v[1] * cx + z1 * sx, -v[1] * sx + z1 * cx]; };
      const ell = (() => {
        const mb = new MeshBuilder(); mb.push(m4mul(m4rotY(0.7), m4rotX(0.35))); mb.sphere(0, 0, 0, S[0], S[1], S[2], 9, 6, TILE.FUR, [1, 1, 1]); mb.pop();
        let bad = 0, total = 0;
        for (let i = 0; i < mb.n; i++) {
          const q = invR([mb.P[i * 3], mb.P[i * 3 + 1], mb.P[i * 3 + 2]]);
          const e = rot([q[0] / (S[0] * S[0]), q[1] / (S[1] * S[1]), q[2] / (S[2] * S[2])]);
          const l = Math.hypot(e[0], e[1], e[2]) || 1;
          const d = (e[0] * mb.N[i * 3] + e[1] * mb.N[i * 3 + 1] + e[2] * mb.N[i * 3 + 2]) / l;
          if (d < 0.999) bad++;
          total++;
        }
        return { bad, total };
      })();
      return {
        boxRotY: chkFlat(mb => { mb.push(m4rotY(0.7)); mb.box(0, 0, 0, 0.4, 0.6, 0.2, TILE.WOOD, [1, 1, 1]); mb.pop(); }),
        boxRotXZ: chkFlat(mb => mb.box(0, 0, 0, 0.4, 0.6, 0.2, TILE.WOOD, [1, 1, 1], { rotX: 0.5, rotZ: 0.3 })),
        gable: chkFlat(mb => mb.gable(0, 0, 0, 4, 5, 1.5, 0.4, TILE.WOOD, [1, 1, 1])),
        ellipsoid: ell
      };
    });
    for (const k of Object.keys(res)) { expect(res[k].total, k).toBeGreaterThan(20); expect(res[k].bad, k).toBe(0); }
    await expectClean(page);
  });

  test('trees never yank the camera in, and the hero fades smoothly instead of popping when the camera is squeezed', async ({ page }) => {
    await loadGame(page);
    await start(page);
    await page.evaluate(() => { const s = window.__sw; s.freezeBear(true); s.teleport(-9, 37.4, 0); s.Player.camYaw = 0; s.Player.camPitch = -0.14; s.Player.camDist = 5.6; });
    const camDist = () => page.evaluate(() => { const P = window.__sw.Player; return Math.hypot(P.camPos.x - P.pos.x, P.camPos.y - (P.pos.y + 1.35), P.camPos.z - P.pos.z); });
    await page.waitForFunction(() => { const s = window.__sw, P = s.Player; return Math.hypot(P.camPos.x - P.pos.x, P.camPos.y - (P.pos.y + 1.35), P.camPos.z - P.pos.z) > 5.3; }, null, { timeout: 8000 });
    // the oak at (-9, 39) sits directly between camera and hero; walking across it must not collapse the orbit distance
    await page.keyboard.down('KeyD');
    let minD = 99;
    for (let i = 0; i < 8; i++) { await page.waitForTimeout(250); minD = Math.min(minD, await camDist()); }
    await page.keyboard.up('KeyD');
    expect(minD).toBeGreaterThan(4.6);
    // rig fade: full at distance, partial when squeezed, gone when the camera is inside the body
    const fades = await page.evaluate(() => {
      const s = window.__sw, P = s.Player;
      const at = (d) => {
        P.camPos.x = P.pos.x; P.camPos.y = P.pos.y + 1.35 + d; P.camPos.z = P.pos.z;
        const calls = s.getPlayerCalls(s.G.time);
        return { n: calls.length, fade: calls.length ? (calls[0].fade === undefined ? 1 : calls[0].fade) : 0, cast: calls.some(c => c.cast) };
      };
      return { far: at(3), mid: at(1.5), near: at(0.7) };
    });
    expect(fades.far.fade).toBe(1);
    expect(fades.mid.n).toBeGreaterThan(0);
    expect(fades.mid.fade).toBeGreaterThan(0.15);
    expect(fades.mid.fade).toBeLessThan(0.85);
    expect(fades.mid.cast).toBe(false);
    expect(fades.near.n).toBe(0);
    await expectClean(page);
  });

  test('builds all five cabin fittings and reaches the ending, then keeps wandering', async ({ page }) => {
    await loadGame(page);
    await start(page);
    await sw(page, () => {
      const s = window.__sw;
      s.give('sticks', 20); s.give('stones', 10); s.give('pelts', 4); s.give('ironstone', 3); s.give('quartz', 5);
      s.forceCabin({ footing: true, walls: 8, poles: 5, roof: true });
      s.teleport(0, 6.4, 0); s.G.health = 90; s.give('berries', 2);
    });
    await page.waitForFunction(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Cabin fittings', null, { timeout: 6000 });
    await page.keyboard.press('KeyE');
    await expect(page.locator('#modal')).toBeVisible();
    // opened from the cabin site: focus lands on a visible Build button, never on the hidden Eat button at the top
    await expect.poll(async () => page.evaluate(() => { const a = document.activeElement; return a ? a.getAttribute('data-act') + ':' + a.getAttribute('data-id') : ''; })).toBe('build:hearth');
    // recipe cost chips use real item icons (not the leaf fallback)
    await expect(page.locator('#craftScroll .cost-chip .ico-leaf')).toHaveCount(0);
    await expect(page.locator('#craftScroll .cost-chip .ico-stone').first()).toBeVisible();
    for (const id of ['hearth', 'bed', 'door', 'windows', 'lantern']) {
      const btn = page.locator(`[data-act="build"][data-id="${id}"]`);
      await expect(btn).toBeEnabled();
      await btn.click();
      await expect.poll(async () => (await snap(page)).cabin[id]).toBe(true);
    }
    await page.waitForFunction(() => window.__sw.G.modal === 'ending' || window.__sw.G.ended, null, { timeout: 20_000 });
    await expect(page.locator('#ending')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#endStats')).toContainText('trees felled');
    await page.locator('#endBtn').click();
    await expect(page.locator('#ending')).toBeHidden();
    const s = await snap(page);
    expect(s.modal).toBe(null);
    expect(s.ended).toBe(true);
    expect(s.state).toBe('playing');
    for (const k of ['hearth', 'bed', 'door', 'windows', 'lantern']) expect(s.cabin[k]).toBe(true);
    await expectClean(page);
  });
});
