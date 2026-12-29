// Post-processingketen: scène (HDR, MSAA) → AO (halve resolutie, diepte-bewuste blur) → bloom (2 niveaus) →
// grade (AO, bloom, belichting, AgX, lichte vignet/kleur) → CAS-verscherping + opschalen naar schermresolutie.
// Pure delen (niveaus, maten, sterktes): src/lib/post.js. Aangesloten in main.js (`post`, `draw()`, `dyn`).
//
// Opzet, AgX-curve, AO-schatter, bilaterale blur en CAS-pass overgenomen en aangepast uit leuven.site
// (https://github.com/bart6114/leuven.site, src/client/post.ts), onder de MIT-licentie:
//
//   MIT License
//   Copyright (c) 2026 Living Boston contributors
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
//
// Bewegingsonscherpte (`?blur=1`, standaard uit) zit in de grade-pass: beweging per pixel uit de diepte en de vorige
// view-projectie (alleen camerabeweging), 6 monsters langs die lijn. Idee (sluiter 180°, maximale veeglengte) naar Volta
// (https://github.com/jcllobet/volta, src/light/smear.js), sterk vereenvoudigd; die code valt onder de MIT-licentie:
//
//   MIT License
//   Copyright (c) 2026 jcllobet
//   (zelfde voorwaarden als de leuven.site-licentie hierboven)
//
// Beeld (`?beeld=2`, standaard uit; src/lib/beeld.js): de grade-pass krijgt de camera-curve van Volta (src/light/finish.js
// `film`/`develop`, zelfde MIT-licentie): AgX-kleuren met een S-curve, lucht ingehouden en diepe schaduw geopend naar een
// lage-resolutie gloedkopie (het 1/16-bloomniveau), en een oog dat zich traag aanpast. Het oog is één extra kolom van
// dat 1/16-niveau (ping-pong tussen twee doelen), dus geen extra pass; zonder bloom (kwaliteit standaard) lopen de twee
// kleine verkleiningen toch, alleen voor de meting.
//
// Temporele AA (`?aa=taa`, in ?mooi=1; src/lib/taa.js): de scène wordt per beeld een deel van een pixel verschoven
// getekend (Halton), na de grade (LDR) over de geschiedenis gelegd langs de camerabeweging (diepte + vorige
// view-projectie, zoals de veeg), met YCoCg-buurtklem tegen spookbeelden; de eigen auto/figuur (focus) neemt geen
// camerabeweging mee. Eén extra pass; MSAA gaat dan uit. Naar Volta src/light/steady.js (zelfde MIT-licentie).
//
// Diepte: de renderer gebruikt een omgekeerde dieptebuffer (src/depth.js): 1 = near, 0 = far/lucht, clip [0, 1].
// De depthTexture is daarom FloatType (32-bit) en `lz()` hieronder rekent met die omgekeerde afbeelding.

import * as THREE from 'three';
import { postStrengths, POST_TUNING, parseBlurParam, createBlurState, BLUR_TUNING } from './lib/post.js';
import { parseBeeld, FILM_GLSL, OOG, BEELD_LOCAL, eyeStep } from './lib/beeld.js';
import { taaJitter, jitterProjection, taaAgeK, TAA_TUNING } from './lib/taa.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const LZ = 'float lz(float d){ return near*far/(near + d*(far-near)); }';

export function createPost(renderer) {
  const r = renderer;
  // één schermvullende driehoek i.p.v. een quad van twee driehoeken: langs de diagonaal van een quad verschillen de
  // geïnterpoleerde uv's net, en de pixel-gequantiseerde diepte-lookups (AO) gaven daar een schuine lichte streep
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(tri);
  quad.frustumCulled = false;
  const pscene = new THREE.Scene(); pscene.add(quad);
  const pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const beeld = typeof location !== 'undefined' && parseBeeld(location.search);
  const mat = (fs, u, defines = {}) => new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false, defines,
    uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])),
  });

  // AO: dieptegebaseerde hemisfeerschatter (leuven.site 'contact'-modus), op halve resolutie uit de volle diepte.
  const mAo = mat(/* glsl */ `precision highp float; uniform highp sampler2D d; uniform vec2 px, tf; uniform float near, far, rad, radFar, fadeEnd, scrH, aoGain, bias, minH; varying vec2 vUv;
    ${LZ}
    float bayer2(vec2 c){ c = floor(c); return fract(dot(c, vec2(.5, c.y*.75))); }
    float bayer4(vec2 c){ return bayer2(.5*c)*.25 + bayer2(c); }
    vec3 vp(vec2 u){ u = (floor(u/px) + .5)*px; float z = lz(texture2D(d, u).r); return vec3((u*2. - 1.)*tf*z, -z); }
    void main(){
      float dz = texture2D(d, vUv).r; if (dz <= 1e-7) { gl_FragColor = vec4(1.); return; }
      vec3 P = vp(vUv); float dist = -P.z; if (dist > fadeEnd) { gl_FragColor = vec4(1.); return; }
      // normaal uit een breder raster (±3 px): met ±1 px geeft de diepte-kwantisatie op vlakke, frontaal bekeken gevels
      // horizontale strepen in de AO (grijze vegen op stuc en pleisterwerk)
      vec2 nx = vec2(3.*px.x, 0.), ny = vec2(0., 3.*px.y);
      vec3 rr = vp(vUv + nx) - P, l = P - vp(vUv - nx), u = vp(vUv + ny) - P, b = P - vp(vUv - ny);
      vec3 N = normalize(cross(abs(rr.z) < abs(l.z) ? rr : l, abs(u.z) < abs(b.z) ? u : b));
      float R = mix(rad, radFar, smoothstep(8., 140., dist));
      float sr = clamp(R/(dist*2.*tf.y)*scrH, 2., 48.);
      // draaiing per pixel uit een 4×4-Bayerpatroon: de 4×4-blur hieronder middelt precies alle 16 draaiingen, dus op
      // vlakke stukken blijft geen ruis over (de oude ruis per pixel bleef als korrel staan en kroop bij het lopen)
      float a = (bayer4(gl_FragCoord.xy) + 1./32.)*6.283, occ = 0.;
      // kleine uitsteeksels (kozijnen, lijsten, banden van ~10 cm) gaven brede grijze vegen op vlakke gevels: een monster
      // telt pas mee als het minstens minH boven het vlak uitsteekt (schaalt mee met de straal), en de hoekdrempel (bias)
      // houdt de halo binnen ~3× de hoogte van het uitsteeksel; echte hoeken (muur/grond, toonbank) blijven donker
      float hMin = minH*R/rad, kb = .86/(1. - bias);
      for (int i = 0; i < 10; i++) {
        float t = (float(i) + .5)/10., an = a + float(i)*2.39996;
        vec3 v = vp(vUv + vec2(cos(an), sin(an))*sr*sqrt(t)*px) - P; float L = length(v), hv = dot(N, v);
        occ += max(0., hv/max(L, 1e-3) - bias)*kb*smoothstep(hMin, hMin*3., hv)*smoothstep(1., 0., L/(R*2.));
      }
      // schuin bekeken vlakken (gevel evenwijdig aan de kijkrichting) geven strepen: daar de AO laten wegvallen
      float fade = smoothstep(.05, .25, abs(dot(N, normalize(P))))*smoothstep(1., 3., dist)*(1. - smoothstep(fadeEnd*.6, fadeEnd, dist));
      gl_FragColor = vec4(vec3(clamp(1. - fade*occ/10.*aoGain, 0., 1.)), 1.);
    }`, { d: null, px: new THREE.Vector2(), tf: new THREE.Vector2(), near: 1, far: 2, rad: 1, radFar: 3, fadeEnd: 200, scrH: 1, aoGain: 2.4, bias: .14, minH: 0 });

  // Diepte-bewuste 4×4-blur van de AO (halve resolutie).
  const mBlur = mat(/* glsl */ `precision highp float; uniform sampler2D t; uniform highp sampler2D d; uniform vec2 px; uniform float near, far; varying vec2 vUv;
    ${LZ}
    void main(){ float c = 0., w = 0., z0 = lz(texture2D(d, vUv).r);
      for (int x = -2; x <= 1; x++) for (int y = -2; y <= 1; y++) { vec2 u = vUv + (vec2(x, y) + .5)*px;
        float k = exp(-abs(lz(texture2D(d, u).r) - z0)/(z0*.03 + .05)); c += texture2D(t, u).r*k; w += k; }
      gl_FragColor = vec4(vec3(c/max(w, 1e-4)), 1.); }`, { t: null, d: null, px: new THREE.Vector2(), near: 1, far: 2 });

  // Bloom: 2 verkleiningen (1/4 en 1/16) met 3×3 bilineaire taps; eerste met Karis-weging tegen vuurvliegjes (first = 1),
  // of alleen begrensd (first = 2, ?beeld=2: de gloedkopie is ook de lichtmeter, Karis zou het gemiddelde te laag maken).
  const mDown = mat(/* glsl */ `uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vUv;
    void main(){ vec3 c = vec3(0.); float w = 0.;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec3 s = texture2D(t, vUv + vec2(x, y)*px*2.).rgb; float k = (x == 0 ? 2. : 1.)*(y == 0 ? 2. : 1.);
        if (first > .5) { s = min(s, vec3(16.)); if (first < 1.5) k /= 1. + dot(s, vec3(.3)); } c += s*k; w += k; }
      gl_FragColor = vec4(c/w, 1.); }`, { t: null, px: new THREE.Vector2(), first: 0 });

  // ?beeld=2: tweede verkleining (1/4 → 1/16) met één extra kolom rechts = het oog (Volta mEye): log-gemiddelde helderheid
  // van de straat (9×7 monsters, midden telt zwaarder) → gewenste opening, traag gemengd met de vorige (ping-pong).
  const L = BEELD_LOCAL;
  const mDownEye = beeld ? mat(/* glsl */ `uniform sampler2D t, prev; uniform vec2 px, n; uniform float k, key, ex, eyeU; varying vec2 vUv;
    void main(){
      if (gl_FragCoord.x > n.x) {
        float s = 0., w = 0.;
        for (int y = 0; y < 7; y++) for (int x = 0; x < 9; x++) { vec2 q = (vec2(x, y) + .5)/vec2(9., 7.); float g = 1.3 - length(q - vec2(.5, .48));
          s += log(clamp(dot(texture2D(t, q).rgb, vec3(.3, .59, .11))*ex, .01, 6.))*g; w += g; }
        float want = clamp(pow(key/exp(s/w), ${OOG.pow.toFixed(3)}), ${OOG.min.toFixed(3)}, ${OOG.max.toFixed(3)}), o = texture2D(prev, vec2(eyeU, .5)).r;
        gl_FragColor = vec4(o > .01 ? mix(o, want, k) : want, 0., 0., 1.); return;
      }
      vec2 u = gl_FragCoord.xy/n; vec3 c = vec3(0.); float w = 0.;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { float kk = (x == 0 ? 2. : 1.)*(y == 0 ? 2. : 1.); c += texture2D(t, u + vec2(x, y)*px*2.).rgb*kk; w += kk; }
      gl_FragColor = vec4(c/w, 1.); }`, { t: null, prev: null, px: new THREE.Vector2(), n: new THREE.Vector2(), k: 1, key: 0.35, ex: 1, eyeU: 1 }) : null;

  const mGrade = mat(/* glsl */ `precision highp float; uniform sampler2D t, a, b1, b2; uniform highp sampler2D d; uniform vec2 px2;
    uniform vec4 look; uniform float bOpen, bGrain, eyeU, uMax;
    uniform mat4 reproj; uniform vec4 focus; uniform vec2 res, tf; uniform float blurK, maxPx, minPx, zRev;
    uniform float dbg, aoK, bloom, expo, contrast, sat, night, agxOn, aoOn, bloomOn, near, far, fogNear, fogFar, time; varying vec2 vUv;
    ${LZ}
    vec3 agx(vec3 v){
      const mat3 M = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104);
      const mat3 I = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116);
      v = M*v; v = clamp((log2(max(v, 1e-10)) + 12.47393)/16.5, 0., 1.); vec3 x2 = v*v, x4 = x2*x2;
      v = 15.5*x4*x2 - 40.14*x4*v + 31.96*x4 - 6.868*x2*v + .4298*x2 + .1191*v - .00232;
      float l = dot(v, vec3(.2126, .7152, .0722)); v = pow(max(v, 0.), vec3(contrast)); v = l + (v - l)*sat; return I*clamp(v, 0., 1.); }
    ${beeld ? FILM_GLSL : ''}
    vec3 srgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c*12.92, 1.055*pow(c, vec3(1./2.4)) - .055, step(.0031308, c)); }
    vec3 tent(sampler2D s, vec2 u, vec2 p){ return (texture2D(s, u).rgb*4. + (texture2D(s, u + vec2(p.x, 0.)).rgb + texture2D(s, u - vec2(p.x, 0.)).rgb + texture2D(s, u + vec2(0., p.y)).rgb + texture2D(s, u - vec2(0., p.y)).rgb)*2.
      + texture2D(s, u + p).rgb + texture2D(s, u - p).rgb + texture2D(s, u + vec2(p.x, -p.y)).rgb + texture2D(s, u - vec2(p.x, -p.y)).rgb)/16.; }
    // bewegingsonscherpte: waar stond dit punt (wereld = stilstaand) in het vorige beeld; veeg langs die lijn. De eigen auto
    // (focus, kijkruimte) beweegt mee met de camera en blijft scherp, en wordt ook niet over de achtergrond getrokken.
    vec3 vpos(vec2 u, float zz){ return vec3((u*2. - 1.)*tf*zz, -zz); }
    vec3 smear(vec3 c, float dz, float z){
      vec4 q = reproj*vec4(vUv*2. - 1., zRev > .5 ? dz : dz*2. - 1., 1.);
      if (q.w <= 1e-6) return c;
      vec2 g = (vUv - (q.xy/q.w*.5 + .5))*blurK; float L = length(g*res);
      if (L > maxPx) { g *= maxPx/L; L = maxPx; }
      if (L < minPx) return c;
      if (focus.w > 0.) { float own = smoothstep(focus.w, focus.w*1.5, distance(vpos(vUv, z), focus.xyz)); g *= own; L *= own; if (L < minPx) return c; }
      float j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
      vec3 s = c; float w = 1.;
      for (int i = 0; i < 6; i++) {
        vec2 u = vUv + g*((float(i) + .5 + j)/6. - .5);
        float k = 1.;
        if (focus.w > 0.) k = step(focus.w, distance(vpos(u, lz(texture2D(d, u).r)), focus.xyz));
        s += texture2D(t, u).rgb*k; w += k;
      }
      return s/w;
    }
    void main(){ vec2 p = vUv - .5; vec3 c = texture2D(t, vUv).rgb; float dz = texture2D(d, vUv).r, z = lz(dz);
      if (blurK > 0.) c = smear(c, dz, z);
      // lucht en mist (fog) houden de oude weergave: AgX ontkleurt het heldere blauw; vervagen met de mistfactor (geen naad op de horizon)
      float air = dz <= 1e-7 ? 1. : smoothstep(fogNear, fogFar, z);
      float ao = 1.;
      // contactschaduw nooit helemaal zwart (hoogstens 80 %): losse AO-pixels op dunne randen werden anders zwarte stippen
      if (aoOn > .5) { ao = texture2D(a, vUv).r; float occ = min((1. - ao)*aoK, .8)*(1. - air);
        c *= max(vec3(0.), 1. - occ*vec3(1., .985, .96)); }
      if (dbg > .5) { gl_FragColor = vec4(vec3(ao), 1.); return; }
      #ifdef BEELD
      // camera-curve (Volta develop/film): oog, lucht inhouden / diepe schaduw openen naar de gloedkopie, S-curve, koel/warm
      float n0 = fract(sin(dot(gl_FragCoord.xy + fract(time)*61., vec2(12.9898, 78.233)))*43758.5453);
      vec2 u2 = vec2(min(vUv.x*uMax, uMax - px2.x*1.5), vUv.y); vec3 g2 = tent(b2, u2, px2);
      float eye = texture2D(b2, vec2(eyeU, .5)).r;
      if (bloomOn > .5) c += (texture2D(b1, vUv).rgb*.6 + g2*1.4)*bloom;
      c *= expo*eye;
      float around = dot(g2, vec3(.3, .59, .11))*expo*eye, sky = dz <= 1e-7 ? 1. : 0.;
      float held = pow(clamp(around, ${L.heldLo.toFixed(2)}, ${L.heldHi.toFixed(2)})*2., ${L.heldPow.toFixed(2)});
      float lifted = mix(clamp(pow(${L.openRef.toFixed(2)}/max(around, .01), ${L.openPow.toFixed(2)}), 1., ${L.maxOpen.toFixed(1)}), 1., 1. - (1. - night*.8)*bOpen);
      c *= mix(lifted, held, sky);
      c = bFilm(c, look.x, look.y);
      float l = dot(c, vec3(.3, .59, .11));
      c += look.z*vec3(-.012, .003, .015)*(1. - l)*smoothstep(0., .25, l) + look.w*vec3(.018, .005, -.02)*l*(1. - l*l*l*.9);
      c *= 1. - dot(p*vec2(1., .8), p*vec2(1., .8))*.22; // lichte lensrand
      gl_FragColor = vec4(clamp(c, 0., 1.) + (n0 - .5)*(.006 + bGrain*.03*(1. - smoothstep(.02, .3, l))), 1.); return; // korrel alleen in het donker
      #endif
      if (bloomOn > .5) c += (texture2D(b1, vUv).rgb*.6 + tent(b2, vUv, px2)*1.4)*bloom;
      if (agxOn > .5) {
        vec3 g = agx(c*expo); g = mix(g, g*vec3(1.02, 1., .97) + vec3(0., .002, .005), 1. - night*.6);
        c = mix(g, srgb(c), air);
        c *= 1. - dot(p*vec2(.9, 1.), p*vec2(.9, 1.))*.14;
      } else c = srgb(c);
      float n = fract(sin(dot(gl_FragCoord.xy + fract(time)*61., vec2(12.9898, 78.233)))*43758.5453);
      gl_FragColor = vec4(clamp(c, 0., 1.) + (n - .5)*.006, 1.); }`,
  { look: new THREE.Vector4(1.66, 1.12, 1, .5), bOpen: 1, bGrain: 0, eyeU: 1, uMax: 1,
    t: null, a: null, b1: null, b2: null, d: null, px2: new THREE.Vector2(), reproj: new THREE.Matrix4(), focus: new THREE.Vector4(), res: new THREE.Vector2(), tf: new THREE.Vector2(), blurK: 0, maxPx: 0, minPx: 1, zRev: 1, dbg: 0, aoK: 1, bloom: 0, expo: 1, contrast: 1, sat: 1, night: 0, agxOn: 1, aoOn: 1, bloomOn: 0, near: 1, far: 2, fogNear: 1e5, fogFar: 2e5, time: 0 }, beeld ? { BEELD: '' } : {});

  // TAA (?aa=taa): nieuw beeld (t, verschoven met jit px) over de geschiedenis (hist, vorig resultaat, onverschoven).
  // Buurt 3×3 in YCoCg: gewogen schatting op het onverschoven pixelmidden, gemiddelde ± spreiding als klem, dichtstbijzijnde
  // diepte voor de herprojectie (randen van voorwerpen volgen het voorwerp, niet de achtergrond). Geschiedenis met een
  // 5-taps Catmull-Rom (blijft scherp). Gewichten: lib/taa.js taaBlend.
  const T = TAA_TUNING;
  const mTaa = mat(/* glsl */ `precision highp float; uniform sampler2D t, hist; uniform highp sampler2D d; uniform mat4 reproj; uniform vec4 focus;
    uniform vec2 res, jit, tf; uniform float near, far, fresh, kAge, zRev; varying vec2 vUv;
    ${LZ}
    vec3 ycc(vec3 c){ return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25))); }
    vec3 rgb(vec3 c){ float q = c.x - c.z; return vec3(q + c.y, c.x + c.z, q - c.y); }
    vec3 memory(vec2 q){
      vec2 p = q*res, c = floor(p - .5) + .5, f = p - c, w0 = f*(-.5 + f*(1. - .5*f)), w1 = 1. + f*f*(-2.5 + 1.5*f), w2 = f*(.5 + f*(2. - 1.5*f)), w3 = f*f*(-.5 + .5*f), w = w1 + w2;
      vec2 ip = 1./res, a = (c - 1.)*ip, b = (c + w2/w)*ip, e = (c + 2.)*ip;
      vec3 s = texture2D(hist, vec2(b.x, a.y)).rgb*(w.x*w0.y) + texture2D(hist, vec2(a.x, b.y)).rgb*(w0.x*w.y) + texture2D(hist, b).rgb*(w.x*w.y) + texture2D(hist, vec2(e.x, b.y)).rgb*(w3.x*w.y) + texture2D(hist, vec2(b.x, e.y)).rgb*(w.x*w3.y);
      return max(s/(w.x*w0.y + w0.x*w.y + w.x*w.y + w3.x*w.y + w.x*w3.y), 0.);
    }
    void main(){
      vec2 p = vUv*res + jit; ivec2 m = ivec2(res) - 1, c = ivec2(floor(p)), nc = clamp(c, ivec2(0), m);
      vec3 s = vec3(0.), a = vec3(0.), b = vec3(0.), lo = vec3(1e9), hi = vec3(-1e9); float w = 0., best = 0., dn = zRev > .5 ? -1. : 2.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        ivec2 q = clamp(c + ivec2(x, y), ivec2(0), m); vec3 l = ycc(texelFetch(t, q, 0).rgb); vec2 o = vec2(c + ivec2(x, y)) + .5 - p; float k = exp(-2.29*dot(o, o));
        s += l*k; w += k; best = max(best, k); a += l; b += l*l; lo = min(lo, l); hi = max(hi, l);
        float dz = texelFetch(d, q, 0).r; if (zRev > .5 ? dz > dn : dz < dn) { dn = dz; nc = q; }
      }
      s /= w;
      vec2 q = (vec2(nc) + .5 - jit)/res; vec4 h4 = reproj*vec4(q*2. - 1., zRev > .5 ? dn : dn*2. - 1., 1.);
      vec2 go = h4.w > 1e-6 ? q - (h4.xy/h4.w*.5 + .5) : vec2(0.);
      if (focus.w > 0.) { float z = lz(dn); go *= smoothstep(focus.w, focus.w*1.5, distance(vec3((q*2. - 1.)*tf*z, -z), focus.xyz)); }
      vec2 from = vUv - go;
      if (fresh > .5 || h4.w <= 1e-6 || min(from.x, from.y) < 0. || max(from.x, from.y) > 1.) { gl_FragColor = vec4(rgb(s), 1.); return; }
      vec3 old = ycc(memory(from)); float speed = length(go*res);
      a /= 9.; vec3 sd = sqrt(max(b/9. - a*a, 0.))*mix(1.35, .95, clamp(speed*.12, 0., 1.)) + .002;
      lo = max(min(lo, s), a - sd); hi = min(max(hi, s), a + sd);
      vec3 mid = (lo + hi)*.5, hf = max((hi - lo)*.5, 1e-4), off = (old - mid)/hf; float out_ = max(abs(off.x), max(abs(off.y), abs(off.z)));
      if (out_ > 1.) old = mid + (old - mid)/out_;
      float k = mix(${T.kMin.toFixed(3)}, ${T.kMax.toFixed(3)}, clamp(speed*${T.speedPx.toFixed(3)}, 0., 1.))*mix(.35, 1., best);
      k = mix(k, min(1., k*${T.clipBoost.toFixed(2)}), clamp((out_ - 1.)*.5, 0., 1.)); k = max(k, kAge);
      gl_FragColor = vec4(clamp(rgb(mix(old, s, k)), 0., 1.), 1.);
    }`, { t: null, hist: null, d: null, reproj: new THREE.Matrix4(), focus: new THREE.Vector4(), res: new THREE.Vector2(), jit: new THREE.Vector2(), tf: new THREE.Vector2(), near: 1, far: 2, fresh: 1, kAge: 1, zRev: 1 });

  // CAS: contrast-adaptieve verscherping tijdens het opschalen naar het canvas (on = 0: alleen kopiëren, TAA zonder CAS).
  const mFinal = mat(/* glsl */ `precision highp float; uniform sampler2D t; uniform vec2 px; uniform float sharp, on; varying vec2 vUv;
    void main(){ if (on < .5) { gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.); return; } vec3 c = texture2D(t, vUv).rgb, n = texture2D(t, vUv + vec2(0., px.y)).rgb, s = texture2D(t, vUv - vec2(0., px.y)).rgb, e = texture2D(t, vUv + vec2(px.x, 0.)).rgb, w = texture2D(t, vUv - vec2(px.x, 0.)).rgb;
      vec3 mn = min(c, min(min(n, s), min(e, w))), mx = max(c, max(max(n, s), max(e, w)));
      vec3 k = sqrt(clamp(min(mn, 1. - mx)/max(mx, vec3(1e-4)), 0., 1.))*(-1./mix(8., 5., sharp));
      gl_FragColor = vec4((c + (n + s + e + w)*k)/(1. + 4.*k), 1.); }`, { t: null, px: new THREE.Vector2(), sharp: 0.5, on: 1 });

  let cfg = null, w = 0, h = 0, ow = 0, oh = 0, samples = -1;
  // bewegingsonscherpte: vorige view-projectie, snelheid/fps-toestand (lib/post.js), focus (eigen auto) in wereldruimte
  const blurOn = typeof location !== 'undefined' && parseBlurParam(new URLSearchParams(location.search).get('blur'));
  const blur = createBlurState(BLUR_TUNING), prevVP = new THREE.Matrix4(), curVP = new THREE.Matrix4(), invVP = new THREE.Matrix4();
  const focusW = new THREE.Vector4(), focusV = new THREE.Vector3();
  let havePrev = false, lastT = 0;
  let rt = null, ao = null, ao2 = null, ldr = null, bl1 = null, bl2 = null, bl2b = null, eyeFresh = true, eyeT = 0;
  // TAA: geschiedenis (ping-pong, HalfFloat: kleine stapjes van ~8 % blijven anders in 8 bit hangen), vorige view-projectie,
  // beeldteller voor de verschuiving, leeftijd sinds een reset. `carry` = geschiedenis van vóór een maatwissel (dynres):
  // uv-gebaseerd, dus het eerste beeld leest gewoon het oude formaat (geen flits zonder AA bij elke dynres-stap).
  let hist = null, hist2 = null, carry = null, taaAge = 0, taaFrame = 0, taaHave = false;
  const taaPrev = new THREE.Matrix4(), taaCur = new THREE.Matrix4(), taaInv = new THREE.Matrix4(), jit = { x: 0, y: 0 }, taaEye = new THREE.Vector3();
  const disposeAll = (keepHist = false) => {
    carry?.dispose(); carry = null;
    if (keepHist && hist) { carry = hist; hist2?.dispose(); hist = hist2 = null; }
    for (const x of [rt, ao, ao2, ldr, bl1, bl2, bl2b, hist, hist2]) { x?.depthTexture?.dispose(); x?.dispose(); } rt = ao = ao2 = ldr = bl1 = bl2 = bl2b = hist = hist2 = null;
  };
  const mk = (a, b, extra = {}) => {
    const t = new THREE.WebGLRenderTarget(Math.max(1, Math.round(a)), Math.max(1, Math.round(b)), { type: THREE.HalfFloatType, depthBuffer: false, ...extra });
    t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; t.texture.generateMipmaps = false;
    return t;
  };
  function alloc() {
    disposeAll(!!cfg.taa && taaHave);
    samples = cfg.msaa | 0;
    rt = mk(w, h, { depthBuffer: true, samples });
    rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height, THREE.FloatType);
    if (cfg.ao) { ao = mk(w / 2, h / 2, { type: THREE.UnsignedByteType }); ao2 = mk(w / 2, h / 2, { type: THREE.UnsignedByteType }); }
    if (beeld) { bl1 = mk(w / 4, h / 4); bl2 = mk(Math.max(1, Math.round(w / 16)) + 1, h / 16); bl2b = mk(bl2.width, bl2.height); eyeFresh = true; } // + oogkolom
    else if (cfg.bloom) { bl1 = mk(w / 4, h / 4); bl2 = mk(w / 16, h / 16); }
    if (cfg.cas || cfg.taa) ldr = mk(w, h, { type: THREE.UnsignedByteType });
    if (cfg.taa) { hist = mk(w, h); hist2 = mk(w, h); if (!carry) { taaHave = false; taaAge = 0; } }
  }
  const pass = (m, to) => { quad.material = m; r.setRenderTarget(to); r.render(pscene, pcam); };

  /** Uniforms van de veeg; geeft blurK terug (0 = uit dit frame). Na de scènerender: cameramatrices zijn bijgewerkt. */
  function blurUniforms(cam, g) {
    const now = performance.now(), dt = lastT ? (now - lastT) / 1000 : 0; lastT = now;
    curVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const st = api.blurBench > 0 ? { scale: api.blurBench } : blur.step(dt, cam.position); // blurBench: dev-meting met vaste sterkte
    let k = 0;
    if (havePrev && st.scale > 0) {
      g.reproj.value.multiplyMatrices(prevVP, invVP.copy(curVP).invert());
      const th = Math.tan((cam.fov * Math.PI) / 360);
      g.tf.value.set(th * cam.aspect, th); g.res.value.set(w, h);
      g.maxPx.value = BLUR_TUNING.maxFrac * h; g.minPx.value = BLUR_TUNING.minPx; g.zRev.value = cam.reversedDepth ? 1 : 0;
      if (focusW.w > 0) { focusV.set(focusW.x, focusW.y, focusW.z).applyMatrix4(cam.matrixWorldInverse); g.focus.value.set(focusV.x, focusV.y, focusV.z, focusW.w); } else g.focus.value.set(0, 0, 0, 0);
      k = st.scale;
    }
    prevVP.copy(curVP); havePrev = true;
    api.blurState = { k, speed: blur.speed, fps: blur.fps, gate: blur.gate };
    return k;
  }

  const api = {
    get config() { return cfg; },
    get size() { return { w, h, ow, oh }; },
    get target() { return rt; },
    /** ?beeld=2: camera-curve, oog en lucht inhouden in de grade-pass (src/lib/beeld.js). */
    beeld,
    /** dev: huidige oogopening (leest 1 texel terug; niet in de framelus gebruiken). */
    readEye() {
      if (!beeld || !bl2) return null;
      const W2 = bl2.width, H2 = bl2.height, buf = new Uint16Array(W2 * H2 * 4); r.readRenderTargetPixels(bl2, 0, 0, W2, H2, buf);
      const h2f = THREE.DataUtils.fromHalfFloat, eye = h2f(buf[(H2 >> 1) * W2 * 4 + (W2 - 1) * 4]), ex = postStrengths(0, api.tuning).exposure;
      const ar = []; for (let y = 0; y < H2; y++) for (let x = 0; x < W2 - 1; x++) { const i = (y * W2 + x) * 4; ar.push((h2f(buf[i]) * .3 + h2f(buf[i + 1]) * .59 + h2f(buf[i + 2]) * .11) * ex * eye); }
      ar.sort((a, b) => a - b); const q = (f) => +ar[Math.floor(ar.length * f)].toFixed(3);
      return { eye, around: { p10: q(0.1), p50: q(0.5), p90: q(0.9) } };
    },
    tuning: POST_TUNING,
    /** ?blur=1: bewegingsonscherpte aan (standaard uit). */
    blurOn,
    /** dev: vaste veegsterkte voor metingen (0 = uit, gewone snelheidsregel) */
    blurBench: 0,
    /** dev: laatste veegtoestand { k, speed (m/s), fps, gate } */
    blurState: null,
    /** Wat scherp blijft bij de veeg (de eigen auto/fiets): wereldpositie + straal (m); r ≤ 0 = niets. */
    setBlurFocus(x, y, z, r) { focusW.set(x, y, z, r); },
    /** 'ao' = alleen de AO-buffer tonen (dev: window.__post.debug = 'ao') */
    debug: null,
    /** cfg = null → uit (directe render). Maten: intern w × h, canvas ow × oh. */
    configure(next, sizes) {
      const was = cfg; cfg = next ? { ...next } : null;
      if (!cfg) { disposeAll(); w = h = 0; return; }
      const same = was && sizes.w === w && sizes.h === h && (cfg.msaa | 0) === samples && !!was.ao === !!cfg.ao && !!was.bloom === !!cfg.bloom && !!was.cas === !!cfg.cas && !!was.taa === !!cfg.taa && rt;
      ({ w, h, ow, oh } = sizes);
      if (!same) alloc();
    },
    /** Eén frame: scène in het HDR-doel, passes, resultaat op het canvas. o.night 0..1. */
    render(scene, cam, o = {}) {
      if (!cfg) { r.setRenderTarget(null); r.render(scene, cam); return; }
      const s = postStrengths(o.night ?? 0, api.tuning);
      const taa = !!cfg.taa;
      if (!o.skipScene) { // skipScene: alleen de passes (meten)
        r.setRenderTarget(rt);
        if (taa && !api.taaFreeze) { // verschoven projectie alleen voor de scène; daarna meteen terug (veeg, herprojectie, rest van het spel)
          taaJitter(taaFrame++, jit); const e = cam.projectionMatrix.elements, was = jitterProjection(e, jit.x, jit.y, w, h);
          cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
          try { r.render(scene, cam); } finally { e[8] = was[0]; e[9] = was[1]; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
        } else { jit.x = jit.y = 0; r.render(scene, cam); }
      }
      const D = rt.depthTexture, near = cam.near, far = cam.far;
      if (cfg.ao) {
        const th = Math.tan((cam.fov * Math.PI) / 360);
        let u = mAo.uniforms; u.d.value = D; u.px.value.set(1 / w, 1 / h); u.tf.value.set(th * cam.aspect, th); u.near.value = near; u.far.value = far;
        u.rad.value = api.tuning.aoRadius; u.radFar.value = api.tuning.aoFar; u.fadeEnd.value = api.tuning.aoFadeEnd; u.scrH.value = h; u.aoGain.value = api.tuning.aoGain ?? 2.4;
        u.bias.value = api.tuning.aoBias ?? .14; u.minH.value = api.tuning.aoMinH ?? 0;
        pass(mAo, ao);
        u = mBlur.uniforms; u.t.value = ao.texture; u.d.value = D; u.px.value.set(2 / w, 2 / h); u.near.value = near; u.far.value = far;
        pass(mBlur, ao2);
      }
      if (beeld) { // altijd (ook zonder bloom): gloedkopie + oog
        const u = mDown.uniforms; u.t.value = rt.texture; u.px.value.set(1 / w, 1 / h); u.first.value = 2; pass(mDown, bl1);
        [bl2, bl2b] = [bl2b, bl2]; // bl2 = nieuw, bl2b = vorig beeld (oog)
        const now = performance.now(), dt = eyeT ? (now - eyeT) / 1000 : 0; eyeT = now;
        const e = mDownEye.uniforms, W2 = bl2.width - 1; e.t.value = bl1.texture; e.prev.value = bl2b.texture; e.px.value.set(1 / bl1.width, 1 / bl1.height);
        e.n.value.set(W2, bl2.height); e.eyeU.value = (W2 + 0.5) / bl2.width; e.k.value = eyeFresh ? 1 : eyeStep(dt); e.key.value = o.look?.key ?? 0.35; e.ex.value = s.exposure;
        eyeFresh = false; pass(mDownEye, bl2);
      } else if (cfg.bloom) {
        let u = mDown.uniforms; u.t.value = rt.texture; u.px.value.set(1 / w, 1 / h); u.first.value = 1; pass(mDown, bl1);
        u.t.value = bl1.texture; u.px.value.set(1 / bl1.width, 1 / bl1.height); u.first.value = 0; pass(mDown, bl2);
      }
      const g = mGrade.uniforms;
      g.t.value = rt.texture; g.d.value = D; g.a.value = ao2?.texture ?? null; g.b1.value = bl1?.texture ?? null; g.b2.value = bl2?.texture ?? null;
      if (bl2) g.px2.value.set(1 / bl2.width, 1 / bl2.height);
      if (beeld) {
        const W2 = bl2.width - 1, lk = o.look; g.uMax.value = W2 / bl2.width; g.eyeU.value = (W2 + 0.5) / bl2.width;
        if (lk) { g.look.value.set(lk.con, lk.sat, lk.cool, lk.warm); g.bOpen.value = lk.open; g.bGrain.value = lk.grain ?? 0; }
      }
      g.dbg.value = api.debug === 'ao' ? 1 : 0; g.aoOn.value = cfg.ao ? 1 : 0; g.bloomOn.value = cfg.bloom ? 1 : 0; g.agxOn.value = cfg.agx ? 1 : 0;
      g.aoK.value = s.ao; g.bloom.value = s.bloom; g.expo.value = cfg.agx || beeld ? s.exposure : 1; g.contrast.value = s.contrast; g.sat.value = s.sat;
      g.blurK.value = blurOn ? blurUniforms(cam, g) : 0;
      g.night.value = o.night ?? 0; g.near.value = near; g.far.value = far; g.time.value = (o.time ?? 0) % 1000;
      const fog = o.fog; g.fogNear.value = fog?.isFog ? fog.near : 1e5; g.fogFar.value = fog?.isFog ? fog.far : 2e5;
      if (taa) {
        pass(mGrade, ldr);
        const tu = mTaa.uniforms, jump = taaHave && cam.position.distanceTo(taaEye) > TAA_TUNING.jumpM;
        taaCur.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
        if (taaHave && !jump) tu.reproj.value.multiplyMatrices(taaPrev, taaInv.copy(taaCur).invert());
        else taaAge = 0;
        const th = Math.tan((cam.fov * Math.PI) / 360);
        tu.t.value = ldr.texture; tu.d.value = D; tu.hist.value = (carry ?? hist).texture; tu.res.value.set(w, h); tu.jit.value.set(jit.x, jit.y);
        tu.tf.value.set(th * cam.aspect, th); tu.near.value = near; tu.far.value = far; tu.zRev.value = cam.reversedDepth ? 1 : 0;
        tu.fresh.value = taaHave && !jump ? 0 : 1; tu.kAge.value = taaAgeK(taaAge);
        if (focusW.w > 0) { focusV.set(focusW.x, focusW.y, focusW.z).applyMatrix4(cam.matrixWorldInverse); tu.focus.value.set(focusV.x, focusV.y, focusV.z, focusW.w); } else tu.focus.value.set(0, 0, 0, 0);
        pass(mTaa, hist2);
        [hist, hist2] = [hist2, hist]; carry?.dispose(); carry = null;
        taaPrev.copy(taaCur); taaEye.copy(cam.position); taaHave = true; taaAge++;
        const f = mFinal.uniforms; f.t.value = hist.texture; f.px.value.set(1 / w, 1 / h); f.sharp.value = s.sharp * api.taaSharp; f.on.value = cfg.cas ? 1 : 0;
        pass(mFinal, null);
      } else if (cfg.cas) {
        pass(mGrade, ldr);
        const f = mFinal.uniforms; f.t.value = ldr.texture; f.px.value.set(1 / w, 1 / h); f.sharp.value = s.sharp; f.on.value = 1;
        pass(mFinal, null);
      } else pass(mGrade, null);
    },
    /** ?aa=taa: temporele AA aan (lib/taa.js). */
    get taaOn() { return !!cfg?.taa; },
    /** Nog aan het opbouwen na een reset (foto's: een paar keer extra tekenen, src/renderSystem.js `captures`). */
    get taaSettling() { return !!cfg?.taa && taaAge < TAA_TUNING.settle; },
    /** Eigen auto/figuur scherp houden (veeg en TAA): main/gameLoop zet de focus alleen als dit waar is. */
    get wantsFocus() { return blurOn || !!cfg?.taa; },
    /** dev: CAS-sterkte bij TAA (vermenigvuldiger op POST_TUNING.sharp). */
    taaSharp: 1,
    /** dev: geen verschuiving (A/B, metingen: de geschiedenis werkt dan als gewone vervaging). */
    taaFreeze: false,
    /** Geschiedenis weg (bv. na een harde scènewissel). */
    taaReset() { taaHave = false; taaAge = 0; },
    dispose() { disposeAll(); for (const m of [mAo, mBlur, mDown, mGrade, mFinal, mDownEye, mTaa]) m?.dispose(); quad.geometry.dispose(); },
  };
  return api;
}
