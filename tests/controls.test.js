import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { CONTROL_GROUPS, URL_PARAMS, visibleGroups, knownCodes, keyTokens, contextHints } from '../src/lib/controls.js';
import { STRINGS } from '../src/strings.js';

const files = [...readdirSync('src').filter((f) => f.endsWith('.js')).map((f) => `src/${f}`), ...readdirSync('src/lib').filter((f) => f.endsWith('.js')).map((f) => `src/lib/${f}`)];
const src = files.filter((f) => f !== 'src/lib/controls.js').map((f) => readFileSync(f, 'utf8')).join('\n');
const items = CONTROL_GROUPS.flatMap((g) => g.items);
// KeyboardEvent.code-namen zoals ze in de bron staan (F01..F08 zijn verkeersbordcodes, geen toetsen)
const CODE_RE = /['"](Key[A-Z]|Digit\d|Numpad(?:\d|Add|Subtract|Enter|Multiply|Divide|Decimal)|Arrow(?:Up|Down|Left|Right)|F(?:[1-9]|1[0-2])|Escape|Enter|Tab|Space|Shift(?:Left|Right)|Control(?:Left|Right)|Alt(?:Left|Right)|Backquote|Semicolon|Equal|Minus|Slash|Comma|Period|Quote|Bracket(?:Left|Right)|Backslash|PageUp|PageDown|Home|End|Backspace|Delete|Insert)['"]/g;

describe('besturingslijst', () => {
  it('elke toets met code is echt gebonden in de bron', () => {
    for (const it of items.filter((i) => i.code)) {
      expect(src, it.code).toMatch(new RegExp(`['"]${it.code}['"]`));
    }
  });
  it('elke toetscode in de bron staat in controls.js (code of also)', () => {
    const known = knownCodes();
    const missing = [];
    for (const f of files) {
      if (f === 'src/lib/controls.js') continue;
      const text = readFileSync(f, 'utf8');
      if (!/keydown|keyup|\.code\b|code ===|KeyboardEvent/.test(text)) continue;
      for (const m of text.matchAll(CODE_RE)) if (!known.has(m[1])) missing.push(`${f}: ${m[1]}`);
    }
    expect([...new Set(missing)]).toEqual([]);
  });
  it('elke tekst en groep heeft een nl- en gn-vertaling', () => {
    for (const it of items) { expect(STRINGS.nl[it.text], it.text).toBeTruthy(); expect(STRINGS.gn[it.text], it.text).toBeTruthy(); }
    for (const g of CONTROL_GROUPS) expect(STRINGS.nl[`ctl.group.${g.id}`], g.id).toBeTruthy();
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
  it('alle besturingsdelen staan erin (fiets, boot, bus, paragliden, longboard, springen, tokkelbaan, gamepad, touch, verken, route, ansichtkaart)', () => {
    const texts = new Set(items.map((i) => i.text));
    for (const k of ['ctl.bike.take', 'ctl.bike.bell', 'ctl.boat', 'ctl.ov.ride', 'ctl.glide.launch', 'ctl.board', 'ctl.walk.jump', 'ctl.zip', 'ctl.pad.buttons', 'ctl.touch', 'ctl.verken', 'ctl.route', 'ctl.photo', 'ctl.link', 'ctl.minigame', 'ctl.binoculars', 'ctl.minimapClick', 'ctl.map.waypoint']) expect(texts.has(k), k).toBe(true);
  });
});

describe('keyTokens', () => {
  it('splitst op toetsen en scheidingstekens', () => {
    expect(keyTokens('W A S D / pijltjes')).toEqual([{ kbd: 'W' }, { kbd: 'A' }, { kbd: 'S' }, { kbd: 'D' }, { sep: '/' }, { kbd: 'pijltjes' }]);
    expect(keyTokens('Shift+Enter')).toEqual([{ kbd: 'Shift' }, { sep: '+' }, { kbd: 'Enter' }]);
    expect(keyTokens('+ / −')).toEqual([{ kbd: '+' }, { sep: '/' }, { kbd: '−' }]);
    expect(keyTokens('/')).toEqual([{ kbd: '/' }]);
    expect(keyTokens('Klik + sleep')).toEqual([{ kbd: 'Klik' }, { sep: '+' }, { kbd: 'sleep' }]);
  });
});

describe('contextHints', () => {
  it('per modus de juiste toetsen, met route boven missie, hooguit 5', () => {
    expect(contextHints({ mode: 'car' }).map((h) => h[0])).toEqual(['Spatie', 'E', '1-4', 'K', 'V']);
    expect(contextHints({ mode: 'bike', mission: true }).map((h) => h[0])).toEqual(['Q', 'E', 'N', '1-4', 'K']);
    expect(contextHints({ mode: 'foot', mission: true, route: true }).map((h) => h[0])).toEqual(['Shift', 'Spatie', 'O', '1-4', 'K']);
    for (const m of ['foot', 'car', 'bike', 'boat', 'glide', 'board', 'bus']) {
      const h = contextHints({ mode: m, mission: true, route: true });
      expect(h.length).toBeLessThanOrEqual(5);
      for (const [, k] of h) { expect(STRINGS.nl[k], k).toBeTruthy(); expect(STRINGS.gn[k], k).toBeTruthy(); }
    }
  });
});
