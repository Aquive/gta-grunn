# Laag 1: breedte-eerst betere generatorpanden (proef)

Agent `laag1`, branch `wt/laag1`, 2026-12-19. Geen nieuw systeem: de bestaande straatref-pijplijn krijgt *afgeleide*
specs voor panden zonder handgemaakte spec. Standaard uit; `?laag1=test` = twee proefstraten, `?laag1=1` = hele stad.

## Spawn-URL's (voor/na)

| Plek | Voor (oud) | Na (laag 1) |
|---|---|---|
| Oude Boteringestraat, naar het noorden | `?x=-127&z=14&h=-0.55&laag1=0` | `?x=-127&z=14&h=-0.55&laag1=test` |
| Oude Boteringestraat, Mapillary-standpunt 177630540928830 | `?campos=-194.3,2.1,-106&look=-189.6,2.6,-97.2&fov=53&laag1=0` | idem met `&laag1=test` |
| Oude Boteringestraat 19/21 (gevels van dichtbij) | `?campos=-140.8,2.9,2.8&look=-131.7,3.4,-1.2&fov=53&laag1=0` | idem met `&laag1=test` |
| Paterswoldseweg begin, naar het zuiden | `?x=-640&z=1100&h=2.85&laag1=0` | `?x=-640&z=1100&h=2.85&laag1=test` |
| Paterswoldseweg, jaren-30-rij (z ≈ 1370) | `?campos=-560,1.7,1345&look=-541,6,1380&fov=60&laag1=0` | idem met `&laag1=test` |
| Hele stad (kosten bekijken) | — | `?x=47&z=113.5&h=0.14&laag1=1` |

`window.__laag1` = telling (proef: 113 panden, 45 Oude Boteringestraat, 68 Paterswoldseweg).

## 1. Nulmeting: 5 grootste verschillen (foto ↔ spel) en waar ze vandaan komen

Foto's: Mapillary 177630540928830 en 760618624644005 (Oude Boteringestraat, gedownload met
`scripts/straatref.mjs --streets "Oude Boteringestraat" --download`, alleen in `.cache`); Paterswoldseweg zonder foto
(alleen de bekende jaren-30-typologie).

1. **Vlak, geen diepte.** Panden zonder straatref-spec krijgen geen 3D-gevel (`wants3d` eist `b.sr`): geen kroonlijst,
   kozijnen, dorpels of plint; alles is shadertextuur. Foto: zware kroonlijsten, diepe witte kozijnen.
2. **Verkeerde stijl.** BAG-bouwjaar = de kern (Oude Boteringestraat: veel 1450/1550) → `styleFromYear` S01/S02
   (kleine onregelmatige ramen, trap-/tuitgevels uit een hash), terwijl de zichtbare gevel een 18e/19e-eeuwse
   lijstgevel is (`lib/facadeClass.js` `classifyBuilding`).
3. **Raamritme te grof.** Aswijdte `BAY_TARGET` 3,0–3,2 m → 2 brede assen op een herenhuis dat er 3 heeft (~2 m).
4. **Kleur.** Periodepalet (`lib/facadePalette.js`) geeft oude kernen 40 % oranjerood en 18 % geel; de straat is
   vooral wit/crème gepleisterd, grijs geschilderd en donkere baksteen. Daarnaast kalibreert `photoFacadeChoice` elke
   spec-kleur (+12 % licht, +20 % chroma): een gekozen kleur komt er feller uit dan bedoeld (verklaart deels "straatref
   gaf weinig zichtbaar verschil").
5. **Buren.** `assignFacades` dwingt buren van elkaar te verschillen (`NEIGHBOUR_MIN_DISTANCE`). Voor een jaren-30-rij
   uit één bouwjaar (Paterswoldseweg) geeft dat een lappendeken van oranje/rood/beige per woning; in het echt is zo'n
   blok één steen en één kozijnkleur.

Overige verschillen (niet aangepakt): grijze vlakken in gevels op 40–80 m (verre glasbanden/zijgevelramen, bestond al),
felle oranje daken uit de luchtfotoklasse, BAG-puntgevels die boven een lijstgevel uitsteken (dakgeometrie),
stoepen/bordessen en luiken (laag 2).

## 2. Wat er veranderd is (alleen met `?laag1=test|1`)

- `src/lib/laag1.js` (nieuw, puur): `zichtbareStijl` (kern < 1750 zonder topgevel in het register → S03 65 % / S04
  35 %), `raamAssen` (`ASWIJDTE`: S02 1,9 · S03 2,1 · S04 2,0 · S05 2,2 · S06 2,5 · S07 2,8 · S08 3,2 m), `dakTop`
  (lijst / topgevel uit register of classificatie / orn / plat vanaf S06), `ensembles` (union-find: aangrenzend, zelfde
  bouwjaar ±1, vanaf 1880, hoogteverschil < 2 m), `gevelKleur` (gedempte paletten; blok deelt kleur/kozijn/erker,
  ±3 % per woning; witte lijst op 19e-eeuwse baksteen), `autoSpec` (spec met `auto: true`, `est` = alle velden,
  `bronnen` bag/rce). Gemeten kleur (fotometing ps, OSM-kleur/-materiaal, monumentmateriaal) gaat altijd voor.
- `src/straatref.js`: `addLaag1Specs` vóór `applyStreetRefs`; slaat handspecs, landmarks, `HERO_PANDEN`, `pand3d`
  en panden zonder fc/straatgevel over. Zet `ps.l1` zodat de afgeleide kleur niet wordt gekalibreerd.
- `src/lib/facadeStyleData.js`: `photoFacadeChoice` neemt bij `ps.l1` de kleur letterlijk (alleen laag 1).
- `src/lib/facade3d.js`: plint (hardsteen 0,55 m; jaren 30: donkere steen 0,42 m) alleen bij `sr.auto`.
- Daarna loopt alles via de bestaande code: shaderassen (`specLayout`), 3D-gevel (lijsten, kozijnen, dorpels,
  lateien, kroonlijst), geen BAG-topgevel als facade3d een lijst tekent, erker (eerste verdieping, per blok) via de
  bouwkit. `main.js` is niet aangeraakt.
- `src/lib/verbeteringen.js`: item `laag1`; `docs/map.md`: rij + URL-parameter.

Resultaat in de shots (alleen controle, niet voor de gebruiker): Oude Boteringestraat krijgt kozijnen met diepte,
witte lijsten/omlijstingen en smallere assen; de jaren-30-rij aan de Paterswoldseweg is één donkere steen met een
doorlopende goot en plint in plaats van de lappendeken. Nog steeds te veel rode baksteen in de Oude Boteringestraat
waar gemeten fotokleuren (12 van 45 panden) voorgaan.

## 3. Kosten (gemeten, `?perf=1`, 1280×720, echte GPU, afwisselend test/uit, 2× elk)

| | uit | `laag1=test` | `laag1=1` (1 meting) |
|---|---|---|---|
| Laadtijd tot 'rest' | 9,4–9,5 s | 8,8–9,5 s | ~18 s (ruis in die run; buildingDetails +1,8 s) |
| gevel3d-panden / driehoeken | 323 / 275 k | 420 / 339 k | 6247 / 3,36 M |
| Draw calls (GM / Herestraat / OB) | gelijk | gelijk (+0) | gelijk (+0) |
| fps (GM / Herestraat / OB) | 60 / 60 / 60 | 60 / 60 / 60 | ~40 / 59 / 40 (eerste run, onbetrouwbaar) |
| Driehoeken in beeld OB | 6,22 M | 6,31 M | 5,2 M+ (ander moment) |

- Proefmodus: +0 draw calls, +~65 k gevel3d-driehoeken totaal, laadtijd en fps gelijk.
- Stadsmodus: +0 draw calls, maar +3,1 M gevel3d-driehoeken en +1,8 s bouwtijd in buildingDetails. Niet zomaar
  aanzetten: eerst LOD (minder roedes/sierwerk voor `sr.auto`, of het reliëf per cel pas bouwen als je dichtbij
  komt — dat raakt de streaming van `perf`). Het bestaande uitdoven op 120 m (`GEVEL3D_FAR`) blijft gelden.
- `src/panden.js` niet aangeraakt (perf werkt daar).

## 4. Tests

`tests/laag1.test.js` (20 tests: modus, proefgebied, stijl per bouwjaar, raamassen, daktype, kleur/bouwblokken,
spec geldig volgens `validateSpec`). Gedraaid: laag1 + facade* + panden* + streetRef* + signClear + verken: groen
(14 + 2 bestanden, 278 tests). Er is geen `tests/buildings*`.

## 5. Volgende lagen (voorstel)

**Laag 2 — snelle bake per straat in één fotoronde (~45–60 min per straat van ~40 panden).** Geen GLB per pand,
maar een *gezien* straatref-bestand (`public/straatref/<straat>.json`) per straat in één ronde:
- per pand 1 Mapillary/Commons-beeld (het script `straatref.mjs --download --sheets` levert ze al), en daaruit
  alleen feiten: kleur/materiaal, aantal assen en lagen, top, kozijnkleur, erker/balkon/portiek, luifel, reclame;
- wat laag 1 niet kan raden: luiken, stoepen met hekjes (bordes), souterrainramen, getoogde/rondboogramen,
  pilasters/speklagen per pand (`details`), puibekleding;
- daarna één controleshot per straatdeel; geen fotovergelijking per pand.
- Kosten: ~1 min per pand kijken + invullen, ~10 min controle; +0 draw calls (zelfde pijplijn). Een laag-1-spec
  wordt simpelweg overschreven door de handspec.
- Kleine uitbreidingen die laag 2 waard maken: `erker` op de begane grond (nu alleen vanaf laag 1), luiken
  (`luiken: kleur`) en `stoep` (bordes + hek) in de bouwkit.

**Laag 3 — het volledige Leuven-proces (docs/panden.md: script → GLB → fotovergelijking), alleen voor iconen en
zichtpanden** (de `iconen`-lijst uit `.cache/prioriteit/plakken.json`, plus pleinwanden en zichtassen: kopse panden
aan het eind van een straat). 2–4 uur per pand; per pand +0 draw calls (gedeelde materialen) maar extra
driehoeken/kB, dus alleen waar mensen echt kijken.

## Zorgpunten / open

- `?laag1=1` kost +3 M driehoeken en +1,8 s: eerst LOD voor afgeleide gevels (zie §3), afstemmen met `perf`.
- Laag-1-specs zetten `b.sr`; generieke OSM-luifels slaan spec-panden over (`genericAwningPlan`), dus in laag 1
  verdwijnt een eventuele generieke luifel in de proefstraten (er staan er daar vrijwel geen).
- In stadsmodus kunnen gebakken panden die (nog) niet in `HERO_PANDEN` staan een afgeleide kleur op hun BAG-schil
  krijgen (`pand3d` wordt pas na straatref gezet); hun 3D-gevel wordt wel overgeslagen (`wants3d`).
- Gemeten fotokleuren (`facade-styles.json`) blijven gekalibreerd en domineren in de Oude Boteringestraat; de kalibratie
  (`calibrateWall`, +12 % licht/+20 % chroma) is voor alle specs het eerste om opnieuw te bekijken.
- Grijze vlakken op 40–80 m in de Paterswoldseweg (verre glasbanden/zijgevelramen) bestonden al; niet onderzocht.
- BAG-puntgevels boven een lijstgevel (nok loodrecht op de straat) blijven zichtbaar; dat is dakgeometrie.
