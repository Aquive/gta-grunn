// Handmatige lijst voor het tabblad Verbeteringen in het Verken-menu (toets V).
// Gebakken panden (public/models/placements.json) en changelog-regels met een spawn komen er vanzelf bij; hier staan de
// grote systemen. REGEL voor agents: wie een zichtbare verbetering oplevert, zet hier in dezelfde commit een item bij
// (bovenaan), met datum, een korte spelerszin (geen bestandsnamen) en een loopspawn en/of standpunt.
//
// Velden: id (uniek), title, date 'YYYY-MM-DD', text (1-2 zinnen), walk [x, z, h] en/of view {pos, look, fov}
// (h boven de grond, zoals ?campos=).

export const VERBETERINGEN = [
  {
    id: 'reclamevliegtuig', title: 'Reclamevliegtuig met sleepbanner', date: '2026-12-19',
    text: 'Af en toe, op een droge dag tussen 8 en 20 uur, vliegt er een klein reclamevliegtuigje over de stad langs de Martinitoren, het Forum en het Noorderplantsoen. Achter hem golft een banner met een grappige tekst die jou rechtstreeks aanspreekt, afhankelijk van wat je doet: lopen, rijden, fietsen of varen. Je hoort de propeller zacht voorbijkomen. Met de parameter vliegtuig=1 komt hij meteen, met vliegtuig=0 blijft hij weg.',
    walk: [47, 113.5, 0.14],
  },
  {
    id: 'vismarktmarkt', title: 'Warenmarkt op de Vismarkt', date: '2026-12-19',
    text: 'Op dinsdag, vrijdag en zaterdag van 9 tot 17 uur staat de warenmarkt weer op de Vismarkt: lange rijen witte en gestreepte kramen rug aan rug met busjes ertussen, verkoopwagens voor vis en kaas, en kramen met groente en fruit, kaas, bloemen, brood en koek, noten en snoep, stoffen en huishoudwaren, elk met een eigen bord en prijsbordjes. Achter elke kraam staat een koopman, ervoor klanten en door de paden wandelt het publiek. Vroeg in de ochtend en na sluiting liggen er nog geen waren uit; buiten marktijd staan er alleen stapels kraamframes.',
    walk: [-88, 232.5, -2.1], market: true,
  },
  {
    id: 'laag1', title: 'Proef: mooiere gewone panden in de Oude Boteringestraat en langs de Paterswoldseweg', date: '2026-12-19',
    text: 'Een eerste snelle verbeterlaag voor panden die nog niet zijn nagebouwd: kroonlijsten, kozijnen met diepte, dorpels en een stenen plint, smallere raamassen zoals bij echte herenhuizen, vaker wit of grijs geschilderde gevels en jaren-30-rijtjes in één kleur per blok. Alleen te zien met de parameter laag1=test (de twee proefstraten) of laag1=1 (hele stad).',
    walk: [-127, 14, -0.55],
  },
  {
    id: 'ansichtkaart', title: 'Ansichtkaart maken met kader', date: '2026-12-19',
    text: 'Met de toets I of de knop Ansichtkaart rechtsboven staat de wereld stil en ligt er een kader over het beeld met precies de kaart: rand, Groeten uit Groningen met de plaatsnaam, postzegel en stempel. Sleep om te kijken, scroll of knijp om te zoomen, WASD of pijltjes verschuiven fijn. Enter maakt de kaart op volle resolutie, daarna bewaar je hem in de galerij van Verken of download je de PNG; Esc stopt.',
    walk: [-8, 60, 0],
  },
  {
    id: 'hoofdstation', title: 'Hoofdstation nagebouwd', date: '2026-12-19',
    text: 'Het Hoofdstation uit 1896 staat er nu zoals het echt is: rode baksteen met witte speklagen, het middenpaviljoen met het grote roosvenster, de klokgevel met windvaan en de luifel met Groningen erop, de arcades met balustrade, de hoektorens en eindpaviljoens onder leien mansardedaken met dakkapellen, en het koepeltje aan de westkant.',
    walk: [-162, 890, 3.14], view: { pos: [-162, 1.7, 880], look: [-162, 9, 930], fov: 55 },
  },
  {
    id: 'groninger-museum', title: 'Groninger Museum nagebouwd', date: '2026-12-19',
    text: 'Het Groninger Museum is opnieuw opgebouwd naar foto\'s: de zilveren trommel van Starck met de rij witte vazen en het kleurige windvaanbeeld, de getaluden bakstenen onderbouw met trappen, de goudgele toren met blauwe pinakels, mintgroene en lila paviljoens met ramen en het kleurige mozaïekpaviljoen onder de scheve platen van Coop Himmelb(l)au.',
    walk: [-100, 905, 0.63], view: { pos: [-110, 1.7, 900], look: [-20, 9, 795], fov: 55 },
  },
  {
    id: 'heemskerckflat', title: 'Van Heemskerckflat staat er weer', date: '2026-12-19',
    text: 'De woonflat uit 1966 op de hoek van het Hoendiep en de Van Heemskerckstraat (nummer 1) ontbrak; hij staat er nu met zijn volle 30 meter, net als een handvol andere panden die in de verbouwing waren, zoals het Canterhuis.',
    walk: [-982, 600, 4.71],
  },
  {
    id: 'levend', title: 'Levende stad: bellen, praten en terugzwaaien', date: '2026-12-18',
    text: 'Voetgangers blijven nu staan om te bellen of een praatje te maken, vooral in de Herestraat en op de Grote Markt, rond lunchtijd en op marktdagen; in het donker en bij regen is het rustiger. Blijf je als wandelaar even staan, dan groet een voorbijganger je met Moi! terug. Met de parameter levend=0 staat het uit.',
    walk: [-8, 60, 0],
  },
  {
    id: 'minigames', title: 'Minigames: friet inpakken en koffie zetten', date: '2026-12-18',
    text: 'Loop naar een snackbar en druk E: je krijgt een bon met snack (kroket, eierbal, frikandel), friet en saus, onthoudt hem en pakt hem in; ook een stamgast die één ding wijzigt. In een café zet je met E koffie: kies de maling en stop bij 36 gram.',
    walk: [-8.3, 70.8, 0.65],
  },
  {
    id: 'kerstmarkt', title: 'Winterstad: kerstmarkt, reuzenrad en ijsbaan op de Grote Markt', date: '2026-12-18',
    text: 'Van 27 november tot en met 3 januari staat er een kerstmarkt op de Grote Markt: houten kramen en tenten met glühwein, oliebollen en Groninger koek, een draaiend reuzenrad, een lichttunnel met de Groninger skyline, dennen vol lichtjes en een ijsbaan. De gewone marktkramen wijken. Met de parameter kerstmarkt=1 staat hij altijd, met kerstmarkt=0 uit.',
    walk: [121, 78, 0],
  },
  {
    id: 'daken', title: 'Daken en metselwerk met meer reliëf', date: '2026-12-18',
    text: 'Natuursteen op de nagebouwde panden (zoals het Goudkantoor) heeft nu steenlagen, verwering en vuil aan de voet; platte daken hebben vlekken in plaats van één effen kleur en dakvlakken die bijna gelijk lopen vangen het licht zachter, terwijl de nok scherp blijft.',
    walk: [-22.5, 84.1, 0], view: { pos: [-22.5, 1.7, 84.1], look: [-16.8, 6, 96.9], fov: 60 },
  },
  {
    id: 'bezorgers', title: 'Bezorgbusjes en fietskoeriers', date: '2026-12-18',
    text: 'Tussen het verkeer rijden bezorgbusjes in bedrijfskleuren en fietskoeriers met een grote tas; ze stoppen even aan de stoeprand bij een winkel.',
    walk: [70, 80, 0.65],
  },
  {
    id: 'bewegen', title: 'Springen, tokkelbaan, gamepad en AZERTY', date: '2026-12-18',
    text: 'Spring met Spatie (ook op het longboard). In de speeltuin van het Noorderplantsoen staat een tokkelbaan: klim via de ladder met E en zoef naar de overkant. Gamepad werkt nu ook te voet, touch heeft een betere stick met rennen, en bij een AZERTY-toetsenbord zie je ZQSD in de hulp (H).',
    walk: [-616.3, -645, 1.2],
  },
  {
    id: 'navigatie', title: 'Gouden route, wandelroutes en deel-link', date: '2026-12-18',
    text: 'In het Verken-menu (V) kies je Route (of Ctrl+Enter) en een gouden lijn leidt je te voet naar de plek, met afstand en "Linksaf over 27 m" onderin en op de kaart; X stopt. Tabblad Wandelroutes loopt langs meerdere plekken. L kopieert een link naar je plek (ook te voet, met tijd); je laatste plek wordt onthouden. Eerste keer: korte looptips.',
    walk: [70, 70, 0.65],
  },
  {
    id: 'ov', title: 'Meerijden met de bus en reizigers op het perron', date: '2026-12-18',
    text: 'Loop naar een stilstaande stadsbus bij een halte en druk E om in te stappen: je zit rechts voorin, kijkt rond met A en D en krijgt de halteomroep met de echte haltenamen. Bij een halte stap je met E weer uit; \'s nachts rijdt de nachtbus. Bij het Hoofdstation stappen reizigers uit en in.',
    walk: [210.9, 695.9, 0],
  },
  {
    id: 'fietsen', title: 'Zelf fietsen', date: '2026-12-18',
    text: 'Pak een fiets uit het rek (E), trap met W, stuur met A en D, bel met X, stap af met E. Rij je te hard ergens tegenaan, dan val je.',
    walk: [-296.5, 303.6, 3.1],
  },
  {
    id: 'geluid', title: 'Voetstappen, verkeer en water te horen', date: '2026-12-18',
    text: 'Je voetstappen klinken anders op tegels, klinkers, asfalt, gras en paadjes; passerende voetgangers, auto’s, bussen en fietsen zijn hoorbaar, bij de grachten klinkt water en bij regen ruist de stad. In het menu (Esc) staan volumeknoppen voor Effecten en Omgeving; M dempt alles.',
    walk: [70, 80, 0.65],
  },
  {
    id: 'boten', title: 'Boten op de grachten', date: '2026-12-18',
    text: 'Rondvaartboten varen de Diepenring rond en wachten voor open bruggen, roeiers trainen op breed water en bij het Hoofdstation neem je zelf het elektrische bootje (E) en leg je aan bij een steiger.',
    walk: [-177.8, 836.8, 3.2], view: { pos: [-190, 5, 818], look: [-168, 0.5, 834], fov: 60 },
  },
  {
    id: 'wind', title: 'Wind, wapperende doeken en avondlicht', date: '2026-12-18',
    text: 'Een stadswind uit het zuidwesten (harder bij buien, J) laat marktluifels, zonneschermen, parasols en de vlaggetjes en lampions van het festival wapperen; vlaggen en spandoeken volgen de windkracht. Roeken cirkelen om de Martinitoren en de lage zon is een tikje warmer.',
    walk: [70, 80, 0.65],
  },
  {
    id: 'regen', title: 'Regen en natte stad', date: '2026-12-18',
    text: 'Buien en regendagen volgens de speldatum (J wisselt droog, buien, regen): glimmende straten met koplampstrepen en plassen, druppels op de ruiten, opspattend water achter auto’s, druppels van luifels en paraplu’s.',
    walk: [70, 70, 0.65],
  },
  {
    id: 'dieren', title: 'Duiven, eenden, vlinders en carillon', date: '2026-12-18',
    text: 'Duiven op de Grote Markt die opvliegen als je dichtbij komt, eendengezinnen in de Diepenring, vlinders in het Noorderplantsoen en het carillon van de Martinitoren op het kwartier.',
    walk: [76, 95, 0], view: { pos: [76, 1.3, 95], look: [72, 0.3, 91], fov: 55 },
  },
  {
    id: 'winkelbinnen', title: 'Winkelinterieurs per soort zaak', date: '2026-12-18',
    text: 'Achter de etalages een interieur dat past bij de zaak (kleding, supermarkt, boeken, horeca, bank of leeg), ook in de nagebouwde panden.',
    walk: [20, 150, 0],
  },
  {
    id: 'plantsoen', title: 'Noorderplantsoen', date: '2026-12-18',
    text: 'Het park in het speelgebied: glooiend, met vijver, ruim 450 bomen, beplanting, het Paviljoen en de Muziekkoepel.',
    walk: [-735, -552, 2.4], view: { pos: [-741, 2, -549], look: [-726, 3.2, -569], fov: 60 },
  },
  {
    id: 'straatdek', title: 'Straatdek per straat', date: '2026-12-18',
    text: "Bestrating per straat nagemaakt uit foto's: zes klinkerkleuren, stoepen langs het asfalt en woonerven op 15 plekken.",
    walk: [-122, 236, 3.9],
  },
  {
    id: 'forum', title: 'Forum Groningen gebakken', date: '2026-12-18',
    text: 'Het Forum als eigen 3D-model, met de overhellende rand, doorlopende glasbanden en natuursteenplaten.',
    walk: [215, 52, 1.4], view: { pos: [150, 1.6, 88], look: [230, 22, 62], fov: 50 },
  },
  {
    id: 'iconen', title: 'Iconen gebakken', date: '2026-12-18',
    text: 'De herkenbaarste gebouwen nagebouwd als eigen 3D-model: Martinitoren, Der Aa-kerk, Stadhuis, Korenbeurs, Goudkantoor en de Grote Markt-wanden.',
    walk: [70, 70, 0.65], view: { pos: [36.65, 30.62, 52.79], look: [120.56, 42.1, -0.38], fov: 59 },
  },
  {
    id: 'water', title: 'Grachtwater met spiegeling', date: '2026-12-17',
    text: 'Grachtwater met golven, donkere oeverrand, lichtstrepen en echte spiegeling van de gevels in de grachten.',
    walk: [-524.5, 147.8, -0.39],
  },
  {
    id: 'bestrating', title: 'Bestrating met reliëf', date: '2026-12-17',
    text: 'Kinderkopjes en klinkers met diepte, gras in de voegen op rustige plekken en water in de voegen bij regen.',
    walk: [-122, 236, 3.9],
  },
  {
    id: 'lucht', title: 'Fysische lucht en maan', date: '2026-12-17',
    text: 'Een echte lucht met wolken, sterren en een maan met de echte fase; het licht in de stad volgt de lucht.',
    walk: [47, 113.5, 0.14],
  },
  {
    id: 'terras', title: 'Terrassen en luifels', date: '2026-12-17',
    text: 'Drie stijlen terrasmeubilair met parasols en plantenbakken, en smeedijzeren luifels met vakwerk.',
    walk: [240, 117, 1.54],
  },
  {
    id: 'ramen', title: 'Ramen met diepte', date: '2026-12-17',
    text: 'Ramen met diepte, kamers en etalages achter het glas en gevelmaterialen met reliëf.',
    walk: [20, 150, 0],
  },
  {
    id: 'gevel3d', title: '3D-gevels', date: '2026-12-17',
    text: 'Lijsten, kozijnen met roedes, topgevels en sierwerk op de nagemaakte panden in de winkelstraten.',
    walk: [20, 150, 0],
  },
  {
    id: 'straatref', title: 'Straatreferentie per pand', date: '2026-12-17',
    text: "Gevels van de Grote Markt, Herestraat, Oosterstraat, Poelestraat, Peperstraat, Brugstraat en Guldenstraat per pand nagemaakt uit foto's.",
    walk: [240, 117, 1.54],
  },
  {
    id: 'brugopen', title: 'Beweegbare bruggen gaan open', date: '2026-12-17',
    text: 'Bruggen gaan volgens een schema open, met slagbomen, rood-rood en wachtend verkeer.',
    walk: [-524.5, 147.8, -0.39],
  },
  {
    id: 'viaducten', title: 'Spoorviaducten', date: '2026-12-17',
    text: 'Emmaviaduct, Hereweg en Paterswoldseweg kruisen het spoor ongelijkvloers, over viaducten met pijlers en keermuren.',
    walk: [-320, 880, -2.3],
  },
  {
    id: 'treinen', title: 'Treinen bij het hoofdstation', date: '2026-10-12',
    text: 'Treinen rijden op de echte dienstregeling op spoor 1-7, met NS- en Arriva-materieel.',
    walk: [-183, 922, 2.99],
  },
];
