// Stadslichtkaart: lantaarns, gevel-/overspanningslampen en etalages verlichten 's avonds echt de straat en de gevels,
// zonder puntlampen. Idee en shaderopzet naar Grunn op scheuvels (look/src/city-light.ts, MIT-licentie,
// Copyright (c) 2026 de makers van Grunn op scheuvels), aangepast voor GTA Grunn: geen kaart over de hele stad maar een
// venster rond de camera (de stad is kilometers groot; 1 m per texel), vastgeklikt op het texelrooster zodat een
// verplaatsing van het venster niets aan het beeld verandert (geen kruipen of flikkeren).
// Pure logica (geen three): bronnen, venster, valfunctie en de GLSL-stukken. Three-kant: src/cityLight.js.
//
// Kaart (RGBA half float, van bovenaf): R = Σ sterkte, G/B = Σ (richting naar de lamp in xz, m) × sterkte,
// A = Σ (lamphoogte, m) × sterkte. Per beeldpunt wordt daaruit één gewogen 'gemiddelde lamp' gemaakt die via
// three's eigen RE_Direct meetelt (diffuus + glans, dus ook glimmende natte straten).

/** `?licht=0` = oud gedrag (geen stadslichtkaart, geen extra nachtdimming). */
export const parseLicht = (search = '') => new URLSearchParams(search).get('licht') !== '0';

export const CITY_LIGHT = Object.freeze({
  size: 768, // venster in m (vierkant)
  res: 768, // texels per zijde → 1 m per texel
  recentre: 160, // m van het midden voordat het venster verschuift
  edge: 60, // m uitvloeien naar de vensterrand
  /** Lichtkleur (lineair), ~3000 K LED zoals de Groninger binnenstad. */
  colour: [1.0, 0.72, 0.46],
  /** Sterkte bij volle nacht (× m.head van de dagcyclus); afgesteld op AgX-exposure 1 en de ?lucht-nacht. */
  gain: 6,
  /** Extra dimming van hemel/maan 's nachts (0..1) zodat de lampen het beeld dragen; zelfde mechanisme als de kerstsfeer. */
  nightDim: 0.5,
});

/** Bronsoorten: sterkte recht onder de lamp, bereik (m). */
export const SOURCE_KIND = Object.freeze({
  classic: { power: 1.0, reach: 14 },
  modern: { power: 1.25, reach: 18 },
  highway: { power: 1.7, reach: 24 },
  wall: { power: 0.8, reach: 12 },
  span: { power: 1.1, reach: 16 },
  shop: { power: 0.75, reach: 9 },
});
const HEAD = { classic: 4.8, modern: 5.9, highway: 8.9 }; // kophoogte boven de stoep (lib/lampStyles.js h + headY)
const ARM = { classic: 0, modern: 1.2, highway: 2.2 };

/** Soorten POI met een verlichte etalage/pui. */
export const LIT_POI = new Set(['shop', 'restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'bank', 'pharmacy', 'cinema', 'theatre']);

/**
 * Lichtbronnen uit de lantaarns (props.lampSites: {x, z, style, rot}), gevel- en overspanningslampen (city.props) en
 * verlichte zaken (city.pois). `groundAt(x, z)` = maaiveldhoogte. → [{x, y, z, power, reach, kind, lamp?}]
 */
export function citySources({ lamps = [], props = [], pois = [], groundAt = () => 0 } = {}) {
  const out = [];
  lamps.forEach((l, i) => {
    const st = HEAD[l.style] ? l.style : 'modern';
    const a = ARM[st], r = l.rot ?? 0;
    const x = l.x + a * Math.cos(r), z = l.z - a * Math.sin(r); // arm langs lokale +x, gedraaid om y
    out.push({ x, y: groundAt(l.x, l.z) + HEAD[st], z, ...SOURCE_KIND[st], kind: st, lamp: i });
  });
  for (const p of props) {
    if (p.kind === 'walllamp') {
      const x = p.x + (p.nx ?? 0) * 0.5, z = p.z + (p.nz ?? 0) * 0.5;
      out.push({ x, y: groundAt(p.x, p.z) + (p.hy ?? 4.5), z, ...SOURCE_KIND.wall, kind: 'wall' });
    } else if (p.kind === 'spanlamp') {
      out.push({ x: p.x, y: groundAt(p.x, p.z) + 5.6, z: p.z, ...SOURCE_KIND.span, kind: 'span' });
    }
  }
  for (const p of pois) {
    if (!LIT_POI.has(p.kind) || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
    out.push({ x: p.x, y: groundAt(p.x, p.z) + 2.2, z: p.z, ...SOURCE_KIND.shop, kind: 'shop' });
  }
  return out;
}

/** Venster rond (x, z), oorsprong (minX, minZ) vastgeklikt op het texelrooster. */
export function windowAt(x, z, { size = CITY_LIGHT.size, res = CITY_LIGHT.res } = {}) {
  const texel = size / res;
  const snap = (v) => Math.round((v - size / 2) / texel) * texel;
  return { minX: snap(x), minZ: snap(z), size, texel };
}

/** Moet het venster opschuiven? (null = nog geen venster) */
export function needsRecentre(win, x, z, recentre = CITY_LIGHT.recentre) {
  if (!win) return true;
  const cx = win.minX + win.size / 2, cz = win.minZ + win.size / 2;
  return Math.abs(x - cx) > recentre || Math.abs(z - cz) > recentre;
}

/** Bronnen die (met hun bereik) in het venster vallen. */
export const sourcesIn = (sources, win) => sources.filter((s) => s.power > 0
  && s.x + s.reach > win.minX && s.x - s.reach < win.minX + win.size && s.z + s.reach > win.minZ && s.z - s.reach < win.minZ + win.size);

/** Grondbijdrage van één bron op kwadratische afstand r2 (m²) — JS-tweeling van de bakshader. */
export function poolAt(r2, power, reach) {
  const q = r2 / (reach * reach);
  if (q >= 1) return 0;
  return power * 11 / (r2 + 11) * (1 - q) * (1 - q);
}

/**
 * Schaal voor hoogte boven/onder de kaart (JS-tweeling van de shader): `cr` = afstand² in xz tot de gewogen lamp,
 * `dy` = lamphoogte − hoogte van het punt. Hoger langs een gevel = dichter bij de lamp; boven de kap geen licht.
 */
export function heightScale(cr, dy) {
  const k = Math.min((cr + 11) / (cr + dy * dy + 1.2), 2.6);
  const t = Math.min(1, Math.max(0, (dy + 4.5) / 5.1)); // smoothstep(-4.5, 0.6, dy)
  return k * t * t * (3 - 2 * t);
}

/** Bakshader (GLSL3): instanced quads, één per bron, additief. */
export const BAKE_VS = /* glsl */ `precision highp float;
uniform vec4 uBox; in vec2 corner; in vec3 at; in vec2 how;
flat out vec3 vL; flat out vec2 vH; out vec2 vP;
void main(){ vec2 w = at.xz + corner * how.y; vP = w; vL = at; vH = how;
  gl_Position = vec4((w - uBox.xy) * uBox.zw * 2. - 1., 0., 1.); }`;
export const BAKE_FS = /* glsl */ `precision highp float;
flat in vec3 vL; flat in vec2 vH; in vec2 vP; out vec4 o;
void main(){ vec2 d = vL.xz - vP; float r = dot(d, d), q = r / (vH.y * vH.y); if (q >= 1.) discard;
  float e = vH.x * 11. / (r + 11.) * (1. - q) * (1. - q); o = vec4(e, d * e, vL.y * e); }`;

/** Declaraties (vóór lights_pars_begin). */
export const PARS_GLSL = /* glsl */ `
#ifndef GTA_CITY_LIGHT
#define GTA_CITY_LIGHT
uniform sampler2D uCityLight; uniform vec4 uCityBox; uniform vec4 uCityLamp; // box: minX, minZ, 1/size, randzone; lamp: rgb × sterkte, aan
#endif
`;

/** Aan het eind van lights_fragment_begin: één gewogen lamp per beeldpunt via RE_Direct. */
export const BEGIN_GLSL = /* glsl */ `
#if defined( RE_Direct ) && defined( GTA_CITY_LIGHT )
if ( uCityLamp.a > 0.5 ) {
  vec3 cP = cameraPosition + ( vec4( - vViewPosition, 0. ) * viewMatrix ).xyz;
  vec2 cUV = ( cP.xz - uCityBox.xy ) * uCityBox.z;
  vec2 cEd = min( cUV, 1. - cUV ) / ( uCityBox.w * uCityBox.z );
  float cFade = clamp( min( cEd.x, cEd.y ), 0., 1. );
  vec4 cL = cFade > 0. ? texture2D( uCityLight, cUV ) : vec4( 0. );
  if ( cL.r * cFade > .004 ) {
    vec3 cD = vec3( cL.g, cL.a - cP.y * cL.r, cL.b ) / cL.r; float cr = dot( cD.xz, cD.xz );
    float ck = min( ( cr + 11. ) / ( cr + cD.y * cD.y + 1.2 ), 2.6 ) * smoothstep( -4.5, .6, cD.y );
    IncidentLight cityLamp; cityLamp.visible = true;
    cityLamp.direction = normalize( ( viewMatrix * vec4( cD, 0. ) ).xyz );
    cityLamp.color = uCityLamp.rgb * ( cL.r * ck * cFade );
    RE_Direct( cityLamp, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  }
}
#endif
`;

/** Patcht de two three-chunks (idempotent). */
export function patchCityLightChunks(chunks) {
  if (!chunks.lights_pars_begin.includes('GTA_CITY_LIGHT')) chunks.lights_pars_begin = PARS_GLSL + chunks.lights_pars_begin;
  if (!chunks.lights_fragment_begin.includes('GTA_CITY_LIGHT')) chunks.lights_fragment_begin += BEGIN_GLSL;
  return chunks;
}
