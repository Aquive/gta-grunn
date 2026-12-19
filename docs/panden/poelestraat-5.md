# Poelestraat 45, 47, 48, 49/51, 50/52 en 54 (plak 5)

Dit model is gebakken volgens `docs/panden.md`: het script `scripts/bake/poelestraat-5.mjs` maakt `public/models/poelestraat-5.glb`.
Het gaat om het oostelijke einde van de straat, richting Poelebrug:
- zuidwand: 45, 47 en 49/51 (ten oosten van 43);
- noordwand: 48, 50/52 en 54 (ten oosten van 44).

**Opschriften: echte namen hersteld** (2026-12-19; via `scripts/bake/merk.mjs`): CAPPADOCIE op de rode luifel en van boven naar beneden op het groene uithangbord van 49/51 (gezien op de foto van 47), DE PIZZABAKKERS op de blauwe fries van 48 en WE LOVE HAIR op 50/52 (beide volgens OSM; niet op de foto's gelezen). 45, 47 en 54 hebben geen opschrift.

**BAG ↔ gevels.** Gecontroleerd met de footprints in `public/city.json`, de 3D BAG-hoogtes, de buren op elke foto en de volgorde van de gevels op de overzichtsfoto's.

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `p45-voor` | 0014100010923270 (45, 45-1 … 45b) | Oosthelft van het dubbele pand 43-45: paarsbruine baksteen, drie assen, rondgesloten vensters met witte omlijstingen en kuiven, witte kroonlijst met tandlijst (loopt door uit 43). Houten winkelpui met pilasters, puilijst, fries van verticale delen en een terugliggende ingang aan de westkant. | 6,24 m | Commons 'LG-Groningen- Poelestraat 43-45.JPG' (frontaal) |
| `p45-poort` | — (gat 45\|47, knoop bij 47) | Zwarte houten poort tot 2,5 m, erboven de donkere zijmuur van 47. | 1,4 m | Commons '… Poelestraat 47.JPG' |
| `p47-voor` | 0014100010917974 (47, 47a) | Rode baksteen, drie assen met schuiframen onder getoogde strekken, witte gootlijst, tentdak. Zwarte puilijst met witte regel en een rolluik. | 6,41 m | Commons 'LG-Groningen- Poelestraat 47.JPG' (schuin van noordwest) |
| `p47-strook` | — (gat 47\|49, knoop bij 47) | Grijze verticale houten delen met een grijze deur. | 1,4 m | idem |
| `p49-voor` | 0014100010913564 (49, 49a, 51) | West (5,3 m): baksteen met drie assen, witte fries en kroonlijst, snackbarpui met witte pilasters, crèmegele hoekpilaster, rode luifel en deur. Oost (2,1 m): smalle donkere baksteentravee met witte tweelichtsvensters en een houten pui. | 7,4 m | rand van de foto van 47 |
| `p48-voor` | 0014100010934620 (48, 48a … 48t, Gedempte Kattendiep 17b) | Wit gepleisterd, zeven assen, twee verdiepingen met hoge schuiframen, witte kroonlijst, mansardedak met drie dakkapellen. Donkere restaurantpui met blauwe fries, bakstenen penanten en een pannen luifel. | 13,24 m | rand van '20120414 Poelestraat 44 Groningen NL.jpg' (hoogtes), RCE 20094245 (1966, assen), 'Poelebrug naar Poelestraat.jpg' (2021) |
| `p48-poort` | — (gat 48\|50, knoop bij 48) | Smalle wit gepleisterde travee met één as en een kroonlijst op ~10,3 m. | 2,31 m | 'Poelebrug naar Poelestraat.jpg' (zeer schuin) |
| `p50-voor` | 0014100010944425 (50, 50a, 52) | Oranjerode baksteen, vijf assen met witte schuiframen, witte fries en kroonlijst met klossen, schilddak met twee kleine dakkapellen. Witte pui met fries, etalages en middeningang. Loopt 0,8 m door over het BAG-gat tot de regenpijp van 54. | 11,38 m (+0,8) | 'Poelebrug naar Poelestraat.jpg' (2021); RCE 20094248 (1969, frontaal) voor de pui-indeling |
| `p54-voor` | 0014100010934619 (54, 56a; rijksmonument 18667) | Paarsbruine baksteen, omlijste ingang met rondgesloten bovenlicht en kroonlijstje, drie vensters boven en twee beneden onder getoogde strekken, witte fries en kroonlijst met klossen, zadeldak met voorschild en een dakkapel met schoorsteen. | 5,85 m | Commons '20110529 Poelestraat 54 Groningen NL.jpg' (frontaal, perspectiefgecorrigeerd) |

**Afwijkingen van de straatref-spec.** `public/straatref/poelestraat.json` is niet aangepast. Vijf van de zes rijen waren geschat ("geen beeld bekeken"); alleen 54 had de RCE-omschrijving, en die klopt.
- **45 (923270):** het is de oosthelft van het blok 43-45, met dezelfde bovenbouw als 43 en een houten pui.
- **47 (917974):** rode baksteen met een tentdak en een rolluikpui.
- **49/51 (913564):** de BAG-gevel van 7,4 m bevat op de foto twee gevels: de snackbar (west, ~5,3 m) en een smalle donkere travee (oost, ~2,1 m). Die verdeling volgt uit de terugprojectie onder een scherpe hoek (±0,5 m).
- **48 (934620):** wit gepleisterd met een mansardedak, geen baksteen.
- **50/52 (944425):** oranjerode baksteen met vijf assen en een kroonlijst met klossen, die doorloopt in die van 54.

**BAG-gaten.** Elk gat heeft een eigen strookknoop. Een gat in een buurknoop opnemen kan niet, want de rooktest staat hooguit 1 m buiten de gevelbreedte toe. De stroken hebben een gevel tussen de BAG-hoeken van de buren (`gapGevel` in het script; dezelfde 12 cm uitschuiving als `gevel()`) en het BAG-id van de buur.
- 45|47 (357,2–358,6): poort.
- 47|49 (364,9–366,3): grijze houten strook.
- 48|50 (361,4–363,6): witte travee.
- 50/52|54 (0,8 m): opgenomen in `p50-voor`, want op de foto van 54 loopt de baksteen van 52 door tot de regenpijp.

## Bronnen

Alleen vorm- en kleurreferentie. De bestanden staan lokaal in `.cache/panden/poelestraat-5/ref/` (niet in git, niet in het spel). De straatref-index had voor deze plak geen beelden, en er staan geen Mapillary-beelden van dit deel van de straat in de cache. Alles komt van Wikimedia Commons.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons 'LG-Groningen- Poelestraat 43-45.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | Z, frontaal | maten 45; standpunt 1 |
| Commons 'LG-Groningen- Poelestraat 47.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | ZO, schuin van noordwest | maten 47, gaten 45\|47 en 47\|49, 49/51; standpunt 2 |
| Commons '20110529 Poelestraat 54 Groningen NL.jpg' (Wutsje) | CC BY-SA 3.0 | 2011-05-29 | N, frontaal, perspectiefgecorrigeerd | maten 54; standpunt 3 |
| Commons 'Groningen Poelestraat 54.jpg' (CWKramer) | CC BY-SA 3.0 NL | 2010-09-28 | N, frontaal | controle 54, buren 52 en hoek |
| Commons 'Poelebrug naar Poelestraat.jpg' (Hardscarf) | CC BY-SA 4.0 | 2021-12-22 | W, vanaf de Poelebrug | maten 50/52 en gat 48\|50, kleuren 48; standpunt 4 |
| Commons 'Voorgevel - Groningen - 20094248 - RCE.jpg' (A. J. van der Wal, RCE) | CC BY-SA 4.0 | 1969-02 | N, frontaal | indeling 50/52 (assen, pui) |
| Commons 'En verder, voorgevels overzicht - Groningen - 20094245 - RCE.jpg' (A. J. van der Wal, RCE) | CC BY-SA 4.0 | 1966-06 | NO | assen en dak van 48, gat 48\|50, 50/52, 54 |
| Commons '20120414 Poelestraat 44 Groningen NL.jpg' (Wutsje) | CC BY-SA 3.0 | 2012-04-14 | N, frontaal | rand van 48: hoogtes, luifel, pui |
| Commons 'Voorgevel - Groningen - 20094249 - RCE.jpg' (RCE 1969), 'Overzicht Poelestraat … 20092329/30/31 - RCE.jpg' (1980), 'Poelestraat vanuit het oosten.jpg', 'Poelestraat bij nacht.jpg' (Hardscarf), 'Poeleplein Stipo.jpg' (Stipo team, CC BY-SA 2.0), 'Groningen (NL) - panoramio.jpg' (Geert Budenaerts, CC BY 3.0) | CC BY-SA 4.0 / 2.0, CC BY 3.0 | 1969–2021 | divers | alleen gekeken |
| 3D BAG-schil (`buildings.bin`) | CC BY 4.0 | — | — | goot- en tophoogtes |

**Werkwijze maten.**
- **45:** de pose van de foto 43-45 komt uit plak 4 (gevelhoeken van 43, goot 10,8 m, restfout 15 px). De kenmerken van 45 zijn teruggeprojecteerd op het vlak van 45. De bovenbouw is gelijkgetrokken met 43: dezelfde kroonlijst en dezelfde vensterhoogtes.
- **47:** de pose is opgelost uit de vier gevelhoeken van 47 en de oosthoek van 45 (grond en puilijst), met de goot vrij. Uitkomst: goot 10,2 m, restfout 7 px.
- **49/51:** teruggeprojecteerd met de pose van 47. Het pand ligt op ~25 m onder een scherpe hoek, dus de breedtes zijn ±0,5 m.
- **54:** de foto is perspectiefgecorrigeerd en rechtstreeks geschaald: 87,7 px/m op 600 px breed, grond op y = 925 px.
- **50/52 en gat 48|50:** de pose van 'Poelebrug naar Poelestraat' is opgelost uit zeven vensterhoeken van 54 (maten van de frontale foto) en de bovenkant van het metselwerk van 50/52 (uitkomst 7,05 m). Restfout 3,4 px.
- **48:** de hoogtes komen van de rand van de foto van 44 (perspectiefgecorrigeerd, 74 px/m): vensters 4,4–6,6 m en 7,6–9,8 m, kroonlijst 10,9–11,9 m (3D BAG: goot 11,8 m, top 14,4 m). Een pose uit de RCE-foto van 1966 gaf geen bruikbare oplossing (restfout 21 px). De zeven assen zijn daarom gelijkmatig over de BAG-breedte verdeeld.
- Hulpscripts staan in de scratchpad (`poelestraat-5/`): `solve.mjs` (kopie uit plak 4) en de invoer `c45/c47/c49/cb/cg.json`. Ze staan niet in de repo.

## Standpunten

```standpunten
1 foto:panden/poelestraat-5/ref/c-p45-43.jpg campos=350.26,2.23,102.90 look=350.93,4.13,109.76 fov=62.7
2 foto:panden/poelestraat-5/ref/c-p47-43.jpg campos=349.72,1.67,101.34 look=357.43,3.15,107.54 fov=58.3
3 foto:panden/poelestraat-5/ref/c-p54-43.jpg campos=381.02,4.85,105.55 look=378.36,4.85,93.85 fov=50.8
4 foto:panden/poelestraat-5/ref/c-brug-43.jpg campos=406.50,1.60,103.55 look=396.54,2.48,103.59 fov=47.1
```

Draai de vergelijking met `--extra "&kerstmarkt=0&date=2026-09-04"` (zomer).
- **Standpunt 1:** hetzelfde als standpunt 3 van plak 4. De opgeloste camera staat in pand 48 en is ~3 m naar voren geschoven.
- **Standpunt 2:** de opgeloste camera (344,7 / 97,3) stond in pand 44. Hij is 6,5 m langs de kijkrichting naar voren geschoven, met een ruimere fov (42,9° → 58,3°). Daardoor is het tentdak van 47 vanaf hier minder te zien dan op de foto.
- **Standpunt 3:** de foto is perspectiefgecorrigeerd. Daarom staat de camera horizontaal op 4,85 m hoogte, 12 m voor de gevel.
- **Standpunt 4:** de opgeloste camera (409,9, h 1,0) stond in het spel achter de brugleuning. Hij is 3,4 m naar het westen geschoven, met een smallere fov.
- De staande foto's (47, 54) zijn met grijze zijbanden op 4:3 gebracht. 'Poelebrug' (3:2) heeft grijze banden boven en onder; daar is de fov op aangepast.

**Gezien:**
- **45:** de hele gevel en de pui (2013).
- **47:** de hele gevel, de pui en het dak (2013, schuin).
- **54:** de hele gevel, de dakkapel en de schoorsteen (2010 en 2011).
- **50/52:** de gevel, de kroonlijst, het dak en de fries van de pui (2021, schuin, avond); de indeling ook frontaal (1969).
- **49/51:** de westelijke snackbargevel, schuin (2013).
- **48:** de westrand (2012), het geheel ver weg (2021) en schuin (1966).

**Geschat:**
- **48:** het aantal assen en de plaats ervan (zeven, gelijk verdeeld), de dakkapellen (naar 1966) en de pui-indeling.
- **49/51:** de oostelijke travee (2,1 m), de pui achter de luifel en de hoogtes (±0,3 m).
- **Gat 48|50:** de begane grond.
- **50/52:** de pui-indeling (naar 1969), de dakkapellen en de kleur van de baksteen (de foto is in avondlicht).
- **Algemeen:**
  - de daken achter de gevels;
  - de toestand na 2011/2013 (de puien kunnen veranderd zijn);
  - terugliggende delen zijn hooguit ~8 cm diep.

**Kosten:** 13 591 driehoeken over 9 knopen (6 gevels en 3 stroken), 894 kB, +0 draw calls (dezelfde materiaalgroepen).

**Rondes** (bewaard in `.cache/panden/poelestraat-5/ronde1`–`ronde3`):
1. Eerste bouw op de opgeloste maten. 45 sloot direct goed aan op 43. Drie fouten:
   - de deur van 54 zat dichtgemetseld: het gat in de muurplaat liep onder de plaat door en werd genegeerd;
   - de klossen van de kroonlijsten waren te hoog, zodat ze op een balustrade leken;
   - de daken waren te licht, en standpunt 4 stond achter de brugleuning.
2. De deur en het bovenlicht van 54 zijn zichtbaar; de kroonlijsten hebben een fries met kleine klossen; de dakkapel van 54 staat op de kroonlijst; alle daken zijn donkerder; de baksteen van 47 is bruiner. Standpunt 4 staat op de brug.
3. De baksteen van 54 is donkerder en standpunt 4 is bijgesteld.

Wat nog verschilt, zit vooral buiten de panden:
- het witte hoekpand oostelijk van 54 (0014100010934618) is in het spel een generatorgevel van rode baksteen met een echte restaurantnaam;
- de zuidwand oostelijk van 49/51 (944498, 927728 en 55) bestaat uit generatorgevels;
- straatmeubilair, de bomen en de brugleuning bij standpunt 4.

**Spawn-URL's:**
- 45 en 47: `?x=356&z=106&date=2026-09-04&kerstmarkt=0`
- 49/51 en 48: `?x=362&z=104&date=2026-09-04&kerstmarkt=0`
- 50/52 en 54: `?x=374&z=101&date=2026-09-04&kerstmarkt=0`
- Vaste camera op 54: `?campos=381.02,4.85,105.55&look=378.36,4.85,93.85&fov=50.8&date=2026-09-04&kerstmarkt=0`
- Vanaf de Poelebrug: `?campos=406.50,1.60,103.55&look=396.54,2.48,103.59&fov=47.1&date=2026-09-04&kerstmarkt=0`

**Echte namen ronde 2 (2026-12-19):** naamcontrole (foto vs OSM), gezien/geschat per naam: tabel *Echte namen, ronde 2* in `docs/panden.md`.
