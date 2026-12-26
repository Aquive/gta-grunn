import { describe, it, expect } from 'vitest';
import { renderHex, hexUitFoto, oklabHex, hexToSrgb, LICHT } from '../src/lib/kleurmeting.js';

const dist = (a, b) => Math.max(...hexToSrgb(a).map((v, i) => Math.abs(v - hexToSrgb(b)[i]))) * 255;

describe('kleurmeting', () => {
  // in het spel gemeten (scripts/meet-kleur.mjs, 23-06 12:00, Lambert-chip loodrecht in de zon / van de zon af)
  const GEMETEN = [
    ['#808080', '#98938b', '#4a5157'],
    ['#8e4530', '#b65636', '#612214'],
    ['#ac543b', '#cb6946', '#772e1d'],
    ['#654339', '#88523f', '#3c211c'],
    ['#968874', '#aa997f', '#5a564b'],
  ];
  it.each(GEMETEN)('model volgt de spelmeting voor %s (zon en schaduw, ≤ 6/255)', (hex, zon, schaduw) => {
    expect(dist(renderHex(hex), zon)).toBeLessThanOrEqual(6);
    expect(dist(renderHex(hex, LICHT.schaduw), schaduw)).toBeLessThanOrEqual(6);
  });

  it('zon maakt een hex lichter, schaduw donkerder; tint blijft binnen ~5°', () => {
    const h = oklabHex('#ac543b'), z = oklabHex(renderHex('#ac543b')), s = oklabHex(renderHex('#ac543b', LICHT.schaduw));
    expect(z.L).toBeGreaterThan(h.L + 0.05);
    expect(s.L).toBeLessThan(h.L - 0.1);
    expect(Math.abs(z.h - h.h)).toBeLessThan(5);
  });

  it('hexUitFoto is de inverse van renderHex', () => {
    for (const hex of ['#654339', '#8e4530', '#867d6e', '#3a3d42']) {
      const { hex: terug, rest } = hexUitFoto(renderHex(hex));
      expect(rest).toBeLessThanOrEqual(2);
      expect(dist(terug, hex)).toBeLessThanOrEqual(3);
    }
  });

  it('zonfoto van de A-kerk en de Martinitoren geeft ongeveer de herkleurde hex (≤ 12/255)', () => {
    expect(dist(hexUitFoto('#925f4b').hex, '#654339')).toBeLessThanOrEqual(12); // Commons 54374014, toren westzijde
    expect(dist(hexUitFoto('#a08f75').hex, '#867d6e')).toBeLessThanOrEqual(12); // Commons 54607578, toren zuidzijde
  });

  it('een hex rechtstreeks uit een zonfoto wordt in de spelzon te licht', () => {
    const foto = '#925f4b';
    expect(oklabHex(renderHex(foto)).L).toBeGreaterThan(oklabHex(foto).L + 0.05);
  });
});

describe('wbGains', () => {
  it('maakt het referentievlak neutraal en houdt zijn luminantie', async () => {
    const { wbGains } = await import('../src/lib/kleurmeting.js');
    const ref = [0.30, 0.35, 0.45]; // koel wit
    const g = wbGains(ref);
    const uit = ref.map((c, i) => c * g[i]);
    expect(uit[0]).toBeCloseTo(uit[1], 6);
    expect(uit[1]).toBeCloseTo(uit[2], 6);
    const Y = (p) => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
    expect(Y(uit)).toBeCloseTo(Y(ref), 6);
  });
  it('laat een neutraal vlak ongemoeid', async () => {
    const { wbGains } = await import('../src/lib/kleurmeting.js');
    wbGains([0.4, 0.4, 0.4]).forEach((k) => expect(k).toBeCloseTo(1, 6));
  });
});

describe('wbGains met zonTint (geen dubbele correctie)', () => {
  it('een zonbeschenen neutraal vak geeft na --zon --wb weer een neutrale hex', async () => {
    const m = await import('../src/lib/kleurmeting.js');
    const ref = [0.30, 0.35, 0.45]; // koel gefotografeerd wit in de zon
    const g = m.wbGains(ref, m.zonTint());
    const foto = m.srgbToHex(ref.map((c, i) => m.linToSrgb(c * g[i])));
    const hex = m.hexUitFoto(foto).hex;
    const o = m.oklabHex(hex);
    expect(o.C).toBeLessThan(0.01);
  });
});

describe('witAnker (fix-schaduwijk: schaduwmuur met wit kozijn)', () => {
  const lin = async () => import('../src/lib/kleurmeting.js');
  const dE = (m, a, b) => { const p = m.oklabHex(a), q = m.oklabHex(b); return Math.hypot(p.L - q.L, p.C - q.C); };
  it('maakt het witte vak precies wit in het spellicht', async () => {
    const m = await lin();
    const ref = [0.09, 0.095, 0.11];
    const g = m.witAnker(ref, m.LICHT.schaduw);
    const uit = m.srgbToHex(ref.map((c, i) => m.linToSrgb(c * g[i])));
    expect(dist(uit, m.renderHex(m.WIT, m.LICHT.schaduw))).toBeLessThanOrEqual(1);
  });
  it('is ongevoelig voor de belichting van de camera', async () => {
    const m = await lin();
    const wand = [0.03, 0.025, 0.022], ref = [0.09, 0.095, 0.11];
    const a = m.hexMetWit(wand, ref).hex, b = m.hexMetWit(wand.map((v) => v * 2.5), ref.map((v) => v * 2.5)).hex;
    expect(dist(a, b)).toBeLessThanOrEqual(1);
  });
  // Hardewikerstraat 17 (Mapillary 898161267428758): zelfde baksteen, bovenin zon, onderin schaduw (smalle straat),
  // wit deurkozijn in dezelfde schaduw. Lineaire gemiddelden uit scripts/fotokleur.mjs.
  const ZON = '#96867c'; // vak 1705,30,45,150 (zon)
  const SCH = [0.0203, 0.0194, 0.0212]; // vak 1665,500,35,350 (#272628, schaduw)
  const WITV = [0.0887, 0.0953, 0.1095]; // kozijn 1711,560,9,300 (#54575d, schaduw)
  it('zon- en schaduwdeel van één muur geven met wit anker dezelfde hex (ΔE OKLab ≤ 0,02)', async () => {
    const m = await lin();
    const zon = m.hexUitFoto(ZON).hex, sch = m.hexMetWit(SCH, WITV).hex;
    expect(dE(m, zon, sch)).toBeLessThanOrEqual(0.02);
  });
  it('zonder anker wijkt het schaduwdeel ver af (oude regel: ΔL > 0,1)', async () => {
    const m = await lin();
    const oud = m.hexUitFoto(m.srgbToHex(SCH.map(m.linToSrgb)), m.LICHT.schaduw).hex;
    expect(m.oklabHex(m.hexUitFoto(ZON).hex).L - m.oklabHex(oud).L).toBeGreaterThan(0.1);
  });
});
