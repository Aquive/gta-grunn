// Indeling van de warenmarkt op de Vismarkt (puur, geen three): lange rijen kramen met de ruggen naar elkaar toe,
// daartussen een smalle strook voor busjes en aanhangers, looppaden door het midden en langs de gevels, en dwarspaden
// om de ~27 m. Waar het plein breed genoeg is staan twee dubbele rijen (met een middenpad), anders één.
// Elke kraam krijgt een soort (vis, groente, kaas, bloemen, brood, noten, textiel, huishoud); een deel van de vis- en
// kaashandel staat er met een verkoopwagen. Alles deterministisch (hash01), zodat de markt elke marktdag gelijk staat.

/** Deterministische pseudo-random in [0,1) op basis van index (zelfde als market.js hash01). */
export function hash01(i) {
  let h = Math.imul(i + 1, 2654435761) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

export const KINDS = Object.freeze(['groente', 'vis', 'kaas', 'bloemen', 'brood', 'noten', 'textiel', 'huishoud']);
/** Aandeel per soort (som 100): groente/fruit en textiel het meest, zoals op de Groninger warenmarkt. */
export const KIND_WEIGHTS = Object.freeze({ groente: 21, vis: 12, kaas: 10, bloemen: 12, brood: 8, noten: 10, textiel: 17, huishoud: 10 });
/** Kans dat een vis- of kaashandel met een verkoopwagen staat i.p.v. een kraam. */
export const TRUCK_SHARE = Object.freeze({ vis: 0.45, kaas: 0.25 });

export const STALL_W = 4, STALL_D = 2;
export const TRUCK_W = 6.4, TRUCK_D = 2.4;
export const VAN_W = 5.2, VAN_D = 2.0, TRAILER_W = 3.8, TRAILER_D = 1.9;
export const LANE = 2.6;   // strook tussen de ruggen (busjes/aanhangers)
export const AISLE = 4;    // looppad tussen twee dubbele rijen
export const ROW_GAP = 0.3; // kramen in een rij staan bijna tegen elkaar
export const RUN = 6;      // kramen per stuk rij tussen twee dwarspaden
export const CROSS = 4;    // breedte dwarspad

/** Soort voor kraam-index i (gewogen, deterministisch). */
export function kindOf(i) {
  let r = hash01(i * 31 + 7) * 100;
  for (const k of KINDS) { r -= KIND_WEIGHTS[k]; if (r < 0) return k; }
  return KINDS[0];
}

/** Rechthoek (ring, 5 punten): midden (x,z), breedte w langs lokale x, diepte d langs lokale z (voorkant), rot om y. */
export function rectAt(x, z, rot, w, d) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const pt = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  const a = pt(-w / 2, -d / 2), b = pt(w / 2, -d / 2), cc = pt(w / 2, d / 2), dd = pt(-w / 2, d / 2);
  return [a, b, cc, dd, [...a]];
}

/**
 * Indeling op een langgerekt plein. `axis` = [ux,uz] lange richting; `fits(ring)` = vrij van wegen/gebouwen/bomen en
 * binnen het plein. Geeft { stalls, vehicles, walks, stacks, centre }:
 * - stalls: {x, z, rot, kind, type: 'stall'|'truck', w, d}; voorkant (sin rot, cos rot) wijst naar een looppad.
 * - vehicles: {x, z, rot, type: 'van'|'trailer', w, d, tint} in de strook achter de kramen.
 * - walks: looppaden [[x,z],[x,z]] (midden van een pad, per stuk rij) voor wandelende marktbezoekers.
 * - stacks: plekken voor opgestapelde kraamframes buiten marktijd {x, z, rot}.
 */
export function rowMarket(polygon, { axis, fits, occupancy = 0.95, seed = 0 } = {}) {
  const [ux, uz] = axis;
  const nx = -uz, nz = ux;
  let minU = Infinity, maxU = -Infinity, minN = Infinity, maxN = -Infinity;
  for (const [x, z] of polygon) {
    const u = x * ux + z * uz, n = x * nx + z * nz;
    minU = Math.min(minU, u); maxU = Math.max(maxU, u); minN = Math.min(minN, n); maxN = Math.max(maxN, n);
  }
  const W = (u, n) => [u * ux + n * nx, u * uz + n * nz];
  const rotFacing = (side) => Math.atan2(side * nx, side * nz); // voorkant naar +n (side 1) of -n (side -1)
  const half = LANE / 2 + STALL_D;          // halve breedte van een dubbele rij
  const runLen = RUN * (STALL_W + ROW_GAP) - ROW_GAP;
  const segs = [];
  for (let u0 = minU + 1; u0 + STALL_W <= maxU; u0 += runLen + CROSS) segs.push([u0, Math.min(u0 + runLen, maxU)]);

  // Dubbele rij met hart c: rij A kijkt naar -n, rij B naar +n.
  const rowsOf = (c) => [{ n: c - LANE / 2, side: -1 }, { n: c + LANE / 2, side: 1 }];
  const configs = (c) => ({ one: [c], two: [c - half - AISLE / 2, c + half + AISLE / 2] });
  const slotFits = (u, back, side) => {
    const n = back + side * STALL_D / 2, [x, z] = W(u, n);
    return fits(rectAt(x, z, rotFacing(side), STALL_W, STALL_D));
  };
  const countFits = (blocks, [u0, u1]) => {
    let k = 0;
    for (const c of blocks) for (const r of rowsOf(c)) for (let u = u0 + STALL_W / 2; u + STALL_W / 2 <= u1 + 1e-6; u += STALL_W + ROW_GAP) if (slotFits(u, r.n, r.side)) k++;
    return k;
  };
  // Hart van de markt: de lijn over de lange as waarop de meeste kramen passen.
  let best = null;
  for (let c = minN + half; c <= maxN - half; c += 1) {
    let score = 0;
    for (const s of segs) { const cf = configs(c); score += Math.max(countFits(cf.one, s), countFits(cf.two, s)); }
    if (!best || score > best.score) best = { c, score };
  }
  const out = { stalls: [], vehicles: [], walks: [], stacks: [], centre: null };
  if (!best || best.score === 0) return out;
  const c0 = best.c;
  out.centre = W((minU + maxU) / 2, c0);
  let idx = seed * 1000;
  for (const s of segs) {
    const cf = configs(c0);
    const full = 4 * RUN;
    const blocks = countFits(cf.two, s) >= 0.75 * full ? cf.two : cf.one;
    if (countFits(blocks, s) === 0) continue;
    for (const c of blocks) {
      const placed = [];
      for (const r of rowsOf(c)) {
        let u = s[0];
        while (u + 3 <= s[1] + 1e-6) {
          const i = idx++;
          const kind = kindOf(i);
          let truck = (TRUCK_SHARE[kind] ?? 0) > hash01(i * 17 + 5) && u + TRUCK_W <= s[1] + 1e-6;
          let placedHere = false;
          for (const tryTruck of truck ? [true, false] : [false]) {
            const w = tryTruck ? TRUCK_W : STALL_W, d = tryTruck ? TRUCK_D : STALL_D;
            if (u + w > s[1] + 1e-6) continue;
            const cu = u + w / 2, cn = r.n + r.side * d / 2, [x, z] = W(cu, cn), rot = rotFacing(r.side);
            if (!fits(rectAt(x, z, rot, w, d))) continue;
            if (hash01(i * 7 + 1) < occupancy) {
              const st = { x, z, rot, kind, type: tryTruck ? 'truck' : 'stall', w, d, u: cu };
              out.stalls.push(st); placed.push(st);
            }
            u += w + ROW_GAP; placedHere = true; break;
          }
          if (!placedHere) u += 1;
        }
      }
      // Busjes en aanhangers in de strook, alleen naast kramen die er staan.
      for (const f of [0.22, 0.72]) {
        const i = idx++;
        const type = hash01(i * 3 + 2) < 0.65 ? 'van' : 'trailer';
        const w = type === 'van' ? VAN_W : TRAILER_W, d = type === 'van' ? VAN_D : TRAILER_D;
        const cu = s[0] + (s[1] - s[0]) * f;
        if (!placed.some((st) => Math.abs(st.u - cu) < st.w / 2 + w / 2)) continue;
        const [x, z] = W(cu, c), rot = rotFacing(hash01(i) < 0.5 ? 1 : -1); // lengte langs de as
        if (!fits(rectAt(x, z, rot, w, d))) continue;
        out.vehicles.push({ x, z, rot, type, w, d, tint: Math.floor(hash01(i * 11 + 4) * 6) });
      }
    }
    // Looppaden: midden tussen de dubbele rijen en langs de buitenkant, per stuk rij.
    const lines = blocks.length === 2 ? [c0 - 2 * half - AISLE, c0, c0 + 2 * half + AISLE] : [c0 - half - AISLE / 2, c0 + half + AISLE / 2];
    for (const n of lines) {
      const a = W(s[0] + 1, n), b = W(s[1] - 1, n);
      if (fits(rectAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, rotFacing(1), s[1] - s[0] - 2, 1.2))) out.walks.push([a, b]);
    }
  }
  // Buiten marktijd: een paar stapels kraamframes aan de koppen van de markt.
  const rowStalls = out.stalls.filter((st) => st.type === 'stall');
  if (rowStalls.length) {
    const byU = [...rowStalls].sort((p, q) => p.u - q.u);
    for (const f of [0, 0.25, 0.5, 0.75, 1]) { const st = byU[Math.round(f * (byU.length - 1))]; out.stacks.push({ x: st.x, z: st.z, rot: st.rot }); }
  }
  for (const st of out.stalls) delete st.u;
  return out;
}

/** Waar de koopman staat (lokaal: achter de tafel) en waar klanten staan (voor de kraam), als wereldpunten met kijkrichting `heading` (people.js: 0 = -z). */
export function vendorSpot(st, k = 0) {
  const lx = (hash01(k * 5 + 3) - 0.5) * (st.w - 1.6);
  const lz = st.type === 'truck' ? 0.15 : -0.45;
  const c = Math.cos(st.rot), s = Math.sin(st.rot);
  const fx = Math.sin(st.rot), fz = Math.cos(st.rot);
  return { x: st.x + lx * c + lz * s, z: st.z - lx * s + lz * c, heading: Math.atan2(fx, -fz), lift: st.type === 'truck' ? 0.55 : 0 };
}
export function customerSpot(st, k = 0) {
  const lx = (hash01(k * 13 + 9) - 0.5) * (st.w - 1);
  const lz = st.d / 2 + 0.55 + hash01(k * 29 + 1) * 0.4;
  const c = Math.cos(st.rot), s = Math.sin(st.rot);
  const fx = -Math.sin(st.rot), fz = -Math.cos(st.rot);
  return { x: st.x + lx * c + lz * s, z: st.z - lx * s + lz * c, heading: Math.atan2(fx, -fz) };
}

/** Marktfase op speluur `h` (de kramen staan; zie lib/marketSchedule.js): waren liggen uit, kooplui en bezoekers aanwezig. */
export function marketPhase(h) {
  return { goods: h >= 7.5 && h < 17.75, vendors: h >= 6.5 && h < 18.25, shoppers: h >= 8.75 && h < 17.25 };
}
