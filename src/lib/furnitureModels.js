// Geometrie van het straatmeubilair (lantaarns, bankjes, prullenbak): kleine, in meters gemodelleerde stukken met
// vertexkleuren, per model samengevoegd tot één niet-geïndexeerde BufferGeometry (position, normal, color).
// Gebruikt door props.js (lantaarns) en furniture.js (banken, prullenbak). Lokaal: +x = armrichting (lantaarns), +z = zitrichting (banken).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lampGlowColour } from './lampTypes.js';

/** Kleur van het gloeiende deel van een lantaarn: r = 1 exact; de shader zet emissive alleen aan waar vertexkleur.r ≥ 0.99. */
export const GLOW_COLOUR = '#ffffff';
const GLOW = '#ffffff';
/** Gloeiende vertexkleur per lichttype (r = 1; g/b = kleurtemperatuur, lib/lampTypes.js). */
const glow = (type) => { const [r, g, b] = lampGlowColour(type); return new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace); };
const GLOW_CLASSIC = glow('classic'), GLOW_MODERN = glow('modern'), GLOW_HIGHWAY = glow('highway'), GLOW_GEVEL = glow('gevel');

function paint(geo, colour) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  const c = colour?.isColor ? colour : new THREE.Color(colour), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
/** Haalt driehoeken met (bijna) nul oppervlak weg (draaiprofielen met punten op de as). Verwacht een niet-geïndexeerde geometrie. */
function dropDegenerate(g) {
  const pos = g.attributes.position.array, keep = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let t = 0; t < pos.length / 9; t++) {
    a.fromArray(pos, t * 9); b.fromArray(pos, t * 9 + 3); c.fromArray(pos, t * 9 + 6);
    if (b.sub(a).cross(c.sub(a)).lengthSq() > 1e-12) keep.push(t);
  }
  if (keep.length === pos.length / 9) return g;
  const out = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(g.attributes)) {
    const n = attr.itemSize, arr = new Float32Array(keep.length * 3 * n);
    keep.forEach((t, i) => arr.set(attr.array.subarray(t * 3 * n, t * 3 * n + 3 * n), i * 3 * n));
    out.setAttribute(name, new THREE.BufferAttribute(arr, n));
  }
  return out;
}
const merge = (parts) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));

const box = (w, h, d, x, y, z, colour) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), colour);
const cyl = (rt, rb, h, x, y, z, colour, seg = 10) => paint(new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z), colour);
const ball = (r, x, y, z, colour) => paint(new THREE.SphereGeometry(r, 8, 6).translate(x, y, z), colour);
/** Draaiprofiel [[straal, y], ...] (van onder naar boven). */
const lathe = (profile, colour, seg = 12, x = 0, z = 0) => paint(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg).translate(x, 0, z), colour);
/** Cilinder tussen twee punten. */
function tube(a, b, r, colour, seg = 6) {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
  return paint(g, colour);
}
/** Prisma met afgeschuinde profielhoeken: profiel in (z,y) rond de oorsprong, lengte langs x. */
function chamferBlock(len, depth, h, ch, x, y, z, colour) {
  const hd = depth / 2, s = new THREE.Shape();
  s.moveTo(-hd + ch, 0); s.lineTo(hd - ch, 0); s.lineTo(hd, ch); s.lineTo(hd, h - ch); s.lineTo(hd - ch, h);
  s.lineTo(-hd + ch, h); s.lineTo(-hd, h - ch); s.lineTo(-hd, ch); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  g.rotateY(Math.PI / 2); // extrusie (z) → x, profiel-x → z
  g.translate(x - len / 2, y, z);
  return paint(g, colour);
}

// ---- Lantaarns -------------------------------------------------------------------------------------------------
// Elk model is één geometrie (mast, arm, armatuur) in meters; het gloeiende deel heeft vertexkleur (1,1,1) en schakelt
// via de instancekleur (rood-kanaal) uit als de paal is omgereden.

/** Groningse binnenstadslantaarn (referentie Vismarkt): rechte matzwarte mast met dikkere onderhul, platte kraag, glazen cilinder
 *  (gloeit 's nachts) met dunne staafjes en een grote platte, licht kegelvormige schijfkap met dopje. Totaal ~4,5 m. */
export function classicLampGeometry() {
  const black = '#1f2224', cap = '#2a2e31';
  const rod = (a) => tube([Math.cos(a) * 0.15, 3.68, Math.sin(a) * 0.15], [Math.cos(a) * 0.15, 4.27, Math.sin(a) * 0.15], 0.012, black, 4);
  return merge([
    lathe([[0.07, 0], [0.07, 1.4], [0.062, 1.43], [0.05, 1.46]], black, 10), // onderhul Ø 14 cm met overgangsrand
    paint(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 10, 1, true).translate(0, 2.55, 0), black), // mast Ø 10 cm (zonder deksels: ze zitten in de hul en de kraag)
    lathe([[0.0, 3.6], [0.175, 3.6], [0.175, 3.68], [0.0, 3.68]], black, 12), // kraag Ø 35 cm
    paint(new THREE.CylinderGeometry(0.125, 0.125, 0.55, 10, 1, true).translate(0, 3.955, 0), GLOW_CLASSIC), // glas
    rod(0.4), rod(2.5), rod(4.6),
    lathe([[0.0, 4.27], [0.5, 4.27], [0.5, 4.29], [0.12, 4.4], [0.0, 4.41]], cap, 14), // schijfkap Ø 1 m
    cyl(0.04, 0.05, 0.05, 0, 4.43, 0, black, 8), // dopje
  ].map(dropDegenerate));
}

/** Verre variant van de klassieke lantaarn (voorbij ~70 m, props.js `lampenlod`): zelfde omtrek en gloeiend glas, zonder staafjes,
 *  hul en kraagrand, met weinig segmenten (~80 driehoeken i.p.v. ~310). */
export function classicLampFarGeometry() {
  const black = '#1f2224', cap = '#2a2e31';
  return merge([
    paint(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 5, 1, true).translate(0, 1.8, 0), black), // mast (hul en mast in één)
    lathe([[0.0, 3.6], [0.175, 3.6], [0.175, 3.68], [0.0, 3.68]], black, 6), // kraag
    paint(new THREE.CylinderGeometry(0.125, 0.125, 0.55, 6, 1, true).translate(0, 3.955, 0), GLOW_CLASSIC), // glas
    lathe([[0.0, 4.27], [0.5, 4.27], [0.12, 4.4], [0.0, 4.41]], cap, 8), // schijfkap
  ].map(dropDegenerate));
}

/** Moderne slanke mast (6 m) met gebogen arm en plat LED-armatuur over de weg (arm 1,2 m naar +x). */
export function modernLampGeometry() {
  const steel = '#8a9094', dark = '#5b6064', housing = '#767c81';
  return merge([
    cyl(0.12, 0.12, 0.08, 0, 0.04, 0, dark, 10), // voetplaat
    cyl(0.06, 0.1, 5.6, 0, 2.9, 0, steel, 10), // conische mast
    box(0.012, 0.6, 0.1, 0.06, 0.65, 0, dark), // onderhoudsluik
    tube([0, 5.6, 0], [0.35, 5.88, 0], 0.04, steel, 8),
    tube([0.35, 5.88, 0], [1.0, 5.97, 0], 0.032, steel, 8),
    box(1.0, 0.1, 0.34, 1.2, 5.95, 0, housing), // armatuur: behuizing
    box(0.26, 0.05, 0.3, 0.64, 5.97, 0, dark), // aansluitstuk
    box(0.9, 0.012, 0.26, 1.2, 5.895, 0, GLOW_MODERN), // lichtvlak aan de onderkant
  ]);
}

/** Hoge wegmast (9 m) met opgaande uitlegger van 2,2 m en groter armatuur. */
export function highwayLampGeometry() {
  const steel = '#7f858a', dark = '#555a5e', housing = '#6f757a';
  return merge([
    cyl(0.17, 0.17, 0.1, 0, 0.05, 0, dark, 10),
    cyl(0.075, 0.12, 8.5, 0, 4.3, 0, steel, 10),
    box(0.012, 0.8, 0.12, 0.08, 0.9, 0, dark),
    tube([0, 8.4, 0], [1.1, 9.1, 0], 0.045, steel, 8),
    tube([0.5, 8.7, 0], [1.1, 9.1, 0], 0.025, steel, 6),
    tube([1.1, 9.1, 0], [2.0, 9.12, 0], 0.036, steel, 8),
    box(1.25, 0.12, 0.44, 2.2, 9.1, 0, housing),
    box(0.3, 0.06, 0.38, 1.5, 9.12, 0, dark),
    box(1.12, 0.014, 0.34, 2.2, 9.035, 0, GLOW_HIGHWAY),
  ]);
}

/** Verre variant van de moderne lantaarn: conische mast (5 zijden), arm en armatuur als dozen, gloeiend lichtvlak. */
export function modernLampFarGeometry() {
  const steel = '#8a9094', housing = '#767c81';
  return merge([
    paint(new THREE.CylinderGeometry(0.06, 0.1, 5.6, 5, 1, true).translate(0, 2.9, 0), steel),
    box(0.75, 0.06, 0.08, 0.3, 5.9, 0, steel), // gebogen arm als rechte balk
    box(1.0, 0.1, 0.34, 1.2, 5.95, 0, housing),
    box(0.9, 0.012, 0.26, 1.2, 5.895, 0, GLOW_MODERN),
  ]);
}

/** Verre variant van de wegmast. */
export function highwayLampFarGeometry() {
  const steel = '#7f858a', housing = '#6f757a';
  return merge([
    paint(new THREE.CylinderGeometry(0.075, 0.12, 8.5, 5, 1, true).translate(0, 4.3, 0), steel),
    tube([0, 8.4, 0], [2.0, 9.12, 0], 0.045, steel, 4),
    box(1.25, 0.12, 0.44, 2.2, 9.1, 0, housing),
    box(1.12, 0.014, 0.34, 2.2, 9.035, 0, GLOW_HIGHWAY),
  ]);
}

export const LAMP_FAR_GEOMETRIES = Object.freeze({ classic: classicLampFarGeometry, modern: modernLampFarGeometry, highway: highwayLampFarGeometry });
export const LAMP_GEOMETRIES = Object.freeze({ classic: classicLampGeometry, modern: modernLampGeometry, highway: highwayLampGeometry });

// ---- Gevel- en kabelverlichting (gemeente: wandverlichting, overspanningsverlichting) --------------------------------

const FIXTURE = '#2a2e31', CABLE = '#1b1d1f';

/** Wandarmatuur (lokaal: gevel op x = 0, +x = van de gevel af, y = 0 op montagehoogte): bevestigingsplaat, korte arm en lantaarn met gloeiend glas. */
export function wallLampGeometry() {
  return merge([
    box(0.04, 0.26, 0.12, 0.02, 0, 0, FIXTURE), // plaat
    tube([0.03, 0.05, 0], [0.3, 0.12, 0], 0.018, FIXTURE, 6), // arm
    cyl(0.1, 0.07, 0.04, 0.3, 0.14, 0, FIXTURE, 10), // kap
    paint(new THREE.CylinderGeometry(0.085, 0.07, 0.28, 10, 1, true).translate(0.3, -0.04, 0), GLOW_GEVEL), // glas
    cyl(0.07, 0.07, 0.03, 0.3, -0.19, 0, FIXTURE, 10), // onderkant
  ]);
}

/** Hangarmatuur aan een kabel (lokaal: y = 0 op het ophangpunt van de kabel, armatuur hangt eronder). */
export function spanLampGeometry() {
  return merge([
    tube([0, 0, 0], [0, -0.38, 0], 0.012, CABLE, 4), // ophanging
    lathe([[0.0, -0.36], [0.07, -0.36], [0.3, -0.5], [0.3, -0.53], [0.0, -0.53]], FIXTURE, 12), // kap/armatuurhuis
    paint(new THREE.CircleGeometry(0.26, 12).rotateX(Math.PI / 2).translate(0, -0.535, 0), GLOW_GEVEL), // lichtvlak onderaan
  ]);
}

/**
 * Kabel door de gegeven punten [x, y, z] (wereldmeters; zie lib/brugVerlichting.js sagCurve voor de doorhang), met een klein
 * ophangblokje op het eerste en (bij `ends`) laatste punt.
 */
export function spanCableGeometry(points) {
  const parts = [];
  for (let i = 0; i < points.length - 1; i++) parts.push(tube(points[i], points[i + 1], 0.011, CABLE, 3));
  for (const p of [points[0], points[points.length - 1]]) parts.push(box(0.1, 0.1, 0.1, p[0], p[1], p[2], FIXTURE));
  return merge(parts);
}

/** Leuninglamp op een brug of dekrand (lokaal: voet op y = 0, +x = armrichting naar het wegmidden): paal van 3,6 m met korte arm en gloeiende kap. */
export function deckLampGeometry() {
  return merge([
    cyl(0.05, 0.065, 3.5, 0, 1.75, 0, FIXTURE, 8), // paal
    cyl(0.1, 0.1, 0.06, 0, 0.03, 0, FIXTURE, 8), // voetplaat
    tube([0, 3.4, 0], [0.7, 3.6, 0], 0.025, FIXTURE, 6), // arm
    cyl(0.17, 0.09, 0.07, 0.7, 3.64, 0, FIXTURE, 10), // kap
    paint(new THREE.CylinderGeometry(0.15, 0.1, 0.12, 10).translate(0.7, 3.54, 0), GLOW_GEVEL), // lichtkamer
  ]);
}

/** Plafondarmatuur onder het dek van een onderdoorgang (lokaal: y = 0 op het plafond): platte, brede kap met gloeiend vlak. */
export function ceilingLampGeometry() {
  return merge([
    box(0.5, 0.06, 0.2, 0, -0.03, 0, FIXTURE),
    box(0.46, 0.05, 0.16, 0, -0.085, 0, GLOW_HIGHWAY),
  ]);
}

// ---- Banken (lokaal: zitting kijkt naar +z, rug op -z) ---------------------------------------------------------

const WOOD = '#8f6b43', WOOD_DARK = '#6e5033', IRON = '#26302a', STEEL = '#50565b', CONCRETE = '#a09d95';

/** Houten bank met gietijzeren zijstukken (zitplank, gebogen rug, armleuningen), 1,8 m. */
export function benchClassicGeometry() {
  const parts = [];
  for (let k = 0; k < 4; k++) parts.push(box(1.8, 0.035, 0.085, 0, 0.45, -0.12 + k * 0.1, WOOD));
  for (let k = 0; k < 3; k++) parts.push(box(1.8, 0.09, 0.03, 0, 0.62 + k * 0.12, -0.2 - k * 0.025, WOOD));
  for (const sx of [-0.84, 0.84]) {
    parts.push(box(0.05, 0.45, 0.05, sx, 0.225, 0.2, IRON)); // voorpoot
    parts.push(box(0.05, 0.5, 0.05, sx, 0.25, -0.2, IRON)); // achterpoot
    parts.push(tube([sx, 0.45, -0.2], [sx, 0.9, -0.28], 0.025, IRON)); // rugstijl, licht achterover
    parts.push(box(0.05, 0.03, 0.55, sx, 0.4, 0, IRON)); // zijrail onder de zitting
    parts.push(box(0.06, 0.035, 0.46, sx, 0.66, 0.0, IRON)); // armleuning
    parts.push(tube([sx, 0.4, 0.22], [sx, 0.66, 0.22], 0.02, IRON, 5));
    parts.push(ball(0.035, sx, 0.66, 0.24, IRON)); // krul aan de voorkant
    parts.push(box(0.1, 0.02, 0.1, sx, 0.01, 0.2, IRON), box(0.1, 0.02, 0.1, sx, 0.01, -0.2, IRON)); // voetplaatjes
  }
  return merge(parts);
}

/** Betonnen blokbank met houten zitting (pleinen), 1,8 m. */
export function benchConcreteGeometry() {
  const parts = [chamferBlock(0.28, 0.5, 0.4, 0.03, -0.7, 0, 0, CONCRETE), chamferBlock(0.28, 0.5, 0.4, 0.03, 0.7, 0, 0, CONCRETE)];
  for (let k = 0; k < 5; k++) parts.push(box(1.8, 0.05, 0.095, 0, 0.425, -0.2 + k * 0.1, WOOD));
  parts.push(box(1.1, 0.02, 0.4, 0, 0.35, 0, WOOD_DARK)); // schaduwkant onder de planken
  return merge(parts);
}

/** Moderne bank: stalen frame met ronde buisranden, houten zitting en rugleuning met drie latten, 1,8 m. */
export function benchModernGeometry() {
  const parts = [];
  for (let k = 0; k < 3; k++) parts.push(box(1.8, 0.04, 0.14, 0, 0.45, -0.1 + k * 0.16, WOOD));
  for (let k = 0; k < 3; k++) parts.push(box(1.8, 0.1, 0.03, 0, 0.64 + k * 0.14, -0.26 - k * 0.03, WOOD));
  for (const sx of [-0.8, 0.8]) {
    parts.push(tube([sx, 0.0, 0.25], [sx, 0.42, 0.2], 0.022, STEEL, 6)); // voorpoot
    parts.push(tube([sx, 0.0, -0.3], [sx, 0.43, -0.2], 0.022, STEEL, 6)); // achterpoot
    parts.push(tube([sx, 0.43, -0.2], [sx, 0.95, -0.34], 0.022, STEEL, 6)); // rugstijl
    parts.push(tube([sx, 0.42, 0.2], [sx, 0.42, -0.2], 0.02, STEEL, 6));
    parts.push(box(0.05, 0.02, 0.4, sx, 0.62, 0.0, STEEL)); // armleuning
  }
  return merge(parts);
}

/** Groningse standaardbank (referentie: rugloos): antraciete geperforeerde stalen plaat 1,8 × 0,45 m met omgezette lange randen
 *  (lichtere rand) op twee ronde buispoten Ø 10 cm, 28 cm van de uiteinden, onderaan roestbruin. Zithoogte 0,45 m; lange as = x. */
export function benchPerforatedGeometry() {
  const plate = '#2f343a', edge = '#5c636a', rust = '#5a3d2a', leg = '#2a2e32';
  const parts = [
    box(1.8, 0.025, 0.4, 0, 0.4375, 0, plate), // plaat
    box(1.8, 0.05, 0.025, 0, 0.425, 0.21, edge), // omgezette randen
    box(1.8, 0.05, 0.025, 0, 0.425, -0.21, edge),
    box(1.8, 0.012, 0.03, 0, 0.452, 0.2, edge), // opstaande rand
    box(1.8, 0.012, 0.03, 0, 0.452, -0.2, edge),
    box(0.02, 0.03, 0.44, 0.9, 0.44, 0, plate), // korte kanten dicht, lichte opstand
    box(0.02, 0.03, 0.44, -0.9, 0.44, 0, plate),
  ];
  // geperforeerd: raster van donkere vierkante stippen (goedkoop, 2 triangles per stip)
  const hole = '#14171a';
  for (let i = -11; i <= 11; i++) for (let j = -2; j <= 2; j++) parts.push(paint(new THREE.PlaneGeometry(0.04, 0.04).rotateX(-Math.PI / 2).translate(i * 0.075, 0.4505, j * 0.075), hole));
  for (const sx of [-0.62, 0.62]) {
    parts.push(cyl(0.05, 0.05, 0.4, sx, 0.2, 0, leg, 10));
    parts.push(cyl(0.052, 0.052, 0.12, sx, 0.06, 0, rust, 10));
  }
  return merge(parts);
}

export const BENCH_GEOMETRIES = Object.freeze({ perforated: benchPerforatedGeometry, classic: benchClassicGeometry, modern: benchModernGeometry, concrete: benchConcreteGeometry });

/** Bank-variant uit de plek (stabiel tussen herladen): de rugloze geperforeerde stalen bank is de standaard (~75%); aan water de
 *  klassieke bank met rugleuning, op pleinen een deel blokbanken (rugloos), verder een minderheid klassiek/modern met rugleuning. */
export function benchVariant(x, z, onPlaza = false, nearWater = false) {
  const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
  if (nearWater) return h < 0.7 ? 'classic' : 'modern';
  if (onPlaza && h < 0.15) return 'concrete';
  return h < 0.78 ? 'perforated' : h < 0.9 ? 'classic' : 'modern';
}

// ---- Prullenbak ------------------------------------------------------------------------------------------------

/** Groningse afvalbak: donkergroene ronde bak (40 L) op een korte paal met deksel, inwerpopening (naar +z) en asbak-band. */
export function binGeometry() {
  const green = '#2b4a37', band = '#9aa09c', dark = '#0f1210', steel = '#4d5256';
  return merge([
    cyl(0.04, 0.04, 0.5, 0, 0.25, 0, steel, 8), // paal
    cyl(0.1, 0.1, 0.02, 0, 0.01, 0, steel, 10), // voetplaat
    lathe([[0.0, 0.52], [0.16, 0.52], [0.23, 0.58], [0.25, 0.7], [0.25, 1.0], [0.26, 1.04], [0.24, 1.08], [0.17, 1.12], [0.0, 1.14]], green, 12, 0, 0),
    cyl(0.256, 0.256, 0.03, 0, 0.9, 0, band, 12), // metalen band
    cyl(0.256, 0.256, 0.03, 0, 0.62, 0, band, 12),
    box(0.22, 0.12, 0.05, 0, 0.98, 0.215, dark), // inwerpopening
    box(0.26, 0.16, 0.012, 0, 0.98, 0.236, band), // omlijsting
    ball(0.025, 0, 1.15, 0, band), // knop op het deksel
  ]);
}
