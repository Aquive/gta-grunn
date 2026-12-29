# fix-vfinish: camera-curve + HDR-lucht van foto's (`?beeld=2`)

Branch `wt/vfinish`. Staat standaard uit; zit in `?mooi=1` en in het menu Grafisch (knop "Camera en lucht", F9).
Unit-tests groen. De volledige suite: 379 bestanden en 4208 tests, allemaal groen.

## Wat er gebouwd is

### 1. Camera-curve (grade-pass, `src/post.js` + pure `src/lib/beeld.js`)
- Achter `#define BEELD` in de bestaande grade-pass. Er komt geen extra pass op volle resolutie bij.
  - **Curve.** De Volta-`film`: AgX-inset, dan een S-curve, kleur, en de AgX-outset. Scènegrijs 0,25 komt uit op 0,43. Zon op steen (1,5–2,5) komt uit op 0,86–0,94. Zwart blijft zwart. De JS-tweeling `film()` is getest.
  - **Lucht inhouden.** De lucht wordt tot 1,6× ingehouden (`heldSky`). Diepe schaduw gaat overdag tot 3× open (`liftedShade`). Beide kijken naar de lage-resolutie gloedkopie, het bestaande 1/16-bloomniveau met een tent-filter.
  - **Oog.** Het oog is één extra kolom rechts aan dat 1/16-niveau. De tweede verkleining (`mDownEye`) rekent daar het log-gemiddelde uit, met 9×7 monsters waarbij het midden zwaarder telt. Daarna mengt hij traag met de vorige waarde (1,1/s): `bl2`/`bl2b` wisselen elkaar elk beeld af (ping-pong). Er komt dus geen pass bij. De opening blijft tussen 0,6 en 2,3.
  - **Lichtmeter zonder Karis.** De eerste verkleining weegt met `?beeld=2` niet meer volgens Karis (`first = 2`, alleen begrensd op 16). Met Karis bleef de lichtmeter te laag en ging alles 2–3× open (eerste proefbeeld: flets).
- **Knoppen per uur.** `BEELD_TIMES` volgt de zonhoogte, net als TIMES bij Volta: −12°, −4°, 4°, 22° en 50°. Per punt zijn er zeven knoppen: con, sat, cool (koel in de schaduw), warm (warm in het licht), open, key en grain. Bij regen of een dicht dek gaat het naar `BEELD_RAIN`: vlakker, minder kleur, helderder oog. `renderSystem.js` (`beeldNow`) rekent ze alleen opnieuw uit als zon, regen of dek veranderen.
- **Optioneel (3).** Korrel alleen in het donker (`grain`, 's nachts) en een lichte lensrand (×0,22). Kost niets extra: het zit in dezelfde shader.

### 2. HDR-lucht van foto's
- **`scripts/fetch-hdri.mjs`.** Haalt vijf CC0 pure-sky HDRI's op van Poly Haven, op 2k. De ruwe bestanden gaan naar `.cache/hdri/` (niet in git). Het pakt ze uit, zet de zon midden in de foto en haalt de zonneschijf weg (de gloed blijft). Foto's zonder zon worden afgevlakt tot 3× het gemiddelde, zodat er geen tweede maan in staat. Elke foto wordt opgeslagen als twee bestanden:
  - `public/sky/sky-<id>.webp`: 2048×512, kleur in 8 bits als √(c/1,8);
  - `public/sky/sky-<id>-hdr.webp`: 512×128, lossless, 0–8 stops, met een blokmaximum zodat bilineair filteren nooit te laag uitkomt.
- **Samen 110 KB download**, ruim binnen de 2 MB. Bronnen staan in `public/sky/hdri.json`.

| id | Poly Haven | waarvoor |
|---|---|---|
| helder | Kloofendal 43d Clear (Greg Zaal) | dek < 0,2 |
| half | Kloofendal 48d Partly Cloudy (Greg Zaal, Jarod Guest) | gewoon overdag |
| grijs | Kloofendal Overcast (Greg Zaal) | regen > 0,3, dik dek of bewolking > 0,82 (ook 's nachts) |
| avond | Qwantani Sunset (Greg Zaal, Jarod Guest) | zon tussen −7° en 9° |
| nacht | Kloppenheim 07 (Greg Zaal, Jarod Guest) | zon < −7° |

- **`src/skyFoto.js`.** Bevat `FOTO_GLSL` en wordt in `src/skyLucht.js` gebruikt voor de koepel én de env-kubus. De env-kubus gaat via PMREM naar `scene.environment`, dus de foto staat ook in spiegelingen en in het omgevingslicht.
  - **Draaien.** De foto wordt naar de azimut van de spelzon gedraaid. In hoogte vervormt `bWarp` hem zo dat de fotozon op de hoogte van de spelzon komt; horizon en zenit blijven staan.
  - **Zon, maan en sterren** blijven van ons. Sterren worden achter heldere wolken gedoofd.
  - **Helderheid** volgt onze eigen lucht (`photoGain`): het fotogemiddelde wordt de luminantie van zenit en horizon uit `skyLight`, met een beetje van die kleur erbij ('s nachts meer, voor de stadsgloed). Uur, weer, bewolking en speldatum lopen dus via de bestaande `scene.userData.lucht` en `.rain`.
  - **Regen** maakt het beeld de helft vlakker en ×1,35 helderder.
  - **Wisselen.** Bij een wissel vloeien twee foto's in 4 s in elkaar over. Tijdens het overvloeien wordt de env-kubus ongeveer 5× gebakken (reden `foto`). Zonder zon drijft de foto langzaam mee.
  - **Laden.** Foto's laden op aanvraag; er staan er hooguit 3 op de GPU (2048×512 RGBA8 ≈ 4 MB per stuk). Tot de eerste foto binnen is, toont het spel de oude verstrooiingslucht. Daarna vloeit die in 1,5 s over in de foto.
  - **Minder bakwerk.** Zodra de foto er helemaal staat, slaat de bake de atmosfeerkubus (256²×6) over. Het bakken wordt daardoor goedkoper.
- **Debug.**
  - `window.__lucht.foto` geeft { a, b, mix, loads }.
  - Met `debug=1` geeft `__post.readEye()` de oogopening en de verdeling van de helderheid rondom (`around`). Dat leest terug van de GPU: alleen voor dev.

## Metingen
- **Opzet.** Playwright met `GPU_ARGS` + `--disable-gpu-vsync --disable-frame-rate-limit`, viewport 1280×720, `date=2026-06-23&weer=droog&perf=1&dynres=1&clock=0`. Per plek ~19 s inregelen en 8 s meten. De machine werd gedeeld, dus reken op ±1–2 ms ruis.
- **"post"** is gemeten met alle post-passes geïsoleerd: 60× `__post.render(..., {skipScene: true})` met een sync via `readPixels`, mediaan van 5 runs.

| plek / uur / dpr | frame gem. uit → beeld | p95 uit → beeld | post-passes uit → beeld |
|---|---|---|---|
| Grote Markt 12:00, dpr 1 | 7,85 → 8,58 · herhaling 11,21 → 10,90 ms | 11,4 → 12,9 · 17,3 → 17,0 | 0,477 → 0,482 · 0,493 → 0,513 ms |
| Grote Markt 21:45, dpr 1 | 8,92 → 10,01 | 13,3 → 15,5 | 0,480 → 0,495 |
| Folkingestraat 12:00, dpr 1 | 11,50 → 12,21 | 26,8 → 27,7 | 0,500 → 0,520 |
| Folkingestraat 21:45, dpr 1 | 12,08 → 10,80 | 27,5 → 25,3 | 0,565 → 0,493 |
| Grote Markt 12:00, dpr 2 | 11,69 → 12,13 | 25,5 → 24,1 | 1,81 → 1,89 |
| Folkingestraat 21:45, dpr 2 | 13,25 → 13,85 | 27,5 → 28,5 | 2,44 → 2,49 |

- **Post-passes: +0,005 tot +0,02 ms op dpr 1 en +0,05 tot +0,08 ms op dpr 2.** Dat is ruim binnen de 0,5 ms. De frametijden schommelen in beide richtingen binnen de ruis (zie de twee Grote Markt-runs: 7,9 tegenover 11,2 ms voor dezelfde stand). De koepel kost per pixel ongeveer evenveel als eerst: 2–4 lookups in de foto tegenover 6 ruislookups voor het wolkendek.
- **Draw calls: +0.** Gemeten als mediaan over 3 s per frame: Grote Markt 207 (uit) tegenover 206 (beeld). In beide gevallen is het maximum ~328 als de schaduwcache opnieuw tekent. Losse metingen gaven eerst 331 tegenover 206; dat bleek zo'n schaduwcache-frame. Op kwaliteit `hoog` blijft het aantal passes gelijk. Op `standaard` (geen bloom) lopen de twee kleine verkleiningen (1/4 en 1/16) toch, voor de meting: dat zijn 2 extra calls.
- **Download: +110 KB.** Er wordt geen nieuwe shadercode op de lit-materialen gezet; alleen de grade-pass, de koepel en het env-materiaal veranderen.

## Test-URL's (http://localhost:5173)
- Grote Markt middag: `?x=47&z=113.5&h=0.14&time=12:00&date=2026-06-23&weer=droog&beeld=2`, ter vergelijking zonder `&beeld=2`.
- Folkingestraat middag: `?x=-125&z=400&h=2.9&time=12:00&date=2026-06-23&weer=droog&beeld=2`, ter vergelijking zonder `&beeld=2`.
- Folkingestraat avond (foto `avond`): `?x=-125&z=400&h=2.9&time=21:45&date=2026-06-23&weer=droog&beeld=2`, ter vergelijking zonder `&beeld=2`.
- Nacht (foto `nacht`, oog 2,3, korrel): `?x=47&z=113.5&h=0.14&time=23:30&date=2026-06-23&weer=droog&beeld=2`.
- Regen (foto `grijs`, vlak en helder): `?x=47&z=113.5&h=0.14&time=14:00&date=2026-06-23&weer=regen&weather=rain&beeld=2`.
- Overvloeien zien: start om `time=21:00` met `&beeld=2` en zet met T de dagcyclus aan (door de schemering). Of wissel met J het weer: van helder/half naar grijs in 4 s.
- Alles mooi: `?mooi=1` zet nu ook `beeld=2` aan. Met `&beeld=0` zet je alleen dit onderdeel uit.

## Zorgpunten / open
- **Stemming.** Het beeld is met `beeld=2` duidelijk lichter en opener dan eerst: zonnige muren gaan bijna naar wit en schaduwmuren worden lichter. Dat doet Volta ook, maar het kan als "flets" overkomen. De knoppen staan op één plek, `BEELD_TIMES` in `src/lib/beeld.js`. Hoe ver de schaduw open mag zetten `open` en `BEELD_LOCAL.openRef` (nu 0,22, de waarde van Volta). Hoe helder het oog wil zet `key`. Advies: laat de gebruiker dit eerst bekijken. Vindt de gebruiker het te vlak, zet dan `openRef` op ~0,12 en `con` op ~1,8.
- **Niet Nederlands.** De HDRI's komen uit Zuid-Afrika en Duitsland (Kloofendal, Qwantani, Kloppenheim). Voor de lucht is dat goed genoeg, maar het zijn geen Hollandse wolken. "Grijs" is Kloofendal Overcast. Op Poly Haven staan geen echte Nederlandse pure skies.
- **Nachtfoto.** Kloppenheim 07 is eigenlijk een bewolkte schemerlucht die donker gemaakt wordt; Volta gebruikt hem ook zo. Zijn heldere plek is afgevlakt, dus er komt geen tweede maan, maar onze sterren worden op zijn wolken gedoofd.
- **Zon en foto uit de pas.** Een zonfoto heeft zijn zon op 6–48°. De vervorming brengt de gloed naar de spelzon. Bij een winterzon van 10° wordt de onderkant van de foto wel sterk samengedrukt en de bovenkant uitgerekt. Dat is niet storend gezien, maar ook niet in de winter getest.
- **Wolken staan stil.** Het oude wolkendek dreef; de fotowolken staan stil, behalve bij grijs en nacht, die heel langzaam draaien.
- **Kwaliteit `standaard`:** +2 kleine passes (zie metingen). Kwaliteit `laag` heeft geen post, dus daar zit alleen de foto-lucht in en niet de curve.
- **Samenspel met de andere vlaggen niet gemeten.** Alleen `beeld=2` los is gemeten, niet samen met `licht=2`/`schaduw=2`/de rest van `mooi=1`.
- `public/changelog.json` niet gecommit (buildbestand).
