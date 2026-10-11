// AHN (Actueel Hoogtebestand Nederland, AHN4 via de PDOK-WCS) — pure helpers, geen netwerk.
// De WCS levert GeoTIFF: float32, Deflate, floating-point predictor (3), in strips. decodeTiff leest precies dat
// (plus ongecomprimeerd), met een meegegeven inflate (node:zlib.inflateSync), zodat dit bestand zonder node draait.
// Hoogtes zijn m t.o.v. NAP; 'geen data' (water, gebouw in het DTM) wordt NaN.

import { toRD } from './rd.js';
import { ORIGIN } from './coords.js';
import { quayEdges } from './bridges.js';

export const AHN_WCS = 'https://service.pdok.nl/rws/ahn/wcs/v1_0';
export const AHN_CELL = 0.5; // m per pixel (dtm_05m / dsm_05m)
/**
 * Boezempeilen (streefpeil, m NAP) rond de stad Groningen. Twee boezems, gescheiden door sluizen (o.a. de
 * Oostersluis); de precieze grens in de stad is niet uit een bron gehaald maar uit AHN afgeleid (zie boezemNap):
 * - Eems(-Dollard)boezem, +0,55: Diepenring, Eemskanaal, Winschoterdiep, noordelijk Noord-Willemskanaal en het
 *   stadsdeel van het Reitdiep (Hunze en Aa's, KRW-achtergronddocument Eemskanaal-Winschoterdiep, §2.5: "De
 *   Diepenring en de noordelijke delen van Noord-Willemskanaal, Drentsche Aa en de Hunze hebben hetzelfde peil. Het
 *   streefpeil voor de Eemsboezem is een vast peil van NAP+0,55 m"; Groningen Seaports: Kanaalpeil NAP +0,53 m).
 * - Electraboezem (Noorderzijlvest), −0,93: Van Starkenborghkanaal, Hoendiep, Reitdiep buiten de stad
 *   (Wikipedia "Van Starkenborghkanaal": Electrapeil −0,93 m NAP, tussen sluis Gaarkeuken en de Oostersluis).
 * Controle met AHN4: DTM-punten op het water van het Van Starkenborghkanaal liggen op −0,95…−0,90 m NAP; kades
 * langs het Hoendiep en het kanaal liggen op NAP +0,0…+0,8 (dus niet op de Eemsboezem), die in de Diepenring op
 * +1,6…+3,5.
 */
export const BOEZEM_NAP = Object.freeze({ eems: 0.55, electra: -0.93 });
/** Oud standaardpeil (Electraboezem); blijft als export voor bestaande aanroepen. */
export const WATER_NAP = BOEZEM_NAP.electra;
/**
 * Boezempeil (m NAP) op lokaal punt (x, z) (x oost, z zuid, oorsprong Grote Markt). Grens benaderd met de AHN-kades:
 * west van de Westerhaven (x < −625: Hoendiep), noord van de Diepenring (z < −420: Van Starkenborghkanaal) en het
 * kanaal ten noordoosten van de Oosterhaven (x > 560, z < −60, richting Oostersluis) zijn Electra; de rest Eems.
 */
export function boezemNap(x, z) {
  if (x < -625 || z < -420 || (x > 560 && z < -60)) return BOEZEM_NAP.electra;
  return BOEZEM_NAP.eems;
}

/** GetCoverage-URL voor een RD-venster [x0, y0, x1, y1] (m) van `coverage` (dtm_05m | dsm_05m). */
export function coverageUrl(coverage, [x0, y0, x1, y1]) {
  return `${AHN_WCS}?SERVICE=WCS&REQUEST=GetCoverage&VERSION=2.0.1&COVERAGEID=${coverage}`
    + `&FORMAT=image/tiff&SUBSET=x(${x0},${x1})&SUBSET=y(${y0},${y1})`;
}

/**
 * Minimale GeoTIFF-lezer: { width, height, data: Float32Array (rij 0 = noord), nodata }.
 * `inflate(Uint8Array) → Uint8Array` is alleen nodig bij Deflate (compressie 8/32946).
 */
export function decodeTiff(buf, inflate) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const le = dv.getUint16(0) === 0x4949;
  if (!le && dv.getUint16(0) !== 0x4d4d) throw new Error('geen TIFF');
  const u16 = (o) => dv.getUint16(o, le), u32 = (o) => dv.getUint32(o, le);
  if (u16(2) !== 42) throw new Error('geen klassieke TIFF');
  const ifd = u32(4), n = u16(ifd), tags = new Map();
  const SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8, 16: 8 };
  for (let i = 0; i < n; i++) {
    const e = ifd + 2 + i * 12, tag = u16(e), type = u16(e + 2), count = u32(e + 4);
    const size = (SIZE[type] ?? 1) * count, off = size <= 4 ? e + 8 : u32(e + 8);
    const vals = [];
    if (type === 2) { tags.set(tag, new TextDecoder().decode(bytes.subarray(off, off + count)).replace(/\0+$/, '')); continue; }
    for (let k = 0; k < Math.min(count, 1 << 16); k++) {
      if (type === 3) vals.push(u16(off + k * 2));
      else if (type === 4) vals.push(u32(off + k * 4));
      else if (type === 12) vals.push(dv.getFloat64(off + k * 8, le));
      else if (type === 11) vals.push(dv.getFloat32(off + k * 4, le));
      else vals.push(bytes[off + k]);
    }
    tags.set(tag, vals);
  }
  const width = tags.get(256)[0], height = tags.get(257)[0];
  const bits = tags.get(258)?.[0] ?? 8, fmt = tags.get(339)?.[0] ?? 1, comp = tags.get(259)?.[0] ?? 1;
  const pred = tags.get(317)?.[0] ?? 1, spp = tags.get(277)?.[0] ?? 1;
  if (bits !== 32 || fmt !== 3 || spp !== 1) throw new Error(`TIFF-formaat niet ondersteund (bits ${bits}, fmt ${fmt}, spp ${spp})`);
  if (tags.has(322)) throw new Error('getegelde TIFF niet ondersteund');
  const offs = tags.get(273), counts = tags.get(279), rps = tags.get(278)?.[0] ?? height;
  const data = new Float32Array(width * height);
  const rowBytes = width * 4;
  for (let s = 0; s < offs.length; s++) {
    let chunk = bytes.subarray(offs[s], offs[s] + counts[s]);
    if (comp === 8 || comp === 32946) {
      if (!inflate) throw new Error('Deflate-TIFF zonder inflate');
      chunk = inflate(chunk);
    } else if (comp !== 1) throw new Error(`TIFF-compressie ${comp} niet ondersteund`);
    const rows = Math.min(rps, height - s * rps);
    for (let r = 0; r < rows; r++) {
      const y = s * rps + r, row = chunk.subarray(r * rowBytes, (r + 1) * rowBytes);
      if (pred === 3) {
        const tmp = Uint8Array.from(row);
        for (let i = 1; i < rowBytes; i++) tmp[i] = (tmp[i] + tmp[i - 1]) & 0xff;
        const view = new DataView(new ArrayBuffer(4));
        for (let x = 0; x < width; x++) {
          for (let b = 0; b < 4; b++) view.setUint8(b, tmp[b * width + x]); // big-endian bytevolgorde per vlak
          data[y * width + x] = view.getFloat32(0, false);
        }
      } else {
        const rv = new DataView(row.buffer, row.byteOffset, row.byteLength);
        for (let x = 0; x < width; x++) data[y * width + x] = rv.getFloat32(x * 4, le);
      }
    }
  }
  const nd = tags.get(42113);
  const nodata = typeof nd === 'string' ? Number(nd) : NaN;
  for (let i = 0; i < data.length; i++) {
    const v = data[i];
    if (!Number.isFinite(v) || v === nodata || Math.abs(v) > 1e30) data[i] = NaN;
  }
  return { width, height, data, nodata };
}

/** Raster met RD-venster: hoogte (m NAP of NaN) op RD-punt (x, y), dichtstbijzijnde pixel. */
export function rasterSampler({ width, height, data }, [x0, y0, x1, y1]) {
  const sx = (x1 - x0) / width, sy = (y1 - y0) / height;
  return (x, y) => {
    const i = Math.floor((x - x0) / sx), j = Math.floor((y1 - y) / sy);
    if (i < 0 || j < 0 || i >= width || j >= height) return NaN;
    return data[j * width + i];
  };
}

/** Kwantiel q (0..1) van de eindige waarden, of NaN. */
export function quantile(values, q) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return NaN;
  const p = (v.length - 1) * q, i = Math.floor(p), f = p - i;
  return i + 1 < v.length ? v[i] + (v[i + 1] - v[i]) * f : v[i];
}

// --- kalibratie (build-city): kadehoogte, oevertype en brughoogte uit AHN ---


const R_EARTH = 6371000, DEG = Math.PI / 180;
/** Lokale meters (project() rond ORIGIN: x oost, z zuid) → RD (EPSG:28992). */
export function localToRD(x, z, origin = ORIGIN) {
  const lat = origin.lat - z / (R_EARTH * DEG), lon = origin.lon + x / (R_EARTH * DEG * Math.cos(origin.lat * DEG));
  return toRD(lat, lon);
}

/** Tegels van 250 m (RD-raster) voor de cache: .cache/ahn/<cov>_<tx>_<ty>.tif */
export const AHN_TILE = 250;
export const tileName = (cov, tx, ty) => `${cov}_${tx}_${ty}.tif`;
export const tileWindow = (tx, ty) => [tx * AHN_TILE, ty * AHN_TILE, (tx + 1) * AHN_TILE, (ty + 1) * AHN_TILE];
/** Tegelnummers ['tx,ty'] die RD-punten (± pad m) raken. */
export function tilesFor(rdPoints, pad = 20) {
  const out = new Set();
  for (const { x, y } of rdPoints) {
    for (const dx of [-pad, pad]) for (const dy of [-pad, pad]) out.add(`${Math.floor((x + dx) / AHN_TILE)},${Math.floor((y + dy) / AHN_TILE)}`);
  }
  return [...out].map((k) => k.split(',').map(Number));
}

/**
 * Meetpunten langs alle kadestroken: { x, z, nx, nz, wi, ei } (water- en quayEdges-index). Elke strook ≥ 2 m
 * krijgt minstens zijn midden, lange stroken om de `step` m.
 */
export function quayProbes(waters, step = 12) {
  const out = [];
  waters.forEach((w, wi) => {
    quayEdges(w).forEach((e, ei) => {
      const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]);
      if (len < 2) return;
      const n = Math.max(1, Math.round(len / step));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        out.push({ x: e.a[0] + (e.b[0] - e.a[0]) * t, z: e.a[1] + (e.b[1] - e.a[1]) * t, nx: e.nx, nz: e.nz, wi, ei });
      }
    });
  });
  return out;
}

/** Mediaan van 5 monsters (midden + 4 op 0,5 m) van sampler(x, z); NaN als er < 3 geldig zijn. */
export function med5(sample, x, z) {
  const v = [sample(x, z), sample(x + 0.5, z), sample(x - 0.5, z), sample(x, z + 0.5), sample(x, z - 0.5)].filter(Number.isFinite);
  return v.length >= 3 ? quantile(v, 0.5) : NaN;
}

/**
 * Eén kadepunt: dtm(x, z) in lokale meters → m NAP of NaN. Geeft { drop, kind } met drop = kadehoogte − boezempeil
 * (m; boezemNap op het kadepunt) en kind 't' (talud: de grond zakt naar het water toe) of 'w' (muur: vlak tot de rand), of null zonder data.
 */
export function measureQuay(p, dtm, waterNap = boezemNap(p.x, p.z)) {
  const at = (d) => med5(dtm, p.x + p.nx * d, p.z + p.nz * d);
  const h1 = at(1), h3 = at(3), h6 = at(6);
  const top = Number.isFinite(h6) ? h6 : Number.isFinite(h3) ? h3 : h1;
  if (!Number.isFinite(top)) return null;
  let kind = 'w';
  if (Number.isFinite(h1) && (top - h1 > 0.5 || h1 - waterNap < 0.6)) kind = 't';
  return { drop: top - waterNap, kind };
}

/**
 * Hoogte (m) van het brugdek boven de kade: mediaan DSM op de hartlijn boven het water minus `quayNap` (mediaan
 * DTM van de kades 20–70 m rond de brug). In de spelwereld liggen kades en straten allebei op 0, dus de kade is de
 * juiste referentie: de straten die op een brug aansluiten liggen in Groningen zelf al hoger dan de kades.
 * Zonder kademeting: de aanrijroute 25–50 m voorbij het dek. NaN zonder (zinnige) data.
 */
export function measureBridge(br, dsm, dtm, quayNap = NaN) {
  const c = Math.cos(br.rot), s = Math.sin(br.rot);
  const pt = (a, b) => [br.x + a * c - b * s, br.z + a * s + b * c];
  const half = Math.max(0.5, br.length / 2 - 2.5);
  const deck = [], street = [];
  for (let a = -half; a <= half + 1e-9; a += 0.5) for (const b of [0, br.width / 4, -br.width / 4]) deck.push(dsm(...pt(a, b)));
  let ref = quayNap;
  if (!Number.isFinite(ref)) {
    for (let a = br.length / 2 + 25; a <= br.length / 2 + 50; a += 2) for (const sgn of [1, -1]) street.push(dtm(...pt(sgn * a, 0)));
    ref = quantile(street, 0.5);
  }
  const H = quantile(deck, 0.5) - ref;
  return Number.isFinite(H) && H > 0.1 && H < 10 ? H : NaN;
}

/**
 * Kalibratie van de hele stad: { quayDrop: [[x, z, drop]], banks: Map(wi → string), bridgeH: [H|NaN], stats }.
 * banks: per quayEdges-index 't' / 'w' (meerderheid van de meetpunten) of '?' zonder meting.
 */
export function calibrate(city, { dtm, dsm }, { step = 12, thin = 20 } = {}) {
  const probes = quayProbes(city.water ?? [], step);
  const votes = new Map(), drops = [], seen = new Set();
  let measured = 0;
  for (const p of probes) {
    const m = measureQuay(p, dtm);
    if (!m) continue;
    measured++;
    const k = `${p.wi}:${p.ei}`, v = votes.get(k) ?? { t: 0, w: 0 };
    v[m.kind]++; votes.set(k, v);
    const cell = `${Math.floor(p.x / thin)},${Math.floor(p.z / thin)}`;
    if (seen.has(cell)) continue;
    seen.add(cell);
    drops.push([Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10, Math.round(m.drop * 100) / 100]);
  }
  const banks = new Map();
  (city.water ?? []).forEach((w, wi) => {
    const n = quayEdges(w).length;
    let s = '', any = false;
    for (let ei = 0; ei < n; ei++) {
      const v = votes.get(`${wi}:${ei}`);
      if (!v) { s += '?'; continue; }
      any = true;
      s += v.t > v.w ? 't' : 'w';
    }
    if (any) banks.set(wi, s);
  });
  const quayAt = probes.map((p) => ({ x: p.x, z: p.z, h: med5(dtm, p.x + p.nx * 4, p.z + p.nz * 4) })).filter((q) => Number.isFinite(q.h));
  const bridgeH = (city.bridges ?? []).map((br) => {
    if (!dsm) return NaN;
    const near = quayAt.filter((q) => { const d = Math.hypot(q.x - br.x, q.z - br.z); return d > 20 && d < 70; }).map((q) => q.h);
    return measureBridge(br, dsm, dtm, near.length >= 4 ? quantile(near, 0.5) : NaN);
  });
  return { quayDrop: drops, banks, bridgeH, stats: { probes: probes.length, measured, drops: drops.length, bridges: bridgeH.filter(Number.isFinite).length } };
}
