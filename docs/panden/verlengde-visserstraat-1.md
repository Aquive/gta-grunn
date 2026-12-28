# Verlengde Visserstraat, plak 1: nr. 13, 11, 9 en 7 (noordzijde)

Script `scripts/bake/verlengde-visserstraat-1.mjs` → `public/models/verlengde-visserstraat-1.glb`: vier gevelknopen (`vv13-voor`, `vv11-voor`, `vv9-voor`, `vv7-voor`). Geen van de BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Spawn: `?x=-636&z=100&h=-0.22` (midden in de straat, kijkt naar de noordzijde; links = nr. 13, rechts = nr. 7).
**Niet gebakken: nr. 3 (BAG 0014100010935093)**: alleen een foto op ± 40° (Mapillary 186728706651278, 2020-03-20, zijmuur van het hoekpand met makelaarswinkel), geen frontale gevelfoto. Triage Commons: 0 foto's.

Noordzijde, gevels kijken naar het zuiden; links = west: 13 → 11 → 9 → 7 (7 is het oostelijkst; daarna een erfafscheiding en nr. 3).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `vv13-voor` | 0014100010925146 (13, 13a; 1915; h 9,25) | baksteen, drie assen met boogramen en crème omlijsting, boogdeur rechts | 6,38 m | Mapillary 447696040052595 (schuin 32°, 19 m): **assen en bogen geschat** |
| `vv11-voor` | 0014100010949359 (11, 11a; 1890; h 9,35) | baksteen, donkere tandlijst boven de begane grond en lichte tandlijst onder de goot, vier kleine ramen + deur beneden (deur links geschat), vijf ramen boven | 7,91 m | Mapillary 447696040052595 (zoom) |
| `vv9-voor` | 0014100010913963 (9, 9a; 1885; h 9,83) | baksteen, houten deur, twee hoge ramen met bovenlicht, houten deur, drie hoge ramen boven | 6,65 m | Mapillary 447696040052595, 481906069933063, 259770879474205 |
| `vv7-voor` | 0014100010939272 (7, 7a; 1890; h 10,14) | baksteen met witte lagenband, vier hoge ramen boven, vijf openingen beneden (witte deur, raam, groene deur, brede witte deur, groene deur), witte sluitstenen, witte kroonlijst, brede witte dakkapel | 8,20 m | Mapillary 481906069933063 (2021-12-08, 23 m, 14°), 259770879474205 (frontaal 30 m), 186728706651278 (2020, oostrand) |

De Mapillary-triage noemde 481906069933063 voor 9 en 7 (5°/14°); de pose lag enkele meters naast (`foto:`-standpunten met eigen campos/look, foto's eerst op 4:3 met grijze banden). De volgorde van de panden is bevestigd op drie beelden (deurgroep → hoge-ramengroep → grote witte ramen van nr. 7, daarna het hek).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--bewolkt] [--wb <neutraal vak>]`)
De drie dashcamfoto's van 2021-12-08 (13:35, lage winterzon vol op de gevel) zijn **overbelicht** op de gevel: baksteen in de zon klemt (58–81 % van het vak ≥ 250, hex #fcdc9e e.d.) en de witte kozijnen zijn wit geklipt; de schaduwstrook onder de bomen meet #907861 (`--zon`, geen zon: niet bruikbaar). Daarom is de baksteen gemeten op de **bewolkte** foto van 2020-03-20.
| Wat | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| baksteen 7 (oostrand) | Mapillary 186728706651278 (2048×1536) | 52,250,26,140 (muur tussen raam en kroonlijst; tweede vak 52,500,26,30: #644c44) | `--bewolkt --wb` | 26,330,9,100 (wit raamkozijn, factoren 1,083/0,983/0,949; kozijn zelf #a5acaf) | **#654c46** (zonder wb #614c48; bewolkt = fotogemiddelde, **geschat**) |
| baksteen 9, 11, 13 | zelfde | — | — | — | **#654c46** (geschat: op de zonfoto's lijken 7, 9 en 11 dezelfde steen; eigen meting niet mogelijk: overbelicht) |
| kozijnen, band, lijsten | — | — | — | — | **#e8e6dd** (geschat: wit; overbelicht op zon, grijs in schaduw) |
| deuren | — | — | — | — | hout **#9a5f2e**, groen **#2f3d36**, wit **#ece9df** (geschat, zonfoto's overbelicht) |
| dak | — | — | — | — | **#4a4a4e** (geschat; zonmeting van de dakhelling 893,128,48,30 #868b94 is bij 14 % overbelichting en grijs onbetrouwbaar) |
Geschat: alles behalve de baksteen (en die is bewolkt/niet fotometrisch).

## Gezien vs geschat
**Gezien:** volgorde en breedtes (BAG), de assen van 7 (4 boven, 5 beneden), 9 (3 boven, 4 beneden), 11 (4 ramen + deur beneden, 5 boven), de lagenband en sluitstenen van 7, de tandlijsten van 11, de boogramen van 13.
**Geschat:** de exacte asposities (± 0,2 m), de verdeling 9/11/13 (partij-muren onduidelijk op de beelden), de deur van 11, de brede witte deur van 7 (overbelicht, kan een raam zijn), alle kleuren behalve de baksteen, de daken en de dakkapel van 7 (alleen de witte vlakken zichtbaar).

## Standpunten

```standpunten
1 foto:panden/verlengde-visserstraat-1/ref/m259770879474205-43.jpg campos=-629.5,1.5,115.8 look=-635.3,0.5,96.6 fov=64
2 foto:panden/verlengde-visserstraat-1/ref/m481906069933063-43.jpg campos=-633.5,1.5,109.6 look=-642.5,0.5,91.8 fov=64
3 foto:panden/verlengde-visserstraat-1/ref/m447696040052595-43.jpg campos=-640.6,1.5,104.7 look=-657.0,-0.5,93.3 fov=64
```
