# fix-winkel-festival
## Winkelinterieurs (commit "fix: winkelinterieur…")
- Kleding (`src/lib/facadeShader.js` fsShop k<1.5): stukken van 0,42 m i.p.v. 9 cm-strepen, 8% tintvariatie per hanger (7 cm), smalle naad. Geen mipmaps nodig.
- `CLOSED_GLOW_ETALAGE` (`src/facadegen.js`) 0,3 → 0,2.
- `.superpowers/land.sh` draait `build-winkelbinnen.mjs` na build-city (bij wijzigingen in scripts/, src/lib/, data/) en meldt een gewijzigd `public/winkelbinnen.json`.
- Test: shopInterior/shopHours groen; geen shaderfouten op `?fresh=1&time=21:00&x=0&z=0`.
## Festival-budget: geen codewijziging nodig
Het budget is al prioriteitsgebaseerd (festival/park priority -1, laatst bediend) en het publiek verbergt zich >420 m van het festival. Meting (`?debug=1&fresh=1&time=21:00`, `__gtaPeople`):
| plek | festival | getekend lod0+lod1 | festivalfiguren zichtbaar |
|---|---|---|---|
| `x=-738&z=-482` (festival) | aan | 23+132 = 155 | 286+57 |
| zelfde, `&festival=0` | uit | 7+42 = 49 | 57 (park) |
| `x=0&z=0` (binnenstad) | aan | 0+19 | 0 |
Stadsvoetgangers (priority 0) zijn identiek met/zonder festival (49); budget (400/480) wordt nergens gehaald, dus het backlogpunt was achterhaald. Onder de grens: pas bij >~480 figuren binnen 230 m zouden festivalmensen als eerste wegvallen.
