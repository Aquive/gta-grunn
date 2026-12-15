import { describe, expect, it } from 'vitest';
import { applyQualityScores, filterBuildings } from '../scripts/photo-facades.mjs';
import { enforceBuildingCoverage } from '../scripts/photo-facades-build.mjs';

describe('fotogevel-pipeline', () => {
  it('filtert expliciet op BAG-id', () => {
    const sel = { heights: {}, facades: [{ id: 'a' }, { id: 'b' }] };
    expect(filterBuildings(sel, ['b']).facades).toEqual([{ id: 'b' }]);
  });

  it('rangschikt op quality_score en verwijdert zeer slechte beelden', () => {
    const sel = { facades: [{ id: 'a', picks: [{ id: '1', score: 10, angle: 20 }, { id: '2', score: 9, angle: 30 }, { id: '3', score: 8, angle: 10 }] }] };
    const recs = [{ id: '1' }, { id: '2' }, { id: '3' }];
    const out = applyQualityScores(sel, recs, new Map([['1', 0.4], ['2', 0.9], ['3', 0.2]]));

    expect(out.facades[0].picks.map((p) => p.id)).toEqual(['2', '1']);
    expect(out.facades[0].picks[0].quality).toBe(0.9);
  });

  it('verwijdert te schuine beelden uit oude en nieuwe selectiecaches', () => {
    const sel = { facades: [{ id: 'a', picks: [{ id: 'front', score: 8, angle: 39.9 }, { id: 'schuin', score: 10, angle: 48 }] }] };
    const recs = [{ id: 'front' }, { id: 'schuin' }];
    const out = applyQualityScores(sel, recs, new Map());

    expect(out.facades[0].picks.map((p) => p.id)).toEqual(['front']);
  });

  it('weigert een los fotovlak op een verder procedureel complex pand', () => {
    const facades = [
      { id: 'complex', key: 'complex:0', len: 8 },
      { id: 'complex', key: 'complex:1', len: 12 },
      { id: 'rijpand', key: 'rijpand:0', len: 6 },
    ];
    const candidates = [{ f: facades[0] }, { f: facades[2] }];
    const out = enforceBuildingCoverage(candidates, facades);

    expect(out.accepted.map((a) => a.f.key)).toEqual(['rijpand:0']);
    expect([...out.rejectedIds]).toEqual(['complex']);
  });
});
