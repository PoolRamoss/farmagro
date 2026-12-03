import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * Rule: actions and values stay visible on narrow screens.
 * - A narrow-screen `@media` rule comes after the base rule it changes. With the same selector the later rule
 *   wins, so a `@media` rule written before its base rule is never applied.
 * - A grid split into three or more equal columns (`repeat(3+, …)`) drops columns in a `@media` rule of its file.
 * - The shared KPI row shows 4 cards, 2 from 768px down and 1 from 480px down.
 * - Below 600px the cart moves quantity, subtotal and remove to their own grid areas.
 * - Every data table sits inside a wrapper that scrolls horizontally, so its actions column can be reached.
 * - Header and dialog actions wrap instead of overflowing.
 */
interface CssRule {
  selector: string;
  media: string | null;
  line: number;
  declarations: Map<string, string>;
}

/** Blanks out comments and `@import` statements, keeping line numbers. */
function cleanCss(css: string): string {
  const blank = (text: string) => text.replace(/[^\n]/g, ' ');
  return css.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/@import[^\n]*/g, blank);
}

function parseRules(css: string, media: string | null = null, offset = 0, source = css): CssRule[] {
  const rules: CssRule[] = [];
  let index = 0;
  while (index < css.length) {
    const open = css.indexOf('{', index);
    if (open < 0) break;
    let depth = 1;
    let close = open + 1;
    while (close < css.length && depth > 0) {
      if (css[close] === '{') depth += 1;
      if (css[close] === '}') depth -= 1;
      close += 1;
    }
    const rawHead = css.slice(index, open);
    const head = rawHead.trim();
    const body = css.slice(open + 1, close - 1);
    const start = offset + index + (rawHead.length - rawHead.trimStart().length);
    if (head.startsWith('@media')) {
      rules.push(...parseRules(body, head.replace(/\s+/g, ' '), offset + open + 1, source));
    } else if (!head.startsWith('@')) {
      const declarations = new Map<string, string>();
      for (const declaration of body.split(';')) {
        const colon = declaration.indexOf(':');
        if (colon > 0) declarations.set(declaration.slice(0, colon).trim(), declaration.slice(colon + 1).replace(/\s+/g, ' ').trim());
      }
      const line = source.slice(0, start).split('\n').length;
      for (const selector of head.split(',')) rules.push({ selector: selector.replace(/\s+/g, ' ').trim(), media, line, declarations });
    }
    index = close;
  }
  return rules;
}

/**
 * Vitest replaces every CSS import (even `?raw`) with an empty module, so the stylesheets listed by the glob are
 * read from disk with the TypeScript system API, relative to the project root where the tests run.
 */
const STYLESHEETS = Object.keys(import.meta.glob('/src/**/*.css'))
  .map((path) => [path, parseRules(cleanCss(ts.sys.readFile(ts.sys.resolvePath(`.${path}`)) ?? ''))] as const);

const COMPONENTS = Object.entries(import.meta.glob<string>('/src/**/*.tsx', { query: '?raw', import: 'default', eager: true }))
  .filter(([path]) => !path.includes('.test.'));

function rulesOf(path: string, selector: string): CssRule[] {
  const rules = STYLESHEETS.find(([file]) => file === path)?.[1] ?? [];
  return rules.filter((rule) => rule.selector === selector);
}

function valueAt(rules: CssRule[], property: string, media: string | null): string | undefined {
  return rules.find((rule) => rule.media === media && rule.declarations.has(property))?.declarations.get(property);
}

/** Number of columns of a `grid-template-columns` value, or null when it adapts by itself (auto-fit / auto-fill). */
function columnCount(value: string): number | null {
  const tracks: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of value) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ' ' && depth === 0) {
      if (current) tracks.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  if (current) tracks.push(current);
  let count = 0;
  for (const track of tracks) {
    const repeat = track.match(/^repeat\(\s*([^,]+),/);
    if (!repeat) count += 1;
    else if (/^\d+$/.test(repeat[1].trim())) count += Number(repeat[1].trim());
    else return null;
  }
  return count;
}

function equalColumns(value: string): number {
  return Math.max(0, ...[...value.matchAll(/repeat\(\s*(\d+)\s*,/g)].map((match) => Number(match[1])));
}

const NARROW_KPI_ROW = '/src/shared/styles/RecordDetail.module.css';
const CHECKOUT = '/src/features/storefront/pages/CheckoutPage.module.css';
const ADMIN_PAGE = '/src/shared/styles/AdminPage.module.css';

describe('actions stay visible on narrow screens (responsive layout)', () => {
  it('reads every stylesheet of src/', () => {
    expect(STYLESHEETS.length).toBeGreaterThan(15);
    expect(STYLESHEETS.filter(([, rules]) => rules.length === 0).map(([path]) => path)).toEqual([]);
  });

  it('every narrow-screen @media rule comes after the base rule it changes, so it is applied', () => {
    const overridden = STYLESHEETS.flatMap(([path, rules]) => rules.filter((rule) => rule.media).flatMap((narrow) =>
      [...narrow.declarations.keys()].flatMap((property) => rules
        .filter((base) => !base.media && base.selector === narrow.selector && base.declarations.has(property) && base.line > narrow.line)
        .map((base) => `${path}:${narrow.line} ${narrow.selector} { ${property} } is overridden by the base rule at line ${base.line}`))));
    expect(overridden).toEqual([]);
  });

  it('every grid with three or more equal columns (repeat(3+, …)) drops columns in a narrow-screen @media rule', () => {
    const fixedGrids = STYLESHEETS.flatMap(([path, rules]) => rules
      .filter((rule) => !rule.media && equalColumns(rule.declarations.get('grid-template-columns') ?? '') >= 3)
      .map((rule) => ({ path, rule, rules })));
    expect(fixedGrids.length).toBeGreaterThan(5);
    const withoutBreakpoint = fixedGrids.filter(({ rule, rules }) => {
      const desktop = columnCount(rule.declarations.get('grid-template-columns') ?? '') ?? 0;
      return !rules.some((narrow) => {
        const narrowColumns = narrow.declarations.get('grid-template-columns');
        return Boolean(narrow.media?.includes('max-width')) && narrow.selector === rule.selector && narrowColumns !== undefined
          && (columnCount(narrowColumns) ?? desktop) < desktop;
      });
    }).map(({ path, rule }) => `${path}:${rule.line} ${rule.selector}`);
    expect(withoutBreakpoint).toEqual([]);
  });

  it('the shared KPI row shows 4 cards on desktop, 2 from 768px down and 1 from 480px down', () => {
    const kpiRow = rulesOf(NARROW_KPI_ROW, '.kpiRow');
    expect(valueAt(kpiRow, 'grid-template-columns', null)).toBe('repeat(4, 1fr)');
    expect(valueAt(kpiRow, 'grid-template-columns', '@media (max-width: 768px)')).toBe('repeat(2, 1fr)');
    expect(valueAt(kpiRow, 'grid-template-columns', '@media (max-width: 480px)')).toBe('1fr');
  });

  it('the KPI row breakpoints are written right below the row, in the order 768px then 480px', () => {
    const [base, tablet, phone] = rulesOf(NARROW_KPI_ROW, '.kpiRow');
    expect([base.media, tablet.media, phone.media]).toEqual([null, '@media (max-width: 768px)', '@media (max-width: 480px)']);
    expect(tablet.line - base.line).toBeLessThanOrEqual(6);
  });

  it('below 600px the cart keeps quantity, subtotal and remove visible in their own grid areas', () => {
    const narrow = '@media (max-width: 600px)';
    const areas = valueAt(rulesOf(CHECKOUT, '.cartItem'), 'grid-template-areas', narrow) ?? '';
    expect(areas).toContain('"image details remove"');
    expect(areas).toContain('"quantity quantity subtotal"');
    expect(valueAt(rulesOf(CHECKOUT, '.quantityControls'), 'grid-area', narrow)).toBe('quantity');
    expect(valueAt(rulesOf(CHECKOUT, '.itemSubtotal'), 'grid-area', narrow)).toBe('subtotal');
    expect(valueAt(rulesOf(CHECKOUT, '.btnRemove'), 'grid-area', narrow)).toBe('remove');
    expect(valueAt(rulesOf(CHECKOUT, '.itemImage'), 'width', narrow)).toBe('64px');
  });

  it('every data table sits inside a wrapper that scrolls horizontally, so its actions column can be reached', () => {
    const tables = COMPONENTS.flatMap(([path, source]) => {
      const lines = source.split('\n');
      return lines.flatMap((line, index) => (/^\s*<table[\s>]/.test(line) ? [{ at: `${path}:${index + 1}`, wrapper: lines[index - 1] ?? '' }] : []));
    });
    expect(tables.length).toBeGreaterThan(10);
    const unwrapped = tables
      .filter(({ wrapper }) => !/(tableScroll|detailTableScroll)\}/.test(wrapper) && !wrapper.includes('"visually-hidden"'))
      .map(({ at }) => at);
    expect(unwrapped).toEqual([]);
    const scrollRules = STYLESHEETS.flatMap(([, rules]) => rules.filter((rule) => ['.tableScroll', '.detailTableScroll'].includes(rule.selector)));
    expect(scrollRules.length).toBeGreaterThanOrEqual(3);
    for (const rule of scrollRules) expect(rule.declarations.get('overflow-x')).toBe('auto');
  });

  it('header actions wrap and take the full width from 640px down', () => {
    expect(valueAt(rulesOf(ADMIN_PAGE, '.headerActions'), 'flex-wrap', null)).toBe('wrap');
    expect(valueAt(rulesOf(ADMIN_PAGE, '.headerActions'), 'width', '@media (max-width: 640px)')).toBe('100%');
  });
});
