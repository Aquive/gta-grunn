import { landmarkLabel } from './lib/landmarkLabels.js';
import { createRoadIndex, nearestRoadName } from './lib/nearestRoad.js';

export function createHud(city, { range = 220 } = {}) {
  const speedEl = document.getElementById('speed');
  const canvas = document.getElementById('minimap');
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const scale = W / (range * 2);
  const roadIndex = createRoadIndex(city.roads);
  const signEl = document.getElementById('streetsign');
  let frame = 0, shown = null, candidate = null, target = null, buses = [];

  return {
    get currentStreet() { return shown; },
    setTarget(point) { target = point; },
    setTraffic(list) { buses = list; },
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

      g.fillStyle = '#2f6f7a';
      for (const w of city.water) {
        if (!w.polygon) continue;
        g.beginPath();
        w.polygon.forEach(([x, z], i) => (i ? g.lineTo(x * scale, z * scale) : g.moveTo(x * scale, z * scale)));
        g.fill();
      }
      g.strokeStyle = '#d8d2c4'; g.lineCap = 'round';
      for (const r of city.roads) {
        if (r.group !== 'road') continue;
        g.lineWidth = Math.max(1, r.width * scale);
        g.beginPath();
        r.points.forEach(([x, z], i) => (i ? g.lineTo(x * scale, z * scale) : g.moveTo(x * scale, z * scale)));
        g.stroke();
      }
      g.fillStyle = '#f0c040';
      const labelled = new Set();
      for (const b of city.buildings) {
        if (!b.landmark) continue;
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
