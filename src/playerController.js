// PlayerController (stap 4 van 'main.js opknippen'): toestand en besturing van de speler (lopen/rennen, in- en
// uitstappen, auto/fiets/longboard/boot-wissels, input → beweging). Plak a: de gedeelde toestand tussen de vaste
// stappen (`prev`, `acc`, `footY`) en één helper `resync` voor alle plekken die de speler verzetten.

/**
 * Speler-toestand tussen de vaste 60 Hz-stappen.
 * - `prev`: pose aan het begin van de laatste vaste stap (interpolatie naar het beeld).
 * - `acc`: nog niet verwerkte frametijd (s).
 * - `footY`: voethoogte te voet (yHint voor surfaceY: onder een dek blijven), in de auto de wielhoogte; null = onbekend.
 * `resync(p, opts)` zet `prev` op `p` (actor of `{x, z, heading}`) en, tenzij anders gevraagd, `acc` op 0 en de
 * volgcamera's direct op hun doel:
 * - `keepAcc`: acc niet op 0 (respawn, vaste stap),
 * - `clearFoot`: footY = null (verplaatst: voethoogte opnieuw zoeken),
 * - `snap`: `'both'` (chase, dan walkChase), `'walk'` (alleen walkChase) of `'none'`.
 * `cams` = `{ chase, walkChase }` (of een functie die ze geeft, als de camera later komt).
 */
export function createPlayerState(start, cams) {
  const camsOf = typeof cams === 'function' ? cams : () => cams;
  const ps = {
    prev: { x: start.x, z: start.z, heading: start.heading },
    acc: 0,
    footY: null,
    resync(p, { keepAcc = false, clearFoot = false, snap = 'both' } = {}) {
      ps.prev = { x: p.x, z: p.z, heading: p.heading };
      if (clearFoot) ps.footY = null;
      if (!keepAcc) ps.acc = 0;
      if (snap !== 'none') {
        const c = camsOf();
        if (snap === 'both') c.chase.snap();
        c.walkChase.snap();
      }
    },
  };
  return ps;
}
