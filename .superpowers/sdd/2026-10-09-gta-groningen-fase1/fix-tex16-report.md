# fix-tex16: bgt-bestrating op 17 textuureenheden (BatchedMesh)

**Oorzaak.** Gemeten in de browser (actieve samplers per programma): de BatchedMesh-variant van `bgt-bestrating` had
batchingTexture, batchingIdTexture, uSnowCoverTex, uCoverTex, map, envMap, uCityLight, directionalShadowMap[2] (telt als 2 eenheden),
7 pave-texturen en uRainNoise = 17. `uSnowCoverTex` (sneeuw, lib/snow.js) en `uCoverTex` (regen, lib/rainCover.js) zijn
dezelfde textuur (`RU.uCoverTex`), maar kregen elk een eenheid.

**Fix.** `shareCoverSampler(shader)` in `src/snow.js`: heeft de shader al `uCoverTex`, dan wordt `uSnowCoverTex` een `#define`-alias
en vervalt het tweede uniform. Werkt voor beide declaratievolgordes. Geldt voor alle materialen met regen + sneeuw (dus ook
voor andere shaders die dicht tegen 16 zaten). Geen visueel verschil: dezelfde textuur, dezelfde lookups.
`groundPaving.js`/`groundPbr.js` ongewijzigd; tests/groundPbr.test.js blijft groen.

**Test.** `tests/textureUnits.test.js`: bouwt de echte shader (standaard en `grond=2`) uit `reliefPavingMaterial()` + snow-patch,
telt gebruikte samplers + vaste (map, envMap, uCityLight, shadow ×2) + BatchedMesh (2) en eist ≤ 16.

**Browser (GPU Metal).** Standaard, `weer=regen` en `grond=2&weer=regen`: 0 consolemeldingen "Trying to use 17 texture units"
(voorheen ~2500 per run); batched programma nu 16 eenheden (standaard), regen/sneeuw op de bestrating zichtbaar.

**Let op.** Standaard blijft het precies 16: elke nieuwe sampler op dit materiaal breekt het weer (de test vangt dat).
