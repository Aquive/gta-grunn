// Openbaar vervoer: meerijden als passagier in de stadsbus (E bij een stilstaande bus; halteomroep met de echte GTFS-haltenamen,
// DRIS-balk, A/D kijkt rond, E bij een halte stapt uit) en reizigers op het perron bij de treinen van het Hoofdstation.
// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/busAnnouncement.ts, busTrip.ts, busCabin.ts, audio.ts (busChime),
// railPassengers.ts en stationPassengers.ts, aangepast voor GTA Grunn (logica: lib/ovRide.js en lib/railPassengers.js, zie de koppen daar).
// Geen eigen draw calls: de balk is DOM, de omroep is WebAudio (audio.context()) + spraaksynthese (nl-NL), de perronreizigers
// delen de people-meshes. `?ov=0` zet alles uit (oude gedrag: bus is alleen verkeer).
import { getPeople } from './people.js';
import { t } from './strings.js';
import { surfaceY } from './lib/surface.js';
import { callText, stopRows, stopNames, busCall, canBoard, exitSpot, cabinEye, stepLook, isNight } from './lib/ovRide.js';
import { platformDoors, platformFigures, MAX_FIGURES, NEAR_RANGE } from './lib/railPassengers.js';
import { activeTrains, trainHead, carPoses } from './lib/trainRun.js';
import { pointInPolygon } from './lib/polygon.js';

const CSS = `
#ov-dris { position: fixed; left: 50%; top: 22px; transform: translateX(-50%); z-index: 4; display: none; width: min(540px, 86vw); box-sizing: border-box;
  background: #0a151d; color: #fff; border: 3px solid #1d2c37; border-radius: 6px; padding: 8px 14px 10px; font: 700 15px/1.2 "Helvetica Neue", Arial, sans-serif;
  box-shadow: 0 3px 14px #000b; pointer-events: none; }
#ov-dris .ov-top { display: flex; align-items: center; gap: 10px; }
#ov-dris .ov-line { background: #ffd02e; color: #0a151d; font-weight: 800; font-size: 22px; padding: 2px 10px; border-radius: 3px; min-width: 28px; text-align: center; }
#ov-dris .ov-dest { font-size: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#ov-dris .ov-night { margin-left: auto; color: #ffd02e; font-size: 12px; letter-spacing: .08em; }
#ov-dris .ov-label { color: #ffd02e; font-size: 13px; letter-spacing: .06em; margin-top: 7px; }
#ov-dris .ov-name { font-size: 32px; line-height: 1.05; margin-top: 2px; min-height: 34px; }
#ov-dris .ov-hint { color: #9fb3c2; font-size: 12px; margin-top: 6px; font-weight: 600; }
`;

export function createOv({ scene, camera, traffic, gtfs, trains, city, audio, onFoot, flash, open, search = location.search }) {
  const q = new URLSearchParams(search);
  const enabled = q.get('ov') !== '0';
  const names = new Map();   // route-index → haltenamen
  const nameOf = (a) => { let n = names.get(a.route); if (!n) { n = stopNames(traffic.routes[a.route], gtfs?.stops ?? []); names.set(a.route, n); } return n; };

  // ---- DRIS-balk (DOM) ----
  let bar = null, els = null;
  if (enabled && typeof document !== 'undefined') {
    const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
    bar = document.createElement('div'); bar.id = 'ov-dris';
    bar.innerHTML = '<div class="ov-top"><span class="ov-line"></span><span class="ov-dest"></span><span class="ov-night"></span></div><div class="ov-label"></div><div class="ov-name"></div><div class="ov-hint"></div>';
    document.body.append(bar);
    els = { line: bar.querySelector('.ov-line'), dest: bar.querySelector('.ov-dest'), night: bar.querySelector('.ov-night'), label: bar.querySelector('.ov-label'), name: bar.querySelector('.ov-name'), hint: bar.querySelector('.ov-hint') };
  }
  const measureCtx = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  const measure = (s) => { if (!measureCtx) return s.length * 20; measureCtx.font = 'bold 64px Arial'; return measureCtx.measureText(s).width; };

  // ---- omroep: tweetonige gong (busChime uit leuven.site web/src/game/audio.ts, MIT: 698,46 Hz en 932,33 Hz, 0,18 s later) en de stem ----
  function chime() {
    const c = audio?.context?.();
    if (!c || c.ctx.state !== 'running') return;
    const { ctx, master } = c;
    for (const [hz, delay] of [[698.46, 0], [932.33, 0.18]]) {
      const note = ctx.createOscillator(), envelope = ctx.createGain(), t0 = ctx.currentTime + delay;
      note.frequency.value = hz;
      envelope.gain.setValueAtTime(0, t0);
      envelope.gain.linearRampToValueAtTime(0.055, t0 + 0.008);
      envelope.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.54);
      note.connect(envelope).connect(master);
      note.onended = () => { note.disconnect(); envelope.disconnect(); };
      note.start(t0); note.stop(t0 + 0.56);
    }
  }
  function speak(text) {
    chime();
    try {
      if (typeof speechSynthesis === 'undefined' || !text) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'nl-NL'; u.rate = 0.95; u.volume = 0.8;
      const v = speechSynthesis.getVoices().find((x) => x.lang?.startsWith('nl'));
      if (v) u.voice = v;
      setTimeout(() => speechSynthesis.speak(u), 450); // na de gong
    } catch { /* geen spraak beschikbaar: alleen de gong en de balk */ }
  }

  // ---- meerijden ----
  let bus = null, look = { yaw: 0, pitch: 0 }, clock = 0, shown = '', changed = false, sawBus = null, hoursNow = 12;
  const near0 = camera.near;

  function nearestBus(actor) {
    let best = null, bd = Infinity;
    for (const a of traffic.agents) {
      if (a.kind !== 'bus' || a.removed) continue;
      if (Math.abs(a.x - actor.x) > 14 || Math.abs(a.z - actor.z) > 14) continue;
      if (!canBoard(a, actor.x, actor.z)) continue;
      const d = Math.hypot(a.x - actor.x, a.z - actor.z);
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  function board(a) {
    bus = a; look = { yaw: 0, pitch: 0 }; shown = ''; changed = true;
    onFoot.actor.passenger = true; // traffic.step: geen aanrijding met de bus waarin je zit
    if (a.dwell < 3) { a.dwellTotal += 3 - a.dwell; a.dwell = 3; } // de deuren sluiten niet midden in het instappen
    onFoot.group.visible = false;
    camera.near = 0.12; camera.updateProjectionMatrix();
    if (bar) bar.style.display = 'block';
    const r = traffic.routes[a.route], line = r?.label?.ref ?? r?.ref ?? '';
    flash?.(t('ov.boarded', { line, dest: r?.label?.dest ?? '' }), 2400);
  }
  function leave(a, msg, place = true) {
    const spot = place && a && exitSpot(a, open);
    bus = null; changed = true; shown = '';
    delete onFoot.walker.passenger; delete onFoot.actor.passenger;
    camera.near = near0; camera.updateProjectionMatrix();
    if (bar) bar.style.display = 'none';
    try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch { /* geen spraak */ }
    onFoot.group.visible = onFoot.active;
    if (spot && onFoot.active) { Object.assign(onFoot.actor, { x: spot.x, z: spot.z, prevX: spot.x, prevZ: spot.z, heading: spot.heading, prevHeading: spot.heading, speed: 0 }); }
    if (msg) flash?.(msg, 2000);
  }

  /** E-prompt (te voet): bus met open deuren in de buurt, of tijdens het rijden uitstappen bij een halte. */
  function hint(actor) {
    if (!enabled) return null;
    if (bus) return bus.dwell > 0 ? t('ov.alight') : null;
    const a = nearestBus(actor);
    if (!a) return null;
    const r = traffic.routes[a.route];
    return t('ov.board', { line: r?.label?.ref ?? r?.ref ?? '', dest: r?.label?.dest ?? '' });
  }
  /** E ingedrukt: true als dit het afhandelt. */
  function tryUse(actor) {
    if (!enabled) return false;
    if (bus) {
      if (bus.dwell > 0) leave(bus, t('ov.left'));
      else flash?.(t('ov.wait'), 1500);
      return true;
    }
    const a = nearestBus(actor);
    if (!a) return false;
    board(a);
    return true;
  }
  /** Vaste stap (FIXED_DT): speler zit op zijn stoel; volgt de bus. */
  function follow(actor) {
    if (!bus) return;
    // ver van de bus = de speler is weggeteleporteerd (kaart, Verken, U): op die plek laten, niet terug naar de busdeur
    const away = Math.hypot(bus.x - actor.x, bus.z - actor.z) > 40;
    if (!onFoot.active || bus.removed || away) { leave(bus, null, !away); return; }
    Object.assign(actor, { x: bus.x, z: bus.z, prevX: bus.prevX, prevZ: bus.prevZ, heading: bus.heading, prevHeading: bus.prevHeading, speed: bus.speed });
  }
  const call = () => {
    const r = traffic.routes[bus.route], n = nameOf(bus);
    return { r, text: callText(busCall(bus, n)) };
  };
  /** Per frame: omroep en balk bijwerken, eindhalte → uitstappen. */
  function update(dt, inp, hours) {
    if (!bus) return;
    hoursNow = hours ?? hoursNow;
    clock += dt;
    look = stepLook(look, inp ?? {}, dt);
    const { r, text } = call();
    const end = bus.nextStop < 0 && bus.dwell <= 0 && bus.speed < 0.2;
    if (end || (bus.nextStop < 0 && bus.t >= r.length - 1)) { leave(bus, t('ov.terminus')); return; }
    const key = `${text.label}|${text.name}`;
    if (key !== shown) {
      shown = key;
      speak(text.spoken);
      if (els) {
        els.line.textContent = r?.label?.ref ?? r?.ref ?? '';
        els.dest.textContent = r?.label?.dest ?? '';
        els.night.textContent = isNight(hoursNow) ? 'NACHTBUS' : '';
        els.label.textContent = text.label;
        const { rows, size } = stopRows(text.name, measure);
        els.name.innerHTML = '';
        els.name.style.fontSize = `${Math.round(size / 2)}px`;
        rows.forEach((row, i) => { if (i) els.name.append(document.createElement('br')); els.name.append(document.createTextNode(row)); });
      }
    }
    if (els) els.hint.textContent = bus.dwell > 0 ? t('ov.hint.stop') : t('ov.hint.drive');
  }
  /** Na de volgcamera: camera op de zitplaats. alpha = interpolatie van de simulatiestap. */
  function applyCamera(alpha) {
    if (!bus) return;
    const x = bus.prevX + (bus.x - bus.prevX) * alpha, z = bus.prevZ + (bus.z - bus.prevZ) * alpha;
    let dh = bus.heading - bus.prevHeading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    const h = bus.prevHeading + dh * alpha;
    const eye = cabinEye({ x, z, heading: h, speed: bus.speed }, look, clock);
    camera.position.set(eye.x, surfaceY(x, z) + eye.y, eye.z);
    camera.rotation.set(eye.pitch, -eye.yaw, 0, 'YXZ');
  }

  // ---- reizigers op het perron ----
  const pool = Array.from({ length: MAX_FIGURES }, (_, i) => ({ id: 9100 + i, x: 0, z: 0, prevX: 0, prevZ: 0, heading: 0, prevHeading: 0, speed: 0, hidden: true }));
  if (enabled && trains) getPeople().addSource({ list: pool, kind: 'ped', idBase: 420000 });
  const platforms = (city.railways ?? []).filter((r) => r.kind === 'platform' && r.polygon);
  const onPlatform = (x, z) => platforms.some((p) => pointInPolygon([x, z], p.polygon));
  const hashNo = (s) => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h) % 1000; };
  let railTick = 0;
  /** Elke frame: figuren bij treinen die staan of aanrijden, alleen binnen NEAR_RANGE van de camera. `minute` = speltijd in minuten. */
  function updateRail(minute, cam, rate) {
    if (!enabled || !trains || !cam) return;
    if ((railTick++ & 1) && pool.some((p) => !p.hidden)) { for (const p of pool) { p.prevX = p.x; p.prevZ = p.z; p.prevHeading = p.heading; } /* houdt interpolatie rustig */ }
    let n = 0;
    for (const tr of activeTrains(trains.plan, minute, ...trains.dayTypes())) {
      if (n >= MAX_FIGURES) break;
      if (tr.phase === 'depart') continue;
      const route = trains.routes[tr.platform];
      if (!route) continue;
      const h = trainHead({ ...tr, phase: 'stand' }, route, minute, rate);
      if (!h) continue;
      const poses = carPoses(h.path, h.s, h.dir, h.consist.cars);
      const mid = poses[Math.floor(poses.length / 2)];
      if (Math.hypot(mid.x - cam.x, mid.z - cam.z) > NEAR_RANGE + h.consist.length / 2) continue;
      const doors = platformDoors(poses, onPlatform);
      const elapsed = tr.phase === 'stand' ? (minute - tr.arr) / rate : -1;
      const remain = (tr.dep - minute) / rate;
      for (const f of platformFigures(doors, elapsed, remain, hashNo(tr.no))) {
        if (n >= MAX_FIGURES) break;
        const p = pool[n++];
        p.prevX = p.x; p.prevZ = p.z; p.prevHeading = p.heading;
        const jump = Math.hypot(f.x - p.x, f.z - p.z) > 3;
        p.x = f.x; p.z = f.z; p.heading = f.heading; p.speed = f.walking ? 1.3 : 0; p.hidden = false;
        if (jump) { p.prevX = p.x; p.prevZ = p.z; p.prevHeading = p.heading; }
      }
    }
    for (; n < MAX_FIGURES; n++) pool[n].hidden = true;
  }

  return {
    enabled, hint, tryUse, follow, update, applyCamera, updateRail,
    /** src/vervoer.js: direct uitstappen (naast de bus); false als je niet meerijdt. */
    leave() { if (!bus) return false; leave(bus, null); return true; },
    get riding() { return !!bus; },
    get bus() { return bus; }, // debug / tests
    /** true (eenmalig) als net is ingestapt of uitgestapt: main zet dan de camera en de interpolatie opnieuw. */
    takeChanged() { const c = changed; changed = false; return c; },
    stats: { get rider() { return !!bus; }, get figures() { return pool.filter((p) => !p.hidden).length; } },
  };
}
