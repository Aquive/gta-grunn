// Openingstijden in de gevelshader: een 1024×1 R8-textuur met per pand-tijdtabelindex (`bld.oh`, 1-based; `city.openTable`)
// 255 = nu open, 0 = dicht. Eén keer per speltijd-minuut (of dagwissel) bijgewerkt, nooit per frame; 0 draw calls extra.
import * as THREE from 'three';
import { isOpen } from './lib/openingHours.js';

export const SHOP_SLOTS = 1024;
const data = new Uint8Array(SHOP_SLOTS).fill(255);
export const shopOpenTexture = new THREE.DataTexture(data, SHOP_SLOTS, 1, THREE.RedFormat, THREE.UnsignedByteType);
shopOpenTexture.minFilter = shopOpenTexture.magFilter = THREE.NearestFilter;
shopOpenTexture.generateMipmaps = false;
shopOpenTexture.needsUpdate = true;
/** Uniform voor de gevelmaterialen (facadegen.js). */
export const SHOP_UNIFORMS = { uShopOpen: { value: shopOpenTexture } };

/** Vermenigvuldiger op de etalageverlichting van een gesloten pui (zwak nachtlampje). */
export const CLOSED_GLOW = 0.04;
/** Vermenigvuldiger voor een open pui: warm en helder, duidelijk boven de woonramen uit. */
export const OPEN_GLOW = 1.5;

/**
 * Houdt de textuur actueel voor `city.openTable`. `update(date, hours, dayType)` rekent alleen opnieuw als de speltijd-minuut
 * of de dag veranderd is; geeft true als de tabel is herberekend.
 */
export function createShopHours(city) {
  const specs = city.openTable ?? [];
  // dev: ?shophours=open|dicht forceert alle panden open of dicht (A/B-controle)
  const force = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('shophours') : null;
  let key = '';
  return {
    count: specs.length,
    update(date, hours, dayType) {
      if (!specs.length) return false;
      const minute = Math.floor(hours * 60) % 1440;
      const k = `${date.y}-${date.m}-${date.d}:${minute}`;
      if (k === key) return false;
      key = k;
      specs.forEach((spec, i) => { data[i + 1] = (force === 'open' ? true : force === 'dicht' ? false : isOpen(spec, date, minute, dayType)) ? 255 : 0; });
      shopOpenTexture.needsUpdate = true;
      globalThis.__shopHoursData = data;
      return true;
    },
  };
}
