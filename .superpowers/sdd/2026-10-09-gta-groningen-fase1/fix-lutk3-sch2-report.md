# Rapport lutk3-sch2 (lutkenieuwstraat-3 + schoolstraat-2)

Branch `wt/lutk3-sch2`, commits: Turftorenstraat 28; Schoolstraat plak 2 (+ docs). Niet gemerged/gepusht.

## Gebakken (van 10 BAG-id's: 3 panden, 4 gevelknopen)
- **Turftorenstraat 28** (0014100010935126): `tt28-voor`, 859 driehoeken. Hex (bewolkt = geschat): baksteen #896155 (topgevel idem: eigen meting #a18b88 overbelicht), omlijsting #c9c199, deur #313332, kroonlijst #bab9b8, plint #847976.
  Spawn: `?campos=-396.6,5.3,142.2&look=-391.4,5.3,155.7&fov=48.5`
- **Poelestraat 38 / Schoolstraat 2a-2b** (0014100010953134): `sch2a-poel` (9,2 m) + `sch2a-zij` (14,1 m). Hex `--zon` (RCE 2008): stuc #e5e8c5 (rendert groenig-crème; bewolkte foto is grijzer: twijfelpunt), omlijsting #bdbc9d; dak/kozijn geschat.
  Spawn: `?campos=320.5,1.8,113.0&look=306.5,5.0,98.0&fov=58`
- **Schoolstraat 3-5** (0014100010930252): `s35-voor`; geel #d0aa65, plint #2f3846 (beide `--zon`). Overlay klopt goed.
  Spawn: `?campos=310.8,1.6,97.5&look=314.5,4.85,88.3&fov=66`
Alle spawns + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.
Totaal ~5k driehoeken, 82 kB, +0 draw calls. glb-coplanar: 0,0 m² en 1,1 m².

## Overgeslagen (geen foto of identiteit onzeker; geen van de id's was eerder gebakken)
- 0014100010956492 (Turftorenstraat 24/26, Lutkenieuwstraat 33): projectie van de footprints op Mapillary 290187662573862 laat het witte hoekhuis uit Commons 'Turftorenstraat 26 Lutkenieuwstraat 33' op BAG …907051 vallen; adres↔BAG dus onzeker. Mogelijk kandidaat voor een volgende plak met 907051.
- 0014100010946365 (31), …956484 (44), …22189670 (29a-e), …935120 (42): geen enkele foto; Mapillary heeft geen opnamen in de Lutkenieuwstraat zelf (tegels leeg).
- 0014100010927626 (Schoolstraat 7): geen betrouwbare foto. 0014100010923194 (4/6): alleen heel schuin en klein (RCE 2008).

## Open punten
- Standpunt 2 van schoolstraat-2 (RCE) kijkt nog niet langs de straat (camera geschat); geen vormprobleem zichtbaar.
- Stuckleur 2a: zon-meting geeft #e5e8c5 (groenig); controleer bij een volgende meting met bewolkte foto.
- Zijgevel 2a (ramen) en alle daken geschat.
- Steengroeve: `--schaduw --wit` niet gebruikt (geen wit kozijn in schaduw in beeld).
