// GameLoop (stap 6 'main.js opknippen'): de framelus. main.js bouwt alles op en geeft het hier één keer door;
// `frame(now)` is de rAF-callback (via guardedLoop in main.js).
// Volgorde van de aanroepen = de oude framelus in main.js: veel subsystemen trekken Math.random (verkeer, voetgangers,
// levende stad, politie, missies, wereld), dus de volgorde is ook de Math.random-volgorde (A/B-beelden). Niet herordenen.
//
// Eén frame:
//   1. dt, toetsen/overlays (src/gameInput.js), missiestart, wereld-stappen (extra's, lantaarns, borden, meubilair)
//   2. vaste stappen (FIXED_DT): speler, verkeer, politie, omrijden, missies, voetgangers, levende stad, … (fixedSteps)
//   3. verken/navigatie/bewaren/vastzitten, boten, spelerpose (interpolatie), mesh-LOD's
//   4. spelcamera → ov, toren, interactie, HUD/kaart/pijl, missie-aankomst, terras- en stadsgeluid, motor (gameView)
//   5. omgeving, bruggen, panden, treinen, perron, env.lateUpdate, levende stad (cityWorld.update)
//   6. zon, wereld-meshes, schaduwcache, tekenen, opnames, dynres/eco, dev-stand, stats, fps
import { Vector3, Box3 } from 'three';
import { FIXED_DT } from './playerController.js';
import { lastImpact, takeBroken } from './lib/collision.js';
import { dispatchBreak } from './lib/breakable.js';
import { shakeFor } from './lib/softHit.js';
import { takeKnocks } from './lib/knockdown.js';
import { WRONG_WAY } from './lib/wrongWay.js';
import { playEdgeBrake, clampToPlay } from './hoogkerk.js';
import { surfaceY } from './lib/surface.js';
import { saveResume } from './lib/devResume.js';
import { createEco } from './lib/ecoMode.js';
import { t } from './strings.js';

/**
 * @param {object} deps  alles wat de lus raakt, uit main.js. Objecten worden hier vastgehouden: in main.js niet opnieuw
 *   toewijzen (allemaal `const`). `startTime` = performance.now() op het oude moment (eerste dt); `q` = URL-parameters.
 */
export function createGameLoop(deps) {
  const { safe, game, city, cs, ps, player, missions, ui, audio, onFoot, car, ride, extras, props, bordenNdw, furniture,
    haltePaalen, softSets, shadowCache, traffic, police, peds, boys, levend, redLight, wrongWay, pedZone, respawn } = deps;
  const { perf, renderer, keys, input, inspect, carFront, verken, navigatie, bewaren, freecam, glijden, bewegen, menu, bigmap, dragOrbit,
    unstuck, walk, boten, camera, parked, forumInt, render, ov, day, torenFx, interact, hud, monumentSign, arrow, targetMarker, edge,
    carMesh, terrasDiners, geluid, rainExtras, scene, env, brugOpen, pandenStream, trains, trainRate, cityWorld, dyn, devNotes,
    devState, statsEl, helpEl, helpBase, fpsCounter } = deps;
  let last = deps.startTime;
  let tidyAt = 0, shadowRedoAt = -1; // omrijden: statische schaduw opnieuw zodra een omgereden object ligt
  let lodTick = 0, terrasTick = 0, audioOn = false, lastResumeSave = 0, lastStats = 0;
  const terrasDir = new Vector3();
  const eco = createEco(); let ecoPrev = 0; const ecoOn = deps.q?.get('eco') !== '0'; // ?eco=0 = uit

  // dakhoogte van de huidige auto (per model één keer gemeten), voor de missiepijl
  const roofCache = new Map(), roofBox = new Box3();
  const carTop = () => {
    const k = carMesh.kind ?? 'car';
    if (!roofCache.has(k)) {
      const g = carMesh.group, p = g.position.clone(), r = g.rotation.clone();
      g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
      const h = roofBox.setFromObject(g).max.y;
      g.position.copy(p); g.rotation.copy(r); g.updateMatrixWorld(true);
      roofCache.set(k, Number.isFinite(h) && h > 0.5 ? Math.min(h, 4.5) : 1.6);
    }
    return roofCache.get(k);
  };

  // Beschutting (regen onder dak/brug dempen) en eigen rolgeluid (fiets/longboard) voor src/geluid.js
  function geluidVoertuig() {
    const inCar = player.inCar();
    const x = onFoot.active ? onFoot.actor.x : car.x, z = onFoot.active ? onFoot.actor.z : car.z;
    const out = { inCar, sheltered: rainExtras ? rainExtras.sheltered(x, surfaceY(x, z, camera.position.y - 2) + 1, z) : false };
    if (!onFoot.active) return { ...out, x, z };
    const vehicle = ride?.riding ? 'bike' : glijden.riding ? 'board' : null;
    return { ...out, vehicle, vehSpeed: onFoot.actor.speed, airborne: glijden.flying };
  }

  /** Per frame vóór de vaste stap: extra's, lantaarns, verkeersborden, omgereden meubilair (vallen, schaduw, opruimen). */
  function worldStep(dt, now) {
    safe('extras', () => extras.update(game.paused ? 0 : dt, now, game.paused));
    safe('lantaarns', () => props.lamps?.update(game.paused ? 0 : dt));
    safe('verkeersborden', () => bordenNdw.update(game.paused ? 0 : dt));
    safe('meubilair-vallen', () => {
      const d = game.paused ? 0 : dt; furniture.step(d); props.step(d); haltePaalen?.step(d); softSets.step(d);
      if (shadowRedoAt > 0 && (shadowRedoAt -= d) <= 0) { shadowRedoAt = -1; shadowCache?.invalidate('omrijden'); }
      if ((tidyAt -= d) <= 0) { tidyAt = 2; const a = onFoot.actor; for (const f of [furniture, props, haltePaalen, softSets]) f?.tidy?.(a.x, a.z); } // buiten beeld weer rechtop
    });
  }

  /**
   * Vaste stappen (FIXED_DT) zolang `ps.acc` reikt: speler, verkeer, politie, omrijden, missies, voetgangers, levende
   * stad, rosse buurt, spookrijden, voetgangersstraat, drift, rijgrens. Geeft de grootste klap (geluid).
   */
  function fixedSteps(inp) {
    let impact = 0;
    while (!game.paused && ps.acc >= FIXED_DT) {
      const actor = onFoot.actor;
      const hit = player.step(inp, FIXED_DT); // input → beweging + botsing (auto/lopen/fiets/glijden/tokkel/boot/bus)
      safe('verkeer', () => traffic.step(FIXED_DT, actor));
      const caught = safe('politie', () => police.step(FIXED_DT, actor), false);
      if (hit) impact = Math.max(impact, lastImpact());
      for (const b of takeBroken()) { if (!b.shock) { dispatchBreak(b.poly, b.dx, b.dz); shadowRedoAt = 0.8; } else b.poly.onShock?.(b.dx, b.dz); impact = Math.max(impact, b.impact ?? 0); cs.shake = Math.max(cs.shake, shakeFor(b.impact)); } // omrijden (lib/softHit.js): klap + camera-schok
      missions.trackMove(actor, hit);
      const pedHits = safe('voetgangers', () => peds.step(FIXED_DT, onFoot.active ? (ride?.riding ? ride.walker : null) : car), 0) + safe('jongens', () => boys.step(FIXED_DT, onFoot.active ? null : car), 0);
      safe('levende-stad', () => levend.step(FIXED_DT, onFoot.active ? { x: onFoot.actor.x, z: onFoot.actor.z, onFoot: true } : { x: car.x, z: car.z, onFoot: false }));
      safe('rosse-buurt', () => redLight.step(FIXED_DT));
      if (takeKnocks()) audio.hey?.(); // aangereden voetganger/fietser: 'hé!' (lib/knockdown.js)
      missions.pedHits(pedHits);
      if (!caught && !onFoot.active) police.incident((hit?.agent && hit.agent.kind !== 'police' && !missions.prevHit ? 1 : 0) + pedHits);
      if (safe('spookrijden', () => wrongWay.step(FIXED_DT, onFoot.active ? null : car), false)) {
        ui.flash('Je rijdt tegen het verkeer in!', 2000);
        if (police.nearest < WRONG_WAY.copRadius) police.incident(1); // politie in de buurt ziet het
      }
      if (safe('voetgangersstraat', () => pedZone.step(FIXED_DT, onFoot.active ? null : car), false)) {
        ui.flash('Je rijdt door een voetgangersgebied!', 2000);
        police.incident(1); // politie is alert op voetgangersstraten
      }
      if (caught) { missions.addScore(-500); police.busted(); respawn(); }
      missions.endStep(hit, FIXED_DT); // botsing onthouden + driftpunten
      if (!onFoot.active) playEdgeBrake(car, city, FIXED_DT); // zacht afremmen tegen de rijgrens (alleen rijdend); de klem hieronder blijft de harde grens
      clampToPlay(actor, city); // speelgebied-polygoon (binnenstad + Hoendiep + Hoogkerk)
      ps.acc -= FIXED_DT;
    }
    return impact;
  }

  /** Spelcamera staat: ov, toren, interactie, HUD/kaart/pijl, missie-aankomst, terras- en stadsgeluid, motor. */
  function gameView(dt, now, { pose, view, actor, inp0, inp, impact }) {
    safe('ov', () => { ov.update(game.paused ? 0 : dt, inp0, day.hours); if (!freecam.active) ov.applyCamera(ps.acc / FIXED_DT); if (ov.takeChanged()) ps.resync(onFoot.actor); }); // passagier: camera op de zitplaats, halteomroep
    if (torenFx && !freecam.active) safe('toren-uitzicht', () => torenFx.update({ x: pose.x, z: pose.z, y: ps.footY, heading: pose.heading, viewing: interact.viewing }, camera, dt)); // verrekijker na de bekijkcamera
    interact.update(!game.paused && !menu.isOpen && !bigmap.isOpen && !freecam.active && !keys.clOpen());
    if (carFront) {
      camera.position.set(pose.x + Math.sin(pose.heading) * 7, 2.5, pose.z - Math.cos(pose.heading) * 7);
      camera.lookAt(pose.x, 0.8, pose.z);
    }
    hud.update(view);
    { hud.setMode({ mode: player.mode(), fp: !!ride?.wantsFp, mission: !!missions.active, route: !!navigatie?.active }); if (bigmap.waypoint && navigatie && !navigatie.active) bigmap.clearWaypoint(); } // contexttoetsen naast de minimap (lib/controls.js)
    monumentSign.update(view);
    const mission = missions.active;
    bigmap.update(view, mission?.target.point ?? navigatie?.target); freecam.update(dt);
    // te voet: kleinere pijl net boven het hoofd, alleen als het doel > 30 m weg is (dichtbij volstaat HUD/minimap; vanuit de lage camera leek hij anders een zwevende balk vóór etalages)
    const inRing = missions.inRing(actor); // in de gele ring: pijl weg (PR 2)
    const aTarget = mission ? mission.target.point : navigatie?.active ? navigatie.target : null;
    const aFar = !onFoot.active || (aTarget && Math.hypot((Array.isArray(aTarget) ? aTarget[0] : aTarget.x) - pose.x, (Array.isArray(aTarget) ? aTarget[1] : aTarget.z) - pose.z) > 30);
    if (aTarget && aFar && !inRing) arrow.update({ ...pose, y: view.y + (onFoot.active ? 2.0 : carTop() + 0.6) }, aTarget, now / 1000, onFoot.active ? 0.38 : 0.62); // auto: boven het dak, ook op hoge grond
    else arrow.update(pose, null);
    targetMarker.update(mission?.target, now / 1000);
    edge.update(pose, now);
    missions.update(now, actor, inRing); // aangekomen: punten/combo/highscore, anders afstand/tijd/foto
    if (terrasDiners && (++terrasTick & 7) === 0) { // geroezemoes van terrassen (src/terraceSound.js, ~7 Hz bemonsterd)
      const dir = camera.getWorldDirection(terrasDir);
      audio.terrace(camera.position, { x: dir.x, z: dir.z }, terrasDiners, day.hours, () => false, !game.paused);
    }
    if (geluid) safe('geluid', () => geluid.update({ camera, dt, paused: game.paused, onFoot: onFoot.active && !ride.active && !glijden.active && !boten.driving && !ov.riding && !bewegen.zipping, x: onFoot.actor.x, z: onFoot.actor.z, speed: onFoot.actor.speed, gait: onFoot.gait, flying: glijden.flying, rain: scene.userData.rain ?? 0, ...geluidVoertuig() }));
    audio.update(car, { engine: player.inCar() && !game.paused, collision: !onFoot.active && impact > 0, impact, handbrake: !onFoot.active && inp.handbrake, throttle: onFoot.active ? 0 : inp.throttle, siren: game.paused ? 0 : police.siren });
    if (!statsEl && (audio.getState() === 'running') !== audioOn) {
      audioOn = !audioOn;
      helpEl.textContent = audioOn ? `${helpBase} ♪` : helpBase;
    }
  }

  /** Omgeving en levende stad: lucht/dag, bruggen, panden, treinen, perron, straatleven/weer, cityWorld.update. */
  function worldFrame(dt, now) {
    env.update(dt); // lucht + dagcyclus
    safe('bruggen-open', () => {
      brugOpen.update({ hours: day.hours, date: day.date, now, player: onFoot.actor });
      const actor = onFoot.actor, k = boten.driving ? null : brugOpen.kick(actor); // (aan boord onder een open brug door: geen kick) // op het val terwijl het opengaat: netjes vóór de slagboom zetten
      if (k) {
        actor.x = actor.prevX = k.x; actor.z = actor.prevZ = k.z; actor.heading = actor.prevHeading = k.heading;
        if ('speed' in actor) actor.speed = 0;
        if ('lateral' in actor) actor.lateral = 0;
        ps.resync(k);
        ui.flash(t('bridgeOpening'), 1800);
      }
    }); safe('panden', () => pandenStream.update(camera.position)); // gebakken panden laden/weggooien naar afstand (lib/pandenStream.js), ná het plaatsen van de camera
    safe('treinen', () => trains?.update(day.hours * 60)); safe('perron', () => ov.updateRail(day.hours * 60, camera.position, trainRate)); env.lateUpdate(dt, { camera, paused: game.paused, safe });
    cityWorld.update(dt, now); // rosse buurt, roeken, regen, meeuwen, plantsoen, plas, markten, kerst, dronken, dieren, vliegtuig, snackcorner, meubilair, paard, tegels, pollen (src/worldLoader.js; volgorde = Math.random-volgorde)
  }

  /** Zon, wereld-meshes, schaduwcache, tekenen, opnames, dynres/eco, dev-stand, stats, fps. */
  function drawFrame(dt, now, pose) {
    // Schaduwcamera rond de auto: met de cache springt het doel per ~85 m, vooruit in de rijrichting (src/shadowCache.js), anders een 2 m-raster
    const fx = inspect ? inspect.x : pose.x, fz = inspect ? inspect.z : pose.z;
    render.followSun(fx, fz);
    cityWorld.updateMeshes(now, ps.acc / FIXED_DT); // bomen, verkeer-mesh, mensen: na de camera-update (src/worldLoader.js)
    if (shadowCache) safe('schaduwcache', () => shadowCache.update(fx, fz)); // na alle mesh-updates: wijzigingen in de stad nog dit frame in de kaart
    if (render.post?.wantsFocus) { // ?blur=1 / ?aa=taa: de eigen auto/fiets/figuur beweegt mee met de camera en blijft scherp (src/post.js)
      const inCar = player.inCar(), g = carMesh.group.position;
      if (inCar) render.post.setBlurFocus(g.x, g.y + 0.9, g.z, carMesh.kind === 'bus' ? 7 : 3.2);
      else render.post.setBlurFocus(onFoot.actor.x, ps.footY + 1, onFoot.actor.z, 1.6);
    }
    render.drawFrame(dt); // waterspiegeling + tekenen
    render.captures(); // ansichtkaart / kadermodus / foto op volle resolutie
    dyn.tick(now);
    { // eco-stand (src/lib/ecoMode.js): pas als de dynamische resolutie op zijn minimum zit; niet tijdens titelscherm/pauze
      const ms = ecoPrev ? now - ecoPrev : 0; ecoPrev = now;
      const st = menu.settings;
      const q = eco.push(now, ms, { quality: st.quality, enabled: ecoOn && st.eco, busy: game.paused || !!document.getElementById('title') || document.hidden, pixelFloor: dyn.low || dyn.off || dyn.fixed != null || dyn.scale <= 0.6 });
      if (q) { menu.ecoLower(q); ui.flash(t('eco.flash', { q: t(`menu.q.${q}`) }), 6000); }
    }
    devNotes?.afterRender();
    if (import.meta.env.DEV && !inspect && now - lastResumeSave > 1000) { lastResumeSave = now; saveResume(sessionStorage, devState()); }
    if (statsEl && now - lastStats > 1000) {
      lastStats = now;
      statsEl.textContent = `calls ${renderer.info.render.calls} · triangles ${renderer.info.render.triangles}`;
    }
    fpsCounter.update(now);
  }

  /** Eén frame (rAF-callback). */
  function frame(now) {
    perf?.begin();
    renderer.info.reset(); // autoReset staat uit (post): calls/triangles per hele frame
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.1)); // eerste rAF-tijdstempel kan vóór performance.now() liggen
    ps.acc += dt;
    last = now;
    keys.overlays(); // T/J, changelog, help, Esc, kaart, foto, highscores, video, ansicht, verken (src/gameInput.js)
    const { inp0, inp } = keys.actions(dt); // R, U, Forum-spawn, invoer, E, F, vervoer 1–4
    if (!inspect) missions.maybeStart(now, inp, input); // begroeting, eerste missie, N = overslaan (Math.random: doelkeuze)
    worldStep(dt, now); // extra's, lantaarns, borden, omgereden meubilair
    keys.late(now, inp0); // M, bel, Q fietsblik, rondkijken
    const impact = fixedSteps(inp); // vaste stappen: speler, verkeer, politie, omrijden, missies, voetgangers, …
    if (!game.paused && !inspect) safe('verken', () => verken.update(onFoot.actor.x, onFoot.actor.z, now)); // ontdekken (vinkjes)
    if (navigatie && !game.paused && !inspect) safe('navigatie', () => navigatie.update(now));
    if (bewaren && !inspect) safe('bewaren', () => bewaren.update({ now, onFoot: onFoot.active && !freecam.active, flying: glijden.flying, paused: game.paused || menu.isOpen || bigmap.isOpen || verken.isOpen, yaw: onFoot.actor.heading + dragOrbit.yaw }));
    if (!game.paused && !inspect) {
      const ua = onFoot.actor;
      safe('vastzitten', () => unstuck.update(dt, { onFoot: onFoot.active, wantsMove: Math.abs(inp.throttle) > 0.2, x: ua.x, z: ua.z, ok: glijden.flying || bewegen.zipping || (onFoot.active && walk.ok(ua.x, ua.z, ps.footY)) }));
    }
    safe('boten', () => boten.update(game.paused ? 0 : dt, { camera: camera.position, actor: onFoot.actor, onFootActive: onFoot.active, paused: game.paused })); // rondvaart, roeiers, bootje (src/boten.js)
    const actor = onFoot.actor;
    const { pose, view } = player.pose(dt, inp); // interpolatie, autovering, voethoogte, figuur/fiets/glijden/springen (src/playerController.js)
    safe('geparkeerd-lod', () => { if ((lodTick++ & 3) === 0) parked.updateLod(camera.position.x, camera.position.z); }); // verre carrosserie (src/parked.js)
    safe('voetgangers-mesh', () => peds.update(ps.acc / FIXED_DT)); safe('politie-mesh', () => police.update(ps.acc / FIXED_DT, now));
    safe('forum-binnen', () => forumInt?.update({ x: pose.x, z: pose.z, y: ps.footY }, camera));
    if (render.updateCamera(dt, view, pose, ps.footY)) gameView(dt, now, { pose, view, actor, inp0, inp, impact }); // spelcamera (src/renderSystem.js); inspectie (?cam=/?campos=) = vast standpunt
    worldFrame(dt, now);
    drawFrame(dt, now, pose);
    perf?.end();
  }

  return { worldStep, fixedSteps, frame };
}
