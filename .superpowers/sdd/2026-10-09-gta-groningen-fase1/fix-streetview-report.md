# fix-streetview: Google Street View als bakbron (28-12)

Branch `wt/streetview`. Besluit gebruiker 28-12: Street View mag als fotobron bij het bakken (hobbyproject).

## Opgeleverd
- `src/lib/streetview.js` (puur, geen netwerk of sleutel): straatgevels uit de BAG-footprint (`streetFacades`: rand met een benoemde weg ervoor, evenwijdig, gedeelde muren via `occupied` eruit, getrapte randen < 1,5 m samengevoegd), `queryPoints` (8–15 m vóór het gevelmidden, optioneel ±25°), `shotParams` (heading op het gevelmidden, horizontale fov voor breedte + hoogte, pitch omhoog, afstand/hoek tot de normaal, `cropped`), `standpunt` (`foto:`-regel met verticale fov), URL-bouwers (`metadataUrl`, `imageUrl` met `pano=` en `return_error_code`), `redact`, `panoLink`, `budget`, `bronRegel`.
- `tests/streetview.test.js`: 13 tests (geometrie, normaalrichting, getrapte gevel, gedeelde muur, fov h↔v, URL's zonder sleutel, redactie, budget).
- `scripts/streetview.mjs` + `npm run streetview`: `--bag`, `--straat`, `--plak`, `--plakken-uit <md>` (alle `0/n`-plakken), `--triage` (alleen metadata → `.cache/streetview/triage.md/json`), `--dry` (zonder sleutel), `--schuin`, `--max` (60 beelden), `--max-meta` (600), `--radius` (20), `--per-pand` (3). Cache: metadata per vraagpunt (`.cache/streetview/meta/`), beeld per pano+heading/pitch/fov (ook tussen panden gekopieerd i.p.v. opnieuw gehaald). Fatale status (REQUEST_DENIED, OVER_QUERY_LIMIT, 403) = stoppen. Sleutel alleen uit env/`.env.local` (worktree of hoofdrepo), nooit geprint.
- Docs: `docs/panden.md` sectie *Street View als bron* (voorwaarden, sleutel aanmaken, gebruik, bronregel) en de twee "geen Street View"-regels bijgewerkt; `docs/map.md` regel; `src/credits.js` + README-bronnentabel ("referentie bij het nabouwen, beelden niet in het spel"). AANVULLING 28-12 onderaan de gedeelde bakbrief (scratchpad).

## Controle
- `--dry` op Westersingel 33 (0014100010927985): 1 straatgevel, vraagpunt 8,9 m ervoor, heading 67°, pitch 18°, fov 94°.
- `--triage --dry --plakken-uit triage2.md`: 91 plakken, 353 panden, 352 metadata-vragen (1 pand zonder straatgevel: Papengang 1) → past binnen `--max-meta 600`.
- Zonder sleutel: duidelijke uitleg, exit 2. Niets opgehaald (geen sleutel).
- Volledige suite (na `git merge fase1`, al actueel): 367 bestanden, 4082 tests groen.

## Open punten
- **Sleutel**: gebruiker maakt `GOOGLE_MAPS_KEY` aan (zie docs/panden.md). Daarna eerst `npm run streetview -- --triage --plakken-uit <triage2.md>` (gratis).
- **Camerahoogte 2,5 m** is een aanname (gangbare opgave Street View-auto; de API geeft geen hoogte). Bij de eerste echte beelden met verify-pand de horizon controleren; trekker/rugzak-panorama's staan lager.
- Panoramapositie van Google kan enkele meters afwijken (GPS); standpunt eventueel bijstellen zoals bij Mapillary.
- Kosten: Static API-beelden vallen onder het gratis maandtegoed van Google Maps Platform; metadata is gratis. Een daglimiet in de Cloud Console is aanbevolen.
- Triage meet alleen de langste straatgevel per pand; hoekpanden kunnen een tweede gevel hebben (bij beelden: tot 3 gevels per pand).
