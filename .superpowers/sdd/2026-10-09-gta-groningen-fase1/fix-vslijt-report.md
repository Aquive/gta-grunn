# fix-vslijt — procedurele slijtage gevels/daken (naar Volta, MIT) achter `?slijt=1`

## Wat
- **`src/lib/slijt.js`** (nieuw, puur + GLSL, MIT-kop Volta/jcllobet): `SLIJT` (`?slijt=1`, standaard uit), sterktes `SL`,
  `SLIJT_GLSL` met goedkope rekenruis (fract-hash, waarde-ruis; geen textuurlezingen):
  - `slWall`: verticale vuilstrepen (ruis 0,5 m × 15 m, **gemiddeld neutraal**: `SL_STREAK_MEAN` wordt in JS uit de tweeling gemeten),
    roet direct onder een lijst (`under` = m eronder, strook 1,1 m, met strepen), opspatvuil onderaan (0–0,85 m boven maaiveld, rafelige rand, iets bruiner).
  - `slBrick`: elke steen eigen helderheid/tint + af en toe een doorbakken steen (gemiddeld neutraal, `slBrickFactor`), voegen grijzer/iets donkerder.
  - `slRoof`: vlekkerige tint (~3 m en ~0,7 m) + mos/vuil aan de goot.
  - `brickIdChannel`: zoekt in de baksteenfoto de stenen (voeg = licht+grijs, samenhangende stukken = steen, gaatjes dicht, buren verschillend getal) → id in het **blauwe kanaal van de baksteen-normal map** (fsWall leest alleen `.xy`). ~35 ms per foto bij het laden, één keer.
  - `SL_ON` gedeelde uniform + `window.__slijt(false|true)` om binnen één sessie te vergelijken.
- **Generatorgevels** (`facadegen.js`, `FG_SLIJT`): tint per steen op de foto-baksteen (uniform `uSlIds` pas 1 als de ids er zijn), `slWall` met `cornBot − y` (roet onder de kroonlijst), langere dorpelstrepen onder elk raam (ook op donkere steen, met uitlopers bij de hoeken, tot ~5 px/m-afstand). Hout (mat 3) krijgt geen strepen.
- **Gebakken panden** (`panden.js`): in `panPattern` (`PAN_SLIJT`) tint per steen/pan en grijzere voeg; `SLIJT_STEEN`: strepen + voetvuil op staande vlakken (vFac.y = m boven de modelvoet), onderkanten van lijsten/luifels 16 % donkerder; alleen ruwheid > 0,6 (geen glas/schrijnwerk).
- **Daken** (`materials.js` pannenmateriaal + schuin effen/lei; `world.js` `roofGeometries`): `aEave` per vertex = m boven het laagste dakpunt van het pand (alleen met slijt, alleen bucket 0/1).
- Kredieten: `src/credits.js` + README-bronnentabel (Volta, MIT, "materiaalslijtage"). `docs/map.md`: rij + URL-parameter.
- Volledige suite: 369 bestanden, 4093 tests groen. Tests: `tests/slijt.test.js` (6): strepen neutraal, muur ±1 %, voet/roet donkerder, steen-tint neutraal per kanaal, `brickIdChannel` op een synthetisch verband, GLSL-functies aanwezig.

## Kosten (gemeten)
- +0 draw calls, +0 materialen, +0 passes, +0 textuurlezingen per pixel (het blauwe kanaal komt uit de al gesamplede normal map). Eén extra vertexattribuut (float) op de dakmeshes, alleen met slijt.
- Folkingestraat `?campos=-140,3.5,360&look=-95,4,480&fov=60&time=12:00&weer=droog&stats=1&dynres=1&slijt=1`, 1600×900 @2x, vsync uit,
  zelfde sessie, 4× afwisselend 5 s uit/aan via `__slijt`: mediaan frametijd **15,25 → 15,35 ms (+0,1 ms, +0,7 %)**, gemiddelde 16,02 → 16,46 ms (+0,44 ms, ruis door 7 parallelle bakagents). Binnen de grens (0,5 ms / 3 %).
- Duurste deel = 2 waarde-ruizen per gevelpixel (strepen + dorpel); voet en roet rekenen alleen in hun strook.

## Testen
- Met: http://localhost:5173/?x=-125&z=400&h=2.9&slijt=1 (Folkingestraat), http://localhost:5173/?x=-255.6&z=-26&h=2.9&slijt=1
- Zonder (vergelijk): dezelfde URL's zonder `&slijt=1`; of in de console `__slijt(false)` / `__slijt(true)`.
- Vaste camera: `?campos=-140,3.5,360&look=-95,4,480&fov=60&time=12:00&slijt=1`

## Zorgpunten / open
- Bewust subtiel: op de controleshots is het verschil klein (vooral baksteen rechts levendiger, voet iets vuiler). Sterktes staan centraal in `SL` (lib/slijt.js) om bij te stellen.
- Gebakken panden: geen roet *onder* lijsten (de shader weet niet waar een lijst boven zit), alleen de onderkant van lijsten zelf donkerder; daken van panden geen mos (geen goothoogte per vertex) — kan met een `aEave`-achtig attribuut in `appendPrim` als gewenst.
- `aEave` = laagste dakpunt van het héle pand: bij een laag aanbouwtje komt het mos niet op de goot van het hoofddak.
- Per-steen-ids: brede/aaneengesloten stenen in `brick_4` soms samengevoegd (één tint); de tint herhaalt per fototegel (zoals de foto zelf).
- Dakpannen: geen harde tint per pan (de foto heeft eigen pannen; een eigen raster zou ernaast vallen), alleen vlekken.
- Volta's eigen kit (scans/textuurarrays) niet overgenomen: te zwaar.
