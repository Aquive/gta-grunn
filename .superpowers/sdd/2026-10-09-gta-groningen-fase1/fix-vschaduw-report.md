# fix-vschaduw: zonschaduw in lagen + contact-hardening (`?schaduw=2`, naar Volta)

Branch `wt/vschaduw`. Standaard uit: zonder `?schaduw=2` worden dezelfde shaderchunks gemaakt als voorheen. Alleen
`patchLightsChunk` kreeg een optionele parameter, met de oude aanroep als standaard. `shadowCache.test.js` is groen.

## Wat
- **Lagen** (`src/shadowLevels.js` + pure `src/lib/shadowLevels.js`): twee gecachete statische dieptekaarten,
  *dichtbij* ±40 m (2048², ~3,9 cm/texel) en *midden* ±130 m (2048², ~12,7 cm). Ze zitten in één
  `DEPTH_COMPONENT16`-array van 3 lagen (2 in gebruik + 1 reserve, 24 MB), samen één texture unit. Daarbuiten blijft
  de bestaande VSM-kaart (2560², ±327 m) en de dynamische kaart (±80 m, VSM) ongewijzigd.
  - Ze liggen op een vast texelrooster in lichtruimte (`levelView`): na verschuiven valt elke texel samen met de
    vorige kaart, er verspringt niets (unit-test).
  - Opnieuw tekenen gebeurt na 1/5 halve breedte (8 m en 26 m), met het doel `lead` s vooruit in de rijrichting.
  - Een kaart wordt in 2×2 tegels getekend, één tegel per frame, in de reservelaag. Pas als hij af is wisselt de laag.
  - Na een statische hertekening bepaalt `afterStaticPlan` wat er gebeurt:
    - zon, start, kwaliteit, `beweegt`, `stil` of `omrijden`: alles meteen in hetzelfde frame (anders klopt de
      afbeelding niet of blijft er een spookschaduw);
    - `doel`: alleen de afbeelding bijwerken;
    - stad: opnieuw tekenen, verdeeld over frames.
  - Er komen geen extra varyings bij: de shader leidt de lagencoördinaten affien af uit de bestaande
    schaduwcoördinaat van de zon (`levelUniforms`, getest tegen een directe projectie, met en zonder reversed depth).
  - three tekent via een hulplicht `zon-lagen` buiten de scène en de eigen `shadowMap.render`. Daardoor werken
    customDepthMaterial en BatchedMesh-culling gewoon. `shadow.isPointLightShadow = true` slaat three's VSM-blur over.
- **Contact-hardening** (alleen de laag dichtbij):
  1. 4 hardware-PCF-taps; zijn ze het eens, dan is de pixel klaar.
  2. Alleen in de halfschaduw: een grove werperafstand uit 2×2 vergelijkingen op 2 en 8 m richting de zon.
  3. Daarna 4 taps met een straal die met die afstand groeit (1,2 texel aan de voet, tot 0,3 m).
  4. Per 2×2 pixels worden de resultaten gedeeld (Volta's truc), wat korrel scheelt.

  De bias is receiver-plane, uit `dFdx/dFdy` van de schaduwcoördinaat. Zonder die bias gaf de schuine grond acne,
  en liep vrijwel de hele Grote Markt door de dure tak (gezien met `?lagen=pen`). Midden = 2 PCF-taps. Vlakken die
  van de zon af staan krijgen alleen de VSM.
- **Geschrapt voor het budget:**
  - contact-hardening in de middenlaag (nu 2 taps);
  - de oorspronkelijke 5+9+8 taps, nu 4+4+4.
- **Niet gedaan (optioneel punt 3):** contactschaduw onder voeten en banden. Die werpers staan in de dynamische
  VSM-kaart; zie de zorgpunten.
- **Kredieten:**
  - `src/credits.js` en de README-bronnentabel: regel "Volta" (schaduwopzet).
  - MIT-kop in `src/lib/shadowLevels.js`, met een verwijzing in `src/shadowLevels.js`.
- **Documentatie:** `docs/map.md` (dag/nacht-rij, na de schaduwcache).
- **Tests:** `tests/shadowLevels.test.js` (12 tests).

## Metingen
Opzet: eigen script, Playwright met `GPU_ARGS` plus `--disable-gpu-vsync --disable-frame-rate-limit` (ongecapt),
1280×720, `fresh=1&clock=0&date=2026-06-23&dynres=1&perf=1&weer=droog&time=12:00`. Per laadbeurt 9 s inregelen en
8 s meten; met en zonder om en om, 3 rondes. De machine wordt gedeeld met andere agents, dus de ruis is groot
(±1 ms tussen rondes). Telt alleen de laatste stand, met de receiver-plane-bias:

| plek | dpr | zonder: ms / fps | `schaduw=2`: ms / fps | verschil |
|---|---|---|---|---|
| Grote Markt `x=47&z=113.5&h=0.14` | 2 (2560×1440) | 12,29 / 81,7 | 12,97 / 77,3 | +0,68 ms, −5,3 % |
| Folkingestraat `x=-125&z=400&h=2.9` | 2 | 12,73 / 78,7 | 13,38 / 74,9 | +0,65 ms, −4,9 % |
| Grote Markt | 1 (vorige shaderversie, nog zonder plane-bias) | 14,68 / 68,2 | 15,24 / 65,8 | +0,56 ms |
| Folkingestraat | 1 (idem) | 14,63 / 68,4 | 14,61 / 68,7 | ±0 |

- **Opbouw van de kosten** (dpr 2, Grote Markt, versie vóór de plane-bias): de shader zonder kaarten (`?lagen=0`)
  kost +0,37 ms vast, de taps +0,67 ms.
- **Draw calls:**
  - in stilstand +0 (de lagen doen dan niets);
  - per tegel ~62 calls en ~1,1 ms CPU; één volledige kaart = 4 tegels;
  - gemiddeld over een hele laadbeurt (met de start-sync en de jobs door het laden van tegels) ~1,3 calls per frame.
- **Rijden (geschat, niet gemeten):** bij 50 km/u wordt dichtbij elke ~0,6 s opnieuw getekend en midden elke ~1,9 s.
  Dat is ~(4×62)/36 + (4×62)/114 ≈ 9 calls per frame gemiddeld. **Boven de +4.** Kan omlaag met grotere `go` of
  minder tegels.
- **Budget:** frametijd binnen ≤ ~1 ms; fps zit op de grens van 5 % op dpr 2.

## Test-URL's (http://localhost:5173)
- Grote Markt, middag, met en zonder:
  - `?x=47&z=113.5&h=0.14&time=16:00&schaduw=2`
  - `?x=47&z=113.5&h=0.14&time=16:00`
- Folkingestraat: `?x=-125&z=400&h=2.9&time=12:00&schaduw=2` (zonder: zelfde URL zonder `&schaduw=2`)
- Lantaarnpaal-voet en gevelschaduw dichtbij (scherp aan de voet, zachter naar de punt):
  `?x=47&z=113.5&h=0.14&time=17:30&schaduw=2`
- Dev:
  - `&lagen=pen`: de dure halfschaduwtak zwart;
  - `&lagen=0`: shader zonder kaarten;
  - `__shadowcache.levels`: tegels, sync, jobs, calls, ms, views.

## Zorgpunten
- **Texture units:** `gtaKept` is +1 sampler per lit materiaal.
  - `bgt-bestrating` (gebatcht) gaat van 16 naar 17 units: 16 in de fragmentshader plus `batchingTexture` in de
    vertexshader. three waarschuwt "Trying to use 17 texture units". Op Metal werkt het (combined > 16).
  - Op GPU's met precies 16 combined units zou het misgaan.
  - De waarschuwingen bestaan al zonder `?schaduw=2` (512 in de baseline).
  - Oplossing: de dynamische kaart ook als laag in de array (PCF in plaats van VSM). Dat spaart
    `directionalShadowMap[1]` én de VSM-blur van de dynamische kaart, en geeft meteen contactschaduw onder banden en
    voeten (punt 3).
- **Rijden:** het aantal draw calls voor het hertekenen ligt boven het budget (zie hierboven).
- **Sync-hertekening:** bij een zonstap (hoogstens elke 4 s als de klok loopt) tekent die frame de statische kaart
  plus beide lagen helemaal. Dat is een extra hik van ~2 × 4 tegels. Niet gemeten met lopende klok.
- **ShaderMaterial met `lights: true`** krijgt `gtaKept` niet (net als `uCityLight`). Zo'n materiaal bestaat nu niet.
- **Hulplicht:** `shadow.isPointLightShadow = true` op een DirectionalLightShadow is een hack op three r186
  (WebGLShadowMap.render). Bij een three-update nakijken.
- **Auto-schaduw:** op geen van de shots was een schaduw van de spelerauto te zien, ook zonder `?schaduw=2`. Dat
  bestond al, niet onderzocht.
- **Grens VSM ↔ midden:** op 130 m blijft de overgang van scherp (13 cm) naar VSM-zacht zichtbaar bij een lage zon.
