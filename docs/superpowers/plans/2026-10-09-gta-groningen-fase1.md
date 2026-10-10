# GTA Groningen fase 1 – implementatieplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Een browsergame waarin je met een auto door een uit OpenStreetMap opgebouwde Groningse binnenstad rijdt, met herkenbare landmarks en chase-camera.

**Architecture:** Een Node-script haalt OSM-data in vier tegels op en bakt die naar `public/city.json`. De game (Vite + Three.js, vanilla ES modules) laadt dat bestand, bouwt meshes, en draait een game-loop met eigen 2D arcade-fysica en polygon-botsingen. Pure logica (projectie, classificatie, polygonen, auto, botsing) staat in `src/lib/` en wordt gedeeld door script en game zodat Vitest alles kan testen zonder WebGL.

**Tech Stack:** Node 25, Vite, Three.js, Vitest, fast-xml-parser, Playwright (alleen screenshots).

**Spec:** `docs/superpowers/specs/2026-10-09-gta-groningen-fase1-design.md`

## Global Constraints

- Gebied: bbox lon 6.5560–6.5760, lat 53.2130–53.2240; oorsprong Grote Markt lat 53.2194, lon 6.5665; noorden = -z.
- `city.json` onder 2 MB, coördinaten afgerond op 0,1 m.
- OSM-API User-Agent: `gta-grun/0.1 (hackathon project)`.
- Gebouwhoogte: `height` → `building:levels × 3,2` → 9,6 m.
- Wegbreedtes: service 4, residential/unclassified/living_street 6, tertiary 8, primary/secondary 10, pedestrian/footway 3, cycleway 2.
- Auto: 4,2 × 1,9 m, max 28 m/s vooruit, 8 m/s achteruit, botsing → vorige positie en snelheid × -0,3.
- Vaste fysica-stap 1/60 s met accumulator.
- Onder 300 draw calls; 60 fps in Chrome op een MacBook.
- Nooit een half `city.json` schrijven (tmp + rename).
- Taal in UI en commits: Nederlands; code-identifiers Engels.

## Review Focus

1. Een OSM-way die nodes buiten alle tegels refereert (tegelgrens) → moet worden overgeslagen of afgekapt, niet crashen op `undefined`. Test in Task 4.
2. Een gebouw met `building:levels="4;5"` of `height="12 m"` → parse robuust: eerste getal gebruiken, anders fallback. Test in Task 3.
3. Auto raakt tegelijk twee polygonen (hoek) → één terugzetting, snelheid één keer gekeerd, geen vastzitten. Test in Task 7.
4. Auto start exact op spawn die per ongeluk in een footprint ligt → respawn moet een vrije plek zijn; spawn wordt in de pipeline gecontroleerd. Test in Task 4.
5. `city.json` laadt niet (404) → zichtbare foutmelding, geen lege wereld. Test handmatig in Task 10 met hernoemd bestand.

---

## Bestandsstructuur

```
package.json, vite.config.js, index.html, .gitignore
scripts/build-city.mjs        download + parse + schrijven city.json
src/lib/coords.js             project(lat, lon) → {x, z}
src/lib/classify.js           classifyWay(tags), buildingHeight(tags), parseFirstNumber
src/lib/polygon.js            isClosed, centroid, pointInPolygon, segmentsIntersect, rectIntersectsPolygon
src/lib/car.js                TUNING, createCar, stepCar
src/lib/collision.js          createGrid, carCorners, findCollision
src/main.js                   opstart en game-loop
src/world.js                  meshes uit city.json
src/landmarks.js              handgemaakte landmarks
src/camera.js                 chase-camera
src/hud.js                    snelheid + minimap
src/input.js                  toetsenbord
src/materials.js              palet en kinderkopjes-textuur
tests/*.test.js               Vitest
scripts/screenshots.mjs       Playwright-screenshots
```

---

### Task 1: Projectopzet en coördinaatprojectie

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/lib/coords.js`, `tests/coords.test.js`

**Interfaces:**
- Produces: `ORIGIN = {lat, lon}`, `project(lat, lon) → {x, z}` (meters, noorden = -z), `BBOX = {minLon, minLat, maxLon, maxLat}`.

- [ ] **Step 1: npm-project aanmaken en dependencies installeren**

```bash
cd /Users/akif/boxes/other-projects/gta-grun
npm init -y >/dev/null
npm pkg set type=module
npm pkg set scripts.dev="vite" scripts.build="vite build" scripts.preview="vite preview" scripts.test="vitest run" scripts.build:city="node scripts/build-city.mjs" scripts.screenshots="node scripts/screenshots.mjs"
npm install three
npm install -D vite vitest fast-xml-parser playwright
```

- [ ] **Step 2: vite.config.js en index.html**

`vite.config.js`:
```js
import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
```

`index.html`:
```html
<!doctype html>
<html lang="nl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>GTA Groningen</title>
  <style>
    html, body { margin: 0; height: 100%; overflow: hidden; background: #1a1a1a; font-family: system-ui, sans-serif; }
    #app { width: 100%; height: 100%; }
    #hud { position: fixed; inset: 0; pointer-events: none; color: #fff; }
    #speed { position: absolute; right: 24px; bottom: 24px; font-size: 40px; font-weight: 700; text-shadow: 0 2px 6px #000; }
    #minimap { position: absolute; left: 24px; bottom: 24px; width: 200px; height: 200px; border-radius: 50%; border: 3px solid #fff8; background: #0008; }
    #error { position: absolute; inset: 0; display: none; place-items: center; font-size: 22px; text-align: center; padding: 24px; }
    #help { position: absolute; left: 24px; top: 24px; font-size: 14px; opacity: .8; }
  </style>
</head>
<body>
  <div id="app"></div>
  <div id="hud">
    <div id="help">WASD / pijltjes rijden · spatie handrem · R respawn</div>
    <canvas id="minimap" width="200" height="200"></canvas>
    <div id="speed">0 km/u</div>
    <div id="error"></div>
  </div>
  <script type="module" src="/src/main.js"></script>
</body>
</html>
```

- [ ] **Step 3: Failing test voor projectie**

`tests/coords.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { project, ORIGIN, BBOX } from '../src/lib/coords.js';

describe('project', () => {
  it('oorsprong Grote Markt wordt (0,0)', () => {
    const p = project(ORIGIN.lat, ORIGIN.lon);
    expect(p.x).toBeCloseTo(0, 6);
    expect(p.z).toBeCloseTo(0, 6);
  });
  it('1 km noord geeft z ≈ -1000', () => {
    const p = project(ORIGIN.lat + 1000 / 111320, ORIGIN.lon);
    expect(p.x).toBeCloseTo(0, 6);
    expect(Math.abs(p.z + 1000)).toBeLessThan(2);
  });
  it('oost geeft positieve x', () => {
    const p = project(ORIGIN.lat, ORIGIN.lon + 0.001);
    expect(p.x).toBeGreaterThan(60);
    expect(p.x).toBeLessThan(70);
  });
  it('bbox omsluit de oorsprong', () => {
    expect(ORIGIN.lat).toBeGreaterThan(BBOX.minLat);
    expect(ORIGIN.lat).toBeLessThan(BBOX.maxLat);
    expect(ORIGIN.lon).toBeGreaterThan(BBOX.minLon);
    expect(ORIGIN.lon).toBeLessThan(BBOX.maxLon);
  });
});
```

- [ ] **Step 4: Run test, verwacht FAIL**

Run: `npx vitest run tests/coords.test.js`
Expected: FAIL, "Failed to resolve import ../src/lib/coords.js".

- [ ] **Step 5: Implementeer coords.js**

```js
export const ORIGIN = { lat: 53.2194, lon: 6.5665 };
export const BBOX = { minLon: 6.5560, minLat: 53.2130, maxLon: 6.5760, maxLat: 53.2240 };

const R = 6371000;
const DEG = Math.PI / 180;

/** Equirectangular projectie rond ORIGIN. x = oost, z = zuid (noorden is -z). */
export function project(lat, lon, origin = ORIGIN) {
  const x = (lon - origin.lon) * DEG * R * Math.cos(origin.lat * DEG);
  const z = -(lat - origin.lat) * DEG * R;
  return { x, z };
}
```

- [ ] **Step 6: Run test, verwacht PASS**

Run: `npx vitest run tests/coords.test.js`
Expected: 4 passed.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json vite.config.js index.html src/lib/coords.js tests/coords.test.js
git commit -m "chore: projectopzet met Vite, Three.js en Vitest; coördinaatprojectie"
```

---

### Task 2: Polygon-hulpfuncties

**Files:**
- Create: `src/lib/polygon.js`, `tests/polygon.test.js`

**Interfaces:**
- Produces: `isClosed(points)`, `centroid(points) → [x, z]`, `pointInPolygon([x,z], polygon)`, `segmentsIntersect(a, b, c, d)`, `rectIntersectsPolygon(rectCorners, polygon)`, `bboxOf(points) → {minX, maxX, minZ, maxZ}`. Punten zijn altijd `[x, z]`-arrays.

- [ ] **Step 1: Failing tests**

`tests/polygon.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { isClosed, centroid, pointInPolygon, segmentsIntersect, rectIntersectsPolygon, bboxOf } from '../src/lib/polygon.js';

const square = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
const lShape = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10], [0, 0]];

describe('polygon', () => {
  it('isClosed herkent gesloten en open ringen', () => {
    expect(isClosed(square)).toBe(true);
    expect(isClosed(square.slice(0, 4))).toBe(false);
    expect(isClosed([[0, 0], [1, 1]])).toBe(false);
  });
  it('centroid van vierkant is het midden', () => {
    const [x, z] = centroid(square);
    expect(x).toBeCloseTo(5);
    expect(z).toBeCloseTo(5);
  });
  it('pointInPolygon werkt ook voor concave vorm', () => {
    expect(pointInPolygon([2, 2], lShape)).toBe(true);
    expect(pointInPolygon([8, 8], lShape)).toBe(false);
    expect(pointInPolygon([20, 20], square)).toBe(false);
  });
  it('segmentsIntersect', () => {
    expect(segmentsIntersect([0, 0], [10, 10], [0, 10], [10, 0])).toBe(true);
    expect(segmentsIntersect([0, 0], [1, 1], [5, 5], [6, 6])).toBe(false);
  });
  it('rectIntersectsPolygon: raak via overlap, via omsluiting, en niet raak', () => {
    const rectInside = [[1, 1], [3, 1], [3, 2], [1, 2]];
    const rectCrossing = [[8, 8], [12, 8], [12, 9], [8, 9]];
    const rectOutside = [[20, 20], [24, 20], [24, 22], [20, 22]];
    const rectAround = [[-1, -1], [11, -1], [11, 11], [-1, 11]];
    expect(rectIntersectsPolygon(rectInside, square)).toBe(true);
    expect(rectIntersectsPolygon(rectCrossing, square)).toBe(true);
    expect(rectIntersectsPolygon(rectOutside, square)).toBe(false);
    expect(rectIntersectsPolygon(rectAround, square)).toBe(true);
  });
  it('bboxOf', () => {
    expect(bboxOf(lShape)).toEqual({ minX: 0, maxX: 10, minZ: 0, maxZ: 10 });
  });
});
```

- [ ] **Step 2: Run, verwacht FAIL** — `npx vitest run tests/polygon.test.js`

- [ ] **Step 3: Implementeer polygon.js**

```js
export function isClosed(points) {
  if (points.length < 4) return false;
  const [a, b] = [points[0], points[points.length - 1]];
  return a[0] === b[0] && a[1] === b[1];
}

export function centroid(points) {
  const ring = isClosed(points) ? points.slice(0, -1) : points;
  let x = 0, z = 0;
  for (const p of ring) { x += p[0]; z += p[1]; }
  return [x / ring.length, z / ring.length];
}

export function bboxOf(points) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of points) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  return { minX, maxX, minZ, maxZ };
}

/** Even-odd ray casting; polygon mag open of gesloten zijn. */
export function pointInPolygon([px, pz], polygon) {
  let inside = false;
  const n = polygon.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [xi, zi] = polygon[i], [xj, zj] = polygon[j];
    const crosses = (zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function cross(o, a, b) {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

export function segmentsIntersect(a, b, c, d) {
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
}

/** rect: 4 hoekpunten in volgorde. polygon: ring. */
export function rectIntersectsPolygon(rect, polygon) {
  for (const corner of rect) if (pointInPolygon(corner, polygon)) return true;
  for (const v of polygon) if (pointInPolygon(v, rect)) return true;
  const n = polygon.length;
  for (let i = 0; i < 4; i++) {
    const a = rect[i], b = rect[(i + 1) % 4];
    for (let j = 0; j < n - 1; j++) {
      if (segmentsIntersect(a, b, polygon[j], polygon[j + 1])) return true;
    }
  }
  return false;
}
```

- [ ] **Step 4: Run, verwacht PASS** — `npx vitest run tests/polygon.test.js` → 6 passed.

- [ ] **Step 5: Commit**

```bash
git add src/lib/polygon.js tests/polygon.test.js
git commit -m "feat: polygon-hulpfuncties voor pipeline en botsing"
```

---

### Task 3: Classificatie van OSM-tags

**Files:**
- Create: `src/lib/classify.js`, `tests/classify.test.js`

**Interfaces:**
- Produces: `classifyWay(tags) → {kind, width?} | null` met kind ∈ `road | pedestrian | cycleway | building | water | green | plaza`; `buildingHeight(tags) → number`; `parseFirstNumber(str) → number | null`; `ROAD_WIDTHS`.

- [ ] **Step 1: Failing tests**

`tests/classify.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { classifyWay, buildingHeight, parseFirstNumber } from '../src/lib/classify.js';

describe('parseFirstNumber', () => {
  it('haalt eerste getal uit rommelige strings', () => {
    expect(parseFirstNumber('12')).toBe(12);
    expect(parseFirstNumber('12 m')).toBe(12);
    expect(parseFirstNumber('4;5')).toBe(4);
    expect(parseFirstNumber('3.5')).toBe(3.5);
    expect(parseFirstNumber('3,5')).toBe(3.5);
    expect(parseFirstNumber('hoog')).toBeNull();
    expect(parseFirstNumber(undefined)).toBeNull();
  });
});

describe('buildingHeight', () => {
  it('height gaat voor levels, levels voor fallback', () => {
    expect(buildingHeight({ height: '25' })).toBe(25);
    expect(buildingHeight({ height: '25 m', 'building:levels': '2' })).toBe(25);
    expect(buildingHeight({ 'building:levels': '4' })).toBeCloseTo(12.8);
    expect(buildingHeight({ 'building:levels': '4;5' })).toBeCloseTo(12.8);
    expect(buildingHeight({})).toBeCloseTo(9.6);
    expect(buildingHeight({ height: 'onzin' })).toBeCloseTo(9.6);
  });
  it('onzinnige hoogtes worden begrensd', () => {
    expect(buildingHeight({ height: '0' })).toBeCloseTo(9.6);
    expect(buildingHeight({ height: '900' })).toBe(120);
  });
});

describe('classifyWay', () => {
  it('wegen met breedte', () => {
    expect(classifyWay({ highway: 'residential' })).toEqual({ kind: 'road', width: 6 });
    expect(classifyWay({ highway: 'service' })).toEqual({ kind: 'road', width: 4 });
    expect(classifyWay({ highway: 'tertiary' })).toEqual({ kind: 'road', width: 8 });
    expect(classifyWay({ highway: 'primary' })).toEqual({ kind: 'road', width: 10 });
    expect(classifyWay({ highway: 'living_street' })).toEqual({ kind: 'road', width: 6 });
  });
  it('voetgangers en fietsers', () => {
    expect(classifyWay({ highway: 'pedestrian' })).toEqual({ kind: 'pedestrian', width: 3 });
    expect(classifyWay({ highway: 'footway' })).toEqual({ kind: 'pedestrian', width: 3 });
    expect(classifyWay({ highway: 'cycleway' })).toEqual({ kind: 'cycleway', width: 2 });
  });
  it('plaza wint van pedestrian bij area=yes', () => {
    expect(classifyWay({ highway: 'pedestrian', area: 'yes' })).toEqual({ kind: 'plaza' });
    expect(classifyWay({ place: 'square' })).toEqual({ kind: 'plaza' });
  });
  it('gebouwen, water, groen', () => {
    expect(classifyWay({ building: 'yes' })).toEqual({ kind: 'building' });
    expect(classifyWay({ building: 'church', 'building:levels': '2' })).toEqual({ kind: 'building' });
    expect(classifyWay({ natural: 'water' })).toEqual({ kind: 'water' });
    expect(classifyWay({ waterway: 'canal' })).toEqual({ kind: 'water', width: 10 });
    expect(classifyWay({ waterway: 'river' })).toEqual({ kind: 'water', width: 10 });
    expect(classifyWay({ leisure: 'park' })).toEqual({ kind: 'green' });
    expect(classifyWay({ landuse: 'grass' })).toEqual({ kind: 'green' });
    expect(classifyWay({ natural: 'wood' })).toEqual({ kind: 'green' });
  });
  it('onbekende tags geven null', () => {
    expect(classifyWay({ highway: 'steps' })).toBeNull();
    expect(classifyWay({ amenity: 'cafe' })).toBeNull();
    expect(classifyWay({})).toBeNull();
  });
});
```

- [ ] **Step 2: Run, verwacht FAIL** — `npx vitest run tests/classify.test.js`

- [ ] **Step 3: Implementeer classify.js**

```js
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
```

- [ ] **Step 4: Run, verwacht PASS** — 8 passed.

- [ ] **Step 5: Commit**

```bash
git add src/lib/classify.js tests/classify.test.js
git commit -m "feat: classificatie van OSM-tags naar wegen, gebouwen, water, groen"
```

---

### Task 4: Pipeline build-city.mjs

**Files:**
- Create: `scripts/build-city.mjs`, `src/lib/osm.js`, `tests/osm.test.js`
- Modify: `.gitignore` (voeg `.cache/` toe als die ontbreekt; `public/city.json` wél committen)

**Interfaces:**
- Consumes: `project`, `BBOX` (Task 1); `classifyWay`, `buildingHeight` (Task 3); `isClosed`, `centroid`, `pointInPolygon`, `bboxOf` (Task 2).
- Produces: `src/lib/osm.js` met `parseOsmXml(xmlString) → {nodes: Map<id,{lat,lon}>, ways: Array<{id, nodeIds, tags}>}` en `buildCity({nodes, ways}, landmarkNames) → city`-object conform spec. `scripts/build-city.mjs` schrijft `public/city.json`.

- [ ] **Step 1: Failing tests voor parseOsmXml en buildCity**

`tests/osm.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { parseOsmXml, buildCity } from '../src/lib/osm.js';
import { ORIGIN } from '../src/lib/coords.js';

const d = 0.0001; // ~11 m noord-zuid, ~6,7 m oost-west
const lat = ORIGIN.lat, lon = ORIGIN.lon;
const xml = `<?xml version="1.0"?><osm version="0.6">
 <node id="1" lat="${lat}" lon="${lon}"/>
 <node id="2" lat="${lat}" lon="${lon + d}"/>
 <node id="3" lat="${lat + d}" lon="${lon + d}"/>
 <node id="4" lat="${lat + d}" lon="${lon}"/>
 <node id="5" lat="${lat + 3 * d}" lon="${lon}"/>
 <way id="10"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/>
   <tag k="building" v="yes"/><tag k="building:levels" v="3"/><tag k="name" v="Testhuis"/></way>
 <way id="11"><nd ref="1"/><nd ref="5"/><tag k="highway" v="residential"/><tag k="name" v="Teststraat"/></way>
 <way id="12"><nd ref="1"/><nd ref="2"/><nd ref="3"/><tag k="building" v="yes"/></way>
 <way id="13"><nd ref="1"/><nd ref="999"/><tag k="highway" v="service"/></way>
 <way id="14"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/><tag k="natural" v="water"/></way>
</osm>`;

describe('parseOsmXml', () => {
  it('leest nodes en ways met tags', () => {
    const { nodes, ways } = parseOsmXml(xml);
    expect(nodes.size).toBe(5);
    expect(nodes.get('1').lat).toBeCloseTo(lat);
    const w = ways.find((w) => w.id === '10');
    expect(w.nodeIds).toEqual(['1', '2', '3', '4', '1']);
    expect(w.tags.building).toBe('yes');
    expect(w.tags['building:levels']).toBe('3');
  });
  it('way met één nd en één tag wordt ook een array', () => {
    const { ways } = parseOsmXml(`<osm><node id="1" lat="1" lon="1"/><way id="2"><nd ref="1"/><tag k="highway" v="service"/></way></osm>`);
    expect(ways[0].nodeIds).toEqual(['1']);
    expect(ways[0].tags.highway).toBe('service');
  });
});

describe('buildCity', () => {
  const data = parseOsmXml(xml);
  const city = buildCity(data, { Testhuis: 'testhuis' });

  it('gebouw met gesloten ring, hoogte en landmark-markering', () => {
    expect(city.buildings).toHaveLength(1);
    const b = city.buildings[0];
    expect(b.height).toBeCloseTo(9.6);
    expect(b.landmark).toBe('testhuis');
    expect(b.footprint[0]).toEqual([0, 0]);
    expect(b.footprint).toHaveLength(5);
  });
  it('open ring als gebouw wordt overgeslagen en geteld', () => {
    expect(city.stats.skippedOpen).toBe(1);
  });
  it('weg met onbekende node wordt afgekapt tot bestaande nodes, te kort → overgeslagen', () => {
    expect(city.roads.map((r) => r.name)).toEqual(['Teststraat']);
    expect(city.stats.skippedMissingNodes).toBe(1);
  });
  it('weg heeft kind, width, punten afgerond op 0,1 m', () => {
    const r = city.roads[0];
    expect(r.kind).toBe('residential');
    expect(r.width).toBe(6);
    expect(r.points[1][1]).toBeCloseTo(-33.4, 1);
    for (const p of r.points) for (const v of p) expect(Math.round(v * 10) / 10).toBe(v);
  });
  it('water als polygon', () => {
    expect(city.water).toHaveLength(1);
    expect(city.water[0].polygon).toHaveLength(5);
  });
  it('spawn ligt niet in een gebouw of water', () => {
    const { pointInPolygon } = require('../src/lib/polygon.js');
    for (const b of city.buildings) expect(pointInPolygon([city.spawn.x, city.spawn.z], b.footprint)).toBe(false);
    for (const w of city.water) expect(pointInPolygon([city.spawn.x, city.spawn.z], w.polygon)).toBe(false);
  });
  it('bounds omsluiten alle punten', () => {
    expect(city.bounds.minX).toBeLessThanOrEqual(0);
    expect(city.bounds.maxZ).toBeGreaterThanOrEqual(0);
    expect(city.bounds.minZ).toBeLessThanOrEqual(-33);
  });
});
```

Let op: vervang in de spawn-test `require(...)` door een gewone import bovenin: `import { pointInPolygon } from '../src/lib/polygon.js';`.

- [ ] **Step 2: Run, verwacht FAIL** — `npx vitest run tests/osm.test.js`

- [ ] **Step 3: Implementeer src/lib/osm.js**

```js
import { XMLParser } from 'fast-xml-parser';
import { project } from './coords.js';
import { classifyWay, buildingHeight } from './classify.js';
import { isClosed, pointInPolygon, bboxOf } from './polygon.js';

const asArray = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const round1 = (v) => Math.round(v * 10) / 10;

export function parseOsmXml(xml) {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });
  const doc = parser.parse(xml);
  const osm = doc.osm ?? {};
  const nodes = new Map();
  for (const n of asArray(osm.node)) nodes.set(String(n.id), { lat: parseFloat(n.lat), lon: parseFloat(n.lon) });
  const ways = asArray(osm.way).map((w) => {
    const tags = {};
    for (const t of asArray(w.tag)) tags[t.k] = String(t.v);
    return { id: String(w.id), nodeIds: asArray(w.nd).map((nd) => String(nd.ref)), tags };
  });
  return { nodes, ways };
}

/** Voeg meerdere geparste tegels samen; dubbele ids winnen de laatste. */
export function mergeTiles(tiles) {
  const nodes = new Map();
  const ways = new Map();
  for (const t of tiles) {
    for (const [id, n] of t.nodes) nodes.set(id, n);
    for (const w of t.ways) ways.set(w.id, w);
  }
  return { nodes, ways: [...ways.values()] };
}

function toPoints(way, nodes, stats) {
  const pts = [];
  let missing = false;
  for (const id of way.nodeIds) {
    const n = nodes.get(id);
    if (!n) { missing = true; continue; }
    const { x, z } = project(n.lat, n.lon);
    pts.push([round1(x), round1(z)]);
  }
  if (missing) stats.skippedMissingNodes++;
  return { pts, missing };
}

/**
 * @param {{nodes: Map, ways: Array}} data
 * @param {Record<string,string>} landmarkNames  OSM name → landmark-id
 */
export function buildCity(data, landmarkNames = {}) {
  const { nodes, ways } = data;
  const stats = { skippedOpen: 0, skippedMissingNodes: 0, skippedShort: 0 };
  const city = { origin: null, bounds: null, roads: [], buildings: [], water: [], green: [], plazas: [], spawn: null, stats };
  let seq = 1;
  const all = [];

  for (const way of ways) {
    const cls = classifyWay(way.tags);
    if (!cls) continue;
    const { pts, missing } = toPoints(way, nodes, stats);
    const id = seq++;
    const name = way.tags.name ?? null;

    if (cls.kind === 'road' || cls.kind === 'pedestrian' || cls.kind === 'cycleway') {
      if (pts.length < 2) { stats.skippedShort++; continue; }
      city.roads.push({ id, kind: way.tags.highway, group: cls.kind, width: cls.width, name, points: pts });
      all.push(...pts);
      continue;
    }
    if (cls.kind === 'water' && cls.width) {
      if (pts.length < 2) { stats.skippedShort++; continue; }
      city.water.push({ id, line: pts, width: cls.width });
      all.push(...pts);
      continue;
    }
    if (missing || !isClosed(pts)) { stats.skippedOpen++; continue; }
    all.push(...pts);
    if (cls.kind === 'building') {
      const landmark = name && landmarkNames[name] ? landmarkNames[name] : null;
      city.buildings.push({ id, name, height: buildingHeight(way.tags), landmark, footprint: pts });
    } else if (cls.kind === 'water') {
      city.water.push({ id, polygon: pts });
    } else if (cls.kind === 'green') {
      city.green.push({ id, polygon: pts });
    } else if (cls.kind === 'plaza') {
      city.plazas.push({ id, name, polygon: pts });
    }
  }

  city.bounds = all.length ? bboxOf(all) : { minX: -700, maxX: 700, minZ: -650, maxZ: 650 };
  city.spawn = findSpawn(city);
  return city;
}

function blocked(city, x, z) {
  for (const b of city.buildings) if (pointInPolygon([x, z], b.footprint)) return true;
  for (const w of city.water) if (w.polygon && pointInPolygon([x, z], w.polygon)) return true;
  return false;
}

/** Zoek vrije plek in spiraal vanaf (0, 30), stappen van 5 m. */
export function findSpawn(city) {
  const start = { x: 0, z: 30 };
  for (let r = 0; r < 200; r += 5) {
    for (let a = 0; a < 360; a += 30) {
      const x = round1(start.x + r * Math.cos((a * Math.PI) / 180));
      const z = round1(start.z + r * Math.sin((a * Math.PI) / 180));
      if (!blocked(city, x, z)) return { x, z, heading: 0 };
    }
  }
  return { x: start.x, z: start.z, heading: 0 };
}
```

Pas de test aan zodat `osm.test.js` ook `mergeTiles` importeert en één test toevoegt:
```js
it('mergeTiles ontdubbelt ways op id', () => {
  const a = parseOsmXml(xml), b = parseOsmXml(xml);
  const m = mergeTiles([a, b]);
  expect(m.ways).toHaveLength(5);
  expect(m.nodes.size).toBe(5);
});
```

- [ ] **Step 4: Run, verwacht PASS** — `npx vitest run tests/osm.test.js`

Let op bij de weg-test: way 13 heeft een ontbrekende node → `toPoints` telt `skippedMissingNodes` en levert 1 punt → `skippedShort`. De test verwacht alleen Teststraat als weg; dat klopt.

- [ ] **Step 5: Schrijf scripts/build-city.mjs**

```js
import { mkdir, readFile, writeFile, rename, access } from 'node:fs/promises';
import { BBOX } from '../src/lib/coords.js';
import { parseOsmXml, mergeTiles, buildCity } from '../src/lib/osm.js';

const UA = 'gta-grun/0.1 (hackathon project)';
const CACHE = '.cache/osm';
const OUT = 'public/city.json';

/** OSM-naam → landmark-id; landmarks.js kent dezelfde ids. */
const LANDMARKS = {
  'Martinitoren': 'martinitoren',
  'Martinikerk': 'martinikerk',
  'Forum Groningen': 'forum',
  'Academiegebouw': 'academiegebouw',
  'Der Aa-kerk': 'aakerk',
  'Stadhuis': 'stadhuis',
};

function tiles() {
  const midLon = (BBOX.minLon + BBOX.maxLon) / 2;
  const midLat = (BBOX.minLat + BBOX.maxLat) / 2;
  return [
    [BBOX.minLon, BBOX.minLat, midLon, midLat],
    [midLon, BBOX.minLat, BBOX.maxLon, midLat],
    [BBOX.minLon, midLat, midLon, BBOX.maxLat],
    [midLon, midLat, BBOX.maxLon, BBOX.maxLat],
  ];
}

async function fetchTile(bbox, i) {
  await mkdir(CACHE, { recursive: true });
  const file = `${CACHE}/tile-${i}.osm`;
  try { await access(file); console.log(`tegel ${i}: uit cache`); return readFile(file, 'utf8'); } catch {}
  const url = `https://api.openstreetmap.org/api/0.6/map?bbox=${bbox.join(',')}`;
  console.log(`tegel ${i}: download ${url}`);
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (res.status !== 200) {
    throw new Error(`tegel ${i} (bbox ${bbox.join(',')}): HTTP ${res.status} ${await res.text()}`);
  }
  const xml = await res.text();
  await writeFile(file, xml);
  return xml;
}

async function main() {
  const xmls = [];
  for (const [i, bbox] of tiles().entries()) xmls.push(await fetchTile(bbox, i));
  const merged = mergeTiles(xmls.map(parseOsmXml));
  console.log(`nodes: ${merged.nodes.size}, ways: ${merged.ways.length}`);
  const city = buildCity(merged, LANDMARKS);
  const found = new Set(city.buildings.map((b) => b.landmark).filter(Boolean));
  for (const id of Object.values(LANDMARKS)) if (!found.has(id)) console.warn(`landmark niet gevonden in OSM: ${id}`);
  const json = JSON.stringify(city);
  await mkdir('public', { recursive: true });
  await writeFile(`${OUT}.tmp`, json);
  await rename(`${OUT}.tmp`, OUT);
  console.log(`wegen ${city.roads.length}, gebouwen ${city.buildings.length}, water ${city.water.length}, groen ${city.green.length}, pleinen ${city.plazas.length}`);
  console.log(`overgeslagen: open ${city.stats.skippedOpen}, ontbrekende nodes ${city.stats.skippedMissingNodes}, te kort ${city.stats.skippedShort}`);
  console.log(`spawn: ${JSON.stringify(city.spawn)}; grootte ${(json.length / 1e6).toFixed(2)} MB`);
}

main().catch((e) => { console.error('build-city mislukt:', e.message); process.exit(1); });
```

- [ ] **Step 6: Draai de pipeline**

Run: `npm run build:city`
Expected: vier tegels gedownload, `public/city.json` geschreven, grootte onder 2 MB, alle zes landmarks gevonden (anders: controleer de OSM-naam met `grep -o 'k="name" v="[^"]*[Mm]artini[^"]*"' .cache/osm/*.osm | sort -u` en pas `LANDMARKS` aan). Als het bestand groter is dan 2 MB: verwijder `name` van wegen zonder naam en controleer dat `round1` is toegepast.

- [ ] **Step 7: Controleer inhoud**

Run: `node -e "const c=require('./public/city.json');console.log(Object.keys(c), c.buildings.filter(b=>b.landmark).map(b=>b.landmark+':'+b.name), c.spawn, c.bounds)"`
Expected: zes landmark-regels, spawn met heading 0.

- [ ] **Step 8: Commit**

```bash
git add scripts/build-city.mjs src/lib/osm.js tests/osm.test.js public/city.json .gitignore
git commit -m "feat: OSM-pipeline die city.json bakt voor de binnenstad"
```

---

### Task 5: Auto-fysica

**Files:**
- Create: `src/lib/car.js`, `tests/car.test.js`

**Interfaces:**
- Produces: `TUNING` (object), `createCar(spawn) → car`, `stepCar(car, input, dt)`, `carCorners(car) → [[x,z]×4]`. `car = {x, z, heading, speed, lateral, steer, prevX, prevZ}`. `input = {throttle: -1..1, steer: -1..1, handbrake: bool}`. heading in radialen, 0 = naar -z (noord), positief = rechtsom gezien van boven.

- [ ] **Step 1: Failing tests**

`tests/car.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { TUNING, createCar, stepCar, carCorners } from '../src/lib/car.js';

const dt = 1 / 60;
const idle = { throttle: 0, steer: 0, handbrake: false };
const run = (car, input, frames) => { for (let i = 0; i < frames; i++) stepCar(car, input, dt); return car; };

describe('car', () => {
  it('start op spawn met heading', () => {
    const car = createCar({ x: 1, z: 2, heading: 0.5 });
    expect(car).toMatchObject({ x: 1, z: 2, heading: 0.5, speed: 0 });
  });
  it('gas geven verhoogt snelheid tot max', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 60);
    expect(car.speed).toBeGreaterThan(5);
    run(car, { ...idle, throttle: 1 }, 60 * 30);
    expect(car.speed).toBeLessThanOrEqual(TUNING.maxSpeed + 1e-6);
    expect(car.speed).toBeGreaterThan(TUNING.maxSpeed * 0.95);
  });
  it('achteruit is begrensd', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: -1 }, 60 * 20);
    expect(car.speed).toBeLessThan(0);
    expect(-car.speed).toBeLessThanOrEqual(TUNING.maxReverse + 1e-6);
  });
  it('heading 0 rijdt naar -z (noord)', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 60);
    expect(car.z).toBeLessThan(-1);
    expect(Math.abs(car.x)).toBeLessThan(0.01);
  });
  it('sturen zonder snelheid verandert heading niet', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, steer: 1 }, 60);
    expect(car.heading).toBeCloseTo(0);
  });
  it('sturen met snelheid draait heading', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 60);
    run(car, { ...idle, throttle: 1, steer: 1 }, 60);
    expect(car.heading).toBeGreaterThan(0.2);
  });
  it('loslaten remt af door rolweerstand', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 120);
    const v = car.speed;
    run(car, idle, 120);
    expect(car.speed).toBeLessThan(v);
    expect(car.speed).toBeGreaterThan(0);
  });
  it('handrem remt harder dan loslaten', () => {
    const a = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 120);
    const b = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 120);
    run(a, idle, 60);
    run(b, { ...idle, handbrake: true }, 60);
    expect(b.speed).toBeLessThan(a.speed);
  });
  it('prevX/prevZ bewaren de vorige positie', () => {
    const car = run(createCar({ x: 0, z: 0, heading: 0 }), { ...idle, throttle: 1 }, 30);
    const { x, z } = car;
    stepCar(car, { ...idle, throttle: 1 }, dt);
    expect(car.prevX).toBe(x);
    expect(car.prevZ).toBe(z);
  });
  it('carCorners geeft rechthoek 4,2 × 1,9 rond het midden', () => {
    const c = carCorners({ x: 10, z: 20, heading: 0 });
    expect(c).toHaveLength(4);
    const xs = c.map((p) => p[0]), zs = c.map((p) => p[1]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(1.9);
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(4.2);
  });
});
```

- [ ] **Step 2: Run, verwacht FAIL** — `npx vitest run tests/car.test.js`

- [ ] **Step 3: Implementeer car.js**

```js
export const TUNING = {
  accel: 9,          // m/s² bij vol gas
  brake: 14,         // m/s² bij gas tegen rijrichting in
  drag: 0.35,        // rolweerstand (fractie/s)
  handbrakeDrag: 2.5,
  maxSpeed: 28,
  maxReverse: 8,
  maxSteer: 0.61,    // 35°
  steerSpeed: 6,     // hoe snel steer naar input gaat (per s)
  wheelbase: 2.6,
  grip: 6,           // afbouw laterale snelheid (per s)
  handbrakeGrip: 1.5,
  length: 4.2,
  width: 1.9,
};

export function createCar(spawn) {
  return { x: spawn.x, z: spawn.z, heading: spawn.heading ?? 0, speed: 0, lateral: 0, steer: 0, prevX: spawn.x, prevZ: spawn.z };
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function stepCar(car, input, dt, T = TUNING) {
  car.prevX = car.x;
  car.prevZ = car.z;

  // gas / rem
  const throttle = clamp(input.throttle ?? 0, -1, 1);
  const braking = throttle !== 0 && Math.sign(throttle) !== Math.sign(car.speed) && car.speed !== 0;
  car.speed += throttle * (braking ? T.brake : T.accel) * dt;

  // weerstand
  const drag = input.handbrake ? T.handbrakeDrag : T.drag;
  car.speed -= car.speed * drag * dt;
  if (Math.abs(car.speed) < 0.02 && throttle === 0) car.speed = 0;
  car.speed = clamp(car.speed, -T.maxReverse, T.maxSpeed);

  // sturen (minder uitslag bij hoge snelheid)
  const target = clamp(input.steer ?? 0, -1, 1) * T.maxSteer / (1 + Math.abs(car.speed) / 20);
  car.steer += (target - car.steer) * clamp(T.steerSpeed * dt, 0, 1);
  if (Math.abs(car.speed) > 0.01) {
    car.heading += (car.speed / T.wheelbase) * Math.tan(car.steer) * dt;
  }

  // drift: deel van de draai wordt zijwaartse snelheid
  const grip = input.handbrake ? T.handbrakeGrip : T.grip;
  car.lateral += car.speed * Math.tan(car.steer) * 0.15 * dt * 60 * (input.handbrake ? 1 : 0.3);
  car.lateral -= car.lateral * clamp(grip * dt, 0, 1);

  // positie: heading 0 = -z, rechtsom positief
  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
  const rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  car.x += (fx * car.speed + rx * car.lateral) * dt;
  car.z += (fz * car.speed + rz * car.lateral) * dt;
  return car;
}

export function carCorners(car, T = TUNING) {
  const hl = T.length / 2, hw = T.width / 2;
  const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
  const rx = Math.cos(car.heading), rz = Math.sin(car.heading);
  const pt = (f, r) => [car.x + fx * f + rx * r, car.z + fz * f + rz * r];
  return [pt(hl, -hw), pt(hl, hw), pt(-hl, hw), pt(-hl, -hw)];
}
```

- [ ] **Step 4: Run, verwacht PASS** — `npx vitest run tests/car.test.js` → 10 passed. Als "sturen met snelheid" te weinig draait: controleer dat `steerSpeed × dt` niet 0 wordt en dat `maxSteer` 0.61 is.

- [ ] **Step 5: Commit**

```bash
git add src/lib/car.js tests/car.test.js
git commit -m "feat: arcade-autofysica met drift en handrem"
```

---

### Task 6: Botsingsgrid

**Files:**
- Create: `src/lib/collision.js`, `tests/collision.test.js`

**Interfaces:**
- Consumes: `rectIntersectsPolygon`, `bboxOf` (Task 2); `carCorners` (Task 5).
- Produces: `createGrid(polygons, cellSize = 50) → grid`, `queryGrid(grid, corners) → polygon[]` (kandidaten), `findCollision(grid, car) → polygon | null`, `resolveCollision(car, polygon)` (zet terug op prev en keert snelheid × -0,3; zet lateral op 0).

- [ ] **Step 1: Failing tests**

`tests/collision.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { createGrid, queryGrid, findCollision, resolveCollision } from '../src/lib/collision.js';
import { createCar, stepCar, carCorners } from '../src/lib/car.js';

const block = (x0, z0, s) => [[x0, z0], [x0 + s, z0], [x0 + s, z0 + s], [x0, z0 + s], [x0, z0]];

describe('collision', () => {
  const polys = [block(100, 100, 20), block(-500, -500, 20), block(0, -40, 10)];
  const grid = createGrid(polys, 50);

  it('queryGrid geeft alleen polygonen in de buurt', () => {
    const near = queryGrid(grid, carCorners({ x: 105, z: 95, heading: 0 }));
    expect(near).toContain(polys[0]);
    expect(near).not.toContain(polys[1]);
  });
  it('findCollision null in de vrije ruimte', () => {
    expect(findCollision(grid, { x: 0, z: 0, heading: 0 })).toBeNull();
  });
  it('findCollision vindt polygon waar de auto in staat', () => {
    expect(findCollision(grid, { x: 110, z: 110, heading: 0.3 })).toBe(polys[0]);
  });
  it('auto die naar noorden rijdt botst op blok bij z=-40 en wordt teruggezet', () => {
    const car = createCar({ x: 5, z: 0, heading: 0 });
    let hit = null;
    for (let i = 0; i < 600 && !hit; i++) {
      stepCar(car, { throttle: 1, steer: 0, handbrake: false }, 1 / 60);
      hit = findCollision(grid, car);
      if (hit) resolveCollision(car, hit);
    }
    expect(hit).toBe(polys[2]);
    expect(car.z).toBeGreaterThan(-30 + 2.1 - 0.5); // voorkant net voor het blok
    expect(car.speed).toBeLessThan(0);
    expect(findCollision(grid, car)).toBeNull();
  });
  it('polygon op celgrens zit in beide cellen', () => {
    const g = createGrid([block(45, 45, 10)], 50);
    expect(queryGrid(g, [[40, 40], [42, 40], [42, 42], [40, 42]])).toHaveLength(1);
    expect(queryGrid(g, [[58, 58], [60, 58], [60, 60], [58, 60]])).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run, verwacht FAIL**

- [ ] **Step 3: Implementeer collision.js**

```js
import { rectIntersectsPolygon, bboxOf } from './polygon.js';
import { carCorners } from './car.js';

const key = (cx, cz) => `${cx},${cz}`;

export function createGrid(polygons, cellSize = 50) {
  const cells = new Map();
  for (const poly of polygons) {
    const b = bboxOf(poly);
    for (let cx = Math.floor(b.minX / cellSize); cx <= Math.floor(b.maxX / cellSize); cx++) {
      for (let cz = Math.floor(b.minZ / cellSize); cz <= Math.floor(b.maxZ / cellSize); cz++) {
        const k = key(cx, cz);
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(poly);
      }
    }
  }
  return { cells, cellSize };
}

export function queryGrid(grid, corners) {
  const b = bboxOf(corners);
  const out = new Set();
  for (let cx = Math.floor(b.minX / grid.cellSize); cx <= Math.floor(b.maxX / grid.cellSize); cx++) {
    for (let cz = Math.floor(b.minZ / grid.cellSize); cz <= Math.floor(b.maxZ / grid.cellSize); cz++) {
      for (const p of grid.cells.get(key(cx, cz)) ?? []) out.add(p);
    }
  }
  return [...out];
}

export function findCollision(grid, car) {
  const corners = carCorners(car);
  for (const poly of queryGrid(grid, corners)) {
    if (rectIntersectsPolygon(corners, poly)) return poly;
  }
  return null;
}

export function resolveCollision(car) {
  car.x = car.prevX;
  car.z = car.prevZ;
  car.speed *= -0.3;
  car.lateral = 0;
}
```

- [ ] **Step 4: Run, verwacht PASS** — `npx vitest run tests/collision.test.js`

- [ ] **Step 5: Test voor dubbele botsing (Review Focus 3)**

Voeg toe aan `tests/collision.test.js`:
```js
it('hoek tussen twee blokken: één terugzetting, auto komt vrij', () => {
  const g = createGrid([block(0, -40, 10), block(10, -40, 10)], 50);
  const car = createCar({ x: 10, z: 0, heading: 0 });
  for (let i = 0; i < 600; i++) {
    stepCar(car, { throttle: 1, steer: 0, handbrake: false }, 1 / 60);
    const hit = findCollision(g, car);
    if (hit) { resolveCollision(car, hit); break; }
  }
  expect(findCollision(g, car)).toBeNull();
  expect(car.speed).toBeLessThan(0);
});
```
Run: `npx vitest run tests/collision.test.js` → PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/collision.js tests/collision.test.js
git commit -m "feat: botsingsgrid en botsingsafhandeling voor de auto"
```

---

### Task 7: Materialen en wereld-meshes

**Files:**
- Create: `src/materials.js`, `src/world.js`

**Interfaces:**
- Consumes: `city.json`-structuur (Task 4).
- Produces: `buildWorld(city, THREE) → {group, collisionPolygons}`; `materials.js` exporteert `buildingMaterialFor(id)`, `ROAD_COLORS`, `cobbleTexture()`.

Geen Vitest hier (WebGL). Visuele controle in Task 10.

- [ ] **Step 1: materials.js**

```js
import * as THREE from 'three';

const BRICK_PALETTE = ['#8a4b32', '#9b5a3c', '#7a3f2b', '#b0714f', '#c9b79c', '#e2d8c3', '#6e4a3a', '#a86a4a'];
const buildingMats = BRICK_PALETTE.map((c) => new THREE.MeshLambertMaterial({ color: c }));

export function buildingMaterialIndex(id) { return id % BRICK_PALETTE.length; }
export function buildingMaterialFor(id) { return buildingMats[buildingMaterialIndex(id)]; }
export const BUILDING_MATERIALS = buildingMats;

export const ROAD_COLORS = { road: '#3a3a3c', pedestrian: '#b9a78a', cycleway: '#8c3b2e' };
export const GROUND_COLOR = '#cfc6b4';
export const WATER_COLOR = '#2f6f7a';
export const GREEN_COLOR = '#5f8f4a';

export function cobbleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6b6560';
  g.fillRect(0, 0, 256, 256);
  const size = 16;
  for (let y = 0; y < 256; y += size) {
    for (let x = 0; x < 256; x += size) {
      const off = (y / size) % 2 ? size / 2 : 0;
      const shade = 110 + Math.floor(Math.random() * 40);
      g.fillStyle = `rgb(${shade},${shade - 8},${shade - 14})`;
      g.fillRect(x + off + 1, y + 1, size - 2, size - 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.25, 0.25); // 1 textuur per 4 m
  return tex;
}
```

- [ ] **Step 2: world.js**

```js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BUILDING_MATERIALS, buildingMaterialIndex, ROAD_COLORS, GROUND_COLOR, WATER_COLOR, GREEN_COLOR, cobbleTexture } from './materials.js';

function shapeFromRing(ring) {
  const s = new THREE.Shape();
  ring.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  return s;
}

/** Vlakke polygon op hoogte y; Shape ligt in XY, we draaien naar XZ. */
function flatPolygon(ring, y, material) {
  const geo = new THREE.ShapeGeometry(shapeFromRing(ring));
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  return geo;
}

/** Strook met breedte langs polyline, als losse quads per segment. */
function stripGeometry(points, width, y) {
  const geos = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const nx = (-dz / len) * width / 2, nz = (dx / len) * width / 2;
    const geo = new THREE.BufferGeometry();
    const v = new Float32Array([
      ax + nx, y, az + nz,  bx + nx, y, bz + nz,  bx - nx, y, bz - nz,
      ax + nx, y, az + nz,  bx - nx, y, bz - nz,  ax - nx, y, az - nz,
    ]);
    geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
    geo.computeVertexNormals();
    geos.push(geo);
    // rond knooppunt dicht
    const cap = new THREE.CircleGeometry(width / 2, 8);
    cap.rotateX(-Math.PI / 2);
    cap.translate(bx, y, bz);
    geos.push(cap);
  }
  return geos;
}

function extrudeBuilding(footprint, height) {
  const geo = new THREE.ExtrudeGeometry(shapeFromRing(footprint), { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function merged(geos, material) {
  if (!geos.length) return null;
  const m = new THREE.Mesh(mergeGeometries(geos, false), material);
  m.receiveShadow = true;
  return m;
}

export function buildWorld(city) {
  const group = new THREE.Group();
  const b = city.bounds;

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(b.maxX - b.minX + 400, b.maxZ - b.minZ + 400),
    new THREE.MeshLambertMaterial({ color: GROUND_COLOR }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2);
  ground.receiveShadow = true;
  group.add(ground);

  group.add(merged(city.green.map((g) => flatPolygon(g.polygon, 0.01)), new THREE.MeshLambertMaterial({ color: GREEN_COLOR })));

  const waterMat = new THREE.MeshLambertMaterial({ color: WATER_COLOR, transparent: true, opacity: 0.9 });
  const waterGeos = [];
  for (const w of city.water) {
    if (w.polygon) waterGeos.push(flatPolygon(w.polygon, -0.3));
    else waterGeos.push(...stripGeometry(w.line, w.width, -0.3));
  }
  group.add(merged(waterGeos, waterMat));

  const cobble = new THREE.MeshLambertMaterial({ map: cobbleTexture() });
  group.add(merged(city.plazas.map((p) => flatPolygon(p.polygon, 0.015)), cobble));

  for (const kind of ['road', 'pedestrian', 'cycleway']) {
    const geos = city.roads.filter((r) => r.group === kind).flatMap((r) => stripGeometry(r.points, r.width, kind === 'road' ? 0.02 : 0.018));
    group.add(merged(geos, new THREE.MeshLambertMaterial({ color: ROAD_COLORS[kind] })));
  }

  const byMat = BUILDING_MATERIALS.map(() => []);
  const collisionPolygons = [];
  for (const bld of city.buildings) {
    collisionPolygons.push(bld.footprint);
    if (bld.landmark) continue; // landmarks.js plaatst deze
    byMat[buildingMaterialIndex(bld.id)].push(extrudeBuilding(bld.footprint, bld.height));
  }
  byMat.forEach((geos, i) => {
    const m = merged(geos, BUILDING_MATERIALS[i]);
    if (m) { m.castShadow = true; group.add(m); }
  });
  for (const w of city.water) if (w.polygon) collisionPolygons.push(w.polygon);

  group.children = group.children.filter(Boolean);
  return { group, collisionPolygons };
}
```

Let op: `flatPolygon` en `extrudeBuilding` gebruiken `-z` als Y van de Shape en draaien dan met `rotateX(-π/2)`; dat levert z terug met het juiste teken. Controleer in Task 10 dat de Martinitoren ten noordoosten van de spawn staat (rechtsboven op de minimap).

- [ ] **Step 3: Commit**

```bash
git add src/materials.js src/world.js
git commit -m "feat: wereld-meshes uit city.json met gemergede gebouwen"
```

---

### Task 8: Landmarks

**Files:**
- Create: `src/landmarks.js`

**Interfaces:**
- Consumes: `city.buildings[].landmark`, `centroid` (Task 2).
- Produces: `buildLandmarks(city) → THREE.Group`. Fallback-coördinaten (meters t.o.v. Grote Markt, uit projectie van bekende lat/lon):

| id | lat, lon | fallback x, z |
|---|---|---|
| martinitoren | 53.2194, 6.5683 | 120, 0 |
| martinikerk | 53.2196, 6.5690 | 167, -22 |
| forum | 53.2176, 6.5688 | 153, 200 |
| academiegebouw | 53.2193, 6.5629 | -240, 11 |
| aakerk | 53.2172, 6.5620 | -300, 245 |
| stadhuis | 53.2188, 6.5660 | -33, 67 |

- [ ] **Step 1: landmarks.js**

```js
import * as THREE from 'three';
import { centroid } from './lib/polygon.js';
import { project } from './lib/coords.js';

const FALLBACK = {
  martinitoren: [53.2194, 6.5683], martinikerk: [53.2196, 6.5690], forum: [53.2176, 6.5688],
  academiegebouw: [53.2193, 6.5629], aakerk: [53.2172, 6.5620], stadhuis: [53.2188, 6.5660],
};

const mat = (color) => new THREE.MeshLambertMaterial({ color });
const M = {
  brickYellow: mat('#c9a86a'), brickRed: mat('#8a4b32'), concrete: mat('#d9d9d4'),
  white: mat('#f1ede4'), roofGreen: mat('#3f7d5a'), slate: mat('#4a4f5a'),
};

function shapeFromRing(ring) {
  const s = new THREE.Shape();
  ring.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  return s;
}
function extrude(ring, height, material, scaleTop = 1) {
  const geo = new THREE.ExtrudeGeometry(shapeFromRing(ring), { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  return m;
}
function box(w, h, d, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  return m;
}
function spire(radius, h, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(radius, h, 4), material);
  m.position.set(x, y + h / 2, z);
  m.rotation.y = Math.PI / 4;
  return m;
}

/** Martinitoren: vier trappen, 97 m totaal. */
function martinitoren(x, z) {
  const g = new THREE.Group();
  g.add(box(20, 40, 20, M.brickYellow, x, 0, z));
  g.add(box(15, 25, 15, M.brickYellow, x, 40, z));
  g.add(box(10, 17, 10, M.brickYellow, x, 65, z));
  g.add(spire(7, 15, M.roofGreen, x, 82, z));
  return g;
}
function withFootprint(ring, height, material, extra = () => []) {
  const g = new THREE.Group();
  g.add(extrude(ring, height, material));
  const [cx, cz] = centroid(ring);
  for (const m of extra(cx, cz)) g.add(m);
  return g;
}

const BUILDERS = {
  martinitoren: (ring, x, z) => martinitoren(x, z),
  martinikerk: (ring) => withFootprint(ring, 25, M.brickRed, (cx, cz) => [box(14, 6, 60, M.slate, cx, 25, cz)]),
  forum: (ring) => {
    const g = withFootprint(ring, 45, M.concrete);
    g.children[0].scale.set(1, 1, 1);
    const [cx, cz] = centroid(ring);
    g.add(box(28, 12, 28, M.concrete, cx, 45, cz)); // dakterras-blok
    return g;
  },
  academiegebouw: (ring) => withFootprint(ring, 20, M.brickRed, (cx, cz) => [
    box(6, 12, 6, M.brickRed, cx - 10, 20, cz), box(6, 12, 6, M.brickRed, cx + 10, 20, cz),
    spire(4, 6, M.roofGreen, cx - 10, 32, cz), spire(4, 6, M.roofGreen, cx + 10, 32, cz),
  ]),
  aakerk: (ring) => withFootprint(ring, 22, M.brickYellow, (cx, cz) => [
    box(12, 54, 12, M.brickYellow, cx - 20, 0, cz), spire(8, 22, M.roofGreen, cx - 20, 54, cz),
  ]),
  stadhuis: (ring) => withFootprint(ring, 18, M.white, (cx, cz) => {
    const pillars = [];
    for (let i = -3; i <= 3; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 10, 10), M.white);
      p.position.set(cx + i * 3, 5, cz - 14);
      pillars.push(p);
    }
    return pillars;
  }),
};

export function buildLandmarks(city) {
  const group = new THREE.Group();
  const byId = new Map(city.buildings.filter((b) => b.landmark).map((b) => [b.landmark, b]));
  for (const id of Object.keys(BUILDERS)) {
    const b = byId.get(id);
    let ring, x, z;
    if (b) {
      ring = b.footprint;
      [x, z] = centroid(ring);
    } else {
      console.warn(`landmark ${id} niet in city.json; fallback-positie gebruikt`);
      ({ x, z } = project(...FALLBACK[id]));
      const s = 10;
      ring = [[x - s, z - s], [x + s, z - s], [x + s, z + s], [x - s, z + s], [x - s, z - s]];
    }
    group.add(BUILDERS[id](ring, x, z));
  }
  return group;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/landmarks.js
git commit -m "feat: handgemaakte landmarks Martinitoren, Forum, Academiegebouw, Der Aa-kerk, Stadhuis"
```

---

### Task 9: Input, camera, HUD

**Files:**
- Create: `src/input.js`, `src/camera.js`, `src/hud.js`

**Interfaces:**
- Produces: `createInput() → {read(): {throttle, steer, handbrake}, consumeRespawn(): bool}`; `createChaseCamera(camera) → {update(car, dt)}`; `createHud(city) → {update(car)}`.

- [ ] **Step 1: input.js**

```js
export function createInput(target = window) {
  const down = new Set();
  let respawn = false;
  target.addEventListener('keydown', (e) => {
    down.add(e.code);
    if (e.code === 'KeyR') respawn = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  });
  target.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => down.clear());
  const any = (...codes) => codes.some((c) => down.has(c));
  return {
    read() {
      const throttle = (any('KeyW', 'ArrowUp') ? 1 : 0) - (any('KeyS', 'ArrowDown') ? 1 : 0);
      const steer = (any('KeyD', 'ArrowRight') ? 1 : 0) - (any('KeyA', 'ArrowLeft') ? 1 : 0);
      return { throttle, steer, handbrake: any('Space') };
    },
    consumeRespawn() { const r = respawn; respawn = false; return r; },
  };
}
```

- [ ] **Step 2: camera.js**

```js
import * as THREE from 'three';

export function createChaseCamera(camera, { back = 7, up = 3.5, lookUp = 1, lerp = 0.1 } = {}) {
  const target = new THREE.Vector3();
  const desired = new THREE.Vector3();
  let first = true;
  return {
    update(car) {
      const fx = Math.sin(car.heading), fz = -Math.cos(car.heading);
      desired.set(car.x - fx * back, up, car.z - fz * back);
      if (first) { camera.position.copy(desired); first = false; }
      else camera.position.lerp(desired, lerp);
      target.set(car.x, lookUp, car.z);
      camera.lookAt(target);
    },
  };
}
```

- [ ] **Step 3: hud.js**

```js
export function createHud(city, { range = 220 } = {}) {
  const speedEl = document.getElementById('speed');
  const canvas = document.getElementById('minimap');
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const scale = W / (range * 2);

  return {
    update(car) {
      speedEl.textContent = `${Math.round(Math.abs(car.speed) * 3.6)} km/u`;
      g.clearRect(0, 0, W, H);
      g.save();
      g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, Math.PI * 2); g.clip();
      g.fillStyle = '#1d1f22'; g.fillRect(0, 0, W, H);
      g.translate(W / 2, H / 2);
      g.rotate(-car.heading);
      g.translate(-car.x * scale, -car.z * scale);

      g.fillStyle = '#2f6f7a';
      for (const w of city.water) {
        if (!w.polygon) continue;
        g.beginPath();
        w.polygon.forEach(([x, z], i) => (i ? g.lineTo(x * scale, z * scale) : g.moveTo(x * scale, z * scale)));
        g.fill();
      }
      g.strokeStyle = '#d8d2c4'; g.lineCap = 'round';
      for (const r of city.roads) {
        if (r.group !== 'road') continue;
        g.lineWidth = Math.max(1, r.width * scale);
        g.beginPath();
        r.points.forEach(([x, z], i) => (i ? g.lineTo(x * scale, z * scale) : g.moveTo(x * scale, z * scale)));
        g.stroke();
      }
      g.fillStyle = '#f0c040';
      for (const b of city.buildings) {
        if (!b.landmark) continue;
        const [x, z] = b.footprint[0];
        g.beginPath(); g.arc(x * scale, z * scale, 3, 0, Math.PI * 2); g.fill();
      }
      g.restore();

      g.save();
      g.translate(W / 2, H / 2);
      g.fillStyle = '#ff4d4d';
      g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(-5, 6); g.closePath(); g.fill();
      g.restore();
    },
  };
}
```

- [ ] **Step 4: Commit**

```bash
git add src/input.js src/camera.js src/hud.js
git commit -m "feat: toetsenbordinput, chase-camera en HUD met minimap"
```

---

### Task 10: main.js en game-loop, eerste visuele controle

**Files:**
- Create: `src/main.js`

**Interfaces:**
- Consumes: alles uit Task 5–9.

- [ ] **Step 1: main.js**

```js
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { buildLandmarks } from './landmarks.js';
import { createInput } from './input.js';
import { createChaseCamera } from './camera.js';
import { createHud } from './hud.js';
import { createCar, stepCar } from './lib/car.js';
import { createGrid, findCollision, resolveCollision } from './lib/collision.js';

const FIXED_DT = 1 / 60;

function showError(msg) {
  const el = document.getElementById('error');
  el.style.display = 'grid';
  el.textContent = msg;
}

async function loadCity() {
  const res = await fetch('./city.json');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function makeCarMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 4.2), new THREE.MeshLambertMaterial({ color: '#e63946' }));
  body.position.y = 0.6; body.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 2.0), new THREE.MeshLambertMaterial({ color: '#2b2d42' }));
  roof.position.set(0, 1.3, -0.2);
  g.add(body, roof);
  return g;
}

async function main() {
  let city;
  try { city = await loadCity(); }
  catch (e) { showError(`Kaart kon niet laden (${e.message}). Draai: npm run build:city`); return; }

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  document.getElementById('app').appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9fc5e8');
  scene.fog = new THREE.Fog('#9fc5e8', 300, 900);
  scene.add(new THREE.HemisphereLight('#ffffff', '#6b6b6b', 0.9));
  const sun = new THREE.DirectionalLight('#fff4e0', 1.1);
  sun.position.set(200, 300, 100);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -400;
  sun.shadow.camera.right = sun.shadow.camera.top = 400;
  sun.shadow.camera.far = 1200;
  scene.add(sun);

  const { group: world, collisionPolygons } = buildWorld(city);
  scene.add(world);
  scene.add(buildLandmarks(city));
  const grid = createGrid(collisionPolygons, 50);

  const car = createCar(city.spawn);
  const carMesh = makeCarMesh();
  scene.add(carMesh);

  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.5, 2000);
  const chase = createChaseCamera(camera);
  const input = createInput();
  const hud = createHud(city);
  const b = city.bounds;

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });

  let last = performance.now(), acc = 0;
  function frame(now) {
    acc += Math.min((now - last) / 1000, 0.1);
    last = now;
    if (input.consumeRespawn()) Object.assign(car, createCar(city.spawn));
    const inp = input.read();
    while (acc >= FIXED_DT) {
      stepCar(car, inp, FIXED_DT);
      const hit = findCollision(grid, car);
      if (hit) resolveCollision(car, hit);
      car.x = Math.min(b.maxX, Math.max(b.minX, car.x));
      car.z = Math.min(b.maxZ, Math.max(b.minZ, car.z));
      acc -= FIXED_DT;
    }
    carMesh.position.set(car.x, 0, car.z);
    carMesh.rotation.y = -car.heading;
    chase.update(car);
    hud.update(car);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main();
```

Let op de auto-rotatie: Three.js draait positief tegen de klok in rond +Y gezien van boven, onze heading is rechtsom; daarom `rotation.y = -car.heading`. De BoxGeometry-lengte ligt langs z; heading 0 kijkt naar -z. Als de auto zijwaarts lijkt te rijden in Step 3: controleer dit teken eerst.

- [ ] **Step 2: Start dev-server en open in browser**

Run: `npm run dev` en open de URL. Verwacht: stad zichtbaar, auto op spawn, WASD rijdt, botsen tegen gebouw werkt, minimap draait mee, snelheid in km/u.

- [ ] **Step 3: Controleer oriëntatie**

Rijd van de spawn naar het oosten (D ingedrukt tot heading ≈ 90°, dan W). Verwacht: Martinitoren komt dichterbij. Op de minimap staat de Martinitoren-stip rechts van het midden bij heading 0. Als de stad gespiegeld is: in `world.js` en `landmarks.js` staat `s.lineTo(x, -z)`; controleer dat het `-z` is en dat `rotateX(-Math.PI/2)` gebruikt wordt.

- [ ] **Step 4: Controleer foutpad (Review Focus 5)**

Run: `mv public/city.json public/city.json.bak`, herlaad. Verwacht: tekst "Kaart kon niet laden (HTTP 404). Draai: npm run build:city" in het midden. Dan `mv public/city.json.bak public/city.json`.

- [ ] **Step 5: Draw calls meten**

Voeg tijdelijk in `frame` toe: `if (now % 2000 < 20) console.log('calls', renderer.info.render.calls);`. Verwacht onder 300. Verwijder de regel daarna.

- [ ] **Step 6: Commit**

```bash
git add src/main.js
git commit -m "feat: game-loop met vaste fysica-stap, botsingen en respawn"
```

---

### Task 11: Afstemmen rijgevoel en landmarkposities

**Files:**
- Modify: `src/lib/car.js` (TUNING), `src/landmarks.js`, `scripts/build-city.mjs` (LANDMARKS-namen indien nodig)

- [ ] **Step 1: Controleer landmark-namen in de data**

Run: `grep -ho 'k="name" v="[^"]*"' .cache/osm/*.osm | sort -u | grep -iE 'martini|forum|academie|aa-kerk|a-kerk|stadhuis'`
Pas `LANDMARKS` in `scripts/build-city.mjs` aan op de exacte OSM-spelling, draai `npm run build:city` opnieuw, controleer in de console dat er geen "landmark niet gevonden"-waarschuwing meer is.

- [ ] **Step 2: Rij een ronde en stel TUNING af**

Doel: Grote Markt → Vismarkt → Der Aa-kerk in één vloeiende rit zonder vastlopen. Draai aan `accel` (te traag → 11), `grip` (te glad → 8), `maxSteer/steerSpeed` (te scherp bij hoge snelheid → deler `/20` naar `/15`). Houd `maxSpeed` 28.

- [ ] **Step 3: Draai alle tests**

Run: `npm test`
Expected: alle tests PASS. Als de TUNING-wijziging een car-test breekt (bijv. "sturen met snelheid draait heading" onder 0.2), pas de drempel in de test aan met uitleg in de commit.

- [ ] **Step 4: Commit**

```bash
git add src/lib/car.js src/landmarks.js scripts/build-city.mjs public/city.json
git commit -m "tune: rijgevoel en landmark-namen afgestemd op OSM-data"
```

---

### Task 12: Playwright-screenshots en README

**Files:**
- Create: `scripts/screenshots.mjs`, `README.md`, `docs/screenshots/.gitkeep`

- [ ] **Step 1: Installeer Chromium voor Playwright**

Run: `npx playwright install chromium`

- [ ] **Step 2: scripts/screenshots.mjs**

```js
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const spots = [
  { name: 'spawn', keys: [] },
  { name: 'oost-naar-martini', keys: [['KeyD', 900], ['KeyW', 3500]] },
  { name: 'west-naar-academie', keys: [['KeyA', 900], ['KeyW', 5000]] },
];

const server = spawn('npx', ['vite', '--port', '5179', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
await mkdir('docs/screenshots', { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const spot of spots) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto('http://localhost:5179/');
    await page.waitForSelector('canvas');
    await page.waitForTimeout(1500);
    for (const [key, ms] of spot.keys) {
      await page.keyboard.down(key);
      await page.waitForTimeout(ms);
      await page.keyboard.up(key);
    }
    await page.waitForTimeout(500);
    await page.screenshot({ path: `docs/screenshots/${spot.name}.png` });
    console.log(`screenshot: docs/screenshots/${spot.name}.png`);
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
```

- [ ] **Step 3: Draai en bekijk**

Run: `npm run screenshots`
Open de drie PNG's. Verwacht: herkenbare stad, Martinitoren in beeld op de tweede, Academiegebouw op de derde. Bij zwart beeld: WebGL in headless werkt niet; probeer `chromium.launch({ headless: false })` of accepteer handmatige screenshots.

- [ ] **Step 4: README.md**

```markdown
# GTA Groningen

Rijd met een auto door de Groningse binnenstad, opgebouwd uit OpenStreetMap-data.

## Draaien

    npm install
    npm run build:city   # haalt OSM-data op en bakt public/city.json (eenmalig)
    npm run dev          # open de getoonde URL

Besturing: WASD of pijltjes, spatie handrem, R respawn.

## Ontwikkelen

    npm test             # Vitest: projectie, classificatie, polygonen, auto, botsing
    npm run screenshots  # Playwright-screenshots in docs/screenshots/
    npm run build        # statische build in dist/ (GitHub Pages-klaar, base './')

Spec en plan: `docs/superpowers/`. Kaartdata © OpenStreetMap-bijdragers, ODbL.
```

- [ ] **Step 5: Productiebuild controleren**

Run: `npm run build && npx vite preview --port 5180` en open de URL. Verwacht: zelfde beeld als dev.

- [ ] **Step 6: Commit**

```bash
git add scripts/screenshots.mjs README.md docs/screenshots
git commit -m "docs: README en Playwright-screenshots"
```

---

## Self-review

- **Spec coverage:** pipeline (T4), coords (T1), classificatie (T3), polygonen (T2), wereld (T7), landmarks (T8), auto (T5), botsing (T6), camera/HUD/input (T9), loop en foutpad (T10), afstemming en prestatie (T10 stap 5, T11), tests en screenshots (T12). Kinderkopjes-plein: T7 `cobbleTexture`. Schaduwen laag niveau: T10 shadowMap. Buiten bounds clampen: T10. Nooit half city.json: T4 tmp+rename.
- **Type consistency:** `city.roads[].group` (road/pedestrian/cycleway) wordt in T4 gezet en in T7 en T9 gelezen; `kind` bevat de ruwe highway-waarde. `car.heading` 0 = -z in T5, T9 (camera), T10 (`rotation.y = -heading`). `landmark`-ids identiek in T4 `LANDMARKS` en T8 `BUILDERS`.
- **Review Focus:** 1 → T4 test "onbekende node"; 2 → T3 parseFirstNumber-tests; 3 → T6 stap 5; 4 → T4 spawn-test en `findSpawn`; 5 → T10 stap 4.

---

### Task 13: Straatnaambord in de HUD

Toegevoegd op verzoek van de gebruiker tijdens uitvoering: "zorg dat wanneer je ergens rijdt er een straatnaambordje zoals het ontwerp van NL in beeld komt zodat je weet waar je rijdt".

**Files:**
- Create: `src/lib/nearestRoad.js`, `tests/nearestRoad.test.js`
- Modify: `index.html` (bord-element + CSS), `src/hud.js` (bord bijwerken), `src/main.js` (geen wijziging nodig als hud.update(car) het zelf doet)

**Interfaces:**
- Consumes: `city.roads[{name, group, points}]`, `car.x/z`.
- Produces: `createRoadIndex(roads, cellSize = 50) → index`, `nearestRoadName(index, x, z, maxDist = 12) → string | null`. Alleen wegen met een `name` tellen mee; alle groups (road, pedestrian, cycleway), want de Herestraat is pedestrian.

**Ontwerp van het bord (Nederlands straatnaambord):** rechthoek, achtergrond `#0a3d91` (verkeersblauw), witte tekst in vette schreefloze kapitalen, witte rand van 3 px met daarbinnen 2 px blauw en dan nog een dunne witte lijn (dubbele rand), licht afgeronde hoeken (4 px), hoogte ca. 44 px, breedte past zich aan de tekst aan, bovenaan in het midden van het scherm met 24 px marge. Verdwijnt met fade (opacity-transition 200 ms) als er geen weg binnen 12 m is. Tekst wisselt pas als de nieuwe naam twee opeenvolgende updates hetzelfde is (hysterese tegen flikkeren op kruisingen). Bijwerken elke 6 frames (10×/s) volstaat.

- [ ] **Step 1: Failing tests**

`tests/nearestRoad.test.js`:
```js
import { describe, it, expect } from 'vitest';
import { createRoadIndex, nearestRoadName } from '../src/lib/nearestRoad.js';

const roads = [
  { id: 1, group: 'road', name: 'Oude Boteringestraat', points: [[0, 0], [0, -100]] },
  { id: 2, group: 'pedestrian', name: 'Herestraat', points: [[50, 0], [50, 100]] },
  { id: 3, group: 'road', name: null, points: [[200, 0], [300, 0]] },
  { id: 4, group: 'cycleway', name: 'Fietspad', points: [[-500, -500], [-500, -400]] },
];
const idx = createRoadIndex(roads, 50);

describe('nearestRoadName', () => {
  it('vindt de dichtstbijzijnde benoemde weg', () => {
    expect(nearestRoadName(idx, 2, -50)).toBe('Oude Boteringestraat');
    expect(nearestRoadName(idx, 48, 50)).toBe('Herestraat');
  });
  it('negeert wegen zonder naam', () => {
    expect(nearestRoadName(idx, 250, 1)).toBeNull();
  });
  it('geeft null buiten maxDist', () => {
    expect(nearestRoadName(idx, 20, -50, 12)).toBeNull();
    expect(nearestRoadName(idx, 20, -50, 25)).toBe('Oude Boteringestraat');
  });
  it('meet afstand tot het segment, niet tot de eindpunten', () => {
    expect(nearestRoadName(idx, 1, -50)).toBe('Oude Boteringestraat');
    expect(nearestRoadName(idx, 1, -150)).toBeNull();
  });
  it('werkt over celgrenzen', () => {
    expect(nearestRoadName(idx, -499, -450)).toBe('Fietspad');
  });
});
```

- [ ] **Step 2: Run, verwacht FAIL** — `npx vitest run tests/nearestRoad.test.js`

- [ ] **Step 3: Implementeer src/lib/nearestRoad.js**

```js
const key = (cx, cz) => `${cx},${cz}`;

/** Segment-index per gridcel; alleen wegen met naam. */
export function createRoadIndex(roads, cellSize = 50) {
  const cells = new Map();
  for (const r of roads) {
    if (!r.name) continue;
    for (let i = 0; i < r.points.length - 1; i++) {
      const seg = { name: r.name, a: r.points[i], b: r.points[i + 1] };
      const minX = Math.min(seg.a[0], seg.b[0]), maxX = Math.max(seg.a[0], seg.b[0]);
      const minZ = Math.min(seg.a[1], seg.b[1]), maxZ = Math.max(seg.a[1], seg.b[1]);
      for (let cx = Math.floor(minX / cellSize); cx <= Math.floor(maxX / cellSize); cx++) {
        for (let cz = Math.floor(minZ / cellSize); cz <= Math.floor(maxZ / cellSize); cz++) {
          const k = key(cx, cz);
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(seg);
        }
      }
    }
  }
  return { cells, cellSize };
}

function distToSegment(px, pz, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az;
  const len2 = dx * dx + dz * dz;
  let t = len2 ? ((px - ax) * dx + (pz - az) * dz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const qx = ax + t * dx, qz = az + t * dz;
  return Math.hypot(px - qx, pz - qz);
}

export function nearestRoadName(index, x, z, maxDist = 12) {
  const { cells, cellSize } = index;
  const reach = Math.ceil(maxDist / cellSize);
  const cx0 = Math.floor(x / cellSize), cz0 = Math.floor(z / cellSize);
  let best = null, bestD = maxDist;
  for (let cx = cx0 - reach; cx <= cx0 + reach; cx++) {
    for (let cz = cz0 - reach; cz <= cz0 + reach; cz++) {
      for (const seg of cells.get(key(cx, cz)) ?? []) {
        const d = distToSegment(x, z, seg.a, seg.b);
        if (d < bestD) { bestD = d; best = seg.name; }
      }
    }
  }
  return best;
}
```

- [ ] **Step 4: Run, verwacht PASS**

- [ ] **Step 5: Bord in index.html**

Voeg in `#hud` toe, vóór de minimap:
```html
<div id="streetsign" aria-live="polite"></div>
```
CSS in `<style>`:
```css
#streetsign {
  position: absolute; top: 24px; left: 50%; transform: translateX(-50%);
  padding: 8px 18px; min-height: 28px; display: grid; place-items: center;
  background: #0a3d91; color: #fff; font-weight: 800; font-size: 22px; letter-spacing: 0.06em;
  text-transform: uppercase; font-family: "Helvetica Neue", Arial, sans-serif;
  border: 3px solid #fff; border-radius: 4px;
  box-shadow: inset 0 0 0 2px #0a3d91, inset 0 0 0 3px #fff, 0 2px 8px #0008;
  opacity: 0; transition: opacity 200ms ease; white-space: nowrap;
}
#streetsign.visible { opacity: 1; }
```

- [ ] **Step 6: hud.js bijwerken**

In `createHud(city, ...)`: maak `const roadIndex = createRoadIndex(city.roads)`, pak `const signEl = document.getElementById('streetsign')`, houd `let frame = 0, shown = null, candidate = null`. In `update(car)`:
```js
if (++frame % 6 === 0) {
  const name = nearestRoadName(roadIndex, car.x, car.z);
  if (name === candidate) {
    if (name !== shown) {
      shown = name;
      if (name) { signEl.textContent = name; signEl.classList.add('visible'); }
      else signEl.classList.remove('visible');
    }
  }
  candidate = name;
}
```

- [ ] **Step 7: Browsercheck met Playwright (scratchpad-script, niet committen)**

Vanaf spawn 1 s wachten, `#streetsign` moet class `visible` hebben en niet-lege tekst; na 3 s W rijden tekst loggen. Screenshot `docs/screenshots/straatnaambord.png`.

- [ ] **Step 8: Commit**

```bash
git add src/lib/nearestRoad.js tests/nearestRoad.test.js index.html src/hud.js docs/screenshots/straatnaambord.png
git commit -m "feat: Nederlands straatnaambord in de HUD met dichtstbijzijnde straat"
```

---

### Task 14: Herkenbaarheid — licht, gevels, randen, landmarks, sfeer

Toegevoegd na de screenshots van taak 12: gevels renderen als bijna zwarte platen, landmarks zijn niet te onderscheiden. Gebruiker vroeg "hoe kunnen we de boel herkenbaarder maken?"; dit is de eerste, puur visuele slag (geen nieuwe data, geen gameplay).

**Files:**
- Modify: `src/main.js` (licht, lucht, mist), `src/materials.js` (palet, raamtextuur), `src/world.js` (uv behouden voor gebouwen, randlijnen), `src/landmarks.js` (Martinitoren, Der Aa-kerk, Forum)
- Geen unit tests (rendering); verificatie via `npm run screenshots` en de Read-tool op de PNG's.

**Interfaces:** ongewijzigd. `buildWorld` blijft `{group, collisionPolygons}` teruggeven.

- [ ] **Step 1: Licht en sfeer (`src/main.js`)**

Vervang de lichtopstelling door:
```js
scene.background = new THREE.Color('#b8c6d4');
scene.fog = new THREE.Fog('#b8c6d4', 350, 1100);
scene.add(new THREE.HemisphereLight('#dfe8f2', '#8a7f72', 1.4));
scene.add(new THREE.AmbientLight('#ffffff', 0.25));
const sun = new THREE.DirectionalLight('#fff1dc', 1.6);
sun.position.set(-180, 220, 140); // laag in het zuidwesten: zijlicht op gevels
```
Rest van de schaduwinstellingen ongewijzigd. Doel: geen gevel donkerder dan ~35 % grijs in een screenshot.

- [ ] **Step 2: Gevelpalet en raamtextuur (`src/materials.js`)**

Palet vervangen door lichtere Groningse tinten (6 baksteen, 2 pleister):
```js
const BRICK_PALETTE = ['#b5593f', '#c4704f', '#a94e38', '#d08a66', '#e6dccb', '#f1ebe0', '#9c5a44', '#c9825f'];
```
Voeg een procedurele raamtextuur toe die op alle gebouwmaterialen gaat (`map`), met `RepeatWrapping` en `repeat.set(1/6, 1/3.2)` (één raam per 6 m breed, per verdieping van 3,2 m hoog — ExtrudeGeometry-zijvlakken hebben uv in wereldmeters):
```js
export function facadeTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);          // wit = basiskleur van het materiaal blijft zichtbaar
  g.fillStyle = 'rgba(30,40,60,0.85)'; g.fillRect(40, 28, 48, 64); // raam
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(36, 24, 56, 4); g.fillRect(36, 92, 56, 4); // witte lijsten
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / 6, 1 / 3.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
```
De materialen worden lazy aangemaakt (`getBuildingMaterials()`) zodat `document` pas bij gebruik nodig is; `BUILDING_MATERIALS` wordt daardoor een functie-aanroep in world.js. Tests mogen niet breken (materials.js wordt nergens in tests geïmporteerd; controleer).

- [ ] **Step 3: UV behouden en randlijnen (`src/world.js`)**

- `uniform(geo, keepUv = false)`: alleen `uv` verwijderen als `keepUv` false is. Voor gebouwen `uniform(extrudeRing(...), true)` — alle gebouw-geometrieën zijn ExtrudeGeometry en hebben dus allemaal uv, de merge blijft consistent. Wegen/water/groen/pleinen blijven zonder uv (plazas gebruiken `cobbleTexture`; die hebben wél uv nodig → ook `keepUv = true` voor plazas, alle ShapeGeometry → consistent).
- Randlijnen voor leesbaarheid: per gemergede gebouwmesh `new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 40), new THREE.LineBasicMaterial({ color: '#2b1d16', transparent: true, opacity: 0.55 }))`, toegevoegd aan de group. Maximaal 8 extra draw calls.

- [ ] **Step 4: Landmarks scherper (`src/landmarks.js`)**

- **Martinitoren**: zandsteenkleur `#d9caa3`; vier geledingen 20→16→12→8 m breed op hoogtes 0–40, 40–62, 62–80, 80–88 (laatste als octagon: `CylinderGeometry(4, 4, 8, 8)`), daarop groene spits `ConeGeometry(4.5, 9, 8)` tot 97 m. Op elke geleding een donkere band van 0,6 m (`BoxGeometry` iets breder, kleur `#6b5a44`) als kroonlijst.
- **Der Aa-kerk**: toren 12×12 m tot 54 m in gele baksteen `#d2b57a`; daarboven een donkere ui-vorm: `SphereGeometry(7, 12, 8)` op 58 m in `#2f3338` en een `ConeGeometry(3, 14, 8)` tot 76 m in dezelfde kleur. Kerkschip 22 m met donker zadeldak (`BoxGeometry` geroteerd 45° om de lengteas, kleur `#3a3f47`).
- **Forum**: hoofdmassa 45 m in lichtgrijs `#e3e3df`; daarop twee gekantelde platen `BoxGeometry(26, 14, 26)` met `rotation.z = 0.14` en `rotation.x = -0.1` in `#cfcfca` — de kenmerkende schuine vlakken. Randlijnen (EdgesGeometry) op alle Forum-meshes in `#55555a`.
- Alle landmark-meshes krijgen ook `EdgesGeometry`-lijnen in `#3a2a20`.

- [ ] **Step 5: Screenshots en beoordeling**

Run `npm run screenshots`. Bekijk de vier PNG's met de Read-tool. Criteria: gevels zijn duidelijk gekleurd (niet zwart), ramen zichtbaar, gebouwranden leesbaar, Martinitoren herkenbaar als trapvormige gele toren met groene spits, Der Aa-kerk met donkere spits, Forum als lichte massa met schuine platen. Als de Martinitoren buiten beeld valt door de nabijheid, verplaats het screenshot-punt in `scripts/screenshots.mjs` verder weg (bijv. x=70,z=120,h=0.6) tot de toren in beeld is.

- [ ] **Step 6: Commit**

```bash
git add src/main.js src/materials.js src/world.js src/landmarks.js scripts/screenshots.mjs docs/screenshots
git commit -m "feat: herkenbaarheid — zijlicht, gevelramen, randlijnen en scherpere landmarks"
```

#### Task 14 — uitbreiding op verzoek gebruiker: hoogtevariatie, daken, landmark-skins

Gebruiker: "kan je skins maken voor de herkenbare gebouwen? De gebouwen in een straat zijn ook allemaal even hoog, kan je ze ook een gevel geven?"

- [ ] **Step 4a: Hoogtevariatie (`src/lib/classify.js` + pipeline)**

`buildingHeight(tags, id)`: als er geen `height` en geen `building:levels` is, geef `levels = 2 + (hash(id) % 4)` (2–5 lagen) × 3,2 m i.p.v. vaste 9,6. `hash` = eenvoudige integer-hash (`id * 2654435761 >>> 0`). Werkt deterministisch per OSM-way-id. Test: zelfde id → zelfde hoogte; twee verschillende ids geven (over 20 ids) minstens 3 verschillende hoogtes; `height`/`levels` gaan nog steeds voor. Pipeline (`src/lib/osm.js`) geeft `way.id` door. `npm run build:city` opnieuw, city.json committen.

- [ ] **Step 4b: Puntdaken (`src/world.js`)**

Per niet-landmark-gebouw een dak: bepaal de langste zijde van de footprint-ring (richting θ) en de georiënteerde bounding box in die richting (lengte L, breedte B, centrum c). Maak een driehoekig prisma (`ExtrudeGeometry` van een driehoek met basis B en hoogte `min(B × 0,45, 4)`, geëxtrudeerd over L), roteer naar θ, plaats op `height`. Materiaal dakpannen `#8c3f2c`, met randlijnen. Alle daken mergen in één mesh (`uniform(..., false)`). Gebouwen met `B > 25` m of `L > 60` m (hallen) krijgen geen puntdak maar een plat, iets donkerder dakvlak (`flatPolygon` op height + 0,05 in `#6e5a4e`). Doel: straatbeeld met rijen puntdaken zoals vanuit de auto zichtbaar.

- [ ] **Step 4c: Landmark-skins (`src/landmarks.js`, `src/materials.js`)**

Procedurele canvas-texturen (256×256, `RepeatWrapping`, repeat in meters zoals `facadeTexture`) per landmark; de landmark-geometrieën behouden uv (`ExtrudeGeometry` en `BoxGeometry` hebben die):
- `martinitoren`: zandsteen `#d9caa3` met horizontale voegen om de 1,2 m en per geleding een rij hoge spitsboogramen (donker, 1,5 × 6 m) aan elke zijde.
- `aakerk`: gele baksteen `#d2b57a` met voegen, spitsboogramen 2 × 8 m om de 6 m; toren dezelfde textuur.
- `forum`: lichte betonpanelen `#e3e3df` met panelvoegen om de 3 m en rijen smalle ramen.
- `academiegebouw`: rode baksteen `#a94e38` met witte speklagen om de 2 m (neorenaissance) en ramen 1,8 × 3 m.
- `stadhuis`: witte pleister `#f1ede4` met hoge ramen 1,6 × 4 m; zuilen blijven wit.
- `martinikerk`: zelfde als Martinitoren, lagere ramen.
Elke textuur is een functie `skinTexture(kind)` in `materials.js` met een `switch`; textuurkeuze per landmark in `landmarks.js`.

- [ ] **Step 5a: Screenshots**: voeg spot `straat` toe (x=-120, z=60, h=1.2) om de rij puntdaken en gevels te tonen. Beoordeel: variërende hoogtes, puntdaken, ramen, landmark-skins herkenbaar.

---

### Task 15: Echte gebouwen uit 3D BAG (hoogte, daken, bouwjaar)

Toegevoegd na de vraag "hoe kunnen we dat automatiseren zodat het gebaseerd is op echte data?". 3D BAG (api.3dbag.nl, CC-BY 4.0) levert per pand lidar-hoogte, daktype, bouwlagen, bouwjaar en LoD 2.2-geometrie in RD-coördinaten (EPSG:7415). Verkenning: `GET https://api.3dbag.nl/collections/pand/items?bbox=<RD minx,miny,maxx,maxy>&limit=100` → CityJSON-features, `links[rel=next]` voor paginering, ~11.800 panden in onze bbox, ~0,47 MB per pagina. RD-bbox van onze BBOX: ca. 233080,581342 – 234396,582588. Grote Markt ≈ RD (233770, 582065).

**Files:**
- Create: `src/lib/rd.js`, `tests/rd.test.js`, `src/lib/bag.js`, `tests/bag.test.js`, `scripts/fetch-bag.mjs`, `public/buildings.bin`
- Modify: `scripts/build-city.mjs`, `src/lib/osm.js` (OSM-gebouwen alleen nog voor landmarks), `src/world.js` (BAG-meshes laden), `src/materials.js` (era-palet), `src/main.js` (buildings.bin laden), `README.md` (bron + licentie 3D BAG)

**Interfaces:**
- `toRD(lat, lon) → {x, y}` (Schreutelkorst-benadering, ±0,5 m).
- `parseBagFeature(feature, originRD) → {id, bouwjaar, dakType, levels, height, footprint:[[x,z]...], surfaces:[{kind:'wall'|'roof'|'ground', ring:[[x,y,z]...], holes:[...]}]} | null` — lokale meters: X = rdX − origin.x, Z = −(rdY − origin.y), Y = rdZ − b3_h_maaiveld. LoD 2.2-solid gebruiken; `null` als die ontbreekt.
- `triangulateSurface(surface) → number[][]` (triangles als vertexindexen) via projectie op dominante as en `THREE.ShapeUtils.triangulateShape`.
- `packBuildings(buildings) → {bin: ArrayBuffer, meta: [...]}`; binair formaat: `Float32Array positions` (xyz per vertex, flat per triangle, dus 9 floats per driehoek), per gebouw in `meta`: `{id, bouwjaar, dakType, height, footprint, wallStart, wallCount, roofStart, roofCount}` (start/count in floats). `meta` komt in `city.json.buildings`; OSM-gebouwen blijven alleen voor landmarks (`landmark` ≠ null).
- `loadBuildings(url) → Float32Array` in world.js; `buildWorld(city, positions)`.

- [ ] **Step 1: RD-conversie (TDD)**

```js
// src/lib/rd.js
const Rp = [[0,1,190094.945],[1,1,-11832.228],[2,1,-114.221],[0,3,-32.391],[1,0,-0.705],[3,1,-2.340],[1,3,-0.608],[0,2,-0.008],[2,3,0.148]];
const Rq = [[1,0,309056.544],[0,2,3638.893],[2,0,73.077],[1,2,-157.984],[3,0,59.788],[0,1,0.433],[2,2,-6.439],[1,1,-0.032],[0,4,0.092],[1,4,-0.054]];
export function toRD(lat, lon) {
  const dphi = 0.36 * (lat - 52.15517440), dlam = 0.36 * (lon - 5.38720621);
  let x = 155000, y = 463000;
  for (const [p, q, c] of Rp) x += c * dphi ** p * dlam ** q;
  for (const [p, q, c] of Rq) y += c * dphi ** p * dlam ** q;
  return { x, y };
}
```
Tests: RD-oorsprong (52.15517440, 5.38720621) → (155000, 463000) ±0,01; Grote Markt (53.2194, 6.5665) → x binnen 233770±5, y binnen 582065±5; noord → y stijgt, oost → x stijgt.

- [ ] **Step 2: fetch-bag.mjs**

Bereken RD-bbox uit `BBOX` (toRD van de vier hoeken, min/max). Haal pagina's op met `limit=100`, volg `links[rel=next]`, schrijf elke pagina naar `.cache/bag/page-NNN.json` (overslaan als aanwezig), User-Agent zoals OSM. Schrijf eerst naar `.tmp` en hernoem. Log voortgang per 10 pagina's. Bij HTTP ≠ 200: één keer 10 s wachten en opnieuw, daarna stoppen met duidelijke fout. Aanroepbaar als `npm run fetch:bag`; `build:city` roept de parser aan over de cache.

- [ ] **Step 3: bag.js parser (TDD met fixture)**

Fixture: sla één echte feature op als `tests/fixtures/bag-pand.json` (uit de verkenning: pand 0014100010903956, LoD 2.2 solid, 12 vertices, met `transform.scale` 0,001 en `translate`). CityJSON-vertices zijn ints: `rd = v * scale + translate`. Semantiek per surface via `semantics.surfaces[values[...]]` (`GroundSurface`, `WallSurface`, `RoofSurface`). Tests: id, bouwjaar 1979, dakType 'slanted'→'slanted', levels 3, height ≈ 15,05 − 6,57 = 8,48; footprint = GroundSurface-ring in lokale meters (y weggelaten), gesloten; aantal walls 4, roofs 1; alle Y ≥ −0,1; X/Z binnen ±1000.

- [ ] **Step 4: triangulatie en packing (TDD)**

`triangulateSurface`: bepaal normaal via Newell, projecteer op het vlak met grootste normaalcomponent, `ShapeUtils.triangulateShape(outer2D, holes2D)`; zorg dat de driehoekswinding met de normaal mee is (roof naar boven: controleer `cross` en keer anders om). Test: horizontale vierkant-roof → 2 driehoeken met opwaartse normaal; verticale muur → 2 driehoeken; concave L-vorm → 4 driehoeken.
`packBuildings`: test roundtrip-lengtes (wallCount = 9 × #driehoeken), floats afgerond op 0,01.

- [ ] **Step 5: build-city.mjs integreren**

- Parse alle cache-pagina's; drop panden met `status` ≠ "Pand in gebruik" of zonder LoD 2.2; drop panden waarvan de footprint-centroid in een OSM-landmark-footprint ligt (landmarks blijven handgemaakt).
- `city.buildings` = landmark-OSM-gebouwen (ongewijzigd veld-formaat) + BAG-meta met `landmark: null`, `source: 'bag'`.
- Collision-polygonen: BAG-footprints + landmark-footprints (world.js verzamelt zoals nu).
- Schrijf `public/buildings.bin` (tmp + rename). Log aantallen, bin-grootte, hoogte-statistiek (min/mediaan/max).
- `city.json` blijft < 2 MB zonder geometrie; `buildings.bin` naar verwachting 5–10 MB (binair, gzip-vriendelijk). Commit beide.

- [ ] **Step 6: world.js en materials.js**

- Era-palet (muren) op `bouwjaar`: < 1800 `#8d4a33`; 1800–1899 `#b5593f`; 1900–1944 `#a94e38`; 1945–1979 `#c9b79c`; ≥ 1980 `#d8d2c6`; onbekend `#b0714f`. Alle muurmaterialen met `facadeTexture` (uit taak 14). Daken: `dakType` slanted/multiple → dakpannen `#8c3f2c`; flat/horizontal → `#5e5650`.
- Per materiaalgroep één `BufferGeometry` uit de `positions`-slices (concat van de ranges), `computeVertexNormals()` (flat per driehoek omdat non-indexed). Muur-uv: per driehoek u = horizontale afstand langs de muur (gebruik `atan2`-vrije projectie: u = x·cosθ + z·sinθ met θ uit de eerste edge), v = y; zo werkt de raamtextuur in meters. Daken zonder uv-map (effen kleur). EdgesGeometry alleen op muren (drempel 40°).
- Procedurele puntdaken uit taak 14 alleen nog voor OSM-gebouwen zonder BAG (in de praktijk 0 na deze taak; code mag blijven).
- Draw calls: 6 muur + 2 dak + 6 edges ≈ 14 extra. Doel: 60 fps.

- [ ] **Step 7: main.js**: laad `./buildings.bin` parallel met `city.json` (`fetch → arrayBuffer → Float32Array`), geef door aan `buildWorld`. Bij fout: zelfde foutmelding-pad ("Gebouwen konden niet laden").

- [ ] **Step 8: Screenshots** (`npm run screenshots`): beoordeel of daken echte vormen hebben (zadeldaken, schilddaken), hoogtes per straat variëren, en de Martinitoren nog klopt (handgemaakt). Voeg `straat`-spot toe als die er nog niet is.

- [ ] **Step 9: README**: bron "3D BAG v2023.10.08, CC BY 4.0, 3dbag.nl" en "BAG (Kadaster)" onder Kaartdata.

- [ ] **Step 10: Commits** (Nederlands): "feat: RD-conversie en 3D BAG-ophaler", "feat: 3D BAG-parser, triangulatie en binair gebouwenformaat", "feat: echte gebouwen uit 3D BAG met bouwjaar-palet", "docs: screenshots en bronvermelding 3D BAG".

---

### Task 16: Mooiere auto

Gebruiker: "maak de auto ook mooier". Nu: twee blokken. Doel: lowpoly hatchback die als auto leest, nog steeds één Group, < 20 draw calls.

**Files:**
- Create: `src/car-mesh.js` (`createCarMesh() → {group, update(car, dt)}`)
- Modify: `src/main.js` (gebruik car-mesh.js i.p.v. `makeCarMesh`)

**Ontwerp (meters, lokaal: +z = achter, −z = voor, y omhoog):**
- Onderstel/carrosserie: `BoxGeometry(1.8, 0.5, 4.0)` op y 0,55, rood `#d62828`, `MeshStandardMaterial` met `metalness 0.3, roughness 0.45`.
- Motorkap: `BoxGeometry(1.7, 0.25, 1.3)` op y 0,92, z −1,1, iets geroteerd (`rotation.x = 0.08`) zodat hij afloopt naar voren.
- Cabine: `BoxGeometry(1.6, 0.55, 1.9)` op y 1,2, z 0,1, met afgeschuinde voor- en achterruit: gebruik een `ExtrudeGeometry` van een trapezium (onder 1,9 m, boven 1,3 m, hoogte 0,55) geëxtrudeerd over 1,6 m breed, materiaal donker glas `#1b2a3a` met `metalness 0.6, roughness 0.2`; dakplaat erbovenop `BoxGeometry(1.5, 0.05, 1.2)` rood.
- Wielen: 4 × `CylinderGeometry(0.33, 0.33, 0.22, 16)` geroteerd `rotation.z = π/2`, zwart rubber `#111`, met velg `CylinderGeometry(0.2, 0.2, 0.23, 8)` lichtgrijs; posities x ±0,85, z ±1,3, y 0,33. Voorwielen sturen mee: `rotation.y = car.steer`. Alle wielen rollen: `rotation.x += speed × dt / 0,33`.
- Koplampen: 2 × `BoxGeometry(0.3, 0.15, 0.05)` warmwit `#fff4c8` emissive 0.8 aan de voorkant (z −2,0, y 0,7, x ±0,6); achterlichten rood emissive aan de achterkant.
- Bumpers: `BoxGeometry(1.85, 0.2, 0.15)` donkergrijs voor en achter.
- Schaduw: `castShadow` op carrosserie, cabine en wielen.
- Carrosserie-rol: `group.rotation.z = -car.steer × min(|speed|/28, 1) × 0,06`; pitch bij remmen/accelereren: `rotation.x = (speed − prevSpeed)/dt × 0,004` geclampt ±0,05 (eenvoudige lerp).
- Oriëntatie: de group wordt in main.js nog steeds met `rotation.y = -car.heading` geplaatst; car-mesh.js roteert alleen de interne `body`-subgroup voor rol/pitch.

- [ ] **Step 1**: `src/car-mesh.js` schrijven zoals hierboven; `main.js` `makeCarMesh` verwijderen en `const carMesh = createCarMesh(); scene.add(carMesh.group); … carMesh.update(car, FIXED_DT)` per fysica-stap (of per frame met frame-dt).
- [ ] **Step 2**: screenshot `docs/screenshots/auto.png` op spot `spawn` maar met camera dichterbij is niet nodig: voeg in `scripts/screenshots.mjs` spot `auto` toe met `?x=…` op de Grote Markt (x=0, z=30, h=2.3) zodat de auto schuin van voren in beeld is; bekijk met Read: wielen, ruiten, koplampen zichtbaar, geen zwevende delen.
- [ ] **Step 3**: `npm test` groen; commit "feat: lowpoly auto met wielen, ruiten en verlichting".

---

### Task 17: Kenmerkende gevels rond de Grote Markt

Gebruiker: "geef het stadhuis op Grote Markt en eigenlijk alles rondom Grote Markt hun kenmerkende gevels". Vereist taak 15 (BAG-panden met footprint, bouwjaar) en taak 14 (`skinTexture`, metrische uv).

**Files:**
- Create: `src/facades-grotemarkt.js` (selectie + stijltoewijzing), `src/skins/grotemarkt.js` (procedurele gevels), `tests/facades-grotemarkt.test.js`
- Modify: `src/world.js` (per-pand materiaal-override), `src/landmarks.js` (Stadhuis-gevel), `scripts/build-city.mjs` (plein-polygoon "Grote Markt" en OSM-namen Goudkantoor e.d. doorgeven)

**Selectie (`selectGroteMarktBuildings(city) → Map<buildingId, {side, name}>`):**
- Pleinpolygoon = `city.plazas` met `name === 'Grote Markt'` (als meerdere: unie van bboxes). Een pand hoort erbij als de afstand van zijn footprint tot de pleinpolygoon ≤ 6 m is (segment-afstand zoals in `nearestRoad.js`).
- `side` = N/E/S/W op basis van de richting van het pand-centroid t.o.v. het plein-centroid (noord = −z).
- `name` uit OSM-naam van een gebouw met overlappende footprint-centroid (pipeline schrijft `name` al in buildings; voor BAG-panden koppelt de pipeline de OSM-naam via centroid-in-footprint).

**Stijlen (`src/skins/grotemarkt.js`, elk een canvas-textuur in meters zoals `skinTexture`, plus muurkleur):**
- `stadhuis` (west, landmark): wit pleister `#f3efe6`; begane grond met rustica-voegen (horizontale groeven om 0,6 m); hoge ramen 1,4 × 3,2 m met donkere kozijnen op 2 verdiepingen; pilasters als lichtgrijze verticale banden om de 4,2 m; fronton: driehoekig prisma op het midden van de oostgevel (`ExtrudeGeometry` driehoek 12 m breed, 3 m hoog, 1 m diep) in `landmarks.js`; zuilen blijven.
- `goudkantoor` (zuidwest, 1635): rode baksteen `#9c3f2c` met zandstenen speklagen `#e2d4b0` om 1,5 m, ramen met zandstenen omlijsting, bovenaan een trapgevel: 5 treden (boxen) in dezelfde steen op de voorgevel. Hoogte uit BAG.
- `noordwand` (side N, wederopbouw jaren '50): bruinrode baksteen `#8f4e3a`, begane grond als arcade: donkere boogopeningen 3 m breed om de 4,5 m tot 4 m hoog; daarboven 3 lagen ramen 1,2 × 1,8 m in regelmatig raster; betonnen daklijst `#d8d2c6` 0,4 m.
- `oostwand` (side E, nieuwbouw naast Forum): lichte baksteen `#d9c9ad` met grote ramen 2 × 2,4 m, strak raster, geen lijsten.
- `zuidwand` (side S, Waagstraat-zijde, jaren '90 Natalini): rode baksteen `#a8503a` met lichte horizontale banden om 3 m en kleine ramen 1 × 1,6 m, afgeronde hoekaccenten niet nodig.
- Overige panden rond het plein zonder specifieke stijl: `side`-stijl.
- Martinikerk en Martinitoren: blijven zoals in taak 14.

**Toepassing (`world.js`):** BAG-muren van geselecteerde panden gaan niet in de era-merge maar in een merge per stijl (max 5 extra draw calls). Overrides komen uit `selectGroteMarktBuildings`.

- [ ] **Step 1 (TDD)**: `selectGroteMarktBuildings` met fixture: plein-vierkant 60×60 op (0,0), vier panden op ≤6 m aan elke zijde, één pand op 30 m afstand (niet geselecteerd), één pand met naam "Goudkantoor" → `name` ingevuld. Verwacht sides N/E/S/W correct (noord = −z).
- [ ] **Step 2**: pipeline: OSM-naam koppelen aan BAG-panden (centroid-in-footprint) en plein-naam "Grote Markt" controleren in city.json (`grep -c '"Grote Markt"' public/city.json` ≥ 1; anders OSM-naam opzoeken in `.cache/osm` en pipeline aanpassen).
- [ ] **Step 3**: skins + world.js-override + Stadhuis-fronton en gevel in landmarks.js.
- [ ] **Step 4**: screenshots: spot `grotemarkt-west` (x=40, z=30, h=-1.57 richting Stadhuis), `grotemarkt-noord` (x=0, z=60, h=0), `grotemarkt-zuid` (x=0, z=-30, h=3.14). Beoordeel: Stadhuis wit met zuilen en fronton, Goudkantoor met trapgevel en speklagen, noordwand met arcade.
- [ ] **Step 5**: `npm test` groen, commits: "feat: kenmerkende gevels rond de Grote Markt".

---

### Task 18: Straatobjecten uit OSM-punten (bomen, fietsenrekken, lantaarns, bushaltes)

Brainstorm-prioriteit 1 (herkenning: Groningen = fietsen en bomen langs de Diepenring). Alles uit echte OSM-nodes in de bestaande tegels.

**Files:** Create `src/props.js`, `tests/props.test.js`; Modify `src/lib/osm.js` (nodes met tags exporteren), `scripts/build-city.mjs`, `src/world.js` (props toevoegen), `src/lib/collision.js`-gebruik in main.js (bomen en bushokjes botsen; fietsenrekken niet).

**Pipeline:** `parseOsmXml` leest ook node-tags. `buildCity` schrijft `city.props = [{kind, x, z, rot?, capacity?, name?}]` met:
- `tree`: nodes `natural=tree` (verwacht honderden in de binnenstad).
- `bikes`: nodes `amenity=bicycle_parking` met `capacity` (default 10, max 60); ook ways met deze tag → centroid.
- `lamp`: nodes `highway=street_lamp`.
- `busstop`: nodes `highway=bus_stop` met `name`; `rot` = richting van de dichtstbijzijnde weg (segment-richting via `nearestRoad`-achtige zoektocht; hergebruik `createRoadIndex`).
Alleen props binnen `bounds`. Test met synthetische fixture: elk soort één keer, capacity-parsing ("20", "20;30" → 20, ontbreekt → 10), punt buiten bounds weg.

**Rendering (`src/props.js`, `buildProps(city) → {group, collisionPolygons}`), alles `InstancedMesh`:**
- Boom: stam `CylinderGeometry(0.18, 0.25, 2.6, 6)` bruin `#5b4332`; kroon `IcosahedronGeometry(2.2, 1)` groen met 3 tinten (`#4f7d3a`, `#5f9048`, `#3f6b30`) per instance via `setColorAt`; schaal 0,8–1,4 deterministisch op index. Botsing: vierkant 0,8 m rond de stam.
- Fietsenrek: per prop `n = ceil(capacity/2)` fietsen (max 30) in een rij van 0,45 m uit elkaar, richting `rot`; fiets = frame `BoxGeometry(0.05, 0.5, 1.7)` + 2 wielen `TorusGeometry(0.33, 0.03, 6, 12)` zwart; framekleuren per fiets uit 6 kleuren (zwart, blauw, rood, groen, wit, grijs). Eén InstancedMesh voor frames, één voor wielen.
- Lantaarn: paal `CylinderGeometry(0.06, 0.08, 6, 6)` donkergrijs + kop `SphereGeometry(0.25)` warmwit emissive 0.6 op 6 m.
- Bushalte: abri `BoxGeometry(3.5, 2.5, 1.4)` glas (transparant 0.4) met dak donkergrijs, gele Qbuzz-bus `BoxGeometry(2.5, 3.2, 12)` `#f5c400` met donkere ramenstrook, geparkeerd bij 1 op 3 haltes (deterministisch), bus botst. Naambordje op de abri met de haltenaam (canvas-textuur, hergebruik stijl straatnaambord maar geel).
- Draw calls: 1 per instanced soort (~8 totaal).

- [ ] Steps: TDD pipeline → build:city → props.js → main.js koppelt collision → screenshots spot `diepenring` (x=-250, z=-120, h=1.57) → commit "feat: bomen, fietsenrekken, lantaarns en bushaltes uit OSM".

---

### Task 19: Geluid (WebAudio, gesynthetiseerd)

Gebruiker: "zorg ook voor geluid". Geen audiobestanden; alles met `AudioContext`, gestart bij de eerste toetsaanslag (autoplay-beleid). Knop `M` dempt.

**Files:** Create `src/audio.js` (`createAudio() → {start(), update(car, events, dt), toggleMute()}`), Modify `src/main.js`, `index.html` (hint "M geluid"), `src/lib/collision.js`-gebruik: main.js geeft `events = {collision: bool, impact: |Δspeed|, handbrake: bool, nearTower: distance}` door.

- **Motor**: 2 oscillators (sawtooth 55–220 Hz + square een octaaf lager) → lowpass 800 Hz → gain 0,12. Toonhoogte `f = 55 + |speed| × 6`, gain stijgt met throttle (0,06 stationair → 0,14 vol gas). Lichte tremolo via LFO 25 Hz.
- **Banden/skid**: witte-ruis-buffer (2 s, loop) → bandpass 1200 Hz → gain; gain = `clamp(|lateral|/4, 0, 1) × 0,25` + 0,2 bij handrem met snelheid > 3 m/s.
- **Botsing**: korte ruisburst (0,12 s) door lowpass 300 Hz met gain `min(impact/10, 1) × 0,8` plus een sinus-"thud" 80 Hz die in 0,15 s wegzakt.
- **Omgeving**: zacht ruis-bed (brown noise, lowpass 400 Hz, gain 0,03) + om de 6–14 s een fietsbel: twee sinus-pings 2,4 kHz / 3,0 kHz van 0,08 s, gepand willekeurig links/rechts. Elke 20–40 s een meeuw: frequentie-sweep 1,8→1,2 kHz met vibrato, 0,5 s, gain 0,05.
- **Martinitoren-beiaard**: binnen 180 m van de toren (`landmark martinitoren`-centroid uit city.json) speelt elke 45 s een korte melodie (8 noten, bijv. het begin van het "Grunnens Laid": G4 A4 B4 D5 B4 A4 G4 — met klokklank: sinus + 2 inharmonische boventonen ×2,76 en ×5,4, exponentiële decay 2 s), gain geschaald `1 − d/180`, max 0,35. Na de melodie slaat de klok 1× per lopend uur (`new Date().getHours() % 12 || 12`) in een lagere klok (220 Hz).
- Alles via één master-gain; `toggleMute` zet die op 0/1. Volume-ramping met `setTargetAtTime` tegen klikken.

- [ ] Steps: audio.js → main.js events → handmatige check via Playwright is beperkt (geen audio), dus: unit test voor pure helpers (`engineFrequency(speed)`, `skidGain(lateral, handbrake, speed)`, `bellGain(distance)`) in `tests/audio.test.js`; browsercheck: console zonder fouten na toetsaanslag en `audio.context.state === 'running'` gelogd via een tijdelijke `window.__audioState` is NIET toegestaan → in plaats daarvan `createAudio` exporteert `getState()` dat main.js in `#help` toont als "♪" wanneer actief. Commit "feat: gesynthetiseerd geluid: motor, banden, botsing, stad en Martinitoren-beiaard".

---

### Task 20: Winkel- en horecanamen als gevelborden

Brainstorm-prioriteit 3. Uit OSM: nodes/ways met `shop=*`, `amenity in (cafe, restaurant, bar, pub, fast_food, bank, pharmacy, cinema, theatre)` en een `name`.

**Files:** Create `src/signs.js`, Modify `src/lib/osm.js`/`build-city.mjs` (`city.pois = [{name, kind, x, z}]`, binnen bounds, max 600 — dichtstbij Grote Markt eerst), `src/world.js`.

**Plaatsing:** voor elke POI: dichtstbijzijnde BAG-pand (footprint-afstand ≤ 15 m, anders overslaan) en daarvan de footprint-zijde die het dichtst bij de dichtstbijzijnde weg ligt; bord = `PlaneGeometry(min(max(0.5 × tekens, 2), 8), 0.8)` op 3,4 m hoogte, 0,05 m vóór de gevel, met canvas-textuur: tekst in vette schreefloze letters, kleur per `kind` (shop: wit op donkerblauw; cafe/bar/pub: crème op donkergroen; restaurant: wit op bordeaux; fast_food: wit op rood; bank/pharmacy: wit op grijs). Grote ketens krijgen hun bekende kleur via een klein woordenboek: Jumbo geel/zwart, Albert Heijn blauw/wit, HEMA rood/wit, Kruidvat rood/wit, Etos oranje... (max 10 regels). Eén `Mesh` per bord is te veel (600): gebruik een textuur-atlas (één canvas 2048×2048, 64 borden per rij) en één `InstancedMesh` met per-instance uv-offset via een eigen `ShaderMaterial` OF 10 gemergede meshes per kleurgroep met per-vertex uv in de atlas (eenvoudiger: gemergede `PlaneGeometry`s met atlas-uv, 1 draw call). Kies het laatste.

- [ ] Steps: pipeline (TDD: POI-extractie, limiet, sortering) → signs.js → screenshots `grotemarkt-zuid` en `herestraat` (x=-20, z=150, h=0) → commit "feat: winkel- en horecanamen uit OSM als gevelborden".

---

### Task 21: Markt op Vismarkt en Grote Markt, terrassen

Brainstorm-prioriteit 4. Statisch, altijd "marktdag".

**Files:** Create `src/market.js`; Modify `src/world.js`, `src/main.js` (collision voor kramen).

- Kramen op `plazas` met naam "Vismarkt" (vol) en "Grote Markt" (noordelijke helft): raster met 4 m pitch binnen de polygoon (pointInPolygon), 70 % bezet (deterministisch). Kraam = tafel `BoxGeometry(3, 0.9, 1.2)` + luifel: twee gekantelde platen `BoxGeometry(3.2, 0.04, 1.4)` in gestreept doek (canvas-textuur, strepen wit met rood/blauw/groen/oranje per kraam). Alle kramen: InstancedMesh per onderdeel, kleur via `setColorAt`. Botsing: rechthoek 3 × 1,2 m.
- Terrassen: op de zuidzijde van de Grote Markt (strook van 8 m langs de zuidrand van de pleinpolygoon): parasols `ConeGeometry(1.6, 0.5, 8)` crème op `CylinderGeometry` 2,4 m, tafels `CylinderGeometry(0.4, 0.4, 0.75, 8)` donkergrijs, stoelen weggelaten; pitch 3 m.
- [ ] Steps: market.js → screenshots `vismarkt` (x=-120, z=100, h=0) → commit "feat: markt op Vismarkt en Grote Markt en terrassen".

---

### Task 22: Titelscherm en minimap-labels

- Titelscherm (`#title` overlay in index.html): "GTA GRONINGEN" in GTA-achtige brede letters (CSS, font-weight 900, letter-spacing), ondertitel "Stad in de steigers", Martinitoren-silhouet als inline SVG, "Druk op een toets". Verdwijnt bij eerste toets (zelfde moment als audio start).
- Minimap: landmark-namen (afgekort: Martini, Forum, Academie, A-kerk, Stadhuis) naast de gele stippen, en de huidige straatnaam staat al bovenin.
- [ ] Commit "feat: titelscherm en landmark-labels op de minimap".

---

### Task 23: Straatnaambord onderin, missies "rij naar straat X" met snelheidspunten

Gebruiker: "zet het straatnaambord onderin, maak simpele missies, rij naar straat X, geef punten op basis van snelheid".

**Files:** Create `src/lib/missions.js`, `tests/missions.test.js`, `src/missions-ui.js`; Modify `index.html` (bord onderin, missiepaneel, score), `src/hud.js` (doelmarkering op minimap), `src/main.js`.

**HUD-indeling:** straatnaambord `#streetsign` naar `bottom: 24px; left: 50%` (boven de onderrand, tussen minimap en snelheid). Missiepaneel `#mission` bovenin midden: regel 1 klein "MISSIE" geel `#f5c400`, regel 2 groot de doelstraat in kapitalen, regel 3 "afstand 420 m · 0:12". Score `#score` rechtsboven: "SCORE 1.250" wit met gele schaduw. Bij voltooiing 2,5 s een overlay "+ 340 PUNTEN · gem. 38 km/u" in geel, dan automatisch de volgende missie.

**Logica (`src/lib/missions.js`, puur, testbaar):**
- `pickTarget(roads, car, rng, {minDist = 150, maxDist = 700}) → {name, point:[x,z]}`: kies uit wegen met `group === 'road'` en een naam (uniek per naam; neem het midden van het langste segment van die straat), op afstand tussen min en max van de auto; `rng` is een injecteerbare functie (default `Math.random`), test met vaste rng.
- `createMission(target, now) → {target, startedAt: now, startPos}`.
- `isArrived(mission, currentStreetName, now)`: true zodra `currentStreetName === target.name` (de HUD levert dit al via `nearestRoadName`) gedurende ≥ 1 s (bijhouden `arrivedSince`).
- `scoreFor(mission, now, pathLength)`: `elapsed = (now − startedAt)/1000`, `avgSpeed = pathLength / elapsed` (m/s), `points = 100 + round(avgSpeed × 3.6 × 8)` (38 km/u ≈ 404), botsingen tijdens de missie: −25 per botsing (max −100). `pathLength` = som van afgelegde afstand per fysica-stap (main.js telt `hypot(dx, dz)`).
- `distanceTo(mission, car)` voor de HUD.
- Tests: pickTarget respecteert afstanden en kiest alleen benoemde `road`s; isArrived vereist 1 s; scoreFor-voorbeelden (500 m in 47 s ≈ 38 km/u → 404; met 2 botsingen 354; nooit onder 50).

**Integratie (`main.js`):** missie start 3 s na laden (na eerste toets); `N` slaat over; score cumulatief in `localStorage` (`gta-grun-score`), tonen bij laden. HUD-minimap: doelpunt als gele cirkel met zwarte rand; als het buiten de minimap valt, een gele driehoek aan de rand in de richting van het doel. Botsingsteller via `findCollision`-hits per missie.

- [ ] Steps: TDD missions.js → index.html/hud.js/missions-ui.js → main.js → Playwright: na laden `#mission` toont een straatnaam; `#streetsign` staat onderin (bounding box y > 600 bij 720 hoog); screenshot `docs/screenshots/missie.png` → commit "feat: missies 'rij naar straat X' met snelheidspunten, straatnaambord onderin".

---

### Task 24: Extra landmarks: Academiegebouw, Martinikerk, Korenbeurs, Nieuwe Kerk

Backlog 8, 9, 10, 13. Zelfde patroon als taak 14/17: OSM-naam → landmark-id in `scripts/build-city.mjs` `LANDMARKS`, builder in `src/landmarks.js`, skin in `materials.js`/`src/skins/`. Controleer de exacte OSM-namen met `grep -ho 'k="name" v="[^"]*"' .cache/osm/*.osm | sort -u | grep -iE 'korenbeurs|nieuwe kerk|academie|martinikerk'`.

- **Academiegebouw** (Broerstraat, 1909): rode baksteen met witte zandsteen-speklagen om de 1,8 m (skin bestaat; verfijnen met hogere ramen op verdieping 1), centrale ingangspartij: trap `BoxGeometry(10, 1.2, 4)` lichtgrijs vóór de voorgevel-midden, portaal met 2 zuilen en een fronton 10 m breed, 2 hoektorens 6×6 m tot 32 m met groene spitsen (bestaat), middentoren 8×8 m tot 36 m met lantaarn.
- **Martinikerk**: footprint uit OSM, muren 25 m rode baksteen (skin: hoge spitsboogramen 2,5 × 10 m om de 6 m), steunberen: `BoxGeometry(1, 20, 2)` om de 6 m langs de lange zijden (uit footprint-segmenten), leien zadeldak `#3a3f47` (bestaat), koor aan de oostkant 4 m hoger (laatste 25 % van de lengte).
- **Korenbeurs** (Vismarkt, 1865): wit-crème pleister `#efe8d8`, 16 m hoog, voorgevel naar de Vismarkt met 6 zuilen 0,8 m diameter 9 m hoog in een rij, fronton 18 m breed, 3 nissen met donkere "beelden" (`CylinderGeometry` 0,5 × 2,5 donkergrijs).
- **Nieuwe Kerk** (Nieuwe Kerkhof, 1664): kruisvormige footprint uit OSM, 18 m muren rode baksteen, hoog leien dak, centrale toren 10×10 m tot 45 m met open lantaarn (4 pilaren) en groene spits.
- Alle builders hergebruiken `extrudeRing`, `box`, `spire`, `addEdges`; skins via `skinTexture` met nieuwe kinds `korenbeurs`, `nieuwekerk`, `martinikerk2`.
- [ ] Steps: namen checken → LANDMARKS uitbreiden → build:city (landmark-OSM-gebouwen komen terug in city.json, BAG-panden eronder worden gedropt) → builders → screenshots spots `academie` (x=-200, z=-20, h=-1.2), `korenbeurs` (x=-250, z=300, h=-2.6), `nieuwekerk` (x=-30, z=-260, h=0.3) → commit "feat: Academiegebouw, Martinikerk, Korenbeurs en Nieuwe Kerk uitgewerkt".

---

### Task 25: Grachten: kademuren, bruggen, bootjes

Backlog 25, 26, 50. De Diepenring is dé oriëntatie van de binnenstad.

**Files:** Create `src/canals.js` (`buildCanals(city) → {group, collisionPolygons}`), Modify `src/world.js`/`main.js`, `scripts/build-city.mjs` (bruglocaties: wegsegmenten die een waterpolygoon of -lijn kruisen → `city.bridges = [{x, z, rot, length, width}]`), `tests/canals.test.js` (segment-kruising, kade-offsets).

- **Kademuren**: langs elke rand van elke water-polygoon een muur: strook 0,4 m breed, 1,3 m hoog (van y −0,2 tot 1,1), aan de landzijde van de rand (normaal naar buiten = weg van het polygoon-centroid), donkere baksteen `#5a4034` met voegen-textuur; bovenop een lichte dekrand 0,5 m breed `#bdb5a6`. Alle kades gemerged (1 draw call + edges). Water-lijnen (`line`-type) krijgen kades op ±width/2.
- **Bruggen**: voor elk wegsegment dat water kruist (test: segment snijdt een polygoonrand of ligt binnen `width/2 + 2` van een waterlijn): brugdek = de weg zelf (ligt al op y 0,02); voeg leuningen toe: 2 rijen balusters `BoxGeometry(0.08, 1.0, 0.08)` om de 1,5 m langs beide zijden over de kruisingslengte + 4 m, met bovenrail `BoxGeometry(len, 0.06, 0.08)`, kleur zwart-groen `#2f4a3a` (Gronings bruggroen); landhoofden: `BoxGeometry(width + 2, 1.5, 1.2)` in kadesteen aan beide uiteinden. Herebrug en Visserbrug (OSM `name` bevat "Herebrug"/"Visserbrug"): extra 2 hameipalen `BoxGeometry(0.6, 9, 0.6)` en een balans `BoxGeometry(0.4, 0.4, 8)` schuin omhoog (ophaalbrug-silhouet), wit `#f2f2ee`.
- **Bootjes**: 8 statische bootjes op water-polygonen (deterministische posities op ≥ 3 m van de rand, pointInPolygon): romp `BoxGeometry(2, 0.6, 5)` met afgeschuinde boeg (`ExtrudeGeometry` van een boogvorm), kleuren wit/donkerblauw/groen, kajuit `BoxGeometry(1.6, 0.9, 2)`.
- **Botsing**: kademuren als dunne polygonen in `collisionPolygons` (auto kan niet het water in rijden behalve via bruggen); brugleuningen ook.
- [ ] Steps: TDD kruisingsdetectie en kade-offset → pipeline → canals.js → screenshots `herebrug` (zoek de Herebrug-coördinaat in city.json roads met name "Herebrug" en zet de spot 40 m ervoor) en `diepenring` → commit "feat: kademuren, bruggen met leuningen en bootjes langs de Diepenring".

---

### Task 26: Wegdetails en geparkeerde auto's

Backlog 27, 28, 29, 58, 61, 57.

- **Kinderkopjes uit OSM**: pipeline schrijft `surface` van wegen door; in world.js krijgen `pedestrian`/`road` met `surface in (sett, cobblestone, paving_stones)` het `cobbleTexture`-materiaal (met uv, aparte merge).
- **Rode fietspaden**: alleen `cycleway` of `cycleway:*` / `bicycle=designated`; andere `cycleway`-ways zonder deze tags → grijs.
- **Wegmarkering**: onderbroken witte kantlijnen (strook 0,12 m, 1 m streep / 2 m gat) langs `road`-wegen ≥ 6 m breed; middenstreep niet (NL binnenstad heeft die meestal niet). Haaientanden: driehoekjes 0,5 m bij OSM-nodes `highway=give_way` dwars op de weg. Zebrapaden: witte banen 0,5 × wegbreedte om de 0,5 m bij nodes `crossing=zebra`. Alles als platte geometrie op y 0,025 in één merge.
- **Trottoirband**: langs elke `road`-weg een band 0,25 m breed, 0,12 m hoog aan beide zijden `#c8c2b4`; auto hobbelt niet (fysica blijft 2D), puur visueel.
- **Geparkeerde auto's**: pipeline: wegen met `parking:lane:*`/`parking:both`/`parking:right`/`parking:left` ≠ no → langs die zijde om de 6,5 m een geparkeerde auto met 60 % bezetting (deterministisch). Mesh: hergebruik `createCarMesh` uit taak 16 als `InstancedMesh`-variant (eenvoudige versie: carrosserie + cabine + wielen als 3 InstancedMeshes), NL-kleurverdeling: grijs 30 %, zwart 25 %, wit 20 %, blauw 10 %, rood 8 %, overig 7 %. Botsing: rechthoek 4,2 × 1,8.
- [ ] Steps: pipeline (TDD: surface doorgeven, parking-zijden, give_way/zebra-nodes) → world.js → screenshots `straat` en `grotemarkt-noord` → commit "feat: kinderkopjes, wegmarkering, trottoirbanden en geparkeerde auto's uit OSM".

---

### Task 27: Beeldtrilling en flikkering verhelpen (interpolatie, camera, dieptelagen)

Gebruiker: "soms trilt het beeld tijdens het rijden, artifacts?". Twee oorzaken: (a) vaste fysica-stap zonder render-interpolatie + camera-lerp per frame → schokken bij ≠ 60 Hz; (b) z-fighting door lagen op 5–20 mm en near-plane 0,5 m.

**Files:** Modify `src/main.js`, `src/camera.js`, `src/world.js` (laaghoogtes), `src/materials.js` indien constanten daar staan; `tests/camera.test.js` (nieuw, pure helper).

- [ ] **Step 1: Render-interpolatie.** In `main.js`: bewaar vóór elke fysica-stap `prev = {x, z, heading}` van de auto (de laatste stap vóór het renderen) en na de stappen `curr`. `alpha = acc / FIXED_DT` (0..1). Render-positie `x = prev.x + (curr.x − prev.x) × alpha`, idem z; heading via kortste hoekverschil (`wrap(curr.h − prev.h)`). Gebruik deze geïnterpoleerde pose voor `carMesh`, camera én HUD. Pure helper `interpolatePose(prev, curr, alpha)` in `src/lib/pose.js` met test (incl. hoek-wrap rond ±π).
- [ ] **Step 2: Camera tijdgebaseerd.** `createChaseCamera`: lerp-factor `1 − Math.exp(−dt × 8)` i.p.v. vaste 0,1; `update(pose, dt)`. `first` resetten bij respawn (exporteer `snap()` en roep die in main.js bij R en bij start aan). Lookahead: kijkpunt 1,5 m boven én `speed × 0,15` m vóór de auto zodat de camera bij hoge snelheid iets verder kijkt (max 4 m).
- [ ] **Step 3: Dieptelagen.** Laaghoogtes verhogen en centraliseren in `src/layers.js`: `GROUND 0, WATER 0.03, GREEN 0.06, PLAZA 0.08, CYCLE 0.10, PED 0.11, ROAD 0.12, MARKING 0.14`. Camera `near = 1.0`, `far = 1500`. Ground-materiaal `polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1` zodat vlakke lagen altijd winnen. Renderer: `logarithmicDepthBuffer` NIET gebruiken (kost prestaties en breekt EdgesGeometry-dieptes); test eerst met de offsets.
- [ ] **Step 4: Schaduw-shimmer.** Schaduwcamera van de zon volgt de auto in stappen van 2 m (snap `sun.position` en `sun.target.position` op een 2 m-raster rond de auto, met bereik ±250 m i.p.v. ±400) zodat de schaduwresolutie hoger is en randen niet kruipen.
- [ ] **Step 5: Verificatie.** Playwright-script in scratchpad: rij 3 s op W bij een geëmuleerde framerate van 30 fps (`page.evaluate` kan rAF niet throttlen; gebruik in plaats daarvan CDP `Emulation.setCPUThrottlingRate(4)`) en maak 2 screenshots 100 ms uit elkaar; de auto moet in beide op dezelfde schermpositie staan (chase-camera), verschil < 2 px — meet met een pixel-vergelijking van het rode carrosserie-centroid. Rapporteer de meting. `npm test` groen. Commit "fix: render-interpolatie, tijdgebaseerde camera en dieptelagen tegen trilling en z-fighting".

#### Task 24 — aanvulling: Der Aa-kerk repareren en inspectiecamera

Gebruiker: "A-kerk ziet er gek uit". Oorzaken in `landmarks.js`: toren hardcoded op `cx − 20` ongeacht oriëntatie; zadeldak as-uitgelijnd (`w >= d`) i.p.v. langs de lengteas; ui-spits te dik.

- [ ] **Step 0: Inspectiecamera.** `?cam=<landmark-id>` (of `?cam=x,z`) in `main.js`: vaste camera op 70 m afstand van het landmark-centroid, 35 m hoog, kijkend naar centroid + 15 m hoogte, vanuit het zuidwesten; auto en HUD verborgen (`#hud` display none). Gebruik dit in `scripts/screenshots.mjs` voor spots `cam-martinitoren`, `cam-aakerk`, `cam-academiegebouw`, `cam-forum`, `cam-stadhuis`, `cam-korenbeurs`, `cam-nieuwekerk`.
- [ ] **Step 0b: Der Aa-kerk.** Lengteas = langste zijde van de footprint (hergebruik de longest-edge/obb-helper uit `geometry.js` `roofForRing`); schip-dak als prisma langs die as; toren op het westelijke uiteinde van de as (het uiteinde met de kleinste x na projectie op de as), 12×12 m, 54 m hoog; ui-koepel `SphereGeometry(5.5, 12, 8)` geschaald (1, 0.8, 1) op 57 m, lantaarn `CylinderGeometry(2.5, 2.5, 5, 8)` op 62 m, spits `ConeGeometry(2.2, 10, 8)` tot 76 m; alles in `#2f3338` behalve de toren in gele baksteen-skin. Dwarsschip (transept) als tweede prisma dwars op de as op 60 % van de lengte, 70 % van de breedte.
- [ ] Beoordeel met `cam-aakerk.png`: toren aan het westeinde, dak langs de kerk, spits slank.

---

### Task 28: Gevelverfijning uit BAG-bouwjaar: geveltoppen, dakkapellen, schoorstenen, deuren

Backlog 42–47. Alles procedureel op basis van `bouwjaar`, `height`, `dakType` en footprint-zijden uit `city.json`; geometrie als InstancedMesh of gemergede meshes, ≤ 8 draw calls extra.

- **Geveltoppen** (bouwjaar < 1700, of 1700–1800 bij 40 %): op de straatzijde (footprint-zijde dichtst bij de dichtstbijzijnde weg, hergebruik `nearestRoad`-index) een trapgevel: 3–5 treden `BoxGeometry` oplopend naar het midden, breedte = zijde, dikte 0,4 m, bovenop de muur, zelfde era-kleur; bij 1700–1800 een klokgevel: `ExtrudeGeometry` van een klokprofiel (halve cirkels) 0,4 m dik.
- **Schoorstenen**: op daken met `dakType` slanted/multiple en nokhoogte > 6 m: 1 schoorsteen per 8 m nok, `BoxGeometry(0.6, 1.2, 0.6)` baksteen `#7a4a3a` op de nok (nok = hoogste roof-driehoeken: neem de hoogste vertex van de roof-run en zet de schoorsteen 1 m ernaast).
- **Dakkapellen**: woonhuizen (footprint-oppervlak 40–200 m², slanted) met 50 % kans: één dakkapel `BoxGeometry(1.8, 1.2, 1.2)` wit `#f1ede4` met donker raam op het dakvlak aan de straatzijde, 1,2 m boven de dakvoet.
- **Deuren**: op elke straatzijde van elk pand één deur: `PlaneGeometry(1.0, 2.2)` donkergroen/zwart/bruin (deterministisch) 0,02 m vóór de gevel op 0 m, op 1/3 van de zijde; plus een trede.
- **Ramen alleen op buitenmuren**: in world.js de `facadeTexture` alleen op muren met `on_footprint_edge: true` (pipeline moet dit vlag doorgeven in de bin: gebruik een 2e Int16-run per gebouw `innerWallStart/innerWallCount`, gerenderd met effen era-kleur zonder ramen).
- [ ] Steps: pipeline-vlag (TDD) → `src/facades.js` met `buildFacadeDetails(city)` → screenshots `straat`, `cam-aakerk` → commit "feat: geveltoppen, dakkapellen, schoorstenen en deuren op basis van bouwjaar".

---

### Task 29: Water, lucht en avond

Backlog 49, 52, 54, 63, 82.

- **Water**: `MeshStandardMaterial` met `roughness 0.15, metalness 0.3`, kleur `#3b6e78`, een normal-map uit een procedurele ruis-canvas (256², tileable) met `normalScale 0.15` en uv-scroll 0,02 m/s via `tex.offset` in de loop (uv moet behouden blijven voor water: `uniform(..., true)`). Reflectie: `scene.environment` = een klein `PMREM` van een procedurele lucht (`THREE.CubeTexture` uit 6 canvas-gradients) zodat water en autolak de lucht spiegelen.
- **Lucht**: `Sky`-achtige gradient via een grote `SphereGeometry(1400)` met `BackSide`-ShaderMaterial: horizon `#dfe6ec` → zenit `#7fa7d0`; wolkenlaag: 40 platte `PlaneGeometry` sprites met zachte witte procedurele blobs op 300 m hoogte, langzaam drijvend.
- **Dag/nacht** (toets T wisselt, 3 standen: dag, avond, nacht): zonhoogte/kleur, hemellicht, mist en luchtgradient interpoleren over 2 s; nacht: ramen van 30 % van de panden emissive warmgeel (2e facade-textuur met verlichte ramen, materiaal-wissel per era-mesh is te grof → gebruik een `emissiveMap` van dezelfde raamtextuur met `emissive #ffd890` en `emissiveIntensity` 0 (dag) → 0,8 (nacht)); lantaarns emissive aan; koplampen van de auto: 2 `SpotLight`s (alleen 's nachts aan) + lichtkegel-mesh.
- [ ] Steps: `src/sky.js`, `src/daycycle.js` → main.js → screenshots `spawn` dag en `nacht` (via `?time=night`) → commit "feat: water met reflectie, lucht met wolken en dag/avond/nacht".

---

### Task 30: Grote kaart, fotomodus en pauzemenu

Backlog 75, 79, 80, 83.

- **Grote kaart** (toets K): fullscreen overlay-canvas met alle wegen, water, groen, pleinen, landmarks met naam en de auto; straatnamen langs wegen > 60 m lang (tekst gedraaid langs het langste segment); missiedoel (T23) gemarkeerd. Zoom met scroll, pan met slepen. Esc/K sluit.
- **Vrije camera / fotomodus** (toets P): HUD verbergen, camera los van de auto: WASD beweegt de camera, muis-drag draait (pointer lock), Q/E omhoog/omlaag, Shift sneller; toets Enter download een PNG (`renderer.domElement.toBlob`), bestandsnaam `gta-groningen-<x>-<z>.png`. Spel pauzeert (fysica stopt).
- **Pauzemenu** (Esc): overlay met "Doorgaan", "Bediening", "Geluid aan/uit", "Kwaliteit: hoog/laag" (laag = schaduwen uit, pixelRatio 1, geen edge lines), "Respawn". Instellingen in localStorage.
- [ ] Steps: `src/bigmap.js`, `src/freecam.js`, `src/menu.js` → index.html overlays → Playwright: K toont `#bigmap`, Esc toont `#menu` → commit "feat: grote kaart, fotomodus en pauzemenu".

---

### Task 31: Missies uitgebreid: typen, richtingpijl, combo, highscore, drift-score

Backlog 67, 68, 69, 72, 73. Bouwt op `src/lib/missions.js` (`pickTarget`, `createMission`, `isArrived`, `scoreFor`) en `src/missions-ui.js` (`#mission`-paneel) uit taak 23; `missionPoints` hieronder vervangt de snelheidsformule in `scoreFor` (botsingsaftrek blijft).

**Files:** Modify `src/lib/missions.js`, `src/missions-ui.js`, `src/hud.js`, `index.html`; Create `src/arrow.js`, `src/score.js`, `tests/score.test.js`.

- **Missietypen** (deterministisch afgewisseld: rij-naar-straat, bezorg, foto): *bezorg* = rij binnen 15 m van een landmark-centroid (`city.landmarks`), tekst "Bezorg bij het Academiegebouw"; *foto* = stop (|v| < 0,5 m/s) binnen 10 m van het doel en blijf 2 s staan, tekst "Fotografeer de Martinitoren", HUD toont een zoomende witte kaderhoek 2 s; *rij-naar-straat* ongewijzigd.
- **Richtingpijl**: `src/arrow.js` exporteert `createArrow()` → `{mesh, update(carPose, target)}`: platte pijl `ExtrudeGeometry` (lengte 1,6 m, geel `#ffcc00`, emissive 0,4) 2,4 m boven de auto, draait naar het doel (`atan2`), deint 0,15 m op `sin(t·3)`; verborgen zonder actieve missie.
- **Score** (`src/score.js`, pure functies): `missionPoints(seconds, distanceM)` = `max(100, round(distanceM / seconds · 60))` (gemiddelde snelheid × 60); `comboMultiplier(streak)` = `1 + 0.25·min(streak, 8)` (streak = missies op rij zonder botsing, reset bij botsing: `resolveCollision` geeft al `hit`); `driftPoints(slipAngleRad, speed, dt)` = `speed · |slip| · 20 · dt` als `|slip| > 0,25` en `speed > 8`, anders 0 — opgeteld tot de slide eindigt en dan als "+N drift" getoond.
- **Highscore**: `localStorage['gta-groningen.highscores']` JSON-array max 10 `{score, date}`; getoond in het pauzemenu (T30) of, zolang T30 niet bestaat, onder de score bij toets H.
- Tests: `missionPoints(60, 1000) === 1000`, minimum 100; `comboMultiplier(0) === 1`, `(4) === 2`, `(20) === 3`; `driftPoints` 0 onder drempel en > 0 erboven; highscore-insert houdt gesorteerd max 10 (jsdom of een in-memory storage-object als parameter).
- [ ] Steps: TDD score.js → arrow.js → missions.js-typen → HUD → Playwright: start, `#mission` bevat "Bezorg"/"Fotografeer"/"Rij naar" → commit "feat: missietypen, richtingpijl, combo en drift-score met highscores".

---

### Task 32: Straatmeubilair en bebording uit OSM

Backlog 30, 31, 51, 59, 60. Alles uit OSM-nodes/-ways die de pipeline nu nog weggooit; props als `InstancedMesh` per type (≤ 10 draw calls totaal).

**Files:** Modify `scripts/build-city.mjs`, `src/lib/osm.js` (TDD), Create `src/furniture.js` (`buildFurniture(city) → {group, collisionPolygons}`), `tests/furniture.test.js`.

- **Pipeline**: `city.props` krijgt extra `kind`s: `bench` (`amenity=bench`), `bin` (`amenity=waste_basket`), `signal` (`highway=traffic_signals`), `sign` (`traffic_sign=*` of node `highway=stop`/`give_way`, met `code` = eerste waarde, bijv. `NL:B6`), `flowerbed` (polygon `landuse=flowerbed`/`leisure=garden` < 400 m²). `rot` voor nodes op een weg = richting van het dichtstbijzijnde wegsegment (functie `segmentHeading` in osm.js, getest).
- **3D-straatnaambordjes**: voor elke weg met naam, aan beide uiteinden: een bordje `PlaneGeometry(0.7, 0.18)` met canvas-tekst (wit op `#1b4ea1`, letterhoogte 0,12 m, Nederlandse stijl) op 2,6 m hoogte, 0,05 m vóór de dichtstbijzijnde gevelmuur (zoek de dichtstbijzijnde BAG-footprint-rand binnen 8 m; anders op een paaltje `CylinderGeometry(0.03, 0.03, 2.6)`). Textuur-atlas 2048² met alle namen (één materiaal).
- **Meubilair**: bankje = zitting `BoxGeometry(1.8, 0.05, 0.45)` + rug + 2 poten, hout `#8a6a46`/staal `#444`; prullenbak `CylinderGeometry(0.25, 0.22, 0.9)` groen `#2d5a3a`; verkeerslicht: paal 3,5 m + kast `BoxGeometry(0.3, 0.9, 0.3)` zwart met 3 emissive bolletjes (rood aan); verkeersbord: paal 2,3 m + rond `CircleGeometry(0.35)` met canvas (B6 haaientand-driehoek, C1 wit-rood inrijverbod, A1 "30" zone: lookup op `code`, onbekend → blauw vierkant); perk: `flatPolygon` groen `#4c7a3a` 0,15 m hoog met rand.
- **Botsing**: bankjes, verkeerslichten en bordpalen als kleine vierkanten in `collisionPolygons` (palen 0,2 m).
- [ ] Steps: TDD osm-extractie (`segmentHeading`, prop-kinds) → pipeline → furniture.js → screenshot `grotemarkt-noord`, `straat` → commit "feat: straatmeubilair, verkeersborden en 3D-straatnaambordjes uit OSM".

---

### Task 33: Techniek: tegel-culling, worker-decoder, seed, foutpaden, build:all, README

Backlog 87, 91, 92, 95, 96, 97, 98.

**Files:** Modify `src/world.js`, `src/main.js`, `scripts/*`, `package.json`, `README.md`; Create `src/lib/prng.js`, `src/worker/buildings.worker.js`, `tests/prng.test.js`, `tests/tiles.test.js`.

- **Tegel-culling**: BAG-geometrie mergen per 100 m-tegel (`tileKey(x,z) = floor(x/100)+','+floor(z/100)`) × era-materiaal i.p.v. stadsbreed; per tegel één `Mesh` met correcte `boundingSphere` zodat Three frustum-culled; `?stats=1` toont vóór/na draw calls en triangles in het rapport (doel: triangles per frame −50 % bij grondcamera; draw calls ≤ 250).
- **Worker**: `buildings.worker.js` decodeert `buildings.bin` (Int16 → Float32 posities/normalen/uv per tegel-materiaal) en post `Transferable` ArrayBuffers; main thread bouwt alleen `BufferGeometry`. Laadbalk `#loading` (bestaat vanaf T22 of maak hem) toont "Gebouwen decoderen…" met percentage. Vitest-test voor de pure decodeerfunctie (`decodeBuildings(buffer, format)`), gedeeld tussen worker en test.
- **PRNG**: `src/lib/prng.js` exporteert `mulberry32(seed) → () => [0,1)`; alle `Math.random`/id-hash-willekeur in world.js, landmarks.js, props en kramen via één `rng = mulberry32(city.seed ?? 1337)`; test: twee generators met dezelfde seed geven dezelfde reeks, verschillende seeds verschillen.
- **Foutpad**: geen WebGL2 (`canvas.getContext('webgl2') === null`) → `#error` toont "Deze browser ondersteunt geen WebGL 2. Probeer Chrome, Edge of Firefox." en de game-loop start niet; `renderer` in try/catch.
- **Perf-HUD**: `?stats=1` ook via toets F toggelbaar (fps, draw calls, triangles, geladen tegels).
- **build:all**: `npm run build:all` = `fetch:osm` (cache) → `fetch:bag` (cache) → `build:city` → `vite build`; `scripts/build-all.mjs` slaat stappen over als de cache-checksum (`sha1` van `.cache/**`) gelijk is aan `.cache/checksum`.
- **README**: secties "Screenshots" (`docs/screenshots/*.png`), "Bediening", "Databronnen en licenties" (OSM ODbL, 3D BAG CC BY 4.0), "Hoe voeg je een landmark toe" (LANDMARKS in build-city.mjs → BUILDERS in landmarks.js → screenshot-spot), "Pipeline" (build:all).
- [ ] Steps: TDD prng + tileKey + decodeBuildings → worker → culling → foutpad → build-all → README → commit "perf: tegel-culling en worker-decoder; chore: seed, WebGL-foutpad, build:all, README".

---

### Task 34: Extra herkenningspunten binnen de bbox: Prinsenhof, Harmonie/UB, Herestraat, Waagstraat

Backlog 12, 15, 17, 36. Zelfde mechaniek als T14/T24: `LANDMARKS` in `scripts/build-city.mjs` (OSM `name`-match, ook op `relation`-outer-rings), `BUILDERS` in `src/landmarks.js`, inspectie via `?cam=<id>`.

- **Prinsenhof + Prinsentuin** (`prinsenhof`, OSM name "Prinsenhof"; tuin: `leisure=garden` met name "Prinsentuin"): hoofdgebouw rode baksteen `#8c3b2e` met witte speklagen om de 1,2 m, zadeldak leien; tuinmuur 2,2 m hoog, 0,4 m dik langs de tuin-polygoonrand (merge), `#7a4a3a`; **zonnewijzerpoort** aan de Turfsingel-zijde (zijde dichtst bij weg met name "Turfsingel"): poortblok `BoxGeometry(4, 5, 1)` wit `#efe9dc` met ronde doorgang (ExtrudeGeometry met hole) en blauwgouden wijzerplaat `CircleGeometry(1.2)` `#1f3f7a`; hagen in de tuin: 4 rechte hagen `BoxGeometry(L, 1.1, 0.6)` `#3f6b35` langs de langste as.
- **Harmoniegebouw + Universiteitsbibliotheek** (`harmonie`, name "Harmoniegebouw"; `ub`, name "Universiteitsbibliotheek"): roodbruine baksteen `#9b4a3c` met witte horizontale betonbanden om de 3,4 m (verdiepingshoogte) en doorlopende raamstroken (skinTexture-variant `'ub'`).
- **Herestraat** (geen landmark, wel straatstijl): alle BAG-panden met een zijde binnen 6 m van een weg met name "Herestraat" krijgen op die zijde op de begane grond een winkelpui: glasvlak `PlaneGeometry(zijde − 0,6, 3,2)` `#1b2a3a` metalness 0.6 op 0,05 m vóór de gevel, met luifel `BoxGeometry(zijde − 0,4, 0,1, 1,2)` `#2c2c2c` op 3,4 m. Herestraat is `highway=pedestrian`: auto rijdt er niet (bestaand gedrag? zo niet: pedestrian-wegen blijven berijdbaar, dit is fase 1) — géén wijziging in botsing.
- **Waagstraat-complex (Natalini)** (`waagstraat`, name bevat "Waagstraat" of de panden aan de Grote Markt-westzijde zuid van het Stadhuis binnen 25 m van de weg "Waagstraat"): rode baksteen `#a04a3a`, ronde erkers: per 8 m zijde een halve `CylinderGeometry(1.6, 1.6, h − 1, 12, 1, false, 0, π)` tegen de gevel, lichte zandsteen band `#d9cfb8` op 1,0 m en bovenaan.
- [ ] Steps: LANDMARKS uitbreiden (TDD: naam-match op relation outer) → builders → screenshots `cam-prinsenhof`, `cam-harmonie`, `herestraat` (spot op Herestraat x,z uit city.json roads), `cam-waagstraat` → commit "feat: Prinsenhof met zonnewijzerpoort, Harmonie/UB, Herestraat-puien en Waagstraat-erkers".

---

### Task 35: Bbox naar het zuiden: Hoofdstation, Groninger Museum, Oosterpoort

Backlog 11, 14, 16. De zuidrand ligt nu op de Diepenring; station en museum zijn dé herkenning voor wie met de trein komt.

- **Data**: `BBOX` in `src/lib/coords.js` 350 m naar het zuiden (lat min − 0,00315); `scripts/build-city.mjs` haalt de extra OSM-tegel(s) op (zelfde tiling, cache `.cache/osm/`), `scripts/fetch-bag.mjs` haalt extra BAG-pagina's voor de nieuwe strook (cache-bestanden `page-NNN.json` aanvullen; bestaande niet opnieuw ophalen). Budget: `buildings.bin` ≤ 11 MB, `city.json` ≤ 2,4 MB (ruling: spec-limiet 2 MB mag met 20 % groeien voor de stationsstrook); bij overschrijding: Int16-quantisatie behouden en ramen-uv weglaten voor panden < 40 m².
- **Hoofdstation** (`station`, name "Groningen" + `railway=station` of building name "Hoofdstation"): neorenaissance: rode baksteen `#8c3b2e` met zandstenen banden `#d9cfb8`, middenrisaliet met hoog zadeldak + 2 hoektorens met leien spits (6 m), grote rondboogvensters (skinTexture `'station'` 3 m hoge bogen), stationsplein (plaza-polygoon) met fietsenstalling-blok (T18-fietsenrek ×20). Spoor: OSM `railway=rail` als donkergrijze strook 3 m met ballastkleur `#6b6b66` op `GROUND + 0.01`, perrons `railway=platform` lichtgrijs 0,8 m hoog.
- **Groninger Museum** (`museum`, name "Groninger Museum"): drie paviljoens (footprint splitsen op de twee langste insnoeringen; valt dat tegen: drie oriented boxes van 1/3 lengte): west goud `#d8a21a` cilinder-ish (CylinderGeometry 12 m hoog), midden okergeel `#e2b84b` ronde kiosk, oost: Coop Himmelb(l)au-dek: lichtblauwe gekantelde platen `#8fb7d9` (3 × `BoxGeometry(14, 0.6, 9)` onder ±0,25 rad) op 10 m; Mendini-paviljoen gestapeld (`BoxGeometry` 2 lagen, rood `#c23b3b` en blauw `#2f5fa8`); op water (de museumbrug-polygoon bestaat in OSM als `bridge`): landhoofd-stroken.
- **Oosterpoort** (`oosterpoort`, name "De Oosterpoort"): donkerbruin blok `#4a3a2e` met één grote glaspui (`#1b2a3a`, metalness 0.6) over de volle noordzijde (zijde dichtst bij "Trompsingel"), 8 m hoog.
- [ ] Steps: bbox + fetch (TDD: tegel-indeling dekt nieuwe bbox) → budgetcheck → builders → screenshots `cam-station&from=n`, `cam-museum&from=n`, `cam-oosterpoort` → commit "feat: bbox zuidwaarts met Hoofdstation, Groninger Museum en Oosterpoort".

---

### Task 36: Bediening en modi: gamepad, touch, auto-keuze, Diepenring-race, deelbare link

Backlog 71, 76, 77, 78, 85.

- **Gamepad** (`src/input.js`): Gamepad API gepold per frame: linker stick x → steer (deadzone 0,15), RT/`buttons[7]` gas, LT/`buttons[6]` rem/achteruit, A handrem, Y respawn, Start = pauze (T30). Toetsenbord blijft werken; grootste absolute waarde wint.
- **Touch** (`src/touch.js`): bij `navigator.maxTouchPoints > 0` een overlay met links een virtuele joystick (sturen) en rechts twee knoppen (gas, rem), `pointer events`, 64 px knoppen, semi-transparant; ook de HUD-schaal 1,25× op schermen < 700 px breed.
- **Auto-keuze** (`src/car-mesh.js` krijgt `createCarMesh(kind)` met `kind in ('hatchback', 'bestelbus', 'bus')`): bestelbus = hogere bak (h 2,0, l 4,8) wit; Qbuzz-bus = 12 × 2,5 × 3,2 m geel `#f2c200` met zwarte raamband, `TUNING`-override: maxSpeed 20, accel 6, wheelbase 6, grip 4; keuze via `?car=` en in het pauzemenu/titelscherm (T22/T30), onthouden in localStorage.
- **Diepenring-race** (`src/race.js`): toets R lang (of menu) start een checkpoint-race: 12 checkpoints langs de wegen met name in ("Noorderhaven", "Spilsluizen", "Turfsingel", "Schuitendiep", "Zuiderdiep", "Hereweg"?, "Westerhaven", "Hoge der A") — neem per naam het middelpunt van de langste weg; volgorde rechtsom; checkpoint = ring `TorusGeometry(4, 0.3)` geel; tijd en beste ronde in localStorage; HUD toont "Checkpoint 3/12" en tijd.
- **Deelbare link**: tijdens rijden `history.replaceState` met `?x=&z=&h=` (1 decimaal), gedebounced 1 s, alleen als de auto bewoog; toets L kopieert de URL (`navigator.clipboard.writeText`) en toont "Link gekopieerd" 2 s.
- Tests: deadzone/mapping pure functie (`mapGamepad(axes, buttons)`), race-checkpoint-volgorde (hoek rond origin oplopend), debounce-functie.
- [ ] Steps: TDD mapGamepad + checkpoint-sort → input/touch → car kinds → race → link → Playwright: `?car=bus` laadt gele bus (screenshot `bus`) → commit "feat: gamepad, touch, auto-keuze, Diepenring-race en deelbare link".

---

### Task 37: Sfeer: dakkleuren uit luchtfoto, regen, meeuwen, gevelvoet, muurreclame, Gronings

Backlog 41, 55, 56, 62, 64, 65.

- **Dakkleur uit PDOK-luchtfoto** (pipeline, `scripts/fetch-aerial.mjs`): PDOK WMS `https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0` layer `Actueel_ortho25`, 8 tegels van 1024² over de bbox (cache `.cache/aerial/`), licentie CC BY 4.0 (vermeld in README). Per pand: gemiddelde kleur van de pixels in de footprint (rasterize via `pointInPolygon` op een 0,5 m-grid), opgeslagen als `roofColor` (hex) in `city.json` buildings; world.js kleurt roof-driehoeken met vertex colors uit `roofColor` (vervangt de helling-kleur; helling blijft als schaduwfactor ×0,85 voor steile vlakken). Mislukt de fetch → bestaande kleuren, waarschuwing.
- **Regen** (toets `G` wisselt; `?weather=rain`): 1 `Points` met 4000 druppels in een 60 m-kolom rond de camera, `PointsMaterial` 0,08, blauwgrijs, snelheid 9 m/s, respawn bovenin; wegdek-materialen `roughness` 0,9 → 0,35 en `metalness` 0 → 0,25 in regen; mist dichter (200/700); lucht `#8f9aa6`.
- **Meeuwen**: 12 `Sprite`s (canvas-vleugelvorm 2 frames, wisselend 4 Hz) die in 2 kringen van 40 m boven de Diepenring (water-polygoon-centroïden) vliegen op 25 m hoogte, 6 m/s.
- **Gevelvoet**: BAG-muren krijgen `vertexColors`: vertex-kleur op y < 1,5 m lineair van 0,78 (onder) naar 1 (boven) → donkerder plint zonder extra geometrie (pipeline schrijft geen extra data; world.js berekent uit y).
- **Muurreclame**: blinde muren (BAG-muur > 6 m breed, > 7 m hoog, geen straatzijde binnen 10 m) met 25 % kans een canvas-textuur `PlaneGeometry` 0,05 m vóór de muur: wit op donkerrood, teksten uit lijst: "Groningen, er gaat niets boven", "Moi!", "Stad", "Martini", "Nait soez'n"; verweerd (ruis-alpha).
- **Gronings** (instelling, localStorage `gta-groningen.lang`): UI-strings via `src/strings.js` `{nl, gn}` (`t('mission.go')`); gn: "Moi!", "Goud zo!", "Rie noar …", "Haalt op bie …"; wisselbaar in pauzemenu (T30) of `?lang=gn`.
- [ ] Steps: aerial-fetch (TDD: pixel-gemiddelde over footprint op een testraster) → roofColor → regen/meeuwen/voet/reclame → strings → screenshots `spawn` (dag) en `regen` (`?weather=rain`) → commit "feat: dakkleuren uit luchtfoto, regen, meeuwen, gevelplint, muurreclame en Gronings".

---

### Task 38: Techniek 2: compressie en laadbalk, LOD, textuur-atlas, CI, DOM-tests, opschoning

Backlog 86, 88, 90, 93, 94, 99, 100.

- **Compressie + laadbalk**: `vite-plugin-compression` (gzip + brotli) voor `dist/`; loader leest `buildings.bin` met `ReadableStream` en `Content-Length` → `#loading` voortgangsbalk ("Gebouwen laden… 43 %"); fallback zonder Content-Length: onbepaalde balk.
- **LOD**: per tegel (T33) twee meshes: `near` (met ramen-uv) en `far` (zelfde geometrie, effen era-materiaal zonder map); per frame zichtbaar schakelen op afstand tegel-centrum → camera > 400 m (hysterese 40 m). Meet triangles vóór/na in het rapport.
- **Textuur-atlas**: alle era-gevelstijlen (facadeTexture-varianten) in één 2048² canvas-atlas; uv-offset per era in de pipeline-run i.p.v. aparte materialen → BAG-muren 1 materiaal per tegel (draw calls per tegel 5 → 1). Edge lines ongewijzigd.
- **CI**: `.github/workflows/ci.yml`: `npm ci`, `npm test`, `npm run build`, Playwright-screenshots (`npx playwright install chromium --with-deps`), artefact `docs/screenshots`; deploy naar GitHub Pages bij push op `main` (`actions/deploy-pages`, `base: '/gta-groningen/'` in vite.config via env).
- **DOM-tests**: Vitest met `environment: 'jsdom'` voor `tests/hud.test.js` (bord-hysterese: 2 updates nodig voor wissel) en `tests/missions-ui.test.js` (overlay-tekst na `startMission`).
- **Spec en plan bijwerken**: `docs/superpowers/specs/…-design.md` sectie "Werkelijke architectuur (na implementatie)": BAG-pipeline, binair formaat, landmarks, props, missies, audio; plan-header "Status" met afgeronde taken.
- **Opschoning**: één texture-cache in `src/materials.js`; magic numbers in `world.js`/`landmarks.js`/`hud.js` naar benoemde constanten bovenaan het bestand; ESLint (`eslint:recommended`, `npm run lint`) zonder fouten; dode code (ongebruikte exports, `MARKING`-laag als ongebruikt) weg.
- [ ] Steps: compressie/laadbalk → LOD → atlas → CI → DOM-tests → docs → lint → commit "chore: compressie, LOD, textuur-atlas, CI, DOM-tests, docs en lint".

---

### Task 39: Changelog in het spel ("Wat is nieuw")

Gebruiker: "hou een changelog bij die ik kan openen in het spel door ergens op te klikken en kan zien wat de laatste verbeteringen zijn geweest".

**Files:** Create `scripts/build-changelog.mjs`, `public/changelog.json` (gegenereerd, wél gecommit), `src/changelog.js`, `tests/changelog.test.js`; Modify `index.html`, `src/main.js`, `package.json`.

- **Generator** (`scripts/build-changelog.mjs`, `npm run build:changelog`, ook als `prebuild`- en `predev`-stap): leest `git log --date=short --format=%H%x1f%ad%x1f%s` en houdt commits met prefix `feat:`/`fix:`/`perf:` (niet `docs:`/`chore:`/`test:`). Pure functie `parseLog(text) → [{hash, date, type, text}]` en `groupByDate(entries) → [{date, entries}]` in `src/lib/changelog.js` (getest: prefix-filter, volgorde nieuwste eerst, groepering per dag, `type` = feat|fix|perf). Schrijft `public/changelog.json` `{generatedAt, days: [...]}`, max 200 regels. Tekst in het Nederlands zoals de commit-berichten al zijn; het prefix wordt in de UI een label ("nieuw", "fix", "sneller").
- **UI** (`src/changelog.js`, `createChangelog() → {toggle(), close()}`): knop `#whatsnew` rechtsboven onder de score: "✦ Wat is nieuw" (klikbaar, `pointer-events: auto`, 14 px, halftransparant donker vlak, gele tekst `#f5c400`); badge met het aantal nieuwe regels sinds het laatste bezoek (`localStorage['gta-grun.changelog.seen']` = laatst geziene commit-hash). Overlay `#changelog`: gecentreerd paneel max 560 px breed, 70 % hoogte, scrollbaar, donker `#101418ee`, titel "Wat is nieuw", per dag een kop (datum als "9 oktober 2026" via `Intl.DateTimeFormat('nl-NL', {dateStyle:'long'})`) met daaronder regels `[label] tekst`. Sluiten via knop ✕, Esc of klik buiten het paneel; toets `C` opent/sluit ook. Zolang de overlay open is, pauzeert de fysica (main.js: `paused` vlag, zelfde haakje als het latere pauzemenu uit T30).
- **Fetch**: `fetch('changelog.json')` bij laden, fout → knop verbergen (geen crash).
- [ ] Steps: TDD parseLog/groupByDate → generator + npm-scripts → UI → Playwright: klik `#whatsnew` → `#changelog` zichtbaar met ≥ 1 regel; Esc sluit; screenshot `docs/screenshots/changelog.png` → commit "feat: changelog 'Wat is nieuw' in het spel, gegenereerd uit git".

---

### Task 40: Verkeer: wegengraaf, auto's, Qbuzz-bussen en fietsers

Gebruiker: "heb je al iets voor verkeer?" Backlog 38, 39 (fase 2 naar voren gehaald). Eerste bewegende agenten; voetgangers en politie volgen in T41.

**Files:** Create `src/lib/roadGraph.js`, `src/lib/traffic.js` (pure simulatie), `src/traffic.js` (rendering), `tests/roadGraph.test.js`, `tests/traffic.test.js`; Modify `src/lib/osm.js`/`scripts/build-city.mjs` (busroutes), `src/main.js`, `src/lib/collision.js` (bewegende rechthoeken).

- **Wegengraaf** (`buildRoadGraph(roads) → {nodes: [{x,z}], edges: [{from, to, length, points, kind}]}`): wegen met `group === 'road'` of `cycleway`; knopen waar wegen een punt delen (snap op 0,5 m); kanten gericht per rijrichting (`oneway=yes` uit OSM → pipeline schrijft `oneway` door; anders beide richtingen); rijstrook-offset 1,6 m rechts van de hartlijn (NL rechts rijden) voor auto's, 0,8 m voor fietsers op `cycleway`. Test: twee kruisende wegen → 5 knopen, 8 gerichte kanten; oneway → 4 kanten minder.
- **Busroutes**: OSM `relation route=bus` (members ways in volgorde) → `city.busRoutes = [{ref, name, points}]`, max 6 routes die door de bbox lopen; test op fixture-relatie.
- **Simulatie** (`src/lib/traffic.js`, pure, vaste stap): `createTraffic(graph, {cars: 60, bikes: 80, buses: routes, rng})` → `{agents, step(dt, player)}`. Agent `{kind, x, z, heading, speed, edge, t, target}`: volgt de kant met doelsnelheid (auto 8 m/s, bus 7 m/s, fiets 4,5 m/s), remt met 6 m/s² als binnen `2 + speed × 1,2` m vóór zich (langs het pad, zelfde kant of volgende kant) een agent of de speler staat; op een knoop kiest hij deterministisch (rng) een uitgaande kant, nooit terug tenzij doodlopend; bussen volgen hun route en stoppen 4 s bij een halte (`props kind busstop` binnen 12 m). Spawn/despawn: agenten buiten 450 m van de speler worden verplaatst naar een willekeurige kant binnen 150–400 m (nooit in beeld: hoek t.o.v. camera-richting > 70°). Test: agent bereikt knoopeinde en kiest nieuwe kant; remt voor voorganger (snelheid daalt); despawn/respawn houdt aantallen constant.
- **Botsing met de speler**: `findCollision` krijgt naast de grid een lijst dynamische rechthoeken (auto 4,2 × 1,8, bus 12 × 2,5, fiets 1,8 × 0,6) binnen 30 m; bij raak: speler `resolveCollision` zoals bij muren, agent `speed = 0` gedurende 2 s en kleine zijwaartse verplaatsing 0,3 m; telt als botsing in de missie (T23) en geeft botsgeluid (T19).
- **Rendering** (`src/traffic.js`): auto's = InstancedMesh-variant van `createCarMesh` (carrosserie, cabine, 4 wielen als 3 InstancedMeshes; kleur per instance NL-verdeling grijs 30 % zwart 25 % wit 20 % blauw 10 % rood 8 % overig 7 %); bussen = gele `BoxGeometry(2.5, 3.2, 12)` met ramenstrook (InstancedMesh); fietsers = frame + wielen + rechtopstaande "fietser" (`CapsuleGeometry(0.2, 0.8)` in 6 jaskleuren) als 3 InstancedMeshes; wielen draaien niet (budget). Matrices per frame uit geïnterpoleerde posities. ≤ 8 draw calls.
- **Minimap**: bussen als gele streepjes.
- [ ] Steps: TDD graaf → busroute-extractie → simulatie (TDD) → collision-uitbreiding (TDD) → rendering → main.js → `?stats=1` draw calls en fps (headless telt niet; rapporteer draw calls) → screenshots `verkeer` (spawn na 6 s) en `herestraat` → commit "feat: verkeer — auto's, Qbuzz-bussen en fietsers over de OSM-wegengraaf".

---

### Task 41: Voetgangers en politie

Backlog 40, 70. Vereist T40.

- **Voetgangers**: 120 agenten op `pedestrian`/`footway`-wegen en plein-polygonen (willekeurig punt in polygoon, loopt naar een ander punt), 1,3 m/s, `CapsuleGeometry(0.22, 1.0)` InstancedMesh met 8 kleuren; stoppen voor de speler binnen 3 m (geen botsschade, wel −50 punten en "Kijk uit!" flits); Herestraat en Grote Markt krijgen de hoogste dichtheid (gewicht 3).
- **Politie**: na 3 botsingen met verkeer of voetgangers binnen 60 s: wanted-ster (1–3) in de HUD; 1–3 politie-auto's (wit-blauw-oranje striping, blauw zwaailicht als emissive wisselend 2 Hz, sirene via T19-audio: twee tonen 600/800 Hz) spawnen 150 m achter de speler en volgen hem over de graaf (kortste pad naar de kant van de speler, herberekend elke 2 s); raakt een politieauto de speler 3× of staat de speler 5 s stil binnen 6 m → "Gepakt" overlay, score −500, respawn; sterren zakken na 40 s zonder incident.
- [ ] Commit "feat: voetgangers en politie-achtervolging met wanted-sterren".

---

### Task 42: "Wat is nieuw" uitgeklapt rechtsonder met de laatste 5 items

Gebruiker: "laat de wat is nieuw uitgeklapt rechts onderin zien met de laatste 5 items". Bouwt op T39 (`src/changelog.js`, `public/changelog.json`, `#whatsnew`, `#changelog`).

- **Widget** `#whatsnew-panel` rechtsonder, boven de snelheid (`right: 24px; bottom: 84px; width: 300px`), `pointer-events: auto`, donker halftransparant `#101418b3`, afgeronde hoeken 8 px, padding 10 px 12 px; kop "✦ Wat is nieuw" (geel `#f5c400`, 13 px, vet) met rechts een klein "alles ›"-knopje dat de bestaande volledige overlay opent; daaronder de **laatste 5 regels** uit changelog.json (nieuwste eerst, over dagen heen), elk `[label] tekst` in 12 px, label-kleuren als in de overlay, tekst afgekapt op 2 regels (`-webkit-line-clamp: 2`). Datum per regel niet; wel een kleine grijze "vandaag"/"gisteren"/"9 okt" aanduiding rechts (`Intl.RelativeTimeFormat('nl')` voor 0/1 dag, anders `Intl.DateTimeFormat('nl-NL', {day:'numeric', month:'short'})`).
- **Inklappen**: klik op de kop klapt in tot alleen de kop (chevron ▾/▸), onthouden in `localStorage['gta-grun.whatsnew.collapsed']`. Op schermen smaller dan 700 px start hij ingeklapt. De oude knop `#whatsnew` rechtsboven vervalt (de kop van het widget neemt die rol over, badge met ongelezen aantal blijft, bij de kop).
- **Pure helper** `latestEntries(days, n = 5)` in `src/lib/changelog.js` (test: over dagen heen, nieuwste eerst, n groter dan totaal).
- [ ] Steps: TDD latestEntries → widget → Playwright: `#whatsnew-panel` toont 5 `li`, klik kop → ingeklapt, "alles ›" opent `#changelog` → screenshot `spawn` → commit "feat: 'Wat is nieuw' als uitgeklapt paneel rechtsonder met de laatste 5 items".

---

### Task 43: Echte textuurinformatie: OSM-tags, CC0-materialen, BAG-gebruiksdoel

Gebruiker: "meer unieke textures? kunnen we texture informatie ergens vandaan halen?"

**Files:** Create `scripts/fetch-textures.mjs`, `public/textures/*.jpg` (CC0, ≤ 1024², ≤ 150 KB elk, max 8 bestanden), `scripts/fetch-gebruiksdoel.mjs`, `src/lib/osmBuildingTags.js`, `tests/osmBuildingTags.test.js`; Modify `src/lib/osm.js`, `scripts/build-city.mjs`, `src/materials.js`, `src/world.js`, `README.md` (bronnen).

- **OSM-gebouwtags → BAG-pand**: in de pipeline (naast de bestaande naam-koppeling via centroid-in-footprint) ook `building:colour`, `building:material`, `roof:colour`, `roof:material` overnemen als `colour`, `material`, `roofColour`, `roofMaterial` (hex of CSS-kleurnaam → hex via een tabel van 40 namen; onbekend → weglaten). Pure functie `buildingTagsOf(tags) → {colour?, material?, roofColour?, roofMaterial?}` met tests (`#ab3` → `#aabb33`, `brick` → material `brick`, `red` → `#cc0000`). Log hoeveel panden een kleur/materiaal kregen.
- **BAG-gebruiksdoel**: `scripts/fetch-gebruiksdoel.mjs` haalt via PDOK BAG WFS (`https://service.pdok.nl/lv/bag/wfs/v2_0?service=WFS&version=2.0.0&request=GetFeature&typeName=bag:verblijfsobject&bbox=<RD>&outputFormat=json&count=1000&startIndex=…`) de verblijfsobjecten met `gebruiksdoel` en `pandidentificatie` op (cache `.cache/bag-vbo/`), aggregeert per pand → `use` = `winkel` | `horeca` (uit OSM pois binnen footprint) | `wonen` | `kantoor` | `overig`; schrijft `use` in `city.json`. Mislukt de fetch → geen `use`, waarschuwing. Budget city.json ≤ 2,1 MB (ruling: +0,1 MB).
- **CC0-materialen**: `scripts/fetch-textures.mjs` downloadt van Poly Haven (CC0) via `https://api.polyhaven.com/files/<id>` de 1k JPG diffuse (+ normal waar klein) voor: `brick_wall_02` (rode baksteen), `brick_4` (bruine baksteen), `cobblestone_floor_08` (kinderkopjes), `roof_tiles_14` (dakpannen), `plastered_wall_04` (pleister); namen controleren via `https://api.polyhaven.com/assets?t=textures&c=brick` en bij ontbreken een vergelijkbare kiezen (rapporteer de ids). Cache in `public/textures/`, gecommit (CC0, bron en id in README).
- **Toepassing** (`src/materials.js`): `facadeTexture` tekent de ramen voortaan óver een foto-tegel (baksteen per era-kleur getint via `globalCompositeOperation = 'multiply'` met de era-kleur; pleister voor panden met `material in (plaster, stucco)` of `colour` licht); `cobbleTexture` gebruikt de kinderkopjes-foto; daken met `roofMaterial = roof_tiles` of helling > 25° krijgen de dakpannen-tegel (uv metrisch 1 tegel = 2 m). Per pand met `colour`: muurkleur = die kleur (tint), met `roofColour`: dakkleur. `use = winkel/horeca`: begane grond 3,4 m als pui (donker glas + lichte lijst) in de textuur (aparte uv-band v < 3,4; eenvoudig: tweede materiaal-merge "pui" voor die panden).
- **Variatie**: per pand seeded (id) kleine hue-/helderheidsvariatie ±6 % via `vertexColors` zodat buurpanden verschillen zonder extra texturen.
- [ ] Steps: TDD tags → pipeline → fetch-scripts (met cache; `npm run fetch:textures`, `fetch:gebruiksdoel`) → materials/world → screenshots `straat`, `grotemarkt-west`, `herestraat` → README-bronnen → commit "feat: echte textuurinformatie uit OSM-tags, BAG-gebruiksdoel en CC0-materialen".

---

### Task 44: Rijksmonumentenregister → geveltypen

Gebruiker (vervolg op T43). RCE-open data (CC0): `https://api.rce.nl/...` of de PDOK-laag `rce:rijksmonumenten` (WFS `https://service.pdok.nl/rce/rijksmonumenten/wfs/v1_0?...&typeName=rce:rijksmonumenten&bbox=<RD>&outputFormat=json`, velden `rijksmonumentnummer`, `naam`, `omschrijving` (lange tekst), `bouwjaar`).

- `scripts/fetch-monumenten.mjs` (cache `.cache/rce/`), koppelt op geometrie (punt in BAG-footprint) → `monument = {nr, type}`; `type` uit `omschrijving` met regex-tabel (pure functie `facadeTypeFrom(text)` met tests): `trapgevel`, `klokgevel`, `halsgevel`, `lijstgevel`, `tuitgevel`, `puntgevel`; materiaal-hints `zandsteen`, `pleister`, `natuursteen`; `jaartalankers` → ankers-decoratie.
- T28's geveltop-logica gebruikt `monument.type` als het bestaat (anders de bouwjaar-heuristiek); `halsgevel` = klokgevel met rechte hals; `lijstgevel` = kroonlijst 0,5 m; ankers = 4 zwarte `BoxGeometry(0.3, 0.05, 0.05)` op 1/3 en 2/3 hoogte.
- HUD: bij stilstaan ≥ 2 s binnen 8 m van een monument een klein infobordje onderin "Rijksmonument · <naam> · <bouwjaar>".
- [ ] Commit "feat: rijksmonumenten uit RCE-register bepalen geveltypen en infobordjes".

---

### Task 45: Gevelstijlen naar referentiefoto: herenhuis 19e eeuw en trapgevel; eigen-foto-pipeline

Gebruiker stuurde een referentiefoto (docs/references/herenhuis-referentie.png, lokaal, niet gecommit — auteursrecht derden; alleen als voorbeeld gebruiken). Vereist T43 (foto-baksteen in `facadeTexture`).

- **Stijl `herenhuis`** (panden 1850–1920 zonder Grote Markt-stijl, met straatzijde): canvas-textuur in meters, per verdieping: bel-etage-ramen 1,4 × 2,8 m, verdiepingsramen 1,4 × 2,4 m, raster 2,5 m hart-op-hart; kozijnen roomwit `#efe6d2` 0,12 m breed met **roedeverdeling** (2 kolommen × 3 rijen, roeden 0,04 m) en lichte dagkant-schaduw; donker glas met lichte hemelreflectie-gradiënt; **kroonlijst** bovenaan 0,9 m hoog roomwit met consoles (0,3 × 0,6 m) om de 2,5 m; **muurankers** zwart (0,05 × 0,6 m) tussen de ramen ter hoogte van de vloeren; **plint** grijs `#8e8e88` 0,6 m; baksteen uit de T43-foto getint `#7b4f3a`. **Voordeur** (via T28 `buildFacadeDetails`): bruin `#6b3f1f` met bovenlicht (kruisroede) en roomwitte omlijsting 0,25 m; deur op de middelste raamas van de straatzijde. **Dakkapel** (T28): dubbel raam met roomwitte omlijsting en klein fronton.
- **Stijl `trapgevel-luiken`** (panden < 1700, 30 %): gele/bruine baksteen `#9c7a52`, kruiskozijnen, **luiken** in rood-wit diagonaal (zandloper-patroon) boven de ramen, natuurstenen banden; trapgevel uit T28.
- **Eigen-foto-pipeline** (`scripts/import-photos.mjs`, `npm run import:photos`): leest `photos/<stijl>/*.jpg` (door de gebruiker zelf gemaakt of CC-gelicentieerd met `photos/<stijl>/CREDITS.txt`), schaalt naar 1024 px breed (pure JS JPEG-decoder niet nodig: gebruik de browser — het script start Playwright, laadt de foto in een canvas, schaalt, en schrijft `public/textures/photo-<stijl>-<n>.jpg`); `public/textures/photos.json` `{stijl: [{file, widthM, heightM, credit}]}`; `widthM` uit bestandsnaam `…_8.5m.jpg` of standaard 8 m. In world.js: panden van die stijl met een gevelbreedte binnen ±30 % van `widthM` krijgen de foto als textuur op de straatzijde (eigen merge-materiaal per foto, max 16 foto's), overige zijden de procedurele stijl. README-sectie "Eigen gevelfoto's toevoegen" met licentie-uitleg.
- Tests: stijlkeuze per bouwjaar (pure `facadeStyleFor(building)`), breedte-match foto, `photos.json`-parser.
- [ ] Screenshots `straat`, `herestraat`, close-up `herenhuis` (zoek een pand 1850–1920 aan een straat) → commit "feat: gevelstijlen herenhuis en trapgevel met luiken; eigen-foto-pipeline".

---

### Task 45 (herzien): Gevelclassificatie B/S/G + modulaire gevelgenerator

**Vervangt de eerdere Task 45-tekst hierboven.** Bron: `docs/references/gevelreferenties.md` (gebruikersdocument: gebouwtypen B01–B15, stijlen S01–S08, beganegrondtypen G01–G06, geveltoppen, dakvormen, datamodel, regels). Lokale stijlreferentie: `docs/references/herenhuis-referentie.png` (niet gecommit, auteursrecht derden). Vereist T43 (foto-baksteen, `use`) en T44 (monumentdata) gemerged.

- **Pure classifier** `src/lib/facadeClass.js` → `classifyBuilding(b, ctx)` geeft precies het datamodel uit §6: `{building_type, facade_style, ground_floor_type, facade_top, roof_type, floor_count, facade_material, window_layout, ornament_level, classification_confidence, is_landmark, synthetic: true}`. Regels (deterministisch op id, geen Math.random):
  - `is_landmark`: landmark-id of naam uit §5 (prio 1 + 2) → generator slaat het pand over.
  - `facade_style` uit monument-stijl/bouwjaar (T44) of anders bouwjaar: <1600 S01, 1600–1750 S02, 1750–1850 S03, 1850–1890 S04, 1890–1915 S04 (25 % S05), 1915–1940 S06, 1945–1970 S07, ≥1970 S08; 1940–1945 S07.
  - `ground_floor_type` uit `use` (T43): winkel → G02 als stijl ≤ S05 anders G03; horeca G04; kantoor/overig-instelling G05; wonen G01; pakhuis G06.
  - `building_type`: B13 kerk (OSM building=church/amenity=place_of_worship), B04 pakhuis (naam/tag warehouse of straat Hoge der A/Noorderhaven/Lage der A en stijl ≤ S03), B15 gasthuis (naam bevat "gasthuis"), B12 modern publiek (S08 en footprint > 1500 m²), B10 (S07/S08 en G03), B11 (S07/S08, ≥ 4 lagen, wonen), B09 (S07 overig), B08 (S06), B07 (S05 of S04 met ornament high), B06 (S03/S04 en gevelbreedte ≥ 9 m), B02 (S02 en breedte ≥ 9 m), B03 (G02/G03 onder ≤ S05), B05 (≤ 2 lagen), anders B01.
  - `floor_count` = round((height − 0,5) / laaghoogte), laaghoogte 3,6 m voor ≤ S04, 3,2 m S05–S06, 3,0 m S07+.
  - `facade_top`: S01/S02 → trapgevel/tuitgevel/klokgevel (verdeling 40/30/30 op id) als dakType zadeldak en straatgevel ≤ 9 m; S03/S04 lijstgevel; S05 ornamentale_topgevel 50 %; S06+ moderne_rechte_gevel.
  - `roof_type` uit 3D BAG dakType + hoogteverschil (`plat_dak`, `zadeldak`, `schilddak`; mansardedak bij S04/S06 met afgeplat schilddak).
  - `classification_confidence`: 0,9 monument met stijl, 0,6 bouwjaar + use, 0,4 alleen bouwjaar.
- **build-city** schrijft per gebouw compact `fc: [B, S, G, top, roof, floors, orn]` (indices, geen strings; budget city.json 3 MB) — classificatie bij build, niet in de browser.
- **Modulaire generator** (`src/facadegen.js`, gebruikt door world.js/materials.js): vier modules gescheiden zoals §7.4: **begane grond** (G01 deur + raam + brievenbus, G02 houten pui met stijlen/bovenlichten, G03 glas + signband, G04 grote ramen + luifel, G05 entreepartij, G06 laaddeuren + luiken), **bovenverdiepingen** (raamraster per stijl: S03/S04 hoge ramen met roedes en roomwitte kozijnen en muurankers zoals de herenhuisreferentie; S06 horizontale banden en erkers als textuur; S07 rasterstroken; S08 grote glasvlakken), **geveltop** (bestaande T28-toppen + klokgevel + ornamentale top), **dak** (bestaande daken + mansarde). Historische variatie (§7.6): verdiepingshoogte ±8 %, raamas-afwijking, baksteentint per pand. Performance (§7.7): stijltexturen in één atlas per stijl, geen extra draw call per pand; maximaal +10 draw calls totaal.
- **Panden die nu al mooi zijn** (Grote Markt-skins T24, landmarks) blijven ongemoeid.
- Tests: classifier per regel (minstens één test per B-, S- en G-tak), determinisme, landmark-skip, `fc`-encoding round-trip.
- [ ] Screenshots `straat`, `herestraat`, `oude-boteringestraat` (nieuw spot), `hoge-der-a` (nieuw spot) → commit "feat: gevelclassificatie (gebouwtype, stijl, begane grond) en modulaire gevels".

### Task 46: Wikimedia Commons-referentiefoto's met licentiecheck

Bron: `docs/references/gevelreferenties.md` §8 en de regels §7.3 en §7.9. Onafhankelijk van andere taken (alleen nieuwe bestanden + één npm-script).

- `scripts/fetch-commons.mjs` (`npm run fetch:commons`): voor elke link in het referentiedocument (Category- en MediaSearch-zoektermen) via de MediaWiki API (`commons.wikimedia.org/w/api.php`, `list=categorymembers` of `list=search&srnamespace=6`, daarna `prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1024`) maximaal 12 bestanden per referentie ophalen. Cache in `.cache/commons/`. Nette User-Agent `GTA-Grunn/0.1 (hobbyproject)`, max 1 request per 200 ms.
- Licentiefilter (pure `src/lib/commonsLicense.js`, getest): toegestaan `CC0`, `Public domain`/`PD-*`, `CC BY *`, `CC BY-SA *`; alles anders (incl. ontbrekend, `GFDL`-only, fair use) → overslaan. Sla per foto op: titel, bestand-URL, pagina-URL, auteur (HTML gestript), licentie, licentie-URL, datum, referentie-ID (B/S-code uit het document).
- Output `public/references/commons.json` (alleen metadata en thumbnail-URL's, geen afbeeldingen in de repo) en `docs/references/commons-overzicht.md` (tabel per B/S-code met thumbnaillinks), zodat de gebruiker kan kiezen welke foto's als echte textuur mogen dienen.
- Credits: in het spelmenu (Esc) knop "Bronnen" die `commons.json`-gegevens van **in het spel gebruikte** foto's toont (in deze taak nog leeg: alleen de lijst-UI + OSM/3D BAG/Poly Haven-regels).
- Tests: licentieparser (minstens 8 gevallen inclusief `CC BY-SA 4.0`, `Public domain`, `GFDL` → nee), auteur-HTML strippen, parser van de links uit het referentiedocument.
- [ ] Commit "feat: Wikimedia Commons-referentiefoto's met licentiecheck en bronnenlijst".
### Task 47: Automatische fotogevels uit Mapillary (projectie, fusie, kwaliteitspoort)

**Doel (gebruiker):** "ik wil textuur mapping volledig automatisch waar dat kan". Elke straatgevel waarvoor voldoende goede Mapillary-beelden zijn krijgt automatisch een echte fototextuur; de rest valt terug op de bestaande generator (facadePalette + T45-gevels). Geen handwerk per pand.

**Les uit de spike (mapillary-report.md):** automatische hoekdetectie faalde. Daarom: géén detectie van gevelhoeken, maar **geometrische projectie** — gevel-3D (BAG-footprint + hoogte) is bekend, camerapose en intrinsics komen uit Mapillary.

**Pipeline (offline Node, `scripts/photo-facades.mjs`, token alleen uit `.env.local`, nooit in de browser):**
1. **Gevels**: alle muursegmenten van panden die aan een straat/plein grenzen (afstand tot road/plaza-polygoon ≤ 12 m, normaal naar de straat), lengte ≥ 3 m; landmarks/Grote Markt-skins overslaan.
2. **Beelden**: hergebruik `src/lib/mapillaryFetch.js`/`mapillaryMatch.js`; haal per kandidaat-beeld de velden `computed_geometry, computed_compass_angle, computed_rotation, computed_altitude, camera_parameters, camera_type, width, height, captured_at, thumb_2048_url, sequence`. Panorama's (spherical) mogen mee als equirectangulaire projectie als dat goedkoop te ondersteunen is, anders overslaan. Cache alles in `.cache/mapillary/` (idempotent, hervatbaar, rate-limit + backoff zoals mapillaryFetch).
3. **Selectie per gevel**: zichtlijn (straal camera→gevelpunten niet geblokkeerd door andere BAG-footprints), kijkhoek t.o.v. gevelnormaal ≤ 55°, afstand 4–35 m, gevel binnen beeld; score = resolutie op gevel (px/m) × cos(hoek) × recentheid; neem top-K (K=6).
4. **Projectie + rectificatie**: cameramodel uit `camera_parameters` (focal genormaliseerd, k1/k2 radiale distorsie, Mapillary-conventie) + `computed_rotation`; cameraphoogte boven straat schatten (standaard 2,0 m auto/1,6 m lopend; corrigeer met computed_altitude-verschil binnen de sequentie). Projecteer het gevelrechthoek-raster naar het beeld en sample (bilineair, met distorsie) naar een gevelbeeld op 40 px/m (max 2048 breed).
5. **Uitlijnverfijning**: kleine zoektocht (±3° yaw/pitch, ±1 m positie) die de rand/verticale-lijnen-energie op gevelgrenzen en verdiepingsvoegen maximaliseert; verwerp als de verbetering onzeker is.
6. **Occlusiemaskers**: Mapillary detections/segmentatie per beeld (`/{image_id}/detections?fields=value,geometry`) voor person, vehicles, vegetation, poles, signage-van-derden waar beschikbaar → masker in gevelruimte; plus maskers voor pixels die volgens de zichtlijn achter een ander pand vallen.
7. **Fusie**: per gevelpixel gewogen mediaan over de K beelden (gewichten: px/m, kijkhoek, recentheid, masker=0). Zo verdwijnen mensen, auto's en de meeste vlaggen. Kleurharmonisatie tussen beelden (gain/offset op overlap) en witbalans.
8. **Kwaliteitspoort** (deterministisch, getest): dekking ≥ 85 % van de gevel, gemiddelde px/m ≥ 20, uitlijnscore ≥ drempel, onderste 3 m mag lager scoren (pui). Niet gehaald → geen foto, generator blijft. Gedeeltelijke dekking boven de pui (bovenste verdiepingen ontbreken) mag aangevuld worden met de generator-gevel, met zachte overgang.
9. **Uitvoer**: atlassen `public/photo-facades/atlas-<n>.webp` (2048², kwaliteit ~80) + `public/photo-facades/index.json` (per gebouw-id + muursegment: atlas, UV-rechthoek, kwaliteit, bron-image-ids, creators voor naamsvermelding). **Map `public/photo-facades/` staat in .gitignore** (licentie CC BY-SA + Mapillary-voorwaarden §5; verspreiding pas na besluit gebruiker).
10. **Runtime** (`src/photofacades.js`, minimale hook in main.js/world.js): als `photo-facades/index.json` bestaat, krijgen die muren de fototextuur (eigen materiaal per atlas, dus +1 draw call per atlas, max +12), anders niets; dak/geveltop blijven zoals ze zijn. Menuschakelaar "Echte gevelfoto's" (default aan als data aanwezig). Bronnen-paneel (src/credits.js) toont Mapillary-logo/link + creators. `?photos=0` schakelt uit.

**Volgorde:** eerst pilot op Grote Markt + Oude Ebbingestraat + Vismarkt (kleine bbox), kwaliteit beoordelen met screenshots, dan heel de diepenring draaien.

**Tests (Vitest, pure functies in `src/lib/`):** projectie (bekende synthetische camera → bekende pixel), distorsie round-trip, zichtlijn, beeldselectie/score, gewogen mediaan met maskers, kwaliteitspoort, atlas-packing, index-encoding. Geen netwerk in tests (fixtures).

**Rapport:** dekking (aantal straatgevels, % met foto), kwaliteitsverdeling, verworpen redenen, runtime-draw calls, totale atlasgrootte, screenshots `foto-grotemarkt`, `foto-vismarkt`, `foto-oude-ebbinge`, `foto-herestraat` vóór/na — eerlijk oordeel.
