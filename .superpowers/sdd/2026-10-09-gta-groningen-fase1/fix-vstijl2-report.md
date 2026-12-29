# fix-vstijl2 — verbeterronde gevelstijlen (`?stijl=1`)

Branch `wt/vstijl2`, model Opus. Vervolg op `fix-vstijl-report.md`. `?stijl=1` staat nog steeds standaard **uit**; zie het advies onderaan.

## Wat er is gedaan

### 1. Prestatie Folkingestraat: oorzaak gezocht

De meting is gedaan op een kopie van HEAD (vite :5292, "vóór") en op deze branch (:5291, "na"). Bij de A/B-proeven in één pagina zijn meshes of shaderonderdelen aan en uit gezet, 6–8 paren van 1,2–1,5 s per proef.

| Proef (in de pagina, Folkingestraat) | stijl uit | `stijl=1` |
|---|---|---|
| alle gevelmeshes (`gevel-S*`) | 0,40 / 0,45 / 0,76 / 1,00 ms | 0,91 / 0,92 / 0,78 / 1,16 ms |
| `FG_STIJL`-blok uit de shader | −0,02 | −0,12 |
| etalage (`fsShop`) als constante | 0,18 | 0,05 |
| kamer (`fsRoom`) als constante | 0,06 | 0,30 |
| muurmateriaal vast op baksteen | — | −0,05 |
| `FG_METSEL` uit | — | 0,08 |
| alle shaderramen uit (1920×1080) | 0,28 | −0,16 |
| dress (`gevelstijl-dress`) | — | 0,11 / −0,12 / 0,32 |

Ruis per proef: ±0,1–0,3 ms. Andere agents belastten de machine. De frametijd liep binnen één pagina op van 7,9 naar 11 ms.

- **Bevinding**:
  - Het stijlblok in de shader, de etalages, de kamers en het muurmateriaal kosten niets meetbaars.
  - De dress kost ~0,1 ms.
  - De gevelmeshes leken eerst twee keer zo duur (0,45 → 0,92). Bij herhaling krimpt dat verschil tot +0,0 … +0,2 ms.
  - Dat verschil schaalt niet mee met de resolutie (720p → 1080p): het is geen fragmentwerk.
  - Een CPU-profiel (CDP, 6 s) gaf voor beide varianten 89 fps en een CPU-tijd van 10,4–10,5 ms per frame, zonder verschil per functie.
- **Oorzaak van de +0,6 … +1,4 ms uit het eerste rapport**: vooral de meetopzet.
  - Dezelfde URL komt per pagina in een van twee toestanden: ~146–176 draw calls / 2,4–2,7 M driehoeken, of ~234–276 calls / 3,5–4,1 M. Dat geldt ook met een vaste camera.
  - In de oude reeks waren de toestanden per variant ongelijk verdeeld. Zo had `meet4` uit = 275 calls tegen `stijl=1` = 177. Daar kwam drift van 7,5 → 11 ms bij.
  - Het verschil hangt niet af van `stijl`: in de scènevergelijking was het precies andersom (oud 156, nieuw 247 calls).
  - Vermoedelijk wisselt per pagina of de waterspiegeling (occlusion query) of de dichte bebouwing meetelt. Dat is niet verder uitgezocht.
- **Toch goedkoper gemaakt**:
  - De dress stopt nu bij `DRESS_FAR`: in de vertexshader wordt een doos voorbij 60 m een nuldoos. Ver weg tekent de gevelshader hetzelfde vlak.
  - `DRESS_RADIUS` is van 72 naar 68 m gegaan (`DRESS_FAR + DRESS_STEP`).
  - Systeembouw is op ~280 plekken vervangen door neutrale oudere stijlen (zie 4).
  - Winkelpuien bij woonpanden zijn weg (zie 5).
- **Vooral voor jezelf**: log bij elke prestatiemeting `calls` en vergelijk alleen pagina's in dezelfde toestand. Of meet in één pagina met toggles.

### 2. Kroonlijst neorenaissance (S04): dichtbij = verre atlas

- In `cornice()` (S04) zijn de vlakken gelijk gebleven aan de atlascel `CORNICE.S04` (fries 0–0,55 H met klossen, bakgoot 0,55 H–goot). Wat veranderde:
  - **diepte**: goot 32 → 12 cm, klossen 22 → 4 cm (op een fries van 1,5 cm), overstek ±5 → ±2 cm;
  - **kleuren**: blijven de atlaskleuren via `paint`/`atlasColor` (kozijnregel van de shader).
- **Controleshot** (Kleine Gelkingestraat 1880):
  - Dress en shader-alleen tonen nu dezelfde band met dezelfde blokjes. Het reliëf is klein: geen dikke beige lijst meer die de fries afdekt.
  - Vóór kreeg deze zijgevel helemaal geen dress (zie 3).

### 3. Hoekpanden: dress op elke straatzijde

- `recordStijlFront` → `b.stF` is nu een **lijst** met elk straatvlak van ≥ 2 m. Dat geldt ook voor de zijgevel van hoekpanden en voor een verspringende rooilijn. Hetzelfde vlak telt één keer.
- `facadegen.js` legt elk vlak vast met `gType === g` (straatgevel volgens `facesStreet`).
- **Achtergangen en steegjes** krijgen geen dress. `achtergang(fpIndex, b, mid, n)`: een ander pand op 1,5 / 2,5 / 3,5 m vóór het vlak (`ACHTERGANG` = 4 m), getest met de footprint-index die `facadegen` al heeft.
- In `addStijlSpecs` wordt een straatgevel aan een achtergang (Boterdiep) vervangen door een andere straatzijde, als die er is.
- Draw calls blijven gelijk: dezelfde ene InstancedMesh (`DRESS_CAP` 24 000 wordt niet gehaald).
  - **Vóór**: 4689 gevels, 120 214 dozen.
  - **Na**: 7178 gevels, 181 805 dozen. In de buffer staan er 186–1641, op de Polderstraat 1641 (was 949).

### 4. Bouwjaar: `src/lib/gevelJaar.js` `schatJaren` (puur, getest)

- **BAG 1915**: een bekende buur in de rij (raakt, ±1,5 m hoog, breedte ≤ 1,6×) van vóór 1940 geeft het jaar. Anders blijft het onbekend-oud, zoals eerst.
- **Afwijker** (BAG ≥ 1940) in een gelijke rij oudere panden (≥ 2 buren die binnen 6 jaar overeenkomen, > 15 jaar ouder): het jaar van de rij, uitgevoerd als `neutraal`.
- **Laag (< 9,5 m) en smal (< 8 m) uit 1960–1995, tussen oude bebouwing**:
  - Oude bebouwing = ≥ 15 % van de bekende jaren binnen 80 m ligt vóór 1940, zonder het eigen bouwblok.
  - Zo'n pand krijgt de mediaan van de oude jaren en wordt `neutraal` uitgevoerd.
  - Dit is de Oosterpoort: daar is 60 % uit 1970–89 (stadsvernieuwing) en 1/3 van rond 1900.
- **Per bouwblok** (`ensembles`) één uitkomst. Als de minderheid op de buurt geschat is, houdt het blok het BAG-jaar.
- **`neutraal`**: neorenaissance zonder speklagen en zonder erker, Amsterdamse School zonder erker, koopmanshuis zonder klokgevel.
- **Flats** (≥ 9,5 m of breed) en nieuwe wijken zonder oude bebouwing blijven systeembouw.
- **Uitkomst over de hele stad** (5172 stijlpanden):

  | Uitkomst | Panden |
  |---|---|
  | BAG-jaar | 4074 |
  | 1915 via de rij | 286 |
  | buurt + neutraal | 319 |
  | rij + neutraal | 7 |
  | onbekend-oud | 486 |

  Systeembouw: 582 → 298. De Polderstraat-rij uit 1979 is nu neorenaissance neutraal: 51 van de 54, was 35 systeembouw (controleshot vóór/na).
- **Laadtijd** `addStijlSpecs`: ~+50 ms (footprint-index, achtergangen, jaarschatting).

### 5. Winkelpuien alleen bij een zaak

- `grn_winkelplint.applies` vraagt nu `p.shop`. Dat is waar bij:
  - BAG-gebruik winkel of horeca;
  - een OSM-poi (shop, cafe, restaurant, bar, pub, fast_food, ice_cream, bakery) in de footprint, met een point-in-polygon in `addStijlSpecs` (horeca-poi → horecapui);
  - een gemeten winkelpui (`ps.shop`, c ≥ 0,45).
- De 55 %-kans voor woonpanden in winkelstraten is weg.
- Heeft de generator een winkelpui (G02–G04) gegeven aan een stijlpand zonder zaak, dan wordt het `pui: 'woon'` (G01).
- In BGT zit geen winkelinformatie per pand; daarom is alleen BAG + OSM gebruikt.
- Winkelplint: 1226 → 923 panden.

### 6. Afgeronde hoeken Amsterdamse School: niet gedaan

Dat kan niet goedkoop. De muren komen uit `buildings.bin` (scherpe footprinthoek). Dozen erbij maken de hoek dikker, niet rond. Een ronde hoek vraagt een aanpassing van footprint en muurgeometrie in de bouwpijplijn, of een eigen hoekmesh (+1 draw call). Staat als zorgpunt hieronder.

## Metingen

### Eindmeting

Vaste camera (`campos`, 1,7 m, 30 m vooruit op de spawnrichting), 1280×720, geen vsync-plafond, `dynres=0&eco=0`, 8 s inregelen en 8 s meten. Per plek zes pagina's in de volgorde A C B B C A:

- A = vóór, stijl uit;
- B = vóór, `stijl=1`;
- C = na, `stijl=1`.

Frametijd in ms, per variant twee pagina's:

| Plek | A (uit) | B (vóór) | C (na) | C − A | fps-verlies C |
|---|---|---|---|---|---|
| Grote Markt `x=47&z=113.5&h=0.14` | 6,75 / 10,04 | 7,84 / 8,31 | 6,83 / 9,96 | **0,00** (paren: +0,08 / −0,08) | 0 % |
| Folkingestraat `x=-125&z=400&h=2.9` | 10,50 / 11,71 | 10,22 / 11,01 | 10,29 / 10,62 | **−0,65** (paren: −0,21 / −1,09) | 0 % |
| Oosterstraat `x=212&z=225&h=0.42` | 9,56 / 9,10 | 9,28 / 8,80 | 9,05 / 9,15 | **−0,23** | 0 % |
| Polderstraat `x=693&z=764&h=1.73` | 5,01 / 4,94 | 4,64 / 4,61 | 4,59 / 4,63 | **−0,36** | 0 % |

- C is nergens trager dan uit. Het doel ≤ 0,5 ms en ≤ 4 % is gehaald, binnen een ruis van ±0,3–1 ms.
- Draw calls: C = A + 1 (dress), in dezelfde toestand (Grote Markt 176 → 177, Folkingestraat 146 → 147, Polderstraat 108 → 110).
- Driehoeken: +0,5–2,7 %.
- Laden: C 9,4–11,7 s, A 9,1–12,1 s. Het verschil valt in de ruis.
- De in-pagina dress-toggle van de eindmeting ging verloren door een sleutelbotsing in het script. Daarom gelden de dress-cijfers uit de proeven hierboven: ~0,1 ms.

**Volledige suite** (via browserlock): **376 bestanden / 4174 tests groen**. Eigen tests:

- `tests/gevelJaar.test.js`: 6 nieuw;
- `tests/gevelStijl.test.js`: van 26 naar 30.

## Testen (http://localhost:5173 na het landen)

Elke URL met `&stijl=1`; vergelijk met `&stijldress=0` (alleen de shader) of zonder `stijl`.

| Wat | URL |
|---|---|
| Polderstraat-rij 1979: neutrale neorenaissance i.p.v. systeembouw | `/?x=683&z=764&h=-0.18&stijl=1` |
| Polderstraat 1907-rij met kroonlijst (S04) | `/?x=706&z=761&h=3.00&stijl=1` |
| S04-kroonlijst dichtbij, dress vs shader, en dress op de tweede gevel van het hoekpand | `/?campos=190.0,1.7,365.7&look=184.8,10.5,368.8&stijl=1` (en `&stijldress=0`) |
| Hoekpand neorenaissance Butjesstraat 1900 | `/?x=-25&z=-156&h=-1.16&stijl=1` |
| Folkingestraat (woonpanden zonder zaak: geen pui) | `/?x=-125&z=400&h=2.9&stijl=1` |
| Boterdiep (achtergang: geen dress tussen blinde muren) | `/?x=-76&z=-405&h=-0.72&stijl=1` |
| Papengang (smalle gang: bewust geen dress meer) | `/?x=254&z=217&h=-0.41&stijl=1` |
| Prestatie: `?stats=1` erbij, dress +1 call | `/?x=-125&z=400&h=2.9&stijl=1&stats=1` |

## Zorgen / open punten

- **Smalle gangen met echte voorgevels** (Papengang, Donkersgang, Bentelaarsgang) vallen onder `ACHTERGANG` 4 m en krijgen geen dress meer. In de Oosterstraat-buurt staan er daardoor nog 186 dozen in de buffer, was 557.
  - Dat volgt de brief ("steegjes niet"), maar het zijn wel straten.
  - Alternatief: 3 m, of alleen weren als de overkant een blinde muur is.
- **Meettoestand wisselt per pagina**: ~146–176 tegen ~234–276 draw calls bij dezelfde URL, ook met een vaste camera, ook zonder `stijl`.
  - Dat maakt elke A/B over pagina's heen onbetrouwbaar.
  - Waard om uit te zoeken (waterspiegeling/occlusion query? tegelvolgorde?); hoort bij vschaduw2/vspiegel, niet hier.
- **Ruis** door andere agents: ±0,3 ms in de pagina, tot ±1 ms tussen pagina's. Een rustige herhaling van de eindmeting met in-pagina dress-toggle is nog gewenst.
- **Jaarschatting**:
  - Wat er nu gebeurt:
    - Stadsvernieuwing uit 1970–89 in de Oosterpoort en de binnenstad wordt nu negentiende-eeuws neutraal. Dat volgt de wens "liever oud en neutraal dan systeembouw".
    - Een echt nieuwbouwrijtje tussen oude panden krijgt daardoor ook een oude gevel.
    - 486 panden blijven onbekend-oud.
  - Wat nog kan:
    - de 80 m-buurt per cel cachen;
    - een eigen stijl "stadsvernieuwing" (baksteen, zadeldak), als de gebruiker dat liever ziet.
- **Afgeronde hoeken AS**: niet gedaan. Vraagt geometrie in de bouwpijplijn.
- **S04-kleur**: de bakgoot is in de dress iets egaler wit dan in de atlas (de atlas heeft lichte streepjes en een schaduwlijn). Het verschil is klein en verspringt niet meer opvallend.
- **Dozen**: +51 % (meer gevels). Opbouw van de dress ~+20 ms bij het laden (niet apart gemeten).

## Advies: kan `?stijl=1` standaard aan?

**Ja, met een kleine slag om de arm.**

- In de eindmeting kost `stijl=1` op alle vier plekken niets meetbaars tegenover uit: ≤ 0 ms, +1 draw call.
- De in-pagina proeven geven dress ~0,1 ms en gevels +0,0–0,2 ms. Dat valt binnen ≤ 0,5 ms / ≤ 4 %.
- Een rustige herhaling (in één pagina, `calls` gelijk) vóór het omzetten blijft verstandig.
- Als de gebruiker de smalle gangen mét dress wil, eerst `ACHTERGANG` bijstellen.

## Bestanden

- **Nieuw**:
  - `src/lib/gevelJaar.js`
  - `tests/gevelJaar.test.js`
  - dit rapport
- **Gewijzigd**:
  - `src/lib/gevelStijl.js` (`plotOf`: jaar, neutraal, shop, fcGround; `stijlSpec`: woonpui)
  - `src/lib/gevelStijlen/grn_{neorenaissance,amsterdamse_school,koopmanshuis,winkelplint}.js`
  - `src/lib/stijlDress.js` (`achtergang`, `recordStijlFront`-lijst, S04-kroonlijst, `DRESS_RADIUS`)
  - `src/stijlDress.js` (alle gevels, cull voorbij `DRESS_FAR`)
  - `src/facadegen.js` (één regel: aanhaking dress)
  - `src/straatref.js` (`addStijlSpecs`: achtergang, zaak in footprint, jaarschatting)
  - `tests/gevelStijl.test.js`
  - `docs/map.md`, `docs/panden.md`
- **Niet aangeraakt**: shadowCache.js, shadowLevels.js, environmentSystem.js, renderSystem.js (vschaduw2), post.js en de bomen (vblur).
- **Hulpscripts**: `/private/tmp/claude-501/s/219603948244/scratchpad/vstijl2/`
  - `probe*.mjs`: in-pagina A/B;
  - `meetf.mjs`: eindmeting;
  - `shot2.mjs`;
  - `polder.mjs`, `bron.mjs`.
