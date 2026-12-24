import { describe, it, expect } from 'vitest';
import { createActionRegistry } from '../src/lib/interactionSystem.js';
import { createInteractionSystem } from '../src/interactionSystem.js';

describe('createActionRegistry', () => {
  it('eerste beschikbare actie met waar resultaat wint, op priority', () => {
    const r = createActionRegistry(), log = [];
    r.register({ id: 'b', priority: 20, use: () => { log.push('b'); return 'B'; } });
    r.register({ id: 'a', priority: 10, available: () => false, use: () => { log.push('a'); return 'A'; } });
    r.register({ id: 'c', priority: 15, use: () => { log.push('c'); return null; } });
    expect(r.press({})).toEqual({ id: 'b', result: 'B' });
    expect(log).toEqual(['c', 'b']);
    expect(r.ids()).toEqual(['a', 'c', 'b']);
  });
  it('available wordt pas bekeken als eerdere acties niets deden', () => {
    const r = createActionRegistry(); let asked = 0;
    r.register({ id: 'x', priority: 1, use: () => true });
    r.register({ id: 'y', priority: 2, available: () => { asked++; return true; }, use: () => true });
    r.press({});
    expect(asked).toBe(0);
  });
  it('niets beschikbaar → null', () => {
    const r = createActionRegistry();
    r.register({ id: 'x', use: () => 0 });
    expect(r.press({})).toBeNull();
  });
  it('hint: eigen hintPriority, null/undefined slaan over, andere waarden stoppen (als ??)', () => {
    const r = createActionRegistry();
    r.register({ id: 'a', priority: 1, hintPriority: 30, use: () => 0, hint: () => 'A' });
    r.register({ id: 'b', priority: 2, hintPriority: 10, use: () => 0, hint: () => undefined });
    r.register({ id: 'c', priority: 3, hintPriority: 20, use: () => 0, hint: () => null });
    r.register({ id: 'd', priority: 4, use: () => 0 });
    expect(r.hint({})).toBe('A');
    expect(r.hintIds()).toEqual(['b', 'c', 'a']);
    r.register({ id: 'e', priority: 5, hintPriority: 15, use: () => 0, hint: () => '' });
    expect(r.hint({})).toBe('');
  });
  it('dubbel id of zonder use → fout; register geeft een afmelder', () => {
    const r = createActionRegistry();
    const off = r.register({ id: 'a', use: () => 1 });
    expect(() => r.register({ id: 'a', use: () => 1 })).toThrow();
    expect(() => r.register({ id: 'b' })).toThrow();
    off();
    expect(r.press({})).toBeNull();
  });
});

// --- Gelijkheid met de oude E-keten en prompt uit main.js (letterlijk overgenomen, vóór de refactor; prompt daarna bewust op E-volgorde gezet) ---
function oldPress(w) {
  const { ride, walk, onFoot, interact, torenFx, boten, glijden, bewegen, ov, snackcorner, minigames, vehicles, ui, placeWalker, footY, onVehicleChanged } = w;
  const bikeMsg = ride && (ride.active || !interact.viewing) ? ride.interact() : null;
  if (bikeMsg) ui.flash(bikeMsg, 2200);
  else {
    const lift = !walk.empty && onFoot.active && !onFoot.busy && !interact.viewing && !torenFx?.busy ? walk.action(onFoot.actor.x, onFoot.actor.z, footY) : null;
    if (lift?.climb && torenFx) torenFx.climb(lift, placeWalker, (msg) => ui.flash(msg, 2000));
    else if (lift) { placeWalker(lift.to); ui.flash(lift.flash ?? (lift.up ? 'Dakterras van het Forum, 45 m' : 'Begane grond'), 1500); }
    const boatAct = !lift && onFoot.active && !onFoot.busy && !interact.viewing && !glijden.active && boten.interact(onFoot.actor, (m) => ui.flash(m, 1400));
    const launched = !lift && !boatAct && !boten.driving && onFoot.active && !onFoot.busy && !interact.viewing && !torenFx?.busy && glijden.tryLaunch(onFoot.actor, footY);
    const zipped = !lift && !boatAct && !launched && !boten.driving && !glijden.active && onFoot.active && !onFoot.busy && !interact.viewing && !torenFx?.busy && !!bewegen.zip?.tryMount(onFoot.actor, footY);
    const rode = !zipped && !lift && !boatAct && !launched && onFoot.active && !onFoot.busy && !interact.viewing && !torenFx?.busy && !boten.driving && ov.tryUse(onFoot.actor);
    const played = !zipped && !lift && !boatAct && !launched && !rode && onFoot.active && !onFoot.busy && !interact.viewing && !torenFx?.busy && !boten.driving && !glijden.active && (snackcorner.tryUse(onFoot.actor) || minigames.tryUse(onFoot.actor));
    const viewed = lift || boatAct || launched || zipped || rode || played || bewegen.zipping || glijden.flying ? true : interact.handleE();
    const result = viewed ? null : vehicles.interact();
    if (result) ui.flash(result.message, 1200);
    if (result?.changed) onVehicleChanged();
  }
}
function oldHint(w) {
  const { walk, onFoot, torenFx, boten, glijden, bewegen, ov, snackcorner, minigames, footY } = w;
  return onFoot.active && !onFoot.busy && !torenFx?.busy ? ((!walk.empty ? walk.action(onFoot.actor.x, onFoot.actor.z, footY)?.label : null) ?? boten.prompt(onFoot.actor) ?? glijden.hint(onFoot.actor, footY) ?? bewegen.zip?.hint(onFoot.actor) ?? ov.hint(onFoot.actor) ?? snackcorner.hint(onFoot.actor) ?? minigames.hint(onFoot.actor)) : null;
}

/** Stubwereld uit een willekeurige toestand; elke aanroep komt in `log`. */
function makeWorld(rnd) {
  const log = [], b = () => rnd() < 0.5, pick = (...v) => v[Math.floor(rnd() * v.length)];
  const rec = (name, val) => (...args) => { log.push([name, ...args.filter((a) => typeof a !== 'function')]); return val; };
  const liftRes = pick(null, { to: { x: 1, z: 2 }, up: true, label: 'Lift' }, { climb: true, to: { x: 3, z: 4 }, label: 'Klim' }, { to: { x: 5, z: 6 }, flash: 'Hoi', label: 'L2' });
  const w = {
    footY: pick(null, 0, 12.5),
    ride: b() ? null : { active: b(), interact: rec('ride.interact', pick(null, '', 'Fiets!')) },
    walk: { empty: b(), action: rec('walk.action', liftRes) },
    onFoot: { active: b(), busy: rnd() < 0.25, actor: { x: 10, z: 20, heading: 0.5 } },
    interact: { viewing: rnd() < 0.3, handleE: rec('interact.handleE', b()) },
    torenFx: b() ? null : { busy: rnd() < 0.3, climb: rec('toren.climb') },
    boten: { driving: rnd() < 0.3, interact: rec('boten.interact', rnd() < 0.3), prompt: rec('boten.prompt', pick(null, undefined, 'Boot')) },
    glijden: { active: rnd() < 0.3, flying: rnd() < 0.2, tryLaunch: rec('glijden.tryLaunch', rnd() < 0.3), hint: rec('glijden.hint', pick(null, 'Glijden')) },
    bewegen: { zipping: rnd() < 0.2, zip: b() ? null : { tryMount: rec('zip.tryMount', pick(null, false, {})), hint: rec('zip.hint', pick(null, undefined, 'Tokkel')) } },
    ov: { tryUse: rec('ov.tryUse', rnd() < 0.3), hint: rec('ov.hint', pick(null, 'Bus')) },
    snackcorner: { tryUse: rec('snack.tryUse', rnd() < 0.3), hint: rec('snack.hint', pick(null, undefined, 'Snack')) },
    minigames: { tryUse: rec('mini.tryUse', rnd() < 0.3), hint: rec('mini.hint', pick(null, undefined, 'Koffie')) },
    vehicles: { interact: rec('vehicles.interact', pick(null, { message: 'Instappen' }, { message: 'Uit', changed: true })) },
    ui: { flash: rec('flash') },
    placeWalker: rec('placeWalker'),
    onVehicleChanged: rec('onVehicleChanged'),
  };
  return { w, log };
}
const newSystem = (w) => createInteractionSystem({ ...w, flash: w.ui.flash, footY: () => w.footY });

function mulberry(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

describe('createInteractionSystem = oude E-keten uit main.js', () => {
  it('E: zelfde aanroepen in dezelfde volgorde (5000 willekeurige toestanden)', () => {
    for (let s = 1; s <= 5000; s++) {
      const a = makeWorld(mulberry(s)), b = makeWorld(mulberry(s));
      oldPress(a.w);
      newSystem(b.w).press();
      expect(b.log, `seed ${s}`).toEqual(a.log);
    }
  });
  it('prompt: zelfde tekst en dezelfde aanroepen (5000 willekeurige toestanden)', () => {
    for (let s = 1; s <= 5000; s++) {
      const a = makeWorld(mulberry(s)), b = makeWorld(mulberry(s));
      const ha = oldHint(a.w), hb = newSystem(b.w).hint();
      expect(hb ?? null, `seed ${s}`).toEqual(ha ?? null);
      expect(b.log, `seed ${s}`).toEqual(a.log);
    }
  });
  it('volgorde van E en van de prompt', () => {
    const { w } = makeWorld(mulberry(1));
    const sys = newSystem(w);
    expect(sys.ids()).toEqual(['bike', 'lift', 'boat', 'paraglide', 'zipline', 'bus', 'minigame', 'airborne', 'view', 'vehicle']);
    expect(sys.hintIds()).toEqual(['lift', 'boat', 'paraglide', 'zipline', 'bus', 'minigame']); // = E-volgorde
  });
  it('nieuwe interactie = één registratie', () => {
    const { w } = makeWorld(mulberry(2));
    w.ride = null; Object.assign(w.onFoot, { active: true, busy: false }); w.interact.viewing = false; w.torenFx = null; w.walk.empty = true;
    const sys = newSystem(w);
    sys.register({ id: 'fontein', priority: 5, use: () => 'plons', hint: () => 'Muntje gooien', hintPriority: 1 });
    expect(sys.press()).toEqual({ id: 'fontein', result: 'plons' });
    expect(sys.hint()).toBe('Muntje gooien');
  });
});
