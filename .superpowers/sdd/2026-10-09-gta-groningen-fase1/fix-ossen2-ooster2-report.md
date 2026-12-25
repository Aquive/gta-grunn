# fix-ossen2-ooster2: Ossenmarkt plak 2 en Oosterstraat plak 2
Branch `wt/ossen2-ooster2` (2 commits + rapport), niet gemerged of gepusht. Geen van de 12 BAG-id's was eerder gebakken. Volledige vitest: 364 bestanden / 4030 tests groen. Vite 5471 gestopt.

| Plak | Script → GLB | Knopen | Driehoeken | kB | glb-coplanar | Draw calls |
|---|---|---|---|---|---|---|
| ossenmarkt-2 (9, 10, 11, Spilsluizen 17, 3, 1) | `scripts/bake/ossenmarkt-2.mjs` | 6 | 5,9k | 113 | 3,6 m² | +0 |
| oosterstraat-2 (47, 49, 51 (2 gevels), 53, 46-50, 52) | `scripts/bake/oosterstraat-2.mjs` | 7 | 9,8k (letters ±3,4k) | 169 | 3,9 m² | +0 |

Nieuw gedeeld hulpbestand: `scripts/bake/huisKit.mjs` (`huis()` = één gevelknoop uit een beschrijving, zuinige ramen/blokken tegen coplanair). Docs: `docs/panden/ossenmarkt-2.md`, `docs/panden/oosterstraat-2.md` (bronnen, gemeten hexen met foto en vak, gezien vs geschat, standpunten, spawn).

## Spawn-URL's (poort 5173; `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Ossenmarkt 9, 10, 11, Spilsluizen 17: `?campos=-253.7,1.7,-253.3&look=-205.3,12.7,-288.8&fov=41`; Ossenmarkt 1 en 3: `?campos=-253.7,1.7,-253.3&look=-283.8,9.1,-305.2&fov=34.8`
- Oosterstraat 47/49/51 en 46: `?campos=249.7,2.4,292.7&look=243.4,3.1,285.0&fov=52`; 53 en 51: `?campos=257.7,2.4,305.2&look=249.9,3.7,299.1&fov=54`; 46/52: `?campos=251.4,2.3,297.9&look=244.0,3.6,291.3&fov=54`

## Gemeten hexen (fotokleur.mjs; details in de docs)
Ossenmarkt (Commons-panorama 2011, `--zon`): 9+10 #947761 (gem. van #9c7d63 en #8c715f), 11 #9a4c27, Spilsluizen 17 #974d23, 1 #302c27 (donker veld); 3 #57453c (Commons 2010, bewolkt).
Oosterstraat (Mapillary, geen Commons-foto's gevonden): 47 #463433, 49 #4d4746, 51a #9ca9be, 51b #7e899a (zon), 53 #888f93 (zon), 46 #b4b8b4 (witte penant; eerste vak met ruiten #8b9597 verworpen), 52 geschat = kleur 46. Niets achteraf bijgesteld; wel één meting herijkt omdat het vak ruiten bevatte.
Geschat (niet gemeten): witte lijsten/kozijnen, daken, okergeel van 53, crèmeraster van Ossenmarkt 1, bakstenen borstweringen van 46.

## Bevindingen / open punten
- **Mapillary-iPhone-foto's hebben een koele witbalans**: witte/crème muren (51, 53, 46) komen blauwgrijs uit de meting, bakstenen grauwer. Conform de regel zo gebruikt; in het spel lijken 53 en 46 daardoor koeler dan op de foto. Een zonfoto met betere witbalans of Commons-foto zou 53/51/46 kunnen herijken.
- **Oosterstraat 52 niet gezien** (geheel geschat). 46 alleen schuin gezien: vensterverdeling geschat. Hotel (53): alleen straatgevel; Heresingelzijde en terras (wijnvaten) niet gebakken; okergele omlijsting (#c9a24a, geschat) oogt te fel.
- Ossenmarkt 9+10 is op de foto één ontwerp over twee BAG-panden (zes assen, twee deuren); BAG-breedtes 8,16 + 7,72 m kloppen met de foto. Panorama-camerapositie en kijkrichting uit BAG-hoeken gekalibreerd (± 1°).
- Oosterstraat: Mapillary-poses wijken enkele meters af (geen `dx` gezet); Commons zoekopdrachten op Oosterstraat gaven niets.
- Het aantal shots lag boven het plan: ossenmarkt 3, oosterstraat 5 (3 + 2 na verbeterronde).
- `HERO_PANDEN` (src/) niet aangeraakt, conform opdracht; eventueel later bijwerken. Geen straatdekwijzigingen. `public/changelog.json` niet gecommit.
- Hulpscripts: `/private/tmp/claude-501/s/219603948244/scratchpad/ossen2-ooster2/`; referenties `.cache/panden/ossenmarkt-2/ref/` en scratchpad `ref/` (gitignored/niet in repo).
