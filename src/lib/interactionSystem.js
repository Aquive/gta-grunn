// E-toets: registry van contextuele acties (fiets, lift, boot, paraglider, tokkelbaan, bus, minigame, bekijken, auto).
// Puur: geen three/DOM. Elke actie is één registratie in plaats van een extra tak in main.js.
//
// Een actie: { id, priority, available?(ctx), use(ctx), hint?(ctx), hintPriority? }
// - E (`press`): acties op `priority` oplopend; de eerste waarvan `available` waar is én `use` iets waars teruggeeft wint.
//   `available` wordt pas geëvalueerd als alle eerdere acties niets deden (zelfde volgorde als de oude &&-keten).
// - Prompt (`hint`): acties met `hint` op `hintPriority` (standaard `priority`) oplopend; de eerste hint die niet
//   null/undefined is wint (zelfde semantiek als een `??`-keten).

const byKey = (key) => (a, b) => key(a) - key(b);
const prio = (a) => a.priority ?? 0;
const hprio = (a) => a.hintPriority ?? a.priority ?? 0;

/** Kiest en voert de E-actie uit. Geeft { id, result } van de winnaar of null. Lijst moet op priority gesorteerd zijn. */
export function runActions(sorted, ctx) {
  for (const a of sorted) {
    if (a.available && !a.available(ctx)) continue;
    const result = a.use(ctx);
    if (result) return { id: a.id, result };
  }
  return null;
}

/** Eerste niet-lege hint (null/undefined slaan over; '' of false stopt, net als `??`). Lijst op hintPriority gesorteerd. */
export function firstHint(sorted, ctx) {
  for (const a of sorted) {
    const h = a.hint(ctx);
    if (h != null) return h;
  }
  return null;
}

export function createActionRegistry() {
  const list = [];
  let byPrio = [], byHint = [];
  const resort = () => {
    byPrio = [...list].sort(byKey(prio)); // stabiel: gelijke priority = volgorde van registreren
    byHint = list.filter((a) => a.hint).sort(byKey(hprio));
  };
  return {
    register(action) {
      if (!action?.id || typeof action.use !== 'function') throw new Error('actie heeft id en use() nodig');
      if (list.some((a) => a.id === action.id)) throw new Error(`actie ${action.id} bestaat al`);
      list.push(action); resort();
      return () => { const i = list.indexOf(action); if (i >= 0) { list.splice(i, 1); resort(); } };
    },
    press: (ctx) => runActions(byPrio, ctx),
    hint: (ctx) => firstHint(byHint, ctx),
    ids: () => byPrio.map((a) => a.id),
    hintIds: () => byHint.map((a) => a.id),
  };
}
