import { expect, type Page, test } from '@playwright/test';
import { display, HINT, key, open, status } from './helpers.ts';

test.beforeEach(({ browserName }, info) => {
  test.skip(
    browserName !== 'chromium' || !!info.project.use.hasTouch,
    'checked once, in desktop Chromium',
  );
});

const ticker = (page: Page) => page.locator('.display__ticker');

test.describe('idle ticker', () => {
  test('after 30 s idle the display scrolls; any input wakes it', async ({ page }) => {
    await page.clock.install();
    await open(page);
    await page.clock.fastForward('00:29');
    await expect(ticker(page)).toHaveCount(0);

    await page.clock.fastForward('00:02');
    await expect(display(page)).toHaveAttribute('data-state', 'idle');
    await expect(ticker(page)).toBeVisible();
    await expect(ticker(page)).toHaveAttribute('aria-hidden', 'true');
    // Screen readers still get the real text; nothing is announced.
    await expect(page.locator('.display__text')).toHaveText(HINT);
    await expect(status(page)).toHaveText('');

    await page.mouse.move(10, 10);
    await expect(ticker(page)).toHaveCount(0);
    await expect(display(page)).not.toHaveAttribute('data-state', 'idle');
  });

  test('never while something is selected', async ({ page }) => {
    await page.clock.install();
    await open(page);
    await page.keyboard.press('Tab'); // selects 1 word, focus stays in the grid
    await page.clock.fastForward('02:00');
    await expect(ticker(page)).toHaveCount(0);
    await expect(display(page)).toContainText('Copy 1 word');
  });

  test('never under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.clock.install();
    await open(page);
    await page.clock.fastForward('02:00');
    await expect(ticker(page)).toHaveCount(0);
  });
});

test.describe('screws', () => {
  const screw = (page: Page) => page.locator('.screw--tr');
  const turn = (page: Page) =>
    screw(page).evaluate((s) => Number((s as HTMLElement).dataset.turn ?? 0));
  const isOut = (page: Page) =>
    screw(page).evaluate((s) => (s as HTMLElement).dataset.out !== undefined);
  const unscrew = async (page: Page) => {
    let clicks = 0;
    while (!(await isOut(page)) && clicks < 10) {
      await screw(page).click();
      clicks++;
    }
    return clicks;
  };

  test('each click turns a screw counter-clockwise, without touching the keys', async ({
    page,
  }) => {
    await open(page);
    expect(await turn(page)).toBe(0);
    await screw(page).click();
    const first = await turn(page);
    expect(first).toBeLessThanOrEqual(-45); // negative: counter-clockwise
    expect(first).toBeGreaterThanOrEqual(-75);
    await screw(page).click();
    expect(await turn(page)).toBeLessThan(first);
    expect(await isOut(page)).toBe(false);
    // Decoration only: no selection, no copy, no focus, no tab stop.
    await expect(display(page)).toContainText('Choose an amount');
    await expect(status(page)).toHaveText('');
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });

  test('falls out on its 5th or 6th click, leaving the hole; the others stay', async ({ page }) => {
    await open(page);
    expect([5, 6]).toContain(await unscrew(page));
    await expect(screw(page).locator('.screw__head')).toBeHidden();
    await expect(screw(page)).toBeVisible(); // the empty hole
    await expect(page.locator('.screw__head:visible')).toHaveCount(3);
    const before = await turn(page);
    await screw(page).click(); // nothing left to turn
    expect(await turn(page)).toBe(before);
  });

  test('under reduced motion it still comes out, without the tumble', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await unscrew(page);
    await expect(screw(page).locator('.screw__head')).toBeHidden({ timeout: 1000 });
  });

  test('turning ticks, and the fall rings as it lands (when sounds are on)', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { ticks: number; tinks: number };
      w.ticks = 0;
      w.tinks = 0;
      const Real = window.AudioContext;
      window.AudioContext = class extends Real {
        override createBufferSource() {
          w.ticks++;
          return super.createBufferSource();
        }
        override createOscillator() {
          w.tinks++;
          return super.createOscillator();
        }
      };
    });
    await open(page);
    const counts = () =>
      page.evaluate(() => {
        const w = window as unknown as { ticks: number; tinks: number };
        return { ticks: w.ticks, tinks: w.tinks };
      });
    await screw(page).click();
    expect(await counts()).toEqual({ ticks: 1, tinks: 0 });
    const clicks = 1 + (await unscrew(page));
    // One tick per turn; the last click drops it: 3 bounces × 3 partials.
    expect(await counts()).toEqual({ ticks: clicks - 1, tinks: 9 });
  });
});

test('a successful copy asks for a tiny vibration', async ({ page }) => {
  await page.addInitScript(() => {
    const calls: unknown[] = [];
    (window as unknown as { vibrations: unknown[] }).vibrations = calls;
    Object.defineProperty(navigator, 'vibrate', {
      value: (pattern: unknown) => {
        calls.push(pattern);
        return true;
      },
    });
  });
  await open(page);
  await key(page, '1 sentence').click();
  await expect(display(page)).toContainText('Copied 1 sentence');
  expect(
    await page.evaluate(() => (window as unknown as { vibrations: unknown[] }).vibrations),
  ).toEqual([8]);
});

test('meta tags: description, canonical, Open Graph and its image', async ({ page, request }) => {
  await open(page);
  await expect(page).toHaveTitle('Lipsum — placeholder text, one click');
  const meta = (selector: string) => page.locator(selector).getAttribute('content');
  expect(await meta('meta[name="description"]')).toMatch(/^Lorem ipsum and fake US data/);
  expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe(
    'https://nathan-long.com/lipsum/',
  );
  expect(await meta('meta[property="og:url"]')).toBe('https://nathan-long.com/lipsum/');
  expect(await meta('meta[property="og:image"]')).toBe(
    'https://nathan-long.com/lipsum/og-image.jpg',
  );
  expect(await meta('meta[name="twitter:card"]')).toBe('summary_large_image');

  // The image it points to ships at that path.
  const image = await request.get(new URL('/lipsum/og-image.jpg', page.url()).href);
  expect(image.ok()).toBe(true);
  expect(image.headers()['content-type']).toBe('image/jpeg');
});

test.describe('a real visit', () => {
  test.use({ serviceWorkers: 'allow' }); // as in production

  test('a whole session logs no console errors or failed requests', async ({ page }) => {
    const problems: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`);
    });
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`));
    await open(page);
    await page.keyboard.press('Tab');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expect(status(page)).toHaveText('Copied 4 paragraphs');
    await key(page, '3 words').click();
    await expect(status(page)).toHaveText('Copied 3 words');
    await page.getByRole('button', { name: 'Preferences' }).click();
    await page.getByRole('radio', { name: 'graphite' }).check();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(problems).toEqual([]);
  });
});
