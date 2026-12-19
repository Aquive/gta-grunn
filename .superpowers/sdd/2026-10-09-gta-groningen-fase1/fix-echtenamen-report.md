# fix-echtenamen — echte namen en huisstijl op gebakken panden

Besluit gebruiker 2026-12-19: echte namen, natuurgetrouw (huiskleur, lettertype, bordvorm, logo als eenvoudige vorm).
Branch `wt/echtenamen` (fase1 incl. perf erin gemerged; alle herbakken GLB's zijn meshopt-gecomprimeerd).

## Wat er gedaan is
- **Neutralisatie teruggedraaid** (commit 36e15a2 `merken` en ffc134e Vismarkt 21-31): scripts én docs, per bestand
  3-way. Materiaal-overrides uit placements blijven weg. Herbakken: drie-gezusters, gm-kiosken, gm-oost1 (incl. Vic,
  Grote Markt 45), gm-oostwand, gm-smoke, gm-zuid, grote-markt-42, grote-markt-48-50, vismarkt-1-17, -12-24, -21-31,
  -26-32, -34-40, -42-50, -52-56. Deze staan weer zoals vóór `merken` (echte namen, oude letters; nog niet
  opgewaardeerd naar de huisstijl-bouwstenen). gm-west (Big Snack Hoek) niet aangeraakt.
- **Nieuw `scripts/bake/merk.mjs`**: `merkBord`, `merkUithang` (haaks bord, letters aan beide kanten), `merkVerticaal`,
  `letters` (past tekst in een vak), logovormen `ster`, `schijf`, `ovaal`, `batwing`, `swoosh`, `bloem`, `zwaan`;
  lettertype per familie uit `brandStyles.js` (FONT_MAP).
- **Nieuwe OFL-fonts** in `ttf.mjs`: Archivo Black, Bebas Neue, Varela Round, Abril Fatface, Alfa Slab One, Pacifico
  (+ Courier Prime). Toegevoegd aan `src/credits.js` en de README-bronnentabel.
- **brandStyles.js**: Etos (wit/navy, serif) en Blokker (oranje/wit) gecorrigeerd naar de foto's; 18 ketens
  toegevoegd (Rolex, Schaap en Citroen, Sidestep, Chasin', Steps, The Sting, New Cvltr, Pieces, The Body Shop,
  Domino's, Multivlaai, Wagamama, Basic-Fit, Scotch & Soda, Scapino, Schuurman Schoenen, WE, megaSun).

## Per pand (oud → nieuw)
| Pand | Oud | Nieuw | Spawn |
|---|---|---|---|
| herestraat-1 | — | Satehuis (neon) + Heineken-schijf met ster | `?x=-37&z=211&kerstmarkt=0` (zie doc) |
| herestraat-2 | neutrale woorden, geel vlak | megaSun (blade), 2theMax, Actief Werkt! (OSM), Touches Beauty | zie doc |
| herestraat-5 | MODE, JUWELIER, WONEN | ONLY, SCHAAP+CITROEN + verticaal ROLEX, BLOKKER (+ verticaal bord) | zie doc |
| herestraat-6 | BURGERS, JEANS | McDonald's (+ groen bord met gele M), .SCORE, blade SUPERSTAR (2010) | zie doc |
| herestraat-7 | MODE | kpn-lichtbak met bloem; stradivarius + blade S | zie doc |
| herestraat-8 | OPTIEK, SIERADEN, MODE | Foot Locker (+blade), Specsavers (ovaal), SIDESTEP (+S-logo), CHASIN' | zie doc |
| herestraat-9 | MODE, KLEDING, BEENMODE, LINGERIE | PME LEGEND, steps, NEW CVLTR, LADY STING + NETWORK OF BRANDS, CALZEDONIA, intimissimi | `?x=57&z=250&kerstmarkt=0` |
| herestraat-10 | MODE, DROGISTERIJ | WE, Etos (+swoosh, blade), ONLY & SONS, Superdry. | zie doc |
| herestraat-11 | ZEEP, OPTIEK, MODE | THE BODY SHOP., pieces, GrandOptical, free record shop.nl (2014), VILA | zie doc |
| herestraat-12 | SIERADEN, SNACKS, MODE | PANDORA, SCHOENENMAGAZIJN · FIRMA K.T. MEIER, RICHIE SNEAKERS, LA BAMBA 2.0, SWAROVSKI + zwaan, Levi's + batwing | zie doc |
| poelestraat-1 | PIZZA, GARDEROBE | Domino's Pizza + steentje, STADSGARDEROBE | zie doc |
| poelestraat-2 | VLAAI, CASINO, CAFÉ, BIER | MULTI-VLAAI, JACK'S CASINO, 'T GOLDEN FUST + Heineken, KLEIN AMSTERDAM | zie doc |
| poelestraat-3 | MOSSELEN, FOTO, WONEN, BAR | MOSSELEN + DE OPERA, FOTO SIPKES + merkenpaal, WOONN, BAR PLAYERS (OSM) | `?x=242&z=119&date=2026-09-04&kerstmarkt=0` |
| poelestraat-4 | KRANT, KAPPER, EETCAFÉ, SUSHI, BAR & RESTAURANT | DE GRONINGER STADSKRANT, mascoto, Fuji-Tei (luifel + rode neon), Heineken + Bar & Restaurant | zie doc |
| poelestraat-5 | KEBAB, PIZZA, KAPSALON | CAPPADOCIE (luifel + uithangbord), DE PIZZABAKKERS (OSM), WE LOVE HAIR (OSM) | zie doc |
| vismarkt-33-41 | DROGISTERIJ, MODE×2, WONEN, SPEELGOED, SCHOENEN, MODE | Etos + swoosh, NEW YORKER, SCAPINO + rood vlak, XENOS, intertoys op geel, SCHUURMAN SCHOENEN, VERO MODA | `?x=-152&z=247&date=2026-03-16&kerstmarkt=0` |
| oude-kijk-1 | ATELIER | Rå (naamvak) | `?x=-341&z=-78&date=2026-05-24&kerstmarkt=0` |
| oude-kijk-2 | KUNSTHANDEL, LIJSTENMAKERIJ, KOFFIE | ONGERING, LIJSTENMAKERIJ, BLACK & BLOOM | zie doc |
| oude-kijk-3 | KOFFIE THEE TAART LUNCH | koffie thee taart lunch brocante · Bij Britta | zie doc |
| oude-kijk-4 | KOFFIE · THEE | BLUE MOUNTAIN (blauw) | zie doc |

Exacte spawn-URL's staan per pand onder *Spawn-URL's* / *Standpunten* in `docs/panden/<pand>.md`.
herestraat-3/-4 en oude-kijk-5: geen zaaknamen op de bronfoto's; alleen de kopregel aangepast, niet herbakken.

## Controle
- Tests: `tests/panden*`, `placement*`, `bakeKit*`, `brandStyles*`, `sign*`, `pandenStream`: 116/116 groen.
- Twee controleshots (verify-pand standpunt 1): herestraat-9 (steps/LEGEND/NEW CVLTR kloppen met de foto) en
  poelestraat-3 (MOSSELEN, DE OPERA, FOTO SIPKES op hun plek).
- placements.json ongewijzigd (save sorteert alleen anders; teruggezet).

## Open punten / onzeker
- Namen alleen uit OSM (niet op foto gelezen): GrandOptical (h11), New Cvltr (h33), Bar Players, De Pizzabakkers,
  We Love Hair, Pandora, Richie Sneakers, La Bamba, Actief Werkt!, Stadsgarderobe.
- Fotojaar vs nu: Bij Britta (OSM nu Bij Roel), Rå (OSM nu Cosman Kitchen), Free Record Shop (2014), Superstar (2010),
  Scapino naast New Yorker op Vismarkt 35 (twee tijdvakken).
- De 15 teruggedraaide scripts gebruiken nog de oude letters; opwaarderen naar merk.mjs-huisstijl (ABN AMRO, FEBO,
  Cappuvino, wagamama, Bershka, Hooghoudt, Telfort, …) is een vervolgstap.
- Lettervorm "steps" is op de foto cursief; nu rechtop.
