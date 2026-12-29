# fix-vstijl — Groninger gevelstijlen per bouwjaar (`?stijl=1`, naar Volta)

Branch `wt/vstijl`, model Opus. Standaard **uit**; `?stijl=1` (of `stad`) = hele speelgebied, `?stijl=proef` = alleen
Oude Boteringestraat (binnen de Diepenring) + Polderstraat (Oosterpoort, buiten de ring).

## Wat er is gedaan

- **Keuze per pand** (puur, `src/lib/gevelStijl.js`, MIT-kop Volta/jcllobet). `plotOf` geeft per pand:
  - BAG-bouwjaar; **1915 telt als onbekend-oud**, want het is een BAG-plaatsaanduiding (1012 kernpanden);
  - hoogte en gevelbreedte;
  - binnen of buiten de Diepenring;
  - gebruik, winkelstraat en bouwblok.

  `kiesStijl` neemt de hoogste `fits` × een kleine geluksfactor. Onder 0,08 houdt het pand de gewone generator.
- **Zes stijlen + winkelplint**, één bestand per stijl in `src/lib/gevelStijlen/` met `meta`, `fits`, `layout` en `dress`, zoals Volta:

  | Stijl | Atlas | Wat erbij komt |
  |---|---|---|
  | koopmanshuis (< 1850) | S03 | lijst- of klokgevel, ankers en strekken |
  | neo-renaissance (1855–1912) | S04 | speklagen, boogstenen, af en toe een erker |
  | Amsterdamse School (1912–1941) | S06 | per bouwblok één kleur en kozijn, gemetselde banden |
  | wederopbouw (1942–66) | S07 | — |
  | systeembouw (1964–90) | S07 | borstweringpanelen, brede assen |
  | modern (≥ 1990) | S08 | — |
  | winkelplint | — | pui G02/G03/G04 over de stijl heen, in winkelstraten en bij winkel/horeca in BAG |

- **Aanhaking** in `src/straatref.js`:
  - `addStijlSpecs` maakt per pand een afgeleide spec (`auto: true`, `gs`, `gsBand`, `gsPlint`). Dat draait vóór laag 1.
  - Met de hand gemaakte straatref-specs, HERO-panden, landmarks, de Grote Markt-wanden (`selectGroteMarktBuildings`) en gebakken panden blijven onaangeroerd.
  - Een gebakken pand wordt pas ná de specs gemarkeerd. Daarom zet `restoreBakedStijl` (begin `buildWorld`) daar de oorspronkelijke fc/ps terug.
  - Stijlpanden krijgen geen gevel3d.
  - Na de review doet `gsEdge` de straatgevel-bepaling niet meer dubbel.
- **Ver (shader, altijd)**:
  - `facadegen.js` krijgt een vertex-attribuut `aStijl` (bandkleur + code) en een `FG_STIJL`-blok: speklagen, borstweringpanelen en gemetselde banden.
  - Alleen panden met een band rekenen. De rest stopt na één test.
  - Het patroon is op afstand al zichtbaar.
- **Dichtbij (dress)**:
  - Pure `src/lib/stijlDress.js` maakt dozen precies op de shaderindeling. Getest tegen `windowRects`, dus zelfde kleur en zelfde maat.
  - Het gaat om dorpels, strekken, boogstenen, ankers, kroonlijsten, banden, panelen, plint en pui.
  - Three-deel: `src/stijlDress.js`.
    - Eén `InstancedMesh` `gevelstijl-dress`: +1 draw call, geen schaduwpass.
    - Alleen dozen binnen 72 m staan in de buffer. Die wordt opnieuw gevuld na 8 m camerabeweging.
    - De diepte loopt tussen 45 en 60 m af naar 1,2 cm. Wat ver weg overblijft is het vlak dat de shader al tekent: **geen popping**.
- **Debugknoppen**:
  - `?stijldress=0`: alleen de shader;
  - `?stijlshader=0`: banden uit;
  - `?stijldbg=1`: `window.__stijlDbg` per gevel.

  `window.__stijl` = {panden, perStijl, perStraat, dress}.
- **Kredieten**: de bestaande Volta-regel in `src/credits.js` en de bronnentabel in `README.md` is uitgebreid met "gevelstijlen per bouwjaar (?stijl=1)". Er is geen nieuwe regel bijgekomen.
- **Documentatie**: `docs/map.md` (nieuwe rij + URL-parameters) en `docs/panden.md` (rij over gebakken panden).
- **Tests**: `tests/gevelStijl.test.js` (26). Volledige suite: **371 bestanden / 4128 tests groen**. Daarna nog kleine wijzigingen; de eigen + straatref- + facade-tests (236) zijn opnieuw groen.

Verdeling met `?stijl=1` (hele speelgebied, browser): 5907 panden:

| Stijl | Panden |
|---|---|
| neo-renaissance | 2787 |
| Amsterdamse School | 1051 |
| winkelplint | 1038 |
| systeembouw | 668 |
| koopmanshuis | 547 |
| modern | 501 |
| wederopbouw | 353 |

De dress telt 4689 gevels en 120 214 dozen. Daarvan staan er 150–1800 tegelijk in de buffer.

## Metingen

Gemeten via `browserlock`, op de echte GPU, zonder vsync-plafond, met `?dynres=1&perf=1`, 10 s inregelen en 10 s meten. Per plek twee ronden in ABBA-volgorde.

**Waarschuwing**: de machine drijft tijdens een reeks sterk weg, van 7,5 naar 11 ms per frame, los van de variant. Per paar zijn de verschillen dus ±0,5 ms ruis.

| Plek | uit (ms) | `stijl=1` (ms) | Δ gem. | fps-verlies |
|---|---|---|---|---|
| Grote Markt `x=47&z=113.5&h=0.14` | 7,48 / 10,92 | 8,24 / 10,90 | +0,37 | ≈ 4 % |
| Folkingestraat `x=-125&z=400&h=2.9` | 8,61 / 11,03 | 10,77 / 11,72 | +0,6 … +1,4 | 5–10 % (ruisig) |
| Oosterstraat `x=212&z=225&h=0.42` | 8,74 / 9,23 | 9,13 / 9,72 | +0,44 | ≈ 5 % |
| Polderstraat (buiten de ring) `x=693&z=764&h=1.73` | 5,30 / 5,07 | 5,56 / 5,35 | +0,27 | ≈ 5 % |

- **Isolatie in de Folkingestraat** (ABBA, 4 varianten, gemiddelde frametijd):

  | Variant | ms |
  |---|---|
  | uit | 9,41 |
  | `stijl=1` | 10,04 |
  | `stijlshader=0` | 10,20 |
  | `stijldress=0` | 10,48 |

  Dress uit of shader uit maakt het **niet meetbaar sneller**. De kosten vallen binnen de ruis, of zitten in de specs zelf: meer bakstenen en spec-materialen.
- **Draw calls**: dress +1. Shader en specs kosten er 0. Gemeten +0 … +3. Het totaal springt per run tussen 176 en 327 door verkeer en streaming, ook zonder `stijl`. Dat was ook de eerdere "+112": ruis.
- **Laden**: +0,3 … +1,0 s (gemiddeld ~0,5 s):

  | Stap | Kosten |
  |---|---|
  | `addStijlSpecs` | ~0,2 s warm |
  | dress-opbouw | 40–55 ms |
  | restreams | 1 per 8 m beweging, ~1000 dozen kopiëren |

**Oordeel**: Grote Markt, Oosterstraat en Polderstraat zitten binnen het budget van ≤ 1 ms en rond de 5 %-grens. De Folkingestraat ligt op de rand: +0,6 ms in de schoonste meting, +1,4 ms in een gedrifte ronde. Een herhaling op een rustige machine is nodig voordat dit standaard aan gaat.

## Testen (vite op de hoofdtree, http://localhost:5173)

Elke URL met `&stijl=1` en zonder om te vergelijken; te voet: `&vervoer=lopen`. Het pand staat recht voor je.

| Stijl | URL |
|---|---|
| koopmanshuis (Lopendediep, 1650) | `/?x=-288&z=-171&h=2.68&stijl=1` |
| koopmanshuis (Butjesstraat) | `/?x=-56&z=-143&h=-0.33&stijl=1` |
| neo-renaissance (Polderstraat, rij met kroonlijst) | `/?x=706&z=761&h=3.00&stijl=1` |
| neo-renaissance (Herehof) | `/?x=397&z=1105&h=2.92&stijl=1` |
| Amsterdamse School (Lissabonstraat 1934) | `/?x=-767&z=473&h=-1.99&stijl=1` |
| Amsterdamse School (Grote Rozenstraat 1936) | `/?x=-584&z=-314&h=2.56&stijl=1` |
| wederopbouw (Grote Leliestraat 1948) | `/?x=-642&z=-161&h=-0.57&stijl=1` |
| wederopbouw (Weeshuisgang 1954) | `/?x=-32&z=-79&h=-1.95&stijl=1` |
| systeembouw (Polderstraat 1979, borstweringpanelen) | `/?x=683&z=764&h=-0.18&stijl=1` |
| systeembouw (Pelsterdwarsstraat 1975) | `/?x=-58&z=275&h=2.71&stijl=1` |
| modern (Haverkampsdrift 2017) | `/?x=-82&z=-520&h=2.69&stijl=1` |
| winkelplint etalage (Stalstraat) | `/?x=-79&z=31&h=2.67&stijl=1` |
| winkelplint etalage (Burengang) | `/?x=-64&z=162&h=-2.03&stijl=1` |
| winkelplint horeca (Damsterdiep 2013) | `/?x=679&z=162&h=2.55&stijl=1` |
| proef binnen de ring | `/?x=-185&z=-87&h=0.45&stijl=proef` |
| proef buiten de ring | `/?x=693&z=764&h=1.73&stijl=proef` |
| zelfde plek dichtbij, alleen shader | `/?x=706&z=761&h=3.00&stijl=1&stijldress=0` |

## Zorgen / open punten

- **Prestatie Folkingestraat** ligt op de rand van het budget. Opnieuw meten op een rustige machine. Waar het in zit is nog open: dress en shader zijn niet de oorzaak (zie isolatie).
- **Kroonlijst neo-renaissance**:
  - De dresslijst is dieper en hoger dan de getekende fries. Dichtbij dekt hij de fries (gecanneleerd, grijs met tandlijst) af.
  - De dresskleur (beige, oranje tanden) wijkt wat af van de atlas (lichtgrijs, roestbruine blokjes).
  - Geen popping door de fade, maar wel een merkbaar ander beeld onder ~45 m.
  - Volgende stap: lijsthoogte en kleur uit de atlascel halen.
- **Straatgevel = langste straatvlak**:
  - Hoekpanden krijgen maar één gevel met dress.
  - Soms valt het vlak aan een smalle achtergang (Boterdiep: 2,3 m tot de overburen). Daar zit de dress tussen twee blinde muren.
- **Afgeronde hoeken** van de Amsterdamse School zijn niet gemaakt: alleen kleur, kozijn, erker en banden per blok.
- **BAG 1915** wordt als onbekend-oud behandeld (gewogen naar koopmanshuis en neo-renaissance). Dat gokt mis bij echte panden uit 1915.
- **Systeembouw in de Polderstraat**: de BAG-jaren daar (1964–90) maken van een deel van de 19e-eeuwse straat systeembouw. Klopt met BAG, misschien niet met wat je ziet.
- **Winkelplint**: in winkelstraten binnen de ring krijgt ook een deel van de woonpanden een pui (55 % kans). Bewust, maar soms onterecht.
- **Waterspiegel-camera**: gebruikt dezelfde buffer (zelfde x/z). Spiegelingen tonen dus de dress van de spelerplek.
- **Laadtijd** +~0,5 s. Kan nog omlaag door `addStijlSpecs` in de tegelworker te draaien.
- **Pelsterdwarsstraat**: het systeembouw-pand toont een grotendeels blinde gevel (generatorindeling met 1 raam). Dat komt uit de layout van de gewone generator, niet uit de stijl.
- **Ruis door andere agents**: de "17 texture units"-waarschuwing (~600×) staat ook in de basislijn en komt niet van deze branch.

## Bestanden

- Nieuw:
  - `src/lib/gevelStijl.js`
  - `src/lib/gevelStijlen/*.js` (7)
  - `src/lib/stijlDress.js`
  - `src/stijlDress.js`
  - `tests/gevelStijl.test.js`
- Gewijzigd:
  - `src/facadegen.js`, `src/facade3d.js`, `src/straatref.js`, `src/world.js` (alleen `restoreBakedStijl`), `src/buildingDetails.js`
  - `src/credits.js`, `README.md`
  - `docs/map.md`, `docs/panden.md`
- Niet aangeraakt: de bestanden van vschaduw, vgrond en vspiegel.
