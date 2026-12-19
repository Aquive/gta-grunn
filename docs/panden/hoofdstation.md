# Hoofdstation Groningen (Stationsplein)

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/hoofdstation.mjs` → `public/models/hoofdstation.glb`.
Eén knoop `hoofdstation` op landmark-footprint `6397` (OSM, `landmark: 'station'`); het model is het hele gebouw, zonder
BAG-schil (zoals Stadhuis en Korenbeurs). Anker = midden van de voorkant van het middenpaviljoen (−161,78 / 928,77),
richting 356,85° (naar het plein), breedte 121,2 m. Het handgemaakte station in `src/landmarks-south.js` valt weg zodra
dit model geladen is (`bakedLandmark`); Museum en Oosterpoort blijven in die builder.

1896, I. Gosschalk (rijksmonument 18691): symmetrische neorenaissancegevel van rode baksteen met witte speklagen en
natuursteen, middenpaviljoen met roosvenster en klokgevel, twee arcadevleugels met rondbogen en balustrade, hoektorens en
eindpaviljoens met mansardedaken, dakkapellen en smeedijzeren kuiven; aan de westkant een koepeltje en een slanke toren
aan de perronzijde.

## Plattegrond (BAG 0014100010938997, 3D BAG LoD0)

Stelsel: u langs de voorgevel naar het oosten (helling −0,055, op alle drie de paviljoens gelijk), d naar het plein,
d = 0 = voorkant middenpaviljoen. De BAG-plattegrond is symmetrisch om u = 0:

| Deel | u | voorkant d | goot / top | Bron hoogte |
|---|---|---|---|---|
| Middenpaviljoen | ±10,4 | 0 | 15,0 / mansarde 21,0, klokgevel 24,4, windvaan ~28 | 3D BAG-raster (24–27 m), Commons 2012-06-19 |
| Schouders | ±10,4 … ±16,7 | −2,95 | 12,2 / 15,6 | 3D BAG (16–17) |
| Arcadevleugels | ±16,7 … ±40,4 | −8,6 (loggia 3 m diep) | 10,0 / 14,0 | 3D BAG (9–13) |
| Hoektorens | ±40,4 … ±45,8 | −2,95 | 15,5 / spits 19,7 | geschat |
| Eindpaviljoens | ±45,8 … ±57,7 | −2,4 | 14,5 / 20,0 (west: koepel tot ~25) | 3D BAG (19–22) |
| Westtoren (perronzijde) | −60,6 … −57,6 | −15,8 … −20,8 | 24,5 / spits 31 | 3D BAG (31–32) |
| Achterkant | | −21 | | BAG |

| Onderdeel | Maat | Bron |
|---|---|---|
| Roosvenster | 7,2 m breed, kampfer 8,2, top 11,8, waaiermaaswerk | Commons 2012-06-19 (frontaal, 28 px/m op 20,7 m paviljoenbreedte; hoogtes ×1,15 voor de opwaartse blik) |
| Zijramen middenpaviljoen | 1,9 × 4,0 m op u ±6,6, frontonnetje | idem |
| Hardstenen onderbouw middenpaviljoen | 0–4,6 m, grijs | Commons 2018-11-28 |
| Luifel "Groningen" | 19,6 m breed, 6 m diep, 4,6–6,3 m, rode kolommen en lijst, NS-logo en opschrift | Commons 2012-06-19, 2018-11-28 |
| Arcades | 5 rondbogen van 3,6 m per vleugel, kampfer 4,6 m, fries met tegelvakken, balustrade, pinakels | Commons 2015-08-03, 2018-11-28 |
| Schouders | drie rondboogvensters en drie rozetvensters | Commons 2018-11-28 |
| Eindpaviljoens | drie hoge rondboogvensters, zes vensters op de verdieping, topgeveltje in het dak | Commons 2015-08-03 |

Kosten: ~39k driehoeken, 2,4 MB (de speklagen, balusters en pinakels zijn het zwaarst); +0 draw calls.

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/hoofdstation/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons "Groningen, station, RM-18691-WLM.jpg" (Weefemwe) | CC BY-SA 3.0 NL | 2012-06-19 | frontaal op het middenpaviljoen | maten middenpaviljoen, roosvenster, klokgevel, luifel (standpunt 1) |
| Commons "Groningen Hauptbahnhof 01.jpg" (Zairon) | CC BY-SA 4.0 | 2015-08-03 | vanaf het museum (noordoost) | totaalbeeld, westpaviljoen met koepel, arcades, westtoren (standpunt 2) |
| Commons "Station Groningen 2018.jpg" (Steven Lek) | CC BY-SA 4.0 | 2018-11-28 | schuin van links | hardstenen onderbouw, schouders met rozetvensters, arcades, oostpaviljoen |
| Commons "Station Groningen 2021.jpg" (Richard Broekhuijzen) | CC BY-SA 4.0 | 2021-07-19 | plein | kleuren |
| Commons "Overzicht van de voorgevel - Groningen - 20380488 - RCE.jpg" | CC BY-SA 4.0 | 1975 | frontaal | indeling (historisch) |

**Gezien:** de symmetrische opbouw, het middenpaviljoen (roosvenster, zijramen, klokgevel met klok en windvaan, ANNO 1895,
luifel met opschrift), de arcades met balustrade en pinakels, de schouders met rozetvensters, het westpaviljoen met koepeltje,
de mansardedaken met dakkapellen en kuiven, de westtoren.
**Geschat:** alle hoogtes behalve het middenpaviljoen (3D BAG-raster, geen fotometing), de hoektorens, de achtergevel aan de
perronzijde (niet gezien), het maaswerk (vereenvoudigd), de tegelvakken in de fries, de NS-pijlen (eenvoudige vorm).
**Niet gedaan:** de perronkappen en de loopbrug (eigen objecten), het interieur van de hal, de bloemenkiosk.

## Standpunten

```standpunten
1 foto:panden/hoofdstation/ref/03.jpg campos=-162,1.7,880 look=-162,9,930 fov=55 up=0,1,0
2 foto:panden/hoofdstation/ref/08.jpg campos=-60,6,800 look=-160,10,935 fov=50 up=0,1,0
```

Spawn: `?x=-162&z=890&h=3.14` (op het Stationsplein, voor de ingang), vergelijking `?campos=-162,1.7,880&look=-162,9,930&fov=55`.
