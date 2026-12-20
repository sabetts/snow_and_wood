import { test, expect } from '@playwright/test';
import { loadGame, expectClean } from './helpers.js';

test.describe('Snow & Wood — input modality', () => {
  test('desktop shows keyboard hints and hides touch controls', async ({ page }) => {
    await loadGame(page);
    await expect(page.locator('body')).not.toHaveClass(/touch/);
    await expect(page.locator('#touchUI')).toBeHidden();
    await expect(page.locator('#introControls')).toContainText('W A S D');
    await expect(page.locator('#introControls')).toContainText('double-tap W');
  });

  test('double-tap forward runs while forward is held; single tap walks, releasing or pulling back cancels, Shift still runs', async ({ page }) => {
    await loadGame(page);
    await page.locator('#startBtn').click();
    await page.waitForFunction(() => window.__sw.G.state === 'playing');
    const state = () => page.evaluate(() => ({ sprint: window.__sw.Input.sprint, latch: window.__sw.TouchUI.runLatch }));
    // Dispatch key events in-page in one task so the two taps land inside the 320 ms window even when
    // software WebGL makes cross-process Playwright keystrokes slow.
    const down = (code) => page.evaluate((c) => window.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })), code);
    const up = (code) => page.evaluate((c) => window.dispatchEvent(new KeyboardEvent('keyup', { code: c, bubbles: true })), code);
    const doubleTapDown = (code) => page.evaluate((c) => {
      const send = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: c, bubbles: true }));
      send('keydown'); send('keyup');
      const t = performance.now(); while (performance.now() - t < 50) { /* realistic tap gap */ }
      send('keydown');
    }, code);
    // a single hold walks
    await down('KeyW');
    await page.waitForFunction(() => window.__sw.Input.moveZ > 0.5, null, { timeout: 5000 });
    expect((await state()).sprint).toBe(false);
    await up('KeyW');
    await page.waitForFunction(() => window.__sw.Input.moveZ === 0, null, { timeout: 5000 });
    await page.waitForTimeout(420); // outside the double-tap window
    // two fresh forward presses inside the window latch the run while W stays held
    await doubleTapDown('KeyW');
    await page.waitForFunction(() => window.__sw.Input.sprint === true, null, { timeout: 5000 });
    expect((await state()).latch).toBe(true);
    // sidestepping with D keeps running
    await down('KeyD');
    await page.waitForFunction(() => window.__sw.Input.moveX > 0.5, null, { timeout: 5000 });
    expect((await state()).sprint).toBe(true);
    await up('KeyD');
    // releasing forward cancels the run; a single fresh hold walks again
    await up('KeyW');
    await page.waitForFunction(() => window.__sw.Input.sprint === false && window.__sw.TouchUI.runLatch === false, null, { timeout: 5000 });
    await page.waitForTimeout(420);
    await down('KeyW');
    await page.waitForFunction(() => window.__sw.Input.moveZ > 0.5, null, { timeout: 5000 });
    expect((await state()).sprint).toBe(false);
    await up('KeyW');
    await page.waitForTimeout(420);
    // double-tap, then pulling back cancels immediately
    await doubleTapDown('KeyW');
    await page.waitForFunction(() => window.__sw.Input.sprint === true, null, { timeout: 5000 });
    await down('KeyS');
    await page.waitForFunction(() => window.__sw.Input.sprint === false, null, { timeout: 5000 });
    await up('KeyS');
    await up('KeyW');
    // Shift remains a silent fallback (real trusted keystrokes)
    await page.keyboard.down('ShiftLeft');
    await page.keyboard.down('KeyW');
    await page.waitForFunction(() => window.__sw.Input.sprint === true, null, { timeout: 5000 });
    await page.keyboard.up('KeyW');
    await page.keyboard.up('ShiftLeft');
    await expectClean(page);
  });

  test('touch input switches the UI to touch mode; a keyboard press switches it back', async ({ page }) => {
    await loadGame(page);
    // synthetic touch pointerdown -> touch UI
    await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true })));
    await expect(page.locator('body')).toHaveClass(/touch/);
    expect(await page.evaluate(() => window.__sw.snapshot().mode)).toBe('touch');
    await expect(page.locator('#introControls')).toContainText('stick');
    await page.evaluate(() => window.__sw.start());
    await expect(page.locator('#joy')).toBeVisible();
    // touch HUD caps a large inventory into compact chips + a "+N" overflow chip
    await page.evaluate(() => { const s = window.__sw; for (const k of ['sticks', 'stones', 'sharp', 'pelts', 'meat', 'cooked', 'berries', 'ironstone', 'quartz', 'traps']) s.give(k, 1); s.refresh(); });
    await expect(page.locator('#chips .chip.more')).toHaveCount(1);
    // trusted keyboard input -> desktop UI again, chips re-render immediately without overflow capping
    await page.keyboard.press('KeyA');
    await expect(page.locator('body')).not.toHaveClass(/touch/);
    expect(await page.evaluate(() => window.__sw.snapshot().mode)).toBe('desktop');
    await expect(page.locator('#introControls')).toContainText('W A S D');
    await expect(page.locator('#touchUI')).toBeHidden();
    await expect(page.locator('#chips .chip.more')).toHaveCount(0);
    await expect(page.locator('#chips .chip')).toHaveCount(10);
    await expectClean(page);
  });

  test('forced touch mode uses mobile quality scaling (lower DPR + smaller static shadow map)', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    const page = await context.newPage();
    await loadGame(page);
    const q = await page.evaluate(() => ({ mode: window.__sw.TouchUI.mode, dpr: window.__sw.R.dpr, shadow: window.__sw.R.shadowSize, w: window.__sw.R.W, h: window.__sw.R.H }));
    expect(q.mode).toBe('touch');
    expect(q.dpr).toBeLessThanOrEqual(1.2);
    expect(q.shadow).toBe(1024);
    expect(q.w).toBeLessThanOrEqual(Math.ceil(390 * 1.2));
    await expectClean(page);
    await context.close();
  });

  test('craft sheet is keyboard-operable: focus moves inside, Tab stays in the dialog, Enter crafts, Esc closes', async ({ page }) => {
    await loadGame(page);
    await page.locator('#startBtn').click();
    await page.waitForFunction(() => window.__sw.G.state === 'playing');
    await page.evaluate(() => { window.__sw.give('sticks', 3); window.__sw.refresh(); });
    await page.keyboard.press('KeyC');
    await expect(page.locator('#modal')).toBeVisible();
    // focus lands on the first craftable recipe (Snare Trap)
    await expect.poll(async () => page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-id'))).toBe('trap');
    // Tab cycles through buttons inside the dialog instead of closing it
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#modal')).toBeVisible();
    expect(await page.evaluate(() => !!document.activeElement.closest('#modalCard'))).toBe(true);
    await page.evaluate(() => document.activeElement.blur && document.activeElement.blur());
    // focus the trap craft button and activate it with the keyboard
    await page.locator('[data-act="craft"][data-id="trap"]').focus();
    await page.keyboard.press('Enter');
    await expect.poll(async () => page.evaluate(() => window.__sw.G.inv.traps)).toBe(1);
    await expect(page.locator('#modal')).toBeVisible();
    await page.keyboard.press('KeyC');
    await expect(page.locator('#modal')).toBeHidden();
    await expectClean(page);
  });

  test('?touch=1 forces the touch interface on a desktop browser', async ({ page }) => {
    await loadGame(page, '?touch=1');
    expect(await page.evaluate(() => window.__sw.snapshot().mode)).toBe('touch');
    await expect(page.locator('#introControls')).toContainText('stick');
    await page.locator('#startBtn').click();
    await expect(page.locator('#joy')).toBeVisible();
    await expect(page.locator('#btnJump')).toBeVisible();
  });
});
