# fix-licht2 — stadslicht vervolg (wt/licht2)

## Gedaan
1. **Etalages vóór de straatgevel** (`shopFronts` in `src/lib/cityLight.js`): per verlichte POI zoekt hij het pand
   (erin, of de dichtstbijzijnde rand binnen 8 m) en daarvan de straatgevel: een rand van ≥ 2 m die naar een weg kijkt
   (`facesStreet`, dezelfde test als de winkelpui in facadegen) en niet tegen een buurpand staat. De bron komt 1,5 m vóór
   die gevel, op het punt dat het dichtst bij de POI ligt (geklemd op 15–85 % van de rand). Is er geen straatgevel, dan de
   dichtstbijzijnde vrije rand; is er geen pand, dan de POI-plek zelf. Winkel- en horecapanden zonder POI krijgen ook één
   bron, midden op hun langste straatgevel. Samen 1509 etalages (eerst 648), 1477 met openingstijden.
   Opbouw bij het laden: ~40 ms (eenmalig).
   **Openingstijden** (`shopLevel`): het `oh` van het pand tegen `shopOpenTexture` (shopHours.js). Open = vol, dicht = 0,3
   (nachtverlichting). Zonder bekende tijden: winkels vol tot 22:00, horeca tot 01:00, daarna 0,3. Wordt ~2× per seconde
   getoetst; alleen als er een etalage omslaat volgt een nieuwe bake. Bij `clock=0` blijft het op 1 bake.
   Do 17-12 20:00: 658 van de 1509 aan; zo 28-12 23:00: 161 aan.
2. **Warme waas** (`lightCurve`, GLSL-tweeling in `BEGIN_GLSL`): op de opgetelde kaart (R) wordt eerst de staart
   onderdrukt (`e²/(e+0,15)·1,15`, dus f(1) = 1 en 0,1 → 0,046). Daarboven loopt het vanaf `knee` 1,2 zacht dood naar `max` 2,2,
   continu en monotoon. Gevolg: een losse lamp blijft gelijk onder zijn kop, de rand van de pool is zwakker en veel
   overlap wordt geen schijnwerper. Etalagebereik 9 → 8 m.
3. **Lampkleur per soort: niet gedaan.** De kaart is RGBA16F en alle vier kanalen zijn bezet (Σe, Σd·e ×2, Σy·e).
   Kleur afleiden uit de gemiddelde lamphoogte gaat niet, want A bevat absolute y (maaiveld varieert). Er een getal bij
   coderen kost te veel precisie in half float (strepen op gevels). Wil je kleur, dan kost dat een tweede target of RGBA32F
   (+1 lookup of 2× geheugen en float-linear filtering).
4. **Later gestreamde lantaarns** (`addNewLamps`): groeit `props.lampSites` na het laden, dan gaan de nieuwe lantaarns
   bij de volgende verschuiving van het venster mee als bron (index klopt voor `breakLamp`). In de praktijk komt het nu niet
   voor: alle tegels worden vóór de wereldbouw samengevoegd (`loadCityTiles`). Gemeten: `lampSitesNow()` = 3026, zowel bij
   het laden als 25 s later; `stats.lateLamps` blijft leeg.

Bestanden: `src/lib/cityLight.js`, `src/cityLight.js`, `src/worldLoader.js` (`update(..., dayHours)`),
`tests/cityLight.test.js` (+4 tests: gevelplek bij beide windrichtingen, pand zonder POI / POI zonder pand / horeca,
openingstijden-niveaus, lichtcurve), `docs/map.md`.

## Metingen (M-GPU Metal, 1280×720, 300 frames na 15 s, nacht 28-12 23:00)
| Spot | licht (nieuw) | `licht=0` |
|---|---|---|
| Vismarkt | 58,6 fps · 207 calls | 55,7 · 338 |
| Grote Markt | 57,7 · 213 | 59,3 · 213 |
| Herestraat | 48,8 · 346 | 43,5 · 209 |
| Vismarkt herhaald | 46,1 · 339 | — |

De machine was druk (bakagents), dus de fps schommelen met ±10 tussen runs, ook bij `licht=0` en bij dezelfde spot.
Licht nieuw en `licht=0` zitten binnen die ruis. De vorige ronde mat op een rustige machine 60 / 60. Het aantal draw calls
volgt wat de camera ziet (verkeer, mensen); de hoofdpass blijft +0. De shader kost alleen een `exp` en een paar
vermenigvuldigingen extra per beeldpunt. Een bake duurt 3–12 ms (warm). Een eerste bake in een koude browser duurde soms
0,5–2,3 s: compilatie samen met het laden, eenmalig.
Volledige suite na `git merge fase1` (al bij): 365 bestanden / 4054 tests groen.

## Spawn-URL's (vergelijk met `&licht=0`)
- Herestraat koopavond (do 20:00, open/dicht naast elkaar): http://localhost:5173/?x=90&z=328&h=0.4&date=2026-12-17&time=20:00&clock=0&sneeuw=0
- Herestraat na sluiting: http://localhost:5173/?x=90&z=328&h=0.4&date=2026-12-28&time=23:00&clock=0
- Nacht Vismarkt: http://localhost:5173/?x=-90&z=255&h=1.17&date=2026-12-28&time=23:00&clock=0
- Nacht gracht: http://localhost:5173/?x=-524.5&z=147.8&h=-0.39&date=2026-11-10&time=23:00&clock=0&sneeuw=0&kerst=0
- Console: `__licht.stats` (`shops`, `shopsOpen`, `lateLamps`), `__licht.near(x, z)` (etalages met `oh`/`level`), `__licht.lampSitesNow()`.

## Open punten
- Lampkleur per soort: vraagt een tweede kaart of RGBA32F (zie 3).
- Afscherming door gebouwen (licht door panden heen in de 2D-kaart) en harde maanschaduwen van bomen: niet aangepakt.
- Etalages bij hoekpanden: de dichtstbijzijnde straatgevel bij de POI wint; soms is dat de zijstraat.
- Etalagelicht na sluiting staat vast op 0,3. Per winkelsoort (bv. supermarkt donker, mode-etalage aan) kan dat fijner.
- Het effect van de lichtcurve op de waas heb ik in één shot gezien (Herestraat: puien helderder, straat ertussen minder
  egaal). Dit verdient nog een oordeel van de gebruiker in het spel. Knoppen: `CITY_LIGHT.tail/knee/max` en `SOURCE_KIND.shop`.
- `?levend=0` zet shopHours niet bij. Dan blijft de tabel 'alles open' (255) en branden alle etalages met tijden vol.
- Eerste bake in een koude browser kan een hapering van ~0,5–2 s geven. De vorige ronde mat ~30 ms; lijkt samen te
  vallen met de shadercompilatie bij het laden (eenmalig), niet onderzocht.
