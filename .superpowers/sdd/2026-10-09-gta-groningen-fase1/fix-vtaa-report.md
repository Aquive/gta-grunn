# fix-vtaa — TAA (temporele anti-aliasing) naar Volta

Branch `wt/vtaa`. Melding gebruiker: "er is geen anti-aliasing meer geloof ik, ziet er wel beter uit".

## Stap 1 — diagnose (geen regressie gevonden)
Gemeten op kwaliteit hoog (localStorage `quality: 'hoog'`), 1280×720, Metal-GPU, na 35 s (dynres-opwarmtijd voorbij):

| plek | stand | dpr | cfg | samples op `post.target` | intern | dynres | fps |
|---|---|---|---|---|---|---|---|
| Folkingestraat `?x=-125&z=400&h=0` | zonder | 1 | ao,bloom,agx,cas,msaa 4 | 4 | 1280×720 | 1 | 60 |
| Folkingestraat | `?mooi=1` | 1 | idem | 4 | 1280×720 | 1 | 60 |
| Grote Markt `?x=-50&z=70&h=1.57` | zonder | 1 | idem | 4 | 1280×720 | 1 | 60 |
| Grote Markt | `?mooi=1` | 1 | idem | 4 | 1280×720 | 1 | 60 |
| Folkingestraat | zonder | 2 | idem | 4 | 2560×1440 | 1 | 60 |

- MSAA 4 staat echt aan op het scène-doel, de interne resolutie zakt niet (dynres 1,0), eco-stand greep niet in.
- CAS: `sharp 0,55` → lob −1/6,35; matig, niet te sterk.
- Conclusie: de "AA weg"-indruk komt van **shader-aliasing** door de nieuwe Volta-onderdelen (grond-normal maps, slijtruis, gevelstijl-dress, harde schaduwranden, S-curve met meer contrast): kartels/flikkering *binnen* driehoeken, die MSAA (alleen geometrieranden) niet wegneemt. Daarom geen losse fix-commit.
- Zorgpunt (niet gereproduceerd hier, wel mogelijk bij de gebruiker, "draait amper"): bij < 30 fps zakt dynres naar 0,6 en daarna zet de eco-stand de kwaliteit op **standaard = MSAA 0, bloom uit**, en die stand wordt **bewaard** (`settings.quality`, `ecoFrom`). Dan is AA echt weg. Met TAA aan krijgt ook standaard TAA (`applyAa` geldt voor elk post-niveau).
- dpr 2 + `?mooi=1` diagnoserun brak af door een vite-herlaad (eigen bewerking); de bench hieronder (dpr 2, mooi=1, dynres vast) laat zien dat het beeld hier ruim binnen 16,7 ms blijft.

## Stap 2 — gebouwd
- **`src/lib/taa.js`** (puur, MIT-kop Volta): `parseAaParam`, `applyAa` (TAA ⇒ `msaa: 0`), `halton`, `taaJitter` (Halton 2/3, 16 standen, Volta `shake`), `jitterProjection` (elementen 8/9), `TAA_TUNING`, `taaAgeK`, `taaBlend` (zelfde formule als de shader).
- **`src/post.js`**: TAA-pass `mTaa` ná de grade (LDR) en vóór CAS:
  - scène met verschoven projectie (alleen tijdens `r.render(scene)`, daarna hersteld; veeg/herprojectie/rest van het spel zien de gewone matrix);
  - 3×3-buurt in YCoCg: gewogen schatting op het onverschoven pixelmidden (exp(−2,29 d²)), dichtstbijzijnde diepte voor de herprojectie, gemiddelde ± spreiding ∩ min/max als klem (Volta);
  - herprojectie met diepte + vorige view-projectie (zelfde reconstructie als `smear()`), geschiedenis via 5-taps Catmull-Rom (HalfFloat ping-pong `hist`/`hist2`);
  - minder geschiedenis bij snelle camera (k 0,08 → 0,16) en bij geclipte geschiedenis (disocclusie, ×1,6); buiten beeld of sprong > 12 m = reset; na reset k = 1/(n+1) (snelle opbouw);
  - eigen auto/fiets/figuur: focusbol zoals de veeg (`setBlurFocus`), daar geen camerabeweging in de herprojectie; `post.wantsFocus` → gameLoop zet de focus ook bij TAA zonder blur;
  - dynres-maatwissel: oude geschiedenis blijft één beeld als `carry` (uv-gebaseerd), geen flits zonder AA bij elke stap;
  - CAS blijft op volle sterkte (`post.taaSharp = 1`, dev-knop): zag er het best uit, TAA zelf verzacht licht.
- **`src/renderSystem.js`**: `?aa=` → `applyAa(postConfig(...))`; foto/ansichtkaart na een maatwissel: `drawFull()` tekent tot de geschiedenis is opgebouwd (≤ 16 extra); dev `window.__postBench(n)` (ms per `draw()`, readPixels-gesynchroniseerd).
- **Grafisch-menu / `?mooi=1`**: `GRAFISCH_ONDERDELEN` + `{ id: 'taa', param: 'aa', on: 'taa' }`, knop "Anti-aliasing (TAA)" (`graf.taa`, NL + Gronings). `?aa=msaa` zet TAA expliciet uit (ook onder mooi=1).
- Kredieten: Volta-regel in `src/credits.js` en README uitgebreid met TAA. `docs/map.md` bijgewerkt (keten, URL-parameters, mooi-vlaggen).
- Tests: `tests/taa.test.js` (11: parse/applyAa, Halton, jitter binnen ±0,5 px en uniek, projectieverschuiving exact jx/jy px, menggewicht), `tests/graphicsFlags.test.js` (+aa onder mooi, aa=msaa).

## Metingen
De GPU-timer (`?perfgpu=1`) bleek onbruikbaar (≈15–18 ms in elke stand, vsync/ruis ±1 ms). Daarom in één pagina afwisselend gemeten met `__postBench(30)` (5 rondes, mediaan, ms per volledige draw, `dynres=0`, `mooi=1`):

| plek | dpr | MSAA 4 (nu) | TAA, MSAA 0 | geen AA | TAA t.o.v. nu |
|---|---|---|---|---|---|
| Folkingestraat | 1 | 7,65 | 7,32 | 7,16 | **−0,33 ms** |
| Grote Markt | 1 | 6,41 | 6,06 | 5,88 | **−0,35 ms** |
| Folkingestraat | 2 | 10,44 | 10,01 | 9,36 | **−0,43 ms** |
| Grote Markt | 2 | 9,37 | 8,71 | 7,79 | **−0,66 ms** |

- TAA-pass zelf: ~0,17 ms (dpr 1) tot ~0,65–0,9 ms (dpr 2); netto **goedkoper** dan MSAA 4 in alle vier gevallen.
- Draw calls: +1 (één volledige-schermpass); `?stats=1` mooi=1 Folkingestraat 220 → 222 (andere run, verkeer telt mee).
- Geheugen: MSAA-4 HalfFloat-doel weg, twee HalfFloat-geschiedenisdoelen erbij (w × h): netto minder.
- MSAA 2 + TAA bekeken (A/B-run): geen meerwaarde in de (ruizige) meting; niet aangeboden.

## Controleshots (3)
- Still Folkingestraat vóór (`mooi=1&aa=msaa`) / na (`mooi=1`), uitsnede gevelranden: dakranden en schuine lijnen even glad als MSAA, baksteen iets zachter, geen spookranden.
- Grote Markt (TAA) met auto: auto scherp, gevel rustig. (Auto reed niet: 0 km/u, dus geen bewegingsshot; ghosting bij rijden niet visueel gecontroleerd.)

## Test-URL's (http://localhost:5173)
- Vergelijken: `?x=-125&z=400&h=0&mooi=1` (TAA) tegen `?x=-125&z=400&h=0&mooi=1&aa=msaa` (zoals het was).
- Grote Markt: `?x=-50&z=70&h=1.57&mooi=1` · alleen TAA zonder de rest: `?x=-125&z=400&h=0&aa=taa`.
- Meten: `&stats=1`; dev-console `__postBench(30)`, `__post.taaSharp = 0.6` (CAS zachter), `__post.taaFreeze = true` (zonder jitter).
- Menu: Instellingen → Grafisch (proef) → "Anti-aliasing (TAA)" (F9).

## Zorgpunten
- Geen bewegingsvectoren per object: rijdend verkeer, fietsers en voetgangers vertrouwen op de klem; bij snel tegemoetkomend verkeer kan een lichte veeg/spoor zichtbaar zijn. Alleen de eigen auto/figuur is afgedekt (focusbol).
- Vallende sneeuw/regendruppels worden door TAA verzwakt (ze staan elk beeld ergens anders; Volta markeert die apart, hier niet).
- Filmkorrel van `?beeld=2` (in de grade, vóór TAA) wordt grotendeels uitgemiddeld; zo nodig de korrel naar de CAS-pass verplaatsen.
- Geen opschalen in de TAA (Volta doet dat wel): bij dynres < 1 schaalt CAS nog op; TAA-upsampling zou dan scherper zijn (Middel).
- Na elke dynres-stap wordt de geschiedenis op het nieuwe formaat bilineair-achtig uit het oude gelezen: één beeld iets zachter.
- Eco-stand kan kwaliteit blijvend op standaard zetten (zie diagnose); met TAA aan is er dan nog wel AA.
- Bewegings-ghosting en flikkering bij rijden niet in een shot gecontroleerd: graag door de gebruiker testen (Folkingestraat inrijden, Grote Markt rondjes).
