// HDR-lucht van foto's (?beeld=2): vijf CC0-HDRI's van Poly Haven (public/sky/, ingepakt door scripts/fetch-hdri.mjs als
// 8-bit kleur + helderheidskaart) als koepel én als omgevingsbelichting (PMREM in skyLucht.js), dus ook in spiegelingen.
// De zon is ons eigen licht: de foto is gedraaid zodat zijn zongloed bij de spelzon staat (en in hoogte vervormd, zodat
// hij er ook in hoogte bij komt); de schijf is uit de foto gehaald. Helderheid volgt onze eigen lucht (lib/lucht.js
// skyLight: zenit/horizon, voorbelichting); keuze per uur/weer/dek in lib/beeld.js `pickSky`, overvloeien in SKY_FADE_S.
// Opzet naar Volta src/sky.js (https://github.com/jcllobet/volta, MIT, Copyright (c) 2026 jcllobet; licentietekst in
// src/lib/beeld.js).
import * as THREE from 'three';
import { PACK, WARP_GLSL, pickSky, photoGain, lum, SKY_FADE_S } from './lib/beeld.js';

const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';

/** GLSL: uniforms en `bPhoto(d)` (lineair licht, in de eenheden van onze lucht, × uFoto-weging door de aanroeper). */
export const FOTO_GLSL = /* glsl */`
uniform sampler2D uPA, uGA, uPB, uGB;
uniform vec3 uKA, uKB;
uniform vec2 uWA, uWB;
uniform float uMix, uFoto, uSunEl, uFlat, uFlatL;
${WARP_GLSL}
vec3 bTex(sampler2D P, sampler2D G, vec3 d, vec2 w){
  float az = atan(d.x, -d.z), e = asin(clamp(d.y, 0., 1.));
  float s = w.y > 0. ? bWarp(e, uSunEl, w.y) : e;
  vec2 q = vec2(fract((az - w.x)/6.2831853 + .5), clamp(s/1.5707963, .001, .999));
  vec3 p = texture2D(P, q).rgb + (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5)/255.;
  return p*p*${PACK.S.toFixed(2)}*exp2(texture2D(G, q).r*${PACK.STOPS.toFixed(1)});
}
vec3 bPhoto(vec3 d){
  vec3 c = bTex(uPA, uGA, d, uWA)*uKA;
  if (uMix > .001) c = mix(c, bTex(uPB, uGB, d, uWB)*uKB, uMix);
  // regen: vlak en helder (een echt dek is het lichtste in de straat en bijna egaal)
  return mix(c, vec3(uFlatL), .5*uFlat)*(1. + .35*uFlat);
}
`;

const loader = typeof document !== 'undefined' ? new THREE.TextureLoader() : null;
const texOpts = (t) => { t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
const black = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; };

/**
 * → { uniforms, update(L, rain, dt): boolean (true = omgevingsmap opnieuw bakken), ready, stats }.
 * L = scene.userData.lucht (daycycle). Laadt de manifest en alleen de foto's die nodig zijn (hooguit 3 op de GPU).
 */
export function createSkyFoto() {
  const empty = black();
  const u = {
    uPA: { value: empty }, uGA: { value: empty }, uPB: { value: empty }, uGB: { value: empty },
    uKA: { value: new THREE.Vector3() }, uKB: { value: new THREE.Vector3() },
    uWA: { value: new THREE.Vector2() }, uWB: { value: new THREE.Vector2() },
    uMix: { value: 0 }, uFoto: { value: 0 }, uSunEl: { value: 0.5 }, uFlat: { value: 0 }, uFlatL: { value: 0 },
  };
  const info = new Map(); // id → manifestregel
  const tex = new Map(); // id → { P, G, used }
  const loading = new Set();
  let A = null, B = null, mix = 0, want = null, lastBakeMix = -1, intro = 0;
  const stats = { a: null, b: null, mix: 0, loads: 0 };

  fetch(`${BASE}sky/hdri.json`).then((r) => r.json()).then((list) => { for (const e of list) info.set(e.id, e); }).catch((e) => console.warn('[beeld] hdri.json', e));

  function load(id) {
    if (tex.has(id) || loading.has(id) || !info.has(id) || !loader) return;
    loading.add(id);
    const one = (f) => new Promise((res, rej) => loader.load(`${BASE}sky/${f}`, (t) => res(texOpts(t)), undefined, rej));
    Promise.all([one(`sky-${id}.webp`), one(`sky-${id}-hdr.webp`)]).then(([P, G]) => {
      tex.set(id, { P, G, used: performance.now() }); stats.loads++;
      // hooguit 3 op de GPU (2 in beeld + 1 vorige)
      if (tex.size > 3) { const old = [...tex.entries()].filter(([k]) => k !== A && k !== B && k !== id).sort((a, b) => a[1].used - b[1].used)[0]; if (old) { old[1].P.dispose(); old[1].G.dispose(); tex.delete(old[0]); } }
    }).catch((e) => console.warn('[beeld] luchtfoto', id, e)).finally(() => loading.delete(id));
  }

  /** Draaiing (kompas-azimut, rad) en zonhoogte in de foto (rad; 0 = geen zon: niet vervormen) voor foto id. */
  function hang(id, L, out, time) {
    const e = info.get(id), sd = L.sunDir, md = L.moonDir;
    if (e?.sun) out.set(Math.atan2(sd[0], -sd[2]), Math.max(0.02, e.sunEl * Math.PI / 180));
    else out.set(Math.atan2(md[0], -md[2]) + time * 0.0006, 0); // zonder zon: langzaam meedrijven met de wind
  }
  function gain(id, L, out) {
    const e = info.get(id), s = L.sky, g = photoGain(e?.mean ?? 0.5, s.zenith, s.horizon, s.night);
    out.set(g[0], g[1], g[2]);
  }

  let time = 0;
  return {
    uniforms: u,
    stats,
    get ready() { return u.uFoto.value > 0; },
    /** Per frame. Geeft true als de omgevingsmap mee moet (foto erbij, overvloeien loopt). */
    update(L, rain = 0, dt = 0) {
      time += dt;
      if (!L || !info.size) return false;
      const el = Math.asin(Math.max(-1, Math.min(1, L.sunDir[1]))) * 180 / Math.PI;
      want = pickSky(el, L.cover, rain, L.sky.thick);
      load(want);
      let bake = false;
      if (!A) { if (tex.has(want)) { A = want; bake = true; } else return false; }
      if (want !== A && want !== B && tex.has(want)) { if (B && mix > 0.5) A = B; B = want; mix = 0; lastBakeMix = 0; }
      if (B) {
        if (B === A) { B = null; mix = 0; }
        else {
          mix = Math.min(1, mix + dt / SKY_FADE_S);
          if (mix >= 1) { A = B; B = null; mix = 0; bake = true; } else if (mix - lastBakeMix > 0.2) { lastBakeMix = mix; bake = true; }
        }
      }
      if (u.uFoto.value < 1) { intro = Math.min(1, intro + dt / 1.5); u.uFoto.value = intro; bake = bake || intro >= 1; }
      const ta = tex.get(A), tb = B ? tex.get(B) : null;
      ta.used = performance.now(); if (tb) tb.used = ta.used;
      u.uPA.value = ta.P; u.uGA.value = ta.G; hang(A, L, u.uWA.value, time); gain(A, L, u.uKA.value);
      if (tb) { u.uPB.value = tb.P; u.uGB.value = tb.G; hang(B, L, u.uWB.value, time); gain(B, L, u.uKB.value); }
      u.uMix.value = tb ? mix * mix * (3 - 2 * mix) : 0;
      u.uSunEl.value = Math.asin(Math.max(-1, Math.min(1, L.sunDir[1])));
      const r = Math.min(1, Math.max(0, rain));
      u.uFlat.value = r * L.sky.day; u.uFlatL.value = lum(u.uKA.value.toArray()) * 0.5 * 1.1;
      stats.a = A; stats.b = B; stats.mix = u.uMix.value;
      return bake;
    },
  };
}
