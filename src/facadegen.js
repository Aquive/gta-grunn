import { PANE_RAIN_PARS, paneRainChunk, paneRainUniforms } from './windowRain.js';
import { METSEL, METSELWERK_GLSL, AGE } from './lib/metselwerk.js';
import { SLIJT, SLIJT_GLSL, SL, SL_ON, brickIdChannel, BRICK_B_MIN } from './lib/slijt.js';
import * as THREE from 'three';
import { STYLES, styleFromYear, decodeFc, hash01 } from './lib/facadeClass.js';
import { barnDoors } from './lib/farms.js';
import { wallPlanes, layoutPlane, G_SIDE, G_BLANK, createFootprintIndex, insideOther, CORNICE_HEIGHT, GROUND_HEIGHT } from './lib/facadeLayout.js';
import { floorHeight, bayTarget } from './lib/facadeClass.js';
import { facesStreet } from './lib/streetWall.js';
import { TEXTURES, loadPhoto, neutralPhoto, tilePhoto, facadeOf, farmLookOf, registerLitMaterial, WINDOW_UNIFORMS, WINDOW_TINT_GLSL, WINDOW_GATE_GLSL } from './materials.js';
import { photoLayout, groundWithPhoto, frameHex, scaleCode } from './lib/facadeStyleData.js';
import { specLayout, planeOnEdge } from './lib/streetRef.js';
import { SHOP_UNIFORMS, SHOP_SLOTS, CLOSED_GLOW, OPEN_GLOW } from './shopHours.js';
import { gevel3dFor } from './facade3d.js';
import { shopInteriorOf } from './shopInterior.js';
import { packGround } from './lib/shopInterior.js';
import { stijlMode } from './lib/gevelStijl.js';
import { recordStijlFront, achtergang, spekBands, PANEEL } from './lib/stijlDress.js';

/** Etalagegloed 's nachts als een kleding-/schoenen-/sieradenzaak dicht is (de rest: CLOSED_GLOW, leeg: 0). */
const CLOSED_GLOW_ETALAGE = 0.2;
import { recordFront, GEVEL3D_FLAG, GEVEL3D_FAR } from './lib/facade3d.js';
import { FACADE_SHADER_GLSL, SHOP_KIND_GLSL, GLASS_ALPHA, REVEAL_DEPTH, WIN_KIND, MAX_WINDOWS, packWindowTable, wallMaterialCode, windowMaskOf, encodeOpen } from './lib/facadeShader.js';

/**
 * Shaderramen en gevelmaterialen (lib/facadeShader.js): negge met parallax, kamer/etalage achter het glas, verre
 * glasbanden, baksteen/pleister/natuursteen/hout/beton/geschilderde baksteen met normal maps. `?ramen=0` = oud gedrag.
 */
export const RAMEN = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('ramen') === '0');
/** Gevelstijlen per bouwjaar (?stijl=1|proef, lib/gevelStijl.js): banden in de shader (aStijl) + dress dichtbij (src/stijlDress.js). */
export const STIJL = typeof location !== 'undefined' && stijlMode(location.search) !== 'uit';
const STIJL_SHADER = STIJL && !/[?&]stijlshader=0/.test(location.search); // ?stijlshader=0: banden uit (meten)

/**
 * Modulaire gevelgenerator (taak 45, docs/references/gevelreferenties.md §7.4). Per stijl S01–S08 één materiaal met
 * één atlas (4 × 5 cellen): bovenverdieping, variant (bel-etage of erker), pakhuisdeur/-luik, lijst, zolderraam en per
 * beganegrondtype G01–G06 een gewone cel en een deurcel. Muren blijven de neutrale baksteen-/pleisterfoto met de
 * pandkleur (facadePalette) als vertexkleur; de atlas legt daar ramen, roedes, banden en puien over (alfa = dekking).
 * Per vertex: u langs het muurvlak, hoogte, en de indeling (layoutPlane) — de shader kiest daarmee de cel.
 * Geen draw call per pand: één mesh per stijl.
 */

export const COLS = 4, ROWS = 5;
const CW = 192, CH = 256; // px per cel (≈ 60–70 px/m)
const GLOW_SCALE = 0.25;
/** Celindices in de atlas. */
export const CELL = { upper: 0, variant: 1, loadDoor: 2, loadWin: 3, cornice: 4, attic: 5, ground: 6 }; // ground: 6 + 2·G (+1 = deur)
export const ATTIC_H = 2.2;

const CREAM = '#efe7d2', WHITE = '#f4f1ea', STONE = '#d8cfba', PLINTH = '#7b7871', ANCHOR = '#121212';

/**
 * Stijlparameters. variant: 0 geen, 1 bel-etage (eerste verdieping, hogere ramen), 2 erker boven de deur-as.
 * photo: baksteenfoto (TEXTURES-sleutel); oud = kleine handvorm.
 */
const SPEC = {
  S01: { photo: 'brickBrown', variant: 0 },
  S02: { photo: 'brickBrown', variant: 0 },
  S03: { photo: 'brickRed', variant: 1 },
  S04: { photo: 'brickRed', variant: 1 },
  S05: { photo: 'brickRed', variant: 0 },
  S06: { photo: 'brickBrown', variant: 2 },
  S07: { photo: 'brickRed', variant: 0 },
  S08: { photo: 'brickRed', variant: 0 },
};

// --- atlas tekenen ---------------------------------------------------------------------------------------------

/**
 * Tekenhulp in meters (y omhoog) binnen cel `i`; mode 'color' tekent details, 'glow' het nachtmasker
 * (R = raam dat soms brandt, G = etalage die altijd brandt; al het andere zwart).
 */
function painter(g, mode, scale, records = null) {
  const glow = mode === 'glow';
  const flat = RAMEN && !glow; // shaderramen: glas als effen vlak met alfa GLASS_ALPHA (de shader tekent het glas)
  let W = 1, H = 1, cellI = 0, inWindow = false;
  const rec = (x, y, w, h, kind) => records?.push({ cell: cellI, x, y, w, h, W, H, kind });
  const p = {
    glow,
    /** Venster met negge: de buitenmaat van het kozijn; glas erin telt niet apart. */
    window(x, y, w, h, fn) { rec(x, y, w, h, WIN_KIND.window); inWindow = true; fn(); inWindow = false; },
    cell(i, w, h, fn) {
      W = w; H = h; cellI = i;
      const col = i % COLS, row = Math.floor(i / COLS);
      g.save();
      g.setTransform((CW * scale) / W, 0, 0, -(CH * scale) / H, col * CW * scale, (row + 1) * CH * scale);
      g.beginPath(); g.rect(0, 0, W, H); g.clip();
      fn(p, W, H);
      g.restore();
    },
    rect(x, y, w, h, color) { g.fillStyle = glow ? '#000' : color; g.fillRect(x, y, w, h); },
    /** Halfdoorzichtige donkere laag (strek, voeg, schaduw): kleurt de muur mee. */
    shade(x, y, w, h, a = 0.3) { if (glow) return; g.fillStyle = `rgba(28,14,10,${a})`; g.fillRect(x, y, w, h); },
    light(x, y, w, h, a = 0.25) { if (glow) return; g.fillStyle = `rgba(255,250,238,${a})`; g.fillRect(x, y, w, h); },
    path(build, color) { g.beginPath(); build(g); g.fillStyle = glow ? '#000' : color; g.fill(); },
    glass(x, y, w, h, { shop = false, curtain = false, tint = null, clipped = false } = {}) {
      if (glow) { g.fillStyle = shop ? '#00ff00' : '#ff0000'; g.fillRect(x, y, w, h); return; }
      if (flat) {
        if (!inWindow && !clipped) rec(x, y, w, h, shop ? WIN_KIND.shop : WIN_KIND.pane);
        g.save();
        if (!clipped) { g.beginPath(); g.rect(x, y, w, h); g.clip(); }
        g.globalCompositeOperation = 'copy'; // glas vervangt wat eronder ligt (kozijnvlak): alfa blijft precies de markering
        g.fillStyle = `rgba(31,40,48,${(GLASS_ALPHA / 255).toFixed(4)})`; g.fillRect(x, y, w, h);
        g.restore();
        return;
      }
      const gr = g.createLinearGradient(0, y + h, 0, y);
      gr.addColorStop(0, tint ?? '#3e4b57'); gr.addColorStop(0.5, '#1f2830'); gr.addColorStop(1, '#10161c');
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(190,210,225,0.10)'; // schuine luchtreflectie
      g.beginPath(); g.moveTo(x, y + h * 0.75); g.lineTo(x + w * 0.45, y + h); g.lineTo(x + w * 0.75, y + h); g.lineTo(x, y + h * 0.3); g.closePath(); g.fill();
      if (curtain) { g.fillStyle = 'rgba(236,231,220,0.16)'; g.fillRect(x, y, w, h * 0.6); g.fillStyle = 'rgba(200,195,185,0.12)'; for (let k = x + 0.08; k < x + w; k += 0.14) g.fillRect(k, y, 0.025, h * 0.62); }
    },
    /** Glas met aangepast pad (boog), met clip voor roedes. */
    glassPath(build, opts) { g.save(); g.beginPath(); build(g); g.clip(); p.glass(-50, -50, 200, 200, { ...opts, clipped: true }); g.restore(); },
    clip(build, fn) { g.save(); g.beginPath(); build(g); g.clip(); fn(); g.restore(); },
  };
  return p;
}

/** Pad: rechthoek met segmentboog (rise > 0) of halfrond (rise = w/2) bovenop; (x, y) = linksonder. */
const archPath = (x, y, w, h, rise) => (g) => {
  g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h - rise);
  if (rise > 0) g.quadraticCurveTo(x + w / 2, y + h + rise, x, y + h - rise); else g.lineTo(x, y + h);
  g.closePath();
};

/**
 * Venster: kozijn (fw), glas, roedes (cols × rows), optioneel bovenlicht (transom = hoogte van het bovenlicht in m)
 * en boog; dorpel van natuursteen.
 */
function windowAt(p, x, y, w, h, o = {}) {
  const { frame = CREAM, fw = 0.1, cols = 1, rows = 1, bar = 0.04, rise = 0, transom = 0, tCols = 0, sill = STONE, curtain = false, shop = false, tint = null } = o;
  if (sill) p.rect(x - 0.06, y - 0.08, w + 0.12, 0.09, sill);
  p.window(x, y, w, h, () => windowBody(p, x, y, w, h, { frame, fw, cols, rows, bar, rise, transom, tCols, curtain, shop, tint }));
}
function windowBody(p, x, y, w, h, { frame, fw, cols, rows, bar, rise, transom, tCols, curtain, shop, tint }) {
  p.path(archPath(x, y, w, h, rise), frame);
  const gx = x + fw, gy = y + fw, gw = w - 2 * fw, gh = h - 2 * fw;
  const glassPath = archPath(gx, gy, gw, gh, rise > 0 ? Math.max(0.01, rise - fw * 0.3) : 0);
  p.glassPath(glassPath, { curtain, shop, tint });
  p.clip(glassPath, () => {
    const mainH = transom ? gh - transom - fw * 0.6 : gh;
    for (let c = 1; c < cols; c++) p.rect(gx + (gw * c) / cols - bar / 2, gy, bar, mainH, frame);
    for (let r = 1; r < rows; r++) p.rect(gx, gy + (mainH * r) / rows - bar / 2, gw, bar, frame);
    if (transom) {
      p.rect(gx, gy + mainH, gw, fw * 0.8, frame); // kalf
      for (let c = 1; c < tCols; c++) p.rect(gx + (gw * c) / tCols - bar / 2, gy + mainH, bar, transom + fw, frame);
    }
  });
}

/** Muuranker: zwarte verticale staaf met kruisje (Gronings, zie herenhuisreferentie). */
function anchor(p, x, y, len = 0.55) {
  p.rect(x - 0.03, y, 0.06, len, ANCHOR);
  p.rect(x - 0.09, y + len * 0.5 - 0.025, 0.18, 0.05, ANCHOR);
}

/** Deur met kozijn, optioneel bovenlicht met kruisroede (X) zoals de herenhuisreferentie. */
function doorAt(p, x, y, w, h, o = {}) {
  const { leaf = '#5b351d', frame = CREAM, fw = 0.1, transom = 0.6, xBar = true, panels = true, glassTop = false, double = false } = o;
  p.rect(x, y, w, h, frame);
  const lx = x + fw, lw = w - 2 * fw, lh = h - fw - (transom ? transom + fw : 0);
  p.rect(lx, y, lw, lh, leaf);
  if (panels && !p.glow) {
    const leaves = double ? 2 : 1;
    for (let k = 0; k < leaves; k++) {
      const px = lx + (lw / leaves) * k, pw = lw / leaves;
      p.shade(px + pw * 0.18, y + lh * 0.12, pw * 0.64, lh * 0.32, 0.25);
      if (glassTop) p.glass(px + pw * 0.18, y + lh * 0.55, pw * 0.64, lh * 0.35);
      else p.shade(px + pw * 0.18, y + lh * 0.55, pw * 0.64, lh * 0.32, 0.25);
      p.light(px + pw * 0.85, y + lh * 0.45, 0.04, 0.12, 0.6); // klink
    }
    if (double) p.rect(lx + lw / 2 - 0.015, y, 0.03, lh, frame);
  }
  if (transom) {
    const ty = y + lh + fw;
    p.glass(lx, ty, lw, transom);
    if (xBar && !p.glow) {
      p.path((g) => { g.moveTo(lx, ty); g.lineTo(lx + 0.05, ty); g.lineTo(lx + lw, ty + transom - 0.05); g.lineTo(lx + lw, ty + transom); g.lineTo(lx + lw - 0.05, ty + transom); g.lineTo(lx, ty + 0.05); g.closePath(); }, frame);
      p.path((g) => { g.moveTo(lx + lw, ty); g.lineTo(lx + lw, ty + 0.05); g.lineTo(lx + 0.05, ty + transom); g.lineTo(lx, ty + transom); g.lineTo(lx, ty + transom - 0.05); g.lineTo(lx + lw - 0.05, ty); g.closePath(); }, frame);
    }
  }
  p.rect(x - 0.1, y - 0.02, w + 0.2, 0.14, PLINTH); // stoep/trede
}

/** Plint over de hele celbreedte. */
const plinth = (p, W, h = 0.45, color = PLINTH) => p.rect(0, 0, W, h, color);

/** Het stijlvenster van een bovenverdieping (cel 0/1) en de raamvorm voor G01/G05 (zelfde gevelritme). */
const STYLE_WINDOW = {
  S01: (p, W, H, o = {}) => { // klein kruiskozijn: glas-in-lood boven, gesloten luiken onder
    const w = 1.05, h = 1.7 * (o.tall ? 1.1 : 1), x = (W - w) / 2, y = o.y ?? 0.85;
    p.shade(x - 0.2, y + h, w + 0.4, 0.3, 0.32); // ontlastingsboog
    windowAt(p, x, y, w, h, { frame: CREAM, fw: 0.09, cols: 2, rows: 2, bar: 0.06, sill: null });
    if (!p.glow) for (let k = 0; k < 2; k++) {
      const gx = x + 0.09 + k * (w - 0.18) / 2, gy = y + h * 0.5;
      for (let r = 1; r < 4; r++) p.rect(gx, gy + r * 0.18, (w - 0.18) / 2, 0.012, 'rgba(40,40,40,0.8)'); // lood
    }
    p.rect(x + 0.09, y + 0.09, (w - 0.18) / 2 - 0.02, h * 0.45, '#2f4a35'); // luiken
    p.rect(x + w / 2 + 0.02, y + 0.09, (w - 0.18) / 2 - 0.02, h * 0.45, '#2f4a35');
    p.shade(x + 0.15, y + 0.15, 0.03, h * 0.38, 0.35); p.shade(x + w - 0.18, y + 0.15, 0.03, h * 0.38, 0.35);
  },
  S02: (p, W, H, o = {}) => { // classicistisch schuifvenster met kleine ruitjes, natuurstenen latei en dorpel
    const w = 1.2, h = 2.05 * (o.tall ? 1.08 : 1), x = (W - w) / 2, y = o.y ?? 0.7;
    p.rect(x - 0.12, y + h, w + 0.24, 0.22, STONE);
    p.shade(x - 0.12, y + h, w + 0.24, 0.03, 0.4);
    windowAt(p, x, y, w, h, { frame: CREAM, fw: 0.09, cols: 3, rows: 4, bar: 0.035, curtain: o.curtain });
  },
  S03: (p, W, H, o = {}) => { // herenhuis: hoog, roomwit kozijn, 2 × 3 ruiten, rollaag erboven
    const w = 1.35, h = (o.h ?? 2.45) * (o.tall ? 1.08 : 1), x = (W - w) / 2, y = o.y ?? 0.55;
    p.shade(x - 0.1, y + h, w + 0.2, 0.32, 0.34); // strek (platte boog van gesmoorde steen)
    for (let k = x - 0.1; k < x + w + 0.1; k += 0.09) p.shade(k, y + h, 0.012, 0.32, 0.25);
    windowAt(p, x - 0.05, y, w + 0.1, h, { frame: CREAM, fw: 0.12, cols: 2, rows: o.rows ?? 3, bar: 0.045, curtain: o.curtain, sill: '#8e8a82' });
  },
  S04: (p, W, H, o = {}) => { // eclectisch: segmentboog, T-kozijn met bovenlicht, gepleisterde boogband en sluitsteen
    const w = 1.25, h = 2.3 * (o.tall ? 1.08 : 1), x = (W - w) / 2, y = o.y ?? 0.65, rise = 0.22;
    p.path(archPath(x - 0.16, y + h - 0.45, w + 0.32, 0.45 + 0.16, rise + 0.08), '#e6dcc4');
    p.rect(x + w / 2 - 0.09, y + h - 0.05, 0.18, 0.3, '#d6c9ac'); // sluitsteen
    windowAt(p, x, y, w, h, { frame: WHITE, fw: 0.1, cols: 2, rows: 1, rise, transom: 0.55, tCols: 2, bar: 0.05, curtain: o.curtain });
  },
  S05: (p, W, H, o = {}) => { // jugendstil: brede ramen, afgeronde bovenhoeken, gekleurd glas in het bovenlicht, tegelband
    const w = 1.45, h = 1.95 * (o.tall ? 1.08 : 1), x = (W - w) / 2, y = o.y ?? 0.6;
    p.rect(0, y + h + 0.12, W, 0.18, '#5d8a73'); // geglazuurde tegelband
    p.rect(0, y + h + 0.12, W, 0.03, '#e8e0c8');
    windowAt(p, x, y, w, h, { frame: '#f1ece0', fw: 0.1, cols: 2, rows: 1, rise: 0.35, transom: 0.5, tCols: 5, bar: 0.04 });
    if (!p.glow) for (let c = 0; c < 5; c++) p.rect(x + 0.12 + c * (w - 0.24) / 5, y + h - 0.55, (w - 0.24) / 5 - 0.05, 0.12, c % 2 ? 'rgba(200,160,60,0.55)' : 'rgba(80,140,100,0.55)');
  },
  S06: (p, W, H, o = {}) => { // interbellum: breed, liggend, bovenlicht met kleine ruitjes; rollagen als horizontale banden
    const w = 1.9, h = 1.7, x = (W - w) / 2, y = o.y ?? 0.85;
    p.shade(0, y + h, W, 0.22, 0.28); for (let k = 0; k < W; k += 0.07) p.shade(k, y + h, 0.012, 0.22, 0.3); // rollaag
    p.shade(0, y - 0.18, W, 0.12, 0.22);
    windowAt(p, x, y, w, h, { frame: WHITE, fw: 0.08, cols: 2, rows: 1, transom: 0.45, tCols: 4, bar: 0.04, sill: '#6b6660' });
  },
  S07: (p, W, H, o = {}) => { // wederopbouw: betonraster (stijlen + vloerband), raamstrook met aluminium stijlen
    p.rect(0, 0, W, 0.32, '#cfcac0'); p.shade(0, 0.32, W, 0.03, 0.25); // vloerband
    p.rect(0, 0, 0.18, H, '#cfcac0'); p.rect(W - 0.18, 0, 0.18, H, '#cfcac0');
    const x = 0.3, w = W - 0.6, y = o.y ?? 0.95, h = 1.5;
    windowAt(p, x, y, w, h, { frame: '#a8acaf', fw: 0.06, cols: 2, rows: 1, transom: 0.35, tCols: 2, bar: 0.05, sill: '#b9b4aa' });
    p.rect(x, 0.32, w, y - 0.32 - 0.02, 'rgba(150,165,170,0.0)');
  },
  S08: (p, W, H, o = {}) => { // hedendaags: grote glasvlakken, dunne donkere kozijnen, donkere vloerrand
    p.rect(0, 0, W, 0.28, '#5a5d61'); p.light(0, 0.27, W, 0.02, 0.3);
    const x = 0.2, w = W - 0.4, y = o.y ?? 0.35, h = H - 0.55;
    windowAt(p, x, y, w, h, { frame: '#3a3e43', fw: 0.06, cols: 2, rows: 1, bar: 0.05, sill: null, tint: '#5d6e7c' });
  },
};

/** Lijst/daklijst (cel 4), getekend over de volle cel (hoogte = CORNICE_HEIGHT). */
const CORNICE = {
  S01: (p, W, H) => { p.rect(0, 0, W, H, STONE); p.shade(0, 0, W, 0.05, 0.4); },
  S02: (p, W, H) => { p.rect(0, 0, W, H, STONE); p.shade(0, 0, W, 0.06, 0.4); p.light(0, H - 0.1, W, 0.06, 0.4); p.shade(0, H * 0.45, W, 0.03, 0.25); },
  S03: (p, W, H) => { // geprofileerde roomwitte kroonlijst met consoles (herenhuisreferentie)
    p.rect(0, 0, W, H, CREAM);
    p.shade(0, 0, W, 0.05, 0.45); p.light(0, 0.05, W, 0.04, 0.5); // architraaf
    p.shade(0, H - 0.22, W, 0.05, 0.35); p.light(0, H - 0.12, W, 0.12, 0.35); // kroonlijst
    for (const cx of [0, W / 2, W]) { p.rect(cx - 0.11, 0.12, 0.22, H - 0.36, '#e4dac0'); p.shade(cx + 0.06, 0.12, 0.05, H - 0.36, 0.2); p.shade(cx - 0.11, 0.12, 0.22, 0.04, 0.35); }
  },
  S04: (p, W, H) => { // witte bakgoot op klossen, fries met tegeltjes
    p.rect(0, 0, W, H * 0.55, '#e9e2d0');
    for (let k = 0.15; k < W; k += 0.5) p.rect(k, H * 0.18, 0.22, 0.18, '#9c6b4e');
    p.rect(0, H * 0.55, W, H * 0.45, WHITE); p.shade(0, H * 0.55, W, 0.06, 0.4);
    for (let k = 0.1; k < W; k += 0.42) p.rect(k, H * 0.6, 0.12, H * 0.32, '#e0d8c6');
    p.shade(0, 0, W, 0.04, 0.4);
  },
  S05: (p, W, H) => { p.rect(0, 0, W, H, '#ece5d2'); p.rect(0, H * 0.2, W, H * 0.4, '#5d8a73'); for (let k = 0; k < W; k += 0.3) p.rect(k, H * 0.25, 0.14, H * 0.3, '#c8a24c'); p.shade(0, 0, W, 0.05, 0.4); },
  S06: (p, W, H) => { p.shade(0, 0, W, H * 0.5, 0.25); for (let k = 0; k < W; k += 0.07) p.shade(k, 0, 0.012, H * 0.5, 0.3); p.rect(0, H * 0.6, W, H * 0.4, '#5c4b3e'); p.shade(0, H * 0.5, W, 0.08, 0.5); },
  S07: (p, W, H) => { p.rect(0, 0, W, H, '#cfcac0'); p.shade(0, 0, W, 0.04, 0.35); },
  S08: (p, W, H) => { p.rect(0, 0, W, H, '#9aa0a5'); p.shade(0, 0, W, 0.03, 0.4); },
};

/** Begane grond: [gewone cel, deurcel] per G01–G06, getekend in de grondhoogte van de stijl. */
function groundCells(style) {
  const win = STYLE_WINDOW[style];
  const historic = ['S01', 'S02', 'S03', 'S04', 'S05'].includes(style);
  const styleDoor = (p, W) => {
    if (style === 'S03' || style === 'S02') { // portiek: pilasters en kroonlijstje om deur + bovenlicht
      p.rect(W / 2 - 0.85, 0, 1.7, 3.55, CREAM); p.shade(W / 2 - 0.85, 3.45, 1.7, 0.05, 0.35); p.light(W / 2 - 0.9, 3.5, 1.8, 0.1, 0.5);
      doorAt(p, W / 2 - 0.6, 0.12, 1.2, 3.2, { leaf: '#6b3e1f', frame: '#e4dac0', transom: 0.8 });
    } else if (style === 'S04' || style === 'S05') doorAt(p, W / 2 - 0.55, 0.15, 1.1, 2.9, { leaf: style === 'S05' ? '#35503f' : '#3b2a22', frame: WHITE, transom: 0.6, xBar: false, glassTop: true });
    else if (style === 'S01') doorAt(p, W / 2 - 0.55, 0.12, 1.1, 2.4, { leaf: '#2c4a36', frame: CREAM, transom: 0.45, xBar: false });
    else if (style === 'S06') { p.shade(W / 2 - 0.75, 0, 1.5, 2.75, 0.35); doorAt(p, W / 2 - 0.5, 0.1, 1.0, 2.4, { leaf: '#7a4b2a', frame: WHITE, transom: 0.4, xBar: false, glassTop: true }); }
    else doorAt(p, W / 2 - 0.55, 0.05, 1.1, 2.6, { leaf: '#3a3e43', frame: '#3a3e43', transom: 0, glassTop: true, panels: true });
  };
  const houseWin = (p, W, H) => { if (historic) plinth(p, W); win(p, W, H, { y: historic ? 0.75 : 0.85, curtain: true, tall: style === 'S03', h: style === 'S03' ? 2.6 : undefined, rows: style === 'S03' ? 4 : undefined }); };
  // G02: historische houten winkelpui (stijlen, borstwering, etalage, bovenlichten, puilijst)
  const PUI = '#26382d';
  const g02 = (p, W, H, door) => {
    p.rect(0, 0, W, H - 0.2, PUI);
    p.light(0, H - 0.75, W, 0.05, 0.25); // puilijst
    p.rect(0, H - 0.72, W, 0.48, '#1d2b22'); p.rect(0.1, H - 0.66, W - 0.2, 0.02, '#c9a54a'); // naambord met goudbies
    p.rect(0, H - 0.22, W, 0.08, '#e9e2cf'); p.shade(0, H - 0.25, W, 0.03, 0.4);
    const top = H - 0.78;
    if (door) {
      p.rect(0.18, 0, W - 0.36, top, '#1d2b22'); // portiek
      doorAt(p, W / 2 - 0.5, 0, 1.0, top - 0.05, { leaf: PUI, frame: PUI, transom: 0.5, xBar: false, glassTop: true, panels: true });
    } else {
      p.rect(0.22, 0.06, W - 0.44, 0.5, '#2f4536'); p.shade(0.3, 0.12, W - 0.6, 0.36, 0.3); // borstwering
      p.glass(0.22, 0.62, W - 0.44, top - 1.15, { shop: true, tint: '#6a6046' });
      p.rect(W / 2 - 0.03, 0.62, 0.06, top - 0.62, PUI);
      const by = top - 0.48; p.rect(0.22, by - 0.06, W - 0.44, 0.06, PUI); // kalf
      for (let k = 0; k < 4; k++) p.glass(0.26 + k * (W - 0.52) / 4, by, (W - 0.52) / 4 - 0.06, 0.4, { shop: true }); // bovenlichten
    }
    p.rect(0, 0, 0.22, top, PUI); p.rect(W - 0.22, 0, 0.22, top, PUI); p.light(0.04, 0, 0.04, top, 0.18); // stijlen
  };
  // G03: moderne winkel: glas tot de grond, dunne aluminium kozijnen, donkere signband
  const g03 = (p, W, H, door) => {
    p.rect(0, H - 0.65, W, 0.65, '#2b2e32'); p.light(0, H - 0.67, W, 0.03, 0.35);
    p.rect(0, 0, W, H - 0.65, '#9aa0a5');
    p.glass(0.06, 0.08, W - 0.12, H - 0.85, { shop: true, tint: '#8a8064' });
    if (door) { p.rect(W / 2 - 0.75, 0, 1.5, H - 0.75, '#9aa0a5'); p.glass(W / 2 - 0.7, 0, 0.68, H - 0.85, { shop: true }); p.glass(W / 2 + 0.02, 0, 0.68, H - 0.85, { shop: true }); p.rect(W / 2 - 0.15, 1.0, 0.3, 0.04, '#d5d8da'); }
    else p.rect(W / 2 - 0.025, 0.08, 0.05, H - 0.85, '#9aa0a5');
  };
  // G04: horeca: grote ramen met vitrage en kleine ruitjes erboven, gestreepte luifel
  const g04 = (p, W, H, door) => {
    p.rect(0, 0, W, H - 0.55, '#3a2418');
    if (door) doorAt(p, W / 2 - 0.55, 0, 1.1, H - 1.3, { leaf: '#4a2c1b', frame: '#3a2418', transom: 0.4, xBar: false, glassTop: true });
    else {
      p.rect(0.15, 0.05, W - 0.3, 0.55, '#4a2c1b');
      p.glass(0.18, 0.65, W - 0.36, H - 2.1, { shop: true, tint: '#7a5a36' });
      p.rect(0.18, 0.65, W - 0.36, (H - 2.1) * 0.45, 'rgba(225,215,190,0.55)'); // caféstoffering
      for (let k = 0; k < 5; k++) p.glass(0.2 + k * (W - 0.4) / 5, H - 1.4, (W - 0.4) / 5 - 0.05, 0.3, { shop: true });
    }
    // luifel: rood-wit gestreept doek met schaduw eronder
    const ly = H - 1.05;
    p.shade(0, ly - 0.25, W, 0.25, 0.45);
    for (let k = 0; k < W; k += 0.36) { p.rect(k, ly, 0.18, 0.55, '#8c1f1c'); p.rect(k + 0.18, ly, 0.18, 0.55, '#e9e0cf'); }
    p.rect(0, ly - 0.06, W, 0.08, '#6e1714');
    p.rect(0, H - 0.5, W, 0.5, '#2a1a12');
  };
  // G05: kantoor/instelling: regelmatige vensters (stijlvenster), entreepartij met dubbele deur en naambord
  const g05 = (p, W, H, door) => {
    if (!door) { houseWin(p, W, H); return; }
    if (historic) plinth(p, W);
    p.rect(W / 2 - 1.0, 0, 2.0, 3.4, historic ? STONE : '#b9b4aa'); p.shade(W / 2 - 1.0, 3.3, 2.0, 0.05, 0.4);
    doorAt(p, W / 2 - 0.75, 0.15, 1.5, 3.0, { leaf: historic ? '#2d3a33' : '#3a3e43', frame: historic ? CREAM : '#3a3e43', transom: 0.6, xBar: false, double: true, glassTop: !historic });
    p.rect(W / 2 + 0.85, 1.4, 0.1, 0.3, '#b8973e'); // naambord
  };
  // G06: pakhuis: grote houten laaddeuren met strek; gewone cel: venster met luiken
  const g06 = (p, W, H, door) => {
    if (door) {
      p.shade(W / 2 - 1.05, 3.0, 2.1, 0.32, 0.4);
      p.rect(W / 2 - 0.95, 0, 1.9, 3.0, CREAM);
      p.rect(W / 2 - 0.85, 0, 0.82, 2.9, '#2e4a3a'); p.rect(W / 2 + 0.03, 0, 0.82, 2.9, '#2e4a3a');
      for (let k = 0.2; k < 2.9; k += 0.18) p.shade(W / 2 - 0.85, k, 1.7, 0.015, 0.4); // planken
      p.rect(W / 2 - 0.85, 1.35, 1.7, 0.06, '#1f3328');
    } else loadWindow(p, W, H, 0.9);
  };
  const shopFn = [houseWin, g02, g03, g04, g05, g06];
  return GROUND_CELLS.map((_, i) => (p, W, H) => {
    const gi = Math.floor(i / 2), door = i % 2 === 1;
    if (gi === 0) { if (door) { if (historic) plinth(p, W); styleDoor(p, W, H); } else houseWin(p, W, H); return; }
    shopFn[gi](p, W, H, door);
  });
}
const GROUND_CELLS = Array.from({ length: 12 });

/** Pakhuisvenster: klein glas boven, luiken (dicht, groen) onder, wit kozijn. */
function loadWindow(p, W, H, y = 0.9) {
  const w = 1.1, h = 1.7, x = (W - w) / 2;
  p.shade(x - 0.15, y + h, w + 0.3, 0.28, 0.4);
  windowAt(p, x, y, w, h, { frame: CREAM, fw: 0.09, cols: 3, rows: 2, bar: 0.04, sill: null });
  p.rect(x + 0.09, y + 0.09, w - 0.18, h * 0.55, '#2e4a3a');
  p.rect(x + w / 2 - 0.02, y + 0.09, 0.04, h * 0.55, '#1f3328');
  for (let k = y + 0.25; k < y + h * 0.6; k += 0.2) p.shade(x + 0.09, k, w - 0.18, 0.015, 0.35);
}

/** Bovenverdiepingscellen (0–5) van een stijl. */
function upperCells(style) {
  const win = STYLE_WINDOW[style];
  const anchors = ['S01', 'S02', 'S03', 'S04'].includes(style);
  const upper = (p, W, H, o) => {
    win(p, W, H, o);
    if (anchors) { anchor(p, 0, H - 0.75); anchor(p, W, H - 0.75); }
  };
  const variant = (p, W, H) => {
    if (SPEC[style].variant === 2) { // erker (als textuur): uitstekende bak met schaduwzijden, raamband en dakje
      const x = 0.25, w = W - 0.5;
      p.shade(x + w, 0.1, 0.12, H - 0.2, 0.45);
      p.rect(x, 0.15, w, H - 0.45, '#e9e4d8');
      windowAt(p, x + 0.12, 0.85, w - 0.24, 1.75, { frame: WHITE, fw: 0.07, cols: 3, rows: 1, transom: 0.45, tCols: 6, bar: 0.04, sill: null });
      p.rect(x - 0.08, H - 0.32, w + 0.16, 0.14, '#4d4038'); p.shade(x - 0.08, H - 0.46, w + 0.16, 0.14, 0.4);
      p.shade(x, 0.15, w, 0.1, 0.35);
      return;
    }
    upper(p, W, H, { tall: true, curtain: true });
  };
  const attic = (p, W, H) => {
    const w = 0.8, h = 1.0, x = (W - w) / 2;
    if (style === 'S01' || style === 'S02') { windowAt(p, x, 0.6, w, h, { frame: CREAM, fw: 0.07, cols: 2, rows: 2, bar: 0.04, sill: null }); anchor(p, x - 0.4, 0.6, 0.4); anchor(p, x + w + 0.4, 0.6, 0.4); }
    else windowAt(p, x, 0.6, w, h, { frame: style >= 'S07' ? '#3a3e43' : WHITE, fw: 0.07, cols: 2, rows: 1, bar: 0.04, sill: null });
  };
  const loadDoor = (p, W, H) => { // laaddeur met strek, wit kozijn
    p.shade(W / 2 - 0.7, 2.75, 1.4, 0.3, 0.4);
    p.rect(W / 2 - 0.62, 0.3, 1.24, 2.45, CREAM);
    p.rect(W / 2 - 0.54, 0.35, 0.52, 2.32, '#2e4a3a'); p.rect(W / 2 + 0.02, 0.35, 0.52, 2.32, '#2e4a3a');
    for (let k = 0.5; k < 2.6; k += 0.16) p.shade(W / 2 - 0.54, k, 1.08, 0.015, 0.4);
    p.rect(W / 2 - 0.7, 0.24, 1.4, 0.08, STONE);
  };
  return [
    (p, W, H) => upper(p, W, H, { curtain: true }), variant, loadDoor, (p, W, H) => loadWindow(p, W, H),
    (p, W, H) => CORNICE[style](p, W, H), attic,
  ];
}

/** Celmaat (m) per cel: breedte = nominale raamas, hoogte = verdieping/grond/lijst/zolder. */
function cellSize(style, i) {
  const W = bayTarget(style);
  if (i === CELL.cornice) return [W, CORNICE_HEIGHT[style]];
  if (i === CELL.attic) return [W, ATTIC_H];
  if (i >= CELL.ground) {
    const gi = Math.floor((i - CELL.ground) / 2);
    return [W, gi >= 1 && gi <= 3 ? Math.max(GROUND_HEIGHT[style], 3.8) : GROUND_HEIGHT[style]];
  }
  return [W, floorHeight(style)];
}

/** Atlas van een stijl; `records` (alleen 'color') krijgt de raamrechthoeken per cel voor de shader. */
function drawAtlas(style, mode, records = null) {
  const scale = mode === 'glow' ? GLOW_SCALE : 1;
  const c = document.createElement('canvas');
  c.width = COLS * CW * scale; c.height = ROWS * CH * scale;
  const g = c.getContext('2d');
  if (mode === 'glow') { g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); }
  const p = painter(g, mode, scale, records);
  const cells = [...upperCells(style), ...groundCells(style)];
  cells.forEach((fn, i) => { const [W, H] = cellSize(style, i); p.cell(i, W, H, fn); });
  return c;
}

function canvasTexture(canvas, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.premultiplyAlpha = false;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// --- muurfoto's (gedeeld door alle stijlen) -------------------------------------------------------------------

const BRICK_GREY = 0xa0, PLASTER_GREY = 0xd4; // zelfde basis als materials.js (BRICK_BASE / PLASTER_COLOR)
const photoTex = new Map();
/** Neutrale (grijze) foto als herhalende textuur; kleur komt per pand uit de vertexkleur. Procedureel tot de foto er is. */
function wallPhoto(key, grey) {
  if (photoTex.has(key)) return photoTex.get(key);
  const photo = TEXTURES[key];
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const base = `rgb(${grey},${grey},${grey})`;
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  if (key !== 'plaster') { // procedurele voegen tot de foto geladen is
    const rows = Math.round(photo.size / 0.065);
    g.fillStyle = `rgba(255,255,255,0.18)`;
    for (let r = 0; r < rows; r++) g.fillRect(0, (r * 512) / rows, 512, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  loadPhoto(photo.id).then((img) => { if (img) { tilePhoto(g, neutralPhoto(img, grey), 512, 512, 1, 1); tex.needsUpdate = true; } });
  const out = { tex, size: photo.size };
  photoTex.set(key, out);
  return out;
}

const normalTex = new Map();
/** ?slijt=1: 1 zodra de steen-ids in de normal map staan (anders geen tint per steen). */
const SL_IDS = { brickRed: { value: 0 }, brickBrown: { value: 0 } };
/**
 * Normal map (Poly Haven nor_gl, public/textures/<id>_nor_gl.jpg, zelfde uv als de foto); vlak (128,128,255) tot hij
 * geladen is of als het bestand ontbreekt.
 */
function wallNormal(key) {
  if (normalTex.has(key)) return normalTex.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 512; // zelfde maat als de normal map: three alloceert de textuur één keer (texStorage)
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  const nor = loadPhoto(`${TEXTURES[key].id}_nor_gl`);
  nor.then((img) => { if (img && img.naturalWidth === 512 && img.naturalHeight === 512) { tex.image = img; tex.needsUpdate = true; } });
  // ?slijt=1: per steen een getal in het blauwe kanaal (fsWall leest alleen .xy), lib/slijt.js brickIdChannel
  if (SLIJT && key !== 'plaster') Promise.all([nor, loadPhoto(TEXTURES[key].id)]).then(([n, ph]) => {
    if (!n || !ph || n.naturalWidth !== 512 || n.naturalHeight !== 512 || ph.naturalWidth !== 512 || ph.naturalHeight !== 512) return;
    const read = (img) => { const cc = document.createElement('canvas'); cc.width = cc.height = 512; const gg = cc.getContext('2d', { willReadFrequently: true }); gg.drawImage(img, 0, 0); return [cc, gg, gg.getImageData(0, 0, 512, 512)]; };
    const [, , pd] = read(ph);
    const [nc, ng, nd] = read(n);
    const ids = brickIdChannel(pd.data, 512, 512);
    for (let i = 0; i < ids.length; i++) nd.data[i * 4 + 2] = ids[i];
    ng.putImageData(nd, 0, 0);
    tex.image = nc; tex.needsUpdate = true;
    SL_IDS[key].value = 1;
  });
  normalTex.set(key, tex);
  return tex;
}

// --- materiaal --------------------------------------------------------------------------------------------------

const VERT_DECL = `
attribute vec2 aWall;
attribute vec4 aLay;
attribute vec4 aMod;
attribute vec2 aBays;
attribute vec4 aFrame;
attribute float aOpen;
varying float vOpen;
varying float vMat;
varying float vWMask;
varying vec3 vWPos;
varying vec3 vWN;
varying vec4 vFrame;
varying vec2 vWall;
varying vec4 vLay;
varying vec4 vMod;
varying vec2 vBays;
#ifdef FG_STIJL
attribute vec4 aStijl;
varying vec4 vStijl;
#endif`;

// aOpen: bits 0–9 openingstijden, 10–12 muurmateriaal, 13–14 raammasker (lib/facadeShader.js encodeOpen)
const VERT_MAIN = `
vWall = aWall; vLay = aLay; vMod = aMod; vBays = aBays; vFrame = vec4(pow(aFrame.rgb, vec3(2.2)), aFrame.a);
vOpen = mod(aOpen, 1024.0);
float fgHi = floor(aOpen / 1024.0);
vMat = mod(fgHi, 8.0); vWMask = floor(fgHi / 8.0);
vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vWN = mat3(modelMatrix) * normal;
#ifdef FG_STIJL
vStijl = vec4(pow(aStijl.rgb, vec3(2.2)), aStijl.a);
#endif`;

const FRAG_DECL = `
uniform sampler2D uAtlas;
uniform sampler2D uGlow;
uniform sampler2D uBrick;
uniform sampler2D uPlaster;
uniform sampler2D uBrickN;
uniform sampler2D uPlasterN;
uniform vec2 uWinCells[${COLS * ROWS}];
uniform vec4 uWins[${MAX_WINDOWS}];
uniform vec2 uPhotoSize;
uniform float uCornH;
uniform float uAtticH;
uniform float uHour;
uniform float uVariant;
uniform float uFloorH;
uniform float uSlIds;
uniform sampler2D uShopOpen;
varying float vOpen;
varying float vMat;
varying float vWMask;
varying vec3 vWPos;
varying vec3 vWN;
varying vec2 vWall;
varying vec4 vLay;
varying vec4 vMod;
varying vec2 vBays;
varying vec4 vFrame;
#ifdef FG_STIJL
varying vec4 vStijl;
#endif
// integer-hash: invoer exact (afgerond), anders geeft de sin-hash ruis per pixel
float fgHash(vec3 p) { p = floor(p + 0.5); p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }`;

/**
 * Celkeuze per fragment. Zones: begane grond (y < gH) → G-cel (deurcel op de deur-as), lijst (goot − lijsthoogte … goot),
 * verdiepingen ertussen (bel-etage/erker als variant), zolderraam midden in de geveltop. Derivaten vóór de takken
 * (textureGrad), zodat de mip-keuze aan celranden klopt.
 * FG_RAMEN: muurmateriaal uit fsWall (normal map → fgNT), per cel de raamtabel (uWinCells/uWins): in een venster
 * schuift de atlas met de kijkhoek (negge, REVEAL_DEPTH), glas (atlas-alfa GLASS_ALPHA) wordt kamer/etalage +
 * reflectie, ver weg banden glas.
 */
const FRAG_COLOR = `
vec2 wm = vWall;
float flags = floor(vMod.z + 0.5);
// steenschaal uit de fotometing (bits 2–3): 0 normaal, 1 fijn, 2 grof
float scCode = mod(floor(flags / 4.0), 4.0);
float brickScale = scCode > 1.5 ? 1.3 : scCode > 0.5 ? 0.8 : 1.0;
vec2 bUv = wm / (uPhotoSize.x * brickScale);
vec3 brick = texture2D(uBrick, bUv).rgb;
vec3 plaster = texture2D(uPlaster, wm / uPhotoSize.y).rgb;
float isPlaster = mod(flags, 2.0);
float isLoad = mod(floor(flags / 2.0), 2.0);
#ifdef FG_RAMEN
vec3 fgNw = vec3(vWN.x, 0.0, vWN.z);
fgNw = dot(fgNw, fgNw) > 1e-6 ? normalize(fgNw) : vec3(0.0, 0.0, 1.0);
vec3 fgT = vec3(fgNw.z, 0.0, -fgNw.x); // langs de muur, zelfde richting als aWall.x (wallPlanes: dx = nz, dz = -nx)
vec3 fgV = normalize(cameraPosition - vWPos);
float fgFacing = clamp(dot(fgV, fgNw), 0.08, 1.0);
vec2 fgSight = clamp(vec2(dot(fgV, fgT), fgV.y) / fgFacing, -4.0, 4.0); // laterale verschuiving per meter diepte
float fgPx = max(length(dFdx(wm)), length(dFdy(wm))); // meters per pixel
float fgNearW = fsNear(fgPx), fgFarW = fsFar(fgPx);
float fgFine = 1.0 - smoothstep(0.015, 0.08, fgPx);
#ifdef FG_SLIJT
float fgSlNear = 1.0 - smoothstep(0.05, 0.25, fgPx); // dorpelstrepen tot ~5 px per 1 m-ish
#else
float fgSlNear = fgFine;
#endif
vec3 fgNT = vec3(0.0, 0.0, 1.0);
vec3 fgBN = texture2D(uBrickN, bUv).xyz;
vec3 wallCol = fsWall(floor(vMat + 0.5), wm, vMod.w, fgFine, brick, fgBN * 2.0 - 1.0, plaster, texture2D(uPlasterN, wm / uPhotoSize.y).xyz * 2.0 - 1.0, fgNT);
#ifdef FG_METSEL
{ // metselwerk/natuursteen naar leuven.site (lib/metselwerk.js): natuursteen verweert (vlekken, voet, spikkels), de rest krijgt korrel
  vec2 mwFw = fwidth(wm);
  float mwD = mwDetail(mwFw), mwG = mwGrain(wm, mwFw), mwMat = floor(vMat + 0.5);
  if (mwMat > 1.5 && mwMat < 2.5) wallCol = mwWeather(wallCol, wm, wm.y, ${AGE.gevel}, mwD);
  else if (mwMat < 5.5) wallCol *= mwG;
}
#endif
#ifdef FG_SLIJT
// slijtage (lib/slijt.js, naar Volta): baksteen elke steen een eigen tint (id in het blauwe kanaal van de normal map), voegen grijzer
if (floor(vMat + 0.5) < 0.5 && uSlIds > 0.5) {
  float slB = fgBN.z;
  float slW = smoothstep(${((BRICK_B_MIN - 30) / 255).toFixed(3)}, ${((BRICK_B_MIN + 8) / 255).toFixed(3)}, slB) * fgFine;
  float slM = (1.0 - smoothstep(0.06, ${((BRICK_B_MIN - 20) / 255).toFixed(3)}, slB)) * fgFine;
  wallCol = slBrick(wallCol, clamp((slB - ${(BRICK_B_MIN / 255).toFixed(4)}) / ${(1 - BRICK_B_MIN / 255).toFixed(4)}, 0.0, 1.0), slW, slM);
}
#endif
#else
vec3 wallCol = mix(brick, plaster, isPlaster);
#endif
#if defined( USE_COLOR )
wallCol *= vColor.rgb;
#endif
float gType = mod(floor(vMod.x + 0.5), 8.0);
float shopKind = floor(floor(vMod.x + 0.5) / 8.0); // interieurtype (lib/shopInterior.js), 0 = mix
float shopSeed = vMod.w / 255.0;
float nBays = vBays.x;
float bayW = max(vLay.w, 0.01);
float bu = wm.x / bayW - vBays.y;
float bay = clamp(floor(bu), 0.0, max(nBays - 1.0, 0.0));
float y = wm.y;
float gH = vLay.x, fH = max(vLay.y, 0.5), eave = vLay.z;
vec2 dX = vec2(dFdx(bu), dFdx(y)), dY = vec2(dFdy(bu), dFdy(y));
float cell = -1.0; vec2 cont = vec2(0.0); float sy = 1.0; float fl = 0.0;
float doorAxis = abs(bay - vMod.y) < 0.5 ? 1.0 : 0.0;
float cornBot = eave - uCornH;
if (gType < 6.5 && nBays > 0.5) {
  if (y < gH) {
    sy = 1.0 / max(gH, 0.5);
    cont = vec2(bu, y * sy);
    cell = gType < 5.5 ? 6.0 + gType * 2.0 + doorAxis : 0.0;
  } else if (y >= cornBot && y <= eave + 0.03) {
    sy = 1.0 / uCornH;
    cont = vec2(bu, (y - cornBot) * sy);
    cell = 4.0;
  } else if (y < cornBot) {
    // hogere verdieping dan de cel: raam op nominale hoogte, gecentreerd (extra muur erboven en eronder)
    float f = (y - gH) / fH;
    fl = floor(f) + 1.0;
    float cellH = min(fH, uFloorH);
    float ly = ((y - gH) - floor(f) * fH - max(fH - uFloorH, 0.0) * 0.5) / cellH;
    sy = 1.0 / cellH;
    cont = vec2(bu, clamp(ly, 0.0, 0.999));
    if (ly < 0.0 || ly >= 1.0) cell = -1.0;
    else if (isLoad > 0.5) cell = doorAxis > 0.5 ? 2.0 : 3.0;
    else if (uVariant > 0.5 && uVariant < 1.5 && fl < 1.5) cell = 1.0;
    else if (uVariant > 1.5 && doorAxis > 0.5 && fl < 2.5 && nBays > 2.5) cell = 1.0;
    else cell = 0.0;
  } else if (y < eave + uAtticH) {
    float ax = wm.x / bayW - nBays * 0.5 + 0.5;
    if (ax >= 0.0 && ax < 1.0) { sy = 1.0 / uAtticH; cont = vec2(ax, (y - eave) * sy); cell = 5.0; }
  }
}
#ifdef FG_STIJL
// gevelstijlen (?stijl=1, lib/gevelStijl.js): speklagen (1), borstweringpanelen (2), gemetselde banden (3); dezelfde maten
// als de dress (lib/stijlDress.js spekBands/PANEEL), zodat het reliëf dichtbij precies op deze banden valt.
// Alleen panden met een band rekenen (tak per pand, coherent); afgeleiden uit dX/dY van vóór de takken.
float stCode = floor(vStijl.a * 255.0 + 0.5);
if (stCode > 0.5 && stCode < 3.5 && gType < 6.5 && nBays > 0.5 && vWMask < 1.5 && y >= gH && y < cornBot) {
  #define ST_BAND(a, b, v, w) (smoothstep((a) - (w), (a) + (w), (v)) * (1.0 - smoothstep((b) - (w), (b) + (w), (v))))
  float stYa = max(abs(dX.y) + abs(dY.y), 0.002); // m per pixel in y
  float stBand = 0.0;
  if (stCode > 2.5) {
    // gemetselde banden (Amsterdamse School): elke 0,6 m een donkere laag van 0,18 m, vervaagt ver weg (geen moiré)
    wallCol *= 1.0 - 0.16 * ST_BAND(0.0, 0.18, fract(y / 0.6) * 0.6, stYa) * (1.0 - smoothstep(0.04, 0.12, stYa));
  } else {
    float stF = (y - gH) / fH;
    float stCellH = min(fH, uFloorH);
    float stLy = ((y - gH) - floor(stF) * fH - max(fH - uFloorH, 0.0) * 0.5) / stCellH;
    float stYm = stLy * uFloorH; // celmeters
    float stAa = stYa * uFloorH / stCellH;
    if (stLy >= 0.0 && stLy < 1.0) {
      if (stCode < 1.5) {
        float stH = 2.3 * (uVariant > 0.5 && uVariant < 1.5 && stF < 1.0 ? 1.08 : 1.0);
        stBand = max(ST_BAND(${spekBands()[0][0].toFixed(3)}, ${spekBands()[0][1].toFixed(3)}, stYm, stAa), ST_BAND(0.65 + stH - 0.58, 0.65 + stH - 0.45, stYm, stAa));
      } else {
        float stX = ${(PANEEL.x / 3.0).toFixed(4)}, stAx = max(abs(dX.x) + abs(dY.x), 0.001);
        stBand = ST_BAND(${PANEEL.y0.toFixed(3)}, ${PANEEL.y1.toFixed(3)}, stYm, stAa) * ST_BAND(stX, 1.0 - stX, fract(bu), stAx);
      }
    }
  }
  if (stBand > 0.0) {
    wallCol = mix(wallCol, vStijl.rgb * (0.85 + 0.3 * plaster.g / 0.66) * 0.87, stBand);
#ifdef FG_RAMEN
    fgNT = normalize(mix(fgNT, vec3(0.0, 0.0, 1.0), stBand));
#endif
  }
}
#endif
#ifdef FG_RAMEN
// masker van de 3D-gevels (gevel3d): 1 = geen shaderramen boven de begane grond, 2 = nergens op deze gevel
if (vWMask > 1.5 || (vWMask > 0.5 && cell < 5.5)) cell = -1.0;
// gevel3d (GEVEL3D_FLAG in aMod.z): 3D-kozijnen en -lijsten boven de pui binnen GEVEL3D_FAR; daar geen shaderramen
// (muurmateriaal blijft). Iets binnen de grens (−10 m): liever even dubbel (3D-glas ligt 2 cm vóór de muur) dan een gat.
// Binnen die 3D-kozijnen blijft wel shaderglas met kamer staan (geen atlaskozijn, geen negge): ontbreekt of mist het
// 3D-glas, dan is het raam nooit hol; staat het er wel, dan dekt het (2 cm voor de muur) dit glas af.
float fgG3 = mod(floor(flags / ${GEVEL3D_FLAG}.0), 2.0) > 0.5 && cell >= 0.0 && cell < 5.5 && length(vWPos.xz - cameraPosition.xz) < ${GEVEL3D_FAR - 10}.0 ? 1.0 : 0.0;
// schaduw/vuil onder de kroonlijst
if (gType < 6.5 && nBays > 0.5 && vWMask < 1.5) wallCol *= 1.0 - 0.13 * smoothstep(cornBot - 0.7, cornBot, y) * step(y, cornBot);
#endif
#ifdef FG_SLIJT
// strepen, roet onder de kroonlijst (in strepen naar beneden), opspatvuil aan de voet; hout/glas-materialen niet
if (floor(vMat + 0.5) != 3.0) wallCol = slWall(wallCol, wm, y, gType < 6.5 && nBays > 0.5 && vWMask < 1.5 && y < cornBot ? cornBot - y : -1.0);
#endif
float wh = fgHash(vec3(bay, fl, vMod.w));
vec4 det = vec4(0.0);
vec2 glowRG = vec2(0.0);
#ifdef FG_RAMEN
float fgGlass = 0.0, fgReveal = 0.0, fgRevealShade = 1.0, fgRoomLit = 1.0;
vec3 fgGlassCol = vec3(0.0), fgGlassEmit = vec3(0.0);
// daglicht binnen: het interieur wordt niet door de zon op de gevel belicht, maar komt als eigen licht (emissive) mee
float fgDay = max(0.04, smoothstep(5.5, 8.0, uHour) * (1.0 - smoothstep(18.0, 21.0, uHour)));
#endif
if (cell >= 0.0) {
  vec2 lc = clamp(fract(cont), 0.003, 0.997);
#ifdef FG_RAMEN
  vec2 cellM = vec2(bayW, 1.0 / sy);
  vec2 wc = uWinCells[int(cell + 0.5)];
  float wk = -1.0; vec4 wr = vec4(0.0);
  for (int k = 0; k < 8; k++) {
    if (float(k) >= wc.y) break;
    vec4 r = uWins[int(wc.x + 0.5) + k];
    float kind = floor(r.x / 10.0);
    vec2 c = vec2(r.x - kind * 10.0, r.y);
    if (abs(lc.x - c.x) < r.z && abs(lc.y - c.y) < r.w) { wk = kind; wr = vec4(c, r.zw); break; }
  }
  vec2 lcS = lc, paneM = vec2(0.0), halfM = vec2(1.0);
  if (wk >= 0.0) {
    paneM = (lc - wr.xy) * cellM; halfM = wr.zw * cellM;
    if (wk < 0.5 && fgG3 < 0.5) {
      // negge: kozijn en glas liggen REVEAL_DEPTH achter het muurvlak; schuift met de kijkhoek
      vec2 p1 = paneM - fgSight * ${REVEAL_DEPTH.toFixed(3)} * fgNearW;
      vec2 over = abs(p1) - halfM;
      if (max(over.x, over.y) > 0.0) {
        fgReveal = 1.0;
        fgRevealShade = over.y > over.x ? (p1.y > 0.0 ? 0.45 : 0.92) : 0.70; // latei-onderkant donker, dorpel licht, dagkanten half
      }
      paneM = clamp(p1, -halfM, halfM);
      lcS = wr.xy + paneM / cellM;
    }
  } else if (wc.y > 0.5 && fgSlNear > 0.0) {
    // vuil onder het raam van deze cel: strepen van de dorpel naar beneden (lichte gevels)
    vec4 r0 = uWins[int(wc.x + 0.5)];
    float k0 = floor(r0.x / 10.0);
    vec2 c0 = vec2(r0.x - k0 * 10.0, r0.y);
    float below = ((c0.y - r0.w) - lc.y) * cellM.y;
    if (k0 < 0.5 && below > 0.0 && abs(lc.x - c0.x) < r0.z * 1.05) {
      float streak = exp(-below * 1.4) * (0.35 + 0.65 * fsNoise(vec2(lc.x * cellM.x * 9.0, vMod.w)));
      wallCol *= 1.0 - 0.2 * streak * fgFine * smoothstep(0.12, 0.45, fsLum(wallCol));
    }
#ifdef FG_SLIJT
    // regenstrepen van de dorpel naar beneden (Volta: vuil loopt bij de hoeken van de vensterbank uit): langer, ook op donkere steen
    if (k0 < 0.5 && below > 0.0 && uSlOn > 0.5) {
      float ex = abs(lc.x - c0.x) * cellM.x, hw0 = r0.z * cellM.x;
      float run = slNoise(vec2(wm.x * 5.0, below * 0.35 + vMod.w)) * (1.0 - smoothstep(hw0 - 0.05, hw0 + 0.12, ex));
      float corner = 1.0 - smoothstep(0.0, 0.14, abs(ex - hw0 + 0.06));
      wallCol *= 1.0 - ${SL.dorpel.toFixed(3)} * exp(-below * 0.75) * clamp(run * 0.8 + corner * 0.6, 0.0, 1.0) * fgSlNear;
    }
#endif
  }
  lc = lcS;
#endif
  float col = mod(cell, ${COLS}.0), row = floor(cell / ${COLS}.0);
  vec2 auv = vec2((col + lc.x) / ${COLS}.0, 1.0 - (row + 1.0 - lc.y) / ${ROWS}.0);
  vec2 gx = vec2(dX.x / ${COLS}.0, dX.y * sy / ${ROWS}.0), gy = vec2(dY.x / ${COLS}.0, dY.y * sy / ${ROWS}.0);
  det = textureGrad(uAtlas, auv, gx, gy);
  glowRG = textureGrad(uGlow, auv, gx, gy).rg;
#ifdef FG_RAMEN
  // glas en reflectie: dezelfde reflectie dichtbij (kamer) en ver (banden), zodat er niets verspringt
  vec3 fgR = reflect(-fgV, fgNw);
  float fgFres = 0.08 + 0.40 * pow(1.0 - fgFacing, 3.5);
  // spiegeling: laag = gevels aan de overkant (donker, met wat ruis langs de straat), hoog = lucht
  vec3 fgOpp = vec3(0.075, 0.068, 0.062) * (0.75 + 0.5 * fsNoise(vec2(dot(fgR, fgT) * 6.0 + wm.x * 0.15, fgR.y * 9.0)));
  vec3 fgRefl = mix(fgOpp, vec3(0.17, 0.22, 0.28), smoothstep(0.12, 0.6, fgR.y + paneM.y * 0.06));
  if (wk >= 0.0) {
    fgGlass = clamp(1.0 - abs(det.a - ${(GLASS_ALPHA / 255).toFixed(4)}) / 0.035, 0.0, 1.0);
    if (fgG3 > 0.5) { // 3D-kozijn: hele raamvorm uit de atlas (kozijn + glas, ook de boog) wordt glas
      fgGlass = step(0.5, det.a);
      glowRG = wk > 0.5 && wk < 1.5 ? vec2(0.0, fgGlass) : vec2(fgGlass, 0.0);
    }
    if (fgGlass > 0.0) {
      float id = fract(wh * 13.17 + wr.x * 7.71 + wr.y * 3.37);
      bool shop = wk > 0.5 && wk < 1.5;
      vec3 inside = shop ? vec3(0.14, 0.13, 0.12) : vec3(0.075, 0.072, 0.066);
      float lit = 1.0;
      if (fgNearW > 0.001) {
        vec3 room = shop ? fsShop(paneM, halfM, fgSight, id, shopKind, shopSeed, lit)
          : wk > 1.5 ? vec3(0.06, 0.052, 0.045) * (0.8 + 0.4 * smoothstep(-halfM.y, halfM.y, paneM.y - fgSight.y * 1.5)) // deur/bovenlicht: donkere gang
          : fsRoom(paneM, halfM, fgSight, id, lit);
        inside = mix(inside, room, fgNearW);
        lit = mix(1.0, clamp(lit, 0.25, 2.2), fgNearW);
      }
      float head = 1.0 - 0.4 * smoothstep(halfM.y - 0.14, halfM.y - 0.01, paneM.y) * fgNearW * (shop ? 0.4 : 1.0); // schaduw onder de latei
      float fr = shop ? max(fgFres, 0.2) : fgFres;
      fgGlassCol = fgRefl * (0.85 + 0.3 * id) * fr * head; // albedo: alleen de spiegeling (belicht als gevel)
      fgGlassEmit = inside * (1.0 - fr) * head * fgDay * (shop ? 0.75 : 0.6);
      fgRoomLit = mix(1.0, lit, fgGlass);
    }
    if (fgReveal > 0.5) { det = vec4(0.0); glowRG = vec2(0.0); fgGlass = 0.0; }
    fgGlassEmit *= fgGlass;
  }
  if (fgG3 > 0.5) { det = vec4(0.0); if (wk < 0.0) glowRG = vec2(0.0); } // lijsten, dorpels, ankers: die tekent gevel3d
  // ver weg: per verdieping een band glas (gemiddelde raambedekking van de cel), geen losse ramen meer (geen moiré)
  if (fgFarW > 0.0 && wc.y > 0.5) {
    vec4 r0 = uWins[int(wc.x + 0.5)];
    float k0 = floor(r0.x / 10.0);
    float cy0 = r0.y;
    float aaY = max((abs(dX.y) + abs(dY.y)) * sy * 0.75, 0.002); // derivaten van vóór de takken
    float inBand = 1.0 - smoothstep(r0.w - aaY, r0.w + aaY, abs(fract(cont.y) - cy0));
    float cover = min(1.0, 2.0 * r0.z) * 0.92;
    vec3 farIn = k0 > 0.5 && k0 < 1.5 ? vec3(0.14, 0.13, 0.12) : vec3(0.075, 0.072, 0.066);
    vec3 fAvg = vFrame.a > 0.5 ? vFrame.rgb : vec3(0.70, 0.67, 0.60);
    vec4 band = vec4(mix(fAvg, mix(farIn, fgRefl, fgFres), 0.8), inBand * cover);
    det = mix(det, band, fgFarW);
    fgGlass *= 1.0 - fgFarW;
    fgGlassEmit *= 1.0 - fgFarW;
    fgReveal *= step(fgFarW, 0.5);
  }
#endif
}
// gemeten kozijnkleur: lichte, kleurloze atlaspixels (kozijnen, roedes, lijsten) krijgen de kozijnkleur met hun eigen helderheid
if (vFrame.a > 0.5) {
  float mnD = min(det.r, min(det.g, det.b)), mxD = max(det.r, max(det.g, det.b));
  float isFrame = step(0.55, mnD) * step(mxD - mnD, 0.3) * step(0.9, det.a);
  det.rgb = mix(det.rgb, vFrame.rgb * (mxD / 0.85), isFrame);
}
#ifndef FG_RAMEN
det.rgb *= 1.0 + (wh - 0.5) * 0.35 * clamp(glowRG.r + glowRG.g, 0.0, 1.0); // ruiten verschillen per raam
#endif
diffuseColor.rgb = mix(wallCol, det.rgb, det.a);
#ifdef FG_RAMEN
diffuseColor.rgb = mix(diffuseColor.rgb, fgGlassCol, fgGlass);
if (fgReveal > 0.5) diffuseColor.rgb = wallCol * fgRevealShade;
fgNT = normalize(mix(fgNT, vec3(0.0, 0.0, 1.0), clamp(max(det.a, fgReveal), 0.0, 1.0))); // kozijnen, glas en dagkant zonder steenreliëf
#endif
// schuurdeur (blinde farm-wand met vMod.y = 1): midden vLay.w, breedte vBays.x, hoogte vBays.y; dubbele deur met planken, schoor en lijst
if (gType > 6.5 && vMod.y > 0.5) {
  float dw = vBays.x, dh = vBays.y;
  float ex = dw * 0.5 - abs(wm.x - vLay.w), ey = dh - y;
  if (ex > 0.0 && ey > 0.0) {
    float rib = mod(floor(flags / 16.0), 2.0); // 1 = rolpoort van een loods (horizontale ribben)
    vec3 dcol = vFrame.rgb;
    float planks = rib > 0.5 ? 0.82 + 0.18 * step(0.5, fract(y * 5.0)) : 0.86 + 0.14 * step(0.5, fract(wm.x * 3.2));
    float seam = 1.0 - 0.55 * step(abs(wm.x - vLay.w), 0.03);
    float brace = rib > 0.5 ? 0.0 : step(abs(y - dh * 0.5), 0.07) + step(abs(y - dh * 0.14), 0.07);
    vec3 dcl = dcol * planks * seam * (1.0 + 0.45 * brace);
    float fr = rib > 0.5 ? 0.0 : step(min(ex, ey), 0.14);
    diffuseColor.rgb = mix(dcl, vec3(0.55, 0.53, 0.47), fr);
  }
}
// raamverlichting per pand/raam in de tijd (gedeelde windowGate uit materials.js): aan 19:15–20:15, na 0:30 gaan veel ramen uit
float wGate = windowGate(uHour, vMod.w / 255.0, wh, fgHash(vec3(bay + 13.0, fl, vMod.w + 3.0)), fgHash(vec3(bay + 29.0, fl, vMod.w + 5.0)));
// etalage: pand met openingstijden (vOpen = index in uShopOpen) brandt als hij open is en heeft anders alleen een zwak nachtlampje; zonder tijden de raamklok
// dicht: kleding/schoenen/sieraden laten de etalage nog wat branden, super/elektro alleen noodverlichting, leeg = donker
float shopKindR = fsShopKind(shopKind, shopSeed);
float shopClosed = shopKindR < 1.5 || (shopKindR > 3.5 && shopKindR < 4.5) ? ${CLOSED_GLOW_ETALAGE.toFixed(2)} : ${CLOSED_GLOW.toFixed(2)};
float shopLit = vOpen > 0.5 ? mix(shopClosed, ${OPEN_GLOW.toFixed(2)}, texture2D(uShopOpen, vec2((vOpen + 0.5) / ${SHOP_SLOTS}.0, 0.5)).r) : wGate;
if (shopKindR > 7.5) shopLit = 0.0;
// woonramen elk een eigen lichtkleur (windowTint), winkelpuien blijven warm
vec3 fgGlow = glowRG.r * step(fgHash(vec3(bay + 7.0, fl, vMod.w)), 0.3) * windowTint(fgHash(vec3(bay + 41.0, fl, vMod.w + 9.0))) * wGate + glowRG.g * 0.7 * shopLit * fsShopTint(shopKind, shopSeed); // lichtkleur per soort zaak
#ifdef FG_RAMEN
fgGlow *= fgRoomLit; // de kamer/etalage achter het glas tekent mee in het nachtlicht (gordijnen lichter, diepte donkerder)
#endif
`;

/** Normaal uit fsWall (muurvlak-ruimte) naar view space; na normal_fragment_maps (Lambert kent geen eigen tangent). */
const FRAG_NORMAL = `#include <normal_fragment_maps>
#ifdef FG_RAMEN
{
  vec3 fgTV = normalize((viewMatrix * vec4(fgT, 0.0)).xyz);
  vec3 fgBV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  normal = normalize(normal * fgNT.z + fgTV * fgNT.x + fgBV * fgNT.y);
}
#endif`;

let mats = null;
/** Raamtabellen per stijl (uit de kleuratlas), ook voor tests/debug: window.__ramen. */
export const windowTables = new Map();
/** Lazy (canvas): één materiaal per stijl, volgorde = STYLES. */
export function getFacadeMaterials() {
  if (mats) return mats;
  const brick = { brickRed: wallPhoto('brickRed', BRICK_GREY), brickBrown: wallPhoto('brickBrown', BRICK_GREY) };
  const plaster = wallPhoto('plaster', PLASTER_GREY);
  const normals = RAMEN ? { brickRed: wallNormal('brickRed'), brickBrown: wallNormal('brickBrown'), plaster: wallNormal('plaster') } : null;
  mats = STYLES.map((style) => {
    const records = [];
    const atlas = canvasTexture(drawAtlas(style, 'color', records));
    const glow = canvasTexture(drawAtlas(style, 'glow'), false);
    const table = packWindowTable(records, COLS * ROWS);
    windowTables.set(style, table);
    const b = brick[SPEC[style].photo];
    const cellsV = Array.from({ length: COLS * ROWS }, (_, i) => new THREE.Vector2(table.cells[i * 2], table.cells[i * 2 + 1]));
    const winsV = Array.from({ length: MAX_WINDOWS }, (_, i) => new THREE.Vector4(...table.wins.subarray(i * 4, i * 4 + 4)));
    const uniforms = {
      uAtlas: { value: atlas }, uGlow: { value: glow }, uBrick: { value: b.tex }, uPlaster: { value: plaster.tex },
      uBrickN: { value: normals?.[SPEC[style].photo] ?? null }, uPlasterN: { value: normals?.plaster ?? null },
      uWinCells: { value: cellsV }, uWins: { value: winsV },
      uPhotoSize: { value: new THREE.Vector2(b.size, plaster.size) }, uCornH: { value: CORNICE_HEIGHT[style] },
      uAtticH: { value: ATTIC_H }, uHour: WINDOW_UNIFORMS.uHour, ...SHOP_UNIFORMS, uVariant: { value: SPEC[style].variant }, uFloorH: { value: floorHeight(style) }, uSlIds: SL_IDS[SPEC[style].photo] ?? { value: 0 }, uSlOn: SL_ON,
    };
    const m = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, emissive: '#ffd890', emissiveIntensity: 0 });
    m.name = `gevel-${style}`;
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>${VERT_DECL}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>${VERT_MAIN}`);
      if (STIJL_SHADER) shader.vertexShader = '#define FG_STIJL\n' + shader.vertexShader;
      shader.fragmentShader = (STIJL_SHADER ? '#define FG_STIJL\n' : '') + (RAMEN ? '#define FG_RAMEN\n' : '') + (RAMEN && METSEL ? '#define FG_METSEL\n' : '') + (RAMEN && SLIJT ? '#define FG_SLIJT\n' : '') + shader.fragmentShader
        .replace('#include <common>', `#include <common>${WINDOW_GATE_GLSL}${WINDOW_TINT_GLSL}${FRAG_DECL}${RAMEN ? FACADE_SHADER_GLSL : SHOP_KIND_GLSL}${RAMEN && METSEL ? METSELWERK_GLSL : ''}${RAMEN && SLIJT ? SLIJT_GLSL : ''}`)
        .replace('#include <color_fragment>', FRAG_COLOR)
        .replace('#include <normal_fragment_maps>', FRAG_NORMAL)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance *= fgGlow;${RAMEN ? '\ntotalEmissiveRadiance += fgGlassEmit;' : ''}`);
      if (RAMEN) { // regen: druppelsporen op het glas (src/windowRain.js, leuven.site)
        paneRainUniforms(shader.uniforms);
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>${PANE_RAIN_PARS}`)
          .replace('#include <opaque_fragment>', `if (fgGlass > 0.5) ${paneRainChunk('vWall')}\n#include <opaque_fragment>`);
      }
    };
    m.customProgramCacheKey = () => `gevelgenerator-v11-${RAMEN ? 'ramen' : 'oud'}${METSEL ? '-metsel' : ''}${SLIJT ? '-slijt' : ''}${STIJL_SHADER ? '-stijl' : ''}`;
    registerLitMaterial(m);
    return m;
  });
  return mats;
}

// --- geometrie-attributen ---------------------------------------------------------------------------------------

/** Stijl (index in STYLES) en beganegrondtype (0–5) van een pand uit `fc`; zonder fc (landmark) stijl uit bouwjaar. */
export function facadeClassOf(bld) {
  const d = decodeFc(bld.fc);
  if (d) return { style: d.facade_style, g: Number(d.ground_floor_type.slice(1)) - 1, load: d.building_type === 'B04', generated: true };
  return { style: styleFromYear(bld.bouwjaar, bld.id), g: -1, load: false, generated: false };
}
export const styleIndexOf = (bld) => STYLES.indexOf(facadeClassOf(bld).style);

/**
 * Attributen voor de muren van `entries` ({range, bld}), in de volgorde van de slices in `geo` (non-indexed, meters).
 * Per muurvlak: straatgevel → beganegrondmodule (G01–G06), andere buitenmuur → ramen tot de grond, muur tegen een
 * buurpand of `inner` → blind. Vertexkleur = wallTint (al gezet door de aanroeper).
 */
export function addFacadeAttributes(geo, entries, { streets = null, footprints = null, inner = false } = {}) {
  const pos = geo.attributes.position.array;
  const nv = pos.length / 3;
  const aStijl = STIJL ? new Uint8Array(nv * 4) : null;
  const aOpen = new Uint16Array(nv), aWall = new Float32Array(nv * 2), aLay = new Float32Array(nv * 4), aMod = new Uint8Array(nv * 4), aBays = new Float32Array(nv * 2), aFrame = new Uint8Array(nv * 4);
  let off = 0; // in floats
  for (const { range: [, count], bld } of entries) {
    const cls = facadeClassOf(bld);
    const t = pos.subarray(off, off + count);
    const { tri, planes } = wallPlanes(t);
    const plaster = facadeOf(bld).material === 'plaster' ? 1 : 0;
    const seed = Math.floor(hash01(bld.id, 'zaad') * 255);
    const open = Math.min(SHOP_SLOTS - 1, Number(bld.oh) || 0); // openingstijden-index (shopHours.js); 0 = geen
    // gemeten stijl (facade-styles.json): aswijdte, verdiepingshoogte, winkelpui, kozijnkleur, steenschaal
    const ph = photoLayout(bld.ps);
    const sl = specLayout(bld.sr); // straatreferentie: vaste raamassen/verdiepingen op de straatgevel
    const onFront = (pl) => !bld.srEdge || planeOnEdge(pl.mid, [pl.nx, pl.nz], bld.srEdge); // straatgevel uit de spec (straatref.js)
    const g = cls.g >= 0 ? groundWithPhoto(cls.g, cls.style, ph.shop) : cls.g;
    const farm = farmLookOf(bld);
    const fHex = frameHex(bld.ps) ?? farm?.frame ?? null;
    const frame = fHex ? [parseInt(fHex.slice(1, 3), 16), parseInt(fHex.slice(3, 5), 16), parseInt(fHex.slice(5, 7), 16), 255] : [0, 0, 0, 0];
    const flags = plaster | (cls.load ? 2 : 0) | (scaleCode(bld.ps) << 2) | (farm?.role === 'loods' ? 16 : 0);
    const mat = wallMaterialCode(facadeOf(bld), bld.ps, bld.material); // muurmateriaal (lib/facadeShader.js)
    const wMask = inner ? 0 : windowMaskOf(bld); // 3D-gevel (gevel3d): geen shaderramen op de straatgevel
    const doors = farm?.doorHex && !inner ? barnDoors(bld.id, farm.role, planes) : null; // schuurdeuren (alleen op gevels, shader tekent ze)
    const gsb = STIJL && !inner ? bld.sr?.gsBand : null; // gevelstijl-band (lib/gevelStijl.js)
    const stRgba = gsb?.kleur ? [parseInt(gsb.kleur.slice(1, 3), 16), parseInt(gsb.kleur.slice(3, 5), 16), parseInt(gsb.kleur.slice(5, 7), 16), gsb.code] : null;
    const doorRgba = farm?.doorHex ? [parseInt(farm.doorHex.slice(1, 3), 16), parseInt(farm.doorHex.slice(3, 5), 16), parseInt(farm.doorHex.slice(5, 7), 16), 255] : null;
    const lays = planes.map((pl, pi) => {
      let gType; // landmark zonder fc (cls.g = −1): geen beganegrondmodule, alleen ramen
      if (inner || farm?.blank) gType = G_BLANK; // schuren en stallen: dichte wand, geen ramen
      else if (footprints && insideOther(footprints, bld, [pl.mid[0] + pl.nx * 0.6, pl.mid[1] + pl.nz * 0.6])) gType = G_BLANK;
      else if (g >= 0 && streets && facesStreet(streets, pl.mid, [pl.nx, pl.nz])) gType = bld.sr?.hoek === 'voor' && !onFront(pl) ? G_SIDE : g;
      else gType = G_SIDE;
      const street = g >= 0 && gType === g && onFront(pl); // spec-assen/-lagen alleen op de straatgevel (hoekpanden: niet de zijgevel)
      const L = { gType, open: encodeOpen(open, mat, wMask && onFront(pl) ? wMask : 0), ...layoutPlane(pl, { style: cls.style, gType: gType < 6 ? gType : 0, id: bld.id, bayW: ph.bayW, floorH: ph.floorH, bays: street ? sl.bays : null, floors: street ? sl.floors : null }) };
      const door = gType === G_BLANK && !inner ? doors?.[pi] : null;
      L.mod = gType >= 0 && gType <= 5 ? packGround(gType, shopInteriorOf(bld, gType)) : gType; // interieur van de etalage (lib/shopInterior.js)
      if (gType === G_BLANK) L.doorBay = 0; // doorBay heeft op blinde vlakken geen betekenis; 1 = er zit een schuurdeur in
      if (door) { L.doorBay = 1; L.bayW = door.c; L.nBays = door.w; L.shift = door.h; L.door = true; }
      if (street && !inner && gevel3dFor(bld)) recordFront(bld, pl, L, cls.style, cls.load); // 3D-gevel (facade3d.js)
      // dress (src/stijlDress.js) op elke straatzijde (hoekpanden ook de zijgevel), niet aan een achtergang/steeg
      if (STIJL && !inner && bld.sr?.gs && g >= 0 && gType === g && gType <= 5 && !achtergang(footprints, bld, pl.mid, [pl.nx, pl.nz])) recordStijlFront(bld, pl, L, cls.style, gType);
      return L;
    });
    const g3Plane = bld.g3d && !bld.g3d.load && !inner ? planes.findIndex((pl) => pl.u0 === bld.g3d.plane.u0 && pl.d === bld.g3d.plane.d) : -1; // shaderramen weg (GEVEL3D_FLAG)
    const ntri = count / 9;
    for (let i = 0; i < ntri; i++) {
      const p = tri[i], pl = planes[p], L = lays[p];
      for (let k = 0; k < 3; k++) {
        const v = off / 3 + i * 3 + k, o = i * 9 + k * 3;
        if (p < 0) { aMod[v * 4] = G_BLANK; aMod[v * 4 + 2] = flags; aOpen[v] = encodeOpen(open, mat, 0); continue; }
        aWall[v * 2] = t[o] * pl.dx + t[o + 2] * pl.dz - pl.u0;
        aWall[v * 2 + 1] = t[o + 1];
        aLay[v * 4] = L.gH; aLay[v * 4 + 1] = L.fH; aLay[v * 4 + 2] = pl.eave; aLay[v * 4 + 3] = L.bayW;
        aMod[v * 4] = L.mod; aMod[v * 4 + 1] = L.doorBay; aMod[v * 4 + 2] = p === g3Plane ? flags | GEVEL3D_FLAG : flags; aMod[v * 4 + 3] = seed; aOpen[v] = L.open;
        aFrame.set(L.door ? doorRgba : frame, v * 4);
        aBays[v * 2] = L.nBays; aBays[v * 2 + 1] = L.shift;
        if (stRgba) aStijl.set(stRgba, v * 4);
      }
    }
    off += count;
  }
  geo.setAttribute('aWall', new THREE.BufferAttribute(aWall, 2));
  geo.setAttribute('aLay', new THREE.BufferAttribute(aLay, 4));
  geo.setAttribute('aMod', new THREE.BufferAttribute(aMod, 4));
  geo.setAttribute('aBays', new THREE.BufferAttribute(aBays, 2));
  geo.setAttribute('aFrame', new THREE.BufferAttribute(aFrame, 4, true));
  geo.setAttribute('aOpen', new THREE.BufferAttribute(aOpen, 1));
  if (aStijl) geo.setAttribute('aStijl', new THREE.BufferAttribute(aStijl, 4, true));
  return geo;
}

export { createFootprintIndex };
