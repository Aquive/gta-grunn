# Lage der A, plak 1: Reitdiepskade 1, Lage der A 37, 36, 35, 32 en 31

Script `scripts/bake/lage-der-a-1.mjs` (hulpjes `huisKit.mjs`) → `public/models/lage-der-a-1.glb`: zes gevelknopen (`reit1-voor`, `lda37-voor`, `lda36-voor`,
`lda35-voor`, `lda32-voor`, `lda31-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Let op: **Hoge der A 37** (noorderhaven-10) is een ander pand dan **Lage der A 37** (BAG 0014100010936786).

```standpunten
1 mapillary:805432693409435
2 mapillary:924196488355025
3 mapillary:365263784890567
4 mapillary:278464673956202
5 mapillary:897674341028697
```

Gevels aan Lage der A kijken naar het oosten (links = zuid), Reitdiepskade 1 kijkt naar het noorden (links = oost). Volgorde noord → zuid: Reitdiepskade 1, 37, 36, 35, …, 32, 31.
Gevelkeuze: de korte straatzijden uit het straatref-skelet (`.cache/straatref/lage-der-a/index.json`); de toewijzing van gevels aan BAG-id's volgt uit het projecteren van de footprints in de Mapillary-camera's (hulpscript in de scratchpad).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron | Gezien / geschat |
|---|---|---|---|---|---|
| `reit1-voor` | 0014100010949356 (Reitdiepskade 1; 1883, rijksmonument 486306) | rode baksteen, twee lagen zwarte schuiframen met witte omlijsting, rode segmentbogen, zwarte deur rechts | 10,44 m | Mapillary 924196488355025, 805432693409435 (2018-09-04) | indeling van de ~5 m-zijde gezien; assen over 10,4 m, kroonlijst, dak geschat |
| `lda37-voor` | 0014100010936786 (Lage der A 37; 1905) | donkerbruine baksteen, ronde erker, tweelichtsramen met rolluiken, driedelig raam, witte lijst met tandwerk | 6,35 m | Mapillary 805432693409435 | gezien; hoogtes en pui geschat |
| `lda36-voor` | 0014100010924798 (Lage der A 36; 1650, gem. monument) | crème stuc, twee lagen ramen, dakkapel, donker pannendak | 6,46 m | idem | schuin gezien, pui/assen geschat |
| `lda35-voor` | 0014100010938876 (Lage der A 34-1, 35; 1650, gem. monument) | crème stuc, drie smalle boogramen met schelpfronton | 6,57 m | idem + Mapillary 897674341028697 | ornament gezien; assen/hoogte geschat |
| `lda32-voor` | 0014100010906997 (Lage der A 32; 1585, gem. monument) | laag crème huis met puntgevel bij de Visserbrug | 5,85 m | Mapillary 365263784890567 | gezien; kleur en maten geschat |
| `lda31-voor` | 0014100010918028 (Lage der A 31; 1875) | donkerbruine baksteen, gele gevelband, boogramen beneden, grote witte kozijnen | 6,35 m | Mapillary 278464673956202 | door boom/hek gezien; maten geschat |

## Gemeten kleuren (`fotokleur.mjs`, nieuwe regel: `--schaduw --wit`, wit kozijn in dezelfde schaduw)
Alle gevels aan Lage der A liggen op 4 sept. ~16:15 in de schaduw (zon in het westen).
| Pand | Foto | Meetvak | Modus | wit-vak | hex |
|---|---|---|---|---|---|
| 37 baksteen | Mapillary 805432693409435 | 1756,348,28,64 | `--schaduw --wit` | 1659,292,6,110 (wit kozijn, schaduw) | **#7e7171** |
| Reit1 baksteen | idem | 1994,283,35,66 | `--schaduw --wit` (anker van 37: zelfde foto/licht; eigen anker was natuursteen) | 1659,292,6,110 | #736566; controle op 924196488355025 (vak 1722,640,30,50, wit 1758,590,5,100): #7b6a69 → in script **#7b6a69** |
| 36/35 stuc | idem | 1499,427,14,66 | `--schaduw --wit` | 1659,292,6,110 | **#bab9b3** |
| 32 stuc | Mapillary 365263784890567 | 1899,456,50,50 | `--schaduw --wit`: hex klemt (LET OP) | 1753,430,5,85 | **geschat #d8d1b8** |
| 31 baksteen | Mapillary 278464673956202 | 1835,465,16,55 | wit-vak niet betrouwbaar (glas) | – | **geschat #7a6b6a** (naar 37 en Reit1) |

Dak (#4b4f56), gele band (#d9c27a), rode segmentbogen (#86504a), natuursteen: op het oog, geschat.

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0), alle 2018-09-04: 805432693409435, 924196488355025, 365263784890567, 278464673956202, 897674341028697, 448063896289888, 810238742915558. RCE 486306 (Reitdiepskade 1). Geen Commons-foto gebruikt, geen Street View.

## Spawn-URL's
Referentielicht: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog` (hoofdtree: poort 5173).
- Reitdiepskade 1: `?x=-632&z=30&h=0.0` (kijk naar het zuiden); Lage der A 37/36/35: `?x=-600&z=58&h=1.3`; 32/31: `?x=-576&z=88&h=2.0`.

## Open punten
- De Mapillary-poses van de 2018-reeks staan enkele graden/meters scheef (verify-overlay valt niet samen, shot 5 liet vooral generatorpanden zien): vergelijking dus op het oog.
- Pui's van 36/35/32 geschat (boomtakken/auto's in beeld); frontale foto's vanaf de overkant van de gracht ontbreken.
- 31 en 32 hebben geen betrouwbaar wit anker: kleur geschat.
