# Akerkhof, plak 5 (oosthoek: 16, 14, 12, 10 + Poortje, 8, 6)

Script `scripts/bake/akerkhof-5.mjs` → `public/models/akerkhof-5.glb`: knopen `ak16-voor`, `ak14-voor`, `ak12-voor`, `ak10-voor`, `ak10-poort` (het Poortje van 1683, eigen knoop op de lijn van 10, links ervan), `ak8-voor`, `ak6-voor`; ~6,8k driehoeken (neon/letters ~2k, ijzer 0,6k), 135 kB, +0 draw calls. `node scripts/glb-coplanar.mjs`: 0,01 m². De gevels kijken naar het NNW (de straat langs de oosthoek), van west naar oost 16 → 6.

## Welke gevel op welk BAG-pand
Geen van de zes was eerder gebakken (gecontroleerd in `public/models/placements.json`, `scripts/bake/*.mjs` incl. akerkhof-1…4b, `docs/panden/*.md`).

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010927650 | Akerkhof 16 (1650, gem. monument, 6,3 m, BAG 9,4 m) | **gebakken, begane grond gezien**: witgeverfde baksteen, hoog boogvenster boven een paneel zwarte tegels, glazen deur rechts; verdiepingen geschat |
| 0014100010913491 | Akerkhof 14 / Sint Walburgstraat 9-29 (1850, gem. monument, 7,0 m, BAG 5,5 m; Gombert) | **gebakken, geschat** (geen foto): laag pand, donker winkelfront, bord GOMBERT |
| 0014100010906541 | Akerkhof 12 / Praediniussingel 3b (1926, gem. monument, 8,8 m, BAG 15,6 m; Noorderlicht) | **gebakken, grotendeels geschat**: rode baksteen, vijf lagen, witte balkonplaat (rode baksteen met balkon op de foto van 16, buurpand) |
| 0014100010906576 | Akerkhof 10 (1350, 8,2 m, BAG 14,2 m; Marktkantoor) | **gebakken, begane grond gezien**: zwart geschilderde rustica-gevel met hoge donkere ramen en glazen deuren; verdiepingen geschat |
| (geen BAG-pand: gang van 2,5 m tussen 10 en 8) | Poortje 1683 (RCE 18425) | **gebakken als eigen knoop `ak10-poort` (zelfde BAG-id als 10, gevelbreedte 2,26 m)**, links van 10 gezien vanaf de straat: rood gepleisterde boog met groene poortdeur en sluitsteen |
| 0014100010951608 | Akerkhof 8 (1580, gem. monument, 6,2 m, BAG 10,5 m; Hanx) | **gebakken, begane grond gezien**: witte jugendstilpui met zwarte plint, HANX-bord (teal/oranje); verdiepingen geschat |
| 0014100010948940 | Akerkhof 6 / Westerhaven 48 (1904, 7,3 m, BAG 9,0 m; Capricio) | **gebakken, begane grond gezien**: wit geglazuurd tegelwerk, grijs rolluik, ingang met trap en lantaarns, balkon met hekwerk, uithangbord CAPRICIO en Heineken-schijf |

## Gezien vs geschat
- **Gezien** (alleen schuin, 30°–54°, 7–9 m, dashcam/actiecamera): de begane grond van 16, 10, 8, 6 en het Poortje; het rode metselwerk met balkon bij 16.
- **Geschat**: alle verdiepingen en daken (BAG-hoogtes), verdeling van traveeën, 14 en 12 vrijwel geheel (geen foto), kleuren van de witte/zwarte delen (de foto's zijn in schaduw genomen).
- Alleen Mapillary (CC BY-SA 4.0); Commons heeft geen Akerkhof-foto's voor 6-16 (de zes "commons"-treffers van de prioriteitenlijst zijn verre kerkfoto's).
- **Namen**: GOMBERT (OSM shop=clothes; stijl geschat), HANX (bord gezien, teal met oranje letters), CAPRICIO (uithangbord gezien: oranje lichtbak, rode letters; manneken-pis-figuur niet nagebouwd), Heineken-schijf op 6 (gezien). Marktkantoor (OSM) en Noorderlicht (OSM) zijn niet als bord nagebouwd (niet gezien).

## Kleur (gemeten, geen factor)
Referentielicht `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`. De gevels kijken naar het NNW en staan op 12:00 in de schaduw: kleur niet naast de foto te beoordelen.

| Deel | Meting | Hex |
|---|---|---|
| 16 witte baksteen | Mapillary 461588831612860 vak 70,400,250,350: `#8e908d` (in schaduw; `--zon` zou `73797e` geven, wit wordt dan grijs) | `d6d3cc` (geschat: wit geverfd, schaduwmeting) |
| 16 tegelpaneel | vak 400,450,200,350: `#3c3e3f` | `303236` (--zon) |
| 12 baksteen | vak 650,150,60,150: steen `#614441` | `5a403d` (--zon, geschat) |
| 8 witte pui | Mapillary 287451776425146 vak 340,170,150,380: `#adabaa` (schaduw) | `e6e2d4` (geschat) |
| 8/10 zwart | vak 540,470,140,380: `#2e302d`; 10 gevel vak 860,250,110,350: `#5e6469` | plint `1a1a1a`, 10 `494f57` (--zon) |
| Poortje | vak 489,250,50,450: gem. `#7f6b69` (schaduw, C laag), steen `#6c4949` | `7a4e46` (geschat) |
| 8/6 baksteen boven | geen meting | `7a4a42` / `7e4a3e` (geschat) |
| 6 tegels | geen meting (wit geglazuurd, schaduw) | `dcdcd8` (geschat) |

## Bronnen
Beelden alleen in `.cache/mapillary/img/` (gitignored), nooit in git of het spel.

| Beeld | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| Mapillary 461588831612860 | 16 en buur (rood met balkon), 54°, 7,4 m | Mapillary-bijdrager, 2018-09-04 | CC BY-SA 4.0 |
| Mapillary 1057461544742335 | 10 (zwarte pui) | 2018-09-04 | CC BY-SA 4.0 |
| Mapillary 287451776425146, 198565158800015, 525495421939268 | 8 (Hanx) en het Poortje | 2018-09-04 | CC BY-SA 4.0 |
| Mapillary 149500120414645 | 6 (Capricio), 53° | 2020-05-05 | CC BY-SA 4.0 |
| RCE 18425 | "Bij Akerkhof 8": Poortje 1683 | RCE | CC0 |

## Spawn-URL's
Poort 5173 (of 5471 in de worktree); voor kleur `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`:
- 16 `?campos=-240.3,1.7,322.8&look=-232.5,5,334.4&fov=60`; 14 `?campos=-234.2,1.7,318.9&look=-226.9,3.5,330.9&fov=60`
- 12 `?campos=-229.1,1.7,311.1&look=-219.4,7,326.3&fov=60`; 10 `?campos=-221.2,1.7,306.3&look=-212.1,7,321.9&fov=60`
- 8 + Poortje `?campos=-210,1.6,306&look=-208,3.5,320&fov=60`; 6 `?campos=-203.5,1.7,301.8&look=-197.5,4.5,314.4&fov=60`
- overzicht 16–12 `?campos=-238,1.7,314&look=-226,6,329&fov=60`; 6 en 8 schuin `?campos=-196,1.6,305&look=-199,4.5,315&fov=60`

## Rondes
r1: bakken + 5 spawnshots (16–12 overzicht, 10/8 gezicht, 8 + Poortje, 6 schuin): Poortje stond eerst rechts van 10 in plaats van links (tussen 10 en 8) → verplaatst, en daarna als eigen knoop (de smoketest eist dat een knoop binnen zijn gevelbreedte blijft). Coplanair 1,1 → 0,01 m² (plint/penanten/hekwerk aangepast). Geen foto-overlay: de Mapillary-poses van dit stuk zijn onbetrouwbaar (zie akerkhof-4.md) en de foto's zijn grazend op de begane grond.
