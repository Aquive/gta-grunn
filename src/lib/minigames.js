// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/chipOrders.ts en web/src/game/espresso.ts, aangepast voor GTA Grunn
// Pure logica van de minigames (geen DOM, geen three): friet/snack-bestellingen en koffie zetten, plus de koppeling aan
// echte horeca (OSM-POI's in city.pois). Letterlijk overgenomen: chipOrders (rondes, stamgast met één wijziging),
// yieldGrams en Espresso (zelfde recept, zelfde scoring). Aangepast: Groningse keuzes en labels; atMachine (Leuvens
// plattegrondpunt van één café) vervangen door nearestSite.

// Groningse keuzes. De snack wisselt per bon.
export const CHOICES = [
  ['Kroket', 'Eierbal', 'Frikandel'],
  ['Kleine friet', 'Middel friet', 'Grote friet'],
  ['Mayonaise', 'Curry', 'Pindasaus'],
];
export const LABELS = ['Snack', 'Friet', 'Saus'];

export function chipOrders(random = Math.random, regular = false) {
  const offset = Math.floor(random() * 3),
    direction = random() < 0.5 ? 1 : 2;
  const tickets = [0, 1, 2].map((i) => [
    (offset + i * direction) % 3,
    Math.floor(random() * 3),
    Math.floor(random() * 3),
  ]);
  // De stamgast wijzigt precies één onderdeel. De oude bestelling blijft op het dienblad
  // liggen, zodat alleen die rij verbeterd hoeft te worden.
  const changed = regular ? Math.floor(random() * 3) : -1;
  if (regular) {
    const second = [...tickets[0]];
    second[changed] = (second[changed] + 1 + Math.floor(random() * 2)) % CHOICES[changed].length;
    tickets.splice(1, 2, second);
  }
  const tray = [-1, -1, -1];
  let at = 0,
    served = false,
    accepted = false,
    mistake = false,
    perfect = 0;
  return {
    tray,
    changed,
    regular,
    get approved() { return accepted && !served; },
    get ticket() { return tickets[at]; },
    get number() { return at + 1; },
    get served() { return served; },
    get finished() { return at === tickets.length - 1 && served; },
    get perfect() { return perfect; },
    get ready() { return tray.every((i) => i >= 0); },
    add(row, i) {
      if (!accepted && !served && CHOICES[row]?.[i]) tray[row] = i;
    },
    handOver() {
      if (accepted || served || !this.ready) return;
      const miss = tray.findIndex((i, k) => i !== this.ticket[k]);
      if (miss >= 0) {
        mistake = true;
        return LABELS[miss];
      }
      accepted = true;
      if (!regular) this.pay();
    },
    pay() {
      if (!accepted || served) return;
      served = true;
      if (!mistake) perfect++;
    },
    next() {
      if (!served || this.finished) return;
      at++;
      if (!regular) tray.fill(-1);
      accepted = served = mistake = false;
    },
  };
}

// Fictief recept voor het spel: vier seconden voornatten, twee seconden drukopbouw, daarna een vaste stroom.
// De opbouw analytisch integreren houdt de schaal gelijk op een trage telefoon.
export function yieldGrams(grind, seconds) {
  const wet = Math.max(0, seconds - 4);
  const rate = (36 / 23) * 1.16 ** (grind - 4);
  return rate * (wet < 2 ? wet * wet * 0.25 : wet - 1);
}

export class Espresso {
  grind = 6;
  stage = 'ready'; // 'ready' | 'pour' | 'taste'
  practice = false;
  byEar = undefined; // 'example' | 'copy'
  seconds = 0;
  get grams() { return Math.min(50, yieldGrams(this.grind, this.seconds)); }
  // Scoor de cijfers die de speler op de weegschaal kan lezen.
  get weight() { return Math.round(this.grams * 10) / 10; }
  get timer() { return Math.round(this.seconds * 10) / 10; }
  get result() {
    if (this.weight < 34) return 'short';
    if (this.timer < 26) return 'fast';
    if (this.timer > 30) return 'slow';
    return this.weight > 38 ? 'long' : 'balanced';
  }
  adjust(notches) {
    if (this.stage === 'ready') this.grind = Math.min(9, Math.max(1, this.grind + notches));
  }
  start(practice) {
    if (this.stage !== 'ready') return;
    this.practice = practice;
    this.stage = 'pour';
  }
  listen() {
    if (this.stage !== 'taste') return;
    this.reset();
    this.byEar = 'example';
    this.start(false);
  }
  copy() {
    if (this.stage !== 'taste' || !this.byEar) return;
    this.reset();
    this.byEar = 'copy';
    this.start(false);
  }
  get difference() { return Math.round((this.weight - 36) * 10) / 10; }
  pour(seconds) {
    // De demonstratie gebruikt de huidige maling en stopt op 36 g, ook als het beeld over het moment heen springt.
    const limit = 5 + (this.byEar === 'example' ? 36 : 50) / yieldGrams(this.grind, 6);
    this.seconds = Math.min(this.seconds + seconds, limit, 44);
    if (this.seconds >= limit || this.seconds >= 44) this.stop();
  }
  advance(dt) { if (this.stage === 'pour' && !this.practice && dt > 0) this.pour(4 * dt); }
  step() { if (this.stage === 'pour' && this.practice) this.pour(4); }
  stop() { if (this.stage === 'pour') this.stage = 'taste'; }
  reset() {
    this.stage = 'ready';
    this.seconds = 0;
    this.practice = false;
    this.byEar = undefined;
  }
}

/** Uitslag koffie → punten (0–100): gewicht en tijd binnen het doel levert de volle score. */
export function coffeePoints(game) {
  const dw = Math.abs(game.weight - 36), dt = game.timer < 26 ? 26 - game.timer : game.timer > 30 ? game.timer - 30 : 0;
  return Math.max(0, Math.round(100 - dw * 6 - dt * 8));
}

// ---- Plekken (koppeling aan echte horeca) ----
// Een zaak uit city.pois (OSM-POI's met naam; kind = amenity): fast_food → snackbar (friet, kroket, eierbal), cafe → koffie.
// De naam van de zaak komt nooit in het spel; alleen het soort.
export const SITE_KINDS = { fast_food: 'snackbar', cafe: 'koffie' };
export const SITE_RADIUS = 8; // m tot het middelpunt van het pand (POI-centroïde)

// Geen frituur: sushi, burgers, pizza, kebab, ijs en koffieketens bij fast_food (en bij cafés: geen koffie-onzin) overslaan.
const NOT_SNACK = /sushi|burger|pizza|kebab|d[öo]ner|shoarma|wok|ijs|ice|noodle|poke|thai|bagel|subway|kfc|mcdonald/i;
export function minigameSites(pois) {
  return (pois ?? []).filter((p) => SITE_KINDS[p.kind] && !(p.kind === 'fast_food' && NOT_SNACK.test(p.name ?? ''))).map((p) => ({ x: p.x, z: p.z, game: SITE_KINDS[p.kind] }));
}

/** Dichtstbijzijnde plek binnen `radius` m, of null. */
export function nearestSite(sites, x, z, radius = SITE_RADIUS) {
  let best = null, bd = radius * radius;
  for (const s of sites) {
    const d = (s.x - x) ** 2 + (s.z - z) ** 2;
    if (d <= bd) { bd = d; best = s; }
  }
  return best;
}
