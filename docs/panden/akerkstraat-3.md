# Akerkstraat, plak 3: nr. 22 (Armhuiszittend Convent), 20 (2018) en 19/21

Script `scripts/bake/akerkstraat-3.mjs` → `public/models/akerkstraat-3.glb`: drie gevelknopen (`ak22-voor`, `ak20-voor`, `ak19-voor`), 3,5k driehoeken, 57 kB, glb-coplanar 0,3 m². Geen van de zes BAG-id's stond al in `placements.json`/`scripts/bake` (ook niet in de worktrees van akst12/lutk12/lutk3-sch2).
Straat loopt noord–zuid (noord = kleine z, Grote Kromme Elleboog; zuid = Akerkhof). Westwand = even nummers (gevels kijken naar het oosten, links = zuid), oostwand = oneven (kijken naar het westen, links = noord).

**Niet gebakken:** 16 (BAG …958866) en 18 (…907040): alleen bewegingsonscherpe, zeer schuine beelden, niet te onderscheiden; 11 (…923377, lage bak met BAG h 5,69, 1926): niet te identificeren op de foto's (de nabije grijze glaserker-bouw is een ander pand).
Commons: voor deze plak geen foto's binnen 150 m (alleen 'Groningen A-Kerkstraat 2.JPG' bij nr. 2, plak akst12). Alle beelden Mapillary 2020-07-08 (iPhone, bewolkt) en 2021-04-20/06-22 (dashcam); geen Street View.

```standpunten
1 mapillary:2399985533479443
2 mapillary:162584292471824
3 mapillary:283081413536804
```

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron | Gezien / geschat |
|---|---|---|---|---|---|
| `ak22-voor` | 0014100010925043 (22; 1650, gem. monument) | rode baksteen, donkere plint, hoge boogramen met witte omlijsting, twee zwarte gewelfde deuren, gevelstenen, leien dak, trapgevel noordeinde | 29,99 m | Mapillary 1371811109872150 (dashcam zon), 283081413536804, 519085172581105, 2399985533479443 | gezien: vorm van ramen/deur/gevelstenen; geschat: asafstanden in het noordelijk deel (±0,6 m), plaats trapgevel |
| `ak20-voor` | 0014100022192051 (20; 2018) | vier lagen donkergroen geglazuurd tegelwerk, donkere glaspui met gouden kozijnen, gebogen glazen erker met gouden basis | 9,96 m | Mapillary 162584292471824, 420391752284524 (dashcam), 2399985533479443 | gezien: kleur, pui, erker-vorm; geschat: ramen en erker ±0,7 m |
| `ak19-voor` | 0014100010930447 (19/21; 1897) | donkere roodbruine baksteen met ochre-gele banden, witte kozijnen in drietallen, crème kroonlijst | 5,80 m | Mapillary 283081413536804 | gezien: bandverdeling, kleur; geschat: assen, deur rechts |

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wb <neutraal vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 22 baksteen | Mapillary 519085172581105 (bewolkt) | 1100,820,100,80 | bewolkt | **1472,700,20,400** (witte deurpost 24/26, zelfde licht) | **#95807e** (geschat: bewolkt) |
| 22 controle (verworpen) | Mapillary 1371811109872150 (dashcam zon) | 235,420,130,250 | `--zon` | **447,450,18,200** (witte deurpost in dezelfde zon, niet overbelicht) | #7d6958 (zonder wb #7c6959): tan, de dashcam trekt naar geel (alle telefoonfoto's tonen roze-rood) |
| 20 tegelwerk | Mapillary 162584292471824 (bewolkt) | 1910,350,50,600 | bewolkt | geen (geen wit kozijn) | **#696752** (geschat; vak 1500,150,100,200: #7b7b6e, lichter door reflectie) |
| 19/21 baksteen | Mapillary 283081413536804 (bewolkt) | 1000,560,25,70 (tussen de banden) | bewolkt | geen | **#6b615c** (geschat; vak 1002,447,30,36 met voeg: #888078) |
| 22 kozijn, 20 goud, 19 ochre/crème | geschat | | | | #e3d6c8 / #b8964a, #8a7036 / #d9a92e, #d8cdb8 |

Open: de Convent-hex (zon #7d6958 tegenover bewolkt #95807e) wijkt in tint af; de keuze (#95807e) is gebaseerd op drie telefoonfoto's, niet op een zonmeting. Controleer in het spel naast een zonfoto van de westwand.
