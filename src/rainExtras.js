// Regen & natte stad (leuven.site, MIT): aansluiting op de Groningse systemen. Overgenomen onderdelen staan in
// src/streetRain.js, tyreSpray.js, awningRain.js, windowRain.js, rainwear.js, lib/wetPaving.js, lib/rainCover.js en
// lib/rain.js; dit bestand voedt ze per frame met onze data:
// - daken (lib/rainCover.js): bushokjes, marktkramen (alleen op marktdagen), het Forum en de dekken van
//   onderdoorgangen/viaducten → geen regen, spatwater of plasrimpels eronder;
// - koplampen op nat wegdek (Leuven wetHeadlights.ts): de twee dichtstbijzijnde auto's/bussen uit het verkeer of
//   de auto van de speler; lichtlijn breekt af bij een muur (botsingsgrid);
// - opspattend water achter de banden van verkeer en speler;
// - druppels van de voorrand van bushokjes en marktluifels;
// - paraplu's op voetgangers en fietsers (src/people.js-bronnen);
// - voetstappen van de speler in de plassen, en geen druppels in de auto waarin je rijdt.
import { RAIN_UNIFORMS as U, COVER_DATA, RAIN_NOISE } from './rainUniforms.js';
import { SNOW } from './snow.js';
const snowAmount = () => SNOW.uSnowAmt.value;
import { createTyreSpray } from './tyreSpray.js';
import { createAwningRain } from './awningRain.js';
import { createRainwear } from './rainwear.js';
import { shelteredAt } from './lib/geluidCover.js';
import { COVER_N, NO_COVER, coverOrigin, fillCover, createRoofIndex, roofRect, inPolygon } from './lib/rainCover.js';
import { wetLampPairs, smoothstep, WET_LAMPS } from './lib/rain.js';
import { surfaceY, groundY, underDeck } from './lib/surface.js';
import { wheelFootprint } from './lib/carModels.js';
import { trafficCarKind, anchorsOf } from './traffic.js';
import { ABRI } from './abri.js';
import { STALL_W, STALL_D } from './market.js';
import { SHELL, toWorld, ROOF_TOP } from './lib/forumBinnen.js';

/** Abri: dak (lokaal x −2,3…1,55, z −0,8…0,78 op 2,42 m) en de voorrand (open kant, +z) als druppelrand. */
export function abriRoofs(placements, gy = groundY) {
  const roofs = [], edges = [];
  const cx = (ABRI.roof.x0 + ABRI.roof.x1) / 2, hx = (ABRI.roof.x1 - ABRI.roof.x0) / 2;
  const cz = (ABRI.roof.z0 + ABRI.roof.z1) / 2, hz = (ABRI.roof.z1 - ABRI.roof.z0) / 2;
  for (const pl of placements ?? []) {
    if (!pl) continue;
    const { ax, az, face } = pl, c = Math.cos(face), s = Math.sin(face);
    const y = gy(ax, az);
    roofs.push(roofRect(ax + c * cx + s * cz, az - s * cx + c * cz, face, hx, hz, y + ABRI.roof.y - 0.05));
    edges.push({ x: ax + c * cx, z: az - s * cx, face, half: hx - 0.08, hem: ABRI.roof.y - 0.03, groundY: y, out: ABRI.roof.z1 + 0.02 });
  }
  return { roofs, edges };
}

/** Marktkraam: luifel tot 1,2 m voor het midden, rand op 2,33 m; dak over de hele kraam. */
export function stallRoofs(stalls, gy = groundY) {
  const roofs = [], edges = [];
  for (const st of stalls ?? []) {
    const y = gy(st.x, st.z), face = st.rot ?? 0, c = Math.cos(face), s = Math.sin(face);
    const roof = roofRect(st.x + s * 0.2, st.z + c * 0.2, face, STALL_W / 2 + 0.15, STALL_D / 2 + 0.2, y + 2.25);
    roof.stall = true;
    roofs.push(roof);
    edges.push({ x: st.x, z: st.z, face, half: STALL_W / 2, hem: 2.3, groundY: y, out: STALL_D / 2 + 0.2, stall: true });
  }
  return { roofs, edges };
}

const FORUM_POLY = SHELL.map(([u, v]) => toWorld(u, v));

export function createRainExtras({ scene, weather, traffic = null, car = null, onFoot = null, people = null, abriPlacements = null, market = null, wallClear = () => true }) {
  const abri = abriRoofs(abriPlacements);
  const stalls = stallRoofs(market?.stalls);
  const roofIndex = createRoofIndex([...abri.roofs, ...stalls.roofs]);
  const marketOpen = () => market?.open !== false;
  const roofOn = (r) => !r.stall || marketOpen();
  const forumMin = FORUM_POLY.reduce((m, p) => [Math.min(m[0], p[0]), Math.min(m[1], p[1])], [Infinity, Infinity]);
  const forumMax = FORUM_POLY.reduce((m, p) => [Math.max(m[0], p[0]), Math.max(m[1], p[1])], [-Infinity, -Infinity]);
  function topAt(x, z) {
    let top = roofIndex.topAt(x, z, roofOn);
    if (x > forumMin[0] && x < forumMax[0] && z > forumMin[1] && z < forumMax[1] && inPolygon(FORUM_POLY, x, z)) top = Math.max(top, surfaceY(x, z) + ROOF_TOP);
    if (underDeck(x, z)) top = Math.max(top, surfaceY(x, z) - 0.35); // dek van een onderdoorgang/viaduct
    return top;
  }
  let coverKey = '', coverAge = 0;
  function updateCover(x, z, dt) {
    const [ox, oz] = coverOrigin(x, z);
    const key = `${ox},${oz},${marketOpen()}`;
    coverAge += dt;
    if (key === coverKey && coverAge < 5) return;
    coverKey = key; coverAge = 0;
    fillCover(COVER_DATA, ox, oz, topAt);
    U.uCoverOrigin.value.set(ox, oz);
    U.uCoverTex.value.needsUpdate = true;
  }

  // --- voertuigen (adapters per agent, blijvend: het spatwater houdt per band een spoor bij) ---
  const adapters = new WeakMap();
  function adapt(a) {
    let v = adapters.get(a);
    if (!v) {
      const bus = a.kind === 'bus';
      const kind = bus ? 'bus' : trafficCarKind(a.id, a.taxi, a.van);
      const wf = wheelFootprint(kind);
      const an = bus ? { front: 6, rear: 6, lampX: 1.0, lampY: 0.75, tailY: 0.9, width: 2.55 } : anchorsOf(kind);
      v = { x: 0, z: 0, y: 0, gy: 0, heading: 0, hl: wf.hl, hw: wf.hw, nose: an.front - 0.05, rear: an.rear - 0.05, lampX: an.lampX, lampY: an.lampY, tailX: an.width / 2 - 0.25, tailY: an.tailY ?? 0.8, braking: false, visible: true };
      adapters.set(a, v);
    }
    v.x = a.x; v.z = a.z; v.heading = a.heading; v.gy = v.y = a.gy ?? surfaceY(a.x, a.z); v.braking = !!a.braking; v.visible = !a.hidden && !a.removed && !a.parkedOut;
    return v;
  }
  const playerCar = { x: 0, z: 0, y: 0, gy: 0, heading: 0, hl: 1.3, hw: 0.78, nose: 2.0, rear: 2.0, lampX: 0.62, lampY: 0.62, tailX: 0.65, tailY: 0.85, braking: false, visible: true, steer: 0 };
  {
    const wf = wheelFootprint('hatchback'); playerCar.hl = wf.hl; playerCar.hw = wf.hw;
  }
  const vehicles = [];
  const lamps = { count: 0, lamps: [], lines: [] };
  const noise = RAIN_NOISE;
  const spray = createTyreSpray(scene, { noise });
  const awnings = createAwningRain(scene, [...abri.edges, ...stalls.edges], { enabled: (e) => !e.stall || marketOpen() });
  const rainwear = people ? createRainwear(scene, people) : null;
  if (rainwear) people.addUpdater((camera, alpha, dt, frustum) => rainwear.update(camera, alpha, frustum));

  // voetstappen
  let prevSpeed = 0;
  let stepDist = 0, stepSide = 1, lastX = NaN, lastZ = NaN;
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    /** Staat (x, y, z) onder een dak/overkapping/brug? (geluid: regen dempen; zelfde bron als het dekkingsveld) */
    sheltered: (x, y, z) => shelteredAt(topAt, x, y, z),
    meshes: [spray.mesh, awnings.drops, awnings.splash, ...(rainwear ? [rainwear.mesh] : [])],
    stats: () => ({ lamps: U.uWetLampCount.value, spray: spray.mesh.geometry.instanceCount, umbrellas: rainwear?.stats.n ?? 0, abris: abri.edges.length, stalls: stalls.edges.length }),
    /** Koplampstand 0..1 (daycycle registerHeadlights). */
    setLights(level) { U.uLamps.value = Math.min(1, Math.max(0, Number(level) || 0)); },
    update(dt, camera) {
      const cam = camera.position;
      const wet = U.uWetness.value, shower = U.uShower.value;
      const walking = !!onFoot?.active;
      const driving = car && !walking;
      if (car) {
        playerCar.x = car.x; playerCar.z = car.z; playerCar.heading = car.heading;
        playerCar.gy = playerCar.y = surfaceY(car.x, car.z);
        const sp = Math.abs(car.speed ?? 0); playerCar.braking = sp > 0.3 && sp < prevSpeed - 2 * dt; prevSpeed = sp; // remt: vertraagt > 2 m/s²
      }
      weather.streetRain?.shelter(driving && Math.hypot(cam.x - car.x, cam.z - car.z) < 3 ? playerCar : null); // binnenaanzicht: droog
      if (snowAmount() > 0.001) updateCover(cam.x, cam.z, dt); // sneeuw gebruikt hetzelfde dekkingsveld (geen sneeuw onder bruggen/luifels)
      if (wet <= 0.005 && shower <= 0.005) { U.uWetLampCount.value = 0; spray.update([], null, cam, dt, 0); awnings.update(dt, cam.x, cam.z); return; }
      updateCover(cam.x, cam.z, dt);
      vehicles.length = 0;
      for (const a of traffic?.agents ?? []) {
        if (a.kind === 'bike' || a.kind === 'train') continue;
        if (Math.abs(a.x - cam.x) > 40 || Math.abs(a.z - cam.z) > 40) continue;
        vehicles.push(adapt(a));
      }
      // koplampen/achterlichten op nat wegdek ('s avonds/'s nachts)
      const intensity = U.uLamps.value * smoothstep(wet, 0.025, 0.78);
      if (car) vehicles.push(playerCar);
      wetLampPairs(vehicles, cam, wallClear, intensity, lamps);
      for (let i = 0; i < lamps.count; i++) {
        U.uWetLamps.value[i].set(...lamps.lamps[i]);
        U.uWetLines.value[i].set(...lamps.lines[i]);
      }
      U.uWetLampCount.value = Math.min(WET_LAMPS, lamps.count);
      if (car) vehicles.pop();
      spray.update(vehicles, car ? playerCar : null, cam, dt, wet, reduced);
      awnings.update(dt, cam.x, cam.z, reduced);
      // voetstappen van de speler: om de 0,75 m links/rechts
      if (walking && onFoot.walker) {
        const w = onFoot.walker, moved = Math.hypot(w.x - lastX, w.z - lastZ);
        if (moved < 2) stepDist += moved;
        lastX = w.x; lastZ = w.z;
        if (stepDist > 0.75) {
          stepDist = 0; stepSide = -stepSide;
          // yaw = richting van +x lokaal: rechts van de kijkrichting = (cos h, sin h)
          weather.streetRain?.footprint(w.x, w.z, w.heading ?? 0, stepSide * 0.12, Math.abs(w.speed ?? 1.4));
        }
      } else { lastX = NaN; stepDist = 0; }
    },
  };
}

export { NO_COVER, COVER_N };
