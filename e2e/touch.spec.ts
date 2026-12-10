import { expect, test } from '@playwright/test';
import {
  copyKey,
  copyWrap,
  display,
  HINT,
  key,
  open,
  readClipboard,
  sentenceCount,
  status,
} from './helpers.ts';

test.beforeEach(async ({ page }) => {
  await open(page);
});

test('starts in touch mode with the copy key lowered', async ({ page }) => {
  await expect(page.locator('[data-device]')).toHaveAttribute('data-input', 'touch');
  await expect(copyKey(page)).toBeVisible();
  await expect(copyWrap(page)).not.toHaveClass(/is-raised/);
  await expect(copyWrap(page)).toHaveAttribute('inert', '');
});

test('a tap selects without copying; the copy key copies', async ({ page, browserName }) => {
  await key(page, '3 sentences').tap();
  await expect(display(page)).toContainText('Copy 3 sentences');
  await expect(key(page, '3 sentences')).toHaveAttribute('aria-selected', 'true');
  await expect(copyWrap(page)).toHaveClass(/is-raised/);
  await expect(copyKey(page)).toHaveAccessibleName('Copy 3 sentences');

  await page.waitForTimeout(300);
  await expect(display(page)).not.toContainText('Copied');

  await copyKey(page).tap();
  await expect(display(page)).toContainText('Copied 3 sentences');
  await expect(status(page)).toHaveText('Copied 3 sentences');
  const clip = await readClipboard(page, browserName);
  if (clip !== null) expect(sentenceCount(clip)).toBe(3);

  // The selection stays, so the user can copy again.
  await expect(key(page, '3 sentences')).toHaveAttribute('aria-selected', 'true');
  await expect(copyWrap(page)).toHaveClass(/is-raised/);
});

test('tapping another key changes the selection and the copy key name', async ({ page }) => {
  await key(page, '2 words').tap();
  await key(page, '4 paragraphs').tap();
  await expect(display(page)).toContainText('Copy 4 paragraphs');
  await expect(copyKey(page)).toHaveAccessibleName('Copy 4 paragraphs');
});

test('a tap outside the grid clears and lowers the copy key', async ({ page }) => {
  await key(page, '2 sentences').tap();
  await expect(copyWrap(page)).toHaveClass(/is-raised/);
  await page.touchscreen.tap(4, 4);
  await expect(display(page).locator('.display__text')).toHaveText(HINT);
  await expect(copyWrap(page)).not.toHaveClass(/is-raised/);
  await expect(copyWrap(page)).toHaveAttribute('inert', '');
});

test('dragging a finger moves the selection; the page never scrolls', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'touch drag is driven through the Chrome DevTools Protocol',
  );
  const center = async (name: string) => {
    const box = await key(page, name).boundingBox();
    if (!box) throw new Error(`no ${name}`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const from = await center('1 sentence');
  const to = await center('2 paragraphs');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  for (let i = 1; i <= 10; i++) {
    const point = {
      x: from.x + ((to.x - from.x) * i) / 10,
      y: from.y + ((to.y - from.y) * i) / 10,
    };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
  }
  await expect(display(page)).toContainText('Copy 2 paragraphs');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

  await expect(display(page)).toContainText('Copy 2 paragraphs');
  await expect(display(page)).not.toContainText('Copied');
  expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, 0]);
});

test('fits portrait and landscape with every target ≥ 24 px', async ({ page }) => {
  const portrait = page.viewportSize();
  if (!portrait) throw new Error('no viewport');
  await key(page, '1 word').tap(); // raise the copy key
  for (const size of [portrait, { width: portrait.height, height: portrait.width }]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(150);
    const m = await page.evaluate(() => {
      const el = document.scrollingElement ?? document.documentElement;
      const d = document.querySelector('[data-device]')?.getBoundingClientRect();
      const targets = [...document.querySelectorAll('[role="option"], [data-copy]')].map((t) =>
        t.getBoundingClientRect(),
      );
      return {
        scrolls: el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth,
        outside: !d || d.top < 0 || d.left < 0 || d.bottom > innerHeight || d.right > innerWidth,
        smallest: Math.min(...targets.flatMap((r) => [r.width, r.height])),
      };
    });
    expect(m.scrolls, `${size.width}×${size.height} scrolls`).toBe(false);
    expect(m.outside, `${size.width}×${size.height} overflows`).toBe(false);
    expect(m.smallest, `${size.width}×${size.height} smallest target`).toBeGreaterThanOrEqual(24);
  }
});

test('Data on a phone: tap the switch, then a tap on a row copies its preview', async ({
  page,
  browserName,
}) => {
  await open(page);
  await page.getByRole('tab', { name: 'data' }).tap();
  const email = page.locator('.key--row[data-type="email"]');
  await expect(email).toBeVisible();
  const preview = await email.locator('.tape__value').textContent();
  await email.tap();
  await expect(page.getByRole('status')).toHaveText('Copied email');
  const clip = await readClipboard(page, browserName);
  if (clip !== null) expect(clip).toBe(preview);
  await expect(page.locator('[data-copy-wrap]')).toBeHidden(); // Text's copy key
  await expect(page.getByRole('button', { name: 'Shuffle all values' })).toBeVisible();
});
