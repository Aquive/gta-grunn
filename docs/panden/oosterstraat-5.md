# Oosterstraat, plak 5: nr. 23, 21, 19 (westwand) en 24, 22, 20 (oostwand)

Script `scripts/bake/oosterstraat-5.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/oosterstraat-5.glb`: zes gevelknopen
(`o24-voor`, `o23-voor`, `o22-voor`, `o21-voor`, `o20-voor`, `o19-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
Westwand: links gezien vanaf de straat = zuid (23 → 21 → 19 naar het noorden); oostwand: links = noord (24 zuidelijkst rechts… 24 → 22 → 20 van zuid naar noord, dus 20 het noordelijkst).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `o24-voor` | 0014100010937320 (24 e.a.; Het zusje van André Dokter) | zwarte pui, rond bord; bovenverdiepingen niet gezien | 11,45 m | Mapillary 139657821516959 |
| `o23-voor` | 0014100010927718 (23 e.a.; RCE 486002) | rode baksteen lijstgevel, art-deco pui met teak (geschat uit RCE) | 4,57 m | RCE-omschrijving, Mapillary 1014595959074552 (pui niet scherp) |
| `o22-voor` | 0014100010913546 (22; 't Oortje) | zwarte pui, bleekgroen-crème gevel | 5,86 m | Mapillary 139657821516959, 573017290326473 |
| `o21-voor` | 0014100010958772 (21, 21a) | rood-bruine baksteen met rolluikpui, naast FIFTYSIX | 4,56 m | Mapillary 321022152754642 |
| `o20-voor` | 0014100010937322 (20, 20a; Oddity) | rode baksteen boven zwarte pui | 5,51 m | Mapillary 1206687656449815 |
| `o19-voor` | 0014100010938879 (19; RCE 485994) | Art Nouveau 1906, granieten pui FIFTYSIX, boogramen, crème verblendsteen | 5,81 m | Commons 'Oosterstraat 19.JPG' (pageid 11612709), Mapillary 1211918059262139 |

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons: File:Oosterstraat 19.JPG (CC BY-SA 3.0, 2010, via iiurlwidth=1600, 6 s pauze; ook File:Art nouveau in de Oosterstraat.jpg, publiek domein, gedownload maar niet gebruikt voor metingen).
Mapillary (CC BY-SA 4.0): 1206687656449815 (2020-07-01), 139657821516959 (2020-04-16), 321022152754642 (2020-06-22), 573017290326473, 1014595959074552, 1211918059262139. Commons leverde voor 20-24 niets.
Namen uit foto's en OSM: FIFTYSIX (op de Commons-foto 2010; in 2020 nog zichtbaar als bord), 't Oortje, Het zusje van André Dokter, Oddity; de oude fries 'Wedgwood koopt U bij: WOLDRING' (2010) niet gebakken.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] --wb <neutraal vak>`; herijkt 2026-12-25 na de `zonTint`-fix)
| Pand | Foto | Meetvak | Modus | wb-vak | **oud** | **nieuw** |
|---|---|---|---|---|---|---|
| 19 crème verblendsteen | Commons 11612709 (1920×2560) | 723,497,92,174 | bewolkt | 40,1200,12,330 (wit kozijn buurpand; de lucht 116,58,116,70 was uitgebrand: factoren 1,0) | #e3d9c8 | **#e4d8cc** |
| 19 graniet (pilasters) | idem | 417,1793,81,347 | bewolkt | idem | #a29a90 | **#a39993** |
| 20 baksteen | 1206687656449815 | 1588,150,30,300 | `--zon` | 1842,150,12,200 (wit kozijn van 20) | #765f63 | **#775f5e** |
| 21 baksteen | 321022152754642 | 45,80,45,150 (zonbeschenen steen; het oude vak 80,310,70,100 lag in de schaduw) | `--zon` | 5,30,18,130 (wit kozijn, zon) | #4f4b4f | **#4e423d** |
| 22 pleister | 139657821516959 | 1303,200,12,160 (muurstrook; het oude vak 1307,176,60,117 bevatte het raam) | `--zon` | 1486,120,6,140 (wit kozijn, zon) | #abbab8 | **#ffffde** |
| 23 baksteen | — | — | geschat (kleur van 21) | | #4f4b4f | #4e423d |
| 24 baksteen | — | — | geschat (kleur van 20) | | #765f63 | #775f5e |

Controle wb-vak: 20: kozijn 1645,240,10,100 gaf #7b5f59, wegmarkering #7a5f5d (≈ #775f5e). 21: kozijnen 333,45,8,70 / 405,20,10,70 / 8,200,14,60 gaven #504140 / #4a4244 / #494340 (≈ #4e423d, ±5).
22: de muur is in de zon overbelicht; `hexUitFoto` klipt R en G op 255, dus #ffffde is een **ondergrens** (echte hex nog lichter/crèmer; in de spelzon geeft hij #ded8c3 = gemeten wit-crème). Andere vakken en kozijnen gaven #ffffce/#ffffff; het oude vak (met raam) gaf grijsgroen. Open: een niet-overbelichte foto van 22.
Geschat (niet gemeten): pui- en kozijnkleuren, daken, teak (#6b4a2c), groen (#2f5a46) en blauw (#3c5a8c) van 19, borden.

## Gezien vs geschat
**Gezien:** volgorde en breedtes (BAG), 19 compleet (frontale Commons-foto), pui van 24, 22, 21, 20, kleuren van 20/21/22/19.
**Geschat:** bovenverdiepingen van 24 en 23 (niet scherp gezien), pui van 23 (RCE: teak, zwart marmer), hoogtes (BAG als bovengrens: 24 13,6 m, 23 11,4 m, 22 10,8 m, 21 9,2 m, 20 9,8 m, 19 11 m + top 13,6 m), aantal ramen, daken en achterkanten.

## Standpunten

```standpunten
1 mapillary:321022152754642
2 mapillary:139657821516959
3 mapillary:1206687656449815
```

## Rondes en kosten
Eén vergelijking met 3 standpunten (1 bekeken): volgorde, breedtes en pui-posities kloppen. Herijking 25-12 (na de `zonTint`-fix, wb-vakken = wit kozijn): 20 en 21 nu warmer bruin (#775f5e, #4e423d), 22 lichter crème; één controleshot (standpunt 1, referentielicht): 20/21 ogen donker bruingrijs maar kloppen met de meting, 22 is de lichtste gevel van de wand.
Overige afwijkingen: bovenverdiepingen van 24 en 23 geschat, Mapillary-poses enkele meters af, 19 niet in beeld op de standpunten (alleen Commons gemeten).
Kosten: ~11,3k driehoeken (letters ±4,9k), 184 kB, +0 draw calls; glb-coplanar 1,0 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 21, 19 (west) en 24, 22 (oost): `?campos=206.8,2.5,201.7&look=201.6,3.2,193.2&fov=52`
- 24, 22, 20 en 19: `?campos=209.6,2.5,205.6&look=206.4,2.7,196.1&fov=51.6`
- 20 (oost) en 19, 21 (west): `?campos=200.6,2.3,189.1&look=196.7,3.5,180.0&fov=51.5`

## Straatdek
Ongewijzigd.
