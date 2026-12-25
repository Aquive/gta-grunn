// Bouwkit voor gebakken panden (docs/panden.md). Werkwijze en ideeën overgenomen van leuven.site
// (github.com/bart6114/leuven.site, cities/leuven/bake/*.py; MIT-licentie, Copyright (c) 2026 Living Boston contributors):
// kleine primitieven in meters, vertexkleur per vlak, één mesh per materiaalgroep, één script per pand.
// Hier in JS i.p.v. Blender: puur (alleen three voor driehoeksverdeling en tekstextrusie), getest in tests/bakeKit.test.js.
//
// Assen per knoop (gevel): x = naar rechts gezien vanaf de straat, y = omhoog (0 = stoep bij de gevel),
// z = naar buiten (de straat in; 0 = gevellijn van de BAG-footprint). Kleuren als 'rrggbb' (sRGB).
import { Shape, ShapePath, ShapeUtils, ExtrudeGeometry, Vector2 } from 'three';
import { contourPath } from './ttf.mjs';
import { PAND_MATERIALS } from '../../src/lib/panden.js';

/**
 * Materiaalgroepen (GLB-materialen); de loader (src/panden.js) voegt ze samen tot 3 tekenemmers. Eén tabel met de
 * loader (src/lib/panden.js PAND_MATERIALS). Kies per vlak: `baksteen`, `natuursteen` (echte steen: lijsten, plinten,
 * omlijstingen; krijgt steenlagen met voeg), `pleister` (gepleisterd/gestuct of glad geschilderd: geen voegen),
 * `schrijnwerk` (hout, kozijnen, luifels), `ijzer`, `dak`, `glas`, `neon`, `steenplaat`.
 */
export const MATERIALS = PAND_MATERIALS;

export function hexRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** Newell-normaal van een (vlakke) polygoon. */
export function polygonNormal(pts) {
  let x = 0, y = 0, z = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return norm([x, y, z]);
}

export function createKit() {
  const nodes = [];
  let node = null, material = 'baksteen', flipDepth = 0;
  const tx = []; // transformstapel: functies p → p (voor herhaalde onderdelen, `at`)

  const bucket = () => {
    if (!node) startNode('pand');
    let b = node.groups.get(material);
    if (!b) { b = { positions: [], normals: [], colors: [], indices: [] }; node.groups.set(material, b); }
    return b;
  };
  const xf = (p) => { let q = p; for (let i = tx.length - 1; i >= 0; i--) q = tx[i].p(q); return q; };
  const xn = (n) => { let q = n; for (let i = tx.length - 1; i >= 0; i--) q = tx[i].n(q); return q; };

  function startNode(name) {
    node = { name, groups: new Map() };
    nodes.push(node);
    return api;
  }

  /** Driehoeken met eigen normalen (vlak of glad), kleur per vertex. */
  function pushTris(points, normals, rgb, tris) {
    if (flipDepth % 2) tris = tris.map((t) => [t[0], t[2], t[1]]); // gespiegeld (mirror): winding omdraaien
    const b = bucket(), base = b.positions.length / 3;
    for (let i = 0; i < points.length; i++) {
      const p = xf(points[i]), n = xn(normals[i]);
      b.positions.push(p[0], p[1], p[2]); b.normals.push(n[0], n[1], n[2]); b.colors.push(rgb[0], rgb[1], rgb[2]);
    }
    for (const t of tris) b.indices.push(base + t[0], base + t[1], base + t[2]);
  }

  /** Vlakke polygonen (convex of stervormig vanuit het eerste punt): punten [x,y,z], vlakken = lijsten van indices. */
  function add(points, faces, colour, { smooth = false } = {}) {
    const rgb = hexRgb(colour);
    for (const f of faces) {
      const pts = f.map((i) => points[i]);
      if (pts.length < 3) continue;
      const n = polygonNormal(pts);
      const nn = smooth ? pts.map((p) => norm(sub(p, centroid3(points)))) : pts.map(() => n);
      const tris = [];
      for (let k = 1; k < pts.length - 1; k++) tris.push([0, k, k + 1]);
      pushTris(pts, nn, rgb, tris);
    }
    return api;
  }

  /** Doos met midden (x, y, z) en maat (w, h, d); `roll` = draaiing om z (rad), `yaw` = om y. */
  function box(x, y, z, w, h, d, colour, { roll = 0, yaw = 0, skip = [] } = {}) {
    const cr = Math.cos(roll), sr = Math.sin(roll), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const pts = [];
    for (const [a, b, t] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) {
      const u = (w * a * cr - h * b * sr) / 2, v = (w * a * sr + h * b * cr) / 2, s = (t * d) / 2;
      pts.push([x + u * cy + s * sy, y + v, z - u * sy + s * cy]);
    }
    const faces = { back: [3, 2, 1, 0], front: [4, 5, 6, 7], bottom: [0, 1, 5, 4], right: [1, 2, 6, 5], top: [2, 3, 7, 6], left: [3, 0, 4, 7] };
    return add(pts, Object.entries(faces).filter(([k]) => !skip.includes(k)).map(([, f]) => f), colour);
  }

  /** Doos tussen twee hoeken (x0,y0,z0)-(x1,y1,z1). */
  function block(x0, y0, z0, x1, y1, z1, colour, opts) {
    return box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), colour, opts);
  }

  /** Staaf (cilinder met n zijden) van a naar b. */
  function rod(a, b, r, colour, { n = 8, caps = true } = {}) {
    const axis = norm(sub(b, a));
    const ref = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = norm(cross(axis, ref)), v = cross(axis, u);
    const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (2 * Math.PI * i) / n, cu = Math.cos(t) * r, sv = Math.sin(t) * r; return [c[0] + u[0] * cu + v[0] * sv, c[1] + u[1] * cu + v[1] * sv, c[2] + u[2] * cu + v[2] * sv]; });
    const ra = ring(a), rb = ring(b), rgb = hexRgb(colour);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const pts = [ra[i], ra[j], rb[j], rb[i]];
      const nrm = pts.map((p, k) => norm(sub(p, k < 2 ? a : b)));
      pushTris(pts, nrm, rgb, [[0, 1, 2], [0, 2, 3]]);
    }
    if (caps) {
      add([...ra].reverse(), [ra.map((_, i) => i)], colour);
      add(rb, [rb.map((_, i) => i)], colour);
    }
    return api;
  }

  /** Draaiprofiel om een verticale as: profiel [[dy, r], ...] vanaf (x, y, z) (balusters, schoorsteenkapjes, pinakels). */
  function turned(x, y, z, profile, colour, { n = 10 } = {}) {
    const rgb = hexRgb(colour);
    for (let k = 0; k < profile.length - 1; k++) {
      const [y0, r0] = profile[k], [y1, r1] = profile[k + 1];
      for (let i = 0; i < n; i++) {
        const a0 = (2 * Math.PI * i) / n, a1 = (2 * Math.PI * (i + 1)) / n;
        const p = [[x + r0 * Math.cos(a0), y + y0, z + r0 * Math.sin(a0)], [x + r1 * Math.cos(a0), y + y1, z + r1 * Math.sin(a0)], [x + r1 * Math.cos(a1), y + y1, z + r1 * Math.sin(a1)], [x + r0 * Math.cos(a1), y + y0, z + r0 * Math.sin(a1)]];
        const slope = (r0 - r1) / Math.max(1e-6, Math.hypot(y1 - y0, r1 - r0));
        const nr = [a0, a0, a1, a1].map((a) => norm([Math.cos(a), slope, Math.sin(a)]));
        if (r0 < 1e-6 && r1 < 1e-6) continue;
        pushTris(p, nr, rgb, [[0, 1, 2], [0, 2, 3]]);
      }
    }
    const [yt, rt] = profile[profile.length - 1];
    if (rt > 1e-6) add(Array.from({ length: n }, (_, i) => [x + rt * Math.cos((2 * Math.PI * i) / n), y + yt, z + rt * Math.sin((2 * Math.PI * i) / n)]).reverse(), [Array.from({ length: n }, (_, i) => i)], colour);
    return api;
  }

  /**
   * Vlakke vorm in het xy-vlak, geëxtrudeerd van z0 naar z1 (muur, geveltop, plaat). `holes` = lijst van
   * contouren (gaten met dagkanten). Contouren als [[x, y], ...]; draairichting maakt niet uit.
   */
  function slab(outline, z0, z1, colour, { holes = [], sides = true, back = false } = {}) {
    const ccw = (c) => (ShapeUtils.isClockWise(c.map((p) => new Vector2(p[0], p[1]))) ? [...c].reverse() : c);
    const o = ccw(outline), hs = holes.map((h) => [...ccw(h)].reverse());
    const all = [...o, ...hs.flat()];
    const tris = orient(ShapeUtils.triangulateShape(o.map((p) => new Vector2(p[0], p[1])), hs.map((h) => h.map((p) => new Vector2(p[0], p[1])))), all);
    const rgb = hexRgb(colour);
    pushTris(all.map((p) => [p[0], p[1], z1]), all.map(() => [0, 0, 1]), rgb, tris.map((t) => [t[0], t[1], t[2]]));
    if (back) pushTris(all.map((p) => [p[0], p[1], z0]), all.map(() => [0, 0, -1]), rgb, tris.map((t) => [t[0], t[2], t[1]]));
    if (sides) for (const c of [o, ...hs]) {
      for (let i = 0; i < c.length; i++) {
        const a = c[i], b = c[(i + 1) % c.length];
        const ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey);
        if (l < 1e-6) continue;
        const n = [ey / l, -ex / l, 0];
        pushTris([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]], [n, n, n, n], rgb, [[0, 1, 2], [0, 2, 3]]);
      }
    }
    return api;
  }

  /**
   * Lijst/profiel langs x van x0 tot x1: doorsnede `profile` = gesloten polygoon [[z, y], ...] (y relatief aan `y`).
   * Kopse kanten dicht. Kroonlijsten, waterlijsten, plinten, dorpels.
   */
  function ledge(x0, x1, y, profile, colour, { ends = true } = {}) {
    const rgb = hexRgb(colour);
    const p = ShapeUtils.isClockWise(profile.map(([z, yy]) => new Vector2(z, yy))) ? [...profile].reverse() : profile;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      const dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy);
      if (l < 1e-6) continue;
      const n = [0, -dz / l, dy / l];
      pushTris([[x0, y + a[1], a[0]], [x1, y + a[1], a[0]], [x1, y + b[1], b[0]], [x0, y + b[1], b[0]]], [n, n, n, n], rgb, [[0, 1, 2], [0, 2, 3]]);
    }
    if (ends) {
      // (z, y) tegen de klok in = normaal −x
      const tris = orient(ShapeUtils.triangulateShape(p.map(([z, yy]) => new Vector2(z, yy)), []), p);
      pushTris(p.map(([z, yy]) => [x1, y + yy, z]), p.map(() => [1, 0, 0]), rgb, tris.map((t) => [t[0], t[2], t[1]]));
      pushTris(p.map(([z, yy]) => [x0, y + yy, z]), p.map(() => [-1, 0, 0]), rgb, tris);
    }
    return api;
  }

  /**
   * Lijst langs een willekeurige 2D-lijn in het gevelvlak (schuine daklijst, fronton): van (xa,ya) naar (xb,yb).
   * Het profiel (y ≥ 0) komt links van de looprichting: loopt de lijn naar −x, dan hangt het ónder de lijn. Voor een
   * afdekking óp een schuine bovenkant dus van links naar rechts tekenen (anders coplanair met die bovenkant).
   */
  function ledgeAlong(xa, ya, xb, yb, profile, colour) {
    const L = Math.hypot(xb - xa, yb - ya), ang = Math.atan2(yb - ya, xb - xa);
    return at({ x: xa, y: ya, roll: ang }, () => ledge(0, L, 0, profile, colour));
  }

  /**
   * Segmentboog (strek/ontlastingsboog) als band in het gevelvlak: middelpunt-x, aanzet-y, overspanning, pijl
   * (hoogte boven de aanzet), bandbreedte; z0..z1 = diepte. `rise` 0 = rechte strek.
   */
  function arch(x, y, span, rise, band, z0, z1, colour, { n = 12 } = {}) {
    const half = span / 2;
    if (rise <= 1e-3) return slab([[x - half, y], [x + half, y], [x + half + band * 0.25, y + band], [x - half - band * 0.25, y + band]], z0, z1, colour);
    const R = (half * half + rise * rise) / (2 * rise), cy = y + rise - R, a0 = Math.asin(half / R);
    const inner = [], outer = [];
    for (let i = 0; i <= n; i++) {
      const a = -a0 + (2 * a0 * i) / n;
      inner.push([x + R * Math.sin(a), cy + R * Math.cos(a)]);
      outer.push([x + (R + band) * Math.sin(a), cy + (R + band) * Math.cos(a)]);
    }
    return slab([...inner, ...outer.reverse()], z0, z1, colour);
  }

  /** Rondboog-/halfrond venster- of deurkop: contour van een rondboog (voor slab-gaten en boogvelden). */
  function roundTop(x, y, w, { n = 12, rise = w / 2 } = {}) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = Math.PI - (Math.PI * i) / n; pts.push([x + (Math.cos(a) * w) / 2, y + Math.sin(a) * rise]); }
    return pts;
  }

  /**
   * Venster/deur met kozijn, roeden en glas. x = midden, y0..y1 = dagmaat, w = breedte.
   * opts: z (glasvlak), frame (kozijnbreedte), depth (kozijndiepte), bar (roedebreedte), cols/rows (ruiten),
   * transom (y van het tussendorpel), top {cols, rows} (ruitverdeling erboven), rail (y van de middenregel van een
   * schuifraam), colour (verf), glass (glaskleur), panel (y tot waar een dicht paneel loopt, bv. deur).
   */
  function pane(x, y0, y1, w, opts = {}) {
    const { z = 0.03, frame = 0.08, depth = 0.07, bar = 0.032, cols = 1, rows = 1, transom = null, top = null, rail = null,
      colour = 'f2eee2', glass = '2b3438', panel = null, panelColour = colour, arched = 0, lean = false } = opts;
    const prev = material;
    material = 'schrijnwerk';
    const xm = x - w / 2, xp = x + w / 2, zf = z + depth / 2;
    // lean: alleen de zichtbare vlakken (geen achterkant, geen vlakken tegen de dagkant of tegen elkaar) en roeden als
    // plat voorvlak: ~55% minder driehoeken, zelfde aanblik op spelafstand (brugstraat-1: schrijnwerk 11,3k → ~5k)
    const fb = (a, b, c, d, e, f, col, skip) => block(a, b, c, d, e, f, col, lean ? { skip } : undefined);
    // kozijn: stijlen + dorpel + bovendorpel
    fb(xm, y0, z - 0.02, xm + frame, y1, z + depth, colour, ['back', 'left']);
    fb(xp - frame, y0, z - 0.02, xp, y1, z + depth, colour, ['back', 'right']);
    fb(xm + frame, y0, z - 0.02, xp - frame, y0 + frame, z + depth, colour, ['back', 'left', 'right', 'bottom']);
    if (!arched) fb(xm + frame, y1 - frame, z - 0.02, xp - frame, y1, z + depth, colour, ['back', 'left', 'right', 'top']);
    const gx0 = xm + frame, gx1 = xp - frame, gy0 = y0 + frame, gy1 = y1 - (arched ? 0 : frame);
    const flat = (a, b, c, d) => add([[a, b, zf - 0.005], [c, b, zf - 0.005], [c, d, zf - 0.005], [a, d, zf - 0.005]], [[0, 1, 2, 3]], colour);
    const grid = (ya, yb, c, r) => {
      for (let i = 1; i < c; i++) { const xx = gx0 + ((gx1 - gx0) * i) / c; if (lean) flat(xx - bar / 2, ya, xx + bar / 2, yb); else block(xx - bar / 2, ya, z + 0.002, xx + bar / 2, yb, zf - 0.005, colour); }
      for (let j = 1; j < r; j++) { const yy = ya + ((yb - ya) * j) / r; if (lean) flat(gx0, yy - bar / 2, gx1, yy + bar / 2); else block(gx0, yy - bar / 2, z + 0.002, gx1, yy + bar / 2, zf - 0.005, colour); }
    };
    let low = gy0;
    if (panel != null) { fb(gx0, gy0, z, gx1, panel, z + 0.04, panelColour, ['back', 'left', 'right', 'bottom']); low = panel; fb(gx0, panel - 0.02, z, gx1, panel + 0.03, zf, colour, ['back', 'left', 'right']); }
    if (transom != null) {
      fb(gx0, transom - frame / 2, z - 0.02, gx1, transom + frame / 2, z + depth, colour, ['back', 'left', 'right']);
      grid(transom + frame / 2, gy1, top?.cols ?? cols, top?.rows ?? 1);
      if (rail != null) { fb(gx0, rail - 0.03, z, gx1, rail + 0.03, zf, colour, ['back', 'left', 'right']); grid(low, rail - 0.03, cols, Math.max(1, Math.round(rows / 2))); grid(rail + 0.03, transom - frame / 2, cols, Math.max(1, rows - Math.round(rows / 2))); }
      else grid(low, transom - frame / 2, cols, rows);
    } else if (rail != null) {
      fb(gx0, rail - 0.03, z, gx1, rail + 0.03, zf, colour, ['back', 'left', 'right']);
      grid(low, rail - 0.03, cols, Math.max(1, Math.round(rows / 2)));
      grid(rail + 0.03, gy1, cols, Math.max(1, rows - Math.round(rows / 2)));
    } else grid(low, gy1, cols, rows);
    material = 'glas';
    if (arched) {
      const arc = roundTop(x, gy1, gx1 - gx0, { rise: arched }); // links → rechts
      slab([[gx0, low], [gx1, low], ...arc.reverse()], z - 0.005, z, glass, { sides: false });
    } else add([[gx0, low, z], [gx1, low, z], [gx1, gy1, z], [gx0, gy1, z]], [[0, 1, 2, 3]], glass);
    material = prev;
    return api;
  }

  /**
   * Tekst als geëxtrudeerde letters: `font` = parseTtf-resultaat. x = midden (align 'center') of linkerrand,
   * y = basislijn, z = achterkant; `size` = kapitaalhoogte-schaal (em), `depth` = dikte; `width` = maximale breedte
   * (schaalt alleen omlaag); `slant` = schuinte (x per y).
   */
  function sign(text, x, y, z, { font, size = 0.5, depth = 0.04, colour = 'ffffff', align = 'center', width = null, fit = null, slant = 0, tracking = 0, curveSegments = 2 } = {}) {
    if (!font) throw new Error('sign: font ontbreekt');
    const k = size / font.unitsPerEm;
    let pen = 0, prevG = null;
    const glyphs = [];
    for (const ch of text) {
      const g = font.glyphIndex(ch);
      if (prevG != null) pen += font.kerning(prevG, g) * k;
      glyphs.push({ g, at: pen });
      pen += font.advance(g) * k + tracking;
      prevG = g;
    }
    const total = pen - tracking;
    const s = fit ? fit / total : width && total > width ? width / total : 1; // fit = precies deze breedte
    const x0 = align === 'center' ? x - (total * s) / 2 : align === 'right' ? x - total * s : x;
    const rgb = hexRgb(colour);
    for (const { g, at: gx } of glyphs) {
      const contours = font.contours(g);
      if (!contours.length) continue;
      const sp = new ShapePath();
      for (const c of contours) {
        for (const cmd of contourPath(c)) {
          if (cmd[0] === 'M') sp.moveTo(cmd[1], cmd[2]);
          else if (cmd[0] === 'L') sp.lineTo(cmd[1], cmd[2]);
          else sp.quadraticCurveTo(cmd[1], cmd[2], cmd[3], cmd[4]);
        }
      }
      const shapes = sp.toShapes(false); // TrueType: buitencontouren met de klok mee
      const geo = new ExtrudeGeometry(shapes, { depth: depth / (k * s), bevelEnabled: false, curveSegments });
      const pos = geo.attributes.position.array, nor = geo.attributes.normal.array;
      const pts = [], nrm = [], tris = [];
      for (let i = 0; i < pos.length; i += 3) {
        const px = pos[i] * k * s, py = pos[i + 1] * k * s, pz = pos[i + 2] * k * s;
        pts.push([x0 + gx * s + px + py * slant, y + py, z + pz]);
        nrm.push([nor[i], nor[i + 1], nor[i + 2]]);
      }
      for (let i = 0; i < pts.length; i += 3) if (nrm[i][2] > -0.5) tris.push([i, i + 1, i + 2]); // achterkant ligt tegen de muur
      pushTris(pts, nrm, rgb, tris);
      geo.dispose();
    }
    return { width: total * s, api };
  }

  /** Onderdelen in een eigen assenstelsel tekenen: verschuiving (x,y,z), draaiing `roll` om z en `yaw` om y. */
  function at({ x = 0, y = 0, z = 0, roll = 0, yaw = 0, scale = 1 }, fn) {
    const cr = Math.cos(roll), sr = Math.sin(roll), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const rot = (p) => { const a = p[0] * cr - p[1] * sr, b = p[0] * sr + p[1] * cr; return [a * cy + p[2] * sy, b, -a * sy + p[2] * cy]; };
    tx.push({ p: (p) => { const r = rot([p[0] * scale, p[1] * scale, p[2] * scale]); return [r[0] + x, r[1] + y, r[2] + z]; }, n: (n) => rot(n) });
    try { fn(); } finally { tx.pop(); }
    return api;
  }

  /** Spiegelen in x (links-rechts symmetrische ornamenten): tekent fn twee keer. */
  function mirror(xc, fn) {
    fn(1);
    tx.push({ p: (p) => [2 * xc - p[0], p[1], p[2]], n: (n) => [-n[0], n[1], n[2]] });
    flipDepth++; // gespiegelde driehoeken keren om (pushTris)
    try { fn(-1); } finally { flipDepth--; tx.pop(); }
    return api;
  }

  function mat(name) {
    if (!MATERIALS[name]) throw new Error(`onbekend materiaal ${name}`);
    material = name;
    return api;
  }

  /** Resultaat voor writeGlb: knopen met per materiaal getypeerde arrays. */
  function build() {
    return {
      materials: MATERIALS,
      extras: { colorSpace: 'srgb', axes: 'x rechts, y omhoog, z naar de straat' },
      nodes: nodes.map((n) => ({
        name: n.name,
        prims: [...n.groups.entries()].map(([m, b]) => ({
          material: m,
          positions: new Float32Array(b.positions), normals: new Float32Array(b.normals), colors: new Uint8Array(b.colors),
          indices: b.positions.length / 3 > 65535 ? new Uint32Array(b.indices) : new Uint16Array(b.indices),
        })),
      })),
    };
  }

  function stats() {
    let tris = 0, verts = 0;
    const per = {};
    for (const n of nodes) for (const [m, b] of n.groups) { tris += b.indices.length / 3; verts += b.positions.length / 3; per[m] = (per[m] ?? 0) + b.indices.length / 3; }
    return { nodes: nodes.length, tris, verts, perMaterial: per };
  }

  const api = { node: startNode, mat, add, box, block, rod, turned, slab, ledge, ledgeAlong, arch, roundTop, pane, sign, at, mirror, build, stats, get material() { return material; } };
  return api;
}

/** Driehoeken (indices in pts, 2D [u, v]) tegen de klok in zetten. */
function orient(tris, pts) {
  const out = [];
  for (const t of tris) {
    const a = pts[t[0]], b = pts[t[1]], c = pts[t[2]];
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-9) continue; // splinters op een rechte lijn (earcut bij collineaire punten)
    out.push(area < 0 ? [t[0], t[2], t[1]] : [t[0], t[1], t[2]]);
  }
  return out;
}

function centroid3(pts) {
  const c = [0, 0, 0];
  for (const p of pts) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }
  return [c[0] / pts.length, c[1] / pts.length, c[2] / pts.length];
}

/**
 * Omtrek van een geveltop (voor `slab`), van links-onder tegen de klok in. x0..x1 = breedte op de aanzet y0, top = hoogste punt.
 * - 'klok': holle zijkanten van de volle breedte naar de hals (breedte `neck`) op y0 + `waist`, dan bolle klokkap.
 * - 'hals': rechte hals (breedte `neck`) van y0 tot de kap, met segmentvormige kap (`cap` hoog); schouders = aanzet.
 * - 'trap': `steps` treden per kant naar een top van breedte `neck`.
 */
export function gableOutline(kind, { x0, x1, y0, top, neck = (x1 - x0) / 2, waist = (top - y0) * 0.45, cap = 0.5, steps = 3, n = 10 }) {
  const xc = (x0 + x1) / 2, h = neck / 2;
  if (kind === 'trap') {
    const pts = [[x0, y0]], dx = (xc - h - x0) / steps, dy = (top - y0) / (steps + 1);
    for (let i = 0; i < steps; i++) pts.push([x0 + i * dx, y0 + (i + 1) * dy], [x0 + (i + 1) * dx, y0 + (i + 1) * dy]);
    pts.push([xc - h, top], [xc + h, top]);
    for (let i = steps - 1; i >= 0; i--) pts.push([x1 - (i + 1) * dx, y0 + (i + 1) * dy], [x1 - i * dx, y0 + (i + 1) * dy]);
    pts.push([x1, y0]);
    return dedupe(pts.reverse()); // links omhoog en rechts omlaag = met de klok mee, dus omdraaien
  }
  if (kind === 'hals') {
    const yc = top - cap, pts = [[xc - h, y0], [xc + h, y0], [xc + h, yc]];
    for (let i = 1; i < n; i++) { const a = (Math.PI * i) / n; pts.push([xc + h * Math.cos(a), yc + cap * Math.sin(a)]); }
    pts.push([xc - h, yc]);
    return dedupe(pts);
  }
  // klok: holle kwartcirkel van (x0, y0) naar (xc − h, y0 + waist), recht omhoog, dan halve ellips tot top
  const yb = y0 + waist, rise = Math.min(h * 1.1, (top - yb) * 0.6), ys = top - rise;
  const right = [], left = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = (t * Math.PI) / 2; right.push([x1 - (x1 - (xc + h)) * Math.sin(a), y0 + waist * (1 - Math.cos(a))]); }
  right.push([xc + h, ys]);
  for (let i = 1; i < n; i++) { const a = (Math.PI * i) / n; right.push([xc + h * Math.cos(a), ys + rise * Math.sin(a)]); }
  for (let i = n; i >= 0; i--) { const t = i / n, a = (t * Math.PI) / 2; left.push([x0 + ((xc - h) - x0) * Math.sin(a), y0 + waist * (1 - Math.cos(a))]); }
  return dedupe([...right, [xc - h, ys], ...left]);
}
function dedupe(pts) { return pts.filter((p, i) => { const q = pts[(i + pts.length - 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; }); }

// Kleine hulpjes voor profielen (doorsnede [z, y]) van lijsten
/** Rechthoekig profiel: uitsteek d, hoogte h (onderkant op 0). */
export const rectProfile = (d, h, z0 = 0) => [[z0, 0], [z0 + d, 0], [z0 + d, h], [z0, h]];
/**
 * Getrapt profiel (kroonlijst/waterlijst): lagen [[uitsteek, hoogte], ...] van onder naar boven, elk een rechthoek
 * die op de vorige ligt. Geeft één gesloten polygoon terug.
 */
export function steppedProfile(layers, z0 = 0) {
  const right = [];
  let y = 0;
  for (const [d, h] of layers) { right.push([z0 + d, y], [z0 + d, y + h]); y += h; }
  return [[z0, 0], ...right, [z0, y]];
}
/** Kwartrond/ojief benaderd met n stappen: van uitsteek d0 naar d1 over hoogte h. */
export function curveProfile(d0, d1, h, n = 4, z0 = 0, kind = 'kwart') {
  const pts = [[z0, 0]];
  for (let i = 0; i <= n; i++) {
    const t = i / n, f = kind === 'ojief' ? (1 - Math.cos(Math.PI * t)) / 2 : Math.sin((t * Math.PI) / 2);
    pts.push([z0 + d0 + (d1 - d0) * f, h * t]);
  }
  pts.push([z0, h]);
  return pts;
}
