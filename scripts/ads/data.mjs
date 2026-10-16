// Campagnedata voor scripts/build-ads.mjs → public/campaigns.json + public/ads/<id>/<format>.webp.
// Bron: docs/gta-grunn-campagnes-contentplan.md (15 campagnes, §2–§18). Eén item per (campagne, uiting): als hetzelfde
// formaat op twee objecten een andere tekst heeft (bv. abri vs. winkelraam), krijgt het een eigen item met `brand`.
// shops = soort zaak waar een stoepbord/raam-item bij past (horeca/winkel; leeg = elke zaak).
// Winkel-eigen uitingen (`SHOP_ITEMS`, categorie `shop`, id `shop-…`): geen campagne maar straataankleding; grijstinten, de zaak
// kleurt ze in het spel (src/lib/shopAds.js).
// placements = objecten waar het item mag hangen (filter in src/lib/campaigns.js); areas = voorkeurslocaties (§2, Fase D).
// copy[format] = tekst op de poster (`\n` = regel, `*x*` = accentkleur); `slogan` per formaat = tekst voor de bekijkmodus.

const fictief = ['fictief'];
/** Geldigheid (speldatum) van een paar oproepen: daarna verdwijnt de flyer van het prikbord. */
const VALID = { huisgenoot: { from: '2026-09-01', to: '2027-06-30' }, bank: { to: '2027-03-31' } };

export const CAMPAIGNS = [
  // §3 PTT
  {
    id: 'ptt', brand: 'ptt', name: 'Partij Tegen Tegenwind', category: 'fictional_politics', weight: 1.8,
    slogan: 'Het is tijd dat de wind draait. Windkracht 3 is genoeg.', placements: ['abri', 'zuil', 'lantaarn', 'billboard', 'vlag'],
    areas: ['binnenstad', 'grote_markt'], tags: ['satire', 'politiek', ...fictief],
    copy: {
      poster_abri: { head: 'HET IS TIJD\nDAT DE\n*WIND*\n*DRAAIT.*', band: 'WINDKRACHT 3 IS GENOEG.' },
      poster_vertical: { head: 'HET IS TIJD\nDAT DE\n*WIND*\n*DRAAIT.*', band: 'WINDKRACHT 3 IS GENOEG.' },
      poster_small: { head: 'STEM PTT.\n*WIND MEE*\nVOOR\nIEDEREEN.', slogan: 'Stem PTT. Wind mee voor iedereen.' },
      billboard: { head: 'SAMEN\nNAAR\n*WIND MEE.*', slogan: 'Samen naar wind mee.' },
      flag: { slogan: 'PTT — Partij Tegen Tegenwind' },
    },
  },
  {
    id: 'ptt-verkiezing', brand: 'ptt', name: 'Partij Tegen Tegenwind', category: 'fictional_politics', weight: 1,
    slogan: 'Tegenwind is een keuze.', placements: ['verkiezingsbord'], areas: ['binnenstad', 'grote_markt'], tags: ['verkiezing', ...fictief],
    copy: { poster_small: { head: 'TEGENWIND\nIS EEN\n*KEUZE.*', name: 'Partij Tegen Tegenwind', list: 1 } },
  },
  // Fictieve partijen voor het verkiezingsbord (§18: "toekomstige fictieve partijen"); elk een eigen sobere huisstijl.
  ...[
    ['klinker', 'Vrije Klinkerpartij', 'Kinderkopjes blijven.', 'KINDER-\nKOPJES\nBLIJVEN.', 2],
    ['fundament', 'Fundament Eerst', 'Bouwen op bodem.', 'BOUWEN\nOP\nBODEM.', 3],
    ['bruin', 'Bruine Kroeg Behoud', 'Een biertje blijft bruin.', 'EEN\nBIERTJE\nBLIJFT\nBRUIN.', 4],
    ['mosterd', 'Mosterdpartij', 'Een beetje pit.', 'EEN\nBEETJE\nPIT.', 5],
    ['koek', 'Partij voor de Koek', 'Eerlijk delen.', 'EERLIJK\nDELEN.', 6],
    ['hoger', 'Lijst Hoger', 'Kijk omhoog.', 'KIJK\nOM-\nHOOG.', 7],
    ['bel', 'Fietsbel Beweging', 'Ring! Voorrang voor fietsers.', 'RING!\nVOORRANG\nVOOR\nFIETSERS.', 8],
  ].map(([id, name, slogan, head, list]) => ({
    id, brand: id, name, category: 'fictional_politics', weight: 1, slogan, placements: ['verkiezingsbord'], areas: [], tags: ['verkiezing', ...fictief],
    copy: { poster_small: { head, name, list } },
  })),

  // §4 KamerKrap
  {
    id: 'kamerkrap', brand: 'kamerkrap', name: 'KamerKrap', category: 'fictional_brand', weight: 1,
    slogan: '6 m². € 895. Exclusief raam. Ruimte voor jouw ambities. Niet voor je meubels.', placements: ['abri', 'zuil', 'billboard', 'lantaarn'],
    areas: ['centrum', 'studentenbuurten'], tags: ['wonen', ...fictief],
    copy: {
      poster_abri: { head: '6 m². € 895.\n*Exclusief raam.*', sub: 'Ruimte voor jouw ambities.\nNiet voor je meubels.', kicker: 'Nu beschikbaar · Binnenstad' },
      poster_vertical: { head: '6 m². € 895.\n*Exclusief raam.*', sub: 'Ruimte voor jouw ambities.\nNiet voor je meubels.', kicker: 'Nu beschikbaar · Binnenstad' },
      poster_small: { head: 'NU MET\n*DEUR.*', slogan: 'Nu met deur.' },
      billboard: { head: 'Klein\nwonen.\n*Groot*\n*betalen.*', sub: 'Studio’s vanaf 6 m². Wachtlijst: 9 jaar.', slogan: 'Klein wonen. Groot betalen.' },
    },
  },
  {
    id: 'kamerkrap-raam', brand: 'kamerkrap', name: 'KamerKrap', category: 'fictional_brand', weight: 1,
    slogan: 'Bezichtiging: max. 1 persoon.', placements: ['raam'], areas: ['centrum', 'studentenbuurten'], tags: ['wonen', ...fictief],
    copy: { poster_vertical: { head: 'Bezichtiging:\n*max. 1 persoon.*', sub: 'Wegens de afmetingen.', kicker: 'Te huur' } },
  },
  // §5 Eierbal Express
  {
    id: 'eierbal-express', brand: 'eierbal-express', name: 'Eierbal Express', category: 'fictional_brand', weight: 1,
    slogan: 'Rond van buiten. Onverklaarbaar van binnen.', placements: ['abri', 'zuil', 'lantaarn'], areas: ['vismarkt', 'horeca'], tags: ['eten', ...fictief],
    copy: {
      poster_abri: { head: 'ROND VAN BUITEN.\n*ONVERKLAARBAAR*\n*VAN BINNEN.*', sub: 'Eierbal Express. Warm, snel, mysterieus.' },
      poster_vertical: { head: 'ROND VAN BUITEN.\n*ONVERKLAARBAAR*\n*VAN BINNEN.*', sub: 'Eierbal Express. Warm, snel, mysterieus.' },
      poster_small: { head: 'EEM EEN\n*EIERBAL.*', slogan: 'Eem een eierbal.' },
    },
  },
  {
    id: 'eierbal-express-stoep', brand: 'eierbal-express', name: 'Eierbal Express', category: 'fictional_brand', weight: 1,
    slogan: 'Nu vers. Straks ook.', placements: ['stoepbord'], shops: ['horeca'], areas: ['vismarkt', 'horeca'], tags: ['eten', ...fictief],
    copy: { poster_vertical: { head: 'NU VERS.\n*STRAKS OOK.*', sub: 'Eierbal € 2,95 · bezorgen kan', kicker: 'Vandaag' } },
  },
  // §6 Fiets 'm D'r In
  {
    id: 'fiets-m-drin', brand: 'fiets-m-drin', name: "Fiets 'm D'r In", category: 'fictional_brand', weight: 1,
    slogan: 'Gisteren nog van iemand anders. Vandaag jouw nieuwe tweedehands fiets.', placements: ['zuil', 'lantaarn'], areas: ['fietsenstallingen'], tags: ['fiets', ...fictief],
    copy: {
      poster_vertical: { head: 'GISTEREN NOG\nVAN *IEMAND*\n*ANDERS.*', sub: 'Vandaag jouw nieuwe tweedehands fiets.' },
      poster_small: { head: 'FIETS\nNODIG?\nEEM\n*KIJKEN.*', slogan: 'Fiets nodig? Eem kijken.' },
    },
  },
  {
    id: 'fiets-m-drin-raam', brand: 'fiets-m-drin', name: "Fiets 'm D'r In", category: 'fictional_brand', weight: 1,
    slogan: 'Altijd wisselend aanbod.', placements: ['raam'], shops: ['winkel'], areas: ['fietsenstallingen'], tags: ['fiets', ...fictief],
    copy: { poster_vertical: { head: 'ALTIJD\n*WISSELEND*\nAANBOD.', sub: 'Herkomst op aanvraag.' } },
  },
  // §7 Ome Loeks
  {
    id: 'ome-loeks', brand: 'ome-loeks', name: 'Ome Loeks Verzekeringen', category: 'fictional_brand', weight: 1,
    slogan: "Ook als 't peerd dood is. Voor wat er nog te redden valt.", placements: ['abri', 'zuil', 'billboard'], areas: ['centrum', 'doorgaande_wegen'], tags: ['verzekering', ...fictief],
    copy: {
      poster_abri: { head: "Ook als 't peerd\n*dood is.*", sub: 'Ome Loeks Verzekeringen.\nVoor wat er nog te redden valt.' },
      poster_vertical: { head: "Ook als 't peerd\n*dood is.*", sub: 'Ome Loeks Verzekeringen.\nVoor wat er nog te redden valt.' },
      billboard: { head: 'Het kan\naltijd\n*minder.*', sub: 'Ome Loeks Verzekeringen.', slogan: 'Het kan altijd minder.' },
    },
  },
  {
    id: 'ome-loeks-raam', brand: 'ome-loeks', name: 'Ome Loeks Verzekeringen', category: 'fictional_brand', weight: 1,
    slogan: 'Vraag naar onze peerdenpolis.', placements: ['raam'], shops: ['winkel'], areas: ['centrum'], tags: ['verzekering', ...fictief],
    copy: { poster_vertical: { head: 'Vraag naar onze\n*peerdenpolis.*', sub: 'Binnen verkrijgbaar.' } },
  },
  // §8 GrunnFit
  {
    id: 'grunnfit', brand: 'grunnfit', name: 'GrunnFit', category: 'fictional_brand', weight: 1,
    slogan: 'Tegenwind is onze personal trainer. Buiten trainen, binnen betalen.', placements: ['abri', 'zuil', 'spandoek', 'lantaarn'], areas: ['fietsroutes', 'winkelstraten'], tags: ['sport', ...fictief],
    copy: {
      poster_abri: { head: 'TEGENWIND\nIS ONZE\n*PERSONAL*\n*TRAINER.*', band: 'BUITEN TRAINEN, BINNEN BETALEN.' },
      poster_vertical: { head: 'TEGENWIND\nIS ONZE\n*PERSONAL*\n*TRAINER.*', band: 'BUITEN TRAINEN, BINNEN BETALEN.' },
      poster_small: { head: 'LEG DAY?\n*FIETS NAAR*\n*HUIS.*', slogan: 'Leg day? Fiets naar huis.' },
      banner: { head: 'GEEN EXCUSES.\n*WEL TEGENWIND.*', slogan: 'Geen excuses. Wel tegenwind.' },
    },
  },
  {
    id: 'grunnfit-stoep', brand: 'grunnfit', name: 'GrunnFit', category: 'fictional_brand', weight: 1,
    slogan: 'Leg day? Fiets naar huis.', placements: ['stoepbord'], shops: ['winkel'], areas: ['fietsroutes', 'winkelstraten'], tags: ['sport', ...fictief],
    copy: { poster_vertical: { head: 'LEG DAY?\n*FIETS*\n*NAAR HUIS.*', band: 'PROEFLES: VANDAAG, BUITEN.' } },
  },
  // §9 Noordelijk Licht
  {
    id: 'noordelijk-licht', brand: 'noordelijk-licht', name: 'Noordelijk Licht Energie', category: 'fictional_brand', weight: 1,
    slogan: 'Zonuren apart verkrijgbaar. Ook bij bewolking optimistisch.', placements: ['zuil', 'billboard'], areas: ['hoofdstraten'], tags: ['energie', ...fictief],
    copy: {
      poster_vertical: { head: 'Zonuren\n*apart*\nverkrijgbaar.', sub: 'Noordelijk Licht Energie.\nOok bij bewolking optimistisch.' },
      billboard: { head: 'Vandaag\ngeen zon.\n*Wel een*\n*rekening.*', sub: 'Ook bij bewolking optimistisch.', slogan: 'Vandaag geen zon. Wel een rekening.' },
    },
  },
  // §10 EemPay
  {
    id: 'eem-pay', brand: 'eem-pay', name: 'EemPay', category: 'fictional_brand', weight: 1,
    slogan: 'Betaal later. Of nooit. Je toekomstige zelf regelt het wel.', placements: ['abri', 'zuil', 'lantaarn'], areas: ['winkelstraten'], tags: ['fintech', ...fictief],
    copy: {
      poster_abri: { head: 'Betaal later.\n*Of nooit.*', sub: 'EemPay. Je toekomstige zelf\nregelt het wel.' },
      poster_vertical: { head: 'Betaal later.\n*Of nooit.*', sub: 'EemPay. Je toekomstige zelf\nregelt het wel.' },
      poster_small: { head: 'EEM\n*SCANNEN.*', slogan: 'Eem scannen.' },
    },
  },
  // §11 Grunn FM 050
  {
    id: 'grunn-fm', brand: 'grunn-fm', name: 'Grunn FM 050', category: 'fictional_brand', weight: 1,
    slogan: 'De enige zender zonder Randstadnieuws. Altijd eem luisteren.', placements: ['zuil', 'vlag', 'lantaarn'], areas: ['hele_stad'], tags: ['radio', ...fictief],
    copy: {
      poster_vertical: { head: 'DE ENIGE ZENDER\nZONDER *RANDSTAD-*\n*NIEUWS.*', sub: 'Grunn FM 050. Altijd eem luisteren.' },
      poster_small: { head: 'ALTIJD\nEEM\n*LUISTEREN.*', slogan: 'Altijd eem luisteren.' },
      flag: { slogan: 'Grunn FM 050' },
    },
  },
  // §12 Gemeente Grunn
  {
    id: 'gemeente-grunn', brand: 'gemeente-grunn', name: 'Gemeente Grunn', category: 'gemeente', weight: 1,
    slogan: 'We zijn bijna klaar. Sinds 1998. Bedankt voor uw geduld.', placements: ['bouwhek', 'vlag'], areas: ['bouwplaatsen'], tags: ['werkzaamheden', ...fictief],
    copy: {
      banner: { head: 'WE ZIJN BIJNA KLAAR.\nSINDS 1998.', sub: 'Bedankt voor uw geduld.' },
      billboard: { head: 'WE ZIJN BIJNA KLAAR.\nSINDS 1998.', sub: 'Bedankt voor uw geduld.', info: 'Werkzaamheden: riolering, kade,\nen iets met kabels.\nGereed: binnenkort.' },
      flag: { slogan: 'Gemeente Grunn' },
    },
  },
  {
    id: 'gemeente-grunn-fietsparkeren', brand: 'gemeente-grunn', name: 'Gemeente Grunn', category: 'gemeente', weight: 1,
    slogan: 'Zet uw fiets hier niet neer. Daar ook niet.', placements: ['bouwhek'], areas: ['fietsparkeren', 'bouwplaatsen'], tags: ['fietsen', ...fictief],
    copy: { billboard: { head: 'ZET UW FIETS HIER NIET NEER.\nDAAR OOK NIET.', sub: 'Fietsen worden zonder waarschuwing verwijderd.', info: 'Handhaving fietsparkeren\nBinnenstad' } },
  },
  {
    id: 'gemeente-grunn-verkeer', brand: 'gemeente-grunn', name: 'Gemeente Grunn', category: 'gemeente', weight: 1,
    slogan: 'Kijk links. Kijk rechts. Er komt sowieso een fietser.', placements: ['zuil'], areas: ['binnenstad'], tags: ['verkeer', ...fictief],
    copy: { poster_vertical: { head: 'KIJK LINKS.\nKIJK RECHTS.\nER KOMT SOWIESO\nEEN FIETSER.', sub: 'Een campagne van Gemeente Grunn, afdeling Verkeer en Berusting.' } },
  },
  {
    id: 'gemeente-grunn-fietsen', brand: 'gemeente-grunn', name: 'Gemeente Grunn', category: 'gemeente', weight: 1,
    slogan: 'Fiets verwijderd? Dan stond hij waarschijnlijk goed.', placements: ['zuil'], areas: ['fietsparkeren'], tags: ['fietsen', ...fictief],
    copy: { poster_vertical: { head: 'FIETS VERWIJDERD?\nDAN STOND HIJ\nWAARSCHIJNLIJK\nGOED.', sub: 'Ophalen bij het Fietsdepot: ma t/m vr van 9.00 tot 9.15 uur.' } },
  },
  // §13 KEI Chaos Week
  {
    id: 'kei-chaos', brand: 'kei', name: 'KEI Chaos Week', category: 'fictional_event', weight: 1,
    slogan: 'Je ouders denken dat je studeert. Welkom in Grunn.', placements: ['lantaarn', 'spandoek', 'vlag'], areas: ['uitgaansstraten', 'poelestraat', 'peperstraat', 'studentenstraten'], tags: ['student', 'evenement', ...fictief],
    copy: {
      poster_small: { head: 'EERSTE-\nJAARS?\n*VOLG EEN*\n*FIETS.*', slogan: 'Eerstejaars? Volg een fiets.' },
      banner: { head: 'WELKOM.\n*SUCCES MORGEN.*', slogan: 'Welkom. Succes morgen.' },
      flag: { slogan: 'KEI Chaos Week' },
    },
  },
  {
    id: 'kei-chaos-flyer', brand: 'kei', name: 'KEI Chaos Week', category: 'prikbord', weight: 1,
    slogan: 'Je ouders denken dat je studeert. KEI Chaos Week. Welkom in Grunn.', placements: ['prikbord'], areas: ['studentenstraten'], tags: ['student', 'evenement', ...fictief],
    copy: {
      poster_small: { head: 'JE OUDERS\nDENKEN DAT\nJE *STUDEERT.*', sub: 'KEI Chaos Week. Welkom in Grunn.' },
      square: { head: 'JE OUDERS\nDENKEN DAT\nJE *STUDEERT.*' },
    },
  },
  // §14 Eierbal Festival
  {
    id: 'eierbal-festival', brand: 'eierbal-festival', name: 'Eierbal Festival', category: 'fictional_event', weight: 1,
    slogan: 'Het rondste festival van het noorden. Eierbal Festival — Vismarkt.', placements: ['lantaarn', 'spandoek', 'vlag'], areas: ['vismarkt', 'grote_markt'], tags: ['evenement', 'eten', ...fictief],
    copy: {
      poster_small: { head: 'Eem een\nrondje.', slogan: 'Eem een rondje.' },
      banner: { head: 'Eierbal Festival —\ntoegang gratis, saus extra.', slogan: 'Eierbal Festival — toegang gratis, saus extra.' },
      flag: { slogan: 'Eierbal Festival' },
    },
  },
  {
    id: 'eierbal-festival-flyer', brand: 'eierbal-festival', name: 'Eierbal Festival', category: 'prikbord', weight: 1, valid: { from: '2026-09-15', to: '2027-05-31' },
    slogan: 'Het rondste festival van het noorden. Eierbal Festival — Vismarkt.', placements: ['prikbord'], areas: ['vismarkt'], tags: ['evenement', 'eten', ...fictief],
    copy: {
      poster_small: { head: 'Het rondste\nfestival van\nhet noorden.', sub: 'Eierbal Festival — Vismarkt' },
      square: { head: 'Het rondste\nfestival van\nhet noorden.', sub: 'Eierbal Festival — Vismarkt' },
    },
  },
  // §15 Privacy+
  {
    id: 'privacy-plus', brand: 'privacy-plus', name: 'Privacy+', category: 'fictional_brand', weight: 1,
    slogan: 'Wij verkopen je gegevens niet. Die zijn al verkocht.', placements: ['zuil', 'billboard'], areas: ['winkelstraten', 'moderne_gevels'], tags: ['tech', ...fictief],
    copy: {
      poster_vertical: { head: 'Wij verkopen je\ngegevens *niet.*', sub: 'Die zijn al verkocht.' },
      billboard: { head: 'Jouw\nprivacy.\n*Onze*\n*groeikans.*', sub: 'Privacy+. Nu met nog meer plus.', slogan: 'Jouw privacy. Onze groeikans.' },
    },
  },
  // §16 AI Academy 050
  {
    id: 'ai-academy', brand: 'ai-academy', name: 'AI Academy 050', category: 'fictional_brand', weight: 1,
    slogan: 'Word AI-expert in 45 minuten. Ervaring niet vereist. Intelligentie optioneel.', placements: ['zuil', 'billboard'], areas: ['centrum', 'moderne_winkelstraten'], tags: ['tech', 'opleiding', ...fictief],
    copy: {
      poster_vertical: { head: 'Word AI-expert\nin *45 minuten.*', sub: 'Ervaring niet vereist.\nIntelligentie optioneel.' },
      billboard: { head: 'Je baan\nverdwijnt.\n*Je certificaat*\n*blijft.*', sub: 'AI Academy 050. Inschrijven duurt langer dan de cursus.', slogan: 'Je baan verdwijnt. Je certificaat blijft.' },
    },
  },
  // §17 Fiets Vermist (running gag; geen merk)
  ...[
    ['a', 'Fiets vermist. Zwart. Twee wielen. Laatst gezien: overal.', 'FIETS\nVERMIST', 'Zwart. Twee wielen.\nLaatst gezien: overal.'],
    ['b', 'Heeft iemand mijn fiets gezien? Ik ook niet.', 'HEEFT IEMAND\nMIJN FIETS\nGEZIEN?', 'Ik ook niet.'],
    ['c', 'Beloning: een eierbal.', 'BELONING:\nEEN EIERBAL.', 'Fiets vermist sinds dinsdag.\nZwart. Bel heeft het nog\nnooit gedaan.'],
  ].map(([k, slogan, head, body]) => ({
    id: `fiets-vermist-${k}`, brand: 'fiets-vermist', name: 'Fiets Vermist', category: 'prikbord', weight: 1, slogan,
    placements: ['prikbord', 'lantaarn'], areas: ['prikborden', 'fietsenstallingen'], tags: ['flyer', 'running gag', ...fictief],
    copy: { poster_small: { head, body }, square: { head, body } },
  })),
  // Studentenoproepen (§18 prikbord: "studentenoproepen"); een paar met geldigheid, zodat oude flyers verdwijnen.
  ...[
    ['huisgenoot', 'Huisgenoot gezocht', 'Huisgenoot gezocht. 4 m², € 610, wel gezellig.', 'HUISGENOOT\nGEZOCHT', '4 m² · € 610 p/m · wel gezellig.\nBezichtiging vrijdag,\nmax. 40 kandidaten.'],
    ['bijles', 'Bijles statistiek', 'Bijles statistiek. Ik snap het ook niet, maar samen wel.', 'Bijles\nstatistiek', 'Ik snap het ook niet,\nmaar samen wel.'],
    ['drummer', 'Bandje zoekt drummer', 'Bandje zoekt drummer. Wij oefenen in een kelder; de buren weten het al.', 'BANDJE ZOEKT\nDRUMMER', 'Wij oefenen in een kelder.\nDe buren weten het al.'],
    ['bank', 'Gratis bank', 'Gratis bank. Zelf ophalen. 4 hoog, geen lift, wel uitzicht.', 'GRATIS\nBANK', 'Zelf ophalen. 4 hoog.\nGeen lift. Wel uitzicht.'],
  ].map(([k, name, slogan, head, body]) => ({
    id: `oproep-${k}`, brand: 'oproep', name, category: 'prikbord', weight: 1, slogan, placements: ['prikbord'], areas: ['prikborden'], tags: ['flyer', 'student', ...fictief],
    ...(VALID[k] ? { valid: VALID[k] } : {}),
    copy: { poster_small: { head, body }, square: { head, body } },
  })),
  ...SHOP_ITEMS(),
];

/** Winkel-eigen uitingen: krijtborden (stoepbord) en etalagebordjes (raam). `copy.poster_vertical` = {head, body}. */
function SHOP_ITEMS() {
  const krijt = [
    ['dagmenu', 'Dagmenu', ['horeca'], 'Dagmenu', 'Soep van de dag\nStamppot met worst\nVla toe\n€ 14,50'],
    ['koffie', 'Koffie + gebak', ['horeca'], 'Koffie\n+ gebak', 'Huisgemaakte appeltaart\n€ 5,25'],
    ['lunch', 'Lunch', ['horeca'], 'LUNCH', 'Tosti ham-kaas\nBroodje kroket\nUitsmijter\n12–15 uur'],
    ['borrel', 'Borrel', ['horeca'], 'Borrel!', 'Bitterballen\nSpeciaalbier van de tap\nvanaf 16 uur'],
    ['welkom', 'Welkom', [], 'Welkom!', 'Kom gerust\nbinnen kijken', 0.6],
    ['aanbieding', 'Aanbieding', ['winkel'], 'Vandaag', '2e artikel\nhalve prijs'],
    ['open', 'Open', [], 'OPEN', 'di–za 10–18\nzo 12–17', 0.6],
    ['korting', 'Vandaag -20%', ['winkel'], 'Vandaag', '–20%\nop alles'],
    ['nieuw', 'Nieuwe collectie', ['winkel'], 'Nieuwe\ncollectie', 'binnen!'],
    ['sleutel', 'Sleutel bijmaken', ['winkel'], 'Sleutel\nbijmaken?', 'Vraag binnen'],
    ['repareren', 'Wij repareren ook', ['winkel'], 'Wij\nrepareren\nook', 'vraag naar de\nmogelijkheden'],
    ['cadeaubon', 'Cadeaubonnen', ['winkel'], 'Cadeau-\nbonnen', 'verkrijgbaar\nvanaf € 10'],
    ['zondag', 'Zondag open', [], 'Zondag open', '12–17 uur'],
    ['fietsen', 'Fietsen stallen', [], 'Fietsen', 'stallen graag\naan de zijkant', 0.7],
    ['soep', 'Soep van de dag', ['horeca'], 'Soep van\nde dag', 'tomaat · erwten\n€ 6,50'],
    ['terras', 'Terras open', ['horeca'], 'Terras\nopen', 'zolang de zon schijnt'],
    ['lunchtot', 'Lunch tot 15:00', ['horeca'], 'Lunch', 'tot 15:00 uur\ndaarna borrel'],
  ].map(([k, name, shops, head, body, weight = 1]) => ({ k: `krijt-${k}`, name, shops, head, body, weight, placement: 'stoepbord' }));
  const raam = [
    ['sale', 'Sale', ['winkel'], 'SALE', 'tot –50%\nop = op'],
    ['zondag', 'Zondag open', [], 'Ook op\nzondag open', '12.00 – 17.00 uur'],
    ['personeel', 'Personeel gezocht', [], 'Personeel\ngezocht', 'Vraag binnen naar\nde mogelijkheden'],
    ['tijden', 'Openingstijden', [], 'Openingstijden', 'ma  13 – 18\ndi–vr  9 – 18\nza  9 – 17\nzo  gesloten'],
    ['menu', 'Menukaart', ['horeca'], 'Menu', 'Uitsmijter  9,50\nKroketten  8,75\nSoep  6,50\nSalade  12,00'],
    ['collectie', 'Nieuwe collectie', ['winkel'], 'Nieuwe\ncollectie', 'nu binnen'],
    ['pin', 'Wij pinnen graag', [], 'Wij pinnen\ngraag', 'contactloos betalen'],
    ['afhalen', 'Ook afhalen', ['horeca'], 'Ook\nafhalen', 'bestel binnen\nof bel ons'],
  ].map(([k, name, shops, head, body, weight = 1]) => ({ k: `raam-${k}`, name, shops, head, body, weight, placement: 'raam' }));
  return [...krijt, ...raam].map((x) => ({
    id: `shop-${x.k}`, brand: `shop-${x.k}`, name: x.name, category: 'shop', weight: x.weight, slogan: x.body.replace(/\n/g, ' · '),
    placements: [x.placement], shops: x.shops, areas: [], tags: ['winkel-eigen'],
    copy: { poster_vertical: { head: x.head, body: x.body } },
  }));
}
