import { describe, it, expect } from 'vitest';
import { parseLog, groupByDate, latestEntries } from '../src/lib/changelog.js';

const S = '\x1f';
const log = [
  `aaa${S}2026-10-09${S}feat: nieuwe gevels`,
  `bbb${S}2026-10-09${S}docs: iets`,
  `ccc${S}2026-10-08${S}fix: stuurrichting`,
  `ddd${S}2026-10-08${S}perf: sneller`,
  `eee${S}2026-10-07${S}chore: opruimen`,
  `fff${S}2026-10-07${S}test: meer tests`,
  '',
].join('\n');

describe('parseLog', () => {
  it('houdt alleen feat/fix/perf, nieuwste eerst, met type en tekst', () => {
    expect(parseLog(log)).toEqual([
      { hash: 'aaa', date: '2026-10-09', type: 'feat', text: 'nieuwe gevels' },
      { hash: 'ccc', date: '2026-10-08', type: 'fix', text: 'stuurrichting' },
      { hash: 'ddd', date: '2026-10-08', type: 'perf', text: 'sneller' },
    ]);
  });
  it('sorteert op datum aflopend en behoudt volgorde binnen een dag', () => {
    const r = parseLog(`x${S}2026-01-01${S}fix: oud\ny${S}2026-02-01${S}fix: nieuw`);
    expect(r.map((e) => e.hash)).toEqual(['y', 'x']);
  });
  it('negeert rommelregels en lege tekst', () => {
    expect(parseLog(`kapot\nz${S}2026-01-01${S}feat:   `)).toEqual([]);
  });
});

describe('parseLog prefixen', () => {
  it('accepteert scoped en breaking prefixen', () => {
    const r = parseLog(`a${S}2026-01-01${S}feat(ui): knop\nb${S}2026-01-01${S}fix!: kapot`);
    expect(r.map((e) => [e.type, e.text])).toEqual([['feat', 'knop'], ['fix', 'kapot']]);
  });
  it('dropt merge-regels en onbekende prefixen', () => {
    expect(parseLog(`a${S}2026-01-01${S}Merge branch 'x'\nb${S}2026-01-01${S}tune: iets`)).toEqual([]);
  });
});

describe('groupByDate', () => {
  it('groepeert per dag in volgorde van verschijnen', () => {
    const days = groupByDate(parseLog(log));
    expect(days.map((d) => [d.date, d.entries.length])).toEqual([['2026-10-09', 1], ['2026-10-08', 2]]);
  });
  it('lege invoer geeft lege lijst', () => expect(groupByDate([])).toEqual([]));
});

describe('latestEntries', () => {
  const days = [
    { date: '2026-10-09', entries: [{ hash: 'a' }, { hash: 'b' }] },
    { date: '2026-10-08', entries: [{ hash: 'c' }, { hash: 'd' }] },
    { date: '2026-10-07', entries: [{ hash: 'e' }, { hash: 'f' }] },
  ];
  it('pakt over dagen heen de nieuwste n, standaard 5', () => {
    expect(latestEntries(days).map((e) => e.hash)).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(latestEntries(days, 3).map((e) => e.hash)).toEqual(['a', 'b', 'c']);
  });
  it('geeft alles terug als n groter is dan het totaal', () => {
    expect(latestEntries(days, 50)).toHaveLength(6);
  });
  it('kan tegen lege of ontbrekende data', () => {
    expect(latestEntries([])).toEqual([]);
    expect(latestEntries(undefined)).toEqual([]);
  });
});
