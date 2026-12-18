// A/B-schakelaar voor het nieuwe uiterlijk van voertuigen (bus, fietsen, auto's, politie): `?voertuigen=0` = oud.
// Puur; zonder `location` (tests, node) altijd het nieuwe uiterlijk.
let cached = null;
/** true = nieuw uiterlijk (standaard), false bij `?voertuigen=0`. */
export function vehiclesV2() {
  if (cached !== null) return cached;
  try { cached = new URLSearchParams(globalThis.location?.search ?? '').get('voertuigen') !== '0'; } catch { cached = true; }
  return cached;
}
