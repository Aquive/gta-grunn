// Kleuren van de achter-/knipperlichten van auto's: eenmalig berekend (THREE.Color), zodat de framelus geen kleurstrings parst.
import * as THREE from 'three';

export const SIGNAL_COLORS = {
  brake: new THREE.Color('#ff2418'), tail: new THREE.Color('#a0140c'), tailOff: new THREE.Color('#4a0806'),
  indicator: new THREE.Color('#ff9f1a'), indicatorOff: new THREE.Color('#241b0b'),
};

/** Kleur van lamp `k` (0-1 achterlicht, 2-3 knipper): `lit` = remt/knippert, `night` = achterlichten dimrood. Geeft een gedeelde Color terug. */
export function signalColor(k, lit, night) {
  const c = SIGNAL_COLORS;
  return k < 2 ? (lit ? c.brake : night ? c.tail : c.tailOff) : (lit ? c.indicator : c.indicatorOff);
}
