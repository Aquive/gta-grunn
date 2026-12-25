# fix-akerkhof-4: herkleur akerkhof-1/-2 (gemeten) + plak 4 (zuidwand 30, 28, 26, 24, 20, 18)
Branch `wt/akerkhof-4`, niet gemerged of gepusht. Commits: herkleur (akerkhof-1 en -2 samen), plak 4. Volledige vitest: 361 bestanden, 4015 tests groen.

## 1. Herkleur (fotokleur.mjs, geen factor)
Beoordeeld in `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`. **Let op `weer=droog`**: zonder geeft 21 juni regen (random weer van de datum); ook in docs/panden.md toegevoegd.

| Pand | Foto | Hex voor → na | Betrouwbaarheid |
|---|---|---|---|
| ak11 | p11 (bewolkt, `--zon`) | 86503f → 7a5f59 | goed |
| ak13 | p13 (zon, schuin, deels schaduw) | 865240 → 70615f | middel (flets) |
| ak15 | p15 (zon) | 946a52 → 947569 | goed |
| ak17 | p17 (bewolkt, `--zon`) | 764434 → 786562 | goed |
| ak9 | rand van p11 | 82503f → 705f5c | laag (smalle strook) |
| ak5 | geen foto (natuursteen) | b8b2a2 ongewijzigd | – |
| ak35 | p33 (zon) | 6f3f30 → 9c8073 (eerst aa897a, te bleek) | goed; foto fel belicht |
| ak37 | p33 linkerrand (schaduw pijlers) | 6a4036 → 847c7a | laag, grauw |
| ak19 | Mapillary 2024 (`--bewolkt`) | 764838 → 9a7a65 | laag |
| ak21 | idem | 7a4a3c → 948780 | laag, grauw |
| ak23 | idem (wit pleister) | e6e3dc → dbdcd8 | redelijk |
| ak25 | geen foto | 7e5040 ongewijzigd | – |
Lint/strek-kleuren evenredig meegenomen. 1 verificatieronde: 11-/15-/35-shots (3 shots); 15 en 11 sluiten, 35 was te roze → daarna naar `9c8073` bijgesteld (niet opnieuw geshot). Driehoeken en overlap ongewijzigd (akerkhof-1 10,5k / 0,36 m², akerkhof-2 8,8k / 0,26 m²).
**Afwijking**: p11 en p17 zijn bewolkt, toch met `--zon` omgezet (camera belicht automatisch; L gelijk aan de zonfoto's p13/p15, en zo kwam ook fix-baksteenkleur op `#7e655f`). Met `--bewolkt` zouden ze ~+0,08 L te licht zijn. Besluit van de hoofdsessie gevraagd of dat zo blijft.
Backlogpunt 'Akerkhof-1/2 baksteen per pand opnieuw meten' is weggehaald.

## 2. Plak 4
Geen van de 6 BAG-id's was eerder gebakken (placements.json, scripts/bake/*.mjs, docs/panden/*.md gecontroleerd). `scripts/bake/akerkhof-4.mjs` → `public/models/akerkhof-4.glb`, 6 knopen, **7780 driehoeken, 132 kB, +0 draw calls, glb-coplanar 0,19 m²** (grootste: ak20 0,13 m², onbekend welke twee vlakken).

| Pand | Status |
|---|---|
| 30 (14,0 m, Stadswerkplaats) | frontaal gezien: Commons "Groningen Akerkhof 30.JPG" (CWKramer 2010) op 14 m geschaald; hex `8e6f64` (gemeten, `846560` te mauve) |
| 28 (5,4 m) | ± 60 % gezien (rechterderde van dezelfde foto, links van 30); hex `684b4d`; linkerhelft/begane grond geschat |
| 26, 24 | geschat uit dashcam-sliver; pleister `868c8c` |
| 20 (Hof van Holland) | geschat (zijkant + zwarte deur 20A); `868c8c` |
| 18 (Dumo) | geschat, laag (BAG 3,9 m), bord DUMO |

Spawn-URL's (poort 5173 of 5471; voor kleur `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`):
- 30 `?campos=-315.4,1.7,353.5&look=-308.7,5.5,372.3&fov=60`; 28 `?campos=-303.4,1.7,357.9&look=-299.4,5.5,369.2&fov=60`
- 26 `?campos=-297.9,1.7,355.9&look=-293.9,5.0,367.3&fov=60`; 24 `?campos=-291.8,1.7,351.7&look=-287.2,5.0,365.0&fov=60`
- 20 `?campos=-259.5,1.7,333.6&look=-251.6,4.5,346.3&fov=60`; 18 `?campos=-247.3,1.7,327.8&look=-240.3,3.0,338.8&fov=60`

Shots: 1 (Commons p30) met overlay, 2× herhaald (na kleurwijziging); 2 spawnshots (24/26, 20/18) voor de structuur. Overlay van 30 sluit goed (traveeën, vensters, gevelrand, gootlijn).

## Zorgen / open punten
- **Mapillary-poses uit `meta-diepenring.json` zijn voor dit stuk onbruikbaar** (2921949874736593, 504824387526136: camera kijkt ± 40° ernaast / ± 8 m verschoven). Alleen standpunt 1 (Commons).
- 26/24/20: de dashcam is onderbelicht/blauwig (gemeten `#7d828a`/`#959ba4`, h ~260), daarom is gekozen voor de neutrale zonmeting `#868c8c` van 20 voor alle drie: ze zijn nu grijswit. Bij een betere foto opnieuw meten.
- Gebakken 30: benedenopeningen zijn te diep gebogen t.o.v. de foto (rechthoekig met ondiepe boog), speklagen minder dicht; dakkleur komt uit de BAG-schil (donker blauwig in zon), niet uit de foto (groenig mos).
- ak28 en ak20: kleine coplanaire plekken (ak20 0,13 m² in de omlijsting, ak28 ≈ 0).
- Niet gebakken, voor een volgend plak: 22 (De Globe, wit/rode hoek; Commons 11783146 bestaat), 32, 34 (Commons 11783268); plak 5.
- `public/changelog.json` is niet gecommit.

## Controle
- `npx vitest run tests/bakeKit.test.js tests/panden.test.js`: 28/28; volledige suite via browserlock: 361 bestanden, 4015 tests groen.
- Vite 5471 gestopt. Hulpscripts: /private/tmp/claude-501/s/219603948244/scratchpad/akerkhof-4/ (spawn.mjs, fp.mjs, mont/zoomafbeeldingen).
