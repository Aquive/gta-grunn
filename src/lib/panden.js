// Gebakken panden (docs/panden.md): plaatsingen lezen en omzetten, panden markeren. Puur, zonder three.
// public/models/placements.json:
// { v: 1, panden: [{ naam, glb, bag: [BAG-id], delen: [{ knoop, bag, anker: [x, z], richting, breedte, y? }] }] }
// - knoop  = naam van de GLB-knoop (één gevel(deel), assen: x rechts gezien vanaf de straat, y omhoog, z naar buiten)
// - anker  = midden van de straatgevel op de BAG-footprint (lokale meters), y volgt in het spel uit footprintY
// - richting = kompasrichting van de gevelnormaal (graden, 0 = noord, 90 = oost)
// - breedte = gevelbreedte langs de muur (m), ter controle tegen de footprint
// - botsing (optioneel) = extra botsvlakken in modelcoördinaten [[[x, z], ...], ...] voor delen die buiten de
//   footprint steken (bordes en trappen van het Stadhuis); zie botsingPolygons
// - schil  = (optioneel) { hoogte, helling } of false: dakvlak waaronder de BAG-schil blijft (zie shellPlanes);
//            zonder dit veld volgt het uit de GLB-knoop (modelProfile)
// - materiaal = (optioneel) [{ van, naar, kleuren? }]: GLB-materiaal hermappen zonder opnieuw te bakken (materialRemap),
//            bv. pleistervlakken die als `natuursteen` gebakken zijn → `pleister`
// Per pand optioneel `dakKleur` (#rrggbb) voor het schildak; anders de gemiddelde kleur van materiaal 'dak' in de GLB.

export const PLACEMENTS_VERSION = 1;

/**
 * Materiaalgroepen van de gebakken panden (GLB-materialen; de bakkit scripts/bake/kit.mjs schrijft ze, de loader
 * src/panden.js voegt ze samen tot 3 tekenemmers). De loader valt hierop terug voor materialen die niet in een (ouder)
 * GLB staan, bv. `pleister` via een materiaal-override in placements.json.
 * - natuursteen: lijsten, plinten, omlijstingen (shader: steenlagen met voeg, lib/metselwerk.js mwLimestone)
 * - pleister: gepleisterde/gestucte vlakken (shader: glad, licht vlekkerig, geen voegen; mwPlaster)
 */
export const PAND_MATERIALS = {
  baksteen: { roughness: 0.92, metalness: 0 },
  natuursteen: { roughness: 0.8, metalness: 0 },
  schrijnwerk: { roughness: 0.6, metalness: 0 },
  glas: { roughness: 0.06, metalness: 0.0 },
  ijzer: { roughness: 0.45, metalness: 0.7 },
  dak: { roughness: 0.75, metalness: 0.05 },
  neon: { roughness: 0.4, metalness: 0, emissive: [1, 1, 1] },
  steenplaat: { roughness: 0.82, metalness: 0 }, // grote natuursteenplaten (Forum); patroon in src/panden.js
  pleister: { roughness: 0.88, metalness: 0 }, // glad pleister-/stucwerk; patroon in src/panden.js (mwPlaster)
};

/** Materialen die een override mag lezen en opleveren: alles in de steen-emmer (glas/neon hebben eigen meshes). */
const REMAP_TARGETS = new Set(Object.keys(PAND_MATERIALS).filter((m) => m !== 'glas' && m !== 'neon'));

/**
 * Materiaal-override per deel (placements.json), om een GLB te hermappen zonder opnieuw te bakken:
 * `materiaal: [{ van: 'natuursteen', naar: 'pleister', kleuren: ['e9e4d6', ...] }]`. Vlakken van materiaal `van` met
 * een van die vertexkleuren (sRGB-hex zoals in het bakscript; zonder `kleuren` = alle) krijgen materiaal `naar`.
 * Geeft null (geen override) of een functie (materiaal, r, g, b) → materiaal.
 */
export function materialRemap(rules, warn = () => {}) {
  if (!Array.isArray(rules) || !rules.length) return null;
  const list = [];
  for (const r of rules) {
    if (!r || !REMAP_TARGETS.has(r.van) || !REMAP_TARGETS.has(r.naar)) { warn(`materiaal-override ongeldig: ${JSON.stringify(r)?.slice(0, 80)}`); continue; }
    const kleuren = Array.isArray(r.kleuren) ? new Set(r.kleuren.map((h) => parseInt(String(h).replace('#', ''), 16)).filter(Number.isFinite)) : null;
    list.push({ van: r.van, naar: r.naar, kleuren });
  }
  if (!list.length) return null;
  return (mat, r, g, b) => {
    const key = (r << 16) | (g << 8) | b;
    for (const x of list) if (x.van === mat && (!x.kleuren || x.kleuren.has(key))) return x.naar;
    return mat;
  };
}

/** Gevelnormaal (eenheid, xz) uit een kompasrichting in graden. noord = −z, oost = +x. */
export function normalFromBearing(deg) {
  const r = (deg * Math.PI) / 180;
  return [Math.sin(r), -Math.cos(r)];
}

/** Kompasrichting (0..360) van een normaal [nx, nz]. */
export function bearingFromNormal([nx, nz]) {
  const d = (Math.atan2(nx, -nz) * 180) / Math.PI;
  return Math.round(((d % 360) + 360) % 360 * 100) / 100;
}

/**
 * Straatgevel uit twee footprinthoeken a → b (volgorde maakt niet uit) en de footprint (voor de buitenkant):
 * { anker, richting, breedte, normaal, rechts } met `rechts` = richting van +x in het model (gezien vanaf de straat).
 */
export function edgePlacement(a, b, footprint) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
  if (!(L > 0)) throw new Error('gevel zonder lengte');
  let nx = dz / L, nz = -dx / L;
  const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
  if (footprint && outwardSign(footprint, mx, mz, nx, nz) < 0) { nx = -nx; nz = -nz; } // normaal naar buiten
  const r3 = (v) => Math.round(v * 1000) / 1000;
  return { anker: [r3(mx), r3(mz)], richting: bearingFromNormal([nx, nz]), breedte: r3(L), normaal: [nx, nz], rechts: [nz, -nx] };
}

/** +1 als de normaal van de footprint af wijst: punt 0,5 m ernaast buiten en 0,5 m ertegenin binnen; anders zwaartepunt. */
function outwardSign(fp, mx, mz, nx, nz) {
  const out = insideRing([mx + nx * 0.5, mz + nz * 0.5], fp), inn = insideRing([mx - nx * 0.5, mz - nz * 0.5], fp);
  if (out !== inn) return out ? -1 : 1;
  let cx = 0, cz = 0;
  for (const p of fp) { cx += p[0]; cz += p[1]; }
  cx /= fp.length; cz /= fp.length;
  return (cx - mx) * nx + (cz - mz) * nz > 0 ? -1 : 1;
}

function insideRing([x, z], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * Model → wereld voor één deel: kolom-hoofdmatrix 4×4 (zoals THREE.Matrix4.elements).
 * wereld = anker + x·rechts + y·omhoog + z·normaal; y0 = grondhoogte (footprintY).
 */
export function partMatrix({ anker, richting }, y0 = 0) {
  const [nx, nz] = normalFromBearing(richting);
  const rx = nz, rz = -nx; // rechts = normaal × omhoog
  return [rx, 0, rz, 0, 0, 1, 0, 0, nx, 0, nz, 0, anker[0], y0, anker[1], 1];
}

/** Punt [x, y, z] (model) → wereld met een partMatrix. */
export function applyMatrix(m, [x, y, z]) {
  return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
}

/** placements.json controleren en normaliseren; ongeldige delen worden gemeld en overgeslagen. */
export function parsePlacements(doc, warn = () => {}) {
  if (!doc || doc.v !== PLACEMENTS_VERSION || !Array.isArray(doc.panden)) { if (doc) warn('placements.json: onbekende versie'); return []; }
  const out = [];
  for (const p of doc.panden) {
    if (!p?.naam || !p.glb || !Array.isArray(p.delen)) { warn(`pand zonder naam/glb/delen: ${JSON.stringify(p)?.slice(0, 80)}`); continue; }
    const delen = p.delen.filter((d) => {
      const ok = d && typeof d.knoop === 'string' && Array.isArray(d.anker) && d.anker.length === 2 && d.anker.every(Number.isFinite) && Number.isFinite(d.richting) && d.breedte > 0;
      if (!ok) warn(`${p.naam}: ongeldig deel ${JSON.stringify(d)?.slice(0, 80)}`);
      return ok;
    });
    if (!delen.length) continue;
    const bag = [...new Set([...(p.bag ?? []), ...delen.map((d) => d.bag).filter(Boolean)].map(String))];
    const extra = /^#[0-9a-f]{6}$/i.test(p.dakKleur ?? '') ? { dakKleur: p.dakKleur } : {};
    out.push({ naam: p.naam, glb: p.glb, bag, delen, verberg: p.verberg ?? {}, ...extra });
  }
  return out;
}

/**
 * Panden met een model markeren: `b.pand3d = naam` op de BAG-panden en `poi.pand3d` op de pois binnen die panden.
 * Generatorgevel-details (geveltop, luifel, bouwkit, gevelreclame, graffiti, raamposters, muurreclame) slaan
 * gemarkeerde panden over; de schil (muren/dak) blijft staan onder het model. Geeft het aantal gemarkeerde panden.
 */
export function markPanden(city, placements) {
  const byId = new Map();
  for (const p of placements) for (const id of p.bag) byId.set(String(id), p.naam);
  let n = 0;
  const marked = [];
  for (const b of city.buildings ?? []) {
    const naam = byId.get(String(b.id));
    if (!naam) continue;
    b.pand3d = naam;
    marked.push(b);
    n++;
  }
  for (const poi of city.pois ?? []) {
    for (const b of marked) if (b.footprint && insideRing([poi.x, poi.z], b.footprint)) { poi.pand3d = b.pand3d; break; }
  }
  // vrijstaand pand (paviljoen in een park): een poi net buiten de footprint (≤ 2,5 m) en in geen enkel ander pand hoort
  // er ook bij (anders hangt de generator er een winkelbord aan)
  const near = (poi, fp) => fp.some((p, i) => { const q = fp[(i + 1) % fp.length]; return segDist(poi.x, poi.z, p, q) <= 2.5; });
  for (const poi of city.pois ?? []) {
    if (poi.pand3d) continue;
    const b = marked.find((m) => m.footprint && near(poi, m.footprint));
    if (!b) continue;
    const inOther = (city.buildings ?? []).some((o) => o.footprint && Math.abs((o.footprint[0]?.[0] ?? 1e9) - poi.x) < 150 && Math.abs(o.footprint[0][1] - poi.z) < 150 && insideRing([poi.x, poi.z], o.footprint));
    if (!inOther) poi.pand3d = b.pand3d;
  }
  return n;
}

function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)) : 0;
  return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
}

/** Kamer achter het glas: soort ruit (src/panden.js, fsRoom/fsShop uit lib/facadeShader.js). */
export const PANE_KIND = { room: 0, shop: 1, door: 2 };

/**
 * Ruiten in een glas-primitive (modelruimte: x rechts, y omhoog met 0 = stoep, z naar buiten): samenhangende stukken
 * glas (gedeelde vertices) = één ruit. Per vertex: [u, v, halfU, halfV] = positie t.o.v. het ruitmidden in het
 * glasvlak (u langs de gevel = omhoog × normaal, v omhoog) en de halve ruitmaat (m); per ruit het midden (model),
 * de soort (PANE_KIND: winkelpui/deur alleen op de begane grond) en het aantal vertices.
 * Zo vindt de shader de kamer zonder extra attributen in het GLB.
 */
export function glassPanes(positions, normals, indices) {
  const n = positions.length / 3;
  const parent = new Int32Array(n).map((_, i) => i);
  const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  for (let t = 0; t < indices.length; t += 3) {
    const a = find(indices[t]), b = find(indices[t + 1]), c = find(indices[t + 2]);
    parent[b] = a; parent[find(c)] = a;
  }
  const groups = new Map();
  for (let i = 0; i < n; i++) {
    const r = find(i);
    let g = groups.get(r);
    if (!g) { g = { verts: [], nx: 0, ny: 0, nz: 0 }; groups.set(r, g); }
    g.verts.push(i);
    g.nx += normals[i * 3]; g.ny += normals[i * 3 + 1]; g.nz += normals[i * 3 + 2];
  }
  const pane = new Float32Array(n * 4);
  const panes = [];
  for (const g of groups.values()) {
    // u = omhoog × normaal (horizontaal langs het glas), v = normaal × u; liggend glas: u = x
    let rx = g.nz, rz = -g.nx;
    const rl = Math.hypot(rx, rz);
    if (rl < 1e-3 * Math.hypot(g.nx, g.ny, g.nz) || rl === 0) { rx = 1; rz = 0; } else { rx /= rl; rz /= rl; }
    const nl = Math.hypot(g.nx, g.ny, g.nz) || 1, nx = g.nx / nl, ny = g.ny / nl, nz = g.nz / nl;
    const ux = ny * rz, uy = nz * rx - nx * rz, uz = -ny * rx; // n × r
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, y0 = Infinity;
    for (const i of g.verts) {
      const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
      const u = x * rx + z * rz, v = x * ux + y * uy + z * uz;
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; if (y < y0) y0 = y;
    }
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, hu = Math.max((u1 - u0) / 2, 0.01), hv = Math.max((v1 - v0) / 2, 0.01);
    let cx = 0, cy = 0, cz = 0;
    for (const i of g.verts) {
      const x = positions[i * 3], y = positions[i * 3 + 1], z = positions[i * 3 + 2];
      pane.set([x * rx + z * rz - cu, x * ux + y * uy + z * uz - cv, hu, hv], i * 4);
      cx += x; cy += y; cz += z;
    }
    const k = g.verts.length;
    const vertical = Math.abs(ny) < 0.5;
    const kind = !vertical || y0 > 1.3 ? PANE_KIND.room : hu * 2 > 1.25 && hv * 2 > 1.3 ? PANE_KIND.shop : y0 < 0.6 ? PANE_KIND.door : PANE_KIND.room;
    panes.push({ centre: [cx / k, cy / k, cz / k], half: [hu, hv], kind, verts: g.verts });
  }
  return { pane, panes };
}

/** Vast getal 0..1 per wereldpunt (afgerond op 5 cm): kamer, gordijn en nachtlicht per raam. */
export function paneHash(x, y, z) {
  let h = Math.imul(Math.round(x * 20) | 0, 73856093) ^ Math.imul(Math.round(y * 20) | 0, 19349663) ^ Math.imul(Math.round(z * 20) | 0, 83492791);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---- schil onder het model (BAG-muren/dak van hetzelfde pand) ----------------------------------------------------
// Het model is een gevel(plaat) met hooguit een paar meter dak erachter; de BAG-schil blijft het pand erachter.
// Waar de schil boven het model uitsteekt (dakpannen boven een kroonlijst, schildak te hoog, rand boven de gevel)
// drukken we de schil omlaag onder een schuin vlak per gevel: op de gevellijn = bovenkant van het model, naar
// achteren oplopend met `helling` (m per m). Per hoekpunt y = min(y, vlakken): de schil blijft gesloten (gedeelde
// hoekpunten krijgen dezelfde waarde) en geen driehoek komt boven een vlak uit (lineair interpoleren).

/**
 * Standaardhelling achter een model zonder eigen dakvlak (≈ 14°): vanaf de straat (ooghoogte, ≥ ~40 m) blijft het
 * schildak achter de kroonlijst uit zicht.
 */
export const SCHIL_HELLING = 0.25;
/** Een modeldak telt pas als dakvlak (eigen helling) als het minstens zo diep is; ondieper = gevelkap/kroonlijst. */
export const DAK_DIEPTE = 2;
const HELLING_MIN = 0.15, HELLING_MAX = 1;
const VOOR = 0.5; // m: alles vanaf z = −0,5 (model-z, 0 = BAG-gevellijn) telt als gevelplaat

// Mansardedak (huisKit roofBack: leien dakvlak dat vanaf de kroonlijst over de hele breedte naar achteren oploopt):
// voor/achter hierboven nemen het hoogste punt, ook van smalle delen die boven de kroonlijst uitsteken (kajuit,
// dakkapel, schoorsteen, topgevel). Dan staat de schil over de hele breedte tot die hoogte op de gevellijn en steekt
// hij als baksteenblok boven de kroonlijst en door het dak (Stationsstraat 6 en 7: kajuit met voorvlak op z ≈ −0,3 →
// schil tot 12,9 m bij een kroonlijst van 9,5 m). Heeft het model zo'n dakvlak (naar achteren oplopende
// dak-driehoeken over ≥ DAK_BREED van de breedte in de gevelstrook z ≥ −VOOR), dan geeft modelProfile ook
// dak = { voet, top }: de laagste dakhoogte in de gevelstrook en de top van het dakvlak, elk het DEKKING_Q-kwantiel
// over de breedte (stroken van BIN). shellPlanes legt daar extra vlakken op; het laagste vlak telt, dus de schil
// komt nergens hoger dan zonder dak-vlakken.
const BIN = 0.1; // m: breedte van een x-strook
const DEKKING_Q = 0.1; // ≤ 10 % van de breedte (randen, dakkapellen) telt niet mee
const DAK_BREED = 0.6; // deel van de modelbreedte (gevelstrook) dat het dakvlak moet beslaan
const DAK_STIJGT = 0.1; // dakdriehoek: minstens zoveel m omhoog per m naar achteren (en niet verticaal)

/** Driehoek van een dakvlak dat naar achteren (−z) oploopt; windingsonafhankelijk. */
function rijstNaarAchter(P, a, b, c) {
  const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
  const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz);
  return len > 0 && Math.abs(ny) >= 0.1 * len && nz / ny >= DAK_STIJGT;
}

/**
 * Per x-strook (BIN) de hoogste (laag = false) of laagste (laag = true) y van de driehoeken, afgeknipt op z ≥ zMin;
 * alleen materiaal 'dak' en oplopende dakvlakken als dak = true. Geeft Map<strook, y>.
 */
function stroken(node, zMin, { dak = false, laag = false } = {}) {
  const out = new Map();
  const poly = [];
  for (const prim of node.prims ?? []) {
    const P = prim.positions, I = prim.indices;
    if (!I?.length || (dak && prim.material !== 'dak')) continue;
    for (let t = 0; t + 2 < I.length; t += 3) {
      if (dak && !rijstNaarAchter(P, I[t] * 3, I[t + 1] * 3, I[t + 2] * 3)) continue;
      poly.length = 0;
      for (let e = 0; e < 3; e++) { // Sutherland-Hodgman tegen z ≥ zMin
        const a = I[t + e] * 3, b = I[t + (e + 1) % 3] * 3;
        const za = P[a + 2], zb = P[b + 2], ina = za >= zMin, inb = zb >= zMin;
        if (ina) poly.push(P[a], P[a + 1]);
        if (ina !== inb) { const f = (zMin - za) / (zb - za); poly.push(P[a] + f * (P[b] - P[a]), P[a + 1] + f * (P[b + 1] - P[a + 1])); }
      }
      if (poly.length < 6) continue;
      let xl = Infinity, xr = -Infinity;
      for (let i = 0; i < poly.length; i += 2) { if (poly[i] < xl) xl = poly[i]; if (poly[i] > xr) xr = poly[i]; }
      for (let k = Math.ceil(xl / BIN - 0.5); (k + 0.5) * BIN <= xr; k++) {
        const x = (k + 0.5) * BIN;
        let y = laag ? Infinity : -Infinity;
        for (let i = 0, n = poly.length; i < n; i += 2) {
          const x0 = poly[i], y0 = poly[i + 1], x1 = poly[(i + 2) % n], y1 = poly[(i + 3) % n];
          if (x0 === x1 || (x - x0) * (x - x1) > 0) continue;
          const v = y0 + (y1 - y0) * (x - x0) / (x1 - x0);
          if (laag ? v < y : v > y) y = v;
        }
        if (!Number.isFinite(y)) continue;
        const o = out.get(k);
        if (o === undefined || (laag ? y < o : y > o)) out.set(k, y);
      }
    }
  }
  return out;
}

/** DEKKING_Q-kwantiel van de strookhoogten (van onder). */
const kwantiel = (m) => { const ys = [...m.values()].sort((p, q) => p - q); return ys[Math.floor(DEKKING_Q * (ys.length - 1))]; };

/** { voet, top } van een mansardedak over de breedte van het model, of null (zie boven). */
function mansarde(node) {
  const breed = stroken(node, -VOOR).size;
  const voet = stroken(node, -VOOR, { dak: true, laag: true });
  if (!breed || voet.size < DAK_BREED * breed) return null;
  return { voet: kwantiel(voet), top: kwantiel(stroken(node, -Infinity, { dak: true })) };
}

/**
 * Profiel van een GLB-knoop (model-assen: z naar buiten, y omhoog): { voor, diepte, achter, helling, dak? }.
 * voor = hoogste punt van de gevelplaat (z ≥ −0,5), diepte = hoe ver het model achter de gevellijn reikt,
 * achter = hoogste punt daarachter (dak/dakkapel), helling = (achter − voor) / diepte begrensd als het model een
 * dakvlak heeft (diepte ≥ DAK_DIEPTE), anders SCHIL_HELLING. dak = { voet, top } van een mansardedak over de
 * breedte (alleen als dat lager ligt dan voor/achter; zie boven).
 */
export function modelProfile(node) {
  if (node && node.profile !== undefined) return node.profile; // voorberekend in panden-index.json (lib/pandenIndex.js)
  let voor = -Infinity, achter = -Infinity, zmin = 0;
  for (const prim of node?.prims ?? []) {
    const P = prim.positions;
    for (let i = 0; i < P.length; i += 3) {
      const y = P[i + 1], z = P[i + 2];
      if (z >= -VOOR) { if (y > voor) voor = y; } else if (y > achter) achter = y;
      if (z < zmin) zmin = z;
    }
  }
  if (!Number.isFinite(voor)) return null;
  const diepte = -zmin;
  const helling = diepte >= DAK_DIEPTE && achter > voor ? Math.min(HELLING_MAX, Math.max(HELLING_MIN, (achter - voor) / diepte)) : SCHIL_HELLING;
  const prof = { voor, diepte, achter: Number.isFinite(achter) ? achter : voor, helling };
  if (diepte >= DAK_DIEPTE) {
    const dak = mansarde(node);
    if (dak && dak.top > dak.voet + 0.05 && (dak.voet < prof.voor - 0.01 || dak.top < prof.achter - 0.01)) prof.dak = dak;
  }
  return prof;
}

/**
 * Vlakken per BAG-id: Map<id, [{ anker, normaal, hoogte, helling }]> voor elk deel met een knoop in de GLB.
 * Zonder eigen dakvlak één vlak: bovenkant gevel + SCHIL_HELLING. Met een dakvlak (diepte ≥ DAK_DIEPTE) twee: tot de
 * achterkant van het modeldak de helling van dat dak, daarachter weer SCHIL_HELLING vanaf de top van het modeldak
 * (anders rijst de schil achter een steile mansarde als een schuin vlak op). Het laagste vlak telt (shellCap).
 * Met een mansardedak (prof.dak) nog twee: van de dakvoet naar de top en daarachter SCHIL_HELLING (`mansarde: false` = uit).
 * `deel.schil` (placements) gaat voor: false = deze gevel drukt de schil niet, { hoogte, helling } = één vast vlak.
 * hoogte is t.o.v. de grond van het model (in de schil: t.o.v. y = 0 van buildings.bin) en geldt op de gevellijn.
 */
export function shellPlanes(placements, glbs, { mansarde = true } = {}) {
  const out = new Map();
  for (const p of placements) {
    const glb = glbs?.get(p.glb);
    for (const d of p.delen) {
      if (d.schil === false || !d.bag) continue;
      const prof = modelProfile(glb?.nodes?.find((n) => n.name === d.knoop));
      const vast = Number.isFinite(d.schil?.hoogte) || Number.isFinite(d.schil?.helling);
      const hoogte = Number.isFinite(d.schil?.hoogte) ? d.schil.hoogte : prof?.voor;
      if (!Number.isFinite(hoogte)) continue;
      const vlak = (h, k) => ({ anker: d.anker, normaal: normalFromBearing(d.richting), hoogte: h, helling: k });
      const vlakken = [vlak(hoogte, Number.isFinite(d.schil?.helling) ? d.schil.helling : vast ? SCHIL_HELLING : prof.helling)];
      if (!vast && Math.abs(prof.helling - SCHIL_HELLING) > 1e-3) vlakken.push(vlak(prof.achter - SCHIL_HELLING * prof.diepte, SCHIL_HELLING));
      if (!vast && mansarde && prof.dak) { // onder het mansardedak: van de dakvoet naar de top, daarachter flauw (zie mansarde())
        const { voet, top } = prof.dak;
        vlakken.push(vlak(voet, Math.min(HELLING_MAX, (top - voet) / prof.diepte)), vlak(top - SCHIL_HELLING * prof.diepte, SCHIL_HELLING));
      }
      const id = String(d.bag);
      if (!out.has(id)) out.set(id, []);
      out.get(id).push(...vlakken);
    }
  }
  return out;
}

/** Hoogte van het laagste vlak in (x, z); t = afstand achter de gevellijn. Infinity zonder vlakken. */
export function shellCap(planes, x, z) {
  let cap = Infinity;
  for (const { anker, normaal, hoogte, helling } of planes) {
    const t = -((x - anker[0]) * normaal[0] + (z - anker[1]) * normaal[1]);
    const h = hoogte + helling * t;
    if (h < cap) cap = h;
  }
  return cap;
}

/**
 * Schil van één pand onder zijn vlakken drukken (in place, `positions` = gedecodeerde buildings.bin met y vanaf 0).
 * Muren, binnenmuren en dak. Grondhoogte (y ≤ 0) blijft. Geeft het aantal verlaagde hoekpunten.
 */
export function capShell(positions, b, planes) {
  if (!planes?.length || !positions) return 0;
  let n = 0;
  const runs = [[b.wallStart, b.wallCount], [b.innerWallStart, b.innerWallCount], [b.roofStart, b.roofCount]];
  for (const [start, count] of runs) {
    if (!(count > 0) || !Number.isFinite(start)) continue;
    for (let i = start, end = start + count; i < end; i += 3) {
      const cap = Math.max(0, shellCap(planes, positions[i], positions[i + 2]));
      if (positions[i + 1] > cap + 1e-4) { positions[i + 1] = cap; n++; }
    }
  }
  return n;
}

/** Gemiddelde sRGB-kleur (#rrggbb) van alle hoekpunten met materiaal `mat` in de knopen `names`; null als er geen zijn. */
export function materialHex(glb, names, mat = 'dak') {
  let r = 0, g = 0, b = 0, n = 0;
  const want = new Set(names);
  for (const node of glb?.nodes ?? []) {
    if (!want.has(node.name)) continue;
    if (node.dakSum !== undefined) { // voorberekend in panden-index.json (lib/pandenIndex.js); alleen voor 'dak'
      if (node.dakSum && mat === 'dak') { r += node.dakSum[0]; g += node.dakSum[1]; b += node.dakSum[2]; n += node.dakSum[3]; }
      continue;
    }
    for (const prim of node.prims) {
      if (prim.material !== mat || !prim.colors) continue;
      const C = prim.colors;
      for (let i = 0; i + 2 < C.length; i += 3) { r += C[i]; g += C[i + 1]; b += C[i + 2]; n++; }
    }
  }
  if (!n) return null;
  const h = (v) => Math.round(v / n).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/**
 * Schil van alle gemarkeerde panden aanpassen aan hun model: verlagen onder de vlakken (capShell) en het schildak in
 * de dakkleur van het model (`dakKleur` uit placements, anders materiaal 'dak' van de eigen knopen, dan van het hele
 * model). Vóór buildWorld aanroepen (alles wat positions leest ziet dan de aangepaste schil).
 * `opts.cap === false` (?schil=bag): alleen achter het modelvlak schuiven en de dakkleur, niet verlagen.
 * Geeft { panden, hoekpunten }.
 */
// ---- schil achter het model ---------------------------------------------------------------------------------------
// De BAG-schil (3D BAG-muren) ligt niet overal op de rechte gevellijn uit gevel(): hij kan scheef staan of uitbuiken
// en dan een paar cm vóór het modelvlak komen, en de generatorgevel erop (baksteen, kozijnen, bogen uit de atlas) prikt
// dan door de ruiten van het model (Vismarkt 28, rechteras: +5 cm). Daarom schuift elk schilhoekpunt binnen de
// gevelbreedte dat vóór SCHIL_TERUG achter het modelvlak ligt, langs de gevelnormaal naar SCHIL_TERUG terug. Per
// hoekpunt alleen afhankelijk van zijn positie: de schil blijft dicht. Hoekpunten verder dan SCHIL_UIT vóór het model
// blijven staan (dat is geen afwijking maar een ander bouwdeel).

/** m achter het modelvlak (z = 0 van de knoop; het glas staat op z ≈ 0,03) tot waar de schil wijkt. */
export const SCHIL_TERUG = 0.04;
/** m vóór het modelvlak: tot hier telt een schilhoekpunt als afwijking van de gevellijn. */
export const SCHIL_UIT = 0.6;

/** Modelvlakken per BAG-id: Map<id, [{ anker, normaal, rechts, half }]> (delen met `schil: false` doen niet mee). */
export function shellFronts(placements) {
  const out = new Map();
  for (const p of placements) for (const d of p.delen) {
    if (d.schil === false || !d.bag) continue;
    const normaal = normalFromBearing(d.richting);
    const id = String(d.bag);
    if (!out.has(id)) out.set(id, []);
    out.get(id).push({ anker: d.anker, normaal, rechts: [normaal[1], -normaal[0]], half: d.breedte / 2 + 0.02 });
  }
  return out;
}

/** Schil van één pand achter zijn modelvlakken schuiven (in place). Geeft het aantal verschoven hoekpunten. */
export function pushShell(positions, b, fronts) {
  if (!fronts?.length || !positions) return 0;
  let n = 0;
  const runs = [[b.wallStart, b.wallCount], [b.innerWallStart, b.innerWallCount], [b.roofStart, b.roofCount]];
  for (const [start, count] of runs) {
    if (!(count > 0) || !Number.isFinite(start)) continue;
    for (let i = start, end = start + count; i < end; i += 3) {
      for (const { anker, normaal, rechts, half } of fronts) {
        const dx = positions[i] - anker[0], dz = positions[i + 2] - anker[1];
        if (Math.abs(dx * rechts[0] + dz * rechts[1]) > half) continue;
        const z = dx * normaal[0] + dz * normaal[1];
        if (z <= -SCHIL_TERUG || z > SCHIL_UIT) continue;
        const shift = -SCHIL_TERUG - z;
        positions[i] += normaal[0] * shift; positions[i + 2] += normaal[1] * shift;
        n++;
      }
    }
  }
  return n;
}

export function fitShells(city, positions, placements, glbs, opts) {
  const planes = shellPlanes(placements, glbs, opts);
  const fronts = shellFronts(placements);
  const kleur = new Map();
  for (const p of placements) {
    const glb = glbs?.get(p.glb);
    const heel = p.dakKleur ?? materialHex(glb, p.delen.map((d) => d.knoop));
    for (const id of p.bag) {
      const eigen = p.delen.filter((d) => String(d.bag) === id).map((d) => d.knoop);
      const c = p.dakKleur ?? (eigen.length ? materialHex(glb, eigen) : null) ?? heel;
      if (c) kleur.set(id, c);
    }
  }
  let panden = 0, hoekpunten = 0, terug = 0;
  for (const b of city.buildings ?? []) {
    if (!b.pand3d || b.source !== 'bag') continue;
    const id = String(b.id);
    if (kleur.has(id)) b.roofColour = kleur.get(id);
    terug += pushShell(positions, b, fronts.get(id)); // eerst naar achteren, dan omlaag (de vlakken lopen naar achteren op)
    const n = opts?.cap === false ? 0 : capShell(positions, b, planes.get(id)); // ?schil=bag: BAG-blok blijft heel (lib/schilBag.js)
    if (n) { panden++; hoekpunten += n; }
  }
  return { panden, hoekpunten, terug };
}

/**
 * Namen van panden waarvan het eigen botsvlak (deel.botsing met `botsingVervangt: true`) de footprint vervangt, omdat
 * de footprint meters naast het model ligt (Forum: OSM-footprint ≠ 3D BAG-volume). world.js laat die footprints weg.
 */
export function botsingVervangt(placements) {
  return new Set((placements ?? []).filter((p) => (p.delen ?? []).some((d) => d.botsingVervangt === true && Array.isArray(d.botsing))).map((p) => p.naam));
}

/**
 * Extra botsvlakken van gebakken panden (deel.botsing, modelcoördinaten [x, z]) als gesloten wereldringen [[x, z], ...].
 * Voor delen die buiten de footprint steken (world.js voegt ze toe aan de collisionPolygons).
 */
export function botsingPolygons(placements) {
  const out = [];
  for (const p of placements ?? []) for (const d of p.delen ?? []) {
    if (!Array.isArray(d.botsing)) continue;
    const m = partMatrix(d, 0);
    for (const ring of d.botsing) {
      if (!Array.isArray(ring) || ring.length < 3) continue;
      const w = ring.map(([x, z]) => { const q = applyMatrix(m, [x, 0, z]); return [q[0], q[2]]; });
      w.push([...w[0]]);
      out.push(w);
    }
  }
  return out;
}
