# Vismarkt 33, 35, 37, 39, 41 en 18, 19

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/vismarkt-33-41.mjs` → `public/models/vismarkt-33-41.glb`
(werknaam van de agent: `vm-33-41`). Westelijk deel van de noordwand van de Vismarkt, van Vismarkt 31 tot de hoek
Stoeldraaierstraat, plus twee panden zonder adres in de straatref-spec: Vismarkt 19 (noordwand, tussen 15–17 en 21) en
Vismarkt 18 (zuidwand, tussen 16 en de Pelsterstraat).

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): 33 Etos (navy met swoosh), 35 NEW YORKER en SCAPINO (goud met rood vlak, foto 2012), 37 XENOS (gele letters), 39
intertoys (rood op geel bord), 41 SCHUURMAN SCHOENEN, 19 VERO MODA.

**BAG ↔ gevels** (OSM-winkelnodes in city.json: Etos in 11010, New Yorker in 34630, Xenos/Intertoys XL op de grens
30247/46114, Skechers in 13481; en de volgorde op de foto's):

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `vm33-voor` | 0014100010911010 | donkere baksteen tussen natuurstenen pilasters, brede penanten; middenvak met twee rijen van vijf vensters tussen stenen zuiltjes, boven rondbogen, tegels, medaillons en een kanteelachtige bekroning (1916); grote witte reclamebak boven de pui (foto: Etos; spel: DROGISTERIJ) | 9,0 m | Commons 'Vismarkt 33.jpg' (frontaal) |
| `vm35-voor` | 0014100010934630 | twee lijstgevels van drie assen; west 2020 rood geschilderd met witte kroonlijst (2012 crème met gele hoekblokken), oost crème met okergele hoekblokken en fries met consoles; pannen daken; doorlopende winkelpui (foto 2012: Scapino; 2020: New Yorker; spel: MODE) | 14,9 m | Commons '20120220 Vismarkt 35' (frontaal); kleur west Mapillary 2020 |
| `vm37-voor` | 0014100010930247 | wit plaatblok (1971): pui met granieten kolommen onder een witte reclameband, twee verdiepingen met zonwering-lamellen, daarboven ramen, raamstroken en een loggia (foto: Xenos; spel: WONEN in geel) | 11,3 m | Mapillary 1585125888339117, 378858293479166, 887624471794520 |
| `vm39-voor` | 0014100010946114 | zelfde plaatblok; bovenin twee loggia's en een terugliggende dakopbouw (terras) (foto: Intertoys; spel: SPEELGOED op geel bord) | 11,5 m | idem |
| `vm41-voor` | 0014100010913481 | gele baksteen (1951), witte pui met vijf etalages en kleine borden, drie raamstroken van negen ramen met betonnen lateibanden, tandlijst, zolder met kleine ramen, gootlijst op consoles, pannen mansarde met twee dakkapellen met segmentboog (foto: Schuurman Schoenen; spel: SCHOENEN) | 16,1 m | Commons '20120220 Vismarkt 41 Stoeldraaierstraat 1' (frontaal) |
| `vm41-zij` | 0014100010913481 | zijgevel Stoeldraaierstraat: dezelfde raamstroken en pui (vier etalages) | 14,9 m | geschat (Mapillary 1575839109288587, 903238043564441, schuin) |
| `vm19-voor` | 0014100010927607 | wit pleister, drie assen met olijf-crème omlijstingen met kuif, twee vensterrijen, kroonlijst, laag pannen schilddak met twee schoorstenen; winkelpui (foto: Vero Moda; spel: MODE) | 6,2 m | Commons 'Groningen - Vismarkt 19.jpg' (frontaal) |
| `vm18-voor` | 0014100010919561 | antraciet pleister (1938, gerenoveerd): pui met drie hoge openingen met rolluiken en een entree, eerste verdieping vier brede ramen, daarboven links een smalle vensterkolom en rechts een groot venster over twee verdiepingen | 10,7 m | Mapillary 824174541637086, 741053349905549, 216155660051522 (schuin) |

**Afwijkingen van de straatref-spec** (spec niet aangepast):
- Rij 22 (Vismarkt 33, "romaanse boogreeksen en krenelering, vier lagen, BAG-goot 5,7 m"): klopt; de 3D BAG-schil is
  14,4 m, het model 14,0–14,4 m.
- Rij 23 (Vismarkt 35, "wit winkelpand"): het zijn twee lijstgevels; in 2020 is de westelijke helft rood.
- Rij 25 (0014100010930247) en 28 (Vismarkt 39) zijn één wit plaatblok over twee BAG-panden; de lamellen zitten alleen
  op de eerste twee verdiepingen.
- Rij 31 (Vismarkt 41, "wederopbouwpand 1951, alleen era-standaard"): er is een frontale Commons-foto, dus gebakken.
- Rij 9 (0014100010927607, "rode baksteen met boogvensters, koppeling onzeker"): het pand is Vismarkt 19 (Vero Moda),
  wit pleister met drie assen. De rode baksteen hoort niet bij dit pand.
- Rij 5 (0014100010919561): dit is Vismarkt 18 op de hoek met de Pelsterstraat. De BAG-voorgevel springt 0,6 m; het
  model staat op de rechte lijn, 0,4 m vóór het terugliggende deel. De zijgevel aan de Pelsterstraat is niet gemaakt.

## Bronnen

Alleen als vorm- en kleurreferentie; lokaal in `.cache/panden/vismarkt-33-41/ref/` en `.cache/mapillary/img/` (niet in
git, niet in het spel).

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons 'Vismarkt 33.jpg' (Hardscarf) | CC BY-SA 4.0 | 2017-03-11 | frontaal (gecorrigeerd) | alle maten 33; standpunt 1 |
| Commons '20120220 Vismarkt 35 Groningen NL.jpg' (Wutsje) | CC BY-SA 3.0 | 2012-02-20 | frontaal | alle maten 35; standpunt 2 |
| Commons '20120220 Vismarkt 41 Stoeldraaierstraat 1 (vm. modehuis Meijering) Groningen NL.jpg' (Wutsje) | CC BY-SA 3.0 | 2012-02-20 | frontaal | alle maten 41; standpunt 3 |
| Commons 'Groningen - Vismarkt 19.jpg' (Hardscarf) | CC BY-SA 4.0 | 2017-03-22 | frontaal | alle maten 19; standpunt 4 |
| Mapillary 1585125888339117, 378858293479166 | CC BY-SA 4.0 | 2020-05-05 | OZO over de markt | plaatblok 37/39, kleur 35 (2020); standpunt 5 |
| Mapillary 887624471794520, 1679736362790983 | CC BY-SA 4.0 | 2020-04-25 / 2024-07-07 | langs de wand | lamellen, pui 37/39 |
| Mapillary 824174541637086, 741053349905549, 216155660051522 | CC BY-SA 4.0 | 2020-05/06 | ZW langs de zuidwand | Vismarkt 18; standpunt 6 |
| Mapillary 1575839109288587, 903238043564441 | CC BY-SA 4.0 | 2020 | Stoeldraaierstraat | zijgevel 41 |
| OSM-winkelnodes (city.json) | ODbL | — | — | gevel ↔ BAG |

De Commons-foto's zijn perspectiefgecorrigeerd. De standpunten 1–4 zijn daarom een verre, smalle camera loodrecht op
de gevel (hoogte = midden van het beeld, fov uit de beeldhoogte en de schaal in px/m). De SfM-poses van de
Mapillary-beelden liggen ver naast: 1585125888339117 ±27 m (die stond bij de Korenbeurs; standpunt 5 is met de hand
bepaald uit de richting naar de Martinitoren en de hoek van 41), 824174541637086 ±11 m (standpunt 6 met dx/dz).

## Standpunten

```standpunten
1 foto:panden/vismarkt-33-41/ref/c-vm33-43.jpg campos=-112.30,7.29,253.87 look=-129.03,7.29,223.14 fov=26.5
2 foto:panden/vismarkt-33-41/ref/c-vm35-43.jpg campos=-123.58,6.98,259.93 look=-139.50,6.98,228.78 fov=29.7
3 foto:panden/vismarkt-33-41/ref/c-vm41-43.jpg campos=-165.67,8.72,266.91 look=-174.69,8.72,243.58 fov=54.2
4 foto:panden/vismarkt-33-41/ref/c-vm19-43.jpg campos=-69.91,6.90,225.75 look=-83.53,6.90,199.02 fov=33.2
5 foto:mapillary/img/1585125888339117.jpg campos=-168.5,0.8,276.5 look=-162.86,2.9,257.3 up=-0.19,0.98,-0.056 fov=52.7
6 mapillary:824174541637086 dx=-1 dz=10 h=1.5
```

Draaien met `--extra "&kerstmarkt=0"` (verify-pand zet zelf 2026-03-16, een maandag zonder markt). De foto's 1–4 zijn
met `magick … -extent` op 4:3 gebracht (`c-vm*-43.jpg`).

**Gezien:**
- 33: indeling van pilasters, penanten en middenvak; twee rijen van vijf vensters, rondbogen, tegels, medaillons,
  bekroning; reclamebak en pui; alle hoogtes (116 px/m);
- 35: twee gevels van drie assen, vensterhoogtes, hoekblokken, fries, kroonlijsten, daken en schoorstenen (2012); rode
  westhelft in 2020;
- 41: pui met vijf etalages, drie raamstroken van negen ramen, lateibanden, zolderraampjes, gootlijst, mansarde met
  twee dakkapellen; alle hoogtes (100 px/m);
- 19: drie assen, twee vensterrijen met omlijsting en kuif, kroonlijst, schilddak, schoorstenen, pui; alle hoogtes
  (161 px/m);
- 37/39: één wit plaatblok, granieten kolommen, reclameband, lamellen op twee verdiepingen, loggia's en dakterras van
  39 (2020, schuin);
- 18: antraciet pleister, pui met drie openingen en rolluiken, eerste verdieping, smalle vensterkolom en groot venster.

**Geschat:**
- 37/39: traveebreedte (~2,2 m), verdiepingshoogtes (2,8 m), de plaats van loggia's, raamstroken en terras per travee,
  de vorm van de lamellen, de onderdoorgang van de pui (1 m diep);
- 18: de bovenkant (niet op beeld; 16 m aangenomen, 3D BAG 18,4 m), de breedtes van de vensters, de bovenste raampjes;
- 41: de zijgevel aan de Stoeldraaierstraat (zelfde opbouw als de voorgevel, vier etalages);
- 35: kleur van de west-pui en de letters (2020), dakhoogtes (14,2 / 14,6 m);
- dakhoogte en -diepte van 19 en 35; de schelpkuiven van 33 zijn een vlakke band.

**Kosten:** 22 873 driehoeken (8 knopen, ~2,9k per gevel), 1559 kB, +0 draw calls (zelfde materialen). Het zwaarst is
schrijnwerk (10,8k: kozijnen en roeden van ~140 ramen), daarna neon (3,0k: letters, 1 krommesegment).

**Rondes:** 3 volledige rondes plus tussenrondes voor de standpunten, bewaard in `ronde1`–`ronde3` in
`.cache/panden/vismarkt-33-41/`:
1. eerste bouw; bij 41 waren de etalages onzichtbaar (de pui dekte ze af), 33 was te rood, standpunten 5 en 6 stonden
   ver naast;
2. pui van 41 met gaten, baksteen van 33 en 41 donkerder, schilddak met schoorstenen op 19, mansarde van 41 met
   zijwangen, standpunten 5 en 6 met de hand bepaald;
3. daken op 35, plan per travee voor 37/39 (loggia's, raamstroken, terras), dakhoogtes van 35 verlaagd.

Wat nog verschilt, zit vooral buiten het pand: bomen (in het spel een andere soort, vóór 19 en 35), fietsen, mensen,
de generatorburen (15–17 rechts van 19), licht en reflectie in het glas (de foto's spiegelen, het spel tekent kamers).

Spawn: `?x=-123&z=234&date=2026-03-16&kerstmarkt=0` (33/35), `?x=-152&z=247&date=2026-03-16&kerstmarkt=0` (37/39),
`?x=-170&z=255&date=2026-03-16&kerstmarkt=0` (41), `?x=-79&z=208&date=2026-03-16&kerstmarkt=0` (19),
`?x=-37&z=211&date=2026-03-16&kerstmarkt=0` (18). Vaste camera, hele wand vanaf de markt:
`?campos=-168.5,0.8,276.5&look=-162.86,2.9,257.3&fov=52.7&date=2026-03-16&kerstmarkt=0`.

**Echte namen ronde 2 (2026-12-19):** naamcontrole (foto vs OSM), gezien/geschat per naam: tabel *Echte namen, ronde 2* in `docs/panden.md`.
