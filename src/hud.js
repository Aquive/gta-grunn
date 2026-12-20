import { landmarkLabel } from './lib/landmarkLabels.js';
import { getLandmarkInfo } from './lib/landmarkInfo.js';
import { pickLabels } from './lib/wikidata.js';
import { stepMinimapRange } from './lib/mapZoom.js';
import { onewayMapArrows, drawMapArrow } from './lib/onewayArrows.js';
import { createRoadIndex, nearestRoadName } from './lib/nearestRoad.js';
import { mergeSettings } from './lib/mapView.js';
import { mapRotation, projectMinimap, insideDisc, cacheSize, cacheStale, cacheBox } from './lib/minimapView.js';
import { contextHints, keyTokens } from './lib/controls.js';
import { relabel, detectLayout } from './lib/keyboardLayout.js';
import { t } from './strings.js';

const SETTINGS_KEY = 'gta-grun.settings'; // zelfde opslag als src/menu.js; menu stuurt 'gg-settings' bij een wijziging
const readSettings = () => { try { return mergeSettings(JSON.parse(localStorage.getItem(SETTINGS_KEY))); } catch { return mergeSettings(null); } };

// kaartkleuren naar de minimap van leuven.site (web/src/game/minimap.ts, MIT, Copyright (c) 2026 Living Boston
// contributors): blok #1e2b34, gracht #27728b, straat #697c84, pad #9da89f, gras #436653, route/pin warm goud
const C = {
  bg: '#2a3a42', water: '#27728b', green: '#436653', road: '#697c84', path: '#9da89f', building: '#1e2b34',
  landmark: '#ffcf73', ink: '#102d29', white: '#fffdf6', gold: '#ffdd88', player: '#92ffe5',
};

/** Keycaps (DOM) uit een toetsopschrift; AZERTY-opschriften via relabel. */
export function keycaps(keys, azerty = detectLayout().azerty) {
  const wrap = document.createElement('span'); wrap.className = 'gg-keys';
  for (const tk of keyTokens(relabel(keys, azerty))) {
    const e = document.createElement(tk.kbd ? 'kbd' : 'span');
    if (tk.kbd) e.textContent = tk.kbd; else { e.className = 'sep'; e.textContent = tk.sep; }
    wrap.append(e);
  }
  return wrap;
}

export function createHud(city, { range = 220 } = {}) {
  // range is aanpasbaar met +/- (minimap-zoom)
  const speedEl = document.getElementById('speed');
  const speedNum = speedEl.firstChild?.nodeType === 3 ? speedEl.firstChild : speedEl.insertBefore(document.createTextNode('0'), speedEl.firstChild);
  const canvas = document.getElementById('minimap');
  const wrap = document.getElementById('minimap-wrap');
  const hintsEl = document.getElementById('hints');
  const g = canvas.getContext('2d');
  let settings = readSettings();
  let cache = null, cacheLabels = [], lastHintKey = '';
  addEventListener('gg-settings', () => { settings = readSettings(); cache = null; lastHintKey = ''; });
  if (wrap) wrap.dataset.tip = t('hud.minimapTip');
  const helpEl = document.getElementById('help');
  if (helpEl && helpEl.textContent === 'Help') helpEl.textContent = t('hud.help');
  // pilknoppen rechtsboven (leuven .street-actions): klik = dezelfde toets als op het toetsenbord
  const press = (code) => dispatchEvent(new KeyboardEvent('keydown', { code, key: code === 'Escape' ? 'Escape' : code.replace('Key', '').toLowerCase() }));
  const actions = document.createElement('nav'); actions.id = 'gg-actions'; actions.setAttribute('aria-label', t('hud.actions'));
  const pill = (label, code, key, cls = '') => {
    const b = document.createElement('button'); b.type = 'button'; if (cls) b.className = cls;
    const k = document.createElement('kbd'); k.textContent = key;
    b.append(document.createTextNode(label), k);
    b.addEventListener('click', (e) => { e.stopPropagation(); b.blur(); press(code); });
    return b;
  };
  if (helpEl) { helpEl.setAttribute('role', 'button'); helpEl.tabIndex = 0; helpEl.addEventListener('click', (e) => { e.stopPropagation(); press('KeyH'); }); }
  actions.append(pill(t('hud.explore'), 'KeyV', 'V', 'explore'), pill(t('hud.ansicht'), 'KeyI', 'I'), pill(t('hud.video'), 'KeyY', 'Y'), pill(t('hud.map'), 'KeyK', 'K'), ...(helpEl ? [helpEl] : []), pill(t('hud.menu'), 'Escape', 'Esc'));
  document.getElementById('hud')?.append(actions);
  // titelscherm: AZERTY-opschriften (ZQSD) zodra de layout bekend is
  setTimeout(() => { if (detectLayout().azerty) for (const k of document.querySelectorAll('#title kbd')) k.textContent = relabel(k.textContent, true); }, 400);

  // canvasmaat volgt de CSS-maat × devicePixelRatio (scherp op retina/4K)
  let W = canvas.width, scale = 1, dpr = 1, frame = 0, fitAt = 0;
  const fit = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const css = canvas.clientWidth || 200;
    const px = Math.max(120, Math.round(css * dpr));
    if (px !== canvas.width) { canvas.width = canvas.height = px; cache = null; }
    W = canvas.width; scale = W / (range * 2);
  };
  addEventListener('resize', () => { fitAt = 0; });
  addEventListener('keydown', (e) => {
    if (e.repeat || document.getElementById('bigmap')?.hidden === false) return;
    const dir = e.code === 'NumpadAdd' || e.key === '+' ? 1 : e.code === 'NumpadSubtract' || e.key === '-' ? -1 : 0;
    if (dir) { range = stepMinimapRange(range, dir); scale = W / (range * 2); }
  });
  const roadIndex = createRoadIndex(city.roads);
  const arrows = onewayMapArrows(city.roads);
  const boxOf = (pts, pad = 0) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const p of pts) { if (p[0] < a) a = p[0]; if (p[0] > c) c = p[0]; if (p[1] < b) b = p[1]; if (p[1] > d) d = p[1]; } return [a - pad, b - pad, c + pad, d + pad]; };
  const mapWater = city.water.filter((w) => w.polygon).map((w) => ({ pts: w.polygon, box: boxOf(w.polygon) }));
  const mapGreen = (city.green ?? []).filter((p) => p.polygon).map((p) => ({ pts: p.polygon, box: boxOf(p.polygon) }));
  const mapRoads = city.roads.filter((r) => r.group === 'road' || r.group === 'pedestrian').map((r) => ({ r, box: boxOf(r.points, r.width / 2) }));
  const mapBuildings = city.buildings.filter((b) => b.footprint?.length > 2).map((b) => ({ pts: b.footprint, box: boxOf(b.footprint), lm: !!b.landmark }));
  const landmarks = city.buildings.filter((b) => b.landmark && b.footprint?.length);
  const hit = (box, bb) => box[0] <= bb.maxX && box[2] >= bb.minX && box[1] <= bb.maxZ && box[3] >= bb.minZ;
  let wdLabels = null; // Wikidata-namen als aanvulling op de landmarklabels (lazy: wikidata.json is dan geladen)
  const signEl = document.getElementById('streetsign');
  const clockEl = document.getElementById('clock');
  let clockText = '';
  let shown = null, candidate = null, target = null, buses = [];
  let pois = () => []; // Verken-landmarks (src/verken.js)
  let route = () => null; // gouden route (src/navigatie.js): [[x, z], ...] of null

  // ---------- vaste laag in een offscreen canvas (noord boven), alleen opnieuw bij verplaatsen/zoomen ----------
  const off = document.createElement('canvas');
  const og = off.getContext('2d');
  function redrawCache(x, z) {
    const size = cacheSize(W);
    if (off.width !== size) { off.width = off.height = size; }
    cache = { cx: x, cz: z, scale, size };
    const bb = cacheBox(cache);
    const s = scale, h = size / 2;
    const P = (px, pz) => [(px - x) * s + h, (pz - z) * s + h];
    const poly = (pts) => { og.beginPath(); pts.forEach(([a, b], i) => { const [u, v] = P(a, b); i ? og.lineTo(u, v) : og.moveTo(u, v); }); };
    og.fillStyle = C.bg; og.fillRect(0, 0, size, size);
    og.fillStyle = C.green;
    for (const w of mapGreen) if (hit(w.box, bb)) { poly(w.pts); og.fill(); }
    og.fillStyle = C.water;
    for (const w of mapWater) if (hit(w.box, bb)) { poly(w.pts); og.fill(); }
    if (range <= 700) { // gebouwen (verder uitgezoomd te druk)
      og.fillStyle = C.building;
      for (const b of mapBuildings) if (!b.lm && hit(b.box, bb)) { poly(b.pts); og.fill(); }
      og.fillStyle = '#4a4436';
      for (const b of mapBuildings) if (b.lm && hit(b.box, bb)) { poly(b.pts); og.fill(); }
    }
    og.lineCap = 'round'; og.lineJoin = 'round';
    for (const grp of ['pedestrian', 'road']) {
      og.strokeStyle = grp === 'road' ? C.road : C.path;
      for (const { r, box } of mapRoads) {
        if (r.group !== grp || !hit(box, bb)) continue;
        og.lineWidth = Math.max(grp === 'road' ? 1.5 * dpr : 1, r.width * s * (grp === 'road' ? 1 : 0.6));
        poly(r.points); og.stroke();
      }
    }
    if (range <= 320) { // eenrichtingspijltjes (vanaf dichtbij)
      og.fillStyle = 'rgba(16,45,41,0.8)';
      for (const a of arrows) {
        if (a.x < bb.minX || a.x > bb.maxX || a.z < bb.minZ || a.z > bb.maxZ) continue;
        const [u, v] = P(a.x, a.z);
        og.save(); og.translate(u, v); og.rotate(Math.atan2(a.dz, a.dx)); drawMapArrow(og, 4.5 * dpr); og.restore();
      }
    }
    if (city.playArea) { // buiten de rijgrens dempen + stippellijn
      og.fillStyle = 'rgba(200,77,66,0.4)'; // buiten de rijgrens: rood waas en stippellijn (leuven minimap)
      og.beginPath(); og.rect(0, 0, size, size);
      city.playArea.forEach(([a, b], i) => { const [u, v] = P(a, b); i ? og.lineTo(u, v) : og.moveTo(u, v); });
      og.closePath(); og.fill('evenodd');
      og.strokeStyle = '#ffae92'; og.lineWidth = 2.5 * dpr; og.setLineDash([8 * dpr, 7 * dpr]);
      poly(city.playArea); og.closePath(); og.stroke(); og.setLineDash([]);
    }
    // labels: handmatige landmarknamen + Wikidata, per cache gekozen; per frame rechtop getekend
    cacheLabels = [];
    const seen = new Set();
    for (const b of landmarks) {
      const label = landmarkLabel(b.landmark);
      const [lx, lz] = b.footprint[0];
      if (lx < bb.minX || lx > bb.maxX || lz < bb.minZ || lz > bb.maxZ) continue;
      cacheLabels.push({ x: lx, z: lz, label: label && !seen.has(b.landmark) ? label : null, main: true });
      if (label) seen.add(b.landmark);
    }
    if (!wdLabels) {
      const manual = landmarks.filter((b) => landmarkLabel(b.landmark)).map((b) => ({ label: landmarkLabel(b.landmark), x: b.footprint[0][0], z: b.footprint[0][1] }));
      wdLabels = getLandmarkInfo()?.labelCandidates({ manual, manualLandmarkIds: [...new Set(landmarks.filter((b) => landmarkLabel(b.landmark)).map((b) => b.landmark))] }) ?? null;
    }
    if (wdLabels?.length) {
      const avoid = cacheLabels.filter((l) => l.label);
      for (const m of pickLabels(wdLabels, s / dpr, { minGapPx: 48, charPx: 5, lineH: 12, avoid, avoidCharPx: 5, view: bb }).slice(0, 10)) cacheLabels.push({ x: m.x, z: m.z, label: m.label, main: false });
    }
  }

  // ---------- ring: witte rand met N in een glazen bolletje (leuven .minimap-disc / .minimap-north) ----------
  function drawRing(R, rot) {
    const rw = Math.max(3, R * 0.03);
    g.save(); g.translate(R, R);
    g.lineWidth = rw; g.strokeStyle = 'rgba(255,255,255,.6)';
    g.beginPath(); g.arc(0, 0, R - rw / 2, 0, Math.PI * 2); g.stroke();
    // N op de noordrand, rechtop
    const r0 = R - Math.max(11, R * 0.11);
    g.rotate(rot); g.translate(0, -r0); g.rotate(-rot);
    const nr = Math.max(8, R * 0.085);
    g.fillStyle = 'rgba(14,39,37,.91)'; g.beginPath(); g.arc(0, 0, nr, 0, Math.PI * 2); g.fill();
    g.fillStyle = C.white; g.font = `700 ${Math.round(nr * 1.1)}px "Instrument Sans Variable", system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 0, nr * 0.06);
    g.restore();
  }

  // ---------- contexthints (toetsen die nu iets doen) ----------
  function renderHints(state) {
    if (!hintsEl) return;
    const key = settings.hints ? JSON.stringify(state) : 'off';
    if (key === lastHintKey) return;
    lastHintKey = key;
    hintsEl.hidden = !settings.hints;
    if (!settings.hints) return;
    hintsEl.replaceChildren(...contextHints(state).map(([k, txt]) => {
      const row = document.createElement('div'); row.className = 'h';
      const tx = document.createElement('span'); tx.className = 't'; tx.textContent = t(txt);
      row.append(keycaps(k), tx); return row;
    }));
  }

  return {
    get currentStreet() { return shown; },
    setTarget(point) { target = point; },
    /** Klokje (HH:MM) bij de minimap; schrijft alleen bij een andere minuut. */
    setClock(text) { if (clockEl && text !== clockText) { clockText = text; clockEl.textContent = text; } },
    setTraffic(list) { buses = list; },
    /** Landmark-pictogrammen uit het Verken-menu: `get()` → [{x, z, icon, color, found}]. */
    setPois(get) { pois = get; },
    /** Gouden route van de navigatie: `get()` → [[x, z], ...] of null. */
    setRoute(get) { route = get; },
    /** Contexthints: {mode: 'foot'|'car'|'bike'|'boat'|'glide'|'board'|'bus', mission, route} (lib/controls.js contextHints). */
    setMode(state) { renderHints(state); },
    update(car) {
      const kmh = `${Math.round(Math.abs(car.speed) * 3.6)}`;
      if (speedNum.data !== kmh) speedNum.data = kmh;
      if (++frame % 6 === 0) {
        const name = nearestRoadName(roadIndex, car.x, car.z);
        if (name === candidate && name !== shown) {
          shown = name;
          if (name) { signEl.textContent = name; signEl.classList.add('visible'); }
          else signEl.classList.remove('visible');
        }
        candidate = name;
      }
      if (frame >= fitAt) { fit(); fitAt = frame + 120; }
      const northUp = settings.minimap === 'noord';
      const rot = mapRotation(car.heading, northUp);
      const R = W / 2;
      if (cacheStale(cache, car.x, car.z, scale, W)) redrawCache(car.x, car.z);

      g.clearRect(0, 0, W, W);
      g.save();
      g.beginPath(); g.arc(R, R, R - 1, 0, Math.PI * 2); g.clip();
      // vaste laag: verschoven en gedraaid
      g.save(); g.translate(R, R); g.rotate(rot);
      g.drawImage(off, (cache.cx - car.x) * scale - cache.size / 2, (cache.cz - car.z) * scale - cache.size / 2);
      // wereldgebonden dynamiek in dezelfde transformatie (oorsprong = speler)
      const wx = (x) => (x - car.x) * scale, wz = (z) => (z - car.z) * scale;
      const rp = route();
      if (rp && rp.length > 1) { // gouden lijn van de navigatie
        g.strokeStyle = '#382d1f'; g.lineWidth = 6 * dpr; g.lineJoin = 'round'; g.lineCap = 'round';
        g.beginPath(); rp.forEach(([x, z], i) => (i ? g.lineTo(wx(x), wz(z)) : g.moveTo(wx(x), wz(z)))); g.stroke();
        g.strokeStyle = C.gold; g.lineWidth = 3.5 * dpr; g.stroke();
      }
      g.strokeStyle = '#ffd400'; g.lineWidth = 3 * dpr; g.lineCap = 'butt'; // bussen als gele streepjes
      for (const bus of buses) {
        const fx = Math.sin(bus.heading) * 6, fz = -Math.cos(bus.heading) * 6;
        g.beginPath(); g.moveTo(wx(bus.x) - fx, wz(bus.z) - fz); g.lineTo(wx(bus.x) + fx, wz(bus.z) + fz); g.stroke();
      }
      g.restore();

      // rechtop: landmarkstippen + labels, Verken-pictogrammen
      const toScreen = (x, z) => { const [sx, sy] = projectMinimap(x - car.x, z - car.z, car.heading, northUp, scale); return [R + sx, R + sy, sx, sy]; };
      const fs = Math.round(10 * dpr);
      g.lineJoin = 'round'; g.textBaseline = 'middle'; g.textAlign = 'left';
      for (const l of cacheLabels) {
        const [px, py, sx, sy] = toScreen(l.x, l.z);
        if (!insideDisc(sx, sy, R, 8 * dpr)) continue;
        g.fillStyle = l.main ? C.landmark : '#e8dcae';
        g.beginPath(); g.arc(px, py, (l.main ? 3 : 2) * dpr, 0, Math.PI * 2); g.fill();
        if (!l.label) continue;
        g.font = `${l.main ? 600 : 500} ${fs}px "Instrument Sans Variable", system-ui, sans-serif`;
        if (!insideDisc(sx + 5 * dpr + g.measureText(l.label).width, sy, R, R * 0.09)) continue; // hele label binnen de ring
        g.lineWidth = 2.5 * dpr; g.strokeStyle = C.ink; g.strokeText(l.label, px + 5 * dpr, py);
        g.fillStyle = l.main ? C.white : '#e8dcae'; g.fillText(l.label, px + 5 * dpr, py);
      }
      g.textAlign = 'center'; g.font = `900 ${Math.round(8 * dpr)}px system-ui`;
      for (const p of pois()) {
        const [px, py, sx, sy] = toScreen(p.x, p.z);
        if (!insideDisc(sx, sy, R, 10 * dpr)) continue;
        g.fillStyle = p.color; g.strokeStyle = p.found ? C.gold : C.ink; g.lineWidth = 1.5 * dpr;
        g.beginPath(); g.arc(px, py, 6 * dpr, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = C.ink; g.fillText(p.icon, px, py + 0.5 * dpr);
      }
      g.textAlign = 'start'; g.textBaseline = 'alphabetic';
      g.restore();

      drawRing(R, rot);

      if (target) { // missiedoel / waypoint: stip binnen de schijf, anders een pijl aan de binnenrand van de ring
        const [sx, sy] = projectMinimap(target[0] - car.x, target[1] - car.z, car.heading, northUp, scale);
        const Rin = R - R * 0.03 - 6 * dpr, d = Math.hypot(sx, sy), k = dpr;
        g.save(); g.translate(R, R);
        g.fillStyle = C.gold; g.strokeStyle = C.ink; g.lineWidth = 2 * k;
        if (d <= Rin) { g.beginPath(); g.arc(sx, sy, 6 * k, 0, Math.PI * 2); g.fill(); g.stroke(); }
        else {
          g.rotate(Math.atan2(sy, sx) + Math.PI / 2);
          g.beginPath(); g.moveTo(0, -Rin - 2 * k); g.lineTo(8 * k, -Rin + 12 * k); g.lineTo(-8 * k, -Rin + 12 * k); g.closePath(); g.fill(); g.stroke();
        }
        g.restore();
      }
      // speler: witte pijl met donkere rand (draait mee bij noord boven)
      g.save(); g.translate(R, R); if (northUp) g.rotate(car.heading); g.scale(dpr, dpr);
      g.fillStyle = C.player; g.strokeStyle = C.ink; g.lineWidth = 2; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath(); g.fill(); g.stroke();
      g.restore();
    },
  };
}
