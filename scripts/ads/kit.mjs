// Bouwstenen voor de reclameposters (scripts/build-ads.mjs): HTML-hulpjes met absolute px-maten en SVG-motieven.
// Alles is deterministisch (vaste zaden), zodat dezelfde invoer dezelfde pixels geeft.

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Tekst met `\n` als harde regelovergang. */
export const lines = (s) => esc(s).replace(/\n/g, '<br>');
const r1 = (v) => Math.round(v * 10) / 10;

/** Pseudo-random (mulberry32) met vast zaad. */
export function rng(seed) {
  let a = typeof seed === 'number' ? seed : [...String(seed)].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Absoluut gepositioneerd blok (px). */
export const box = (x, y, w, h, inner = '', style = '') =>
  `<div style="position:absolute;left:${r1(x)}px;top:${r1(y)}px;width:${r1(w)}px;height:${r1(h)}px;${style}">${inner}</div>`;

/**
 * Tekstvak dat de lettergrootte verkleint tot de tekst past (zie FIT_SCRIPT in build-ads.mjs).
 * valign: start|center|end; align: left|center|right.
 */
export function fit({ x, y, w, h, text, font = 'Archivo', weight = 400, color = '#000', max = 100, min = 6, lh = 1, align = 'left', valign = 'start', upper = false, ls = 0, stretch = null, italic = false, style = '', html = false, nowrap = true }) {
  const jc = { start: 'flex-start', center: 'center', end: 'flex-end' }[valign];
  const inner = html ? text : lines(text);
  const fs = `font-family:'${font}';font-weight:${weight};${stretch ? `font-stretch:${stretch};` : ''}${italic ? 'font-style:italic;' : ''}line-height:${lh};letter-spacing:${ls}em;color:${color};text-align:${align};${upper ? 'text-transform:uppercase;' : ''}${nowrap ? 'white-space:nowrap;' : ''}`;
  return `<div class="fit" data-max="${r1(max)}" data-min="${min}" style="position:absolute;left:${r1(x)}px;top:${r1(y)}px;width:${r1(w)}px;height:${r1(h)}px;display:flex;flex-direction:column;justify-content:${jc};${style}"><div class="in" style="${fs}">${inner}</div></div>`;
}

/** Inline SVG in een vak; `par` = preserveAspectRatio. */
export const svg = (x, y, w, h, vb, content, { par = 'xMidYMid meet', style = '' } = {}) =>
  `<svg style="position:absolute;left:${r1(x)}px;top:${r1(y)}px;${style}" width="${r1(w)}" height="${r1(h)}" viewBox="${vb}" preserveAspectRatio="${par}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;

/** Papiertextuur/fotokopieerkorrel als SVG-filterlaag over het hele vlak (alleen kleine formaten; kost webp-bytes). */
export const grain = (W, H, { opacity = 0.12, freq = 0.9, seed = 3 } = {}) =>
  `<svg style="position:absolute;left:0;top:0;mix-blend-mode:multiply;opacity:${opacity}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><filter id="gr${seed}"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${seed}"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" filter="url(#gr${seed})"/></svg>`;

// ---------------------------------------------------------------------------------------------------------------
// Motieven: { vb, svg(p) } met p = kleuren/opties. Allemaal vlak en grafisch (silhouetten, pictogrammen, vlakken).

/** Omafiets (lijntekening). p: {c, sw, spokes} */
export const bike = {
  vb: '0 0 200 130',
  svg: ({ c = '#111', sw = 4, spokes = true, fill = 'none' } = {}) => {
    const sp = spokes ? [45, 157].map((cx) => Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return `<line x1="${cx}" y1="88" x2="${r1(cx + Math.cos(a) * 31)}" y2="${r1(88 + Math.sin(a) * 31)}"/>`;
    }).join('')).join('') : '';
    return `<g fill="${fill}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round">
<g stroke-width="${sw * 0.22}">${sp}</g>
<g stroke-width="${sw}"><circle cx="45" cy="88" r="33"/><circle cx="157" cy="88" r="33"/>
<path d="M12 80 A38 38 0 0 1 64 54"/><path d="M128 60 A38 38 0 0 1 190 74"/>
<path d="M45 88 L98 92 L86 42 M45 88 L88 48 M98 92 C110 70 124 55 143 50 M141 40 L147 60 L157 88 M141 40 L137 30 C131 26 123 27 117 31 M30 55 L84 52 M30 55 L45 88 M98 92 L108 106 M88 92 L98 92"/>
<path d="M74 38 L97 37" stroke-width="${sw * 1.6}"/><rect x="52" y="83" width="52" height="12" rx="6"/></g>
<circle cx="45" cy="88" r="3" fill="${c}"/><circle cx="157" cy="88" r="3" fill="${c}"/><circle cx="149" cy="47" r="4" fill="${c}"/></g>`;
  },
};

/** Fietser die tegen de wind in leunt (silhouet, sportfiets). */
export const cyclist = {
  vb: '0 0 200 140',
  svg: ({ c = '#fff', sw = 5 } = {}) => `<g fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round">
<g stroke-width="${sw}"><circle cx="45" cy="100" r="32"/><circle cx="158" cy="100" r="32"/>
<path d="M45 100 L98 102 L84 56 L145 52 L158 100 M98 102 L145 52 M45 100 L84 56 M145 52 L142 42 L152 40"/></g>
<g stroke-width="${sw * 2.2}"><path d="M84 46 L128 30"/><path d="M128 32 L150 44"/><path d="M84 46 L108 70 L100 100"/><path d="M84 46 L96 74 L90 98"/></g>
<circle cx="140" cy="20" r="11" fill="${c}" stroke="none"/></g>`,
};

/** Paard (silhouet), hoofd wat omlaag. */
export const horse = {
  vb: '0 0 220 160',
  svg: ({ c = '#10231a' } = {}) => `<g fill="${c}">
<path d="M60 60 C70 45 150 42 165 55 C178 64 176 88 165 95 C140 104 85 104 68 95 C55 88 52 70 60 60 Z"/>
<path d="M148 54 C162 42 178 44 188 58 L201 90 C204 99 197 104 190 100 L172 80 C167 73 160 72 152 74 Z"/>
<path d="M181 57 L184 45 L190 57 Z M175 56 L177 46 L183 56 Z"/>
<path d="M148 54 C156 46 166 42 178 46 L176 50 C166 48 158 52 152 58 Z"/>
<path d="M146 92 L154 93 L153 122 L156 148 L148 150 L147 123 Z M158 90 L166 90 L164 121 L168 147 L160 149 L158 121 Z"/>
<path d="M66 88 L82 92 L80 113 L84 147 L76 149 L73 116 L64 100 Z M82 92 L95 96 L92 116 L95 146 L88 148 L86 117 Z"/>
<path d="M60 62 C47 70 42 96 49 124 C53 112 55 92 63 76 Z"/></g>`,
};

/** Bovenlijf in pak met wapperende stropdas en haar (silhouet). p: {suit, tie, shirt} */
export const windBust = {
  vb: '0 0 200 220',
  svg: ({ suit = '#0b1830', tie = '#FFD42A', shirt = '#fff', head = '#0b1830' } = {}) => `
<path d="M0 220 C8 168 50 144 100 140 C150 144 192 168 200 220 Z" fill="${suit}"/>
<path d="M78 144 L100 196 L122 144 L112 140 L100 172 L88 140 Z" fill="${shirt}"/>
<rect x="88" y="104" width="24" height="40" fill="${head}"/>
<ellipse cx="100" cy="80" rx="30" ry="36" fill="${head}"/>
<path d="M70 74 C68 46 92 36 116 40 C132 42 146 46 160 42 C152 52 142 54 134 54 C148 58 158 58 170 55 C160 66 142 68 128 66 C124 58 110 54 96 56 C84 58 76 64 70 74 Z" fill="${head}"/>
<path d="M95 146 L105 146 L104 156 L96 156 Z" fill="${tie}"/>
<path d="M101 152 C122 150 140 138 160 144 C176 148 188 140 199 132 L197 148 C186 158 172 162 158 158 C140 152 122 162 100 160 Z" fill="${tie}"/>`,
};

/** Windstrepen (afgeronde lijnen). */
export const windLines = (W, H, { c = '#fff', n = 7, seed = 'wind', sw = 0.012, x0 = 0, x1 = 1, y0 = 0.1, y1 = 0.9, opacity = 1 } = {}) => {
  const R = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const y = (y0 + (y1 - y0) * (i + 0.5) / n + (R() - 0.5) * 0.04) * H;
    const a = (x0 + R() * (x1 - x0) * 0.45) * W, b = a + (0.25 + R() * 0.45) * (x1 - x0) * W;
    s += `<path d="M${r1(a)} ${r1(y)} C${r1(a + (b - a) * 0.4)} ${r1(y - H * 0.012)} ${r1(a + (b - a) * 0.7)} ${r1(y + H * 0.008)} ${r1(b)} ${r1(y)}"/>`;
  }
  return `<svg style="position:absolute;left:0;top:0;opacity:${opacity}" width="${W}" height="${H}"><g fill="none" stroke="${c}" stroke-width="${r1(Math.min(W, H) * sw)}" stroke-linecap="round">${s}</g></svg>`;
};

/** Eierbal: bol met paneerkorrel en glans. p: {seed, light} */
export const eierbal = {
  vb: '0 0 200 200',
  svg: ({ seed = 'eb', id = 'eb', shadow = true } = {}) => {
    const R = rng(seed);
    let dots = '';
    for (let i = 0; i < 260; i++) {
      const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 66;
      const x = 100 + Math.cos(a) * d, y = 100 + Math.sin(a) * d, r = 0.8 + R() * 1.8;
      dots += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${R() < 0.55 ? 'rgba(92,40,6,0.45)' : 'rgba(255,214,140,0.45)'}"/>`;
    }
    return `<defs><radialGradient id="${id}g" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="#F6C46A"/><stop offset="0.45" stop-color="#C87A28"/><stop offset="0.85" stop-color="#7A3A0C"/><stop offset="1" stop-color="#4A2006"/></radialGradient>
<radialGradient id="${id}s" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#000" stop-opacity="0.55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<clipPath id="${id}c"><circle cx="100" cy="100" r="70"/></clipPath></defs>
${shadow ? `<ellipse cx="100" cy="176" rx="74" ry="11" fill="url(#${id}s)"/>` : ''}
<circle cx="100" cy="100" r="70" fill="url(#${id}g)"/><g clip-path="url(#${id}c)">${dots}</g>
<ellipse cx="78" cy="70" rx="22" ry="13" fill="#fff" opacity="0.22" transform="rotate(-30 78 70)"/>`;
  },
};

/** Spotlicht: kegel van boven. */
export const spotCone = (W, H, { cx = 0.5, top = -0.05, bottom = 0.75, spread = 0.36, opacity = 0.32, id = 'spot' } = {}) =>
  `<svg style="position:absolute;left:0;top:0" width="${W}" height="${H}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${opacity}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><polygon points="${r1(W * (cx - 0.05))},${r1(H * top)} ${r1(W * (cx + 0.05))},${r1(H * top)} ${r1(W * (cx + spread))},${r1(H * bottom)} ${r1(W * (cx - spread))},${r1(H * bottom)}" fill="url(#${id})"/></svg>`;

/** Fluwelen sokkel (Eierbal Festival). */
export const pedestal = {
  vb: '0 0 200 160',
  svg: ({ velvet = '#6D0F1E', gold = '#D4A54A' } = {}) => `<defs><linearGradient id="pdv" x1="0" x2="1"><stop offset="0" stop-color="#2a0309"/><stop offset="0.35" stop-color="${velvet}"/><stop offset="0.6" stop-color="#8a1d2e"/><stop offset="1" stop-color="#2a0309"/></linearGradient></defs>
<rect x="45" y="20" width="110" height="140" fill="url(#pdv)"/><ellipse cx="100" cy="20" rx="55" ry="11" fill="#9a2a3c"/>
<rect x="45" y="28" width="110" height="5" fill="${gold}" opacity="0.9"/><rect x="40" y="150" width="120" height="10" fill="${gold}" opacity="0.8"/>`,
};

/** Retro radio. */
export const radio = {
  vb: '0 0 220 175',
  svg: ({ body = '#FF6A13', dark = '#13294B', cream = '#F6EBDD' } = {}) => {
    let holes = '';
    for (let y = 68; y <= 132; y += 8) for (let x = 38; x <= 102; x += 8) if ((x - 70) ** 2 + (y - 100) ** 2 < 34 * 34) holes += `<circle cx="${x}" cy="${y}" r="2.6"/>`;
    let ticks = '';
    for (let i = 0; i <= 14; i++) ticks += `<line x1="${132 + i * 4}" y1="66" x2="${132 + i * 4}" y2="${i % 2 ? 70 : 73}"/>`;
    return `<path d="M60 44 C60 18 160 18 160 44" fill="none" stroke="${dark}" stroke-width="7" stroke-linecap="round"/>
<line x1="186" y1="44" x2="214" y2="4" stroke="${dark}" stroke-width="3" stroke-linecap="round"/><circle cx="214" cy="4" r="4" fill="${dark}"/>
<rect x="8" y="40" width="204" height="128" rx="20" fill="${body}"/><rect x="8" y="148" width="204" height="20" rx="10" fill="#000" opacity="0.12"/>
<circle cx="70" cy="100" r="40" fill="${cream}"/><g fill="${dark}">${holes}</g>
<rect x="126" y="58" width="72" height="34" rx="5" fill="${dark}"/><g stroke="${cream}" stroke-width="1.2">${ticks}</g>
<line x1="160" y1="61" x2="160" y2="89" stroke="${body}" stroke-width="2.5"/><text x="162" y="88" font-family="Anton" font-size="13" fill="${cream}" text-anchor="middle" dx="12">050</text>
<circle cx="142" cy="128" r="14" fill="${dark}"/><circle cx="182" cy="128" r="14" fill="${dark}"/><circle cx="142" cy="128" r="5" fill="${cream}"/><circle cx="182" cy="128" r="5" fill="${cream}"/>`;
  },
};

/** Skyline met Martinitoren en trapgevels (silhouet). */
export const skyline = {
  vb: '0 0 300 120',
  svg: ({ c = '#13294B' } = {}) => `<g fill="${c}">
<path d="M0 120 L0 92 L10 92 L10 84 L18 84 L18 76 L26 84 L34 84 L34 92 L44 92 L44 120 Z"/>
<path d="M46 120 L46 86 L54 78 L62 86 L62 120 Z M64 120 L64 96 L90 96 L90 120 Z M92 120 L92 82 L98 82 L98 76 L104 70 L110 76 L110 82 L116 82 L116 120 Z"/>
<path d="M118 120 L118 98 L136 98 L136 120 Z"/>
<path d="M140 120 L140 58 L160 58 L160 120 Z M142.5 58 L142.5 42 L157.5 42 L157.5 58 Z M145 42 L145 30 L155 30 L155 42 Z M146.5 30 C146.5 22 153.5 22 153.5 30 Z M149.2 24 L150 4 L150.8 24 Z"/>
<path d="M164 120 L164 90 L172 90 L172 82 L180 74 L188 82 L188 90 L196 90 L196 120 Z M198 120 L198 100 L222 100 L222 120 Z M224 120 L224 84 L232 76 L240 84 L240 120 Z"/>
<path d="M242 120 L242 94 L250 94 L250 86 L258 78 L266 86 L266 94 L274 94 L274 120 Z M276 120 L276 98 L300 98 L300 120 Z"/></g>`,
};

/** Wolk (cirkels). */
export const cloud = (cx, cy, s, fill) => `<g fill="${fill}"><circle cx="${cx - 20 * s}" cy="${cy + 4 * s}" r="${18 * s}"/><circle cx="${cx}" cy="${cy - 8 * s}" r="${24 * s}"/><circle cx="${cx + 24 * s}" cy="${cy + 2 * s}" r="${19 * s}"/><rect x="${cx - 38 * s}" y="${cy + 4 * s}" width="${80 * s}" height="${18 * s}" rx="${9 * s}"/></g>`;

/** Zonnepaneel onder een regenwolk, zon erachter. */
export const solar = {
  vb: '0 0 200 170',
  svg: ({ panel = '#1d3b66', line = '#8fb6e8', cloudC = '#8a939e', sun = '#FFC928', rain = '#6c8fb5' } = {}) => {
    const P = [[28, 150], [150, 150], [178, 100], [56, 100]];
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    let g = '';
    for (let i = 1; i < 6; i++) { const a = lerp(P[0], P[1], i / 6), b = lerp(P[3], P[2], i / 6); g += `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`; }
    for (let i = 1; i < 4; i++) { const a = lerp(P[0], P[3], i / 4), b = lerp(P[1], P[2], i / 4); g += `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`; }
    let rr = '';
    const R = rng('rain-solar');
    for (let i = 0; i < 26; i++) { const x = 30 + R() * 150, y = 52 + R() * 50; rr += `<line x1="${r1(x)}" y1="${r1(y)}" x2="${r1(x - 5)}" y2="${r1(y + 14)}"/>`; }
    return `<circle cx="146" cy="30" r="20" fill="${sun}"/>
${cloud(108, 36, 1.3, cloudC)}${cloud(62, 46, 0.9, '#9aa3ad')}
<g stroke="${rain}" stroke-width="2" stroke-linecap="round" opacity="0.85">${rr}</g>
<polygon points="${P.map((p) => p.join(',')).join(' ')}" fill="${panel}"/><g stroke="${line}" stroke-width="1.4">${g}</g>
<polygon points="${P.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#cfd8e3" stroke-width="3"/>
<path d="M70 150 L66 168 M140 150 L144 168" stroke="#cfd8e3" stroke-width="4"/>`;
  },
};

/** Smartphone met betaal-app. */
export const phone = {
  vb: '0 0 120 220',
  svg: ({ purple = '#5B2BD9', mint = '#6EF0C2', amount = '€ 249,-', when = 'Betalen in: 2091' } = {}) => `<rect x="4" y="4" width="112" height="212" rx="16" fill="#111"/><rect x="10" y="12" width="100" height="196" rx="10" fill="#fff"/>
<rect x="45" y="16" width="30" height="6" rx="3" fill="#111"/>
<rect x="10" y="12" width="100" height="62" rx="10" fill="${purple}"/><rect x="10" y="60" width="100" height="14" fill="${purple}"/>
<text x="20" y="40" font-family="Space Grotesk" font-weight="700" font-size="12" fill="#fff">EemPay</text>
<text x="20" y="62" font-family="Space Grotesk" font-weight="700" font-size="19" fill="#fff">${amount}</text>
<text x="20" y="96" font-family="Space Grotesk" font-size="8" fill="#555">${when}</text>
<rect x="20" y="104" width="80" height="6" rx="3" fill="#eee"/><rect x="20" y="104" width="6" height="6" rx="3" fill="${mint}"/>
<text x="20" y="128" font-family="Space Grotesk" font-size="7.5" fill="#777">Rente</text><text x="100" y="128" font-family="Space Grotesk" font-size="7.5" fill="#777" text-anchor="end">later</text>
<text x="20" y="142" font-family="Space Grotesk" font-size="7.5" fill="#777">Zorgen</text><text x="100" y="142" font-family="Space Grotesk" font-size="7.5" fill="#777" text-anchor="end">later</text>
<rect x="20" y="168" width="80" height="24" rx="12" fill="${mint}"/><text x="60" y="184" font-family="Space Grotesk" font-weight="700" font-size="9" fill="#1b0b45" text-anchor="middle">Later betalen</text>`,
};

/** Plattegrond van een kamer van 2 × 3 m met een bed dat bijna alles vult. */
export const floorplan = {
  vb: '0 0 200 270',
  svg: ({ ink = '#2F4A3A', soft = '#A9C2A5', paper = '#F3EDE1' } = {}) => `<g fill="none" stroke="${ink}">
<rect x="40" y="40" width="120" height="180" stroke-width="7" fill="${paper}"/>
<rect x="46" y="46" width="108" height="150" fill="${soft}" stroke-width="1.5"/><rect x="54" y="52" width="92" height="26" rx="6" fill="${paper}" stroke-width="1.5"/>
<path d="M46 96 L154 96" stroke-width="1.2"/>
<path d="M100 40 L140 40" stroke="${paper}" stroke-width="8"/><path d="M100 36.5 L140 36.5 M100 43.5 L140 43.5" stroke-width="1.5"/>
<path d="M118 220 L156 220" stroke="${paper}" stroke-width="8"/><path d="M118 220 L118 196 A24 24 0 0 1 142 220" stroke-width="1.2" stroke-dasharray="3 2"/>
<path d="M22 40 L22 220 M16 40 L28 40 M16 220 L28 220 M40 246 L160 246 M40 240 L40 252 M160 240 L160 252" stroke-width="1.2"/></g>
<g font-family="Playfair Display" font-size="11" fill="${ink}"><text x="100" y="262" text-anchor="middle">2,00 m</text><text x="14" y="134" text-anchor="middle" transform="rotate(-90 14 130)">3,00 m</text><text x="120" y="30" text-anchor="middle" font-style="italic" font-size="9">raam</text></g>`,
};

/** Vriendelijk techpersonage met één camera-oog. */
export const privacyBot = {
  vb: '0 0 200 210',
  svg: ({ body = '#8EC9F2', ink = '#0d1b2a' } = {}) => `<line x1="100" y1="30" x2="100" y2="10" stroke="${ink}" stroke-width="4"/><circle cx="100" cy="8" r="6" fill="${body}" stroke="${ink}" stroke-width="3"/>
<rect x="30" y="30" width="140" height="130" rx="44" fill="${body}"/><rect x="48" y="52" width="104" height="82" rx="30" fill="#fff"/>
<circle cx="78" cy="88" r="8" fill="${ink}"/>
<circle cx="124" cy="88" r="17" fill="${ink}"/><circle cx="124" cy="88" r="10" fill="#21415f"/><circle cx="124" cy="88" r="5" fill="#000"/><circle cx="119" cy="83" r="3.5" fill="#fff" opacity="0.9"/>
<circle cx="146" cy="68" r="3" fill="#e5383b"/>
<path d="M78 112 Q100 128 122 112" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>
<rect x="70" y="168" width="60" height="40" rx="12" fill="${body}"/><rect x="88" y="178" width="24" height="20" rx="4" fill="#fff"/><path d="M93 178 V172 a7 7 0 0 1 14 0 V178" fill="none" stroke="#fff" stroke-width="3"/>`,
};

/** Scherm met netwerk en timer (AI Academy). */
export const aiScreen = {
  vb: '0 0 240 170',
  svg: ({ frame = '#C0C6D0', bg = '#1a0b36', glow = '#B793FF', timer = '45:00' } = {}) => {
    const R = rng('ai-net');
    const nodes = Array.from({ length: 16 }, () => [24 + R() * 192, 22 + R() * 70]);
    let l = '';
    nodes.forEach((a, i) => nodes.slice(i + 1).forEach((b) => { if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 56) l += `<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`; }));
    return `<rect x="4" y="4" width="232" height="140" rx="8" fill="${frame}"/><rect x="12" y="12" width="216" height="124" rx="4" fill="${bg}"/>
<g stroke="${glow}" stroke-width="0.8" opacity="0.6">${l}</g><g fill="${glow}">${nodes.map((n) => `<circle cx="${r1(n[0])}" cy="${r1(n[1])}" r="2.4"/>`).join('')}</g>
<text x="120" y="128" font-family="Space Grotesk" font-weight="700" font-size="30" fill="#fff" text-anchor="middle">${timer}</text>
<path d="M104 144 L98 164 L142 164 L136 144 Z" fill="${frame}"/>`;
  },
};

/** Certificaatzegel. */
export const seal = {
  vb: '0 0 120 150',
  svg: ({ c = '#C0C6D0', ribbon = '#4B1D8F', text = 'AI' } = {}) => {
    const pts = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, r = i % 2 ? 46 : 52; return `${r1(60 + Math.cos(a) * r)},${r1(58 + Math.sin(a) * r)}`; }).join(' ');
    return `<path d="M36 90 L24 146 L44 134 L56 148 L60 96 Z M84 90 L96 146 L76 134 L64 148 L60 96 Z" fill="${ribbon}"/><polygon points="${pts}" fill="${c}"/><circle cx="60" cy="58" r="38" fill="none" stroke="#fff" stroke-width="2"/>
<text x="60" y="70" font-family="Space Grotesk" font-weight="700" font-size="30" fill="${ribbon}" text-anchor="middle">${text}</text>`;
  },
};

/** Confetti (KEI). */
export const confetti = (W, H, { n = 70, colors = ['#FF2E93', '#00E5FF', '#fff'], seed = 'kei', size = 0.018 } = {}) => {
  const R = rng(seed);
  let s = '';
  const u = Math.min(W, H) * size;
  for (let i = 0; i < n; i++) {
    const x = R() * W, y = R() * H, c = colors[Math.floor(R() * colors.length)], a = Math.round(R() * 180), k = R();
    s += k < 0.6 ? `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(u * 1.6)}" height="${r1(u * 0.7)}" fill="${c}" transform="rotate(${a} ${r1(x)} ${r1(y)})"/>` : `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(u * 0.5)}" fill="${c}"/>`;
  }
  return `<svg style="position:absolute;left:0;top:0" width="${W}" height="${H}">${s}</svg>`;
};

/** Gemeentelijk pictogram (blauw bord met wit symbool): kind = fiets|pijlen|hek|kalender. */
export const pictogram = {
  vb: '0 0 100 100',
  svg: ({ kind = 'fiets', bg = '#1F4E8C', fg = '#fff' } = {}) => {
    const sym = {
      fiets: `<g fill="none" stroke="${fg}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="29" cy="62" r="14"/><circle cx="71" cy="62" r="14"/><path d="M29 62 L44 40 L62 40 L71 62 M44 40 L52 62 L62 40 M40 34 L50 34 M60 40 L58 32 L66 32"/></g>`,
      pijlen: `<g fill="${fg}"><path d="M10 50 L34 30 L34 42 L48 42 L48 58 L34 58 L34 70 Z"/><path d="M90 50 L66 30 L66 42 L52 42 L52 58 L66 58 L66 70 Z"/></g>`,
      hek: `<g><rect x="12" y="34" width="76" height="20" fill="${fg}"/><path d="M20 34 L32 34 L22 54 L12 54 Z M44 34 L56 34 L46 54 L34 54 Z M68 34 L80 34 L70 54 L58 54 Z" fill="#C8102E"/><rect x="18" y="54" width="6" height="30" fill="${fg}"/><rect x="76" y="54" width="6" height="30" fill="${fg}"/></g>`,
      kalender: `<g fill="none" stroke="${fg}" stroke-width="5"><rect x="20" y="26" width="60" height="56" rx="4"/><path d="M20 42 L80 42 M34 18 L34 32 M66 18 L66 32"/></g><text x="50" y="74" font-family="Public Sans" font-weight="800" font-size="20" fill="${fg}" text-anchor="middle">1998</text>`,
    }[kind];
    return `<rect x="0" y="0" width="100" height="100" rx="10" fill="${bg}"/>${sym}`;
  },
};

/** Lucht met wolkenbanden (Ome Loeks, Gronings landschap). */
export const groningerLucht = {
  vb: '0 0 300 200',
  svg: ({ top = '#7d8a8a', bottom = '#efe6cf', land = '#1F3B2D', field = '#3c5a3f', id = 'gl' } = {}) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="0.75" stop-color="${bottom}"/></linearGradient><filter id="${id}b"><feGaussianBlur stdDeviation="4"/></filter></defs>
<rect width="300" height="200" fill="url(#${id})"/>
<g fill="#fff" opacity="0.35" filter="url(#${id}b)"><ellipse cx="70" cy="50" rx="70" ry="14"/><ellipse cx="210" cy="36" rx="90" ry="12"/><ellipse cx="160" cy="90" rx="110" ry="10"/></g>
<g fill="#4d5757" opacity="0.25" filter="url(#${id}b)"><ellipse cx="240" cy="70" rx="60" ry="9"/><ellipse cx="60" cy="20" rx="80" ry="8"/></g>
<rect y="150" width="300" height="50" fill="${field}"/><path d="M0 150 L300 150 L300 154 C220 152 120 156 0 153 Z" fill="${land}"/>
<g stroke="${land}" stroke-width="0.8" opacity="0.6"><line x1="0" y1="162" x2="300" y2="158"/><line x1="0" y1="174" x2="300" y2="168"/><line x1="0" y1="190" x2="300" y2="182"/></g>
<g fill="${land}"><rect x="252" y="128" width="3" height="23"/><ellipse cx="253.5" cy="128" rx="10" ry="8"/><rect x="266" y="136" width="2" height="15"/><ellipse cx="267" cy="136" rx="6" ry="5"/></g>`,
};

/** Regenstrepen over een vlak. */
export const rainLines = (W, H, { c = 'rgba(255,255,255,0.35)', n = 60, seed = 'rain', slant = 0.25, len = 0.06, sw = 0.003 } = {}) => {
  const R = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) { const x = R() * W * 1.1, y = R() * H, l = len * H * (0.6 + R() * 0.8); s += `<line x1="${r1(x)}" y1="${r1(y)}" x2="${r1(x - l * slant)}" y2="${r1(y + l)}"/>`; }
  return `<svg style="position:absolute;left:0;top:0" width="${W}" height="${H}"><g stroke="${c}" stroke-width="${r1(Math.max(1, Math.min(W, H) * sw))}" stroke-linecap="round">${s}</g></svg>`;
};

/** Stukje plakband. */
export const tape = (x, y, w, h, rot, c = 'rgba(232,222,190,0.75)') =>
  `<div style="position:absolute;left:${r1(x)}px;top:${r1(y)}px;width:${r1(w)}px;height:${r1(h)}px;background:${c};transform:rotate(${rot}deg);box-shadow:0 0 1px rgba(0,0,0,0.15)"></div>`;

/** Afscheurstrookjes onderaan een flyer: n stroken met verticale tekst. */
export function tearStrips(W, H, { n = 8, text = 'tel. 06-0000 0000', font = 'Courier Prime', color = '#111', y = 0.82, torn = [] } = {}) {
  const sw = W / n, top = H * y, h = H - top;
  let s = '';
  for (let i = 0; i < n; i++) {
    if (torn.includes(i)) { s += box(i * sw, top, sw, h, '', 'background:rgba(0,0,0,0.0)'); continue; }
    s += box(i * sw, top, sw, h, `<div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-90deg);white-space:nowrap;font-family:'${font}';font-size:${r1(Math.min(sw * 0.36, (h * 0.92) / (text.length * 0.6)))}px;color:${color}">${esc(text)}</div>`, `border-left:${i ? `${Math.max(1, W / 400)}px dashed rgba(0,0,0,0.45)` : 'none'};overflow:hidden`);
  }
  return s;
}
