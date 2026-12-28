import { describe, it, expect } from 'vitest';
import {
  bearing, angleDiff, vfovFromH, hfovFromV, footprintEdges, streetFacades, queryPoints, shotParams, usable, standpunt,
  metadataUrl, imageUrl, redact, panoLink, imageFile, metaKey, parseMetadata, budget, bronRegel, compass, SV_MAX_FOV,
} from '../src/lib/streetview.js';

// Pand 10 m breed, 8 m diep; straat (benoemd) loopt oost-west 6 m ten zuiden van de voorgevel (z = 0).
const FP = [[0, -8], [10, -8], [10, 0], [0, 0]];
const ROAD = { name: 'Teststraat', a: [-50, 6], b: [50, 6] };
const nearestRoad = (x, z, maxDist) => {
  const d = Math.abs(z - 6);
  return x > -50 && x < 50 && d <= maxDist ? ROAD : null;
};

describe('streetview: geometrie', () => {
  it('kompaskoers: noord 0, oost 90, zuid 180 (z = zuid)', () => {
    expect(bearing([0, 0], [0, -5])).toBeCloseTo(0);
    expect(bearing([0, 0], [5, 0])).toBeCloseTo(90);
    expect(bearing([0, 0], [0, 5])).toBeCloseTo(180);
    expect(bearing([0, 0], [-5, 0])).toBeCloseTo(270);
    expect(angleDiff(350, 10)).toBeCloseTo(-20);
  });

  it('fov h ↔ v bij 4:3', () => {
    expect(vfovFromH(90)).toBeCloseTo(73.74, 1);
    expect(hfovFromV(vfovFromH(70))).toBeCloseTo(70);
  });

  it('buitennormaal wijst naar buiten, ook bij omgekeerde omloop en gesloten ring', () => {
    for (const fp of [FP, [...FP].reverse(), [...FP, FP[0]]]) {
      const front = footprintEdges(fp).find((e) => Math.abs(e.mid[1]) < 1e-9 && Math.abs(e.mid[0] - 5) < 1e-9);
      expect(front.normal[0]).toBeCloseTo(0);
      expect(front.normal[1]).toBeCloseTo(1);
    }
  });

  it('streetFacades: alleen de voorgevel kijkt naar de straat', () => {
    const f = streetFacades(FP, nearestRoad);
    expect(f).toHaveLength(1);
    expect(f[0].road).toBe('Teststraat');
    expect(f[0].len).toBe(10);
    expect(f[0].mid).toEqual([5, 0]);
    expect(f[0].roadDist).toBe(6);
  });

  it('streetFacades: getrapte gevel wordt één lijn, gedeelde muur valt af', () => {
    const stepped = [[0, -8], [10, -8], [10, 0], [6, 0], [6, 0.3], [0, 0.3]];
    const f = streetFacades(stepped, nearestRoad, { minLen: 2 });
    const front = f.find((x) => x.road === 'Teststraat' && x.len > 9);
    expect(front).toBeTruthy();
    // buurpand rechts: het punt 1 m vóór de oostmuur ligt in een ander pand
    const g = streetFacades(FP, (x, z, m) => (x > 10 ? { name: 'Zijstraat', a: [11.5, -50], b: [11.5, 50] } : nearestRoad(x, z, m)), { occupied: (x) => x > 10 });
    expect(g.map((x) => x.road)).toEqual(['Teststraat']);
  });

  it('queryPoints: recht vóór de gevel op 8..15 m, schuin ±25°', () => {
    const [f] = streetFacades(FP, nearestRoad);
    const q = queryPoints(f, { schuin: true });
    expect(q[0]).toEqual({ tag: 'recht', x: 5, z: 8 });
    expect(q).toHaveLength(3);
    expect(q[1].x).toBeLessThan(5);
    expect(q[2].x).toBeGreaterThan(5);
    expect(queryPoints({ ...f, roadDist: 30 })[0].z).toBe(15);
  });

  it('shotParams: frontaal, heading noord, fov past op de gevel', () => {
    const [f] = streetFacades(FP, nearestRoad);
    const s = shotParams([5, 8], f, 9);
    expect(s.heading).toBe(0);
    expect(s.angle).toBe(0);
    expect(s.dist).toBe(8);
    expect(s.fov).toBeGreaterThan(2 * Math.atan(5 / 8) * 180 / Math.PI);
    expect(s.fov).toBeLessThanOrEqual(SV_MAX_FOV);
    expect(s.pitch).toBeGreaterThan(0); // 9 m hoog, camera op 2,5 m
    expect(s.vfov).toBeCloseTo(vfovFromH(s.fov), 0);
    expect(usable(s)).toBe(true);
  });

  it('shotParams: schuin standpunt geeft een hoek en hoge panden worden afgesneden gemeld', () => {
    const [f] = streetFacades(FP, nearestRoad);
    const s = shotParams([20, 8], f, 9);
    expect(s.angle).toBeGreaterThan(40);
    expect(usable(s)).toBe(false);
    expect(shotParams([5, 3], f, 40).cropped).toBe(true);
  });

  it('standpunt: foto-regel met campos op camerahoogte en verticale fov', () => {
    const line = standpunt(1, 'streetview/123/abc_h0_p10_f90.jpg', [5, 8], { heading: 0, pitch: 0, vfov: 73.7 });
    expect(line).toBe('1 foto:streetview/123/abc_h0_p10_f90.jpg campos=5,2.5,8 look=5,2.5,-2 fov=73.7');
  });
});

describe('streetview: verzoeken (zonder netwerk)', () => {
  it('metadata- en beeld-URL: officiële API, outdoor, 640×480, sleutel alleen als meegegeven', () => {
    const m = metadataUrl({ lat: 53.2194, lng: 6.5665, radius: 20 });
    expect(m.startsWith('https://maps.googleapis.com/maps/api/streetview/metadata?')).toBe(true);
    expect(m).toContain('source=outdoor');
    expect(m).toContain('radius=20');
    expect(m).toContain('key=***');
    const i = imageUrl({ pano: 'abc', heading: 10, pitch: 5, fov: 80 }, 'GEHEIM');
    expect(i).toContain('size=640x480');
    expect(i).toContain('pano=abc');
    expect(i).toContain('return_error_code=true');
    expect(redact(i, 'GEHEIM')).not.toContain('GEHEIM');
    expect(redact('fout bij https://x?key=AIzaXYZ&y=1')).toBe('fout bij https://x?key=***&y=1');
  });

  it('panoLink, bestandsnaam, cachesleutel en bronregel', () => {
    const shot = { pano: 'CAoSL+x', heading: 0, pitch: 10, fov: 90, date: '2023-05' };
    expect(panoLink(shot)).toBe('https://www.google.com/maps/@?api=1&map_action=pano&pano=CAoSL%2Bx&heading=0&pitch=10&fov=90');
    expect(imageFile(shot)).toBe('CAoSL_x_h0_p10_f90.jpg');
    expect(metaKey({ lat: 53.219412, lng: 6.566512 })).toBe('53.21941_6.56651_r20_outdoor');
    expect(bronRegel(shot)).toContain('2023-05');
    expect(bronRegel(shot)).toContain('kijkt N');
    expect(compass(135)).toBe('ZO');
  });

  it('parseMetadata', () => {
    expect(parseMetadata({ status: 'OK', pano_id: 'p', date: '2022-06', location: { lat: 1, lng: 2 }, copyright: '© Google' }))
      .toEqual({ ok: true, status: 'OK', pano: 'p', date: '2022-06', lat: 1, lng: 2, copyright: '© Google' });
    expect(parseMetadata({ status: 'ZERO_RESULTS' }).ok).toBe(false);
  });

  it('budget: harde limiet', () => {
    const b = budget(2);
    b.take(); b.take();
    expect(b.used).toBe(2);
    expect(() => b.take()).toThrow(/limiet/);
  });
});
