/**
 * Accessibility regressions (spec/plan.md → M5). Screen-reader behavior itself
 * is checked by hand with VoiceOver; these pin down what can be automated.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { display, key, open, status, tabIntoKeys } from './helpers.ts';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const axe = (page: Page) => new AxeBuilder({ page }).withTags(TAGS).analyze();

/** WCAG 1.4.12 text-spacing overrides (the standard bookmarklet values). */
const TEXT_SPACING = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important;
  word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }`;

for (const scheme of ['light', 'dark'] as const) {
  test(`axe: no violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    expect((await axe(page)).violations).toEqual([]);

    // With a selection: lit keys, the display tag and (on touch) the raised copy key.
    await tabIntoKeys(page);
    await page.keyboard.press('ArrowDown');
    await expect(key(page, '1 sentence')).toHaveAttribute('aria-selected', 'true');
    expect((await axe(page)).violations).toEqual([]);
  });
}

for (const scheme of ['light', 'dark'] as const) {
  test(`axe: preferences dialog open (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await page.getByRole('button', { name: 'Preferences' }).click();
    const dialog = page.getByRole('dialog', { name: 'preferences' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('switch', { name: /Wrap paragraphs/ }).check();
    expect((await axe(page)).violations).toEqual([]);
  });
}

test('the accessibility tree: one listbox of three labelled groups', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('listbox')).toMatchAriaSnapshot(`
    - listbox "Amount to copy":
      - group "words":
        - option "1 word"
        - option "2 words"
        - option "3 words"
        - option "4 words"
        - option "5 words"
      - group "sentences":
        - option "1 sentence"
        - option "2 sentences"
        - option "3 sentences"
        - option "4 sentences"
        - option "5 sentences"
      - group "paragraphs":
        - option "1 paragraph"
        - option "2 paragraphs"
        - option "3 paragraphs"
        - option "4 paragraphs"
  `);
  await expect(page.getByRole('listbox')).toHaveAccessibleDescription('Press Enter to copy');
  await expect(page.locator('[role="option"][tabindex="0"]')).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('lipsum');
  await expect(page.getByRole('button', { name: 'Preferences' })).toBeVisible();
});

test('side by side: two labelled regions; with tabs: a tab list and its panel', async ({
  page,
}, info) => {
  await open(page);
  if (!info.project.use.hasTouch) {
    // Desktop viewport: both panels (the Data chunk loads at once), no switch.
    await expect(page.getByRole('tablist')).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'text' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'data' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 3 })).toHaveText([
      'person & contact',
      'address',
    ]);
    return;
  }
  // Phone: a tab switch; only the selected panel is exposed.
  await expect(page.getByRole('tablist', { name: 'Mode' })).toMatchAriaSnapshot(`
    - tablist "Mode":
      - tab "text" [selected]
      - tab "data"
  `);
  await expect(page.getByRole('tabpanel', { name: 'text' })).toBeVisible();
  await expect(page.getByRole('tabpanel')).toHaveCount(1);
});

test('only copy results are announced; hovering is silent', async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, 'hover is a mouse interaction');
  await open(page);
  // The display is not a live region, so selection changes never announce.
  await expect(display(page)).not.toHaveAttribute('aria-live');
  await expect(display(page)).not.toHaveAttribute('role');
  for (const name of ['1 word', '5 words', '2 sentences', '4 paragraphs', '1 paragraph']) {
    await key(page, name).hover();
  }
  await expect(display(page)).toContainText('Copy 1 paragraph');
  await expect(status(page)).toHaveText('');

  await key(page, '1 paragraph').click();
  await expect(status(page)).toHaveText('Copied 1 paragraph');
});

test.describe('user preferences', () => {
  test.beforeEach(({ browserName }, info) => {
    test.skip(
      browserName !== 'chromium' || !!info.project.use.hasTouch,
      'media emulation checked once, in desktop Chromium',
    );
  });

  test('forced colors: lit keys use Highlight; axe passes', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page);
    await key(page, '3 sentences').hover();
    const colors = await page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.cssText = 'background: Highlight; forced-color-adjust: none;';
      document.body.append(probe);
      const highlight = getComputedStyle(probe).backgroundColor;
      probe.remove();
      const face = (label: string) => {
        const cap = document.querySelector(`[aria-label="${label}"] .key__cap`);
        return cap ? getComputedStyle(cap, '::before').backgroundColor : '';
      };
      return { highlight, lit: face('3 sentences'), unlit: face('4 sentences') };
    });
    expect(colors.lit).toBe(colors.highlight);
    expect(colors.unlit).not.toBe(colors.highlight);
    expect((await axe(page)).violations).toEqual([]);
  });

  test('reduced motion: presses and transitions are instant', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    const durations = await page.evaluate(() =>
      [...document.querySelectorAll('.key, .key__cap')].map(
        (el) => getComputedStyle(el).transitionDuration,
      ),
    );
    expect(new Set(durations)).toEqual(new Set(['0s']));
  });

  test('more contrast: no grain texture behind the text', async ({ page }) => {
    await page.emulateMedia({ contrast: 'more' });
    await open(page);
    const images = await page.evaluate(() =>
      ['.chassis', '.display', '.key'].map(
        (sel) => getComputedStyle(document.querySelector(sel) as Element).backgroundImage,
      ),
    );
    for (const image of images) expect(image).not.toContain('url(');
  });
});

test.describe('zoom and text spacing', () => {
  test.beforeEach(({ browserName }, info) => {
    test.skip(browserName !== 'chromium' || !!info.project.use.hasTouch, 'layout checked once');
  });

  const layout = (page: Page) =>
    page.evaluate(() => {
      const device = document.querySelector('[data-device]') as HTMLElement;
      const r = device.getBoundingClientRect();
      const el = document.scrollingElement ?? document.documentElement;
      const clipped = [...document.querySelectorAll('.display__text, .keys__label, .wordmark')]
        .filter((e) => e.scrollWidth > e.clientWidth + 1)
        .map((e) => e.textContent);
      return {
        zoom: Number(device.style.zoom),
        scrolls: el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth,
        outside: r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth,
        clipped,
      };
    });

  test('200 % zoom (1280 × 800 → 640 × 400): fits without shrinking the text', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 400 });
    await open(page);
    const m = await layout(page);
    expect(m).toMatchObject({ scrolls: false, outside: false, clipped: [] });
    expect(m.zoom).toBe(1); // zoomed text really is 200 % (WCAG 1.4.4)
  });

  test('400 % zoom (320 × 200) and 320 px reflow: no scrolling in either direction', async ({
    page,
  }) => {
    for (const size of [
      { width: 320, height: 200 },
      { width: 320, height: 256 },
    ]) {
      await page.setViewportSize(size);
      await open(page);
      expect(await layout(page)).toMatchObject({ scrolls: false, outside: false, clipped: [] });
    }
  });

  test('text-spacing overrides: the longest message wraps instead of clipping', async ({
    page,
  }) => {
    await open(page);
    await page.addStyleTag({ content: TEXT_SPACING });
    await key(page, '4 paragraphs').click();
    await expect(display(page)).toContainText('Copied 4 paragraphs');
    await page.waitForTimeout(100); // the device refits after the display wraps
    expect(await layout(page)).toMatchObject({ scrolls: false, outside: false, clipped: [] });
  });
});
