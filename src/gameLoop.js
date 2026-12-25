// GameLoop (stap 6 'main.js opknippen'): de vaste stap en het omvallend meubilair.
// Volgorde van de aanroepen = de oude framelus in main.js: veel subsystemen trekken Math.random (verkeer, voetgangers,
// levende stad, politie), dus de volgorde per stap is ook de Math.random-volgorde (A/B-beelden). Niet herordenen.
import { FIXED_DT } from './playerController.js';
import { lastImpact, takeBroken } from './lib/collision.js';
import { dispatchBreak } from './lib/breakable.js';
import { shakeFor } from './lib/softHit.js';
import { takeKnocks } from './lib/knockdown.js';
import { WRONG_WAY } from './lib/wrongWay.js';
import { playEdgeBrake, clampToPlay } from './hoogkerk.js';

/**
 * @param {object} deps  alles wat de stap raakt; objecten uit main.js (niet opnieuw toewijzen, ze worden hier vastgehouden)
 */
export function createGameLoop(deps) {
  const { safe, game, city, cs, ps, player, missions, ui, audio, onFoot, car, ride, extras, props, bordenNdw, furniture,
    haltePaalen, softSets, shadowCache, traffic, police, peds, boys, levend, redLight, wrongWay, pedZone, respawn } = deps;
  let tidyAt = 0, shadowRedoAt = -1; // omrijden: statische schaduw opnieuw zodra een omgereden object ligt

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

  return { worldStep, fixedSteps };
}
