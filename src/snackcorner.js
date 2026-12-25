/**
 * Snackcorner bij Big Snack Hoek (Grote Markt 34a, hoek Oosterstraat), zie docs/panden/gm-west.md en lib/snackcorner.js.
 * - Alles hieronder alleen 's avonds en 's nachts (19–05 u; `?snackcorner=1` altijd).
 * - Scène (elke 1–3 min als de camera in de buurt is; `?snackcorner=1` meteen en snel herhalend, `=0` uit): een klant
 *   haalt een kroket uit de muur, een dief grist hem uit zijn hand en sprint met maaiende armen de Oosterstraat in of
 *   over de Grote Markt; de klant roept "Hé! Mien kroket!" en sjokt terug. Haal je de dief te voet in (≤ 2 m), dan laat
 *   hij de kroket vallen: "Kroket gered!".
 * - Bedelaar: geknield op een karton tegen de gevel van het Grand Theatre, beker af en toe geheven;
 *   met E geef je een muntje ("Dank je wel!", munt in de beker). Geen bordje.
 * - Uitgaanspubliek: 23 mensen in groepjes aan de kant van de snackbar (druk direct ervoor; Grand Theatre, hoeken
 *   Oosterstraat en Poelestraat; `CROWD_GROUPS`), ≥ 2 m van de looplijnen en vluchtroutes: de dief blijft goed te zien.
 * Figuren = Leuven-mensen (src/people.js, eigen clips reach/shrug/flee/kneel uit scripts/bake-leuven-people.mjs): +0 draw
 * calls. Rekwisieten: één InstancedMesh blokjes en één cilinders = +2 draw calls (alleen < 120 m).
 * Niemand botst: geen botsvlakken. Geluid (muntje, klepje, schreeuw) via audio.context(), geschaald met kanaal Effecten.
 */
import * as THREE from 'three';
import { getPeople } from './people.js';
import { pickLook, partBit, hexToLinear } from './lib/people.js';
import {
  sceneSpots, planRound, custPose, thiefPose, eventsBetween, flapOpen, nextGap, caught, begRaise, canGive, snackMode,
  reachHand, fleeHand, kneelHand, toWorld, SLOT_Y, AUTOMAAT_FRONT, WALK_CYCLE, FLEE_CYCLE, isBeggarHours, crowdSpots,
} from './lib/snackcorner.js';

const NEAR = 120; // m: daarbuiten niets tekenen of plannen
const IDLE_SECONDS = 9;

function look(id, { coat, pants, cap = null, female = false, bag = null, portrait = undefined }) {
  const l = pickLook(id, { female });
  let mask = l.mask & ~partBit('cane') & ~partBit('skirt') & ~partBit('backpack') & ~partBit('shoulderbag');
  if (portrait === 2) mask &= ~partBit('longhair') & ~partBit('bun') & ~partBit('cap'); // gemillimeterd: geen haar of pet erover
  if (cap) mask |= partBit('cap');
  if (bag) mask |= partBit('shoulderbag');
  return {
    ...l, mask, ...(portrait !== undefined ? { portrait } : {}), clip: 'walk', stoop: 0, scale: 1, coatRGB: hexToLinear(coat), pantsRGB: hexToLinear(pants), rain: false,
    garmentRGB: cap ? hexToLinear(cap) : l.garmentRGB, bagRGB: bag ? hexToLinear(bag) : l.bagRGB,
  };
}

// ---------------------------------------------------------------- geluid (WebAudio, synthetisch)
function voiceOut(ctx, master, gain, pan) {
  const out = ctx.createGain(); out.gain.value = gain;
  const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
  out.connect(p); p.connect(master);
  return { out, done: (s) => setTimeout(() => { out.disconnect(); p.disconnect(); }, s * 1000) };
}
function coinSound(ctx, master, gain, pan) {
  const { out, done } = voiceOut(ctx, master, gain, pan), t0 = ctx.currentTime + 0.01;
  for (const [f, d, a] of [[2650, 0.28, 0.5], [3960, 0.2, 0.3], [5300, 0.12, 0.15]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f;
    g.gain.setValueAtTime(a, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + 0.02);
  }
  done(0.6);
}
function flapSound(ctx, master, gain, pan, shut) {
  const { out, done } = voiceOut(ctx, master, gain, pan), t0 = ctx.currentTime + 0.01;
  const n = ctx.createBuffer(1, ctx.sampleRate * 0.08, ctx.sampleRate), d = n.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  const src = ctx.createBufferSource(); src.buffer = n;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = shut ? 2400 : 1500; bp.Q.value = 1.4;
  src.connect(bp); bp.connect(out); src.start(t0);
  const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = shut ? 190 : 140; o.type = 'triangle';
  g.gain.setValueAtTime(0.5, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
  o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + 0.12);
  done(0.4);
}
/** "Hé! Mien kroket!": zaagtand door twee formantfilters, toonhoogte en klinkers per lettergreep. */
function shoutSound(ctx, master, gain, pan) {
  const { out, done } = voiceOut(ctx, master, gain, pan);
  const syl = [[0, 0.32, 300, 360, 560, 1900], [0.5, 0.18, 250, 270, 330, 2300], [0.7, 0.13, 240, 250, 420, 1000], [0.84, 0.13, 260, 270, 600, 1200], [0.98, 0.3, 280, 210, 500, 1800]];
  const t0 = ctx.currentTime + 0.02;
  for (const [at, dur, f0, f1, F1, F2] of syl) {
    const t = t0 + at, o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.6, t + 0.03); g.gain.setValueAtTime(0.6, t + dur - 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const [F, q, a] of [[F1, 6, 1], [F2, 9, 0.5]]) {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = F; bp.Q.value = q;
      const ga = ctx.createGain(); ga.gain.value = a;
      o.connect(bp); bp.connect(ga); ga.connect(g);
    }
    g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  done(1.6);
}

export function createSnackcorner({ scene, floor, audio, flash = () => {}, effectsLevel = () => 1, search = location.search, rand = Math.random, hours = () => 12 }) {
  const mode = snackMode(search);
  const api = { group: new THREE.Group(), active: false, update() {}, hint: () => null, tryUse: () => false, spots: null };
  if (mode === 'off') return api;
  const spots = sceneSpots();
  api.spots = spots;
  api.group.name = 'snackcorner';
  scene.add(api.group);

  // ---- figuren (Leuven-mensen): klant, dief, bedelaar
  const mk = (id, lk) => ({ id, x: 0, z: 0, prevX: 0, prevZ: 0, heading: 0, prevHeading: 0, speed: 0, clip: 'idle', clipPhase: 0, hidden: true, look: lk, walkPhase: 0 });
  const cust = mk(1, look(9301, { coat: '#356696', pants: '#2b3140', female: false }));
  const thief = mk(2, look(9302, { coat: '#2a2b30', pants: '#3b4a63', portrait: 2 })); // zwarte hoodie, spijkerbroek, kort gemillimeterd haar (Survivor-portret 2)
  const beggar = mk(3, look(9303, { coat: '#5d5a4c', pants: '#3d3a35', cap: '#2c3340', bag: null })); // versleten olijfgrijze jas, donkere pet (bolle kap sluit om het gebogen hoofd)
  const figs = [cust, thief, beggar];
  let near = false, crowdOn = false;
  getPeople().addSource({ list: figs, kind: 'ped', idBase: 9300, visible: () => near, priority: 5 });

  // ---- uitgaanspubliek: groepjes op de hoek bij de snackbar, staan te kletsen (zolang de scène speelt)
  const OUT_COATS = ['#1c1c1f', '#2d3550', '#6b1f2a', '#3a4a3a', '#8a6a3c', '#24252b', '#5b2d5e', '#b8b2a7'];
  const OUT_PANTS = ['#1d2433', '#222226', '#3b4a63', '#2a2a2e', '#4a3f35'];
  const crowd = crowdSpots().map((c, i) => {
    const f = mk(10 + i, look(9400 + c.seed, { coat: OUT_COATS[(c.seed * 5 + 3) % OUT_COATS.length], pants: OUT_PANTS[(c.seed * 3 + 1) % OUT_PANTS.length], female: (c.seed * 7 + 2) % 5 < 2 }));
    Object.assign(f, { x: c.x, z: c.z, prevX: c.x, prevZ: c.z, heading: c.heading, prevHeading: c.heading, clip: 'idle', hidden: false, off: (c.seed * 0.618) % 1 });
    return f;
  });
  getPeople().addSource({ list: crowd, kind: 'ped', idBase: 9400, visible: () => near && crowdOn, priority: 4 });

  // ---- rekwisieten
  const boxMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const boxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), boxMat, 6);
  const cyls = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), boxMat, 4);
  for (const m of [boxes, cyls]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); api.group.add(m); }
  const B = { karton: 0, bordje: 1, tas: 2, tasKlep: 3, klep: 4, gat: 5 }, Cy = { kroket: 0, gevallen: 1, beker: 2, munt: 3 };
  const col = new THREE.Color();
  [['karton', '#9c7a4e'], ['bordje', '#b48b5a'], ['tas', '#3f4436'], ['tasKlep', '#353a2e'], ['klep', '#d9d6cc'], ['gat', '#2a2724']]
    .forEach(([k, c]) => boxes.setColorAt(B[k], col.set(c)));
  [['kroket', '#b8661f'], ['gevallen', '#b8661f'], ['beker', '#e9e4da'], ['munt', '#d9b23c']].forEach(([k, c]) => cyls.setColorAt(Cy[k], col.set(c)));

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), sc = new THREE.Vector3();
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  /** Blokje/cilinder op wereldpunt (x, y, z) met yaw (heading-conventie), kanteling `pitch` om de eigen x-as en maten. */
  function put(mesh, i, x, y, z, heading, w, h, d, pitch = 0, roll = 0) {
    e.set(pitch, -heading, roll); q.setFromEuler(e);
    m4.compose(p.set(x, y, z), q, sc.set(w, h, d)); mesh.setMatrixAt(i, m4);
  }
  const hide = (mesh, i) => mesh.setMatrixAt(i, ZERO);

  // vaste spullen van de bedelaar
  const bh = spots.beggarHeading, fwd = { x: Math.sin(bh), z: -Math.cos(bh) }, right = { x: Math.cos(bh), z: Math.sin(bh) };
  const bAt = (f, r) => ({ x: spots.beggar.x + fwd.x * f + right.x * r, z: spots.beggar.z + fwd.z * f + right.z * r });
  function placeBeggarProps() {
    const k = bAt(0.02, 0); put(boxes, B.karton, k.x, floor(k.x, k.z) + 0.006, k.z, bh, 0.95, 0.012, 0.72, 0, 0.0);
    hide(boxes, B.bordje); // geen bordje (gebruiker 20-12)
    const t = bAt(-0.12, -0.55); put(boxes, B.tas, t.x, floor(t.x, t.z) + 0.15, t.z, bh + 0.3, 0.34, 0.3, 0.17);
    put(boxes, B.tasKlep, t.x + fwd.x * 0.01, floor(t.x, t.z) + 0.27, t.z + fwd.z * 0.01, bh + 0.3, 0.35, 0.08, 0.175);
  }

  // ---- tekstwolkjes (DOM)
  const mkBubble = () => {
    if (typeof document === 'undefined') return null;
    const b = document.createElement('div');
    b.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:20;display:none;max-width:220px;padding:5px 10px;border-radius:12px;background:rgba(255,255,255,.93);color:#222;font:700 14px system-ui,sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.35);transform:translate(-50%,-100%)';
    b.dataset.video = '1'; // tekstwolk komt mee in de video-opname (src/videoRec.js)
    document.body.appendChild(b);
    return b;
  };
  const bubbles = [mkBubble(), mkBubble()];
  const v3 = new THREE.Vector3();
  function showBubble(el, text, at, h, camera) {
    if (!el) return;
    if (!text) { el.style.display = 'none'; return; }
    v3.set(at.x, floor(at.x, at.z) + h, at.z).project(camera);
    if (v3.z > 1 || Math.abs(v3.x) > 1.1 || Math.abs(v3.y) > 1.1) { el.style.display = 'none'; return; }
    el.textContent = text; el.style.display = 'block';
    el.style.left = `${(v3.x * 0.5 + 0.5) * innerWidth}px`; el.style.top = `${(-v3.y * 0.5 + 0.5) * innerHeight}px`;
  }

  // ---- geluid
  const cam = new THREE.Vector3();
  function play(kind, at, camera, extra) {
    const a = audio?.context?.();
    if (!a || a.ctx.state !== 'running') return;
    const d = Math.hypot(at.x - camera.position.x, at.z - camera.position.z), g = Math.max(0, 1 - d / 28) * effectsLevel();
    if (g < 0.02) return;
    camera.getWorldDirection(cam);
    const pan = ((at.x - camera.position.x) * -cam.z + (at.z - camera.position.z) * cam.x) / Math.max(d, 1);
    if (kind === 'coin') coinSound(a.ctx, a.master, 0.22 * g, pan);
    else if (kind === 'flap' || kind === 'flapShut') flapSound(a.ctx, a.master, 0.35 * g, pan, kind === 'flapShut');
    else if (kind === 'shout') shoutSound(a.ctx, a.master, 0.3 * g, pan);
    else if (kind === 'grab') flapSound(a.ctx, a.master, 0.15 * g, pan, false, extra);
  }

  // ---- toestand
  let t = 0, round = null, s = 0, wait = mode === 'now' ? 0.5 : 20 + 30 * rand(), routeNo = 0, dropAt = null, dropPos = null;
  let custSay = 0, coins = 0, thanksUntil = 0, askUntil = 0, askNext = 3, raise = 0, propsDone = false, player = null;
  // elke ronde een ander uiterlijk voor klant en dief (de dief houdt zijn gemillimeterde haar: portrait 2)
  const CUST_COATS = ['#356696', '#a33b3b', '#3f7a52', '#c2a24a', '#6a4a8c', '#d8d4cc', '#2f4a6b', '#8a5a3a'];
  const THIEF_COATS = ['#2a2b30', '#3a2f2a', '#26384a', '#4a1f24', '#2f3f33', '#55565c'];
  const PANTS = ['#2b3140', '#3b4a63', '#222226', '#4a3f35', '#1d2433'];
  const pick = (arr) => arr[Math.floor(rand() * arr.length) % arr.length];
  const reroll = () => {
    cust.look = look(9301 + Math.floor(rand() * 900), { coat: pick(CUST_COATS), pants: pick(PANTS), female: rand() < 0.45 });
    thief.look = look(9302 + Math.floor(rand() * 900), { coat: pick(THIEF_COATS), pants: pick(PANTS), portrait: 2 });
  };
  const startRound = () => { reroll(); round = planRound(spots, routeNo); routeNo = (routeNo + 1) % 2; s = 0; dropAt = null; dropPos = null; custSay = 0; };

  function pose(fig, st, dt) {
    fig.prevX = fig.x; fig.prevZ = fig.z; fig.prevHeading = fig.heading;
    const moved = Math.hypot(st.x - fig.x, st.z - fig.z);
    fig.hidden = !!st.hidden;
    fig.x = st.x; fig.z = st.z; fig.heading = st.heading;
    fig.prevX = fig.x; fig.prevZ = fig.z; fig.prevHeading = fig.heading; // eigen tijdlijn: geen tussenstap-interpolatie
    fig.clip = st.clip;
    if (st.clip === 'walk') { if (moved < 3) fig.walkPhase = (fig.walkPhase + moved / WALK_CYCLE) % 1; fig.clipPhase = fig.walkPhase; }
    else if (st.clip === 'flee') { if (moved < 3) fig.walkPhase = (fig.walkPhase + moved / FLEE_CYCLE) % 1; fig.clipPhase = fig.walkPhase; }
    else if (st.clip === 'idle') fig.clipPhase = (t / IDLE_SECONDS) % 1;
    else fig.clipPhase = ((st.phase ?? 0) % 1 + 1) % 1;
    fig.speed = dt > 0 ? moved / dt : 0;
  }

  const handAt = (fig, h) => { const w = toWorld(fig, h, 1); return { x: w.x, y: floor(w.x, w.z) + w.y, z: w.z }; };

  let begOn = true;
  const hideBeggarProps = () => { for (const k of ['karton', 'tas', 'tasKlep']) hide(boxes, B[k]); };
  api.update = function update({ dt = 0, camera, player: pl = null, paused = false, hours: h = hours() }) {
    if (!camera) return;
    player = pl;
    const d0 = Math.hypot(camera.position.x - spots.stand.x, camera.position.z - spots.stand.z);
    near = d0 < NEAR;
    api.group.visible = near;
    api.active = near;
    if (!near) { bubbles.forEach((b) => b && (b.style.display = 'none')); round = null; if (mode !== 'now') wait = Math.max(wait, 5); return; }
    const evening = mode === 'now' || isBeggarHours(h); // de hele scène speelt 's avonds en 's nachts (19–05 u)
    const begNow = evening;
    crowdOn = evening || !!round; // uitgaanspubliek hoort bij de scène; een lopende ronde maakt hij af
    if (begNow !== begOn || !propsDone) { if (begNow) placeBeggarProps(); else hideBeggarProps(); begOn = begNow; propsDone = true; }
    const step = paused ? 0 : dt;
    t += step;

    // scène
    if (!round && evening) { wait -= step; if (wait <= 0) startRound(); }
    let cst = { hidden: true, x: spots.custFrom.x, z: spots.custFrom.z, heading: 0, clip: 'idle' }, thf = { ...cst };
    if (round) {
      const s0 = s; s += step;
      cst = custPose(spots, round, s);
      thf = thiefPose(spots, round, s, dropAt);
      for (const ev of eventsBetween(round, s0, s)) {
        if (ev.name === 'shout') custSay = 2.8;
        play(ev.name, ev.name === 'grab' || ev.name === 'shout' ? cst : spots.slot, camera);
      }
      if (player && dropAt == null && caught(thf, player)) {
        dropAt = s; dropPos = { x: thf.x, z: thf.z };
        flash('Kroket gered!', 2200);
        play('flapShut', thf, camera);
      }
      if (s >= round.end) { round = null; wait = nextGap(rand(), mode === 'now'); }
    }
    pose(cust, cst, step); pose(thief, thf, step);
    custSay = Math.max(0, custSay - step);

    if (crowdOn) for (const f of crowd) { f.clipPhase = (t / IDLE_SECONDS + f.off) % 1; f.speed = 0; }

    // bedelaar (alleen 's avonds)
    const pd = !begOn ? 99 : player ? Math.hypot(player.x - spots.beggar.x, player.z - spots.beggar.z) : 99;
    const passer = pd < 3.5 || (!cust.hidden && Math.hypot(cust.x - spots.beggar.x, cust.z - spots.beggar.z) < 3);
    const target = begRaise(t, passer);
    raise += (target - raise) * Math.min(1, step * 3);
    pose(beggar, { x: spots.beggar.x, z: spots.beggar.z, heading: spots.beggarHeading, clip: 'kneel', phase: 0.5 * raise, hidden: !begOn }, step);
    if (pd < 4.5 && t > askNext && t > thanksUntil) { askUntil = t + 3; askNext = t + 14; }

    // rekwisieten
    let kroket = null;
    if (!cust.hidden && cst.kroket) kroket = { fig: cust, h: reachHand(cust.clipPhase) };
    else if (!thief.hidden && thf.kroket && thf.clip === 'reach') kroket = { fig: thief, h: reachHand(thief.clipPhase) };
    else if (!thief.hidden && thf.kroket && thf.clip === 'flee') kroket = { fig: thief, h: fleeHand(1, thief.clipPhase) };
    if (kroket) { const w = handAt(kroket.fig, kroket.h); put(cyls, Cy.kroket, w.x, w.y, w.z, kroket.fig.heading, 0.045, 0.13, 0.045, 0, Math.PI / 2); } else hide(cyls, Cy.kroket);
    if (dropPos && round) put(cyls, Cy.gevallen, dropPos.x, floor(dropPos.x, dropPos.z) + 0.018, dropPos.z, 0.7, 0.045, 0.13, 0.045, 0, Math.PI / 2); else hide(cyls, Cy.gevallen);
    const cup = handAt(beggar, kneelHand(beggar.clipPhase));
    if (begOn) put(cyls, Cy.beker, cup.x, cup.y + 0.03, cup.z, 0, 0.075, 0.095, 0.075); else hide(cyls, Cy.beker);
    if (begOn && coins > 0) put(cyls, Cy.munt, cup.x, cup.y + 0.07, cup.z, 0, 0.024, 0.004, 0.024); else hide(cyls, Cy.munt);
    const fo = round ? flapOpen(round, s) : 0;
    if (fo > 0) {
      const f = spots.frame, sl = spots.slot, ang = 1.3 * fo; // klepje scharniert boven en klapt naar binnen-boven open
      const hx = sl.x + f.n.x * 0.005, hz = sl.z + f.n.z * 0.005, top = floor(sl.x, sl.z) + SLOT_Y + 0.04;
      put(boxes, B.gat, hx, top - 0.042, hz, spots.faceWall, 0.21, 0.07, 0.004);
      put(boxes, B.klep, hx + f.n.x * Math.sin(ang) * 0.04, top - Math.cos(ang) * 0.04, hz + f.n.z * Math.sin(ang) * 0.04, spots.faceWall, 0.22, 0.08, 0.008, -ang);
    } else { hide(boxes, B.klep); hide(boxes, B.gat); }
    boxes.instanceMatrix.needsUpdate = cyls.instanceMatrix.needsUpdate = true;

    // tekstwolkjes: klant (schreeuw) en bedelaar
    showBubble(bubbles[0], custSay > 0 && !cust.hidden ? 'Hé! Mien kroket!' : '', cust, 2.05, camera);
    const bText = t < thanksUntil ? 'Dank je wel!' : t < askUntil && pd < 6 ? 'Heb je wat kleingeld?' : '';
    showBubble(bubbles[1], begOn ? bText : '', spots.beggar, 1.35, camera);
  };

  api.hint = (actor) => (begOn && actor && canGive(spots.beggar, actor) ? 'Muntje geven' : null);
  api.tryUse = (actor) => {
    if (!begOn || !actor || !canGive(spots.beggar, actor)) return false;
    coins++; thanksUntil = t + 2.6; askUntil = 0; askNext = t + 30;
    const a = audio?.context?.();
    if (a && a.ctx.state === 'running') coinSound(a.ctx, a.master, 0.25 * effectsLevel(), 0);
    return true;
  };
  /** dev/test: ronde nu opnieuw (route 0/1) en de stand opvragen. */
  /** Verkeersobstakel (lib/traffic.js setObstacles): de wegrennende dief, zodat auto's remmen als hij de rijbaan oversteekt. */
  api.obstacles = () => (!thief.hidden && round && thief.clip === 'flee' ? [{ x: thief.x, z: thief.z, r: 0.5 }] : []);
  api.restart = (route = routeNo) => { routeNo = route; round = null; wait = 0; };
  api.state = () => ({ s, round: round ? { ...round } : null, wait, coins, cust: { x: cust.x, z: cust.z, clip: cust.clip, hidden: cust.hidden }, thief: { x: thief.x, z: thief.z, clip: thief.clip, hidden: thief.hidden } });
  if (import.meta.env?.DEV) globalThis.__snackcorner = api;
  return api;
}
