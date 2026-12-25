# Akerkhof, plak 1

Script `scripts/bake/akerkhof-1.mjs` (+ gedeelde hulpjes `scripts/bake/akerkhofKit.mjs`) → `public/models/akerkhof-1.glb`: knopen `ak5-voor`, `ak9-voor`, `ak11-voor`, `ak13-voor`, `ak15-voor`, `ak17-voor`; ~10,5k driehoeken (neon/letters ~4k), 180 kB, dezelfde drie materiaalgroepen (+0 draw calls). `node scripts/glb-coplanar.mjs`: 0,36 m².

**Vervangt het oude besluit van 2026-12-19 ("geen GLB, geen frontale foto's")**: er bleken wel frontale Commons-foto's van CWKramer (2010) van Akerkhof 11, 13, 15 en 17 te bestaan (`Groningen Akerkhof 11/13;/15/17.JPG`, toen niet in de straatref-index omdat de geosearch ze miste). 9 en 5 blijven alleen grazend gezien.

## Welke gevel op welk BAG-pand
| BAG | Adres | Besluit |
|---|---|---|
| 0014100010937446 | Akerkhof 5 / Stoeldraaierstraat 2e-g (1949, 4,6 m, 14,3 m hoog) | **gebakken, geschat**: smal hoog natuursteengrijs blok met raster van vensters (alleen heel schuin gezien) |
| 0014100010921027 | Akerkhof 9 (Van Vuure) | **gebakken, deels geschat**: zwart granieten begane grond met bronzen pui en renaissance-venster met verguld ornament en markies (rand van de Commons-foto van 11); verdiepingen geschat |
| 0014100010921028 | Akerkhof 11 (Claudia Sträter; Stoeldraaierstraat 46) | **gebakken, frontaal gezien** (7,8 m, vier traveeën, marmergrijs pui, wit kroonlijst met tandlijst) |
| 0014100010956480 | Akerkhof 13 (Sissy-Boy) | **gebakken, schuin gezien** (3 traveeën, bovenste verdieping lager, witte kroonlijst met vier consoles) |
| 0014100010949394 | Akerkhof 15 (Junior Shop) | **gebakken, frontaal van onderen** (drie traveeën, groen glas-in-lood, donkergrijs front met drie luifelkasten, rolsteenpijlers) |
| 0014100010947954 | Akerkhof 17, 19-1 (Apotheek Venema, halsgevel 1733) | **gebakken, frontaal gezien** (gouden randen, cartouche 1733, twee winkelramen met crème lijst) |

Geen van de zes was eerder gebakken (gecontroleerd in `public/models/placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`: alleen dit doc noemde 5 en 9, met "niet gebakken").

## Gezien vs geschat
- **Gezien (frontaal)**: 11 (assen, raamhoogtes, kleuren, pui), 15, 17 (halsgevel, markiezen, balkonhekken, neon). 13 schuin: aantal traveeën, kleuren, witte pui met zwarte stijlen.
- **Geschat**: hoogte en breedte van 13's vensters (± 0,2 m), de hoogtes tot de nok (BAG), de zijkanten en daken; 9: de twee bovenverdiepingen; 5: het hele raster en de materialen.
- **Namen**: claudia sträter (etsletters in het glas, foto 2010; OSM: Claudia Sträter), SISSY-BOY (foto 2010; OSM Sissy-Boy; het zonlogo is niet nagebouwd), JUNIOR SHOP (foto 2010, grijze schreefletters op wit luifelkastje), Apotheek Venema (rode neonschrift in de winkelramen, foto 2010; Van Vuure op nr. 9 is niet als bord nagebouwd, geen foto van het bord).

## Bronnen
Beelden alleen in `.cache/panden/akerkhof-1/ref/` (gitignored), nooit in git of het spel.

| Beeld | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 11613589](https://commons.wikimedia.org/?curid=11613589) | Akerkhof 11, frontaal; 9 rechts. Standpunt 1 | CWKramer, 2010-09-27 | CC BY-SA 3.0 nl |
| [Commons 11652490](https://commons.wikimedia.org/?curid=11652490) | Akerkhof 13, schuin. Standpunt 2 | CWKramer, 2010-10-01 | CC BY-SA 3.0 nl |
| [Commons 11652471](https://commons.wikimedia.org/?curid=11652471) | Akerkhof 15, frontaal van onderen. Standpunt 3 | CWKramer, 2010-10-01 | CC BY-SA 3.0 nl |
| [Commons 11614134](https://commons.wikimedia.org/?curid=11614134) | Akerkhof 17, frontaal. Standpunt 4 | CWKramer, 2010-09-27 | CC BY-SA 3.0 nl |
| Mapillary 954970915332688, 139067388211724, 139369491554464 (dashcam 2021-04-20), 296222855246196 (2012) | straatbeelden, grazend: 5 en 9 | CC BY-SA 4.0 | |

## Straatdek
Ongewijzigd: de generator toont al oker visgraat met grijze goot (Mapillary 2020/2021, 1231814437252491), zie `docs/straatref/akerkhof.md`.

## Spawn-URL's
Het ongetrapte spel, poort 5173 (of 5471 in de worktree):
- 11: `?campos=-212.4,1.7,270.9&look=-215.9,5.0,260.4&fov=60`; 13: `?campos=-219.3,1.7,273.2&look=-222.9,5.0,262.9&fov=60`
- 15: `?campos=-226.0,1.7,275.4&look=-229.1,5.0,264.9&fov=60`; 17: `?campos=-231.4,1.7,277.1&look=-234.8,6.0,266.6&fov=60`
- 9: `?campos=-206.1,1.7,267.5&look=-209.8,5.5,258.2&fov=60`; 5: `?campos=-194.1,1.7,262.7&look=-197.6,5.5,253.3&fov=60`

## Herkleur (meting, 2026-12-25)
Regel uit docs/panden.md "Kleur kiezen": hex per pand gemeten met `node scripts/fotokleur.mjs <foto> x,y,w,h --zon` (muurvakken zonder ramen/lijsten/bomen), geen factor. Beoordeeld in `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog` (let op `weer=droog`: 21 juni geeft anders regen).

| Pand | Foto (vak, x,y,w,h in 2400×1800) | Gemeten gemiddelde | Hex voor | Hex na |
|---|---|---|---|---|
| 11 | p11 (bewolkt, `--zon` gebruikt: zie onder) 752,520,44,300 · 956,520,40,290 · 1160,520,40,290 | `#957569`/`#9b7565`/`#9a7668` | `86503f` | `7a5f59` (lint `876862`) |
| 13 | p13 (zon, schuin, half in schaduw) 790,300,90,300 · 1070,720,50,240 | `#8b7063`/`#8f786e` | `865240` | `70615f` (lint `7b6b68`) — flets, geschat |
| 15 | p15 (zon, frontaal) 620,280,80,600 · 1006,530,48,410 · 1334,530,46,410 | `#ac8b78`/`#b08c78`/`#b08b77` | `946a52` | `947569` (lint `a07e71`) |
| 17 | p17 (bewolkt, `--zon`) 1372,680,64,280 · 744,800,46,280 · 1450,660,54,300 | `#947b6e`/`#8f7c6e`/`#987d71` | `764434` | `786562` (lint/strek `87706d`) |
| 9 | rand van p11 (bewolkt) 1640,800,30,160 | `#8f766b` | `82503f` | `705f5c` — smalle strook, geschat |
| 5 | geen bruikbare foto (natuursteen/crème, geen baksteen) | – | `b8b2a2` | ongewijzigd |

Afwijking van de regel: p11 en p17 zijn **bewolkte** foto's (Commons, CWKramer 2010-09-27), maar toch met `--zon` omgezet. Reden: de camera belicht automatisch, het gemiddelde is even licht als de zonfoto's p13/p15 (L 0,59–0,61 tegen 0,57–0,67); `--bewolkt` zou `#957569`-achtige hexen geven die in de spelzon +0,08 L te licht zijn. Dit is dezelfde keuze als in het rapport fix-baksteenkleur (`#7e655f` voor p11).

## Rondes
r1: eerste bak + 3 vergelijkingen (11, 15, 17); indeling en assen klopten meteen; bakstenen te fel oranje t.o.v. de foto's → alle bakstenen donkerder naar de foto (geen compensatie), halsgevel van 17 breder (hals 2,0 m). r2: nog één controle van 11 en 17 (zie rapport). Resterend verschil: bomen/lantaarn voor de gevel, pilaren van 15 zijn effen in plaats van rolsteen.

```standpunten
1 foto:panden/akerkhof-1/ref/p11.jpg campos=-211.8,1.5,272.6 look=-215.9,4.9,260.45 fov=62
2 foto:panden/akerkhof-1/ref/p13.jpg campos=-217.3,1.6,270.4 look=-222.9,5.0,262.85 fov=66
3 foto:panden/akerkhof-1/ref/p15.jpg campos=-226.9,1.6,273.8 look=-229.1,5.4,264.85 fov=62
4 foto:panden/akerkhof-1/ref/p17.jpg campos=-230.0,1.5,278.6 look=-234.85,6.1,266.65 fov=62
```
