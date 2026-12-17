// Schaduwcache van de zon (pure logica, geen three; three-kant: src/shadowCache.js).
//
// Idee (leuven.site): de schaduwkaart ligt vast in de wereld en wordt alleen opnieuw getekend als het schaduwdoel
// verspringt, de zon (frustum/lichtrichting) verandert of de geladen stad verandert. Bewegende werpers (speler, auto
// van de speler, politie, paard, treinen) staan niet in die statische kaart maar in een kleine tweede kaart rond de
// speler die elk frame getekend wordt; de shader neemt per pixel het minimum van beide (één zon = één schaduw).

/** ?shadowcache=0 = oud gedrag: één schaduwkaart die elk frame volledig wordt getekend (A/B). */
export function shadowCacheEnabled(search = typeof location === 'undefined' ? '' : location.search) {
  return new URLSearchParams(search).get('shadowcache') !== '0';
}

export const RECENTRE_M = 20; // m: het statische doel springt pas als de speler zo ver (per as) van het midden is
export const CENTRE_SNAP = 2; // m: nieuw midden op een 2 m-raster (zoals voorheen elk frame)
export const STATIC_PAD = 12; // m: statisch frustum zoveel groter dan GROUND_R (randen blijven ≥ GROUND_R − 8 m weg)
export const DYN_R = 80; // m: dynamische kaart ±80 m rond de speler
export const DYN_MAP = 1024; // texels
export const PROXY_K = 1; // grondproxy: statische diepte min 1σ (bij een 50/50-rand precies de achterste laag: geen extra gebouwschaduw)
export const DYN_FADE = 0.08; // deel van de dynamische kaart (per rand) waarover bewegende schaduwen uitdoven

/**
 * Midden van de statische schaduwkaart: blijft staan tot de speler meer dan `recentre` m (per as) afwijkt, springt
 * dan naar de spelerpositie (op het `snap`-raster). Geeft het (eventueel nieuwe) midden en of het verschoof.
 * @param {{x:number,z:number}|null} centre  huidig midden (null = nog geen)
 */
export function nextCentre(centre, x, z, recentre = RECENTRE_M, snap = CENTRE_SNAP) {
  if (centre && Math.abs(x - centre.x) <= recentre && Math.abs(z - centre.z) <= recentre) return { x: centre.x, z: centre.z, moved: false };
  return { x: Math.round(x / snap) * snap, z: Math.round(z / snap) * snap, moved: true };
}

/**
 * Sleutel van alles wat de inhoud van de statische kaart bepaalt behalve het midden: lichtrichting (offset),
 * frustum, bias en kaartgrootte. Getallen afgerond zodat floatruis geen hertekening geeft.
 */
export function shadowParamsKey(offset, cam, bias, normalBias, mapSize) {
  const r = (v) => Math.round(v * 1e4);
  return [r(offset.x), r(offset.y), r(offset.z), r(cam.left), r(cam.right), r(cam.top), r(cam.bottom), r(cam.near), r(cam.far),
    Math.round(bias * 1e9), r(normalBias), mapSize].join(',');
}

/**
 * Beslist per frame of de statische kaart opnieuw moet. Volgorde van de redenen = prioriteit van de melding.
 * @returns {{ redraw: boolean, reason: string|null }}
 */
export function redrawDecision({ dirty = null, moved = false, paramsChanged = false, contentChanged = false, enabledChanged = false }) {
  const reason = dirty ?? (enabledChanged ? 'kwaliteit' : paramsChanged ? 'zon' : moved ? 'doel' : contentChanged ? 'stad' : null);
  return { redraw: reason !== null, reason };
}

/** Uitdoving van de dynamische schaduw bij de kaartrand (JS-tweeling van de GLSL in shadowChunkPatch). */
export function dynEdgeFade(u, v, fade = DYN_FADE) {
  const e = Math.min(u, 1 - u, v, 1 - v);
  if (e <= 0) return 0;
  if (e >= fade) return 1;
  const t = e / fade;
  return t * t * (3 - 2 * t); // smoothstep
}

/** VSM-blurstraal van de dynamische kaart zodat de halfschaduw in meters even breed is als in de statische kaart. */
export function dynRadius(staticRadius, staticTexel, dynTexel) {
  return dynTexel > 0 ? staticRadius * staticTexel / dynTexel : staticRadius;
}

/**
 * Afbeelding dynamische kaart → statische kaart (beide orthografisch langs dezelfde lichtrichting): uv_s = uv_d·scale +
 * offset en dieptewaarde d_d = a·d_s + b. Voor de 'grondproxy': de dynamische kaart krijgt vóór de bewegende werpers de
 * (iets naar achteren geschoven) diepte van de statische kaart, zodat VSM achter een auto grond ziet in plaats van
 * leegte (anders lekt het licht door de halfschaduw en blijft er alleen een kern onder de auto over).
 * @param {{pos:number[],left:number,right:number,top:number,bottom:number,near:number,far:number}} s  statische camera
 * @param {typeof s} d  dynamische camera
 * @param {number[]} xAxis  rechts-as van de schaduwcamera's (wereld), @param {number[]} yAxis  boven-as,
 * @param {number[]} dir  kijkrichting (eenheid, van het licht af)
 * @param {boolean} reversed  omgekeerde dieptebuffer (1 = dichtbij)
 */
export function proxyMapping(s, d, xAxis, yAxis, dir, reversed) {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const dp = [d.pos[0] - s.pos[0], d.pos[1] - s.pos[1], d.pos[2] - s.pos[2]]; // Pd − Ps
  const ws = s.right - s.left, hs = s.top - s.bottom, wd = d.right - d.left, hd = d.top - d.bottom;
  const scale = [wd / ws, hd / hs];
  const offset = [(d.left + dot(dp, xAxis) - s.left) / ws, (d.bottom + dot(dp, yAxis) - s.bottom) / hs];
  const delta = -dot(dp, dir); // t_d = t_s + (Ps − Pd)·dir
  const tOf = (c, v) => (reversed ? c.far - v * (c.far - c.near) : c.near + v * (c.far - c.near));
  const vOf = (c, t) => (reversed ? (c.far - t) / (c.far - c.near) : (t - c.near) / (c.far - c.near));
  const b = vOf(d, tOf(s, 0) + delta), a = vOf(d, tOf(s, 1) + delta) - b;
  return { scale, offset, a, b };
}

const DIR_BEGIN = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )';
const LOOP_END = '#pragma unroll_loop_end';
const LIGHT_LINE = 'directionalLight = directionalLights[ i ];';
const SHADOW_RE = /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^\n]*\n/;
const RE_DIRECT_RE = /RE_Direct\( directLight[^\n]*\n/;

/**
 * Patcht three's `lights_fragment_begin`: bij precies twee zonnen met schaduw (zon = 0, dynamische hulpzon = 1)
 * krijgt zon 0 de schaduw min(statisch, dynamisch) en valt de lus voor de hulpzon (intensiteit 0) helemaal weg.
 * Zonder hulpzon (cache uit, lage kwaliteit) is de shader ongewijzigd. Gooit als three's tekst niet meer klopt.
 */
export function patchLightsChunk(src) {
  const a = src.indexOf(DIR_BEGIN);
  const b = a < 0 ? -1 : src.indexOf(LOOP_END, a);
  if (a < 0 || b < 0) throw new Error('shadowCache: lights_fragment_begin onbekend (directionele lus niet gevonden)');
  let part = src.slice(a, b);
  if (!part.includes(LIGHT_LINE) || !SHADOW_RE.test(part) || !RE_DIRECT_RE.test(part)) throw new Error('shadowCache: lights_fragment_begin onbekend (schaduwregel niet gevonden)');
  part = part.replace(LIGHT_LINE, `#if !( NUM_DIR_LIGHTS == 2 && NUM_DIR_LIGHT_SHADOWS == 2 && UNROLLED_LOOP_INDEX == 1 )\n\t\t${LIGHT_LINE}`);
  part = part.replace(SHADOW_RE, (line) => `#if NUM_DIR_LIGHTS == 2 && NUM_DIR_LIGHT_SHADOWS == 2 && UNROLLED_LOOP_INDEX == 0\n\t\tdirectLight.color *= ( directLight.visible && receiveShadow ) ? gtaSunShadow() : 1.0;\n\t\t#else\n\t\t${line}\t\t#endif\n`);
  part = part.replace(RE_DIRECT_RE, (line) => `${line}\t\t#endif\n`);
  return src.slice(0, a) + part + src.slice(b);
}

/** Voegt `gtaSunShadow()` toe aan three's `shadowmap_pars_fragment` (globale scope, na getShadow). */
export function patchShadowParsChunk(src, fade = DYN_FADE) {
  return `${src}
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHTS == 2 && NUM_DIR_LIGHT_SHADOWS == 2
	// schaduwcache (src/shadowCache.js): statische kaart (0) en bewegende werpers rond de speler (1), randen van 1 uitdovend
	float gtaSunShadow() {
		DirectionalLightShadow s0 = directionalLightShadows[ 0 ];
		DirectionalLightShadow s1 = directionalLightShadows[ 1 ];
		float st = getShadow( directionalShadowMap[ 0 ], s0.shadowMapSize, s0.shadowIntensity, s0.shadowBias, s0.shadowRadius, vDirectionalShadowCoord[ 0 ] );
		vec2 dc = vDirectionalShadowCoord[ 1 ].xy / vDirectionalShadowCoord[ 1 ].w;
		float edge = min( min( dc.x, 1.0 - dc.x ), min( dc.y, 1.0 - dc.y ) );
		float f = smoothstep( 0.0, ${fade.toFixed(4)}, edge );
		if ( f <= 0.0 ) return st;
		float dy = getShadow( directionalShadowMap[ 1 ], s1.shadowMapSize, s1.shadowIntensity, s1.shadowBias, s1.shadowRadius, vDirectionalShadowCoord[ 1 ] );
		return min( st, mix( 1.0, dy, f ) );
	}
#endif
`;
}
