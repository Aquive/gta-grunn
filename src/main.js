import * as THREE from 'three';
import { buildSigns } from './signs.js';
import { buildWorld, loadBuildings } from './world.js';
import { validateBuildings } from './lib/bag.js';
import { buildLandmarks, landmarkCentre } from './landmarks.js';
import { buildFacadeDetails } from './facades.js';
import { buildStreetStyles } from './streetstyles.js';
import { buildCanals } from './canals.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createCarMesh } from './car-mesh.js';
import { createSky } from './sky.js';
import { createDayCycle } from './daycycle.js';
import { getLitMaterials } from './materials.js';
import { createChaseCamera } from './camera.js';
import { createChangelog } from './changelog.js';
import { createBigMap } from './bigmap.js';
import { createFreeCam } from './freecam.js';
import { createMenu } from './menu.js';
import { createHud } from './hud.js';
import { wallDistance, pickTarget, createMission, isArrived, scoreFor, distanceTo, kindFor, pickLandmarkTarget, missionText, photoProgress, LANDMARK_NAMES } from './lib/missions.js';
import { comboMultiplier, driftPoints, loadHighscores, saveHighscore } from './score.js';
import { createArrow } from './arrow.js';
import { createMissionUi } from './missions-ui.js';
import { createCar, stepCar, tuningFor } from './lib/car.js';
import { interpolatePose } from './lib/pose.js';
import { buildProps } from './props.js';
import { buildMarket } from './market.js';
import { createGrid, findCollision, findDynamicCollision, resolveCollision } from './lib/collision.js';
import { buildRoadGraph } from './lib/roadGraph.js';
import { createTraffic } from './lib/traffic.js';
import { createTrafficMeshes } from './traffic.js';
import { createRace } from './race.js';
import { createTouch } from './touch.js';
import { debounce, shareQuery } from './lib/debounce.js';
import { CAR_KINDS } from './car-mesh.js';

const FIXED_DT = 1 / 60;

function showError(msg) {
  const el = document.getElementById('error');
  el.style.display = 'grid';
  el.textContent = msg;
}

async function loadCity() {
  const res = await fetch('./city.json');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function main() {
  const cityP = loadCity(), bldP = loadBuildings('./buildings.bin');
  bldP.catch(() => {}); // fout wordt hieronder gemeld; voorkomt unhandled rejection als city.json eerst faalt
  let city, positions;
  try { city = await cityP; }
  catch (e) { showError(`Kaart kon niet laden (${e.message}). Draai: npm run build:city`); return; }
  try { positions = await bldP; validateBuildings(city, positions.length); }
  catch (e) { showError(`Gebouwen konden niet laden (${e.message}). Draai: npm run build:city`); return; }

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  document.getElementById('app').appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b8c6d4');
  scene.fog = new THREE.Fog('#b8c6d4', 350, 1100);
  const hemi = new THREE.HemisphereLight('#dfe8f2', '#8a7f72', 2.6), ambient = new THREE.AmbientLight('#ffffff', 0.5);
  scene.add(hemi, ambient);
  const sun = new THREE.DirectionalLight('#fff1dc', 2.4);
  sun.position.set(-180, 220, 140); // laag in het zuidwesten: zijlicht op gevels
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -250;
  sun.shadow.camera.right = sun.shadow.camera.top = 250;
  sun.shadow.camera.far = 1200;
  scene.add(sun, sun.target);
  const SUN_OFFSET = sun.userData.offset = sun.position.clone(); // daycycle past dit aan
  const SNAP = 2;

  const { group: world, collisionPolygons } = buildWorld(city, positions);
  scene.add(world);
  scene.add(buildLandmarks(city));
  const props = buildProps(city);
  scene.add(props.group);
  collisionPolygons.push(...props.collisionPolygons);
  scene.add(buildSigns(city));
  const market = buildMarket(city); scene.add(market.group); collisionPolygons.push(...market.collisionPolygons);
  scene.add(buildFacadeDetails(city, positions));
  scene.add(buildStreetStyles(city));
  const canals = buildCanals(city); scene.add(canals.group); collisionPolygons.push(...canals.collisionPolygons);
  const arrow = createArrow(); scene.add(arrow.mesh);
  const traffic = createTraffic(buildRoadGraph(city.roads), { buses: city.busRoutes ?? [], stops: (city.props ?? []).filter((p) => p.kind === 'busstop'), center: null }), trafficMeshes = createTrafficMeshes(traffic, createCarMesh); scene.add(trafficMeshes.group);
  const grid = createGrid(collisionPolygons, 50);

  const q = new URLSearchParams(location.search);
  const spawn = q.has('x') && q.has('z') && Number.isFinite(Number(q.get('x'))) && Number.isFinite(Number(q.get('z')))
    ? { x: Number(q.get('x')), z: Number(q.get('z')), heading: Number(q.get('h')) || 0 }
    : city.spawn;
  const CAR_KEY = 'gta-grun.car';
  let carKind = q.get('car');
  if (!CAR_KINDS.includes(carKind)) { try { carKind = localStorage.getItem(CAR_KEY); } catch { carKind = null; } }
  if (!CAR_KINDS.includes(carKind)) carKind = 'hatchback';
  const tuning = tuningFor(carKind);
  const car = createCar(spawn);
  car.tuning = tuning;
  const carMesh = createCarMesh(carKind);
  scene.add(carMesh.group);
  const sky = createSky(scene, renderer); const day = createDayCycle(scene, { hemi, ambient, sun, carMesh }, getLitMaterials());
  if (props.lampMaterial) day.registerEmissive(props.lampMaterial, 1.4); // lantaarns branden 's nachts

  // Inspectiecamera: ?cam=<landmark-id> of ?cam=x,z; vast, auto en HUD verborgen.
  let inspect = null;
  const carFront = q.get('cam') === 'car'; // ?cam=car: camera 7 m voor de auto, auto en HUD zichtbaar
  if (q.has('cam') && !carFront) {
    const v = q.get('cam');
    const m = v.split(',').map(Number);
    const c = m.length === 2 && v.split(',').every((t) => t.trim() !== '') && m.every(Number.isFinite) ? { x: m[0], z: m[1] } : landmarkCentre(city, v);
    if (c) inspect = c;
    else console.warn(`?cam=${v}: onbekend landmark`);
  }
  if (inspect) {
    carMesh.group.visible = false;
    document.getElementById('hud').style.display = 'none';
  }

  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 1.0, 1500);
  const chase = createChaseCamera(camera, carKind === 'bus' ? { back: 20, up: 9, lookUp: 2.5 } : carKind === 'bestelbus' ? { back: 12, up: 6 } : {});
  const input = createInput();
  createTouch(input);
  const hud = createHud(city);
  hud.setTraffic(traffic.agents.filter((a) => a.kind === 'bus'));
  const audio = createAudio({ tower: landmarkCentre(city, 'martinitoren') });
  const helpEl = document.getElementById('help');
  const helpBase = helpEl.textContent;
  let audioOn = false;
  if (inspect || carFront) document.getElementById('title')?.remove();
  if (!inspect) {
    const go = () => {
      document.getElementById('title')?.remove();
      audio.start();
      if (audio.getState() === 'running') { removeEventListener('keydown', go); removeEventListener('pointerdown', go); }
    };
    addEventListener('keydown', go);
    addEventListener('pointerdown', go);
  }
  const game = { paused: false };
  const clOpen = () => document.getElementById('changelog')?.hidden === false;
  let escHadChangelog = false;
  addEventListener('keydown', (e) => { if (e.code === 'Escape') escHadChangelog = clOpen(); }); // vóór changelog's eigen Esc-handler
  const changelog = createChangelog(game);
  const setQuality = (qv) => {
    const low = qv === 'laag';
    renderer.shadowMap.enabled = !low;
    renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    sun.castShadow = !low;
        scene.traverse((o) => { if (o.isLineSegments) o.visible = !low; if (o.material) o.material.needsUpdate = true; });
  };

  let respawnCar = () => {};
  const bigmap = createBigMap(city, game);
  const freecam = createFreeCam(camera, renderer.domElement, game);
  const race = createRace(city, scene);
  const cycleCar = () => {
    const next = CAR_KINDS[(CAR_KINDS.indexOf(carKind) + 1) % CAR_KINDS.length];
    try { localStorage.setItem(CAR_KEY, next); } catch { /* geen storage */ }
    const u = new URL(location.href); u.searchParams.delete('car'); // auto wisselt via herladen, positie blijft in ?x=&z=&h=
    location.replace(u);
  };
  const menu = createMenu(game, { audio, setQuality, respawn: () => respawnCar(), startRace: () => race.start(car, performance.now()), carKind, cycleCar });
  // Deelbare link: ?x=&z=&h= tijdens het rijden, gedebounced 1 s, alleen als de auto bewoog
  let shared = { x: car.x, z: car.z };
  const linkUrl = () => {
    const u = new URL(location.href);
    const [, x, z, h] = shareQuery(car).match(/x=(\S+?)&z=(\S+?)&h=(\S+)/);
    u.searchParams.set('x', x); u.searchParams.set('z', z); u.searchParams.set('h', h);
    return u;
  };
  const writeLink = debounce(() => {
    shared = { x: car.x, z: car.z };
    history.replaceState(null, '', linkUrl());
  }, 1000);
  const toast = document.createElement('div');
  toast.style.cssText = 'position:fixed;top:30%;left:50%;transform:translateX(-50%);padding:8px 18px;background:#000b;color:#fff;font:700 20px system-ui;border-radius:6px;display:none;z-index:30';
  document.body.append(toast);
  let toastT = 0;
  const b = city.bounds;

  // Missies: 'rij naar straat X'. Gepauzeerd in inspectiemodus.
  const ui = createMissionUi();
  const SCORE_KEY = 'gta-grun-score';
  let score = 0;
  try { score = Number(localStorage.getItem(SCORE_KEY)) || 0; } catch { /* geen storage */ }
  ui.setScore(score);
  let mission = null, pathLen = 0, prevHit = false, nextMissionAt = null, started = false;
  const landmarkList = [...new Set(city.buildings.map((bd) => bd.landmark).filter(Boolean))]
    .map((id) => ({ id, c: landmarkCentre(city, id) })).filter((l) => l.c && LANDMARK_NAMES[l.id])
    .map((l) => ({
      id: l.id, name: LANDMARK_NAMES[l.id], x: l.c.x, z: l.c.z,
      wallDist: Math.min(Infinity, ...city.buildings.filter((bd) => bd.landmark === l.id).map((bd) => wallDistance(bd.footprint, [l.c.x, l.c.z]))),
    }));
  let missionIndex = 0, streak = 0, driftAcc = 0;
  const today = () => new Date().toISOString().slice(0, 10);
  function addScore(n) {
    score += n;
    try { localStorage.setItem(SCORE_KEY, String(score)); } catch { /* geen storage */ }
    ui.setScore(score);
  }
  function startMission(now) {
    const kind = kindFor(missionIndex++);
    let t = kind === 'street' ? null : pickLandmarkTarget(landmarkList, car, kind);
    const mk = t ? kind : 'street';
    if (!t) t = pickTarget(city.roads, car);
    if (!t) t = pickTarget(city.roads, car, Math.random, { maxDist: 1200 });
    if (!t) { mission = null; ui.hide(); hud.setTarget(null); nextMissionAt = now + 5000; return; }
    mission = createMission(t, now, { x: car.x, z: car.z }, mk);
    pathLen = 0; prevHit = false; nextMissionAt = null;
    hud.setTarget(t.point);
    ui.show(missionText(mk, t.name)); ui.setPhoto(0);
  }

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  chase.snap();
  const statsEl = q.get('stats') === '1' ? document.getElementById('help') : null; // dev-only
  let lastStats = 0;
  let last = performance.now(), acc = 0;
  let prev = { x: car.x, z: car.z, heading: car.heading };
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    acc += dt;
    last = now;
    if (input.consumeDayCycle()) day.toggle();
    if (input.consumeChangelog() && !bigmap.isOpen && !menu.isOpen && !freecam.active) changelog.toggle();
    // Esc sluit alleen het bovenste overlay (changelog sluit zichzelf in changelog.js)
    const esc = input.consumeMenu();
    if (esc && !escHadChangelog) { if (bigmap.isOpen) bigmap.close(); else if (freecam.active) freecam.stop(); else menu.toggle(); }
    if (input.consumeMap() && !menu.isOpen && !freecam.active && !clOpen()) bigmap.toggle();
    if (input.consumePhoto() && !menu.isOpen && !bigmap.isOpen && !clOpen() && !inspect) freecam.toggle();
    if (input.consumeHighscores()) ui.toggleHighscores(loadHighscores(localStorage));
    if (game.paused) acc = 0;
    respawnCar = () => {
      Object.assign(car, createCar(spawn));
      prev = { x: car.x, z: car.z, heading: car.heading };
      chase.snap();
    };
    if (input.consumeRespawn() && !game.paused) respawnCar();
    const inp = input.read();
    if (!inspect) {
      if (!started && (inp.throttle || inp.steer)) { started = true; nextMissionAt = now + 3000; }
      if (input.consumeSkip() && started) startMission(now);
      else if (nextMissionAt != null && now >= nextMissionAt) startMission(now);
    }
    if (input.consumeRace() && !game.paused && !inspect) { if (race.active) race.stop(); else race.start(car, now); }
    if (input.consumeShare()) {
      navigator.clipboard?.writeText(linkUrl().toString()).catch(() => {});
      toast.textContent = 'Link gekopieerd'; toast.style.display = 'block';
      clearTimeout(toastT); toastT = setTimeout(() => { toast.style.display = 'none'; }, 2000);
    }
    if (input.consumeMute()) menu.setMuted(audio.toggleMute());
    let impact = 0;
    while (!game.paused && acc >= FIXED_DT) {
      prev = { x: car.x, z: car.z, heading: car.heading };
      stepCar(car, inp, FIXED_DT, tuning);
      traffic.step(FIXED_DT, car);
      const hit = findCollision(grid, car) || findDynamicCollision(car, traffic.nearbyRects(car));
      if (hit) { const before = car.speed; resolveCollision(car, hit); impact = Math.max(impact, Math.abs(before - car.speed)); }
      if (mission) {
        pathLen += Math.hypot(car.x - car.prevX, car.z - car.prevZ);
        if (hit && !prevHit) { mission.collisions++; streak = 0; }
      }
      prevHit = !!hit;
      const dp = driftPoints(Math.atan2(Math.abs(car.lateral), Math.max(Math.abs(car.speed), 0.1)), Math.abs(car.speed), FIXED_DT);
      if (dp > 0) driftAcc += dp;
      else if (driftAcc > 0) { const n = Math.round(driftAcc); driftAcc = 0; if (n > 0) { addScore(n); ui.flashDrift(`+${n} drift`); } }
      car.x = Math.min(b.maxX, Math.max(b.minX, car.x));
      car.z = Math.min(b.maxZ, Math.max(b.minZ, car.z));
      acc -= FIXED_DT;
    }
    const pose = interpolatePose(prev, car, acc / FIXED_DT);
    carMesh.group.position.set(pose.x, 0, pose.z);
    carMesh.group.rotation.y = -pose.heading;
    carMesh.update(car, dt);
    trafficMeshes.update(acc / FIXED_DT);
    const view = { ...pose, speed: car.speed };
    if (inspect) {
      // 110 m vanuit het zuidwesten (west = -x, zuid = +z), 60 m hoog, kijkend naar 20 m boven het centroid
      // optioneel &from=n|ne|e|se|s|sw|w|nw (standaard sw) voor als het zuidwesten door een ander gebouw geblokkeerd is
      const dirs = { n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0], nw: [-1, -1] };
      const fromKey = q.get('from');
      const [dx, dz] = Object.hasOwn(dirs, fromKey) ? dirs[fromKey] : dirs.sw;
      // optioneel &d=<afstand m>&y=<hoogte m> voor close-ups (standaard 110 / 60, kijkdoel 20 m hoog, bij lage y op y/2)
      const dist = Number(q.get('d')) > 0 ? Number(q.get('d')) : 110;
      const camY = Number(q.get('y')) > 0 ? Number(q.get('y')) : 60;
      const d = dist / Math.hypot(dx, dz);
      camera.position.set(inspect.x + dx * d, camY, inspect.z + dz * d);
      camera.lookAt(inspect.x, Math.min(20, camY / 2), inspect.z);
    } else {
      if (!freecam.active) chase.update(view, dt);
      if (carFront) {
        camera.position.set(pose.x + Math.sin(pose.heading) * 7, 2.5, pose.z - Math.cos(pose.heading) * 7);
        camera.lookAt(pose.x, 0.8, pose.z);
      }
      hud.update(view);
      race.update(car, now);
      if (Math.hypot(car.x - shared.x, car.z - shared.z) > 0.5) writeLink();
      bigmap.update(view, mission?.target.point); freecam.update(dt);
      arrow.update(pose, mission ? mission.target.point : null, now / 1000);
      if (mission) {
        if (isArrived(mission, { street: hud.currentStreet, x: car.x, z: car.z, speed: car.speed }, now)) {
          const r = scoreFor(mission, now, pathLen);
          if (mission.collisions === 0) streak++; else streak = 0;
          const mult = comboMultiplier(streak);
          const pts = Math.round(r.points * mult);
          addScore(pts);
          saveHighscore(localStorage, { score: pts, date: today() });
          ui.flash(`+ ${pts} PUNTEN · gem. ${r.avgKmh} km/u${mult > 1 ? ` · combo x${mult}` : ''}`);
          mission = null; ui.hide(); ui.setPhoto(0); hud.setTarget(null);
          nextMissionAt = now + 2500;
        } else { ui.update(distanceTo(mission, car), (now - mission.startedAt) / 1000); ui.setPhoto(photoProgress(mission, now)); }
      }
      audio.update(car, { collision: impact > 0, impact, handbrake: inp.handbrake, throttle: inp.throttle });
      if (!statsEl && (audio.getState() === 'running') !== audioOn) {
        audioOn = !audioOn;
        helpEl.textContent = audioOn ? `${helpBase} ♪` : helpBase;
      }
    }
    sky.update(dt); day.update(dt);
    // Schaduwcamera op een 2 m-raster rond de auto: randen kruipen niet
    const fx = inspect ? inspect.x : pose.x, fz = inspect ? inspect.z : pose.z;
    const sx = Math.round(fx / SNAP) * SNAP, sz = Math.round(fz / SNAP) * SNAP;
    sun.target.position.set(sx, 0, sz);
    sun.position.set(sx + SUN_OFFSET.x, SUN_OFFSET.y, sz + SUN_OFFSET.z);
    sun.target.updateMatrixWorld();
    renderer.render(scene, camera);
    if (freecam.consumeShot()) {
      const nm = `gta-grunn-${Math.round(camera.position.x)}-${Math.round(camera.position.z)}.png`;
      renderer.domElement.toBlob((bl) => { if (!bl) return; const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = nm; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
    }
    if (statsEl && now - lastStats > 1000) {
      lastStats = now;
      statsEl.textContent = `calls ${renderer.info.render.calls} · triangles ${renderer.info.render.triangles}`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main();
