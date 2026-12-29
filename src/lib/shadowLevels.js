// Zonschaduw in lagen met contact-hardening (?schaduw=2; pure logica + GLSL, three-kant: src/shadowLevels.js).
//
// Opzet naar Volta (Barcelona; https://github.com/jcllobet/volta, docs/LIGHT.md "Shadows that are kept",
// src/light/kept.js en de schaduwdelen van src/light/chunks.js), aangepast en sterk vereenvoudigd:
// - twee gecachete statische dieptekaarten dichtbij (±40 m, ~4 cm/texel) en midden (±130 m, ~13 cm) in één
//   depth-array-textuur (sampler2DArrayShadow: één texture unit), plus een reservelaag om in te tekenen;
//   daarbuiten de bestaande VSM-kaart (src/shadowCache.js);
// - de kaarten liggen op een vast texelrooster in lichtruimte: na verschuiven klopt elke texel met de vorige kaart,
//   er verspringt niets; opnieuw tekenen na ~1/5 halve breedte, verdeeld over frames (tegels), wissel als hij af is;
// - de shader leidt de coördinaten af uit de bestaande schaduwcoördinaat van de zon (affiene afbeelding, zelfde
//   lichtrichting): geen extra varyings;
// - contact-hardening: 4 taps; zijn ze het eens, klaar (de meeste pixels). Anders een grove werperafstand uit
//   vergelijkingen op 2 en 8 m richting de zon (2 plekken × 2) en een zachte blik van 4 taps met een straal die
//   met die afstand groeit: scherp aan de voet, zachter naar de punt; alleen in de laag dichtbij (midden = 2 PCF-taps,
//   geschrapt voor het GPU-budget). Vlakken van de zon af: alleen de VSM-kaart.
//
//   MIT License
//   Copyright (c) 2026 jcllobet
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
//   documentation files (the "Software"), to deal in the Software without restriction, including without limitation
//   the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
//   to permit persons to whom the Software is furnished to do so, subject to the following conditions:
//   The above copyright notice and this permission notice shall be included in all copies or substantial portions
//   of the Software.
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
//   THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
//   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
//   CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
//   DEALINGS IN THE SOFTWARE.

import { shadowFrustum } from './shadowFrustum.js';
import { proxyMapping } from './shadowCache.js';

/** ?schaduw=2 = lagen + contact-hardening; zonder (of iets anders) = oude schaduw, ongewijzigd. */
export function schaduwLevelsOn(search = typeof location === 'undefined' ? '' : location.search) {
  return new URLSearchParams(search).get('schaduw') === '2';
}

/**
 * Lagen: halve breedte (m), texels, `go` = opnieuw tekenen na dit deel van de halve breedte, `lead` = s vooruit in de
 * rijrichting (hoogstens `go`·half), `tiles` = K×K tegels (één per frame).
 * Eén tegel per kaart (fix-vschaduw2): de draw calls van een tegel zijn vooral dezelfde grote (Batched/Instanced)
 * meshes, dus 2×2 tegels kostte ~4× zoveel calls als één keer het hele vlak (~62 tegen ~65). Met één tegel en iets
 * later hertekenen (10 m / 39 m) is het bij 50 km/u ~2 calls per frame in plaats van ~10.
 */
export const LEVELS = [
  { name: 'dichtbij', half: 40, size: 2048, go: 0.25, lead: 0.6, tiles: 1 },
  { name: 'midden', half: 130, size: 2048, go: 0.3, lead: 2, tiles: 1 },
];
/**
 * Dynamische laag (bewegende werpers: speler, spelerauto, politie, treinen, ...): elk frame helemaal, rond de speler,
 * op het texelrooster (geen kruipende randen). Vervangt de VSM-hulpzon 'zon-dynamisch': één sampler en de VSM-blur
 * minder, en PCF met contact-hardening onder voeten en banden.
 */
export const DYN_LEVEL = { name: 'dynamisch', half: 80, size: 2048 };
// lagen: per niveau de getekende + de klaargezette voor de volgende zonstand (zonstap over frames), daarna de dynamische
export const SLOTS = LEVELS.length * 2 + 1;
export const DYN_SLOT = SLOTS - 1;
export const PREP_MAX_FRAMES = 40; // zonstap: zijn de lagen dan nog niet klaar, dan toch meteen (zoals voorheen)
// zonstap groter dan dit (T, middernacht, datum): meteen alles. Kleiner (lopende klok: zonDue vuurt bij > 1° of na 4 s):
// eerst de lagen klaarzetten. Gemeten: met de klok lopen er per keer ~1–3° op.
export const ZON_JUMP_DEG = 5;
export const Z_SNAP = 16; // m: diepte-as op een grof raster (alleen voor een stabiel frustum)
export const Z_PAD = 8; // m: speling op near/far voor dat raster
export const TELEPORT_HALVES = 3; // verder dan 3 halve breedtes van het midden: meteen helemaal opnieuw

const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Assen van een schaduwcamera die vanaf `off` (licht − doel) naar het doel kijkt met wereld-omhoog (zoals three's lookAt). */
export function lightAxes(off) {
  const z = norm([off.x, off.y, off.z]);
  const x = norm(cross([0, 1, 0], z));
  return { x, y: cross(z, x), z };
}

/**
 * Stand van één laag rond (px, pz): frustum uit shadowFrustum (zelfde dekking als de statische kaart, kleiner R),
 * midden gesnapt op het texelrooster in lichtruimte (x, y) en op Z_SNAP langs het licht.
 * @returns {{pos:number[], axes, left:number, right:number, top:number, bottom:number, near:number, far:number,
 *   texel:number, size:number, half:number, cx:number, cz:number, key:string}}
 */
export function levelView(off, px, pz, half, size) {
  const axes = lightAxes(off);
  const dist = Math.hypot(off.x, off.y, off.z);
  const elev = Math.atan2(off.y, Math.hypot(off.x, off.z));
  const f = shadowFrustum(elev, dist, size, half);
  const tx = (f.right - f.left) / size, ty = (f.top - f.bottom) / size;
  const T = [px, 0, pz];
  const lx = Math.round(dot(T, axes.x) / tx) * tx;
  const ly = Math.round(dot(T, axes.y) / ty) * ty;
  const lz = Math.round(dot(T, axes.z) / Z_SNAP) * Z_SNAP;
  const t = [0, 1, 2].map((i) => axes.x[i] * lx + axes.y[i] * ly + axes.z[i] * lz); // gesnapt doel (wereld)
  const pos = [0, 1, 2].map((i) => t[i] + axes.z[i] * dist);
  return {
    pos, axes, left: f.left, right: f.right, top: f.top, bottom: f.bottom, near: f.near - Z_PAD, far: f.far + Z_PAD,
    texel: tx, size, half, cx: px, cz: pz, target: t, key: dirKey(off, size, half),
  };
}

/** Sleutel van lichtrichting + maat: verandert hij, dan past de laag niet meer bij de statische kaart. */
export function dirKey(off, size, half) {
  return `${off.x.toFixed(3)},${off.y.toFixed(3)},${off.z.toFixed(3)}|${size}|${half}`;
}

/** Doel van een laag: speler plus `lead` s snelheid, hoogstens go·half vooruit. */
export function levelTarget(x, z, vel, level) {
  const vx = (vel?.vx ?? 0) * level.lead, vz = (vel?.vz ?? 0) * level.lead;
  const l = Math.hypot(vx, vz), max = level.go * level.half;
  const k = l > max ? max / l : 1;
  return { x: x + vx * k, z: z + vz * k };
}

/** Hoe ver (deel van go·half) het doel van het midden van de getekende laag ligt; > 1 = opnieuw tekenen. */
export function levelUrgency(view, tx, tz, level) {
  if (!view) return Infinity;
  return Math.hypot(tx - view.cx, tz - view.cz) / (level.go * level.half);
}

/**
 * Uniforms van een laag t.o.v. de statische kaart (beide orthografisch, zelfde assen): uv_l = uv_s·S + O,
 * diepte d_l = A·d_s + B; k = uv per meter (x, y), diepte per meter, texel (m).
 * @param {{pos:number[],left:number,right:number,top:number,bottom:number,near:number,far:number}} staticCam
 */
export function levelUniforms(staticCam, view, reversed) {
  const ax = view.axes;
  const m = proxyMapping(staticCam, view, ax.x, ax.y, [-ax.z[0], -ax.z[1], -ax.z[2]], reversed);
  const S = [1 / m.scale[0], 1 / m.scale[1]];
  return {
    map: [S[0], S[1], -m.offset[0] * S[0], -m.offset[1] * S[1]],
    z: [m.a, m.b],
    k: [1 / (view.right - view.left), 1 / (view.top - view.bottom), 1 / (view.far - view.near), view.texel],
  };
}

/** Tegel (i, j) van K×K: deelfrustum en viewport (delen van de kaart). */
export function tileOf(view, i, j, K) {
  const w = (view.right - view.left) / K, h = (view.top - view.bottom) / K;
  return {
    left: view.left + w * i, right: view.left + w * (i + 1), bottom: view.bottom + h * j, top: view.bottom + h * (j + 1),
    viewport: [i / K, j / K, 1 / K, 1 / K],
  };
}

/** Redenen van de statische kaart waarbij de lagen in hetzelfde frame mee moeten (anders klopt de afbeelding niet of blijft er een spookschaduw). */
export const SYNC_REASONS = new Set(['start', 'zon', 'kwaliteit', 'beweegt', 'stil', 'omrijden']);

/**
 * Wat de lagen na een hertekening van de statische kaart doen: 'sync' (meteen, alles), 'spread' (opnieuw over
 * frames) of 'map' (alleen de afbeelding bijwerken: de statische kaart is alleen verschoven).
 */
export function afterStaticPlan(reason, dirChanged) {
  if (dirChanged || SYNC_REASONS.has(reason)) return 'sync';
  return reason === 'doel' ? 'map' : 'spread';
}

/**
 * Zonstap met lagen (shadowCache.update): een kleine lichtstap wordt pas toegepast als beide lagen al met de nieuwe
 * lichtrichting klaarstaan (over frames getekend); dan wisselt alles in één frame zonder dat de lagen opnieuw moeten.
 * @param {{ due: boolean, big: boolean, ready: boolean, frames: number }} o  due = de lichtstap moet nu (of mag mee),
 *   big = grote stap (> ZON_MAX_DEG: meteen), ready = lagen klaar voor de klaargezette stand, frames = zo lang al bezig
 * @returns {'wait'|'prep'|'apply'|'now'}  wait = niets, prep = (door)tekenen, apply = toepassen met de klaargezette
 *   lagen, now = meteen toepassen en de lagen in hetzelfde frame helemaal (oude gedrag)
 */
export function zonStepPlan({ due, big, ready, frames, maxFrames = PREP_MAX_FRAMES }) {
  if (!due) return 'wait';
  if (big) return 'now';
  if (ready) return 'apply';
  return frames >= maxFrames ? 'now' : 'prep';
}

/** Voorwaarde in de shaderchunks bij ?schaduw=2: alleen de zon (de dynamische hulpzon is een laag geworden). */
export const LEVELS_COND = 'NUM_DIR_LIGHTS == 1 && NUM_DIR_LIGHT_SHADOWS == 1';

/**
 * Patcht `shadowmap_pars_fragment` voor ?schaduw=2: `gtaSunShadow(n, l)` = dichtbij → midden → VSM (statisch),
 * daarna het minimum met de dynamische laag (bewegende werpers, ook met contact-hardening). Alles in één
 * sampler2DArrayShadow; de VSM-kaart van de zon blijft voor verder dan ±130 m. Geen tweede schaduwzon meer.
 * @param {string} src  three's chunk
 * @param {number} _fade  (ongebruikt; de dynamische laag dooft uit zoals de andere lagen)
 * @param {boolean} reversed  omgekeerde dieptebuffer (dichtbij = 1)
 * @param {boolean} [debugPen]  dev: halfschaduwtak zwart (?lagen=pen)
 */
export function patchShadowParsChunkLevels(src, _fade, reversed, debugPen = false) {
  const toward = reversed ? '+' : '-'; // richting de zon in dieptewaarden
  return `${src}
#if defined( USE_SHADOWMAP ) && ${LEVELS_COND}
	// schaduwlagen (src/shadowLevels.js, naar Volta, MIT): dichtbij/midden/dynamisch in één depth-array, contact-hardening
	uniform highp sampler2DArrayShadow gtaKept;
	uniform vec4 gtaKeptMap[ 3 ]; // uv_l = uv_s * xy + zw
	uniform vec4 gtaKeptZ[ 3 ]; // diepte A, B, laag, aan (0/1)
	uniform vec4 gtaKeptK[ 3 ]; // uv per m (x, y), diepte per m, texel (m)
	// tap op uv + o (uv-eenheden) met de diepte van het ontvangvlak daar (gradiënt g, begrensd: geen acne op schuine grond)
	float gtaKeptAt( vec2 uv, vec2 o, float layer, float z, vec2 g, float lim ) {
		return texture( gtaKept, vec4( uv + o, layer, z + clamp( dot( g, o ), - lim, lim ) ) );
	}
	float gtaKeptLevel( const in int i, vec3 cs, vec2 gs, float slope, float phi, out float w ) {
		vec4 M = gtaKeptMap[ i ], Z = gtaKeptZ[ i ], K = gtaKeptK[ i ];
		vec2 uv = cs.xy * M.xy + M.zw;
		float z = cs.z * Z.x + Z.y;
		vec2 e = abs( uv - 0.5 ) * 2.0;
		w = Z.w * ( 1.0 - smoothstep( 0.86, 0.97, max( e.x, e.y ) ) );
		if ( z < 0.0 || z > 1.0 ) w = 0.0;
		if ( w <= 0.0 ) return 1.0;
		float layer = Z.z, dz = ${toward} K.z, rmax = max( 0.3, 3.0 * K.w ), lim = 1.5 * K.z;
		vec2 k = K.xy, g = gs * Z.x / M.xy; // dz/duv in deze laag
		z += dz * ( 0.02 + K.w * ( 0.5 + slope ) ); // bias: vast + helling × texel (bilineaire PCF)
		vec2 h = vec2( cos( phi ), sin( phi ) );
		if ( i == 1 ) { // midden: twee hardware-PCF-taps (elk 2×2), geen contact-hardening (te ver weg om te zien; scheelt GPU)
			h *= 0.6 * K.w * k;
			return 0.5 * ( gtaKeptAt( uv, h, layer, z, g, lim ) + gtaKeptAt( uv, - h, layer, z, g, lim ) );
		}
		vec2 o = h * rmax;
		// 4 taps (hardware-PCF, elk 2×2): zijn ze het eens, dan klaar (de meeste pixels)
		float s = 0.0;
		for ( int j = 0; j < 4; j ++ ) { s += gtaKeptAt( uv, o * k, layer, z, g, lim ); o = vec2( - o.y, o.x ); }
		if ( s < 0.01 || s > 3.99 ) return s * 0.25;
${debugPen ? '		return 0.0; // ?lagen=pen: waar de dure halfschaduwtak loopt\n' : ''}		// grove werperafstand: zijn de bezette taps ook bezet op 2 en 8 m richting de zon?
		const mat2 GOLD = mat2( -0.7374, 0.6755, -0.6755, -0.7374 );
		vec2 a = o * 0.4 * k, b = GOLD * o * 0.8 * k;
		float f = 4.0 - gtaKeptAt( uv, a, layer, z + dz * 2.0, g, lim ) - gtaKeptAt( uv, b, layer, z + dz * 2.0, g, lim )
			- gtaKeptAt( uv, a, layer, z + dz * 8.0, g, lim ) - gtaKeptAt( uv, b, layer, z + dz * 8.0, g, lim );
		float d = 4.0 * f / max( 4.0 - s, 1.0 ); // ~0 (werper < 2 m), ~4 (2–8 m), ~8+ (verder)
		float r = clamp( 1.2 * K.w + 0.025 * d, K.w, rmax );
		vec2 q = h * r;
		float t = 0.0;
		for ( int j = 0; j < 4; j ++ ) { t += gtaKeptAt( uv, q * ( sqrt( ( float( j ) + 0.5 ) * 0.25 ) ) * k, layer, z, g, lim ); q = GOLD * q; }
		return t * 0.25;
	}
	float gtaSunShadow( vec3 n, vec3 l ) {
		DirectionalLightShadow s0 = directionalLightShadows[ 0 ];
		vec3 cs = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w;
		float nl = dot( n, l ), near = 1.0, mid = 1.0, dy = 1.0, w0 = 0.0, w1 = 0.0, w2 = 0.0;
		// ontvangvlak in de statische schaduwruimte: dz/duv uit de schermafgeleiden (receiver-plane depth bias)
		vec3 cdx = dFdx( cs ), cdy = dFdy( cs );
		float det = cdx.x * cdy.y - cdx.y * cdy.x;
		vec2 gs = abs( det ) > 1e-20 ? vec2( cdx.z * cdy.y - cdx.y * cdy.z, cdx.x * cdy.z - cdx.z * cdy.x ) / det : vec2( 0.0 );
		if ( nl > 0.0 ) { // van de zon af: geen direct licht, alleen de goedkope VSM (blad met omslaand licht)
			nl = max( nl, 0.08 );
			float slope = min( sqrt( 1.0 - nl * nl ) / nl, 4.0 );
			float phi = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2831853;
			near = gtaKeptLevel( 0, cs, gs, slope, phi, w0 );
			if ( w0 < 1.0 ) mid = gtaKeptLevel( 1, cs, gs, slope, phi, w1 );
			dy = gtaKeptLevel( 2, cs, gs, slope, phi, w2 ); // bewegende werpers
		}
		float wm = ( 1.0 - w0 ) * w1, wf = 1.0 - w0 - wm;
		float st = w0 * near + wm * mid;
		if ( wf > 0.0 ) st += wf * getShadow( directionalShadowMap[ 0 ], s0.shadowMapSize, 1.0, s0.shadowBias, s0.shadowRadius, vDirectionalShadowCoord[ 0 ] );
		st = min( st, mix( 1.0, dy, w2 ) );
		// elk blok van 2×2 pixels deelt zijn taps: minder korrel in de halfschaduw (Volta)
		vec2 q = 1.0 - 2.0 * floor( fract( gl_FragCoord.xy * 0.5 ) * 2.0 );
		float sx = st + dFdx( st ) * q.x * 0.5;
		st = clamp( sx + dFdy( sx ) * q.y * 0.5, 0.0, 1.0 );
		return mix( 1.0, st, s0.shadowIntensity );
	}
#endif
`;
}

/** Aanroep in lights_fragment_begin (patchLightsChunk) bij ?schaduw=2. */
export const LEVELS_CALL = 'gtaSunShadow( geometryNormal, directLight.direction )';
