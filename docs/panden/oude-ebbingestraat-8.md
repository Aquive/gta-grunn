# Oude Ebbingestraat, plak 8: 43a + 41 (Plato), 34, 32 (Van Os), 30 (Zeeman), 26

Script `scripts/bake/oude-ebbingestraat-8.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/oude-ebbingestraat-8.glb`: zes gevelknopen
(`oe43a-voor`, `oe41-voor`, `oe34-voor`, `oe32-voor`, `oe30-voor`, `oe26-voor`). Geen van de zes BAG-id's was eerder gebakken
(gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).

```standpunten
1 foto:straatref/commons/28195667.jpg campos=-14,1.6,-110 look=0,7,-116 fov=50
2 mapillary:960171231434846
3 mapillary:229261242301570
4 mapillary:759457231405083
```

Oostwand (43a, 41: gevels kijken naar het westen, links = noord); westwand (34, 32, 30, 26: gevels kijken naar het oosten, links = zuid).
43a + 41 vormen samen één dubbelgevel (Huurman 1892, rijksmonument 486061, 6 raamtraveeën, BAG-split 6,9 + 5,6 m; op de foto ligt de naad iets noordelijker, assen daarom in foto-breuken per helft).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron | Gezien / geschat |
|---|---|---|---|---|---|
| `oe43a-voor` | 0014100010920499 (43a; 1892) | Plato, linkerhelft: rode perssteen, witte hoeklisenen met tandlijst, drie assen, trapgevel met dakraam, zwarte marmeren pui, open ingang links | 6,89 m | Commons LG-Groningen- 164 (2013-09-08, CC BY-SA 3.0 nl) + 'Groningen Oude Ebbingestraat 41-43.JPG' (2010-10-05, CC BY-SA 3.0 nl) | indeling gezien; hoogtes (pui 5,2, kroonlijst 11,0, top 15,2) en trapgevelvorm geschat |
| `oe41-voor` | 0014100010923190 (41, 41a; 1892; RCE 486061) | Plato, rechterhelft | 5,64 m | idem | idem (top 14,6) |
| `oe34-voor` | 0014100010917791 (34, 36; 1954) | grijze geglazuurde baksteen, drie erkers met olijf-gele kozijnen links, vlakke wand met kleine raampjes rechts, glazen pui | 8,08 m | Mapillary 759457231405083 (2020-06-09, dashcam, schuin) | erkers/wand gezien; maten, raamverdeling, pui geschat |
| `oe32-voor` | 0014100010955903 (32; 1956) | Van Os: zware zwarte luifelband, open pui, erboven bruine baksteen met balkon en grote ramen | 15,62 m | Mapillary 960171231434846 (2020-06-09) | luifel, VAN OS-bord, balkon gezien; ramenverdeling geschat |
| `oe30-voor` | 0014100010941659 (30; 1956) | Zeeman: geel scherm + bord, groene pui, antraciet borstweringen met witte kozijnen | 10,26 m | Mapillary 229261242301570 (2020-06-09) | luifel/pui gezien; assen, hoogtes geschat |
| `oe26-voor` | 0014100010941660 (26; 1954) | smal donkerbruin baksteenpand, twee assen, groene pui (Holland & Barrett, OSM) | 6,50 m | Mapillary 229261242301570 | schuin gezien; erker/indeling geschat |

De toewijzing van gevels aan BAG-id's is gedaan door de BAG-footprints in de Mapillary-camera te projecteren (hulpscript in de scratchpad); het straatref-doc noemt Van Os bij 30 en Holland & Barrett bij 26 (OSM-punten liggen op de winkel, niet op het pand): de projectie gaf Van Os-fries = 32 en Zeeman = 30. Hans Anders (Oude Ebbingestraat 20, hoek Rode Weeshuisstraat) is een ander pand, niet 26.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--bewolkt] [--wb <vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak | hex in script |
|---|---|---|---|---|---|
| 43a/41 baksteen | Commons 28195667 (1280×960, zon) | 640,460,18,160 | `--zon --wb` | 612,470,14,120 (wit pilaster, zelfde zon); zonder wb #804e45 | **#814e42** |
| 43a/41 wit | idem | 612,470,14,120 | `--zon` | – | **#d5dae9** |
| 43a/41 marmer, dak | idem | 700,665,200,25 / 560,145,150,20 | `--zon` | – | **#232529** / **#616063** |
| 34 wand | Mapillary 759457231405083 | 1700,100,140,120 | bewolkt + wb | 1000,950,300,60 (asfalt, geen wit kozijn: geschat) | **#81878a** |
| 32 pier / fries | Mapillary 960171231434846 | 1415,80,22,180 / 1500,310,150,60 | bewolkt + wb | 700,900,300,60 (asfalt) | **#5e5c57** / **#1e2125** (geschat) |
| 30 paneel | Mapillary 229261242301570 | 1660,130,20,50 | bewolkt + wb | 700,900,300,60 | **#616370** (geschat) |
| 26 baksteen | idem | 1435,150,25,100 | bewolkt + wb | 700,900,300,60 | **#565353** (geschat) |

Alle Mapillary-metingen zijn bewolkte dashcamfoto's met witbalans op asfalt (geen wit kozijn in beeld): **geschat**, niet fotometrisch. Zeeman-geel (#e8c81a), groen H&B-front, olijfkozijnen: op het oog uit de foto, geschat. Commons-meting: licht 'LET OP' niet getriggerd.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons: LG-Groningen- 164.JPG (Effeietsanders, 2013-09-08, CC BY-SA 3.0 nl); Groningen Oude Ebbingestraat 41-43.JPG (CWKramer, 2010-10-05, CC BY-SA 3.0 nl); alleen als kleur-/vormreferentie bekeken: Hans Anders Oude Ebbingestraat (2017, CC BY-SA 4.0). RCE 486061. Mapillary (CC BY-SA 4.0): 759457231405083, 960171231434846, 229261242301570, 296429255308513. OSM: namen Plato, Van Os, Mara/Trekpleister, Swapfiets, Holland & Barrett. Geen Street View.

## Spawn-URL's (referentielicht)
`&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`
- Plato (43a+41) vanaf de overkant: `http://localhost:5472/?x=-14&z=-110&h=-1.9` (hoofdtree: poort 5173)
- Westwand (34/32/30/26) vanaf de straat: `?x=-1.9&z=-89.4&h=-2.1` en `?x=-11&z=-120&h=-2.0`

## Open punten
- Pui van Plato: roldichte etalage generiek (grijs rolluik) en de grote ruimte links van 43a (open ingang) schematisch.
- 34, 32, 30, 26 zijn blokken uit schuine dashcambeelden: raamverdeling geschat; liefst met frontale foto's (Commons/Mapillary vanaf de overkant) herzien.
- OSM-namen (Swapfiets op 34, Mara/Trekpleister op 32) staan niet op de gevel: geen beeld.
