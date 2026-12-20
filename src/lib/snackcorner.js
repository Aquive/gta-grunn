// Snackcorner bij Big Snack Hoek (Grote Markt 34a, hoek Oosterstraat): pure logica zonder three of DOM.
// - handposities van de eigen clips (gedeeld met scripts/bake-leuven-people.mjs, zodat de kroket in de hand ligt);
// - de scène als tijdlijn: klant → automatiek → geld → klepje → kroket → dief grist hem weg en sprint → "Hé! Mien kroket!";
// - de bedelaar (geknield op karton, beker heffen, muntje geven met E).
// Modelruimte van een figuur: x = rechts (rechterhand x > 0), y = omhoog, −z = vooruit; schaal 1 (de bake zet 0,54 op Survivor).
// Wereld: heading h → vooruit = (sin h, −cos h) (src/people.js draait met −h om y).

// ---------------------------------------------------------------- handen (modelruimte, meters)

/** Kroket vasthouden voor de borst (reach-clip fase 0 en 1). */
export const CHEST_HAND = { x: 0.13, y: 1.1, z: -0.3 };
/** Hand in het vakje van de automatiek (reach-clip fase 0,5). */
export const REACH_HAND = { x: 0.16, y: 1.28, z: -0.52 };
/** Bedelaar, geknield: handen op schoot en de beker naar voren geheven. */
export const LAP_HAND = { x: 0.11, y: 0.42, z: -0.24 };
export const BEG_HAND = { x: 0.1, y: 0.72, z: -0.5 };
/** Knielhouding: heup zakt `drop` m en schuift `back` m naar achter; romp `lean` en hoofd `bow` rad voorover. */
export const KNEEL = { drop: 0.45, back: 0.06, lean: 0.32, bow: 0.42, kneeY: 0.08, ankleY: 0.09, foot: 1.2 };

/** Meters per looplus van de 'flee'-clip (sprint, overdreven korte passen = maaiende beentjes). */
export const FLEE_CYCLE = 2.4;
export const WALK_CYCLE = 1.53;

const lerp3 = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
const TAU = Math.PI * 2;

/** reach-clip: 0 → borst, 0,5 → in de automatiek, 1 → borst (heen en terug). */
export function reachHand(phase) {
  return lerp3(CHEST_HAND, REACH_HAND, Math.sin(Math.PI * (((phase % 1) + 1) % 1)));
}
/** kneel-clip: 0 → schoot, 0,5 → beker naar voren, 1 → schoot. */
export function kneelHand(phase) {
  return lerp3(LAP_HAND, BEG_HAND, Math.sin(Math.PI * (((phase % 1) + 1) % 1)));
}
/** shrug-clip ("verbouwereerd"): beide handen open naast het lijf, op en neer. side = +1 rechts, −1 links. */
export function shrugHand(side, phase) {
  const w = TAU * phase;
  return { x: side * (0.44 + 0.04 * Math.sin(w)), y: 1.02 + 0.07 * Math.sin(w), z: -0.2 };
}
/** flee-clip: armen wild boven het hoofd, links en rechts in tegenfase. */
export function fleeHand(side, phase) {
  const w = TAU * phase + (side > 0 ? 0 : Math.PI);
  return { x: side * (0.32 + 0.1 * Math.sin(w * 2)), y: 1.5 + 0.2 * Math.sin(w), z: -0.05 + 0.28 * Math.cos(w) };
}

// ---------------------------------------------------------------- wereld

/** Modelpunt (lx, ly, lz) van een figuur op (x, z) met heading h en schaal s → wereld {x, y (boven de grond), z}. */
export function toWorld(fig, p, s = 1) {
  const c = Math.cos(fig.heading), si = Math.sin(fig.heading);
  return { x: fig.x + (p.x * c - p.z * si) * s, y: p.y * s, z: fig.z + (p.x * si + p.z * c) * s };
}
/** Heading waarmee een figuur naar (dx, dz) kijkt. */
export const headingTo = (dx, dz) => Math.atan2(dx, -dz);

/**
 * Assenstelsel van een gebakken gevelknoop (public/models/placements.json): `anker` = midden van de gevel, `richting`
 * = kompasrichting van de gevelnormaal (0 = noord = −z). at(u, n): u = m vanaf de linkerrand gezien vanaf de straat,
 * n = m vóór het modelvlak (z = 0 van het bakscript).
 */
export function gevelFrame({ anker, richting, breedte }) {
  const r = (richting * Math.PI) / 180, nx = Math.sin(r), nz = -Math.cos(r), rx = nz, rz = -nx;
  return {
    at: (u, n) => ({ x: anker[0] + rx * (u - breedte / 2) + nx * n, z: anker[1] + rz * (u - breedte / 2) + nz * n }),
    t: { x: rx, z: rz }, n: { x: nx, z: nz }, breedte,
  };
}

// Big Snack Hoek: knoop gm34a-b van Grote Markt 34a (BAG 0014100010916217, scripts/bake/gm-west.mjs) met de grote
// automatiek (u 0,35–3,35 m, 9 kolommen van 0,333 m). Het front van de automaat ligt op z ≈ 0,23 (muur 0,12 + 0,11).
export const FACET_B = { anker: [159.3925, 122.8878], richting: 20.73, breedte: 3.956 };
export const AUTOMAAT_FRONT = 0.23;
/** Hoogte van het vakje waar de klant de kroket uit haalt (rij 5 van 8, gelijk aan REACH_HAND.y). */
export const SLOT_Y = 1.28;
/** Grand Theatre (knoop gm35-voor, BAG 0014100010941759): bedelaar tussen de gele deur (u 0,2–1,1) en de foyer (4,3). */
export const THEATRE = { anker: [144.061, 120.4305], richting: 5.25, breedte: 18.578 };

/** Vaste plekken van de scène (wereld). */
export function sceneSpots() {
  const f = gevelFrame(FACET_B);
  const u = 0.35 + 4.5 * 0.333; // middelste kolom (joppie burger) van de grote automatiek
  const slot = f.at(u, AUTOMAAT_FRONT);
  const stand = f.at(u, AUTOMAAT_FRONT + 0.5);
  const lurk = f.at(u + 2.4, 1.7); // dief hangt rond voor het theater, schuin achter de klant
  const custFrom = f.at(u - 10, 6); // klant komt uit de Poelestraat aanlopen
  const thiefFrom = f.at(u + 14, 5); // dief slentert over de Grote Markt aan
  const g = gevelFrame(THEATRE);
  const beggar = g.at(2.7, 0.75);
  return {
    frame: f, slot, stand, lurk, custFrom, thiefFrom, beggar, beggarFrame: g,
    beggarHeading: headingTo(g.n.x, g.n.z), faceWall: headingTo(-f.n.x, -f.n.z),
  };
}

/**
 * Vluchtroutes van de dief (wereld, vanaf de grijpplek), afwisselend: de Oosterstraat in (zuid, over de rijbaan) of
 * schuin over de Grote Markt naar het noordwesten (voetpad Grote Markt, ruim oost van de kerstmarktkramen x ≤ 108).
 */
export const ROUTES = [
  [[165, 120], [168, 123], [169.5, 127], [171, 131], [176, 146], [190, 177], [204, 207]],
  [[156, 117.5], [142, 110], [137, 104], [132, 93], [127, 82], [117, 61]],
];

/** Polylijn: punt op afstand d (geklemd) en de richting daar. */
export function along(pts, d) {
  let rest = Math.max(0, d);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
    if (rest <= L || i === pts.length - 1) {
      const k = Math.min(1, rest / L);
      return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, heading: headingTo(bx - ax, bz - az), done: rest >= L && i === pts.length - 1 };
    }
    rest -= L;
  }
  const [x, z] = pts[0];
  return { x, z, heading: 0, done: true };
}
export const routeLength = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

// ---------------------------------------------------------------- tijdlijn van de scène

/** Snelheden (m/s) en duur (s) van de stappen. */
export const PACE = { walk: 1.3, sjok: 0.75, flee: 7.2 };
export const STEP = { pay: 1.6, open: 1.0, take: 1.1, turn: 0.7, snatch: 0.5, stunned: 2.6, linger: 4.0 };

/**
 * Plan van één ronde: begin- en eindtijden per fase (s vanaf de start). De lengte van de looproutes hangt van de
 * plekken af; `route` kiest de vluchtweg.
 */
export function planRound(spots, route = 0) {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const walkIn = dist(spots.custFrom, spots.stand) / PACE.walk;
  const t = {};
  let c = 0;
  const seg = (name, d) => { t[name] = [c, c + d]; c += d; };
  seg('approach', walkIn);
  seg('pay', STEP.pay);
  seg('open', STEP.open);
  seg('take', STEP.take);
  seg('turn', STEP.turn);
  seg('snatch', STEP.snatch);
  const flee = routeLength(ROUTES[route]) / PACE.flee;
  t.flee = [c, c + flee];
  seg('stunned', STEP.stunned);
  seg('sjok', 4.4 / PACE.sjok); // 2,2 m de dief achterna en weer terug naar de muur (zie custPose)
  seg('linger', STEP.linger);
  seg('leave', dist(spots.stand, spots.custFrom) / PACE.walk);
  t.end = Math.max(c, t.flee[1]);
  // dief: loopt in tijdens de nadering en hangt rond tot hij toeslaat
  const thiefIn = dist(spots.thiefFrom, spots.lurk) / PACE.walk;
  t.thiefIn = [Math.max(0, t.approach[1] - thiefIn - 1), t.approach[1] - 1];
  t.thiefGo = [t.turn[0] - 0.5, t.snatch[0]]; // komt aanlopen terwijl de klant zich omdraait
  t.route = route;
  return t;
}

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const within = (span, s) => s >= span[0] && s < span[1];
const frac = (span, s) => clamp01((s - span[0]) / Math.max(1e-6, span[1] - span[0]));
const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
/** Hoek van a naar b over de kortste kant. */
export function angLerp(a, b, k) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * k;
}
/** Grijpplek van de dief: vlak voor de klant. */
export const grabSpot = (spots) => ({ x: spots.stand.x + spots.frame.n.x * 0.5 + spots.frame.t.x * 0.15, z: spots.stand.z + spots.frame.n.z * 0.5 + spots.frame.t.z * 0.15 });

/**
 * Stand van de klant op tijd s: {x, z, heading, clip, phase?, kroket (in de hand), hidden, event}.
 * Na de grijp staat hij verbouwereerd (shrug), sjokt dan twee passen terug naar de muur en gaat weer weg.
 */
export function custPose(spots, plan, s) {
  const { stand, custFrom, faceWall, frame } = spots;
  if (s < 0 || s >= plan.leave[1]) return { ...custFrom, heading: 0, clip: 'walk', hidden: true };
  if (within(plan.approach, s)) {
    const k = frac(plan.approach, s), p = mix(custFrom, stand, k);
    return { ...p, heading: headingTo(stand.x - custFrom.x, stand.z - custFrom.z), clip: 'walk', walking: true };
  }
  if (s < plan.take[1]) {
    // geld (reach tot halverwege en terug), klepje open (reach), kroket eruit (reach terug)
    let phase = 0;
    if (within(plan.pay, s)) phase = 0.3 * Math.sin(Math.PI * frac(plan.pay, s));
    else if (within(plan.open, s)) phase = 0.5 * frac(plan.open, s);
    else phase = 0.5 + 0.5 * frac(plan.take, s);
    return { ...stand, heading: faceWall, clip: 'reach', phase, kroket: s >= plan.take[0] + STEP.take * 0.2 };
  }
  const grab = grabSpot(spots), away = headingTo(grab.x - stand.x, grab.z - stand.z); // draait zich om, naar de dief
  if (within(plan.turn, s)) return { ...stand, heading: angLerp(faceWall, away, frac(plan.turn, s)), clip: 'reach', phase: 0, kroket: true };
  if (within(plan.snatch, s)) return { ...stand, heading: away, clip: 'reach', phase: 0, kroket: frac(plan.snatch, s) < 0.5 };
  const r1 = ROUTES[plan.route][1], after = headingTo(r1[0] - stand.x, r1[1] - stand.z); // kijkt de dief na
  if (within(plan.stunned, s)) {
    const w = frac(plan.stunned, s);
    return { ...stand, heading: angLerp(away, after, Math.min(1, w * 3)), clip: 'shrug', phase: (s - plan.stunned[0]) / 1.3 };
  }
  const back = { x: stand.x + frame.n.x * 2.2, z: stand.z + frame.n.z * 2.2 }; // twee passen naar de markt…
  if (within(plan.sjok, s)) {
    const k = frac(plan.sjok, s);
    // eerst een paar passen de dief achterna, dan sjokt hij terug naar de muur
    const p = k < 0.4 ? mix(stand, back, k / 0.4) : mix(back, stand, (k - 0.4) / 0.6);
    const h = k < 0.4 ? headingTo(back.x - stand.x, back.z - stand.z) : headingTo(stand.x - back.x, stand.z - back.z);
    return { ...p, heading: h, clip: 'walk', walking: true, slow: true };
  }
  if (within(plan.linger, s)) return { ...stand, heading: faceWall, clip: 'idle' };
  const k = frac(plan.leave, s);
  return { ...mix(stand, custFrom, k), heading: headingTo(custFrom.x - stand.x, custFrom.z - stand.z), clip: 'walk', walking: true };
}

/** Stand van de dief op tijd s; `dropAt` = tijd waarop hij de kroket liet vallen (speler haalde hem in) of null. */
export function thiefPose(spots, plan, s, dropAt = null) {
  const { lurk, thiefFrom, stand } = spots;
  if (s < plan.thiefIn[0] || s >= plan.flee[1]) return { ...thiefFrom, heading: 0, clip: 'walk', hidden: true };
  if (within(plan.thiefIn, s)) {
    const k = frac(plan.thiefIn, s);
    return { ...mix(thiefFrom, lurk, k), heading: headingTo(lurk.x - thiefFrom.x, lurk.z - thiefFrom.z), clip: 'walk', walking: true };
  }
  const grab = grabSpot(spots);
  if (s < plan.thiefGo[0]) return { ...lurk, heading: headingTo(stand.x - lurk.x, stand.z - lurk.z), clip: 'idle' };
  if (within(plan.thiefGo, s)) { // sluipt snel naar de klant
    const k = frac(plan.thiefGo, s);
    return { ...mix(lurk, grab, k), heading: headingTo(grab.x - lurk.x, grab.z - lurk.z), clip: 'walk', walking: true, fast: true };
  }
  if (within(plan.snatch, s)) {
    const k = frac(plan.snatch, s);
    return { ...grab, heading: headingTo(stand.x - grab.x, stand.z - grab.z), clip: 'reach', phase: k, kroket: k >= 0.5 };
  }
  // vlucht: van de grijpplek naar het eerste routepunt en dan de route af
  const pts = [[grab.x, grab.z], ...ROUTES[plan.route]];
  const d = (s - plan.flee[0]) * PACE.flee;
  const p = along(pts, d);
  return { x: p.x, z: p.z, heading: p.heading, clip: 'flee', running: true, dist: d, kroket: dropAt == null || s < dropAt, hidden: p.done };
}

/** Gebeurtenissen die tussen s0 en s1 vallen (geluid, tekstwolk): [{name, at}]. */
export function eventsBetween(plan, s0, s1) {
  const marks = [
    ['coin', plan.pay[0] + 0.5], ['coin', plan.pay[0] + 0.9], ['flap', plan.open[0] + 0.45], ['flapShut', plan.take[1] - 0.15],
    ['grab', plan.snatch[0] + STEP.snatch * 0.5], ['shout', plan.snatch[1] + 0.15], ['sigh', plan.sjok[0] + 1.6],
  ];
  return marks.filter(([, at]) => at > s0 && at <= s1).map(([name, at]) => ({ name, at }));
}

/** Stand van het klepje van het vakje (0 dicht … 1 open). */
export function flapOpen(plan, s) {
  if (within(plan.open, s)) return clamp01((s - plan.open[0] - 0.3) / 0.35);
  if (within(plan.take, s)) return 1 - clamp01((s - plan.take[1] + 0.35) / 0.3);
  return 0;
}

/** Wachttijd tot de volgende ronde (s): 60–180 s; met ?snackcorner=1 kort (testen). */
export function nextGap(rand, quick = false) {
  return quick ? 6 + 4 * rand : 60 + 120 * rand;
}

/** Inhalen: speler binnen `r` m van de vluchtende dief met de kroket. */
export function caught(thief, player, r = 2) {
  if (!thief || thief.hidden || !thief.running || !thief.kroket || !player) return false;
  return Math.hypot(thief.x - player.x, thief.z - player.z) <= r;
}

// ---------------------------------------------------------------- bedelaar

/** Hoe ver de beker geheven is (0 rust … 1 naar voren): af en toe (elke `period` s) 2,4 s, en zolang er iemand dichtbij is. */
export function begRaise(t, someoneNear = false, period = 11) {
  const local = ((t % period) + period) % period, lift = 2.4;
  if (someoneNear) return 1;
  return local < lift ? Math.sin(Math.PI * (local / lift)) : 0;
}

/** Kan de speler (te voet, binnen 1,8 m) een muntje geven? */
export function canGive(beggar, player, r = 1.8) {
  return !!player && Math.hypot(player.x - beggar.x, player.z - beggar.z) <= r;
}

/** Of de scène nu speelt: ?snackcorner=0 uit, =1 meteen (en snel herhalen); anders alleen dichtbij (overdag én 's nachts). */
export function snackMode(search = '') {
  const v = new URLSearchParams(search).get('snackcorner');
  return v === '0' ? 'off' : v === '1' ? 'now' : 'auto';
}

// ---------------------------------------------------------------- avond: bedelaar en uitgaanspubliek

/** De snackcorner-scène (kroketdief, uitgaanspubliek, bedelaar) speelt alleen 's avonds en 's nachts (19:00–05:00). */
export const BEG_FROM = 19, BEG_TO = 5;
export function isBeggarHours(hours) {
  const h = ((hours % 24) + 24) % 24;
  return h >= BEG_FROM || h < BEG_TO;
}


/**
 * Groepjes uitgaanspubliek (wereld x/z, k = aantal) aan de kant van de snackbar, langs de gevels (Grand Theatre, hoek
 * Oosterstraat, hoek Poelestraat), niet aan de overkant van het plein. Elk groepje staat in een kringetje naar elkaar
 * toe; buiten gebouwen, de looplijnen van klant en dief, de vluchtroutes en de bedelaar (test, ≥ 2 m: de dief blijft goed te zien). Staat er zolang de kroketscène speelt
 * (camera < 120 m): 23 mensen, waarvan 10 direct vóór de snackbar.
 */
export const CROWD_GROUPS = [
  { x: 147.5, z: 118.6, k: 3 }, // langs het Grand Theatre (zelfde kant als de snackbar), voorbij de bedelaar
  { x: 144, z: 118.3, k: 3 },
  { x: 141, z: 118, k: 2 },
  { x: 165.2, z: 125.2, k: 2 }, // om de hoek in de Oosterstraat
  { x: 175.8, z: 122.3, k: 3 }, // hoek Poelestraat, zelfde gevelwand
  // direct vóór de snackbar: een halve kring wachtenden en hangers op een paar meter van de automatiek
  { x: 161.5, z: 117.6, k: 3 },
  { x: 164.6, z: 117.2, k: 3 },
  { x: 158.7, z: 115.6, k: 2 },
  { x: 167.6, z: 116.4, k: 2 },
];

/** Wereldposities en kijkrichtingen van het uitgaanspubliek (deterministisch). */
export function crowdSpots(groups = CROWD_GROUPS) {
  const out = [];
  groups.forEach((g, gi) => {
    const r = g.k === 2 ? 0.45 : 0.6;
    for (let i = 0; i < g.k; i++) {
      const a = (i / g.k) * Math.PI * 2 + gi * 0.9, x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r;
      out.push({ x, z, heading: headingTo(g.x - x, g.z - z), group: gi, seed: gi * 7 + i });
    }
  });
  return out;
}
