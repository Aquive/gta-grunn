// OpenOV/OVapi GTFS (CC0) filteren op het speelgebied (pure; het streamen van de zip zit in scripts/fetch-gtfs.mjs).
// Uitkomst (public/gtfs.json, klein): haltes met naam + positie en per buslijn de richtingen met bestemming,
// frequentie overdag en de haltes (indices in `stops`).
import { project, ORIGIN } from './coords.js';

/** Eén CSV-regel (RFC 4180: aanhalingstekens, "" als escape). */
export function parseCsvLine(line) {
  const out = [];
  let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out;
}

/** Kolomnaam → index uit een headerregel. */
export function headerIndex(line) {
  return Object.fromEntries(parseCsvLine(line.replace(/^﻿/, '')).map((h, i) => [h.trim(), i]));
}

/** 'HH:MM:SS' (ook 25:10:00) → seconden; NaN bij rommel. */
export function toSeconds(t) {
  const m = /^(\d+):(\d\d):(\d\d)$/.exec(t ?? '');
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : NaN;
}

/** 'Groningen, Eikenlaan' → { place: 'Groningen', name: 'Eikenlaan' }; '[Groningen] busstation' idem. */
export function splitStopName(raw) {
  const s = String(raw ?? '').trim();
  let m = /^\[([^\]]+)\]\s*(.+)$/.exec(s);
  if (m) return { place: m[1], name: m[2] };
  m = /^([^,]+),\s*(.+)$/.exec(s);
  if (m) return { place: m[1], name: m[2] };
  return { place: '', name: s };
}

/** Haltenaam voor op het bord: zonder '(Perron A)' en met uitgeschreven afkortingen; `platform` = 'A' uit '(Perron A)'. */
export function cleanStopName(raw) {
  const platform = /\((?:perron|halte|plat(?:form)?)\s+([^)]+)\)/i.exec(raw ?? '')?.[1] ?? null;
  const name = String(raw ?? '').replace(/\s*\([^)]*\)/g, '').replace(/\bVerl\./g, 'Verlengde').replace(/\bSt\./g, 'Sint').replace(/\s+uitstaphalte.*$/i, '').replace(/\s+/g, ' ').trim();
  return { name, platform };
}

/** Bestemming voor op het display: de plaatsnaam 'Groningen' valt weg ('Groningen, Hoofdstation' → 'Hoofdstation'). */
export function destinationLabel(headsign, homePlace = 'Groningen') {
  const clean = (t) => t.replace(/\s*\([^)]*\)/g, '').replace(/\s+uitstaphalte.*$/i, '').replace(/\s+/g, ' ').trim();
  const { place, name } = splitStopName(headsign);
  if (!place || place.toLowerCase() === homePlace.toLowerCase()) return clean(name);
  return clean(place) || clean(name); // buiten de stad volstaat de plaats ('Zoutkamp', niet 'Zoutkamp Marnestraat')
}

/**
 * Wat de bus zou tonen: de headsign, maar een kale plaatsnaam ('Groningen') of een afgekapte 'via' ('Zernike via')
 * is te mager; dan telt de laatste halte van de rit (`lastStop`, ruwe haltenaam).
 */
export function resolveHeadsign(headsign, lastStop, homePlace = 'Groningen') {
  const h = String(headsign ?? '').trim();
  const weak = !h || h.toLowerCase() === homePlace.toLowerCase() || /\bvia$/i.test(h);
  return destinationLabel(weak && lastStop ? lastStop : h, homePlace);
}

/** Lat/lon-rechthoek rond de lokale bounds (m) + marge, voor het filteren van haltes. */
export function boundsToLatLon(bounds, margin = 150, origin = ORIGIN) {
  const R = 6371000, DEG = Math.PI / 180;
  const lat = (z) => origin.lat - (z / R) / DEG;
  const lon = (x) => origin.lon + (x / (R * Math.cos(origin.lat * DEG))) / DEG;
  return { minLat: lat(bounds.maxZ + margin), maxLat: lat(bounds.minZ - margin), minLon: lon(bounds.minX - margin), maxLon: lon(bounds.maxX + margin) };
}

/** Diensten die op `date` (YYYYMMDD) rijden: calendar_dates-rijen {service_id, date, exception_type} (type 1 = rijdt). */
export function activeServices(rows, date) {
  const on = new Set();
  for (const r of rows) {
    if (r.date !== date) continue;
    if (r.exception_type === '1') on.add(r.service_id); else if (r.exception_type === '2') on.delete(r.service_id);
  }
  return on;
}

/** Eerstvolgende dinsdag (YYYYMMDD) op of na `from` binnen het feedvenster: een gewone werkdag. */
export function typicalWeekday(feedStart, feedEnd) {
  const y = Number(feedStart.slice(0, 4)), mo = Number(feedStart.slice(4, 6)) - 1, d = Number(feedStart.slice(6, 8));
  const dt = new Date(Date.UTC(y, mo, d));
  while (dt.getUTCDay() !== 2) dt.setUTCDate(dt.getUTCDate() + 1);
  const s = `${dt.getUTCFullYear()}${String(dt.getUTCMonth() + 1).padStart(2, '0')}${String(dt.getUTCDate()).padStart(2, '0')}`;
  return s <= feedEnd ? s : feedStart;
}

const shiftYmd = (ymd, n) => { const d = new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(4, 6) - 1, +ymd.slice(6, 8) + n)); return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`; };

/**
 * Representatieve dagen {wk,sa,su} (dinsdag + zaterdag/zondag erna) binnen de feed: de week met de
 * mediane hoeveelheid actieve diensten. De eerste weken van een feed zijn vaak dun (de oude dienstregeling
 * loopt nog uit; in de feed van 10-10-2026 had zondag 18-10 maar 531 diensten tegen ~1065 later), waardoor
 * de meeste lijnen geen zondagritten kregen.
 */
export function representativeDays(rows, feedStart, feedEnd) {
  const count = new Map();
  for (const r of rows) if (r.exception_type === '1') count.set(r.date, (count.get(r.date) ?? 0) + 1);
  const weeks = [];
  for (let t = typicalWeekday(feedStart, feedEnd); t <= feedEnd && shiftYmd(t, 5) <= feedEnd; t = shiftYmd(t, 7)) {
    const days = { wk: t, sa: shiftYmd(t, 4), su: shiftYmd(t, 5) };
    weeks.push({ days, n: (count.get(days.wk) ?? 0) + (count.get(days.sa) ?? 0) + (count.get(days.su) ?? 0) });
  }
  if (!weeks.length) { const wk = typicalWeekday(feedStart, feedEnd); return { wk, sa: shiftYmd(wk, 4), su: shiftYmd(wk, 5) }; }
  weeks.sort((a, b) => a.n - b.n || (a.days.wk < b.days.wk ? -1 : 1));
  return weeks[Math.floor((weeks.length - 1) / 2)].days;
}

export const DAY_FROM = 7 * 3600, DAY_TO = 19 * 3600;
export const DAY_TYPES = ['wk', 'sa', 'su'];

/** Gesorteerde minuten → [eerste, delta, delta, ...] (compact in JSON). */
export function encodeDeltas(mins) {
  const s = [...mins].sort((a, b) => a - b);
  return s.map((m, i) => (i ? m - s[i - 1] : m));
}
/** Omgekeerde van encodeDeltas. */
export function decodeDeltas(d) {
  const out = []; let acc = 0;
  for (let i = 0; i < (d?.length ?? 0); i++) { acc += d[i]; out.push(acc); }
  return out;
}

/**
 * Bouw het compacte resultaat.
 * @param {{stops: Map<string,{name,place,lat,lon}>, routes: Map<string,{ref,color,textColor,agency,longName}>,
 *   trips: Map<string,{route,headsign,dir}>, calls: Map<string,{seq:number,stop:string,dep:number}[]>, date: string}} src
 *   `calls` = per rit de stops binnen het gebied; alleen ritten die op `date` rijden zijn aangeleverd.
 */
export function buildGtfsLines(src) {
  const stopIdx = new Map(), stops = [];
  const idxOf = (id) => {
    if (stopIdx.has(id)) return stopIdx.get(id);
    const s = src.stops.get(id);
    const { x, z } = project(s.lat, s.lon);
    const cn = cleanStopName(s.name);
    const i = stops.push({ id, name: cn.name, platform: cn.platform, place: s.place, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, lines: new Set() }) - 1;
    stopIdx.set(id, i);
    return i;
  };
  const groups = new Map(); // ref|agency|dir|headsign → verzamelaar
  // Ritten van een gewone werkdag eerst: die bepalen welke groepen (lijn/richting) bestaan; za/zo-ritten sluiten daarop aan.
  const hasWk = (id) => (src.trips.get(id)?.days ?? ['wk']).includes('wk');
  const order = [...src.calls].sort((a, b) => Number(hasWk(b[0])) - Number(hasWk(a[0])));
  for (const [tripId, calls] of order) {
    const trip = src.trips.get(tripId), route = trip && src.routes.get(trip.route);
    if (!trip || !route) continue;
    const head = resolveHeadsign(trip.headsign, trip.lastStop);
    const key = [route.ref, route.agency, trip.dir, head].join('|');
    const days = trip.days ?? ['wk'];
    let g = groups.get(key);
    if (!g) {
      if (!days.includes('wk')) continue;
      groups.set(key, g = { route, trip, head, deps: [], stopPos: new Map(), times: { wk: new Map(), sa: new Map(), su: new Map() } });
    }
    calls.sort((a, b) => a.seq - b.seq);
    if (days.includes('wk')) {
      g.deps.push(calls[0].dep);
      calls.forEach((c, k) => { const i = idxOf(c.stop); (g.stopPos.get(i) ?? g.stopPos.set(i, []).get(i)).push(k / Math.max(1, calls.length - 1)); });
    }
    for (const c of calls) {
      const i = stopIdx.get(c.stop);
      if (i == null || !g.stopPos.has(i)) continue;
      for (const dt of days) (g.times[dt].get(i) ?? g.times[dt].set(i, []).get(i)).push(Math.round(c.dep / 60));
    }
  }
  const lines = new Map();
  for (const g of groups.values()) {
    const { route, trip } = g;
    const lk = `${route.ref}|${route.agency}`;
    let line = lines.get(lk);
    if (!line) lines.set(lk, line = { ref: route.ref, agency: route.agency, color: route.color, textColor: route.textColor, name: route.longName, dirs: [] });
    const day = g.deps.filter((t) => t >= DAY_FROM && t < DAY_TO).length;
    const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
    const ordered = [...g.stopPos.entries()].sort((a, b) => avg(a[1]) - avg(b[1])).map(([i]) => i);
    for (const i of ordered) stops[i].lines.add(route.ref);
    // t[dagtype][k] = delta-gecodeerde vertrekminuten (na middernacht) bij ordered[k]
    const t = {};
    for (const dt of DAY_TYPES) if (g.times[dt].size) t[dt] = ordered.map((i) => encodeDeltas(g.times[dt].get(i) ?? []));
    line.dirs.push({ headsign: g.head, dir: trip.dir, perHour: Math.round((day / ((DAY_TO - DAY_FROM) / 3600)) * 10) / 10, trips: g.deps.length, stops: ordered, ...(Object.keys(t).length ? { t } : {}) });
  }
  const outLines = [...lines.values()].map((l) => ({ ...l, dirs: l.dirs.sort((a, b) => b.trips - a.trips) }))
    .sort((a, b) => a.ref.localeCompare(b.ref, 'nl', { numeric: true }));
  return {
    stops: stops.map(({ id, name, platform, place, x, z, lines: ls }) => ({ id, name, platform, place, x, z, lines: [...ls].sort((a, b) => a.localeCompare(b, 'nl', { numeric: true })) })),
    lines: outLines,
  };
}
