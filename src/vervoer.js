// Direct wisselen van vervoer, waar je ook bent (toetsen 1–4, Tab ingedrukt = keuzebalk, gamepad kruisje, touch-knop),
// en de ontdeklijst van het Verken-tabblad 'Doen' (lib/activiteiten.js: plek → waypoint, vinkje als je het gedaan hebt).
// Pure toestandsmachine: lib/vervoer.js; hier alleen de uitvoering per stap op de bestaande systemen (geen nieuwe
// meshes: +0 draw calls).
//   auto  = de eigen spelersauto wordt verplaatst naar de dichtstbijzijnde vrije rijbaan (unstuck.carTarget) en je zit erin
//   fiets = rideBike.spawnUnder (eigen fiets, geen rekfiets), rijrichting = kijkrichting; de Q-keuze blijft
//   board = glijden.mountBoard
// Paragliden, toren, tokkelbaan, boot en bus start je zelf op hun plek (ontdekken); vanuit elk daarvan kun je wel direct
// naar lopen/auto/fiets/board.
import { currentMode, carSummon, planSwitch, cycleMode, KEYS, KEY_OF, LABELS, MODES } from './lib/vervoer.js';
import { doneNow, parseDone } from './lib/activiteiten.js';
import { ENTRY } from './lib/torenUitzicht.js';

const DONE_KEY = 'gta-grun-doen';

/**
 * @param {object} o  systemen uit main.js: onFoot, car, ride, glijden, boten, ov, bewegen, unstuck, traffic, toren,
 *   torenFx, kerstmarkt, forum (forumB), bikeSlots, busStops, resync(moved), footY(), flash(m, ms), waypoint({x, z}),
 *   toggles: {naam: {cycle(), label()}}
 */
export function createVervoer(o) {
  const { onFoot, car, ride, glijden, boten, ov, bewegen, unstuck, traffic, toren, torenFx, kerstmarkt, forum, resync, flash, toggles = {} } = o;
  const doc = o.doc ?? document;
  const store = o.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
  let showFor = 0, pinned = false, moved = false;
  const done = parseDone((() => { try { return store?.getItem(DONE_KEY); } catch { return null; } })());

  // ---- fade (zoals unstuck: kort zwart, dan uitvloeien) ----
  const fadeEl = doc.createElement('div');
  fadeEl.style.cssText = 'position:fixed;inset:0;background:#05090e;opacity:0;pointer-events:none;z-index:40';
  // ---- keuzebalk (Tab ingedrukt, of 1,6 s na een wissel) ----
  const bar = doc.createElement('div'); bar.id = 'vervoer-bar'; bar.hidden = true;
  bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Vervoer');
  bar.style.cssText = 'position:fixed;left:50%;bottom:calc(var(--gg-edge,22px) + 64px);transform:translateX(-50%);z-index:11;display:none;gap:6px;padding:6px;border-radius:var(--gg-r,18px);background:var(--gg-panel,#0e2725e8);box-shadow:var(--gg-shadow);font:600 calc(14px * var(--gg-k,1)) var(--gg-body,system-ui),sans-serif;color:var(--gg-text,#fff)';
  const btns = MODES.map((id) => {
    const b = doc.createElement('button'); b.type = 'button'; b.dataset.mode = id;
    b.style.cssText = 'display:flex;align-items:center;gap:7px;padding:7px 12px 7px 7px;border:0;border-radius:calc(var(--gg-r,18px) - 6px);background:var(--gg-raise,#ffffff12);color:inherit;font:inherit;cursor:pointer;white-space:nowrap';
    const k = doc.createElement('kbd'); k.className = 'gg-kbd'; k.textContent = KEY_OF[id];
    b.append(k, doc.createTextNode(LABELS[id]));
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => { e.preventDefault(); go(id); });
    bar.append(b); return b;
  });
  doc.body?.append(fadeEl, bar);
  // touch: knop die de balk vastzet (onder ☰ / E / V van src/touch.js)
  let touchBtn = null;
  if (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) {
    touchBtn = doc.createElement('div'); touchBtn.textContent = '1-4'; touchBtn.setAttribute('aria-label', 'Vervoer kiezen');
    touchBtn.style.cssText = 'position:fixed;right:16px;top:244px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.22);border:2px solid rgba(255,255,255,.5);color:#fff;font:700 12px system-ui;display:grid;place-items:center;z-index:8;touch-action:none';
    touchBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); pinned = !pinned; });
    doc.body?.append(touchBtn);
  }

  function fade() {
    fadeEl.style.transition = 'none'; fadeEl.style.opacity = '0.85';
    requestAnimationFrame(() => requestAnimationFrame(() => { fadeEl.style.transition = 'opacity .5s ease-out'; fadeEl.style.opacity = '0'; }));
  }

  const mode = () => currentMode({ inCar: !onFoot.active, bike: !!ride?.active, board: glijden.riding, glide: glijden.flying, bus: ov.riding, boat: boten.driving, zip: bewegen.zipping });
  const walker = () => onFoot.walker;

  const STEPS = {
    leaveBus() { ov.leave(); moved = true; },
    leaveBoat() { boten.abandon(); moved = true; },
    leaveZip() { bewegen.reset(); moved = true; },
    endGlide() { glijden.reset(); moved = true; },
    stowBoard() { glijden.reset(); },
    stowBike() { ride?.stow(); },
    leaveCar() {
      const left = { x: car.x - Math.cos(car.heading) * 2.2, z: car.z - Math.sin(car.heading) * 2.2 }; // links van de auto
      car.speed = 0; car.lateral = 0; car.steer = 0;
      onFoot.placeOnFoot({ ...left, heading: car.heading });
      moved = true;
    },
    /** Te voet op een plek waar je kunt staan (uit de lucht, het water, de bus of naast de auto). */
    onFoot() {
      if (!onFoot.active) onFoot.placeOnFoot({ x: car.x, z: car.z, heading: car.heading });
      const w = walker();
      if (!moved || unstuck.footValid(w.x, w.z)) return;
      const t = unstuck.footTarget(w.x, w.z, w.heading);
      if (t) onFoot.placeOnFoot(t);
    },
    summonCar() {
      const from = onFoot.active ? walker() : car;
      const free = (x, z) => !traffic.carsNear(x, z, 4.5).length;
      const t = unstuck.carTarget(from.x, from.z, from.heading, free);
      if (!t) throw new Error('Geen vrije weg in de buurt voor de auto');
      Object.assign(car, { x: t.x, z: t.z, heading: t.heading, prevX: t.x, prevZ: t.z, prevHeading: t.heading, speed: 0, lateral: 0, steer: 0 });
      ride?.stow(); glijden.reset(); bewegen.reset();
      if (carSummon(from, t, onFoot.active) === 'walk') { // voetgangersgebied: niet wegteleporteren, auto staat op de dichtstbijzijnde rijbaan
        o.waypoint?.({ x: t.x, z: t.z });
        return `Hier rijden geen auto's · je auto staat ${Math.round(Math.hypot(t.x - from.x, t.z - from.z))} m verderop (route op de kaart), E = instappen`;
      }
      onFoot.respawn(); // te voet uit: je zit in de auto (deuren dicht, figuur weg)
      moved = true;
      return 'In de auto · E = uitstappen';
    },
    spawnBike() {
      if (!ride) throw new Error('Zelf fietsen staat uit (?fietsen=0)');
      if (!ride.spawnUnder()) throw new Error('Geen ruimte voor een fiets hier');
      return ride.view === 'fp' ? 'Op de fiets (first person) · Q = erachter · X bel' : 'Op de fiets · Q = first person · X bel';
    },
    mountBoard() { glijden.mountBoard(walker()); return 'Longboard: W/S rijden, A/D carven, Spatie springen'; },
  };

  /** Naar vervoer `to` (lib/vervoer.js MODES). Geeft true als er gewisseld is. */
  function go(to, { quiet = false } = {}) {
    const plan = planSwitch(mode(), to, { busy: onFoot.busy || !!torenFx?.busy || ride?.state === 'mounting' || ride?.state === 'falling', disabled: ride ? [] : ['fiets'] });
    if (!plan.ok) { if (!quiet) flash(plan.reason, 1400); return false; }
    moved = false;
    let msg = null, ok = true;
    try { for (const s of plan.steps) msg = STEPS[s]() ?? msg; } catch (err) { flash(err.message, 2200); ok = false; }
    if (ok && plan.fade) fade();
    resync(moved);
    if (ok && msg && !quiet) flash(msg, 2200);
    showFor = 1.6;
    return ok;
  }

  // ---- ontdekken (Verken 'Doen') ----
  const near = (list, x, z) => { let best = null, bd = Infinity; for (const p of list) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best; };
  const launchSpots = () => {
    const out = [];
    if (forum) out.push(forum.outsideSpot()); // ingang van het Forum (lift naar het dakterras)
    if (toren) { const [x, z] = toren.toWorld(ENTRY[0], ENTRY[1]); out.push({ x, z }); }
    for (const l of glijden.launches ?? []) if (l.id === 'kattenberg') out.push({ x: l.x, z: l.z });
    return out;
  };
  /** Waar de waypoint van activiteit `a` komt ({x, z}) of null (overal). `from` = speler. */
  function placeOf(a, from) {
    if (Array.isArray(a.at)) return { x: a.at[0], z: a.at[1] };
    switch (a.at) {
      case 'fietsenrek': return near(o.bikeSlots ?? [], from.x, from.z);
      case 'startplek': return near(launchSpots(), from.x, from.z);
      case 'toren': { if (!toren) return null; const [x, z] = toren.toWorld(ENTRY[0], ENTRY[1]); return { x, z }; }
      case 'forum': return forum ? forum.outsideSpot() : null;
      case 'tokkel': { const r = bewegen.zip?.routes?.[0]; return r ? { x: r.start.x + Math.sin(r.heading) * 2.1, z: r.start.z + Math.cos(r.heading) * 2.1 } : null; }
      case 'boot': { const st = boten.vessel?.step; return st ? { x: st.x, z: st.z } : null; }
      case 'halte': return near(o.busStops ?? [], from.x, from.z);
      case 'kerstmarkt': { const zn = kerstmarkt?.zone; return zn ? { x: (zn.minX + zn.maxX) / 2, z: zn.maxZ + 3 } : null; }
      default: return null;
    }
  }
  const inZone = (zn, x, z) => !!zn && x >= zn.minX && x <= zn.maxX && z >= zn.minZ && z <= zn.maxZ;
  let doneTick = 0;
  function trackDone(dt) {
    if ((doneTick -= dt) > 0) return;
    doneTick = 0.5;
    const w = walker(), fy = o.footY?.() ?? null;
    const now = doneNow({
      mode: mode(),
      course: !!glijden.flight?.courseActive,
      onTower: !!toren && onFoot.active && fy != null && fy - (toren.y0 ?? 0) > 30 && Math.hypot(w.x - toren.CEN[0], w.z - toren.CEN[1]) < 14,
      inMarket: !!kerstmarkt?.active && onFoot.active && inZone(kerstmarkt.zone, w.x, w.z),
    });
    let added = false;
    for (const id of now) if (!done.has(id)) { done.add(id); added = true; }
    if (added) try { store?.setItem(DONE_KEY, JSON.stringify([...done])); } catch { /* privémodus */ }
  }

  return {
    get mode() { return mode(); },
    go,
    done,
    placeOf,
    /** Schakelaar van een activiteit (Verken 'Doen'): volgende stand, geeft het nieuwe opschrift. */
    toggle(a) { const tg = toggles[a.toggle]; tg?.cycle(); return tg?.label() ?? null; },
    label(a) { return a.toggle ? toggles[a.toggle]?.label() ?? null : null; },
    /** Is systeem `name` er (lib/activiteiten.js `needs`)? */
    available(name) {
      return ({ fiets: !!ride, toren: !!toren, zip: !!bewegen.zip, boten: !!boten?.vessel, ov: !!ov?.enabled, kerstmarkt: !!kerstmarkt?.zone })[name] ?? true;
    },
    /** Per frame: invoer, vinkjes en de balk. `blocked` = menu/kaart/vrije camera open. */
    update(dt, input, { blocked = false } = {}) {
      const ask = input.consumeVervoer();
      if (ask && !blocked) go(ask.code ? KEYS[ask.code] : cycleMode(mode(), ask.step));
      trackDone(dt);
      showFor = Math.max(0, showFor - dt);
      const show = !blocked && (input.wheelHeld || pinned || showFor > 0);
      if (bar.hidden === show) { bar.hidden = !show; bar.style.display = show ? 'flex' : 'none'; } // inline display gaat vóór [hidden]
      if (show) {
        const m = mode();
        for (const b of btns) {
          const on = b.dataset.mode === m;
          b.style.background = on ? 'var(--gg-gold,#ffdb91)' : 'var(--gg-raise,#ffffff12)';
          b.style.color = on ? 'var(--gg-ink,#142826)' : 'inherit';
        }
      }
    },
    dispose() { fadeEl.remove(); bar.remove(); touchBtn?.remove(); },
  };
}
