# Poeleplein, plak 2: Poelestraat 33, 31, 29 en 27

Gebakken volgens `docs/panden.md`: `scripts/bake/poeleplein-2.mjs` → `public/models/poeleplein-2.glb` (vijf knopen, ~10,8k driehoeken, 165 kB, +0 draw calls).
Poelestraat 23 (BAG 0014100010916214, City Vintage) is **niet gebakken**: geen bruikbare foto (alleen uiterst schuin aan de beeldrand).

**Opschriften** (projectregel 2026-12): THE BLOKES (crème letters op donkerblauw, kleine THE, luifel FOOD - BAR - LOUNGE, Jupiler-schijf, Coca-Cola), Twister (geel, vet, Commons-foto), BROUWERIJ (gouden letters, Mapillary), GUSTO op 31 (OSM 2026; op de foto uit 2018 staat geen opschrift: **geschat**).

## BAG ↔ gevels (op beeld gecontroleerd, volgorde oost → west)
| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `p33-voor` | 0014100010909217 | grijs-lila lijstgevel, 3 assen, gouden sierstukken, The Blokes | 8,39 m | Commons 'Poelestraat 33-33a.jpg' (frontaal) |
| `p31-voor` | 0014100010913559 | donkere baksteen, witte vensters met blauwe latei, rode pui | 6,57 m | Mapillary 1087787055063932, 230523362182091 |
| `p31-strook` | — (gat 31\|29) | steeg met groene poort | 0,82 m | Commons 29, Mapillary |
| `p29-voor` | 0014100010956005 | rode baksteen, hoekblokken, fronton, Twister (rijksmonument 18664) | 6,10 m | Commons 'Groningen Poelestraat 29.jpg' |
| `p27-voor` | 0014100010937319 | wit geschilderd, erker, dakkapel, De Brouwerij | 6,04 m | Mapillary 1087787055063932 |

De spec-rijen kloppen niet: de grijs-lila gevel met Blokes is 33 (OSM Blokes), 31 is de baksteengevel ernaast (niet naast de Blokes "donkerrood" = rode pui), 29 is 3 assen hoog (BAG-hoogte 6,4 m is het achterhuis; gevel ~9 m).

## Bronnen (alleen vorm/kleur; lokaal in `.cache/panden/poeleplein-2/ref/`, niet in git)
| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Commons 'Poelestraat 33-33a.jpg' (Hardscarf) | CC BY-SA 4.0 | 2017-02-12 | 33, standpunt 1 |
| Commons 'Groningen Poelestraat 29.jpg' | licentie niet gecontroleerd (API-limiet), Commons-bestand | – | 29, standpunt 2 |
| Mapillary 1087787055063932, 230523362182091, 493085155148546 (CC BY-SA 4.0) | | 2018-09-04 | 31, 27, kleuren, standpunten 3-4 |
| RCE 18664 | | | consoles, tympaan 29 |

**Gezien:** 33 geheel (frontaal), 29 geheel boven de ramen en eerste lagen, 31 bovenbouw, 27 bovenbouw en erker.
**Geschat:** kroonlijst/dak 31, pui 31 en 27, dakvormen, dieptes, GUSTO, de steeg.

## Standpunten

```standpunten
1 foto:panden/poeleplein-2/ref/c-33-33a-43.jpg campos=300.41,6.65,111.62 look=302.98,6.65,123.34 fov=70.89
2 foto:panden/poeleplein-2/ref/c-29-43.jpg campos=286.56,5.09,114.68 look=288.72,5.09,126.49 fov=41.67
3 foto:panden/poeleplein-2/ref/m-1087787055063932-43.jpg campos=290.34,1.9,114.05 look=289.64,3.22,124.03 fov=75.8
4 foto:panden/poeleplein-2/ref/m-230523362182091-43.jpg campos=289.23,1.9,113.34 look=297.33,3.2,119.23 fov=75.8
```
Draai met `--extra "&kerstmarkt=0&date=2026-03-04"`. Standpunten 3 en 4: de SfM-pose klopt niet (yaw ~40–60° fout), daarom met de hand uit gevelhoeken (f ≈ 1000 px op 2048, kantelhoek ~7°); het terras (parasols) vult het beeld.

## Rondes
`.cache/panden/poeleplein-2/ronde1` … `ronde3`. 1: eerste bak, sierstukken te spits, kroonlijst 33 ~0,4 m te hoog. 2: sierstukken rond, kroonlijst omlaag, zolderramen 29 zichtbaar. 3: fronton/fries van 29 ~0,5–1 m omlaag. Rest: terrassen, parasols, mensen.

## Straatdek
Niet van toepassing (geen plak 1 van de straat).
