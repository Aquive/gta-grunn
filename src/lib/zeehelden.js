/**
 * Uitbreiding aan de stadskant van het Hoendiep (Zeeheldenbuurt-rand en de kades naar het station). Pure gegevens
 * en functies, lokale meters (x oost, z zuid; lib/coords.js project), afgeleid uit OSM (ODbL; dezelfde caches als
 * de Hoendiep-corridor: .cache/osm/tile-2x (contextring) en .cache/hk/osm). Werkwijze en spawnlinks: docs/hoendiep-stad.md.
 *
 * Ligging: ten zuiden van het Hoendiep en het Eendrachtskanaal, ten noorden van het spoor Groningen–Leeuwarden,
 * tussen de Ring West (x ≈ −1600) en de Paterswoldseweg/Westerhaven (x ≈ −715, net buiten de binnenstad-rechthoek).
 *  - Van Heemskerckstraat (way 6454263, residential): van de Admiraal de Ruyterlaan-noord (−1470, 825) schuin naar
 *    het noordoosten tot het Abel Tasmanplein (−991, 641); bebouwing aan beide kanten (portiekflats/rijtjes 1920–30).
 *  - Abel Tasmanplein (ways 6454272, 6454311, 6454323) en Abel Tasmanbrug (774745900) over het Eendrachtskanaal.
 *  - Abel Tasmanstraat (ways 6454245, 6396934): van het plein naar het zuidoosten tot de Peizerweg (−819, 843).
 *  - Kade richting het station: de zuidelijke Eendrachtskade (ways 6397240, 295195347) langs het Eendrachtskanaal
 *    (way 94069788) naar de Eeldersingel/Westerhaven; vandaar langs het Verbindingskanaal (Emmasingel, Sluiskade,
 *    Marwixkade) naar het Hoofdstation — dat deel ligt al in de binnenstad-rechthoek.
 *  - Paterswoldseweg-noord (ways 295195354, 810333853, 6397186; x ≈ −720, z 619..865) en Witte de Withstraat /
 *    Van Speykstraat-oost: lagen net buiten de rechthoek (x < −699) en gaven een inham tussen corridor en kern.
 */

/** Middellijn Van Heemskerckstraat (way 6454263). */
export const ZH_HEEMSKERCK = [
  [-1470, 825], [-1417, 806], [-1362, 786], [-1269, 749], [-1180, 714], [-1078, 674], [-1032, 657], [-991, 641],
];
/** Abel Tasmanbrug → Abel Tasmanplein → Abel Tasmanstraat → Peizerweg. */
export const ZH_TASMAN = [[-975, 560], [-966, 586], [-980, 635], [-926, 709], [-875, 769], [-839, 812], [-819, 843]];
/**
 * Stationskant: zuidelijke Eendrachtskade, Witte de Withstraat, Eelderstraat, Paterswoldseweg-noord en de
 * Peizerweg tot de binnenstad-rechthoek (oostrand x = −699 overlapt de kern).
 */
export const ZH_KADE = [
  [-960, 578], [-850, 598], [-773, 607], [-690, 600], [-690, 905], [-740, 880], [-819, 850], [-875, 775], [-930, 712],
];

/**
 * Blok tussen het Hoendiep (zuidoever, straat 'Hoendiep') en de Van Heemskerckstraat: de straat plus de canal-as
 * (way 166124247) als gesloten polygoon; met alleen een buffer om de straat bleef er een smalle reep buiten het
 * speelgebied tussen de twee (gekartelde rijgrens door de achtertuinen).
 */
export const ZH_BLOK = [...ZH_HEEMSKERCK, [-975, 560], [-1167, 538], [-1413, 648], [-1580, 702]];

/** Halve breedtes (m) van de buffers: straat met de bouwblokken aan weerszijden, kadestrook. */
export const ZH_WIDTH = { heemskerck: 50, tasman: 40, kade: 12 };

/** Vormen voor lib/playArea.js unionOutline (zie hoogkerk.js playShapes). */
export function zeeheldenShapes() {
  return [
    { type: 'poly', points: ZH_BLOK, r: ZH_WIDTH.heemskerck, id: 'van-heemskerckstraat' },
    { type: 'line', points: ZH_TASMAN, r: ZH_WIDTH.tasman, id: 'abel-tasman' },
    { type: 'poly', points: ZH_KADE, r: ZH_WIDTH.kade, id: 'eendrachtskade-zuid' },
  ];
}
