// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/engine/env.ts (de
// regen-uniforms uShower, uPaneTime, uWetLamps, uWetLines, uFootfalls, uAwningFloor), aangepast voor GTA Grunn.
//
// Gedeelde uniforms van alle regenonderdelen (één object, zoals Leuven `U`): weather.js zet de sterkte en natheid,
// de shaders (straatregen, bestrating, ruiten, spatwater) lezen ze zonder koppeling met elkaar.
import * as THREE from 'three';
import { COVER_N, NO_COVER } from './lib/rainCover.js';
import { WET_LAMPS, makeNoiseData } from './lib/rain.js';

const coverData = new Float32Array(COVER_N * COVER_N).fill(NO_COVER);
const coverTex = new THREE.DataTexture(coverData, COVER_N, COVER_N, THREE.RedFormat, THREE.FloatType);
coverTex.minFilter = coverTex.magFilter = THREE.NearestFilter;
coverTex.needsUpdate = true;

// Plassenruis (Leuven makeNoise): dezelfde data in de bestratingsshader (plassen) en in tyreSpray.js (waar het spat)
export const RAIN_NOISE = makeNoiseData(256);
const noiseTex = new THREE.DataTexture(RAIN_NOISE.data, RAIN_NOISE.width, RAIN_NOISE.height, THREE.RedFormat);
noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.magFilter = THREE.LinearFilter; noiseTex.generateMipmaps = true;
noiseTex.needsUpdate = true;

export const RAIN_UNIFORMS = {
  uRainNoise: { value: noiseTex },
  uShower: { value: 0 },        // regensterkte nu (0–1)
  uWetness: { value: 0 },       // natheid van de straat (blijft na een bui)
  uRainClock: { value: 0 },     // s, voor de vallende druppels
  uPaneTime: { value: 0 },      // s mod 12, druppelsporen op de ruiten
  uNight: { value: 0 },         // 0 dag … 1 nacht
  uLamps: { value: 0 },         // koplampstand (daycycle registerHeadlights)
  uWetLampCount: { value: 0 },
  uWetLamps: { value: Array.from({ length: WET_LAMPS }, () => new THREE.Vector4()) },
  uWetLines: { value: Array.from({ length: WET_LAMPS }, () => new THREE.Vector3()) },
  uFootfalls: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) },
  uCoverTex: { value: coverTex },
  uCoverOrigin: { value: new THREE.Vector2(-1e5, -1e5) },
};
export const COVER_DATA = coverData;
