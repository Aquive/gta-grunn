// Verken-menu, tabblad 'Doen' (src/verken.js): wat er in de stad te doen is, om zelf te ontdekken. Pure data, geen three/DOM.
// Enter/klik = waypoint + gouden lijn erheen (src/navigatie.js), niet teleporteren en niet automatisch starten.
// Nieuwe feature = één regel erbij. Velden:
//   id      uniek (ook de sleutel van het vinkje in localStorage `gta-grun-doen`)
//   name    titel op de kaart
//   where   herkenbare plek (altijd zichtbaar)
//   first   eerste stap (zichtbaar zolang het nog niet ontdekt is: wat geheimzinniger)
//   how     volledige uitleg met toetsen (zichtbaar zodra je het een keer gedaan hebt)
//   at      waar de waypoint komt: [x, z] of een naam die src/vervoer.js `placeOf` oplost ('fietsenrek', 'startplek',
//           'toren', 'forum', 'tokkel', 'boot', 'halte', 'kerstmarkt'); null = overal (geen waypoint)
//   key     sneltoets (opschrift) of null
//   photo   landmark-id (lib/verkenLandmarks.js) voor de foto op de kaart
//   needs   systeem dat er moet zijn (src/vervoer.js `available`), anders verborgen
//   toggle  schakelaar ('sneeuw', 'kerstsfeer', 'weer', 'tijd'): Enter/klik = volgende stand, menu blijft open
// Wanneer iets 'gedaan' is bepaalt `doneNow` hieronder (per frame vanuit src/vervoer.js).

export const ACTIVITEITEN = [
  { id: 'lopen', photo: 'vismarkt', name: 'Lopen', key: '1', at: null, where: 'Overal', first: 'Druk 1 en je staat meteen op straat.', how: '1 = uitstappen of afstappen op de plek. W A S D lopen, Shift rennen, Spatie springen.' },
  { id: 'auto', photo: 'emmaviaduct', name: 'Auto', key: '2', at: null, where: 'Overal waar een weg is', first: 'Druk 2: je auto staat naast je op de weg.', how: '2 = je auto op de dichtstbijzijnde vrije rijbaan, je zit erin. W/S gas en rem, A/D sturen, Spatie handrem, E uitstappen. E bij een andere auto = die nemen.' },
  { id: 'fiets', photo: 'herestraat', name: 'Fietsen', key: '3', at: 'fietsenrek', needs: 'fiets', where: 'Bij elk fietsenrek, of overal met 3', first: 'E bij een fietsenrek, of druk 3.', how: 'E bij een rekfiets of 3 = fiets onder je. W/S trappen en remmen, A/D sturen, Shift sprinten, X bel, Q = first person (de horizon kantelt mee in de bochten), E afstappen.' },
  { id: 'board', photo: 'folkingestraat', name: 'Longboard', key: '4', at: null, where: 'Overal (het liefst op een gladde straat zoals de Herestraat)', first: 'Druk 4 of F.', how: '4 of F = op het elektrische longboard. W/S rijden, A/D carven, Shift sneller, Spatie springen, F weer eraf. Op gras ga je langzamer.' },
  { id: 'glider', photo: 'forum', name: 'Paragliden', key: 'E', at: 'startplek', where: 'Op het dakterras van het Forum, de omloop van de Martinitoren of de Kattenberg in het Noorderplantsoen', first: 'Zoek een hoge plek en druk E.', how: 'E op een startplek = opstijgen in je kijkrichting. A/D sturen, W sneller, Spatie stijgen, Shift dalen en landen. Boven de Grote Markt stijgt warme lucht.' },
  { id: 'toren', photo: 'martinitoren-uitzicht', name: 'Uitzicht Martinitoren', key: 'E', at: 'toren', needs: 'toren', where: 'Het torenportaal aan de Grote Markt-kant', first: 'E bij de deur in het portaal.', how: 'E bij de deur in het portaal, dan de 260 treden op naar de omloop op 40 m. Z of rechtermuis = verrekijker, E bij de trapdeur = weer naar beneden, E op de omloop = eraf paragliden.' },
  { id: 'ringen', photo: 'oudeboteringestraat', name: 'Ringenparcours', key: 'F', at: 'forum', where: 'Op het dakterras van het Forum (lift binnen, E)', first: 'Neem de lift naar het dak en kijk wat F doet.', how: 'In het Forum E bij de lift naar het dakterras, dan F = vliegen door de gouden ringen boven de Oude Boteringestraat. Spatie stijgen, Shift dalen.' },
  { id: 'tokkel', photo: 'muziekkoepel', name: 'Tokkelbaan', key: 'E', at: 'tokkel', needs: 'zip', where: 'In de speeltuin van het Noorderplantsoen', first: 'Zoek de ladder bij de speeltuin.', how: 'E bij de ladder: je klimt op het startdek en suist aan de kabel naar beneden.' },
  { id: 'boot', photo: 'noorderhaven', name: 'Bootje varen', key: 'E', at: 'boot', needs: 'boten', where: 'Aan de steiger in de gracht', first: 'Op de steiger staat iets klaar.', how: 'E op de steiger = aan boord. W A S D varen, Shift sneller, E bij een steiger = aanleggen. Let op de brugopeningen.' },
  { id: 'bus', photo: 'station', name: 'Meerijden in de bus', key: 'E', at: 'halte', needs: 'ov', where: 'Bij elke bushalte', first: 'Wacht bij een halte op een bus met open deuren.', how: 'E bij een stilstaande bus met open deuren = instappen. A/D kijkt rond, de omroep noemt de haltes, E bij een halte = uitstappen.' },
  { id: 'kerstmarkt', photo: 'grotemarkt', name: 'Kerstmarkt', key: null, at: 'kerstmarkt', needs: 'kerstmarkt', where: 'Winterstad op de Grote Markt (27 nov – 3 jan)', first: 'Ga eens kijken op de Grote Markt.', how: 'Kramen, een reuzenrad, een lichtjestunnel en een ijsbaan. Alleen in de kerstperiode van de speldatum.' },
  { id: 'sneeuw', name: 'Sneeuw', toggle: 'sneeuw', where: 'Instelling', how: 'Sneeuw op straat en daken: auto (15 dec – 15 jan) / aan / uit.' },
  { id: 'kerstsfeer', name: 'Kerstsfeer', toggle: 'kerstsfeer', where: 'Instelling', how: 'Slingers over de straten van de binnenstad, lichtjes langs winkelpuien, kerstboompjes en kransen: auto (27 nov – 6 jan) / aan / uit.' },
  { id: 'weer', name: 'Weer', key: 'J', toggle: 'weer', where: 'Instelling', how: 'Droog, buien of regen.' },
  { id: 'tijd', name: 'Tijd', key: 'T', toggle: 'tijd', where: 'Instelling', how: 'De klok 3 uur verder: ochtend, middag, avond, nacht.' },
];

/** Rijen die in dit spel kunnen (needs = beschikbaar systeem). */
export function activityRows(available = () => true, list = ACTIVITEITEN) {
  return list.filter((a) => !a.needs || available(a.needs));
}

/** Zoeken op naam/plek/uitleg (zelfde gedrag als de andere Verken-tabs). */
export function filterActivities(rows, query = '') {
  const q = query.trim().toLowerCase();
  return q ? rows.filter((a) => `${a.name} ${a.where} ${a.how}`.toLowerCase().includes(q)) : rows;
}

/** Tekst op de kaart: ontdekt = de volledige uitleg, anders alleen de eerste stap. Schakelaars altijd volledig. */
export function cardText(a, done = false) {
  return { where: a.where, how: a.toggle || done ? a.how : (a.first ?? a.how) };
}

/**
 * Welke activiteiten zijn nu 'gedaan'? s = {mode (lib/vervoer currentMode), course, onTower, inMarket}. Geeft ids.
 * mode 'glider' telt als paragliden, 'tokkel'/'boot'/'bus' voor zich; de toren telt op de omloop.
 */
export function doneNow(s = {}) {
  const out = [];
  const byMode = { lopen: 'lopen', auto: 'auto', fiets: 'fiets', board: 'board', glider: 'glider', tokkel: 'tokkel', boot: 'boot', bus: 'bus' };
  if (byMode[s.mode]) out.push(byMode[s.mode]);
  if (s.course) out.push('ringen');
  if (s.onTower) out.push('toren');
  if (s.inMarket) out.push('kerstmarkt');
  return out;
}

/** localStorage-waarde → Set van ids (kapotte waarde = leeg). */
export function parseDone(raw) {
  try { const a = JSON.parse(raw ?? '[]'); return new Set(Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []); } catch { return new Set(); }
}
