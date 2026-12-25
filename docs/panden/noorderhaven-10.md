# Noorderhaven, plak 10: nr. 66, 68, 70, 72 (Café de Sleutel) en Hoge der A 37 (hoek, westzijde + zuidgevel)

Script `scripts/bake/noorderhaven-10.mjs` → `public/models/noorderhaven-10.glb`: zes gevelknopen (`nh66-w`, `nh68-w`, `nh70-w`, `nh72-w`, `hda37-w`, `hda37-z`).
Gecontroleerd: geen van de BAG-id's was eerder gebakken (`placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`; ook niet in `hoge-der-a-*`: die plakken lopen tot nr. 14 en 1-8, nr. 37 zat er niet in).
**Grote Markt 3 (BAG 0014100010904962)** is niet gebakken: het adres klopt niet (gebouwtje in het plantsoen bij de Werfstraat, geen foto), zie `docs/panden/noorderhaven-9.md`.
Westgevels van de oostwand; links = noord. 66 en 68 vormen samen één ontwerp van 1901 (vijf assen); 70 is een blok uit 1954.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `nh66-w` | 0014100010956472 (66; 1901) | paarsbruine baksteen, crème banden, drie lagen, witte kroonlijst | 5,46 m | Commons 'Hoek van Ameland Noorderhaven' (2010), Commons 'Groningen Noorderhaven.jpg' (2015): gezien |
| `nh68-w` | 0014100010907022 (68, 68a; 1901) | idem, vier lagen, hoger | 6,21 m | idem |
| `nh70-w` | 0014100010921019 (70, 70a-c; 1954) | rode baksteen, loggia's met witte balkonranden, plat dak | 8,80 m | Commons 'Hoek van Ameland' (2010): gezien |
| `nh72-w` | 0014100010928106 (72; 1650, rijksmonument 18599) | okergeel pleister, zwarte plint, houten dubbele deur, rode deuren, zwart pannendak met dakkapellen | 19,20 m | Commons 'Hoek van Ameland' (2010): gezien; Mapillary 293946678895896 (2018) |
| `hda37-w` | 0014100010914002 (Hoge der A 37, 37a; 1550) | olijf-zandgroen pleister, gele omlijsting, vijf assen, dakkapellen | 10,32 m | Commons '20100812 Hoge der A 37' (2010): gezien |
| `hda37-z` | idem | bruinrode baksteen, gele omlijsting en kroonlijst, deur rechts | 6,71 m | idem |

Geen opschriften (de naam van de Sleutel is op geen enkele foto leesbaar).

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze; coördinaten en categorieën gecontroleerd: Groningen): File:20100602 Hoek van Ameland Noorderhaven Groningen NL.jpg (2010-06-02, CC BY-SA 3.0), File:20100812 Hoge der A 37 Groningen NL.jpg (2010-08-12, CC BY-SA 3.0), File:Groningen Noorderhaven.jpg (2015-09-29, CC BY-SA 4.0), File:Noorderhaven RA.JPG (alleen oriëntatie), File:Groningen, binnenvaartschip de KW37 in de Noorderhaven (2023; alleen oriëntatie).
Mapillary (oriëntatie): 293946678895896, 302106938270025, 137902584980641 (2018-09-04), 1448047668871933 (2020-05); geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wb <vak>]`)
Foto C = Commons 10675018 (pano 2010-06-02, helder, zon op de westgevels), foto D = Commons 11402244 (2010-08-12), foto A = Commons 44699871 (2015).
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 66/68 baksteen | C | 1358,209,15,28 (tweede vak 1394,214,10,26: #5e5958) | `--zon` | **1198,275,62,16** (wit stucco van Noorderhaven 64, zelfde gevelvlak, zelfde zon; raw #efeee8) | **#605956** (zonder wb #5f5959: de wb verandert het bruin nauwelijks) |
| 66/68 (controle) | A | 1490,348,20,52 (1556,350,12,48: #766460) | `--zon` | 1130,340,280,30 | #7c6a66 (wolkig, lichter: niet gebruikt) |
| 66/68 crème banden | A | 1490,340,20,4 | `--zon --wb` | 1130,340,280,30 | geklipt #f4e8dc → gebruikt **#e8e0d2** |
| 70 baksteen | C | 1462,215,6,100 (zonbeschenen eindpijler; borstweringen onder de balkons zijn schaduw: #534948, niet gebruikt) | `--zon` | 1198,275,62,16 | **#5c4742** |
| 72 pleister (oker) | C | 1582,330,28,20 | `--zon` | 1198,275,62,16 | **#8b7c64** |
| 72 dak | C | 1600,245,50,25 | `--zon` | idem | **#2f2e2f** |
| Hoge der A 37 baksteen (zuid) | D | 1100,660,75,300 en 1390,700,70,260 | `--zon` | geen (het enige witte vlak, het verkeersbord, staat in de schaduw: #b2bcc3) | **#68574d** (gemiddelde van #5f4f47 en #71604f) |
| HdA 37 olijf pleister (west) | D | 380,1060,50,150 | `--zon` | geen | **#716e5c** |
| HdA 37 gele omlijsting | D | 421,1050,8,150 | `--zon` | geen | **#837344** |
Geschat: daken (leisteen #4a4c52 bij 66/68, tegels HdA #3a3b3e), kozijnen van 70/72, okergele dakrand van 72 (#b89a4a), plint, hekwerk, deurkleuren.
De gele kroonlijst van HdA 37 liet zich niet bruikbaar meten (onderkant in schaduw: #795d34); er is #837344 van de zonbeschenen omlijsting gebruikt.

## Gezien vs geschat
**Gezien:** 66/68 (banden, bogen, lagen, kroonlijst), 70 (loggia's, hoogte), 72 (plint, pui, dakkapellen, kleuren), HdA 37 (assen, omlijsting, kroonlijst, deur).
**Geschat:** aantal assen van 66/68 (vijf over 11,7 m), raamafmetingen, daken, torentje van 68 (weggelaten), 72-ramen.

## Standpunten

```standpunten
1 foto:panden/noorderhaven-10/ref/c10675018.jpg campos=-626.0,5.3,40.0 look=-590.0,6.5,30.0 fov=55
2 foto:panden/noorderhaven-10/ref/c11402244.jpg campos=-552.0,5.3,76.0 look=-568.0,6.5,58.0 fov=50
3 mapillary:137902584980641
```
