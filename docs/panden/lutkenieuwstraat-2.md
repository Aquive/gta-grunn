# Lutkenieuwstraat, plak 2: nr. 32, 34 en 36/38 (westwand)

Script `scripts/bake/lutkenieuwstraat-2.mjs` → `public/models/lutkenieuwstraat-2.glb`: drie gevelknopen (`lk32-voor`, `lk34-voor`, `lk36-voor`), ~1,6k driehoeken, 44 kB, glb-coplanar 1,3 m².
Geen van de BAG-id's was eerder gebakken (gecontroleerd in `placements.json` en `scripts/bake/*.mjs`). Westwand: gevels kijken naar het oosten (smalle straat, ± 5 m breed); links = zuid: 32 → 34 → 36/38 (noordelijker).

## Niet gebakken (geen bruikbare foto)
- 30 (0014100010911539): alleen de rand van de deur op de Commons-foto; 40 (0014100010949375): alleen de bovenkant van de topgevel en een garagepoort aan de beeldrand; 15c (…190006), 9d-17 (…190007): 2017-nieuwbouw, geen foto; 28 (plak 1).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `lk32-voor` | 0014100010918493 (32; 1875, h 5,78) | oranje baksteen, deur met ruitvormig bovenlicht links, twee hoge witte schuiframen, zinken dakkapel, schoorsteen | 4,85 m | Commons 57212660 |
| `lk34-voor` | 0014100010914000 (34; 1836, h 6,13) | donkerder bruine baksteen met lichte voegen, twee kleinere ramen, deur rechts | 5,38 m | Commons 57212660 (verder weg) |
| `lk36-voor` | 0014100010921041 (36+38; 1837, h 4,91) | baksteen, twee hoge + twee lagere ramen, twee deuren in het midden, bakstenen dakkapel met witte lijst | 12,07 m | Commons 57212666 |

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600): File:Lutkenieuwstraat 32-34.jpg en File:Lutkenieuwstraat 36-38.jpg (Hardscarf, 2017-03-11, CC BY-SA 4.0; bewolkt; ProPhoto → sRGB). Geen Mapillary: de straat is niet bereden. Plaatsing gecontroleerd: coördinaten en bijschrift horen bij de Lutkenieuwstraat in Groningen.
Assen/hoogten: uit de verdwijnpuntsverhouding (cross-ratio langs de gevellijn, beide uiteinden = BAG-breedte), hoogtes uit de verticale schaal (deur ≈ 3,0 m met bovenlicht). Standpunten: brandpunt ≈ 1100 px (1280 breed), kijkhoek ±48° op de gevel.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--wb <vak>]`, alle foto's bewolkt → fotogemiddelde = geschat)
| Wat | Foto | Meetvak | wb-vak (wit kozijn) | **hex** |
|---|---|---|---|---|
| 32 baksteen | 57212660 (1920×2400) | 765,1320,50,500 | 372,1540,22,280 (deurkozijn 32, zelfde licht; rood blijft rood: tint 46° i.p.v. 40°, chroma gelijk) | **#b17051** (zonder wb #b56f56; onder raam A 880,1975,160,60: #926252) |
| 34 baksteen | idem | 1578,1400,30,380 | idem | **#947a6a** (9 % overbelicht door witte voegen → ondergrens, geschat; onder raam D 1630,1885,80,45: #806d63) |
| 36 baksteen | 57212666 | 875,1350,80,450 | geen (wit kozijn 99 % overbelicht) | **#c7846d** (13 % overbelicht → ondergrens, geschat; pijler links 380,1400,60,300: #b08175) |
| dakpan 32 (en 34) | 57212660 | 1120,780,230,160 | – | **#b28571** (34: dezelfde pannen, geschat) |
| dakpan 36 | 57212666 | 440,700,200,150 | – | **#9c7461** |
| dakkapel 36 baksteen | 57212666 | 1168,840,32,190 | – | **#947875** (wang 735,915,70,110: #947b7a) |
| dakkapel 32 zink | 57212660 | 560,640,60,160 | – | **#8a97ae** |
| dorpel | 57212660 / 57212666 | 830,1915,250,22 (wb) / 530,1895,270,25 | – | #9bb1bc / #a0a1b4 (deels overbelicht) → gebruikt **#9eabb8** |
| deur | 57212660 | 405,1530,40,300 | – | #181b2b (blauwig): gebruikt #1f2326 (geschat) |
Wit (kozijnen, goot) **#e8e6dd** is geschat (kozijnen op de foto overbelicht). De drie hexen verschillen duidelijk (34 donkerder/grijzer, 36 lichter): dat is wat de foto meet, niet op het oog bijgesteld.

## Gezien vs geschat
**Gezien:** 32 en 34 (assen, ramen, deuren, dakkapel 32, goot), 36/38 (assen, deuren, ramen, dakkapel). **Geschat:** alle kleuren (bewolkt), daken achter de nok (hoogte uit BAG-hoogte en dakhelling ~40°), de schoorsteen van 32 (plaats), regenpijpen, nummerbordjes, de verdeling van de roeden in de bovenste rij. Niet gezien: het diamantpatroon in het bovenlicht (alleen donker glas).

## Standpunten

```standpunten
1 foto:panden/lutkenieuwstraat-2/ref/57212660p.jpg campos=-356.3,1.9,220.1 look=-367.8,4.2,216.7 fov=72
2 foto:panden/lutkenieuwstraat-2/ref/57212666p.jpg campos=-360.6,1.9,210.6 look=-370.0,4.2,207.3 fov=72
```
(De foto's zijn 4:5; voor `verify-pand` eerst met grijze banden op 4:3 gebracht (`…p.jpg`).)

## Rondes
Ronde 1: 2 standpunten; camerastandpunt 1 bijgesteld (te dichtbij), vorm van 32/34/36 klopt (assen, hoogtes, dakkapellen). Ronde 2: dakkapellen kregen een raamgat (waren dicht). Geparkeerde auto in beeld bij standpunt 1 (spel, niet het model).

## Spawn (kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`, poort 5173)
- 32 en 34: `?campos=-356.3,1.9,220.1&look=-367.8,4.2,216.7&fov=72`
- 36/38: `?campos=-360.6,1.9,210.6&look=-370.0,4.2,207.3&fov=72`

## Straatdek
Ongewijzigd.
