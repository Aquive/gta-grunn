import { describe, it, expect } from 'vitest';
import { defineSurface, createSurfaceRegistry, ABRI_SURFACES, abriSurfaceId } from '../src/lib/surfaces.js';
import { POSTER_W_M, POSTER_H_M } from '../src/lib/abriPosters.js';

describe('defineSurface', () => {
  it('vult aspectRatio uit de maten en de standaard fit = contain', () => {
    const s = defineSurface({ id: 'a', type: 'poster', format: 'poster_small', width: 0.6, height: 0.9 });
    expect(s.aspectRatio).toBeCloseTo(2 / 3, 6); expect(s.fit).toBe('contain'); expect(s.lit).toBe(false);
  });
  it('weigert ontbrekende id, onbekend formaat en ongeldige fit', () => {
    expect(() => defineSurface({ type: 'poster', format: 'poster_small', aspectRatio: 1 })).toThrow();
    expect(() => defineSurface({ id: 'x', type: 'poster', format: 'nope', aspectRatio: 1 })).toThrow();
    expect(() => defineSurface({ id: 'x', type: 'poster', format: 'square', aspectRatio: 1, fit: 'zoom' })).toThrow();
  });
  it('zonder maten en zonder aspectRatio: verhouding van het formaat', () => {
    expect(defineSurface({ id: 'x', type: 'poster', format: 'billboard' }).aspectRatio).toBeCloseTo(16 / 9, 2);
  });
});

describe('ABRI_SURFACES', () => {
  it('reclame voor/achter (cover, verlicht) en info', () => {
    expect(ABRI_SURFACES.map((s) => s.slot)).toEqual(['front', 'back', 'info']);
    const front = ABRI_SURFACES[0];
    expect(front).toMatchObject({ type: 'abri_poster', format: 'poster_abri', fit: 'cover', lit: true, width: POSTER_W_M, height: POSTER_H_M });
    expect(ABRI_SURFACES[2].type).toBe('abri_info');
    expect(abriSurfaceId('Vismarkt@1,2', 'back')).toBe('abri:Vismarkt@1,2:back');
  });
});

describe('createSurfaceRegistry', () => {
  it('registreert, zoekt, wijst toe en geeft een debuglijst', () => {
    const R = createSurfaceRegistry();
    R.register({ id: 's1', type: 'abri_poster', format: 'poster_abri', width: 1.185, height: 1.75, fit: 'cover', position: [10, 1, 20] });
    R.register({ id: 's2', type: 'abri_poster', format: 'poster_abri', width: 1.185, height: 1.75, fit: 'cover', position: [100, 1, 20] });
    expect(R.size).toBe(2);
    expect(() => R.register({ id: 's1', type: 'abri_poster', format: 'poster_abri' })).toThrow();
    R.assign('s1', { campaignId: 'ptt', path: 'abri/ptt.webp' });
    expect(R.get('s1').asset.campaignId).toBe('ptt');
    expect(R.byFormat('poster_abri').map((s) => s.id)).toEqual(['s1', 's2']);
    const d = R.debugList();
    expect(d[0]).toEqual({ id: 's1', type: 'abri_poster', format: 'poster_abri', width: 1.185, height: 1.75, fit: 'cover', position: [10, 1, 20], asset: 'ptt: abri/ptt.webp' });
    expect(d[1].asset).toBe(null);
    expect(R.near(12, 20, 5).map((s) => s.id)).toEqual(['s1']);
  });
  it('fitFor: één fit per formaat, bij verschil contain (nooit onbedoeld bijsnijden)', () => {
    const R = createSurfaceRegistry();
    expect(R.fitFor('poster_small')).toBe('contain');
    R.register({ id: 'a', type: 't', format: 'poster_small', fit: 'cover' });
    expect(R.fitFor('poster_small')).toBe('cover');
    R.register({ id: 'b', type: 't', format: 'poster_small', fit: 'stretch' });
    expect(R.fitFor('poster_small')).toBe('contain');
  });
});
