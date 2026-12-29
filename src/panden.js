// Gebakken panden (docs/panden.md, werkwijze naar leuven.site): GLB-modellen uit scripts/bake/<pand>.mjs op de
// echte straatgevel zetten. De BAG-schil (muren, dak) blijft staan, gedrukt onder de bovenkant van het model
// (lib/panden.js fitShells); het model staat er een paar cm voor en de
// generatordetails van die panden (geveltop, luifel, bouwkit, gevelreclame, graffiti, raamposters) wijken
// (lib/panden.js markPanden). Alle panden samen = 3 BatchedMeshes (steen/hout/ijzer/dak, glas, neon) met één
// geometrie per pand: met WEBGL_multi_draw 3 draw calls, per pand frustum culling (ook in de schaduwpass).
// Streaming (perf-ronde): bij het starten alleen placements.json + panden-index.json (lib/pandenIndex.js, door de
// vite-plugin uit de GLB's afgeleid); de GLB's zelf komen per afstand binnen en gaan weer weg (lib/pandenStream.js:
// LOD = model dichtbij, BAG-schil + generatorgevel ver weg). Zonder index: alles meteen, zoals eerst.
// ?panden=0 = uit, ?pandstream=0 = alle modellen laden en houden (A/B).
import * as THREE from 'three';
import { readGlb } from './lib/glb.js';
import { windowRain } from './windowRain.js';
import { parsePlacements, markPanden, fitShells, partMatrix, bearingFromNormal, normalFromBearing, glassPanes, paneHash, PANE_KIND, PAND_MATERIALS, materialRemap } from './lib/panden.js';
import { glbsFromIndex } from './lib/pandenIndex.js';
import { schilBagMode, bagRoofField, insideBag, filterPrim } from './lib/schilBag.js';
import { pandBounds, lodRadius, streamPlan, preloadSet, shouldFlush, pandDistance } from './lib/pandenStream.js';
import { FACADE_SHADER_GLSL } from './lib/facadeShader.js';
import { WINDOW_UNIFORMS, WINDOW_GATE_GLSL, WINDOW_TINT_GLSL } from './materials.js';
import { footprintY } from './lib/surface.js';
import { METSEL, METSELWERK_GLSL, AGE } from './lib/metselwerk.js';
import { SLIJT, SLIJT_GLSL, SL_ON } from './lib/slijt.js';
import { packPane, seedOf } from './lib/shopInterior.js';

export const pandenEnabled = (search = globalThis.location?.search ?? '') => new URLSearchParams(search).get('panden') !== '0';

/**
 * placements.json + panden-index.json ophalen (parallel aan het laden van de stad). `glbs` bevat dan schijn-GLB's uit
 * de index (maten, profiel, dakkleur, voorkant op bordhoogte) waar fitShells en modelSegments mee werken; de echte
 * GLB's haalt createPandenStream later per afstand op. Zonder (geldige) index: alle GLB's meteen, zoals vóór de
 * perf-ronde (`eager`).
 */
export async function loadPanden(base = './models/') {
  if (!pandenEnabled()) return { placements: [], glbs: new Map(), base, eager: true };
  try {
    const [doc, index] = await Promise.all([
      fetch(`${base}placements.json`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${base}panden-index.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    const placements = parsePlacements(doc, (m) => console.warn('[panden]', m));
    const indexed = glbsFromIndex(index);
    if (indexed.size) {
      const missing = placements.filter((p) => !indexed.has(p.glb));
      for (const p of missing) console.warn('[panden] niet in de index (ontbreekt of onleesbaar):', p.glb);
      return { placements: placements.filter((p) => indexed.has(p.glb)), glbs: indexed, base, eager: false };
    }
    const glbs = new Map();
    await Promise.all(placements.map(async (p) => {
      const g = await fetchGlb(base + p.glb);
      if (g) glbs.set(p.glb, g);
    }));
    return { placements: placements.filter((p) => glbs.has(p.glb)), glbs, base, eager: true };
  } catch (e) {
    console.warn('[panden] laden mislukt', e);
    return { placements: [], glbs: new Map(), base, eager: true };
  }
}

async function fetchGlb(url) {
  try {
    const r = await fetch(url);
    if (!r.ok) { console.warn('[panden] ontbreekt:', url); return null; }
    const buf = await r.arrayBuffer();
    const glb = readGlb(buf);
    glb.bytes = buf.byteLength;
    return glb;
  } catch (e) { console.warn('[panden]', url, e); return null; }
}

/**
 * Vóór de bouw van gevels/details: panden met een model markeren en hun BAG-schil (positions, in place) onder het
 * model drukken + dakkleur van het model (lib/panden.js fitShells). `?schil=0` = schil ongemoeid (A/B),
 * `?mansarde=0` = zonder de extra vlakken onder mansardedaken (A/B).
 */
export function markPandenInCity(city, data, positions) {
  const n = markPanden(city, data.placements);
  const q = new URLSearchParams(globalThis.location?.search ?? '');
  const bag = schilBagMode();
  const schil = positions && q.get('schil') !== '0'
    ? fitShells(city, positions, data.placements, data.glbs, { mansarde: q.get('mansarde') !== '0', cap: !bag }) : null;
  if (bag && positions) { // ?schil=bag: BAG-blok + 3D BAG-dak blijven heel, van het model alleen de gevel (lib/schilBag.js)
    const byId = new Map(city.buildings.filter((b) => b.source === 'bag').map((b) => [String(b.id), b]));
    data.bagRoofs = new Map(data.placements.map((p) => [p.naam, bagRoofField(positions, p.bag.map((id) => byId.get(String(id))).filter(Boolean))]));
  }
  return { panden: data.placements.length, bag: n, schil, schilBag: bag };
}

// emmers: welke GLB-materialen samen in één mesh gaan
const BUCKET = { glas: 'glas', neon: 'neon' };
const bucketOf = (m) => BUCKET[m] ?? 'steen';
const emissives = [];

// procedureel oppervlak in de shader (geen textures): 1 = baksteen in halfsteens verband met voeg, 2 = leien/pannen,
// 3 = grote natuursteenplaten (Forum) in lagen met verspringende stootvoegen, per plaat een eigen tint,
// 4 = natuursteen (lib/metselwerk.js mwLimestone), 5 = pleister (mwPlaster: glad, licht vlekkerig, geen voegen);
// ?metsel=0 = natuursteen en pleister vlak zoals eerst
export const PATTERN = { baksteen: 1, dak: 2, steenplaat: 3, ...(METSEL ? { natuursteen: 4, pleister: 5 } : {}) };
/** Patroonmaten (m): steen + voeg, halve voegbreedte, dakpan/lei, natuursteenplaat; gemiddelde helderheid van het dakpatroon. */
export const PAN_CELL = { baksteen: [0.235, 0.068], dak: [0.32, 0.22], steenplaat: [1.2, 0.6] };
export const PLAAT_JOINT = 0.006; // halve voeg van de natuursteenplaten: open voeg 12 mm
export const PAN_JOINT = 0.005; // halve voeg: voeg 10 mm
/** Voeg t.o.v. de steen: grijs met `licht` × de luminantie van de vertexkleur (warm, ≤ lichtgrijs), `mix` er naartoe. */
export const VOEG = { licht: 2.2, mix: 0.65 };
/**
 * JS-tweeling van de baksteen in PATTERN_GLSL (voor tests): lineaire kleur → { stone, mortar, mA } met
 * (1 − mA)·stone + mA·mortar = col (gemiddelde = vertexkleur).
 */
export function brickMortar(col) {
  const w = [(2 * PAN_JOINT) / PAN_CELL.baksteen[0], (2 * PAN_JOINT) / PAN_CELL.baksteen[1]];
  const mA = 1 - (1 - w[0]) * (1 - w[1]);
  const lc = 0.2126 * col[0] + 0.7152 * col[1] + 0.0722 * col[2];
  const mortar = col.map((c, i) => c + (Math.min(lc * VOEG.licht * [1.05, 1, 0.92][i], [0.42, 0.40, 0.37][i]) - c) * VOEG.mix);
  for (let i = 0; i < 3; i++) mortar[i] = Math.min(mortar[i], (col[i] * (1 - 0.25 * (1 - mA))) / mA);
  const stone = col.map((c, i) => (c - mA * mortar[i]) / (1 - mA));
  return { stone, mortar, mA };
}
const ROOF_MEAN = 0.8536; // ∫ van het dakpatroon over één pan (h = 0,5): ver weg dezelfde helderheid als dichtbij
// Anti-aliasing (tegen moiré): afgeleiden van de celcoördinaat vóór de halfsteens verspringing (anders pieken ze op
// elke rijgrens), voegen als box-gefilterde pulstrein (exacte oppervlakte van de voeg onder de pixel) en vanaf ~6 px
// per steen uitfaden naar de gemiddelde kleur, volledig onder ~3,3 px. Ruim genoeg voor de CAS-verscherping in de
// post-keten; met dynRes rekenen fwidth/dFdx vanzelf in de pixels van het (kleinere) renderdoel.
const PATTERN_GLSL = /* glsl */ `
float panHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float panNoise(vec2 p) {
  vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
  return mix(mix(panHash(i), panHash(i + vec2(1.0, 0.0)), u.x), mix(panHash(i + vec2(0.0, 1.0)), panHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// aandeel voeg (breedte w in celmaat, gecentreerd op de gehele getallen) onder een pixel van fw cellen breed
float panJoint(float x, float w, float fw) {
  float a = x + 0.5 * w - 0.5 * fw;
  a -= floor(a);
  float b = a + fw;
  float ia = min(a, w);
  float ib = floor(b) * w + min(fract(b), w);
  return clamp((ib - ia) / fw, 0.0, 1.0);
}
vec3 panPattern(vec3 col, vec2 f, float kind) {
  vec2 cell = kind < 1.5 ? vec2(${PAN_CELL.baksteen[0]}, ${PAN_CELL.baksteen[1]}) : vec2(${PAN_CELL.dak[0]}, ${PAN_CELL.dak[1]});
  vec2 b = f / cell;
  vec2 fw = fwidth(b); // cellen per pixel, vóór de verspringing en vóór elke tak
  if (kind < 0.5 || kind > 3.5) return col; // 4 = natuursteen: na panPattern (METSEL_STEEN)
  if (kind > 2.5) { // natuursteenplaten: zelfde box-filter als de baksteen, stootvoegen per laag willekeurig verspringend
    vec2 pc = vec2(${PAN_CELL.steenplaat[0]}, ${PAN_CELL.steenplaat[1]});
    vec2 pb = f / pc;
    vec2 pfw = fwidth(pb);
    float pdet = 1.0 - smoothstep(0.16, 0.30, max(pfw.x, pfw.y));
    float prow = floor(pb.y);
    pb.x += panHash(vec2(prow, 3.7)) * 0.8 + 0.1;
    vec2 pw = vec2(${(2 * PLAAT_JOINT).toFixed(4)}) / pc;
    vec2 pfj = max(pfw, vec2(0.004) / pc);
    float pm = 1.0 - (1.0 - panJoint(pb.x, pw.x, pfj.x)) * (1.0 - panJoint(pb.y, pw.y, pfj.y));
    float ph = mix(0.5, panHash(floor(pb) + 41.0), pdet);
    float pmott = (panNoise(f * 0.45) - 0.5) * (1.0 - smoothstep(0.3, 0.8, max(pfw.x * pc.x, pfw.y * pc.y)));
    vec3 slab = col * (0.9 + 0.2 * ph) * (1.0 + 0.1 * pmott);
    return mix(slab, col * 0.62, pm);
  }
  float detail = 1.0 - smoothstep(0.16, 0.30, max(fw.x, fw.y));
  float row = floor(b.y);
  b.x += 0.5 * mod(row, 2.0);
  float h = mix(0.5, panHash(floor(b) + kind * 17.0), detail);
  if (kind < 1.5) {
    vec2 w = vec2(${(2 * PAN_JOINT).toFixed(4)}) / cell;
    vec2 fwj = max(fw, vec2(0.004) / cell); // dichtbij een zachte rand van ~4 mm
    float m = 1.0 - (1.0 - panJoint(b.x, w.x, fwj.x)) * (1.0 - panJoint(b.y, w.y, fwj.y));
    m = mix(1.0 - (1.0 - w.x) * (1.0 - w.y), m, detail); // ver weg: het gemiddelde voegaandeel
    // vlekken/verwering per ~0,8 m: blijft zichtbaar als de stenen al zijn uitgefaded (dan oogt de muur niet vlak)
    float mott = (panNoise(f * 1.25) - 0.5) * (1.0 - smoothstep(0.2, 0.5, max(fw.x * cell.x, fw.y * cell.y) * 1.25));
    // gemiddeld = vertexkleur (de kleur uit de foto is de hele muur, voegen inbegrepen): voeg = lichtere, grijzere
    // versie van de steen, de steen zelf zoveel donkerder dat steen + voeg (gemiddeld voegaandeel mA) weer col geeft.
    // Vroeger mengde de voeg 40 % vast lichtgrijs bij: donkere steen werd ~1,4× lichter en fletser (roze baksteen).
    float mA = 1.0 - (1.0 - w.x) * (1.0 - w.y);
    float lc = dot(col, vec3(0.2126, 0.7152, 0.0722));
    vec3 mortar = mix(col, min(vec3(lc * ${VOEG.licht.toFixed(2)}) * vec3(1.05, 1.0, 0.92), vec3(0.42, 0.40, 0.37)), ${VOEG.mix.toFixed(2)});
    mortar = min(mortar, col * ((1.0 - 0.25 * (1.0 - mA)) / mA)); // steen blijft ≥ 25 % van col (verzadigde, donkere steen)
    vec3 stone = (col - mA * mortar) / (1.0 - mA);
#ifdef PAN_OUDE_KLEUR
    mortar = mix(col, vec3(0.42, 0.40, 0.37), 0.4); stone = col; // ?pandkleur=0: vaste lichtgrijze voeg (A/B)
#endif
    vec3 brick = stone * (0.9 + 0.2 * h) * (1.0 + 0.12 * mott);
#ifdef PAN_SLIJT
    brick = slBrick(brick, panHash(floor(b) + 53.0), detail, 0.0); // ?slijt=1: eigen tint per steen (lib/slijt.js)
    mortar = slBrick(mortar, 0.5, 0.0, detail); // voegen grijzer
#endif
    return mix(brick, mortar, m);
  }
  vec2 g = fract(b);
  float edge = smoothstep(0.0, 0.18, g.y) * (1.0 - 0.35 * smoothstep(0.9, 1.0, g.y));
  float slit = 1.0 - (1.0 - smoothstep(0.0, 0.04, min(g.x, 1.0 - g.x))) * 0.5;
#ifdef PAN_SLIJT
  col = slBrick(col, panHash(floor(b) + 71.0), detail * 0.6, 0.0); // ?slijt=1: pannen/leien elk een eigen tint
#endif
  return col * mix(${ROOF_MEAN}, (0.75 + 0.3 * h) * mix(0.7, 1.0, edge) * slit, detail);
}
`;
// Glas van de gebakken panden: een kamer, etalage of gang achter elke ruit (fsRoom/fsShop uit lib/facadeShader.js,
// naar leuven.site windowRoom, MIT) op de plek in de ruit uit aPane (glassPanes, berekend bij het laden: het GLB blijft
// gelijk), per ruit een vast getal en soort (aWin). Overdag komt het interieur als eigen licht mee (zoals facadegen, maar
// zwakker: 0,35/0,45 i.p.v. 0,6/0,75, anders oogt het glas melkgrijs; de spiegeling is daarvoor 2× zo sterk),
// 's nachts brandt een deel van de ramen via emissive (daycycle) × windowGate × windowTint. De spiegeling is de
// omgevingsmap, onder de horizon gedempt tot 'gevels aan de overkant'; elke ruit staat een fractie scheef.
const GLASS_VARYINGS = 'varying vec4 vPane;\nvarying vec2 vWin;\nvarying vec3 vPWPos;\nvarying vec3 vPN;';
const GLASS_COLOR = /* glsl */ `
vec3 pnN = vec3(vPN.x, 0.0, vPN.z);
pnN = dot(pnN, pnN) > 1e-6 ? normalize(pnN) : vec3(0.0, 0.0, 1.0);
vec3 pnT = vec3(pnN.z, 0.0, -pnN.x); // = u-as van glassPanes
vec3 pnV = normalize(cameraPosition - vPWPos);
float pnFacing = clamp(dot(pnV, pnN), 0.08, 1.0);
vec2 pnSight = clamp(vec2(dot(pnV, pnT), pnV.y) / pnFacing, -4.0, 4.0);
float pnNear = fsNear(max(length(fwidth(vPane.xy)), 1e-5)); // ver weg geen kamer (gordijnplooien zouden flikkeren)
float pnId = vWin.x;
float pnWinY = floor(vWin.y + 0.5); // soort ruit (PANE_KIND) + 4 × interieurtype + 64 × pandzaad (lib/shopInterior.js packPane)
float pnKind = mod(pnWinY, 4.0);
float pnShopKind = mod(floor(pnWinY / 4.0), 16.0);
bool pnShop = pnKind > 0.5 && pnKind < 1.5;
float pnSeed = floor(pnWinY / 64.0) / 255.0; // per pand één stijl
vec2 pnP = vPane.xy, pnH = vPane.zw;
float pnLit = 1.0;
vec3 pnIn = pnShop ? vec3(0.14, 0.13, 0.12) : vec3(0.075, 0.072, 0.066);
if (pnNear > 0.001) {
  float lit = 1.0;
  vec3 room = pnKind > 1.5 ? vec3(0.06, 0.052, 0.045) * (0.8 + 0.4 * smoothstep(-pnH.y, pnH.y, pnP.y - pnSight.y * 1.5)) // deur: donkere gang
    : pnShop ? fsShop(pnP, pnH, pnSight, pnId, pnShopKind, pnSeed, lit)
    : fsRoom(pnP, pnH, pnSight, pnId, lit);
  pnIn = mix(pnIn, room, pnNear);
  pnLit = mix(1.0, clamp(lit, 0.25, 2.2), pnNear);
}
float pnHead = 1.0 - 0.4 * smoothstep(pnH.y - 0.14, pnH.y - 0.01, pnP.y) * pnNear * (pnShop ? 0.4 : 1.0); // schaduw onder de bovendorpel
float pnF = 0.06 + 0.5 * pow(1.0 - pnFacing, 4.0); // aandeel spiegeling (zelfde orde als facadegen fgFres)
diffuseColor.rgb *= 0.25; // glas zelf is bijna zwart: kleur komt uit kamer en spiegeling
`;
const GLASS_NORMAL = /* glsl */ `
normal = normalize(normal + (viewMatrix * vec4(pnT * (pnId - 0.5) * 0.05 + vec3(0.0, (fract(pnId * 9.13) - 0.5) * 0.04, 0.0), 0.0)).xyz);
`;
const GLASS_EMISSIVE = /* glsl */ `
{
  float pnGate = windowGate(uHour, fract(pnId * 3.71), fract(pnId * 7.13), fract(pnId * 11.3), fract(pnId * 13.7));
  float pnOn = pnShop ? (pnShopKind > 7.5 ? 0.0 : 1.0) : step(fract(pnId * 17.31), 0.45) * pnGate; // leeg pand: donker
  vec3 pnTint = pnShop ? fsShopTint(pnShopKind, pnSeed) : windowTint(fract(pnId * 23.9));
  float pnDay = max(0.04, smoothstep(5.5, 8.0, uHour) * (1.0 - smoothstep(18.0, 21.0, uHour)));
  totalEmissiveRadiance = (emissive * pnOn * pnTint * pnLit + pnIn * pnDay * (pnShop ? 0.45 : 0.35)) * (1.0 - pnF) * pnHead;
}
`;
const GLASS_REFLECT = /* glsl */ `
{
  vec3 pnR = reflect(-pnV, pnN);
  float pnSky = smoothstep(0.02, 0.45, pnR.y + (pnId - 0.5) * 0.12);
  vec3 pnOpp = vec3(0.16, 0.15, 0.14) * (0.6 + 0.8 * fsNoise(vec2(dot(pnR, pnT) * 6.0 + dot(vPWPos, pnT) * 0.15, pnR.y * 9.0)));
  radiance *= mix(pnOpp, vec3(1.0), pnSky);
}
`;
// Metselwerk en natuursteen naar leuven.site (lib/metselwerk.js; masonry.ts, limestone.ts): baksteen krijgt de korrel,
// natuursteen (lijsten, plinten, omlijstingen) lagen, toon per blok, verwering en vervuiling aan de voet (vFac.y = m
// boven de voet van het model); pleister glad met zachte vlekken, zonder voegen. Afgeleiden vóór de takken.
// ?slijt=1 (lib/slijt.js, naar Volta): staande vlakken strepen + opspatvuil aan de voet (vFac.y = m boven de voet van het
// model), onderkanten van lijsten/luifels donkerder (roet waar geen regen komt). Glas/schrijnwerk (ruwheid < 0,6) niet.
const SLIJT_STEEN = /* glsl */ `
{
  vec3 slN = normalize(vNormal), slUpV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  float slUp = dot(slN, slUpV);
  if (vRM.x > 0.6 && uSlOn > 0.5) {
    if (abs(slUp) < 0.5) diffuseColor.rgb = slWall(diffuseColor.rgb, vFac, vFac.y, -1.0);
    diffuseColor.rgb *= 1.0 - 0.16 * smoothstep(-0.3, -0.85, slUp);
  }
}
`;
const METSEL_STEEN = /* glsl */ `
{
  vec2 mwFw = fwidth(vFac);
  float mwD = mwDetail(mwFw), mwG = mwGrain(vFac, mwFw);
  // vFac.y is alleen op staande vlakken de hoogte; liggende vlakken (vFac = x/z) geen voetvervuiling
  float mwUp = abs(dot(normalize(vNormal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));
  if (vRM.z > 4.5) diffuseColor.rgb = mwPlaster(diffuseColor.rgb, vFac, vFac.y, ${AGE.pand} * (1.0 - smoothstep(0.5, 0.8, mwUp)), mwD); // 5 = pleister
  else if (vRM.z > 3.5) diffuseColor.rgb = mwLimestone(diffuseColor.rgb, vFac, vFac.y, ${AGE.pand} * (1.0 - smoothstep(0.5, 0.8, mwUp)), mwD);
  else if (vRM.z > 0.5 && vRM.z < 1.5) diffuseColor.rgb *= mwG;
}
`;
// Matte steen (baksteen, natuursteen, pleister, dakpannen; ruwheid ≥ ~0,7 per vertex) spiegelt veel minder dan het
// standaardmodel (F0 = 0,04 + Fresnel naar 1): die glans is wit/hemelblauw en kwam bovenop de vertexkleur, terwijl die
// kleur uit de foto al alle glans bevat. Donkere steen en pannen werden daardoor lichter en grijzer (roze baksteen,
// lichte daken) en weken af van de generatorpanden (Lambert, geen glans). Schrijnwerk, ijzer en glas houden hun glans.
export const MATTE_SPEC_K = 0.3;
/** `?pandkleur=0` = oude kleurweg (vaste lichtgrijze voeg, volle glans) voor A/B. */
export const PAND_KLEUR = new URLSearchParams(globalThis.location?.search ?? '').get('pandkleur') !== '0';
const MATTE_SPEC = /* glsl */ `
{
  float mtK = mix(1.0, ${MATTE_SPEC_K.toFixed(2)}, smoothstep(0.62, 0.72, vRM.x));
  material.specularColor *= mtK;
  material.specularColorBlended = mix(material.specularColor, diffuseColor.rgb, metalnessFactor);
  material.specularF90 *= mtK;
}
`;
/** [materiaal, intensiteit 's nachts] voor daycycle.registerEmissive (main.js). */
export const pandenEmissives = () => emissives;

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const LIN = new Float32Array(256).map((_, i) => srgbToLinear(i / 255));

/**
 * Geometrie van één pand per emmer (wereldcoördinaten): { steen, glas, neon } (BufferGeometry of null) + tris/delen.
 * `groundAt(x, z, heading, hl, hw)` = grondhoogte langs de gevel (standaard footprintY, 0,4 m voor de gevel op de stoep).
 */
export function buildPandGeometry(p, glb, { groundAt = footprintY, interiorOf = () => 0, bagRoof = null } = {}) {
  const acc = { steen: newAcc(), glas: newAcc(), neon: newAcc() };
  const stats = { delen: 0, tris: 0, missing: [] };
  const matByName = new Map([...Object.entries(PAND_MATERIALS).map(([name, m]) => [name, { name, ...m }]), ...glb.materials.map((m) => [m.name, m])]);
  for (const deel of p.delen) {
    const remap = materialRemap(deel.materiaal, (msg) => console.warn('[panden]', p.naam, msg)); // placements: materiaal-override
    const node = glb.nodes.find((n) => n.name === deel.knoop);
    if (!node) { stats.missing.push(`${p.naam}:${deel.knoop}`); continue; }
    const [nx, nz] = normalFromBearing(deel.richting);
    const heading = (bearingFromNormal([nz, -nx]) * Math.PI) / 180; // langs de gevel (rechts)
    const y0 = Number.isFinite(deel.y) ? deel.y : groundAt(deel.anker[0] + nx * 0.4, deel.anker[1] + nz * 0.4, heading, deel.breedte / 2, 0.3);
    const m = partMatrix(deel, y0);
    const weg = bagRoof && { dak: insideBag(bagRoof, m, { dak: true }), rest: insideBag(bagRoof, m) }; // ?schil=bag
    for (const prim0 of node.prims) {
      const prim = weg ? filterPrim(prim0, prim0.material === 'dak' ? weg.dak : weg.rest) : prim0;
      if (!prim.indices.length) continue;
      const mat = matByName.get(prim.material) ?? { roughness: 0.9, metalness: 0 };
      const matOf = remap && ((r, g, b) => matByName.get(remap(prim.material, r, g, b)) ?? mat);
      appendPrim(acc[bucketOf(prim.material)], prim, m, mat, bucketOf(prim.material) === 'glas', interiorOf(String(deel.bag ?? p.bag[0] ?? '')), seedOf(String(deel.bag ?? p.bag[0] ?? p.naam)), matOf);
      stats.tris += prim.indices.length / 3;
    }
    stats.delen++;
  }
  return { steen: toGeometry(acc.steen), glas: toGeometry(acc.glas), neon: toGeometry(acc.neon), ...stats };
}

/** De drie materialen (steen, glas, neon) met hun shaderpatches; registreert glas/neon in pandenEmissives(). */
export function pandMaterials() {
  const steen = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  steen.onBeforeCompile = (s) => {
    if (SLIJT) s.uniforms.uSlOn = SL_ON;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRM;\nattribute vec2 aFac;\nvarying vec3 vRM;\nvarying vec2 vFac;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM; vFac = aFac;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRM;\nvarying vec2 vFac;\n' + (SLIJT ? '#define PAN_SLIJT\n' + SLIJT_GLSL : '') + PATTERN_GLSL + (METSEL ? METSELWERK_GLSL : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb = panPattern(diffuseColor.rgb, vFac, vRM.z);${METSEL ? METSEL_STEEN : ''}${SLIJT ? SLIJT_STEEN : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRM.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRM.y;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${PAND_KLEUR ? MATTE_SPEC : ''}`);
    if (!PAND_KLEUR) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#define PAN_OUDE_KLEUR\n#include <common>');
  };
  steen.customProgramCacheKey = () => `panden-steen${METSEL ? '-metsel' : ''}${PAND_KLEUR ? '-mat' : ''}${SLIJT ? '-slijt' : ''}`;
  const glas = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0, envMapIntensity: 2.4, emissive: new THREE.Color('#ffb46a'), emissiveIntensity: 0 });
  glas.onBeforeCompile = (s) => {
    s.uniforms.uHour = WINDOW_UNIFORMS.uHour;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLASS_VARYINGS}\nattribute vec4 aPane;\nattribute vec2 aWin;`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvPane = aPane; vWin = aWin; vPWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vPN = normalize(mat3(modelMatrix) * objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uHour;\n${GLASS_VARYINGS}\n${FACADE_SHADER_GLSL}\n${WINDOW_GATE_GLSL}\n${WINDOW_TINT_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${GLASS_COLOR}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${GLASS_NORMAL}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${GLASS_EMISSIVE}`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${GLASS_REFLECT}`);
  };
  glas.customProgramCacheKey = () => 'panden-glas';
  windowRain(glas, 'vPWPos', 'vPN'); // regen: druppelsporen op de ruiten (src/windowRain.js, leuven.site)
  emissives.length = 0;
  emissives.push([glas, 0.55]);
  const neon = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
  neon.onBeforeCompile = (s) => {
    // neon brandt ook overdag een beetje; 's nachts (emissiveIntensity via daycycle) fel, in de eigen kleur
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = vColor.rgb * (0.45 + emissive.r); // emissive = wit × emissiveIntensity (daycycle)');
  };
  neon.customProgramCacheKey = () => 'panden-neon';
  emissives.push([neon, 1.8]);
  return { steen, glas, neon };
}

const BUCKETS = [['steen', true], ['glas', false], ['neon', false]];

/** Eén ontaarde driehoek met de attributen van een emmer: legt de vorm van een (nog lege) BatchedMesh vast. */
function templateGeometry(k) {
  const g = new THREE.BufferGeometry();
  const f = (n) => new THREE.Float32BufferAttribute(new Float32Array(3 * n), n);
  g.setAttribute('position', f(3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('color', f(3));
  if (k === 'glas') { g.setAttribute('aPane', f(4)); g.setAttribute('aWin', f(2)); } else { g.setAttribute('aRM', f(3)); g.setAttribute('aFac', f(2)); }
  g.setIndex(new THREE.Uint16BufferAttribute([0, 1, 2], 1));
  return g;
}

/**
 * Gebakken panden als stroom: één groep met per emmer een BatchedMesh (één geometrie + instance per pand), gevuld en
 * geleegd naar afstand (lib/pandenStream.js). `update(cam, now)` elke frame (plant zelf om de 0,3 s), `preload(x, z)`
 * vóór "Klaar" (wacht op alles binnen PRELOAD_R). Met `data.eager` (geen index) of ?pandstream=0: alles meteen en
 * nooit weg. `onChange()` na elke wijziging (schaduwcache).
 */
export function createPandenStream(data, { groundAt = footprintY, interiorOf = () => 0, onChange = () => {}, maxFetch = 4, keepAll = new URLSearchParams(globalThis.location?.search ?? '').get('pandstream') === '0', plain = new URLSearchParams(globalThis.location?.search ?? '').get('pandbatch') === '0' } = {}) {
  const group = new THREE.Group();
  group.name = 'panden';
  const mats = pandMaterials();
  const all = keepAll || data.eager;
  const items = data.placements.map((p, i) => {
    const b = pandBounds(p, data.glbs.get(p.glb));
    return { id: i, p, x: b.x, z: b.z, r: b.r, top: b.top, lodR: all ? Infinity : lodRadius(b.top) };
  });
  const state = new Map(); // id → { st: 'loading'|'built'|'loaded', parts: [[mesh, geometryId]], tris }
  const stateOf = (id) => { const s = state.get(id)?.st; return !s ? 'none' : s === 'loaded' ? 'loaded' : 'loading'; };
  const meshes = {};
  const stats = { panden: data.placements.length, geladen: 0, tris: 0, bytes: 0, opgehaald: 0, weg: 0, wachtrij: 0, flushes: 0, groei: 0, missing: [] };
  const glbCache = new Map(); // glb-bestand → Promise<glb> (meerdere panden kunnen één GLB delen)
  const queue = []; // gebouwd, wacht op toevoegen: { item, geos, at }
  let fetching = 0, pending = [], last = -1, cam = { x: 0, z: 0 };
  const waiters = []; // preload: { ids: Set, resolve }

  // de drie meshes meteen (leeg): renderer.compile in main.js compileert hun programma's dan al tijdens het laden,
  // anders hapert het spel als het eerste pand met neon binnenkomt. frustumCulled = false: de omhullende bol van een
  // BatchedMesh ververst three niet als er panden bij komen (per-pand culling blijft: perObjectFrustumCulled)
  for (const [k, cast] of BUCKETS) {
    const bm = new THREE.BatchedMesh(64, 65536 * 2, 65536 * 4, mats[k]);
    bm.name = `panden-${k}`;
    bm.castShadow = cast; bm.receiveShadow = k !== 'neon';
    bm.frustumCulled = false;
    bm.matrixAutoUpdate = false;
    bm.addGeometry(templateGeometry(k)); // attributen vastleggen (zonder normalen compileert three een flat-variant die faalt); geen instance
    meshes[k] = bm;
    group.add(bm);
  }
  const meshFor = (k) => meshes[k];
  // ruimte maken: eerst gaten van weggehaalde panden dichtschuiven, dan pas groter (×1,5)
  function ensureRoom(bm, nv, ni) {
    if (bm.instanceCount + 1 > bm.maxInstanceCount) bm.setInstanceCount(Math.ceil(bm.maxInstanceCount * 1.5) + 1);
    if (bm.unusedVertexCount >= nv && bm.unusedIndexCount >= ni) return;
    bm.optimize();
    if (bm.unusedVertexCount >= nv && bm.unusedIndexCount >= ni) return;
    const usedV = bm._maxVertexCount - bm.unusedVertexCount, usedI = bm._maxIndexCount - bm.unusedIndexCount;
    bm.setGeometrySize(Math.ceil((usedV + nv) * 1.5), Math.ceil((usedI + ni) * 1.5));
    stats.groei++;
  }
  function add({ item, geos }) {
    const s = state.get(item.id);
    if (!s || s.st !== 'built') return;
    s.parts = [];
    for (const [k] of BUCKETS) {
      const geo = geos[k];
      if (!geo) continue;
      if (plain) { // ?pandbatch=0: gewone Mesh per pand en emmer (A/B, meer draw calls)
        const m = new THREE.Mesh(geo, mats[k]);
        m.name = `panden-${k}`; m.castShadow = k === 'steen'; m.receiveShadow = k !== 'neon'; m.matrixAutoUpdate = false;
        group.add(m); s.parts.push([m, -1]);
        continue;
      }
      const bm = meshFor(k, geo);
      ensureRoom(bm, geo.attributes.position.count, geo.index.count);
      const gid = bm.addGeometry(geo);
      bm.addInstance(gid);
      s.parts.push([bm, gid]);
      geo.dispose();
    }
    s.st = 'loaded';
    stats.geladen++; stats.tris += s.tris;
  }
  function remove(id) {
    const s = state.get(id);
    if (!s) return;
    for (const [bm, gid] of s.parts ?? []) {
      if (gid < 0) { bm.removeFromParent(); bm.geometry.dispose(); continue; }
      bm.deleteGeometry(gid); bm._matricesTexture && (bm._matricesTexture.needsUpdate = true);
    }
    if (s.st === 'loaded') { stats.geladen--; stats.tris -= s.tris; stats.weg++; }
    state.delete(id);
  }
  function glbOf(file) {
    let pr = glbCache.get(file);
    if (!pr) {
      pr = data.eager && data.glbs.has(file) ? Promise.resolve(data.glbs.get(file)) : fetchGlb(data.base + file);
      glbCache.set(file, pr);
      pr.then((g) => { if (g?.bytes) { stats.bytes += g.bytes; stats.opgehaald++; } });
    }
    return pr;
  }
  function start(id) {
    const item = items[id];
    state.set(id, { st: 'loading' });
    fetching++;
    glbOf(item.p.glb).then((glb) => {
      fetching--;
      const s = state.get(id);
      if (!s || s.st !== 'loading') return;
      if (!glb) { s.st = 'loaded'; s.parts = []; s.tris = 0; settle(); return; } // ontbreekt: niet blijven proberen
      pending.push({ item, glb });
    });
  }
  // één pand per frame (of meer zolang het binnen ~4 ms blijft) bouwen: geen hik bij het binnenkomen
  function buildSome(budget = 4) {
    const t0 = performance.now();
    while (pending.length && performance.now() - t0 < budget) {
      pending.sort((a, b) => pandDistance(b.item, cam.x, cam.z) - pandDistance(a.item, cam.x, cam.z)); // dichtstbij achteraan
      const { item, glb } = pending.pop();
      const s = state.get(item.id);
      if (!s || s.st !== 'loading') continue;
      const g = buildPandGeometry(item.p, glb, { groundAt, interiorOf, bagRoof: data.bagRoofs?.get(item.p.naam) ?? null });
      for (const m of g.missing) if (!stats.missing.includes(m)) stats.missing.push(m);
      s.st = 'built'; s.tris = g.tris;
      queue.push({ item, geos: g, at: performance.now() / 1000 });
    }
  }
  function flush(force = false) {
    if (!queue.length || !(force || shouldFlush(queue, cam, performance.now() / 1000))) return false;
    for (const q of queue.splice(0)) add(q);
    stats.flushes++;
    onChange();
    settle();
    return true;
  }
  function settle() {
    for (let i = waiters.length - 1; i >= 0; i--) {
      const w = waiters[i];
      if ([...w.ids].every((id) => state.get(id)?.st === 'loaded')) { waiters.splice(i, 1); w.resolve(); }
    }
  }
  function plan() {
    const { load, drop } = streamPlan(items, cam, stateOf);
    let dropped = 0;
    for (const id of drop) { remove(id); dropped++; }
    // laden/bouwen dat intussen buiten bereik viel: afbreken
    for (const [id, s] of state) if (s.st !== 'loaded' && pandDistance(items[id], cam.x, cam.z) > items[id].lodR * 1.3) state.delete(id);
    for (let i = queue.length - 1; i >= 0; i--) if (!state.has(queue[i].item.id)) { const q = queue.splice(i, 1)[0]; for (const k in q.geos) q.geos[k]?.dispose?.(); }
    pending = pending.filter((e) => state.has(e.item.id));
    for (const id of load) { if (fetching >= maxFetch) break; start(id); }
    if (dropped) onChange();
    stats.wachtrij = load.length;
  }
  return {
    group,
    stats,
    items,
    /** Elke frame: cam = camerapositie. Plant om de 0,3 s, bouwt binnen een tijdsbudget, voegt gebundeld toe. */
    update(camPos, now = performance.now()) {
      cam = { x: camPos.x, z: camPos.z };
      if (now - last > 300) { last = now; plan(); }
      buildSome();
      flush();
    },
    /** Alvast ophalen (zonder bouwen of wachten) wat preload(x, z) straks nodig heeft: het netwerk loopt dan parallel aan de bouw. */
    prefetch(x, z) {
      for (const id of (all ? items.map((it) => it.id) : preloadSet(items, x, z))) if (stateOf(id) === 'none') start(id);
    },
    /** Vóór "Klaar": laad en wacht op alles binnen PRELOAD_R van (x, z) (bij `eager`/?pandstream=0 alles). */
    preload(x, z) {
      cam = { x, z };
      const ids = new Set(all ? items.map((it) => it.id) : preloadSet(items, x, z));
      for (const id of ids) if (stateOf(id) === 'none') start(id);
      return new Promise((resolve) => {
        waiters.push({ ids, resolve });
        const tick = () => { buildSome(50); flush(true); settle(); if (waiters.some((w) => w.resolve === resolve)) setTimeout(tick, 16); };
        tick();
      });
    },
  };
}

function newAcc() { return { pos: [], nor: [], col: [], rm: [], fac: [], pane: [], win: [], idx: [] }; }

/** matOf (optioneel, materiaal-override): vertexkleur (sRGB 0..255) → materiaal van die vertex. */
function appendPrim(a, prim, m, mat, glass = false, interior = 0, seed = 0, matOf = null) {
  const base = a.pos.length / 3, P = prim.positions, N = prim.normals, C = prim.colors;
  if (glass) appendPanes(a, prim, m, interior, seed);
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    a.pos.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
    const u = N[i], v = N[i + 1], w = N[i + 2];
    a.nor.push(m[0] * u + m[4] * v + m[8] * w, m[1] * u + m[5] * v + m[9] * w, m[2] * u + m[6] * v + m[10] * w);
    const j = (i / 3) * 3;
    if (C) a.col.push(LIN[C[j]], LIN[C[j + 1]], LIN[C[j + 2]]); else a.col.push(0.8, 0.8, 0.8);
    if (glass) continue;
    const vm = matOf && C ? matOf(C[j], C[j + 1], C[j + 2]) : mat;
    a.rm.push(vm.roughness ?? 0.9, vm.metalness ?? 0, PATTERN[vm.name] ?? 0);
    // vlakcoördinaat voor het patroon: het modelvlak dat het best bij de normaal past (gevel x/y, zijkant z/y, dak x/z)
    const ax = Math.abs(u), ay = Math.abs(v), az = Math.abs(w);
    a.fac.push(az >= ax && az >= ay ? x : ax >= ay ? z : x, az >= ay || ax >= ay ? y : z);
  }
  for (let i = 0; i < prim.indices.length; i++) a.idx.push(base + prim.indices[i]);
}

/** Glas: per vertex de plek in de ruit (aPane) en per ruit een vast getal + soort (aWin), voor de kamer in de shader. */
function appendPanes(a, prim, m, interior = 0, seed = 0) {
  const { pane, panes } = glassPanes(prim.positions, prim.normals, prim.indices);
  const base = a.pane.length / 4;
  for (let i = 0; i < pane.length; i++) a.pane.push(pane[i]);
  const win = new Float32Array((pane.length / 4) * 2);
  for (const p of panes) {
    const [x, y, z] = p.centre;
    const id = paneHash(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
    const kind = p.kind === PANE_KIND.shop ? packPane(p.kind, interior, seed) : p.kind; // etalage: + interieurtype
    for (const v of p.verts) { win[v * 2] = id; win[v * 2 + 1] = kind; }
  }
  for (let i = 0; i < win.length; i++) a.win.push(win[i]);
  if (a.pane.length / 4 !== base + pane.length / 4) throw new Error('aPane loopt uit de pas');
}

function toGeometry(a) {
  if (!a.idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(a.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(a.col, 3));
  if (a.pane.length) { // glas: kamer achter de ruit i.p.v. patroon/ruwheid per vertex
    g.setAttribute('aPane', new THREE.Float32BufferAttribute(a.pane, 4));
    g.setAttribute('aWin', new THREE.Float32BufferAttribute(a.win, 2));
  } else {
    g.setAttribute('aRM', new THREE.Float32BufferAttribute(a.rm, 3));
    g.setAttribute('aFac', new THREE.Float32BufferAttribute(a.fac, 2));
  }
  g.setIndex(a.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(a.idx, 1) : new THREE.Uint16BufferAttribute(a.idx, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}
