# Vismarkt 21, 27, 29 en 31

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/vismarkt-21-31.mjs` → `public/models/vismarkt-21-31.glb`
(werknaam van de agent: `vm-21-31`). Westelijk deel van de noordwand van de Vismarkt, tussen 0014100010927607
(generator) en Vismarkt 33 (generator).

**Geen echte merknamen of logo's in het spel** (projectregel). Hieronder staat feitelijk wat er op de foto's te zien is;
in het model zijn alle opschriften neutraal gemaakt: 21 SCHOENEN, 27 MODE (verticaal en op de pui) en SPORT (oranje
bord), 29 KLEDING, 31 RESTAURANT. Merkkleuren staan er alleen als vlak (oranje bord, rode strook); logo's zijn effen
borden of weggelaten.

**BAG ↔ gevels** (vastgesteld met OSM-winkelnodes in city.json: Nelson Schoenen in 25049, Bershka in 18329, Blue Tomato
(2024; 2020 ONLY) in 27633, Guts & Gusto in 30248, en met de volgorde op de frontale foto):

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `vm21-voor` | 0014100010925049 | glazen vliesgevel, vijf vakken tussen ronde stalen stijlen die boven de dakrand uitsteken, grijze penant links, donkere dakrand; glazen pui met donkere band (foto: NELSON; spel: SCHOENEN) | 14,9 m | Mapillary 5842629755762062, 377221766967950, 836597546934300 |
| `vm27-voor` | 0014100010918329 | wit plaatblok zonder ramen, hoge glazen strook links (oranje boog), grijs paneel met verticale letters (foto: Bershka; spel: MODE); pui met sportschoolingang (foto: Basic-Fit, oranje bord, rood INGANG; spel: oranje bord SPORT, rode strook) en etalage met witte band (foto: Bershka; spel: MODE) | 15,1 m | 5842629755762062, 835222964014938, 1178896545881914 |
| `vm29-voor` | 0014100010927633 | donkerrode baksteen, twee witte erkers met drie ramen, loggia met vier rondboogvensters achter een witte borstwering; donkere pui (foto 2020: ONLY, 2024: Blue Tomato; spel: KLEDING) | 6,6 m | 5842629755762062, 167943718587571, 835222964014938 |
| `vm31-voor` | 0014100010930248 | wit pleister, drie assen hoge vensters met segmentboog (twee lagen), zolderband met vijf kleine vensters met witte regels, kroonlijst; pui met witte band en letters (foto: GUTS & GUSTO met zwarte logoborden; spel: RESTAURANT met effen zwarte borden) | 6,5 m | 5842629755762062, 835222964014938, 1240611527156255 |

**Afwijkingen van de straatref-spec** (spec niet aangepast):
- Rij 11 (Vismarkt 21) noemt een "getrapte topgevel uit 1962": op de foto is dat de **spiegeling** van een trapgevel
  aan de overkant (Vismarkt 32) in de glasgevel. Het pand is een vlakke glazen vliesgevel.
- Rij 12 (Vismarkt 27, "wit modern pand, beeldkoppeling onzeker"): klopt; de koppeling is nu zeker (OSM-winkelnode).
- Rij 16 (Vismarkt 29, "geen bruikbaar beeld, era-standaard 1915") en rij 19 (Vismarkt 31, "geen beeld"): beide wel
  gezien op Mapillary 2018/2020/2024 (zie bronnen); 29 is donkerrode baksteen met erkers, 31 wit gepleisterd.
- De BAG-hoogtes van 21 (8,3 m) en 31 (8,6 m) zijn te laag: op de foto is 21 ±13,4 m en 31 ±16 m (even hoog als 29).
  Het model staat daar boven de BAG-schil; van voren is dat niet te zien, schuin van opzij wel (dunne plaat).

**Gevellijn Vismarkt 21:** de BAG-voorgevel loopt schuin terug (van 0 m bij Vero Moda tot 1,9 m achter de rooilijn bij
-96,3/203,3) en springt dan 2,3 m naar voren. Op de foto's ligt het glas in één vlak met Vero Moda en het Bershka-blok,
dus de gevel staat op de rechte lijn van hoek tot hoek (`gevel(…, [-100.0, 207.3], [-86.7, 200.5])`, 14,9 m). Achter
het glas ligt tot 1,9 m ruimte binnen de rooilijn; de botsing volgt nog de BAG-footprint (je kunt een stukje achter het
glas lopen). Een eigen `botsing` is niet gezet.

## Bronnen

Alleen als vorm- en kleurreferentie; lokaal in `.cache/mapillary/img/` (niet in git, niet in het spel).

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Mapillary 5842629755762062 | CC BY-SA 4.0 | 2020-05-23 | N, over de markt, bijna frontaal | volgorde, breedtes, alle hoogtes; standpunt 1 |
| Mapillary 377221766967950 | CC BY-SA 4.0 | 2020-05-23 | NW | vliesgevel 21, pui Nelson |
| Mapillary 835222964014938 | CC BY-SA 4.0 | 2020-06-22 | O langs de wand | puien 31/29/27, erkers 29, vensters 31; standpunt 2 |
| Mapillary 1178896545881914 | CC BY-SA 4.0 | 2020-04-25 | W langs de wand | pui en letters Bershka; standpunt 3 |
| Mapillary 167943718587571 | CC BY-SA 4.0 | 2018-09-04 | W, schuin | erkers en loggia 29 |
| Mapillary 1240611527156255 | CC BY-SA 4.0 | 2024-07-07 | O langs de wand | vensters en pui 31 (2024: Blue Tomato in 29) |
| Mapillary 836597546934300, 472238190677113 | CC BY-SA 4.0 | 2020-03-20 | W langs de wand | stalen stijlen van 21 (steken boven de dakrand uit) |
| OSM-winkelnodes (city.json) | ODbL | — | — | gevel ↔ BAG |

De pose van 5842629755762062 uit OpenSfM ligt ±16 m te noordoostelijk: de camera is opnieuw bepaald uit de richtingen naar
vijf gevelhoeken (rms 0,3°) en de horizon (pitch +10°). Hoogtes zijn daarna per gevel afgelezen als pixelverschil × diepte/f
(±0,028 m/px) vanaf de voet van de pui.

## Standpunten

```standpunten
1 mapillary:5842629755762062 dx=-6.5 dz=17.5 pitch=10
2 mapillary:835222964014938 dx=10.4 dz=-1.6
3 mapillary:1178896545881914 dx=2.6 dz=4.8
```

Draaien met `--extra "&kerstmarkt=0"` (verify-pand zet zelf 2026-03-16, een maandag zonder markt).

**Gezien:**
- volgorde en breedtes van de vier gevels; 21 als vlakke vliesgevel met vijf vakken, stalen stijlen, dakrand, pui-band;
- 27: wit blok zonder ramen, glazen strook links met oranje boog, verticale letters (Bershka), sportschoolingang
  (Basic-Fit) en modewinkelpui (Bershka); in het spel neutraal gemaakt (MODE, SPORT);
- 29: donkerrode baksteen, twee erkers met drie ramen, vier rondboogvensters met witte borstwering, donkere pui met
  witte letters (ONLY; in het spel KLEDING);
- 31: wit pleister, drie assen, twee vensterlagen, zolderband met kleine vensters, pui met witte band en letters
  (Guts & Gusto met logoborden; in het spel RESTAURANT met effen borden);
- 21: pui-band met letters (NELSON; in het spel SCHOENEN);
- hoogtes (foto 1): 21 dakrand 12,7–13,4 m, pui 3,2 m + band tot 4,1 m; 27 top 16,8 m, pui 5,6 m; 29 pui 5,5 m,
  erkers 6,5–8,9 en 9,8–12,0 m, boogvensters tot 14,7 m, rand 15,8 m; 31 top ±16 m, zolderband 13,2–14,6 m.

**Geschat:**
- diepte van de erkers (0,55 m) en van de stalen stijlen (0,3 m vóór het glas);
- de onderkant van 31 (vensterhoogtes op de schuine foto's, met 29 als maat) en de pui-indeling van 21 (alleen de band met letters);
- de naden tussen de platen van 27 (elke 1,25 m) en de vorm van de oranje boog;
- het motief in de zolderband van 31 (art-deco-achtige horizontale regels, op 40 m afstand gezien);
- de glaskleur van 21 (de foto's tonen spiegeling, het spel tekent kamers).

**Kosten:** 6 467 driehoeken (4 knopen, ~1,6k per gevel), 532 kB, +0 draw calls (zelfde materialen). De letters zijn het
zwaarst (neon 2,4k: SCHOENEN, 2× MODE, SPORT, KLEDING, RESTAURANT), met 1 krommesegment.

**Rondes:** 3, bewaard in `ronde0` (nulmeting, generator) en `ronde1`–`ronde3` in `.cache/panden/vismarkt-21-31/`:
1. eerste bouw; standpunten 2 en 3 stonden verkeerd (SfM-poses; 3 was eerst 377221766967950 met een sterke helling);
2. standpunten bijgesteld, glas van 21 lichter en met minder regels, baksteen van 29 donkerder;
3. vensters van 31 breder, letters van 31 en 29 groter, erkers van 29 dieper.

Na ronde 3 zijn de echte merknamen vervangen door generieke opschriften (geen nieuwe vergelijkingsronde).

Wat nog verschilt, zit vooral buiten het pand: bomen (in het spel een andere soort op een andere plek), marktwagens en
auto's, en de generatorburen (19 en 33). Standpunt 3 staat in het spel nog net achter een boomstam.

Spawn: `?x=-104&z=226&date=2026-03-16&kerstmarkt=0` (op de markt voor 27/29), vaste camera
`?campos=-80.3,2.1,246.3&look=-84.7,2.1,237.3&fov=57&date=2026-03-16&kerstmarkt=0`.
