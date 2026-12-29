# fix-vgrond: PBR-grond achter `?grond=2` (branch `wt/vgrond`)

## Wat er gedaan is
- **Schakelaar `?grond=2`** (standaard uit). Zonder de parameter verandert er niets.
- **Uitgangspunt.** De grond was al verder dan de brief aannam: `groundPaving.js` `reliefPavingMaterial` (de leuven.site-reliëfshader) met procedurele texturen per type (aPave), normalen uit eindige verschillen, parallax, nat en gras in de voegen. Daar heb ik op voortgebouwd, dus geen nieuw materiaal.
- **Scans (CC0, Poly Haven).** `scripts/fetch-ground-pbr.mjs` haalt de 1k-JPG's naar `.cache/ground-pbr/`. Met ImageMagick maakt het `public/textures/grond/<naam>/{colour,normal,orm}.webp`: 1024², in totaal 3,9 MB. In orm.webp staat R = occlusie, G = ruwheid, B = hoogte.
  - keper (7): `herringbone_brick_03`, roodbruin/roze gemêleerd, 45° gedraaid, zodat de stenen schuin op de straat liggen;
  - baksteen (3, halfsteens stoep- en winkelklinkers): `pavement_03`, licht/donker gemêleerd;
  - tegel (4): `concrete_tiles`, met de maat zo gekozen dat de tegels 30 × 30 zijn;
  - asfalt (6): `clean_asphalt`, fijne korrel;
  - kinderkopjes (0): `cobblestone_floor_08`.
  - Procedureel blijven: winkelklinker (Herestraat, banden), visgraat (Grote Markt), korrel (grind en rood fietspadasfalt) en waaier (boogverband Vismarkt).
- **Pure logica.**
  - `src/lib/groundPbr.js`: `PBR_SCANS`, `pbrLayerOf`, `pbrRatio`, `meanLinearRgba` en `budgetCheck`.
  - `src/lib/groundPbrShader.js`: `patchPavingFragment` is een stringpatch op vaste ankers in groundPaving.js (`ANCHORS`, `PROC_TEX`).
  - Tests in `tests/groundPbr.test.js` (9). Die falen als een anker in groundPaving.js verdwijnt.
- **Runtime.**
  - `src/groundPbr.js` `applyGroundPbr(mat)` patcht het gedeelde bestratingsmateriaal: hij rijgt `onBeforeCompile` door en voegt `-pbr1` toe aan de cachesleutel.
  - Twee `DataArrayTexture`s: kleur + hoogte (sRGB) en normaal + occlusie + ruwheid, met mipmaps en anisotropie 8.
  - Het inpakken gebeurt in een worker (`groundPbrWorker.js` + `groundPbrPack.js`, OffscreenCanvas). Is er geen worker, dan gebeurt het op de hoofddraad.
  - Aangeroepen vanuit `ground.js` `materialFor('bestrat')`, alleen met `?grond=2` en de reliëfshader.
- **Kleur.** De scan × (echt lineair gemiddelde van de procedurele textuur, met voegen / scangemiddelde) × de bestaande vertextint. Kleuren en lichtheid per straat blijven dus zoals ze waren (straatdek uit docs/straatdek.md).
- **Shader.**
  - De normaal komt uit de normal map in plaats van uit de eindige verschillen; dat scheelt 2 samples.
  - Parallax (kinderkopjes), holtes, natte voegen, plassen en gras in de voegen lopen op de scanhoogte.
  - De occlusie gaat op de albedo, de ruwheid op de bestaande glans.
- **Tegen herhaling.**
  - Asfalt krijgt stochastische tegeling volgens Quilez techniek 3: één extra kleur- en normaalsample, gemengd op lage ruis.
  - Op de verbanden (keper, baksteen, tegel) zou stochastisch tegelen de voegen breken. Daar houd ik de bestaande lage-frequentievlekken `paveMacro`/`paveTone`.
- **Lambert gebleven** (geen Standard of Physical): de reliëfshader heeft al een eigen glans- en spiegelterm.
- **Kredieten.**
  - `src/credits.js` en de README-bronnentabel: de vijf scans met naam, auteur, CC0 en link.
  - Volta (MIT, © 2026 jcllobet) als inspiratie. Er is geen code of textuur van Volta overgenomen.

## Metingen
Opzet: 1600×900, dpr 1, `dynres=1`, overdag (12:00, droog), Chromium op de Metal-GPU, **zonder vsync** (`--disable-gpu-vsync --disable-frame-rate-limit`), zodat de echte frametijd zichtbaar is. Per run 8 s na 12 s inregelen, 3 rondes afwisselend uit/aan, via browserlock. Andere agents gebruikten de machine tegelijk, dus de ruis is ±1 ms.

| Plek | uit (gem. ms, 3 runs) | aan (gem. ms) | Δ ms | Δ fps | draw calls bij gelijke scène |
|---|---|---|---|---|---|
| Grote Markt `x=47&z=113.5&h=0.14` | 11,22 | 11,12 | −0,10 | +1 % | 206 / 206 |
| Folkingestraat `x=-125&z=400&h=2.9` | 11,53 | 11,49 | −0,04 | 0 % | 176 / 176 |
| Herestraat `x=44&z=228&h=-0.47` | 12,89 | 12,95 | +0,06 | −0,5 % | 203 / 203 |

- **Binnen het budget:** ≤ 1 ms, ≤ 5 % fps en **+0 draw calls**, want het is hetzelfde materiaal op dezelfde mesh.
- **Draw calls verschillen tussen runs, niet tussen uit en aan.** Op de Grote Markt sprongen ze tussen 206 en 327. Dat komt door de scène na het wegklikken (missie, verkeer, tegels) en gebeurt in beide standen.
- **Scans laden in ~5 s** na de start, in de worker en parallel aan het laden van de wereld. Tot dan zijn die typen effen getint (een 1×1-plaatshouder in de scankleur), maar meestal valt dat nog in het laadscherm.
- **GPU-geheugen** ≈ 2 × 5 × 4 MB × 1,33 ≈ 53 MB, plus een eenmalige upload met mipmapgeneratie.

## Testen (http://localhost:5173)
Vergelijk telkens met en zonder `&grond=2`:
- Folkingestraat, baksteenklinkers en de tegels in de winkels: `?x=-125&z=400&h=2.9&time=12:00&grond=2` tegen `?x=-125&z=400&h=2.9&time=12:00`.
- Eendrachtskade/Westerhaven, asfalt, klinkers, betonstenen en de rand van het keperverband: `?x=-851&z=601&h=1.69&time=12:00&grond=2` tegen zonder.
- Grote Markt (visgraat, blijft procedureel, ter controle): `?x=47&z=113.5&h=0.14&grond=2`.
- Herestraat (winkelklinker, blijft procedureel): `?x=44&z=228&h=-0.47&grond=2`.
- Prestatie: voeg `&stats=1` toe en kijk naar de calls rechtsboven. `window.__groundPbr` geeft `{ loaded, ms }`.
- Regen op de scans: `&weer=regen&grond=2` (de natte voegen en plassen volgen de scanhoogte).

## Zorgpunten
1. **Bestaande fout, ook zonder `grond=2`.** De BatchedMesh-variant van `bgt-bestrating` gebruikt 17 textuureenheden, terwijl MAX_TEXTURE_IMAGE_UNITS 16 is. three meldt dan "Trying to use 17 texture units". De laatste sampler (uCoverTex of uRainNoise, dus de regen- en dakdekking) krijgt daardoor geen geldige eenheid.
   - Met `grond=2` zakt het naar 15: de procedurele samplers map/koppen, baksteen, tegel en keper vallen weg.
   - Voor de standaardweg moet dit apart opgelost worden. Mogelijkheden: bijvoorbeeld baksteen, tegel en keper in één array, of `uRainNoise` samenvoegen. Kandidaat voor de backlog (Middel).
2. **De patch hangt aan letterlijke regels in `groundPaving.js`.** Wie daar de reliëfshader wijzigt, breekt `?grond=2`. De test `tests/groundPbr.test.js` vangt dat op (ankers precies één keer). Netter zou een haak in groundPaving.js zijn; die heb ik niet gelegd, om buiten andermans bestanden te blijven.
3. **Kinderkopjes en waaier.** De gewone kinderkopjes gebruiken nu de scan (`cobblestone_floor_08`, dezelfde foto als de oude `cobbleTexture`). De waaier (Vismarkt) blijft procedureel. Mogelijk is het overgangsverschil zichtbaar waar beide aan elkaar grenzen.
4. **Gras/aarde niet gedaan.** De 'effen'-groep loopt via grass.js, een andere mesh en een ander materiaal. Een scan daar kost een extra materiaalvariant en texture units. Ik heb het niet goedkoop zien passen.
5. **Downloadgrootte +3,9 MB** (webp; alleen geladen met `grond=2`). Als dit standaard wordt: KTX2/Basis zou de upload en de 53 MB GPU-geheugen sterk verkleinen.
6. **Kleur en maat geschat.** De maten (keper 1,7 m, baksteen 2,1 × 1,5 m, tegel 2,4 m, asfalt 2,1 m) heb ik op het oog bepaald. Vergelijk ze met de foto's in docs/straatdek.md. De keperscan heeft 90°-stenen die 45° zijn gedraaid; voor `across`-vlakken (90° gedraaid frame) volgt die draaiing het straatframe.
7. **Pre-existing GL-melding** "Feedback loop formed between Framebuffer and active Texture" bij de Eendrachtskade, in beide standen (vermoedelijk water/reflectie). Niet van deze wijziging.

## Bestanden
Nieuw:
- `scripts/fetch-ground-pbr.mjs`
- `src/groundPbr.js`, `src/groundPbrPack.js`, `src/groundPbrWorker.js`
- `src/lib/groundPbr.js`, `src/lib/groundPbrShader.js`
- `tests/groundPbr.test.js`
- `public/textures/grond/**`

Gewijzigd:
- `src/ground.js` (2 regels)
- `src/credits.js`, `README.md`, `docs/map.md`

Niet aangeraakt: `materials.js`, `groundPaving.js`, `groundMaterials.js` en de bestanden van vlicht, vslijt en vschaduw.
