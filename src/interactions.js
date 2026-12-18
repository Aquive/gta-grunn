// Bekijkmodus + contextuele E-prompt (DOM, geen extra draw calls). Registry/keuzelogica: lib/interactables.js,
// camera-overgang: lib/viewMode.js, bronnen: lib/interactSources.js.
import * as THREE from 'three';
import { createInteractables, chooseContext } from './lib/interactables.js';
import { t } from './strings.js';
import { createViewState, framingPose, BASE_FOV } from './lib/viewMode.js';

const CSS = `
#interact-prompt { position: fixed; left: 50%; bottom: 150px; transform: translateX(-50%); z-index: 4; display: none; align-items: center; gap: 10px;
  padding: 7px 16px 7px 8px; background: rgba(12,14,18,.78); color: #fff; border-radius: 6px; font: 600 16px "Helvetica Neue", Arial, sans-serif;
  letter-spacing: .02em; box-shadow: 0 2px 10px #0009; pointer-events: none; white-space: nowrap; }
#interact-prompt kbd { display: inline-grid; place-items: center; min-width: 26px; height: 26px; border-radius: 5px; background: #f5c400; color: #101418;
  font: 800 15px "Helvetica Neue", Arial, sans-serif; box-shadow: inset 0 -3px 0 #b8920a; }
#view-vignette { position: fixed; inset: 0; z-index: 3; pointer-events: none; opacity: 0;
  background: radial-gradient(ellipse at center, #0000 52%, #000a 100%); }
#view-card { position: fixed; right: 4vw; bottom: 9vh; width: min(380px, 42vw); z-index: 4; box-sizing: border-box; padding: 16px 18px 12px; display: none;
  background: rgba(14,16,20,.86); color: #f2efe6; border-left: 4px solid #f5c400; border-radius: 4px; font: 14px/1.45 "Helvetica Neue", Arial, sans-serif;
  box-shadow: 0 4px 18px #000a; pointer-events: none; }
#view-card h2 { margin: 0 0 4px; font-size: 20px; font-weight: 800; letter-spacing: .01em; }
#view-card .vc-meta { color: #f5c400; font-weight: 600; margin-bottom: 8px; }
#view-card p { margin: 0 0 10px; white-space: pre-line; }
#view-card .vc-src { font-size: 12px; opacity: .7; border-top: 1px solid #fff3; padding-top: 7px; }
#view-card .vc-hint { font-size: 12px; margin-top: 6px; color: #f5c400; }
`;

const el = (tag, id) => { const e = document.createElement(tag); if (id) e.id = id; return e; };

/** Tekst voor het infokaartje: [titel, meta (bouwjaar · architect · monumentnr), omschrijving, bron-regel]. */
export function cardText(info, item) {
  const meta = [info?.bouwjaar ? t('view.buildYear', { y: info.bouwjaar }) : null, info?.architect ? t('view.architect', { a: info.architect }) : null, info?.kunstenaar ? t('view.artist', { a: info.kunstenaar }) : null,
    info?.rijksmonument ? t('view.monumentNr', { n: info.rijksmonument }) : null].filter(Boolean).join(' · ');
  const bron = info?.bron ? `${t('view.source', { s: info.bron })}${info.licentie ? ` · ${t('view.license', { l: info.licentie })}` : ''}` : '';
  return { titel: info?.titel ?? item.label, meta, omschrijving: info?.omschrijving ?? '', bron };
}

/**
 * @param deps {camera, onFoot, vehicles (met carInRange()), clearance?(x, z, dx, dz, max) → vrije afstand voor de camera}
 */
export function createInteractions({ camera, onFoot, vehicles, clearance = null }) {
  const registry = createInteractables();
  const view = createViewState();
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const prompt = el('div', 'interact-prompt');
  const vignette = el('div', 'view-vignette');
  const card = el('div', 'view-card');
  document.body.append(prompt, vignette, card);
  const hideEls = () => ['hud', 'whatsnew-panel', 'whatsnew'].map((id) => document.getElementById(id)).filter(Boolean); // sommige pas later aangemaakt (changelog)
  const kbd = el('kbd'); kbd.textContent = 'E';
  const promptText = el('span');
  prompt.append(kbd, promptText);
  let promptShown = '', hudHidden = false, playerHidden = false, baseFov = BASE_FOV;
  const extras = []; // extra contextacties met eigen prompt (Forum-lift, boot nemen), gaan voor; de actie zelf handelt main.js af

  const tmpCam = new THREE.PerspectiveCamera();
  const q = new THREE.Quaternion(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), q0 = new THREE.Quaternion();

  function fillCard(item) {
    const c = cardText(item.info?.(), item);
    card.replaceChildren();
    const h = el('h2'); h.textContent = c.titel; card.append(h);
    if (c.meta) { const m = el('div'); m.className = 'vc-meta'; m.textContent = c.meta; card.append(m); }
    if (c.omschrijving) { const d = el('p'); d.textContent = c.omschrijving; card.append(d); }
    if (c.bron) { const s = el('div'); s.className = 'vc-src'; s.textContent = c.bron; card.append(s); }
    const hint = el('div'); hint.className = 'vc-hint'; hint.textContent = t('view.hint'); card.append(hint);
  }
  function setPrompt(text) {
    if (text === promptShown) return;
    promptShown = text;
    prompt.style.display = text ? 'flex' : 'none';
    if (text) promptText.textContent = text;
  }

  /** Wat zou E nu doen? */
  function context() {
    const w = onFoot.walker;
    const active = onFoot.active && !onFoot.busy;
    const target = active ? registry.pick(w.x, w.z, w.heading) : null;
    return chooseContext({ onFoot: active, carInRange: target ? vehicles.carInRange() : false, target });
  }

  addEventListener('wheel', (e) => {
    if (!view.active) return;
    e.preventDefault();
    view.zoomWheel(e.deltaY);
  }, { passive: false });

  return {
    registry,
    get viewing() { return view.engaged; },
    /** Per frame (na de speler-simulatie). `enabled` = geen menu/kaart/pauze/inspectie. */
    update(enabled) {
      if (view.engaged) { setPrompt(''); return; }
      setPrompt(enabled ? (extras.reduce((r, fn) => r ?? fn(), null) ?? context().prompt ?? '') : '');
    },
    /** fn() → prompttekst of null: een extra E-actie (bv. de lift in het Forum) die vóór bekijken/instappen gaat. */
    setExtra(fn) { extras.push(fn); },
    /** E ingedrukt: true als de bekijkmodus het afhandelt (dan niet instappen). */
    handleE() {
      if (view.engaged) { if (view.active) view.exit(); return true; }
      const c = context();
      if (c.action !== 'view') return false;
      const w = onFoot.walker;
      view.enter(c.target, { x: w.x, z: w.z });
      fillCard(c.target);
      return true;
    },
    /** Esc: verlaat de bekijkmodus; true = Esc is verbruikt (menu niet openen). */
    escape() {
      if (!view.engaged) return false;
      if (view.active) view.exit();
      return true;
    },
    /** Na de volgcamera: overneem- of terugvloeiende bekijkcamera, HUD, vignet, kaartje. */
    applyCamera(dt, fov = BASE_FOV) {
      // geleidelijk: een botsing of respawn zet de snelheid in één stap op 0
      baseFov = Math.abs(fov - baseFov) < 0.01 ? fov : baseFov + (fov - baseFov) * (1 - Math.exp(-4 * dt));
      const wgt = view.update(dt);
      const engaged = view.engaged;
      vignette.style.opacity = String(wgt * 0.9);
      card.style.display = view.active && wgt > 0.7 ? 'block' : 'none';
      const wantHidden = engaged && wgt > 0.15;
      if (wantHidden !== hudHidden) { hudHidden = wantHidden; for (const e of hideEls()) e.style.visibility = wantHidden ? 'hidden' : ''; }
      const wantPlayerHidden = engaged && wgt > 0.85;
      if (wantPlayerHidden !== playerHidden) { playerHidden = wantPlayerHidden; onFoot.group.visible = wantPlayerHidden ? false : onFoot.active; }
      if (!engaged) { if (camera.fov !== baseFov) { camera.fov = baseFov; camera.updateProjectionMatrix(); } return; }
      const pose = framingPose(view.item, view.zoom, view.from, clearance);
      p0.copy(camera.position); q0.copy(camera.quaternion);
      p1.set(...pose.pos);
      tmpCam.position.copy(p1); tmpCam.lookAt(...pose.look); q.copy(tmpCam.quaternion);
      camera.position.lerpVectors(p0, p1, wgt);
      camera.quaternion.slerpQuaternions(q0, q, wgt);
      camera.fov = baseFov + (pose.fov - baseFov) * wgt;
      camera.updateProjectionMatrix();
    },
  };
}
