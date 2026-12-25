# fix-peperstraat-23: Peperstraat plak 2 (8, 10, 12, 14, 15, 17) en plak 3 (16, 18, 19, 20, 25)
Branch `wt/peperstraat-23`, niet gemerged of gepusht. Geen van de 11 BAG-id's was eerder gebakken (placements.json, scripts/bake/*.mjs incl. poelestraat-*, docs/panden gecontroleerd). Details per pand (gezien vs geschat, bronnen, spawn): `docs/panden/peperstraat-2.md` en `-3.md`; `docs/straatref/peperstraat.md` kreeg een verwijzing.

| Plak | Script → GLB | Knopen | Driehoeken | kB | glb-coplanar | Draw calls |
|---|---|---|---|---|---|---|
| 2 (8, 10, 12, 14, 15, 17) | `scripts/bake/peperstraat-2.mjs` → `peperstraat-2.glb` | 6 | 10,4k (neon/letters ~4,5k) | 176 | 0,46 m² (kozijn/glas pe8) | +0 |
| 3 (16, 18, 19, 20, 25) | `scripts/bake/peperstraat-3.mjs` → `peperstraat-3.glb` | 5 | 5,8k | 105 | 0,31 m² | +0 |
Gedeeld: `scripts/bake/peperstraatKit.mjs` (lijstgevel, spits-/rondboog-gaten, luifel).

## Gezien vs geschat (kort)
- **Frontaal gezien (Commons, goed):** 18 (57000077, 2017) en 20 (105602335, 2015; topgevel 1834 met spitsboogvensters). Maten uit de foto geschaald op de BAG-breedte.
- **Deels:** 8 Caïro (Mapillary 2018, schuin: pui, luifel, kleuren), 15 (alleen bakstenen pijler, in schaduw), 25 (rechterdeel op Commons 57000120, ~1,5 m breed).
- **Geheel geschat (geen beeld, ook niet in de ~68/84 Commons-foto's, die bijna allemaal de Pepergasthuis-binnenplaats tonen):** 10, 12, 14, 16, 17, 19.
- Kleuren gemeten met `fotokleur.mjs` (18: --zon; 20 en 25: bewolkt = geschat; 15: schaduwfoto, terugrekening via `hexUitFoto(…, LICHT.schaduw)`). **Cairo-oranje is geschat** (`#9a6020`, alleen deels beschaduwde pixels gemeten).
- Namen volgens OSM 2026-03: Caïro grillroom, Karaokebar Sing Along, 't Pakhuis, Donovan's, Streetlife, Dorst!?; Club Bordeaux is OSM 2022 (mogelijk verouderd). Overal eenvoudige borden in neutrale huisstijl (geen keten).

## Spawn-URL's (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 8 `?campos=281.0,1.7,165.9&look=287.4,3.8,162.9&fov=60`; straat noord→zuid `?campos=288.6,1.7,166.5&look=293.5,5,182&fov=75`; 17+15 `?campos=292.0,1.7,171.5&look=283.5,5,181.5&fov=70`
- 10 `?campos=286.1,1.7,174.8&look=292.6,4.5,172.0&fov=60`; 12 `?campos=288.2,1.7,182.0&look=295.6,7,178.8&fov=60`; 14 `?campos=292.1,1.7,191.0&look=299.4,4.5,187.8&fov=60`; 15 `?campos=289.7,1.7,168.0&look=283.3,4.5,170.8&fov=60`
- 16 `?campos=294.1,1.7,199.2&look=302.6,4.5,196.4&fov=60`; 18 `?campos=298.1,1.7,208.1&look=305.7,4.5,205.6&fov=60`; 19 `?campos=298.4,1.7,189.0&look=291.8,5.5,191.4&fov=60`; 20 `?campos=300.9,1.7,216.3&look=308.4,6,213.6&fov=60`; 25 `?campos=305.7,1.7,209.6&look=299.0,4.5,211.9&fov=60`

## Zorgen / open punten
- **Veel geschat** (10, 12, 14, 16, 17, 19 geheel; 15 en 25 grotendeels): Mapillary dekt alleen het noordelijke stuk (tot ~z 175) en niet de zuid-/oostwand; zodra er Commons-/Mapillary-beelden van 10–17 en 19 komen, herdoen. Pand 12 is 15,1 m hoog (BAG) en zeer waarschijnlijk te regelmatig.
- Zwarte poort tussen 11 en 15 (2,7 m, geen BAG-pand) en het 1640-poortje van het Pepergasthuis (zuidelijk van 20, bij 22) niet gebakken; 23 (Commons 57000120, gele pui, oranje deur) zit in geen van deze plakken.
- Geen overlay: Mapillary-poses van de steeg liggen 6–9 m zuidelijk (zie peperstraat-1); gevergelijkt op het oog met 3+1 spelshots per plak.
- Niet nagebouwd: sfinx en menu-posters bij Caïro, maaswerk in de spitsboogvensters van 20, de rood-gele schildborden van 25 (2017).
- Kleur 20 (`#90736d`) en 25 oogt in de zomerzon grijsroze/blauwpaars; komt uit bewolkte HDR-foto's, mogelijk te flets.
- Hulpscripts in `/private/tmp/claude-501/s/219603948244/scratchpad/peperstraat-23/` (`shot.mjs`, `cams.mjs`, `fp.mjs`). Referentiebeelden in `.cache/panden/peperstraat-23/ref/` (gitignored). `public/changelog.json` niet gecommit. Vite 5471 gestopt.
