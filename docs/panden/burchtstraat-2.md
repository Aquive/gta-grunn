# Burchtstraat, plak 2 (gebakken: hoek Oosterstraat 71, Burchtstraat 13a, 6 en 9)

Script `scripts/bake/burchtstraat-2.mjs` → `public/models/burchtstraat-2.glb`: vijf gevelknopen op vier BAG-panden.

```standpunten
1 foto:panden/burchtstraat-2/ref/c28193077.jpg campos=284.0,1.7,376.0 look=268.0,5.0,377.0 fov=62
2 foto:panden/burchtstraat-2/ref/c56834131p.jpg campos=245.0,1.7,383.5 look=236.0,4.0,382.0 fov=60
3 foto:panden/burchtstraat-2/ref/c56834141.jpg campos=241.5,1.6,384.8 look=234.5,3.8,391.0 fov=85
4 foto:panden/burchtstraat-2/ref/c28193077.jpg campos=262.0,30.0,402.0 look=252.0,0.0,382.0 fov=55
5 foto:panden/burchtstraat-2/ref/c28193077.jpg campos=282.0,8.0,386.0 look=269.0,5.0,376.0 fov=60
```

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `hoek-oost` | 0014100010956002 (hoek Oosterstraat 71, 10,3 m) | oostgevel: ochre houten pui met kroonlijst, twee bouwlagen donkere baksteen met witte vensters | 6,39 m | Commons 28193077 (schuin; bovenlagen deels door plataan: **geschat**) |
| `hoek-zuid` | idem | zuidmuur (zelfde lijn als de luifelvleugel): baksteen, Four Roses-doek, één as ramen | 5,01 m | idem (doek gezien, ramen geschat) |
| `wing-voor` | 0014100010941769 (Burchtstraat 13a/b, 9,4 m) | rode baksteenvleugel met gele luifels boven 2×4 ramen, pannendak | 14,01 m | idem (bovenlaag gezien; benedenlaag achter hagen: geschat) |
| `b6-voor` | 0014100010927709 (Burchtstraat 6, 8,8 m) | gepleisterd lichtgeel huis, 3 assen boven, 2 ramen + zwarte deur beneden, dakkapel met klokgevel | 4,97 m | Commons 56834131 (3:4 foto, grijze banden) |
| `b9-voor` | 0014100010913557 (Burchtstraat 9, 7,9 m) | rode baksteen, zes assen, crème omlijsting, drie zwarte deuren, kroonlijst met consoles, dakkapel | 10,11 m | Commons 56834141 (frontaal, bewolkt) |

**Niet gebakken:** 0014100010937386 (Burchtstraat 8: alleen als zijmuur/rand zichtbaar op 56834131) en 0014100010927724 (Gedempte Zuiderdiep 7-9: alleen de steegmuur zichtbaar op 56834141; voorgevel geen foto). Geen van de vijf gebakken BAG-id's stond eerder in `placements.json` of een bakscript. Hoekpandcontrole: de gekozen zijden (oost en zuid van 956002, voorzijden van de rest) staan vrij; normalen wijzen naar buiten, geen gedeelde muur met een buurpand.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth 1920, 6 s pauze; coördinaten gecontroleerd, alle in Groningen binnen ~25 m): 'LG-Groningen- Oosterstraat 71.JPG' (2013-09-08, CC BY-SA 3.0 nl), 'Burchtstraat 6.jpg' (2017-02-12, CC BY-SA 4.0), 'Groningen - Burchtstraat 9.jpg' (2017-02-12, CC BY-SA 4.0). Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon]`)
| Wat | Foto | Vak | Modus | **hex** | Opm. |
|---|---|---|---|---|---|
| baksteen vleugel/hoek | c28193077 | 280,800,60,50 | `--zon`, geen wb | **#866c63** | gemeten (zonbeschenen vlak, niet overbelicht); vleugel zelf is zon; hoekpand onder de boom: zelfde hex = **geschat** |
| ochre pui | c28193077 | 877,860,14,100 / 920,772,120,12 | `--zon` | gemeten #6b4d2e / #5f4b35 (pilaster en fascia in boomschaduw, te donker) → gebruikt **#c58f2c, geschat** | geen wit anker in dezelfde schaduw |
| pleister nr 6 | c56834131 | 440,860,40,40 | `--zon` | **#aeab90** (zon deels overbelicht in de zonnige vlakken: ondergrens, **geschat**) | `--schaduw --wit` klemde aan #ffffff |
| baksteen zijmuur nr 6 (niet gemodelleerd) | c56834131 | 1300,700,250,300 | `--zon` | #624646 | |
| baksteen nr 9 | c56834141 | 1260,1000,60,120 | `--bewolkt` | **#a88880** (fotogemiddelde, **geschat**; hogere vakken overbelicht) | |
| crème lijst nr 9 | c56834141 | 381,960,13,300 | `--bewolkt` | gemeten #c0bfb5 → **#c0bfb5** | |
| daken, kozijnen, luifel | — | — | — | geschat (daken door lucht/glare niet meetbaar) | |

## Rondes en kosten
Ronde 1 (alleen standpunten): drie standpunten, camera's van 1 en 3 stonden in/vóór generatorpanden; ronde 2 en een extra luchtshot (4, 5) bijgesteld. **Visueel vergeleken met de foto: alleen Burchtstraat 6** (vorm, assen en breedte komen overeen; zijmuur en dakvorm ontbreken, de pleisterkleur oogt groener dan de foto). Hoek, vleugel en nr 9: ligging uit de BAG klopt (luchtshot), foto-overlay niet gelukt omdat de camera's niet goed te plaatsen zijn (steeg/obstakels); standpunten 1-3 in dit doc zijn dus onbevestigd.
Kosten: ~6,6k driehoeken, 104 kB, +0 draw calls.
