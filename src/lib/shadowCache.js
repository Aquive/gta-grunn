// Schaduwcache van de zon (pure logica, geen three; three-kant: src/shadowCache.js).
//
// Idee (leuven.site): de schaduwkaart ligt vast in de wereld en wordt alleen opnieuw getekend als het schaduwdoel
// verspringt, de zon (frustum/lichtrichting) verandert of de geladen stad verandert. Bewegende werpers (speler, auto
// van de speler, politie, paard, treinen) staan niet in die statische kaart maar in een kleine tweede kaart rond de
// speler die elk frame getekend wordt; de shader neemt per pixel het minimum van beide (één zon = één schaduw).
// Soepel (fix-schaduwhik): groter statisch venster (2560², zelfde texeldichtheid), doel vooruit in de rijrichting,
// kleine lichtstappen gebundeld, en objecten die een tijdje bewegen tijdelijk in de dynamische laag.

import { GROUND_R } from './shadowFrustum.js';

/** ?shadowcache=0 = oud gedrag: één schaduwkaart die elk frame volledig wordt getekend (A/B). */
export function shadowCacheEnabled(search = typeof location === 'undefined' ? '' : location.search) {
  return new URLSearchParams(search).get('shadowcache') !== '0';
}

export const STATIC_MAP = 2560; // texels van de statische kaart (was 2048; ?shadowstatic=2048 = oude maat, A/B)
export const BASE_MAP = 2048; // texeldichtheid van GROUND_R + STATIC_PAD bij deze maat blijft gelijk
export const STATIC_PAD = 12; // m: bij BASE_MAP is het statische frustum zoveel groter dan GROUND_R
export const EDGE_MIN = GROUND_R - 8; // m: de statische rand ligt altijd minstens zo ver van de speler
export const CENTRE_SNAP = 2; // m: nieuw midden op een 2 m-raster (zoals voorheen elk frame)
export const LOOKAHEAD_S = 2.5; // s: het nieuwe midden ligt zoveel seconden vooruit in de rijrichting …
export const LEAD_FRAC = 0.8; // … maar per as hoogstens dit deel van RECENTRE (de speler start dan aan de achterkant)
export const VEL_TAU = 0.25; // s: afvlakking van de snelheidsschatting
export const TELEPORT_M = 60; // m in één frame: sprong (respawn, ?x=), snelheid terug naar 0
export const ZON_DELAY_MS = 4000; // ms: kleine lichtstap wachten op een andere hertekening (bundelen), hoogstens zo lang
export const ZON_MAX_DEG = 1; // °: grotere lichtstap (T, middernacht) meteen
export const SETTLE_FRAMES = 6; // frames zonder wijziging: een bewegend object ligt stil en gaat terug in de statische kaart
export const DYN_R = 80; // m: dynamische kaart ±80 m rond de speler
export const DYN_MAP = 1024; // texels
export const PROXY_K = 1; // grondproxy: statische diepte min 1σ (bij een 50/50-rand precies de achterste laag: geen extra gebouwschaduw)
export const DYN_FADE = 0.08; // deel van de dynamische kaart (per rand) waarover bewegende schaduwen uitdoven

/** ?shadowstatic=2048 = statische kaart op de oude maat (A/B); standaard STATIC_MAP. Alleen 1024..4096. */
export function staticMapSize(search = typeof location === 'undefined' ? '' : location.search) {
  const v = Number(new URLSearchParams(search).get('shadowstatic'));
  return Number.isInteger(v) && v >= 1024 && v <= 4096 ? v : STATIC_MAP;
}

/** Grondstraal van het statische frustum bij `mapSize` texels: zelfde texeldichtheid als (GROUND_R + STATIC_PAD) bij BASE_MAP. */
export const staticRadius = (mapSize = STATIC_MAP) => (GROUND_R + STATIC_PAD) * mapSize / BASE_MAP;

/** Hoe ver de speler (per as) van het midden mag voordat het doel springt: de rand blijft ≥ EDGE_MIN weg. */
export const recentreFor = (mapSize = STATIC_MAP) => Math.floor(staticRadius(mapSize) - EDGE_MIN);

export const RECENTRE_M = recentreFor(STATIC_MAP); // 85 m bij 2560² (was 20 m bij 2048²)

/**
 * Midden van de statische schaduwkaart: blijft staan tot de speler meer dan `recentre` m (per as) afwijkt, springt
 * dan naar de spelerpositie plus een voorsprong in de rijrichting (v·lookahead, per as hoogstens leadFrac·recentre),
 * op het `snap`-raster. Rijdend begint de speler zo aan de achterkant van het venster en duurt het tot de volgende
 * sprong (recentre + voorsprong) in plaats van recentre meter. Geeft het (eventueel nieuwe) midden en of het verschoof.
 * @param {{x:number,z:number}|null} centre  huidig midden (null = nog geen)
 */
export function nextCentre(centre, x, z, { vx = 0, vz = 0, recentre = RECENTRE_M, snap = CENTRE_SNAP, lookahead = LOOKAHEAD_S, leadFrac = LEAD_FRAC } = {}) {
  if (centre && Math.abs(x - centre.x) <= recentre && Math.abs(z - centre.z) <= recentre) return { x: centre.x, z: centre.z, moved: false };
  const max = Math.max(0, recentre * leadFrac - snap); // na afronden op het raster nog binnen recentre
  const lead = (v) => Math.max(-max, Math.min(max, v * lookahead));
  return { x: Math.round((x + lead(vx)) / snap) * snap, z: Math.round((z + lead(vz)) / snap) * snap, moved: true };
}

/**
 * Snelheidsschatting uit opeenvolgende posities (exponentieel afgevlakt). Een sprong van meer dan `teleport` m in één
 * frame (respawn, wisselen te voet/auto) zet de snelheid op 0.
 * @param {{x:number,z:number,vx:number,vz:number}|null} prev
 * @param {number} dt  s sinds de vorige meting
 */
export function trackVelocity(prev, x, z, dt, tau = VEL_TAU, teleport = TELEPORT_M) {
  if (!prev || !(dt > 0)) return { x, z, vx: prev?.vx ?? 0, vz: prev?.vz ?? 0 };
  const dx = x - prev.x, dz = z - prev.z;
  if (Math.hypot(dx, dz) > teleport) return { x, z, vx: 0, vz: 0 };
  const a = 1 - Math.exp(-dt / tau);
  return { x, z, vx: prev.vx + (dx / dt - prev.vx) * a, vz: prev.vz + (dz / dt - prev.vz) * a };
}

/** Hoek (graden) tussen twee lichtrichtingen (offsets zon − doel). */
export function lightAngleDeg(a, b) {
  const la = Math.hypot(a.x, a.y, a.z), lb = Math.hypot(b.x, b.y, b.z);
  if (!la || !lb) return 180;
  const c = (a.x * b.x + a.y * b.y + a.z * b.z) / (la * lb);
  return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
}

/**
 * Moet een uitgestelde lichtstap (reden 'zon') nu getekend worden? Kleine stappen wachten tot een andere hertekening
 * ze meeneemt of tot `maxDelay` ms; een grote stap (T, middernacht) gaat meteen.
 */
export function zonDue(ageMs, angleDeg, maxDelay = ZON_DELAY_MS, maxDeg = ZON_MAX_DEG) {
  return ageMs >= maxDelay || angleDeg > maxDeg;
}

/**
 * Herkent bewegende objecten in de statische kaart (vallende lantaarn, omvallende paal, bewegende brugval) aan
 * wijzigingen in opeenvolgende frames. Een eenmalige wijziging wacht één frame (dan 'stad', tenzij een andere
 * hertekening hem al meenam); verandert hetzelfde object het volgende frame weer, dan 'start' het: de aanroeper zet
 * het in de dynamische laag en tekent de statische kaart één keer zonder ('beweegt'). Na `settle` frames zonder
 * wijziging 'stopt' het: terug in de statische kaart, één hertekening ('stil'). Zo kost een val 2 hertekeningen
 * in plaats van één per frame.
 */
export function createMotionTracker(settle = SETTLE_FRAMES) {
  let pending = new Map(); // key → al meegenomen door een hertekening in het frame van de wijziging
  const moving = new Map(); // key → frames zonder wijziging
  return {
    moving,
    /**
     * @param {Iterable<any>} changed  sleutels die dit frame veranderden
     * @param {boolean} covered  er komt dit frame sowieso een hertekening (andere reden)
     * @returns {{ reason: string|null, start: any[], stop: any[] }}
     */
    step(changed, covered = false) {
      const start = [], stop = [], next = new Map();
      for (const k of changed) {
        if (moving.has(k)) moving.set(k, 0);
        else if (pending.has(k)) { moving.set(k, 0); start.push(k); }
        else next.set(k, covered);
      }
      let oneOff = false;
      for (const [k, cov] of pending) if (!moving.has(k) && !next.has(k) && !cov) oneOff = true;
      const changedSet = changed instanceof Set ? changed : new Set(changed);
      for (const [k, q] of moving) {
        if (changedSet.has(k)) continue;
        if (q + 1 >= settle) { moving.delete(k); stop.push(k); } else moving.set(k, q + 1);
      }
      pending = next;
      const reason = start.length ? 'beweegt' : stop.length ? 'stil' : oneOff ? 'stad' : null;
      return { reason, start, stop };
    },
    reset() { pending = new Map(); moving.clear(); },
  };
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
 * Duur per hertekening bijhouden per reden: { n, ms (som), max } + de laatste `keep` in `recent` ([reden, ms, calls]).
 */
export function recordRedraw(stats, reason, ms, calls, keep = 16) {
  const r = (stats.byReason[reason] ??= { n: 0, ms: 0, max: 0 });
  r.n++; r.ms = +(r.ms + ms).toFixed(2); r.max = +Math.max(r.max, ms).toFixed(2);
  stats.recent.push([reason, +ms.toFixed(2), calls]);
  if (stats.recent.length > keep) stats.recent.shift();
}

/**
 * Beslist per frame of de statische kaart opnieuw moet. Volgorde van de redenen = prioriteit van de melding.
 * @returns {{ redraw: boolean, reason: string|null }}
 */
export function redrawDecision({ dirty = null, moved = false, paramsChanged = false, contentChanged = false, enabledChanged = false, motion = null }) {
  const reason = dirty ?? (enabledChanged ? 'kwaliteit' : paramsChanged ? 'zon' : moved ? 'doel' : motion ?? (contentChanged ? 'stad' : null));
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

/**
 * Bovengrens (texels) van de VSM-blurstraal van de dynamische kaart. Gemeten (fix-vschaduw2): bij de berekende ~3,3
 * texel (2 × 25 cm / 15,6 cm) was de schaduw van de spelerauto vrijwel weg, bij 0,6–2,2 texel staat hij er goed.
 */
export const DYN_RADIUS_MAX = 2;

/** VSM-blurstraal van de dynamische kaart zodat de halfschaduw in meters even breed is als in de statische kaart (hoogstens DYN_RADIUS_MAX). */
export function dynRadius(staticRadius, staticTexel, dynTexel, max = DYN_RADIUS_MAX) {
  return Math.min(max, dynTexel > 0 ? staticRadius * staticTexel / dynTexel : staticRadius);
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
 * `call`: de aanroep (?schaduw=2 geeft normaal en lichtrichting mee, lib/shadowLevels.js); `cond`: wanneer (?schaduw=2:
 * alleen de zon, `LEVELS_COND`, want de bewegende werpers zitten dan in een laag).
 */
export function patchLightsChunk(src, call = 'gtaSunShadow()', cond = 'NUM_DIR_LIGHTS == 2 && NUM_DIR_LIGHT_SHADOWS == 2') {
  const a = src.indexOf(DIR_BEGIN);
  const b = a < 0 ? -1 : src.indexOf(LOOP_END, a);
  if (a < 0 || b < 0) throw new Error('shadowCache: lights_fragment_begin onbekend (directionele lus niet gevonden)');
  let part = src.slice(a, b);
  if (!part.includes(LIGHT_LINE) || !SHADOW_RE.test(part) || !RE_DIRECT_RE.test(part)) throw new Error('shadowCache: lights_fragment_begin onbekend (schaduwregel niet gevonden)');
  part = part.replace(LIGHT_LINE, `#if !( ${cond} && UNROLLED_LOOP_INDEX == 1 )\n\t\t${LIGHT_LINE}`);
  part = part.replace(SHADOW_RE, (line) => `#if ${cond} && UNROLLED_LOOP_INDEX == 0\n\t\tdirectLight.color *= ( directLight.visible && receiveShadow ) ? ${call} : 1.0;\n\t\t#else\n\t\t${line}\t\t#endif\n`);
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
