# Turftorenstraat, plak 2: nr. 15, 13 en 11 (noordwand)

Script `scripts/bake/turftorenstraat-2.mjs` (hulpjes `huisKit.mjs`) → `public/models/turftorenstraat-2.glb`: drie gevelknopen (`tt15-voor`, `tt13-voor`, `tt11-voor`).
Noordwand, gevels kijken naar het zuiden; van west naar oost: 17 (plak 3) → 15 → 13 → 11. Geen hoekpanden: de gekozen footprintzijde is steeds de straatzijde (7,8 / 8,5 / 7,3 m), de zijmuren grenzen aan de buren.
Controle BAG: geen van de zes BAG-id's van de plak stond in `placements.json` of een bakscript. **Niet gebakken (geen bruikbare foto):** nr. 12 (…928112), 14 (…921025), 16 (…949386): zuidwand, alleen op de verre straatbeelden te zien (Commons 1510-114, RCE-overzichten), zonder bruikbaar detail of kleur.
Adresmapping uit de foto's: BAG …949387 = nr. 15 (muurnummer '15' op Commons 15.JPG), …949388 = nr. 13 (muurnummer '13' op RCE 20094364 en 20094365, 'Rijksuniversiteit Juridisch Instituut'), …935117 = nr. 11 (bakstenen pand rechts van 13).
**BAG-hoogte van nr. 13 (4,35 m, bouwjaar 1915) klopt niet**: het gevelfront is op alle foto's ± 10 m hoog; het model volgt de foto (het schil-dak wordt onder het model gehouden).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `tt15-voor` | 0014100010949387 (15; BAG h 10,22) | wit gestuct met stucblokken, hoge begane grond met ingang links (pilasters, kroonlijst op consoles, zwarte dubbele deur), twee hoge ramen rechts; boven drie hoge ramen met oranje luifels; kroonlijst, leien dak met dakkapel | 7,8 m | Commons 'Groningen Turftorenstraat 15.JPG' (2010, schuin), RCE 20094364/65 (1966-69, zwart-wit, alleen vorm) |
| `tt13-voor` | 0014100010949388 (13; BAG-hoogte onbetrouwbaar) | zusterpand van 15: wit gestuct, ingang links, boven drie hoge ramen met luifels | 8,5 m | Commons 'Groningen Turftorenstraat 13.JPG' (2010, schuin), RCE 20094364 (alleen vorm) |
| `tt11-voor` | 0014100010935117 (11; 1882, BAG h 10,29) | bruine baksteen; begane grond met zalmroze omlijsting en zwarte garagedeur, crème lijst, hoog boogvenster, bovenverdieping met wit omlijst venster | 7,3 m | Commons 13.JPG (alleen de linkerhelft, ±35°), RCE 20094364 (1966, alleen vorm) |

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze): File:Groningen Turftorenstraat 13.JPG en File:Groningen Turftorenstraat 15.JPG (beide 2010-10-19, CC BY-SA 3.0 nl; coördinaten gecontroleerd: Turftorenstraat Groningen), File:Voorgevel - Groningen - 20094364 - RCE.jpg en 20094365 (RCE 1966/1969, CC BY-SA 4.0, zwart-wit: alleen vorm, geen kleur), File:House in Groningen (29715314232).jpg (2016, CC BY-SA 2.0; ter controle van nr. 15).
Geen Mapillary, geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --wb <vak>`; alle foto's bewolkt/schaduw, dus **geschat** (fotogemiddelde, niet fotometrisch))
| Onderdeel | Foto | Meetvak | wb-vak (wit kozijn, zelfde licht) | **hex in script** |
|---|---|---|---|---|
| 15 gevel | Commons 15.JPG (1920×2560) | 811,1479,114,370 | 754,1707,34,427 (wit deuromlijsting, 36 px breed) | **#a8abb0** |
| 15 deur | idem | 469,1735,242,569 | idem | **#222626** (script: 222626) |
| 15 leien dak | idem (vak 569,142,170,114 pakte lucht mee: #8b909a) | — | — | **#4a4d55 geschat** |
| 13 gevel | Commons 13.JPG (1920×2560) | 1265,569,100,540 | 1010,740,28,300 (wit kozijn, 28 px) | **#d4d0ce** (zonder wb #ced1d6) |
| 13 deur | idem | 1550,1962,160,110 | idem | **#1c1f1f** |
| 11 baksteen | idem | 1393,512,142,654 | idem | **#7c635a** (zonder wb #78635e: wb poetst het rood niet weg) |
| 11 roze omlijsting | idem | 1415,1394,45,400 | idem | **#946a63** |
| 11 lijst | idem | 1393,1265,310,57 | idem | **#7f6f68** (in de schaduw) |
| oranje luifels | — | — | — | **#c97b3a geschat** |
Geschat (niet gemeten): witte kozijnen/omlijstingen (#e8e7e3), dak, luifels, ijzerwerk.

## Gezien vs geschat
**Gezien:** 15 en 13 voorgevel (assen, hoge ramen, ingang, luifels; 15 ook dakkapel), 11 de linkerhelft (garagedeur, roze lijst, boogvenster).
**Geschat:** raamposities (2,0 / 4,6 / 6,9 m bij 13, 1,8 / 4,4 / 6,4 m bij 15, 3 assen bij 11), het gebogen kopje van de ramen, de rechterkant van de begane grond van 11 en de bovenste verdieping van 11, alle daken, de stucfragmenten (schelpen, festoenen) ontbreken.

## Standpunten

```standpunten
1 foto:panden/turftorenstraat-2/ref/c11824495-43.jpg campos=-330.0,1.7,133.0 look=-344.0,6.0,131.0 fov=72
2 foto:panden/turftorenstraat-2/ref/c11824375-43.jpg campos=-355.5,1.7,141.2 look=-352.8,6.0,133.3 fov=70
3 foto:panden/turftorenstraat-2/ref/rce64-43.jpg campos=-338.0,1.7,138.5 look=-345.0,6.0,131.0 fov=65
```
