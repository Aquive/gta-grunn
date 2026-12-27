# Stationsstraat, plak 2: nr. 10, 8, 6 (oostwand, gevels naar het westen) en 7, 5 (westwand)

Script `scripts/bake/stationsstraat-2.mjs` (hulpjes `huisKit.mjs`) → `public/models/stationsstraat-2.glb`: vijf gevelknopen, 7,3k driehoeken, 120 kB, +0 draw calls, glb-coplanar 2,1 m². Geen van de vijf BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).

```standpunten
1 mapillary:523962745433123
2 mapillary:486650305890554
3 foto:panden/stationsstraat-2/ref/c10790023.jpg campos=-261.6,7.8,569.2 look=-248.35,7.8,572.2 fov=60
```

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `ss10-voor` | 0014100010934660 (nr. 10, 1989, 13,56 m) | naoorlogs kantoor, rode baksteen, witte kozijnen, winkelpui + pijler van steenstrips | 5,98 m | schuin (Mapillary 2018); maten **geschat** |
| `ss8-voor` | 0014100010941710 (nr. 8/8a, 1884) | wit stuc, topgevel, twee boogramen beneden, erker/loggia met balkon rechts | 5,93 m | schuin (Mapillary 2018); assen **geschat** |
| `ss7-voor` | 0014100010939089 (nr. 7, 1882, rijksmonument 486348) | vijf traveeën, gele begane grond, midden­portiek, balkons, kajuit | 11,89 m | RCE-omschrijving + schuin (2018): traveeën/hoogtes **geschat**; baksteenkleur **geschat** |
| `ss6-voor` | 0014100010906577 (nr. 6/6a, 1884, rijksmonument 486377) | drie traveeën, banden, twee tiers halfzuilen, portiek links, kajuit | 6,96 m | **gezien** frontaal (Commons 10790023, 148,3 px/m) |
| `ss5-voor` | 0014100010920570 (nr. 5, 1880) | rode baksteen, witte lijsten, winkelraam + portaal, mansarde | 5,89 m | schuin (Mapillary 2018), linkerhelft; assen **geschat** |

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --zon`, zonder wb: geen neutraal vak in dezelfde zon)
| Pand | Foto | Vak | Modus | **hex in script** |
|---|---|---|---|---|
| 6 baksteen | Commons 10790023 (2010-07-02, zon, 1280×2327) | 1085,1243,60,30 | `--zon` (controle met wit-anker op zuil 440,1500,50,90: #3f3734) | **#3b3431** |
| 6 speklaag / fries / wit / leien / plint | idem | 1085,1283,60,8 / 250,860,180,24 / 440,1100,40,120 / 330,660,60,50 / 280,2110,100,20 | `--zon` | **#978a7f / #8d836d / #d7dcd9 / #2b323b / #585750** |
| 10 baksteen | Mapillary 486650305890554 (2018, zon) | 1800,345,130,50 (controle 1830,420,100,40: #373130) | `--zon` | **#3a3433** (spel #4d403a; de baksteen is écht donker in de foto) |
| 5 baksteen | Mapillary 214543896871486 (2018, zon) | 110,260,30,150 (235,380,35,100: #a89e8f) | `--zon` | **#9e9185** |
| 7 geel (begane grond) | Mapillary 523962745433123 | 10,520,50,150 | `--zon`, geen LET OP | **#fae89e** |
| 8 wit stuc | Mapillary 486650… vak 1275,500,50,70 → #92a1a1 | in de schaduw van de buurpanden, géén wit anker in dezelfde schaduw | **geschat** | #e4e1d7 |
Geschat (niet gemeten): 7 baksteen (#4a3730) en leien, 8 kozijnen/panelen/dak, 10 witte kozijnen en steenstrips, 5 witte lijsten en dak, alle kozijnen en ijzerwerk.

## Rondes
Ronde 1: 3 shots (Mapillary 1 en 2, Commons 6 frontaal). Verbeterronde: speklagen van 6 dikker, kajuit als massief blok met ramen ervoor. Overlay: vormen en volgorde kloppen; de pose van de Mapillary-beelden wijkt een paar meter af.
**Open:** de BAG-schilvulling steekt boven de kroonlijst van 6 als bruine baksteenblok uit (de schil wordt op de hoogste punt van het profiel gedrukt, de kajuit): zichtbaar bij een standpunt boven de gevel; niet verder opgelost (src/ niet aangeraakt).

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons: File:20100702 Stationsstraat 6 Groningen NL.jpg (2010-07-02, Wutsje, CC BY-SA 3.0; pageid 10790023). Mapillary (CC BY-SA 4.0): 523962745433123, 486650305890554, 214543896871486 (2018-09-04). RCE 486348 (nr. 7), 486377 (nr. 6). Geen Street View.

## Spawn (poort 5173, kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Straatbeeld oostwand 10, 8, 6 en westwand 7 vanuit het zuiden/midden: `?campos=-257.481,1.745,582.962&look=-255.555,1.695,573.15&fov=82`
- Nr. 10/8/6 vanaf het noorden: `?campos=-259.572,1.792,593.329&look=-257.463,1.747,583.554&fov=82`
- Nr. 6 frontaal: `?campos=-261.6,7.8,569.2&look=-248.35,7.8,572.2&fov=60`

## Straatdek
Ongewijzigd.
