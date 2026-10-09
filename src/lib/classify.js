export const ROAD_WIDTHS = {
  primary: 10, secondary: 10, tertiary: 8,
  residential: 6, unclassified: 6, living_street: 6, service: 4,
};
const PEDESTRIAN = new Set(['pedestrian', 'footway']);
const GREEN = [['leisure', 'park'], ['landuse', 'grass'], ['natural', 'wood']];
const LEVEL_HEIGHT = 3.2;
const DEFAULT_HEIGHT = 9.6;
const MAX_HEIGHT = 120;

export function parseFirstNumber(str) {
  if (typeof str !== 'string') return null;
  const m = str.replace(',', '.').match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

export function buildingHeight(tags) {
  const h = parseFirstNumber(tags.height);
  if (h !== null && h > 0) return Math.min(h, MAX_HEIGHT);
  const levels = parseFirstNumber(tags['building:levels']);
  if (levels !== null && levels > 0) return Math.min(levels * LEVEL_HEIGHT, MAX_HEIGHT);
  return DEFAULT_HEIGHT;
}

export function classifyWay(tags) {
  if (tags.building) return { kind: 'building' };
  if (tags.place === 'square' || (tags.highway === 'pedestrian' && tags.area === 'yes')) return { kind: 'plaza' };
  if (tags.highway) {
    const hw = tags.highway;
    if (hw in ROAD_WIDTHS) return { kind: 'road', width: ROAD_WIDTHS[hw] };
    if (PEDESTRIAN.has(hw)) return { kind: 'pedestrian', width: 3 };
    if (hw === 'cycleway') return { kind: 'cycleway', width: 2 };
    return null;
  }
  if (tags.natural === 'water') return { kind: 'water' };
  if (tags.waterway === 'canal' || tags.waterway === 'river') return { kind: 'water', width: 10 };
  for (const [k, v] of GREEN) if (tags[k] === v) return { kind: 'green' };
  return null;
}
