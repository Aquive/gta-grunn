// Reclamevliegtuigje met sleepbanner: pure logica (route, planning, tekstkeuze, doppler). Het mesh zit in src/vliegtuig.js.
// `?vliegtuig=1` forceert meteen een vlucht, `?vliegtuig=0` = uit, zonder = af en toe (3-6 min speltijd, overdag, droog).

export const SPEED = 38;            // m/s over de grond (±137 km/u, zoals een bannersleper)
export const ALT_MIN = 120, ALT_MAX = 250;
export const MIN_RADIUS = 180;      // kleinste toegestane bochtstraal van de route (m)
const LEAD = 1300;                  // aanvliegroute buiten de bekende plekken (m)

/** 'uit' | 'nu' | 'auto' uit de URL. */
export function vliegtuigMode(search = '') {
  const v = new URLSearchParams(search).get('vliegtuig');
  return v === '0' ? 'uit' : v === '1' ? 'nu' : 'auto';
}

/** Speltijd (s) tot de volgende vlucht: 3-6 minuten; de eerste iets eerder zodat je hem in een korte sessie ziet. */
export const nextDelay = (rng = Math.random, first = false) => (first ? 120 + rng() * 120 : 180 + rng() * 180);

/** Mag er nu gevlogen worden? Overdag, droog, weinig wind. `forced` (?vliegtuig=1) negeert dit. */
export function canFly({ hours, rain = 0, weather = 'droog', wind = 0, forced = false }) {
  if (forced) return true;
  return hours >= 8 && hours <= 19.5 && rain < 0.15 && weather === 'droog' && wind < 0.6;
}

// ---------- route ----------

const catmull = (p0, p1, p2, p3, t) => {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};

/** Vloeiende lijn door de punten (Catmull-Rom), gelijkmatig opnieuw bemonsterd op `step` meter. */
export function smoothPath(points, step = 8) {
  const P = [points[0], ...points, points[points.length - 1]];
  const dense = [];
  for (let i = 1; i < P.length - 2; i++) {
    for (let k = 0; k < 40; k++) {
      const t = k / 40;
      dense.push({ x: catmull(P[i - 1].x, P[i].x, P[i + 1].x, P[i + 2].x, t), z: catmull(P[i - 1].z, P[i].z, P[i + 1].z, P[i + 2].z, t) });
    }
  }
  dense.push({ ...points[points.length - 1] });
  const cum = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].z - dense[i - 1].z));
  const length = cum[cum.length - 1];
  const out = [];
  let j = 0;
  for (let s = 0; s <= length; s += step) {
    while (j < cum.length - 2 && cum[j + 1] < s) j++;
    const f = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
    out.push({ x: dense[j].x + (dense[j + 1].x - dense[j].x) * f, z: dense[j].z + (dense[j + 1].z - dense[j].z) * f });
  }
  return { pts: out, step, length: (out.length - 1) * step };
}

const headingOfPts = (a, b) => Math.atan2(b.x - a.x, b.z - a.z); // 0 = +z (zuid), rotation.y van een object dat naar +z kijkt
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

/** Kleinste bochtstraal (m) van een bemonsterd pad (venster van 6 stappen). */
export function minTurnRadius(path) {
  const { pts, step } = path, w = 6;
  let min = Infinity;
  for (let i = w; i < pts.length - w; i++) {
    const d = Math.abs(angDiff(headingOfPts(pts[i - w], pts[i]), headingOfPts(pts[i], pts[i + w])));
    if (d > 1e-4) min = Math.min(min, (w * step) / d);
  }
  return min;
}

/** Hoogte langs de route: rustig golvend tussen ALT_MIN en ALT_MAX. */
export const altitudeAt = (s, phase = 0) => Math.min(ALT_MAX, Math.max(ALT_MIN, 185 + 50 * Math.sin(s / 1800 * Math.PI * 2 + phase)));

/**
 * Plant een vloeiende route over herkenbare plekken. `targets` = [{id, name, x, z}]; `player` = {x, z}.
 * De route komt van ver, vliegt over 2-4 plekken (waaronder de dichtstbijzijnde bij de speler) en verdwijnt weer.
 */
export function planRoute({ targets, player, rng = Math.random }) {
  const dist = (t) => Math.hypot(t.x - player.x, t.z - player.z);
  let pool = targets.filter((t) => dist(t) < 900);
  if (pool.length < 3) pool = [...targets].sort((a, b) => dist(a) - dist(b)).slice(0, 4);
  const focus = pool.reduce((a, b) => (dist(b) < dist(a) ? b : a));
  const build = (stops, d) => {
    const first = stops[0], last = stops[stops.length - 1];
    const wps = [
      { x: first.x - d.x * LEAD, z: first.z - d.z * LEAD },
      { x: first.x - d.x * LEAD * 0.45, z: first.z - d.z * LEAD * 0.45 },
      ...stops,
      { x: last.x + d.x * LEAD * 0.45, z: last.z + d.z * LEAD * 0.45 },
      { x: last.x + d.x * LEAD, z: last.z + d.z * LEAD },
    ];
    return smoothPath(wps);
  };
  for (let attempt = 0; attempt < 30; attempt++) {
    const a = rng() * Math.PI * 2, d = { x: Math.sin(a), z: Math.cos(a) };
    const along = (t) => t.x * d.x + t.z * d.z;
    const want = 2 + Math.floor(rng() * 3);
    const cand = [focus, ...pool.filter((t) => t !== focus).sort(() => rng() - 0.5)];
    const stops = [];
    for (const t of cand) {
      if (stops.length >= want) break;
      if (stops.every((s) => Math.abs(along(s) - along(t)) >= 220)) stops.push(t);
    }
    stops.sort((p, q) => along(p) - along(q));
    const path = build(stops, d);
    if (minTurnRadius(path) >= MIN_RADIUS) return finishRoute(path, stops, focus, rng);
  }
  const a = rng() * Math.PI * 2, d = { x: Math.sin(a), z: Math.cos(a) };
  return finishRoute(build([focus], d), [focus], focus, rng); // vangnet: rechte lijn over de dichtstbijzijnde plek
}

function finishRoute(path, stops, focus, rng) {
  const phase = rng() * Math.PI * 2;
  return { ...path, stops, focus, phase, at: (s) => routeAt({ ...path, phase }, s) };
}

/** Stand op afstand `s` langs de route: positie, koers (rad, 0 = +z), bochtkromming (rad/m) en hoogte. */
export function routeAt(route, s) {
  const { pts, step, length, phase = 0 } = route;
  const c = Math.min(Math.max(s, 0), length), i = Math.min(pts.length - 2, Math.floor(c / step)), f = (c - i * step) / step;
  const a = pts[i], b = pts[i + 1];
  const x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f;
  const i0 = Math.max(0, i - 2), i1 = Math.min(pts.length - 1, i + 3);
  const heading = headingOfPts(pts[i0], pts[i1]);
  const j0 = Math.max(0, i - 4), j1 = Math.min(pts.length - 1, i + 5);
  const curvature = angDiff(headingOfPts(pts[j0], pts[i]), headingOfPts(pts[i], pts[j1])) / Math.max(step, (j1 - j0) * step * 0.5);
  return { x, y: altitudeAt(c, phase), z, heading, curvature, done: s >= length };
}

/** Rolhoek uit de bochtkromming (positief = bocht naar links, koers neemt toe), begrensd. */
export const bankFor = (curvature, speed = SPEED) => Math.max(-0.5, Math.min(0.5, Math.atan((speed * speed * curvature) / 9.81) * 0.7));

/** Plekken voor de route: id uit lib/verkenLandmarks.js -> naam zoals in een zin ('boven de Martinitoren'). */
export const PLAATSEN = {
  martinitoren: 'de Martinitoren', martinikerk: 'de Martinikerk', grotemarkt: 'de Grote Markt', forum: 'het Forum', stadhuis: 'het Stadhuis',
  vismarkt: 'de Vismarkt', korenbeurs: 'de Korenbeurs', aakerk: 'de Aa-kerk', academiegebouw: 'het Academiegebouw', museum: 'het Groninger Museum',
  station: 'het Hoofdstation', paviljoen: 'het Noorderplantsoen', muziekkoepel: 'het Noorderplantsoen', noorderhaven: 'de Noorderhaven',
  ossenmarkt: 'de Ossenmarkt', nieuwekerk: 'de Nieuwe Kerk', herestraat: 'de Herestraat', prinsentuin: 'de Prinsenhoftuin',
  oosterpoort: 'De Oosterpoort', hogedera: 'de Hoge der A', jozefkathedraal: 'de Sint-Jozefkathedraal',
  diepenring: 'de Diepenring',
};

/** Plekken zonder Verken-landmark: [x, z] (noordkant van de Diepenring, bij de Turfsingel). */
export const EXTRA_PLEKKEN = { diepenring: [-100, -370] };

/** Routedoelen uit de Verken-landmarks (alleen die een zinsnaam hebben). */
export const routeTargets = (landmarks) => [
  ...landmarks.filter((l) => PLAATSEN[l.id]).map((l) => ({ id: l.id, name: PLAATSEN[l.id], x: l.at[0], z: l.at[1] })),
  ...Object.entries(EXTRA_PLEKKEN).map(([id, [x, z]]) => ({ id, name: PLAATSEN[id], x, z })),
];

// ---------- geluid ----------

/** Dopplerfactor voor de toonhoogte: >1 als het vliegtuig nadert. */
export function dopplerRate(planePos, planeVel, listener, c = 343) {
  const dx = listener.x - planePos.x, dy = (listener.y ?? 0) - planePos.y, dz = listener.z - planePos.z;
  const d = Math.hypot(dx, dy, dz) || 1;
  const vr = (planeVel.x * dx + planeVel.y * dy + planeVel.z * dz) / d; // positief = nadert
  return Math.min(1.25, Math.max(0.8, c / (c - vr)));
}

/** Gain van het motorgeluid op afstand (m): zacht, valt snel weg. */
export const propGain = (distance, level = 1) => 0.07 * level / (1 + Math.pow(distance / 140, 1.6));

// ---------- teksten ----------

/**
 * Tekstlijst: `key` = sleutel in strings.js (`vt.<id>`), `need` = voorwaarden (alle moeten waar zijn).
 * Voorwaarden: car foot bike boat glide bus board, long (>=10 min), vlong (>=30 min), fast (>=70 km/u), morning, lunch, evening,
 * newbie (<=2 plekken ontdekt), explored (>=1 en nog niet alles), score, noscore, rain, dry, plaats.
 */
export const TEKSTEN = [
  { key: 'vt.hejij' }, { key: 'vt.moi' }, { key: 'vt.zieje' }, { key: 'vt.meekijken' }, { key: 'vt.nietteko' },
  { key: 'vt.groeten' }, { key: 'vt.omhoog' }, { key: 'vt.meerzie' }, { key: 'vt.zwaai' }, { key: 'vt.koek' },
  { key: 'vt.loeks' }, { key: 'vt.hup' }, { key: 'vt.grieze' }, { key: 'vt.stil' },
  { key: 'vt.boven', need: ['plaats'] }, { key: 'vt.net', need: ['plaats'] }, { key: 'vt.rondje', need: ['plaats'] },
  { key: 'vt.auto', need: ['car'] }, { key: 'vt.rondjes', need: ['car', 'long'] }, { key: 'vt.inhalen', need: ['car', 'fast'] },
  { key: 'vt.tanken', need: ['car'] }, { key: 'vt.parkeren', need: ['car'] }, { key: 'vt.groen', need: ['car'] },
  { key: 'vt.alles', need: ['car'] }, { key: 'vt.fietsers', need: ['car'] }, { key: 'vt.stoepauto', need: ['car'] },
  { key: 'vt.lopen', need: ['foot'] }, { key: 'vt.benen', need: ['foot'] }, { key: 'vt.wandelaar', need: ['foot'] },
  { key: 'vt.toren', need: ['foot'] }, { key: 'vt.nogplekken', need: ['foot', 'explored'] }, { key: 'vt.verken', need: ['newbie'] },
  { key: 'vt.stoep', need: ['bike'] }, { key: 'vt.bel', need: ['bike'] }, { key: 'vt.sneller', need: ['bike'] }, { key: 'vt.ketting', need: ['bike'] },
  { key: 'vt.schipper', need: ['boat'] }, { key: 'vt.water', need: ['boat'] },
  { key: 'vt.collega', need: ['glide'] }, { key: 'vt.gratis', need: ['glide'] },
  { key: 'vt.bus', need: ['bus'] }, { key: 'vt.halte', need: ['bus'] },
  { key: 'vt.ochtend', need: ['morning'] }, { key: 'vt.lunch', need: ['lunch'] }, { key: 'vt.avond', need: ['evening'] },
  { key: 'vt.score', need: ['score'] }, { key: 'vt.puntjes', need: ['noscore'] },
  { key: 'vt.droog', need: ['dry'] }, { key: 'vt.nat', need: ['rain'] },
  { key: 'vt.pauze', need: ['long'] }, { key: 'vt.blijf', need: ['vlong'] },
];

const fmtTime = (h) => { const m = Math.round(h * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

/** Welke voorwaarden gelden nu? `ctx`: {mode, minutes, kmh, hours, score, explored, total, weather, rain, plaats}. */
export function conditionsOf(ctx) {
  const c = new Set();
  const mode = ctx.mode ?? 'foot';
  c.add(mode);
  if (mode === 'board') c.add('foot');
  if ((ctx.minutes ?? 0) >= 10) c.add('long');
  if ((ctx.minutes ?? 0) >= 30) c.add('vlong');
  if ((ctx.kmh ?? 0) >= 70) c.add('fast');
  const h = ctx.hours ?? 12;
  if (h < 10) c.add('morning'); else if (h >= 11.5 && h < 13.5) c.add('lunch'); else if (h >= 17) c.add('evening');
  if ((ctx.explored ?? 0) <= 2) c.add('newbie');
  if ((ctx.explored ?? 0) >= 1 && (ctx.explored ?? 0) < (ctx.total ?? 0)) c.add('explored');
  if ((ctx.score ?? 0) >= 100) c.add('score'); else if (!ctx.score) c.add('noscore');
  if ((ctx.rain ?? 0) > 0.3 || ctx.weather === 'regen') c.add('rain'); else if (ctx.weather === 'droog' || ctx.weather == null) c.add('dry');
  if (ctx.plaats) c.add('plaats');
  return c;
}

/** Tekstvariabelen voor de vertaling. */
export const varsOf = (ctx) => ({
  min: Math.max(1, Math.round(ctx.minutes ?? 0)), kmh: Math.round(ctx.kmh ?? 0), tijd: fmtTime(ctx.hours ?? 12),
  score: ctx.score ?? 0, n: ctx.explored ?? 0, total: ctx.total ?? 0, rest: Math.max(0, (ctx.total ?? 0) - (ctx.explored ?? 0)), plaats: ctx.plaats ?? '',
});

/**
 * Kies een banner: contextuele teksten wegen drie keer zo zwaar als algemene; `recent` (sleutels) komen niet terug
 * zolang er alternatieven zijn. Geeft {key, text}.
 */
export function pickBanner(ctx, { rng = Math.random, recent = [], tr } = {}) {
  const have = conditionsOf(ctx);
  const ok = TEKSTEN.filter((e) => (e.need ?? []).every((n) => have.has(n)));
  let pool = ok.filter((e) => !recent.includes(e.key));
  if (!pool.length) pool = ok;
  const weights = pool.map((e) => (e.need?.length ? 3 : 1));
  let r = rng() * weights.reduce((a, b) => a + b, 0), pick = pool[pool.length - 1];
  for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) { pick = pool[i]; break; } }
  return { key: pick.key, text: tr(pick.key, varsOf(ctx)) };
}

// ---------- banner ----------

export const BANNER_H = 5;       // m
export const BANNER_MIN = 30, BANNER_MAX = 90; // lengte (m)
export const ROPE = 9;           // sleepkabel tussen vliegtuig en banner (m)

/** Bannerlengte (m) uit de tekstbreedte (px bij `fontPx` hoog) zodat de letters ongeveer 70 % van de bannerhoogte zijn. */
export function bannerLength(textWidthPx, fontPx) {
  const letterH = BANNER_H * 0.7;
  const L = (textWidthPx / fontPx) * letterH + 6;
  return Math.min(BANNER_MAX, Math.max(BANNER_MIN, L));
}

/**
 * Banner-geometrie als platte data: strook van `segs` stukken langs x' = 0 (vliegtuig) … -(ROPE + L) (staart), hoogte BANNER_H.
 * Het eerste stuk (ROPE) is dun (kabel). Voor- en achterkant als aparte driehoeken (FrontSide-materiaal), achterkant met
 * gespiegelde u zodat de tekst aan beide kanten leesbaar is. Coördinaten: z = langs de vliegrichting (achteruit = -z), y = op.
 * Geeft {pos, uv, aS (0 bij het vliegtuig, 1 bij de staart), index}.
 */
export function bannerGeometryData(L, segs = 24) {
  const pos = [], uv = [], aS = [], index = [];
  const total = ROPE + L;
  const rows = [];
  rows.push(0, ROPE * 0.5, ROPE - 0.01, ROPE);
  for (let i = 1; i <= segs; i++) rows.push(ROPE + (L * i) / segs);
  const side = (front) => {
    const base = pos.length / 3;
    for (const d of rows) {
      const rope = d < ROPE - 0.005;
      const h = rope ? 0.06 : BANNER_H / 2;
      const u = rope ? 0.001 : (d - ROPE) / L;     // 0 = banneraanzet, 1 = staart
      const uu = front ? 1 - u : u;                // voorkant (stuurboord): eerste letter aan de staart
      for (const y of [-h, h]) {
        pos.push(0, y, -d);
        uv.push(rope ? 0.001 : uu, rope ? 0.5 : (y + h) / (2 * h));
        aS.push(d / total);
      }
    }
    for (let r = 0; r < rows.length - 1; r++) {
      const a = base + r * 2, b = a + 1, c = a + 2, e = a + 3; // a,b = rij r (onder, boven); c,e = rij r+1
      // Voorkant kijkt naar -x: driehoek (a, c, b) heeft normaal -x met x-as rechts/z-as als diepte; achterkant omgekeerd.
      if (front) index.push(a, b, c, b, e, c); else index.push(a, c, b, b, c, e);
    }
  };
  side(true); side(false);
  return { pos, uv, aS, index, total };
}

/** Normaal (x-component) van de eerste driehoek van een geometrie: voor tests van de kijkrichting. */
export function triangleNormal(pos, index, t = 0) {
  const p = (k) => [pos[index[t * 3 + k] * 3], pos[index[t * 3 + k] * 3 + 1], pos[index[t * 3 + k] * 3 + 2]];
  const a = p(0), b = p(1), c = p(2);
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}
