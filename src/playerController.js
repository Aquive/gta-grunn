// PlayerController (stap 4 van 'main.js opknippen'): toestand en besturing van de speler (lopen/rennen, in- en
// uitstappen, auto/fiets/longboard/boot-wissels, input → beweging). Plak a: de gedeelde toestand tussen de vaste
// stappen (`prev`, `acc`, `footY`) en één helper `resync` voor alle plekken die de speler verzetten. Plak b: aanmaak
// van auto/figuur/voertuigwissel op hun oude plek in main.js (`attachX`), spawn (src/lib/playerSpawn.js),
// plaatsen te voet, respawn. Plak c: per vaste stap `step(inp, dt)` (input → beweging van auto/figuur/fiets/
// longboard/paraglider/tokkelbaan/boot/bus) en per frame `pose(dt, inp)` (interpolatie, autovering, voethoogte,
// figuur/fiets/glijden/springen bijwerken).
import { createCar, stepCar } from './lib/car.js';
import { wheelFootprint } from './lib/carModels.js';
import { interpolatePose } from './lib/pose.js';
import { resolveCollisions } from './lib/collision.js';
import { footprintPose, surfaceY } from './lib/surface.js';
import { createRideSmoother } from './lib/rideSmooth.js';
import { RO_SUNKEN } from './layers.js';
import { createSwappableCarMesh } from './car-mesh.js';
import { createOnFootSystem } from './player.js';
import { createVehicleSwap } from './vehicles.js';

/** Vaste stap van de simulatie (60 Hz). */
export const FIXED_DT = 1 / 60;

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
  const rideSmooth = createRideSmoother(); // vering van de auto (lib/rideSmooth.js)
  let fr = null; // per-frame-afhankelijkheden (attachFrame)
  const pl = {
    spawn, forumSpawn, walk,
    car: null, carMesh: null, onFoot: null, vehicles: null, boten: null, ride: null, glijden: null, bewegen: null, ov: null, ps: null,
    grid: null, traffic: null, police: null,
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
      pl.grid = grid;
      const onFoot = createOnFootSystem({ car: pl.car, grid, carMesh: pl.carMesh });
      scene.add(onFoot.group); shadowCache?.addDynamic(onFoot.group);
      pl.onFoot = onFoot;
      return onFoot;
    },
    /** In-/uitstappen en auto's overnemen (src/vehicles.js). */
    attachVehicles({ traffic, parked, grid, police }) {
      Object.assign(pl, { traffic, police });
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
    /**
     * Per-frame-afhankelijkheden, vlak vóór de framelus: `ov` (bus als passagier), `interact` (bekijkmodus), `torenFx`
     * (Martinitoren-uitzicht), `safe` (subsysteem-guard), `game` (pauze), `carKind` (wielmaten bij een onbekende mesh).
     */
    attachFrame(deps) { fr = deps; pl.ov = deps.ov; },
    /** Vervoersmodus voor HUD-hints en geluid: bus/boat/glide/board/bike/foot/car. */
    mode() {
      const { ov, boten, glijden, ride, onFoot } = pl;
      return ov.riding ? 'bus' : boten.driving ? 'boat' : glijden.flying ? 'glide' : glijden.riding ? 'board' : ride?.riding ? 'bike' : onFoot.active ? 'foot' : 'car';
    },
    /** Echt in de auto (motorgeluid): niet te voet, niet op fiets/boot/bus/longboard/paraglider/tokkelbaan. */
    inCar() {
      const { onFoot, ride, boten, ov, glijden, bewegen } = pl;
      return !onFoot.active && !ride?.active && !boten.driving && !ov.riding && !glijden.active && !bewegen.zipping;
    },
    /**
     * Eén vaste stap: input → beweging van wat de speler nu bestuurt, met botsingen. `prev` = pose vóór de stap.
     * Geeft de botsing terug (of undefined). Verkeer, politie, score enz. blijven in de framelus.
     */
    step(inp, dt) {
      const { onFoot, ov, boten, bewegen, ride, glijden, car, grid, traffic, police, ps } = pl;
      const actor = onFoot.actor;
      ps.resync(actor, { keepAcc: true, snap: 'none' });
      let hit;
      if (ov.riding) ov.follow(actor); // passagier: zit op zijn stoel en rijdt mee (geen looptoestand)
      else if (onFoot.active && boten.driving) {
        boten.step(inp, dt, actor); // aan boord: het bootje bepaalt de plek van de speler
      } else if (onFoot.active) {
        hit = bewegen.zipping && !onFoot.busy
          ? bewegen.zip.step(dt, onFoot.walker)
          : ride?.active ? ride.step(inp, dt, traffic.nearbyRects(actor))
          : glijden.active && !onFoot.busy
          ? glijden.step(inp, dt, onFoot.walker, () => resolveCollisions(onFoot.walker, grid, traffic.nearbyRects(actor), police.nearbyRects(actor)))
          : onFoot.step(inp, dt, traffic.nearbyRects(actor), police.nearbyRects(actor));
      } else {
        stepCar(car, inp, dt, car.tuning);
        hit = resolveCollisions(car, grid, traffic.nearbyRects(car), police.nearbyRects(car));
      }
      return hit;
    },
    /**
     * Per frame na de vaste stappen: pose tussen `prev` en de actor (alpha = acc / FIXED_DT), automesh met vering,
     * voethoogte (`ps.footY`: paraglider, tokkelbaan, Forum/toren-vloer, boot, anders surfaceY), figuur, fiets,
     * glijden en springen; daarna de hoogteband voor botsvlakken (`surfY`). Geeft `{ pose, view, carFoot }`;
     * `view` = pose + snelheid + hoogte voor camera en HUD.
     */
    pose(dt, inp) {
      const { onFoot, car, carMesh, boten, glijden, bewegen, ride, ps } = pl;
      const { safe, game, interact, torenFx, carKind } = fr;
      const actor = onFoot.actor;
      const pose = interpolatePose(ps.prev, actor, ps.acc / FIXED_DT);
      const carPose = onFoot.active ? car : pose;
      const wfp = wheelFootprint(carMesh.kind ?? carKind); // banden per carrosserie (WHEEL_SPEC)
      const foot = footprintPose(carPose.x, carPose.z, carPose.heading, wfp.hl, wfp.hw);
      const carFoot = rideSmooth(carPose.x, carPose.z, foot.y, foot.pitch, dt, foot.roll); // vering: zacht de stoep op/af (lib/rideSmooth.js)
      carMesh.group.position.set(carPose.x, carFoot.y, carPose.z);
      carMesh.group.rotation.set(carFoot.pitch, -carPose.heading, carFoot.roll, 'YXZ'); // oprit: kantelt mee; half op de stoep: rolt
      carMesh.update(car, onFoot.active ? 0 : dt);
      if (onFoot.active && glijden.flying) ps.footY = glijden.y; // in de lucht: hoogte van de vleugel
      else if (onFoot.active && bewegen.zipping) ps.footY = pose.footY = bewegen.zip.footY; // tokkelbaan: klimmen/hangen aan de kabel
      else if (onFoot.active) { // voethoogte vóór de figuur: in het Forum de vloer/roltrap/het dak (lib/forumBinnen.js), anders surfaceY
        const fy = pl.walk.footY(pose.x, pose.z, ps.footY, dt);
        if (fy !== null) pose.footY = fy;
        ps.footY = fy ?? (boten.driving ? boten.footY : null) ?? surfaceY(pose.x, pose.z, ps.footY ?? undefined); // yHint: onder een dek blijven; aan boord het dek van het bootje
        if (boten.driving && boten.footY != null) pose.footY = boten.footY;
      } else ps.footY = null;
      if (onFoot.active) glijden.beforeCharacter(onFoot.walker);
      onFoot.setRenderOrder(onFoot.active && boten.driving ? RO_SUNKEN : 0); // aan boord ligt de figuur onder de grond-uitsparing (world.js): mee in de verdiepte pass, anders zie je alleen het hoofd boven het water
      onFoot.update(pose, dt);
      safe('fiets', () => ride?.update(pose, dt, ps.acc / FIXED_DT)); // alpha: stuur/helling/crank tussen de vaste stappen
      if (onFoot.active) safe('glijden', () => glijden.afterCharacter(onFoot.group, onFoot.walker, pose, dt, ps.acc / FIXED_DT));
      if (onFoot.active) safe('bewegen', () => { bewegen.update(game.paused ? 0 : dt, { handbrake: inp.handbrake, allowed: !game.paused && !onFoot.busy && !interact.viewing && !glijden.flying && !boten.driving && !torenFx?.busy, ground: ps.footY ?? 0 }); bewegen.afterCharacter(onFoot.group, dt); }); // springen (Spatie) + tokkelbaanhouding
      if (!onFoot.active) ps.footY = carFoot.y;
      car.surfY = carFoot.y; if (onFoot.active) onFoot.actor.surfY = ps.footY; // hoogteband van botsvlakken (spoorviaducten, lib/collision.js inBand)
      const view = { ...pose, speed: actor.speed, y: ps.footY }; // y: camera volgt de oprit
      return { pose, view, carFoot };
    },
  };
  return pl;
}
