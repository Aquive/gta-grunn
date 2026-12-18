import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBreakables, createFallGroup } from './lib/breakable.js';
import { createInstanceFall, createInstanceWobble, unfilter as unfilterMatrix } from './instanceFall.js';
import { MASS, markSoft } from './lib/softHit.js';
import { createSiteIndex } from './lib/abriGround.js';
import { clearAround } from './lib/roadsideSite.js';
import { placeAbris, abriRing, busStopProps } from './lib/abriPlacement.js';
import { withoutAbriProps } from './lib/propKeepouts.js';
import { treeKeepouts } from './lib/treeKeepouts.js';
import { filterTrees, nearestSpacing } from './lib/trees.js';
import { snapTreesToPits } from './lib/treePits.js';
import { TREE_TYPE_NAMES, treeVariant } from './lib/treeTypes.js';
import { buildTreeBatches } from './treeModels.js';
import { surfaceY, baseY, underDeck, inSleuf, groundLowY, groundY, getLiftField } from './lib/surface.js';
import { isLargeBridge, bridgeLamps, underpassLamps, ceilingLampY, sagCurve, sagLampY } from './lib/brugVerlichting.js';
import { lampStyleOf, LAMP_STYLES, CONTAINER_COLOURS } from './lib/lampStyles.js';
import { retypeLamps, inRingArea } from './lib/lampTypes.js';
import { roadIndex } from './lib/gemeenteObjecten.js';
import { LAMP_GEOMETRIES, LAMP_FAR_GEOMETRIES, wallLampGeometry, spanLampGeometry, spanCableGeometry, deckLampGeometry, ceilingLampGeometry } from './lib/furnitureModels.js';
import { stopId } from './lib/abriPosters.js';
import { boardLayout } from './lib/stopBoard.js';
import { vehiclesV2 } from './lib/vehicleLook.js';
import { BIKE_VARIANTS, BIKE_PAINTS, bikeVariantFor, encodeBikeColor, bikeVariantShader, bikeFrameGeometry, bikeFarGeometry } from './lib/bikeModels.js';
import { ABRI_FOOTPRINT, abriFrameMaterial, abriFrameGeometry, abriGlassGeometry, abriPosterQuads, abriSignQuads, createPosterAtlas } from './abri.js';

const SMALL_TREE = 7; // m: lagere bomen knakken bij een aanrijding, hogere laten de auto er met een schok door

const OLD_BIKE_COLOURS = ['#1a1a1a', '#2a4f9c', '#b02a2a', '#2f7d3a', '#ececec', '#8a8f94'];
const MAX_BIKES_PER_RACK = 30;
const BIKE_SPACING = 0.45;
/** Afstand (m) waarachter fietsen de grove variant krijgen; capaciteit vanaf waar een stalling een etagerek is. */
const BIKE_LOD_DIST = 35, ETAGE_CAP = 200;
export const SIGN_W = 384, SIGN_H = 192, SIGN_COLS = 4, SIGN_ROWS = 16; // cel 2:1 = het bord (1,0 × 0,5 m)

const M = new THREE.Matrix4(), BASE = new THREE.Matrix4(), LOCAL = new THREE.Matrix4();
const Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const Y = new THREE.Vector3(0, 1, 0);

/** BASE = T(x,y,z) * Ry(rot) * S(s) */
function base(x, y, z, rot = 0, s = 1) {
  Q.setFromAxisAngle(Y, rot);
  return BASE.compose(V.set(x, y, z), Q, new THREE.Vector3(s, s, s));
}
/** Lokale offset (lx,ly,lz) en eigen rotatie om y binnen BASE. */
function part(b, lx, ly, lz, ry = 0) {
  Q.setFromAxisAngle(Y, ry);
  LOCAL.compose(V.set(lx, ly, lz), Q, ONE);
  return M.multiplyMatrices(b, LOCAL);
}

/** Afstand (m, xz) waarachter lantaarns de goedkope verre variant krijgen. */
const LAMP_LOD_DIST = 70;
/** `?lampentype=0` = lantaarntypes zoals in city.json (straal rond de oorsprong) i.p.v. straatsoort + Diepenring (A/B). */
function lampRetypeEnabled() {
  try { return new URLSearchParams(location.search).get('lampentype') !== '0'; } catch { return true; }
}
/** `?lampenlod=0` = geen verre lantaarnvariant (A/B-metingen). */
function lampLodEnabled() {
  try { return new URLSearchParams(location.search).get('lampenlod') !== '0'; } catch { return true; }
}

/** Lantaarntype per straatsoort en Diepenring (lib/lampTypes.js); zelfde volgorde = zelfde instance-indexen. */
function typedLamps(lamps, city) {
  if (!lamps.length || !lampRetypeEnabled() || !city.roads?.length) return lamps;
  return retypeLamps(lamps, roadIndex(city.roads), inRingArea);
}

function instanced(geometry, material, count, castShadow = true) {
  const m = new THREE.InstancedMesh(geometry, material, Math.max(count, 1));
  m.count = count;
  m.castShadow = castShadow;
  m.frustumCulled = false; // instances liggen over de hele stad
  return m;
}

/** Eén atlas-canvas met alle naamborden (haltenaam + lijnenlijst uit GTFS); null zonder DOM (tests). */
export function signAtlas(stops, rows = SIGN_ROWS) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = SIGN_W * SIGN_COLS;
  c.height = SIGN_H * rows;
  const g = c.getContext('2d');
  const fit = (text, maxW, size, min, weight = 'bold') => {
    g.font = `${weight} ${size}px sans-serif`;
    while (g.measureText(text).width > maxW && size > min) g.font = `${weight} ${--size}px sans-serif`;
  };
  stops.slice(0, SIGN_COLS * rows).forEach((s, i) => {
    const x = (i % SIGN_COLS) * SIGN_W, y = Math.floor(i / SIGN_COLS) * SIGN_H, band = 62;
    g.fillStyle = '#f5c400';
    g.fillRect(x, y, SIGN_W, band);
    g.fillStyle = '#fafafa';
    g.fillRect(x, y + band, SIGN_W, SIGN_H - band);
    g.strokeStyle = '#1b1b1b';
    g.lineWidth = 5;
    g.strokeRect(x + 3, y + 3, SIGN_W - 6, SIGN_H - 6);
    g.fillStyle = '#1b1b1b';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fit(s.name, SIGN_W - 24, 40, 14);
    g.fillText(s.name, x + SIGN_W / 2, y + band / 2 + 2);
    const lay = boardLayout(s.board);
    g.textAlign = 'left';
    if (lay.mode === 'rows') {
      const rowH = (SIGN_H - band - 10) / 4;
      lay.rows.forEach((r, k) => {
        const ry = y + band + 6 + k * rowH, bw = 60, bh = rowH - 4;
        g.fillStyle = r.color; g.fillRect(x + 10, ry, bw, bh);
        g.fillStyle = r.textColor; g.textAlign = 'center';
        fit(r.ref, bw - 6, bh - 4, 10); g.fillText(r.ref, x + 10 + bw / 2, ry + bh / 2 + 1);
        g.fillStyle = '#1b1b1b'; g.textAlign = 'left';
        fit(r.text, SIGN_W - bw - 36, 22, 9, '600'); g.fillText(r.text, x + 10 + bw + 8, ry + bh / 2 + 1);
      });
    } else {
      const cw = 42, ch = 30, per = Math.floor((SIGN_W - 12) / (cw + 4));
      lay.chips.forEach((r, k) => {
        const cx = x + 8 + (k % per) * (cw + 4), cy = y + band + 8 + Math.floor(k / per) * (ch + 5);
        g.fillStyle = r.color; g.fillRect(cx, cy, cw, ch);
        g.fillStyle = r.textColor; g.textAlign = 'center';
        fit(r.ref, cw - 4, 22, 9); g.fillText(r.ref, cx + cw / 2, cy + ch / 2 + 1);
      });
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Straatobjecten uit city.props: InstancedMeshes (≤ 10 draw calls) + 3 BatchedMeshes voor de bomen.
 * @returns {{group: THREE.Group, collisionPolygons: number[][][], counts: Record<string, number>}}
 */
export function buildProps(city, { skipRail = null } = {}) {
  const railMoved = []; // leuninglampen op een beweegbaar val: draaien mee met het val (src/bridgeOpen.js), niet in gevelverlichting
  let lampMaterial = null, lampControl = null, posterAtlas = null;
  const group = new THREE.Group();
  group.name = 'props';
  const collisionPolygons = [];
  const falls = []; // omrijdbare sets (instanceFall.js / lib/breakable.js): step(dt)/reset()
  const props = city.props ?? [];
  const by = (kind) => props.filter((p) => p.kind === kind);
  const trees = snapTreesToPits(by('tree'), city.ground), bikes = by('bikes'), lamps = typedLamps(withoutAbriProps(by('lamp'), city), city), stops = busStopProps(city);
  /** Eén materiaal voor lantaarns, wand- en overspanningslampen: het gloeiende deel (vertexkleur r=1) brandt 's nachts. */
  const getLampMaterial = () => {
    if (lampMaterial) return lampMaterial;
    // Gloeiend deel: vertexkleur r = 1, g/b = lichtkleur van het type (lib/lampTypes.js: warm in de binnenstad, neutraalwit langs
    // hoofdwegen); emissive = wit × die kleur. Overdag (emissive uit) houdt het glas een bleke, neutrale kleur.
    lampMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.45, emissive: '#ffffff', emissiveIntensity: 0.6 });
    lampMaterial.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n  float lampGlow = step(0.99, vColor.r);\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.8, 0.76), lampGlow);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= lampGlow * vColor.rgb;');
    };
    lampMaterial.customProgramCacheKey = () => 'lamp-glow-v2';
    return lampMaterial;
  };
  // Gemeentepunten die op de BGT-rijbaan/het fietspad vallen (OSM-wegbreedte te ruim geschat): naar de dichtstbijzijnde vrije plek of weg.
  const roadSite = props.some((p) => p.kind === 'container' || p.kind === 'charger' || p.kind === 'pmeter') ? createSiteIndex(city) : null;
  const offRoad = (list) => list.map((o) => { const q = clearAround(roadSite, o.x, o.z); return q && (q[0] !== o.x || q[1] !== o.z) ? { ...o, x: q[0], z: q[1] } : q && o; }).filter(Boolean);
  const containers = offRoad(by('container')), chargers = offRoad(by('charger')), fountains = by('fountain'), meters = offRoad(by('pmeter'));

  // Bomen: opgeschoond (geen bomen op rijbaan/in gebouw/water, geen dubbelen), 6 soorten met elk TREE_VARIANTS vertakte
  // modellen (src/treeModels.js): drie BatchedMeshes (schors, blad, verre kroon) voor alle bomen samen.
  const treeStats = { raw: trees.length, removed: { building: 0, water: 0, road: 0, duplicate: 0, keepout: 0 }, types: {} };
  const { kept: keptAll, removed } = filterTrees(trees, { ...city, keepouts: treeKeepouts(city, stops) });
  const keptTrees = keptAll.filter((t) => !underDeck(t.x, t.z) && !inSleuf(t.x, t.z)); // niet door het dek of in de sleuf van een onderdoorgang
  treeStats.removed = removed;
  let treeControl = null;
  if (keptTrees.length) {
    const gap = nearestSpacing(keptTrees);
    const treePolys = [];
    const items = keptTrees.map((t, i) => {
      const v = treeVariant(t, gap[i]);
      treePolys.push([[t.x - 0.4, t.z - 0.4], [t.x + 0.4, t.z - 0.4], [t.x + 0.4, t.z + 0.4], [t.x - 0.4, t.z + 0.4], [t.x - 0.4, t.z - 0.4]]);
      return { x: t.x, z: t.z, ...v };
    });
    for (const name of TREE_TYPE_NAMES) treeStats.types[name] = items.filter((t) => t.type === name).length;
    treeControl = buildTreeBatches(items);
    treeStats.models = treeControl.stats;
    group.add(...treeControl.meshes);
    // Omrijden (lib/softHit.js): jonge/kleine bomen (< SMALL_TREE m) knakken en vallen om; grote bomen blijven staan,
    // de auto gaat erdoorheen met een schok (flink afremmen, camera schudt) en de boom zwiept na.
    const small = [], smallPolys = [], big = [];
    items.forEach((t, i) => {
      const inst = treeControl.instancesAt(t.x, t.z), poly = treePolys[i];
      collisionPolygons.push(poly);
      if (!inst) { markSoft(poly, MASS.boomGroot, { shock: true, kind: 'boom' }); return; }
      if (t.height < SMALL_TREE) { small.push(inst); smallPolys.push(markSoft(poly, MASS.boomJong, { kind: 'boom-jong' })); }
      else { const k = big.length; big.push(inst); markSoft(poly, MASS.boomGroot, { shock: true, kind: 'boom' }).onShock = (dx, dz) => treeWobble.kick(k, dx, dz); }
    });
    if (small.length) falls.push(createInstanceFall({ parts: small, polys: smallPolys, mass: MASS.boomJong, maxAngle: 0.8 }));
    const treeWobble = createInstanceWobble({ parts: big });
    falls.push({ step: treeWobble.step, reset: treeWobble.reset });
    treeStats.omrijden = { knakken: small.length, schok: big.length };
  }

  // Fietsenrekken: n = ceil(capacity/2) fietsen in een rij langs rot; fietsen staan dwars erop. Nieuw uiterlijk: de fiets
  // uit leuven.site (MIT, port in lib/bikeModels.js, wielen met spaken inbegrepen) in Groningse varianten (omafiets, heren,
  // transport, barrel met krat, moederfiets, bakfiets; masker in de instancekleur), per twee fietsen een nietje, bij grote
  // stallingen (capaciteit ≥ ETAGE_CAP) een etagerek met een tweede laag. Alles in `fiets-frames` (instances
  // 0..nBikes-1 = fietsen, daarna de rekken); voorbij BIKE_LOD_DIST de grove fiets `fiets-frames-ver`. Geen aparte
  // wielenmesh meer: zelfde aantal draw calls als het oude frames + wielen. `?voertuigen=0` = oude fietsen.
  const bikeSlots = [], bikeApi = { slots: bikeSlots, hide() {}, show() {}, isHidden: () => false }; // rijbare rekfietsen (alleen in het nieuwe uiterlijk)
  const racks = bikes.map((b) => ({ b, n: Math.min(MAX_BIKES_PER_RACK, Math.ceil((b.capacity ?? 10) / 2)) }));
  const nBikes = racks.reduce((a, r) => a + r.n, 0);
  if (nBikes && !vehiclesV2()) { // oud uiterlijk (A/B: ?voertuigen=0)
    const frames = instanced(new THREE.BoxGeometry(0.05, 0.5, 1.7), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, metalness: 0.3 }), nBikes);
    const wheels = instanced(new THREE.TorusGeometry(0.33, 0.03, 4, 12).rotateY(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.8 }), nBikes * 2, false); // 96 i.p.v. 144 driehoeken; de dunne wielen werpen geen eigen schaduw (bespaart ook schaduwpass-driehoeken)
    frames.name = 'fiets-frames'; wheels.name = 'fiets-wielen';
    const col = new THREE.Color();
    let k = 0;
    const bikeParts = [], bikePolys = [];
    racks.forEach(({ b, n }) => {
      const rot = b.rot ?? 0;
      const rb = base(b.x, baseY(b.x, b.z), b.z, rot); // lokale z = rijrichting, x = dwars
      for (let j = 0; j < n; j++) {
        const along = (j - (n - 1) / 2) * BIKE_SPACING;
        const bikeBase = new THREE.Matrix4().multiplyMatrices(rb, new THREE.Matrix4().makeTranslation(0, 0, along));
        // fiets dwars op de rij: extra 90° om y
        const bb = new THREE.Matrix4().multiplyMatrices(bikeBase, new THREE.Matrix4().makeRotationY(Math.PI / 2));
        frames.setMatrixAt(k, part(bb, 0, 0.55, 0));
        frames.setColorAt(k, col.set(OLD_BIKE_COLOURS[(k * 5 + Math.floor(Math.abs(b.x))) % 6]));
        wheels.setMatrixAt(2 * k, part(bb, 0, 0.36, -0.6));
        wheels.setMatrixAt(2 * k + 1, part(bb, 0, 0.36, 0.6));
        // omrijdbaar: elke fiets valt los om (0,5 × 1,7 m dwars op de rij)
        const e = bikeBase.elements, cx = e[12], cz = e[14], ux = Math.cos(rot), uz = -Math.sin(rot); // lokale x (fietsas) in wereld-xz
        const ax = ux * 0.85, az = uz * 0.85, bx = -uz * 0.2, bz = ux * 0.2;
        bikePolys.push([[cx - ax - bx, cz - az - bz], [cx + ax - bx, cz + az - bz], [cx + ax + bx, cz + az + bz], [cx - ax + bx, cz - az + bz], [cx - ax - bx, cz - az - bz]]);
        bikeParts.push([[frames, k], [wheels, 2 * k], [wheels, 2 * k + 1]]);
        k++;
      }
    });
    collisionPolygons.push(...bikePolys);
    falls.push(createInstanceFall({ parts: bikeParts, polys: bikePolys, mass: MASS.fiets, drop: bikeParts.map(() => 0.55) }));
    group.add(frames, wheels);
  }
  else if (nBikes) {
    const nRacks = racks.reduce((a, r) => a + Math.ceil(r.n / 2), 0);
    const frameMat = bikeVariantShader(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.25 }), 'fiets-rek');
    const frames = instanced(bikeFrameGeometry(), frameMat, nBikes + nRacks);
    frames.customDepthMaterial = bikeVariantShader(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'fiets-rek-diepte');
    frames.name = 'fiets-frames';
    const farFrames = instanced(bikeFarGeometry(), frameMat, nBikes + nRacks, false);
    farFrames.name = 'fiets-frames-ver'; farFrames.count = 0;
    farFrames.userData.noLift = farFrames.userData.lifted = true; // volgt de matrices van de nabije mesh (cellCull)
    frames.userData.lodFar = { mesh: farFrames, dist: BIKE_LOD_DIST };
    const col = new THREE.Color();
    const RX = new THREE.Matrix4();
    let k = 0, h = nBikes;
    const bikeParts = [], bikePolys = [], bikeDrop = [];
    const slotM = new THREE.Matrix4();
    racks.forEach(({ b, n }, ri) => {
      const rot = b.rot ?? 0, etage = (b.capacity ?? 0) >= ETAGE_CAP;
      const rb = base(b.x, baseY(b.x, b.z), b.z, rot); // lokale z = rijrichting, x = dwars
      const seed = Math.floor(Math.abs(b.x) * 7 + Math.abs(b.z) * 13) + ri;
      for (let j = 0; j < n; j++) {
        const along = (j - (n - 1) / 2) * BIKE_SPACING;
        const rnd = (s) => { const v = Math.sin((seed + j * 31 + s * 7.13) * 12.9898) * 43758.5453; return v - Math.floor(v); };
        const upper = etage && j % 2 === 1;
        const variant = etage ? (rnd(1) < 0.5 ? 'oma' : 'heren') : bikeVariantFor(j, seed);
        // fiets dwars op de rij (extra 90° om y), scheef: wat draaien, iets verschoven en een tikje overhellend
        const bb = new THREE.Matrix4().multiplyMatrices(rb, new THREE.Matrix4().makeTranslation(0, upper ? 1.22 : 0, along));
        bb.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2 + (etage ? 0 : (rnd(2) - 0.5) * 0.35)));
        bb.multiply(new THREE.Matrix4().makeTranslation(0, 0, (rnd(3) - 0.5) * (etage ? 0.1 : 0.4) + (upper ? -0.1 : 0)));
        bb.multiply(RX.makeRotationZ(etage ? 0 : (rnd(4) - 0.5) * 0.12));
        frames.setMatrixAt(k, bb);
        col.set(BIKE_PAINTS[Math.floor(rnd(5) * BIKE_PAINTS.length)]);
        frames.setColorAt(k, encodeBikeColor(col, BIKE_VARIANTS[variant]));
        { const e = bb.elements; bikeSlots.push({ k, x: e[12], y: e[13], z: e[14], yaw: Math.atan2(e[8], e[10]), upper, variant, color: col.clone() }); } // Leuven-yaw van de voorkant (-sin, -cos); zie src/rideBike.js
        // omrijdbaar zoals het oude uiterlijk: elke fiets valt los om (0,4 × 1,7 m dwars op de rij); oorsprong op de grond
        const e = new THREE.Matrix4().multiplyMatrices(rb, new THREE.Matrix4().makeTranslation(0, 0, along)).elements;
        const cx = e[12], cz = e[14], ux = Math.cos(rot), uz = -Math.sin(rot), ax = ux * 0.85, az = uz * 0.85, bx = -uz * 0.2, bz = ux * 0.2;
        bikePolys.push([[cx - ax - bx, cz - az - bz], [cx + ax - bx, cz + az - bz], [cx + ax + bx, cz + az + bz], [cx - ax + bx, cz - az + bz], [cx - ax - bx, cz - az - bz]]);
        bikeParts.push([[frames, k]]); bikeDrop.push(upper ? 1.22 : 0);
        k++;
        if (j % 2 === 0) { // rek tussen dit paar fietsen (nietje) of een etagemodule
          const mid = along + (j + 1 < n ? BIKE_SPACING / 2 : 0);
          const hb = new THREE.Matrix4().multiplyMatrices(rb, new THREE.Matrix4().makeTranslation(0, 0, etage ? along : mid));
          hb.multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2));
          frames.setMatrixAt(h, hb);
          frames.setColorAt(h++, encodeBikeColor(col.set('#ffffff'), BIKE_VARIANTS[etage ? 'etage' : 'nietje']));
        }
      }
    });
    collisionPolygons.push(...bikePolys);
    falls.push(createInstanceFall({ parts: bikeParts, polys: bikePolys, mass: MASS.fiets, drop: bikeDrop }));
    group.add(frames, farFrames);
    // Fiets pakken (src/rideBike.js): verberg/herstel instance k en zet zijn botsvlak uit/aan.
    const bikeOrig = new Map();
    for (const sl of bikeSlots) sl.poly = bikePolys[sl.k];
    bikeApi.hide = (k) => {
      if (bikeOrig.has(k)) return;
      const m = unfilterMatrix(frames, frames.getMatrixAt(k, new THREE.Matrix4()));
      bikeOrig.set(k, m.clone());
      const e = m.elements; for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[i] = 0;
      frames.setMatrixAt(k, m); frames.instanceMatrix.needsUpdate = true;
      bikePolys[k].broken = true;
    };
    bikeApi.show = (k) => {
      const m = bikeOrig.get(k); if (!m) return;
      bikeOrig.delete(k);
      frames.setMatrixAt(k, m); frames.instanceMatrix.needsUpdate = true;
      bikePolys[k].broken = false;
    };
    bikeApi.isHidden = (k) => bikeOrig.has(k);
  }

  // Lantaarns (gemeente-posities, build-city): drie modellen (lib/furnitureModels.js: mast, arm en armatuur in één geometrie met
  // vertexkleuren) in drie InstancedMeshes (één per stijl) met één gedeeld materiaal. Het gloeiende deel heeft vertexkleur r=1;
  // de emissive volgt de instancekleur (rood-kanaal): omgereden lamp = instancekleur donker = licht uit.
  if (lamps.length) {
    const specs = lamps.map(lampStyleOf);
    const styleNames = Object.keys(LAMP_STYLES);
    const styleOf = lamps.map((_, i) => Math.max(0, styleNames.findIndex((n) => LAMP_STYLES[n] === specs[i])));
    const slot = []; // lantaarn → index binnen de mesh van zijn stijl
    const counts = styleNames.map(() => 0);
    styleOf.forEach((s, i) => { slot[i] = counts[s]++; });
    const material = getLampMaterial();
    const lodMeshes = [];
    const meshes = styleNames.map((n, s) => {
      const m = instanced(LAMP_GEOMETRIES[n](), material, counts[s]);
      m.name = `lantaarns-${n}`;
      // verre variant (cellCull.js wisselt per instance op afstand); `?lampenlod=0` = uit
      if (LAMP_FAR_GEOMETRIES[n] && lampLodEnabled() && counts[s] > 1) {
        const far = instanced(LAMP_FAR_GEOMETRIES[n](), material, counts[s], false); // geen schaduw: dunne mast voorbij 70 m
        far.name = `lantaarns-${n}-ver`; far.count = 0;
        far.userData.noLift = far.userData.lifted = true; // volgt de matrices van de nabije mesh (cellCull)
        m.userData.lodFar = { mesh: far, dist: LAMP_LOD_DIST };
        lodMeshes.push(far);
      }
      return m;
    });
    const white = new THREE.Color('#ffffff'), dead = new THREE.Color('#999999');
    const breakables = createBreakables(lamps.length);
    const QY = new THREE.Quaternion(), P = new THREE.Vector3();
    const place = (i, angle = 0, dir = null) => {
      const l = lamps[i];
      const gy = baseY(l.x, l.z); // op de (verhoogde) stoep; terrain.js tilt op de oprit nog op
      QY.setFromAxisAngle(Y, l.rot ?? 0);
      if (angle) { Q.setFromAxisAngle(V.set(dir.z, 0, -dir.x), angle); Q.multiply(QY); } else Q.copy(QY);
      meshes[styleOf[i]].setMatrixAt(slot[i], BASE.compose(P.set(l.x, gy, l.z), Q, ONE));
    };
    lamps.forEach((l, i) => {
      place(i);
      meshes[styleOf[i]].setColorAt(slot[i], white);
      const poly = [[l.x - 0.2, l.z - 0.2], [l.x + 0.2, l.z - 0.2], [l.x + 0.2, l.z + 0.2], [l.x - 0.2, l.z + 0.2], [l.x - 0.2, l.z - 0.2]];
      poly.breakable = true; poly.mass = MASS.lantaarn; poly.lampIndex = i; poly.onBreak = (dx, dz) => lampControl.breakLamp(i, dx, dz);
      collisionPolygons.push(poly);
    });
    const touch = () => { for (const m of meshes) m.instanceMatrix.needsUpdate = true; };
    const setColour = (i, c) => { const m = meshes[styleOf[i]]; m.setColorAt(slot[i], c); m.instanceColor.needsUpdate = true; };
    lampControl = {
      /** Paal i laten omvallen in richting (dx,dz); false als hij al lag. */
      breakLamp(i, dx, dz) {
        if (!breakables.breakAt(i, dx, dz)) return false;
        setColour(i, dead);
        lampControl.onBreak?.(i); // reclame/lantaarnposter.js: poster verdwijnt mee
        return true;
      },
      /** Per frame: animeer vallende palen. */
      update(dt) {
        const ch = breakables.update(dt);
        if (!ch.length) return;
        for (const i of ch) place(i, breakables.angle(i), breakables.dir(i));
        touch();
      },
      /** Alle palen weer rechtop (respawn/herladen van de wereld). */
      reset() {
        breakables.reset();
        lampControl.onReset?.();
        lamps.forEach((l, i) => { place(i); meshes[styleOf[i]].setColorAt(slot[i], white); });
        for (const p of collisionPolygons) if (p.breakable) p.broken = false;
        touch(); for (const m of meshes) if (m.instanceColor) m.instanceColor.needsUpdate = true;
      },
      isBroken: (i) => breakables.isBroken(i),
    };
    group.add(...meshes.filter((m, s) => counts[s] > 0), ...lodMeshes);
  }

  // Wandverlichting (aan de gevel) en overspanningsverlichting (kabel tussen twee gevels): statisch, in wereldcoördinaten samengevoegd
  // tot één mesh (geen botsing/breken); zelfde materiaal als de lantaarns, dus ze branden 's nachts mee.
  const wallLamps = by('walllamp'), spanLamps = by('spanlamp');
  // Brug- en tunnelverlichting (lib/brugVerlichting.js): leuninglampen op de grote bruggen en de dekken van onderdoorgangen,
  // plafondlampen onder die dekken; in dezelfde mesh, dus geen extra draw call.
  const railLamps = [], ceilLamps = [];
  {
    for (const br of city.bridges ?? []) if (isLargeBridge(br)) {
      for (const l of bridgeLamps(br)) {
        if (skipRail?.(l.x, l.z)) railMoved.push({ x: l.x, y: surfaceY(l.x, l.z), z: l.z, rot: l.rot }); else railLamps.push(l);
      }
    }
    const field = getLiftField(), decks = field.underpasses?.decks;
    if (decks?.length) {
      const u = underpassLamps(decks, field.lift, field.liftLow);
      railLamps.push(...u.rail);
      ceilLamps.push(...u.ceiling);
    }
  }
  if (wallLamps.length || spanLamps.length || railLamps.length || ceilLamps.length) {
    const geos = [], wallGeo = wallLampGeometry(), spanGeo = spanLampGeometry(), deckGeo = deckLampGeometry(), ceilGeo = ceilingLampGeometry();
    const put = (geo, x, y, z, rot) => geos.push(geo.clone().applyMatrix4(BASE.compose(V.set(x, y, z), Q.setFromAxisAngle(Y, rot), ONE).clone()));
    const gy = (x, z) => (underDeck(x, z) ? groundLowY(x, z) : surfaceY(x, z)); // gevels staan op het opgetilde maaiveld; onder een dek op de onderdoorgang
    for (const w of wallLamps) put(wallGeo, w.x, gy(w.x, w.z) + (w.hy ?? 4.5), w.z, Math.atan2(-w.nz, w.nx));
    for (const s of spanLamps) {
      const pts = [s.a, s.b].filter(Boolean).map(([x, z, hy]) => [x, gy(x, z) + hy, z]);
      const span = pts.length > 1 ? Math.hypot(pts[0][0] - pts[1][0], pts[0][2] - pts[1][2]) : Math.hypot(pts[0][0] - s.x, pts[0][2] - s.z);
      // doorhang ~3% van de overspanning, lamp in het laagste punt, maar minstens 5,2 m boven de straat
      const jy = Math.min(sagLampY(pts[0][1], pts[1]?.[1], span, gy(s.x, s.z) + 5.2), ...pts.map((p) => p[1] - 0.3));
      const j = [s.x, jy, s.z];
      put(spanGeo, s.x, jy, s.z, 0);
      geos.push(spanCableGeometry(sagCurve(pts[0], j, pts[1] ?? null)));
    }
    for (const r of railLamps) put(deckGeo, r.x, surfaceY(r.x, r.z), r.z, r.rot);
    for (const c of ceilLamps) put(ceilGeo, c.x, ceilingLampY(surfaceY(c.x, c.z)), c.z, c.rot ?? 0); // plat tegen de onderkant van de dekplaat, langs de doorgang
    const mesh = new THREE.Mesh(mergeGeometries(geos), getLampMaterial());
    mesh.name = 'gevelverlichting';
    mesh.frustumCulled = false;
    mesh.geometry.userData.lifted = true; // staat al op de juiste hoogte (surfaceY); terrain.js mag niet onderverdelen
    group.add(mesh);
  }

  // Gemeente-straatmeubilair (build-city): ondergrondse containers (kleur per fractie), laadpalen en fonteinen, elk één InstancedMesh.
  const sq = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r], [x - r, z - r]];
  if (containers.length) {
    const mesh = instanced(new THREE.CylinderGeometry(0.42, 0.48, 1.1, 10).translate(0, 0.55, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0.25 }), containers.length);
    const c = new THREE.Color();
    containers.forEach((o, i) => {
      mesh.setMatrixAt(i, M.makeTranslation(o.x, baseY(o.x, o.z), o.z));
      mesh.setColorAt(i, c.set(CONTAINER_COLOURS[o.frac] ?? CONTAINER_COLOURS.rest));
    });
    const polys = containers.map((o) => sq(o.x, o.z, 0.5));
    collisionPolygons.push(...polys);
    falls.push(createInstanceFall({ parts: containers.map((_, i) => [[mesh, i]]), polys, mass: MASS.container, maxAngle: 0.3 })); // zuil van een ondergrondse container: zakt scheef
    mesh.name = 'containers';
    group.add(mesh);
  }
  if (chargers.length) {
    const body = new THREE.BoxGeometry(0.24, 1.5, 0.34).translate(0, 0.75, 0), panel = new THREE.BoxGeometry(0.04, 0.45, 0.24).translate(0.13, 1.1, 0);
    for (const [g, col] of [[body, '#2c343b'], [panel, '#58c08a']]) {
      const n = g.attributes.position.count, rgb = new THREE.Color(col), a = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) a.set([rgb.r, rgb.g, rgb.b], k * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    const mesh = instanced(mergeGeometries([body, panel]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.3 }), chargers.length);
    chargers.forEach((o, i) => {
      mesh.setMatrixAt(i, base(o.x, baseY(o.x, o.z), o.z, o.rot ?? 0));
    });
    { const polys = chargers.map((o) => sq(o.x, o.z, 0.25)); collisionPolygons.push(...polys); falls.push(createInstanceFall({ parts: chargers.map((_, i) => [[mesh, i]]), polys, mass: MASS.laadpaal })); }
    mesh.name = 'laadpalen';
    group.add(mesh);
  }
  if (meters.length) { // parkeerautomaat: grijze zuil met blauwe kop en scherm (+1 draw call)
    const parts = [[new THREE.BoxGeometry(0.34, 1.05, 0.26).translate(0, 0.525, 0), '#6d7378'], [new THREE.BoxGeometry(0.38, 0.28, 0.3).translate(0, 1.19, 0), '#1f5d8c'],
      [new THREE.BoxGeometry(0.04, 0.2, 0.18).translate(0.18, 0.92, 0), '#3b4a52']];
    for (const [g, col] of parts) {
      const n = g.attributes.position.count, rgb = new THREE.Color(col), a = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) a.set([rgb.r, rgb.g, rgb.b], k * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    const mesh = instanced(mergeGeometries(parts.map(([g]) => g)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 }), meters.length);
    meters.forEach((o, i) => {
      mesh.setMatrixAt(i, base(o.x, baseY(o.x, o.z), o.z, o.rot ?? 0));
    });
    { const polys = meters.map((o) => sq(o.x, o.z, 0.2)); collisionPolygons.push(...polys); falls.push(createInstanceFall({ parts: meters.map((_, i) => [[mesh, i]]), polys, mass: MASS.automaat })); }
    mesh.name = 'parkeerautomaten';
    group.add(mesh);
  }
  if (fountains.length) {
    const parts = [[new THREE.CylinderGeometry(1.35, 1.45, 0.5, 16).translate(0, 0.25, 0), '#a29f97'], [new THREE.CylinderGeometry(1.15, 1.15, 0.04, 16).translate(0, 0.46, 0), '#6fa6bb'],
      [new THREE.CylinderGeometry(0.09, 0.14, 0.9, 8).translate(0, 0.7, 0), '#a29f97'], [new THREE.ConeGeometry(0.2, 1.4, 8, 1, true).translate(0, 1.6, 0), '#dcecf2']];
    for (const [g, col] of parts) {
      const n = g.attributes.position.count, rgb = new THREE.Color(col), a = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) a.set([rgb.r, rgb.g, rgb.b], k * 3);
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    const mesh = instanced(mergeGeometries(parts.map(([g]) => g.index ? g.toNonIndexed() : g)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide }), fountains.length);
    fountains.forEach((o, i) => {
      mesh.setMatrixAt(i, M.makeTranslation(o.x, baseY(o.x, o.z), o.z));
      const ring = [];
      for (let k = 0; k <= 12; k++) ring.push([o.x + Math.cos(k / 12 * Math.PI * 2) * 1.4, o.z + Math.sin(k / 12 * Math.PI * 2) * 1.4]);
      collisionPolygons.push(markSoft(ring, MASS.fontein, { shock: true, kind: 'fontein' })); // erdoor met een schok (lib/softHit.js)
    });
    mesh.name = 'fonteinen';
    group.add(mesh);
  }

  // Bushaltes: abri naar referentiefoto (src/abri.js): frame, glas, posters (atlas) en naamborden.
  // (Geen statische bus meer: echte bussen rijden in het verkeer, bus-mesh.js.)
  let abriViews = null, abriFrameMat = null;
  if (stops.length) {
    abriFrameMat = abriFrameMaterial();
    const frame = instanced(abriFrameGeometry(), abriFrameMat, stops.length);
    const glass = instanced(abriGlassGeometry(), new THREE.MeshStandardMaterial({ color: '#d6eaee', transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }), stops.length, false);
    frame.name = 'abri-frame'; glass.name = 'abri-glas';
    frame.userData.lifted = glass.userData.lifted = true; // staan al op groundY (incl. lift); liftStatic mag ze niet nogmaals optillen
    glass.renderOrder = 1;
    // op de stoep langs de busweg, lange zijde langs de stoeprand, open kant naar de weg (BGT-grond; lib/abriPlacement.js)
    const placements = placeAbris(stops, city);
    abriViews = { stops, placements }; // voor de bekijkmodus (interactables)
    const atlas = signAtlas(stops);
    posterAtlas = createPosterAtlas();
    const signGeos = [], posterGeos = [], posterQuads = [], abriPolys = [];
    let vtx = 0;
    stops.forEach((s, i) => {
      const pl = placements[i];
      const { ax, az, face } = pl;
      const b = base(ax, groundY(ax, az), az, face).clone();
      frame.setMatrixAt(i, b);
      glass.setMatrixAt(i, b);
      abriPolys.push(abriRing(pl, ABRI_FOOTPRINT));
      for (const q of abriPosterQuads()) {
        q.geo.applyMatrix4(b);
        posterQuads.push({ abri: i, slot: q.slot, start: vtx, uv0: Array.from(q.geo.attributes.uv.array) });
        vtx += q.geo.attributes.position.count;
        posterGeos.push(q.geo);
      }
      // naambord bovenaan de haltepaal (atlas), twee leesbare kanten dwars op de weg
      const col = i % SIGN_COLS, row = Math.floor(i / SIGN_COLS);
      if (row < SIGN_ROWS) {
        const u0 = col / SIGN_COLS, u1 = (col + 1) / SIGN_COLS, v1 = 1 - row / SIGN_ROWS, v0 = 1 - (row + 1) / SIGN_ROWS;
        for (const g of abriSignQuads()) {
          const uv = g.attributes.uv;
          for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) ? u1 : u0, uv.getY(q) ? v1 : v0);
          signGeos.push(g.applyMatrix4(b));
        }
      }
    });
    group.add(frame, glass);
    // omrijden: het glas 'breekt' (verdwijnt), het frame blijft staan zonder botsing; reset zet het glas terug
    collisionPolygons.push(...abriPolys);
    const glassM = stops.map(() => null), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
    falls.push(createFallGroup(stops.length, { polys: abriPolys, mass: MASS.abri, place: (i, angle = 0) => {
      if (angle) { if (!glassM[i]) { glassM[i] = glass.getMatrixAt(i, new THREE.Matrix4()); glass.setMatrixAt(i, ZERO); } }
      else if (glassM[i]) { const m = glassM[i]; glassM[i] = null; const e = m.elements, f = new THREE.Matrix4().copy(m); for (const fl of glass.userData.matrixFilters ?? []) fl(f); e[13] -= f.elements[13] - e[13]; glass.setMatrixAt(i, m); }
    }, touch: () => { glass.instanceMatrix.needsUpdate = true; } }));
    const posters = new THREE.Mesh(mergeGeometries(posterGeos), posterAtlas.material);
    posters.name = 'abri-posters';
    posters.frustumCulled = false;
    // staat al op surfaceY; de atlas bewaart per-vertexoffsets (posterQuads.start), dus terrain.js mag niet onderverdelen
    posters.geometry.userData.lifted = true;
    posterAtlas.setTargets({ ids: stops.map(stopId), geo: posters.geometry, quads: posterQuads });
    group.add(posters);
    if (signGeos.length) {
      const signs = new THREE.Mesh(mergeGeometries(signGeos), new THREE.MeshStandardMaterial({ map: atlas ?? null, color: atlas ? '#ffffff' : '#f5c400', roughness: 0.6 }));
      signs.name = 'abri-borden';
      signs.frustumCulled = false;
      group.add(signs);
    }
  }

  return {
    group,
    collisionPolygons,
    /** Omgereden fietsen, banken, containers, abriglas: per frame en bij respawn. */
    step: (dt) => { for (const f of falls) f.step(dt); },
    reset: () => { for (const f of falls) f.reset(); },
    /** Omgereden objecten ver van (x,z) en lang genoeg liggend weer rechtop (lib/breakable.js tidy). */
    tidy: (x, z) => { for (const f of falls) f.tidy?.(x, z); },
    lamps: lampControl,
    lampSites: lamps, // zelfde indexen als lamps.breakLamp (lantaarnposter.js)
    trees: treeControl, // update(camPos, tijd): LOD-wissel + wind
    lampMaterial, // voor dag/nacht: emissive aan bij nacht
    railMoved, getLampMaterial, deckLampGeometry, // leuninglampen op een val (x, y, z, rot): src/bridgeOpen.js tekent ze mee met het val
    abriViews, // {stops, placements} voor interactables
    abriGlowMaterial: abriFrameMat, // lichtstrook, dakrand en DRIS-scherm branden 's nachts (main.js registerEmissive)
    abriPosterMaterial: posterAtlas?.material ?? null, // reclamevitrines lichten 's nachts op
    treeStats,
    bikes: bikeApi,
    counts: { tree: keptTrees.length, bikes: bikes.length, bicycles: nBikes, lamp: lamps.length, walllamp: wallLamps.length, spanlamp: spanLamps.length, brugLamp: railLamps.length, tunnelLamp: ceilLamps.length, container: containers.length, charger: chargers.length, fountain: fountains.length, pmeter: meters.length, busstop: stops.length },
  };
}
