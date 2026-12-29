# fix-vlicht: stadslicht overdag naar Volta (`?licht=2`)

Branch `wt/vlicht`. Achter de schakelaar `?licht=2` (standaard uit). Zonder de parameter of met `?licht=1` wordt er niets gepatcht en is het gedrag ongewijzigd. `?licht=0` blijft de oude stand zonder stadslichtkaart.

## Wat
Overgenomen uit Volta (jcllobet/volta, MIT; `src/light/town.js` + `chunks.js`), alleen de goedkope delen, zoals de gebruiker vroeg:

1. **Hemelafscherming**: per texel (768 m venster, 1 m/texel, vastgeklikt, verschuift na 160 m) hoeveel hemel zichtbaar is op 1,5 m en op 14 m hoogte. Boven = cos² van de horizon, opzij = gemiddelde voor een wand. Eén mars van 16 richtingen × 13 stappen (tot ~95 m) rekent beide hoogtes tegelijk. De invoer is een hoogteraster op de CPU uit de BAG-footprints (`city.buildings`, `height` + 1,2 m bij een schuin dak; dat raster kost ~12-20 ms bij elke verschuiving). Op elk belicht materiaal (Lambert/Phong/Standard/Physical/Toon) dimt het begin van `lights_fragment_end` dan:
   - hemi/ambient (`irradiance`) tot minimaal 30 %;
   - env-diffuus (`iblIrradiance`) tot minimaal 38 %;
   - env-glans (`radiance`) tot minimaal 45 %.
   Tussen de twee hoogtes wordt geïnterpoleerd, en boven ~14 m loopt het terug naar open. Het punt wordt 3,2 m langs de normaal genomen, zodat een gevel de straat vóór zich leest.
2. **Teruggekaatst zonlicht**: een zonpass (op welke hoogte de gevels hier in de schaduw staan) en een terugkaatspass (zonnige gevels in 12 richtingen × 9 stappen tot ~50 m, plus zonnige bestrating). De gevelkleur is Groninger baksteen in vier tinten (hash per pand). Gewogen met zonkleur × intensiteit en zwakker hoger op (zoals Volta). Alleen opnieuw als de zon meer dan 1° gedraaid is.
3. **Luchtperspectief**: vóór de mist in `fog_fragment`. Vanaf 120 m (schaal 1400 m) tot 55 % minder kleur en tot 35 % menging naar een blauwere mistkleur met dezelfde helderheid. Sterkte 1 overdag, ⅓ 's nachts (`dayMode.head`), ½ bij regen (`scene.userData.rain`).

**Opzet**: één atlas van 768 × 1536 RGBA8 (regio 0 hemel, regio 1 √terugkaatsing), in twee buffers. Bakken gebeurt in de achterbuffer in plakken van 1/12 per frame (~0,1-0,2 ms CPU per plak); als alles af is wordt gewisseld. Alleen de eerste keer (laden) alles in één frame, in totaal ~10 ms.

## Kosten (gemeten, Herestraat `?x=24&z=160&h=0`, 13:00, droog, 1280×720, echte GPU, vsync uit, 600 frames)
| run | `licht=2` gem. / p50 | zonder gem. / p50 |
|---|---|---|
| 1 | 8,5 / 7,5 ms | 8,8 / 8,0 ms |
| 2 | 10,2 / 9,4 ms | 11,0 / 10,3 ms |
| 3 | 11,5 / 10,2 ms | 11,1 / 10,3 ms |

Het verschil valt binnen de ruis (< 0,5 ms, geen meetbare fps-daling). Folkingestraat-binnenplaats: 10,4 tegen 10,7 ms. Met vsync zitten beide op 60 fps.
- **Draw calls hoofdpass: +0** (201 tegen 203 per frame; per-frame teller via `renderer.info`). De `calls 317` die je in `?stats=1` soms ziet is het waterspiegelframe (elke 4e frame +116), en dat is in beide standen hetzelfde.
- **Per beeldpunt**: 1 texture-read (hemel), plus 1 overdag (terugkaatsing). Luchtperspectief: 0 reads.
- **Geheugen**: 2 × 4,7 MB atlas + 2,4 MB zonkaart + 2,4 MB hoogteraster.
- Er is niets geschrapt: geen onderdeel kwam boven ~1 ms of 5 %.

## Testen
- Herestraat: http://localhost:5173/?x=24&z=160&h=0&time=13:00&licht=2 (tegen hetzelfde zonder `&licht=2`)
- Folkingestraat: http://localhost:5173/?x=-125&z=400&h=0&time=13:00&licht=2
- Grote Markt: http://localhost:5173/?x=-10&z=69&time=13:00&licht=2
- Luchtperspectief, ver kijken: http://localhost:5173/?x=24&z=160&h=0&time=16:00&licht=2
- Nacht (luchtperspectief zwakker, stadslichtkaart blijft): http://localhost:5173/?x=24&z=160&h=0&time=22:30&licht=2
- Console: `__licht2.stats` (bakes, sunBakes, rasterMs, maxSliceMs, first), `__licht2.sample(x, z)` → `{sky: [boven1,5, opzij1,5, boven14, opzij14], bounce: [r,g,b]}`, en `__licht2.enabled = false` voor een A/B zonder herladen (alleen uniforms).
- Unit-tests: `tests/townLight.test.js` (schakelaar, codering, raster, kloof tegen plein, skySeen, luchtperspectief, zonwissel, chunkpatch, ≤ 2 reads).

## Bestanden
- nieuw: `src/lib/townLight.js` (puur + GLSL, MIT-kop Volta), `src/townLight.js` (three-kant), `tests/townLight.test.js`
- haak: `src/worldLoader.js` (import, `createTownLight` na `createCityLight`, `update` in `safe('stadslicht-dag')`)
- `src/credits.js`, `README.md` (bronnentabel), `docs/map.md` (rij + URL-parameter)
- niet aangeraakt: `src/materials.js`, gevelshaders (vslijt), `src/cityLight.js`, `src/post.js`

## Zorgpunten / open
- **Maaiveld**: de hoogte boven straatniveau is y − `surfaceY` van het venstermidden (geen maaiveldkaart). Op kades en bij hoogteverschillen van een paar meter klopt de 1,5/14 m-mix daardoor iets minder.
- **Gebakken panden en 3D-gevels** zitten er niet apart in; ze gebruiken de BAG-footprint/`height` eronder. Panden zonder BAG-footprint (bv. torens, Forum als apart model?) dimmen niet mee. `height` is de goothoogte; torenspitsen tellen dus te laag.
- **Tegelstreaming**: het raster leest `city.buildings` op het moment van verschuiven. Later binnengekomen tegelpanden komen pas bij de volgende verschuiving mee (geen `cityEpoch`-luisteraar).
- **Wissel zonder overvloeiing**: bij een zonwissel of verschuiving springt de kaart in één frame om (Volta laat hem 4 s overvloeien). In de praktijk klein, maar bij het verschuiven kan een gevel even zichtbaar van helderheid wisselen.
- Een `ShaderMaterial` met `lights: true` en zelf gekozen uniforms krijgt `uTownK` niet en blijft dus onveranderd (net als bij de valkuil van de stadslichtkaart). Dat is veilig, alleen doet dat materiaal niet mee.
- Luchtperspectief geldt ook voor `MeshBasic` met mist (verre verlichte ramen worden ook iets bleker). 's Nachts staat het op ⅓.
- **Afstelling**: de ondergrenzen (30/38/45 %) en `bounce` 1,0 zijn op het oog gekozen naar Volta, nog niet met de gebruiker afgestemd. Het effect is bewust ingetogen. Knoppen: `TOWN_LIGHT` in `src/lib/townLight.js`.
- Spawnlink-regressie niet gedraaid met `licht=2` (de verifier voegt geen parameter toe). Shadercompilatie is alleen gecontroleerd op Herestraat en Folkingestraat (geen consolefouten). Materialen die pas later compileren (interieurs, Forum binnen) zijn niet apart bekeken.
