# Korenbeurs Groningen (Vismarkt)

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/korenbeurs.mjs` → `public/models/korenbeurs.glb`.
Eén knoop `korenbeurs` op landmark-footprint `101` (OSM, `landmark: 'korenbeurs'`); het model is het hele gebouw, zonder
BAG-schil (net als het Stadhuis). Anker = midden van de voorgevel (korte oostzijde aan de Vismarkt), richting 65,5°.
`z = 0` is de voorkant van de hoekpijlers en zuilen; de achterkant en flanken volgen de footprint (afgeronde hal).

1865, neoclassicistisch (rijksmonument 18415): baksteen met zandstenen/geschilderde pilasters, vier korinthische
zuilen en twee hoekpijlers, loggia met deur en twee nissen met beelden, hoofdgestel met "DE KORENBEURS", fronton met klok,
Mercurius op een bol. Achter het portiekblok een lagere hal (nu supermarkt) met glazen lichtbeuk.

| Onderdeel | Maat | Bron |
|---|---|---|
| Gevelbreedte | 23,6 m | footprint (BAG/OSM), pijler-buitenkant |
| Zuilen / pijlers | zuilen op x = ±1,45 / ±4,35; pijlers 1,35 m breed op ±11,8 | Commons 2015-03-22 frontaal (58 px/m) |
| Ramen vleugels | x = ±6,43 en ±8,95; begane grond 0,74–3,92, verdieping 5,12–7,6; 1,3 m breed | idem |
| Loggia | 2,45 m diep, 3 ramen (x = 0, ±2,85), deur 1,9 m, nissen x = ±2,75 | idem |
| Hoofdgestel | architraaf 8,8, fries 9,3–10,15, tandlijst/kroonlijst tot 11,0 | idem |
| Fronton | top 13,45; klok ⌀ 1,1 m; Mercurius tot ± 15,5 m | idem |
| Portiekblok | 11,8 m diep, 3 traveeën op de flank, achterpijlers | Commons 2016-08-28 (flank), footprint-sprong |
| Hal | muurkruin 5,8 m, vensters 1,5 × 3,9 m per 4,8 m, grijze sokkel 1,0 m, lichtbeuk tot 9,8 m | Commons 2016-08-28 |

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/korenbeurs/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons "Groningen, de Korenbeurs RM18415 foto3 2015-03-22 11.30.jpg" (Michielverbeek) | CC BY-SA 4.0 | 2015-03-22 | frontaal | maten, kleuren (standpunt 1) |
| Commons "De Korenbeurs Groningen 20150929.jpg" (JoachimKohler-HB) | CC BY-SA 4.0 | 2015-09-29 | frontaal, laag | portiek, dak, schoorstenen |
| Commons "Korenbeurs, Groningen 1516.jpg" (C messier) | CC BY-SA 4.0 | 2016-08-28 | flank (zuid) | hal, lichtbeuk, flankramen (standpunt 3) |
| Commons "Groningen - Korenbeurs achterzijde.jpg" (Hardscarf) | CC BY-SA 4.0 | 2015-03-14 | achter/nacht | afgeronde achterkant |
| Commons "20161116 Neptunus Korenbeurs Groningen (detail).jpg" (Gouwenaar) | CC0 | 2016-11-16 | detail | Mercurius, klok |
| Mapillary 114034907419047 | CC BY-SA 4.0 | 2020-06-22 | vanaf de Vismarkt (WSW) | standpunt 2 (met steiger) |

**Gezien:** voorgevel (assen, hoogtes, zuilen, kapitelen, hoofdgestel, fronton, klok, Mercurius, nissen, deur), flank van het
portiekblok en de hal (zuidkant), glazen lichtbeuk, afgeronde achterkant (nachtfoto).
**Geschat:** de diepte van het portiekblok (11,8 m), de dakvorm (plat schilddak, top 12,0 m), de schoorsteenplaatsen,
de beelden in de nissen (vorm), de noordflank (gespiegeld), de rondingsramen van de achterkant (geen), kleuren van de lichtbeuk.
**Niet gedaan:** de aangrenzende panden aan de Vismarkt (generator blijft); het schilddak met dakkapellen boven de Korenbeurs
op een foto is de achterliggende bebouwing, niet dit gebouw.

## Standpunten

```standpunten
1 foto:panden/korenbeurs/ref/c3.jpg campos=-140.56,6.3,266.51 look=-181.51,6.3,285.17 fov=30.7 up=0,1,0
2 mapillary:114034907419047
3 foto:panden/korenbeurs/ref/c4-43.jpg campos=-189.5,1.7,255.5 look=-203.07,4.2,281.26 fov=50 up=0,1,0
```

Spawn: `?x=-153.9&z=273.4&h=4.28` (voor de Korenbeurs), vergelijking `?campos=-140.25,6.3,267.19&look=-181.2,6.3,285.85&fov=30.7`.
