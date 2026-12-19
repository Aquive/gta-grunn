// Gebakken panden: placements lezen, plaatsen en markeren (src/lib/panden.js), camerapose (src/lib/camPose.js),
// en een rooktest dat de echte GLB's uit public/models laden en bij placements.json passen.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parsePlacements, markPanden, edgePlacement, partMatrix, applyMatrix, normalFromBearing, bearingFromNormal, glassPanes, paneHash, PANE_KIND, PAND_MATERIALS, materialRemap } from '../src/lib/panden.js';
import { parseCamPose, applyCamPose, poseFromOpenSfm } from '../src/lib/camPose.js';
import { readGlb } from '../src/lib/glb.js';
import { HERO_PANDEN } from '../src/lib/facade3d.js';

const sq = [[0, 0], [10, 0], [10, 8], [0, 8], [0, 0]]; // pand 10 × 8 m, straat aan de noordkant (z < 0)

describe('plaatsing', () => {
  it('kompasrichting ↔ normaal', () => {
    expect(normalFromBearing(0)[1]).toBeCloseTo(-1);
    expect(normalFromBearing(90)[0]).toBeCloseTo(1);
    expect(bearingFromNormal([0, -1])).toBe(0);
    expect(bearingFromNormal([-1, 0])).toBe(270);
  });

  it('straatgevel: anker in het midden, normaal naar buiten, ongeacht de volgorde', () => {
    for (const [a, b] of [[[0, 0], [10, 0]], [[10, 0], [0, 0]]]) {
      const e = edgePlacement(a, b, sq);
      expect(e.anker).toEqual([5, 0]);
      expect(e.breedte).toBe(10);
      expect(e.richting).toBe(0);
      expect(e.rechts[0]).toBeCloseTo(-1); // naar het zuiden kijkend ligt rechts het westen
    }
  });

  it('modelassen: x = rechts gezien vanaf de straat, z = de straat in, y omhoog', () => {
    const m = partMatrix({ anker: [5, 0], richting: 0 }, 1.5);
    expect(applyMatrix(m, [0, 0, 0])).toEqual([5, 1.5, 0]);
    expect(applyMatrix(m, [0, 0, 1])[2]).toBeCloseTo(-1);
    expect(applyMatrix(m, [0, 2, 0])[1]).toBeCloseTo(3.5);
    expect(applyMatrix(m, [1, 0, 0])[0]).toBeCloseTo(4);
  });

  it('placements.json: ongeldige delen gemeld en overgeslagen, BAG-ids verzameld', () => {
    const warns = [];
    const p = parsePlacements({ v: 1, panden: [
      { naam: 'a', glb: 'a.glb', delen: [{ knoop: 'v', bag: '1', anker: [1, 2], richting: 10, breedte: 5 }, { knoop: 'x', anker: [1], richting: 0, breedte: 1 }] },
      { naam: 'b', glb: 'b.glb', delen: [] },
    ] }, (m) => warns.push(m));
    expect(p).toHaveLength(1);
    expect(p[0].bag).toEqual(['1']);
    expect(p[0].delen).toHaveLength(1);
    expect(warns.length).toBe(1);
    expect(parsePlacements({ v: 2, panden: [] }, () => {})).toEqual([]);
  });

  it('markPanden: pand en pois erin krijgen pand3d, de rest niet', () => {
    const city = {
      buildings: [{ id: '1', footprint: sq }, { id: '2', footprint: sq.map(([x, z]) => [x + 20, z]) }],
      pois: [{ x: 5, z: 4, name: 'Café' }, { x: 25, z: 4, name: 'Buur' }],
    };
    expect(markPanden(city, [{ naam: 'pilot', bag: ['1'], delen: [] }])).toBe(1);
    expect(city.buildings[0].pand3d).toBe('pilot');
    expect(city.buildings[1].pand3d).toBeUndefined();
    expect(city.pois[0].pand3d).toBe('pilot');
    expect(city.pois[1].pand3d).toBeUndefined();
  });
});

describe('camerapose', () => {
  it('?campos/look/up/fov lezen en toepassen boven de grond', () => {
    const pose = parseCamPose('?campos=1,1.6,2&look=3,2,4&fov=55&up=0,1,0');
    expect(pose).toEqual({ pos: [1, 1.6, 2], look: [3, 2, 4], up: [0, 1, 0], fov: 55 });
    expect(parseCamPose('?campos=1,2')).toBeNull();
    const cam = { position: { set(...v) { this.v = v; } }, up: { set(...v) { this.v = v; } }, fov: 60, updateProjectionMatrix() {}, lookAt(...v) { this.look = v; } };
    applyCamPose(cam, pose, () => 0.5);
    expect(cam.position.v).toEqual([1, 2.1, 2]);
    expect(cam.look).toEqual([3, 2.5, 4]);
    expect(cam.fov).toBe(55);
  });
  it('OpenSfM: camera die naar het noorden kijkt', () => {
    const R = [1, 0, 0, 0, 0, -1, 0, 1, 0]; // camera-x = oost, camera-y = omlaag, camera-z = noord
    const p = poseFromOpenSfm({ x: 0, z: 0, h: 1.6, R, focal: 0.8, width: 4000, height: 3000 });
    expect(p.campos).toBe('0,1.6,0');
    expect(p.look).toBe('0,1.6,-10');
    expect(p.up).toBe('0,1,0');
    expect(p.fov).toBeGreaterThan(40);
  });
});

describe('glas: ruiten voor de kamer-shader', () => {
  // twee losse ruiten in het gevelvlak (normaal +z): een raam op 4 m en een brede etalage op de stoep
  const quad = (x0, y0, x1, y1, z = 0.03) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
  const build = (quads, n = [0, 0, 1]) => {
    const pos = [], nor = [], idx = [];
    for (const q of quads) {
      const b = pos.length / 3;
      for (const v of q) { pos.push(...v); nor.push(...n); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    return [new Float32Array(pos), new Float32Array(nor), new Uint16Array(idx)];
  };
  it('elke samenhangende ruit krijgt midden, halve maat en soort', () => {
    const { pane, panes } = glassPanes(...build([quad(1, 4, 2, 5.6), quad(-3, 0.3, 0, 2.6), quad(3, 0, 3.9, 2.2)]));
    expect(panes.length).toBe(3);
    expect(panes.map((p) => p.kind)).toEqual([PANE_KIND.room, PANE_KIND.shop, PANE_KIND.door]);
    expect(panes[0].half[0]).toBeCloseTo(0.5); expect(panes[0].half[1]).toBeCloseTo(0.8);
    // vertex 0 = linksonder van de eerste ruit: (−0,5, −0,8) t.o.v. het midden
    expect([...pane.subarray(0, 4)].map((v) => +v.toFixed(3))).toEqual([-0.5, -0.8, 0.5, 0.8]);
    expect([...pane.subarray(8, 10)].map((v) => +v.toFixed(3))).toEqual([0.5, 0.8]);
  });
  it('u loopt langs de gevel als omhoog × normaal (zoals pnT in de shader), ook bij een zijgevel', () => {
    // zijgevel met normaal +x: u = (n.z, 0, −n.x) = −z
    const q = [[0, 4, 2], [0, 4, 1], [0, 5, 1], [0, 5, 2]];
    const { pane } = glassPanes(...build([q], [1, 0, 0]));
    expect(pane[0]).toBeCloseTo(-0.5); // z = 2 → u = −2 → links van het midden (−1,5)
    expect(pane[4]).toBeCloseTo(0.5);
  });
  it('paneHash is vast en ligt in 0..1', () => {
    const h = paneHash(12.3, 4.5, -6.7);
    expect(h).toBe(paneHash(12.3, 4.5, -6.7));
    expect(h).toBeGreaterThanOrEqual(0); expect(h).toBeLessThan(1);
    expect(paneHash(12.3, 4.5, -6.7)).not.toBe(paneHash(13.3, 4.5, -6.7));
  });
});

describe('materiaal-override (placements: materiaal)', () => {
  it('pleister bestaat als eigen materiaal', () => {
    expect(PAND_MATERIALS.pleister).toBeTruthy();
    expect(PAND_MATERIALS.natuursteen).toBeTruthy();
  });
  it('alleen het bronmateriaal met een van de kleuren gaat over; zonder kleuren alles', () => {
    const f = materialRemap([{ van: 'natuursteen', naar: 'pleister', kleuren: ['e9e4d6', '#f4f1e8'] }]);
    expect(f('natuursteen', 0xe9, 0xe4, 0xd6)).toBe('pleister');
    expect(f('natuursteen', 0xf4, 0xf1, 0xe8)).toBe('pleister');
    expect(f('natuursteen', 0x5f, 0x5c, 0x58)).toBe('natuursteen'); // plint blijft steen
    expect(f('schrijnwerk', 0xe9, 0xe4, 0xd6)).toBe('schrijnwerk'); // kozijn in dezelfde kleur blijft hout
    const all = materialRemap([{ van: 'schrijnwerk', naar: 'pleister' }]);
    expect(all('schrijnwerk', 1, 2, 3)).toBe('pleister');
  });
  it('geen of ongeldige regels: null of overgeslagen (niet naar glas/neon, niet vanuit glas)', () => {
    expect(materialRemap(undefined)).toBe(null);
    expect(materialRemap([])).toBe(null);
    const warn = [];
    expect(materialRemap([{ van: 'natuursteen', naar: 'glas' }, { van: 'glas', naar: 'pleister' }, { van: 'x', naar: 'pleister' }], (m) => warn.push(m))).toBe(null);
    expect(warn.length).toBe(3);
  });
  it('parsePlacements laat de override op het deel staan', () => {
    const doc = { v: 1, panden: [{ naam: 'p', glb: 'p.glb', delen: [{ knoop: 'k', anker: [0, 0], richting: 0, breedte: 4, materiaal: [{ van: 'natuursteen', naar: 'pleister' }] }] }] };
    expect(parsePlacements(doc)[0].delen[0].materiaal).toEqual([{ van: 'natuursteen', naar: 'pleister' }]);
  });
});

describe('rooktest: public/models', () => {
  const dir = path.resolve(import.meta.dirname, '../public/models');
  const file = path.join(dir, 'placements.json');
  it.skipIf(!fs.existsSync(file))('elke GLB laadt en heeft alle knopen uit placements.json', () => {
    const placements = parsePlacements(JSON.parse(fs.readFileSync(file, 'utf8')), (m) => { throw new Error(m); });
    expect(placements.length).toBeGreaterThan(0);
    for (const p of placements) {
      const glb = readGlb(new Uint8Array(fs.readFileSync(path.join(dir, p.glb))));
      for (const d of p.delen) {
        const node = glb.nodes.find((n) => n.name === d.knoop);
        expect(node, `${p.naam}: knoop ${d.knoop}`).toBeTruthy();
        let maxX = 0;
        for (const pr of node.prims) {
          for (let i = 0; i < pr.positions.length; i += 3) maxX = Math.max(maxX, Math.abs(pr.positions[i]));
          expect(pr.colors.length).toBe(pr.positions.length);
        }
        expect(maxX, `${d.knoop} past (± 1 m) binnen de gevelbreedte`).toBeLessThan(d.breedte / 2 + 1.0);
        for (const pr of node.prims.filter((q) => q.material === 'glas')) {
          const { panes } = glassPanes(pr.positions, pr.normals, pr.indices);
          for (const g of panes) expect(Math.max(...g.half), `${d.knoop}: ruit ${g.centre.map((v) => v.toFixed(1))}`).toBeLessThan(Math.max(d.breedte / 2, 3) + 3); // geen ruit over meerdere ramen heen
        }
      }
    }
  });
  it.skipIf(!fs.existsSync(file))('elke materiaal-override is geldig en raakt vlakken in zijn knoop (elke kleur minstens één)', () => {
    const placements = parsePlacements(JSON.parse(fs.readFileSync(file, 'utf8')));
    let n = 0;
    for (const p of placements) for (const d of p.delen) {
      if (!d.materiaal) continue;
      const warn = [];
      const f = materialRemap(d.materiaal, (m) => warn.push(m));
      expect(warn, `${p.naam}:${d.knoop}`).toEqual([]);
      const glb = readGlb(fs.readFileSync(path.join(dir, p.glb)).buffer);
      const node = glb.nodes.find((x) => x.name === d.knoop);
      const seen = new Set();
      for (const pr of node.prims) for (let i = 0; i < pr.colors.length; i += 3) {
        const [r, g, b] = [pr.colors[i], pr.colors[i + 1], pr.colors[i + 2]];
        if (f(pr.material, r, g, b) !== pr.material) seen.add(`${pr.material}:${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`);
      }
      for (const rule of d.materiaal) for (const k of rule.kleuren ?? []) expect(seen.has(`${rule.van}:${k}`), `${p.naam}:${d.knoop} ${rule.van} ${k}`).toBe(true);
      n++;
    }
    expect(n).toBeGreaterThanOrEqual(0); // overrides zijn optioneel: bakscripts schrijven het juiste materiaal zelf
  });
  it.skipIf(!fs.existsSync(file))('elk HERO_PANDEN-pand (geen generieke 3D-gevel) heeft een gebakken model', () => {
    const placements = parsePlacements(JSON.parse(fs.readFileSync(file, 'utf8')));
    const built = new Set(placements.flatMap((p) => p.delen.map((d) => d.bag)));
    for (const id of HERO_PANDEN) expect(built.has(id), `BAG ${id}`).toBe(true);
  });
});
