# CI (GitHub Actions)

Workflow: `.github/workflows/pages.yml`. Bij push naar `main`: **test** (npm ci → alle unit-tests → productiebuild →
Playwright-rooktest op `vite preview`) → **deploy** (alleen als `test` groen is). Pull requests draaien alleen `test` en
`e2e-vervoer`, zonder te publiceren.

| Job | Wat | Blokkeert deploy? | Duur (schatting) |
|---|---|---|---|
| `test` | `npx vitest run` (~3900 tests, ~20 s), `npm run build`, `scripts/smoke-ci.mjs` | ja | ~8–12 min (rooktest op SwiftShader: 3 URL's × ~1–2 min) |
| `e2e-vervoer` | `scripts/e2e-vervoer.mjs`: fietsen → respawn (R) → autorijden → fiets/auto/lopen; bus instappen (E) → teleport → lopen; bus → fiets | nee (`continue-on-error`) | ~10–20 min |

Waarom `e2e-vervoer` niet blokkeert: de runner heeft geen GPU, SwiftShader haalt ~2 fps en de vaste simulatiestap loopt dan
achter; de scenario's (wachten op in-/uitstappen, bus met open deuren) zijn tijdgevoelig. Op een GPU duurt het ~1 min. Een
rode run is wel zichtbaar. Zodra hij op CI een tijd stabiel groen is: `continue-on-error` weghalen en `needs: [test, e2e-vervoer]`.

## Lokaal nadoen zoals CI

```
npm ci && npx vitest run && npm run build
npx vite preview --port 4173 &            # of een andere poort
GL=swiftshader node scripts/smoke-ci.mjs --url http://localhost:4173     # zonder GL=swiftshader: echte GPU
node scripts/e2e-vervoer.mjs --url http://localhost:4173 [--only A|B]
```

Tegen de dev-server werkt het ook (`--url http://localhost:5173`). Beide scripts gebruiken `?debug=1` (haakjes
`window.__game`, `__vervoer`, `__ov`, en `window.__surfaceY` uit `src/lib/surface.js`) en `?date=2026-06-23` (middag, bussen rijden).

## Wat CI mist en waarom de tests er niet van afhangen

`data/`, `.cache/` en `public/photo-facades/` staan niet in git (licentie/omvang). De suite is gecontroleerd in een verse
worktree zonder `.cache` en `data/` (en met `TZ=UTC`, zoals de runner): **346 bestanden, 3892 tests groen, 1 skipped**, dus
er hoefde geen test te worden overgeslagen. Tests die zulke data raadplegen hebben er een `existsSync`-guard voor (18 testbestanden gebruiken `existsSync`/`skipIf`) of lezen alleen getrackte bestanden (`public/city*.json`, `buildings.bin`). Komt er een test bij die ze nodig heeft: `describe.skipIf(!existsSync(...))`, nooit de
test stilletjes weghalen.

Niet in CI: `npm run verify:spawnlinks` (leest agentrapporten uit `.superpowers/sdd`, 10–25 s per URL, wil een GPU) en screenshots.
Case-gevoeligheid (macOS vs. Linux) wordt door de `npm run build` op de runner afgevangen.
