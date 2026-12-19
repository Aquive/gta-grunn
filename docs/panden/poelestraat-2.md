# Poelestraat 9, 11, 13, 15, 16/18 en 20 (plak 2)

Dit model is gebakken volgens `docs/panden.md`: het script `scripts/bake/poelestraat-2.mjs` maakt `public/models/poelestraat-2.glb`.
Het gaat om het middendeel van de Poelestraat:
- zuidwand: 9, 9-1/11, 13 en 15;
- noordwand: het blok BAG 'Poelestraat 18, 22a' (twee gevels: wit pleister west en gele baksteen oost) en 20.

**Geen echte merknamen of logo's** (projectregel). Op de foto's staan een vlaaienketen (9), een tapasbar (11, 2010), een casino (13), een café (15), een pastaketen (18) en een bruin café (20). In het model: VLAAI (9), CASINO (13), CAFÉ (15) en BIER (20); 11 en 16/18 zonder opschrift.

**BAG ↔ gevels.** Gecontroleerd met de footprints in `public/city.json`, de 3D BAG-hoogtes en de volgorde op de foto's (Mapillary-reeks van oost naar west, Commons-foto's van 9, 11 en 17).

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `p9-voor` | 0014100010906615 | Crème blokpleister, drie assen (zesruits / vierruits), witte kroonlijst; pui met betegelde doorgang links en etalage onder een wit bord met rode rand (spel: VLAAI). | 5,8 m | Commons 'LG-Groningen- Poelestraat 9.JPG' (frontaal) |
| `p11-voor` | 0014100010941760 | 1890, eclectisch (RCE 486150): roodbruine baksteen, drie T-vensters onder segmentbogen met sluitstenen, pilasters van kunstzandsteen, sierarchitraaf, mezzanine met zuiltjes en muurankers, kroonlijst op consoles. Oost (links) de metalen deurstrook 9-1 van 1,1 m. Pui 2018: donkerbruin met crème omlijsting. | 6,1 m | Commons 'Groningen Poelestraat 11.JPG' (licht schuin) |
| `p13-voor` | 0014100010941761 | Rode baksteen, drie assen hoge witte schuiframen op twee verdiepingen, witte kroonlijst, witte kraagbak; zwarte pui met terugliggende ingang, zwarte luifel en rood bordje (spel: CASINO). | 7,4 m | rand van de foto van 11, Mapillary (schuin) |
| `p15-voor` | 0014100010923268 | Rode baksteen, tuitgevel, witte erker, venster in de top; donkere cafépui met gouden letters (spel: CAFÉ), vaatjes en wijnrode strook. | 6,6 m | rand van 'Groningen Poelestraat 17.JPG', Mapillary |
| `p18-west` | 0014100010948888 (212,8–222,1) | Wit gepleisterd blok van vier lagen, vier assen; begane grond beige natuursteenplaten met twee grote ramen (taupe kozijnen) en ingang. Plus de helft van de inham (gele baksteen, 0,8 m terug). | 9,3 m | Mapillary 1126819687782619, 1433145853693173 |
| `p18-oost` | 0014100010948888 (223,8–233,2) | Geel geglazuurde baksteen: vijf traveeën, penanten met diep liggende raamstroken over twee lagen, verspringende banden boven grote ramen, grijze borstweringsvelden. Plus de andere helft van de inham met de glazen ingangsdeur. | 9,4 m | Mapillary 479832816672189, 218163613117825 |
| `p20-voor` | 0014100010948883 | Roodbruine baksteen met witte kozijnen, witte kroonlijst; witte pui met pilasters, tegelveldjes (groen/bruin) in de bovenlichten, blauwe luifelstrook (spel: BIER), grijze plint met kelderrooster. | 6,7 m | Mapillary 218163613117825, 335882401224404 |

**Afwijkingen van de straatref-spec.** `public/straatref/poelestraat.json` is niet aangepast.
- **Rij 35 (0014100010948888, 'Poelestraat 18, 22a')** is één BAG-pand van 20 m met twee gevels: het witte pleisterblok (west, ~15 m hoog) en het gele baksteenblok (oost). De spec noemt alleen "crème-beige met donker omlijste ramen". Spec rij 28 (920519, 'geel-beige geglazuurd tegelpand') koppelt het gele blok waarschijnlijk aan het verkeerde pand.
- **Rij 36 (9-1, 11)**: de BAG-gevel omvat de metalen deurstrook (9-1) aan de oostkant.
- **Rij 33 (15)**: het café met de gouden letters is 15 (spec klopt); de gevel is een tuitgevel met erker.
- **Rij 34 (13)**: niet crème-geel maar rode baksteen met witte ramen (de "crème-gele gevel" is 9).

## Bronnen

Alleen vorm- en kleurreferentie; lokaal in `.cache/panden/poelestraat-2/ref/`, `.cache/panden/poelestraat-1/ref/` en `.cache/mapillary/` (niet in git, niet in het spel).

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons 'LG-Groningen- Poelestraat 9.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | Z, frontaal van onder | maten 9; standpunt 1 |
| Commons 'Groningen Poelestraat 11.JPG' (CWKramer) | CC BY-SA 3.0 NL | 2010-10-15 | Z, licht schuin van onder | maten 11, rand 13; standpunt 2 |
| Commons 'Groningen Poelestraat 17.JPG' (CWKramer) | CC BY-SA 3.0 NL | 2010-10-16 | Z, schuin | 15 (tuitgevel, erker) |
| Mapillary 218163613117825, 479832816672189, 1433145853693173, 1126819687782619, 335882401224404, 301328374832521 (ankeric) | CC BY-SA 4.0 | 2018-09-04 | W langs de straat | kleuren 2018, pui 11/13/15, 16/18, 20; standpunten 3–5 |
| RCE-monumentomschrijving 486150 (Poelestraat 11) | — | — | — | ornamentiek 11 |
| 3D BAG-schil (`buildings.bin`) | CC BY 4.0 | — | — | goot- en tophoogtes |

Hoe de standpunten zijn bepaald:
- **1–2:** camera op 1,6 m aan de overkant (6,5 m van de gevel), schuin omhoog zoals de foto; de foto's zijn naar 4:3 opgevuld (`c-p9-43.jpg`, `c-p11-43.jpg`). Op 12 m afstand stond de camera in de overkant.
- **3–5:** SfM-poses van deze Mapillary-reeks liggen ~17 m te ver naar het oosten en ~2 m te noordelijk: `dx=-17 dz=2` (afgeleid uit welke gevel direct naast de camera staat).

## Standpunten

```standpunten
1 foto:panden/poelestraat-2/ref/c-p9-43.jpg campos=209.90,1.6,117.68 look=209.34,6.2,124.15 fov=80
2 foto:panden/poelestraat-2/ref/c-p11-43.jpg campos=214.69,1.6,118.05 look=213.95,7.0,124.50 fov=88
3 mapillary:218163613117825 dx=-17 dz=2
4 mapillary:479832816672189 dx=-17 dz=2
5 mapillary:1433145853693173 dx=-17 dz=2
```

Draai de vergelijking met `--extra "&kerstmarkt=0&date=2026-09-04"` (zomer, zoals op de foto's).

**Gezien:**
- **9:** assen, vensterhoogtes, blokpleister, kroonlijst, pui met doorgang (2013).
- **11:** opbouw, T-vensters, pilasters, mezzanine, kroonlijst (2010), pui 2018.
- **13, 15, 20:** materiaal, kleur, kozijnen, pui (schuin, 2018); 15 ook tuitgevel en erker (2010).
- **16/18:** materialen, pui en indeling, alleen schuin van dichtbij.

**Geschat:**
- alle hoogtes behalve de 3D BAG-goot/top; vooral 13, 15 en 16/18;
- het aantal assen van 13 (drie), 16 (vier) en de traveeën van 18 (vijf);
- de inham 222,0–223,8 (gele baksteen met deur), de daken achter de gevels.

**Kosten:** 12 589 driehoeken over 7 knopen, 843 kB, +0 draw calls (dezelfde materiaalgroepen).

**Rondes** (bewaard in `.cache/panden/poelestraat-2/ronde0`–`ronde3`):
0. Eerste bouw met verkeerde standpunten (camera in de overkant, Mapillary-poses ~17 m verschoven); oostgevel 18 stond 0,82 m naar voren door de inham in de BAG-lijn → gevel vanaf 223,8, inham verdeeld over beide knopen.
1. Standpunten gecorrigeerd (6,5 m, `dx=-17 dz=2`).
2. Tegelvelden van 20 alleen in de bovenlichten en gedempt, pui 15 donkerder, geel van 18 bleker.
3. Raamstroken van 18 smaller (penanten breder), kleur bijgesteld.

**Spawn-URL's:**
- 9/11/13: `?x=214&z=119`
- 15/20 en het gele blok: `?x=232&z=120`
- vaste camera, hele wand naar het westen: `?campos=237.1,2.0,119.5&look=227.3,0.5,118.1&fov=83&date=2026-09-04&kerstmarkt=0`
