/**
 * Gemeente-objecten samenvoegen met city.props (aangeroepen door build-city): omzetten, opschonen (niet in gebouw/water/op de
 * rijbaan, geen dubbelen), stijl en richting bepalen en de OSM-lantaarns door de gemeentelantaarns laten vervangen.
 */
import { filterTrees } from './trees.js';
import { mergeTrees } from './gemeenteBomen.js';
import { wallPointFromRow, spanPointFromRow, signalFromRow, edgeIndex, placeWallLamps, placeSpanLamps, mastFallbacks, mergeSignals } from './gevelLampen.js';
import { lampFromRow, containerFromRow, chargerFromRow, fountainFromRow, meterFromRow, styleLamps, orientChargers } from './gemeenteObjecten.js';

/** Een gemeentepunt telt pas als "op de rijbaan" als het meer dan dit (m) binnen de nominale wegrand ligt. */
export const ROAD_MARGIN = 2.5;
/** Een OSM-lantaarn binnen deze afstand (m) van een gemeentelantaarn is dezelfde paal. */
export const LAMP_DEDUP_RADIUS = 6;
/** Lantaarns dichter bij elkaar (m) zijn dezelfde mast (twee armaturen). */
export const LAMP_MIN_SPACING = 1.5;

/**
 * @param {Record<string, object[]>} layers ruwe WFS-rijen per laag (zie scripts/fetch-gemeente-objecten.mjs)
 * @param {{props: object[], roads: object[], buildings: object[], water: object[]}} city
 * @returns {{props: object[], stats: object}} city.props met de gemeente-objecten erin
 */
export function buildGemeenteObjecten(layers, city, project, accept = () => true) {
  const conv = (rows, fn) => (rows ?? []).map((r) => fn(r, project, accept)).filter(Boolean);
  // De gemeentepunten zijn exact, de OSM-wegbreedte een schatting: pas ruim binnen de rijbaan telt als "op de weg".
  const clean = (items, minSpacing) => filterTrees(items, { roads: city.roads, buildings: city.buildings, water: city.water, minSpacing, roadMargin: ROAD_MARGIN });
  const stats = {};

  // Wand- en overspanningsverlichting: op de gevel gezet resp. met kabel naar de gevels aan weerszijden (lib/gevelLampen.js).
  const facades = edgeIndex(city.buildings);
  const wall = placeWallLamps(conv(layers.lichtmasten, wallPointFromRow), facades);
  const span = placeSpanLamps(conv(layers.lichtmasten, spanPointFromRow), facades);
  stats.wall = wall.stats;
  stats.span = span.stats;

  const masts = conv(layers.lichtmasten, lampFromRow);
  // zonder bruikbare gevel (> 6 m) staat de lamp in het echt aan een eigen mast: als lantaarn bijplaatsen
  const fallback = mastFallbacks([...wall.rejected, ...span.rejected], masts);
  stats.mastFallback = { wall: wall.rejected.length, span: span.rejected.length, placed: fallback.length };
  const lampsRaw = [...masts, ...fallback];
  const lamps = clean(lampsRaw, LAMP_MIN_SPACING);
  const osmLamps = city.props.filter((p) => p.kind === 'lamp');
  const merged = mergeTrees(lamps.kept, osmLamps, LAMP_DEDUP_RADIUS);
  const styled = styleLamps(merged.trees, city.roads); // ook de overgebleven OSM-lantaarns krijgen een stijl naar hun plek
  stats.lamps = { raw: lampsRaw.length, gemeente: lamps.kept.length, removed: lamps.removed, osmDropped: merged.dropped, osmKept: styled.length - lamps.kept.length };
  stats.styles = { classic: 0, modern: 0, highway: 0 };
  for (const l of styled) stats.styles[l.style]++;

  const containers = clean(['containersHuisvuil', 'containersGlas', 'containersPapier', 'containersTextiel'].flatMap((k) => conv(layers[k], containerFromRow)), 0);
  stats.containers = { kept: containers.kept.length, removed: containers.removed };
  const chargers = clean(conv(layers.laadpalen, chargerFromRow), 0);
  stats.chargers = { kept: chargers.kept.length, removed: chargers.removed };
  const meters = clean(conv(layers.parkeerautomaten, meterFromRow), 0);
  stats.meters = { kept: meters.kept.length, removed: meters.removed };
  const fountains = clean(conv(layers.fonteinen, fountainFromRow), 0);
  stats.fountains = { kept: fountains.kept.length, removed: fountains.removed };

  // Verkeerslichten: gemeente leidend (met rot langs de weg); OSM-signalen binnen 15 m vervallen, de rest blijft.
  const sigs = clean(conv(layers.verkeerslichten, signalFromRow), 0);
  const osmSigs = city.props.filter((p) => p.kind === 'signal');
  const sig = mergeSignals(sigs.kept, osmSigs, city.roads);
  stats.signals = { ...sig.stats, removed: sigs.removed };

  const props = [
    ...city.props.filter((p) => p.kind !== 'lamp' && p.kind !== 'signal'),
    ...styled, ...containers.kept, ...orientChargers(chargers.kept, city.roads), ...orientChargers(meters.kept, city.roads), ...fountains.kept,
    ...wall.lamps, ...span.lamps, ...sig.signals,
  ];
  return { props, stats };
}
