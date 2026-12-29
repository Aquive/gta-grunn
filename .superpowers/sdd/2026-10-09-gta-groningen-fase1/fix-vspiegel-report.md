# fix-vspiegel: spiegelingen goedkoper en mooier naar Volta (`?spiegel=2`)

Branch `wt/vspiegel`, worktree `../gta-grun-wt-vspiegel`. Standaard uit: zonder `?spiegel=2` loopt alles zoals het was.
Bron: Volta (github.com/jcllobet/volta, MIT, Copyright (c) 2026 jcllobet): `docs/LIGHT.md` ("The mirror of the water"),
`src/road/reflection.js`. MIT-kop in `src/lib/spiegel.js`. Credits: de bestaande Volta-regel in `src/credits.js` en
de README-bronnentabel uitgebreid met "spiegeling water/lak".

## Wat er gedaan is

**Water (`src/waterReflection.js` `updateV2`, pure delen in `src/lib/spiegel.js`)**
- **Geen water te zien, geen spiegelpass.** Occlusion query (`ANY_SAMPLES_PASSED_CONSERVATIVE`) op een kopie van
  de dieptevuller `grond-uitsparing` (mesh `water-zicht`, renderOrder 1e6, geen kleur/diepte schrijven, +1 draw call).
  Het water zelf kon niet: dat wordt als eerste getekend (RO_SUNKEN), dus elke query zou "zichtbaar" zeggen. Het
  antwoord komt een paar frames later; water telt nog 20 frames als gezien (LINGER).
- **Grootste watervlak** (`largestSheet`): zichtbare watercellen per peil-bak (0,3 m), opgeteld naar de hoek die ze
  vullen (Volta `size`); een ander vlak moet 1,4× groter zijn (CALM). Splinters < 0,005 rad tellen niet: dat alleen
  schrapt al de spiegelpass in de Herestraat (verre grachtcellen in het frustum, maar achter de gevels). Wisselen
  gaat met een vervaging (`k`, 4/s). Boven 26–40 m boven het water vervaagt de spiegel.
- **Ruimere selectie** (`look`, eens per 0,4 s of 15 m): REFL_SKIP + `SPIEGEL_SKIP` (leuningen 358k driehoeken,
  kade-divers, verre context, terrassets-*, verkeerslichten, zwemmers, ...) + `DAY_SKIP` overdag (gevelverlichting,
  neon); daarnaast specks (< 7 px straal), platte dingen op straatniveau (`flatOnGround`) en wat vanuit het
  gespiegelde oog onder de verre oever blijft (`sunkInMirror`). Getekend door `scene.children` tijdelijk door die
  lijst te vervangen (Volta-truc; `matrixWorldAutoUpdate` uit), dus geen zichtbaarheid omzetten op honderden objecten.
- **cellCull niet opnieuw** in de spiegelpass en de cubemap: `scene.onBeforeRender` (instances per cel sorteren en
  uploaden) was per extra render een volle herberekening; de selectie van het vorige hoofdbeeld blijft.
- **Om het andere frame, halve breedte** bleef; nieuw: een snelle camera (Volta STRIDE 0,8 m / SWING) krijgt meteen
  een nieuw beeld, een stilstaande zoals voorheen om de 4.
- **Rimpeling groeit met de afstand**: kopieerpass (Volta `copy`) zet kleur + 1/afstand in de alpha van het
  spiegelbeeld (dieptetextuur × inverse schuine projectie). Het water (define `GTA_WATER_V2`) schaalt de golfverschuiving
  met `beyond / (beyond + near)`: een verre gevel wiegt tot ~1,8×, iets aan de waterlijn 0,3×. Bewust via de alpha
  en niet als extra sampler: het watermateriaal zat al op 16 texture-eenheden.

**Lak en ruiten (`src/carProbe.js`, `src/carMaterials.js` `probeAware`/`CAR_PROBE`, haak in `car-mesh.js`)**
- Cubemap 128² HalfFloat met mipmaps rond de camera; één vlak per keer, hooguit om de 2 frames en nooit in een frame
  waarin de waterspiegel getekend is; alleen gevels/daken/panden/landmarks/bruggen/lucht binnen 260 m (lijst eens per
  0,5 s/20 m), geen schaduwpass. Stilstaan = geen nieuwe ronde (`probeIdle`, eens per 2 s voor de lucht).
- Clearcoat- en basis-spiegeling (`radiance`/`clearcoatRadiance` na `lights_fragment_maps`) mengen naar de probe waar
  die iets raakte (alpha; straatgaten onder de horizon houden de lucht-PMREM), mip = ruwheid × 7, gewicht 1 → 0 van
  25 naar 55 m van het probe-midden. Geldt voor verkeer, geparkeerd (BatchedMesh-materialen) en de eigen auto.

**Haken buiten mijn bestanden (minimaal)**: `src/worldLoader.js` `attachWater` (3 regels: `spiegelMode`,
`createCarProbe` meegeven, `window.__spiegel`/`__probe`), `src/car-mesh.js` (1 regel `probeAware` op lak/glas).
Niets in main.js/renderSystem.js: de probe draait vanuit `waterRefl.update`.

## Metingen

Methode: één pagina per plek, `?spiegel=2&debug=1&perf=1&dynres=1`, 1280×720, Metal, zonder vsync; afwisselend
**oud pad** / **v2** / **v2 + cubemap** via `window.__spiegel.setV2()` (3–4 rondes × 3 s per modus, zodat de ruis van
de gedeelde machine over de modi verdeeld wordt). Losse laadruns bleken ±50 % te schommelen, dus alleen deze A/B telt.
"water" = CPU-ms per frame van `waterRefl.update` (incl. de cubemap), spiegelpass = per keer getekend.

| Plek | modus | frame gem. ms | water CPU ms/frame | draw calls spiegelpass | driehoeken spiegelpass |
|---|---|---|---|---|---|
| Hoge der A | oud | 7,73 | 0,81 | 103 | 1,28 M |
| | v2 | 7,70 | 0,58 | 73 | 0,66 M |
| | v2 + cubemap | 7,79 | 0,59 | 71 | 0,66 M |
| Reitdiepskade | oud | 10,18 | 0,87 | 121 | 1,71 M |
| | v2 | 9,87 | 0,84 | 79 | 0,97 M |
| | v2 + cubemap | 9,98 | 0,87 | 79 | 0,97 M |
| Herestraat (auto) | oud | 9,07 | 0,85 (pass om de 4 frames, water achter gevels) | 113 | 1,21 M |
| | v2 | 8,36 | 0,01 (geen pass) | – | – |
| | v2 + cubemap | 8,58 | 0,05 | – | – |

- Cubemap: 0,5–0,8 ms CPU per vlak (16–19 draw calls, 40–420k driehoeken), dus ~0,3–0,4 ms/frame gemiddeld zolang
  de speler beweegt (eerste ronde zonder `probeIdle`: Herestraat 0,39 ms/frame); stilstaand ~0,01–0,04 ms/frame.
  Binnen de 0,7 ms.
- Hoofdpass: +1 draw call (query-kopie). Spiegelpass: +1 (kopieerpass), −30 tot −40 calls.
- Netto met cubemap overal ≤ oud: −0,2 ms CPU bij de Hoge der A, gelijk bij de Reitdiepskade, −0,8 ms in de
  Herestraat; spiegelpass −45 % driehoeken.
- **Hoornseplas niet gemeten met water in beeld**: `?x=-905&z=4458` met `h=3.14` en `h=0` gaf geen water in beeld
  (ook in het oude pad niet: geen pass). Ruwe logs: scratchpad `vspiegel/ab2.log`.

## Testen (http://localhost:5173)

- Diepenring, Hoge der A: `?x=-545&z=84&h=-2.2&spiegel=2&stats=1` — zonder: `?x=-545&z=84&h=-2.2&stats=1`
- Reitdiepskade (spawn staat in het water, met U eruit): `?x=-632&z=30&h=3.14&spiegel=2` — zonder: `?x=-632&z=30&h=3.14`
- Herestraat rijden: `?x=24&z=160&h=0.4&vervoer=auto&spiegel=2&stats=1` — zonder: `?x=24&z=160&h=0.4&vervoer=auto&stats=1`
- Live A/B in één pagina: `&spiegel=2&debug=1`, dan in de console `__spiegel.setV2(false)` / `__spiegel.setV2(true)`,
  `__spiegel.probe.setEnabled(false)`; stats in `__water` (occluded, held, listed, shown, k) en `__probe`.
- `&probe=0` = water-v2 zonder cubemap; `&wq=0` = zonder occlusion query (alleen frustum).

## Zorgpunten

- Bestaand (ook zonder `?spiegel=2`): "Trying to use 17 texture units while this GPU supports only 16" en
  "glMultiDrawArraysANGLE: Feedback loop formed between Framebuffer and active Texture" bij de Hoge der A en de
  Reitdiepskade. Niet door deze branch; wel de reden dat de afstand in de alpha zit en niet in een extra sampler. De
  cubemap voegt één sampler toe aan lak/details van auto's; of een automateriaal daarmee op 17 komt is niet los
  nagegaan (de waarschuwing stond er al vóór v2).
- Na het grootste watervlak krijgt ander water in beeld (ander peil) de luchtterugval, zoals in Volta; bij twee
  even grote grachten op verschillend peil wint de huidige (CALM).
- De spiegellijst wordt eens per 0,4 s opgesteld; wat daarna verschijnt (tegels, boten die aanmeren) komt pas bij de
  volgende look mee. `sunkInMirror` rekent met marge (+15 m + 15 %).
- Instanced meshes in de spiegelpass gebruiken de cel-selectie van het vorige hoofdbeeld (cellCull wordt overgeslagen);
  wat alleen de gespiegelde camera ziet en de hoofdcamera niet, kan ontbreken. In de praktijk dekt het
  schaduwfrustum dat.
- De cubemap staat op de camera, niet op de auto: in third person ~5 m parallax. Verre auto's houden de lucht.
- De Herestraat-meting is een auto die tegen het Stadhuis is gereden (w ingedrukt); een echte rit is niet apart gemeten.
- Hoornseplas: goede spawn met water in beeld ontbreekt nog.
