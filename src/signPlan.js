// Plaatsing van de gevelborden (puur ten opzichte van de DOM: tekstmaat komt van buiten). Uit signs.js gehaald zodat
// tests/signClear.test.js dezelfde plaatsing over de hele stad kan doen als het spel.
import { placeSign, placeSignOnEdge, SIGN_Y, SIGN_OFFSET } from './lib/signPlacement.js';
import { resolveStyle, signSize, applyCase, unit } from './lib/brandStyles.js';
import { dedupeSigns, signRect } from './lib/signDedupe.js';
import { wallSegments, bulgeSegments, createSegmentIndex, liftSign } from './lib/signFront.js';
import { streetSides } from './streetstyles.js';
import { signStyleWithSpec, posFraction } from './lib/streetRef.js';
import { FLAT_BOTTOM, reliefSegments, reliefShift } from './lib/signClear.js';
import { reliefOfCity, kitOfCity } from './signObstacles.js';

export const BLADE_TOP = 4.55; // bovenkant uithangbord (m), tenzij het bord hoger moet om boven de luifels (AWNING_TOP) te blijven
export const BLADE_GAP = 0.3; // afstand gevel → bord
export const SIDE_MARGIN = 0.06; // m: extra breedte in de passing (3 cm per kant)
export const BAK_MIN = 0.04; // m: vanaf deze lift staat het bord op een zichtbare bordbak
export const BAK_MAX = 1.0; // m: grootste diepte van een bordbak (bord vóór een erker/portiek, op een bak van die diepte)
export const BLADE_PLATE = 0.05; // muurplaat van het uithangbord tegen de gevel
// verticale uitwijkstappen (m, alleen omhoog) als een bord op zijn plek nergens vrij van lijsten staat
const RISE_STEPS = [0.15, 0.3, 0.45, 0.6, 0.8, 1.0, 1.3, 1.6];

/**
 * Plaatst alle borden: positie, maat, hoogte, afstand voor de gevel; ontdubbeld.
 * `clear` (standaard aan): bordvrije zone (lib/signClear.js): bord boven de luifels (FLAT_BOTTOM / uithangbord erboven), vóór de
 * lijsten van de 3D-gevels (lift), anders omhoog uitwijken; uit = gedrag van vóór de fix (voor de A/B-telling in de test).
 * @param {{measure: (text: string, style: object) => number, extraWalls?: object[]}} io  measure = tekstbreedte in em; extraWalls = modelSegments
 * @returns {{kept: object[], frontIndex: Map, stats: object}}
 */
export function planSigns(city, positions, { measure, clear = true, relief = null, kit = null, extraWalls = null } = {}) {
  const pois = city.pois ?? [];
  const roads = (city.roads ?? []).filter((r) => r.group === 'road' || r.group === 'pedestrian');
  const stats = { bak: 0, placed: 0, skipped: 0, capped: 0, blades: 0, brands: 0, blocked: 0, lifted: 0, shifted: 0, reliefLifted: 0, risen: 0 };
  const flatBottom = clear ? FLAT_BOTTOM : 3.5;
  const cands = [];
  const obstacles = positions ? wallSegments(positions, city.buildings, 1) : [];
  if (clear && extraWalls) for (const w of extraWalls) obstacles.push(w); // gebakken panden: uitsteeksels van het model vóór buurborden (lus, geen spread: tienduizenden wanden → stack overflow)
  for (const b of city.buildings) { // Waagstraat-erkers (streetstyles.js): halve cilinders r 1,6 + banden r 1,75
    if (b.landmark || b.pand3d) continue; // gebakken panden: geen generator-erkers
    for (const side of streetSides(b.footprint, city.roads, 'Waagstraat', { maxDist: 8, minLen: 5 })) {
      const h = Math.max(4, b.height ?? 9), n = Math.max(1, Math.round(side.len / 8));
      const ux = (side.bx - side.ax) / side.len, uz = (side.bz - side.az) / side.len;
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) / n) * side.len;
        obstacles.push(...bulgeSegments(side.ax + ux * t, side.az + uz * t, side.nx, side.nz, 1.75, 0.5, h - 0.5));
      }
    }
  }
  const frontIndex = createSegmentIndex(obstacles);
  // lijsten van de 3D-gevels als extra muurstukken voor de borden (niet voor muurreclames: frontIndex blijft puur muren)
  let signIndex = frontIndex, bladeIndex = frontIndex;
  if (clear) {
    const rel = [...(relief ?? reliefOfCity(city)), ...(kit ?? kitOfCity(city))]; // lijsten + erkers/portieken/balkons
    const flat = [...obstacles], blade = [...obstacles];
    for (const { pl, boxes } of rel) {
      flat.push(...reliefSegments(pl, boxes, reliefShift(SIGN_OFFSET))); // plat bord op SIGN_OFFSET voor de gevel
      blade.push(...reliefSegments(pl, boxes, reliefShift(BLADE_PLATE + BLADE_GAP))); // uithangbord begint 30 cm voor de muurplaat
    }
    signIndex = createSegmentIndex(flat);
    bladeIndex = createSegmentIndex(blade);
    stats.reliefPanden = rel.length;
  }
  const wallOnly = clear ? frontIndex : null;
  for (const [i, poi] of pois.entries()) {
    if (poi.pand3d) continue; // gebakken pand (src/panden.js): letters zitten in het model
    const s = poi.srEdge ? placeSignOnEdge(poi, poi.srEdge) : placeSign(poi, city.buildings, roads); // spec: straat- of zijgevel
    if (!s) { stats.skipped++; continue; }
    const style = signStyleWithSpec(resolveStyle(poi.name, poi.kind, s.bouwjaar), poi.sr); // straatreferentie: kleuren/vorm uit het beeld
    const text = applyCase(poi.name, style.caps);
    const { w: w0, h } = signSize(style, measure(text, style), s.edgeLen);
    const blade = style.mount === 'blade';
    // zijdelings verschoven uithangbord (deterministisch), binnen de gevel
    const room = Math.max(0, s.edgeLen / 2 - 0.6);
    // spec-positie (links/midden/rechts gezien vanaf de straat) gaat voor; een tweede spec-bord zonder positie: uithangbord aan de rand
    const specPos = poi.sr?.pos ?? (poi.srExtra && blade ? 'links' : null);
    const alongPref = specPos != null && poi.srEdge ? (posFraction(specPos, poi.srEdge) - 0.5) * s.edgeLen
      : blade ? (unit(poi.name, 'bladepos') * 2 - 1) * Math.min(room, 2.5) : 0;
    // tweede plat spec-bord van een pand (gevelletters boven de puinaam): een rij hoger
    const yc = Math.max(SIGN_Y, flatBottom + h / 2) + (poi.srExtra && !blade ? h + 0.25 : 0);
    // uithangbord: onderkant altijd boven de luifels (AWNING_TOP), ook bij een hoog bord
    let y1 = blade ? (clear ? Math.max(BLADE_TOP, flatBottom + h) : BLADE_TOP) : yc + h / 2, y0 = y1 - h;
    // vóór het voorste muurvlak (erker, vooruitspringend buurpand, lijst): schuif langs de gevel of zet het bord naar voren
    const base = { x: s.mx, z: s.mz, nx: s.nx, nz: s.nz, tx: s.tx, tz: s.tz };
    const margin = clear && !blade ? SIDE_MARGIN : 0; // 3 cm lucht naast een uitsteeksel (zijwand van erker/portiek)
    const idx = blade ? bladeIndex : signIndex;
    const place = (yy0, yy1) => liftSign(idx, base, { w: w0 + margin, y0: yy0, y1: yy1, edgeLen: s.edgeLen, alongPref, blade });
    let fit = place(y0, y1);
    if (!fit && clear) { // overal een lijst voor: omhoog uitwijken naar een vrij stuk gevel
      for (const dy of RISE_STEPS) { const f = place(y0 + dy, y1 + dy); if (f) { fit = f; y0 += dy; y1 += dy; stats.risen++; break; } }
    }
    if (!fit && clear && !blade) { // tussen/boven de elementen past het niet: vóór het uitsteeksel op een bordbak (signs.js tekent de bak)
      fit = liftSign(signIndex, base, { w: w0 + margin, y0, y1, edgeLen: s.edgeLen, alongPref, blade, maxFront: BAK_MAX });
    }
    if (!fit) { stats.blocked++; continue; }
    if (wallOnly && !blade && fit.lift > 0) { // lift door lijst (niet door muur)? alleen voor de telling
      const wl = liftSign(wallOnly, base, { w: w0, y0, y1, edgeLen: s.edgeLen, alongPref: fit.along, blade });
      if (!wl || wl.lift + 1e-6 < fit.lift) stats.reliefLifted++;
    }
    const dist = (blade ? BLADE_PLATE : SIGN_OFFSET) + fit.lift; // uithangbord: muurplaat tegen de gevel
    const w = fit.w - margin; // evt. versmald naast een uitsteeksel
    const cx = s.mx + s.nx * dist, cz = s.mz + s.nz * dist;
    if (fit.lift > 0) stats.lifted++;
    if (clear && !blade && fit.lift > BAK_MIN) stats.bak++;
    if (fit.along !== alongPref) stats.shifted++;
    cands.push({ ...s, cx, cz, lift: fit.lift, id: i, poi, style, text, w, h, blade, along: fit.along, y0, y1, brand: !!style.brand });
  }
  // extra spec-borden van één pand (gevelletters + uithangbord, zijgevel) mogen naast elkaar: buiten de ontdubbeling
  const extra = cands.filter((c) => c.poi.srExtra || c.poi.srDup);
  const kept = [...dedupeSigns(cands.filter((c) => !(c.poi.srExtra || c.poi.srDup))), ...extra];
  stats.deduped = cands.length - kept.length;
  stats.specExtra = extra.length;
  stats.liftHist = { '0': 0, '<=0.1': 0, '<=0.2': 0 };
  for (const c of kept) { const l = (c.cx - c.mx) * c.nx + (c.cz - c.mz) * c.nz - (c.blade ? BLADE_PLATE : SIGN_OFFSET); stats.liftHist[l < 0.005 ? '0' : l <= 0.105 ? '<=0.1' : '<=0.2']++; }
  return { kept, frontIndex, stats };
}

export { signRect };
