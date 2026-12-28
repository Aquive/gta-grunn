# fix-licht — belichting verbeteren (wt/licht)

## Audit (5 shots, winter 28-12 + zomer 23-06)
1. **Nacht: lantaarns en etalages verlichten niets.** Alleen de koppen/ruiten gloeien; straat en gevels krijgen geen licht.
2. **Nacht oogt als een bewolkte dag**: maan + hemel (× oog-adaptatie tot 4) belichten alles gelijkmatig, harde maanschaduwen van bomen; weinig contrast.
3. Winter 12:00 (Grote Markt) en winterschemering 16:50 zien er redelijk uit; niet duidelijk "te oranje" in deze shots (zon ~14°).
4. Zomer 21:45 Vismarkt: prima.
5. 3e-persoonscamera staat op sommige spawns in/op het autodak (Grote Markt `?x=-10&z=69&h=0`), los van licht.

## Gebouwd (achter `?licht=0` = oud gedrag, standaard aan)
- **Stadslichtkaart** (idee/shaderopzet naar Grunn op scheuvels `look/src/city-light.ts`, MIT): half-float-kaart 768 × 768 m
  rond de camera, 1 m/texel, oorsprong vastgeklikt op het texelrooster (verschuiven verandert niets aan het beeld → geen
  kruipen/flikkeren), verschuift pas na 160 m. 4443 bronnen: 1921+ lantaarns (kop aan de arm), gevel- en overspanningslampen,
  verlichte zaken uit `city.pois`. Elk ShaderLib-materiaal telt per beeldpunt één gewogen lamp mee via three's eigen
  `RE_Direct` (diffuus + glans; ook gevels tot ~4,5 m boven de kop). Omgereden lantaarn → zijn licht uit (`breakLamp`).
  Sterkte = `m.head` van de dagcyclus (aan met de schemering), overdag geen bake en geen effect.
- **Nachtdimming**: hemel/maan 's nachts × (1 − 0,5) bovenop de kerstdimming, zodat de lampen het beeld dragen.
- Bestanden: `src/lib/cityLight.js` (puur + GLSL), `src/cityLight.js` (three, import in main.js na snow.js),
  `src/daycycle.js` (nightDim), `src/worldLoader.js` (aanmaken + per frame), `tests/cityLight.test.js` (8 tests),
  `src/credits.js`, `README.md`, `docs/map.md`.

## Metingen (M-GPU Metal, 1280×720, `?perf=1`, 120 frames)
| Spot | licht aan | `licht=0` |
|---|---|---|
| Grote Markt 23:00 | 60,2 fps · 327 calls | 60,4 fps · 317 calls |
| Vismarkt 17:15 | 60,2 · 206 | 60,2 · 208 |
| Grote Markt 12:00 | 60,0 · 200 | 60,0 · 200 |
Draw calls in de hoofdpass: +0 (verschil = verkeer/mensen in beeld). Bake: 1 draw call, eerste ~30 ms (compilatie), daarna 2–4 ms,
hooguit eens per 160 m. Volledige suite na `git merge fase1`: 365 bestanden / 4050 tests groen.

## Spawn-URL's (vergelijk met `&licht=0`)
- Nacht gracht: http://localhost:5173/?x=-524.5&z=147.8&h=-0.39&date=2026-11-10&time=23:00&clock=0&sneeuw=0&kerst=0
- Nacht Vismarkt (sneeuw/kerst): http://localhost:5173/?x=-90&z=255&h=1.17&date=2026-12-28&time=23:00&clock=0
- Schemer winter: http://localhost:5173/?x=-90&z=255&h=1.17&date=2026-12-28&time=17:15&clock=0
- Nacht Grote Markt: http://localhost:5173/?x=-10&z=69&h=0&date=2026-12-28&time=23:00&clock=0
- Dag (moet gelijk zijn): http://localhost:5173/?x=-10&z=69&h=0&date=2026-12-28&time=12:00&clock=0
- Console: `__licht.stats`, `__licht.sample(x, z)`, `__licht.near(x, z)`.

## Open punten
- Etalagebronnen staan op de POI-plek (vaak midden in het pand); licht valt dan wel op de straat maar niet op de eigen pui.
  Beter: bron 1,5 m vóór de straatgevel (facadegen kent de winkelgevels) en alleen bij open zaak/avond (`shopHours`).
- Eén lichtkleur voor alle lampen (~3000 K); de types (2500 K binnenstad / 4000 K snelweg, `lib/lampTypes.js`) niet apart.
- In drukke straten vloeien pools samen tot een warme waas; `SOURCE_KIND.reach`/`CITY_LIGHT.gain` zijn de knoppen.
- Geen gevel-/hoekafscherming: licht gaat door gebouwen heen in de 2D-kaart (achterkant van een gevel krijgt geen licht door N·L,
  maar een binnenplaats achter een lantaarn wel). Grunn's `cityShade` (hemellicht minder bij gevels) niet overgenomen.
- Nieuwe `ShaderMaterial` met `lights: true` krijgt de uniforms niet (zie valkuil in map.md).
- Winterlicht te oranje: in deze shots niet duidelijk; niet aangepast. Bomen geven 's nachts nog harde maanschaduwen.
- Lampbake na tegelstreaming: bronnen worden bij het laden vastgelegd; later gestreamde lantaarns (als die er zijn) tellen niet mee.
- Camera in/op het autodak bij sommige spawns (zie audit 5) — los punt voor de backlog.
