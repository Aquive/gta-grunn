# Poelestraat 17, 19, 21, 22 en 24 (plak 3)

Dit model is gebakken volgens `docs/panden.md`: het script `scripts/bake/poelestraat-3.mjs` maakt `public/models/poelestraat-3.glb`.
Het gaat om het oostdeel van de Poelestraat:
- zuidwand: 17, 19 en 21;
- noordwand: 22 en 24.

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): MOSSELEN en DE OPERA (17), FOTO SIPKES met de merkenpaal SIGMA/CANON/NIKON/SONY/SIPKES/PASFOTO'S (19), WOONN (21) en BAR PLAYERS (22, OSM). 24 heeft geen opschrift.

**BAG ↔ gevels.** Gecontroleerd met de footprints in `public/city.json`, de 3D BAG-hoogtes en de volgorde op de foto's. De huisnummers staan op de gevels van 17 en 19, en de buren staan op elke foto.

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `p17-voor` | 0014100010923269 | RCE 486156. Gestucte lijstgevel met schijnvoegen, drie traveeën, mezzanine, houten kroonlijst en schilddak. Neoclassicistische houten pui: vier pilasters met blauwe spiegels, etalage tussen twee blauwe paneeldeuren, bovenlichten met roeden. De gevel loopt 0,4 m door over het BAG-gat tot 19. | 6,1 m | Commons 'Groningen Poelestraat 17.JPG' (schuin van oost) |
| `p19-voor` | 0014100010930327 | Taupe geschilderde baksteen met drie assen en bordeauxrode kozijnen. Eerste verdieping met glas-in-lood bovenlichten (het rechterraam is hoger), crème kroonlijst. Pui: donkere lichtband, crème luifelrand, rolluik en terugliggende ingang. Links (oost) de deurstrook in het BAG-gat 245,2–246,1. | 6,1 m (+0,9) | Commons 'LG-Groningen- Poelestraat 19.JPG' (frontaal) |
| `p21-voor` | 0014100010956012 | Wit geschilderde baksteen, zalmroze omlijstingen, witte kroonlijst en schilddak met rode pannen. Glazen pui met witte kozijnen, zwarte puilijst en een donkere tegelpenant. | 8,0 m | rand van de foto van 19 (alleen de westelijke ~3 m) |
| `p22-voor` | 0014100010930264 | Donkerrode baksteen met witte kozijnen en een witte kroonlijst met klossen. Cafépui (2018): bordeauxrode pilasters, gele baksteen borstwering met een paarse siersteenstrook, dubbele deuren, bord en rode luifel. | 5,7 m (+0,25) | Mapillary 335882401224404 (schuin), rand van de foto van 24 |
| `p24-voor` | 0014100010920519 | Wit gepleisterd blok met drie assen en glas-in-lood bovenlichten. Doorlopende lekdorpellijst, kroonlijst en schilddak met schoorsteen. Zwarte pui met witte lijstvelden en rolluik (2013). | 7,25 m | Commons 'LG-Groningen- Poelestraat 24.JPG' (frontaal) |

**Afwijkingen van de straatref-spec.** `public/straatref/poelestraat.json` is niet aangepast.
- **Rij 28 (920519, Poelestraat 24):** de spec noemt het "geel-beige geglazuurd tegelpand". Volgens de Commons-foto uit 2013 is 24 wit gepleisterd met een schilddak. Het gele blok is het oostdeel van 948888 (zie plak 2).
- **Rij 29 (19):** klopt, het is de fotozaak.
- **Rij 30 (22):** zonder beeld in de spec. Het is de bar met de bordeauxrode pui.
- **Rij 27 (21) en rij 32 (17):** zonder beeld in de spec. 17 staat nu op een frontale foto en klopt met de RCE-omschrijving.

**Gaten in de BAG-rooilijn.** Er zijn drie gaten:
- 17–19: 0,4 m. De gevel van 17 loopt door.
- 19–21: 0,9 m. Op de foto zit hier een crème deurstrook; die hoort bij de knoop van 19.
- 22–24: 1,2 m. De pui van 24 loopt 0,65 m door, de muur 0,3 m en 22 0,25 m. Er blijft ~0,3 m over, schuin achter de gevel van 24.

## Bronnen

Alleen vorm- en kleurreferentie. De bestanden staan lokaal in `.cache/panden/poelestraat-3/ref/` en `.cache/mapillary/` (niet in git, niet in het spel).

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons 'Groningen Poelestraat 17.JPG' (CWKramer) | CC BY-SA 3.0 NL | 2010-10-16 | Z, schuin van oost, van onder | maten 17 (f = 5,8 mm, Canon A590); standpunt 1 |
| Commons 'LG-Groningen- Poelestraat 19.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | Z, frontaal van onder | maten 19, rand 21; standpunt 2 |
| Commons 'LG-Groningen- Poelestraat 24.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | N, frontaal van onder | maten 24, rand 22; standpunt 3 |
| Mapillary 335882401224404, 218163613117825 (ankeric) | CC BY-SA 4.0 | 2018-09-04 | W langs de straat | pui 22, kleuren 2018 van 17/19; standpunt 4 |
| Commons 'Poelestraat vanuit het oosten.jpg' (Hardscarf) | CC BY-SA 4.0 | 2021-12-22 | W, ver | alleen gekeken; te ver voor maten |
| RCE-monumentomschrijving 486156 (Poelestraat 17) | — | — | — | opbouw, pui, kroonlijst, schijnvoegen 17 |
| 3D BAG-schil (`buildings.bin`) | CC BY 4.0 | — | — | goot- en tophoogtes |

**Werkwijze maten.** Per foto is de camerapose opgelost uit de vier gevelhoeken: BAG-breedte op de grond en de goothoogte uit de 3D BAG. Bij 17 is de goothoogte zelf opgelost (8,55 m), met de vaste brandpuntsafstand uit de EXIF. Het restfout is 5–25 px. Daarna is elk kenmerk (ramen, puilijst, kroonlijst) teruggeprojecteerd op het gevelvlak. Het hulpscript is `solve.mjs` in de scratchpad (`poelestraat-3/`), niet in de repo.

## Standpunten

```standpunten
1 foto:panden/poelestraat-3/ref/c-p17-43.jpg campos=242.73,1.90,115.73 look=236.60,3.68,123.44 fov=52.7
2 foto:panden/poelestraat-3/ref/c-p19-43.jpg campos=236.07,1.80,114.73 look=241.35,4.91,122.63 fov=63.4
3 foto:panden/poelestraat-3/ref/c-p24-43.jpg campos=255.25,1.98,121.50 look=251.71,4.31,115.25 fov=58
4 mapillary:335882401224404 dx=-17 dz=2
```

Draai de vergelijking met `--extra "&kerstmarkt=0&date=2026-09-04"` (zomer).
- Standpunt 3: de opgeloste camera stond in pand 23. Daarom is hij langs de kijkrichting naar z = 121,5 geschoven en heeft hij een ruimere fov.
- Standpunt 4: de Mapillary-reeks van 2018-09-04 ligt ~17 m te ver naar het oosten (`dx=-17 dz=2`, zie plak 2).

**Gezien:**
- **17:** de hele gevel (2010): pui, vensters, mezzanine en kroonlijst. In 2018 is de etalage beschilderd (niet nagebouwd).
- **19:** de hele gevel (2013), de pui ook in 2018.
- **24:** de hele gevel en de pui (2013), het schilddak met schoorsteen.
- **22:** de pui van dichtbij en schuin (2018), de westhelft het best; de bovenkant alleen als smalle rand.
- **21:** alleen de westelijke ~3 m (raam, omlijsting, kroonlijst, pui met witte kozijnen).

**Geschat:**
- **22:** het aantal assen (twee), de verdiepingshoogtes en het oostdeel van de pui (raam naast de deuren).
- **21:** de assen (drie), het oostdeel van de pui (donkere kozijnen) en de nokhoogte.
- **Algemeen:** de daken achter de gevels, de pui van 24 in 2018 (de foto is van 2013) en de kleuren van het glas-in-lood.

**Kosten:** 9 075 driehoeken over 5 knopen, 648 kB, +0 draw calls (dezelfde materiaalgroepen).

**Rondes** (bewaard in `.cache/panden/poelestraat-3/ronde1`–`ronde3`):
1. Eerste bouw op de opgeloste maten. 17 kreeg een rode generatorstrook in het BAG-gat naar 19. Het baksteenvlak van de pui van 22 was te breed (deuren te ver oost).
2. De gevel van 17 loopt 0,4 m door. De pui van 22 is opnieuw ingedeeld (baksteen 1,5 m, deuren erachter, oostraam geschat). Het rolluik van 19 is donkerder, de ingang heeft een dichte achterdeur en standpunt 3 een ruimere fov.
3. Het rolluik van 24 is zwarter, de baksteen van 22 donkerder en het BAR-bord kleiner. Wat nog verschilt, zit vooral buiten de panden (vlaggen, uithangborden, fietsen) en in de etalage-shader.

**Spawn-URL's:**
- 17/19/21: `?x=242&z=119&date=2026-09-04&kerstmarkt=0`
- 22/24: `?x=247&z=118&date=2026-09-04&kerstmarkt=0`
- Vaste camera op 24: `?campos=255.25,1.98,121.50&look=251.71,4.31,115.25&fov=58&date=2026-09-04&kerstmarkt=0`

**Echte namen ronde 2 (2026-12-19):** naamcontrole (foto vs OSM), gezien/geschat per naam: tabel *Echte namen, ronde 2* in `docs/panden.md`.
