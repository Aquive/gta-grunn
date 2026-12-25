// Straatprofielen: kleine overridetabel per straat/plein voor wat de BGT niet weet (src/lib/groundSurface.js).
//
// De BGT bepaalt overal de vorm en de klasse (rijbaan, trottoir, fietspad, plein); het materiaal volgt uit klasse +
// fysiek voorkomen (groundSurface.materialFor). Deze tabel overschrijft dat per straatnaam (OSM-naam van de
// dichtstbijzijnde straat of het plein waarin het vlak ligt):
//   rijbaan  — materiaal voor rijbaanvlakken (BGT asfalt/rijklinker); weglaten = volgens de BGT;
//   stoep    — materiaal voor trottoir, voetgangersgebied, overige verharding en parkeervlakken;
//   fietspad — materiaal voor vrijliggende fietspaden;
//   (rijbaan 'rijklinker90' / 'keperGeel90' = keperverband 90° gedraaid: rug van de visgraat dwars op de rijrichting)
//   parkeren — materiaal voor parkeervlakken (BGT 'parkeervlak') van die straat (Noorderhaven: keien langs het water);
//   vlak     — true: geen trottoirbanden/goot (straat of plein ligt op één niveau, bv. voetgangersgebied);
//   erf      — materiaal voor erf/binnenterrein (BGT 'erf') in dat plein of die straat (bv. Waagplein);
//   stoepSier — materiaal voor stoepvlakken waarvan het eigen BGT-voorkomen 'sierbestrating' is (kadestrook van keien
//              naast een klinkerstoep langs de gevels: Hoge der A);
//   rijklinker — materiaal alleen voor BGT-rijklinkervlakken (het asfalt van de straat blijft; Gedempte Zuiderdiep: busbaan);
//   stoepLangsAsfalt — materiaal voor stoepvlakken die aan een asfaltvlak van deze straat grenzen (die liggen dan
//              verhoogd, met band, ook als de rest van de straat `vlak` is: Herestraat-zuid).
// Per straat vastgelegd wat gezien en geschat is: docs/straatdek.md.
// Materiaalsleutels: zie groundSurface.SURFACE_MATERIALS.
// Bronnen: BGT (PDOK, profiel per straat gecontroleerd met scripts/ground-mix.mjs --street), Street View/Mapillary
// alleen als kleurreferentie.

export const STREET_PROFILES = Object.freeze({
  // Asfaltrijbaan (BGT: asfalt, ~3,5 m) tussen brede trottoirs van geel-bruine gebakken klinkers in halfsteensverband,
  // met blauwgrijze band en goot. OSM (access=no) maakte er ten onrechte een winkelstraat van.
  // Stoep roodbruin-oranje (Mapillary 765809774122494, 2020-06-20), geen geel-bruin.
  // Plak 1 (zuidelijk stuk, 2020-06/07, o.a. Mapillary 3950543568354569 en 240990064461870): lichte oker-oranje klinkers, geen roodbruin.
  Oosterstraat: { rijbaan: 'asfalt', stoep: 'klinkerOker' },
  // Oude Ebbingestraat: asfalt, stoepen van warm oranje-bruine klinkers met blauwgrijze natuursteenband (Mapillary 1086936425135424, 2020-04-26).
  'Oude Ebbingestraat': { stoep: 'klinkerWarm' },
  // Butjesstraat (plak 1; Commons LG-Groningen- 182, 2013-09-08, en Insulinde 2016-02-19): smalle rijbaan van warmgrijze kinderkopjes, smalle stoep van warm oranje-bruine klinkers (zoals de Oude Ebbingestraat).
  Butjesstraat: { rijbaan: 'kinderkopjesTaupe', stoep: 'klinkerWarm' },
  // BGT: rijbaan gebakken klinkers, trottoirs gebakken klinkers → klinkerrijbaan, bakstenen stoep, met banden.
  // Brugstraat (plak 1, Mapillary 2020-03..07, 2024-07): goudgele klinkers van gevel tot gevel op één niveau, rijbaan in keper, zones langs de gevels in strekverband, grijze granietband.
  Brugstraat: { rijbaan: 'keperBrugstraat', stoep: 'klinkerBrugstraat', erf: 'klinkerBrugstraat', vlak: true }, // erf = de BGT-strook onder/voor de winkelgalerij (brugstraat-3: was groen)
  // Winkelstraten (voetgangersgebied): gele winkelklinker met blauwgrijze banden van gevel tot gevel. Het zuidelijke
  // stuk van de Herestraat (bus) heeft in de BGT een asfaltrijbaan; die blijft (rijbaan weggelaten = BGT).
  // Zuidelijk stuk (Gedempte Zuiderdiep → Hereplein, bus): asfalt met een verhoogde stoep van dezelfde gele
  // winkelklinker (lange kant dwars), lage grijze band met goot en een rij blauwgrijze stenen ~0,4 m van de band
  // (Mapillary 2018-09-04, o.a. 854702238418787 en 584757259169970; dashcam 2020-06-09, 456876995411213). De roodbruine
  // klinkers van 757092198309298 liggen op de hoek met de Gedempte Zuiderdiep zelf, niet langs de Herestraat.
  Herestraat: { stoep: 'winkel', vlak: true, stoepLangsAsfalt: 'winkel' },
  // Plak 1 (folkingestraat-1, Mapillary 479532563258326 e.a., 2020): oranje-zand klinkers, geen grijs-beige winkelklinker.
  // Astraat (plak 1: astraat-1, Mapillary 2020-06 2818816421664198, 983970849006458; 2024-07 2896650907154252): één niveau van gevel
  // tot gevel; rijbaan van grijs-oranjebruine klinkers in visgraat, stoepzones langs de gevels oker-geel in strekverband; blauwgrijze
  // granieten stroken en een smalle goot scheiden ze (niet apart gemodelleerd). Geen markering, geen auto's.
  Astraat: { rijbaan: 'keperAstraat', stoep: 'klinkerAstraat', vlak: true },
  Folkingestraat: { rijbaan: 'klinkerZand', stoep: 'klinkerZand', vlak: true },
  // Haddingestraat (plak 1, Mapillary 462537924811623 e.a., 2018-09): asfalt, verhoogde stoep van donkere grijsbruine betonklinkers (halfsteensverband) met lichtgrijze granietband.
  Haddingestraat: { stoep: 'betonDonker' },
  // Schoolholm (plak 1, Mapillary 2020-06 1920252638122707, 2019-05 179286684101559): rijbaan van donkere roodbruine gebakken klinkers in visgraat, smalle verhoogde stoepen van grijze betontegels met granieten band.
  Schoolholm: { rijbaan: 'klinkerDonker', stoep: 'tegel' },
  // Westerbinnensingel (plak 1, Mapillary dashcam 2021-12-08, o.a. 860585671300180, 283064203767312): smalle straat, rijbaan van roodbruine gebakken klinkers in visgraat, verhoogde stoepen van grijze betontegels met granieten band; haaientanden en parkeervakken in wit.
  Westerbinnensingel: { rijbaan: 'klinkerDonker', stoep: 'tegel' },
  // Sint Walburgstraat (plak 1, Mapillary 2020-06-17: 2044860308985023, 332557044904208, 509947700153525): het oost-weststuk naar het kruispunt ligt vol grijze graniet-keien (BGT: rijklinker), het noord-zuidstuk is asfalt; stoepen zoals de BGT (links roodbruine klinker, rechts lichte tegels), granietband en goot.
  'Sint Walburgstraat': { rijklinker: 'kinderkopjesGrijs' },
  // Spilsluizen (plak 1, Mapillary 491892362088051 en 258374496032801, 2020-06-08): asfalt met rood asfalt fietspad (BGT), verhoogde stoep van lichtgrijze betontegels met granieten band; geen geel-bruine klinker.
  Spilsluizen: { stoep: 'tegelGrijs' },
  // Zwanestraat (plak 1, Mapillary 2020-05-09, docs/straatdek.md): warm oranje-bruine klinkers in strekverband, één niveau.
  Zwanestraat: { rijbaan: 'klinkerWarm', stoep: 'klinkerWarm', vlak: true },
  // Vismarkt: kinderkopjes op het plein (Mapillary 2024), in boogverband (bestrating=1), klinkerrijbaan.
  // Rijbaan/straatdeel: oranje-bruine klinkers in strekverband met dunne blauwgrijze lijnen, geen donkere keper
  // (Mapillary 2940716339547497, 2020-05-23); kinderkopjes alleen aan de marktzijde.
  Vismarkt: { rijbaan: 'klinkerOranje', stoep: 'kinderkopjesWaaier', vlak: true },
  // A-Kerkhof (rond de Der Aa-kerk) en Munnekeholm: rustig geel-bruin baksteen ook op de rijbaan, geen bruinrode
  // rijklinker (gebruiker 2026-10-10: "ineens rode klinkers"); het A-Kerkhof ligt op één niveau.
  // Straatbeeld/ter plaatse: het A-Kerkhof ligt vol gebakken klinkers in keperverband (OSM zegt ten onrechte paving_stones);
  // de rijbaan wordt daarom geel-bruine keper (HANDMATIGE OVERRIDE, niet uit data). Rond de Der Aa-kerk zelf ligt natuursteen
  // (hardsteen): dat is een klein vlak zonder eigen BGT-klasse en blijft baksteen.
  Akerkhof: { rijbaan: 'keperGeel', stoep: 'baksteen', vlak: true },
  // Munnekeholm (plak 1, Mapillary 2018-09-04 en na de herinrichting 2021-04, 523659125477200 e.a.): gele/oranje gebakken klinkers van gevel tot gevel op één niveau (rijbaan in keper, stoepzones in strekverband met blauwgrijze steenrij en grijze band); in 2018 nog asfalt.
  Munnekeholm: { rijbaan: 'keperGeel', stoep: 'klinkerWarm', vlak: true },
  // Keienstraten in de binnenstad: rijbaan van kinderkopjes/keien (stoep blijft gebakken klinker, met banden en goot).
  // Bron per straat: OSM surface=sett/cobblestone op de rijbaan én BGT-rijbaan met fysiek voorkomen 'sierbestrating'
  // (Martinikerkhof 1471 m², Hoge der A 1287 m², Turftorenstraat 694 m², Broerstraat 644 m²). A-Kerkhof: OSM
  // paving_stones en BGT gebakken klinkers → geen keien, houdt baksteen (zie hieronder).
  // Plak 1 (Mapillary 2018-09-04, 3566959400072825 e.a.): grijsbruine kinderkopjes, langs de gevels roodbruine gebakken klinkers (roder dan de geel-bruine baksteen).
  Martinikerkhof: { rijbaan: 'kinderkopjes', stoep: 'klinkerWarm' },
  // Hardewikerstraat (plak 1, Mapillary 2018-09-04, 240224777858974 e.a.): rijbaan van bruine kinderkopjes met een smalle strook roodbruine klinkers, verhoogde stoep van donkergrijze tegels met hoge granietband en goot (oostelijk, bij de hoek Oude Ebbingestraat, ligt klinker gevel tot gevel: niet apart vastgelegd).
  Hardewikerstraat: { rijbaan: 'keienBruin', stoep: 'tegel' },
  // Tweede Drift Spilsluizen (plak 1: tweede-drift-spilsluizen-1; Mapillary 2018-09-04 815461329079665, 291295705936225): smalle straat met grijsbruine kinderkopjes, een strook roodbruine klinkers langs de stoep en een smalle stoep van donkergrijze betontegels met band; zelfde dek als de aansluitende Hardewikerstraat.
  'Tweede Drift Spilsluizen': { rijbaan: 'keienBruin', stoep: 'tegel' },
  // Marktstraat (plak 1, Mapillary 2020-03-19, o.a. 537164057278186, 3028268237404324, 4082290391854915): asfaltrijbaan met
  // geparkeerde auto's langs de oneven kant, smalle verhoogde stoepen van grijze tegels met granietband en goot.
  // Nieuwe Ebbingestraat (491560672179310, 751253505561582): asfalt met brede stoepen van roodoranje klinkers in keperverband.
  Marktstraat: { rijbaan: 'asfalt', stoep: 'tegel' },
  'Nieuwe Ebbingestraat': { rijbaan: 'asfalt', stoep: 'klinkerWarm' },
  // Pelsterstraat (plak 1, Commons CWKramer 2010-10-15 'Pelsterstraat 2' en '4' + BGT): asfalt met rood fietsstrook (BGT), stoep van warm oranje-bruine klinkers met grijze band. Zuidwaarts (Mapillary ontbreekt) geschat.
  Pelsterstraat: { stoep: 'klinkerWarm' },
  // Kleine Pelsterstraat (plak 1, Mapillary 2020-06, o.a. 239012811328792, 294092635773597, 314856686703331): oker-bruine gebakken klinkers in strekverband van gevel tot gevel op één niveau, met een dubbele rij blauwgrijze stenen langs de gevels; aan de westkant een veld donkere kinderkopjes (niet gemodelleerd).
  'Kleine Pelsterstraat': { rijbaan: 'klinkerOker', stoep: 'klinkerOker', vlak: true },
  // Koude Gat (plak 1, Commons CWKramer 2010-10-25 'Vismarkt 6'): smal steegje, roodbruine klinkers in strekverband van gevel tot gevel op één niveau; geschat dat dit voor de hele doorgang geldt.
  'Koude Gat': { rijbaan: 'klinkerWarm', stoep: 'klinkerWarm', vlak: true },
  // Hoge der A (plak 1, Mapillary 2018-09-04 en dashcam 2020-05-25): rijbaan en parkeerstrook grijze graniet-
  // keien (getint, kinderkopjesGrijs); de brede kadestrook met bomen (BGT-trottoir 'sierbestrating') ook keien, op één niveau met de rijbaan;
  // langs de gevels een smalle verhoogde stoep van geel-bruine gebakken klinkers (BGT 'gebakken klinkers').
  'Hoge der A': { rijbaan: 'kinderkopjesGrijs', stoepSier: 'kinderkopjesGrijs' },
  // Turfstraat (plak 1, Mapillary 2018-09-04: 457074388722556, 802040270694296; 2020-06-11: 866316753922360, 211131187282535): rijbaan en
  // parkeerstrook blauwgrijze keien (kinderkopjes), smalle verhoogde stoepen van roodbruine klinkers in strekverband met een rij blauwgrijze stenen en granieten band.
  Turfstraat: { rijbaan: 'kinderkopjesGrijs', parkeren: 'kinderkopjesGrijs', stoep: 'klinkerDonker' },
  // Oude Boteringestraat (plak 1, Mapillary 2018-09-04 en 2020, Commons 2013/2016): beige-bruine gebakken klinkers, de
  // rijbaan in visgraat en de stoepen in strekverband, gescheiden door een goot van grijze natuurstenen band met blauwgrijze keien.
  'Oude Boteringestraat': { rijbaan: 'keperGeel', stoep: 'winkel' },
  // Poststraat (plak 1, Mapillary 823269118294338 2020-03-20, 299776578381400 2018-09-04): zelfde bestrating als de Oude Boteringestraat
  // (beige visgraat, strekverband met blauwgrijze rij en granieten band, goot).
  Poststraat: { rijbaan: 'keperGeel', stoep: 'winkel' },
  // Gedempte Zuiderdiep (plak 1, Mapillary 2018-09-04, 2020-05..06, 2025-12-29, docs/straatdek.md): rijweg noord van asfalt,
  // de busbaan in het midden en de verhoogde stoepen van warm oranje-bruine klinkers in strekverband met grijze granieten band;
  // parkeerstrook langs de zuidwand asfalt.
  'Gedempte Zuiderdiep': { stoep: 'klinkerWarm', fietspad: 'klinkerWarm', rijklinker: 'klinkerWarm' },
  // Gelkingestraat (plak 1, Mapillary 2020-06, docs/straatdek.md): asfaltrijbaan van ~4 m (past net een bus), verhoogde
  // stoepen van licht oranje-beige klinkers in strekverband met grijze granieten band en een blauwgrijze steenrij.
  Gelkingestraat: { stoep: 'klinkerOker' },
  // Visserstraat (plak 1, Mapillary 2020-03-20 164145198975118, 829090797699179, 2020-05-29 528849154793007): oker-gele klinkers van gevel tot gevel op één niveau, rijbaan in keper, stoepzones in strekverband, smalle goot van grijze keien langs beide zijden.
  Visserstraat: { rijbaan: 'keperVisser', stoep: 'klinkerVisser', vlak: true },
  // Schoolstraat (plak 1, Mapillary 2020-05-04 285030750083871, 822397462047891, na de herinrichting 2019): oker-gele keper van gevel tot gevel op één niveau, grijze betonklinker-eilanden bij de hoek met de Sint Jansstraat (niet apart gemodelleerd).
  Schoolstraat: { rijbaan: 'keperVisser', stoep: 'klinkerVisser', vlak: true },
  // Donkersgang (plak 1, Commons 'Donkersgang 5 2014' en 'Donkersgang 3-3b' 2017): smal steegje, oker-oranje gebakken klinkers in strekverband van gevel tot gevel op één niveau, een band grijze keien in het midden.
  Donkersgang: { rijbaan: 'klinkerOker', stoep: 'klinkerOker', erf: 'klinkerOker', vlak: true },
  // Zoutstraat (plak 1: zoutstraat-1; Commons "Zoutstraat - panoramio" 2011: kinderkopjes op de rijbaan, smalle tegelstoepen langs de gevels; geen Mapillary in de straat zelf).
  Zoutstraat: { rijbaan: 'kinderkopjes' },
  Turftorenstraat: { rijbaan: 'kinderkopjes' },
  Broerstraat: { rijbaan: 'kinderkopjes' },
  // Straten langs de diepenring houden hun tegels (binnen de ring is anders alles baksteen). BGT-trottoir:
  // Turfsingel 3056 m² tegels + 723 betonstraatstenen + 1033 open verharding tegenover 112 gebakken klinkers;
  // Noorderhaven 2326 m² tegels + 1206 sierbestrating. Westerhaven (gebakken klinkers) en Gedempte Zuiderdiep
  // (gebakken klinkers, 9313 m²) blijven baksteen.
  // Turfsingel (plak 1, Mapillary 2020-04-26..06-17, 265447631932401 e.a.): stoep van grijsbruine rechthoekige betonstraatstenen
  // in halfsteensverband (geen vierkante tegels) met een grijze natuursteenband; asfalt met rood fietspad (BGT) blijft.
  Turfsingel: { stoep: 'betonsteen' },
  // Kattenhage (plak 1, Mapillary 2018-09-04: 302180451395694, 300963781498990, 1353192851731964): asfalt met rood asfalt fietsstroken, verhoogde stoep van grijsbruine betonstraatstenen met granieten band (zoals de Turfsingel).
  Kattenhage: { stoep: 'betonsteen' },
  // Singelstraat (plak 1, Mapillary 2020-06 1290118084777623, 762130067819584, 1388857524823470): smalle steeg, roodbruine klinkers in keper/strek met een middenstrook lichte keitjes, op één niveau.
  Singelstraat: { rijbaan: 'klinkerDonker', stoep: 'klinkerDonker', vlak: true },
  // Sint Jansstraat (plak 1, Mapillary 2020-05 886621631896760, 484268182781458): asfalt, stoep van grijze betonklinkers met granieten band.
  'Sint Jansstraat': { stoep: 'betonDonker' },
  // Boterdiep (plak 1, Mapillary 2020-06 3563165377120594, 807895690101576, 299385038312569): asfalt met rood fietsstrook (BGT), verhoogde stoep van grijsbruine rechthoekige betonstraatstenen met granieten band (zoals de Turfsingel).
  Boterdiep: { stoep: 'betonsteen' },
  // Praediniussingel (plak 1: praediniussingel-1; Mapillary 2022-12-29 158746189880076, 2021-12-08 2366093570193661, 2020-06-09 dashcam): asfaltrijbaan met haaks/langsparkeren in asfalt (witte vakstrepen) langs de gevels, brede grasberm met limes, verhoogde stoep van grijsbruine betonstraatstenen met donkere band.
  // Museumstraat (plak 1: museumstraat-1; Mapillary dashcam 2020-06-09 536612737513089, 1688370931366603, 315945036712228): bruinrode klinkers op de rijbaan (BGT), verhoogde stoep van rood-roze klinkers met grijze granieten band.
  Museumstraat: { stoep: 'klinkerRoodroze' },
  // Ubbo Emmiusstraat (plak 1: ubbo-emmiusstraat-1; Mapillary 2025-12-29 1689830089054385, 1453446569609675, 2020-07-19 321377372940370): oker-oranje klinkers op de stoep en het plein bij de Zuiderdiep (zoals de Gedempte Zuiderdiep), zebra's in zwart-wit stenen; rijbaan volgens de BGT.
  'Ubbo Emmiusstraat': { stoep: 'klinkerWarm' },
  // Jacobijnerstraat (plak 1: jacobijnerstraat-1; Commons 2013 LG-Groningen 161, Mapillary 2020 256383082715637, 1911346342366617): asfaltrijbaan, verhoogde stoep van oker-oranje klinkers met grijze granieten band.
  Jacobijnerstraat: { stoep: 'klinkerOker' },
  // Kwinkenplein (plak 1: kwinkenplein-1; Mapillary 2020-06-17/18 991902621579928, 2628975457400063): asfaltrijbaan (BGT) met zebra, verhoogde stoep/plein van oker-oranje klinkers met grijze granieten band en goot (zoals de Jacobijnerstraat).
  Kwinkenplein: { stoep: 'klinkerOker' },
  Praediniussingel: { stoep: 'betonsteen', parkeren: 'asfalt' },
  // 1e Drift Gedempte Zuiderdiep (plak 1, Commons 2017 56829692/56829693/56829632): één niveau van gevel tot gevel, oker-oranje klinkers (zoals de Gedempte Zuiderdiep zelf), grijze granietband.
  '1e Drift Ged. Zuiderdiep': { rijbaan: 'klinkerOker', stoep: 'klinkerOker', vlak: true },
  // Kleine Leliestraat (plak 1; Commons 'Groningen - Kleine Leliestraat 5', Hardscarf 2017-06-04): woonstraat zonder stoepband, van gevel tot gevel grijs-paarse klinkers in strekverband (donkerder en lichter door elkaar).
  'Kleine Leliestraat': { rijbaan: 'klinkerPaarsGrijs', stoep: 'klinkerPaarsGrijs', vlak: true },
  // Noorderhaven (plak 1, Mapillary 2020-03-19/20 en 2020-06-08; zoutstraat-1): asfaltrijbaan met rood fietsvak, stoep van grijze
  // betonstraatstenen (halfsteensverband, geen vierkante tegels) met granieten band, de parkeerstrook langs het water in grijze graniet-keien.
  Noorderhaven: { stoep: 'betonsteen', parkeren: 'kinderkopjesGrijs' },
  // Havenstraat (plak 1; Commons 'Havenstraat 3', Wutsje 2010-09-04, en RCE 20092229/20092304, 1980): rijbaan van donkere grijsbruine klinkers in visgraat, langs de gevels een strook grijsbruine keien, granieten band.
  // Rodeweeshuisstraat (plak 1; Mapillary 2020-04/06 828126121454663, 4399995960091539, 545495676617248): visgraat in zandbeige klinkers, stoep strekverband, granieten band; donkergrijze tegels op de parkeerstroken.
  Rodeweeshuisstraat: { rijbaan: 'keperRodeweeshuis', stoep: 'klinkerRodeweeshuis' },
  Havenstraat: { rijbaan: 'keperHavenstraat', stoep: 'kinderkopjesTaupe' },
  // Grote Markt: visgraat over het hele plein, ook de rijbaan aan de noordzijde.
  // (Foto's 1029188681155947 en 133734702124660, 2020-06-17, tonen asfalt met graniet-kantstrook langs de oost-/zuidzijde;
  // de rijbaan aan de noordzijde blijft visgraat omdat de OSM-weg daar ook visgraat is: één materiaal per weg.)
  'Grote Markt': { rijbaan: 'visgraat', stoep: 'visgraat', fietspad: 'visgraat', vlak: true },
  // Poelestraat: bruin-beige klinkers in strekverband van gevel tot gevel, lange kant dwars op de straat, grijze
  // natuursteenlijnen (Mapillary 479832816672189 en 323720205932605, 2018-09-04).
  Poelestraat: { rijbaan: 'klinkerBruin90', stoep: 'klinkerBruin90', vlak: true },
  // Het BGT-vlak van de westelijke Poelestraat (Grote Markt tot nr. 14) valt op de steeg Engelenpoortje (dichtstbijzijnde
  // OSM-as, frame noord-zuid): zelfde klinker, zonder draaiing ligt de lange kant dan al dwars op de Poelestraat.
  Engelenpoortje: { rijbaan: 'klinkerBruin', stoep: 'klinkerBruin', vlak: true },
  // Poeleplein (verbrede Poelestraat): dezelfde grijsbruine klinkers als de Poelestraat, lange kant noord-zuid (dwars op
  // de straat), van gevel tot gevel op één niveau (Mapillary 484445919471286 en 2861324880773367, 2018-09-04); bovenaanzicht
  // in het spel gecontroleerd (90 = lange kant noord-zuid).
  Poeleplein: { rijbaan: 'klinkerBruin90', stoep: 'klinkerBruin90', erf: 'klinkerBruin90', vlak: true },
  // Peperstraat: smalle steeg, donkerbruin-grijze verweerde klinkers, middenstrook van keitjes (Mapillary 298411785102145, 2018-09-04).
  Peperstraat: { rijbaan: 'klinkerDonker', stoep: 'klinkerDonker', vlak: true },
  // Guldenstraat: lichte taupe visgraat op rijbaan en stoep, één niveau, granieten stroken (Mapillary 1094027537675304, 2020-05-24).
  Guldenstraat: { rijbaan: 'keperTaupe', stoep: 'keperTaupe', vlak: true },
  // Waagstraat (plak 1, Mapillary 457768058648736, 305804674478583, 1419663728410973, 2018-09-04): roodbruine klinkers in strekverband (lange kant langs de straat) van gevel tot gevel op één niveau, lichtgrijze graniet-/natuursteenband ~0,6 m langs de terrasgrens; zelfde klinker als het Waagplein.
  Waagstraat: { rijbaan: 'klinkerRoodroze', stoep: 'klinkerRoodroze', vlak: true },
  // Guldenstraat: taupe visgraat op de rijbaan, warmer zalmbruin op de stoep, één niveau, granieten stroken (Mapillary 1094027537675304, 2020-05-24).
  Guldenstraat: { rijbaan: 'keperTaupe', stoep: 'keperZalm', vlak: true },
  // Westerkade (plak 1, Mapillary 1764915430688222 e.a., 2024-02-06): het plein voor Westerkade 1 ligt vol roodbruine klinkers in visgraat/keper met grijze granietbanden; de rijbaan van de Westerhaven is asfalt met rood fietspad (BGT).
  Westerkade: { rijbaan: 'keperWesterkade', stoep: 'keperWesterkade', stoepLangsAsfalt: 'keperWesterkade', vlak: true },
  // Het plein voor Westerkade 1 hoort in de BGT bij de Hoendiepskade (trottoir/verhard); zelfde klinkers (let op: geldt ook voor het westelijke stuk, daar niet met foto's gecontroleerd).
  Hoendiepskade: { stoep: 'keperWesterkade', vlak: true },
  // Waagplein: rood-roze klinkers met lichtgrijze natuursteenstroken, overdekt plein (Mapillary 260977005773860).
  Waagplein: { stoep: 'klinkerRoodroze', erf: 'klinkerRoodroze', vlak: true },
  // Oude Kijk in 't Jatstraat: rijbaan bruinrode klinkers in keperverband, lage granieten band, op de stoep een goot van
  // twee rijen blauwgrijze stenen; stoepen van rood-roze/bruine klinkers in strekverband (geen geel-bruin)
  // (Mapillary 328649718633957 en 2908180442759742, 2020-05-24).
  "Oude Kijk in 't Jatstraat": { rijbaan: 'rijklinker', stoep: 'klinkerRoodroze' },
  // Nieuwe Kijk in 't Jatstraat (plak 1, Mapillary 135041678569353, 325342649083745, 770333600340875, 132406612267119, 2018-09-04):
  // rijbaan bruinrode klinkers in keperverband, verhoogde stoep van grote donkere antraciet-grijze betontegels/-klinkers met granieten band.
  "Nieuwe Kijk in 't Jatstraat": { rijbaan: 'rijklinker', stoep: 'tegelAntraciet' },
  // Ossenmarkt (plak 1, Commons-panorama 2011-11-20, Wutsje, en Commons 2011-02-17 'Ossenmarkt 8'): het plein ligt vol
  // donker grijsbruine gebakken klinkers in strekverband (parkeervakken met korte witte strepen), langs de gevels een
  // hoge grijze natuursteenband met goot en een verhoogde stoep van grijze betonstraatstenen, daarachter de ijzeren hekjes.
  Ossenmarkt: { rijbaan: 'klinkerOssenmarkt', stoep: 'betonsteenDonker' },
  // Stationsstraat (plak 1, Mapillary 2018-09-04 en 2025-12-29, docs/straatdek.md): asfaltrijbaan met onderbroken middenlijn en
  // fietssuggestiestroken, verhoogde stoepen van oker-oranje gebakken klinkers (strekverband, blauwgrijze rij) met grijze granieten band.
  Stationsstraat: { stoep: 'klinkerOker' },
});

/**
 * Overrides per BGT-vlak, voor de zeldzame gevallen waarin het straatprofiel te grof is (één vlak, niet de hele straat).
 * Een vlak doet mee als zijn klasse `cls` is en de buitenring het punt `in` [x, z] (wereld-m) bevat; gaten tellen niet
 * mee (een erf om een pand heeft het pand als gat: `in` mag in dat gat liggen).
 *   mat   — materiaalsleutel (groundSurface.SURFACE_MATERIALS);
 *   layer — laag (layers.js), bv. 'PED': op pleinhoogte i.p.v. GREEN (geen 10 cm-trede naar het plein).
 * Per regel: wat er in de BGT staat, wat er echt ligt en de bron.
 */
export const GROUND_OVERRIDES = Object.freeze([
  // Stadhuis (Grote Markt 1): BGT 'erf' om het pand (vierhoek (42,6; 70)–(58,6; 110,2)–(22,3; 124,6)–(6,3; 84,2) met de
  // pandfootprint als gat, 2–5 m breed). Het straatprofiel Grote Markt kent geen `erf`, dus koos yardCentre hier 'tuin':
  // egaal groen langs alle gevels (F8 2026-12-20). Echt loopt de marktbestrating door tot aan het souterrain
  // (Commons 195990932, 2026, avondzon: roodbruine klinkers tot de gevel; Commons 120739916, 2022: marktvloer tot de
  // trappen). Gezien: verhard tot de gevel, geen groen. Geschat: verband = dat van de Grote Markt (visgraat).
  { naam: 'Stadhuis-erf', cls: 'erf', in: [32, 97], mat: 'visgraat', layer: 'PED' },
  // A-brug (Brugstraat/Hoge der A, x -462…-453, z 301…326): BGT 'rijklinker/betonstraatstenen' kreeg het goudgele
  // Brugstraat-keperverband. Echt ligt voor de brug een kruisingsvlak van roze-grijze graniet-achtige blokken in strekverband
  // (Mapillary 1598305463698145, 2020-03-20, kijkt W; 989521848531460 (2020-07-08) toont de goudgele klinkers tot ~x -445 en
  // dan de overgang). Gezien: kleur en verband op het vlak voor de brug. Geschat: het BGT-vlak loopt tot x -453, de echte
  // overgang ligt ~7 m eerder (de aansluitende BGT-trottoirvlak, x -453…-428, blijft goudgeel: één vlak, niet te knippen).
  { naam: 'A-brug-kruising', cls: 'rijklinker', in: [-458, 311], mat: 'klinkerGranietRoze' },
]);

/** Override (GROUND_OVERRIDES) voor een grondvlak met klasse `cls` en buitenring `ring`, of null. */
export function groundOverrideFor(cls, ring) {
  for (const o of GROUND_OVERRIDES) if (o.cls === cls && ringContains(ring, o.in)) return o;
  return null;
}

function ringContains(ring, [x, z]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Profiel voor een straatnaam, of null. */
export function profileFor(name) {
  return (name && Object.prototype.hasOwnProperty.call(STREET_PROFILES, name) && STREET_PROFILES[name]) || null;
}

/** Straat zonder belijning (kantstreep, eenrichtingspijlen): keperrijbaan of voetgangersachtig profiel (`vlak` met eigen rijbaanmateriaal, niet asfalt). */
export function noMarkings(name) {
  const p = profileFor(name);
  if (!p || !p.rijbaan) return false;
  return /^keper/.test(p.rijbaan) || (p.vlak === true && p.rijbaan !== 'asfalt');
}
