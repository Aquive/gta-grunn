// Huisstijlen en lay-outs van de campagnes (docs/gta-grunn-campagnes-contentplan.md). Elke lay-out geeft HTML voor één
// vlak van W × H px; de tekst past zich aan via `.fit` (build-ads.mjs). Kopregels: `\n` = nieuwe regel, `*woord*` = accentkleur.
import {
  esc, lines, box, fit, svg, grain, rng, bike, cyclist, horse, windBust, windLines, eierbal, spotCone, pedestal, radio, skyline,
  solar, phone, floorplan, privacyBot, aiScreen, seal, confetti, pictogram, groningerLucht, rainLines, tape, tearStrips,
} from './kit.mjs';
import { photoFor, photoLayer } from './photo.mjs';

const accent = (s, c) => esc(s).replace(/\*(.+?)\*/g, `<span style="color:${c}">$1</span>`).replace(/\n/g, '<br>');
const plain = (s) => String(s).replace(/\*/g, '');

// ---------------------------------------------------------------------------------------------------------------
// Logo's: HTML met hoogte h (px), links uitgelijnd; `pos` = CSS-positie van de container.

const logoBox = (pos, h, inner, style = '') => `<div style="position:absolute;${pos};height:${h}px;display:flex;align-items:center;gap:${Math.round(h * 0.22)}px;${style}">${inner}</div>`;

export const LOGOS = {
  ptt: (h, { light = true } = {}) => `<div style="background:#FFD42A;color:#142B4B;font-family:Anton;font-size:${h * 0.86}px;line-height:${h}px;padding:0 ${h * 0.16}px">PTT</div>
<div style="font-family:Archivo;font-weight:800;font-stretch:75%;font-size:${h * 0.3}px;line-height:1.02;color:${light ? '#fff' : '#142B4B'}">PARTIJ TEGEN<br><span style="color:${light ? '#FFD42A' : '#142B4B'}">TEGENWIND</span></div>`,
  kamerkrap: (h, { ink = '#2F4A3A' } = {}) => `<svg width="${h}" height="${h}" viewBox="0 0 40 40"><path d="M6 20 L20 8 L34 20 V34 H6 Z" fill="none" stroke="${ink}" stroke-width="2.4"/><rect x="17" y="24" width="6" height="10" fill="${ink}"/></svg>
<div style="font-family:'Playfair Display';font-weight:600;font-size:${h * 0.62}px;color:${ink};line-height:1">KamerKrap<div style="font-family:Archivo;font-weight:500;font-size:${h * 0.2}px;letter-spacing:0.28em;margin-top:${h * 0.06}px">WONEN IN GRUNN</div></div>`,
  'eierbal-express': (h, { ink = '#FFF3DC' } = {}) => `<svg width="${h * 1.3}" height="${h}" viewBox="0 0 52 40"><g stroke="#F2B705" stroke-width="3" stroke-linecap="round"><line x1="2" y1="14" x2="14" y2="14"/><line x1="0" y1="21" x2="12" y2="21"/><line x1="4" y1="28" x2="14" y2="28"/></g><circle cx="33" cy="20" r="17" fill="#9E1B1B"/><circle cx="33" cy="20" r="10" fill="#F2B705"/></svg>
<div style="font-family:Anton;font-size:${h * 0.42}px;line-height:0.95;color:${ink};letter-spacing:0.02em">EIERBAL<br><span style="color:#F2B705">EXPRESS</span></div>`,
  'fiets-m-drin': (h, { ink = '#fff' } = {}) => `<div style="background:#F26B1D;color:#111;font-family:Archivo;font-weight:900;font-stretch:62%;font-size:${h * 0.5}px;line-height:1;padding:${h * 0.12}px ${h * 0.2}px;border-radius:${h * 0.12}px;text-align:left">FIETS 'M<br>D'R IN</div>
<div style="font-family:Archivo;font-weight:600;font-size:${h * 0.2}px;line-height:1.2;color:${ink}">tweedehands<br>fietsen · Grunn</div>`,
  'ome-loeks': (h, { ink = '#F4EFE2' } = {}) => `<svg width="${h * 0.8}" height="${h}" viewBox="0 0 32 40"><path d="M6 6 C2 22 6 34 16 36 C26 34 30 22 26 6" fill="none" stroke="#C9A24A" stroke-width="4.5" stroke-linecap="round"/><g fill="#1F3B2D"><circle cx="7" cy="16" r="1.2"/><circle cx="25" cy="16" r="1.2"/><circle cx="9" cy="26" r="1.2"/><circle cx="23" cy="26" r="1.2"/></g></svg>
<div style="font-family:'Playfair Display';font-style:italic;font-weight:700;font-size:${h * 0.56}px;line-height:1;color:${ink}">Ome Loeks<div style="font-family:Archivo;font-style:normal;font-weight:600;font-size:${h * 0.19}px;letter-spacing:0.32em;color:#C9A24A;margin-top:${h * 0.08}px">VERZEKERINGEN</div></div>`,
  grunnfit: (h, { ink = '#fff', fit = '#B6FF00' } = {}) => `<div style="font-family:Anton;font-size:${h * 0.9}px;line-height:1;transform:skewX(-10deg);color:${ink}">GRUNN<span style="color:${fit}">FIT</span></div>`,
  'noordelijk-licht': (h, { ink = '#fff' } = {}) => `<svg width="${h}" height="${h}" viewBox="0 0 40 40"><g stroke="#FFC928" stroke-width="2.6" stroke-linecap="round"><line x1="20" y1="4" x2="20" y2="10"/><line x1="6" y1="12" x2="10" y2="16"/><line x1="34" y1="12" x2="30" y2="16"/><line x1="2" y1="26" x2="8" y2="26"/><line x1="38" y1="26" x2="32" y2="26"/></g><path d="M10 30 A10 10 0 0 1 30 30 Z" fill="#FFC928"/><rect x="4" y="31" width="32" height="3" rx="1.5" fill="${ink}"/></svg>
<div style="font-family:'Space Grotesk';font-weight:700;font-size:${h * 0.42}px;line-height:0.95;color:${ink}">noordelijk<br>licht<span style="font-weight:400;font-size:0.6em;margin-left:0.3em">energie</span></div>`,
  'eem-pay': (h, { ink = '#fff' } = {}) => `<div style="width:${h}px;height:${h}px;border-radius:${h * 0.28}px;background:#6EF0C2;color:#1b0b45;font-family:'Space Grotesk';font-weight:700;font-size:${h * 0.7}px;line-height:${h * 0.92}px;text-align:center">e</div>
<div style="font-family:'Space Grotesk';font-weight:700;font-size:${h * 0.62}px;color:${ink};letter-spacing:-0.02em">EemPay</div>`,
  'grunn-fm': (h, { ink = '#fff' } = {}) => `<svg width="${h * 1.25}" height="${h}" viewBox="0 0 50 40"><circle cx="20" cy="20" r="18" fill="#FF6A13"/><text x="20" y="26" font-family="Anton" font-size="15" fill="#fff" text-anchor="middle">050</text><g fill="none" stroke="#FF6A13" stroke-width="2.5" stroke-linecap="round"><path d="M41 12 A12 12 0 0 1 41 28"/><path d="M46 7 A18 18 0 0 1 46 33"/></g></svg>
<div style="font-family:Anton;font-size:${h * 0.66}px;line-height:1;color:${ink};letter-spacing:0.03em">GRUNN FM</div>`,
  gemeente: (h, { ink = '#1A1A1A' } = {}) => `<svg width="${h * 0.84}" height="${h}" viewBox="0 0 34 40"><path d="M2 2 H32 V22 C32 32 24 37 17 39 C10 37 2 32 2 22 Z" fill="#1F4E8C"/><path d="M15 32 V18 H19 V32 Z M15.6 18 V13 H18.4 V18 Z M16.2 13 V9 H17.8 V13 Z M16.8 9 L17 4 L17.2 9 Z M8 32 V24 L11 21 L14 24 V32 Z M20 32 V24 L23 21 L26 24 V32 Z" fill="#fff"/></svg>
<div style="font-family:'Public Sans';font-weight:700;font-size:${h * 0.38}px;line-height:1;color:${ink}">Gemeente<br>Grunn</div>`,
  kei: (h) => `<div style="font-family:Anton;font-size:${h * 0.95}px;line-height:1;color:#FF2E93;text-shadow:${h * 0.06}px ${h * 0.06}px 0 #00E5FF">KEI</div>
<div style="font-family:Archivo;font-weight:900;font-stretch:70%;font-size:${h * 0.32}px;line-height:1;color:#fff">CHAOS<br>WEEK</div>`,
  'eierbal-festival': (h, { ink = '#F6E9D3' } = {}) => `<svg width="${h}" height="${h}" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="none" stroke="#D4A54A" stroke-width="1.5"/><circle cx="20" cy="20" r="15.5" fill="none" stroke="#D4A54A" stroke-width="0.7"/><circle cx="20" cy="18" r="8" fill="#D4A54A"/><rect x="13" y="27" width="14" height="4" fill="#D4A54A"/></svg>
<div style="font-family:'Playfair Display';font-weight:700;font-size:${h * 0.44}px;line-height:1;color:${ink}">Eierbal<br><span style="font-style:italic;color:#D4A54A">Festival</span></div>`,
  'privacy-plus': (h, { ink = '#0d1b2a' } = {}) => `<div style="font-family:'Space Grotesk';font-weight:700;font-size:${h * 0.66}px;color:${ink};letter-spacing:-0.03em;line-height:1">Privacy</div>
<div style="width:${h * 0.62}px;height:${h * 0.62}px;border-radius:50%;background:#8EC9F2;color:${ink};font-family:'Space Grotesk';font-weight:700;font-size:${h * 0.56}px;line-height:${h * 0.58}px;text-align:center;margin-left:-${h * 0.12}px">+</div>`,
  'ai-academy': (h, { ink = '#fff' } = {}) => `<svg width="${h * 0.9}" height="${h}" viewBox="0 0 36 40"><polygon points="18,1 35,10.5 35,29.5 18,39 1,29.5 1,10.5" fill="#C0C6D0"/><text x="18" y="26" font-family="Space Grotesk" font-weight="700" font-size="14" fill="#4B1D8F" text-anchor="middle">AI</text></svg>
<div style="font-family:'Space Grotesk';font-weight:700;font-size:${h * 0.4}px;line-height:1;color:${ink}">AI Academy<br><span style="font-weight:400;color:#C0C6D0">050</span></div>`,
};
const logo = (brand, pos, h, opts) => logoBox(pos, Math.round(h), LOGOS[brand](h, opts ?? {}));

// ---------------------------------------------------------------------------------------------------------------
// Merken: kleuren, fonts, beeld (art) per vak.

const art = (motif, p, par) => (x, y, w, h) => svg(x, y, w, h, motif.vb, motif.svg(p), { par });

export const BRANDS = {
  ptt: { bg: '#142B4B', ink: '#fff', accent: '#FFD42A', sub: '#fff', head: { font: 'Anton', lh: 0.98 }, body: { font: 'Archivo', weight: 700 } },
  kamerkrap: {
    bg: '#F3EDE1', ink: '#2F4A3A', accent: '#7C9A78', sub: '#2F4A3A', artBg: '#E6EEE2',
    head: { font: 'Playfair Display', weight: 700, lh: 1.04, upper: false }, body: { font: 'Playfair Display', weight: 400, italic: true },
    art: (x, y, w, h) => svg(x, y + h * 0.1, w, h * 0.86, floorplan.vb, floorplan.svg({})), logoOpts: { ink: '#2F4A3A' },
  },
  'eierbal-express': {
    bg: '#9E1B1B', ink: '#FFF3DC', accent: '#F2B705', sub: '#FFF3DC', artBg: 'radial-gradient(ellipse at 50% 45%, #4a1210 0%, #1e0706 70%)',
    head: { font: 'Anton', lh: 1.0 }, body: { font: 'Archivo', weight: 500, italic: true },
    art: (x, y, w, h) => svg(x + w * 0.18, y + h * 0.12, w * 0.64, h * 0.8, eierbal.vb, eierbal.svg({ seed: 'express', id: 'ebx' })),
  },
  'fiets-m-drin': {
    bg: '#111111', ink: '#fff', accent: '#F26B1D', sub: '#ddd', artBg: 'linear-gradient(#f4f2ee, #dcd8d0)',
    head: { font: 'Archivo', weight: 900, stretch: '62%', lh: 0.95 }, body: { font: 'Archivo', weight: 500 },
    art: (x, y, w, h) => svg(x + w * 0.06, y + h * 0.1, w * 0.88, h * 0.8, bike.vb, bike.svg({ c: '#161616', sw: 4.2 })) + box(x, y + h * 0.88, w, h * 0.06, '', 'background:radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.25), rgba(0,0,0,0) 60%)'),
    logoDark: true,
  },
  'ome-loeks': {
    bg: '#1F3B2D', ink: '#F4EFE2', accent: '#C9A24A', sub: '#E8DFC8',
    head: { font: 'Playfair Display', weight: 700, lh: 1.05 }, body: { font: 'Playfair Display', weight: 400, italic: true },
    art: (x, y, w, h) => svg(x, y, w, h, groningerLucht.vb, groningerLucht.svg({}), { par: 'xMidYMid slice' }) + svg(x + w * 0.2, y + h * 0.43, w * 0.48, h * 0.42, horse.vb, horse.svg({ c: '#15291f' })),
  },
  grunnfit: { bg: '#0b0b0b', ink: '#fff', accent: '#B6FF00', sub: '#fff', bandLogo: { ink: '#0b0b0b', fit: '#fff' }, head: { font: 'Anton', lh: 0.98 }, body: { font: 'Archivo', weight: 700 } },
  'noordelijk-licht': {
    bg: '#2E6FB7', ink: '#fff', accent: '#FFC928', sub: '#E5F0FB', artBg: 'linear-gradient(#5f6a76, #9aa6b3)',
    head: { font: 'Space Grotesk', weight: 700, lh: 1.0, ls: -0.02 }, body: { font: 'Space Grotesk', weight: 400 },
    art: (x, y, w, h) => svg(x, y + h * 0.05, w, h * 0.92, solar.vb, solar.svg({})),
  },
  'eem-pay': {
    bg: '#5B2BD9', ink: '#fff', accent: '#6EF0C2', sub: '#E9E2FF', artBg: 'linear-gradient(135deg, #6EF0C2 0%, #b8f7e2 100%)',
    head: { font: 'Space Grotesk', weight: 700, lh: 1.0, ls: -0.02 }, body: { font: 'Space Grotesk', weight: 400 },
    art: (x, y, w, h) => svg(x, y + h * 0.06, w, h * 0.9, phone.vb, phone.svg({}), { style: 'transform:rotate(-8deg)' }),
  },
  'grunn-fm': {
    bg: '#13294B', ink: '#fff', accent: '#FF6A13', sub: '#F6EBDD', artBg: 'linear-gradient(#F6EBDD, #f0d9bd)',
    head: { font: 'Anton', lh: 1.0 }, body: { font: 'Archivo', weight: 600 },
    art: (x, y, w, h) => svg(x, y + h * 0.45, w, h * 0.55, skyline.vb, skyline.svg({ c: '#e7c9a6' }), { par: 'xMidYMax slice' }) + svg(x + w * 0.16, y + h * 0.1, w * 0.68, h * 0.8, radio.vb, radio.svg({})),
  },
  'privacy-plus': {
    bg: '#ffffff', ink: '#0d1b2a', accent: '#3d8fd1', sub: '#3b4a5a', artBg: 'linear-gradient(#e9f4fd, #cfe6f8)',
    head: { font: 'Space Grotesk', weight: 700, lh: 1.0, ls: -0.03 }, body: { font: 'Space Grotesk', weight: 400 },
    art: (x, y, w, h) => svg(x, y + h * 0.08, w, h * 0.86, privacyBot.vb, privacyBot.svg({})), logoDark: true,
  },
  'ai-academy': {
    bg: '#4B1D8F', ink: '#fff', accent: '#C0C6D0', sub: '#E3DBF5', artBg: 'radial-gradient(ellipse at 50% 40%, #6a35c0 0%, #2a0f57 75%)',
    head: { font: 'Space Grotesk', weight: 700, lh: 1.0, ls: -0.02 }, body: { font: 'Space Grotesk', weight: 400 },
    art: (x, y, w, h) => svg(x + w * 0.04, y + h * 0.12, w * 0.78, h * 0.76, aiScreen.vb, aiScreen.svg({})) + svg(x + w * 0.66, y + h * 0.5, w * 0.28, h * 0.42, seal.vb, seal.svg({})),
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Generieke lay-outs

const headFit = (b, o) => fit({ font: b.head.font, weight: b.head.weight ?? 400, stretch: b.head.stretch, lh: b.head.lh ?? 1, ls: b.head.ls ?? 0, upper: b.head.upper ?? false, color: b.ink, html: true, ...o, text: accent(o.text, o.accentColor ?? b.accent) });
const subFit = (b, o) => fit({ font: b.body.font, weight: b.body.weight ?? 400, italic: b.body.italic, lh: 1.2, color: b.sub, nowrap: false, ...o });
const kicker = (b, text, x, y, w, h, color) => fit({ x, y, w, h, text, font: 'Archivo', weight: 700, stretch: '80%', ls: 0.12, upper: true, color: color ?? b.accent, max: h, valign: 'center' });

/** Staand: beeld boven (≈55%), kop eronder, subregel en logo onderaan. */
function hero(W, H, id, c) {
  const b = BRANDS[id], m = W * 0.07;
  const artH = H * (c.artH ?? 0.55);
  let s = box(0, 0, W, H, '', `background:${b.bg}`) + box(0, 0, W, artH, '', `background:${b.artBg ?? b.bg}`);
  s += b.art(0, 0, W, artH);
  if (c.kicker) s += kicker(b, c.kicker, m, H * 0.035, W - 2 * m, H * 0.035, c.kickerColor);
  const logoH = H * 0.065, logoY = H * 0.95 - logoH;
  const subH = c.sub ? H * 0.08 : 0, subY = logoY - H * 0.03 - subH;
  const ty = artH + H * 0.045, headB = c.sub ? subY - H * 0.025 : logoY - H * 0.035;
  s += headFit(b, { x: m, y: ty, w: W - 2 * m, h: headB - ty, text: c.head, max: W * 0.17 });
  if (c.sub) s += subFit(b, { x: m, y: subY, w: W - 2 * m, h: subH, text: c.sub, max: W * 0.045, valign: 'end' });
  s += logo(id, `left:${m}px;top:${logoY}px`, logoH, b.logoOpts);
  return s;
}

/** Staand (PTT/GrunnFit): kop boven, beeld rechtsonder, band met pay-off onderaan. */
function stack(W, H, id, c) {
  const b = BRANDS[id], m = W * 0.07, small = W < 600;
  const bandH = H * (small ? 0.17 : 0.14);
  let s = box(0, 0, W, H, '', `background:${c.bg ?? `linear-gradient(170deg, ${b.bg2 ?? '#23446f'} 0%, ${b.bg} 70%)`}`);
  s += c.art(W, H - bandH);
  s += headFit(b, { x: m, y: H * 0.055, w: W * (c.headW ?? 0.86), h: H * (c.headH ?? (small ? 0.48 : 0.38)), text: c.head, max: W * 0.2 });
  if (!small && !c.logoInBand) s += logo(id, `left:${m}px;top:${H * (c.logoY ?? 0.6)}px`, H * 0.065, b.logoOpts);
  s += box(0, H - bandH, W, bandH, '', `background:${b.accent}`);
  if (small) s += logo(id, `left:${m}px;top:${H - bandH + bandH * 0.22}px`, bandH * 0.56, b.bandLogo ?? { light: false });
  else {
    s += headFit(b, { x: m, y: H - bandH + bandH * 0.18, w: W * (c.logoInBand ? 0.5 : 0.86), h: bandH * 0.64, text: c.band, max: bandH * 0.5, color: b.bandInk ?? b.bg, valign: 'center' });
    if (c.logoInBand) s += logo(id, `right:${m}px;top:${H - bandH + bandH * 0.3}px`, bandH * 0.4, b.bandLogo);
  }
  return s;
}

/** Billboard 16:9: beeld rechts, kop links, logo linksonder. */
function wide(W, H, id, c) {
  const b = BRANDS[id], m = W * 0.055;
  let s = box(0, 0, W, H, '', `background:${b.bg}`);
  if (c.art) s += c.art(W, H);
  else { s += box(W * 0.5, 0, W * 0.5, H, '', `background:${b.artBg ?? b.bg}`); s += b.art(W * 0.5, 0, W * 0.5, H); }
  s += headFit(b, { x: m, y: H * 0.12, w: W * (c.headW ?? 0.4), h: H * (c.sub ? 0.5 : 0.6), text: c.head, max: H * 0.2, valign: 'center' });
  if (c.sub) s += subFit(b, { x: m, y: H * 0.64, w: W * 0.4, h: H * 0.1, text: c.sub, max: H * 0.05 });
  s += logo(id, `left:${m}px;bottom:${H * 0.08}px`, H * 0.11, b.logoOpts);
  return s;
}

/** Spandoek 3:1: logo links, kop midden, beeld rechts. */
function banner(W, H, id, c) {
  const b = BRANDS[id], m = H * 0.14;
  let s = box(0, 0, W, H, '', `background:${b.bg}`);
  if (c.decor) s += c.decor(W, H);
  s += logo(id, `left:${W * 0.04}px;top:${H * 0.37}px`, H * 0.26, b.logoOpts);
  s += headFit(b, { x: W * 0.36, y: m, w: W * (c.art ? 0.42 : 0.58), h: H - 2 * m, text: c.head, max: H * 0.3, valign: 'center' });
  if (c.art) s += c.art(W * 0.8, H * 0.08, W * 0.18, H * 0.84);
  return s;
}

/** Vlag 2:3: logo/embleem in het midden, banen. */
function flag(W, H, id, c) {
  const b = BRANDS[id];
  let s = box(0, 0, W, H, '', `background:${c.bg ?? b.bg}`);
  if (c.decor) s += c.decor(W, H);
  if (c.head) s += headFit(b, { x: W * 0.1, y: H * 0.62, w: W * 0.8, h: H * 0.24, text: c.head, max: W * 0.2, align: 'center', valign: 'center', color: c.ink });
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Merkspecifieke uitingen

const PTT = BRANDS.ptt;
const pttBust = (W, H) => windLines(W, H, { c: '#ffffff', n: 9, opacity: 0.18, y0: 0.3, y1: 0.8 }) + svg(W * 0.3, H * 0.36, W * 0.7, H * 0.52, windBust.vb, windBust.svg({}), { par: 'xMaxYMax meet' });
const pttFlagStripes = (W, H) => `<svg style="position:absolute;left:0;top:0" width="${W}" height="${H}">${[0.46, 0.56, 0.66].map((y, i) => `<rect x="${W * (0.12 + i * 0.06)}" y="${H * y}" width="${W * (0.76 - i * 0.12)}" height="${H * 0.045}" rx="${H * 0.0225}" fill="#FFD42A"/>`).join('')}</svg>`;


// ---------------------------------------------------------------------------------------------------------------
// Foto-ontwerpen (generiek, datagestuurd). Bestaat `.cache/ad-photos/<brand>/{portrait,landscape}.png` (zie photo.mjs) en
// staat het merk in PHOTO, dan gebruiken de formaten de foto als achtergrond; anders blijft het vectorontwerp.
// Een nieuw merk met foto = foto-masters in .cache + een blok in PHOTO + `photoDesigns('<brand>', ...)` in DESIGNS.
//   tall  (poster_abri/poster_vertical, portrait): place = brandpunt/zoom (placePhoto), veil = verloop vanaf boven/onder,
//         head = kopvak (fracties van W/H; `text` overschrijft c.head), block = gekleurd blok onderin met pay-off + logo
//         (`font: 'head'|'body'` = lettertype van de pay-off, `text` = veld in copy: band of sub).
//   small (poster_small, portrait): idem, optioneel met naam + lijstnummer (verkiezingsbord).
//   wide  (billboard/banner, landscape): place/bannerPlace, panel = 'right'|'left' tekstvlak in `rgb` vanaf `edge` %.
const NAVY = '#142B4B', YEL = '#FFD42A';
const grad = (W, H, css) => box(0, 0, W, H, '', `background:${css}`);
const veilCss = (v) => `linear-gradient(${v.side === 'bottom' ? 0 : 180}deg, ${v.stops.map(([at, a]) => `rgba(${v.rgb},${a}) ${at}%`).join(', ')})`;

export const PHOTO = {
  ptt: {
    tall: {
      place: { fx: 0.5, fy: 0.31, px: 0.5, py: 0.3 },
      veil: { rgb: '20,43,75', stops: [[0, 0.82], [17, 0.45], [30, 0]] },
      head: { x: 0.05, w: 0.9, y: 0.035, h: 0.15, max: 0.2, text: 'HET IS TIJD DAT\nDE *WIND DRAAIT.*' },
      block: { h: 0.14, bg: YEL, ink: NAVY, text: 'band', font: 'head', logo: { light: false } },
    },
    small: {
      place: { fx: 0.5, fy: 0.31, px: 0.5, py: 0.43, zoom: 1.12 },
      veil: { rgb: '20,43,75', stops: [[0, 0.85], [18, 0.5], [31, 0]] },
      head: { x: 0.07, w: 0.86, y: 0.03, h: 0.2, max: 0.15, text: 'STEM PTT.\n*WIND MEE* VOOR\nIEDEREEN.' },
      block: { h: 0.17, bg: YEL, ink: NAVY, logo: { light: false }, party: { bg: NAVY, ink: YEL } },
    },
    wide: {
      place: { fx: 0.49, fy: 0.3, px: 0.27, py: 0.36, zoom: 1.22 }, bannerPlace: { fx: 0.49, fy: 0.27, px: 0.27, py: 0.42, zoom: 1.3 },
      panel: 'right', rgb: '20,43,75', solid: NAVY, edge: 66, bannerEdge: 52, fade: 6,
    },
  },
  kamerkrap: {
    tall: {
      place: { fx: 0.5, fy: 0.5, px: 0.5, py: 0.5 },
      veil: { rgb: '250,247,240', stops: [[0, 0.95], [15, 0.8], [27, 0]] },
      head: { x: 0.06, w: 0.88, y: 0.035, h: 0.15, max: 0.15, color: '#2F4A3A', accentColor: '#5B7F5E' },
      block: { h: 0.18, bg: '#F3EEE3', ink: '#2F4A3A', text: 'sub', font: 'body', logo: { ink: '#2F4A3A' }, logoK: 0.3, textW: 0.46 },
    },
    // Raamposter: foto 10% naar beneden (freeY) met crème erboven, zodat de kop vrij van het raam in de foto staat.
    raam: {
      place: { fx: 0.5, fy: 0.5, px: 0.5, py: 0.6, freeY: true }, bg: '#F3EEE3',
      veil: { rgb: '250,247,240', stops: [[0, 1], [14, 0.95], [25, 0]] },
      head: { x: 0.06, w: 0.88, y: 0.03, h: 0.15, max: 0.15, color: '#2F4A3A', accentColor: '#5B7F5E' },
      block: { h: 0.18, bg: '#F3EEE3', ink: '#2F4A3A', text: 'sub', font: 'body', logo: { ink: '#2F4A3A' }, logoK: 0.3, textW: 0.46 },
    },
    // Lantaarnposter: idem, strak op bed en raam.
    small: {
      place: { fx: 0.45, fy: 0.5, px: 0.5, py: 0.63, zoom: 1.12, freeY: true }, bg: '#F3EEE3',
      veil: { rgb: '250,247,240', stops: [[0, 1], [15, 0.95], [27, 0]] },
      head: { x: 0.07, w: 0.86, y: 0.03, h: 0.17, max: 0.17, color: '#2F4A3A', accentColor: '#5B7F5E' },
      block: { h: 0.17, bg: '#F3EEE3', ink: '#2F4A3A', logo: { ink: '#2F4A3A' } },
    },
    wide: {
      place: { fx: 0.46, fy: 0.4, px: 0.27, py: 0.45, zoom: 1.3 },
      panel: 'right', rgb: '243,238,227', solid: '#F3EEE3', edge: 55, headInk: '#2F4A3A', accentColor: '#5B7F5E', subInk: '#2F4A3A',
    },
  },
  'eierbal-express': {
    small: {
      place: { fx: 0.5, fy: 0.46, px: 0.5, py: 0.56, zoom: 1.3 },
      veil: { rgb: '0,0,0', stops: [[0, 0.6], [20, 0.3], [34, 0]] },
      head: { x: 0.07, w: 0.86, y: 0.035, h: 0.2, max: 0.17, color: '#FFF3DC', accentColor: '#F5B400' },
      block: { h: 0.17, bg: '#9E1B1B', ink: '#FFF3DC', logo: {} },
    },
    tall: {
      place: { fx: 0.5, fy: 0.5, px: 0.5, py: 0.55, zoom: 1.12 },
      veil: { rgb: '0,0,0', stops: [[0, 0.55], [22, 0.25], [34, 0]] },
      head: { x: 0.06, w: 0.88, y: 0.035, h: 0.24, max: 0.17, color: '#FFF3DC', accentColor: '#F5B400' },
      block: { h: 0.16, bg: '#9B1C1C', ink: '#FFF3DC', text: 'sub', font: 'body', logo: { ink: '#FFF3DC' }, logoK: 0.55, textW: 0.46 },
    },
  },
};

/** Staand met foto (abri/vertical): kop boven, blok onderaan met pay-off + logo. */
function photoTall(brand, W, H, c, cfg = PHOTO[brand].tall) {
  const b = BRANDS[brand], k = cfg.block, h = cfg.head;
  let s = (cfg.bg ? box(0, 0, W, H, '', `background:${cfg.bg}`) : '') + photoLayer(brand, 'portrait', W, H, cfg.place);
  if (cfg.veil) s += grad(W, H, veilCss(cfg.veil));
  s += headFit(b, { x: W * h.x, y: H * h.y, w: W * h.w, h: H * h.h, text: h.text ?? c.head, max: W * h.max, valign: 'center', ...(h.color ? { color: h.color } : {}), ...(h.accentColor ? { accentColor: h.accentColor } : {}) });
  const bandH = H * k.h, y0 = H - bandH, m = W * 0.07;
  s += box(0, y0, W, bandH, '', `background:${k.bg}`);
  const txt = c[k.text ?? 'band'];
  if (txt) {
    const o = { x: m, y: y0 + bandH * 0.14, w: W * (k.textW ?? 0.5), h: bandH * 0.72, text: txt, max: bandH * (k.font === 'body' ? 0.32 : 0.5), color: k.ink, valign: 'center' };
    s += k.font === 'body' ? subFit(b, { ...o, color: k.ink }) : headFit(b, o);
  }
  s += logo(brand, `right:${m}px;top:${y0 + bandH * (1 - (k.logoK ?? 0.4)) / 2}px`, bandH * (k.logoK ?? 0.4), k.logo);
  return s;
}

/** Klein staand met foto: kop boven, blok met logo (of partijnaam + lijstnummer). */
function photoSmall(brand, W, H, c, { name = null, list = null, head = null } = {}) {
  const cfg = PHOTO[brand].small, b = BRANDS[brand], k = cfg.block, h = cfg.head;
  const m = W * 0.07, bandH = H * k.h;
  let s = (cfg.bg ? box(0, 0, W, H, '', `background:${cfg.bg}`) : '') + photoLayer(brand, 'portrait', W, H, cfg.place);
  if (cfg.veil) s += grad(W, H, veilCss(cfg.veil));
  s += headFit(b, { x: W * h.x, y: H * h.y, w: W * h.w, h: H * h.h, text: head ?? h.text ?? c.head, max: W * h.max, valign: 'center', ...(h.color ? { color: h.color } : {}), ...(h.accentColor ? { accentColor: h.accentColor } : {}) });
  s += box(0, H - bandH, W, bandH, '', `background:${k.bg}`);
  if (name) {
    s += fit({ x: m, y: H - bandH + bandH * 0.12, w: W * 0.58, h: bandH * 0.76, text: name, font: 'Archivo', weight: 800, stretch: '85%', color: k.ink, max: bandH * 0.4, lh: 1.05, valign: 'center' });
    s += box(W - m - W * 0.24, H - bandH + bandH * 0.18, W * 0.24, bandH * 0.64, `<div style="font-family:Archivo;font-weight:800;font-stretch:80%;font-size:${bandH * 0.26}px;line-height:${bandH * 0.64}px;text-align:center;color:${k.party.ink}">LIJST ${list}</div>`, `background:${k.party.bg}`);
  } else s += logo(brand, `left:${m}px;top:${H - bandH + bandH * 0.22}px`, bandH * 0.56, k.logo);
  return s;
}

/** Breed met foto (billboard 16:9 en banner 3:1): onderwerp links (of rechts), tekstvlak met verloop aan de andere kant. */
function photoWide(brand, W, H, c) {
  const cfg = PHOTO[brand].wide, b = BRANDS[brand], banner = W / H > 2.5;
  const edge = banner ? cfg.bannerEdge ?? cfg.edge : cfg.edge, left = cfg.panel === 'left';
  let s = photoLayer(brand, 'landscape', W, H, banner ? cfg.bannerPlace ?? cfg.place : cfg.place);
  const fd = cfg.fade ?? 12, dir = left ? 270 : 90, r = cfg.rgb, e = left ? 100 - edge : edge;
  s += grad(W, H, `linear-gradient(${dir}deg, rgba(${r},0) 0%, rgba(${r},0) ${e - fd}%, rgba(${r},0.88) ${e}%, ${cfg.solid} ${e + fd * 0.6}%, ${cfg.solid} 100%)`);
  const px0 = left ? 4 : edge + Math.round(fd * 0.75), px1 = left ? 100 - edge - Math.round(fd * 0.75) : 96; // tekstvlak in % van W
  const x = W * px0 / 100, w = W * (px1 - px0) / 100;
  const hasSub = !!c.sub && !banner;
  s += headFit(b, { x, y: H * (banner ? 0.1 : 0.12), w, h: H * (banner ? 0.5 : hasSub ? 0.5 : 0.52), text: c.head, max: H * (banner ? 0.3 : 0.22), valign: 'center', ...(cfg.headInk ? { color: cfg.headInk } : {}), ...(cfg.accentColor ? { accentColor: cfg.accentColor } : {}) });
  if (hasSub) s += subFit(b, { x, y: H * 0.64, w, h: H * 0.1, text: c.sub, max: H * 0.05, ...(cfg.subInk ? { color: cfg.subInk } : {}) });
  s += logo(brand, `left:${x}px;bottom:${H * 0.1}px`, H * (banner ? 0.2 : 0.1), b.logoOpts);
  return s;
}

const hasPhoto = (brand, kind) => !!photoFor(brand, kind) && !!PHOTO[brand];
/** Foto-aware ontwerp: met foto de generieke foto-variant, anders `fallback(W, H, c)`. */
const withPhoto = (brand, kind, photoFn, fallback) => (W, H, c) => hasPhoto(brand, kind) ? photoFn(W, H, c) : fallback(W, H, c);

const GF = BRANDS.grunnfit;
const gfArt = (W, H) => rainLines(W, H, { c: 'rgba(182,255,0,0.28)', n: 80, seed: 'gf' }) + svg(W * 0.08, H * 0.4, W * 0.92, H * 0.5, cyclist.vb, cyclist.svg({ c: '#B6FF00', sw: 4.5 }), { style: 'transform:rotate(-4deg)' }) + windLines(W, H, { c: '#fff', n: 6, opacity: 0.35, y0: 0.42, y1: 0.85, seed: 'gfw' });

/** Gemeente Grunn: sober en officieel (wit, blauw, zwart). */
function gemeentePoster(W, H, c) {
  const m = W * 0.08;
  let s = box(0, 0, W, H, '', 'background:#fff') + box(0, 0, W, H * 0.012, '', 'background:#1F4E8C');
  s += logo('gemeente', `left:${m}px;top:${H * 0.05}px`, H * 0.07);
  s += svg(m, H * 0.17, W * 0.42, W * 0.42, pictogram.vb, pictogram.svg({ kind: c.picto }));
  if (c.cross) s += svg(m, H * 0.17, W * 0.42, W * 0.42, '0 0 100 100', '<line x1="8" y1="92" x2="92" y2="8" stroke="#C8102E" stroke-width="9" stroke-linecap="round"/>');
  s += fit({ x: m, y: H * 0.17 + W * 0.42 + H * 0.04, w: W - 2 * m, h: H * 0.36, text: c.head, font: 'Public Sans', weight: 800, color: '#111', max: W * 0.13, lh: 1.05 });
  s += box(m, H * 0.86, W - 2 * m, Math.max(2, H * 0.003), '', 'background:#1F4E8C');
  s += fit({ x: m, y: H * 0.875, w: W - 2 * m, h: H * 0.08, text: c.sub, font: 'Public Sans', weight: 400, color: '#333', max: W * 0.035, lh: 1.3, nowrap: false });
  return s;
}
function gemeenteWide(W, H, c) {
  const isBanner = W / H > 2.5, m = H * 0.1;
  let s = box(0, 0, W, H, '', 'background:#fff') + box(0, 0, W * 0.012, H, '', 'background:#1F4E8C');
  const ph = H * (isBanner ? 0.62 : 0.34);
  s += svg(W * 0.04, isBanner ? H * 0.19 : H * 0.1, ph, ph, pictogram.vb, pictogram.svg({ kind: c.picto }));
  if (c.cross) s += svg(W * 0.04, isBanner ? H * 0.19 : H * 0.1, ph, ph, '0 0 100 100', '<line x1="8" y1="92" x2="92" y2="8" stroke="#C8102E" stroke-width="9" stroke-linecap="round"/>');
  const tx = isBanner ? W * 0.04 + ph + W * 0.03 : W * 0.04;
  const ty = isBanner ? m : H * 0.5;
  s += fit({ x: tx, y: isBanner ? H * 0.12 : H * 0.48, w: isBanner ? W * 0.42 : W * 0.88, h: isBanner ? H * 0.5 : H * 0.28, text: c.head, font: 'Public Sans', weight: 800, color: '#111', max: H * (isBanner ? 0.24 : 0.12), lh: 1.05, valign: isBanner ? 'center' : 'start' });
  s += fit({ x: tx, y: isBanner ? H * 0.66 : H * 0.8, w: isBanner ? W * 0.42 : W * 0.6, h: isBanner ? H * 0.2 : H * 0.1, text: c.sub, font: 'Public Sans', weight: 400, color: '#333', max: H * (isBanner ? 0.1 : 0.045), lh: 1.25, nowrap: false });
  s += logo('gemeente', isBanner ? `right:${W * 0.04}px;top:${H * 0.37}px` : `right:${W * 0.05}px;top:${H * 0.1}px`, H * (isBanner ? 0.26 : 0.12));
  if (!isBanner && c.info) s += fit({ x: W * 0.62, y: H * 0.3, w: W * 0.33, h: H * 0.16, text: c.info, font: 'Public Sans', weight: 500, color: '#1F4E8C', max: H * 0.035, lh: 1.35, align: 'right' });
  void ty;
  return s;
}

/** KEI Chaos Week: nacht, confetti, felroze/cyaan. */
function keiBg(W, H, seed) { return box(0, 0, W, H, '', 'background:radial-gradient(ellipse at 50% 30%, #2a0d2a 0%, #050505 70%)') + confetti(W, H, { n: Math.round(W * H / 9000), seed }); }
function keiBikes(W, H, y, h) {
  let s = '';
  for (let i = 0; i < 4; i++) s += svg(W * (0.02 + i * 0.25), y + (i % 2) * h * 0.08, W * 0.24, h, bike.vb, bike.svg({ c: i % 2 ? '#00E5FF' : '#FF2E93', sw: 5, spokes: false }));
  return s;
}

/** Eierbal Festival: bordeaux, goud, spotlicht op een eierbal op sokkel. */
function festivalStage(W, H, x, y, w, h, id) {
  return spotCone(W, H, { cx: (x + w / 2) / W, top: y / H - 0.05, bottom: (y + h) / H, spread: (w / W) * 0.55, id: `sp${id}` })
    + svg(x + w * 0.15, y + h * 0.52, w * 0.7, h * 0.48, pedestal.vb, pedestal.svg({}), { par: 'xMidYMax meet' })
    + svg(x + w * 0.31, y + h * 0.22, w * 0.38, h * 0.38, eierbal.vb, eierbal.svg({ seed: `fest${id}`, id: `ebf${id}`, shadow: false }));
}

/** Verkiezingsposter (poster_small): sober, lijstnummer, embleem, kop, partijnaam. */
const EMBLEMS = {
  wind: (c) => `<g fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"><path d="M14 34 H74 C86 34 88 18 76 18"/><path d="M14 52 H86"/><path d="M14 70 H62 C74 70 76 86 64 86"/></g>`,
  bricks: (c) => `<g fill="${c}">${[0, 1, 2, 3].map((r) => [0, 1, 2].map((k) => `<rect x="${8 + k * 30 + (r % 2) * 15}" y="${14 + r * 19}" width="26" height="15" rx="2"/>`).join('')).join('')}</g>`,
  blocks: (c) => `<g fill="${c}"><rect x="12" y="66" width="76" height="20"/><rect x="22" y="42" width="56" height="20"/><rect x="34" y="18" width="32" height="20"/></g>`,
  mug: (c) => `<g fill="${c}"><rect x="22" y="22" width="44" height="62" rx="5"/><path d="M66 36 H78 C86 36 86 66 78 66 H66 V58 H76 V44 H66 Z"/><ellipse cx="44" cy="22" rx="24" ry="8" fill="#fff" opacity="0.9"/></g>`,
  jar: (c) => `<g fill="${c}"><rect x="30" y="10" width="40" height="12" rx="3"/><path d="M26 26 H74 L78 84 C78 90 22 90 22 84 Z"/><rect x="32" y="44" width="36" height="22" fill="#fff" opacity="0.85"/></g>`,
  slice: (c) => `<g fill="${c}"><path d="M14 30 L86 30 L86 74 L14 74 Z" rx="4"/><path d="M14 30 C30 18 70 18 86 30 Z" opacity="0.7"/></g><g fill="#fff" opacity="0.55"><circle cx="30" cy="48" r="3"/><circle cx="52" cy="58" r="3"/><circle cx="70" cy="44" r="3"/></g>`,
  tower: (c) => `<g fill="${c}"><rect x="40" y="46" width="20" height="44"/><rect x="43" y="30" width="14" height="16"/><rect x="45.5" y="18" width="9" height="12"/><path d="M48.5 18 L50 2 L51.5 18 Z"/></g>`,
  bell: (c) => `<g fill="${c}"><path d="M50 14 C30 14 24 32 24 50 L18 72 H82 L76 50 C76 32 70 14 50 14 Z"/><circle cx="50" cy="80" r="7"/><rect x="46" y="6" width="8" height="10" rx="3"/></g>`,
};
function partyPoster(W, H, p) {
  const m = W * 0.08;
  let s = box(0, 0, W, H, '', `background:${p.bg}`);
  if (p.pattern === 'bricks') s += `<svg style="position:absolute;left:0;top:0;opacity:0.18" width="${W}" height="${H}"><defs><pattern id="br" width="${W / 6}" height="${W / 12}" patternUnits="userSpaceOnUse"><rect x="1" y="1" width="${W / 6 - 2}" height="${W / 24 - 2}" fill="${p.ink}"/><rect x="${-W / 12 + 1}" y="${W / 24 + 1}" width="${W / 6 - 2}" height="${W / 24 - 2}" fill="${p.ink}"/><rect x="${W / 12 + 1}" y="${W / 24 + 1}" width="${W / 6 - 2}" height="${W / 24 - 2}" fill="${p.ink}"/></pattern></defs><rect width="100%" height="100%" fill="url(#br)"/></svg>`;
  s += box(m, H * 0.05, W * 0.3, H * 0.075, `<div style="font-family:Archivo;font-weight:800;font-stretch:80%;font-size:${H * 0.04}px;line-height:${H * 0.075}px;text-align:center;color:${p.bg}">LIJST ${p.list}</div>`, `background:${p.ink}`);
  s += svg(W - m - W * 0.26, H * 0.04, W * 0.26, W * 0.26, '0 0 100 100', `<circle cx="50" cy="50" r="48" fill="${p.accent}"/><g transform="translate(14 14) scale(0.72)">${EMBLEMS[p.emblem](p.bg)}</g>`);
  s += fit({ x: m, y: H * 0.24, w: W - 2 * m, h: H * 0.48, text: p.headHtml ?? lines(p.head), font: p.font ?? 'Archivo', weight: p.weight ?? 900, stretch: p.stretch ?? '75%', color: p.ink, max: W * 0.24, lh: 0.98, upper: true, valign: 'center', html: true });
  s += box(0, H * 0.8, W, H * 0.2, '', `background:${p.accent}`);
  s += fit({ x: m, y: H * 0.82, w: W - 2 * m, h: H * 0.15, text: p.name, font: p.font ?? 'Archivo', weight: 800, stretch: '85%', color: p.nameInk ?? p.bg, max: H * 0.06, lh: 1.05, valign: 'center' });
  return s;
}

/** Flyer op papier (prikbord/lantaarn): Fiets Vermist en studentenoproepen. */
function flyer(W, H, f) {
  const sq = Math.abs(W - H) < 2, m = W * 0.08;
  let s = box(0, 0, W, H, '', `background:${f.paper}`);
  if (f.lined) s += `<svg style="position:absolute;left:0;top:0" width="${W}" height="${H}">${Array.from({ length: 24 }, (_, i) => `<line x1="0" x2="${W}" y1="${H * (0.08 + i * 0.042)}" y2="${H * (0.08 + i * 0.042)}" stroke="#9db7d9" stroke-width="${W / 500}"/>`).join('')}<line x1="${W * 0.1}" x2="${W * 0.1}" y1="0" y2="${H}" stroke="#e08a8a" stroke-width="${W / 400}"/></svg>`;
  const stripY = f.strips ? (sq ? 0.8 : 0.84) : 1;
  const headH = sq ? 0.24 : 0.2;
  s += fit({ x: m, y: H * 0.07, w: W - 2 * m, h: H * headH, text: f.head, font: f.headFont, weight: f.headWeight ?? 400, stretch: f.headStretch, color: f.ink, max: W * 0.2, lh: 0.98, align: 'center', valign: 'center', upper: f.upper ?? true });
  let y = H * (0.07 + headH + 0.02);
  if (f.art) {
    const ah = H * (sq ? 0.28 : 0.3);
    s += f.art(m, y, W - 2 * m, ah);
    y += ah + H * 0.02;
  }
  s += fit({ x: m, y, w: W - 2 * m, h: H * stripY - y - H * 0.03, text: f.body, font: f.bodyFont, weight: f.bodyWeight ?? 400, color: f.ink, max: W * 0.09, lh: 1.15, align: 'center', valign: 'center' });
  if (f.strips) s += tearStrips(W, H, { n: sq ? 7 : 8, text: f.strips, y: stripY, font: 'Courier Prime', torn: f.torn ?? [] }) + (f.torn ?? []).map((i) => box(i * W / (sq ? 7 : 8), H * stripY, W / (sq ? 7 : 8) + 1, H * (1 - stripY), '', 'background:#b48a5c')).join('');
  if (f.tape) s += tape(W * 0.38, -H * 0.012, W * 0.24, H * 0.05, -3);
  s += grain(W, H, { opacity: f.grain ?? 0.18, seed: f.seed ?? 3 });
  return s;
}
const photocopyBike = (x, y, w, h) => `<svg style="position:absolute;left:${x}px;top:${y}px" width="${w}" height="${h}" viewBox="${bike.vb}"><filter id="pc"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter><g filter="url(#pc)">${bike.svg({ c: '#1a1a1a', sw: 5.5 })}</g></svg>`;
const miniEierbal = (x, y, w, h) => svg(x, y, w, h, eierbal.vb, eierbal.svg({ seed: 'fv', id: 'ebfv' }), { style: 'filter:grayscale(1) contrast(1.4)' });

// ---------------------------------------------------------------------------------------------------------------
// Uitingen per campagne-item en formaat → HTML. `copy` komt uit data.mjs.

export const DESIGNS = {
  // PTT
  ptt: {
    poster_abri: (W, H, c) => hasPhoto('ptt', 'portrait') ? photoTall('ptt', W, H, c) : stack(W, H, 'ptt', { ...c, art: pttBust, logoY: 0.62, headW: 0.86 }),
    poster_vertical: (W, H, c) => hasPhoto('ptt', 'portrait') ? photoTall('ptt', W, H, c) : stack(W, H, 'ptt', { ...c, art: pttBust, logoY: 0.62 }),
    poster_small: (W, H, c) => hasPhoto('ptt', 'portrait') ? photoSmall('ptt', W, H, c) : stack(W, H, 'ptt', { ...c, art: (w, h) => windLines(w, h, { c: '#fff', n: 6, opacity: 0.25, y0: 0.55, y1: 0.95 }) + svg(w * 0.25, h * 0.55, w * 0.8, h * 0.45, windBust.vb, windBust.svg({}), { par: 'xMaxYMax meet' }), headH: 0.5 }),
    banner: (W, H, c) => hasPhoto('ptt', 'landscape') ? photoWide('ptt', W, H, c) : banner(W, H, 'ptt', { ...c, art: null, decor: (w, h) => windLines(w, h, { c: '#fff', n: 5, opacity: 0.16 }) }),
    billboard: (W, H, c) => hasPhoto('ptt', 'landscape') ? photoWide('ptt', W, H, c) : wide(W, H, 'ptt', { ...c, headW: 0.5, art: (w, h) => box(0, 0, w, h, '', 'background:linear-gradient(170deg,#23446f 0%,#142B4B 70%)') + windLines(w, h, { c: '#fff', n: 8, opacity: 0.18 }) + svg(w * 0.52, h * 0.1, w * 0.46, h * 0.9, windBust.vb, windBust.svg({}), { par: 'xMidYMax meet' }) }),
    flag: (W, H) => flag(W, H, 'ptt', { decor: (w, h) => box(w * 0.12, h * 0.12, w * 0.76, h * 0.26, `<div style="font-family:Anton;font-size:${h * 0.24}px;line-height:${h * 0.26}px;text-align:center;color:#142B4B">PTT</div>`, 'background:#FFD42A') + pttFlagStripes(w, h) + fit({ x: w * 0.1, y: h * 0.76, w: w * 0.8, h: h * 0.14, text: 'PARTIJ TEGEN\nTEGENWIND', font: 'Archivo', weight: 800, stretch: '75%', color: '#fff', max: w * 0.12, align: 'center', valign: 'center' }) }),
  },
  'ptt-verkiezing': {
    poster_small: (W, H, c) => hasPhoto('ptt', 'portrait') ? photoSmall('ptt', W, H, c, { name: c.name, list: c.list, head: 'TEGENWIND\nIS EEN *KEUZE.*' }) : partyPoster(W, H, { ...c, bg: '#142B4B', ink: '#fff', accent: '#FFD42A', nameInk: '#142B4B', emblem: 'wind', font: 'Anton', weight: 400, stretch: null, headHtml: accent(c.head, '#FFD42A') }),
  },
  // Fictieve partijen (verkiezingsbord)
  klinker: { poster_small: (W, H, c) => partyPoster(W, H, { ...c, bg: '#7a3b2a', ink: '#f6e9d8', accent: '#f2b36b', emblem: 'bricks', pattern: 'bricks' }) },
  fundament: { poster_small: (W, H, c) => partyPoster(W, H, { ...c, bg: '#2f3a45', ink: '#ffffff', accent: '#7fc4d8', emblem: 'blocks', font: 'Public Sans', stretch: null }) },
  bruin: { poster_small: (W, H, c) => partyPoster(W, H, { ...c, bg: '#4a2f1c', ink: '#f3dcb4', accent: '#d9a441', emblem: 'mug', font: 'Playfair Display', weight: 800, stretch: null }) },
  mosterd: { poster_small: (W, H, c) => partyPoster(W, H, { ...c, bg: '#f2c21b', ink: '#2a2208', accent: '#7a1c1c', nameInk: '#f2c21b', emblem: 'jar' }) },
  koek: { poster_small: (W, H, c) => partyPoster(W, H, { ...c, bg: '#e9d3a6', ink: '#4b2a12', accent: '#a8452a', nameInk: '#f6ead0', emblem: 'slice', font: 'Playfair Display', weight: 900, stretch: null }) },
  hoger: { poster_small: (W, H, c) => partyPoster(W, H, { ...c, bg: '#cfe3f1', ink: '#14304a', accent: '#c0392b', nameInk: '#ffffff', emblem: 'tower', font: 'Space Grotesk', weight: 700, stretch: null }) },
  bel: { poster_small: (W, H, c) => partyPoster(W, H, { ...c, bg: '#2f8f5b', ink: '#ffffff', accent: '#ffe066', nameInk: '#1d5c3a', emblem: 'bell' }) },

  kamerkrap: {
    poster_abri: withPhoto('kamerkrap', 'portrait', (W, H, c) => photoTall('kamerkrap', W, H, c), (W, H, c) => hero(W, H, 'kamerkrap', c)),
    poster_vertical: withPhoto('kamerkrap', 'portrait', (W, H, c) => photoTall('kamerkrap', W, H, c), (W, H, c) => hero(W, H, 'kamerkrap', c)),
    billboard: withPhoto('kamerkrap', 'landscape', (W, H, c) => photoWide('kamerkrap', W, H, c), (W, H, c) => wide(W, H, 'kamerkrap', c)),
    poster_small: withPhoto('kamerkrap', 'portrait', (W, H, c) => photoSmall('kamerkrap', W, H, c), (W, H, c) => hero(W, H, 'kamerkrap', { ...c, artH: 0.5 })),
  },
  'kamerkrap-raam': { poster_vertical: withPhoto('kamerkrap', 'portrait', (W, H, c) => photoTall('kamerkrap', W, H, c, PHOTO.kamerkrap.raam), (W, H, c) => hero(W, H, 'kamerkrap', { ...c, artH: 0.46 })) },
  'eierbal-express': {
    poster_abri: withPhoto('eierbal-express', 'portrait', (W, H, c) => photoTall('eierbal-express', W, H, c), (W, H, c) => hero(W, H, 'eierbal-express', c)),
    poster_vertical: withPhoto('eierbal-express', 'portrait', (W, H, c) => photoTall('eierbal-express', W, H, c), (W, H, c) => hero(W, H, 'eierbal-express', c)),
    poster_small: withPhoto('eierbal-express', 'portrait', (W, H, c) => photoSmall('eierbal-express', W, H, c), (W, H, c) => hero(W, H, 'eierbal-express', { ...c, artH: 0.55 })),
  },
  'eierbal-express-stoep': { poster_vertical: withPhoto('eierbal-express', 'portrait', (W, H, c) => photoTall('eierbal-express', W, H, c), (W, H, c) => hero(W, H, 'eierbal-express', { ...c, artH: 0.48 })) },
  'fiets-m-drin': { poster_vertical: (W, H, c) => hero(W, H, 'fiets-m-drin', c), poster_small: (W, H, c) => hero(W, H, 'fiets-m-drin', { ...c, artH: 0.46 }) },
  'fiets-m-drin-raam': { poster_vertical: (W, H, c) => hero(W, H, 'fiets-m-drin', { ...c, artH: 0.44 }) },
  'ome-loeks': {
    poster_abri: (W, H, c) => hero(W, H, 'ome-loeks', c),
    poster_vertical: (W, H, c) => hero(W, H, 'ome-loeks', c),
    billboard: (W, H, c) => wide(W, H, 'ome-loeks', { ...c, art: (w, h) => svg(w * 0.42, 0, w * 0.58, h, groningerLucht.vb, groningerLucht.svg({ id: 'glw' }), { par: 'xMidYMid slice' }) + box(w * 0.42, 0, w * 0.1, h, '', 'background:linear-gradient(90deg,#1F3B2D,rgba(31,59,45,0))') + svg(w * 0.6, h * 0.42, w * 0.3, h * 0.44, horse.vb, horse.svg({ c: '#15291f' })) }),
  },
  'ome-loeks-raam': { poster_vertical: (W, H, c) => hero(W, H, 'ome-loeks', { ...c, artH: 0.46 }) },
  grunnfit: {
    poster_abri: (W, H, c) => stack(W, H, 'grunnfit', { ...c, bg: '#0b0b0b', art: gfArt, logoInBand: true }),
    poster_vertical: (W, H, c) => stack(W, H, 'grunnfit', { ...c, bg: '#0b0b0b', art: gfArt, logoInBand: true }),
    poster_small: (W, H, c) => stack(W, H, 'grunnfit', { ...c, bg: '#0b0b0b', art: gfArt, headH: 0.4, headW: 0.9 }),
    banner: (W, H, c) => banner(W, H, 'grunnfit', { ...c, decor: (w, h) => rainLines(w, h, { c: 'rgba(182,255,0,0.22)', n: 90, seed: 'gfb', len: 0.18 }), art: (x, y, w, h) => svg(x, y, w, h, cyclist.vb, cyclist.svg({ c: '#B6FF00', sw: 5 })) }),
  },
  'grunnfit-stoep': { poster_vertical: (W, H, c) => stack(W, H, 'grunnfit', { ...c, bg: '#0b0b0b', art: gfArt, logoInBand: true }) },
  'noordelijk-licht': {
    poster_vertical: (W, H, c) => hero(W, H, 'noordelijk-licht', c),
    billboard: (W, H, c) => wide(W, H, 'noordelijk-licht', c),
  },
  'eem-pay': {
    poster_abri: (W, H, c) => hero(W, H, 'eem-pay', c),
    poster_vertical: (W, H, c) => hero(W, H, 'eem-pay', c),
    poster_small: (W, H, c) => hero(W, H, 'eem-pay', { ...c, artH: 0.5 }),
  },
  'grunn-fm': {
    poster_vertical: (W, H, c) => hero(W, H, 'grunn-fm', c),
    poster_small: (W, H, c) => hero(W, H, 'grunn-fm', { ...c, artH: 0.46 }),
    flag: (W, H) => flag(W, H, 'grunn-fm', { bg: '#13294B', decor: (w, h) => box(0, h * 0.84, w, h * 0.16, '', 'background:#FF6A13') + svg(w * 0.14, h * 0.1, w * 0.72, w * 0.72, '0 0 100 100', `<circle cx="50" cy="50" r="44" fill="#FF6A13"/><text x="50" y="64" font-family="Anton" font-size="40" fill="#fff" text-anchor="middle">050</text>`) + svg(w * 0.08, h * 0.1, w * 0.84, w * 0.72, '0 0 120 100', '<g fill="none" stroke="#FF6A13" stroke-width="3" stroke-linecap="round"><path d="M112 30 A30 30 0 0 1 112 70"/><path d="M8 30 A30 30 0 0 0 8 70"/></g>'), head: 'GRUNN FM', ink: '#fff' }),
  },
  'gemeente-grunn': {
    banner: (W, H, c) => gemeenteWide(W, H, { ...c, picto: 'hek' }),
    billboard: (W, H, c) => gemeenteWide(W, H, { ...c, picto: 'kalender' }),
    flag: (W, H) => box(0, 0, W, H, '', 'background:#fff') + box(0, 0, W, H * 0.16, '', 'background:#1F4E8C') + box(0, H * 0.84, W, H * 0.16, '', 'background:#1F4E8C')
      + svg(W * 0.2, H * 0.24, W * 0.6, H * 0.36, '0 0 34 40', '<path d="M2 2 H32 V22 C32 32 24 37 17 39 C10 37 2 32 2 22 Z" fill="#1F4E8C"/><path d="M15 32 V18 H19 V32 Z M15.6 18 V13 H18.4 V18 Z M16.2 13 V9 H17.8 V13 Z M16.8 9 L17 4 L17.2 9 Z M8 32 V24 L11 21 L14 24 V32 Z M20 32 V24 L23 21 L26 24 V32 Z" fill="#fff"/>')
      + fit({ x: W * 0.1, y: H * 0.63, w: W * 0.8, h: H * 0.17, text: 'Gemeente\nGrunn', font: 'Public Sans', weight: 800, color: '#1F4E8C', max: W * 0.16, align: 'center', valign: 'center' }),
  },
  'gemeente-grunn-fietsparkeren': { billboard: (W, H, c) => gemeenteWide(W, H, { ...c, picto: 'fiets', cross: true }) },
  'gemeente-grunn-verkeer': { poster_vertical: (W, H, c) => gemeentePoster(W, H, { ...c, picto: 'pijlen' }) },
  'gemeente-grunn-fietsen': { poster_vertical: (W, H, c) => gemeentePoster(W, H, { ...c, picto: 'fiets' }) },

  'kei-chaos': {
    poster_small: (W, H, c) => keiBg(W, H, 'keis') + fit({ x: W * 0.08, y: H * 0.08, w: W * 0.84, h: H * 0.5, text: accent(c.head, '#00E5FF'), html: true, font: 'Anton', color: '#FF2E93', max: W * 0.3, lh: 0.98 }) + keiBikes(W, H, H * 0.6, H * 0.16) + logo('kei', `left:${W * 0.08}px;bottom:${H * 0.05}px`, H * 0.1),
    banner: (W, H, c) => keiBg(W, H, 'keib') + logo('kei', `left:${W * 0.04}px;top:${H * 0.34}px`, H * 0.32) + fit({ x: W * 0.33, y: H * 0.14, w: W * 0.62, h: H * 0.72, text: accent(c.head, '#00E5FF'), html: true, font: 'Anton', color: '#FF2E93', max: H * 0.4, valign: 'center' }),
    flag: (W, H) => box(0, 0, W, H, '', 'background:#FF2E93') + confetti(W, H, { n: 40, colors: ['#00E5FF', '#000', '#fff'], seed: 'keif' }) + fit({ x: W * 0.08, y: H * 0.14, w: W * 0.84, h: H * 0.4, text: 'KEI', font: 'Anton', color: '#000', max: W * 0.6, align: 'center', valign: 'center', style: `text-shadow:${W * 0.02}px ${W * 0.02}px 0 #00E5FF` }) + fit({ x: W * 0.1, y: H * 0.56, w: W * 0.8, h: H * 0.26, text: 'CHAOS\nWEEK', font: 'Archivo', weight: 900, stretch: '70%', color: '#fff', max: W * 0.24, align: 'center', valign: 'center', lh: 0.95 }),
  },
  'kei-chaos-flyer': {
    poster_small: (W, H, c) => keiBg(W, H, 'keifl') + fit({ x: W * 0.08, y: H * 0.08, w: W * 0.84, h: H * 0.42, text: accent(c.head, '#00E5FF'), html: true, font: 'Anton', color: '#fff', max: W * 0.25 }) + keiBikes(W, H, H * 0.52, H * 0.14) + fit({ x: W * 0.08, y: H * 0.7, w: W * 0.84, h: H * 0.1, text: c.sub, font: 'Archivo', weight: 600, color: '#FF2E93', max: W * 0.07, nowrap: false }) + logo('kei', `left:${W * 0.08}px;bottom:${H * 0.05}px`, H * 0.09),
    square: (W, H, c) => keiBg(W, H, 'keisq') + fit({ x: W * 0.08, y: H * 0.08, w: W * 0.84, h: H * 0.56, text: accent(c.head, '#00E5FF'), html: true, font: 'Anton', color: '#fff', max: W * 0.2 }) + logo('kei', `left:${W * 0.08}px;bottom:${H * 0.08}px`, H * 0.16),
  },
  'eierbal-festival': {
    poster_small: (W, H, c) => box(0, 0, W, H, '', 'background:radial-gradient(ellipse at 50% 20%, #8a1d2e 0%, #3a0610 75%)') + festivalStage(W, H, W * 0.05, H * 0.34, W * 0.9, H * 0.44, 's') + fit({ x: W * 0.08, y: H * 0.05, w: W * 0.84, h: H * 0.27, text: c.head, font: 'Playfair Display', weight: 800, color: '#F6E9D3', max: W * 0.2, align: 'center', valign: 'center', lh: 1 }) + logo('eierbal-festival', `left:${W * 0.25}px;bottom:${H * 0.05}px`, H * 0.11),
    banner: (W, H, c) => box(0, 0, W, H, '', 'background:linear-gradient(90deg, #3a0610 0%, #6D0F1E 50%, #3a0610 100%)') + box(0, H * 0.06, W, H * 0.015, '', 'background:#D4A54A') + box(0, H * 0.925, W, H * 0.015, '', 'background:#D4A54A') + logo('eierbal-festival', `left:${W * 0.04}px;top:${H * 0.34}px`, H * 0.32) + fit({ x: W * 0.36, y: H * 0.16, w: W * 0.44, h: H * 0.68, text: c.head, font: 'Playfair Display', weight: 700, color: '#F6E9D3', max: H * 0.26, valign: 'center', align: 'center', lh: 1.05 }) + svg(W * 0.97 - H * 0.64, H * 0.18, H * 0.64, H * 0.64, eierbal.vb, eierbal.svg({ seed: 'fb', id: 'ebfb', shadow: false })),
    flag: (W, H) => box(0, 0, W, H, '', 'background:#6D0F1E') + box(W * 0.06, H * 0.04, W * 0.88, H * 0.92, '', 'border:3px solid #D4A54A') + svg(W * 0.22, H * 0.12, W * 0.56, W * 0.56, eierbal.vb, eierbal.svg({ seed: 'ff', id: 'ebff', shadow: false })) + fit({ x: W * 0.1, y: H * 0.56, w: W * 0.8, h: H * 0.3, text: 'Eierbal\nFestival', font: 'Playfair Display', weight: 800, color: '#F6E9D3', max: W * 0.2, align: 'center', valign: 'center', lh: 1 }),
  },
  'eierbal-festival-flyer': {
    poster_small: (W, H, c) => box(0, 0, W, H, '', 'background:#F6E9D3') + box(0, 0, W, H * 0.5, '', 'background:radial-gradient(ellipse at 50% 10%, #8a1d2e 0%, #3a0610 80%)') + festivalStage(W, H, W * 0.1, H * 0.02, W * 0.8, H * 0.48, 'f') + fit({ x: W * 0.08, y: H * 0.54, w: W * 0.84, h: H * 0.25, text: c.head, font: 'Playfair Display', weight: 800, color: '#6D0F1E', max: W * 0.12, align: 'center', valign: 'center', lh: 1.05 }) + fit({ x: W * 0.08, y: H * 0.8, w: W * 0.84, h: H * 0.07, text: c.sub, font: 'Playfair Display', weight: 400, italic: true, color: '#6D0F1E', max: W * 0.06, align: 'center', valign: 'center' }) + grain(W, H, { opacity: 0.08, seed: 9 }),
    square: (W, H, c) => box(0, 0, W, H, '', 'background:#6D0F1E') + svg(W * 0.06, H * 0.12, W * 0.36, W * 0.36, eierbal.vb, eierbal.svg({ seed: 'fsq', id: 'ebfsq' })) + fit({ x: W * 0.46, y: H * 0.1, w: W * 0.46, h: H * 0.5, text: c.head, font: 'Playfair Display', weight: 800, color: '#F6E9D3', max: W * 0.1, valign: 'center', lh: 1.05 }) + fit({ x: W * 0.08, y: H * 0.7, w: W * 0.84, h: H * 0.16, text: c.sub, font: 'Playfair Display', italic: true, color: '#D4A54A', max: W * 0.07, align: 'center', valign: 'center' }),
  },
  'privacy-plus': {
    poster_vertical: (W, H, c) => hero(W, H, 'privacy-plus', c),
    billboard: (W, H, c) => wide(W, H, 'privacy-plus', c),
  },
  'ai-academy': {
    poster_vertical: (W, H, c) => hero(W, H, 'ai-academy', c),
    billboard: (W, H, c) => wide(W, H, 'ai-academy', c),
  },
};

// Fiets Vermist A/B/C en studentenoproepen: flyers met dezelfde lay-out in poster_small en square.
const FLYERS = {
  'fiets-vermist-a': { paper: '#f4f2ec', ink: '#151515', headFont: 'Caveat Brush', bodyFont: 'Caveat Brush', art: photocopyBike, strips: 'Bel 06-0000 0000', torn: [2, 5], tape: true, seed: 11 },
  'fiets-vermist-b': { paper: '#f7f6f1', ink: '#111', headFont: 'Archivo', headWeight: 900, headStretch: '62%', bodyFont: 'Caveat Brush', art: photocopyBike, strips: 'fiets? 06-0000 0000', torn: [0, 1, 6], tape: true, seed: 12 },
  'fiets-vermist-c': { paper: '#efede6', ink: '#141414', headFont: 'Caveat Brush', bodyFont: 'Courier Prime', art: miniEierbal, strips: 'Henk 06-0000 0000', torn: [3], tape: true, seed: 13 },
  'oproep-huisgenoot': { paper: '#fff27a', ink: '#1a1a1a', headFont: 'Archivo', headWeight: 900, headStretch: '70%', bodyFont: 'Archivo', bodyWeight: 500, strips: 'Kim 06-0000 0000', torn: [1, 4], grain: 0.12, seed: 21 },
  'oproep-bijles': { paper: '#fdfdfb', ink: '#1b2a6b', headFont: 'Caveat Brush', bodyFont: 'Caveat Brush', lined: true, strips: 'bijles 06-0000 0000', torn: [2], grain: 0.1, seed: 22 },
  'oproep-drummer': { paper: '#ff9ec7', ink: '#111', headFont: 'Anton', bodyFont: 'Courier Prime', strips: 'band 06-0000 0000', torn: [0, 3, 4], grain: 0.14, seed: 23 },
  'oproep-bank': { paper: '#bfe3ff', ink: '#0f2747', headFont: 'Archivo', headWeight: 800, bodyFont: 'Archivo', bodyWeight: 500, strips: 'bank 06-0000 0000', torn: [5], grain: 0.12, seed: 24, tape: true },
};
for (const [id, f] of Object.entries(FLYERS)) {
  const d = (W, H, c) => flyer(W, H, { ...f, head: c.head, body: c.body });
  DESIGNS[id] = { poster_small: d, square: d };
}

// Winkel-eigen uitingen (`shop-…`, scripts/ads/data.mjs): grijstinten, want elke zaak kleurt ze in het spel met een eigen
// tint (vertexkleur × textuur, src/lib/shopAds.js). Krijtbord = donker bord met lichte krijtletters; etalagebordje = wit
// papier met donkere letters (wordt gekleurd papier). Elk ontwerp een eigen letter en lay-out.
const CHALK = '#f4f4f0', CHALK_DIM = '#cfcfc8';
function chalkBoard(W, H, k) {
  let s = box(0, 0, W, H, '', 'background:radial-gradient(ellipse at 40% 35%, #3a3f3c 0%, #242826 55%, #1b1e1d 100%)');
  s += `<svg style="position:absolute;left:0;top:0;opacity:0.22" width="${W}" height="${H}"><filter id="ck${k.seed}"><feTurbulence type="fractalNoise" baseFrequency="0.035 0.6" numOctaves="2" seed="${k.seed}"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.35"/></filter><rect width="100%" height="100%" filter="url(#ck${k.seed})"/></svg>`;
  const m = W * 0.09, chalk = `filter:url(#cr${k.seed})`;
  s += `<svg width="0" height="0" style="position:absolute"><filter id="cr${k.seed}"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="${k.seed + 3}"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.3"/><feComposite in="SourceGraphic" operator="in"/></filter></svg>`;
  const headH = H * (k.headH ?? 0.26);
  s += fit({ x: m, y: H * 0.07, w: W - 2 * m, h: headH, text: k.head, font: k.font, weight: k.weight ?? 400, italic: k.italic, stretch: k.stretch, color: CHALK, max: W * 0.3, lh: 0.95, align: 'center', valign: 'center', upper: k.upper, style: chalk });
  let y = H * 0.07 + headH;
  s += svg(W * 0.2, y + H * 0.01, W * 0.6, H * 0.04, '0 0 100 10', `<path d="${k.rule ?? 'M2 6 C30 2 70 9 98 4'}" fill="none" stroke="${CHALK_DIM}" stroke-width="2.2" stroke-linecap="round"/>`, { style: chalk, par: 'none' });
  y += H * 0.07;
  const artH = k.art ? H * 0.16 : 0;
  s += fit({ x: m, y, w: W - 2 * m, h: H * 0.9 - y - artH, text: k.body, font: k.bodyFont ?? 'Caveat Brush', weight: k.bodyWeight ?? 400, stretch: k.bodyStretch, color: CHALK, max: W * 0.12, lh: 1.15, align: 'center', valign: 'center', style: chalk });
  if (k.art) s += svg(W * 0.3, H * 0.9 - artH, W * 0.4, artH, '0 0 100 60', k.art, { style: chalk });
  return s;
}
const doodle = {
  cup: `<g fill="none" stroke="${CHALK}" stroke-width="3" stroke-linecap="round"><path d="M30 20 H66 L62 52 H34 Z"/><path d="M66 26 C78 26 78 42 64 42"/><path d="M40 14 C38 8 44 6 42 2 M52 14 C50 8 56 6 54 2"/></g>`,
  glass: `<g fill="none" stroke="${CHALK}" stroke-width="3" stroke-linecap="round"><path d="M38 8 H62 L58 54 H42 Z"/><path d="M38 16 C44 10 56 10 62 16"/><path d="M62 22 C72 22 72 40 60 40"/></g>`,
  arrow: `<g fill="none" stroke="${CHALK}" stroke-width="3.2" stroke-linecap="round"><path d="M10 40 C30 10 60 50 88 22"/><path d="M76 18 L88 22 L84 34"/></g>`,
  tag: `<g fill="none" stroke="${CHALK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M22 28 L46 6 H70 V30 L46 54 Z"/><circle cx="60" cy="18" r="3"/></g>`,
  key: `<g fill="none" stroke="${CHALK}" stroke-width="3" stroke-linecap="round"><circle cx="30" cy="30" r="12"/><path d="M42 30 H82 M68 30 V42 M78 30 V40"/></g>`,
  wrench: `<g fill="none" stroke="${CHALK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M28 48 L54 22 C48 12 58 4 68 8 L62 16 L66 22 L74 20 L78 28 C72 36 64 34 60 30 L34 54 Z"/></g>`,
  gift: `<g fill="none" stroke="${CHALK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="28" y="24" width="44" height="30"/><path d="M24 24 H76 V16 H24 Z M50 16 V54 M50 16 C40 2 32 12 42 16 M50 16 C60 2 68 12 58 16"/></g>`,
  bike: `<g fill="none" stroke="${CHALK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="30" cy="38" r="13"/><circle cx="70" cy="38" r="13"/><path d="M30 38 L44 20 H62 L70 38 M44 20 L52 38 H30 M62 20 L58 14 H52"/></g>`,
  soup: `<g fill="none" stroke="${CHALK}" stroke-width="3" stroke-linecap="round"><path d="M24 30 H76 C76 46 66 54 50 54 C34 54 24 46 24 30 Z"/><path d="M38 22 C34 16 42 14 38 8 M50 22 C46 16 54 14 50 8 M62 22 C58 16 66 14 62 8"/></g>`,
  sun: `<g fill="none" stroke="${CHALK}" stroke-width="3" stroke-linecap="round"><circle cx="50" cy="30" r="12"/><path d="M50 6 V12 M50 48 V54 M26 30 H32 M68 30 H74 M33 13 L37 17 M63 43 L67 47 M67 13 L63 17 M37 43 L33 47"/></g>`,
  stars: `<g fill="${CHALK}"><path d="M20 30 l3 8 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1 z"/><path d="M50 14 l4 10 10 1 -8 7 3 10 -9 -5 -9 5 3 -10 -8 -7 10 -1 z"/><path d="M80 30 l3 8 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1 z"/></g>`,
};
const KRIJT = {
  dagmenu: { font: 'Caveat Brush', seed: 31, rule: 'M2 5 C25 9 55 1 98 6' },
  koffie: { font: 'Playfair Display', weight: 800, italic: true, seed: 32, art: doodle.cup, headH: 0.3 },
  lunch: { font: 'Anton', seed: 33, bodyFont: 'Archivo', bodyWeight: 600, bodyStretch: '75%', rule: 'M2 5 H98' },
  borrel: { font: 'Caveat Brush', seed: 34, art: doodle.glass },
  welkom: { font: 'Playfair Display', weight: 700, italic: true, seed: 35, art: doodle.stars },
  aanbieding: { font: 'Anton', seed: 36, upper: true, art: doodle.arrow },
  open: { font: 'Anton', seed: 37, headH: 0.34, bodyFont: 'Archivo', bodyWeight: 700, bodyStretch: '80%' },
  korting: { font: 'Anton', seed: 38, upper: true, headH: 0.22, bodyFont: 'Anton', bodyStretch: '90%', art: doodle.tag, rule: 'M2 4 C40 8 60 2 98 6' },
  nieuw: { font: 'Playfair Display', weight: 800, seed: 39, headH: 0.34, bodyFont: 'Playfair Display', bodyWeight: 400, art: doodle.stars },
  sleutel: { font: 'Caveat Brush', seed: 40, art: doodle.key, headH: 0.32 },
  repareren: { font: 'Archivo', weight: 900, stretch: '70%', upper: true, seed: 41, headH: 0.38, bodyFont: 'Caveat Brush', art: doodle.wrench },
  cadeaubon: { font: 'Playfair Display', weight: 700, italic: true, seed: 42, headH: 0.34, bodyFont: 'Caveat Brush', art: doodle.gift },
  zondag: { font: 'Anton', seed: 43, headH: 0.24, upper: true, bodyFont: 'Anton', bodyStretch: '85%', rule: 'M2 5 H98' },
  fietsen: { font: 'Caveat Brush', seed: 44, art: doodle.bike, headH: 0.26 },
  soep: { font: 'Playfair Display', weight: 800, seed: 45, headH: 0.36, art: doodle.soup },
  terras: { font: 'Anton', seed: 46, headH: 0.3, art: doodle.sun, bodyFont: 'Caveat Brush' },
  lunchtot: { font: 'Archivo', weight: 900, stretch: '70%', upper: true, seed: 47, headH: 0.24, bodyFont: 'Archivo', bodyWeight: 700, bodyStretch: '80%', rule: 'M2 5 H98' },
};
for (const [k, d] of Object.entries(KRIJT)) DESIGNS[`shop-krijt-${k}`] = { poster_vertical: (W, H, c) => chalkBoard(W, H, { ...d, head: c.head, body: c.body }) };

const INK = '#1c1c1c', MID = '#8a8a8a';
function shopSign(W, H, p) {
  const m = W * 0.08;
  let s = box(0, 0, W, H, '', 'background:#ffffff');
  if (p.frame) s += box(W * 0.04, W * 0.04, W * 0.92, H - W * 0.08, '', `border:${W * 0.012}px solid ${INK}`);
  if (p.band) s += box(0, H * p.band[0], W, H * p.band[1], '', `background:${MID}`);
  if (p.diag) s += `<svg style="position:absolute;left:0;top:0" width="${W}" height="${H}"><path d="M0 ${H * 0.62} L${W} ${H * 0.48} L${W} ${H * 0.6} L0 ${H * 0.74} Z" fill="${MID}"/></svg>`;
  const [hy, hh] = p.headBox ?? [0.1, 0.36];
  s += fit({ x: m, y: H * hy, w: W - 2 * m, h: H * hh, text: p.head, font: p.font, weight: p.weight ?? 400, italic: p.italic, stretch: p.stretch, color: p.headInk ?? INK, max: W * (p.headMax ?? 0.3), lh: 0.98, align: p.align ?? 'center', valign: 'center', upper: p.upper, ls: p.ls ?? 0 });
  const [by, bh] = p.bodyBox ?? [0.54, 0.34];
  s += fit({ x: m, y: H * by, w: W - 2 * m, h: H * bh, text: p.body, font: p.bodyFont ?? p.font, weight: p.bodyWeight ?? 400, italic: p.bodyItalic, color: p.bodyInk ?? INK, max: W * (p.bodyMax ?? 0.1), lh: 1.25, align: p.bodyAlign ?? p.align ?? 'center', valign: 'center', upper: p.bodyUpper, ls: p.bodyLs ?? 0 });
  if (p.art) s += svg(W * 0.3, H * 0.86, W * 0.4, H * 0.1, '0 0 100 40', p.art);
  return s + grain(W, H, { opacity: 0.06, seed: p.seed });
}
const RAAM_SHOP = {
  sale: { font: 'Anton', headMax: 0.45, headBox: [0.06, 0.42], diag: true, bodyFont: 'Archivo', bodyWeight: 800, bodyBox: [0.76, 0.18], seed: 41 },
  zondag: { font: 'Public Sans', weight: 800, band: [0.6, 0.02], bodyWeight: 500, seed: 42 },
  personeel: { font: 'Archivo', weight: 900, stretch: '70%', upper: true, frame: true, bodyWeight: 500, seed: 43 },
  tijden: { font: 'Playfair Display', weight: 700, headBox: [0.08, 0.16], headMax: 0.12, band: [0.27, 0.008], bodyFont: 'Courier Prime', bodyBox: [0.33, 0.55], bodyAlign: 'left', bodyMax: 0.11, seed: 44 },
  menu: { font: 'Playfair Display', weight: 900, italic: true, headBox: [0.06, 0.2], frame: true, bodyFont: 'Playfair Display', bodyBox: [0.3, 0.6], seed: 45 },
  collectie: { font: 'Playfair Display', weight: 400, italic: true, headBox: [0.18, 0.4], bodyFont: 'Space Grotesk', bodyWeight: 500, bodyUpper: true, bodyLs: 0.3, bodyBox: [0.66, 0.08], seed: 46 },
  pin: { font: 'Space Grotesk', weight: 700, bodyWeight: 400, art: `<rect x="30" y="4" width="40" height="28" rx="4" fill="none" stroke="${INK}" stroke-width="3"/><rect x="30" y="11" width="40" height="5" fill="${INK}"/><path d="M78 10 C84 16 84 22 78 28 M86 6 C94 14 94 24 86 32" fill="none" stroke="${MID}" stroke-width="3"/>`, seed: 47 },
  afhalen: { font: 'Caveat Brush', headMax: 0.36, bodyFont: 'Caveat Brush', bodyMax: 0.13, band: [0.48, 0.012], seed: 48 },
};
for (const [k, p] of Object.entries(RAAM_SHOP)) DESIGNS[`shop-raam-${k}`] = { poster_vertical: (W, H, c) => shopSign(W, H, { ...p, head: c.head, body: c.body }) };

export { plain };
