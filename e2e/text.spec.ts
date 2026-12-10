import { expect, test } from '@playwright/test';
import {
  display,
  key,
  open,
  paragraphCount,
  readClipboard,
  sentenceCount,
  status,
} from './helpers.ts';

test.beforeEach(async ({ page }) => {
  await open(page);
});

test.describe('mouse', () => {
  test('hover selects cumulatively; click copies that amount', async ({ page, browserName }) => {
    await expect(display(page)).toHaveText('Choose an amount');

    await key(page, '3 sentences').hover();
    await expect(display(page)).toContainText('Copy 3 sentences');
    await expect(page.locator('.key--sentence.is-lit')).toHaveCount(3);
    await expect(key(page, '3 sentences')).toHaveAttribute('aria-selected', 'true');

    await key(page, '3 sentences').click();
    await expect(display(page)).toContainText('Copied 3 sentences');
    await expect(status(page)).toHaveText('Copied 3 sentences');

    const clip = await readClipboard(page, browserName);
    if (clip !== null) {
      expect(clip.startsWith('Lorem ipsum dolor sit amet, consectetur adipiscing elit.')).toBe(
        true,
      );
      expect(sentenceCount(clip)).toBe(3);
    }
  });

  test('lights keys without any end marker', async ({ page }) => {
    await key(page, '3 sentences').hover();
    await expect(page.locator('.key--sentence.is-lit')).toHaveCount(3);
    await expect(page.locator('.is-end')).toHaveCount(0);
  });

  test('all lit keys go down together and come back up', async ({ page }) => {
    const box = await key(page, '4 words').boundingBox();
    if (!box) throw new Error('no key');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect(page.locator('.key.is-pressed')).toHaveCount(4);
    await expect(page.locator('.key--word.is-lit:not(.is-pressed)')).toHaveCount(0);
    await page.mouse.up();
    await expect(page.locator('.key.is-pressed')).toHaveCount(0);
    await expect(display(page)).toContainText('Copied 4 words');
  });

  test('copies words in Title Case', async ({ page, browserName }) => {
    await key(page, '4 words').click();
    await expect(display(page)).toContainText('Copied 4 words');
    const clip = await readClipboard(page, browserName);
    if (clip !== null) expect(clip).toBe('Lorem Ipsum Dolor Sit');
  });

  test('leaving the grid clears the selection', async ({ page }) => {
    await key(page, '2 paragraphs').hover();
    await expect(display(page)).toContainText('Copy 2 paragraphs');
    await page.mouse.move(5, 5);
    await expect(display(page)).toHaveText('Choose an amount');
    await expect(page.locator('.is-lit')).toHaveCount(0);
  });

  test('the confirmation returns to the selection after a moment', async ({ page }) => {
    await key(page, '1 paragraph').click();
    await expect(display(page)).toContainText('Copied 1 paragraph');
    await expect(display(page)).toContainText('Copy 1 paragraph', { timeout: 3000 });
  });

  test('a new selection replaces the confirmation immediately', async ({ page }) => {
    await key(page, '1 sentence').click();
    await expect(display(page)).toContainText('Copied 1 sentence');
    await key(page, '5 sentences').hover();
    await expect(display(page)).toContainText('Copy 5 sentences');
  });
});

test.describe('keyboard', () => {
  test('one tab stop; arrows, Home/End, Enter copies', async ({ page, browserName }) => {
    await page.keyboard.press('Tab');
    await expect(key(page, '1 word')).toBeFocused();
    await expect(display(page)).toContainText('Copy 1 word');

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(key(page, '3 words')).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(key(page, '1 sentence')).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(key(page, '3 words')).toBeFocused(); // restores the word count

    await page.keyboard.press('End');
    await expect(key(page, '4 paragraphs')).toBeFocused();
    await expect(display(page)).toContainText('Copy 4 paragraphs');

    await page.keyboard.press('Enter');
    await expect(display(page)).toContainText('Copied 4 paragraphs');
    await expect(status(page)).toHaveText('Copied 4 paragraphs');
    const clip = await readClipboard(page, browserName);
    if (clip !== null) expect(paragraphCount(clip)).toBe(4);

    await page.keyboard.press('Home');
    await expect(key(page, '1 word')).toBeFocused();
  });

  test('Space copies; Escape clears but keeps focus', async ({ page, browserName }) => {
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press(' ');
    await expect(display(page)).toContainText('Copied 2 sentences');
    const clip = await readClipboard(page, browserName);
    if (clip !== null) expect(sentenceCount(clip)).toBe(2);

    await page.keyboard.press('Escape');
    await expect(page.locator('[aria-selected="true"]')).toHaveCount(0);
    await expect(key(page, '2 sentences')).toBeFocused();
  });

  test('the tab stop follows the last selection', async ({ page }) => {
    await key(page, '3 paragraphs').hover();
    await page.mouse.move(5, 5);
    await page.keyboard.press('Tab');
    await expect(key(page, '3 paragraphs')).toBeFocused();
    await expect(page.locator('[role="option"][tabindex="0"]')).toHaveCount(1);
  });

  test('pointer leaving keeps the keyboard selection', async ({ page }) => {
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await key(page, '2 paragraphs').hover();
    await page.mouse.move(5, 5);
    await expect(display(page)).toContainText('Copy 1 sentence');
  });
});

test('the device fits the viewport without scrolling', async ({ page }) => {
  for (const size of [
    { width: 1280, height: 800 },
    { width: 800, height: 560 },
  ]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(100);
    const overflow = await page.evaluate(() => {
      const el = document.scrollingElement ?? document.documentElement;
      const r = document.querySelector('[data-device]')?.getBoundingClientRect();
      return {
        scroll: el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth,
        outside: !r || r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth,
      };
    });
    expect(overflow).toEqual({ scroll: false, outside: false });
  }
});

test.describe('clipboard failure', () => {
  test.use({ permissions: [] });

  test('says so and offers the text to copy by hand', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new Error('denied')) },
      });
      document.execCommand = () => false;
    });
    await open(page);
    await key(page, '2 sentences').click();
    await expect(display(page)).toContainText('Couldn’t copy');
    await expect(status(page)).toHaveText('Couldn’t copy');
    const manual = page.getByLabel('couldn’t copy: select and copy this text');
    await expect(manual).toBeVisible();
    await expect(manual).toBeFocused();
    expect(await manual.inputValue()).toMatch(/^Lorem ipsum dolor sit amet/);

    // Escape closes it and returns focus to the grid.
    await page.keyboard.press('Escape');
    await expect(manual).toBeHidden();
    await expect(key(page, '2 sentences')).toBeFocused();
  });
});

test.describe('pen', () => {
  const pen = (page: import('@playwright/test').Page, name: string, steps: string[]) =>
    page.evaluate(
      ([label, types]) => {
        const el = document.querySelector(`[aria-label="${label}"]`);
        if (!el) throw new Error(`no ${label}`);
        const r = el.getBoundingClientRect();
        const init = {
          bubbles: true,
          composed: true,
          pointerType: 'pen',
          pointerId: 7,
          clientX: r.x + r.width / 2,
          clientY: r.y + r.height / 2,
        };
        for (const type of types as string[]) {
          const buttons = type === 'pointerdown' ? 1 : 0;
          el.dispatchEvent(
            type === 'click'
              ? new MouseEvent('click', init)
              : new PointerEvent(type, { ...init, buttons }),
          );
        }
      },
      [name, steps] as const,
    );

  test('a pen that touches down without hovering follows the touch rules', async ({ page }) => {
    await pen(page, '2 sentences', ['pointerover', 'pointerdown', 'pointerup', 'click']);
    await expect(display(page)).toContainText('Copy 2 sentences');
    await expect(page.locator('[data-device]')).toHaveAttribute('data-input', 'touch');
    await page.waitForTimeout(200);
    await expect(display(page)).not.toContainText('Copied');
  });

  test('a pen that hovers first acts like a mouse', async ({ page }) => {
    await pen(page, '2 sentences', ['pointermove', 'pointerover']);
    await expect(display(page)).toContainText('Copy 2 sentences');
    await pen(page, '2 sentences', ['pointerdown', 'pointerup', 'click']);
    await expect(display(page)).toContainText('Copied 2 sentences');
    await expect(page.locator('[data-device]')).toHaveAttribute('data-input', 'mouse');
  });
});
