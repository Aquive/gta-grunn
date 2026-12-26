# Gebakken panden (leuven.site-proces)

> **Opschriften (besluit gebruiker 2026-12-19):** echte winkel-, horeca- en bedrijfsnamen zoals op de foto, natuurgetrouw: huiskleuren, lettertype, vorm van bord en pui, en het logo nagebouwd als eenvoudige vorm (geen gedownloade logo-afbeeldingen). Niet-commercieel project. Bouwstenen: `scripts/bake/merk.mjs` (`merkBord`, `merkUithang`, `merkVerticaal`, `letters`, `measure`, logovormen als `ster`, `schijf`, `swoosh`, `batwing`, `bloem`, `zwaan`, `schild`/`abnSchild`, en de haakse Heineken-schijf `schijfUithang`), met kleur en lettertype uit `src/lib/brandStyles.js` zodat gebakken en generatorborden van één keten gelijk zijn.

### Echte namen, ronde 2 (2026-12-19): controle en verouderde namen

Regel: de naam op de recentste foto (Mapillary uit `.cache`, Commons; geen Street View). Is die foto ouder dan de
huidige OSM-vermelding en noemt OSM iets anders, dan wint OSM (`.cache/osm`, okt. 2026; datum = laatste bewerking).
Zonder foto van de nieuwe zaak: bordvorm van de oude foto, kleur/letter uit `brandStyles` (keten) of `resolveStyle`
(zelfstandig), gemarkeerd als geschat.

| Pand (doc) | Naam | Foto | OSM | Besluit |
|---|---|---|---|---|
| herestraat-2 | Actief Werkt! | Mapillary 765497077494446 (2020-06-09): gezien, navy fries, ACTIEF vet + WERKT! dun, wit | Herestraat 90 (2025) | gehouden, huisstijl naar de foto |
| poelestraat-1 | StadsGarderobe | Mapillary 683767382323876 (2018-09-04): gezien, 'Stads' wit + 'Garderobe' oranje, vet | Poelestraat 8 (2020) | gehouden, huisstijl naar de foto |
| poelestraat-3 | Bar Players | Mapillary 479832816672189 (2018-09-04): op nr. 22 stond toen VAPIANO (rood) | Bar Players, Poelestraat 22 (2024-11); Vapiano niet meer in OSM | OSM wint (foto verouderd); huisstijl geschat |
| guldenstraat-1 | Lovisa / Specsavers (g1, g5), Weekday (g9), Ecco (g3), Cappuvino (g2), ICI PARIS XL (g8) | Mapillary 2020, Commons 63308329 (2017): Ecco, Weekday, Cappuvino, ICI PARIS XL gezien; SIX (2020) op g1 | OSM okt. 2026: Lovisa (g1), Specsavers (g5), Sissy-Boy (g2) | OSM wint op g1/g5 (stijl geschat uit brandStyles); g2 foto-naam gehouden, g7 zonder naam |
| herestraat-11 | GrandOptical (h11) | geen bruikbare foto (Mapillary kijkt weg, Commons ≤ 2014) | Herestraat 9 (2026-08) | gehouden, stijl uit brandStyles (geschat) |
| herestraat-9 | New Cvltr (h33) | geen foto in cache | Herestraat 33 (2025-03) | gehouden, geschat |
| herestraat-12 | Pandora (3), Richie Sneakers, La Bamba 2.0 (6) | geen foto (Commons 2012 toont nog Vodafone/Repko) | 2022–2024 | gehouden, geschat |
| poelestraat-5 | De Pizzabakkers (48), We Love Hair (50) | geen foto in cache (Commons ≤ 2011) | 2024–2026 | gehouden, geschat |
| oude-kijk-in-t-jatstraat-3 | Bij Britta → **Bij Roel** | Mapillary 2889005958014215 (2021-04-20): nog Bij Britta (rood bord) | Bij Roel, nr. 27 (2026-05) | Bij Roel; bordvorm van de foto, kleur/letter `resolveStyle('Bij Roel','cafe')` (zwart/goud, schreef): geschat |
| oude-kijk-in-t-jatstraat-1 | Rå → **Cosman** | Mapillary 534466427937897 (2020): Rå | Cosman Kitchen, nr. 59 (2026-05) | COSMAN in het naamvak van de foto; letter geschat |
| herestraat-11 | free record shop.nl (h12, 2014) → **Odido** | geen recentere foto | Odido (2026-08) | Odido-bord uit brandStyles (paars, ronde kleine letters): geschat |
| herestraat-6 | SUPERSTAR (h54, 2010) → **GUESS** | geen recentere foto | Guess (2024-02) | zwart bord, witte schreefkapitalen (brandStyles): geschat |
| vismarkt-33-41 | NEW YORKER + SCAPINO (35, 2012) → **NEW YORKER** ×2 | 2020/2024 onleesbaar | alleen New Yorker op 35 (2025-11) | Scapino weg; tweede NEW YORKER (zwart bord) in de oosthelft: geschat |
| vismarkt-52-56 | wagamama (54) → **YASUMI** | Mapillary 1187443601728193 (2020-04-25): rode vette schreefkapitalen YASUMI | Yasumi Sushi & Grill (2025-10) | YASUMI naar de foto (plek en breedte van het oude opschrift) |
| vismarkt-21-31 | ONLY (29) → **blue-tomato** | Mapillary 1636161533894216 (2024-07-07): witte kleine letters + blauwe tomaat | Blue Tomato (2026-05) | naar de foto (2020 was het nog ONLY) |

Huisstijl op de teruggedraaide panden (ronde 2, alles naar de foto's in de pand-docs): Heineken vet met rode ster
(drie-gezusters, Groote Griet met groen fries, Café Hoppe rood slab), Heineken-schijf haaks bij Fujiyama (smalle
rode letters), ABN AMRO-schild + donkergroen woordmerk (dak) en witte letters (pui), Hooghoudt groen met witte rand,
koperen regel en schild met kantelenkroon, Vic schreef, Scotch & Soda schreef, Telfort rond, FEBO rode lichtbakken met
witte letters, Saigon schrijfletter, Cappuvino gouden schijf, backWERK ('back' rond + 'WERK' vet + zwart uithangbord),
WAAR vet, Flying Tiger vet cursief, Basic-Fit vet, Hock Sieng smal, Stadjer schreef, iRepair rood vet + haaks bord
iRepair/CALLSHOP, Cantina Mexicana rode schrijfletters, DE BEURS vet blauw, RESTAURANT (Grote Markt 42) vet schreef,
steps cursief. Niet gewijzigd: Dommelsch (gotische letter; geen blackletter-font, Playfair blijft), YAYA (klopt al),
gm-kiosken (alleen ATM).

Herkenbare panden bouwen we niet met de generator, maar met de hand als script dat een GLB maakt. Het proces komt van
[leuven.site](https://github.com/bart6114/leuven.site) (MIT, Copyright (c) 2026 Living Boston contributors):

- per pand één bake-script dat het pand bouwt uit kleine primitieven in meters (doos, staaf, venster, lijst, letters);
- het script schrijft een GLB met een handvol materiaalgroepen;
- het pand wordt geplaatst op de echte gevellijn;
- daarna vergelijk je het in rondes met foto's.

Wij doen hetzelfde in JS, zonder Blender. De kit is puur en getest.

Pilot: **De Drie Gezusters, Grote Markt 36–39** (`docs/panden/drie-gezusters.md`).
Oostwand: **Mutua Fides, blok 2020 en Merckt** (`docs/panden/gm-oostwand.md`, `scripts/bake/gm-oostwand.mjs`).
Wederopbouwwand: **ABN AMRO en bakstenen pand met rond balkon** (`docs/panden/gm-zuid.md`, `scripts/bake/gm-zuid.mjs`).
Blok met Smoke/Fujiyama (Grote Markt, wederopbouwwand): `docs/panden/gm-smoke.md`, `scripts/bake/gm-smoke.mjs` (vier gevels, ~12k driehoeken, 801 kB).
Daarna: **Grote Markt 35 (Grand Theatre) en 34a (hoek)** (`docs/panden/gm-west.md`, `scripts/bake/gm-west.mjs`).
Ook: **Stadhuis** (`docs/panden/stadhuis.md`, `scripts/bake/stadhuis.mjs`; landmark-footprint, eigen botsvlak voor bordes en trappen) en **Goudkantoor** (`docs/panden/goudkantoor.md`, `scripts/bake/goudkantoor.mjs`; vier gevels). **Martinitoren + Martinikerk** (`docs/panden/martinitoren.md`, `scripts/bake/martinitoren.mjs`; één knoop op twee landmark-footprints, hoogtes uit AHN4). **Der Aa-kerk** (`docs/panden/aakerk.md`, `scripts/bake/aakerk.mjs`; landmark-footprint, plan-assenstelsel langs de kerkas, spits met open lantaarns, 31k driehoeken). **Academiegebouw RUG** (`docs/panden/academiegebouw.md`, `scripts/bake/academiegebouw.mjs`; vervangt landmark 4755 én de dubbele BAG-schil van Broerstraat 5, voorbouw + achterbouw als twee knopen, toren tot ~61 m uit AHN4, 40k driehoeken). **Oosterstraat 57, 59, 61, 65, 56 en 58-110** (`docs/panden/oosterstraat-1.md`, `scripts/bake/oosterstraat-1.mjs`; acht gevelknopen in één GLB, 26,9k driehoeken / 372 kB waarvan 11,6k neon-letters, geen extra draw calls; hoogtes van 57 gemeten op Mapillary met een gefitte pose).

Ook: **Groninger Forum** (`docs/panden/forum.md`, `scripts/bake/forum.mjs`; volume = 3D BAG LoD2.2 (`forum-3dbag.json`) plus overhellende noordoostrand (`forum-vorm.mjs`), glasbanden als één figuur per zijde over de knikken heen, natuursteenplaten (`steenplaat`), twee landmark-footprints, eigen botsvlak dat de OSM-footprint vervangt (`botsingVervangt`), ~5k driehoeken).

Ook: **Paviljoen en Muziekkoepel, Noorderplantsoen** (`docs/panden/noorderplantsoen.md`, `scripts/bake/noorderplantsoen.mjs`; vrijstaand, het model volgt de footprint (plattegrond → modelstelsel), koepel zonder BAG met eigen botsvlak; `breedte` = volle modelbreedte).

Ook: **Haddingestraat plak 1: nr. 38, 40-42 (919534), 44 (Café d'Olle Grieze), 41, 45** (`docs/panden/haddingestraat-1.md`, `scripts/bake/haddingestraat-1.mjs`; vijf gevelknopen, ~7,4k driehoeken, 129 kB; nr. 32 niet gebakken: geen bruikbare foto; straatdek `betonDonker`).
Ook: **Waagstraat plak 1: het Waagstraatcomplex (1996), vijf traveeën 913454, 934603, 955915, 948870, 941666 (Waagstraat 8)** (`docs/panden/waagstraat-1.md`, `scripts/bake/waagstraat-1.mjs`; vijf gevelknoppen, ~5,6k driehoeken, ~95 kB; generator-erkers vervallen voor gebakken panden; straatdek `Waagstraat` in `streetProfiles.js`).
Ook: **Spilsluizen plak 1: nr. 1, 3, Oude Ebbingestraat 86 (Art Deco-hoek met ZAAL leer-suede) en Spilsluizen 2** (`docs/panden/spilsluizen-1.md`, `scripts/bake/spilsluizen-1.mjs`; vier gevelknopen, ~8,7k driehoeken, 136 kB; nr. 4 en 4a/4b niet gebakken: geen bruikbare foto; straatdek `tegelGrijs`).

Ook: **Nieuwstad plak 1: Rabbinaatshuis (nr. 30, noord- en westgevel) en nr. 51-53** (`docs/panden/nieuwstad-1.md`, `scripts/bake/nieuwstad-1.mjs`; drie gevelknopen, ~3,4k driehoeken, 58 kB; nr. 25, 27a/b en 3 niet gebakken: geen bruikbare foto/straatgevel).

Ook: **Folkingestraat plak 1: nr. 3, 5, 7, 9, Vismarkt 56 (oostwand) en 2-aa** (`docs/panden/folkingestraat-1.md`, `scripts/bake/folkingestraat-1.mjs`; zes gevelknopen op zes BAG-panden, spec had 5 en 7 omgekeerd; lage baksteenmuur met bakgoot, pilasterpui, ruitmozaïek; ~10k driehoeken, 171 kB; straatdek `klinkerZand`).

Ook: **Korenbeurs** (`docs/panden/korenbeurs.md`, `scripts/bake/korenbeurs.mjs`; landmark-footprint 101, portiekblok plus hal met lichtbeuk; zonder BAG-schil).

Ook: **Vismarkt 52, 54 (bank), 56 (Pronk) en De Beurs** (`docs/panden/vismarkt-52-56.md`, `scripts/bake/vismarkt-52-56.mjs`; zes gevelknopen, bank met eigen schilddak, ~30k driehoeken, 2,1 MB).

Ook: **Vismarkt 42/44, 46, 48 en 50** (`docs/panden/vismarkt-42-50.md`, `scripts/bake/vismarkt-42-50.mjs`; vier voorgevels, ~5k driehoeken, 385 kB).

Ook: **Vismarkt 34 (Van Gend & Loos), 36, 38 en 40/Haddingestraat 2** (`docs/panden/vismarkt-34-40.md`, `scripts/bake/vismarkt-34-40.mjs`; vier voorgevels op Commons-frontaalfoto's, trapgevel, spitsboogarcade, halsgevel 1723 met bordes, zijgevel 40 aan de Haddingestraat, Basarz-/Slijterij-vlaggen, ~25k driehoeken, 333 kB).

Ook: **Vismarkt 26, 28 (Hock Sieng), 30 en 32** (`docs/panden/vismarkt-26-32.md`, `scripts/bake/vismarkt-26-32.mjs`; vier voorgevels, eclectische pleistergevel 1870, boogvensters met vergulde kuiven, tuitgevel met pinakel; pleisterwerk als `schrijnwerk` zodat de natuursteen-shader er geen steenlagen op tekent; ~10,7k driehoeken, 720 kB).

Ook: **Vismarkt 12 (backWERK), 14 (WAAR), 16 (Flying Tiger), 20 (hoek Pelsterstraat, voor- en zijgevel), 22/24 en Tussen beide Markten 6** (`docs/panden/vismarkt-12-24.md`, `scripts/bake/vismarkt-12-24.mjs`; zeven gevelknopen op zes BAG-panden; BAG 'Vismarkt 12-14' (0014100010924785) is alleen de smalle gevel van 14, backWERK staat op 0014100010953142; neogotische tuitgevel met erker, mansarde met hoekkeper; ~28k driehoeken, 1,8 MB).

Ook: **Vismarkt 1 (Cappuvino, hoek Tussen beide Markten, drie gevels) en 3/5 (Het Rousenhuis)** (`docs/panden/vismarkt-1-17.md`, `scripts/bake/vismarkt-1-17.mjs`; glasgordijngevel 0,7 m vóór de BAG-lijn omdat die op de terugliggende pui ligt; Vismarkt 7 en 15–17 niet gebakken (geen bruikbare foto); ~14k driehoeken, 1,4 MB).

Ook: **Vismarkt 6 (Koude Gat, RCE 486633)** (`docs/panden/koude-gat-1.md`, `scripts/bake/koude-gat-1.mjs`; één gevel, gele lijstgevel met balkons en boogdeur, gezien op Commons 2010; Vismarkt 2, 4, 8, 10 en Herestraat 9 hebben geen foto en zijn niet gebakken). Straatdek Koude Gat: klinkerWarm op één niveau.

Ook: **Vismarkt 21 (Nelson, glazen vliesgevel), 27 (Bershka, wit plaatblok), 29 (ONLY, baksteen met erkers en boogloggia) en 31 (Guts & Gusto, wit pleister)** (`docs/panden/vismarkt-21-31.md`, `scripts/bake/vismarkt-21-31.mjs`; gevel 21 op de rechte rooilijn omdat de BAG-voorgevel schuin terugloopt; de 'getrapte topgevel' uit de spec is een spiegeling; ~7k driehoeken, 628 kB).

Ook: **Vismarkt 33, 35, 37/39 (wit plaatblok 1971), 41/Stoeldraaierstraat (voor- en zijgevel) en de panden zonder spec-adres 19 en 18** (`docs/panden/vismarkt-33-41.md`, `scripts/bake/vismarkt-33-41.mjs`; acht gevelknopen; 37 en 39 zijn één blok over twee BAG-panden; 0014100010927607 = Vismarkt 19, 0014100010919561 = Vismarkt 18 (zuidwand, hoek Pelsterstraat); standpunt 5 met de hand bepaald omdat de SfM-pose ±27 m naast lag; ~23k driehoeken, 1,6 MB).
Ook: **Poelestraat 3, 5, 7, 8, 10/10a en 14** (`docs/panden/poelestraat-1.md`, `scripts/bake/poelestraat-1.mjs`; zeven gevelknopen; BAG 3 = neorenaissancegevel van 6,2 m plus de deurstrook 3a; 0014100010927634 is Poelestraat 10 (wit, koepelluifel), niet hotel Hofmann (= 0014100010951526); 7 grotendeels geschat; ~14,6k driehoeken, 0,94 MB; straatdek plak 1 in `docs/straatdek.md`).
Ook: **Poelestraat 9, 9-1/11, 13, 15, 16/18 en 20** (`docs/panden/poelestraat-2.md`, `scripts/bake/poelestraat-2.mjs`; zeven gevelknopen; BAG 'Poelestraat 18, 22a' (0014100010948888) is één pand met twee gevels (wit pleisterblok en geel baksteenblok), de inham ertussen verdeeld over beide knopen; Mapillary-reeks 2018-09-04 met `dx=-17 dz=2`; ~12,6k driehoeken, 843 kB).
Ook: **Poelestraat 17, 19, 21, 22 en 24** (`docs/panden/poelestraat-3.md`, `scripts/bake/poelestraat-3.mjs`; vijf gevelknopen; camerapose per foto opgelost uit de gevelhoeken, maten teruggeprojecteerd; 24 is wit pleister met schilddak (niet het gele tegelpand uit de spec); BAG-gaten 17|19, 19|21 en 22|24 opgevuld; 21 en 22 grotendeels geschat; ~9,1k driehoeken, 648 kB).
Ook: **Poelestraat 26a, 39, 40, 41, 43 en 44** (`docs/panden/poelestraat-4.md`, `scripts/bake/poelestraat-4.mjs`; zeven gevelknopen, 40 met hoek- en westgevel; alle zes spec-rijen waren geschat en kloppen niet (40 is deels baksteen, 39 wit pleister, 43 drie bouwlagen, 44 een grijze halsgevel); 41 zonder eenduidige pose (projectieve hoogteschaal); terugliggende puien hooguit ~8 cm, anders dekt de BAG-schil ze af; ~14,9k driehoeken, 1,0 MB).
Ook: **Poelestraat 45, 47, 48, 49/51, 50/52 en 54** (`docs/panden/poelestraat-5.md`, `scripts/bake/poelestraat-5.mjs`; zes gevels en drie strookknopen voor BAG-gaten (`gapGevel`: gevel tussen de BAG-hoeken van de buren, want de rooktest staat hooguit 1 m buiten de gevelbreedte toe); 45 is de oosthelft van het blok 43-45; de BAG-gevel van 49/51 bevat twee gevels; 54 (rijksmonument) van een frontale foto; 48 grotendeels geschat; alleen Commons-foto's; ~13,6k driehoeken, 894 kB).
Ook: **Oude Kijk in 't Jatstraat 64, 62, 56, 54, 59 en 57** (`docs/panden/oude-kijk-in-t-jatstraat-1.md`, `scripts/bake/oude-kijk-in-t-jatstraat-1.mjs`; zes gevelknopen; de granieten boogpui van 57 loopt door over het lage buurpand 0014100010913482 (plak 2); 59/57 van een frontale Mapillary-foto geschaald, 54/56 met bijgestelde pose teruggeprojecteerd, 62/64 alleen schuin gezien en grotendeels geschat; BAG-gat 64|62 in de knoop van 64; ~6,7k driehoeken, 431 kB; straatdek plak 1 in `docs/straatdek.md`).
Ook: **Oude Ebbingestraat 84, 87 en 85** (`docs/panden/oude-ebbingestraat-1.md`, `scripts/bake/oude-ebbingestraat-1.mjs`; drie knopen, 5194 driehoeken, 81 kB; 84 uit Commons 2017 (ZAAL-hoekcomplex), 87 Nightshop en 85 uit Mapillary 949961365776804; 89, 82 en 78/80 niet gebakken: geen bruikbaar beeld; de straatref koppelde 813745722874760 ten onrechte aan 89, het toont 86).
Ook: **Oude Kijk in 't Jatstraat 913482, 53, 37, 35, 33 en 32** (`docs/panden/oude-kijk-in-t-jatstraat-2.md`, `scripts/bake/oude-kijk-in-t-jatstraat-2.mjs`; zeven knopen; 913482 zet de granieten boogpui van 57 voort (drie bogen, niet verdubbeld); 53 mat op de beelden 3,9–4,6 m tegen 5,2 m BAG; 37 = lange witte pleistergevel met acht traveeën; BAG-gat 39|37 in `ok37-strook`; 35/33/32 alleen schuin gezien; ~12k driehoeken, 817 kB).
Ook: **Oude Kijk in 't Jatstraat 29, 27, 25, 23 en 22** (`docs/panden/oude-kijk-in-t-jatstraat-3.md`, `scripts/bake/oude-kijk-in-t-jatstraat-3.mjs`; zes knopen; 29 omvat ook de noordtravee met het spitsboogpoortje; BAG-gat 24|22 (~1 m) in `ok22-strook`; dashcambeelden ontvertekend met de OpenSfM-parameters en tot 4:3 aangevuld; 25 frontaal geschaald, 27 en 29 teruggeprojecteerd, 23 grotendeels geschat; de bruine frontongevel bleek nr. 20 en is met 22 en de strook naar plak 4 verhuisd; nu ~8,3k driehoeken, 550 kB).
Ook: **Oude Kijk in 't Jatstraat 22, 20, 18, 16, 14, 12 en 19** (`docs/panden/oude-kijk-in-t-jatstraat-4.md`, `scripts/bake/oude-kijk-in-t-jatstraat-4.mjs`; twaalf knopen; BAG-indeling met posetest en RCE-huisnummers gecontroleerd: 20 = bruine frontongevel (uit plak 3 verhuisd), 18 = trapgevel met klauwstukken, 16 = mauve hoekpand met noordwand aan de Kleine Kromme Elleboog; 19 = hoekpand aan de oostkant met drie gevelknopen; 22, 14 en 12 grotendeels geschat; Commons-RCE-foto 2008 als tweede standpunt; ~17k driehoeken, 1063 kB).
Ook: **Oude Kijk in 't Jatstraat 10, 8, 6 (Hinckaertshuis), 4 (Mepschengasthuis), 5 en 3** (`docs/panden/oude-kijk-in-t-jatstraat-5.md`, `scripts/bake/oude-kijk-in-t-jatstraat-5.mjs`; laatste plak, zes knopen; BAG-indeling met huisnummers 12, 4 en 1 op foto's bevestigd; 8, 10 en 4 uit gerectificeerde Commons-foto's, 5 frontaal geschaald, 3 grotendeels geschat; kilgoot van 6 tegen de 3D BAG in op 7,0 m vanaf de zuidhoek (toppen even breed op de foto's); standpunt 1 en 2 met de solver opgelost (SfM 1,5–7 m ernaast); ~18k driehoeken, 1105 kB).
Ook: **Herestraat 111, 103, 101 (art nouveau, gemeentelijk monument), 96, 98 en 102** (`docs/panden/herestraat-1.md`, `scripts/bake/herestraat-1.mjs`; plak 1 van de Herestraat; zeven knopen met de opgang van 101 in het BAG-gat 103|101; 98/96 met een posetest bevestigd (19 vs 59 px); dashcampose met eigen fov (SfM-brandpunt fout); 111 en 101 frontaal, 103/96/98/102 geschat; ~9,0k driehoeken, 581 kB; straatdek: gele winkelklinker ook op de verhoogde stoep langs het asfalt).
Ook: **Herestraat 99, 97, 95, 90, 92 en 94** (`docs/panden/herestraat-2.md`, `scripts/bake/herestraat-2.mjs`; zeven knopen; spec-rijen waren allemaal geschat; BAG-indeling met huisnummer "99¹" (Commons 2018), OSM-winkels en posetests bevestigd; BAG-gat 99|97 (0,8 m, opgang 99-1) in `h99-strook`; dashcam-poses met vrije fov (rms 22 px, de SfM-fov 64,4° gaf 51–59 px); pui 99 gezien, de rest grotendeels geschat; ~8,0k driehoeken, 563 kB).
Ook: **Herestraat 93, 91, 89 (hoekpand Gedempte Zuiderdiep), 86, 84 en 82** (`docs/panden/herestraat-3.md`, `scripts/bake/herestraat-3.mjs`; acht knopen; het donker leigrijze eclectische hoekpand beslaat 91 én 0014100010941736 (Herestraat 89, niet in de plaklijst; Herestraat-, hoek- en Zuiderdiepgevel met torentje); BAG-indeling met frontale Commons-foto's (82, 84) en de overlay van de hoekfoto op de BAG-blokken; de uitstekende BAG-hoekstukjes (tot 0,6 m) vragen een model verder naar buiten; 82 en 84 frontaal, 89/91 op de hoekfoto, 93 en 86 geschat; ~10,3k driehoeken, 628 kB).
Ook: **Herestraat 65, 67 (met strook in het BAG-gat 67|69), 77, 70 en 72** (`docs/panden/herestraat-4.md`, `scripts/bake/herestraat-4.mjs`; zes knopen; BAG-indeling met de Commons-foto van 67, OSM-winkels, huisnummer "70" (Commons 2023) en een posetest op het Mapillary-beeld vanaf de Kleine Pelsterstraat bevestigd; 72 is één BAG-pand met drie gevels (blauwwit, smal geel art nouveau, wit met mansarde); 75 niet gebakken (geen foto); 67 gerectificeerd, 70/72 schuin gezien, 65 en 77 grotendeels geschat; ~7,0k driehoeken, 426 kB).
Ook: **Herestraat 56, 58 (Art Deco), 60 (Neo-Barok), 59, 61 en 63** (`docs/panden/herestraat-5.md`, `scripts/bake/herestraat-5.mjs`; acht knopen met strookknopen in de smalle BAG-gaten 56|58 en 58|60 (`gapStrip`: richting van de buurgevel, want de gathoeken liggen schuin); BAG-indeling met huisnummers 56/59, buren aan de fotoranden, OSM-winkels en een foto uit 2004; 59 omvat de gangdeur aan de noordkant; de Commons-foto's zijn niet perspectiefgecorrigeerd en zijn met de solver gerectificeerd; 61 en 63 grotendeels geschat; ~12,0k driehoeken, 774 kB).
Ook: **Herestraat 50, 52 (Hotel Willems, rijksmonument) en 54** (`docs/panden/herestraat-6.md`, `scripts/bake/herestraat-6.mjs`; drie knopen; BAG-indeling met OSM-winkels, de Commons-categorie Hotel Willems en de buren aan de fotoranden bevestigd; 52 van een frontale, perspectiefgecorrigeerde foto (CC0) op de BAG-breedte geschaald, pui-hoogte uit een projectieve fit op de schuine foto; 52 is ~16 m hoog tegen 12,8 m in de 3D BAG (achterhuis); asassen niet symmetrisch om het BAG-midden; 50 en 54 alleen aan de fotoranden gezien, grotendeels geschat; 46, 48 en 57 niet gebakken (geen foto); ~10,1k driehoeken, 666 kB).
Ook: **Herestraat 40a en 42** (`docs/panden/herestraat-7.md`, `scripts/bake/herestraat-7.mjs`; drie knopen met een strook in het BAG-gat 40a|42; BAG-indeling met OSM-winkels, huisnummer 38 (noordbuur van 40) en de buren aan de fotoranden bevestigd; 40a = granieten pui met zandsteenband en glazen dakkapellen (pose met de solver, hoogtes via de horizon), 42 = witte eclectische gevel uit een gecorrigeerde, bijgesneden foto (2017, standpunt met de hand), pui van 42 geschat; 941748 (in 2017 gesloopt, nieuwbouw zonder foto), 51 en 53 niet gebakken; ~3,7k driehoeken, 269 kB).
Ook: **Herestraat 39, 41, 43 en 36** (`docs/panden/herestraat-8.md`, `scripts/bake/herestraat-8.mjs`; vijf knopen met een strook in het BAG-gat 43|45; BAG-indeling met huisnummers in winkel-URL's en een posetest op de frontale foto van 39-41-43 (2019, rms 2,7 px) bevestigd; 41 = wit glaskader over twee lagen met rode pleistertop (3D BAG 4,0 m is het achterhuis), 39 en 43 baksteen met hardstenen puien; 36 (oostwand) alleen schuin gezien, grotendeels geschat; 45 en 47 niet gebakken (alleen foto's uit 1980); ~5,3k driehoeken, 419 kB).
Ook: **Herestraat 37, 35, 33, 26, 32 en 34** (`docs/panden/herestraat-9.md`, `scripts/bake/herestraat-9.mjs`; zeven knopen met een strook in het BAG-gat 37|35; BAG-indeling met OSM-winkels, huisnummers 37 en 34 op foto's en posetests bevestigd; 35 en 37 van een perspectiefgecorrigeerde foto (2014) op de BAG-breedte geschaald, 26 (voormalig café 1893) met de solver op een opwaartse foto; 33 boven 10,6 m, 32 en 34 boven de pui grotendeels geschat; de 3D-BAG-hoogtes van 35 (3,6) en 26 (8,9) zijn achterhuizen; achtergevel van 33 aan de Pelsterstraat niet gebakken; ~9,7k driehoeken, 721 kB).
Ook: **Herestraat 18, 20 (voormalig café-restaurant, art nouveau), 22 en 24** (`docs/panden/herestraat-10.md`, `scripts/bake/herestraat-10.mjs`; vijf knopen met een strook in het BAG-gat 22|24; BAG-indeling met de buren aan de fotoranden, OSM-winkels en posetests bevestigd; de frontale foto van 20 (2014) is verticaal ~1,26× uitgerekt door de perspectiefcorrectie, verticale schaal uit de hoofdlijst van 18 op de 3D-BAG-hoogte; pui van 20 volgens 2019; 22 half en de bovenbouw van 24 geschat; 16 en 31 niet gebakken (geen foto); ~10,9k driehoeken, 734 kB).
Ook: **Herestraat 15, 13 (rijksmonument, vroeg-17e-eeuws), 11, 12 en 14** (`docs/panden/herestraat-11.md`, `scripts/bake/herestraat-11.mjs`; zes knopen met een strook in het BAG-gat 12|14; BAG-indeling met huisnummers 15, 10 en 14 op foto's, OSM-winkels en de buren aan de fotoranden bevestigd; de schuine, verticaal gecorrigeerde Commons-foto's van 13 en 12 met vier gevelhoeken gerectificeerd, verticale factor uit de 3D BAG (13: nok, 15: plat dak); standpunten = gerectificeerde beelden met een loodrechte camera op 8,5 m; rechter as van 11 en vrijwel heel 14 geschat; achtergevel Vismarkt 6a-1 niet gebakken; ~9,8k driehoeken, 675 kB).
Ook: **Herestraat 1 (rijksmonument, fourniturenmagazijn 1865), 3, 5, 7 (winkelpui 1912 aan het Koude Gat), 6, 8 en 10** (`docs/panden/herestraat-12.md`, `scripts/bake/herestraat-12.mjs`; laatste plak, acht knopen; 1 met een Herestraat- en een noordgevel; BAG-indeling met huisnummers 8 en 10, OSM-winkels en de foto "Herestraat 4" bevestigd (927651 = 6, niet 4 zoals de spec); 944511 (7, in geen plak) meegenomen om de mahoniehouten pui, die over de grens met 5 loopt; poses met de solver uit BAG-hoeken (rms 8–12 px); de onderdoorgang Koude Gat is door de BAG-schil dicht en als tunnelwand getekend; 5, 6 en de bovenbouw van 8/10 grotendeels geschat; ~22k driehoeken, 1,6 MB).
Ook: **Poeleplein, plak 1: Poelestraat 28, 34, 38, Schoolstraat 1 / Poelestraat 38-1 en Poelestraat 37 (rijksmonument)** (`docs/panden/poeleplein-1.md`, `scripts/bake/poeleplein-1.mjs`; acht knopen met een strook in het BAG-gat 28|30; echte opschriften (DE GRONINGER STADSKRANT, BOUWMAN, bierreclame); 'Groningen Poelestraat 38.JPG' toont het hoekpand 953134, niet 38; BAG 937252 (wig tussen 30 en 34, 'Verbouwing pand') ontbreekt in de stad; 28 gerectificeerd, 37 met de solver, Schoolstraat 1 met de hand uit een perspectiefgecorrigeerde RCE-foto, 34 en 38 grotendeels geschat; ~12,5k driehoeken, 945 kB; straatdek Poeleplein in `docs/straatdek.md`).
Ook: **Zwanestraat 45-47, 43a, 41, 39, 37, 32-38 en 30** (`docs/panden/zwanestraat-1.md`, `scripts/bake/zwanestraat-1.mjs`; plak 1; negen gevelknopen; hoekpand 45-47 met OKJ-gevel, 32-38 met de Stoeldraaierstraatgevel; poses met de solver; 41/39 en bovenbouw 32-38 grotendeels geschat; ~23,6k driehoeken, 346 kB; straatdek `klinkerWarm`).

Ook: **Peperstraat 7 (Het Feest), 9 (Chupitos), 11, 2, 4 (Shooters) en de hoek Poelestraat 27** (`docs/panden/peperstraat-1.md`, `scripts/bake/peperstraat-1.mjs`; plak 1; zes gevelknopen uit schuine 2018-foto's met pose-correctie (Mapillary-drift ~8 m); 2 en 25 volledig geschat; ~10k driehoeken, 168 kB; straatdek: `klinkerDonker` warmer gemaakt).
Ook: **Poeleplein, plak 2: Poelestraat 33 (The Blokes), 31, 29 (Twister) en 27 (De Brouwerij)** (`docs/panden/poeleplein-2.md`, `scripts/bake/poeleplein-2.mjs`; vijf knopen met een steeg-strook in het BAG-gat 31|29; Poelestraat 23 niet gebakken (geen foto); ~10,8k driehoeken, 165 kB).
Ook: **Hoge der A 34, 33, 32, 31, 30 en 29** (`docs/panden/hoge-der-a-1.md`, `scripts/bake/hoge-der-a-1.mjs`; plak 1 van de Hoge der A, wand langs de Aa; acht knopen met stroken in de BAG-gaten 32|31 en 31|30; BAG-indeling bevestigd met de volgorde in drie fotoseries, hoekpand 35 met straatnaambord en een posetest (rms 0,9 px); 34 en 33 grotendeels geschat; geen opschriften op de foto's; een loggia dieper dan ~8 cm toont de BAG-schil; ~8,6k driehoeken, 539 kB; straatdek: grijze keien op rijbaan en kadestrook (`kinderkopjesGrijs`, `stoepSier`)).
Ook: **Groninger Museum** (`docs/panden/groninger-museum.md`, `scripts/bake/groninger-museum.mjs`; landmark-footprint `8624`, hele gebouw in de lokale u/v-indeling van `landmarks-south.js` (botsing, passage en water blijven daar), `y = 0` in placements, `breedte` 149 m door de uitkragende Coop-platen; het handgemaakte museum valt weg via `bakedLandmark`, de station-builder heeft `handlesBaked`; ~11,5k driehoeken, 682 kB).
Ook: **Hoofdstation** (`docs/panden/hoofdstation.md`, `scripts/bake/hoofdstation.mjs`; landmark-footprint `6397`, hele gebouw op de symmetrische BAG-plattegrond (u langs de voorgevel, d naar het plein), middenpaviljoen met roosvenster, klokgevel en luifel, arcadevleugels, hoektorens, eindpaviljoens, westtoren; het handgemaakte station valt weg via `bakedLandmark`; ~39k driehoeken, 2,4 MB).

Ook: **Hoge der A 28, 27, 26, 25, 24 en 22/23** (`docs/panden/hoge-der-a-2.md`, `scripts/bake/hoge-der-a-2.mjs`; plak 2 van de Hoge der A; twaalf knopen; BAG 0014100010910782 (22/23) heeft een verspringende gevellijn: drie pakhuisgevels (twee vooruit, de derde 'Voorheen J.G. Adriani' 2,5 m achteruit, zijwand ertussen); 24 en 25 zijn wederopbouwblokken 1950 (niet de pakhuizen); 12,8k driehoeken, 218 kB).
Ook: **Hoge der A 21 (London), 20, 19, 18, 17 en 16 (Batavia, hoekpand met Brugstraat-zijgevel)** (`docs/panden/hoge-der-a-3.md`, `scripts/bake/hoge-der-a-3.mjs`; plak 3 van de Hoge der A; negen knopen met stroken in de BAG-gaten 20|19 en 18|17; foto's HenkvD 2013 en Wutsje 2010 met vier gevelhoeken gerectificeerd (`rect2.sh`-werkwijze: 100 px/m, verticaal op deurhoogte en nok); een sleuf dieper dan ~8 cm toont de BAG-schil, dus de balkonsleuf van 21 is vlak; baksteen-vertexkleur ~1,6× donkerder kiezen dan de fotokleur; opschriften LONDON en BATAVIA; 22,0k driehoeken, 303 kB).
Ook: **Oude Boteringestraat 9 (art nouveau), 3, 1-1, 12, de oostgevel van BAG 906509 en 4 (Het Opstapje)** (`docs/panden/oude-boteringestraat-1.md`, `scripts/bake/oude-boteringestraat-1.mjs`; plak 1 van de Oude Boteringestraat; zes gevelknopen; 4 en 9 van frontale Commons-foto's op de BAG-breedte, 3 en 1-1 van een Commons-foto uit 2013 (verticaal uitgerekt), 12 en 6 schuin gezien en grotendeels geschat; opschriften Het Opstapje, Kijff (OSM, was Land van Kokanje), Marquant, Artsy Avenue (OSM), Skins Cosmetics; BAG 'Poststraat 2, 4' heeft een lange Poststraatgevel zonder foto; ~15,5k driehoeken, 241 kB; straatdek: beige visgraat en strekverband, `keperGeel` + `winkel`).
Ook: **Oude Boteringestraat 17 (The Dog's Bollocks, bankgebouw 1892, voor- en zuidgevel), 19 (Van Swinderen Huys, neogotiek), 21, 23 (rococo, rijksmonument), 14 (Semsom) en 11** (`docs/panden/oude-boteringestraat-2.md`, `scripts/bake/oude-boteringestraat-2.mjs`; plak 2; zeven gevelknopen op zes BAG-panden; 19, 21 en 23 van frontale Commons-foto's op de BAG-breedte geschaald, 17 uit een gerectificeerde schuine foto; 14 en 11 schuin gezien en grotendeels geschat; Oude Boteringestraat 28 / Broerstraat 3a, Noorderhaven 63 en Poststraat 7c-7k niet gebakken (geen foto); ~19,2k driehoeken, 268 kB).
Ook: **Ossenmarkt 4-4a (Sichtermanhuis), 5 (Pro Facto), 6, 7 en 8** (`docs/panden/ossenmarkt-1.md`, `scripts/bake/ossenmarkt-1.mjs`; plak 1 van de Ossenmarkt; zes knopen, het Sichtermanhuis is één gevel die de BAG op 10,6 m splitst; maten uit frontale Commons-foto's (5, 6, 8) en het Commons-panorama 2011 (4-4a, 7); ~19k driehoeken, 255 kB; straatdek: donkere klinkers, `klinkerDonker` + `betonsteen`).

Ook: **Brugstraat 3, 5, 7 (Art Nouveau, rijksmonument), 9, 2, 6 (Doppio) en 8 (monument)** (`docs/panden/brugstraat-1.md`, `scripts/bake/brugstraat-1.mjs`; plak 1 van de Brugstraat; zeven gevelknopen; BAG 8 is 12,7 m breed met 2 m opgang; in 2020 hingen CAVALLARO op 3 en ZIENGS op 5, OSM wint; straatdek goudgele klinkers; ronde 3 (2026-12-25): zijgevels `bs7-oost` (HEREN-KLEDING L. de Vries Hzⁿ, RCE 20397164) en `bs3-oost` (Lutkenieuwstraat-zijde, geschat), zuinige ramen via `k.pane(..., { lean: true })` in de kit, kruisingsvlak A-brug via `GROUND_OVERRIDES`; 16,6k driehoeken, 262 kB, was 19k).

Ook: **Turfsingel plak 1: Nieuwe Ebbingestraat 1 (Riemer), Oude Ebbingestraat 91, Turfsingel 3 (bankgebouw 1905), 5, 8 en 10** (`docs/panden/turfsingel-1.md`, `scripts/bake/turfsingel-1.mjs`; negen knopen op zes BAG-panden; 91 heeft drie gevels; ~31,8k driehoeken, 428 kB; straatdek: stoep `betonsteen`).
Ook: **Noorderhaven 3, 5, 6, 4 en Oude Kijk in 't Jatstraat 66** (`docs/panden/noorderhaven-1.md`, `scripts/bake/noorderhaven-1.mjs`; plak 1 van de Noorderhaven; vijf gevelknopen; nr. 2 zonder foto niet gebakken; BAG-nr. 4 is het bakstenen blok uit 1940 (links van nr. 6), OK 66 is de oostmuur van het gele hoekhuis; opschrift Vin Natuur (OSM, geschat); straatdek: parkeerstrook in graniet-keien (`parkeren`-profielsleutel); 8,3k driehoeken, 136 kB).
Ook: **Hardewikerstraat 1 (twee BAG-panden), 3, 7, 9, 11 en Oude Ebbingestraat 72 (voorheen Halfords, OSM: Chocolate Company)** (`docs/panden/hardewikerstraat-1.md`, `scripts/bake/hardewikerstraat-1.mjs`; plak 1 van de Hardewikerstraat; zeven gevelknopen; straatdek bruine keien + tegelstoep; 7,9k driehoeken, 141 kB).
Ook: **Marktstraat 1a-1d, 3, 5, Nieuwe Ebbingestraat 20 (hoekpand met Fig & Olive; vier gevelknopen), 22 (Mandi Huis)** (`docs/panden/marktstraat-1.md`, `scripts/bake/marktstraat-1.mjs`; plak 1 van de Marktstraat; Marktstraat 8 niet gebakken: geen foto; straatdek grijze tegelstoep + klinkerstoep Nieuwe Ebbingestraat; 11,5k driehoeken, 183 kB).

Ook: **Hofstraat plak 1: Oude Ebbingestraat 77 (west- en zuidgevel), Hofstraat 2 en Oude Ebbingestraat 75 (Guikema)** (`docs/panden/hofstraat-1.md`, `scripts/bake/hofstraat-1.mjs`; vier knopen, 3670 driehoeken, 72 kB; Hofstraat 1, 4a en 6 niet gebakken: geen foto).
Ook: **Gedempte Zuiderdiep 68, 66, 98 (Gemeente Groningen, drie gevels), 100 (monument), 102 en 104** (`docs/panden/gedempte-zuiderdiep-1.md`, `scripts/bake/gedempte-zuiderdiep-1.mjs`; plak 1 van de Gedempte Zuiderdiep; acht gevelknopen; 100 van een frontale Commons-foto, de rest schuin gezien en grotendeels geschat; het gouden achterstuk van 98 aan de Coehoornsingel niet gebakken; opschriften The Led Shop, Prominent, Kunst en Antiek, Gemeente Groningen; ~15,1k driehoeken, 244 kB; straatdek: warme klinker op busbaan en stoepen).
Ook: **Stationsstraat plak 1: Zuiderkerk (12a-d), Coehoornsingel 117 (hoek, drie gevels), 14, 11 (hoek, drie gevels) en 9** (`docs/panden/stationsstraat-1.md`, `scripts/bake/stationsstraat-1.mjs`; negen gevelknopen; Zuiderkerk van een frontale Commons-foto; ~22,5k driehoeken, 318 kB; straatdek: `klinkerOker` stoep).
Ook: **Schoolstraat plak 1: Sint Jansstraat 13 (hoek, twee gevels), Schoolstraat 31, 13 (Ommelanderhuis, rijksmonument), 11 en 9** (`docs/panden/schoolstraat-1.md`, `scripts/bake/schoolstraat-1.mjs`; zes knopen; opschrift fresh talent (Mapillary 2020); BAG 11 = de vijf traveeën naast de traptoren (RCE 18674 hangt aan 9); 29 t/m 15 niet gebakken (geen foto); 13,1k driehoeken, 186 kB; straatdek: oker-gele keper op één niveau).
Ook: **Donkersgang plak 1: Donkersgang 3-3b, 5 (monument), Gelkingestraat 46 (voor- en noordgevel) en 42 (RGB Bar)** (`docs/panden/donkersgang-1.md`, `scripts/bake/donkersgang-1.mjs`; vijf knopen; 2, 6a-d en Herestraat 100 niet gebakken (geen foto); opschriften KACHELS/KOOKPOTTEN, GELKINGE HOF, BAR SILENT DISCO; ~8,1k driehoeken, 133 kB; straatdek `klinkerOker`, één niveau).

Ook: **Gelkingestraat, plak 1: Grote Markt 39 (zijgevel), de gepilasterde oostwand (BAG 933649 + 941751, één gevel over twee BAG-panden), 941750, Gelkingestraat 10 (The End Karaoke) en Gelkingestraat 1 (Kokomo, twee knopen)** (`docs/panden/gelkingestraat-1.md`, `scripts/bake/gelkingestraat-1.mjs`; zeven gevelknopen, alles schuin gezien (Mapillary 2020-06) en maten geschat; opschriften KOKOMO, OCC items, The End Karaoke; ~8,5k driehoeken, 160 kB; straatdek `Gelkingestraat: klinkerOker`).

Ook: **Uurwerkersplein, plak 1: De Uurwerker (BAG 918000), noordwand met onderdoorgang en UURWERKER-bord, westwand met UURWERKERTJE en de gebogen erker** (`docs/panden/uurwerkersplein-1.md`, `scripts/bake/uurwerkersplein-1.mjs`; drie gevelknopen; de pui staat op 918000, niet op 949393 zoals eerst gedacht; Mapillary-poses op dit plein 8–9 m/36° mis, standpunten met de hand gezet; onderdoorgang als tunnelbeeld (schil dicht); U-vormig pand dus `schil: { hoogte: 15, helling: 0 }`; ~10k driehoeken, ~130 kB).

## Onderdelen

| Wat | Waar |
|---|---|
| Bouwkit (puur, getest) | `scripts/bake/kit.mjs`: `box block rod turned slab ledge ledgeAlong arch roundTop pane sign at mirror`, `gableOutline('klok'\|'hals'\|'trap')`, profielen `steppedProfile/curveProfile/rectProfile` |
| Letters | `scripts/bake/ttf.mjs`: eigen TrueType-lezer (cmap, glyf, kern). Fonts staan in `BAKE_FONTS` en worden gedownload naar `.cache/fonts/` (OFL) |
| Pand-script | `scripts/bake/<pand>.mjs` → `public/models/<pand>.glb` plus een regel in `public/models/placements.json` |
| Gevellijn uit BAG | `scripts/bake/pandData.mjs`: `gevel(bagId, a, b)` pakt de footprinthoeken die het dichtst bij a/b liggen, zodat een getrapte BAG-gevel één rechte lijn wordt. Het model schuift naar buiten tot vóór de BAG-schil (minstens 12 cm) |
| GLB lezen/schrijven | `src/lib/glb.js`: posities, normalen, sRGB-vertexkleur en materialen met ruwheid/metaal. `save()` schrijft **gecomprimeerd** (KHR_mesh_quantization + EXT_meshopt_compression via het npm-pakket `meshoptimizer`, ~5× kleiner, ±1 mm); `readGlb` leest oude en nieuwe GLB's. Ongecomprimeerd gebakken (oude branch): `node scripts/panden-compress.mjs`; `tests/pandenStream.test.js` faalt zolang er nog een ongecomprimeerde in `public/models` staat. `GLB_RAW=1` = ongecomprimeerd (debuggen) |
| Index + streaming | `panden-index.json` wordt niet bewaard: de vite-plugin `scripts/lib/pandenIndexPlugin.mjs` leidt hem af uit de GLB's (`src/lib/pandenIndex.js`: maten, `modelProfile`, dakkleur, voorkant op bordhoogte). Daarmee drukken `fitShells` en de borden álle panden bij het laden; de GLB's zelf laadt `createPandenStream` (`src/panden.js`, `src/lib/pandenStream.js`) per afstand: binnen 300 m (+14 m per m hoogte boven 18 m, max 1,6 km) het model, daarbuiten de schil; weg voorbij 1,3× die straal. 3 BatchedMeshes, één geometrie per pand. `?pandstream=0` = alles laden en houden; `__panden.stream` = tellers |
| Loader | `src/panden.js` + `src/lib/panden.js`. Alle panden samen = 3 BatchedMeshes (`steen`, `glas`, `neon`), dus +3 draw calls (Firefox zonder multi_draw: één per pand). Statische schaduw (geen `addDynamic`). Hoogte via `footprintY`, 0,4 m vóór de gevel. Baksteen, dak en `steenplaat` (grote natuursteenplaten, Forum) krijgen een procedureel voeg- of leipatroon in de shader (box-gefilterde voegen, onder ~4 px per steen de gemiddelde kleur: geen moiré). Glas krijgt een kamer/etalage/gang achter elke ruit (`fsRoom`/`fsShop`); de ruiten (`glassPanes`, `src/lib/panden.js`) worden bij het laden uit de samenhangende glasdriehoeken afgeleid, het GLB blijft gelijk. 's Nachts brandt een deel via `windowGate` |
| Generator wijkt | `markPanden` zet `b.pand3d` / `poi.pand3d`, waardoor gevel-details, winkelborden, graffiti, billboards, raamposters en vlaggen deze panden overslaan. `HERO_PANDEN` (`src/lib/facade3d.js`) houdt de generieke 3D-gevel weg; een test eist dat elk HERO-pand een model heeft |
| Vergelijken | `scripts/verify-pand.mjs <pand>` → `.cache/panden/<pand>/vergelijk-<n>.png` (foto \| spel \| 50%-overlay) |
| Botsvlak vervangt footprint | `botsingVervangt: true` naast `botsing` in een deel: `world.js` laat dan de footprint-botsing van dat pand weg (Forum: OSM ligt meters naast het model) |
| Landmarks | Een landmark-footprint (bv. Stadhuis) kan ook een model krijgen: `buildLandmarks` slaat de hand-gebouwde versie over zodra `b.pand3d` gezet is. Delen buiten de footprint (bordes, trappen) krijgen een botsvlak via `botsing` in placements.json (`botsingPolygons`, `src/lib/panden.js`) |
| Materialen | `PAND_MATERIALS` (`src/lib/panden.js`, = `MATERIALS` in de kit): `baksteen`, `natuursteen` (echte steen: lijsten, plinten, omlijstingen; de shader tekent steenlagen met voeg, `mwLimestone`), **`pleister`** (gepleisterd/gestuct of glad geschilderd: glad, zachte vlekken, geen voegen, `mwPlaster` in `src/lib/metselwerk.js`), `schrijnwerk` (hout, kozijnen, doek), `ijzer`, `dak`, `glas`, `neon`, `steenplaat`. Twijfel tussen pleister en natuursteen: kijk in de straatref-spec (`materiaal`) en wat onder *Gezien* staat; blijft het twijfel, dan `natuursteen` |
| Materiaal hermappen zonder bakken | Per deel in placements.json: `materiaal: [{ van: 'natuursteen', naar: 'pleister', kleuren: ['e9e4d6', …] }]` (`materialRemap`): vlakken van materiaal `van` met die vertexkleur (zonder `kleuren`: alle) krijgen materiaal `naar`. Let op: `save()` schrijft de entry opnieuw, dus pas ook het bakscript aan (dan is de override na het bakken overbodig). `tests/panden.test.js` eist dat elke override-kleur vlakken raakt |
| Schil achter het model | `pushShell` (in `fitShells`, vóór het verlagen): schilhoekpunten binnen de gevelbreedte die minder dan `SCHIL_TERUG` (4 cm) achter het modelvlak liggen (tot `SCHIL_UIT` 0,6 m ervoor) schuiven langs de normaal naar 4 cm erachter. De 3D BAG-muren liggen niet overal op de rechte gevellijn (Vismarkt 28: 5 cm ervoor); anders prikt de generatorgevel (baksteen, kozijnen) door de ruiten. Daarnaast krijgt een pand met `b.pand3d` nooit 3D-gevelreliëf (`wants3d`, `src/lib/facade3d.js`), ook als het (nog) niet in `HERO_PANDEN` staat. `deel.schil: false` = schil ongemoeid |
| Schil onder het model | `fitShells` (`src/lib/panden.js`, vóór `buildWorld`): de BAG-schil (muren, binnenmuren, dak) van elk gemarkeerd pand gaat per hoekpunt omlaag tot onder een schuin vlak per gevel: op de gevellijn de bovenkant van de gevelplaat (`modelProfile`: hoogste punt met z ≥ −0,5), naar achteren `SCHIL_HELLING` (0,25 m/m). Heeft het model een dakvlak van ≥ 2 m diep, dan tot de achterkant van dat dak de helling van het modeldak en daarachter weer 0,25 vanaf de top. Het laagste vlak telt; de schil blijft dicht (gedeelde hoekpunten) en geen driehoek komt boven een vlak. Het schildak krijgt de gemiddelde kleur van materiaal `dak` (eigen knopen, anders het hele model). Overschrijven in placements (additief): per deel `schil: { hoogte, helling }` of `schil: false`, per pand `dakKleur: '#rrggbb'`. Vergelijken: `?schil=0` |
| Uit | `?panden=0` |
| Camerapose | `?campos=x,h,z&look=x,h,z&up=&fov=` (h = hoogte boven `surfaceY`; speler verborgen) |

Ook: **Butjesstraat plak 1: Oude Ebbingestraat 52 (trapgevel + zijgevel) en fabriekspand Insulinde (Butjesstraat 2-4g)** (`docs/panden/butjesstraat-1.md`, `scripts/bake/butjesstraat-1.mjs`; vier gevelknopen; Handyman-opschrift 2013; ~12k driehoeken, 157 kB; straatdek kinderkopjesTaupe).
Ook: **Sint Walburgstraat 6, 8, 1-3 en 2** (`docs/panden/sint-walburgstraat-1.md`, `scripts/bake/sint-walburgstraat-1.mjs`; plak 1; bakstenen lijstgevel met witte kroonlijst, beige blok, blinde zijgevel met tuinmuur, crème gevel; Martinikerkhof 27 niet gebakken (geen foto); ~5,8k driehoeken, 100 kB; straatdek: grijze keien).

Ook: **Schoolholm 42 en 40, Gedempte Zuiderdiep 113-1 en 115** (`docs/panden/schoolholm-1.md`, `scripts/bake/schoolholm-1.mjs`; plak 1 van de Schoolholm; vier gevelknopen, schuin gezien en geschat; 36 en 38 niet gebakken (geen foto), het grijze hoekhuis staat op BAG 925012; opschriften Chef Piri-Piri, Aksaray, Lokanta Günes; ~4,8k driehoeken, 91 kB; straatdek Schoolholm: donkere klinkers, tegelstoep).

Ook: **Nieuwe Kijk in 't Jatstraat 50, 48, 44, 42, 33 (Borgmanschool), 31** (`docs/panden/nieuwe-kijk-in-t-jatstra-1.md`, `scripts/bake/nieuwe-kijk-in-t-jatstra-1.mjs`; zes gevelknopen, geschat uit schuine Mapillary-foto's; ~4,5k driehoeken, 94 kB; straatdek: keper + antraciet tegels).
Ook: **Gelkingestraat 21 (hoek) en 15-17** (`docs/panden/hoogstraatje-1.md`, `scripts/bake/hoogstraatje-1.mjs`; plak 1 Hoogstraatje; Herestraat 38/40 en Hoogstraatje 3-5 niet gebakken (geen foto); Café Sisling (foto: New Orleans Jazz Café), De Betere Tijden geschat; ~8,4k driehoeken, 122 kB).
Ook: **Turfstraat plak 1: nr. 1 (glas/baksteen 1998), 3, 5 (polychrome baksteen), 4 en 6** (`docs/panden/turfstraat-1.md`, `scripts/bake/turfstraat-1.mjs`; vijf gevelknopen, ~2,9k driehoeken, 66 kB; nr. 2 niet gebakken (geen foto); 4 en 6 grotendeels geschat; straatdek: blauwgrijze keien en donkere klinkerstoep).
Ook: **Munnekeholm 3b/3c, 5, 12, 14, 16, 18, 20** (`docs/panden/munnekeholm-1.md`, `scripts/bake/munnekeholm-1.mjs`; plak 1; zeven gevelknopen, meest schuin gezien; opschrift Galerie Muskee, Marc's niet (geen foto); ~8,6k driehoeken, 148 kB; straatdek Munnekeholm: klinkers van gevel tot gevel).

Ook: **Kwinkenplein plak 1: Kwinkenplein 1-73 (woonblok 1963, zuidgevel in drie delen) en Kwinkenplein 4 (bakstenen kopgevel, Pasfoto Shop)** (`docs/panden/kwinkenplein-1.md`, `scripts/bake/kwinkenplein-1.mjs`; vier gevelknopen op twee BAG-panden, ~6,6k driehoeken, 104 kB; Mapillary-poses ± 6–10 m bijgesteld; straatdek: oker klinkers op de stoep).

## Werkwijze per pand

1. **BAG-id en gevellijn.** Zoek het pand in `public/city.json`. Vul `gevel(id, linkerhoek, rechterhoek)` met ruwe
   coördinaten; de functie zoekt zelf de footprinthoeken. Lees de breedte af en controleer de hoogtes (muur, nok) uit
   buildings.bin of 3D BAG.
2. **Referenties** verzamel je in `.cache/panden/<pand>/ref/` (gitignored). Referenties gaan **nooit** in git en
   **nooit** in het spel. Gebruik geen Google Street View. Bruikbare bronnen:
   - Mapillary (`.cache/mapillary/meta-*.json` + `img/`; levert ook de camerapose);
   - Wikimedia Commons (licentie per foto);
   - de RCE-monumentomschrijving;
   - een luchtfoto.
3. **Standpunten** zet je in `docs/panden/<pand>.md`, in een ```` ```standpunten ```` blok. Twee vormen:
   - `<n> mapillary:<id> [h= dx= dz= yaw= pitch=]`: pose uit OpenSfM, met correcties;
   - `<n> foto:<pad onder .cache> campos=x,h,z look=x,h,z fov=`.
4. **Maten.** Schaal een frontale foto op een bekende breedte (BAG); een raster helpt bij het aflezen. Leg in het
   script vast: assen, raamhoogtes, lijsten en topgevel. Noteer bij elke maat in een comment waar die vandaan komt.
5. **Script.** Werk per knoop, dus per gevelvlak: `k.node('<pand>-voor')`. Volgorde:
   - muurplaat met gaten (`slab` + `holes`);
   - kozijnen (`pane`);
   - lijsten (`ledge` met profiel);
   - topgevel (`gableOutline`);
   - pui;
   - letters (`sign`);
   - dakelementen.

   Kleuren neem je per vlak uit de foto. `k.mat(...)` bepaalt ruwheid, emmer en patroon: gepleisterde en gestucte
   vlakken (ook hun lijsten en omlijstingen als die van stuc zijn) zijn `pleister`, niet `natuursteen`.
   **Niet meer donkerder kiezen dan de foto** (fix-kleur, 2026-12-24): de vertexkleur is de gemiddelde muurkleur
   zoals overdag bedoeld, voegen inbegrepen. Het baksteenpatroon houdt dat gemiddelde (voeg lichter, steen donkerder,
   `brickMortar`/`VOEG` in `src/panden.js`) en matte steen (ruwheid ≥ 0,7) krijgt maar 30 % van de standaardglans
   (`MATTE_SPEC_K`), zodat een gebakken pand dezelfde kleur heeft als een generatorpand met dezelfde hex. De oude
   regel "shader maakt vertexkleur ~1,6× lichter" geldt niet meer; bakscripts met die compensatie ogen nu te donker.
   A/B: `?pandkleur=0` = oude kleurweg. Hoe je de hex meet en beoordeelt: **Kleur kiezen** hieronder.
6. **Bakken:** `node scripts/bake/<pand>.mjs`. De uitvoer meldt het aantal driehoeken en de kB per materiaal.
7. **Vergelijken:** `.superpowers/browserlock.sh node scripts/verify-pand.mjs <pand>`.
   - Vite moet draaien (standaard `http://localhost:5254/`, anders `--url`). De browserlock zorgt dat er over alle
     agents heen maar één headless browser tegelijk draait.
   - Het spel laadt één keer. Daarna wordt per standpunt alleen de camera omgezet (`__setCamPose`, alleen dev), en
     overlays en speler zijn verborgen. Drie standpunten duren ≈ 2¼ min; de eerste versie deed ≈ 9 min.
   - Een nulmeting maak je met `--extra "&panden=0"`.
8. **Rondes.** Een ronde is: vergelijking bekijken → verschillen opsommen → script aanpassen → opnieuw bakken →
   opnieuw vergelijken. Bewaar per ronde een kopie in `.cache/panden/<pand>/ronde<n>/`. Stop als het verschil
   vooral zit in dingen buiten het pand (terrassen, parasols, mensen).
9. **Afronden.**
   - Zet het pand in `HERO_PANDEN` als het een spec-pand is.
   - Draai `npx vitest run tests/bakeKit.test.js tests/panden.test.js`.
   - Noteer de kosten: driehoeken, kB en draw calls (`?stats=1`).
   - Vul de bronnen aan in `docs/panden/<pand>.md`.

## Kleur kiezen (meten, niet op het oog; fix-baksteenkleur 2026-12-25)

De kleurpijplijn klopt. Gemeten met kleurchips (`scripts/meet-kleur.mjs`): het gebakken steenmateriaal geeft gemiddeld
dezelfde kleur als Lambert/generatorpanden (ΔL ≤ 0,01 OKLab) en voegt geen verzadiging toe. Wat een hex in het spel
wordt, hangt af van het **licht**. Dat geldt voor de hele stad, niet alleen voor gebakken panden:

| licht (muur loodrecht naar de zon) | `#ac543b` wordt | `#808080` wordt |
|---|---|---|
| zomer 21-06 12:00 (referentie) | `#cb6946` (L +0,08) | `#98938b` |
| `verify-pand`-standaard 16-03 14:00 | `#e07e56` (L +0,14) | `#afa799` (beige) |
| winter 25-12 12:00 (zon 13°, belichting 1,45×) | `#eb8252` (L +0,16) | `#bba98c` (geel) |
| schaduw (alleen hemel) | `#772e1d` (L −0,15) | `#4a5157` (blauwgrijs) |

"Te fel oranje" komt dus van een lage, warme zon (zonder `date=` speelt het spel op vandaag: in december altijd
oranje strijklicht) of van een vergelijking met een bewolkte foto. De hex bijstellen tot het in zo'n licht klopt, is
opnieuw per script compenseren. Werkwijze:
1. **Meet de hex op de foto**, niet op het oog: `node scripts/fotokleur.mjs <foto> x,y,w,h [--zon]`, met een vak dat
   alleen muur bevat (voegen mee, geen ramen, lijsten, bomen of luifelschaduw). Het script geeft het gemiddelde, steen
   en voeg en de hex voor het bakscript:
   - een **zonbeschenen muur** (`--zon`): de hex die in de zomerzon de fotokleur teruggeeft. Die is ~10 % donkerder
     dan de foto (`hexUitFoto` in `src/lib/kleurmeting.js`). Gecontroleerd: zonfoto A-kerk `#925f4b` → `#6d4b41`
     (bakscript `#654339`), Martinitoren `#a08f75` → `#837867` (bakscript `#867d6e`);
   - een **schaduwmuur op een zonnige foto** (noordgevel, muur van de zon af): `--schaduw --wit x,y,w,h`, met als
     wit vak een **wit geschilderd kozijn of lijst in dezelfde schaduw** (fix-schaduwijk 25-12). Het script maakt dat
     vak precies wit (`WIT` = `#efece4`) in `LICHT.schaduw` (witbalans én belichting, `witAnker`) en rekent dan terug.
     Zonder anker klopt de hex niet: de camera belicht een schaduwgevel naar wat er verder in beeld is. Gemeten
     zon/schaduw-verhouding van één materiaal op foto's: 2,3× tot 12× (spel 4,2×); het anker zette de belichting per
     foto 0,4× tot 3,1× bij. Vult de gevel het beeld (Commons-frontaal), dan wordt `--schaduw` zonder anker te licht
     en roze (Turfsingel 37: `#e9b69c`, met anker ~`#b68573`); in een smalle straat met zon in beeld te donker
     (Hardewikerstraat 17: zon `#796f6c`, schaduw oud `#4e4846`, met anker `#786f68`).
     - Gebruik `--wit` in plaats van `--wb` (oude `--schaduw --wb` trok een wit kozijn naar de blauwe tint van
       *grijs* in de schaduw; wit rendert in de schaduw bijna neutraal, dus de muur werd roziger).
     - Het witte vak mag niet overbelicht zijn (het script waarschuwt boven 5 %); smalle kozijnstijlen zonder glas of
       muurrand meten. Geen wit in dezelfde schaduw, of is de muur zelf wit (lichter dan het kozijn → klemt aan
       `#ffffff`)? Dan `--schaduw` zonder anker als **geschat** noteren, of een andere foto zoeken.
     - Níet het fotogemiddelde als hex nemen: dat wordt veel te donker (Hardewikerstraat 42-58).
   - `--wit` werkt ook bij `--zon`, maar een wit kozijn in de zon is bijna altijd overbelicht: daar gewoon `--zon`
     (met `--wb` bij een koele foto).
   - een **bewolkte foto**: het fotogemiddelde zelf. Dat is geschat en niet fotometrisch: noteer het als geschat.
   - **koele of blauwige foto** (Mapillary, dashcam: wit meet blauwgrijs): voeg `--wb x,y,w,h` toe met een vak dat
     neutraal hoort te zijn (wit kozijn, grijze stoep of goot, wolkenlucht). Het script maakt dat vak eerst grijs
     (`wbGains`) en meet dan; met `--zon` wordt het vak niet puur grijs maar de tint van grijs in de spelzon (`zonTint`),
     anders telt de zon dubbel en wordt alles blauwgrijs (fix 25-12; metingen met `--zon --wb` van vóór die fix opnieuw
     doen). Noteer het witbalansvak in de doc. Kies een vak in hetzelfde licht als de muur (zon/zon, schaduw/schaduw).
   - Commons-foto's met een ander ICC-profiel dan sRGB (ProPhoto, Adobe RGB) zet het script eerst om naar sRGB; de
     uitvoer meldt dat. Een vak buiten de foto geeft een fout (controleer de fotomaat: `magick identify`).
   Een zonfoto gaat voor een bewolkte.
2. **Beoordeel alleen in het referentielicht**: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog` (zonder `weer=droog` geeft 21 juni regen)
   (bij `verify-pand`: `--time 12:00 --extra "&date=2026-06-21"`). Vergelijk een muur in de zon met een zonfoto en
   een schaduwmuur met een schaduwfoto. Wat een hex wordt, reken je uit met `renderHex(hex)` (zon) of
   `renderHex(hex, LICHT.schaduw)`.
3. **Steen en voeg**: dichtbij (< ~30 m) zie je de stenen. Die zijn ~1,3× zo verzadigd als het gemiddelde, omdat de
   voeg grijs is en het gemiddelde gelijk moet blijven. Op foto's is dat 1,1–1,3×. Beoordeel daarom de hele muur, niet
   één steen.
4. Een gebakken pand dat feller oogt dan een generatorbuurman, is geen reden om de hex aan te passen. De
   generatorkleuren komen uit gekalibreerde Mapillary-metingen en zijn vaak grauwer: zie de backlog.

## Tijd per pand (pilot)

| Stap | De Drie Gezusters (5 gevels en een zijgevel) |
|---|---|
| Infrastructuur (kit, GLB, loader, verify) | eenmalig; het grootste deel van de pilot |
| Referenties en maten | ~20 min per gevel |
| Eerste script per gevel | ~20–30 min (GM39 met kroonlijst en fronton het langst) |
| Ronde (bakken, verify, kijken, fixen) | ~5–8 min, waarvan verify ≈ 2¼ min |

Schatting voor een volgend pand van gemiddelde rijkdom: **≈ 1 uur** (referenties 15 min, script 30 min, 3 rondes 15 min).

## Kosten (pilot)

- **Draw calls:** +3 voor alle panden samen. Een nieuw pand kost geen extra call zolang het de materialen uit
  `MATERIALS` gebruikt.
- **De Drie Gezusters:** ~32k driehoeken en ~2,8 MB GLB. De letters zijn het zwaarst (neon ~13,5k); ze worden zonder
  achterkant en met 2 krommesegmenten gebakken.

## Valkuilen

- **Vlekkerige schaduwblokken op vlakke zuilen/pijlers:** de VSM-zonneschaduw geeft op vrijstaande, platte (kubusvormige) zuilen zelfschaduw-vlekken. Bouw zuilen rond met `turned` (vloeiende normalen, gesloten voet en kop): dan verdwijnen ze (ABN AMRO, `gm-zuid.mjs`).

- **Shader-uniforms:** `MeshStandardMaterial` heeft in de fragmentshader geen `emissiveIntensity`; die zit al in
  `emissive`. Bij een compileerfout verdwijnt de mesh zonder melding in beeld: zoek in de console naar
  `VALIDATE_STATUS false`.
- **De BAG-schil prikt door het model:** de schilgevel ligt niet overal op de rechte gevellijn. Daarom schuift het
  model minstens 12 cm naar buiten, en `pushShell` duwt wat daarna nog vóór het modelvlak ligt terug (geen extra
  uitstek in het script nodig). Boven het model zorgt `fitShells` ervoor dat de schil eronder blijft; maak dus
  geen extra dakvlakken in het model alleen om de schil af te dekken (zo'n vlak zonder zijwangen staat na het
  verlagen los in beeld, zie GM46a).
- **TrueType-glyphs** lopen met de klok mee: `toShapes(false)`.
- **Getrapte BAG-gevels:** gebruik nooit de eerste footprint-edge, altijd `gevel()`.
- **Fotoverhouding:** `verify-pand` schaalt elke foto naar 4:3. Vierkante of staande foto's eerst met grijze zijbanden op 4:3 brengen (`magick f.jpg -resize x1800 -background '#808080' -gravity center -extent 2400x1800 f-43.jpg`). Architectuurfoto's zijn vaak perspectiefgecorrigeerd: gebruik dan een verre, smalle camera (`fov` 30–45) en een hogere camerahoogte, anders klopt de verticale verdeling niet.
- **Camera in obstakels:** een standpunt dat in een straatbord of terras valt geeft rare beelden; schuif een paar meter.

Ook: **Astraat plak 1: nr. 3 (Moustache), 5 (Groninger Kaasboetiek), 4 (Shampoo), 6 (Mr. Dam), 8 (De Stijlmeester)** (`docs/panden/astraat-1.md`, `scripts/bake/astraat-1.mjs`; vijf gevelknopen, ~18k driehoeken (letters ~12k), 263 kB; Sledemenner-/Pottebakkersrijge-adressen zijn achterkanten, niet gebakken; straatdek `keperAstraat`/`klinkerAstraat`).
Ook: **Kattenhage plak 1: nr. 2 (hoekhuis, okergele baksteen), 4, 8, 10, 12 (Aafje Wilsoorhofje)** (`docs/panden/kattenhage-1.md`, `scripts/bake/kattenhage-1.mjs`; vijf gevelknopen, ~3,2k driehoeken, 71 kB; nr. 1/1a en 0014100010968039 niet gebakken (geen foto); 8–12 grotendeels geschat; straatdek: betonstraatstenen op de stoep).
Ook: **Kleine Leliestraat plak 1: alleen nr. 5 (gemeentelijk monument, gestuct met dakkapel)** (`docs/panden/kleine-leliestraat-1.md`, `scripts/bake/kleine-leliestraat-1.mjs`; één gevelknoop uit één Commons-foto, ~1k driehoeken, 20 kB; nr. 1, 3, 7, 9, 11, 13 niet gebakken (geen foto); straatdek: grijs-paarse klinkers op één niveau).
Ook: **1e Drift Ged. Zuiderdiep plak 1: Gedempte Zuiderdiep 24 (Nieuwsblad van het Noorden, west + noord), 26 (noord, hoek, oost), 1e Drift 3, Herestraat 88** (`docs/panden/1e-drift-ged-zuiderdiep-1.md`, `scripts/bake/1e-drift-ged-zuiderdiep-1.mjs`; zeven gevelknopen, ~24k driehoeken, 317 kB; 1e Drift 11-17 niet gebakken (geen foto); 88 geschat; straatdek: oker klinkers op één niveau).
Ook: **Helmsgang plak 1: Oosterstraat 7 (King Döner 050), 9 (baksteen, Multea Choice), 11/11a (witte stucgevel RCE 18600 + donkergrijs pand)** (`docs/panden/helmsgang-1.md`, `scripts/bake/helmsgang-1.mjs`; drie gevelknopen, ~7,8k driehoeken, 122 kB; namen op 9/11 geschat uit OSM; straatdek ongewijzigd).
Ook: **Havenstraat plak 1: nr. 3 (zwarte baksteen, 1915), Noorderhaven 35 (grijs hoekhuis met topgevel) en Noorderhaven 31 / Havenstraat 1-1 (1936-blok)** (`docs/panden/havenstraat-1.md`, `scripts/bake/havenstraat-1.mjs`; vijf gevelknopen, ~5,5k driehoeken, 97 kB; Havenstraat 1/1a en 4 niet gebakken (geen foto); nr. 31 grotendeels geschat; straatdek Havenstraat: donkere visgraat).
Ook: **Tweede Drift Spilsluizen plak 1: Hardewikerstraat 31 en 29 (hoekpanden), Tweede Drift Spilsluizen 2/2a** (`docs/panden/tweede-drift-spilsluizen-1.md`, `scripts/bake/tweede-drift-spilsluizen-1.mjs`; vijf gevelknopen, ~3,1k driehoeken, 73 kB; TDS 4/4a, 5, 6 en Spilsluizen 22 niet gebakken (geen foto); straatdek: kinderkopjes + betontegels).
Ook: **Praediniussingel plak 1: nr. 53 (hoekhuis, drie vlakken), 51, 49, 47, 45** (`docs/panden/praediniussingel-1.md`, `scripts/bake/praediniussingel-1.mjs`; zeven gevelknopen, ~11,7k driehoeken, 180 kB; rij 51–45 grazend gezien, grotendeels geschat; straatdek: betonstenen stoep, asfalt parkeren).
Ook: **Museumstraat plak 1: nr. 2 (monument 1902), 3, 1 (gele erker), 4 (hoekhuis + noordstuk) en Praediniussingel 59 (Oud Natuurmuseum)** (`docs/panden/museumstraat-1.md`, `scripts/bake/museumstraat-1.mjs`; acht gevelknopen, ~14,5k driehoeken, 216 kB; Museumstraat 7, 8-18 niet gebakken (geen foto); straatdek: rood-roze klinkerstoep).
Ook: **Ubbo Emmiusstraat plak 1: Subway-paviljoen (Gedempte Zuiderdiep 90), Pathé (gezwaaide muur, foyer, toren) en het monument Coehoornsingel 51 (Zuiderdiepgevel + hoek)** (`docs/panden/ubbo-emmiusstraat-1.md`, `scripts/bake/ubbo-emmiusstraat-1.mjs`; negen gevelknopen, ~10,3k driehoeken, 177 kB; westgevels aan de Ubbo Emmiusstraat en de lange oostgevel van het monument niet gebakken (geen foto); straatdek: warme klinkers op de stoep).
Ook: **Jacobijnerstraat plak 1: Oude Ebbingestraat 39 / Jacobijnerstraat 2-4b (klokgevel 1661 + zuidgevel), Jacobijnerstraat 3-5 (blok 1962 met pijlergalerij) en nr. 12 (Spaarbank-Leesbibliotheek 1863)** (`docs/panden/jacobijnerstraat-1.md`, `scripts/bake/jacobijnerstraat-1.mjs`; acht gevelknopen, ~11k driehoeken, 170 kB; Plato (Oude Ebbingestraat 41-43) is BAG 0014100010923190, plak oude-ebbingestraat-8; opschrift N.C. Hensen / Coffee Company).
Ook: **Poststraat plak 1: Oude Boteringestraat 10 / Poststraat 5 (Kruidenier Wolters), Oude Boteringestraat 8 (Pho Saigon), Rölinggebouw (OB 18 kopgevel + noordvleugel)** (`docs/panden/poststraat-1.md`, `scripts/bake/poststraat-1.mjs`; zes gevelknopen, ~10,9k driehoeken, 162 kB; Poststraat 9/11 niet gebakken (geen foto); straatdek als Oude Boteringestraat).

Ook: **Boterdiep plak 1: nr. 2-4 (slagerij De Groene Weg), 6, 8 en Nieuwe Ebbingestraat 5 (UNO + fotowinkel)** (`docs/panden/boterdiep-1.md`, `scripts/bake/boterdiep-1.mjs`; vier gevelknopen, ~6,5k driehoeken, 112 kB; Boterdiep 14-x niet gebakken (geen foto); straatdek: betonstenen stoep).
Ook: **Zoutstraat plak 1: alleen Zoutstraat 1 / Noorderhaven 41 (hoek, westelijke gevel) en Noorderhaven 41/41a/41b (topgevel)** (`docs/panden/zoutstraat-1.md`, `scripts/bake/zoutstraat-1.mjs`; twee gevelknopen op de Noorderhaven, ~2,9k driehoeken, 46 kB; Zoutstraat 3-9, 4, 6, 8, 11 niet gebakken (geen foto); straatdek Zoutstraat: kinderkopjes op de rijbaan).
Ook: **Blekerstraat plak 1: alleen Westersingel 22 (oostgevel)** (`docs/panden/blekerstraat-1.md`, `scripts/bake/blekerstraat-1.mjs`; één gevelknoop, ~1,4k driehoeken, 23 kB; Blekerstraat 2–8 en 3a niet gebakken (geen foto: de straat is niet bereden); geen straatdekwijziging).
Ook: **Singelstraat plak 1: Provinciehuis (Martinikerkhof 12 + Sint Jansstraat 2, 1915, met toren), glasgevel Provinciehuis 1995, Martinikerkhof 14 en 20, Singelstraat 2, 4, 6** (`docs/panden/singelstraat-1.md`, `scripts/bake/singelstraat-1.mjs`; zestien gevelknopen, ~7k driehoeken, 190 kB; geen opschriften; straatdek Singelstraat: donkere klinkers, Sint Jansstraat: betonklinkerstoep).
Ook: **Rodeweeshuisstraat plak 1: Oude Ebbingestraat 20 (Hans Anders), Rwh 1-5, 7, 101-105, 113/119, 121-125 en Rwh 12 (Stalstraat 2)** (`docs/panden/rodeweeshuisstraat-1.md`, `scripts/bake/rodeweeshuisstraat-1.mjs`; negen gevelknopen, ~11,4k driehoeken, 177 kB; Rwh 4 (sloopruïne) en Weeshuisgang niet gebakken; straatdek: zandbeige visgraat).
Ook: **Kleine Pelsterstraat plak 1: nr. 7 (Café de Kleine Pelster), 5 (Cleopatra A.S.G.), 1a, 2, 4 (Hotel Friesland), 6 (Karakter) en Herestraat 69/71 (Costes) en 73, Kleine Pelsterstraat-zijde** (`docs/panden/kleine-pelsterstraat-1.md`, `scripts/bake/kleine-pelsterstraat-1.mjs`; acht gevelknopen, ~10,6k driehoeken (letters 7,4k), 200 kB; Herestraatgevels niet gebakken (geen foto); vensters/bovenverdiepingen deels geschat; straatdek: oker klinkers op één niveau).
Ook: **Westerbinnensingel plak 1: nr. 48 (Westelijke Bewaarschool, drie gevels), 83-99, 23, 21, 19, 11, Astraat 13 (Barista Cafe) en Westerbinnensingel 1 / Astraat 9-11 (Napoli)** (`docs/panden/westerbinnensingel-1.md`, `scripts/bake/westerbinnensingel-1.mjs`; dertien gevelknopen, ~13k driehoeken, 236 kB; veel geschat; straatdek: roodbruine visgraat + tegelstoep).
Ook: **Oude Boteringestraat plak 6: nr. 61, 59 (art nouveau met erker), 57, 55 en 53 (Metamorfose)** (`docs/panden/oude-boteringestraat-6.md`, `scripts/bake/oude-boteringestraat-6.mjs`; vijf gevelknopen, ~7,5k driehoeken, 116 kB; alle foto's grazend, deels geschat; 52/Havenstraat 1-2 en 60/Boteringeplaats 3-1 niet gebakken (westwand zonder bruikbare foto); straatdek ongewijzigd).
Ook: **Akerkhof plak 3: nr. 45, 43-1..7, 43, 41, 39 (noordwand), hoek Brugstraat 2 / Akerkhof 40 en westwand 36-40c (bankgebouw)** (`docs/panden/akerkhof-3.md`, `scripts/bake/akerkhof-3.mjs`; acht gevelknopen, ~13,1k driehoeken, 210 kB; 41/39 en zuidhelft van 36-40c geschat; opschriften The Outlet, Van der Velde, Wereldburgers, doppio; geen straatdekwijziging).
Ook: **Brugstraat plak 3: nr. 21 en 19 (winkelgalerij Huurman 1909 met granieten pilaren), 17 (Cave Oporto), 15 (stenen poort) en 22 (Roka)** (`docs/panden/brugstraat-3.md`, `scripts/bake/brugstraat-3.mjs`; vijf gevelknopen, ~7,1k driehoeken, 129 kB; 18 en 20 niet gebakken (geen bruikbare foto); alle foto's schuin (40–60°), deels geschat; straatdek: de BGT-erfstrook voor de galerij is nu klinker i.p.v. groen).
Ook: **Oosterstraat plak 4: nr. 39 (Vive la Vie), 37, 35, 38 (Vrind), 30, 28 en 26 (KokoToko)** (`docs/panden/oosterstraat-4.md`, `scripts/bake/oosterstraat-4.mjs`; zeven gevelknopen, ~12,2k driehoeken, 213 kB; alle foto's schuin, verdiepingen en vensters deels geschat; opschriften 37/35/30/28 uit OSM 2026; geen straatdekwijziging).
Ook: **Turfsingel plak 2: nr. 14, het tankstationpaviljoen 16-aa/Reitdiepskade 1 en de rij 15, 13, 11, 9, 7** (`docs/panden/turfsingel-2.md`, `scripts/bake/turfsingel-2.mjs`; acht gevelknopen, ~4,9k driehoeken, 108 kB; alle foto's schuin, verdiepingen deels geschat; geen opschriften; geen straatdekwijziging).
Ook: **Turfsingel plak 6: nr. 39 (gele stuc), 41/28-5 (bakstenen rij), 47 (gestuct bedrijfspand 1880), 49, 66, 68, 70 (tuitgevels Bouma-complex 1937)** (`docs/panden/turfsingel-6.md`, `scripts/bake/turfsingel-6.mjs`; zeven gevelknopen, ~6,4k driehoeken, 122 kB; alle zeven BAG-panden gebakken; 47 uit Commons 2010, 66-70 schuin gezien en grotendeels geschat; straatdek ongewijzigd).
Ook: **Gedempte Zuiderdiep plak 12: nr. 73 (Chaplin's Pub), 75, 77, 79, 81, 83 (art deco) en 85 (café Toet)** (`docs/panden/gedempte-zuiderdiep-12.md`, `scripts/bake/gedempte-zuiderdiep-12.mjs`; zeven gevelknopen, ~11,2k driehoeken, 183 kB; alle zeven gebakken; 83 en 85 frontaal gezien, 73–77 grazend en deels geschat; opschriften Chaplin's Pub, kapsoones, GINO, TOET; straatdek ongewijzigd).
Ook: **Hoge der A plak 4: nr. 14, 13, 12, 11 (met ingangsnis), 10 (met steegje) en 9** (`docs/panden/hoge-der-a-4.md`, `scripts/bake/hoge-der-a-4.mjs`; acht gevelknopen, ~7,6k driehoeken, 143 kB; 14, 13, 12, 9 frontaal gezien, 11 en 10 deels geschat; trappen als één massief profiel (`treden()`), glb-coplanar 11 m²; geen opschriften; straatdek ongewijzigd).
Ook: **Hoge der A plak 5: nr. 8, 7, 6, 2 (Café De Sigaar), 1a-1d en het hoekpand met de Brugstraat (The Society Shop)** (`docs/panden/hoge-der-a-5.md`, `scripts/bake/hoge-der-a-5.mjs`; acht gevelknopen, ~13,5k driehoeken, 222 kB; 7 en 6 frontaal/gerectificeerd, 8 deels, 2, 1a-1d en de hoek grotendeels geschat uit RCE 1960 en Mapillary 2020; opschriften CAFÉ DE SIGAAR, THE SOCIETY SHOP, HOOGE DER A, EEM; glb-coplanar 4,6 m²; straatdek ongewijzigd).

Ook: **Oude Boteringestraat plak 3: nr. 27 (gele stuc, rijksmonument), 29, 30, 32 (grijsgroene stuc), 34 (pilasters en fronton) en 38 (Renaissance-Gerechtsgebouw met streepwerk)** (`docs/panden/oude-boteringestraat-3.md`, `scripts/bake/oude-boteringestraat-3.mjs`, hulpjes `scripts/bake/gevelFoto.mjs`; zes gevelknopen, ~10,6k driehoeken, 158 kB; 27 en 32 frontaal gezien, 29 en 38 schuin, 30 en 34 grotendeels geschat; glb-coplanar 4,6 m²; straatdek ongewijzigd).
Ook: **Oude Boteringestraat plak 4: nr. 37 (SRC Reizen), 39, 40, 41 (philip elchers), 42 (monument) en 43 (Hotel Halbert)** (`docs/panden/oude-boteringestraat-4.md`, `scripts/bake/oude-boteringestraat-4.mjs`; zes gevelknopen, ~7,5k driehoeken, 137 kB; 37, 41, 42, 43 frontaal gezien, 39 en 40 grotendeels geschat; opschriften SRC, philip elchers, HOTEL HALBERT; glb-coplanar 1,6 m²).
Ook: **Oude Boteringestraat plak 5: nr. 44 (herenhuis 1791, olijfgroene omlijstingen, RUG), 46, 48, 50 (drie traveeën, crème omlijst), 45 en 51 (café De Witte Wolf)** (`docs/panden/oude-boteringestraat-5.md`, `scripts/bake/oude-boteringestraat-5.mjs`; zes gevelknopen, ~9,1k driehoeken, 149 kB; 44, 50, 51 frontaal/schuin gezien, 45, 46 en 48 grotendeels geschat; opschrift De Witte Wolf; glb-coplanar 0,5 m²).
Ook: **Oude Boteringestraat plak 7: nr. 65, 67, 69 (Pausgang), 62, 64 (boogdoorgang, SPAAK-vlag) en 68** (`docs/panden/oude-boteringestraat-7.md`, `scripts/bake/oude-boteringestraat-7.mjs`; zes gevelknopen, ~4,1k driehoeken, 95 kB; alle gevels grazend gezien (Mapillary 2020-21), traveeën en kleuren geschat; opschrift SPAAK; glb-coplanar 0 m²).
Ook: **Zwanestraat plak 2: nr. 29, 25, 9 (noordkant) en 28, 26, 2-4 (zuidkant)** (`docs/panden/zwanestraat-2.md`, `scripts/bake/zwanestraat-2.mjs`, hulpjes `scripts/bake/zwanestraatKit.mjs`; zes gevelknopen, ~13,1k driehoeken, 196 kB; 25, 9, 28, 26 van Commons-foto's, 29 en 2-4 geschat; opschriften Ugly Duck, Bakkerscafé, Cledingraad; glb-coplanar 1,8 m²).
Ook: **Zwanestraat plak 3: nr. 1-1 (hoek, zuid- en oostgevel met topgevel 1891), 1, 3, 5, 7 (noordkant) en 2-2, 2-3 (zuidkant)** (`docs/panden/zwanestraat-3.md`, `scripts/bake/zwanestraat-3.mjs`; acht gevelknopen, ~11,2k driehoeken, 192 kB; 1-1 en 1 van Commons 56998679, 3/5/7/2-2/2-3 geschat; opschriften Salsa Shop, de Prins, One More Chapter, Kosa Dome; glb-coplanar 2,3 m²).

Ook: **Akerkhof plak 1: nr. 5 (1949), 9, 11 (Claudia Sträter), 13 (Sissy-Boy), 15 (Junior Shop) en 17 (halsgevel 1733, Apotheek Venema)** (`docs/panden/akerkhof-1.md`, `scripts/bake/akerkhof-1.mjs`, hulpjes `scripts/bake/akerkhofKit.mjs`; zes gevelknopen, ~10,5k driehoeken (letters ~4k), 180 kB; 11, 15, 17 frontaal uit Commons (CWKramer 2010), 13 schuin, 9 en 5 geschat; opschriften claudia sträter, SISSY-BOY, JUNIOR SHOP, Apotheek Venema; glb-coplanar 0,36 m²; straatdek ongewijzigd). Vervangt het besluit "niet bakken" van 2026-12-19.
Ook: **Akerkhof plak 2: nr. 19a/b, 21 (summum), 23 (STATE OF ART), 25, 33/35 (Bakker de Rappe, trapgevel 1890) en 37 (Hugo Boss)** (`docs/panden/akerkhof-2.md`, `scripts/bake/akerkhof-2.mjs`; zes gevelknopen, ~8,8k driehoeken, 159 kB; alleen 33/35 frontaal gezien, 21 en 23 uit Mapillary 2024, 19, 25 en 37 grotendeels geschat; BAG-hoogtes van 23 en 37 kloppen niet met de foto's; glb-coplanar 0,26 m²; straatdek ongewijzigd).
Ook: **Akerkhof plak 4 (zuidwand): nr. 30 (koetshuis 1897, Stadswerkplaats), 28, 26, 24, 20 (Hof van Holland) en 18 (Dumo)** (`docs/panden/akerkhof-4.md`, `scripts/bake/akerkhof-4.mjs`; zes gevelknopen, ~7,8k driehoeken, 132 kB; 30 frontaal van Commons (14 m), 28 voor ± 60 % gezien, 26/24/20/18 geschat uit dashcambeelden; kleur gemeten met `fotokleur.mjs`; coplanair 0,19 m²).
Ook: **Akerkhof plak 4b: nr. 22 (De Globe, voormalig klooster, hoek Schoolholm) en 32/34 (hoekpand Lente Verswaren)** (`docs/panden/akerkhof-4b.md`, `scripts/bake/akerkhof-4b.mjs`; vijf gevelknopen, ~7,5k driehoeken, 115 kB; 22 oost frontaal van Commons (8,4 m), 22 west schuin, 32/34 deels gezien en geschat; coplanair 0,07 m²). NB: "Akerkhof 34" in akerkhof-3 is de Commons-bestandsnaam.
Ook: **Akerkhof plak 5 (oosthoek): nr. 16, 14, 12, 10 (met het Poortje van 1683), 8 (Hanx) en 6 (Capricio)** (`docs/panden/akerkhof-5.md`, `scripts/bake/akerkhof-5.mjs`; zes gevelknopen, ~6,8k driehoeken, 131 kB; alleen de begane grond schuin gezien (Mapillary 2018/2020), 14 en 12 en alle verdiepingen geschat; coplanair 0,01 m²).

Ook: **Brugstraat plak 2: nr. 12 (Albert Heijn, getrapte topgevel), 16 (gele pleistergevel), 14 (rode baksteen, roze pui), 10 en noordwand 11 (zwarte pui, Broodje van Eigen Deeg) en 13 (De Beren)** (`docs/panden/brugstraat-2.md`, `scripts/bake/brugstraat-2.mjs`; zes gevelknopen, ~8,8k driehoeken, 149 kB; 12 en 16 frontaal gezien (Commons 2017), 14/10/11/13 schuin en deels geschat; AH zit in BAG 12, niet 14; glb-coplanar 0,48 m²; straatdek ongewijzigd).

Ook: **Peperstraat plak 4: nr. 27 (Pitchers Bar), 29 (Copas), 31, 33/35, 37/39 en het Pepergasthuis (Peperstraat 22: poortje van 1640 met bekroning 1743 en de lange gepleisterde westgevel)** (`docs/panden/peperstraat-4.md`, `scripts/bake/peperstraat-4.mjs`; zeven gevelknopen op zes BAG-panden, ~7,2k driehoeken, 136 kB; poortje frontaal gezien (Commons 1787445), 29/31/33 schuin (Mapillary 2018), 27 en 37/39 geheel geschat; glb-coplanar 0,9 m²; straatdek ongewijzigd).
Ook: **Oosterstraat plak 7 (hoek Grote Markt): nr. 5 (Hasret), 3 (Gustatio), 2/4 (hoek Poelestraat 1 met toren, Pearle), 6 (Optiek Magnifiek), 8 (Hartendief) en 10** (`docs/panden/oosterstraat-7.md`, `scripts/bake/oosterstraat-7.mjs`, `huisKit.mjs` kreeg de optie `zones`; acht gevelknopen, ~10,1k driehoeken, 190 kB; 5 en 3 frontaal, 2/4 schuin, 6/8 schuin en 10 van ver, deels geschat; glb-coplanar 0,63 m²; straatdek ongewijzigd).
Ook: **Noorderhaven plak 2: nr. 7 (De Drie Pijlers), 9 (klokgevel), 11 (Anno 1623) en 8, 10, 12** (`docs/panden/noorderhaven-2.md`, `scripts/bake/noorderhaven-2.mjs`; zes gevelknopen, ~4,3k driehoeken, 93 kB; 12, 10, 7, 9 frontaal gezien (Commons), 8 en 11 schuin; daken geschat; glb-coplanar 0,23 m²; geen opschriften; straatdek ongewijzigd).
Ook: **Noorderhaven plak 3: nr. 14, 16a, 16/18, 20 (zuidwand) en 13, 15 (noordwand)** (`docs/panden/noorderhaven-3.md`, `scripts/bake/noorderhaven-3.mjs`; zes gevelknopen, ~4,0k driehoeken, 94 kB; 14 en 20 frontaal gezien (Commons 2017), 13 en 15 schuin, 16a/16/18 alleen als buurpand (±1,5 m) gezien en grotendeels geschat; geen neutraal wb-vak, hexen bewolkt/zon zonder wb; glb-coplanar 1,0 m²; geen opschriften; straatdek ongewijzigd).
Ook: **Noorderhaven plak 4: nr. 17, 19/21 (Pakhuis Engeland, opschrift ENGELAND), 23 (rijksmonument 1729, westelijke 9,6 m) en 22a, 30(?), 32 (zuidwand)** (`docs/panden/noorderhaven-4.md`, `scripts/bake/noorderhaven-4.mjs`; zes gevelknopen, ~6,4k driehoeken, 118 kB; Engeland frontaal (kleur met `--zon --wb` op het witte bord), 17 en 23 schuin, 22a/32 deels, BAG 0014100010944628 (adres onbekend, ligt naast 32) geheel geschat; glb-coplanar 0,06 m²; straatdek ongewijzigd).
Ook: **Noorderhaven plak 7: nr. 48 (crème stuc, spitse topgevel, oker kozijnen), 50 (kunsthandel Peter ter Braak, tuitgevel 1939), 52, 54 en 45 (erker met klok, olijfgroene kozijnen)** (`docs/panden/noorderhaven-7.md`, `scripts/bake/noorderhaven-7.mjs`; vijf gevelknopen, ~6,2k driehoeken (letters ~1,9k), 110 kB; 48 frontaal, 50 en 45 schuin, 52 en 54 zonder foto geheel geschat; BAG …916575 (nr. 41) stond al in zoutstraat-1; kleuren met `--zon --wb`; glb-coplanar 1,0 m²; straatdek ongewijzigd).
Ook: **Noorderhaven plak 8: nr. 56 (hoek 5e Drift, oranjerood met crème zijgevel), 58, 47 (autostalling), 49, 51 en 61 (crème baksteen 1927)** (`docs/panden/noorderhaven-8.md`, `scripts/bake/noorderhaven-8.mjs`; zeven gevelknopen, ~5,2k driehoeken, 103 kB; 56 uit Commons (sRGB-profiel eerst omzetten!), 47/49/51/61 grazend uit Mapillary 2020, 58 geheel geschat; glb-coplanar 0,6 m²; straatdek ongewijzigd).

## Bewaker: dubbele vlakken in het GLB
`npm run check:glb-coplanar` (of `node scripts/glb-coplanar.mjs public/models/<pand>.glb --top=15`) meet coplanaire, overlappende vlakken binnen elk pand (z-fighting), per node (een plak-GLB bevat meerdere panden in eigen assen). Na een bake: nieuwe overlap boven ~1 m² nalopen (`--fail=1`). Overlap met de BAG-schil of de grond valt hierbuiten: `scripts/coplanar-check.mjs`.

### `gevel()` — uitsteek gecapt (straatklein)
`gevel()` staat in `scripts/bake/pandData.mjs` (niet in `kit.mjs`). De uitsteek van een getrapte gevel (`gevelUitsteek`) is nu gecapt op `MAX_UITSTEEK` = 1 m: een niet-convexe BAG-footprint zette een vleugel 13 m naar buiten (poststraat-1). Test: `tests/gevelUitsteek.test.js`. Bestaande GLB's zijn **niet** opnieuw gebakken; bij een volgende bak van een pand met een trapgevel >1 m kan het model iets verschuiven (poststraat-1 nakijken).
Ook: **Hardewikerstraat plak 2: nr. 13, 15, 17 (monument 1450), 19 (monument 1700), 21a en 23** (`docs/panden/hardewikerstraat-2.md`, `scripts/bake/hardewikerstraat-2.mjs`; zes gevelknopen, ~5,2k driehoeken, 103 kB; alle foto's Mapillary 2018 schuin (17 ook Commons frontaal), verdelingen deels geschat; glb-coplanar 1,7 m²; geen opschriften; straatdek ongewijzigd).
Ook: **Hardewikerstraat plak 3: nr. 25a, 25, 27, 33 en 10-40 (voor- en oostgevel)** (`docs/panden/hardewikerstraat-3.md`, `scripts/bake/hardewikerstraat-3.mjs`; zes gevelknopen, ~6,7k driehoeken, 118 kB; crème 25/25a geschat (overbelicht), raster 10-40 geschat; glb-coplanar 0,4 m²; straatdek ongewijzigd).
Ook: **Noorderhaven plak 5: nr. 31, 29, 25 (noordwand, alleen de voorgevel van BAG 935165 = 25 + 27-x) en 34 (rijksmonument 1643, pilastergevel), 36, 38 (zuidwand)** (`docs/panden/noorderhaven-5.md`, `scripts/bake/noorderhaven-5.mjs`; zes gevelknopen, ~4,7k driehoeken, 99 kB; 34/36/38 uit Commons, 31/29/25 alleen grazend (Mapillary 2020) en grotendeels geschat; geen opschriften; glb-coplanar 2,3 m²; straatdek ongewijzigd).
Ook: **Noorderhaven plak 6: nr. 40 (ANTIQUITEITEN), 42, 44, 46 (zuidwand) en 37, 39 (noordwand)** (`docs/panden/noorderhaven-6.md`, `scripts/bake/noorderhaven-6.mjs`; zes gevelknopen, ~6,9k driehoeken (letters ~2,7k), 125 kB; 40 en 37 frontaal uit Commons, 39 grazend (Mapillary 2020, CANNABIS LIGHT SHOP), 42 en 46 grotendeels, 44 geheel geschat (geen foto); zuidwandkleuren gemeten met `--schaduw`; glb-coplanar 0,7 m²).
Ook: **Gedempte Zuiderdiep plak 13: nr. 89, 91, 93, 95 (Nieuwstad 44, Fietsverhuur Groningen), 99 en 101** (`docs/panden/gedempte-zuiderdiep-13.md`, `scripts/bake/gedempte-zuiderdiep-13.mjs`; zes gevelknopen, ~6,0k driehoeken, 116 kB; alle foto's grazend, kleuren 89/99/101 gemeten (`--zon`), 95 geschat (klemt), 91/93 geschat; opschrift FIETSVERHUUR GRONINGEN; straatdek ongewijzigd).
Ook: **Gedempte Zuiderdiep plak 14: nr. 103/105, 109, 113 (klimop), 117 (Veilinghuis Klinkhamer), 121 (ModieS) en 123** (`docs/panden/gedempte-zuiderdiep-14.md`, `scripts/bake/gedempte-zuiderdiep-14.mjs`; zes gevelknopen, ~8,7k driehoeken, 149 kB; 113 en 123 frontaal van Commons 2013, 109 geschat; opschriften VEILINGHUIS KLINKHAMER, ModieS, TATTOO; straatdek ongewijzigd).
