# Rapport akst34 (akerkstraat-3 + akerkstraat-4)

Branch `wt/akst34`; commits: plak 3, plak 4 (+ placements), merge fase1 (placements via merge-placements.mjs, panden.md beide regels behouden). Niet gemerged naar fase1, niet gepusht. Geen van de 12 BAG-id's was al gebakken.

## akerkstraat-3 (docs/panden/akerkstraat-3.md): 3 gevelknopen, 3.474 driehoeken, 57 kB, glb-coplanar 0,3 m²
Gebakken: 22 (Armhuiszittend Convent, 30 m), 20 (groen tegelwerk 2018), 19/21. Niet gebakken: 16 en 18 (alleen bewegingsonscherpe, zeer schuine beelden), 11 (niet te identificeren).
Hexen (alle bewolkt = geschat): 22 #95807e (iPhone-foto 519085172581105 vak 1100,820,100,80 --wb 1472,700,20,400; dashcam-zon #7d6958 --zon --wb 447,450,18,200 verworpen: dashcam trekt naar geel), 20 #696752 (162584292471824 vak 1910,350,50,600), 19/21 #6b615c (283081413536804 vak 1000,560,25,70).
## akerkstraat-4 (docs/panden/akerkstraat-4.md): 5 gevelknopen, 6.530 driehoeken (letters ~3,1k), 117 kB
Gebakken: GKE 16 Van Erp (frontaal uit Commons 2017; hoekpand: gevel = 6,30 m oostkop, geen gedeelde muur), 24/26 Brussels Lof, 23, 25, 27. Niet gebakken: 29 (geen foto).
Hexen: Van Erp muur #d9d2c2 (vak 750,700,70,300), kroon #7d4462, omlijsting #b29f8f; 24/26 #6f6f7d (wb 692,620,14,250 op witte deurpost); 23 #c6bfad/#967e60; 25 #847c75; 27 #857c77 (geschat). Alles bewolkt = geschat; opschriften VAN ERP, Distilleerderij, BRUSSELS LOF.
## Spawn-URL's (voeg toe `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Convent/25/23/19: `?campos=-280.0,1.7,166.0&look=-283.0,4.0,196.0&fov=60`
- 20: `?campos=-281.5,1.7,196.0&look=-287.0,5.0,212.0&fov=60`
- 24/26 + Van Erp: `?campos=-280.0,1.7,185.0&look=-277.5,5.0,158.0&fov=55`
- 23/25/27: `?campos=-281.0,1.7,166.0&look=-275.0,4.5,182.0&fov=60`
(Straat-spawns zijn niet in-game gecontroleerd; de verify-shots gebruiken de Mapillary-standpunten.)
## Open punten
- Convent-tint: de bewolkte telefoonfoto's tonen rood-roze baksteen, het model (#95807e) rendert in zon lichter/tan; de zonmeting van de dashcam gaf nog gelerder. Eerste verify-shot toonde tan i.p.v. rood: hex daarna van #7d6958 naar #95807e gezet (niet opnieuw geverifieerd: één verbeterronde).
- De bewolkte hexen van 23/25/27 (en 19/21) renderen in de zonnige referentie lichter/tan dan de bewolkte foto: bewolkt-versus-zon, niet bijgesteld.
- Standpunt 1 (Van Erp) is na de eerste shot aangepast (camera zat in een gebouw) en niet opnieuw gedraaid; Mapillary-poses lagen meters naast de foto (camera in gebouw in standpunt 2/3/4), model-uitlijning visueel plausibel (24/26 en Van Erp, 20, Convent herkenbaar).
- 24/26 en 23/25/27: assen uit sterk schuine beelden geschat (±0,4–0,7 m); 27 en 25 grotendeels geschat; BAG-hoogten (Van Erp 7,39 m) kloppen niet met de foto (±11 m): model volgt de foto.
- docs/straatref/akerkstraat.md: ik heb een eigen sectie toegevoegd (bestand bestond nog niet in fase1); akst12 maakt vermoedelijk hetzelfde bestand: bij landen beide secties houden.
- Vite 5474 gestopt (zie onder). Volledige vitest (na merge fase1): 364 bestanden / 4042 tests groen.
