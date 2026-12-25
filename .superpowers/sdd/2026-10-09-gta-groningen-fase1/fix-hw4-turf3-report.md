# fix-hw4-turf3: hardewikerstraat-4 + turfsingel-3

Branch wt/hw4-turf3 (2 plak-commits + rapport). Niet gemerged/gepusht. Vitest volledig: 364 bestanden / 4033 tests groen. Vite 5473 gestopt. changelog.json in geen enkele commit.

## Dubbelcheck
Geen van de 11 BAG-id's was al gebakken (placements.json, bakscripts, docs/panden).

## turfsingel-3 (3 van 6 gebakken)
- Gebakken: Turfsingel 19 (frontaal, Commons 'Turfsingel 195'), 21 en 17 (alleen randstroken van die foto; rest geschat). 1,5k driehoeken, 41 kB, +0 draw calls, glb-coplanar 0,4 m².
- **Niet gebakken, geen foto**: 23, 20a/b, 22/30 (de 'Turfsingel 24-26', '29' en panorama-foto's tonen andere panden; geen Mapillary).
- Hexen (foto c11701218, bewolkt, wb = wit kozijn 326,760,14,300): 19 baksteen #b08f82 (vak 130,830,140,350), plint #769099, deur #605b63, dak #c3c6a1; 21 #c7b0a8; 17 wit #dde3dc, ruitwerk #a19a9a. Kozijnen/glas/bruin overstek geschat.
- Spawn: `?campos=15.0,3.2,-314.0&look=24.0,5.0,-298.0&fov=50` en `?campos=34.0,3.2,-314.0&look=24.0,5.0,-298.0&fov=50` (+ referentielicht).

## hardewikerstraat-4 (4 van 5 gebakken)
- Gebakken: 35, 42-58 (34,5 m), 41, Oude Boteringestraat 71 (Hardewikerstraatgevel, 23,6 m). 6,4k driehoeken, 94 kB, +0 draw calls, glb-coplanar 0 m².
- **Niet gebakken, geen foto**: 39 (Corneliagasthuis).
- Hexen: 35 muur #cbba92 (--zon, geen wb), kozijnen #baac7c, plint #373c43; 42-58 #9c877b en 71 #e6d0ba (noordgevels in schaduw: fotogemiddelde #625751 / #8c857b teruggerekend met `hexUitFoto(…, LICHT.schaduw)`, rest 0); 41 **geschat** #efe9dc (overbelicht/geklipt, terugrekenen buiten bereik).
- Ontdekking: schaduwmuren als "bewolkt"-fotogemiddelde nemen geeft veel te donkere muren in het spel (eerste shot); terugrekenen met `hexUitFoto(…, LICHT.schaduw)` klopt (voorbeeld: 71 wordt crème, zoals in het echt). Eerdere plakken met schaduw-hexen in 'bewolkt-modus' (bv. ooster-6 42/40: #594c4d/#615152) zijn waarschijnlijk te donker: nalopen.
- Spawn: `?campos=-170.4,2.0,-188.2&look=-180.0,1.3,-185.5&fov=83`; `?campos=-204.5,2.9,-176.1&look=-213.9,2.7,-172.6&fov=82` (+ referentielicht).

## Open punten
- Turfsingel 19: de foto is hoog-key; de gemeten baksteen (#b08f82) oogt in het spel bleker/roziger dan op de foto (dak #c3c6a1 ook licht). Niet op het oog bijgesteld; betere foto zoeken.
- 17, 21 (turf) en grote delen van 42-58, 41, 71 geschat (randstroken resp. grazende foto's); 35: volgorde raam/deur niet eenduidig; Mapillary-pose ~8 m ernaast (overlay valt niet exact).
- 42-58 wb op grijze stoeptegels (geen wit kozijn in beeld): minder betrouwbaar.
- Niet gebakken: Turfsingel 23, 20a/b, 22/30, Hardewikerstraat 39: foto's gezocht (Commons-zoek was 'too busy'; straatref-lijst en categoriemembers leverden niets). Mogelijk later met Commons-categorie 'Turfsingel (Groningen)' opnieuw.
- Straatdek: niets gewijzigd.
