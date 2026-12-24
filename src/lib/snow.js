// Sneeuw (pure logica, geen three): instelling aan/uit/auto, sneeuwperiode, soort per materiaal en de shaderpatch als
// tekstbewerking. De three-kant (prototype-haak, vlokken, licht) staat in src/snow.js.
import { COVER_N } from './rainCover.js';

/** Menustanden; 'auto' = aan in de sneeuwperiode van de speldatum (SNOW_SEASON). */
export const SNOW_MODES = ['auto', 'aan', 'uit'];
export const SNOW_KEY = 'gta-grun.sneeuw';
export const nextSnowMode = (mode) => SNOW_MODES[(SNOW_MODES.indexOf(mode) + 1) % SNOW_MODES.length];
export const validSnowMode = (mode) => (SNOW_MODES.includes(mode) ? mode : 'auto');

/** `?sneeuw=1|0` (ook aan/uit/true/false) → true/false; anders null (geen URL-keuze). */
export function parseSnowParam(search) {
  const v = new URLSearchParams(search).get('sneeuw');
  if (v == null) return null;
  if (/^(1|aan|on|true|ja)$/i.test(v)) return true;
  if (/^(0|uit|off|false|nee)$/i.test(v)) return false;
  return null;
}

/** Sneeuwperiode (auto): 15 december t/m 15 januari van de speldatum {y, m, d}. */
export const SNOW_SEASON = { from: [12, 15], to: [1, 15] };
export function snowSeason(date) {
  if (!date) return false;
  const { m, d } = date;
  return (m === SNOW_SEASON.from[0] && d >= SNOW_SEASON.from[1]) || (m === SNOW_SEASON.to[0] && d <= SNOW_SEASON.to[1]);
}

/** Ligt er sneeuw? URL gaat voor, dan de menustand, en 'auto' volgt de periode. */
export function snowWanted({ param = null, mode = 'auto', date = null } = {}) {
  if (param != null) return param;
  if (mode === 'aan') return true;
  if (mode === 'uit') return false;
  return snowSeason(date);
}

/**
 * Soort sneeuwlaag per materiaal (material.userData.snow): -1 = geen sneeuw, 0 = vol (daken, auto's, banken, kades,
 * boomkruinen), 1 = grond (dunne, vlekkerige laag; asfalt/fietspad op kleur nog dunner), 2 = rijbaan (sporen: dun).
 * layers.js zet de laagnaam ('GREEN', 'ROAD', …) als soort; zelf kiezen kan met 'vol' | 'grond' | 'weg' | false.
 */
const KINDS = {
  vol: 0, full: 0,
  grond: 1, ground: 1, GROUND: 1, GREEN: 1, BALLAST: 1, STEEL: 1, PLAZA: 1, PED: 1,
  weg: 2, road: 2, ROAD: 2, CYCLE: 2, MARKING: 2,
};
export function snowKindOf(tag) {
  if (tag === false || tag === 'geen' || tag === 'none') return -1;
  if (tag == null || tag === true) return 0;
  return KINDS[tag] ?? 0;
}

export const SNOW_MARK = 'uSnowAmt';

const VERT_DECL = 'varying vec3 vSnowW;';
const VERT_BODY = `{
  vec4 snowP = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    snowP = batchingMatrix * snowP;
  #endif
  #ifdef USE_INSTANCING
    snowP = instanceMatrix * snowP;
  #endif
  vSnowW = ( modelMatrix * snowP ).xyz;
}`;

const FRAG_DECL = `uniform float ${SNOW_MARK};
uniform vec3 uSnowColor;
varying vec3 vSnowW;
uniform highp sampler2D uSnowCoverTex; // = regen-dekkingsveld (lib/rainCover.js, ±16 m rond de camera): geen sneeuw onder bruggen/luifels
uniform vec2 uSnowCoverOrigin;
bool snowSheltered( vec3 p ) {
  vec2 c = floor( p.xz - uSnowCoverOrigin );
  if ( c.x < 0.0 || c.y < 0.0 || c.x >= ${COVER_N}.0 || c.y >= ${COVER_N}.0 ) return false;
  return p.y < texelFetch( uSnowCoverTex, ivec2( c ), 0 ).r - 0.05;
}
float snowHash( vec2 p ) { p = fract( p * vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x * p.y ); }
float snowNoise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p ), u = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( snowHash( i ), snowHash( i + vec2( 1.0, 0.0 ) ), u.x ), mix( snowHash( i + vec2( 0.0, 1.0 ) ), snowHash( i + vec2( 1.0, 1.0 ) ), u.x ), u.y );
}`;

/**
 * Sneeuw op diffuseColor (vóór de belichting, dus schaduw/nacht kloppen): dekking naar de normaal (bovenkant), per soort
 * een ruismasker in wereldmeters. Grond: kleur zegt de klasse (groen = gras: dik; donker asfalt/rood fietspad: dun en
 * vlekkerig), de rest is een dunne laag waar de bestrating doorheen schemert. Hoge-frequentieruis vervaagt in de verte.
 */
const fragBody = (kind) => `{
  if ( ${SNOW_MARK} > 0.001 ) {
    vec3 snowUp = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
    float snowFace = smoothstep( ${kind === 0 ? '0.45, 0.8' : '0.6, 0.85'}, dot( nonPerturbedNormal, snowUp ) );
    vec2 snowXZ = vSnowW.xz;
    float snowFine = clamp( 1.0 - 4.0 * length( fwidth( snowXZ ) ), 0.0, 1.0 );
    float snowN = 0.55 * snowNoise( snowXZ * 0.31 ) + 0.3 * snowNoise( snowXZ * 1.7 + 7.1 ) + 0.15 * mix( 0.5, snowNoise( snowXZ * 6.3 + 3.7 ), snowFine );
    ${kind === 0
    ? 'float snowA = 0.86 + 0.14 * snowN;'
    : `vec3 snowC = diffuseColor.rgb;
    float snowL = dot( snowC, vec3( 0.2126, 0.7152, 0.0722 ) );
    float snowGreen = smoothstep( 0.02, 0.12, ( snowC.g - max( snowC.r, snowC.b ) ) / max( snowL, 1e-3 ) );
    float snowWorn = max( 1.0 - smoothstep( 0.035, 0.08, snowL ), smoothstep( 2.6, 3.8, snowC.r / max( snowC.g, 1e-3 ) ) );
    float snowCover = ${kind === 2 ? '0.34' : 'mix( mix( 0.7, 0.38, snowWorn ), 0.96, snowGreen )'};
    float snowA = smoothstep( 1.0 - snowCover - 0.1, 1.0 - snowCover + 0.12, snowN ) * mix( ${kind === 2 ? '0.62' : '0.8'}, 0.98, snowGreen );
    snowA = max( snowA, ${kind === 2 ? '0.16' : '0.22'} * snowN );`}
    float snowS = snowSheltered( vSnowW ) ? 0.0 : clamp( snowFace * snowA * ${SNOW_MARK}, 0.0, 1.0 );
    diffuseColor.rgb = mix( diffuseColor.rgb, uSnowColor * ( 0.94 + 0.06 * snowN ), snowS );
    #ifdef STANDARD
      roughnessFactor = mix( roughnessFactor, 0.82, snowS );
      metalnessFactor = mix( metalnessFactor, 0.0, snowS );
    #endif
  }
}`;

/**
 * Voegt de sneeuwlaag toe aan een (onBeforeCompile-)shader van een belicht three-materiaal (Lambert/Phong/Standard/
 * Physical/Toon). Geeft {vertexShader, fragmentShader} terug, of null als het niet kan of al gebeurd is (geen ankers:
 * ShaderMaterial, Basic, diepte; of de shader bevat de patch al).
 */
export function injectSnow(vertexShader, fragmentShader, kind) {
  if (kind < 0 || typeof vertexShader !== 'string' || typeof fragmentShader !== 'string') return null;
  if (fragmentShader.includes(SNOW_MARK)) return null;
  if (!fragmentShader.includes('#include <emissivemap_fragment>') || !fragmentShader.includes('#include <common>')) return null;
  if (!fragmentShader.includes('#include <normal_fragment_begin>') && !fragmentShader.includes('nonPerturbedNormal')) return null;
  if (!vertexShader.includes('#include <worldpos_vertex>') || !vertexShader.includes('#include <common>')) return null;
  return {
    vertexShader: vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_DECL}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${VERT_BODY}`),
    fragmentShader: fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_DECL}`)
      .replace('#include <emissivemap_fragment>', `${fragBody(kind)}\n#include <emissivemap_fragment>`),
  };
}

/** Zachte overgang naar het doel (aan/uit) in `tau` s. */
export const snowStep = (cur, target, dt, tau = 2.5) => {
  const v = cur + (target - cur) * (1 - Math.exp(-Math.max(0, dt) / tau));
  return Math.abs(v - target) < 1e-3 ? target : v;
};
