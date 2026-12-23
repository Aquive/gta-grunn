// "Vast? Druk op U" (was V; V = Verken-menu): koppelt de pure logica (lib/unstuck.js) aan de wereld: tip in beeld, teleport + korte fade.
import { createStuckDetector, unstuckTarget, laneHeading } from './lib/unstuck.js';
import { nearestRoadSegment, createRoadIndex } from './lib/nearestRoad.js';
import { pointBlocked } from './lib/collision.js';
import { insideRing } from './lib/playArea.js';
import { t } from './strings.js';

const NO_FOOT = new Set(['spoor', 'water', 'oever', 'kade']);
const NO_CAR = new Set(['spoor', 'water', 'oever', 'kade', 'trottoir', 'voetgangers', 'gras', 'plantsoen', 'heesters', 'bos', 'bouwland']);
const PREFER_FOOT = new Set(['trottoir', 'voetgangers', 'verhard', 'halfverhard', 'fietspad', 'fietsklinker']);

/**
 * @param {{city, grid, site, roadAt(x,z):boolean, liftY(x,z):number, onFoot, car, doc?}} o
 * Geeft {update(dt, {onFoot, wantsMove, x, z}), activate() → boolean (true = verzet), tipVisible}.
 */
export function createUnstuck({ city, grid, site, roadAt, liftY, doc = typeof document !== 'undefined' ? document : null }) {
  const det = createStuckDetector();
  const index = createRoadIndex((city.roads ?? []).filter((r) => r.group === 'road' && !['pedestrian', 'footway', 'cycleway', 'path', 'steps', 'track', 'bridleway'].includes(r.kind)), 50, 'weg');
  const inPlay = (x, z) => !city.playArea || insideRing(city.playArea, x, z);
  const onBridge = (x, z) => liftY(x, z) > 0.2;
  const wet = (x, z) => !onBridge(x, z) && site.inWater(x, z);
  const footBad = (x, z) => !onBridge(x, z) && (site.inBuilding(x, z) || site.inWater(x, z) || NO_FOOT.has(site.classAt(x, z)));
  const footValid = (x, z) => inPlay(x, z) && !site.inBuilding(x, z, 0.5) && !wet(x, z) && !NO_FOOT.has(site.classAt(x, z)) && !pointBlocked(grid, x, z, 0.45);
  const footCost = (x, z) => (PREFER_FOOT.has(site.classAt(x, z)) ? 0 : 2.5);
  const carValid = (x, z) => inPlay(x, z) && roadAt(x, z) && roadAt(x + 1, z) && roadAt(x - 1, z) && roadAt(x, z + 1) && roadAt(x, z - 1)
    && !NO_CAR.has(site.classAt(x, z)) && !site.inBuilding(x, z, 1.5) && !wet(x, z) && !pointBlocked(grid, x, z, 1.5);
  const headingAt = (x, z, h) => {
    const s = nearestRoadSegment(index, x, z, 25);
    return s ? laneHeading(s.a, s.b, h, !!s.oneway) : h;
  };

  let tip = null, fade = null, shown = false, last = null;
  if (doc) {
    tip = doc.createElement('div'); tip.id = 'unstuck-tip';
    tip.style.cssText = 'position:fixed;left:50%;bottom:14%;transform:translateX(-50%);padding:8px 16px;border-radius:8px;background:rgba(20,22,26,.78);color:#fff;font:600 15px system-ui,sans-serif;pointer-events:none;display:none;z-index:30;letter-spacing:.02em';
    fade = doc.createElement('div');
    fade.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:40;transition:opacity .18s ease-in';
    doc.body.append(tip, fade);
  }
  const setShown = (v) => { if (v === shown) return; shown = v; if (tip) { tip.textContent = t('unstuck.tip'); tip.style.display = v ? 'block' : 'none'; } };

  return {
    get tipVisible() { return shown; },
    /** Per frame (niet gepauzeerd). `footBadOverride` voor tests. */
    update(dt, { onFoot, wantsMove, x, z, ok = false }) {
      // ok: geldige plek ondanks een footprint (binnen in het Forum of op het dak, lib/forumBinnen.js)
      const bad = ok ? false : onFoot ? footBad(x, z) : (site.inBuilding(x, z) || wet(x, z));
      last = { onFoot, x, z };
      setShown(det.update(dt, { x, z, wantsMove, bad }));
    },
    /** Zet `actor` ({x,z,heading,...}) op het dichtstbijzijnde geldige punt. true als verzet. */
    activate(actor, onFoot) {
      const target = unstuckTarget({ mode: onFoot ? 'foot' : 'car', x: actor.x, z: actor.z, heading: actor.heading, valid: onFoot ? footValid : carValid, cost: onFoot ? footCost : null, headingAt });
      if (!target) return false;
      actor.x = actor.prevX = target.x; actor.z = actor.prevZ = target.z;
      actor.heading = actor.prevHeading = target.heading;
      actor.speed = 0; if ('lateral' in actor) actor.lateral = 0; if ('steer' in actor) actor.steer = 0;
      det.reset(); setShown(false);
      if (fade) { fade.style.transition = 'none'; fade.style.opacity = '0.65'; requestAnimationFrame(() => { fade.style.transition = 'opacity .45s ease-out'; fade.style.opacity = '0'; }); }
      return true;
    },
    footValid, carValid,
    /** src/vervoer.js: rijbaanplek + rijrichting bij (x, z) zonder iets te verzetten; `free(x, z)` = extra eis (geen verkeer). */
    carTarget(x, z, heading, free = () => true) {
      return unstuckTarget({ mode: 'car', x, z, heading, valid: (px, pz) => carValid(px, pz) && free(px, pz), headingAt });
    },
    /** Dichtstbijzijnde plek waar je kunt staan (lopen), of null. */
    footTarget(x, z, heading) { return unstuckTarget({ mode: 'foot', x, z, heading, valid: footValid, cost: footCost }); },
  };
}
