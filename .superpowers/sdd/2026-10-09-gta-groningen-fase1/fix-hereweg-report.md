# fix-hereweg — Hereweg → Van Mesdagkliniek

Branch `wt/hereweg` (worktree `../gta-grun-wt-hereweg`; fase1 aan het begin (ceec689) en vóór de commit (c505156)
gemerged). Gebruikersvraag: "voeg de hereweg toe tot aan Van Mesdag ongeveer".

## Wat er is
- **Speelgebied** `src/lib/hereweg.js` `hwShapes()` (in `lib/hoogkerk.js` `playShapes`): de Hereweg vanaf het
  spoorviaduct (kern, z ≈ 1040) tot de Verlengde Hereweg/Helper Westsingel (750, 2054) met een buffer van 75 m (een
  bouwblok diep, zoals de Paterswoldseweg), plus het Sterrebos (hoek Waterloolaan/Helperzoom) als eigen vorm.
  "Van Mesdag" = de FPC Dr. S. van Mesdagkliniek (oostkant, z 1690..2005): de voorkant ligt erin, het binnenterrein
  niet. (De Mesdagstraten liggen in de Schildersbuurt, west; niet bedoeld.) Geen hele wijken (getest ±250 m).
- **Tegels:** nieuwe Herewegtegels `city-h0.json` (0,18 MB) en `city-h1.json` (0,02 MB): `lib/cityTiles.js`
  `tileOf` geeft ten zuiden van core.maxZ + 150 voor x ≥ core.minX + 400 nu `h<k>` (was: kern). `tileBit('h<k>')` =
  20 + k (`HEREWEG_FIRST_BIT`; contextmasker decodeert exact tot bit 23). Zonder tegels groeide city.json naar 3,80 MB;
  nu 3,61 MB (de strook z 1062..1212 en lijn 50 blijven in de kern). **Gevolg:** het Hereweg-fietspad dat vroeger als
  kernitem tot z 1474 uitstak, zit nu in h0 (test aangepast).
- **Data** (eigen cache `.cache/hw`): één OSM- en 3D BAG-tegel voor de oostkant van het zuidelijke deel (de rest
  kwam al uit de contextring en de Paterswoldseweg-tegels), BAG-gebruiksdoel (3177 vbo's), 20 rijksmonumenten,
  PDOK-luchtfoto (2×4), gemeentebomen (4120), straatobjecten en **parkeervakken** (1829) via
  `fetch-hoogkerk.mjs --hw` en `fetch-pw-gemeente.mjs --hw`. BGT (2399 nieuwe objecten) en AHN (0 nieuw) met de
  bestaande scripts. GTFS niet opnieuw gefilterd: `public/gtfs.json` had de 6 Hereweg-haltes al (lijnen 50/51).
- **In de corridor** (x > 250, z > 1062): 313 BAG-panden, ~180 wegdelen (23 secondary, gescheiden rijbanen bij de
  Waterloolaan en de Máximaweg, 32 fietspaden), 917 bomen, 171 lantaarns, 16 verkeerslichten, 89 borden,
  6 bushaltes (Vechtstraat, Zuiderplantsoen, Thomsonstraat, alle met GTFS-koppeling/abri). **Lijn 50** (Haren) staat
  nu in de lijnkeuze na lijn 9 (max. 30 → 32 routes, zodat geen andere lijn wegvalt): bussen rijden over de Hereweg.
- **Ringweg N7** (Weg der Verenigde Naties) ligt onder de Hereweg in de tunnel van het Zuiderplantsoen; trunk telt in
  `lib/osm.js` niet als spelweg, dus geen gelijkvloerse kruising. De Máximaweg (parallelweg) kruist wel gelijkvloers.
- **Parkeervakken:** nieuw `scripts/derive-parkeervakken.mjs` (zonder netwerk/UA) voegt alle ruwe caches samen
  (dubbelen op geometrie; de WFS-fid verschilt per verzoek) → 3984 → 4193 vakken.
- `public/context.bin` opnieuw (ring nu tot x 1398), `public/wegwijzers.json` ongewijzigd na opnieuw bouwen.

## Metingen (GPU, 1280×720, `?perf=1`)
| Plek | fps | draw calls | driehoeken | p95 |
|---|---|---|---|---|
| Begin `?x=372&z=1120&h=3.14` | 60 | 189 | 1,20 M | 17,3 ms |
| Sterrebos `?x=475&z=1453&h=3.14` | 60 | 147 | 1,43 M | 17,3 ms |
| Van Mesdagkliniek `?x=633&z=1866&h=3.14` | 60 | 150 | 1,00 M | 17,4 ms |
Geen consolefouten.

## Controle
- `npm run verify:spawnlinks -- --url http://localhost:5356 --filter hereweg`: **4/4 OK**.
- Tests: `tests/hereweg.test.js` (8 nieuw: weg/Sterrebos/kliniek-gevel/kruisingen erin, bebouwing ±60 m, geen
  wijken ±250 m, aansluiting op de kern, Zuiderbegraafplaats/Zuiderplantsoen/kliniekterrein/Helpman erbuiten,
  omtrek, h-tegels, ophaaldekking). Aangepast: `cityTiles` (h-tegels i.p.v. "Hereweg blijft kern"),
  `playArea`/`paterswolde` (ringlimiet 1600 → 1800; nu 1685 punten), `cityPack` (city.json < 3,7 MB i.p.v. 3,6).
  22 betrokken testbestanden (abri, bgt, bus, city*, ground*, parkeervakken, railViaducts, wegwijzers, …): 272 groen.
  Volledige suite niet gedraaid (landing).

## Spawn-URL's (ook in `docs/hereweg.md`)
- Begin, net ten zuiden van het spoorviaduct: `?x=372&z=1120&h=3.14`
- Sterrebos / Waterloolaan: `?x=475&z=1453&h=3.14`
- Kruising Máximaweg (ringweg in de tunnel eronder): `?x=535&z=1590&h=3.14`
- Van Mesdagkliniek: `?x=633&z=1866&h=3.14`

## Gewijzigde bestanden (afgebakend)
`src/lib/hereweg.js` (nieuw), `src/lib/hoogkerk.js` (+hwShapes), `src/lib/cityTiles.js` (h-tegels), `src/context.js`
(commentaar), `scripts/fetch-hoogkerk.mjs` (`--hw`), `scripts/fetch-pw-gemeente.mjs` (`--hw`, + parkeervakken),
`scripts/hoogkerk-city.mjs` (hw-OSM/BAG/vbo/monumenten/luchtfoto), `scripts/build-city.mjs` (hw-bomen/-objecten,
lijn 50, max 32), `scripts/build-context.mjs` (hw-regio/-tegels), `scripts/derive-parkeervakken.mjs` (nieuw);
data `public/city*.json` (+ `city-h0/h1.json`), `buildings.bin`, `ground.bin`, `context.bin`, `parkeervakken.json`;
docs `docs/hereweg.md`, `docs/map.md`; tests zie boven.

## Zorgpunten / backlog
- **Wie na mij build-city draait, moet `.cache/hw` hebben** (gedeelde .cache: staat er al). `.superpowers/commit-baked.sh`
  stage't alleen `city-w*.json`: bij een rebuild ook `city-s*.json` en `city-h*.json` meenemen (Licht).
- **`npm run fetch:gtfs` wordt door de privacyhook geweigerd** (e-mailadres in de UA van `fetch-gtfs.mjs`, ook als de zip
  al in de cache staat). Hier niet nodig; UA generiek maken (Licht; niet mijn script, niet aangepast).
- **Grasplukjes op het asfalt** (ook in de kern, bv. `?x=372&z=1120`): kleine graspollen midden op de rijbaan; bestaand
  gedrag, niet van deze uitbreiding (Middel, nakijken waar ze vandaan komen).
- **Parkeervakken Paterswoldseweg** ontbreken nog steeds (geen ruwe cache): `node scripts/fetch-pw-gemeente.mjs` (zonder
  `--hw`) haalt ze nu ook op, daarna `node scripts/derive-parkeervakken.mjs` (Licht).
- Ringweg-tunnel/Zuiderplantsoen-deksel en de muur rond de Van Mesdagkliniek niet apart nagebouwd (Middel, als gewenst).
- Ringpunten 1685 (tolerantie 2,5 m); bij nog een corridor de tolerantie per vorm verhogen.
- Tegel h1 is klein (33 panden): de 800 m-stroken beginnen bij core.maxZ + 150; prima zo, maar een eigen origine voor
  h-tegels kan er later één tegel van maken.

## Shots
- Begin: `/private/tmp/claude-501/s/219603948244/scratchpad/hereweg/shots/begin.png`
- Sterrebos/Waterloolaan: `/private/tmp/claude-501/s/219603948244/scratchpad/hereweg/shots/sterrebos.png`
- Van Mesdagkliniek: `/private/tmp/claude-501/s/219603948244/scratchpad/hereweg/shots/mesdag.png`
