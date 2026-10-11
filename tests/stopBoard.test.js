import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { stopBoard, boardLayout, boardText } from '../src/lib/stopBoard.js';
import { gtfsStopFor, applyGtfsStopNames } from '../src/lib/gtfsMatch.js';
import { abriItems } from '../src/lib/interactSources.js';

const gtfs = {
  stops: [{ id: 'a', name: 'Zuiderdiep', x: 0, z: 0, lines: ['5', '10'] }, { id: 'b', name: 'Hoofdstation', x: 500, z: 0, lines: ['5'] }, { id: 'c', name: 'Hoofdstation', x: 700, z: 0, lines: ['1'] }, { id: 'd', name: 'Noord', x: 0, z: 300, lines: ['5'] }],
  lines: [
    { ref: '10', color: '#111111', textColor: '#ffffff', dirs: [{ headsign: 'Selwerd', perHour: 4, stops: [0, 1] }] },
    { ref: '5', color: '#b400be', textColor: '#ffffff', dirs: [
      { headsign: 'Hoofdstation', perHour: 2, stops: [0, 1] }, { headsign: 'Annen', perHour: 1, stops: [0, 1] }, { headsign: 'Tersluis', perHour: 2, stops: [3, 0] }, { headsign: 'Noord', perHour: 2, stops: [1, 0, 3] }] },
  ],
};

describe('stopBoard', () => {
  it('lijnen numeriek gesorteerd, bestemmingen per halte, eindhalte telt niet', () => {
    const b = stopBoard(gtfs, 0);
    expect(b.map((l) => l.ref)).toEqual(['5', '10']);
    expect(b[0].dests).toHaveLength(2); // maximaal twee bestemmingen
    expect(b[0].dests.map((d) => d.dest)).not.toContain('Tersluis'); // Tersluis eindigt hier, lijn heeft ander vertrek
    expect(stopBoard(gtfs, 3).map((l) => l.ref)).toEqual(['5']);
  });
  it('dezelfde bestemming wordt opgeteld', () => {
    const g = { lines: [{ ref: '1', dirs: [{ headsign: 'X', perHour: 1.5, stops: [0, 1] }, { headsign: 'X', perHour: 1, stops: [0, 1] }] }] };
    expect(stopBoard(g, 0)[0]).toMatchObject({ perHour: 2.5, dests: [{ dest: 'X', perHour: 2.5 }] });
  });
  it('indeling: rijen bij weinig lijnen, blokjes bij veel', () => {
    const few = boardLayout(stopBoard(gtfs, 0));
    expect(few.mode).toBe('rows');
    expect(few.rows[1].text).toBe('Selwerd');
    const many = boardLayout(Array.from({ length: 20 }, (_, i) => ({ ref: String(i + 1), color: '#000', textColor: '#fff', dests: [] })));
    expect(many.mode).toBe('chips');
    expect(many.chips).toHaveLength(16);
    expect(many.more).toBe(4);
  });
  it('kaarttekst met ritten per uur', () => {
    const t = boardText(stopBoard(gtfs, 0));
    expect(t).toContain('Lijn 10 → Selwerd (4× per uur)');
    expect(t).toContain('Hoofdstation (2× per uur)');
    expect(boardText([])).toBe('');
  });
});

describe('koppeling OSM-halte aan GTFS', () => {
  it('dichtstbijzijnde binnen 40 m', () => {
    expect(gtfsStopFor({ x: 10, z: 5, name: 'Zuiderdiep Verl.' }, gtfs)).toMatchObject({ gtfsId: 'a', how: 'afstand', idx: 0 });
  });
  it('terugval op dezelfde naam tot 250 m (busstation)', () => {
    expect(gtfsStopFor({ x: 330, z: 0, name: 'Hoofdstation' }, gtfs)).toMatchObject({ gtfsId: 'b', how: 'naam' });
    expect(gtfsStopFor({ x: 330, z: 0, name: 'Iets anders' }, gtfs)).toBeNull();
    expect(gtfsStopFor({ x: 100, z: 0, name: 'Hoofdstation' }, gtfs)).toBeNull(); // 400 m
  });
  it('applyGtfsStopNames zet naam, lijnen en bord', () => {
    const props = [{ kind: 'busstop', x: 5, z: 0, name: 'Zuiderdiep' }, { kind: 'tree', x: 0, z: 0 }];
    expect(applyGtfsStopNames(props, gtfs)).toBe(0);
    expect(props[0].board.map((l) => l.ref)).toEqual(['5', '10']);
    expect(props[1].board).toBeUndefined();
  });
  it('echte data: alle abri-haltes uit city.json krijgen een GTFS-koppeling', () => {
    const g = JSON.parse(fs.readFileSync('public/gtfs.json', 'utf8')), c = JSON.parse(fs.readFileSync('public/city.json', 'utf8'));
    const stops = c.props.filter((p) => p.kind === 'busstop').map((p) => ({ ...p }));
    applyGtfsStopNames(stops, g);
    expect(stops.length).toBeGreaterThan(0);
    expect(stops.filter((s) => !s.board?.length)).toEqual([]);
  });
});

describe('dienstregelingkaart', () => {
  it('abriItems geeft lijnen en bestemmingen in info()', () => {
    const items = abriItems([{ name: 'Zuiderdiep', board: stopBoard(gtfs, 0) }], [{ ax: 0, az: 0, face: 0 }], () => 0);
    expect(items.find((i) => i.kind === 'dienstregeling').info().omschrijving).toContain('Lijn 10 → Selwerd');
    const leeg = abriItems([{ name: 'X' }], [{ ax: 0, az: 0, face: 0 }], () => 0).find((i) => i.kind === 'dienstregeling').info();
    expect(leeg.omschrijving).toContain('Vertrektijden');
  });
});
