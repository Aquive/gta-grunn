// Schaduwfrustum van de zon, afgestemd op de lichthoogte (pure logica, geen three).
//
// De schaduwcamera (orthografisch) kijkt langs het licht met wereld-omhoog als 'up'. Een grondpunt op afstand d
// benedenwinds (van de zon af) ligt in lichtruimte op y = d·sin(e), een punt op hoogte H op y = H·cos(e). Een vast
// frustum van ±250 m besloeg bij lage zon dus kilometers grond (250 / sin e) met even grove texels: daarom stond de
// ondergrens op 11°. Hier krimpt de verticale kant mee met sin(e), zodat de grond altijd ±R m (R = GROUND_R) in
// beeld heeft en de texels op de grond ~2R/2048 m blijven; de bovenkant houdt ruimte voor gevels tot RECEIVER_H.
// Diepte: alleen het stuk dat ertoe doet (ontvangers + werpers tot CASTER_H hoog stroomopwaarts, hoogstens
// MAX_REACH m), zodat de half-float VSM-diepte niet over 1200 m wordt uitgesmeerd.
// Bias in meters, omgerekend naar het dieptebereik; normalBias krimpt met sin(e) (anders schuift de grond bij lage
// zon een halve meter langs de lichtstraal = loskomende schaduwen).

export const GROUND_R = 250; // m: grond rond het schaduwdoel (= links/rechts, zoals voorheen)
export const RECEIVER_H = 45; // m: gevels/daken tot deze hoogte ontvangen nog schaduw
export const CASTER_H = 45; // m: hoogte van werpers die we stroomopwaarts meenemen (Martinitoren valt erbuiten)
export const MAX_REACH = 600; // m: hoogstens zo ver stroomopwaarts (bij 3,5° zou 45 m al 740 m zijn)
export const BIAS_M = 0.4; // m: vaste diepte-bias
export const NORMAL_BIAS_M = 0.04; // m bij hoge zon (≥ 30°)

/**
 * @param {number} elev  elevatie van de lichtrichting (rad, > 0)
 * @param {number} distance  afstand lichtbron–schaduwdoel (m)
 * @param {number} mapSize  schaduwkaart (texels)
 * @param {number} [R]  grond rond het doel (m); standaard GROUND_R (schaduwcache: iets groter, dynamische kaart: kleiner)
 * @returns {{left:number,right:number,top:number,bottom:number,near:number,far:number,biasM:number,bias:number,normalBias:number,texelGround:number}}
 *   `bias` = genormaliseerd (positief; teken zet de aanroeper, zie depth.shadowBiasFor)
 */
export function shadowFrustum(elev, distance, mapSize = 2048, R = GROUND_R) {
  const s = Math.max(0.02, Math.sin(elev)), c = Math.cos(elev);
  const bottom = -(R * s + 3); // 3 m speling voor grond onder het doel (grachten)
  const top = R * s + RECEIVER_H * c;
  const reach = Math.min(CASTER_H / s, MAX_REACH);
  const near = distance - R * c - reach - 2;
  const far = distance + R * c + 5;
  const texelY = (top - bottom) / mapSize;
  const texelGround = texelY / s; // grondlengte van één texel langs het licht
  const biasM = BIAS_M + 0.5 * texelGround * c; // diepteverloop van de grond over een halve texel
  return {
    left: -R, right: R, top, bottom, near, far,
    biasM, bias: biasM / (far - near),
    normalBias: NORMAL_BIAS_M * Math.min(1, Math.max(0.12, s / 0.5)),
    texelGround,
  };
}
