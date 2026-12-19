# Oosterstraat, plak 1: nr. 57, 59, 61, 65 (westwand) en 56, 58–110 (oostwand)

Gebakken volgens `docs/panden.md`: `scripts/bake/oosterstraat-1.mjs` → `public/models/oosterstraat-1.glb` (acht gevelknopen op zes
BAG-panden). Spawn: zie onder.

## Standpunten

```standpunten
1 mapillary:3950543568354569 yaw=-1.2
2 mapillary:240990064461870
3 mapillary:908634866371895
```

Draai met vite `--url http://localhost:5381/`. Camerapose = OpenSfM-pose uit `.cache/mapillary/meta-diepenring.json`; alleen bij
standpunt 1 bijgesteld (yaw −1,2°, met een draadmodel van de BAG-gevels in de foto bepaald). De pose wijkt bij 2 en 3 nog een paar
meter af (Mapillary-drift): de maten zijn dus uit de BAG-breedtes en de verhoudingen op de foto's gehaald, niet uit pixels.

## BAG ↔ gevels (de BAG-indeling klopt; de spec-tekst bij 57/59 niet)

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `o57-voor` | 0014100010941758 (Oosterstraat 57, 57a–e) | roodbruine baksteen met stuclijsten, risaliet, syenieten pui 1937 | 9,60 m |
| `o59-voor` | 0014100010951591 (59, 59a) | witte Art Nouveau-stucgevel 1909, brede etalagepui met portiek | 6,99 m |
| `o61-voor`, `o61-strook` | 0014100010934692 (61) | smal baksteenpand met bordeaux zonneschermen; strook = BAG-versprong 2,2 m (deur) | 5,10 / 2,22 m |
| `o65-voor` | 0014100010927710 (65, 65a–c) | crèmewitte pleistergevel, Pacific Aussie Pub | 7,38 m |
| `o56-voor` | 0014100010923335 (56, 56a) | wederopbouwblok 1956, grijs-beige, Happy Italy | 15,07 m |
| `o58-voor`, `o58-eind` | 0014100010923274 (58–110) | Jumbo-blok 1959 met balkons met lichtgroene platen | 32,38 / 8,94 m |

Let op de spec: bij `docs/straatref/oosterstraat.md` staan 57 en 59 omgekeerd beschreven (de 'steiger' = Carolieweg 33, BAG
0014100010916224, niet 59). Op de foto's (wire-overlay van de BAG-gevels in Mapillary 3950543568354569) is **57** het
donkere ornamentele baksteenpand (RCE 486014, syenieten pui) en **59** het witte pand met de etalage en de blauwe tegels in de
portiek (RCE 486023; 'TE HUUR' in 2020). Het steigerpand ernaast is Carolieweg 33 (plak 2, niet gebakken).

## Bronnen (alleen vorm-/kleurreferentie, niet in git)

| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Mapillary 3950543568354569, 174874261250238 | CC BY-SA 4.0 | 2020-06-27 / 2020-07-08 | 57, 59 (standpunt 1; kleuren, traveeën, pui) |
| Mapillary 240990064461870, 321864619296279 | CC BY-SA 4.0 | 2020-06-10 / 2020-05-09 | 61, 65 (standpunt 2; zonneschermen, pui Pacific Aussie Pub) |
| Mapillary 908634866371895, 3992158834212820 | CC BY-SA 4.0 | 2020-07-08 / 2020-06-10 | 56, 58–110 en 61 (standpunt 3) |
| Mapillary 1403159536718728, 123773699747469, 473475453762975, 290694116121325 | CC BY-SA 4.0 | 2020 | volgorde en gevelbreedtes |
| RCE-monumentregister 486014 (57), 486023 (59) | — | — | traveeën, materiaal, pui, bouwjaar |
| BAG, OSM (`.cache/osm`) | CC0 / ODbL | 2026 | footprints; namen: Brownies&downieS (57), Slijterij Groningen (59), Kaaswinkel van der Ley (61), Bar Pacific (65), Happy Italy (56), Jumbo (58) |

## Opschriften

- **57**: Mapillary 2020 toont *Broodje Bewust*; OSM (2026) *Brownies&downieS* → OSM wint (nieuwere vermelding). Huisstijl **geschat** (donkerbruin, crèmeletters).
- **59**: 2020 leegstaand (TE HUUR); OSM *Slijterij Groningen* → **geschat** (donkere schreefletters op de lijst).
- **61**: *Kaashandel van der Leij* op de bordeauxrode zonneschermen (gezien, 2020), verticaal bord KAAS (rode letters op wit) en bord *leij*. OSM schrijft 'Kaaswinkel van der Ley'; de foto wint (spelling van de luifel).
- **65**: fries *Pacific Aussie Pub & BBQ Restaurant* (donkergroene schreefletters, gezien 2020) en een groen Grolsch-uithangbord; OSM 2026 noemt het pand *Bar Pacific* (naam op de fries blijft: nieuwe gevelopschrift niet gezien).
- **56**: *HAPPY ITALY* (rode neonletters) en *THE FAST ITALIAN* (witte letters op zwarte fries), gezien 2020.
- **58–110**: *JUMBO* (zwart op de gele band), gele uithangbord JUMBO op de kopgevel; logo als gele band met zwarte letters (vorm; geen afbeelding).

## Gezien vs geschat

**Gezien:** 57 en 59 voorgevel (traveeën, kleuren, pui), 61 en 65 (pui, luifels, traveeën), de geleding van 56 en 58 (pilasters,
vensterbanden, balkons, Jumbo-pui). **Geschat:** alle verdiepingshoogtes (BAG-nok als bovengrens), dakvormen, diepten van lijsten, de
stucornamenten van 57 (acanthus, consoles), de glas-in-loodverdeling van 59, 61 grotendeels (smal, deels achter de luifel), het
balkonpatroon over de bays van 58–110 (verspringend), de 8,9 m-kopgevel van 58.

## Straatdek

Plak 1 van de Oosterstraat: `STREET_PROFILES.Oosterstraat` krijgt `stoep: 'klinkerOker'` (nieuw, `#b08c64`, zelfde baksteentextuur): de
stoepen langs 56–65 zijn lichte oker-oranje klinkers met een blauwgrijze band, geen roodbruin (Mapillary 3950543568354569,
240990064461870, 908634866371895; 2020-06/07). Rijbaan: asfalt (3,5–5 m) met witte ruiten (markering) en gietijzeren roosters in de goot, lage
grijze granieten band. Het terrasvlak voor 61–65 is antracietkleurige klinker: niet apart gemodelleerd (geschat).
