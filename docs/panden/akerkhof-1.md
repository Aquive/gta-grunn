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

## Rondes
r1: eerste bak + 3 vergelijkingen (11, 15, 17); indeling en assen klopten meteen; bakstenen te fel oranje t.o.v. de foto's → alle bakstenen donkerder naar de foto (geen compensatie), halsgevel van 17 breder (hals 2,0 m). r2: nog één controle van 11 en 17 (zie rapport). Resterend verschil: bomen/lantaarn voor de gevel, pilaren van 15 zijn effen in plaats van rolsteen.

```standpunten
1 foto:panden/akerkhof-1/ref/p11.jpg campos=-211.8,1.5,272.6 look=-215.9,4.9,260.45 fov=62
2 foto:panden/akerkhof-1/ref/p13.jpg campos=-217.3,1.6,270.4 look=-222.9,5.0,262.85 fov=66
3 foto:panden/akerkhof-1/ref/p15.jpg campos=-226.9,1.6,273.8 look=-229.1,5.4,264.85 fov=62
4 foto:panden/akerkhof-1/ref/p17.jpg campos=-230.0,1.5,278.6 look=-234.85,6.1,266.65 fov=62
```
