# Turftorenstraat, plak 3: nr. 19, 17 (noordwand) en 22 (zuidwand)

Script `scripts/bake/turftorenstraat-3.mjs` (hulpjes `huisKit.mjs`) → `public/models/turftorenstraat-3.glb`: drie gevelknopen (`tt19-voor`, `tt17-voor`, `tt22-voor`).
Noordwand (gevels kijken naar het zuiden; links = west): 19 → 17 → 15 (plak 2). Zuidwand (gevel kijkt naar het noorden; links = oost): 22. Geen hoekpanden: de gekozen footprintzijde is steeds de straatzijde (6,7 / 5,9 / 6,7 m), de zijmuren grenzen aan de buren.
Controle BAG: geen van de zes BAG-id's van de plak stond in `placements.json` of een bakscript. **Niet gebakken (geen bruikbare foto):** nr. 18 (…935118), 18a/18c/20 (…928115), 24 (…907051): zuidwand, alleen de randen op 22-22a.jpg (stenen pijler en een crème strook) en de verre straatbeelden; geen detail of kleur.
Adresmapping uit de foto's: …907042 = nr. 19 (Commons 'Turftorenstraat 19-21.jpg': het greige huis met bossage), …928116 = nr. 17 (de bakstenen buur met erkers tussen 19 en 15, RCE 20094365), …956481 = nr. 22 (Commons 22-22a.jpg, frontaal: BAG-breedte 6,7 m = fotobreedte).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `tt19-voor` | 0014100010907042 (19; 1870, BAG h 11,08) | grijsbeige stuc, gebosseerde plint en pijlers, donkerblauwe deur met bovenlicht, drie ramen met gouden luifels, brede kroonlijst, pannendak | 6,7 m | Commons 'Turftorenstraat 19-21.jpg' (2017, bijna frontaal, geschuind) |
| `tt17-voor` | 0014100010928116 (17; 1915, BAG h 11,34) | smal baksteenpand met twee erkers, deur links en groot winkelraam | 5,9 m | alleen de randen: Commons 15.JPG en 19-21.jpg; vorm RCE 20094365 (1969, zwart-wit): **grotendeels geschat** |
| `tt22-voor` | 0014100010956481 (22; BAG h 10,47) | bakstenen pand, drie lagen, witte vensteromlijstingen met blauwe kozijnen, rollagen, twee blauwe deuren en winkelraam, witte kroonlijst, plat dak | 6,7 m | Commons 'Turftorenstraat 22-22a.jpg' (2017, frontaal) |

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze): File:Turftorenstraat 19-21.jpg en File:Turftorenstraat 22-22a.jpg (beide 2017-03-11, CC BY-SA 4.0, ProPhoto-profiel → sRGB), File:Groningen Turftorenstraat 15.JPG (2010, CC BY-SA 3.0 nl; alleen de linkerbuur), File:Voorgevel - Groningen - 20094365 - RCE.jpg (RCE 1969, CC BY-SA 4.0, zwart-wit: alleen vorm). Coördinaten/categorie gecontroleerd: Turftorenstraat, Groningen.
Geen Mapillary, geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--wb <vak>]`; alle foto's zacht licht/bewolkt: **geschat** (fotogemiddelde))
| Onderdeel | Foto | Meetvak | wb-vak | **hex in script** |
|---|---|---|---|---|
| 19 stuc | 19-21.jpg (1920×2880) | 544,960,112,260 | geen (geen wit kozijn in beeld; bewerkte foto) | **#cec5b7** |
| 19 bossage | idem | 990,1856,144,448 | geen | **#adaca7** |
| 19 kroonlijst | idem | 192,560,640,45 | geen | **#a89b88** (in de schaduw) |
| 19 deur | idem | 304,1920,160,160 | geen | **#213042** |
| 17 baksteen | idem (rechterbuur) | 1720,1300,100,380 | geen | **#b97c62** (15.JPG vak 6,300,80,430 --wb 754,1707,34,427: #704b41, zijvlak in de schaduw; niet gebruikt) |
| 22 baksteen | 22-22a.jpg (1920×2880) | 416,1610,960,80 | 385,1110,36,440 (wit kozijn, 36 px; factoren 0,997/0,999/1,016: wb verandert niets) | **#b08979** (tweede vak 265,1200,90,330: #b98e7d) |
| 22 kroonlijst | idem | 700,262,900,32 | idem | **#c8baaa** |
| 22 deur blauw / kozijn wit | idem | 1400,2176,70,400 / 385,1110,36,440 | idem | **#132d77** / **#ececea** |
Geschat (niet gemeten): luifels van 19 (#c9a45a), kozijnen 19/22 (#2b3a4a / #1c3a8a), dak, 17 (alles behalve de baksteen).

## Gezien vs geschat
**Gezien:** 19 (assen, ramen, luifels, bossage, kroonlijst), 22 (assen, hoogtes, deuren, winkelraam, kroonlijst), 17 alleen de zijkanten en (1969) de erkers.
**Geschat:** hoogte van 17 en positie/breedte van de erkers, dak van 19 en 17, plat dak van 22, rollagen (weggelaten), de ornamenten boven de ramen van 19.

## Standpunten

```standpunten
1 foto:panden/turftorenstraat-3/ref/c57212008-43.jpg campos=-358.5,4.6,141.0 look=-365.75,4.6,137.25 fov=75
2 foto:panden/turftorenstraat-3/ref/c57211915-43.jpg campos=-372.0,4.6,140.2 look=-369.1,4.6,147.45 fov=75
3 foto:panden/turftorenstraat-3/ref/rce65-43.jpg campos=-350.0,1.7,139.5 look=-362.0,7.0,135.5 fov=65
```
