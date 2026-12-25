# fix-ooster6: herijking --wb (oosterstraat 2/3/5) + oosterstraat-6

Branch wt/ooster6 (3 commits + dit rapport). Niet gemerged/gepusht. Vitest volledig: 364 bestanden / 4033 tests groen. Vite 5471 gestopt.

## 1. Herijking (docs/panden/oosterstraat-2/3/5.md hebben de volledige oud → nieuw-tabellen met foto, vak, wb-vak)
wb-vakken nu witte kozijnen in hetzelfde licht (geen wegmarkering/asfalt/bestelbus); steeds met 1-3 controlevakken.
| Pand | oud | nieuw |
|---|---|---|
| 47 | #463434 | #493330 |
| 49 | #4e4748 | #504742 |
| 51a | #a4a7b1 | #aba7a2 |
| 51b | #858891 | #898888 |
| 53 | #8d8e8b | #928e82 |
| 46 / 52 | #b4b8b7 | #bab8aa |
| 45 | #7f8fa0 | #8a8d89 |
| 43 | #433a38 | #453938 |
| 41 | #abaaa3 | #afa9a5 |
| 44 | #604846 | #614842 |
| 42 | #433d41 | #594c4d (nu schaduw/bewolkt-modus) |
| 40 | #484144 | #615152 (idem) |
| 19 crème / graniet | #e3d9c8 / #a29a90 | #e4d8cc / #a39993 (wb-vak was uitgebrand: factoren 1,0) |
| 20 / 24 | #765f63 | #775f5e |
| 21 / 23 | #4f4b4f | #4e423d (nieuw zonvak: oude lag in de schaduw) |
| 22 | #abbab8 | #ffffde (ondergrens: R,G geklipt; oud vak bevatte het raam) |
Besluiten: 42/40 hingen op de oostwand in de ochtendschaduw (foto 813302169287947): wb-vak was de zonnige bestelbus → nu schaduw-kozijn, bewolkt-modus. 21 en 22: vak vervangen (schaduw resp. raam).
Foto 486182859255590 (45) en Commons 11612709 (19, 1920 px) stonden niet meer in .cache: opnieuw gehaald (token alleen uit .env.local; Commons met pauze). Eén controleshot per plak in het referentielicht: kleuren zoals gemeten.
Backlogpunt 'Oosterstraat 2/3/5 herijken' → alleen vormpunten + 22-ondergrens blijven.

## 2. oosterstraat-6 (18, 17, 16, 14, 12, 13/15)
- Dubbelcheck: geen van de 6 BAG-id's in placements.json / bakscripts / docs/panden (alleen straatref).
- 10,6k driehoeken, 185 kB, +0 draw calls (geen nieuw materiaal), glb-coplanar 1,1 m² (<5). Geen overlap met plak 5 (aansluitende footprints; modellen 12 cm uit de BAG-lijn).
- Foto's: Commons frontaal voor 18 en 16 (+ rechterstrook 14), Commons 19 voor 17, Mapillary schuin voor 12, 13/15.
- Hexen (foto, vak, wb-vak in docs/panden/oosterstraat-6.md): 18 #ab8350 (zon), 16 #9a8169, 14 #957c61 (pui #b5ae88), 12 #6e5f5b, 17 #575b64, 13/15 #574c4e.
- Shots: 3 + 2 (één verbeterronde: pui-ruiten lagen achter het pui-blok). Eindstand goed in vorm.
- Namen: OSM wint (12 Vintage Island, 14 The Smooth Brothers, 16 Oddity, 18 Kinki); op de 2020-foto's hing Vintage Island nog aan 16, Oddity op 20.

## Spawn-URL's (http://localhost:5173/..., + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Plak 6 oostwand: `?campos=189.6,2.4,174.0&look=197.0,3.5,173.0&fov=62`
- Plak 6 vanaf zuiden: `?campos=194.5,2.4,189.0&look=192.0,4.0,170.0&fov=52`
- Plak 6 westwand (17, 13/15): `?campos=191.5,2.4,170.0&look=182.0,4.5,175.0&fov=62`
- Controle herijking: plak 2 `?campos=249.7,2.4,292.7&look=243.4,3.1,285.0&fov=52`; plak 3 `?campos=237.2,2.6,270.9&look=232.1,3.3,262.4&fov=53.6`; plak 5 `?campos=206.8,2.5,201.7&look=201.6,3.2,193.2&fov=52`

## Open punten
- 22: foto overbelicht, hex #ffffde is ondergrens; betere foto zoeken.
- 14: alleen rechterstrook gezien; 12/17/13-15 schuin: assen, hoogtes, portaalpositie (±1 m) geschat; hoogtes 18/16 uit foto (BAG 8,5 / 6,3 m).
- Borden Smooth Brothers, Vintage Island, Big Bazar, pipoos: kleur geschat/uit foto, niet gemeten; pipoos staat in brandStyles roze, foto toont rood.
- Backlog: aangepast (herijk weg, 6-punt toegevoegd). public/changelog.json niet gecommit (gecontroleerd per commit).
