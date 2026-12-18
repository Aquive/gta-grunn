// UI-teksten: { nl, gn }. Taal: ?lang=gn of localStorage 'gta-groningen.lang'; standaard nl.
export const STRINGS = {
  nl: {
    'mission.go': 'Rij naar {name}',
    'mission.deliver': 'Bezorg bij {name}',
    'mission.photo': 'Fotografeer {name}',
    'mission.points': 'PUNTEN',
    'mission.avg': 'gem. {kmh} km/u',
    'mission.distance': 'afstand {m} m',
    'score': 'SCORE {n}',
    'greeting': 'Moi!',
    'bridgeOpening': 'De brug gaat open!',
    'menu.lang': 'Taal: Nederlands',
    'mission.none': 'nog geen scores',
    'menu.title': 'Pauze', 'menu.resume': 'Doorgaan', 'menu.controls': 'Besturing', 'menu.respawn': 'Respawn',
    'menu.sound': 'Geluid: {state}', 'menu.quality': 'Kwaliteit: {q}',
    'ctl.drive': 'gas / rem', 'ctl.steer': 'sturen', 'ctl.handbrake': 'handrem', 'ctl.respawn': 'respawn (terug op de weg)', 'ctl.unstuck': 'vast? naar dichtstbijzijnde vrije plek', 'unstuck.tip': 'Vast? Druk op U',
    'ctl.mission': 'andere missie', 'ctl.sound': 'geluid aan/uit', 'ctl.map': 'grote kaart', 'ctl.photo': 'fotomodus (Enter = PNG)',
    'ctl.rain': 'regen aan/uit', 'ctl.changelog': 'wat is nieuw', 'ctl.menu': 'menu',
    'ctl.keys.drive': 'W / S / pijltjes', 'ctl.keys.space': 'Spatie',
    'ctl.group.walk': 'Lopen', 'ctl.group.drive': 'Rijden', 'ctl.group.camera': 'Camera', 'ctl.group.interact': 'Interactie',
    'ctl.group.map': 'Kaart', 'ctl.group.world': 'Wereld', 'ctl.group.system': 'Systeem',
    'ctl.walk.move': 'lopen', 'ctl.walk.run': 'rennen', 'ctl.race': 'Diepenring-race starten/stoppen',
    'ctl.drag': 'camera tijdelijk draaien', 'ctl.freecam': 'vrije camera (in fotomodus): bewegen / omhoog-omlaag / sneller',
    'ctl.enter': 'in-/uitstappen', 'ctl.inspect': 'bekijken (bij poster/monument/bord)',
    'ctl.zoom': 'kaart in-/uitzoomen', 'ctl.zoomReset': 'kaartzoom herstellen',
    'ctl.time': 'tijd +3 uur', 'ctl.highscores': 'beste scores', 'ctl.link': 'link naar deze plek kopiëren',
    'ctl.help': 'deze besturing', 'ctl.fps': 'fps-teller aan/uit', 'ctl.note': 'melding met foto (dev)',
    'ctl.urlTitle': 'Handige URL-parameters',
    'ctl.url.spawn': 'startplek (h in rad, 0 = noord)', 'ctl.url.time': 'tijdstip', 'ctl.url.rain': 'regen',
    'ctl.url.stats': 'draw calls tonen', 'ctl.url.fps': 'fps-teller', 'ctl.url.fresh': 'niet verder waar je was', 'ctl.url.lang': 'Grunnegs',
    'title.help': 'H — besturing', 'help.title': 'Besturing', 'help.close': 'H of Esc om te sluiten',
    'view.enter': 'Stap in', 'view.look': 'Bekijk', 'view.hint': 'E of Esc: terug · scrollen: in-/uitzoomen',
    'view.artist': 'Kunstenaar {a}',
    'kunst.statue': 'Standbeeld', 'kunst.bust': 'Buste', 'kunst.sculpture': 'Beeldhouwwerk', 'kunst.installation': 'Installatie', 'kunst.mosaic': 'Mozaïek', 'kunst.mural': 'Muurschildering', 'kunst.peerd': 'Standbeeld',
    'kunst.text': '{type} in de openbare ruimte van Groningen{mat}.', 'kunst.mat': ', gemaakt van {m}', 'kunst.src': 'OpenStreetMap, Wikidata', 'kunst.lic': 'ODbL / CC0',
    'kunst.unnamed': 'Naamloos {type}',
    'view.buildYear': 'Bouwjaar {y}', 'view.architect': 'Architect {a}', 'view.monumentNr': 'Rijksmonument nr. {n}',
    'view.source': 'Bron: {s}', 'view.license': 'Licentie: {l}',
    'view.posterTitle': 'Reclameposter bij halte {name}', 'view.posterLabel': 'Abri {name}', 'view.posterVerb': 'Bekijk poster',
    'view.posterText': 'Abri-reclamevitrine ({w} × {h} cm) aan de bushalte {name}. De affiches zijn illustratief en geen echte campagne.',
    'view.posterSrc': 'GTA Grunn (affiches uit public/abri of eigen ontwerp)', 'view.posterLic': 'eigen of aangeleverd materiaal',
    'view.boardLabel': 'dienstregeling {name}', 'view.boardTitle': 'Dienstregeling halte {name}',
    'view.boardPlain': 'Vertrektijden en netkaart bij de bushalte {name}. Haltenaam en lijnen volgen de openbare vervoerdata.',
    'view.boardNote': 'Haltenaam, lijnen, bestemmingen en frequenties volgen de openbare vervoerdata (OpenOV GTFS).',
    'view.stop': 'bushalte',
    'view.bridgeLabel': 'brug {name}', 'view.bridgeTitle': '{name}', 'view.bridgeUnnamed': 'Brug',
    'view.bridgeText': '{kind} in Groningen.', 'view.bridgeClear': 'Doorvaarthoogte: {h} m boven het water.',
    'view.bridgeSrc': 'Gemeente Groningen (bruggen)', 'view.bridgeLic': 'CC BY 4.0',
    'view.plateLabel': 'straatnaambord {name}', 'view.plateTitle': 'Straatnaambord {name}',
    'view.plateText': 'Straatnaambordje van de {name}, aan het begin of eind van de straat. Straatnamen komen uit OpenStreetMap.',
    'view.plateSrc': 'OpenStreetMap', 'view.plateLic': 'ODbL',
    'view.bannerLabel': 'spandoek {name}', 'view.bannerTitle': 'Spandoek van {name}',
    'view.bannerText': '"{text}"\n\nStudentenvereniging {name} aan de {street}. De spandoeken zijn een impressie en geen letterlijke weergave.',
    'view.bannerSrc': 'GTA Grunn (verenigingen uit OpenStreetMap)', 'view.bannerLic': 'eigen ontwerp',
    'view.adVerb': 'Bekijk reclame', 'view.adCampaign': 'Campagne: {name}', 'view.adCampaignSlogan': 'Campagne: {name} – "{slogan}"',
    'view.adZuilLabel': 'reclamezuil', 'view.adZuilText': 'Verlichte driekantige reclamezuil. De campagnes zijn fictief en geen echte merken of partijen.',
    'view.adStoepbordLabel': 'stoepbord', 'view.adStoepbordText': 'A-bord van een zaak op de stoep, alleen buiten als de zaak open is. De campagnes zijn fictief en geen echte merken.',
    'view.adRaamposterLabel': 'raamposter', 'view.adRaamposterText': 'Poster in de etalage van een winkel of horecazaak. De campagnes zijn fictief en geen echte merken.',
    'view.adVerkiezingLabel': 'verkiezingsposter', 'view.adVerkiezingText': 'Verkiezingsbord, alleen in de weken rond een verkiezing. De partijen zijn fictief.',
    'view.adPrikbordLabel': 'flyer op het prikbord', 'view.adPrikbordText': 'Prikbord vol flyers: kamers, bijles, bandjes en een vermiste kat. De flyers zijn fictief.',
    'view.adLantaarnLabel': 'lantaarnposter', 'view.adLantaarnText': 'Poster aan een lantaarnpaal. De campagnes zijn fictief en geen echte merken of partijen.',
    'view.adBillboardLabel': 'billboard', 'view.adBillboardText': 'Reclamebord. De campagnes zijn fictief en geen echte merken of partijen.',
    'view.adSpandoekLabel': 'spandoek', 'view.adSpandoekText': 'Spandoek voor een evenement. De campagnes zijn fictief en geen echte merken of partijen.',
    'view.adBouwhekLabel': 'bouwhekdoek', 'view.adBouwhekText': 'Reclamedoek aan een bouwhek rond een bouwplaats. Plaatsen en opdrachtgevers zijn fictief, geen echte aannemers of projecten.',
    'view.adVlagLabel': 'vlag', 'view.adVlagText': 'Vlag aan een mast of gevel. De campagnes zijn fictief en geen echte merken of partijen.',
    'view.adSrc': 'GTA Grunn (public/campaigns.json)', 'view.adLic': 'eigen ontwerp',
    'on': 'aan', 'off': 'uit',
    'mission.result': '+ {pts} PUNTEN · gem. {kmh} km/u',
    'combo': 'combo x{mult}',
    // Verken-menu (src/verken.js, toets V)
    'ctl.verken': 'Verken: landmarks, verbeteringen, ansichtkaarten',
    'verken.title': 'Verken Grunn', 'verken.menuButton': 'Verken (V)',
    'verken.tab.landmarks': 'Landmarks', 'verken.tab.improvements': 'Verbeteringen', 'verken.tab.postcards': 'Ansichtkaarten',
    'verken.search': 'Zoek een plek…', 'verken.all': 'Alles', 'verken.found': '{n}/{total} ontdekt',
    'verken.walk': 'Erheen', 'verken.view': 'Bekijk', 'verken.walkTitle': 'Te voet naar deze plek (Enter)',
    'verken.viewTitle': 'Vlieg met de camera naar het mooiste standpunt (Shift+Enter); Esc = terug',
    'verken.hint': '↑↓ kiezen · ←→ categorie · typen = zoeken · Enter erheen · Shift+Enter bekijken · Tab ander tabblad · Esc sluiten',
    'verken.hintImp': '↑↓ kiezen · ←→ filter · Enter erheen · Shift+Enter bekijken · Tab ander tabblad · Esc sluiten',
    'verken.hintCards': 'Enter maakt een kaart (of downloadt de gekozen) · ←→↑↓ kiezen · Tab ander tabblad · Esc sluiten',
    'verken.filter.alles': 'Alles', 'verken.filter.pand': 'Panden', 'verken.filter.systeem': 'Systemen', 'verken.kind.pand': 'pand', 'verken.kind.systeem': 'systeem',
    'verken.noDate': 'zonder datum', 'verken.loading': 'Laden…', 'verken.empty': 'Niets gevonden',
    'verken.discovered': 'Ontdekt: {name} ({n}/{total})', 'verken.discoveredTag': 'ontdekt',
    'verken.pc.make': 'Maak ansichtkaart van dit beeld', 'verken.pc.download': 'Download PNG', 'verken.pc.close': 'Sluiten',
    'verken.pc.greet': 'Groeten uit Groningen', 'verken.pc.none': 'Nog geen kaarten. Zoek een mooi plekje (Bekijk of P = fotomodus) en maak er een.',
    'verken.pc.delete': 'Weg', 'verken.pc.saved': 'Ansichtkaart bewaard in de galerij',
    'verken.going': 'Op weg naar {name}…',
  },
  gn: {
    'mission.go': 'Rie noar {name}',
    'mission.deliver': 'Haalt op bie {name}',
    'mission.photo': 'Nemt foto van {name}',
    'mission.points': 'PUNTEN',
    'mission.avg': 'gem. {kmh} km/u',
    'mission.distance': 'ofstand {m} meter',
    'score': 'SCORE {n}',
    'greeting': 'Moi!',
    'bridgeOpening': 'De brug gaait open!',
    'menu.lang': 'Taal: Grunnegs',
    'mission.none': 'nog gien scores',
    'menu.title': 'Pauze', 'menu.resume': 'Deurgoan', 'menu.controls': 'Bediening', 'menu.respawn': 'Opnij beginnen',
    'menu.sound': 'Geluud: {state}', 'menu.quality': 'Kwaliteit: {q}',
    'ctl.drive': 'gas / rem', 'ctl.steer': 'sturen', 'ctl.handbrake': 'haandrem', 'ctl.respawn': 'opnij beginnen', 'ctl.unstuck': 'vast? noar dichtstbie vrije plek', 'unstuck.tip': 'Vast? Drök op U',
    'ctl.mission': 'aandere opdracht', 'ctl.sound': 'geluud aan/oet', 'ctl.map': 'grode kaart', 'ctl.photo': 'fotomodus (Enter = PNG)',
    'ctl.rain': 'rain aan/oet', 'ctl.changelog': 'wat is nij', 'ctl.menu': 'menu',
    'ctl.keys.drive': 'W / S / pijltjes', 'ctl.keys.space': 'Spoatie',
    'ctl.group.walk': 'Lopen', 'ctl.group.drive': 'Rijden', 'ctl.group.camera': 'Camera', 'ctl.group.interact': 'Interactie',
    'ctl.group.map': 'Kaart', 'ctl.group.world': 'Wereld', 'ctl.group.system': 'Systeem',
    'ctl.walk.move': 'lopen', 'ctl.walk.run': 'rennen', 'ctl.race': 'Diepenring-race starten/stoppen',
    'ctl.drag': 'camera tijdelijk draaien', 'ctl.freecam': 'vrije camera (in fotomodus): bewegen / omhoog-omlaag / sneller',
    'ctl.enter': 'in-/oetstappen', 'ctl.inspect': 'bekijken (bij poster/monument/bord)',
    'ctl.zoom': 'kaart in-/uitzoomen', 'ctl.zoomReset': 'kaartzoom herstellen',
    'ctl.time': 'tijd +3 uur', 'ctl.highscores': 'beste scores', 'ctl.link': 'link naar deze plek kopiëren',
    'ctl.help': 'deze besturing', 'ctl.fps': 'fps-teller aan/uit', 'ctl.note': 'melding met foto (dev)',
    'ctl.urlTitle': 'Handige URL-parameters',
    'ctl.url.spawn': 'startplek (h in rad, 0 = noord)', 'ctl.url.time': 'tijdstip', 'ctl.url.rain': 'regen',
    'ctl.url.stats': 'draw calls tonen', 'ctl.url.fps': 'fps-teller', 'ctl.url.fresh': 'niet verder waar je was', 'ctl.url.lang': 'Grunnegs',
    'title.help': 'H — besturing', 'help.title': 'Bestuurn', 'help.close': 'H of Esc om te sluiten',
    'view.enter': 'Stap in', 'view.look': 'Kiek', 'view.hint': 'E of Esc: weerom · scrollen: in-/oetzoomen',
    'view.artist': 'Kunstenaar {a}',
    'kunst.statue': 'Standbeeld', 'kunst.bust': 'Buste', 'kunst.sculpture': 'Beeldhouwwerk', 'kunst.installation': 'Installatie', 'kunst.mosaic': 'Mozaïek', 'kunst.mural': 'Muurschildering', 'kunst.peerd': 'Standbeeld',
    'kunst.text': '{type} op de stroat in Grunn{mat}.', 'kunst.mat': ', moakt van {m}', 'kunst.src': 'OpenStreetMap, Wikidata', 'kunst.lic': 'ODbL / CC0',
    'kunst.unnamed': 'Noamloos {type}',
    'view.buildYear': 'Bouwjaar {y}', 'view.architect': 'Architect {a}', 'view.monumentNr': 'Rijksmonument nr. {n}',
    'view.source': 'Bron: {s}', 'view.license': 'Licentie: {l}',
    'view.posterTitle': 'Reclameposter bij halte {name}', 'view.posterLabel': 'Abri {name}', 'view.posterVerb': 'Kiek noar poster',
    'view.posterText': 'Abri-reclamevitrine ({w} × {h} cm) aan de bushalte {name}. De affiches zijn illustratief en geen echte campagne.',
    'view.posterSrc': 'GTA Grunn (affiches uit public/abri of eigen ontwerp)', 'view.posterLic': 'eigen of aangeleverd materiaal',
    'view.boardLabel': 'dienstregeling {name}', 'view.boardTitle': 'Dienstregeling halte {name}',
    'view.boardPlain': 'Vertrektijden en netkaart bij de bushalte {name}. Haltenaam en lijnen volgen de openbare vervoerdata.',
    'view.boardNote': 'Haltenaam, lijnen, bestemmingen en frequenties volgen de openbare vervoerdata (OpenOV GTFS).',
    'view.stop': 'bushalte',
    'view.bridgeLabel': 'brug {name}', 'view.bridgeTitle': '{name}', 'view.bridgeUnnamed': 'Brug',
    'view.bridgeText': '{kind} in Groningen.', 'view.bridgeClear': 'Doorvaarthoogte: {h} m boven het water.',
    'view.bridgeSrc': 'Gemeente Groningen (bruggen)', 'view.bridgeLic': 'CC BY 4.0',
    'view.plateLabel': 'straatnaambord {name}', 'view.plateTitle': 'Straatnaambord {name}',
    'view.plateText': 'Straatnaambordje van de {name}, aan het begin of eind van de straat. Straatnamen komen uit OpenStreetMap.',
    'view.plateSrc': 'OpenStreetMap', 'view.plateLic': 'ODbL',
    'view.bannerLabel': 'spandoek {name}', 'view.bannerTitle': 'Spandoek van {name}',
    'view.bannerText': '"{text}"\n\nStudentenvereniging {name} aan de {street}. De spandoeken zijn een impressie en geen letterlijke weergave.',
    'view.bannerSrc': 'GTA Grunn (verenigingen uit OpenStreetMap)', 'view.bannerLic': 'eigen ontwerp',
    'view.adVerb': 'Kiek noar reclame', 'view.adCampaign': 'Campagne: {name}', 'view.adCampaignSlogan': 'Campagne: {name} – "{slogan}"',
    'view.adZuilLabel': 'reclamezoel', 'view.adZuilText': 'Verlichte driekantige reclamezoel. De campagnes binnen verzonnen, gain echte marken of partijen.',
    'view.adStoepbordLabel': 'stoepbord', 'view.adStoepbordText': 'A-bord van een zoak op de stoep, aleen buten as de zoak open is. De campagnes binnen verzonnen, gain echte marken.',
    'view.adRaamposterLabel': 'raamposter', 'view.adRaamposterText': 'Poster in de etalage van een winkel of horecazoak. De campagnes binnen verzonnen, gain echte marken.',
    'view.adVerkiezingLabel': 'verkiezingsposter', 'view.adVerkiezingText': 'Verkiezingsbord, allain in de weken rond n verkiezing. De partijen binnen verzonnen.',
    'view.adPrikbordLabel': 'flyer op t prikbord', 'view.adPrikbordText': 'Prikbord vol flyers: kamers, bijles, bandjes en n verdwoalde kat. De flyers binnen verzonnen.',
    'view.adLantaarnLabel': 'lanteernposter', 'view.adLantaarnText': 'Poster aan n lanteernpoal. De campagnes binnen verzonnen, gain echte marken of partijen.',
    'view.adBillboardLabel': 'billboard', 'view.adBillboardText': 'Reclamebord. De campagnes binnen verzonnen, gain echte marken of partijen.',
    'view.adSpandoekLabel': 'spandoek', 'view.adSpandoekText': 'Spandoek veur n evenement. De campagnes binnen verzonnen, gain echte marken of partijen.',
    'view.adBouwhekLabel': 'bouwhekdoek', 'view.adBouwhekText': 'Rekloamedoek aan n bouwhek om n bouwplaats. Plekken en opdrachtgevers binnen verzonnen, gain echte aannemers of projecten.',
    'view.adVlagLabel': 'vlag', 'view.adVlagText': 'Vlag aan n mast of n gevel. De campagnes binnen verzonnen, gain echte marken of partijen.',
    'view.adSrc': 'GTA Grunn (public/campaigns.json)', 'view.adLic': 'aigen ontwerp',
    'on': 'aan', 'off': 'oet',
    'mission.result': '+ {pts} PUNTEN · gem. {kmh} km/u',
    'combo': 'combo x{mult}',
    'mission.well': 'Goud zo!',
  },
};

export const LANG_KEY = 'gta-groningen.lang';
let lang = 'nl';

/** `?lang=gn` wint van opslag; onbekend = nl. */
export function resolveLang(search = '', stored = null) {
  const q = new URLSearchParams(search).get('lang');
  if (q && Object.hasOwn(STRINGS, q)) return q;
  return stored && Object.hasOwn(STRINGS, stored) ? stored : 'nl';
}

export function initLang(search = typeof location === 'undefined' ? '' : location.search) {
  let stored = null;
  try { stored = localStorage.getItem(LANG_KEY); } catch { /* geen opslag */ }
  lang = resolveLang(search, stored);
  return lang;
}
export const getLang = () => lang;
export function setLang(l) {
  if (!Object.hasOwn(STRINGS, l)) return;
  lang = l;
  try { localStorage.setItem(LANG_KEY, l); } catch { /* geen opslag */ }
}

/** t('mission.go', { name }) → vertaling; ontbrekende gn-sleutel valt terug op nl, onbekende sleutel op de sleutel zelf. */
export function t(key, vars = {}, l = lang) {
  const s = STRINGS[l]?.[key] ?? STRINGS.nl[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

export const nextLang = (l) => (l === 'nl' ? 'gn' : 'nl');
/** href zonder ?lang= (anders wint de URL na het wisselen weer van de opslag). */
export function stripLangParam(href) {
  const u = new URL(href);
  u.searchParams.delete('lang');
  return u.pathname + u.search + u.hash;
}
