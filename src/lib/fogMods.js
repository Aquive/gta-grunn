// Gedeelde schaal op fog.near/far. Daycycle en weer zetten de basismist; systemen die hem tijdelijk ver- of
// inkorten (torenmodus, sneeuw) geven hier alleen hun factor op en schrijven fog.near/far nooit zelf. Eén
// samensteller onthoudt wat hij schreef: staat er iets anders, dan zette daycycle/weer een nieuwe basis. Zo zien de
// systemen elkaars schrijfactie niet meer als nieuwe basis (dat gaf ×1,3 per frame en een knipperende horizon).

function state(scene) {
  const ud = scene.userData ?? (scene.userData = {});
  return ud.fogMods ?? (ud.fogMods = { mods: new Map(), baseNear: 0, baseFar: 0, outNear: NaN, outFar: NaN });
}

/** Zet (of wist bij 1/1) de factor van `name` en past de mist meteen opnieuw toe. */
export function setFogMod(scene, name, nearK = 1, farK = 1) {
  const s = state(scene);
  if (nearK === 1 && farK === 1) s.mods.delete(name); else s.mods.set(name, [nearK, farK]);
  applyFogMods(scene);
}

/** Basis bijwerken als iemand anders de mist zette, dan alle factoren erop. */
export function applyFogMods(scene) {
  const f = scene.fog;
  if (!f) return;
  const s = state(scene);
  if (f.near !== s.outNear || f.far !== s.outFar) { s.baseNear = f.near; s.baseFar = f.far; }
  let kn = 1, kf = 1;
  for (const [a, b] of s.mods.values()) { kn *= a; kf *= b; }
  f.near = s.outNear = s.baseNear * kn;
  f.far = s.outFar = s.baseFar * kf;
}
