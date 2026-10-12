import { describe, it, expect } from 'vitest';
import { isOpen, parseOpeningHours, openingSpecFor, internOpening, FALLBACK } from '../src/lib/openingHours.js';

const MON = { y: 2026, m: 10, d: 12 }, TUE = { y: 2026, m: 10, d: 13 }, FRI = { y: 2026, m: 10, d: 16 };
const SAT = { y: 2026, m: 10, d: 17 }, SUN = { y: 2026, m: 10, d: 18 };
const KING = { y: 2026, m: 4, d: 27 }; // Koningsdag, maandag
const t = (h, m = 0) => h * 60 + m;

describe('isOpen: basis', () => {
  const spec = 'Mo-Fr 09:00-18:00; Sa 10:00-17:00';
  it('werkdag binnen en buiten de tijden', () => {
    expect(isOpen(spec, TUE, t(9))).toBe(true);
    expect(isOpen(spec, TUE, t(17, 59))).toBe(true);
    expect(isOpen(spec, TUE, t(18))).toBe(false);
    expect(isOpen(spec, TUE, t(8, 59))).toBe(false);
    expect(isOpen(spec, TUE, t(23, 30))).toBe(false);
  });
  it('zaterdag andere tijden, zondag dicht', () => {
    expect(isOpen(spec, SAT, t(9, 30))).toBe(false);
    expect(isOpen(spec, SAT, t(10))).toBe(true);
    expect(isOpen(spec, SUN, t(12))).toBe(false);
  });
  it('24/7 is altijd open, ook op feestdagen', () => {
    expect(isOpen('24/7', SUN, t(3))).toBe(true);
    expect(isOpen('24/7', KING, t(3))).toBe(true);
  });
  it('off is altijd dicht', () => {
    expect(isOpen('off', TUE, t(12))).toBe(false);
    expect(isOpen('closed', TUE, t(12))).toBe(false);
  });
  it('tijden zonder dagen gelden elke dag', () => {
    expect(isOpen('08:00-18:00', SUN, t(10))).toBe(true);
    expect(isOpen('08:00-18:00', SUN, t(19))).toBe(false);
  });
  it('24:00 als einde en Mo-Su', () => {
    expect(isOpen('Mo-Su 09:00-24:00', FRI, t(23, 59))).toBe(true);
    expect(isOpen('Mo-Su 09:00-24:00', FRI, t(8))).toBe(false);
  });
});

describe('isOpen: dagenlijsten en bereiken', () => {
  it('komma-gescheiden dagen', () => {
    const spec = 'Mo,Tu,We,Th,Fr,Sa 08:00-22:00; Su 12:00-22:00';
    expect(isOpen(spec, MON, t(8))).toBe(true);
    expect(isOpen(spec, SUN, t(11))).toBe(false);
    expect(isOpen(spec, SUN, t(12))).toBe(true);
  });
  it('omlopend bereik Fr-Mo', () => {
    const spec = 'Fr-Mo 10:00-16:00';
    expect(isOpen(spec, SUN, t(12))).toBe(true);
    expect(isOpen(spec, MON, t(12))).toBe(true);
    expect(isOpen(spec, TUE, t(12))).toBe(false);
  });
  it('Mo,Su off; Tu-Sa 10-17', () => {
    const spec = 'Mo,Su off; Tu-Sa 10:00-17:00';
    expect(isOpen(spec, MON, t(12))).toBe(false);
    expect(isOpen(spec, SUN, t(12))).toBe(false);
    expect(isOpen(spec, SAT, t(12))).toBe(true);
  });
  it('latere regel overschrijft eerdere voor dezelfde dag', () => {
    const spec = 'Mo-Fr 09:00-18:00; Th 09:00-21:00; Fr off';
    expect(isOpen(spec, FRI, t(12))).toBe(false);
    expect(isOpen(spec, { y: 2026, m: 10, d: 15 }, t(20))).toBe(true); // donderdag
  });
});

describe('isOpen: meerdere blokken en tijdvakken', () => {
  it('lunchpauze', () => {
    const spec = 'Mo-Fr 09:00-12:00,13:00-18:00';
    expect(isOpen(spec, TUE, t(12, 30))).toBe(false);
    expect(isOpen(spec, TUE, t(13))).toBe(true);
    expect(isOpen(spec, TUE, t(11, 59))).toBe(true);
  });
  it('komma-gescheiden regels zonder puntkomma (Mo-Th 09-24, Fr,Sa 09-24, Su 10-23)', () => {
    const spec = 'Mo-Th 09:00-24:00, Fr,Sa 09:00-24:00, Su 10:00-23:00';
    expect(isOpen(spec, SUN, t(9, 30))).toBe(false);
    expect(isOpen(spec, SUN, t(22, 30))).toBe(true);
    expect(isOpen(spec, SUN, t(23, 30))).toBe(false);
    expect(isOpen(spec, SAT, t(23, 30))).toBe(true);
  });
  it('komma-regel is toevoegend, puntkomma-regel overschrijft', () => {
    expect(isOpen('Mo-Fr 08:00-12:00, Mo-Fr 14:00-18:00', TUE, t(9))).toBe(true);
    expect(isOpen('Mo-Fr 08:00-12:00, Mo-Fr 14:00-18:00', TUE, t(15))).toBe(true);
    expect(isOpen('Mo-Fr 08:00-12:00; Mo-Fr 14:00-18:00', TUE, t(9))).toBe(false);
  });
  it('spaties en hoofdletterloze ruis rond ; en ,', () => {
    expect(isOpen('  Mo-Fr 09:00-17:00 ;  Sa 10:00-14:00 ', SAT, t(11))).toBe(true);
  });
});

describe('isOpen: over middernacht', () => {
  it('22:00-03:00 loopt door in de volgende dag', () => {
    const spec = 'Mo-Su 22:00-03:00';
    expect(isOpen(spec, TUE, t(23))).toBe(true);
    expect(isOpen(spec, TUE, t(2))).toBe(true);
    expect(isOpen(spec, TUE, t(3))).toBe(false);
    expect(isOpen(spec, TUE, t(12))).toBe(false);
  });
  it('07:00-01:59', () => {
    expect(isOpen('07:00-01:59', FRI, t(1, 30))).toBe(true);
    expect(isOpen('07:00-01:59', FRI, t(2))).toBe(false);
  });
  it('alleen vrijdag/zaterdagnacht: zondag 02:00 is open, maandag 02:00 niet', () => {
    const spec = 'Fr,Sa 21:00-04:00';
    expect(isOpen(spec, SAT, t(2))).toBe(true);   // vrijdagnacht
    expect(isOpen(spec, SUN, t(2))).toBe(true);   // zaterdagnacht
    expect(isOpen(spec, MON, t(2))).toBe(false);
    expect(isOpen(spec, FRI, t(2))).toBe(false);  // donderdagnacht niet
  });
  it('het doorlopende deel volgt de regels van de dag ervoor (zondag dicht)', () => {
    const spec = 'Mo-Sa 20:00-02:00; Su off';
    expect(isOpen(spec, SUN, t(1))).toBe(true);   // zaterdagavond doorgelopen
    expect(isOpen(spec, MON, t(1))).toBe(false);  // zondag was dicht
  });
  it('jaargrens: 31 dec 23:00-02:00 → 1 jan 01:00', () => {
    expect(isOpen('22:00-03:00', { y: 2027, m: 1, d: 1 }, t(1))).toBe(true);
  });
});

describe('isOpen: feestdagen (PH)', () => {
  it('PH off sluit op Koningsdag', () => {
    const spec = 'Mo-Sa 09:00-18:00; PH off';
    expect(isOpen(spec, KING, t(12))).toBe(false);
    expect(isOpen(spec, TUE, t(12))).toBe(true);
  });
  it('PH met eigen tijden', () => {
    const spec = 'Mo-Fr 09:00-18:00; PH 12:00-16:00';
    expect(isOpen(spec, KING, t(10))).toBe(false);
    expect(isOpen(spec, KING, t(13))).toBe(true);
  });
  it('PH-regel gaat voor, ook als hij vóór de weekdagregel staat', () => {
    expect(isOpen('PH off; Mo-Su 09:00-18:00', KING, t(12))).toBe(false);
  });
  it('1e Kerstdag en nieuwjaar zijn feestdagen', () => {
    expect(isOpen('Mo-Su 09:00-18:00; PH off', { y: 2026, m: 12, d: 25 }, t(12))).toBe(false);
    expect(isOpen('Mo-Su 09:00-18:00; PH off', { y: 2027, m: 1, d: 1 }, t(12))).toBe(false);
  });
  it('Mo-Su,PH telt feestdag mee', () => {
    expect(isOpen('Mo-Su,PH 10:00-20:00', KING, t(12))).toBe(true);
  });
  it('dayType su op een doordeweekse dag telt als feestdag', () => {
    expect(isOpen('Mo-Sa 09:00-18:00; PH off', TUE, t(12), 'su')).toBe(false);
    expect(isOpen('Mo-Sa 09:00-18:00; PH off', TUE, t(12), 'wk')).toBe(true);
  });
  it('de zondag zelf wordt niet als PH gezien', () => {
    expect(isOpen('Su 10:00-12:00; PH off', SUN, t(11), 'su')).toBe(true);
  });
  it('een PH-nacht: doorlopend deel van de dag ervoor', () => {
    // 26 april 2026 (zondag) 23:00-02:00; 27 april is Koningsdag met PH off: nacht van 26 op 27 blijft open
    expect(isOpen('Mo-Su 23:00-02:00; PH off', { y: 2026, m: 4, d: 27 }, t(1))).toBe(true);
  });
});

describe('terugvallen', () => {
  it('sunrise-sunset is overdag open', () => {
    expect(isOpen('sunrise-sunset', TUE, t(12))).toBe(true);
    expect(isOpen('sunrise-sunset', TUE, t(2))).toBe(false);
  });
  it('maand-regels worden overgeslagen, de rest werkt', () => {
    expect(isOpen('Jan-Mar 10:00-12:00; Mo-Fr 09:00-18:00', TUE, t(15))).toBe(true);
  });
  it('onleesbaar of leeg valt terug op ma-za 9-18', () => {
    expect(parseOpeningHours('Jan-Dec by appointment')).toBeNull();
    expect(isOpen('???', TUE, t(10))).toBe(true);
    expect(isOpen('???', TUE, t(20))).toBe(false);
    expect(isOpen('???', SUN, t(10))).toBe(false);
    expect(isOpen(undefined, TUE, t(10))).toBe(true);
    expect(parseOpeningHours(FALLBACK)).not.toBeNull();
  });
  it('commentaar achter de tijden wordt genegeerd', () => {
    expect(isOpen('Mo-Fr 09:00-18:00 "op afspraak"', TUE, t(10))).toBe(true);
  });
  it('alle echte voorbeelden uit de OSM-cache zijn leesbaar', () => {
    const real = ['Mo-Su 07:00-22:00', 'Mo 13:00-18:00; Tu-Fr 10:00-18:00; Sa 10:00-17:00', 'Mo 12:00-18:00; Tu,We,Fr,Sa 10:00-18:00; Th 10:00-21:00; Su 12:00-17:00',
      'We-Su 17:00-22:00', 'Mo,Tu,We,Th,Fr 08:30-18:00; Sa 08:30-17:00; Su off', 'Tu-Sa 11:00-17:00', '07:00-01:59'];
    for (const s of real) expect(parseOpeningHours(s), s).not.toBeNull();
    expect(isOpen(real[1], MON, t(12))).toBe(false);
    expect(isOpen(real[1], MON, t(14))).toBe(true);
    expect(isOpen(real[2], { y: 2026, m: 10, d: 15 }, t(20))).toBe(true);
  });
});

describe('standaardtijden per soort', () => {
  it('eigen opening_hours gaat voor', () => {
    expect(openingSpecFor({ shop: 'bakery', opening_hours: 'Tu-Sa 08:00-13:00' })).toBe('Tu-Sa 08:00-13:00');
  });
  it('winkel ma-za 9-18', () => {
    const s = openingSpecFor({ shop: 'clothes' });
    expect(isOpen(s, TUE, t(10))).toBe(true);
    expect(isOpen(s, TUE, t(19))).toBe(false);
    expect(isOpen(s, SUN, t(12))).toBe(false);
  });
  it('café tot laat, restaurant 17-22', () => {
    expect(isOpen(openingSpecFor({ amenity: 'cafe' }), FRI, t(0, 30))).toBe(true);
    expect(isOpen(openingSpecFor({ amenity: 'bar' }), SAT, t(2, 30))).toBe(true);
    expect(isOpen(openingSpecFor({ amenity: 'restaurant' }), FRI, t(18))).toBe(true);
    expect(isOpen(openingSpecFor({ amenity: 'restaurant' }), FRI, t(14))).toBe(false);
    expect(isOpen(openingSpecFor({ amenity: 'restaurant' }), FRI, t(22, 30))).toBe(false);
  });
  it('niet-winkel geeft undefined', () => {
    expect(openingSpecFor({ amenity: 'bench' })).toBeUndefined();
  });
});

describe('internOpening', () => {
  it('maakt een tabel en 1-based indexen', () => {
    const items = [{ oh: 'a' }, { oh: 'b' }, { oh: 'a' }, {}, { oh: '' }];
    const table = internOpening(items);
    expect(table).toEqual(['a', 'b']);
    expect(items.map((m) => m.oh)).toEqual([1, 2, 1, undefined, undefined]);
  });
  it('begrenst op max', () => {
    const items = [{ oh: 'a' }, { oh: 'b' }, { oh: 'c' }];
    const table = internOpening(items, 2);
    expect(table).toEqual(['a', 'b']);
    expect(items[2].oh).toBeUndefined();
  });
});
