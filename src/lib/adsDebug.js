// `window.__ads` (?debug=1) uitbreiden met een extra surface-registry (billboards, later zuilen/borden). Ketent op een
// bestaande __ads (bv. van de abri), zodat list/get/near alle registries tonen.
export function attachAdsDebug(win, registry) {
  const prev = win.__ads ?? { list: () => [], get: () => null, near: () => [], surfaces: null };
  const mine = () => registry.debugList();
  const ads = Object.create(prev);
  ads.list = () => [...prev.list(), ...mine()];
  ads.get = (id) => prev.get(id) ?? mine().find((s) => s.id === id) ?? null;
  ads.near = (x, z, r = 30) => {
    const all = mine();
    const own = registry.near(x, z, r).map((s) => all.find((d) => d.id === s.id));
    const d = (s) => (s.position ? Math.hypot(s.position[0] - x, s.position[2] - z) : Infinity);
    return [...prev.near(x, z, r), ...own].sort((a, b) => d(a) - d(b));
  };
  ads.registries = [...(prev.registries ?? []), registry];
  win.__ads = ads;
  return ads;
}
