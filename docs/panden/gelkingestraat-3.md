# Gelkingestraat, plak 3 (oostwand: 20, 24, 26, 28, 30, 23, 25)

Script `scripts/bake/gelkingestraat-3.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/gelkingestraat-3.glb`: zeven gevelknopen
(`g20-voor`, `g24-voor`, `g26-voor`, `g28-voor`, `g30-voor`, `g23-voor`, `g25-voor`), ~9,5k driehoeken, ~172 kB, glb-coplanar 4,2 m².
Geen van de zeven BAG-id's was eerder gebakken (placements.json, scripts/bake). Alle gevels kijken naar het westen (links = noord).
Volgorde van noord naar zuid: 20, (8969 niet gebakken: Novo Kado), 24, 26, 28, 30; apart verder zuidelijk 23 en 25.
Hoogtes komen uit de foto's (goot), niet uit de BAG: nr. 26 is op de foto ±10 m (BAG 7,68).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `g20-voor` | 0014100010923276 (20a-g; rijksmonument 18461) | donkerrode baksteen, drie hoge ramen in crème omlijsting, groot oranje pannendak, witte pui, Peking-bord | 10,71 m | Commons 'Gelkingestraat 20.JPG' (schuin) |
| `g24-voor` | 0014100010927713 (24; rijksmonument 18462, 1539) | renaissance-trapgevel, oker lijsten, schelpen | 5,86 m | Commons 'Gelkingestraat 24.JPG' (frontaal) |
| `g26-voor` | 0014100010944502 (26, 26a-c; gem. monument) | rode baksteen, witte kozijnen, zwarte pui (Captain Cook) | 5,38 m | Commons 24 (rechterbuur, 1,6 m) + Mapillary 171743868199066 |
| `g28-voor` | 0014100010916221 (28; gem. monument) | crème stuc, twee rondboogpuien | 6,17 m | Mapillary 1754672194712534, 474893330426072 (schuin) |
| `g30-voor` | 0014100010927712 (30) | wit geschilderde baksteen, rode kozijnen, groene pui | 4,96 m | Mapillary 800052467304150 (schuin) |
| `g23-voor` | 0014100010934701 (23, 23a-b) | rode baksteen, donkere begane grond: **geschat** (alleen buurfragment links op de foto van nr. 25) | 4,83 m | Commons 25 (fragment) |
| `g25-voor` | 0014100010909223 (25, 25a; rijksmonument 485600) | grijze pilasters, paarsbruine baksteen, vier rondboogramen per laag, crème pui | 9,03 m | Commons 'Gelkingestraat 25.JPG' (frontaal) |

Opschriften: **PEKING** (bord geel/groen; foto 2010), **CAPTAIN COOK** (bruin bord, Mapillary 2020), **PIZZABAKKERIJ** (foto 2010; mogelijk verouderd, nu andere zaak onbekend).
Mogelijke verwarring: het witgeschilderde pand met groene winkel en G&W-luifel loopt door over 30 en de buur (BAG 1593, niet gebakken).

## Gemeten kleuren
| Pand | Foto | Meetvak | Modus | wit/wb | **hex** |
|---|---|---|---|---|---|
| 20 baksteen | Commons 20 (zon, schuin) | 1045,430,70,230 | `--zon` | geen (witte pilaster 26 % overbelicht) | **#4c3332** |
| 24 baksteen / oker | Commons 24 (bewolkt) | 1500,960,90,400 / 450,1650,40,700 | `--bewolkt` | geen | **#9d7c73** (6 % overbelicht: geschat) / **#bf9661** |
| 26 baksteen / kroonlijst | idem | 1640,950,55,430 / 1700,540,200,50 | `--bewolkt` | geen (wb op kozijn gaf onzin) | **#a07767** / **#b4aa9f** (geschat) |
| 28 stuc | Mapillary 474893330426072 (regen) | 30,300,60,120 | `--bewolkt` | geen | **#a5a195** (geschat) |
| 30 witte baksteen | Mapillary 800052467304150 (bewolkt) | 330,330,80,90 | `--bewolkt` | geen | **#c4c2ba** (geschat) |
| 23 baksteen | Commons 25 (linker fragment) | 5,1000,55,260 | `--bewolkt` | geen | **#b28b81** (geschat) |
| 25 baksteen / grijs / crème | Commons 25 (bewolkt, ICC c2→sRGB) | 898,1010,56,450 / 1625,900,50,650 / 365,1800,60,600 | `--bewolkt` | geen | **#928783** (6 % overbelicht: geschat) / **#9f9ea0** / **#cbc6b3** |
Geen `--schaduw` gebruikt. Alle bewolkte metingen zijn geschat (geen neutraal wb-vak in hetzelfde licht). Kozijn-, dak-, bord- en pui-kleuren geschat.

## Gezien vs geschat
**Gezien:** 24 en 25 frontaal; 20 schuin; 26 voor 1,6 m frontaal; 28 en 30 schuin (Mapillary). **Geschat:** 23 volledig; assen van 20, 26, 28, 30; daken; Peking-bord alleen als vorm.

## Standpunten

```standpunten
1 foto:panden/gelkingestraat-3/ref/c11614477.jpg campos=121.7,1.7,219.7 look=129.5,5.5,217.2 fov=68
2 foto:panden/gelkingestraat-3/ref/c11737562.jpg campos=114.9,1.7,274.6 look=125.15,6.0,270.6 fov=60
3 mapillary:800052467304150
```
