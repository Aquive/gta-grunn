// Bronnen voor de interactables-registry (puur): abri-posters en gevels/monumenten. Zie interactables.js voor het itemformaat.
import { ABRI } from '../abri.js';
import { POSTER_W_M, POSTER_H_M } from './abriPosters.js';
import { boardText } from './stopBoard.js';
import { departureText } from './departures.js';
import { createFootprintIndex, facadeAnchors } from './facadeAnchors.js';

/** Lokale abri-offset (lx, lz) en richting (0,±1) → wereld, voor een abri op (ax, az) met draaiing `face` (rad, om y). */
export function abriWorld(ax, az, face, lx, lz) {
  const c = Math.cos(face), s = Math.sin(face);
  return { x: ax + lx * c + lz * s, z: az - lx * s + lz * c, nx: s, nz: c }; // normaal = lokaal +z
}

/**
 * Drie items per abri: reclameposter aan de wegkant (+z), poster aan de achterkant (-z) en de dienstregeling in de abri.
 * @param stops [{name, x, z}], placements [{ax, az, face}] (zelfde index), groundY(x, z)
 */
export function abriItems(stops, placements, groundY, getHours = null) {
  const { vitrine: V, info: I } = ABRI;
  const off = V.d / 2 + 0.003, out = [];
  stops.forEach((s, i) => {
    const pl = placements[i];
    if (!pl) return;
    const name = s.name || 'bushalte';
    const posterInfo = () => ({
      titel: `Reclameposter bij halte ${name}`,
      omschrijving: `Abri-reclamevitrine (${(POSTER_W_M * 100).toFixed(1).replace('.', ',')} × ${Math.round(POSTER_H_M * 100)} cm) aan de bushalte ${name}. De affiches zijn illustratief en geen echte campagne.`,
      bouwjaar: null, architect: null, rijksmonument: null, bron: 'GTA Grunn (affiches uit public/abri of eigen ontwerp)', licentie: 'eigen of aangeleverd materiaal',
    });
    const sides = [
      { tag: 'v', lx: V.x, lz: V.z + off, sign: 1 },
      { tag: 'a', lx: V.x, lz: V.z - off, sign: -1 },
    ];
    for (const sd of sides) {
      const w = abriWorld(pl.ax, pl.az, pl.face, sd.lx, sd.lz);
      out.push({
        id: `abri:${i}:${sd.tag}`, x: w.x, z: w.z, y: groundY(w.x, w.z), nx: w.nx * sd.sign, nz: w.nz * sd.sign,
        label: `Abri ${name}`, verb: 'Bekijk poster', kind: 'poster', range: 3.2,
        framing: { dist: 2.2, height: 1.0, lookY: V.y0 + V.h / 2, fov: 50 }, info: posterInfo,
      });
    }
    const w = abriWorld(pl.ax, pl.az, pl.face, I.x, I.z + 0.04);
    out.push({
      id: `abri:${i}:i`, x: w.x, z: w.z, y: groundY(w.x, w.z), nx: w.nx, nz: w.nz,
      label: `dienstregeling ${name}`, verb: 'Bekijk', kind: 'dienstregeling', range: 3,
      framing: { dist: 1.6, height: 1.45, lookY: I.y0 + I.h / 2, fov: 50 },
      info: () => ({
        titel: `Dienstregeling halte ${name}`, omschrijving: s.board?.length ? `${getHours ? `${departureText(s.board, getHours(), { seed: name })}\n\n` : ''}${boardText(s.board)}\n\nHaltenaam, lijnen, bestemmingen en frequenties volgen de openbare vervoerdata (OpenOV GTFS).` : `Vertrektijden en netkaart bij de bushalte ${name}. Haltenaam en lijnen volgen de openbare vervoerdata.`,
        bouwjaar: null, architect: null, rijksmonument: null, bron: 'OpenOV GTFS / OpenStreetMap', licentie: 'CC0 / ODbL',
      }),
    });
  });
  return out;
}

/**
 * Items langs de gevels van alle panden waar `infoApi.infoForBuilding(b)` iets voor heeft (monument, landmark, Wikidata).
 * @param infoApi {infoForBuilding(b)}, groundY(x, z)
 */
export function facadeItems(buildings, infoApi, groundY) {
  const index = createFootprintIndex(buildings);
  const out = [];
  for (const b of buildings) {
    if (!(b.footprint?.length >= 4)) continue;
    const info0 = infoApi.infoForBuilding(b);
    if (!info0?.titel) continue;
    const h = b.height ?? 10;
    const framing = { dist: Math.max(6, Math.min(14, 5 + h * 0.25)), height: 1.7, lookY: Math.max(3, Math.min(10, h * 0.45)), fov: 62 };
    facadeAnchors(b, index).forEach((a, k) => out.push({
      id: `gevel:${b.id}:${k}`, x: a.x, z: a.z, y: groundY(a.x, a.z), nx: a.nx, nz: a.nz,
      label: info0.titel, verb: 'Bekijk', kind: b.monument ? 'monument' : 'gevel', range: 4, framing,
      info: () => infoApi.infoForBuilding(b),
    }));
  }
  return out;
}
