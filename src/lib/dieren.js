// Dieren & carillon (overgenomen uit leuven.site, zie src/dieren.js): schakelaar en pure keuzes voor Groningen.
import { pointInPolygon } from './polygon.js';
import { hash2 } from './plantsoen.js';

/** `?dieren=0` zet duiven, eenden, vlinders, carillon en orgel uit (A/B-schakelaar, oude toestand). */
export function dierenEnabled(search) {
  return new URLSearchParams(search).get('dieren') !== '0';
}

/** Plekken waar duiven zitten: [naam, x, z, straal, aantal groepen]. Alleen binnen een plein (city.plazas) en niet geblokkeerd. */
export const DUIF_PLEKKEN = [
  ['Grote Markt', 51, 86, 55, 5],
  ['Vismarkt', -101, 241, 55, 3],
  ['Waagplein', -1, 103, 20, 1],
  ['Ossenmarkt', -251, -277, 40, 2],
  ['Kwinkenplein', 47, -31, 25, 1],
  ['Martinikerkhof', 173, 29, 30, 1],
  ['Poeleplein', 292, 115, 25, 1],
];

/**
 * Kies groepsplekken: per plek `n` punten binnen een plein, ≥ `gap` m van elkaar, `open(x, z)` moet waar zijn.
 * Deterministisch (hash2), zodat elke sessie dezelfde plekken heeft.
 * @returns {{x:number,z:number,yaw:number,naam:string}[]}
 */
export function kiesDuivenPlekken(plazas, open, plekken = DUIF_PLEKKEN, gap = 14) {
  const polys = (plazas ?? []).map((p) => p.polygon).filter(Boolean);
  const out = [];
  for (const [naam, cx, cz, r, n] of plekken) {
    let got = 0;
    for (let k = 0; k < 400 && got < n; k++) {
      const a = hash2(cx + k, cz, 41) * Math.PI * 2, d = Math.sqrt(hash2(cx, cz + k, 42)) * r;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (!polys.some((poly) => pointInPolygon([x, z], poly))) continue;
      if (!open(x, z) || !open(x + 1.2, z) || !open(x - 1.2, z) || !open(x, z + 1.2) || !open(x, z - 1.2)) continue;
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < gap)) continue;
      out.push({ x, z, yaw: hash2(x, z, 43) * Math.PI * 2, naam });
      got++;
    }
  }
  return out;
}

/** Vlinders zijn er van april t/m september, overdag en niet bij regen (`?vlinders=1` forceert ze). */
export function vlindersActief({ date, hours, rain = 0 }, force = false) {
  if (force) return true;
  const m = date?.m ?? 6;
  return m >= 4 && m <= 9 && hours >= 8.5 && hours <= 19.5 && !(rain > 0.2);
}

/** Aantal duivengroepen/vlinders dat tegelijk getekend wordt: afstanden (m) waarbinnen de dieren bewegen. */
export const DIEREN_AFSTAND = Object.freeze({ duiven: 110, eenden: 160, vlinders: 45, schrik: 4.5, schrikAuto: 9, terug: 28 });

/** Afstand tot de dichtstbijzijnde van een lijst punten {x, z}. */
export const dichtstbij = (list, x, z) => list.reduce((m, p) => Math.min(m, Math.hypot(p.x - x, p.z - z)), Infinity);
