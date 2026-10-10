// Plaatsfixes: kleine overridetabel voor losse objecten uit city.props (boom, bank, prullenbak, fietsenrek, bord,
// lantaarn, bloembak, ...) waar OSM/BGT het mis heeft. Eén regel per melding; geen agent of rebuild nodig.
//   { kind, at: [x, z], r?, remove: true }          — object van die soort binnen r m (standaard 2) weghalen
//   { kind, at: [x, z], r?, move: [x, z], rot? }    — verplaatsen (en optioneel draaien, rad)
//   { kind, at: [x, z], r?, set: { genus: 'tilia' } } — velden zetten (bv. boomsoort: genus/species zoals OSM)
//   { add: { kind: 'bench', x, z, rot } }           — nieuw object
// Coördinaten: lokale meters (x oost, z zuid), te vinden met de meldtoets F8 of ?x=&z= in de URL.
// Een regel die niets vindt, geeft een waarschuwing in de console (data veranderd → regel nalopen).
export const PLACE_FIXES = Object.freeze([
]);

/** Past de fixes toe op een kopie van props; geeft { props, unmatched } (unmatched = regels zonder treffer). */
export function applyPlaceFixes(props, fixes = PLACE_FIXES) {
  const out = props.map((p) => ({ ...p }));
  const gone = new Set();
  const unmatched = [];
  for (const f of fixes) {
    if (f.add) { out.push({ ...f.add }); continue; }
    const r = f.r ?? 2;
    let best = -1, bestD = r;
    for (let i = 0; i < out.length; i++) {
      const p = out[i];
      if (gone.has(i) || p.kind !== f.kind) continue;
      const d = Math.hypot(p.x - f.at[0], p.z - f.at[1]);
      if (d <= bestD) { bestD = d; best = i; }
    }
    if (best < 0) { unmatched.push(f); continue; }
    const p = out[best];
    if (f.remove) gone.add(best);
    if (f.move) { p.x = f.move[0]; p.z = f.move[1]; }
    if (f.rot != null) p.rot = f.rot;
    if (f.set) Object.assign(p, f.set);
  }
  return { props: out.filter((_, i) => !gone.has(i)), unmatched };
}
