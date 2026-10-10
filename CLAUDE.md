# GTA Grunn — werkafspraken voor Claude

Browser-GTA in Groningen (three.js r186, vite, vitest). Herkenbaarheid van Groningen gaat voor alles.

## Samenwerking
- Communiceer in het Nederlands; code-identifiers blijven Engels/zoals ze zijn.
- Werk autonoom: geen tussentijdse vragen, kies zelf en meld keuzes en open vragen achteraf.
- Meld na elke oplevering wat er op http://localhost:5173 te testen is (met URL-parameters, bv. `?x=&z=&h=`).
- Echt overleg alleen bij onomkeerbare acties, publiceren/pushen, licenties en beveiliging.

## Backlog
- `docs/backlog.md` is de enige backlog. Alles wat de gebruiker vraagt of meldt gaat er eerst op (gemarkeerd **[G]**), plus eigen ideeën en zorgpunten uit agentrapporten.
- Indeling op zwaarte: Licht / Middel / Zwaar. Oppakken van licht naar zwaar; binnen een groep [G] eerst. Lopend werk staat onder *Lopend*.
- Na elk agentrapport de zorgen erin zetten; afgeronde punten weghalen.

## Parallel werken met agents
- Maximaal ~4 implementatie-agents tegelijk (10 cores). Nieuwe taak pas starten als er een klaar is.
- Elke agent in een eigen worktree `../gta-grun-wt-<naam>` op branch `wt/<naam>`, met symlinks `node_modules` en `.cache` naar de hoofdrepo, en een eigen vite-poort (`npx vite --port 52xx --strictPort`).
- Agents spawnen geen subagents, schrijven hun rapport naar `.superpowers/sdd/2026-10-09-gta-groningen-fase1/fix-<naam>-report.md` en geven alleen een korte samenvatting terug.
- Hulpscripts van agents in een eigen submap van de scratchpad (die wordt gedeeld).
- Geef bij elke brief door welke andere agents parallel aan welke bestanden werken, en laat ze alleen hun eigen deel wijzigen.

## Modelkeuze
Geef bij elke agent het model altijd expliciet op (anders erft hij het dure sessiemodel).

| Model | Gebruiken voor | Voorbeelden |
|---|---|---|
| **Opus** | ontwerp- en oordeelswerk, nieuwe systemen, rendering-architectuur, lastige bugs, eindreview van de branch | BGT-grondlaag, kades/hoogtes, vertakte bomen, tegels/streaming |
| **Sonnet** (standaard) | duidelijk omschreven features, props, UI, data-omzetting, fixes, taakreviews | bushokje, terrassen, borden, bronnenlijst, merge-conflicten |
| **Haiku** | kleine mechanische klussen met volledige specificatie | één constante aanpassen, tekst/vertalingen, bestandslijsten |

- De hoofdsessie (coördinatie, merges, gebruikerscontact) mag Opus zijn.
- Lopende agents niet van model wisselen (dan gaat hun context verloren); de keuze geldt voor nieuwe taken.
- Loopt een Sonnet-agent vast (BLOCKED of twee mislukte fixrondes), dan opnieuw met Opus.

## Testen en screenshots (zuinig met rekenkracht)
- De unit-tests zijn snel (~1200 tests in ~10 s).
- Browsers draaien op de echte GPU (Metal, ~60 fps): `GPU_ARGS` uit `scripts/lib/browserArgs.mjs` in elk Playwright-script; nooit SwiftShader (2 fps, 4× trager) tenzij `GL=swiftshader` nodig is.
- Tijdens het werk alleen de eigen testbestanden: `npx vitest run tests/<x>.test.js`.
- Volledige suite één keer vóór opleveren/mergen: `npx vitest run --maxWorkers=4 --testTimeout=120000`.
- Screenshots alleen aan het eind (hooguit één extra verbeterronde). Titelscherm wegklikken: klik + toets `w`. Helper: `node .superpowers/shot1.mjs "<query>" <out.png>`.
- Dev-servers en browsers meteen stoppen als ze niet meer nodig zijn.
- Meet draw calls met `?stats=1`; nieuwe features streven naar +≤4 draw calls (instancing/merging).

## Mergen naar `fase1`
1. Hoofdtree schoon (andere sessies kunnen er ook committen; wacht op hun ongecommitte bestanden).
2. `git merge --no-ff wt/<naam>`; conflicten in `scripts/screenshots.mjs` zijn meestal twee spot-blokken: beide houden.
3. `node scripts/build-city.mjs`, volledige vitest, `node .superpowers/smoke.mjs http://localhost:5173/ "" "?time=night"`.
4. `git checkout -- public/changelog.json` (vite genereert het opnieuw) — nooit committen.
- Laat de agent zelf `fase1` in zijn branch mergen bij grote conflicten.

## Technische regels
- Grondhoogte altijd via `surfaceY(x,z)` / `footprintY(...)` uit `src/lib/surface.js` (auto's, mensen, props).
- Diepte: layer-stack in `src/layers.js` (`DECK`, `BRIDGE_SLAB`, `MIN_GAP`, `MARKING`); reversed depth buffer + polygonOffset-patch in `src/depth.js`.
- `buildings.bin` is v5 in meters: altijd `decodeBuildings`, nooit zelf als Int16 lezen.
- Kaart is getegeld (`public/city.json` + `city-w0..w4.json`), speelgebied is een polygoon (`playArea`).
- Voetgangers/fietsers: Kenney-VAT via `getPeople().addSource(...)` in `src/people.js`.
- `BatchedMesh` met bewegende instances: `frustumCulled = false` (three ververst de omhullende bol niet).
- Commit-berichten Nederlands met prefix `feat:`/`fix:`/`docs:`/`merge:`.

## Data, licenties en geheimen
- Tokens (Mapillary e.d.) alleen in `.env.local`; nooit committen, printen of in client-code gebruiken.
- `public/photo-facades/`, `data/` en `.cache/` blijven gitignored (licentie/omvang).
- Elke nieuwe bron toevoegen aan `src/credits.js` én de bronnentabel in `README.md`.
- Referentiefoto's van de gebruiker (Street View e.d.) alleen als kleur-/vormreferentie, nooit in het spel.
