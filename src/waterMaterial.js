// Deels naar leuven.site (https://github.com/bart6114/leuven.site), MIT-licentie, Copyright (c) 2026 Living Boston contributors.
// Grachtwater-shader: MeshStandardMaterial met een patch (onBeforeCompile), zodat schaduw, mist, zonglinstering en
// de omgevingsmap (lucht) van three blijven werken. Erbovenop:
// - golven: drie bewegende schalen van de water-normalmap (wind uit WATER_UNIFORMS.uWind, regen = meer golfslag);
// - spiegelreflectie van de stad (src/waterReflection.js) via een texture-matrix, gebroken door de golven en met
//   fresnel; waar het waterpeil te ver van het spiegelvlak ligt valt hij terug op de lucht (omgevingsmap);
// - oeverkaart (vervaagd watermasker, 2 m/texel): donkere rand langs de kademuur, troebel-groen naar de kant;
// - lange lichtstrepen: alleen echte lichtbronnen (lantaarns, ramen) boven de daglichtdrempel trekken een gebroken
//   streep naar de kijker toe.
// - ?spiegel=2 (define GTA_WATER_V2, src/waterReflection.js): rimpeling groeit met de afstand achter het water (diepte
//   van het spiegelbeeld), naar Volta (MIT, Copyright (c) 2026 jcllobet; zie src/lib/spiegel.js en src/credits.js).
// Licht- en streeptechniek naar leuven.site `water.ts` (MIT, © leuven.site-auteurs; zie src/credits.js en README).
import * as THREE from 'three';
import { shoreBox } from './lib/waterReflection.js';

/** Gedeelde uniforms (één watermateriaal, maar zo kunnen ook kopieën meedoen). */
export const WATER_UNIFORMS = {
  uReflTex: { value: null },
  uReflMat: { value: new THREE.Matrix4() },
  uReflOn: { value: 0 },
  uReflPlane: { value: -2 },
  uWTime: { value: 0 },
  uWind: { value: new THREE.Vector2(0.8, 0.6) },
  uChop: { value: 1 },
  uLightThr: { value: 3 },
  uShoreTex: { value: null },
  uShoreBox: { value: new THREE.Vector4(0, 0, 0, 0) },
};

/** Kleuren van het nieuwe water (lineair, vóór belichting): Groninger grachten zijn donker groenbruin. */
export const WATER_LOOK = { color: '#24413b', roughness: 0.07, metalness: 0.0, envMapIntensity: 0.9 };

const VERT_HEAD = 'varying vec3 vWaterW;\n';
const VERT_BODY = `
  {
    vec4 gw = vec4(transformed, 1.0);
    #ifdef USE_BATCHING
      gw = batchingMatrix * gw;
    #endif
    #ifdef USE_INSTANCING
      gw = instanceMatrix * gw;
    #endif
    vWaterW = (modelMatrix * gw).xyz;
  }
`;

const FRAG_HEAD = /* glsl */ `
varying vec3 vWaterW;
uniform sampler2D uReflTex, uShoreTex;
uniform mat4 uReflMat;
uniform float uReflOn, uReflPlane, uWTime, uChop, uLightThr;
uniform vec2 uWind;
uniform vec4 uShoreBox;
#ifdef GTA_WATER_V2
// naar Volta (MIT, src/road/reflection.js PLANAR): de alpha van het spiegelbeeld is 1/afstand tot wat daar
// weerspiegelt (0 = lucht). Een golfje kantelt de straal; het beeld verschuift met die afstand achter het water, dus een
// verre gevel wiegt meer dan een romp aan de waterlijn.
float gtaReflGrow(vec2 uv, float near) {
  float a = texture2D(uReflTex, uv).a;
  if (a <= 0.0) return 1.0; // lucht
  float beyond = max(1.0 / a - near, 0.0);
  return beyond / (beyond + near + 2.0);
}
#endif
vec3 gWN; vec2 gSl; float gDist;
// helling uit drie bewegende, gedraaide schalen van de normalmap (rgb = helling, zie materials.waterNormalTexture)
vec2 gtaWaveSlope(vec2 p, float t) {
  vec2 s = (texture2D(normalMap, p * 0.11 + uWind * t * 0.035).xy * 2.0 - 1.0) * 0.55;
  s += (texture2D(normalMap, mat2(0.8, 0.6, -0.6, 0.8) * p * 0.29 - uWind.yx * t * 0.06 + 0.37).xy * 2.0 - 1.0) * 0.38;
  s += (texture2D(normalMap, mat2(0.6, -0.8, 0.8, 0.6) * p * 0.043 + uWind * t * 0.016 + 0.71).xy * 2.0 - 1.0) * 0.7;
  return s;
}
`;

const FRAG_NORMAL = /* glsl */ `
  gDist = distance(cameraPosition, vWaterW);
  // ver weg middelt de golfjes uit (minder ruis, rustiger spiegel)
  gSl = gtaWaveSlope(vWaterW.xz, uWTime) * uChop * (0.3 + 0.7 / (1.0 + gDist * 0.025));
  gWN = normalize(vec3(-gSl.x * 0.16, 1.0, -gSl.y * 0.16));
  normal = normalize((viewMatrix * vec4(gWN, 0.0)).xyz);
`;

const FRAG_OUT = /* glsl */ `
  {
    vec3 V = normalize(cameraPosition - vWaterW);
    float NdV = clamp(dot(gWN, V), 0.0, 1.0);
    float fr = 0.02 + 0.98 * pow(1.0 - NdV, 5.0);
    // oever: 1 midden in de gracht, ~0,5 op de rand (vervaagd masker)
    float shore = 1.0;
    if (uShoreBox.z > 0.0) shore = texture2D(uShoreTex, (vWaterW.xz - uShoreBox.xy) / uShoreBox.zw).r;
    float open = smoothstep(0.48, 0.95, shore);
    // troebel groen langs de kant, donkerder in het midden; schaduw van de kademuur
    outgoingLight *= mix(vec3(0.62, 0.66, 0.6), vec3(1.0), open);
    vec3 env = outgoingLight;
    float have = 0.0;
    vec3 refl = vec3(0.0), tail = vec3(0.0);
    if (uReflOn > 0.001) {
      float planeOk = 1.0 - smoothstep(0.35, 0.9, abs(vWaterW.y - uReflPlane));
      vec4 rp = uReflMat * vec4(vWaterW, 1.0);
      if (rp.w > 0.001 && planeOk > 0.0) {
        vec2 ruv = rp.xy / rp.w;
        float amp = (0.012 + 0.012 * uChop) / (1.0 + gDist * 0.012);
        #ifdef GTA_WATER_V2
          amp *= 0.3 + 1.5 * gtaReflGrow(clamp(ruv, 0.0, 1.0), gDist);
        #endif
        vec2 d0 = gSl * amp;
        // drie tikken, verticaal uitgerekt: golven die naar de kijker kantelen rekken het beeld uit
        for (int i = 0; i < 3; i++) {
          float t = float(i) * 0.5 - 0.5;
          refl += texture2D(uReflTex, ruv + d0 * (1.0 + t * 0.8) + vec2(0.0, t * amp * (0.8 + abs(gSl.y) * 6.0))).rgb;
        }
        refl /= 3.0;
        vec2 e = min(ruv, 1.0 - ruv);
        have = uReflOn * planeOk * smoothstep(0.0, 0.02, min(e.x, e.y));
        // lichtstrepen: monsters verder weg (van de kijker af) boven de drempel trekken een streep naar ons toe
        vec2 away = -V.xz / max(length(V.xz), 1e-3);
        float L = min(34.0, (2.0 + gDist * 0.12) * uChop) * (1.0 - 0.5 * smoothstep(0.5, 0.95, V.y));
        float tw = 0.0;
        for (int i = 1; i <= 7; i++) {
          float f = float(i) / 7.0, wt = exp(-f * 2.4);
          vec3 q = vWaterW + vec3(away.x, 0.0, away.y) * (f * f * L) + vec3(gSl.x, 0.0, gSl.y) * f * 0.6;
          vec4 sp = uReflMat * vec4(q, 1.0);
          vec3 s = texture2D(uReflTex, sp.xy / max(sp.w, 0.001) + d0 * (1.0 + 2.0 * f)).rgb;
          tail += max(s - uLightThr, 0.0) * wt; tw += wt;
        }
        float brk = texture2D(normalMap, vWaterW.xz * vec2(0.09, 0.22) + uWind * uWTime * 0.05).g;
        tail *= have / tw * (0.25 + 1.6 * smoothstep(0.35, 0.75, brk + gSl.y * 0.6));
      }
    }
    float k = clamp(fr * 1.45 + 0.12, 0.0, 0.92);
    outgoingLight = mix(env, refl, k * have) + tail * 2.6;
  }
`;

/**
 * Patcht het watermateriaal (MeshStandardMaterial met normalMap). `night` lampen/ramen komen via de reflectie.
 * Geeft het materiaal terug; `material.userData.waterPatched = true`.
 */
export function patchWaterMaterial(material) {
  if (material.userData.waterPatched) return material;
  material.userData.waterPatched = true;
  material.userData.oldLook = { color: material.color.clone(), roughness: material.roughness, metalness: material.metalness, envMapIntensity: material.envMapIntensity };
  material.color.set(WATER_LOOK.color);
  material.roughness = WATER_LOOK.roughness;
  material.metalness = WATER_LOOK.metalness;
  material.envMapIntensity = WATER_LOOK.envMapIntensity;
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, r) => {
    prev?.call(material, shader, r);
    if (material.defines?.GTA_WATER_OLD) return;
    Object.assign(shader.uniforms, WATER_UNIFORMS);
    shader.vertexShader = VERT_HEAD + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_BODY}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normalmap_pars_fragment>', `#include <normalmap_pars_fragment>\n${FRAG_HEAD}`)
      .replace('#include <normal_fragment_maps>', FRAG_NORMAL)
      .replace('#include <opaque_fragment>', `${FRAG_OUT}\n#include <opaque_fragment>`);
  };
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|gta-water${material.defines?.GTA_WATER_OLD ? '-old' : ''}${material.defines?.GTA_WATER_V2 ? '-v2' : ''}`;
  return material;
}

/** Kwaliteit laag (of ?water=0 achteraf): terug naar het oude uiterlijk; hoog: nieuw. */
export function setWaterOld(material, old) {
  if (!material?.userData.waterPatched) return;
  const isOld = !!material.defines?.GTA_WATER_OLD;
  if (isOld === old) return;
  material.defines ??= {};
  if (old) material.defines.GTA_WATER_OLD = 1; else delete material.defines.GTA_WATER_OLD;
  const look = old ? material.userData.oldLook : { ...WATER_LOOK, color: new THREE.Color(WATER_LOOK.color) };
  material.color.copy(look.color); material.roughness = look.roughness; material.metalness = look.metalness; material.envMapIntensity = look.envMapIntensity;
  material.needsUpdate = true;
}

/**
 * Oeverkaart: watermasker (polygonen + stroken met breedte) op `texel` m, vervaagd tot ~3 texels, één kanaal.
 * Zonder DOM (tests/worker) null. Zet WATER_UNIFORMS.uShoreTex/uShoreBox.
 */
export function buildShoreTexture(waters, extra = [], texel = 2) {
  if (typeof document === 'undefined') return null;
  const box = shoreBox(waters, texel);
  if (!box) return null;
  const [x0, z0, w, h, px, pz] = box, sx = px / w, sz = pz / h;
  const c = document.createElement('canvas');
  c.width = px; c.height = pz;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#000'; g.fillRect(0, 0, px, pz);
  g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  const path = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, (p[0] - x0) * sx, (p[1] - z0) * sz)); };
  for (const wa of waters) {
    if (wa.polygon) { path(wa.polygon); g.closePath(); g.fill(); }
    else if (wa.line) { path(wa.line); g.lineWidth = (wa.width ?? 10) * sx; g.stroke(); }
  }
  for (const ring of extra) { path(ring); g.closePath(); g.fill(); }
  // vervagen: canvas-filter (GPU); zonder filter blijft het een hard masker (rand = 0,5 via lineaire filtering)
  const b = document.createElement('canvas');
  b.width = px; b.height = pz;
  const gb = b.getContext('2d', { willReadFrequently: true });
  gb.filter = 'blur(2.5px)';
  gb.drawImage(c, 0, 0);
  const rgba = gb.getImageData(0, 0, px, pz).data, r = new Uint8Array(px * pz);
  for (let i = 0; i < r.length; i++) r[i] = rgba[i * 4];
  const tex = new THREE.DataTexture(r, px, pz, THREE.RedFormat, THREE.UnsignedByteType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  tex.needsUpdate = true;
  WATER_UNIFORMS.uShoreTex.value = tex;
  WATER_UNIFORMS.uShoreBox.value.set(x0, z0, w, h);
  return tex;
}
