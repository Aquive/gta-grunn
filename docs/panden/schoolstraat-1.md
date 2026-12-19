# Schoolstraat, plak 1 (Sint Jansstraat 13, Schoolstraat 31, 13, 11 en 9)

Script `scripts/bake/schoolstraat-1.mjs` → `public/models/schoolstraat-1.glb`: zes knopen (`sj13-west`, `sj13-noord`, `s31-voor`,
`s13-voor`, `s11-voor`, `s9-voor`). Geen nieuwe materialen, dus geen extra draw calls.

```standpunten
1 mapillary:285030750083871
2 mapillary:822397462047891
3 foto:panden/schoolstraat-1/ref/s13-43.jpg campos=286,2.0,56 look=303,5,47 fov=50
4 foto:panden/schoolstraat-1/ref/s911-43.jpg campos=296.5,1.7,46 look=306,4,66 fov=60
```

## Bronnen (alleen vorm- en kleurreferentie; lokaal in `.cache/panden/schoolstraat-1/ref/`, niet in git of in het spel)

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Mapillary 3899035260151783, 285030750083871, 534180827940237, 822397462047891 | CC BY-SA 4.0 | 2020-05-04 | schuin langs de wand | Sint Jansstraat 13 (twee gevels) en Schoolstraat 31; ook het straatdek |
| Commons '20140419 Schoolstraat 13 (Ommelanderhuis) Groningen NL.jpg' (Wutsje, 32339275) | CC BY-SA 3.0 | 2014-04-19 | O | Schoolstraat 13 (acht traveeën, traptoren) en rechts 11 |
| Commons 'Groningen Schoolstraat 9-11.jpg' (CWKramer, 11623189) | CC BY-SA 3.0 NL | 2010-09-28 | ZO, schuin | Schoolstraat 11 (vijf traveeën), 9 (geel) |
| Commons 'Voorgevels - Groningen - 20094306 - RCE.jpg' (23555061) | CC BY-SA 4.0 | 1966-06 | schuin | indeling 11 (historisch: MEES bouwmaterialen) |
| RCE-omschrijvingen 18675 (Schoolstraat 13) en 18674 (vijf traveeën) | — | — | — | maten en details |
| 3D BAG (`.cache/bag`) | CC BY 4.0 | — | — | goot- en nokhoogtes |

## Niet gebakken

- Schoolstraat 29 t/m 15 (BAG 913473 … 934621, blok 1939): geen foto's, alleen de BAG-schil.
- Schoolstraat 7, 4-6, 3-5, 2: andere plakken.

## BAG ↔ gevels

| Knoop | BAG | Gevel | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `sj13-west` | 0014100010941678 (Sint Jansstraat 13, 15a; 17,9 m) | Hoek van het blok uit 1939, bijna frontale gevel op de foto's: rode baksteen, vier lagen witte kozijnen met baksteenstrek, zwart hardstenen plint, crème tegelband, crème omlijste deur links, etalage met groene band, witte daklijst | 8,22 m | Gezien (Mapillary 2020-05-04): indeling, kleuren, deur; geschat: ramenverdeling per laag, hoogtes |
| `sj13-noord` | idem | Lange Sint Jansstraat-gevel (7,17 m van het blok): smalle ramen, etalage met uithangbord **fresh talent** (groen vlak, wit woordmerk; 'talent' in de foto in een wit vlak, hier wit) | 7,17 m | Gezien schuin; geschat: aantal ramen |
| `s31-voor` | 0014100010948881 (Schoolstraat 31, 31a-c; 12,9 m) | Zelfde blok, drie lagen boven de begane grond, twee ramen per laag, glazen pui met deur | 5,12 m | Gezien alleen schuin en klein: vrijwel alles geschat |
| `s13-voor` | 0014100010954918 (rijksmonument 18675, Ommelanderhuis) | Acht traveeën roodbruine baksteen met okerkleurige omlijstingen en roeden, ingang met segmentboogfronton en waaierlicht, kroonlijst, zwart pannendak met dakramen; rechts halfronde traptoren (vijf facetten) met drie ronde vensters en koperen koepel | 12,47 m | Gezien frontaal (Commons 2014): ja; dakhoogte/dakramen geschat |
| `s11-voor` | 0014100010931880 | Vijf traveeën baksteen, omlijste ingang links (oker), drie vensters, tweede deur, zesruitsvensters, kroonlijst met twee consoles | 5,46 m | Gezien schuin (2010, 1966): assen gelijk verdeeld (geschat) |
| `s9-voor` | 0014100010953391 | Gele pleistergevel met rondboogvensters, rechts smal huis met groene luiken en witte deur, dakkapel | 7,83 m | Vrijwel alles geschat (alleen schuin, klein) |

**BAG-controle.** RCE 18674 ('vijf traveeën') hangt in de BAG aan Schoolstraat 9 (953391), maar de foto's tonen de vijf
traveeën direct naast de traptoren van 13: dat is BAG 11 (931880, 5,46 m). Daarom is 9 de gele pleistergevel rechts
ervan. Waar 11 eindigt en 9 begint is niet op de foto te meten; de BAG-grens (z = 59,6) is aangehouden.

## Straatdek

`src/lib/streetProfiles.js`: `Schoolstraat: { rijbaan: 'keperVisser', stoep: 'klinkerVisser', vlak: true }` (oker-gele keper van gevel
tot gevel, op één niveau, zoals na de herinrichting 2019 op Mapillary 2020-05-04 te zien). Gezien: keper in het
noordelijke stuk (bij de Sint Jansstraat) en grijze betonklinker-eilanden bij de hoek (niet apart gemodelleerd). Geschat:
het zuidelijke stuk (de foto van 2010 toonde nog rode klinkers met een band keien). Sint Jansstraat zelf heeft geen eigen profiel.
Test: `tests/groundSurface.test.js` ('Schoolstraat').

## Rondes (vier bakrondes, 2020/2014/2010-foto's; `.cache/panden/schoolstraat-1/ronde1…4`)

1. Eerste bak: Sint Jansstraat 13 met de sjabloon-deur aan de verkeerde gevel, kleuren te donker; de camerastandpunten van de
   Commons-foto's geschat te dichtbij.
2. Gevels van 13 (west = frontaal, noord = lang) verwisseld naar de foto's, baksteenkleur oranjer, standpunten bijgesteld; S13 viel goed op de overlay.
3. Traptoren van 13 als halfronde uitbouw met facetten (winding eerst omgekeerd: schilgevel scheen door), dakkoepel in `ijzer` zodat de schilkleur
   (gemiddelde van `dak`) niet groen werd; hogere nok met dakramen.
4. Controle: S13 vrijwel één-op-één; SJ13 klopt in indeling en kleur. Resterend: aantal en breedte van ramen op SJ13/31 (te weinig foto's), 9 en 31 grotendeels geschat.

## Kosten

13,1k driehoeken, 186 kB, +0 draw calls. Test: `tests/bakeKit.test.js`, `tests/panden.test.js`, `tests/pandenStream.test.js`, `tests/groundSurface.test.js` groen.
