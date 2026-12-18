import { describe, it, expect } from 'vitest';
import {
  createMesh3, triCount, box, ledge, profileAt, pane, gableProfile, gable, rod, festoon, cartouche, quoins, pilaster,
  archPoints, oculus, hexInt, shade,
} from '../src/lib/facade3dKit.js';
import {
  buildFacade3d, windowRects, gablePlacement, wants3d, recordFront, HERO_PANDEN, detailFlags, STYLE_WINDOW, GEVEL3D_FLAG,
} from '../src/lib/facade3d.js';
import { layoutPlane } from '../src/lib/facadeLayout.js';
import { bayTarget, floorHeight } from '../src/lib/facadeClass.js';
import fs from 'node:fs';

const normals = (M) => { const out = []; for (let i = 0; i < M.n.length; i += 9) out.push([M.n[i], M.n[i + 1], M.n[i + 2]]); return out; };
const tris = (M) => { const out = []; for (let i = 0; i < M.p.length; i += 9) out.push(M.p.slice(i, i + 9)); return out; };
const finite = (M) => M.p.every(Number.isFinite) && M.n.every(Number.isFinite);

describe('3D-gevelkit', () => {
  it('box: 5 vlakken zonder achterkant, normalen naar buiten', () => {
    const M = createMesh3();
    box(M, 0, 1, 0, 2, 0, 0.1, '#ffffff');
    expect(triCount(M)).toBe(10);
    // elke normaal wijst van het middelpunt van het blok af
    const c = [0.5, 1, 0.05];
    tris(M).forEach((t, i) => {
      const m = [(t[0] + t[3] + t[6]) / 3 - c[0], (t[1] + t[4] + t[7]) / 3 - c[1], (t[2] + t[5] + t[8]) / 3 - c[2]];
      const n = normals(M)[i];
      expect(n[0] * m[0] + n[1] * m[1] + n[2] * m[2]).toBeGreaterThan(0);
    });
    expect(normals(M).some((n) => n[2] < -0.5)).toBe(false); // geen achterkant
  });
  it('box met K heeft ook een achterkant; leeg blok geeft niets', () => {
    const M = createMesh3();
    box(M, 0, 1, 0, 1, 0, 1, 0, 'FK');
    expect(triCount(M)).toBe(4);
    box(M, 1, 1, 0, 1, 0, 1, 0);
    expect(triCount(M)).toBe(4);
  });
  it('lijst: profiel naar buiten, kopse kanten dicht', () => {
    const M = createMesh3();
    ledge(M, 0, 3, profileAt('kroon', 10, 0.6, 0.45), '#eeeeee');
    expect(finite(M)).toBe(true);
    const ns = normals(M);
    expect(ns.some((n) => n[1] < -0.9)).toBe(true); // onderkant overstek
    expect(ns.some((n) => n[0] > 0.9) && ns.some((n) => n[0] < -0.9)).toBe(true); // kopse kanten
    expect(Math.max(...M.p.filter((_, i) => i % 3 === 2))).toBeCloseTo(0.45);
    expect(Math.min(...M.p.filter((_, i) => i % 3 === 1))).toBeCloseTo(10);
  });
  it('venster: kozijn uitstekend, glas apart en net voor de muur, roedes volgens cols/rows', () => {
    const M = createMesh3(), G = createMesh3();
    pane(M, G, 2, 4, 1.2, 2, { cols: 3, rows: 4 });
    expect(triCount(G)).toBeGreaterThan(1);
    expect(G.p.filter((_, i) => i % 3 === 2).every((z) => z > 0 && z < 0.05)).toBe(true);
    expect(normals(G).every((n) => n[2] > 0.99)).toBe(true);
    const M2 = createMesh3(), G2 = createMesh3();
    pane(M2, G2, 2, 4, 1.2, 2, { cols: 1, rows: 1 });
    expect(triCount(M)).toBeGreaterThan(triCount(M2)); // roedes
    // binnen de buitenmaat
    const xs = M.p.filter((_, i) => i % 3 === 0), ys = M.p.filter((_, i) => i % 3 === 1);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(1.4 - 1e-9); expect(Math.max(...xs)).toBeLessThanOrEqual(2.6 + 1e-9);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(4 - 1e-9); expect(Math.max(...ys)).toBeLessThanOrEqual(6 + 1e-9);
  });
  it('boog (segment, halfrond, spits) blijft binnen de opening en loopt van rechts naar links', () => {
    for (const pointed of [false, true]) {
      const pts = archPoints(0, 0, 0.6, pointed ? 0.9 : 0.3, pointed, 8);
      expect(pts[0][0]).toBeCloseTo(0.6); expect(pts.at(-1)[0]).toBeCloseTo(-0.6);
      expect(Math.max(...pts.map((p) => p[1]))).toBeCloseTo(pointed ? 0.9 : 0.3, 2);
    }
    const M = createMesh3(), G = createMesh3();
    pane(M, G, 0, 0, 1.2, 2.4, { rise: 0.6, transom: 0.5, tCols: 3 });
    expect(finite(M) && finite(G)).toBe(true);
    expect(Math.max(...M.p.filter((_, i) => i % 3 === 1))).toBeLessThanOrEqual(2.4 + 0.05);
  });
  it('topgevelprofielen: voet op volle breedte, smaller naar boven, top op H', () => {
    for (const k of ['trap', 'klok', 'hals', 'punt', 'orn']) {
      const p = gableProfile(k, 6, 4);
      expect(p[0][0]).toBe(0);
      if (k !== 'orn') expect(p[0][1]).toBeCloseTo(3);
      expect(p.at(-1)[0]).toBeCloseTo(4);
      for (let i = 1; i < p.length; i++) { expect(p[i][0]).toBeGreaterThanOrEqual(p[i - 1][0] - 1e-9); expect(p[i][1]).toBeLessThanOrEqual(p[i - 1][1] + 1e-9); }
    }
    expect(gableProfile('trap', 6, 4, 4).length).toBe(8);
  });
  it('topgevel: schijf met voor- en achterkant, afdeklijst en bekroning boven de top', () => {
    for (const k of ['trap', 'klok', 'hals', 'punt', 'orn']) {
      const M = createMesh3();
      const top = gable(M, k, 3, 10, 6, 4, '#884433', '#eeeeee');
      expect(top).toBeCloseTo(14);
      expect(finite(M)).toBe(true);
      const ns = normals(M);
      expect(ns.some((n) => n[2] > 0.99) && ns.some((n) => n[2] < -0.99)).toBe(true);
    }
  });
  it('sierwerk en hoeken leveren eindige geometrie op', () => {
    const M = createMesh3(), G = createMesh3();
    festoon(M, 0, 1, 5, '#fff'); cartouche(M, 0, 5, 0.4, 0.3, '#fff'); quoins(M, 0, 1, 0, 10, '#fff'); pilaster(M, 0.3, 0.4, 0, 10, '#fff');
    rod(M, 0, 0, 1, 1, 0.1, 0, 0.1, '#fff', true); oculus(M, G, 0, 0, 0.4, '#fff', '#ddd');
    expect(triCount(M)).toBeGreaterThan(100);
    expect(finite(M) && finite(G)).toBe(true);
  });
  it('kleurhulpen', () => {
    expect(hexInt('#ff0000')).toBe(0xff0000);
    expect(shade('#808080', 1)).toBe(0xffffff);
    expect(shade('#808080', -1)).toBe(0);
  });
});

describe('spec → 3D-gevel', () => {
  const plane = { len: 9.6, eave: 13.5 };
  const L = layoutPlane(plane, { style: 'S03', gType: 0, id: '1', bays: 3, floors: 2 });

  it('ramen vallen precies in de shadercellen (raamas, verdieping, nominale celmaat)', () => {
    const r = windowRects('S03', L);
    expect(r.length).toBe(L.nBays * L.floors);
    const W = bayTarget('S03'), Hn = floorHeight('S03');
    for (const w of r) {
      // midden van de raamas zoals de shader: bu = u / bayW − shift → cel = floor(bu)
      const bu = w.cx / L.bayW - L.shift;
      expect(Math.floor(bu)).toBe(w.bay);
      expect(bu - w.bay).toBeCloseTo(0.5);
      // verticaal binnen de verdieping
      const f0 = L.gH + (w.fl - 1) * L.fH;
      expect(w.y0).toBeGreaterThan(f0); expect(w.y0 + w.h).toBeLessThan(f0 + L.fH + 1e-6);
      expect(w.w).toBeCloseTo((STYLE_WINDOW.S03.w * L.bayW) / W);
      const sy = Math.min(L.fH, Hn) / Hn;
      expect(w.h).toBeCloseTo(STYLE_WINDOW.S03.h * sy * (w.fl === 1 ? STYLE_WINDOW.S03.tallF : 1));
    }
  });
  it('bouwt een voorgevel: ramen, glas, lijsten; kroonlijst bij top lijst', () => {
    const sr = { stijl: 'S03', top: 'lijst', kleur: '#8a4433', kozijn: 'wit', materiaal: 'baksteen' };
    const r = buildFacade3d({ sr, id: '42', style: 'S03', len: plane.len, eave: plane.eave, top: plane.eave, L });
    expect(r.windows).toBe(6);
    expect(r.gable).toBe('lijst');
    expect(triCount(r.glass)).toBeGreaterThanOrEqual(12);
    expect(triCount(r.relief)).toBeGreaterThan(300);
    expect(triCount(r.relief)).toBeLessThan(4000);
    expect(finite(r.relief) && finite(r.glass)).toBe(true);
    // niets steekt meer dan ~0,6 m uit of zit achter de muur (behalve een topgevelschijf)
    const zs = r.relief.p.filter((_, i) => i % 3 === 2);
    expect(Math.max(...zs)).toBeLessThan(0.7); expect(Math.min(...zs)).toBeGreaterThanOrEqual(-1e-9);
  });
  it('raamindeling volgt de stijl: modern zonder roedes, zesruits meer roedes', () => {
    const tri = (stijl) => {
      const Ls = layoutPlane(plane, { style: stijl, gType: 0, id: '1', bays: 3, floors: 2 });
      const M = createMesh3(), G = createMesh3();
      const w = windowRects(stijl, Ls)[0];
      pane(M, G, w.cx, w.y0, w.w, w.h, w.win);
      return triCount(M);
    };
    expect(tri('S02')).toBeGreaterThan(tri('S08'));
  });
  it('topgevel volgens top (trap/klok/hals/punt/orn), met de regels van facades.js', () => {
    expect(gablePlacement('trap', 7, 10, 10)).toMatchObject({ kind: 'trap', y0: 10, pointed: false });
    expect(gablePlacement('klok', 7, 10, 15)).toMatchObject({ y0: 10, pointed: true, H: 5.8 });
    expect(gablePlacement('klok', 16, 10, 10)).toBeNull(); // te breed
    expect(gablePlacement('lijst', 16, 10, 10)).toMatchObject({ kind: 'lijst' });
    expect(gablePlacement('trap', 5, 10, 30, true).y0).toBe(10); // hoger bouwdeel: top op de goot
    expect(gablePlacement('trap', 5, 10, 30, false)).toBeNull();
    for (const top of ['trap', 'klok', 'hals', 'punt', 'orn']) {
      const r = buildFacade3d({ sr: { stijl: 'S02', top }, id: '7', style: 'S02', len: 7, eave: 12, top: 12, L: layoutPlane({ len: 7, eave: 12 }, { style: 'S02', gType: 0, id: '7' }) });
      expect(r.gable).toBe(top);
      expect(Math.max(...r.relief.p.filter((_, i) => i % 3 === 1))).toBeGreaterThan(13.5);
    }
  });
  it('erker/toren blokkeren ramen; pakhuis krijgt geen ramen', () => {
    const base = { sr: { stijl: 'S03' }, id: '1', style: 'S03', len: plane.len, eave: plane.eave, top: plane.eave, L };
    expect(buildFacade3d({ ...base, blocked: [{ x0: 3, x1: 6.5, fl: 1 }] }).windows).toBe(4);
    expect(buildFacade3d({ ...base, load: true }).windows).toBe(0);
  });
  it('details en override-tabel geven sierwerk', () => {
    expect(detailFlags({ details: ['halsgevel met klauwstukken, jaartal 1669', 'oeil-de-boeuf in de top'] })).toMatchObject({ cartouche: true, oculus: true, krullen: true });
    expect(detailFlags({}, '0014100010941759').lisenen).toBe(true);
    const a = buildFacade3d({ sr: { stijl: 'S03', top: 'lijst' }, id: '9', style: 'S03', len: 9.6, eave: 13.5, top: 13.5, L });
    const b = buildFacade3d({ sr: { stijl: 'S03', top: 'lijst', details: ['festoenen en jaartal'] }, id: '9', style: 'S03', len: 9.6, eave: 13.5, top: 13.5, L });
    expect(triCount(b.relief)).toBeGreaterThan(triCount(a.relief));
  });
  it('handgemaakte panden (Drie Gezusters) en landmarks doen niet mee', () => {
    expect(HERO_PANDEN.has('0014100010923283')).toBe(true);
    expect(wants3d({ id: '0014100010923283', sr: {} })).toBe(false);
    expect(wants3d({ id: '1', sr: {}, landmark: 'x' })).toBe(false);
    expect(wants3d({ id: '1', sr: {} })).toBe(true);
    expect(wants3d({ id: '1' })).toBe(false);
    expect(wants3d({ id: '1', sr: {}, pand3d: 'vismarkt-26-32' })).toBe(false); // gebakken model: geen reliëf op de schil
  });
  it('recordFront: langste straatvlak wint, topgevelkeuze vast', () => {
    const b = { id: '1', sr: { top: 'trap' } };
    const pl = (len) => ({ dx: 1, dz: 0, nx: 0, nz: -1, d: 0, u0: 0, len, eave: 10, top: 10, mid: [0, 0] });
    recordFront(b, pl(4), L, 'S02', false);
    recordFront(b, pl(3), L, 'S02', false);
    expect(b.g3d.plane.len).toBe(4);
    expect(b.g3d.gable).toBe(true);
    recordFront(b, pl(20), L, 'S02', false);
    expect(b.g3d.gable).toBe(false); // trap op 20 m: geen top
    expect(GEVEL3D_FLAG).toBe(32);
  });
  it('alle specs in public/straatref bouwen eindig en binnen budget (≤ 6000 driehoeken per pand)', () => {
    const idx = JSON.parse(fs.readFileSync('public/straatref/index.json', 'utf8'));
    let n = 0;
    for (const slug of idx.straten) {
      const f = JSON.parse(fs.readFileSync(`public/straatref/${slug}.json`, 'utf8'));
      for (const [id, sr] of Object.entries(f.panden)) {
        const style = sr.stijl ?? 'S03';
        const eave = sr.maten?.goot ?? 12, len = sr.maten?.breedte ?? 7;
        const Lx = layoutPlane({ len, eave }, { style, gType: 1, id, bays: sr.assen ?? null, floors: sr.lagen ? sr.lagen - 1 : null });
        const r = buildFacade3d({ sr, id, style, len, eave, top: eave, L: Lx });
        expect(finite(r.relief) && finite(r.glass)).toBe(true);
        expect(triCount(r.relief) + triCount(r.glass)).toBeLessThan(6000);
        n++;
      }
    }
    expect(n).toBeGreaterThan(100);
  });
});
