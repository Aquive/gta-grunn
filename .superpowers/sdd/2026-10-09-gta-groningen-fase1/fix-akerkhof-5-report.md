# fix-akerkhof-5: Akerkhof plak 4b (22, 32/34) en plak 5 (16, 14, 12, 10, 8, 6)
Branch `wt/akerkhof-5`, niet gemerged of gepusht. Commits: plak 4b, plak 5, fix Poortje-knoop, rapport. Geen van de 8 BAG-id's was eerder gebakken (placements.json, scripts/bake/*.mjs, docs/panden/*.md gecontroleerd). **"Akerkhof 34" in akerkhof-3 is een Commons-bestandsnaam** (foto toont het bankgebouw rechts en 32/34 links); Akerkhof 32 en 34a-f zijn één BAG-pand (0014100010920610).

| Plak | Script → GLB | Knopen | Driehoeken | kB | glb-coplanar | Draw calls |
|---|---|---|---|---|---|---|
| 4b (22, 32/34) | `scripts/bake/akerkhof-4b.mjs` → `akerkhof-4b.glb` | 5 (22 oost/west/Schoolholm, 34 oost/zuid) | 7,5k | 115 | 0,07 m² (ak22-oost, speklaag/impost) | +0 |
| 5 (16, 14, 12, 10 + Poortje, 8, 6) | `scripts/bake/akerkhof-5.mjs` → `akerkhof-5.glb` | 7 (6 gevels + `ak10-poort`) | 6,8k (neon/letters ~2k, ijzer 0,6k) | 135 | 0,01 m² | +0 |

## Wat gezien is en wat geschat
- **22 (De Globe)**: Commons 11783146 is frontaal: oostdeel (8,4 m = 745 px, 88,7 px/m) volledig gebouwd uit de foto (traveeën, boogjes, pijlers); westdeel (poort, erker met kegeldak, trapgevel) schuin; de Schoolholm-zijgevel (15,9 m) en achterkanten geschat. De eerdere aanname in akerkhof-4 (trapgevel = buurpand 20) klopte niet: het is het westelijke bouwdeel van 22 zelf.
- **32/34**: de BAG-footprint heeft een 11,6 m oostzijde (plein) en 18,7 m zuidzijde; beide gebakken (donkere baksteen, witte speklagen, wit/grijs gestreept portaal). Schuin gezien op Commons 11783268 en Mapillary 2020; traveeën, hoogtes, dak geschat.
- **Plak 5**: geen Commons-foto's; alleen Mapillary 2018/2020 schuin op de begane grond van 16, 10, 8 (Hanx), het Poortje van 1683 en 6 (Capricio). **14 en 12 geheel geschat**, alle verdiepingen/daken geschat. Het Poortje is een gang van 2,3 m tussen 10 en 8 zonder eigen BAG-pand: eigen knoop `ak10-poort` (BAG-id van 10, gevelbreedte 2,26 m) links van 10 gezien vanaf de straat.
- Kleuren: gemeten met `fotokleur.mjs` (geen factor). De foto's van plak 5 zijn in schaduw: witte/zwarte vlakken zijn schaduwmetingen en als geschat gemarkeerd (`--zon` zou wit grijs maken). 22 en 34 oost: bewolkte autobelichte foto's met `--zon`-regel van akerkhof-1. **De gevels van 22 en alle van plak 5 kijken naar het NNW en staan op 12:00 in de schaduw**: kleur is niet naast de foto te beoordelen (meting in het spel: ak22 oost `#503d3c` vs foto `#a7796c` zonder zon).

## Spawn-URL's (poort 5173 of 5471; voor kleur `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 22 oost+west (foto-standpunt): `?campos=-264.4,1.6,342.2&look=-270,5.5,360&fov=50`; 22 oost `?campos=-270.4,1.7,344.5&look=-265.9,5,357.8&fov=60`; 22 west `?campos=-282.0,1.7,349.4&look=-279.8,5,363.2&fov=60`; 22 Schoolholm `?campos=-244.1,1.7,355.7&look=-255.6,5,363.6&fov=60`
- 34 oost `?campos=-319.4,1.7,359.8&look=-334.9,7,363.6&fov=60`; 34 zuid `?campos=-318,1.7,392&look=-340,7,372&fov=60`
- 16 `?campos=-240.3,1.7,322.8&look=-232.5,5,334.4&fov=60`; 14 `?campos=-234.2,1.7,318.9&look=-226.9,3.5,330.9&fov=60`; 12 `?campos=-229.1,1.7,311.1&look=-219.4,7,326.3&fov=60`; 10 `?campos=-221.2,1.7,306.3&look=-212.1,7,321.9&fov=60`
- 8 + Poortje `?campos=-210,1.6,306&look=-208,3.5,320&fov=60`; 6 `?campos=-203.5,1.7,301.8&look=-197.5,4.5,314.4&fov=60`; 6/8 schuin `?campos=-196,1.6,305&look=-199,4.5,315&fov=60`

## Zorgen / open punten
- **Veel geschat**: plak 5 is een eerste plaatsing (alleen begane grond gezien); 14 en 12 zonder enige foto. Bij betere foto's (Commons van de Praediniussingel-zijde of Mapillary frontaal) herdoen.
- **Foto's te schuin voor overlay**: Mapillary-poses uit meta-diepenring.json zijn ook hier onbruikbaar; alleen voor 22 is één overlay met Commons gemaakt (assen/vensters/pijlers sluiten, erker eerst met verkeerd gewikkelde vlakken, daarna hersteld).
- **BAG-schil bij 22**: het niet-gebakken deel van de footprint van 22 wordt als donkerpaars baksteen-schil getoond (ronde, hoge vorm) en bedekt deels de westvleugel; moet nog kloppen met `fitShells`/`schil` (geen opties aangepast).
- **Mogelijke fout in akerkhof-3**: "Van Daal & Meyer" op Commons 11783268 (drie traveeën, lei, kajuiten, stenen onderbouw) lijkt het zuidelijke, **geschatte** deel van BAG …733 (36–40c); te herbouwen naar die foto.
- Schaduwkleur: zie hierboven; voor een eerlijke kleurcontrole is een tijdstip nodig waarop de zon op NNW-gevels staat (bv. juni, ~19:30), buiten de referentieregel.
- Shots: plak 4b 5 browserruns (3 spawnshots + overlay + 1 herhaling), plak 5 6 runs (meer dan de 3 van de richtlijn; twee waren herhaling na de Poortje-fix); geen Playwright-script in de repo, hulpscripts in `/private/tmp/claude-501/s/219603948244/scratchpad/akerkhof-5/` (`shot.mjs`, `spawn.mjs`, `fp.mjs`).
- `public/changelog.json` niet gecommit.
- Niet nagebouwd: Eeterie de Globe/Humanitas-ruitopschriften, Lente Verswaren-bord, Manneken-pis op Capricio, logo's.

## Controle
`npx vitest run tests/bakeKit.test.js tests/panden.test.js`: 28/28 (smoketest dwong de Poortje-knoop binnen zijn gevelbreedte). Volledige suite via browserlock: 4030 tests groen. Vite 5471 gestopt.
