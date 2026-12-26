# Pelsterstraat, plak 3: nr. 23, 25, 27, 29a (westwand) en 20 + BAG 953356 (oostwand)

Script `scripts/bake/pelsterstraat-3.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/pelsterstraat-3.glb`: zes gevelknopen
(`ps23-voor`, `ps25-voor`, `ps27-voor`, `ps29a-voor`, `ps20-voor`, `ps-laag-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Westwand (oneven; gevels kijken naar het oosten; links = zuid): 29a → 27 → 25 → 23 (van zuid naar noord, richting Vismarkt). Oostwand (even; gevels kijken naar het westen; links = noord): 20, daarnaast het lage bijgebouw 953356.

**Voor geen enkel pand van deze plak is een bruikbare foto.** Mapillary heeft hier geen beeld (0); de 9 Commons-treffers uit de plakkenlijst zijn gecontroleerd en blijken andere panden of andere straten:
'Groningen, Vismarkt 46' (rijksmonument 18723, voorgevel aan de Vismarkt, geen Pelsterstraat-gevel), 'Der Aa-kerk', 'De Slegte' (achteringang bij Herestraat 69), gevelborden en losse winkelfoto's (positie = middelpunt, niet de camera), 'Pelsterstraat 12' (hoort bij Munnekeholm-plak mh2-pel2) en de RCE-opnamen uit 1969/1980 (zwart-wit, zuidelijk deel bij de Kleine Pelsterstraat). Dus **alles geschat**.

## BAG ↔ gevels (alles geschat uit BAG + OSM)
| Knoop | BAG | Breedte | BAG-h | Bouwjaar | Wat |
|---|---|---|---|---|---|
| `ps23-voor` | 0014100010906586 (23, 23b-e) | 5,50 m | 14,67 m | 1913 | hoog smal woonhuis van vier lagen, twee assen, deur links; baksteen |
| `ps25-voor` | 0014100010951600 (25a-c) | 5,68 m | 10,84 m | 1910 | café (OSM: 'Cafe de Walrus', Pelsterstraat 25); caféraam + deur, twee lagen erboven |
| `ps27-voor` | 0014100010932092 (27, 27a-g) | 5,65 m | 10,66 m | 1930 | winkel (OSM: 'Antiquariaat Berger & De Vries'); jaren-dertig baksteen met bandvensters |
| `ps29a-voor` | 0014100010913525 (27-2, 29a-c) | 5,86 m | 8,27 m | 1887 | negentiende-eeuws gepleisterd pand, winkelpui |
| `ps20-voor` | 0014100010909230 (20, 20a) | 6,22 m | 9,65 m | 1915 | winkel (OSM: 'Swing Master', muziek); baksteen |
| `ps-laag-voor` | 0014100010953356 (geen adres) | 6,62 m | 5,38 m | 1915 | laag bijgebouw naast nr 20: gepleisterd, garagepoort |

Opschriften: de drie namen komen uit OSM (okt. 2026); huisstijl (kleur, letter, bordvorm) is onbekend → donker bord met lichte letters, **geschat**. Daken: BAG-dakkleur (`roofColor`).

## Gemeten kleuren
Geen foto → geen metingen. Alle muurkleuren **geschat** (gangbare Groninger baksteen of pleister): 23 `#86584a`, 25 `#8c5f4d`, 27 `#7d4e3d`, 29a pleister `#cfc6b2`, 20 `#8a5645`, laag pleister `#a39d8f`. Kozijnen wit `#e6e2d6`.

## Gezien vs geschat
**Gezien:** niets aan de gevels. **Uit BAG:** breedte, gevellijn, bouwjaar, hoogte, dakkleur. **Geschat:** assen, verdiepingshoogtes (3 m), kozijnen, pui, deuren, kroonlijsten, kleuren, bordnamen en -stijl.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (alleen gecontroleerd): File:Groningen, Vismarkt 46 RM-18723-WLM.jpg, File:Groningen, Der Aa-kerk (2) RM-18423-WLM.jpg, File:De Slegte, Groningen.jpg, RCE 20092323/20092324/20093643. OSM voor de namen.

## Standpunten
```standpunten
```

Controle in het spel (zonder foto): zie het spawn-URL-voorbeeld in het rapport.
