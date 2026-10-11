/**
 * Bewegwijzering (pure logica, geen three): ANWB-achtige wegwijzers voor auto's (blauw, witte letters) uit OSM
 * `destination`/`destination:ref` op wegen, plus fietsknooppuntbordjes (`rcn_ref`) en fietswegwijzers bij `information=guidepost`.
 * Output zijn props `{kind:'bord', x, z, p:[[tegelsleutel, rot]], src}` die `src/verkeersborden.js` tekent (dezelfde atlas-mesh).
 *
 * Tegelsleutels (zie lib/rvvDraw.js):
 *   `W:regel;regel;...`  autowegwijzer, max 3 regels, regel = `Naam` of `Naam~ref` (ref A/N/S/E = rood/geel/blauw/groen vakje)
 *   `F:regel;...`        fietswegwijzer (wit met rode rand), regel = `Naam` of `Naam~km`
 *   `K:86`               fietsknooppuntbordje (rood/wit)
 */
import { faceRot } from './verkeersborden.js';
import { project } from './coords.js';

export const MAX_LINES = 3;
const CAR_ROADS = new Set(['trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link']);
const TAU = Math.PI * 2;

/** Compasrichting (graden, 0 = noord, 90 = oost) van een vector (dx, dz) in lokale meters (+z = zuid). */
export const compass = (dx, dz) => ((Math.atan2(dx, -dz) * 180 / Math.PI) % 360 + 360) % 360;
const unit = (dx, dz) => { const l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };

/** 'RING-Zuid' → 'Ring Zuid', 'RING' → 'Ring'; sleutel-onveilige tekens eruit. */
export function cleanName(s) {
  let t = String(s ?? '').trim().replace(/[~;:/|@]/g, ' ').replace(/\s+/g, ' ');
  if (/^RING([- ]|$)/.test(t)) t = t.replace(/^RING[- ]?/, 'Ring ').trim();
  if (t.length > 4 && t === t.toUpperCase()) t = t[0] + t.slice(1).toLowerCase();
  return t.trim();
}

/** Tegelsleutel van regels [{name, ref?, dir?}] (dir = 'l'|'s'|'r': pijl links/rechtdoor/rechts); null zonder regels. */
export function wegwijzerKey(prefix, lines) {
  const out = [];
  for (const l of lines) {
    const name = cleanName(l.name), ref = l.ref == null ? '' : cleanName(l.ref).replace(/\s/g, '');
    if (!name && !ref) continue;
    out.push((ref ? `${name}~${ref}` : name) + (prefix === 'W' && /^[lsr]$/.test(l.dir ?? '') ? `@${l.dir}` : ''));
    if (out.length >= (prefix === 'F' ? 2 : MAX_LINES)) break;
  }
  return out.length ? `${prefix}:${out.join(';')}` : null;
}

/** Sleutelparameter → [{name, ref}] (tegenhanger van wegwijzerKey; voor het tekenen). */
export function parseLines(param) {
  return String(param ?? '').split(';').filter(Boolean).map((s0) => {
    const m = /@([lsr])$/.exec(s0), s = m ? s0.slice(0, m.index) : s0, i = s.lastIndexOf('~');
    const o = i < 0 ? { name: s, ref: '' } : { name: s.slice(0, i), ref: s.slice(i + 1) };
    if (m) o.dir = m[1];
    return o;
  });
}

// ---- richting van een bestemming ten opzichte van de rijrichting ---------------------------------------------------------

/** Globale ligging (lat/lon) van veelvoorkomende bestemmingen; ruw genoeg voor links/rechtdoor/rechts. */
export const DEST_LATLON = {
  Centrum: [53.2194, 6.5665], Station: [53.2110, 6.5646], UMCG: [53.2060, 6.5780], Oosterpoort: [53.2125, 6.5775],
  'Ring Zuid': [53.1985, 6.5750], 'Ring Oost': [53.2150, 6.6000], 'Ring Noord': [53.2350, 6.5650], 'Ring West': [53.2200, 6.5250],
  Hoogkerk: [53.2207, 6.4850], Zuidhorn: [53.2520, 6.4000], Assen: [53.0000, 6.5600], Delfzijl: [53.3300, 6.9200], Drachten: [53.1100, 6.1000],
  Haren: [53.1700, 6.6100], Paterswolde: [53.1600, 6.5900], Peize: [53.1800, 6.5000], Winsum: [53.3300, 6.5200], Hoogezand: [53.1700, 6.7600],
};

/** 'l' | 's' | 'r' voor een bestemming gezien vanaf (x,z) bij rijrichting `bearing` (graden); null als de bestemming onbekend is. */
export function turnDir(name, x, z, bearing, straight = 35) {
  const ll = DEST_LATLON[name] ?? DEST_LATLON[cleanName(name)];
  if (!ll) return null;
  const p = project(ll[0], ll[1]);
  const diff = ((compass(p.x - x, p.z - z) - bearing + 540) % 360) - 180; // + = rechtsom
  if (Math.abs(diff) > 150) return null; // achter ons: geen pijl
  return Math.abs(diff) <= straight ? 's' : diff < 0 ? 'l' : 'r';
}

// ---- OSM → bestemmingen --------------------------------------------------------------------------------------------

const split = (v) => String(v ?? '').split(';').map((s) => s.trim()).filter(Boolean);

/** Bestemmingen in rijrichting van de weg: {fwd:[namen], bwd:[namen], refF:[], refB:[]}. `destination:lanes` = unie over de banen. */
export function destinationsOf(tags) {
  const lanes = tags['destination:lanes'] ? tags['destination:lanes'].split('|').flatMap(split) : [];
  const fwd = [...split(tags.destination), ...split(tags['destination:forward']), ...lanes];
  const bwd = split(tags['destination:backward']);
  return { fwd: [...new Set(fwd)], bwd: [...new Set(bwd)], refF: split(tags['destination:ref']).concat(split(tags['destination:ref:forward'])), refB: split(tags['destination:ref:backward']) };
}

/** Punt op afstand `d` van het einde van lijn `pts` (terug langs de lijn) + de rijrichting daar ({x,z,dx,dz}). */
export function pointBeforeEnd(pts, d) {
  let acc = 0;
  for (let i = pts.length - 1; i > 0; i--) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (acc + l >= d || i === 1) {
      const t = Math.max(0, Math.min(1, (acc + l - d) / (l || 1)));
      const [dx, dz] = unit(b[0] - a[0], b[1] - a[1]);
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx, dz };
    }
    acc += l;
  }
  return null;
}

/** Rechts van de rijrichting (dx,dz) in x/z met +z = zuid: (-dz, dx). */
export const rightOf = (dx, dz) => [-dz, dx];

/**
 * Autowegwijzers uit OSM-wegen. `ways` = [{id, tags, pts:[[x,z]...]}] in lokale meters.
 * Eén bord per weg: voor eenrichting/vooruit bij het einde, voor `:backward` aan het begin (rijrichting omgekeerd).
 * Wegen binnen `mergeDist` met dezelfde rijrichting (±50°) delen één bord (regels samengevoegd).
 */
export function carSignsFromWays(ways, { before = 14, side = 4, mergeDist = 45, accept = () => true } = {}) {
  const cands = [];
  for (const w of ways) {
    if (!CAR_ROADS.has(w.tags.highway) || w.pts.length < 2) continue;
    const d = destinationsOf(w.tags);
    const dirs = [];
    if (d.fwd.length || d.refF.length) dirs.push({ rev: false, names: d.fwd, refs: d.refF });
    if (d.bwd.length || d.refB.length) dirs.push({ rev: true, names: d.bwd, refs: d.refB });
    for (const x of dirs) {
      const pts = x.rev ? [...w.pts].reverse() : w.pts;
      const total = pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
      const at = pointBeforeEnd(pts, Math.min(before, total * 0.6));
      if (!at) continue;
      const [rx, rz] = rightOf(at.dx, at.dz);
      const px = at.x + rx * side, pz = at.z + rz * side;
      if (!accept(px, pz)) continue;
      cands.push({ x: px, z: pz, bearing: compass(at.dx, at.dz), names: x.names, refs: x.refs, ways: [w.id] });
    }
  }
  // samenvoegen
  const out = [];
  for (const c of cands) {
    const m = out.find((o) => Math.hypot(o.x - c.x, o.z - c.z) < mergeDist && Math.abs(((o.bearing - c.bearing + 540) % 360) - 180) < 50);
    if (m) { m.names = [...new Set([...m.names, ...c.names])]; m.refs = [...new Set([...m.refs, ...c.refs])]; m.ways.push(...c.ways); }
    else out.push({ ...c });
  }
  return out.map((o) => {
    const lines = o.names.map((name, i) => ({ name, ref: i === 0 ? o.refs[0] : undefined, dir: turnDir(name, o.x, o.z, o.bearing) ?? undefined }));
    if (!lines.length) for (const r of o.refs.slice(0, MAX_LINES)) lines.push({ name: '', ref: r });
    const key = wegwijzerKey('W', lines);
    return key ? { kind: 'bord', x: r1(o.x), z: r1(o.z), p: [[key, faceRot(o.bearing)]], src: 'osm' } : null;
  }).filter(Boolean);
}

const r1 = (v) => Math.round(v * 10) / 10 + 0;

/**
 * Schuift een paal (x,z) in stappen langs `right` (rechts van de rijrichting) tot hij niet meer op een rijbaan/fietspad
 * (halve breedte + `margin`) of in een gebouw staat. Geeft {x,z} of null als er binnen `maxPush` m geen plek is.
 */
export function pushOffRoad(x, z, right, { roads = [], buildings = [] }, { margin = 1.2, maxPush = 9, step = 0.75 } = {}) {
  const blocked = (px, pz) => {
    for (const r of roads) {
      if (r.group === 'pedestrian') continue;
      const lim = (r.width ?? 6) / 2 + margin;
      for (let i = 1; i < r.points.length; i++) {
        const a = r.points[i - 1], b = r.points[i];
        if (px < Math.min(a[0], b[0]) - lim || px > Math.max(a[0], b[0]) + lim || pz < Math.min(a[1], b[1]) - lim || pz > Math.max(a[1], b[1]) + lim) continue;
        const vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz || 1;
        const t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (pz - a[1]) * vz) / l2));
        if (Math.hypot(px - (a[0] + vx * t), pz - (a[1] + vz * t)) < lim) return true;
      }
    }
    for (const b of buildings) if (b.footprint && inPoly(px, pz, b.footprint)) return true;
    return false;
  };
  for (let d = 0; d <= maxPush; d += step) {
    const px = x + right[0] * d, pz = z + right[1] * d;
    if (!blocked(px, pz)) return { x: px, z: pz };
  }
  return null;
}

function inPoly(x, z, ring) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

// ---- fiets ------------------------------------------------------------------------------------------------------------

/** Pad-richting (dx,dz) en rechterkant op een knooppunt-node uit de dichtstbijzijnde fiets-/voetweg ({dx,dz}) of null. */
export function pathDirAt(x, z, paths) {
  let best = null;
  for (const w of paths) for (let i = 1; i < w.pts.length; i++) {
    const a = w.pts[i - 1], b = w.pts[i], vx = b[0] - a[0], vz = b[1] - a[1], l2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / l2));
    const d = Math.hypot(x - (a[0] + vx * t), z - (a[1] + vz * t));
    if (!best || d < best.d) best = { d, dx: vx, dz: vz };
  }
  return best && best.d < 6 ? { dx: unit(best.dx, best.dz)[0], dz: unit(best.dx, best.dz)[1], d: best.d } : null;
}

/**
 * Fietsknooppunt- en wegwijzerpalen. `nodes` = [{id, x, z, tags}], `paths` = fiets-/voetwegen [{pts}], `dests` = [{name, x, z}]
 * (afgeleide bestemmingen: km = hemelsbreed × 1,3 op 0,5 km). Pad-palen staan 1,6 m rechts van het pad en kijken beide kanten op.
 */
export function cycleSigns(nodes, paths, dests, { offset = 1.6, accept = () => true } = {}) {
  const out = [];
  for (const n of nodes) {
    const rcn = n.tags.rcn_ref, guide = n.tags.information === 'guidepost';
    if (!rcn && !guide) continue;
    const dir = pathDirAt(n.x, n.z, paths) ?? { dx: 1, dz: 0 };
    const [rx, rz] = rightOf(dir.dx, dir.dz);
    const x = n.x + rx * offset, z = n.z + rz * offset;
    if (!accept(x, z)) continue;
    const arms = dests.map((d) => ({ name: d.name, km: Math.hypot(d.x - n.x, d.z - n.z) * 1.3 / 1000 })).filter((d) => d.km >= 0.3 && d.km < 12)
      .sort((a, b) => a.km - b.km).slice(0, 2).map((d) => ({ name: d.name, ref: (Math.round(d.km * 2) / 2).toFixed(1).replace('.', ',') }));
    const fKey = wegwijzerKey('F', arms), kKey = rcn ? `K:${String(rcn).replace(/[^\w]/g, '')}` : null;
    const b = compass(dir.dx, dir.dz);
    const p = [];
    for (const a of [b, (b + 180) % 360]) { // beide kanten op, pad-voorkant
      const rot = faceRot(a);
      if (fKey) p.push([fKey, rot]);
      if (kKey) p.push([kKey, rot]);
    }
    if (p.length) out.push({ kind: 'bord', x: r1(x), z: r1(z), p, src: rcn ? 'osm-rcn' : 'osm-guidepost' });
  }
  return out;
}

// ---- handmatige lijst (waar OSM leeg is) --------------------------------------------------------------------------------

/**
 * Handmatig: grote kruispunten zonder `destination` in OSM. `at` = kruispunt (lokale m), `bearing` = rijrichting (graden, 0 = noord,
 * 90 = oost) van wie het bord moet lezen; het bord staat `before` m vóór het kruispunt, `side` m rechts van de rijrichting; `pos` = vaste paalpositie (overschrijft dat).
 * Bestemmingen zijn een redelijke gok (geen officiële bewegwijzeringsplannen) en staan hier zodat ze eenvoudig te corrigeren zijn.
 */
export const MANUAL_CAR = [
  { id: 'paterswoldsew-westerhaven', at: [-711, 619], bearing: 0, pos: [-699, 646], lines: [['Centrum'], ['Hoogkerk', 'N355'], ['Zuidhorn', 'N355']] },
  { id: 'emmasingel-west', at: [-505, 732], bearing: 90, lines: [['Station'], ['Ring Zuid'], ['Assen', 'A28']] },
  { id: 'hereweg-van-west', at: [267, 798], bearing: 90, lines: [['Oosterpoort'], ['Ring Oost'], ['Delfzijl', 'N7']] },
  { id: 'hereweg-van-oost', at: [267, 798], bearing: 270, lines: [['Centrum'], ['Station'], ['Ring Zuid']] },
  { id: 'griffeweg-van-west', at: [739, 526], bearing: 90, lines: [['UMCG'], ['Ring Zuid', 'N7'], ['Drachten', 'A7']] },
  { id: 'griffeweg-van-oost', at: [739, 526], bearing: 270, lines: [['Centrum'], ['Station']] },
  { id: 'oostersingel-damsterdiep', at: [704, 145], bearing: 180, lines: [['Oosterpoort'], ['Ring Oost'], ['Delfzijl', 'N360']] },
  { id: 'hanzeplein-oostersingel', at: [620, -93], bearing: 0, lines: [['Centrum'], ['Ring Noord'], ['Delfzijl', 'N360']] },
  { id: 'westersingel-visserstraat', at: [-683, 116], bearing: 0, lines: [['Centrum'], ['Zuidhorn', 'N355'], ['Ring Noord']] },
];

export function manualCarSigns(list = MANUAL_CAR, { before = 22, side = 4.5, accept = () => true, world = null } = {}) {
  const out = [];
  for (const m of list) {
    const b = m.bearing * Math.PI / 180, dx = Math.sin(b), dz = -Math.cos(b), [rx, rz] = rightOf(dx, dz);
    let x = 0, z = 0, ok = false;
    if (m.pos) { [x, z] = m.pos; ok = true; } // vaste plek (BGT-gecontroleerd: op het trottoir naast het fietspad, niet op het kruispuntvlak)
    else for (const back of [before, before + 8, before - 8, before + 18]) { // staat er niets vrij, dan iets eerder/later langs de weg
      x = m.at[0] - dx * back + rx * side; z = m.at[1] - dz * back + rz * side;
      if (world) { const q = pushOffRoad(x, z, [rx, rz], world); if (!q) continue; x = q.x; z = q.z; }
      ok = true; break;
    }
    if (!ok || !accept(x, z)) continue;
    const key = wegwijzerKey('W', m.lines.map(([name, ref, dir]) => ({ name, ref, dir: dir ?? turnDir(name, m.at[0], m.at[1], m.bearing) ?? undefined })));
    if (key) out.push({ kind: 'bord', x: r1(x), z: r1(z), p: [[key, faceRot(m.bearing)]], src: 'handmatig' });
  }
  return out;
}

/** Handmatige bestemmingen voor de afgeleide fietsarmen (lat/lon; het bouwscript projecteert ze). */
export const CYCLE_DESTS = [
  { name: 'Centrum', lat: 53.2194, lon: 6.5665 },
  { name: 'Station', lat: 53.2110, lon: 6.5646 },
  { name: 'UMCG', lat: 53.2060, lon: 6.5780 },
];

/** Alles samen, zonder dubbelen (bord binnen `dedupe` m van een eerder bord vervalt; OSM gaat voor handmatig). */
export function combine(osm, manual, cycle, dedupe = 30) {
  const out = [...osm];
  for (const m of manual) if (!out.some((o) => Math.hypot(o.x - m.x, o.z - m.z) < dedupe && o.p[0][0].startsWith('W:') && Math.abs(Math.sin((o.p[0][1] - m.p[0][1]) / 2)) < 0.4)) out.push(m);
  return [...out, ...cycle];
}
