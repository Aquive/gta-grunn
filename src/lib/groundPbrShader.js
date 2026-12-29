// GLSL-patch voor de PBR-grond (`?grond=2`, src/groundPbr.js) op de reliëfshader van de bestrating
// (src/groundPaving.js reliefPavingMaterial). Puur: een stringbewerking op de al samengestelde fragmentshader, met vaste
// ankers uit groundPaving.js; ontbreekt een anker, dan gooit patchPavingFragment (tests/groundPbr.test.js bewaakt dat
// alle ankers in groundPaving.js staan). Geen extra draw call: dezelfde mesh en hetzelfde materiaal, alleen voor de
// typen met een scan (lib/groundPbr.js) komen kleur, hoogte, normaal, occlusie en ruwheid uit twee textuurarrays:
//   uScanCol: rgb = kleur (sRGB), a = hoogte;  uScanNrm: rg = normaal (GL, tangentruimte), b = occlusie, a = ruwheid.
// De parallax (kinderkopjes), de holtes, de natte voegen en het gras tussen de stenen gebruiken de hoogte van de scan;
// de normaal komt uit de normal map in plaats van de eindige verschillen (2 samples minder). Tegen herhaling: de
// bestaande paveMacro/paveTone-vlekken (lage frequentie) over alle typen, en op asfalt (geen verband dat breekt)
// stochastische tegeling met één extra sample (Quilez, "texture repetition", techniek 3).
import { PBR_SCANS, PBR_LAYERS } from './groundPbr.js';

const N = PBR_LAYERS.length;
const ASFALT = PBR_LAYERS.indexOf('asfalt');

const layerFn = () => {
  const lines = [];
  PBR_LAYERS.forEach((n, l) => { for (const k of PBR_SCANS[n].kinds) lines.push(`  if ( k == ${k} ) return ${l};`); });
  return `int scanLayer( int k ) {\n${lines.join('\n')}\n  return -1;\n}`;
};

export const SCAN_GLSL = `
uniform sampler2DArray uScanCol; uniform sampler2DArray uScanNrm; uniform float uScanBump;
uniform vec4 uScanXf[ ${N} ]; // xy = 1 / meters, z = cos, w = sin (draaiing van de uv)
uniform vec3 uScanRatio[ ${N} ];
${layerFn()}
vec2 scanUv( int l, vec2 m ) { vec4 x = uScanXf[ l ]; return vec2( x.z * m.x - x.w * m.y, x.w * m.x + x.z * m.y ) * x.xy; }
float scanH( int l, vec2 m, vec2 gx, vec2 gy ) {
  return textureGrad( uScanCol, vec3( scanUv( l, m ), float( l ) ), scanUv( l, gx ), scanUv( l, gy ) ).a;
}
// kleur (sc) en normaal/occlusie/ruwheid (sn) van laag l; asfalt: twee verschoven samples, gemengd volgens lage ruis
void scanSample( int l, vec2 m, vec2 gx, vec2 gy, vec2 w, out vec4 sc, out vec4 sn ) {
  vec2 t = scanUv( l, m ), tx = scanUv( l, gx ), ty = scanUv( l, gy );
  float fl = float( l );
  if ( l == ${ASFALT} ) {
    float v = clamp( 0.5 + 4.0 * paveBlob( w * 0.43 + 11.0 ), 0.0, 1.0 ) * 7.0;
    float ia = floor( v ), f = fract( v );
    vec2 oa = sin( vec2( 3.0, 7.0 ) * ia ), ob = sin( vec2( 3.0, 7.0 ) * ( ia + 1.0 ) );
    vec4 ca = textureGrad( uScanCol, vec3( t + oa, fl ), tx, ty ), cb = textureGrad( uScanCol, vec3( t + ob, fl ), tx, ty );
    float b = smoothstep( 0.2, 0.8, f - 0.1 * dot( ca.rgb - cb.rgb, vec3( 1.0 ) ) );
    sc = mix( ca, cb, b );
    sn = mix( textureGrad( uScanNrm, vec3( t + oa, fl ), tx, ty ), textureGrad( uScanNrm, vec3( t + ob, fl ), tx, ty ), b );
    return;
  }
  sc = textureGrad( uScanCol, vec3( t, fl ), tx, ty );
  sn = textureGrad( uScanNrm, vec3( t, fl ), tx, ty );
}
`;

/** Ankers zoals ze in src/groundPaving.js staan (letterlijk, zonder ${}-interpolatie). */
export const ANCHORS = {
  afterBlob: 'float paveBlob( vec2 w ) {',
  quiet: '  bool pQuiet = fract( vPave + 0.01 ) > 0.1;',
  parallaxH: '      float h = paveHAt( pk, pmP, pgx, pgy );',
  sample: '  vec4 pc = paveTex( pk, pmP, pgx, pgy );\n  float pH = paveH( pk, pc );',
  normal: '  vec3 paveN = vec3( 0.0, 1.0, 0.0 );\n  if ( pDetail > 0.0 ) {',
  albedo: '  vec3 pv = pc.rgb;',
  cavity: '  pv *= mix( 1.0, 0.72 + 0.28 * pH, pDetail * ( pk == 5 || pk == 6 ? 0.4 : 0.85 ) );',
  rough: '    float rough = mix( pk == 0 || pk == 8 ? 0.62 : 0.8, 0.08, pWet );',
};

/**
 * Regel in paveTex (groundPaving.js) per type met een scan: die valt weg, zodat de sampler (koppen (gedeeld met waaier), baksteen,
 * tegel, keper) niet meer actief is. Zo blijft het aantal textuureenheden gelijk (WebGL: max. 16 per fragmentshader;
 * de bestrating zat al op de grens) ondanks de twee scanarrays.
 */
export const PROC_TEX = {
  0: '  if ( k == 0 ) return textureGrad( uPaveKW, vec3( t, 0.0 ), tx, ty );\n', // kinderkopjes: laag 0 (boogverband = 1 blijft)
  3: '  if ( k == 3 ) return textureGrad( uPaveBaksteen, t, tx, ty );\n',
  4: '  if ( k == 4 ) return textureGrad( uPaveTegel, t, tx, ty );\n',
  7: '  if ( k == 7 ) return textureGrad( uPaveKeper, t, tx, ty );\n',
};
const SCANNED_KINDS = PBR_LAYERS.flatMap((n) => PBR_SCANS[n].kinds).filter((k) => PROC_TEX[k]);

const replaceOnce = (src, anchor, repl) => {
  const i = src.indexOf(anchor);
  if (i < 0 || src.indexOf(anchor, i + 1) >= 0) throw new Error(`groundPbr: anker ${i < 0 ? 'niet gevonden' : 'niet uniek'}: ${anchor.split('\n')[0]}`);
  return src.slice(0, i) + repl + src.slice(i + anchor.length);
};

/** Voegt de scanbemonstering in de (samengestelde) reliëf-fragmentshader in. */
export function patchPavingFragment(fs) {
  const A = ANCHORS;
  // SCAN_GLSL gebruikt paveBlob: direct na het einde van die functie invoegen
  const b = fs.indexOf(A.afterBlob);
  if (b < 0) throw new Error('groundPbr: anker paveBlob niet gevonden');
  const end = fs.indexOf('\n}\n', b) + 3;
  fs = fs.slice(0, end) + SCAN_GLSL + fs.slice(end);
  // de procedurele texturen van de typen met een scan worden niet meer gesampled: hun samplers vallen weg
  for (const k of SCANNED_KINDS) fs = replaceOnce(fs, PROC_TEX[k], '');
  fs = replaceOnce(fs, A.quiet, `${A.quiet}\n  int pL = scanLayer( pk );\n  bool pScan = pL >= 0;\n  vec4 pScanN = vec4( 0.5, 0.5, 1.0, 0.8 );`);
  fs = replaceOnce(fs, A.parallaxH, '      float h = pScan ? scanH( pL, pmP, pgx, pgy ) : paveHAt( pk, pmP, pgx, pgy );');
  fs = replaceOnce(fs, A.sample, `  vec4 pc; float pH;
  if ( pScan ) {
    vec4 sc;
    scanSample( pL, pmP, pgx, pgy, vPaveP.xz, sc, pScanN );
    pc = vec4( sc.rgb * uScanRatio[ pL ], 1.0 ); // a = 1: geen procedurele haarscheuren op het asfalt
    pH = sc.a;
  } else {
    pc = paveTex( pk, pmP, pgx, pgy );
    pH = paveH( pk, pc );
  }`);
  fs = replaceOnce(fs, A.normal, `  vec3 paveN = vec3( 0.0, 1.0, 0.0 );
  if ( pScan ) {
    // normal map (GL) → straatframe (terugdraaien) → wereld; de rijen van de textuur lopen van boven naar beneden: −y
    vec2 nt = vec2( pScanN.x * 2.0 - 1.0, 1.0 - pScanN.y * 2.0 ) * uScanBump;
    vec4 sx = uScanXf[ pL ];
    vec2 nm = vec2( sx.z * nt.x + sx.w * nt.y, -sx.w * nt.x + sx.z * nt.y );
    vec2 nw = nm.x * pTu + nm.y * pTv;
    paveN = normalize( vec3( nw.x, sqrt( max( 1.0 - dot( nt, nt ), 0.05 ) ), nw.y ) );
  } else if ( pDetail > 0.0 ) {`);
  fs = replaceOnce(fs, A.albedo, `${A.albedo}\n  if ( pScan ) pv *= pScanN.z;`);
  fs = replaceOnce(fs, A.cavity, '  pv *= mix( 1.0, 0.72 + 0.28 * pH, pDetail * ( pScan ? 0.3 : 1.0 ) * ( pk == 5 || pk == 6 ? 0.4 : 0.85 ) );');
  fs = replaceOnce(fs, A.rough, '    float rough = mix( pScan ? clamp( pScanN.w, 0.3, 1.0 ) : ( pk == 0 || pk == 8 ? 0.62 : 0.8 ), 0.08, pWet );');
  return fs;
}

/** Uniformwaarden per laag: uScanXf ([sx, sy, cos, sin]) en uScanRatio ([r, g, b]); `ratios`: laagnaam → kleurfactor. */
export function scanUniformArrays(ratios) {
  const xf = [], ratio = [];
  for (const n of PBR_LAYERS) {
    const s = PBR_SCANS[n], a = (s.rot * Math.PI) / 180;
    xf.push([1 / s.meters[0], 1 / s.meters[1], Math.cos(a), Math.sin(a)]);
    ratio.push(ratios[n]);
  }
  return { xf, ratio };
}
