// PlayerController (stap 4 van 'main.js opknippen'): toestand en besturing van de speler (lopen/rennen, in- en
// uitstappen, auto/fiets/longboard/boot-wissels, input → beweging). Plak a: de gedeelde toestand tussen de vaste
// stappen (`prev`, `acc`, `footY`) en één helper `resync` voor alle plekken die de speler verzetten. Plak b: aanmaak
// van auto/figuur/voertuigwissel op hun oude plek in main.js (`attachX`), spawn (src/lib/playerSpawn.js),
// plaatsen te voet, respawn.
import { createCar } from './lib/car.js';
import { createSwappableCarMesh } from './car-mesh.js';
import { createOnFootSystem } from './player.js';
import { createVehicleSwap } from './vehicles.js';

/**
 * Speler-toestand tussen de vaste 60 Hz-stappen.
 * - `prev`: pose aan het begin van de laatste vaste stap (interpolatie naar het beeld).
 * - `acc`: nog niet verwerkte frametijd (s).
 * - `footY`: voethoogte te voet (yHint voor surfaceY: onder een dek blijven), in de auto de wielhoogte; null = onbekend.
 * `resync(p, opts)` zet `prev` op `p` (actor of `{x, z, heading}`) en, tenzij anders gevraagd, `acc` op 0 en de
 * volgcamera's direct op hun doel:
 * - `keepAcc`: acc niet op 0 (respawn, vaste stap),
 * - `clearFoot`: footY = null (verplaatst: voethoogte opnieuw zoeken),
 * - `snap`: `'both'` (chase, dan walkChase), `'walk'` (alleen walkChase) of `'none'`.
 * `cams` = `{ chase, walkChase }` (of een functie die ze geeft, als de camera later komt).
 */
export function createPlayerState(start, cams) {
  const camsOf = typeof cams === 'function' ? cams : () => cams;
  const ps = {
    prev: { x: start.x, z: start.z, heading: start.heading },
    acc: 0,
    footY: null,
    resync(p, { keepAcc = false, clearFoot = false, snap = 'both' } = {}) {
      ps.prev = { x: p.x, z: p.z, heading: p.heading };
      if (clearFoot) ps.footY = null;
      if (!keepAcc) ps.acc = 0;
      if (snap !== 'none') {
        const c = camsOf();
        if (snap === 'both') c.chase.snap();
        c.walkChase.snap();
      }
    },
  };
  return ps;
}

/**
 * Speler: auto, figuur te voet, voertuigwissel en de vervoermiddelen die de speler bestuurt. De onderdelen worden in
 * main.js op hun oude plek aangemaakt (aanmaakvolgorde van scene-objecten = sortering): `attachCar`, `attachOnFoot`,
 * `attachVehicles`, `attachState`; `attach({ boten, ride, glijden, bewegen })` meldt elders gemaakte onderdelen aan.
 * `spawn` = startplek van de auto (respawn R), `forumSpawn` = plek te voet die in de framelus wordt toegepast zodra
 * de speler vrij te voet staat (`applyForumSpawn`).
 */
export function createPlayerController({ spawn, forumSpawn = null, walk }) {
  const pl = {
    spawn, forumSpawn, walk,
    car: null, carMesh: null, onFoot: null, vehicles: null, boten: null, ride: null, glijden: null, bewegen: null, ps: null,
    /** Auto (toestand + verwisselbare mesh) op de spawn; mesh in de scène en als bewegende schaduwwerper. */
    attachCar({ scene, shadowCache, carKind, tuning }) {
      const car = createCar(spawn);
      car.tuning = tuning;
      const carMesh = createSwappableCarMesh(carKind);
      scene.add(carMesh.group); shadowCache?.addDynamic(carMesh.group);
      Object.assign(pl, { car, carMesh });
      return { car, carMesh };
    },
    /** Figuur te voet (src/player.js), in de scène en als bewegende schaduwwerper. */
    attachOnFoot({ scene, shadowCache, grid }) {
      const onFoot = createOnFootSystem({ car: pl.car, grid, carMesh: pl.carMesh });
      scene.add(onFoot.group); shadowCache?.addDynamic(onFoot.group);
      pl.onFoot = onFoot;
      return onFoot;
    },
    /** In-/uitstappen en auto's overnemen (src/vehicles.js). */
    attachVehicles({ traffic, parked, grid, police }) {
      pl.vehicles = createVehicleSwap({ car: pl.car, carMesh: pl.carMesh, onFoot: pl.onFoot, traffic, parked, grid, police });
      return pl.vehicles;
    },
    attach(parts) { Object.assign(pl, parts); return pl; },
    /** Toestand tussen de vaste stappen (createPlayerState), start = de auto; na de camera's. */
    attachState(cams) {
      pl.ps = createPlayerState(pl.car, cams);
      return pl.ps;
    },
    /** Begin van het spel: te voet (dev-hervatten, Forum/toren, terugkeerpunt te voet) en/of ?boat=1 meteen aan boord. */
    startPlacement({ startOnFoot, boat }) {
      const { onFoot, boten, ps } = pl;
      if (startOnFoot) { pl.vehicles.interact(); ps.resync(onFoot.actor, { keepAcc: true, snap: 'walk' }); } // dev: te voet verder
      if (boat && !boten.driving) { const st = boten.vessel.step; onFoot.placeOnFoot({ x: st.x, z: st.z, heading: -st.yaw }); boten.embark(onFoot.actor); ps.resync(onFoot.actor, { keepAcc: true, snap: 'walk' }); } // ?boat=1: meteen aan boord
    },
    /** Te voet naar (x, z) op hoogte y (lift, Forum-spawn); heading optioneel. */
    placeWalker(to) {
      const w = pl.onFoot.actor, ps = pl.ps;
      Object.assign(w, { x: to.x, z: to.z, prevX: to.x, prevZ: to.z, speed: 0 });
      if (to.heading !== undefined) Object.assign(w, { heading: to.heading, prevHeading: to.heading });
      ps.footY = pl.walk.floorY(to.x, to.z, to.y) ?? to.y; w.surfY = ps.footY;
      ps.resync(w, { snap: 'walk' });
    },
    /** Te voet neerzetten op (x, z) (Verken 'erheen', dev-teleport op de grote kaart): voethoogte opnieuw zoeken. */
    walkTo(x, z, heading) {
      pl.onFoot.placeOnFoot({ x, z, heading });
      pl.ps.resync({ x, z, heading }, { clearFoot: true, snap: 'walk' });
    },
    /** Forum-/torenspawn toepassen zodra de speler vrij te voet staat (eerste frames). */
    applyForumSpawn() {
      if (pl.forumSpawn && pl.onFoot.active && !pl.onFoot.busy) { pl.placeWalker(pl.forumSpawn); pl.forumSpawn = null; }
    },
    /** Respawn (R, gepakt door de politie): figuur, longboard/paraglider, sprong/tokkelbaan terug; auto op de spawn. */
    respawn() {
      pl.onFoot.respawn(); pl.glijden.reset(); pl.bewegen.reset();
      Object.assign(pl.car, createCar(spawn));
      pl.ps.resync(pl.car, { keepAcc: true });
    },
  };
  return pl;
}
