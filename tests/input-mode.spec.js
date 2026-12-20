import { test, expect } from '@playwright/test';
import { loadGame, expectClean } from './helpers.js';

test.describe('Snow & Wood — input modality', () => {
  test('desktop shows keyboard hints and hides touch controls', async ({ page }) => {
    await loadGame(page);
    await expect(page.locator('body')).not.toHaveClass(/touch/);
    await expect(page.locator('#touchUI')).toBeHidden();
    await expect(page.locator('#introControls')).toContainText('W A S D');
    await expect(page.locator('#introControls')).toContainText('Shift');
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
    // trusted keyboard input -> desktop UI again
    await page.keyboard.press('KeyA');
    await expect(page.locator('body')).not.toHaveClass(/touch/);
    expect(await page.evaluate(() => window.__sw.snapshot().mode)).toBe('desktop');
    await expect(page.locator('#introControls')).toContainText('W A S D');
    await expect(page.locator('#touchUI')).toBeHidden();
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

  test('?touch=1 forces the touch interface on a desktop browser', async ({ page }) => {
    await loadGame(page, '?touch=1');
    expect(await page.evaluate(() => window.__sw.snapshot().mode)).toBe('touch');
    await expect(page.locator('#introControls')).toContainText('stick');
    await page.locator('#startBtn').click();
    await expect(page.locator('#joy')).toBeVisible();
    await expect(page.locator('#btnJump')).toBeVisible();
  });
});
