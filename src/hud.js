import { landmarkLabel } from './lib/landmarkLabels.js';
import { getLandmarkInfo } from './lib/landmarkInfo.js';
import { pickLabels } from './lib/wikidata.js';
import { stepMinimapRange } from './lib/mapZoom.js';
import { onewayMapArrows, drawMapArrow } from './lib/onewayArrows.js';
import { createRoadIndex, nearestRoadName } from './lib/nearestRoad.js';

export function createHud(city, { range = 220 } = {}) {
  // range is aanpasbaar met +/- (minimap-zoom)
  const speedEl = document.getElementById('speed');
  const canvas = document.getElementById('minimap');
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  let scale = W / (range * 2);
  addEventListener('keydown', (e) => {
    if (e.repeat || document.getElementById('bigmap')?.hidden === false) return;
    const dir = e.code === 'NumpadAdd' || e.key === '+' ? 1 : e.code === 'NumpadSubtract' || e.key === '-' ? -1 : 0;
    if (dir) { range = stepMinimapRange(range, dir); scale = W / (range * 2); }
  });
  const roadIndex = createRoadIndex(city.roads);
  const arrows = onewayMapArrows(city.roads);
  // Omhullende per water/weg (minimap tekent alleen wat binnen de cirkel kan vallen; was elk frame de hele stad)
  const boxOf = (pts, pad = 0) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const p of pts) { if (p[0] < a) a = p[0]; if (p[0] > c) c = p[0]; if (p[1] < b) b = p[1]; if (p[1] > d) d = p[1]; } return [a - pad, b - pad, c + pad, d + pad]; };
  const mapWater = city.water.filter((w) => w.polygon).map((w) => ({ pts: w.polygon, box: boxOf(w.polygon) }));
  const mapRoads = city.roads.filter((r) => r.group === 'road').map((r) => ({ r, box: boxOf(r.points, r.width / 2) }));
  const landmarks = city.buildings.filter((b) => b.landmark);
  const inView = (box, x, z, R) => box[0] <= x + R && box[2] >= x - R && box[1] <= z + R && box[3] >= z - R;
  let wdLabels = null; // Wikidata-namen als aanvulling op de landmarklabels (lazy: wikidata.json is dan geladen)
  const signEl = document.getElementById('streetsign');
  const clockEl = document.getElementById('clock');
  let clockText = '';
  let frame = 0, shown = null, candidate = null, target = null, buses = [];
  let pois = () => []; // Verken-landmarks (src/verken.js)
  let route = () => null; // gouden route (src/navigatie.js): [[x, z], ...] of null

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
    update(car) {
      speedEl.textContent = `${Math.round(Math.abs(car.speed) * 3.6)} km/u`;
      if (++frame % 6 === 0) {
        const name = nearestRoadName(roadIndex, car.x, car.z);
        if (name === candidate && name !== shown) {
          shown = name;
          if (name) { signEl.textContent = name; signEl.classList.add('visible'); }
          else signEl.classList.remove('visible');
        }
        candidate = name;
      }
      g.clearRect(0, 0, W, H);
      g.save();
      g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); g.clip();
      g.fillStyle = '#1d1f22'; g.fillRect(0, 0, W, H);
      g.translate(W / 2, H / 2);
      g.rotate(-car.heading);
      g.translate(-car.x * scale, -car.z * scale);

      const view = (W / 2 + 4) / scale; // wereldstraal van de cirkel (+4 px marge voor lijndikte)
      g.fillStyle = '#2f6f7a';
      for (const { pts, box } of mapWater) {
        if (!inView(box, car.x, car.z, view)) continue;
        g.beginPath();
        pts.forEach(([x, z], i) => (i ? g.lineTo(x * scale, z * scale) : g.moveTo(x * scale, z * scale)));
        g.fill();
      }
      g.strokeStyle = '#d8d2c4'; g.lineCap = 'round';
      for (const { r, box } of mapRoads) {
        if (!inView(box, car.x, car.z, view)) continue;
        g.lineWidth = Math.max(1, r.width * scale);
        g.beginPath();
        r.points.forEach(([x, z], i) => (i ? g.lineTo(x * scale, z * scale) : g.moveTo(x * scale, z * scale)));
        g.stroke();
      }
      if (range <= 320) { // eenrichtingspijltjes op de straten (vanaf dichtbij; verder uitgezoomd wordt het te druk)
        g.fillStyle = 'rgba(70,66,58,0.85)';
        const R2 = (range * 1.2) ** 2;
        for (const a of arrows) {
          const dx = a.x - car.x, dz = a.z - car.z;
          if (dx * dx + dz * dz > R2) continue;
          g.save(); g.translate(a.x * scale, a.z * scale); g.rotate(Math.atan2(a.dz, a.dx)); drawMapArrow(g, 4.5); g.restore();
        }
      }
      const rp = route();
      if (rp && rp.length > 1) { // gouden lijn van de navigatie (alleen het stuk binnen de cirkel is zichtbaar door de clip)
        g.strokeStyle = '#f2c230'; g.lineWidth = 4; g.lineJoin = 'round'; g.lineCap = 'round';
        g.beginPath(); rp.forEach(([x, z], i) => (i ? g.lineTo(x * scale, z * scale) : g.moveTo(x * scale, z * scale))); g.stroke();
      }
      // buiten de rijgrens dempen + stippellijn
      const bd = city.bounds;
      if (bd) {
        const bx = bd.minX * scale, bz = bd.minZ * scale, bw = (bd.maxX - bd.minX) * scale, bh = (bd.maxZ - bd.minZ) * scale, R = W * 4;
        g.fillStyle = 'rgba(14,16,19,0.55)';
        const ring = city.playArea, ringPath = () => { g.beginPath(); ring.forEach(([x, z], i) => (i ? g.lineTo(x * scale, z * scale) : g.moveTo(x * scale, z * scale))); g.closePath(); };
        g.beginPath(); g.rect(car.x * scale - R, car.z * scale - R, R * 2, R * 2); if (ring) { ring.forEach(([x, z], i) => (i ? g.lineTo(x * scale, z * scale) : g.moveTo(x * scale, z * scale))); g.closePath(); } else g.rect(bx, bz, bw, bh); g.fill('evenodd');
        g.strokeStyle = 'rgba(255,236,170,0.6)'; g.lineWidth = 3; g.lineCap = 'butt'; g.setLineDash([9, 7]);
        if (ring) { ringPath(); g.stroke(); } else g.strokeRect(bx, bz, bw, bh);
        g.setLineDash([]);
      }
      g.fillStyle = '#f0c040';
      const labelled = new Set();
      for (const b of landmarks) {
        const [x, z] = b.footprint[0];
        g.beginPath(); g.arc(x * scale, z * scale, 3, 0, Math.PI * 2); g.fill();
        const label = landmarkLabel(b.landmark);
        if (!label || labelled.has(b.landmark)) continue;
        // alleen labelen als de stip binnen de cirkel valt (schermpositie t.o.v. midden)
        const dx = (x - car.x) * scale, dz = (z - car.z) * scale;
        const c = Math.cos(car.heading), sn = Math.sin(car.heading);
        const sx = dx * c + dz * sn, sy = -dx * sn + dz * c;
        if (Math.hypot(sx, sy) > W / 2 - 4) continue;
        labelled.add(b.landmark);
        g.save();
        g.translate(x * scale, z * scale);
        g.rotate(car.heading);
        g.font = 'bold 10px system-ui'; g.lineWidth = 2; g.lineJoin = 'round';
        g.strokeStyle = '#0b0e12'; g.fillStyle = '#fff';
        g.strokeText(label, 6, 3); g.fillText(label, 6, 3);
        g.restore();
        g.fillStyle = '#f0c040';
      }
      if (!wdLabels) {
        const manual = [];
        for (const b of city.buildings) if (b.landmark && landmarkLabel(b.landmark) && b.footprint?.length) manual.push({ label: landmarkLabel(b.landmark), x: b.footprint[0][0], z: b.footprint[0][1] });
        wdLabels = getLandmarkInfo()?.labelCandidates({ manual, manualLandmarkIds: [...new Set(city.buildings.filter((b) => b.landmark && landmarkLabel(b.landmark)).map((b) => b.landmark))] }) ?? [];
      }
      if (wdLabels.length) {
        const R = range * 1.1, c = Math.cos(car.heading), sn = Math.sin(car.heading);
        const wdAvoid = landmarks.filter((b) => b.footprint?.length && landmarkLabel(b.landmark)).map((b) => ({ label: landmarkLabel(b.landmark), x: b.footprint[0][0], z: b.footprint[0][1] }));
        g.font = '10px system-ui'; g.lineWidth = 2; g.lineJoin = 'round'; g.strokeStyle = '#0b0e12'; g.fillStyle = '#e8dcae';
        for (const m of pickLabels(wdLabels, scale, { minGapPx: 48, charPx: 5, lineH: 12, avoid: wdAvoid, avoidCharPx: 5, view: { minX: car.x - R, maxX: car.x + R, minZ: car.z - R, maxZ: car.z + R } }).slice(0, 6)) {
          const dx = (m.x - car.x) * scale, dz = (m.z - car.z) * scale;
          const sx = dx * c + dz * sn, sy = -dx * sn + dz * c;
          if (Math.hypot(sx, sy) > W / 2 - 4 - m.label.length * 2) continue;
          g.save(); g.translate(m.x * scale, m.z * scale); g.rotate(car.heading);
          g.beginPath(); g.arc(0, 0, 2, 0, Math.PI * 2); g.fill();
          g.strokeText(m.label, 5, 3); g.fillText(m.label, 5, 3);
          g.restore();
        }
      }
      { // Verken-pictogrammen: kleine gekleurde schijf met teken, rechtop gedraaid; ontdekt = gele rand
        const R = (W / 2 - 6) / scale;
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 8px system-ui';
        for (const p of pois()) {
          const dx = p.x - car.x, dz = p.z - car.z;
          if (dx * dx + dz * dz > R * R) continue;
          g.save(); g.translate(p.x * scale, p.z * scale); g.rotate(car.heading);
          g.fillStyle = p.color; g.strokeStyle = p.found ? '#f5c400' : '#0b0e12'; g.lineWidth = 1.5;
          g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fill(); g.stroke();
          g.fillStyle = '#0b0e12'; g.fillText(p.icon, 0, 0.5);
          g.restore();
        }
        g.textAlign = 'start'; g.textBaseline = 'alphabetic';
      }
      g.strokeStyle = '#ffd400'; g.lineWidth = 3; g.lineCap = 'butt'; // bussen als gele streepjes
      for (const bus of buses) {
        const fx = Math.sin(bus.heading) * 6, fz = -Math.cos(bus.heading) * 6;
        g.beginPath(); g.moveTo(bus.x * scale - fx, bus.z * scale - fz); g.lineTo(bus.x * scale + fx, bus.z * scale + fz); g.stroke();
      }
      g.restore();

      if (target) {
        const dx = (target[0] - car.x) * scale, dz = (target[1] - car.z) * scale;
        const c = Math.cos(car.heading), s = Math.sin(car.heading);
        const sx = dx * c + dz * s, sy = -dx * s + dz * c;
        const R = W / 2 - 10, d = Math.hypot(sx, sy);
        g.save();
        g.translate(W / 2, H / 2);
        g.fillStyle = '#f5c400'; g.strokeStyle = '#000'; g.lineWidth = 2;
        if (d <= R) {
          g.beginPath(); g.arc(sx, sy, 6, 0, Math.PI * 2); g.fill(); g.stroke();
        } else {
          g.rotate(Math.atan2(sy, sx) + Math.PI / 2);
          g.beginPath(); g.moveTo(0, -R - 4); g.lineTo(8, -R + 10); g.lineTo(-8, -R + 10); g.closePath(); g.fill(); g.stroke();
        }
        g.restore();
      }

      g.save();
      g.translate(W / 2, H / 2);
      g.fillStyle = '#ff4d4d';
      g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(-5, 6); g.closePath(); g.fill();
      g.restore();
    },
  };
}
