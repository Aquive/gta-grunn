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
// Diepte: de renderer gebruikt een omgekeerde dieptebuffer (src/depth.js): 1 = near, 0 = far/lucht, clip [0, 1].
// De depthTexture is daarom FloatType (32-bit) en `lz()` hieronder rekent met die omgekeerde afbeelding.

import * as THREE from 'three';
import { postStrengths, POST_TUNING, parseBlurParam, createBlurState, BLUR_TUNING } from './lib/post.js';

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
  const mat = (fs, u) => new THREE.ShaderMaterial({
    vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false,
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

  // Bloom: 2 verkleiningen (1/4 en 1/16) met 3×3 bilineaire taps; eerste met Karis-weging tegen vuurvliegjes.
  const mDown = mat(/* glsl */ `uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vUv;
    void main(){ vec3 c = vec3(0.); float w = 0.;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec3 s = texture2D(t, vUv + vec2(x, y)*px*2.).rgb; float k = (x == 0 ? 2. : 1.)*(y == 0 ? 2. : 1.);
        if (first > .5) { s = min(s, vec3(16.)); k /= 1. + dot(s, vec3(.3)); } c += s*k; w += k; }
      gl_FragColor = vec4(c/w, 1.); }`, { t: null, px: new THREE.Vector2(), first: 0 });

  const mGrade = mat(/* glsl */ `precision highp float; uniform sampler2D t, a, b1, b2; uniform highp sampler2D d; uniform vec2 px2;
    uniform mat4 reproj; uniform vec4 focus; uniform vec2 res, tf; uniform float blurK, maxPx, minPx, zRev;
    uniform float dbg, aoK, bloom, expo, contrast, sat, night, agxOn, aoOn, bloomOn, near, far, fogNear, fogFar, time; varying vec2 vUv;
    ${LZ}
    vec3 agx(vec3 v){
      const mat3 M = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104);
      const mat3 I = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116);
      v = M*v; v = clamp((log2(max(v, 1e-10)) + 12.47393)/16.5, 0., 1.); vec3 x2 = v*v, x4 = x2*x2;
      v = 15.5*x4*x2 - 40.14*x4*v + 31.96*x4 - 6.868*x2*v + .4298*x2 + .1191*v - .00232;
      float l = dot(v, vec3(.2126, .7152, .0722)); v = pow(max(v, 0.), vec3(contrast)); v = l + (v - l)*sat; return I*clamp(v, 0., 1.); }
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
      if (bloomOn > .5) c += (texture2D(b1, vUv).rgb*.6 + tent(b2, vUv, px2)*1.4)*bloom;
      if (agxOn > .5) {
        vec3 g = agx(c*expo); g = mix(g, g*vec3(1.02, 1., .97) + vec3(0., .002, .005), 1. - night*.6);
        c = mix(g, srgb(c), air);
        c *= 1. - dot(p*vec2(.9, 1.), p*vec2(.9, 1.))*.14;
      } else c = srgb(c);
      float n = fract(sin(dot(gl_FragCoord.xy + fract(time)*61., vec2(12.9898, 78.233)))*43758.5453);
      gl_FragColor = vec4(clamp(c, 0., 1.) + (n - .5)*.006, 1.); }`,
  { t: null, a: null, b1: null, b2: null, d: null, px2: new THREE.Vector2(), reproj: new THREE.Matrix4(), focus: new THREE.Vector4(), res: new THREE.Vector2(), tf: new THREE.Vector2(), blurK: 0, maxPx: 0, minPx: 1, zRev: 1, dbg: 0, aoK: 1, bloom: 0, expo: 1, contrast: 1, sat: 1, night: 0, agxOn: 1, aoOn: 1, bloomOn: 0, near: 1, far: 2, fogNear: 1e5, fogFar: 2e5, time: 0 });

  // CAS: contrast-adaptieve verscherping tijdens het opschalen naar het canvas.
  const mFinal = mat(/* glsl */ `precision highp float; uniform sampler2D t; uniform vec2 px; uniform float sharp; varying vec2 vUv;
    void main(){ vec3 c = texture2D(t, vUv).rgb, n = texture2D(t, vUv + vec2(0., px.y)).rgb, s = texture2D(t, vUv - vec2(0., px.y)).rgb, e = texture2D(t, vUv + vec2(px.x, 0.)).rgb, w = texture2D(t, vUv - vec2(px.x, 0.)).rgb;
      vec3 mn = min(c, min(min(n, s), min(e, w))), mx = max(c, max(max(n, s), max(e, w)));
      vec3 k = sqrt(clamp(min(mn, 1. - mx)/max(mx, vec3(1e-4)), 0., 1.))*(-1./mix(8., 5., sharp));
      gl_FragColor = vec4((c + (n + s + e + w)*k)/(1. + 4.*k), 1.); }`, { t: null, px: new THREE.Vector2(), sharp: 0.5 });

  let cfg = null, w = 0, h = 0, ow = 0, oh = 0, samples = -1;
  // bewegingsonscherpte: vorige view-projectie, snelheid/fps-toestand (lib/post.js), focus (eigen auto) in wereldruimte
  const blurOn = typeof location !== 'undefined' && parseBlurParam(new URLSearchParams(location.search).get('blur'));
  const blur = createBlurState(BLUR_TUNING), prevVP = new THREE.Matrix4(), curVP = new THREE.Matrix4(), invVP = new THREE.Matrix4();
  const focusW = new THREE.Vector4(), focusV = new THREE.Vector3();
  let havePrev = false, lastT = 0;
  let rt = null, ao = null, ao2 = null, ldr = null, bl1 = null, bl2 = null;
  const disposeAll = () => { for (const x of [rt, ao, ao2, ldr, bl1, bl2]) { x?.depthTexture?.dispose(); x?.dispose(); } rt = ao = ao2 = ldr = bl1 = bl2 = null; };
  const mk = (a, b, extra = {}) => {
    const t = new THREE.WebGLRenderTarget(Math.max(1, Math.round(a)), Math.max(1, Math.round(b)), { type: THREE.HalfFloatType, depthBuffer: false, ...extra });
    t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter; t.texture.generateMipmaps = false;
    return t;
  };
  function alloc() {
    disposeAll();
    samples = cfg.msaa | 0;
    rt = mk(w, h, { depthBuffer: true, samples });
    rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height, THREE.FloatType);
    if (cfg.ao) { ao = mk(w / 2, h / 2, { type: THREE.UnsignedByteType }); ao2 = mk(w / 2, h / 2, { type: THREE.UnsignedByteType }); }
    if (cfg.bloom) { bl1 = mk(w / 4, h / 4); bl2 = mk(w / 16, h / 16); }
    if (cfg.cas) ldr = mk(w, h, { type: THREE.UnsignedByteType });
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
      const same = was && sizes.w === w && sizes.h === h && (cfg.msaa | 0) === samples && !!was.ao === !!cfg.ao && !!was.bloom === !!cfg.bloom && !!was.cas === !!cfg.cas && rt;
      ({ w, h, ow, oh } = sizes);
      if (!same) alloc();
    },
    /** Eén frame: scène in het HDR-doel, passes, resultaat op het canvas. o.night 0..1. */
    render(scene, cam, o = {}) {
      if (!cfg) { r.setRenderTarget(null); r.render(scene, cam); return; }
      const s = postStrengths(o.night ?? 0, api.tuning);
      if (!o.skipScene) { r.setRenderTarget(rt); r.render(scene, cam); } // skipScene: alleen de passes (meten)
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
      if (cfg.bloom) {
        let u = mDown.uniforms; u.t.value = rt.texture; u.px.value.set(1 / w, 1 / h); u.first.value = 1; pass(mDown, bl1);
        u.t.value = bl1.texture; u.px.value.set(1 / bl1.width, 1 / bl1.height); u.first.value = 0; pass(mDown, bl2);
      }
      const g = mGrade.uniforms;
      g.t.value = rt.texture; g.d.value = D; g.a.value = ao2?.texture ?? null; g.b1.value = bl1?.texture ?? null; g.b2.value = bl2?.texture ?? null;
      if (bl2) g.px2.value.set(1 / bl2.width, 1 / bl2.height);
      g.dbg.value = api.debug === 'ao' ? 1 : 0; g.aoOn.value = cfg.ao ? 1 : 0; g.bloomOn.value = cfg.bloom ? 1 : 0; g.agxOn.value = cfg.agx ? 1 : 0;
      g.aoK.value = s.ao; g.bloom.value = s.bloom; g.expo.value = cfg.agx ? s.exposure : 1; g.contrast.value = s.contrast; g.sat.value = s.sat;
      g.blurK.value = blurOn ? blurUniforms(cam, g) : 0;
      g.night.value = o.night ?? 0; g.near.value = near; g.far.value = far; g.time.value = (o.time ?? 0) % 1000;
      const fog = o.fog; g.fogNear.value = fog?.isFog ? fog.near : 1e5; g.fogFar.value = fog?.isFog ? fog.far : 2e5;
      if (cfg.cas) {
        pass(mGrade, ldr);
        const f = mFinal.uniforms; f.t.value = ldr.texture; f.px.value.set(1 / w, 1 / h); f.sharp.value = s.sharp;
        pass(mFinal, null);
      } else pass(mGrade, null);
    },
    dispose() { disposeAll(); for (const m of [mAo, mBlur, mDown, mGrade, mFinal]) m.dispose(); quad.geometry.dispose(); },
  };
  return api;
}
