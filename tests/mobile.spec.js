import { test, expect } from '@playwright/test';
import { loadGame, expectClean, sw, snap, openTouch } from './helpers.js';

async function mobilePage(browser, query = '') {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await loadGame(page, query);
  return { context, page };
}
async function tapStart(page) {
  await page.locator('#startBtn').tap();
  await page.waitForFunction(() => window.__sw.G.state === 'playing');
}

test.describe('Snow & Wood — mobile touch', () => {
  test('touch layout: intro legend, joystick, jump, craft sheet and safe layout', async ({ browser }) => {
    const { context, page } = await mobilePage(browser);
    const s0 = await snap(page);
    expect(s0.mode).toBe('touch');
    expect(await page.evaluate(() => document.body.classList.contains('touch'))).toBe(true);
    await expect(page.locator('#introControls')).toContainText('stick');
    await expect(page.locator('#introControls')).toContainText('drag');
    // no horizontal overflow on a phone screen
    const overflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
    expect(overflow.sw).toBeLessThanOrEqual(overflow.w + 1);
    await tapStart(page);
    await expect(page.locator('#intro')).toBeHidden();
    await expect(page.locator('#hud')).toBeVisible();
    await expect(page.locator('#joy')).toBeVisible();
    await expect(page.locator('#btnJump')).toBeVisible();
    // nothing to interact with yet -> contextual action button stays tucked away
    await expect(page.locator('#btnAct')).toBeHidden();
    // craft sheet fits on screen and scrolls
    await page.locator('#btnCraft').tap();
    await expect(page.locator('#modal')).toBeVisible();
    const card = await page.locator('#modalCard').boundingBox();
    expect(card.x).toBeGreaterThanOrEqual(0);
    expect(card.y).toBeGreaterThanOrEqual(0);
    expect(card.x + card.width).toBeLessThanOrEqual(391);
    expect(card.y + card.height).toBeLessThanOrEqual(845);
    await page.locator('#modalClose').tap();
    await expect(page.locator('#modal')).toBeHidden();
    await expectClean(page);
    await context.close();
  });

  test('hybrid pointer: a mouse click on an open craft sheet switches to desktop mode without swallowing the click', async ({ browser }) => {
    const { context, page } = await mobilePage(browser);
    await tapStart(page);
    await sw(page, () => { const s = window.__sw; s.give('pelts', 1); s.refresh(); });
    await page.locator('#btnCraft').tap();
    await expect(page.locator('#modal')).toBeVisible();
    const boots = page.locator('[data-act="craft"][data-id="boots"]');
    await expect(boots).toBeEnabled();
    await boots.scrollIntoViewIfNeeded();
    await boots.click(); // real mouse pointerdown switches touch -> desktop mid-click
    await expect.poll(async () => (await snap(page)).wear.boots).toBe(true);
    await expect.poll(async () => (await snap(page)).mode).toBe('desktop');
    await expect(page.locator('#modal')).toBeVisible();
    await page.locator('#modalClose').click();
    await expect(page.locator('#modal')).toBeHidden();
    await expectClean(page);
    await context.close();
  });

  test('virtual stick moves, drag looks, jump jumps, action picks up sticks, craft button crafts', async ({ browser }) => {
    const { context, page } = await mobilePage(browser);
    await tapStart(page);
    const touch = await openTouch(page);
    await sw(page, () => window.__sw.teleport(0, 34, 0));
    await page.waitForTimeout(300);
    // --- joystick: push forward (up) ---
    const joy = await page.locator('#joy').boundingBox();
    const jx = joy.x + joy.width / 2, jy = joy.y + joy.height / 2;
    const z0 = (await snap(page)).pos.z;
    await touch.start(1, jx, jy);
    await touch.move(1, jx, jy - joy.height * 0.36);
    await page.waitForTimeout(1500);
    const z1 = (await snap(page)).pos.z;
    expect(z1).toBeLessThan(z0 - 0.35);
    await touch.end(1);
    await page.waitForTimeout(250);
    // --- drag on the scene to orbit the camera ---
    const yaw0 = (await snap(page)).yaw;
    await touch.drag(2, { x: 300, y: 330 }, { x: 190, y: 322 }, 8, 25);
    await page.waitForTimeout(250);
    const yaw1 = (await snap(page)).yaw;
    expect(Math.abs(yaw1 - yaw0)).toBeGreaterThan(0.18);
    // --- jump button ---
    await page.locator('#btnJump').tap();
    await page.waitForFunction(() => !window.__sw.Player.grounded || window.__sw.Player.vel.y > 0.4, null, { timeout: 3000 });
    // --- contextual action button picks up a stick ---
    await sw(page, () => { window.__sw.teleport(-2.8, 36.2, 0); window.__sw.face(0); });
    await page.waitForFunction(() => window.__sw.Player.prompt && window.__sw.Player.prompt.label === 'Pick up stick', null, { timeout: 5000 });
    await expect(page.locator('#promptLabel')).toHaveText('Pick up stick');
    await expect(page.locator('#btnAct')).toBeVisible();
    await expect(page.locator('#btnAct')).toContainText('Take');
    await page.locator('#btnAct').tap();
    await page.waitForFunction(() => window.__sw.G.inv.sticks === 1);
    // --- craft from the sheet ---
    await sw(page, () => { window.__sw.give('sticks', 2); window.__sw.refresh(); });
    await page.locator('#btnCraft').tap();
    await expect(page.locator('#modal')).toBeVisible();
    await page.locator('[data-act="craft"][data-id="trap"]').tap();
    await expect.poll(async () => (await snap(page)).inv.traps).toBe(1);
    await page.locator('#modalClose').tap();
    await expect(page.locator('#modal')).toBeHidden();
    await expectClean(page);
    await context.close();
  });
});
