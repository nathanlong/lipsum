/**
 * Material bench (dev only): every component × state × theme, side by side,
 * plus live contrast measured from the real CSS. Open /lipsum/bench.html in
 * `npm run dev`. For reduced motion, more contrast and forced colors, use
 * DevTools → Rendering emulation.
 */
import '../styles/main.css';
import './bench.css';
import { applyPlacement, type Box, caseMarkup, layoutCase } from '../case/internals.ts';
import { checkIcon, settingsIcon } from '../icons.ts';
import { contrast, parseRgb } from './contrast.ts';
import { ACCENTS, type Accent, PAIRS, THEMES, type Theme } from './pairs.ts';

const STATES = [
  { name: 'rest', cls: '' },
  { name: 'lit', cls: 'is-lit' },
  { name: 'pressed', cls: 'is-pressed' },
  { name: 'lit pressed', cls: 'is-lit is-pressed' },
  { name: 'focus', cls: 'is-focus' },
  { name: 'disabled', cls: '', disabled: true },
] as const;

const VARIANTS = [
  { name: 'word', cls: 'key--word', content: '' },
  { name: 'sentence', cls: 'key--sentence', content: '' },
  { name: 'paragraph', cls: 'key--paragraph', content: '' },
  { name: 'copy', cls: 'key--copy', content: '' },
  { name: 'icon', cls: 'key--icon', content: settingsIcon() },
] as const;

const screws = () =>
  ['tl', 'tr', 'bl', 'br']
    .map((c) => `<span class="screw screw--${c}" aria-hidden="true"></span>`)
    .join('');

const key = (cls: string, label: string, extra = '', content = '', disabled = false) =>
  `<button type="button" class="key ${cls} ${extra}" aria-label="${label}"${disabled ? ' disabled' : ''}><span class="key__cap">${content}</span></button>`;

function device(): string {
  const words = [1, 2, 3, 4, 5]
    .map((n) => key('key--word', `${n} words`, n <= 2 ? 'is-lit' : ''))
    .join('');
  const sentences = [1, 2, 3, 4, 5].map((n) => key('key--sentence', `${n} sentences`)).join('');
  const paragraphs = [1, 2, 3, 4].map((n) => key('key--paragraph', `${n} paragraphs`)).join('');
  const numbers = ['01', '02', '03', '04', '05']
    .map((n) => `<span class="silk">${n}</span>`)
    .join('');
  return `
    <div class="chassis device">
      ${screws()}
      <div class="device__header">
        <p class="wordmark">lipsum</p>
        <div class="switch silk" data-value="1">
          <button type="button" class="switch__option" aria-selected="true"><span class="led"></span>text</button>
          <span class="switch__track" aria-hidden="true"><span class="switch__thumb"></span></span>
          <button type="button" class="switch__option" aria-selected="false">data<span class="led"></span></button>
        </div>
      </div>
      <div class="display"><span class="display__text">Copy 2 words</span><span class="display__tag" aria-hidden="true">W 02</span></div>
      <div class="keys">
        <div class="keys__row keys__row--words"><div><div class="keys__numbers" aria-hidden="true">${numbers}</div><div class="tray tray--words">${words}</div></div><span class="silk keys__label">words</span></div>
        <div class="keys__row"><div class="tray">${sentences}</div><span class="silk keys__label">sentences</span></div>
        <div class="keys__row"><div class="tray">${paragraphs}</div><span class="silk keys__label">paragraphs</span></div>
      </div>
      <div class="device__footer">
        <div class="tray tray--single">${key('key--icon', 'Preferences', '', settingsIcon())}</div>
        <div class="copy-key"><div class="tray tray--single">${key('key--copy', 'Copy 2 words')}</div><span class="silk">copy</span></div>
        <span></span>
      </div>
    </div>`;
}

function matrix(): string {
  const head = STATES.map((s) => `<th scope="col" class="silk">${s.name}</th>`).join('');
  const rows = VARIANTS.map((v) => {
    const cells = STATES.map(
      (s) =>
        `<td><div class="tray tray--single bench-cell bench-cell--${v.cls}">${key(v.cls, `${v.name}, ${s.name}`, s.cls, v.content, 'disabled' in s)}</div></td>`,
    ).join('');
    return `<tr><th scope="row" class="silk">${v.name}</th>${cells}</tr>`;
  }).join('');
  return `<div class="chassis bench-surface"><table class="bench-matrix"><thead><tr><td></td>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function displays(): string {
  const items = [
    ['prompt', '<span class="display__text display__dim">Choose an amount</span>'],
    [
      'selection (longest)',
      '<span class="display__text">Copy 4 paragraphs</span><span class="display__tag">P 04</span>',
    ],
    [
      'copied',
      `<span class="display__text">Copied 4 paragraphs${checkIcon()}</span><span class="display__tag">P 04</span>`,
    ],
    [
      'data row (longest)',
      '<span class="display__text">Copy full address</span><span class="display__tag">R new</span>',
    ],
    ['error', '<span class="display__text">Couldn’t copy</span>'],
    ['loading', '<span class="display__text display__dim">Loading…</span>'],
    [
      'idle ticker',
      '<span class="display__text"><span class="display__ticker">lorem ipsum dolor sit amet consectetur adipiscing elit</span></span>',
    ],
  ];
  return `<div class="chassis bench-surface bench-displays">${items
    .map(
      ([name, html]) =>
        `<div><p class="silk bench-caption">${name}</p><div class="display"${name === 'copied' ? ' data-state="copied"' : ''}>${html}</div></div>`,
    )
    .join('')}</div>`;
}

function controls(): string {
  const sw = (value: 1 | 2) => `
    <div class="switch silk" data-value="${value}">
      <button type="button" class="switch__option" aria-selected="${value === 1}"><span class="led"></span>text</button>
      <span class="switch__track" aria-hidden="true"><span class="switch__thumb"></span></span>
      <button type="button" class="switch__option" aria-selected="${value === 2}">data<span class="led"></span></button>
    </div>`;
  return `<div class="chassis bench-surface bench-controls">
    <div><p class="silk bench-caption">switch: text</p>${sw(1)}</div>
    <div><p class="silk bench-caption">switch: data</p>${sw(2)}</div>
    <div><p class="silk bench-caption">knob (click to turn)</p><button type="button" class="knob" aria-label="Shuffle all"><span class="knob__ridges"></span><span class="knob__cap"><span class="knob__mark"></span></span></button></div>
    <div><p class="silk bench-caption">leds</p><span class="led"></span> <span class="led is-on"></span></div>
  </div>`;
}

/* The case: internals in a sample single-column layout, then the controls. */
const CASE_SIZE = { w: 384, h: 708 };
const b = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const CASE_LAYOUT = layoutCase({
  size: CASE_SIZE,
  header: b(24, 24, 336, 32),
  tablist: b(220, 24, 140, 32),
  display: b(24, 70, 336, 56),
  keys: b(24, 142, 336, 484),
  data: null,
  footer: b(24, 634, 336, 62),
  prefs: b(24, 637, 56, 56),
  knob: null,
});

function caseBench(): string {
  const sw1 = (label: string, cls = '', attrs = '') =>
    `<div><p class="silk bench-caption">sw1 ${label}</p><div class="bench-pcb"><button type="button" class="sw1 ${cls}" aria-label="SW1, ${label}"${attrs}><span class="sw1__cap"></span></button></div></div>`;
  return `
    <div class="case bench-case" data-case="open" style="width: ${CASE_SIZE.w}px; height: ${CASE_SIZE.h}px">
      <div class="shell" data-bench-shell><div class="shell__floor"></div>${caseMarkup()}</div>
    </div>
    <div class="chassis bench-surface bench-controls">
      ${sw1('rest')}${sw1('pressed', 'is-pressed')}${sw1('focus', 'is-focus')}${sw1('disabled', '', ' aria-disabled="true"')}
      <div><p class="silk bench-caption">open case key (focused)</p><div class="bench-case-key"><button type="button" class="case-key silk is-focus">open the case<span aria-hidden="true"> ↵</span></button></div></div>
    </div>`;
}

function panel(theme: Theme): string {
  return `
    <section class="bench-panel" data-theme="${theme}" data-accent="orange" aria-labelledby="h-${theme}">
      <h2 id="h-${theme}" class="bench-h">${theme}</h2>
      <div class="bench-device">${device()}</div>
      <h3 class="bench-h3">keys × states</h3>${matrix()}
      <h3 class="bench-h3">display</h3>${displays()}
      <h3 class="bench-h3">switch · knob · led</h3>${controls()}
      <h3 class="bench-h3">case internals</h3>${caseBench()}
      <h3 class="bench-h3">contrast (measured from live CSS)</h3>
      <div class="bench-contrast" data-contrast></div>
    </section>`;
}

function measure(section: HTMLElement) {
  const probe = document.createElement('div');
  probe.hidden = true;
  section.append(probe);
  const color = (token: string, accent: Accent) => {
    probe.dataset.accent = accent;
    probe.style.color = `var(${token})`;
    return parseRgb(getComputedStyle(probe).color);
  };
  const rows = PAIRS.flatMap((pair) =>
    (pair.accent ? ACCENTS : (['orange'] as const)).map((accent) => {
      const ratio = contrast(color(pair.fg, accent), color(pair.bg, accent));
      const ok = ratio >= pair.min;
      const label = pair.accent ? `${pair.label} · ${accent}` : pair.label;
      return `<tr class="${ok ? '' : 'bench-fail'}"><td>${label}</td><td>${ratio.toFixed(2)}:1</td><td>≥ ${pair.min}</td><td>${ok ? 'pass' : 'FAIL'}</td></tr>`;
    }),
  );
  probe.remove();
  const target = section.querySelector<HTMLElement>('[data-contrast]');
  if (target) {
    target.innerHTML = `<table class="bench-table"><thead><tr><th>pair</th><th>ratio</th><th>needs</th><th></th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  }
}

function render() {
  const root = document.querySelector<HTMLElement>('#bench');
  if (!root) return;
  root.innerHTML = `
    <header class="bench-header">
      <h1 class="wordmark">lipsum · material bench</h1>
      <fieldset class="bench-accents">
        <legend class="silk">accent</legend>
        ${ACCENTS.map((a) => `<label class="silk"><input type="radio" name="accent" value="${a}"${a === 'orange' ? ' checked' : ''}> ${a}</label>`).join('')}
      </fieldset>
      <p class="silk">DevTools → Rendering: emulate reduced motion, more contrast and forced colors.</p>
    </header>
    <div class="bench-panels">${THEMES.map(panel).join('')}</div>`;

  for (const shell of root.querySelectorAll<HTMLElement>('[data-bench-shell]')) {
    applyPlacement(shell, CASE_LAYOUT);
    const text = shell.querySelector('[data-case-text]');
    const tag = shell.querySelector('[data-case-tag]');
    if (text) text.textContent = 'Quest firmware';
    if (tag) tag.textContent = '3/5';
  }

  const sections = [...root.querySelectorAll<HTMLElement>('.bench-panel')];
  for (const radio of root.querySelectorAll<HTMLInputElement>('input[name="accent"]')) {
    radio.addEventListener('change', () => {
      for (const s of sections) s.dataset.accent = radio.value;
    });
  }
  for (const knob of root.querySelectorAll<HTMLElement>('.knob')) {
    let turn = 0;
    knob.addEventListener('click', () => {
      turn += 90;
      knob.style.setProperty('--turn', `${turn}deg`);
    });
  }
  // Measure once fonts and styles have settled.
  document.fonts.ready.then(() => {
    for (const s of sections) measure(s);
  });
}

render();
