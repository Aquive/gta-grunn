import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { CONTROL_GROUPS, URL_PARAMS, visibleGroups } from '../src/lib/controls.js';
import { STRINGS } from '../src/strings.js';

const src = readdirSync('src').filter((f) => f.endsWith('.js')).map((f) => readFileSync(`src/${f}`, 'utf8')).join('\n');
const items = CONTROL_GROUPS.flatMap((g) => g.items);

describe('besturingslijst', () => {
  it('elke toets met code is echt gebonden in de bron', () => {
    for (const it of items.filter((i) => i.code)) {
      expect(src, it.code).toMatch(new RegExp(`['"]${it.code}['"]`));
    }
  });
  it('elke tekst en groep heeft een nl-vertaling', () => {
    for (const it of items) expect(STRINGS.nl[it.text], it.text).toBeTruthy();
    for (const g of CONTROL_GROUPS) expect(STRINGS.nl[`ctl.group.${g.id}`]).toBeTruthy();
    for (const [, d] of URL_PARAMS) expect(STRINGS.nl[d], d).toBeTruthy();
  });
  it('dev-regels alleen in dev', () => {
    expect(visibleGroups(false).flatMap((g) => g.items).some((i) => i.dev)).toBe(false);
    expect(visibleGroups(true).flatMap((g) => g.items).some((i) => i.dev)).toBe(true);
  });
  it('geen twee acties op dezelfde code', () => {
    const codes = items.filter((i) => i.code).map((i) => i.code);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
