# fix-gm1-mkt2 — Grote Markt plak 1 + Marktstraat plak 2 (overgenomen na vastgelopen Sonnet-agent)

## Oorzaak "verify-pand toont het generatorpand"
Niet vite/index/streaming: `panden-index` (vite-middleware) bevatte `grote-markt-1.glb` gewoon. De gevel in
`scripts/bake/grote-markt-1.mjs` lag op footprintzijde 155,4,127,7 → 162,3,124,7 (7,5 m) van Oosterstraat 1. Volgens de BAG
(`bagPand`) is dat precies de gedeelde zijde met Grote Markt 34a (BAG 0014100010916217, Snackbar 't Hoek, al gebakken in
`gm-west`, delen gm34a-a/b/c op 3-5 m van het oude anker). Het model stond dus binnenin/achter 't Hoek, en het standpunt
(vanaf de Grote Markt) keek naar 't Hoek. Oosterstraat 1 heeft alleen een gevel aan de Oosterstraat: zijde
164,7,130,4 → 162,3,124,7 (6,2 m), in lijn met Oosterstraat 3 (oosterstraat-7.mjs, g3). Valkuil: bij hoekpanden nagaan of de
gekozen zijde niet met een buurpand gedeeld wordt (fp-zijden vergelijken).

## Gebakken
| Knoop | BAG | Kleur | Spawn |
|---|---|---|---|
| `o1-voor` (grote-markt-1.glb) | 0014100010909218 Oosterstraat 1 (Dönerix) | #c2b4b2, Commons 'Oosterstraat 1-1f.jpg', vak 1040,790,600,70 (1920 px), `--zon` (lage zon, zelfde vlak als Oosterstraat 3 dat ook --zon gemeten is); geen wb/wit-vak (donkere kozijnen) | http://localhost:5173/?campos=174.65,6.5,126.4&look=164.9,6.5,130.55&fov=75&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog |

- Maten: eerst op 7,5 m (99,5 px/m) opgemeten, nu herschaald met F = 6,2/7,5 (kroonlijst ~11,6 m, net boven Oosterstraat 3 = 10,3 m, klopt met foto).
- verify-pand (1 shot): vorm, ramen, lisenen, dakkapel en pui vallen in de overlay op de foto. Foto 1:1 eerst naar 4:3 met grijze banden.
- 1541 driehoeken, 28 kB; glb-coplanar 0,0 m².
- Commit: `feat: gebakken: Oosterstraat 1 (Dönerix, Grote Markt plak 1)`.

## Niet gedaan (open)
- Oude Boteringestraat 1 (0014100010946111, groot blok 29,7×14,8 m), Martinikerkhof 2 (0014100010931999), Grote Markt 41
  (0014100010944510), Herestraat 4/2 (0014100010955937, 0014100010934647): niet gebakken. Foto's matig (Mapillary 27-29 m,
  Commons Repko/Starbucks scheef/donker); bewust "minder goed dan alles half". Voorwerk staat in de scratchpad gm1-mkt2/.
- Marktstraat 9/13 (0014100010944912, 0014100010916607): alleen schuine Mapillary-foto's met geparkeerde auto's
  (m9.jpg/m13.jpg); niet gebakken.
- Kleur o1: in het spel oogt #c2b4b2 iets koeler/lila dan de foto; volgens de regel niet op het oog bijgesteld.
