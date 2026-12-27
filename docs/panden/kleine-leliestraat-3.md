# Kleine Leliestraat, plak 3: nr. 12 en Nieuwe Kijk in 't Jatstraat 23 (westgevel)

Script `scripts/bake/kleine-leliestraat-3.mjs` (agent klel23) → `public/models/kleine-leliestraat-3.glb`: knopen `n12-voor` en `nk23-voor`.
Geen van de zeven BAG-id's stond eerder in `placements.json` of een bakscript (gecontroleerd).

## Wat wel en niet gebakken is
| BAG | Adres | Besluit |
|---|---|---|
| 0014100010914046 | Kleine Leliestraat 12 (BAG-gevel 5,94 m) | **gebakken**: frontale Commons-foto (2017) |
| 0014100010914066 | Nieuwe Kijk in 't Jatstraat 23 (13,8 × 7,7 m, hoekpand) | **deels gebakken**: alleen de gele westgevel/puntgevel (7,7 m, aan de Nieuwe Kijk) uit Commons 2013. De bakstenen gevel aan de Kleine Leliestraat (13,8 m) is alleen schuin/aan de rand gezien: niet gebakken |
| 0014100010949459 | Kleine Leliestraat 10 | niet gebakken: alleen een rand links op de foto van nr. 12 |
| 0014100022186510, 0014100010942259, 0014100010942258, 0014100010914043 | Kleine Leliestraat 27, 29, 31, 33 | niet gebakken: geen foto (Commons 61516632 is nr. 12, niet 10–31; Commons 26896884 toont NK 23, niet 33; de Mapillary-opname 893618074820694 kijkt naar de Nieuwe Kijk en laat de oneven zijde niet zien) |

Triage-correctie: Commons 61516677 is **Kleine Leliestraat 5** (al gebakken in plak 1), niet 15/17. Commons-coördinaten gecontroleerd: 61516632 (-418,8, -289,2) en 26896884 (-447,6, -283,2) liggen < 40 m van het pand, Groningen.
Hoekpand-controle (`gevel()`): NK23 gevel = de 7,7 m-zijde langs de Nieuwe Kijk (west), niet de gedeelde zijde met nr. 12 (die ligt aan de 13,8 m-zijde/oostzijde).

## Maten
- **12**: 168 px/m (998 px = 5,94 m), maaiveld y = 1555 px. Schouder 4,0 m, top rand 7,4 m + kopsteen tot 7,94 m (BAG-hoogte 5,9 m is een gemiddelde). Benedenramen (rood, 1,16 × 2,4 m, wit omlijst), deur links met bovenlicht, gevelraam 2 × 2, luikje in de top.
- **NK23**: perspectiefherleiding met de twee hoeken (camera ≈ f 882 px, kijkrichting -0,086 rad vanaf (-447,6, -283,2)); drie benedenramen + deur, twee ramen en een zolderraam in de topgevel, schouders 3,6/3,7 m, top 7,5 m, blokvoegen ± 0,5 m; ± 0,15 m.

## Gemeten kleuren (`node scripts/fotokleur.mjs`)
| Wat | Foto | Meetvak | Modus | wb-vak | hex |
|---|---|---|---|---|---|
| 12 baksteen | Commons 61516632 (1280×1920) | 735,1085,75,340 | `--zon` | **1030,1040,12,380** (witte jamb in de zon; de linkerjamb 494,… meet blauwer = schaduw, niet gebruikt) | **#a6725f** (zonder wb #9a746e; rood niet weggepoetst: tint 43° vs 39°) |
| 12 plint | idem | 600,1524,150,18 | `--zon` + wb idem | idem | **#717774** |
| 12 rood kozijn/deur | idem | 509,1060,9,330 / 176,1270,16,110 | `--zon` + wb | idem | klemt/overbelicht (#cd0012, #b90000): **geschat** #b9301e |
| NK23 geel | Commons 26896884 (1280×853) | 470,445,80,65 / 820,360,70,110 | `--zon`, geen wb (geen wit in dezelfde zon: het bordje is in de schaduw) | — | #e6b25a / #c8a15e → gemiddeld **#d6aa5c** (warm avondlicht: eerder te geel dan te licht; noteer als matig) |
Geschat: omlijstingen NK23 (crème #efe3c4, overbelicht), kozijnen (#2a2d2f), daken, kraagstukken, ijzerwerk, voegkleur NK23 (wand × 0,9). Wit van nr. 12 (#ece8e0) = het wit anker.

## Gezien vs geschat
**Gezien**: 12 frontaal (alle assen, ramen, deur, schouders, rand, top); NK23 puntgevel (schuin, ± 25°).
**Geschat**: daken achter de gevels (7 m diep), achterkanten, de linkerbuur/NK23-bakstenen gevel, ramen-indeling NK23 (2 × 3 / 2 × 2).

## Bronnen (alleen kijkmateriaal, niet in git)
Commons: *Groningen - Kleine Leliestraat 12.jpg* (pageid 61516632, 2017, CC BY-SA 4.0); *20130506 Nieuwe Kijk in 't Jatstraat 23 Groningen NL.jpg* (pageid 26896884, Wutsje, CC BY-SA 3.0). Mapillary 893618074820694 (2018-09-04) alleen voor oriëntatie.

## Standpunten

```standpunten
1 foto:panden/kleine-leliestraat-3/ref/c26896884-4x3.jpg campos=-447.6,1.7,-283.2 look=-437.64,3.6,-284.04 fov=57.6
2 foto:panden/kleine-leliestraat-3/ref/c61516632-4x3.jpg campos=-428.1,3.3,-303.5 look=-422.9,3.3,-295.4 fov=71
```

## Spawn (kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- NK23 vanaf de Nieuwe Kijk: `?campos=-447.6,1.7,-283.2&look=-437.64,3.6,-284.04&fov=58`
- Kleine Leliestraat 12: `?campos=-428.1,3.3,-303.5&look=-422.9,3.3,-295.4&fov=71`
