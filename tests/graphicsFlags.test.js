import { describe, it, expect } from 'vitest';
import { parseBeeld } from '../src/lib/beeld.js';
import { resolveGraphics, parseStored, createFpsWatch, GRAFISCH_ONDERDELEN } from '../src/lib/graphicsFlags.js';
import { schaduwLevelsOn } from '../src/lib/shadowLevels.js';
import { parseLicht2 } from '../src/lib/townLight.js';
import { spiegelMode } from '../src/lib/spiegel.js';
import { stijlMode } from '../src/lib/gevelStijl.js';
import { parseBlurParam } from '../src/lib/post.js';
import { parseBomenParam } from '../src/lib/treeGen.js';
import { parseAaParam } from '../src/lib/taa.js';

describe('resolveGraphics', () => {
  it('standaard alles aan (zonder URL-vlag, mooi of bewaarde keuze)', () => {
    const r = resolveGraphics('?x=1');
    expect(Object.values(r.flags).every(Boolean)).toBe(true);
    expect(new URLSearchParams(r.search).get('x')).toBe('1');
    expect(r.search).toBe(resolveGraphics('?mooi=1&x=1').search.replace('mooi=1&', ''));
  });
  it('mooi=1 zet alle tien aan; de bestaande lezers zien ze', () => {
    const r = resolveGraphics('?mooi=1&x=5');
    expect(Object.values(r.flags).every(Boolean)).toBe(true);
    expect(r.flags).toHaveProperty('bomen');
    const s = r.search;
    expect(parseLicht2(s)).toBe(true); expect(schaduwLevelsOn(s)).toBe(true); expect(spiegelMode(s)).toBe(2);
    expect(stijlMode(s)).toBe('stad'); expect(parseBlurParam(new URLSearchParams(s).get('blur'))).toBe(true);
    expect(parseBomenParam(new URLSearchParams(s).get('bomen'))).toBe(2);
    expect(new URLSearchParams(s).get('slijt')).toBe('1'); expect(new URLSearchParams(s).get('grond')).toBe('2');
    expect(new URLSearchParams(s).get('x')).toBe('5');
    expect(parseBeeld(s)).toBe(true);
    expect(parseAaParam(new URLSearchParams(s).get('aa'))).toBe('taa');
  });
  it('aa=msaa zet TAA expliciet uit, ook onder mooi=1', () => {
    expect(resolveGraphics('?mooi=1&aa=msaa').flags.taa).toBe(false);
  });
  it('mooi=0 zet alles uit, ook de bewaarde keuze', () => {
    const stored = Object.fromEntries(GRAFISCH_ONDERDELEN.map((o) => [o.id, true]));
    expect(Object.values(resolveGraphics('?mooi=0', stored).flags).some(Boolean)).toBe(false);
  });
  it('een losse vlag gaat voor op mooi', () => {
    const r = resolveGraphics('?mooi=1&blur=0');
    expect(r.flags.blur).toBe(false); expect(r.flags.licht).toBe(true);
    expect(new URLSearchParams(r.search).get('blur')).toBe('0');
    const r2 = resolveGraphics('?mooi=0&slijt=1');
    expect(r2.flags.slijt).toBe(true); expect(r2.flags.licht).toBe(false);
  });
  it('bewaarde keuze telt alleen zonder URL-vlag of mooi', () => {
    const stored = { licht: true, blur: true };
    const r = resolveGraphics('?blur=0', stored);
    expect(r.flags.licht).toBe(true); expect(r.flags.blur).toBe(false);
    expect(new URLSearchParams(r.search).get('licht')).toBe('2');
    expect(resolveGraphics('?mooi=0', stored).flags.licht).toBe(false);
  });
  it('stijl=proef blijft aan en onaangeroerd', () => {
    const r = resolveGraphics('?stijl=proef');
    expect(r.flags.stijl).toBe(true); expect(new URLSearchParams(r.search).get('stijl')).toBe('proef');
  });
});

describe('parseStored', () => {
  it('leest booleans, negeert rommel', () => {
    expect(parseStored('{"licht":true,"blur":"ja"}')).toMatchObject({ licht: true, blur: false });
    expect(parseStored('kapot')).toBeNull(); expect(parseStored(null)).toBeNull();
  });
});

describe('createFpsWatch', () => {
  const run = (w, fps, secs, t0 = 0) => { let hit = false, t = t0; for (let i = 0; i < fps * secs; i++) { t += 1 / fps; hit = w.tick(t) || hit; } return [hit, t]; };
  it('meldt na >5 s onder 40 fps, één keer', () => {
    const w = createFpsWatch(); const [a, t] = run(w, 25, 7); expect(a).toBe(true);
    expect(run(w, 25, 7, t)[0]).toBe(false);
  });
  it('geen melding bij 60 fps of korte dip', () => {
    expect(run(createFpsWatch(), 60, 20)[0]).toBe(false);
    const w = createFpsWatch(); const [, t] = run(w, 20, 3); expect(run(w, 60, 10, t)[0]).toBe(false);
  });
  it('lange gaten (achtergrondtab) breken de reeks', () => {
    const w = createFpsWatch(); const [, t] = run(w, 20, 4); w.tick(t + 10); expect(run(w, 20, 4, t + 10)[0]).toBe(false);
  });
});
