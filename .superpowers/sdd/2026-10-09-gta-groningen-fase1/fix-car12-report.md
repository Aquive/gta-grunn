# fix-car12: Carolieweg plak 1 en 2

Branch `wt/car12`, `fase1` erin gemerged (placements automatisch, `docs/panden.md` handmatig). Volledige vitest: 364 bestanden / 4037 tests groen.

## Gebakken (4 BAG-panden, 7 gevelknopen)
- `carolieweg-1` (5,6k driehoeken, 107 kB): Carolieweg 33 (3 knopen: Oosterstraat-, hoek-, Carolieweggevel), Oosterstraat 55 (2 knopen), Carolieweg 31. glb-coplanar totaal 12,3 m² (grootste enkele 0,75 m²).
- `carolieweg-2` (1,0k driehoeken, 19 kB): Carolieweg 23 (BAG ...917972). glb-coplanar 0,9 m².
- +0 draw calls.

## Niet gebakken (geen bruikbare foto)
32 (...955991), 30 (...906598), 29 (...913532), 27 (...934690), ...913531 (adres niet in de BAG-cache), 25 (...951709), 24/26 (...923332). Carolieweg is autovrij: Mapillary heeft alleen Oosterstraat-opnamen, Commons alleen 31, 33, 23, 55 en zwart-witte RCE-overzichten (1980). Geen van de BAG-id's stond al gebakken.

## Kleur (allemaal geschat, behalve 31)
33, 55, 23: bewolkte foto's, fotogemiddelde, geen wit kozijn ≥ 8 px (crème natuursteen) dus geen wb/wit-anker. 31: `--zon` (#af8e7a), witte delen overbelicht. Op de foto oogt de oranje benedenbaksteen van 33 lichter dan gemeten (#77533c); niet op het oog bijgesteld. Hexen/vakken in de docs.

## Spawn-URL's (voeg toe `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 33: `?campos=252.5,1.7,300.5&look=252.5,5.5,314.5&fov=52`
- 55: `?campos=257.5,1.7,306.5&look=243.5,5.5,311.0&fov=42`
- 31: `?campos=233.0,1.6,320.2&look=240.0,4.8,322.0&fov=64`
- 23: `?campos=211.5,1.7,334.5&look=217.3,7.5,337.3&fov=60`

## Open punten
- Hoogtes en verdiepingsverdeling geschat (perspectief); 23: BAG-hoogte 7,98 m is het achterdeel, model 13 m eave / 17,8 m topgevel.
- Hoekschuine 33 is op de foto een bredere erker dan de BAG-schuine (2,06 m).
- Geen opschriften (De Kleine Kasteleine 2017, Kunst enZO 2013 verouderd).
- Commons-thumbs op 1920 px (1600 is geen toegestane thumbmaat); 6 s pauze aangehouden.
- Straatdek ongewijzigd. Vite 5475 gestopt.
