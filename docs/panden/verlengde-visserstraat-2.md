# Verlengde Visserstraat, plak 2: hoekblok Lage der A / Verlengde Visserstraat (Lage der A 33, 34a en Verlengde Visserstraat 2)

Script `scripts/bake/verlengde-visserstraat-2.mjs` → `public/models/verlengde-visserstraat-2.glb`: vijf gevelknopen
(`lda33-noord`, `lda33-oost`, `vv2-noord`, `lda34a-oost`, `lda34a-zuid`) op drie BAG-panden. Geen van de BAG-id's stond in
`placements.json` of in een bakscript (gecontroleerd op 0014100010925068, 0014100010942172, 0014100010949357).

Opdracht was: Lage der A 34a (0014100010942172) en Lage der A 33 (0014100010925068). Bij het koppelen van de footprints aan de
foto's (projectie van de BAG-footprints in de Mapillary-camera's) bleek **Lage der A 33 samen met Verlengde Visserstraat 2
(0014100010949357) één sierlijk bakstenen hoekgebouw** te vormen (acht traveeën, doorlopende banden en tandblokjes; 33 = oostelijke
vier, VV 2 = westelijke vier). Omdat de gevel op frontale dashcambeelden (2020-05-25, Mapillary 312305220548480 en 1439959543012041,
28–33 m, hoek met de gevelnormaal 1–5°) en een GoPro-beeld van de hele gevel (362574201862132) te zien is, is VV 2 meegenomen;
anders had er een half pand gestaan. **Verlengde Visserstraat 4 (0014100010949353, donkergrijs bekleed pand) is niet gebakken** (geen
frontale foto; ligt ook buiten de opdracht).

```standpunten
1 mapillary:362574201862132
2 mapillary:897674341028697
3 mapillary:532966324778429
```

## Ligging
- Footprint 34a: hoeken (-602,4, 79,1), (-608,5, 83,3), (-612,2, 77,5), (-606,3, 73,5). Oostgevel (6,8 m, kijkt naar de Lage der A) en zuidgevel (7,4 m, kijkt naar de Verlengde Visserstraat).
- Footprint 33: noordgevel (8,9 m) aan de Verlengde Visserstraat en oostgevel (6,3 m, gevelkop) aan de Lage der A; de zuidoostzijde grenst aan Lage der A 32 (niet gebruikt: gedeelde muur). VV 2 sluit westelijk aan op dezelfde gevellijn (8,6 m).
- De Verlengde Visserstraat loopt hier ONO–WZW (kijkrichting van de iPhone-foto's), de Lage der A NNW–ZZO.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron | Gezien / geschat |
|---|---|---|---|---|---|
| `lda33-noord` | 0014100010925068 (Lage der A 33, 11,15 m) | rode baksteen, groengrijze banden, blauwgrijze tandblokjes, plint van blauwe hardsteen; 4 traveeën (tweede dichtgezet), beneden blinde deur + 3 hoge ramen | 8,90 m | Mapillary 312305220548480, 1439959543012041 (dashcam, frontaal), 362574201862132 (GoPro, 33° schuin) | traveeën, ramen, tandjes gezien; hoogtes en dak geschat |
| `lda33-oost` | idem | gevelkop met trap, pinakel, rond raam, 3 traveeën | 6,35 m | 362574201862132 (grazend) | vorm gezien, indeling geschat |
| `vv2-noord` | 0014100010949357 (Verlengde Visserstraat 2, 10,86 m) | zelfde gevel, 4 traveeën; beneden raam, smalle deur, raam, breed winkelraam; dakkapel | 8,60 m | 362574201862132, iPhone 532966324778429 (schuin) | bovenverdieping gezien, pui deels geschat |
| `lda34a-oost` | 0014100010942172 (Lage der A 34a, 10,97 m) | hoek, twee lagen: pui met ijzeren zuilen en gevlamde bovenlichten, tegelvak met zwarte deur, bakstenen pijler; boven drie witte ramen, witte kroonlijst met consoles | 6,82 m | Mapillary 897674341028697 (19° schuin, 14 m) | indeling gezien, hoogtes geschat |
| `lda34a-zuid` | idem | witgetegelde begane grond met zwarte kozijnen, hoekpui; boven vier ramen | 7,41 m | 532966324778429, 964122841026942 (± 70° grazend) | indeling geschat |

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --schaduw --wit <vak>`)
| Onderdeel | Foto | Meetvak | Modus | wit-vak | hex |
|---|---|---|---|---|---|
| baksteen 33/VV 2 (`BAK`) | Mapillary 532966324778429 (2020-05-29, iPhone, geschaduwde noordwand) | 1680,40,60,130 | `--schaduw --wit` | 1609,40,10,170 (wit kozijn in dezelfde schaduw, raw #71828e) | **#9a7469** |
| steenband boven de pui (`STEEN`) | idem | 1600,365,60,30 | `--schaduw --wit` | idem | **#a39f93** |
| baksteen 34a | idem / 897674341028697 | — | meting onbruikbaar (897674341028697: flare, `--schaduw --wit` 1592,155,8,70 → #9f9392 met chroma 0,007; iPhone: wit-vak 405,180,12,90 dofdonker) | — | **geschat: = #9a7469** |
Geschat (niet gemeten): plint #707880, tandblokjes #7d869a, dak #4b4546, tegels #d6d8d3, kozijnen #e8e6dd, donkere kozijnen/pui, glas.
Beoordeeld in `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog` (schaduwgevels: de baksteen is voor LICHT.schaduw teruggerekend).

## Niet gebakken
- **Vismarkt 15-17 (0014100010906528) en 15a (0014100010958683)**: zie `docs/panden/vismarkt-2.md` (geen bruikbare foto).
- **Verlengde Visserstraat 2/4 als aparte opdracht**: VV 2 is wel gebakken (zie boven); VV 4 (0014100010949353) niet.
- Opdracht-foto 296985432043593 (Lage der A 33, 38°, 18 m) toont de Visserbrug en het kanaal, niet de gevel; 362574201862132 (34a, 12°, 11 m) toont 34a alleen aan de rechterrand (zon-flare, auto ervoor): gebruikt voor het hoekgebouw 33 in het midden, niet voor 34a.

## Bronnen (alleen kijkmateriaal, niet in git; Mapillary CC BY-SA 4.0)
362574201862132 en 296985432043593 (GoPro, 2018-09-04), 897674341028697 (2018-09-04), 532966324778429 (iPhone 2020-05-29), 964122841026942 (2020-05-23), 312305220548480 en 1439959543012041 (dashcam 2020-05-25, 16:29), 508456013640984/768414834042460/815036296073153/315074093344848 (iPhone 2020, oriëntatie). Geen Street View, geen Commons-foto's gebruikt (geen treffer binnen 150 m).

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
Spawn: `?campos=-596.4,2.4,67.7&look=-596.0,0.9,77.6&up=0.018,0.988,0.152&fov=83` (hoekgebouw 33 + VV 2 vanaf het noorden, binnen het speelgebied)
- 34a oostgevel (Lage der A) vanaf de overkant: `?campos=-596.35,2.1,65.3&look=-599.2,0.1,74.7&up=0.01,0.977,0.213&fov=83`
- Verlengde Visserstraat, zicht op 34a-zuid (links) en 33/VV 2 (rechts): `?campos=-617.9,2.2,92.9&look=-609.7,2.4,87.2&up=-0.057,0.997,-0.06&fov=52.5`
