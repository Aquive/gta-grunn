# Vismarkt 26, 28, 30 en 32

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/vismarkt-26-32.mjs` → `public/models/vismarkt-26-32.glb`
(werknaam van de agent: `vm-26-32`). Alleen voorgevels; de BAG-schil blijft erachter (`fitShells`). Gevellijn via `gevel()`
op de korte zuidwestzijde van elke footprint (28 en 32 zijn concaaf en lopen achter 30 door: alleen de twee voorhoeken
gekozen). Gezien vanaf de Vismarkt staat 26 links (oost) en 32 rechts, naast 34 (Van Gend & Loos).

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `vm26-voor` | 0014100010944528 | Vismarkt 26: eclectisch woonhuis 1870 (P.M.A. Huurman, RCE 486656), witte pleistergevel met pilasters, versierde vensterkoppen en kroonlijst met consoles; zwart stenen pui met roodbruine kozijnen (Wijsneus) | 6,3 m | BAG, Commons 2010 (CWKramer, schuin), rand van Commons 2017 (Vismarkt 28) |
| `vm28-voor` | 0014100010923296 | Vismarkt 28: donkerbruine baksteen, 2 × 3 boogvensters met crème omlijsting en vergulde kuiven, wit hoofdgestel met consoles; Hock Sieng-pui (zwart, rode onderpanelen, bamboe, bordes) | 5,8 m | BAG, Commons 2017 (Hardscarf, frontaal) |
| `vm30-voor` | 0014100010923295 | Vismarkt 30: witte lijstgevel, drie assen hoge donkere vensters, kroonlijst; donkerblauwe pui met witte kozijnen, gietijzeren kolommetjes, stoep (Stadjer) | 4,5 m | BAG, Commons 2017 (Hardscarf, frontaal) |
| `vm32-voor` | 0014100010930355 | Vismarkt 32: crème geschilderde baksteen, rechte tuitgevel met pinakel, witte kozijnen; vernist houten pui met glas-in-lood bovenlichten (Koppie) | 4,6 m | BAG, Commons 2017 (Hardscarf, frontaal) |

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/vismarkt-26-32/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons `Vismarkt 28.jpg` | CC BY-SA 4.0 (Hardscarf) | 2017-03-11 | frontaal (NO) | maten 28, rechteras 26, linkerdeel 30; standpunt 1 |
| Commons `Vismarkt 30-30a.jpg` | CC BY-SA 4.0 (Hardscarf) | 2017-03-11 | frontaal (NO) | maten 30; standpunt 3 |
| Commons `Vismarkt 32-32a.jpg` | CC BY-SA 4.0 (Hardscarf) | 2017-03-22 | frontaal (NO) | maten 32, tuitgevel; standpunt 2 |
| Commons `Groningen Vismarkt 26-26a.JPG` | CC BY-SA 3.0 nl (CWKramer) | 2010-10-21 | schuin van rechts, omhoog | indeling en ornament 26; standpunt 4 (alleen naast elkaar, geen overlay) |
| Mapillary 1129709760876855 | CC BY-SA 4.0 | 2020-05-23 | Z | pui 28 (bordes, bamboe, rode panelen) |
| Mapillary 295457712069531 | CC BY-SA 4.0 | 2020-06-20 | O | pui 26 (zwart gepolijst, Wijsneus) |
| Mapillary 975007133265689 | CC BY-SA 4.0 | 2020-06-20 | ZW | pui 30 in 2020 (Stadjer) |
| Mapillary 855085048422688 | CC BY-SA 4.0 | 2020-05-23 | Z | stoep en pui 32/34 |
| RCE 486656 | — | — | — | stijl en datering 26 |

## Standpunten

```standpunten
1 foto:panden/vismarkt-26-32/ref/c-28-43.jpg campos=-83.45,5.83,216.39 look=-64.70,5.83,242.32 fov=25.9
2 foto:panden/vismarkt-26-32/ref/c-32-43.jpg campos=-75.43,5.39,241.55 look=-72.02,5.39,247.08 fov=83.3
3 foto:panden/vismarkt-26-32/ref/c-30-43.jpg campos=-68.39,1.6,240.08 look=-68.42,5.5,244.7 fov=75
4 foto:panden/vismarkt-26-32/ref/c-26-43.jpg campos=-67.68,1.6,236.11 look=-58.86,7.0,238.47 fov=50
```

Standpunten 1 en 2 zijn frontaal (camera op de gevelnormaal, horizontaal, fov uit de fotohoogte bij de BAG-schaal), zodat de
50%-overlay klopt. Standpunt 1 staat op 32 m (bomen en marktkramen ervoor), 2 op 6,5 m (tussen de gevel en de bomen).
Voor 30 staat in elk frontaal standpunt een boom recht ervoor; standpunt 3 kijkt daarom van dichtbij schuin omhoog (alleen
naast elkaar vergelijken), net als 4 voor 26 (de pose van de schuine compactcamerafoto is niet te reconstrueren).
Draai met `--extra "&date=2026-03-16"` (maandag: geen marktkramen).

**Gezien:** volgorde, breedte en kleur van de vier gevels; verticale verdeling van 28, 30 en 32 op de frontale foto's (raster per
0,5 m, ± 10 cm); boogvensters, kuiven, lichtbak en hoofdgestel van 28; pui van 28 (Commons 2017 en Mapillary 2020 gelijk);
vensters, banden en kroonlijst van 30; tuitgevel met schouderstukken, pinakel en zolderraam van 32 en zijn houten pui met
glas-in-lood; hoogte van de vensters van 26 op de rand van de foto van 28 (zelfde gevelvlak).
**Geschat:** assen en vensterbreedte van 26 (alleen een schuine foto: symmetrisch aangenomen), de vorm van het ornament op 26
(vlakke kuiven, cartouches en consoles in plaats van reliëf), de pui van 26 (indeling uit 2010, kleur uit 2020), de
kroonlijsthoogte van 26 (12,8 m, uit een fit op de twee foto's), de diepte van alle lijsten, de kleur van de ruiten.
**Niet gedaan:** gordijnen achter de ramen van 28, de lampjes onder de fries van 28, uithangborden en vlaggen (Koppie-banier,
barbierspaal van 32), de 'Tosti World'-letters van 2017 (de pui heet in 2020 Stadjer), het dak en de schoorstenen van 26.
**Pleister:** gepleisterde en geschilderde vlakken (26, 30, hoofdgestel 28) zijn `pleister` (glad, geen steenlagen;
`lib/metselwerk.js` `mwPlaster`); eerst als noodoplossing `schrijnwerk` (agent pleister heeft ze omgezet). De geschilderde
baksteen van 32 is `baksteen` (op de foto is het verband zichtbaar).
**Uitstek:** het model staat 0,12 m voor de BAG-lijn (zoals elk pand, `gevel()`). De 15 cm extra uit ronde 4 is eruit: de
3D BAG-muur van 28 stond aan de rechteras 5 cm vóór het modelvlak en de generatorgevel erop (baksteen, witte boog) kwam
door de ruiten; dat lost `pushShell` (`src/lib/panden.js`) nu voor alle panden op.
**Kosten:** ± 10,7k driehoeken in totaal (2,7k per gevel gemiddeld; 26 het zwaarst), 720 kB, 4 knopen, +0 draw calls. Letters:
28 (RESTAURANT / HOCK SIENG), 30 (STADJER), 1 krommesegment.
**Rondes:** 5 (`ronde1`–`ronde5` in `.cache/panden/vismarkt-26-32/`; 1 = eerste bouw, 2 = pleisterwerk als `schrijnwerk` (geen
steenlagen), standpunt 4 verplaatst, 3 = pui 32 (fries, zes glas-in-lood bovenlichten) en standpunten 2/3 tussen gevel en bomen,
4 = baksteenkleur 28, vakken in de rode panelen, controle van dichtbij (standpunt 5, tijdelijk) en 15 cm extra uitstek,
5 = eindcontrole). Rest van het verschil: bomen en marktkramen voor de gevels, gordijnen achter de ruiten van 28, reliëf van
het ornament op 26 en 28, uithangborden en vlaggen.
Spawn: `?x=-64&z=239&h=2.6` (28), `?x=-60&z=236&h=2.6` (26), `?x=-70&z=243&h=2.6` (30/32).

## Neutraal gemaakt

In het spel neutraal gemaakt (geen echte merknamen of logo's; de bronnen hierboven beschrijven wat er in het echt staat): HOCK SIENG → AZIATISCH; STADJER → EETCAFÉ. Blijft: RESTAURANT.
