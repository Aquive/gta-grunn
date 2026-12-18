# Festival "Zomer in 't Plantsoen" (Noorderplantsoen)

Eigen, fictief zomerfestival rond de grote vijver van het Noorderplantsoen. Het doet denken aan **Noorderzon**
(het echte festival voor theater, muziek en eten, eind augustus, ~10 dagen, in het Noorderplantsoen rond de vijver),
maar zonder logo, huisstijl of echte namen: alle kraam- en trucknamen zijn verzonnen (`STALLS` in
`src/lib/festival.js`). De naam Noorderzon staat alleen hier in de docs, als referentie.

- **Altijd aanwezig** (wens gebruiker). `?festival=0` zet het uit (A/B); `?plantsoen=0` zet het hele park terug.
- Plan (puur): `src/lib/festival.js` `planFestival` / `festivalInputs`; voorbereiding in `main.js` via
  `lib/plantsoenDecor.js` `preparePark` (vóór de bomen en het grondmasker, want gegenereerde bomen onder een tent
  wijken). Tekenen: `src/festival.js` `buildParkObjects`; publiek: `src/plantsoenLife.js`.
- Tests: `tests/festival.test.js`.

## Indeling (alles op de echte data geplaatst)

| Onderdeel | Hoe geplaatst | Gezien / geschat |
|---|---|---|
| Kramen en foodtrucks (18) | op de grasring rond de vijver (6–24 m van de rand, luik naar het water), de rest op de gazons dichtbij met het luik naar het pad | geschat: opstelling rond de vijver zoals bij Noorderzon (algemeen bekend); vormen, kleuren en namen verzonnen |
| Spiegeltent | grootste vrije gazon binnen 150 m van de vijver, ≥ 4 m tot de stam van een vaste boom, helling ≤ 8 % | geschat (houten wand met spiegelruitjes, rood-crème gestreept dak) |
| Theatertent, circustent, podium | idem, op volgorde van grootte | geschat |
| Kassa/info + 2 toegangsbogen | kassa: dichtstbijzijnde vrije plek; bogen over het pad bij kassa en spiegeltent | geschat |
| Lange tafels (8 groepen) | gazons rond de vijver, ≥ 0,4 m van het pad | geschat |
| Lichtsnoeren, lampions, vlaggetjes | tussen bomen 7–18 m uit elkaar, ≤ 2 per boom, niet over het water, niet kruisend | geschat |
| Houten loopbrug | over de smalste plek van de vijver (taille, ~15 m) | geschat; de echte vijver heeft geen vaste brug |
| Prullenbakken | naast elke tweede kraam en bij elke tafelgroep | geschat |
| Publiek | rijen bij de kramen, staan/drinken bij tafels en tenten, waaier voor het podium, slenteraars over het ringpad | 's avonds druk (`festivalCrowd`), overdag half, 's nachts leeg |

Omrijdbaar (`poly.breakable`, valt om): kramen, bars, tafels, prullenbakken. Vast: foodtrucks (auto's),
spiegeltent, tenten, podium, kassa. Bogen en snoeren hebben geen botsvlak.

## Licht

Lampjes, lampions, het luik van de trucks, de spiegelruitjes en de podiumspots gloeien 's avonds
(`aGlow` × vertexkleur, `day.registerEmissive`). Op de grond liggen additieve lichtvlekken
(`plantsoen-lichtvlekken`, alleen 's avonds zichtbaar). Er zijn geen echte puntlichten (budget).

## Spawn

- Overzicht overdag: `?campos=-700,14,-470&look=-748,1,-510&fov=60`
- Avond: dezelfde URL met `&time=21:30`
- Spiegeltent: `?campos=-735,3,-540&look=-753,3,-556&fov=60`
- Vijver met kramen en loopbrug: `?campos=-720,4,-470&look=-738,1,-500&fov=60`
- Zonder festival (A/B): `&festival=0`
