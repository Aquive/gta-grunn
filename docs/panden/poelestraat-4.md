# Poelestraat 26a, 39, 40, 41, 43 en 44 (plak 4)

Dit model is gebakken volgens `docs/panden.md`: het script `scripts/bake/poelestraat-4.mjs` maakt `public/models/poelestraat-4.glb`.
Het gaat om:
- noordwand: 26a (naast 24, aan de kant van het Poeleplein), 40 (hoek Schoolstraat) en 44;
- zuidwand: 39, 41 en 43 (ten oosten van de hoek Achter de Muur).

**Geen echte merknamen of logo's** (projectregel). Op de foto's staan een krantentitel (26a), een kapperszaak met naam (40), een Japans restaurant met naam en biermerk (39/41) en een tatoeagezaak (45, buur van 43). In het model staan alleen generieke opschriften: KRANT (26a), KAPPER (40, verticaal op het hoekbord), EETCAFÉ (39), SUSHI en BAR & RESTAURANT (41). 43 en 44 hebben geen opschrift.

**BAG ↔ gevels.** Gecontroleerd met de footprints in `public/city.json`, de 3D BAG-hoogtes, de huisnummers op de foto's en de buren op elke foto. Op 26a staat '28' op de deur; dat is adres 28-2 van dit BAG-pand. Op 43 staat '43/43a' naast het rolluik.

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `p26a-voor` | 0014100010938855 (26a, 28-2, Nieuwe Markt 15c–f) | Beige gepleisterde lijstgevel met schijnvoegen, twee assen, donkere kozijnen, crème kroonlijst. Crème houten pilasterpui met vier pilasters en een fries met opschrift. Middendeur met rooster; rechts de deur van nr. 28 onder een smalle baksteenstrook. | 6,3 m | Commons 'LG-Groningen- Poelestraat 28.JPG' (schuin van zuidwest) |
| `p40-voor` | 0014100010933685 (40, 40a, Schoolstraat 1b) | Crème hoekrisaliet met afgeronde hoek en een crème eindrisaliet, elk met een hoge okergele winkelpui op een grijze plint. Daartussen rode baksteen van vier assen (deur, twee vensters, dubbele deur) met crème segmentkappen, consolefries en kroonlijst. Zwarte dakopbouw, rood hoekbord. | 16,45 m | Commons 'LG-Groningen- Poelestraat 40.JPG' (schuin van zuidwest); '40 - 1', '- 2' en '- 3' voor details |
| `p40-west` | 0014100010933685 | Westgevel van de hoekrisaliet: twee vensters, okergele pui. | 4,1 m | Commons 'LG-Groningen- Poelestraat 40 - 2.JPG' |
| `p39-voor` | 0014100010958768 (39, 39a, 39b, 39b-1, Achter de Muur 10-30) | Wit gepleisterd laag pand: één verdieping met drie vensters, kroonlijst, rood pannendak met witte dakkapel. Pui met witte kozijnen en groene luifel. | 5,1 m | rand van 'LG-Groningen- Poelestraat 41.JPG' en 'Groningen Poelestraat 37.JPG' |
| `p41-voor` | 0014100010941775 (39c, 41a) | Functionalisme (gemeentelijk monument): rode baksteen, twee erkers met elk een los venster ernaast, glazen bovenverdieping van 5 × 3 ruiten en een lagere schouder aan de oostkant. Groene luifel, rode neonletters. | 6,7 m | Commons 'LG-Groningen- Poelestraat 41.JPG' (frontaal van onder) |
| `p43-voor` | 0014100010958769 (43, 43a, 45-5) | Westhelft van een dubbel pand met 45. Paarsbruine baksteen, drie assen, rondgesloten vensters met witte omlijstingen en kuiven, witte kroonlijst met tandlijst. Witte pui met rolluik, grijze uithangplaat en een etalage met rode afgeronde lijst. | 6,5 m | Commons 'LG-Groningen- Poelestraat 43-45.JPG' (frontaal) |
| `p44-voor` | 0014100010958701 (44, 44a) | Grijze neorenaissance halsgevel (gemeentelijk monument) met donkere sierstukken, voluten, pinakels en een bekroning met pirondel; rode kozijnen. Witte pui met glazen winkelwand. | 6,5 m | Commons '20120414 Poelestraat 44 Groningen NL.jpg' (frontaal, perspectiefgecorrigeerd) |

**Afwijkingen van de straatref-spec.** `public/straatref/poelestraat.json` is niet aangepast. Alle zes rijen waren geschat ("geen beeld bekeken"):
- **26a (938855):** de spec noemt een "crème pand met donkere pui". Het is beige-grijs pleister met een *crème* pilasterpui. De donkere pui ernaast hoort bij 24.
- **40 (933685):** de spec noemt "pleister #e0d8c2". Alleen de twee risalieten zijn gepleisterd; het middendeel is rode baksteen. Op de foto van 44 is ook de zijgevel langs de steeg rode baksteen, maar de generatorschil toont hem crème (zie zorgen).
- **39 (958768):** de spec noemt "baksteen #7a4a3a, lijst". Het is wit pleister met een dakkapel.
- **41 (941775):** baksteen klopt, maar het is een functionalistische gevel met erkers en een glazen bovenverdieping.
- **43 (958769):** de spec noemt "goot 3,9 m, plat". De gevel heeft drie bouwlagen; de kroonlijst ligt op ~10,8 m, zoals de 3D BAG aan de voorkant aangeeft.
- **44 (958701):** de spec noemt "baksteen, lijst". Het is een grijs gepleisterde halsgevel.

**Steeg tussen 40 en 44.** Tussen het oosteinde van 40 (x = 338,3) en 44 (x = 342,2) ligt geen BAG-pand. Op de foto's is dat een steeg met een hek. Daar is niets opgevuld.

## Bronnen

Alleen vorm- en kleurreferentie. De bestanden staan lokaal in `.cache/panden/poelestraat-4/ref/` (niet in git, niet in het spel).

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons 'LG-Groningen- Poelestraat 28.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | N, schuin van zuidwest | maten 26a; standpunt 1 |
| Commons 'LG-Groningen- Poelestraat 40.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | NO, schuin op de hoek | maten 40; standpunt 2 |
| Commons 'LG-Groningen- Poelestraat 40 - 1.JPG', '- 2', '- 3' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | N / NO | hoek, westgevel, baksteendeel |
| Commons 'LG-Groningen- Poelestraat 41.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | Z, frontaal van onder | 41, rand 39 en 43; standpunt 5 |
| Commons 'LG-Groningen- Poelestraat 43-45.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | Z, frontaal | maten 43; standpunt 3 |
| Commons '20120414 Poelestraat 44 Groningen NL.jpg' (Wutsje) | CC BY-SA 3.0 | 2012-04-14 | N, frontaal, perspectiefgecorrigeerd | maten 44; standpunt 4 |
| Commons 'Groningen Poelestraat 37.JPG' (CWKramer) | CC BY-SA 3.0 NL | 2010 | ZO | rand van 39 (dakkapel, verdieping) |
| Commons 'LG-Groningen- Poelestraat 30.JPG' en '47.JPG' (Effeietsanders), 'Groningen Poelestraat 38.JPG' (CWKramer), 'Poeleplein, Groningen 1445.jpg' (C messier, CC BY-SA 4.0) en twee WK-2010-foto's (Wutsje) | CC BY-SA 3.0 / 4.0 | 2010–2016 | divers | alleen gekeken |
| Mapillary 484445919471286 en 335882401224404 (ankeric) | CC BY-SA 4.0 | 2018-09-04 | N / W | alleen gekeken (buur Concerthuis; 26a staat er niet op) |
| 3D BAG-schil (`buildings.bin`) | CC BY 4.0 | — | — | goot- en tophoogtes |

**Werkwijze maten.**
- Per foto is de camerapose opgelost uit gevelhoeken: de BAG-breedte op de grond en de goot uit de 3D BAG. Bij 26a telt ook de puilijst als gemeenschappelijke hoogte; bij 40 de hoek, het oosteinde en de westgevel.
- De restfout is 6 px (26a), 15 px (43) en 19 px (40). Daarna is elk kenmerk teruggeprojecteerd op het gevelvlak.
- **41:** de pose gaf geen eenduidige oplossing. De hoogtes komen uit een projectieve schaal op de gevelas: grond 0, schouder 12,1 m (3D BAG), puilijst 3,7 m (geschat). De breedtes zijn lineair tussen de gevelranden afgelezen.
- **44:** de foto is perspectiefgecorrigeerd en rechtstreeks op de BAG-breedte geschaald (107 px/m).
- Hulpscript: `solve.mjs` in de scratchpad (`poelestraat-4/`), een kopie uit plak 3 met een grens op de rolhoek. Het staat niet in de repo.

## Standpunten

```standpunten
1 foto:panden/poelestraat-4/ref/c-p26-43.jpg campos=244.35,2.22,122.70 look=251.70,3.81,116.11 fov=47
2 foto:panden/poelestraat-4/ref/c-p40-43.jpg campos=317.40,1.65,118.02 look=322.40,3.65,109.59 fov=51.3
3 foto:panden/poelestraat-4/ref/c-p43-43.jpg campos=350.26,2.23,102.90 look=350.93,4.13,109.76 fov=62.7
4 foto:panden/poelestraat-4/ref/c-p44-43.jpg campos=347.84,5.84,111.51 look=345.38,5.84,101.82 fov=68
5 foto:panden/poelestraat-4/ref/c-p41-43.jpg campos=339.30,1.70,97.00 look=340.30,6.70,113.30 fov=52
```

Draai de vergelijking met `--extra "&kerstmarkt=0&date=2026-09-04"` (zomer).
- **Standpunt 3:** de opgeloste camera stond in pand 48. Hij is ~3 m naar voren geschoven, met een ruimere fov.
- **Standpunt 4:** de foto is perspectiefgecorrigeerd. Daarom een horizontale camera op 5,84 m hoogte, 10 m voor de gevel.
- **Standpunt 5:** geschat, want de pose was niet eenduidig. De camera staat in de steeg tussen 40 en 44; dat past bij de uitsnede van de foto.

**Gezien:**
- **26a:** de hele gevel en de pui (2013).
- **40:** de hele Poelestraatgevel, de hoek en de westgevel (2013); het baksteendeel ook frontaal en van dichtbij.
- **41:** de hele gevel en de pui (2013).
- **43:** de hele gevel en de pui (2013).
- **44:** de hele gevel (2012).
- **39:** de verdieping, de dakkapel en de luifel, telkens als rand van een foto.

**Geschat:**
- **39:** het aantal assen (drie), de verdiepings- en puihoogtes (3D BAG: goot 6,5–6,9 m, dakkapel 9,0 m) en de pui achter de luifel.
- **41:** de hoogtes (projectieve schaal, zie boven), de diepte van de erkers (0,45 m) en de ingang.
- **40:** de hoogte van de baksteenkroonlijst ten opzichte van de risalieten, de dakopbouw en de afgeronde hoek.
- **Algemeen:**
  - de daken achter de gevels;
  - de toestand na 2012/2013 (de puien kunnen veranderd zijn);
  - terugliggende puien zijn hooguit ~8 cm diep. Dieper verdwijnen ze achter de BAG-schil, die 12 cm achter het model staat.

**Kosten:** 14 869 driehoeken over 7 knopen, 1031 kB, +0 draw calls (dezelfde materiaalgroepen).

**Rondes** (bewaard in `.cache/panden/poelestraat-4/ronde1`–`ronde4`):
1. Eerste bouw op de opgeloste maten. Drie fouten:
   - de etalage van 43 zat verstopt in het pleistervlak;
   - de terugliggende winkelwand van 44 en de ingang van 41 lagen achter de BAG-schil, die daar de generatorpui toonde;
   - standpunten 1 en 5 stonden verkeerd.
2. De etalage van 43 staat vóór de gevel; de winkelwand van 44 en de ingang van 41 zijn ondieper. Standpunt 1 staat weer op de opgeloste pose: het verschil met de buur 24 komt door de schuine BAG-lijn van 24 (plak 3). Standpunt 5 staat nu in de steeg.
3. 40: de baksteen is donkerder, de kroonlijst van het baksteendeel ligt lager dan die van de risalieten, de consoles zijn kleiner en de zwarte dakopbouw is groter en staat verder naar voren. 26a is grijzer.
4. 40: de baksteen is nog donkerder (alleen standpunt 2 opnieuw).

Wat nog verschilt, zit vooral buiten de panden:
- generatorburen: Poelestraat 38/Schoolstraat ('Bouwman') is in het spel crème in plaats van rode baksteen; 45 en 48 zijn generatorgevels;
- terrassen, parasols en fietsen;
- de etalage-shader.

**Spawn-URL's:**
- 26a: `?x=255&z=117&date=2026-09-04&kerstmarkt=0`
- 40 (hoek Schoolstraat): `?x=318&z=115&date=2026-09-04&kerstmarkt=0`
- 39, 41, 43 en 44: `?x=342&z=108&date=2026-09-04&kerstmarkt=0`
- Vaste camera op 43: `?campos=350.26,2.23,102.90&look=350.93,4.13,109.76&fov=62.7&date=2026-09-04&kerstmarkt=0`
