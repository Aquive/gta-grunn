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
- Agents spawnen geen subagents, committen nooit `node_modules`/`.cache`, schrijven hun rapport naar `.superpowers/sdd/2026-10-09-gta-groningen-fase1/fix-<naam>-report.md` en geven alleen een korte samenvatting terug.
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
- Spawnlink-regressie: `npm run verify:spawnlinks -- --url http://localhost:5173 [--filter tekst] [--limit N] [--shots]` speelt alle spawn-URL's uit `docs/` en de agentrapporten headless af (in gebouw/water/onder de grond, > 15 m verplaatst, consolefouten) → `.superpowers/spawnlinks-report.md`, exitcode ≠ 0 bij FAIL. Traag (~10-25 s per URL): draai met `--filter`/`--limit` of apart, niet bij elke wijziging.
- Screenshots alleen aan het eind (hooguit één extra verbeterronde). Elke browserrun én elke volledige vitest-suite via `.superpowers/browserlock.sh <cmd>`: één zware taak tegelijk over alle agents (nice, 30 s rust ertussen). Titelscherm wegklikken: klik + toets `w`. Helper: `node .superpowers/shot1.mjs "<query>" <out.png>`.
- Dev-servers en browsers meteen stoppen als ze niet meer nodig zijn.
- Meet draw calls met `?stats=1`; nieuwe features streven naar +≤4 draw calls (instancing/merging).

## Snel itereren
- **`docs/map.md`** is de kaart van de code (wat staat waar, URL-parameters, valkuilen): geef hem mee in elke agentbrief; bij nieuwe systemen bijwerken.
- **Meldtoets F8** (alleen dev): de gebruiker meldt in het spel; er komt een regel met spawn-URL en foto (`.superpowers/notes/`) in de *Inbox* van `docs/backlog.md`. Inbox bij elke beurt indelen in Licht/Middel/Zwaar.
- **Gebakken panden** (leuven.site-proces, script → GLB → fotovergelijking): werkwijze en kosten in `docs/panden.md`.
- **Herladen = verder waar je was** (dev, `sessionStorage`); `?fresh=1` of `?x=&z=` gaat voor.
- **Licht werk doet de hoofdsessie zelf** in de hoofdtree (één bestand, kleine fix, constante): geen agent, geen worktree. Alleen eigen bestanden stagen (`git add <bestand>`; nooit `-a`/`-A`).
- Agents krijgen kleine, afgebakende taken (doel ≤ ~15 min); grote klussen opknippen in plakken die elk los te landen zijn.
- Geen screenshots voor de gebruiker; die test zelf via spawn-URL's. Agents hooguit 1–2 eigen controleshots, alleen als het visueel moet.
- Nieuwe worktree: `.superpowers/new-wt.sh <naam>`. Landen: `.superpowers/land.sh <naam> "<omschrijving>"` (guard tegen symlinks → merge → build-city alleen als bouwscripts/data wijzigden → vitest → smoke alleen bij src-wijzigingen → opruimen).
- Elke zelf aangebrachte fix: direct melden met spawn-URL; vite herlaadt de hoofdtree vanzelf.

## Mergen naar `fase1`
Gebruik `.superpowers/land.sh`. Handmatig (bij conflicten):
1. Hoofdtree: ongecommit werk van andere sessies blijft staan (merge-wt.sh doet een 3-way per bestand).
2. Conflicten in `scripts/screenshots.mjs` zijn meestal twee spot-blokken: beide houden. Grote conflicten: laat de agent `fase1` in zijn branch mergen.
3. `public/changelog.json` nooit committen (`git checkout -- public/changelog.json`).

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
- Nagemaakte panden/puien: per pand bron (link, opnamedatum, kijkrichting), spawn-URL en wat *gezien* vs *geschat* is vastleggen (`docs/straatref/`); alleen afgeleide feiten in de repo, geen beeld.
