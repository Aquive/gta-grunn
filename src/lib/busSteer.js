// Stuurhoek van de voorwielen van een bus, afgeleid uit de koersverandering per simulatiestap (fiets-model).
export const BUS_WHEELBASE = 6.7, BUS_MAX_STEER = 0.6;
/** Stuurhoek (rad, + = rechtsaf in de koersconventie van de sim) uit koersverandering `dHeading` over afgelegde weg `ds` (m); stilstand = null (houd de vorige). */
export function steerAngle(dHeading, ds, wheelbase = BUS_WHEELBASE, max = BUS_MAX_STEER) {
  if (!(ds > 0.01)) return null;
  const s = Math.atan(wheelbase * dHeading / ds);
  return Math.max(-max, Math.min(max, s));
}
