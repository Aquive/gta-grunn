// InteractionSystem: wat de E-toets doet en welke E-prompt er staat (stap 1 van het opknippen van main.js).
// Keuzelogica: lib/interactionSystem.js (registry, puur). Hier de standaardacties van het spel; een nieuwe
// interactie = één `register({ id, priority, available, use, hint, hintPriority })`.
// Let op: de bekijkmodus-registry (gevels, abri's, kunst) is iets anders: interactions.js + lib/interactables.js;
// die zit hier als één actie (`view`) in de keten, vlak vóór auto in-/uitstappen.
import { createActionRegistry } from './lib/interactionSystem.js';

/** E-volgorde (priority) en prompt-volgorde (hintPriority) zijn bewust verschillend; zie tests/interactionSystem.test.js. */
export const E_ORDER = Object.freeze({ bike: 10, lift: 20, boat: 30, paraglide: 40, zipline: 50, bus: 60, minigame: 70, airborne: 80, view: 90, vehicle: 100 });
// Prompt in dezelfde volgorde als E: de prompt toont altijd wat E echt doet (vroeger lift→tokkel→paraglider→bus→boot, dus
// bij overlap kon de prompt X tonen terwijl E Y deed).
export const HINT_ORDER = Object.freeze({ lift: E_ORDER.lift, boat: E_ORDER.boat, paraglide: E_ORDER.paraglide, zipline: E_ORDER.zipline, bus: E_ORDER.bus, minigame: E_ORDER.minigame });

/**
 * @param {object} d afhankelijkheden uit main.js: ride (of null), walk, onFoot, interact (bekijkmodus), torenFx (of null),
 *   boten, glijden, bewegen, ov, snackcorner, minigames, vehicles, flash(msg, ms), placeWalker(to), footY() → voethoogte,
 *   onVehicleChanged() → volgcamera/prev resetten na in-/uitstappen.
 */
export function createInteractionSystem(d) {
  const { ride, walk, onFoot, interact, torenFx, boten, glijden, bewegen, ov, snackcorner, minigames, vehicles, flash } = d;
  const reg = createActionRegistry();
  const actor = () => onFoot.actor;
  /** Te voet en vrij (prompt-voorwaarde). */
  const free = () => onFoot.active && !onFoot.busy && !torenFx?.busy;
  /** Te voet, vrij en niet in de bekijkmodus (voorwaarde voor de meeste E-acties). */
  const freeE = () => onFoot.active && !onFoot.busy && !interact.viewing && !torenFx?.busy;
  const liftAt = () => walk.action(actor().x, actor().z, d.footY());

  // Fiets pakken/afstappen/opstappen (src/rideBike.js) gaat voor alles.
  reg.register({ id: 'bike', priority: E_ORDER.bike,
    available: () => ride && (ride.active || !interact.viewing),
    use: () => { const msg = ride.interact(); if (msg) flash(msg, 2200); return msg; } });
  // Lift (Forum) / klimmen (Martinitoren: zwart scherm met tredenteller).
  reg.register({ id: 'lift', priority: E_ORDER.lift, hintPriority: HINT_ORDER.lift,
    available: () => !walk.empty && freeE(),
    use: () => {
      const lift = liftAt();
      if (lift?.climb && torenFx) torenFx.climb(lift, d.placeWalker, (msg) => flash(msg, 2000));
      else if (lift) { d.placeWalker(lift.to); flash(lift.flash ?? (lift.up ? 'Dakterras van het Forum, 45 m' : 'Begane grond'), 1500); }
      return lift;
    },
    hint: () => (free() && !walk.empty ? liftAt()?.label : null) });
  // Bootje nemen / aanleggen (E bij een steiger). Geen torenFx-voorwaarde, wel niet tijdens glijden.
  reg.register({ id: 'boat', priority: E_ORDER.boat, hintPriority: HINT_ORDER.boat,
    available: () => onFoot.active && !onFoot.busy && !interact.viewing && !glijden.active,
    use: () => boten.interact(actor(), (m) => flash(m, 1400)),
    hint: () => (free() ? boten.prompt(actor()) : null) });
  // Startplek: paragliden.
  reg.register({ id: 'paraglide', priority: E_ORDER.paraglide, hintPriority: HINT_ORDER.paraglide,
    available: () => !boten.driving && freeE(),
    use: () => glijden.tryLaunch(actor(), d.footY()),
    hint: () => (free() ? glijden.hint(actor(), d.footY()) : null) });
  // Tokkelbaan (Noorderplantsoen).
  reg.register({ id: 'zipline', priority: E_ORDER.zipline, hintPriority: HINT_ORDER.zipline,
    available: () => !boten.driving && !glijden.active && freeE(),
    use: () => !!bewegen.zip?.tryMount(actor(), d.footY()),
    hint: () => (free() ? bewegen.zip?.hint(actor()) : null) });
  // Bus: instappen / uitstappen bij een halte.
  reg.register({ id: 'bus', priority: E_ORDER.bus, hintPriority: HINT_ORDER.bus,
    available: () => freeE() && !boten.driving,
    use: () => ov.tryUse(actor()),
    hint: () => (free() ? ov.hint(actor()) : null) });
  // Snackbar/café: minigame.
  reg.register({ id: 'minigame', priority: E_ORDER.minigame, hintPriority: HINT_ORDER.minigame,
    available: () => freeE() && !boten.driving && !glijden.active,
    use: () => snackcorner.tryUse(actor()) || minigames.tryUse(actor()),
    hint: () => (free() ? snackcorner.hint(actor()) ?? minigames.hint(actor()) : null) });
  // In de lucht/aan de tokkelbaan: E slikken (niet bekijken of instappen).
  reg.register({ id: 'airborne', priority: E_ORDER.airborne, available: () => bewegen.zipping || glijden.flying, use: () => true });
  // Bekijkmodus aan/uit (gevels, abri's, kunst; interactions.js).
  reg.register({ id: 'view', priority: E_ORDER.view, use: () => interact.handleE() });
  // Anders: auto in-/uitstappen (ook als er niets gebeurt: E is dan verbruikt).
  reg.register({ id: 'vehicle', priority: E_ORDER.vehicle,
    use: () => {
      const result = vehicles.interact();
      if (result) flash(result.message, 1200);
      if (result?.changed) d.onVehicleChanged();
      return true;
    } });

  return {
    /** E ingedrukt: voert de winnende actie uit, geeft { id, result } terug. */
    press: () => reg.press(),
    /** Tekst voor de E-prompt (interact.setExtra), of null. */
    hint: () => reg.hint(),
    register: reg.register,
    ids: reg.ids,
    hintIds: reg.hintIds,
  };
}
