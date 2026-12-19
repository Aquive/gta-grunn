// Minimale TrueType-lezer voor het bakken van gevelletters (scripts/bake/kit.mjs `sign`): cmap (formaat 4/12),
// loca/glyf (enkelvoudige en samengestelde glyphs, kwadratische krommen), hmtx (voortgang) en de klassieke
// kern-tabel als die er is. Geen hinting, geen GPOS. Alleen OFL-fonts gebruiken (docs/panden.md).
import fs from 'node:fs';
import path from 'node:path';

export function parseTtf(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const u16 = (o) => dv.getUint16(o), i16 = (o) => dv.getInt16(o), u32 = (o) => dv.getUint32(o);
  const tables = {};
  const n = u16(4);
  for (let i = 0; i < n; i++) {
    const o = 12 + i * 16;
    tables[String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3))] = { off: u32(o + 8), len: u32(o + 12) };
  }
  for (const t of ['head', 'cmap', 'loca', 'glyf', 'hhea', 'hmtx', 'maxp']) if (!tables[t]) throw new Error(`TTF mist tabel ${t}`);
  const head = tables.head.off;
  const unitsPerEm = u16(head + 18), locFormat = i16(head + 50);
  const numGlyphs = u16(tables.maxp.off + 4);
  const hhea = tables.hhea.off, ascender = i16(hhea + 4), descender = i16(hhea + 6), numHMetrics = u16(hhea + 34);
  const advance = (g) => u16(tables.hmtx.off + 4 * Math.min(g, numHMetrics - 1));
  const loca = (g) => (locFormat ? u32(tables.loca.off + 4 * g) : u16(tables.loca.off + 2 * g) * 2);

  // cmap: voorkeur Unicode BMP (3,1) formaat 4 of (3,10)/(0,x) formaat 12
  const cmap = new Map();
  const cm = tables.cmap.off;
  for (let i = 0; i < u16(cm + 2); i++) {
    const rec = cm + 4 + i * 8, plat = u16(rec), enc = u16(rec + 2), so = cm + u32(rec + 4);
    if (!((plat === 3 && (enc === 1 || enc === 10)) || plat === 0)) continue;
    const fmt = u16(so);
    if (fmt === 4) {
      const segX2 = u16(so + 6), ends = so + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
      for (let s = 0; s < segX2 / 2; s++) {
        const end = u16(ends + 2 * s), start = u16(starts + 2 * s), delta = i16(deltas + 2 * s), ro = u16(ranges + 2 * s);
        for (let c = start; c <= end && c !== 0xffff; c++) {
          let g;
          if (!ro) g = (c + delta) & 0xffff;
          else { const gi = u16(ranges + 2 * s + ro + 2 * (c - start)); g = gi ? (gi + delta) & 0xffff : 0; }
          if (g && !cmap.has(c)) cmap.set(c, g);
        }
      }
    } else if (fmt === 12) {
      const groups = u32(so + 12);
      for (let k = 0; k < groups; k++) {
        const r = so + 16 + k * 12, a = u32(r), b = u32(r + 4), g0 = u32(r + 8);
        for (let c = a; c <= b; c++) if (!cmap.has(c)) cmap.set(c, g0 + c - a);
      }
    }
  }

  // kern (formaat 0), alleen horizontaal
  const kern = new Map();
  if (tables.kern) {
    const k = tables.kern.off, nt = u16(k + 2);
    let o = k + 4;
    for (let t = 0; t < nt; t++) {
      const len = u16(o + 2), cov = u16(o + 4);
      if ((cov >> 8) === 0) for (let p = 0, np = u16(o + 6); p < np; p++) { const r = o + 14 + p * 6; kern.set(u16(r) * 65536 + u16(r + 2), i16(r + 4)); }
      o += len;
    }
  }

  /** Contouren van glyph g: [[{x, y, on}]] in font-eenheden. */
  function contours(g, depth = 0) {
    if (g >= numGlyphs || depth > 4) return [];
    const start = loca(g), end = loca(g + 1);
    if (end <= start) return [];
    const o = tables.glyf.off + start;
    const nc = i16(o);
    if (nc < 0) { // samengesteld: alleen verschuivingen (geen schaal/2x2), genoeg voor gewone letters
      const out = [];
      let p = o + 10, more = true;
      while (more) {
        const flags = u16(p), gi = u16(p + 2);
        p += 4;
        let dx, dy;
        if (flags & 1) { dx = i16(p); dy = i16(p + 2); p += 4; } else { dx = dv.getInt8(p); dy = dv.getInt8(p + 1); p += 2; }
        if (flags & 8) p += 2; else if (flags & 0x40) p += 4; else if (flags & 0x80) p += 8;
        for (const c of contours(gi, depth + 1)) out.push(c.map((q) => ({ x: q.x + dx, y: q.y + dy, on: q.on })));
        more = !!(flags & 0x20);
      }
      return out;
    }
    const endPts = [];
    for (let i = 0; i < nc; i++) endPts.push(u16(o + 10 + 2 * i));
    const np = endPts.length ? endPts[nc - 1] + 1 : 0;
    let p = o + 10 + 2 * nc;
    p += 2 + u16(p); // instructies overslaan
    const flags = [];
    while (flags.length < np) {
      const f = dv.getUint8(p++);
      flags.push(f);
      if (f & 8) { const r = dv.getUint8(p++); for (let k = 0; k < r; k++) flags.push(f); }
    }
    const xs = [], ys = [];
    let v = 0;
    for (const f of flags) { if (f & 2) { const d = dv.getUint8(p++); v += f & 16 ? d : -d; } else if (!(f & 16)) { v += i16(p); p += 2; } xs.push(v); }
    v = 0;
    for (const f of flags) { if (f & 4) { const d = dv.getUint8(p++); v += f & 32 ? d : -d; } else if (!(f & 32)) { v += i16(p); p += 2; } ys.push(v); }
    const out = [];
    let s = 0;
    for (const e of endPts) {
      const c = [];
      for (let i = s; i <= e; i++) c.push({ x: xs[i], y: ys[i], on: !!(flags[i] & 1) });
      out.push(c);
      s = e + 1;
    }
    return out;
  }

  return {
    unitsPerEm, ascender, descender,
    glyphIndex: (ch) => cmap.get(ch.codePointAt(0)) ?? 0,
    advance, contours,
    kerning: (a, b) => kern.get(a * 65536 + b) ?? 0,
  };
}

/**
 * Contour → padcommando's met kwadratische krommen (impliciete punten tussen twee off-curve-punten).
 * @returns {Array<['M'|'L', x, y] | ['Q', cx, cy, x, y]>}
 */
export function contourPath(c) {
  if (!c.length) return [];
  const n = c.length;
  let startIdx = c.findIndex((q) => q.on);
  let start;
  if (startIdx < 0) { start = { x: (c[0].x + c[n - 1].x) / 2, y: (c[0].y + c[n - 1].y) / 2 }; startIdx = 0; }
  else { start = c[startIdx]; startIdx++; }
  const cmds = [['M', start.x, start.y]];
  let ctrl = null;
  for (let k = 0; k < n; k++) {
    const q = c[(startIdx + k) % n];
    if (q === start) continue;
    if (q.on) { cmds.push(ctrl ? ['Q', ctrl.x, ctrl.y, q.x, q.y] : ['L', q.x, q.y]); ctrl = null; }
    else if (ctrl) { const mx = (ctrl.x + q.x) / 2, my = (ctrl.y + q.y) / 2; cmds.push(['Q', ctrl.x, ctrl.y, mx, my]); ctrl = q; }
    else ctrl = q;
  }
  cmds.push(ctrl ? ['Q', ctrl.x, ctrl.y, start.x, start.y] : ['L', start.x, start.y]);
  return cmds;
}

// OFL-fonts voor gevelletters, gedownload naar .cache/fonts/ (gitignored; zoals scripts/ads/fonts.mjs)
const RAW = 'https://raw.githubusercontent.com/google/fonts/main/ofl';
export const BAKE_FONTS = {
  lobster: { file: 'Lobster-Regular.ttf', url: `${RAW}/lobster/Lobster-Regular.ttf` },
  playfair: { file: 'PlayfairDisplay[wght].ttf', url: `${RAW}/playfairdisplay/PlayfairDisplay%5Bwght%5D.ttf` },
  archivo: { file: 'Archivo[wdth,wght].ttf', url: `${RAW}/archivo/Archivo%5Bwdth,wght%5D.ttf` },
  anton: { file: 'Anton-Regular.ttf', url: `${RAW}/anton/Anton-Regular.ttf` },
  // huisstijlletters voor echte opschriften (scripts/bake/merk.mjs; één per FONTS-familie uit src/lib/brandStyles.js)
  archivoBlack: { file: 'ArchivoBlack-Regular.ttf', url: `${RAW}/archivoblack/ArchivoBlack-Regular.ttf` },
  bebas: { file: 'BebasNeue-Regular.ttf', url: `${RAW}/bebasneue/BebasNeue-Regular.ttf` },
  varela: { file: 'VarelaRound-Regular.ttf', url: `${RAW}/varelaround/VarelaRound-Regular.ttf` },
  abril: { file: 'AbrilFatface-Regular.ttf', url: `${RAW}/abrilfatface/AbrilFatface-Regular.ttf` },
  alfaslab: { file: 'AlfaSlabOne-Regular.ttf', url: `${RAW}/alfaslabone/AlfaSlabOne-Regular.ttf` },
  pacifico: { file: 'Pacifico-Regular.ttf', url: `${RAW}/pacifico/Pacifico-Regular.ttf` },
  courier: { file: 'CourierPrime-Regular.ttf', url: `${RAW}/courierprime/CourierPrime-Regular.ttf` },
};

const cache = new Map();
/** Font laden (en zo nodig downloaden) uit `dir` (standaard .cache/fonts van de repo). */
export async function loadBakeFont(name, dir = path.resolve(import.meta.dirname, '../../.cache/fonts')) {
  if (cache.has(name)) return cache.get(name);
  const spec = BAKE_FONTS[name];
  if (!spec) throw new Error(`onbekend font ${name}`);
  const file = path.join(dir, spec.file);
  if (!fs.existsSync(file)) {
    fs.mkdirSync(dir, { recursive: true });
    const res = await fetch(spec.url, { headers: { 'User-Agent': 'gta-grunn-bake/0.1' } });
    if (!res.ok) throw new Error(`font ${name}: HTTP ${res.status}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  const f = parseTtf(new Uint8Array(fs.readFileSync(file)));
  cache.set(name, f);
  return f;
}
