# fix-zwevend
Object: geen los mesh maar een pinakel (spits met hogels) van de Martinitoren-balustrade (`panden-steen`), ~1 m van de schoudercamera op de omloop bij de trapdeur (u -7,6 / v 2,5). Globale `camera.near = 1` sneed de spits schuin af: een donker grijsbruin L-stuk "hoog in de lucht".
Gevonden met: per-kind visible=false + pixelcheck (alleen panden-steen), projectie van hoekpunten naar het scherm (21 hoekpunten op 0,5–1 m diepte).
Fix: `NEAR_GALLERY = 0.15` (src/lib/torenUitzicht.js); `nearPlane()` in src/torenUitzicht.js zet near op de omloop en herstelt hem erbuiten.
Test: tests/torenUitzicht.test.js (camera ~1 m van de pinakel, NEAR_GALLERY < 0,3).
Open: de gele/donkere "plank" uit eerdere meldingen kan elders vandaan komen; niet onderzocht.
