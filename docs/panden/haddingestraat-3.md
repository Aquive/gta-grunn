# Haddingestraat, plak 3: nrs 15, 17, 19a (westwand) en 20, 22 (oostwand)

Gebakken volgens `docs/panden.md`: `scripts/bake/haddingestraat-3.mjs` → `public/models/haddingestraat-3.glb`.

## Standpunten

```standpunten
1 mapillary:847178885881787
2 mapillary:3986002818149661
3 mapillary:144160377690343
```

Vite `--url http://localhost:5475/`, beoordeeld in `--time 12:00 --extra "&date=2026-06-21&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog"`. Alle beelden: Mapillary-sequence 2018-09-04 (GoPro, sterk vervormd, CC BY-SA 4.0), kijkrichting zuid; pose = OpenSfM zonder correctie. Eén vergelijkronde (3 standpunten), geen verbeterronde: vorm en volgorde kloppen, de spelcamera staat ±2 m naast de fotopositie.

## BAG ↔ gevels

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `h15-voor` | 0014100010927703 (Haddingestraat 15, 15a, 15b; rijksmonument) | crème pleister, donkere plint, drie hoge twaalfruits ramen met ijzeren hekjes | 7,0 m |
| `h17-voor` | 0014100010948954 (17, 17a-g; monument) | donkerbruine baksteen, witte hoekblokken, brede witte deuromlijsting, nr. 17 | 8,9 m |
| `h19a-voor` | 0014100010917778 (19a-c; rijksmonument 18481) | grijs pleister, vier traveeën, boogramen + hoge boogdeur, stenen balkon op consoles | 9,4 m |
| `h20-voor` | 0014100010932316 (20) | wit pleister, boogdeur + boograam, drie hoge ramen | 5,5 m |
| `h22-voor` | 0014100010946345 (22) | donkere blauwgrijze baksteen, drie boogramen op de eerste laag | 5,1 m |

## Gemeten kleuren (fotokleur.mjs)

Alle hexen uit Mapillary-foto's 2018-09-04; wit anker = `--schaduw --wit` in dezelfde foto.

| Pand | Hex | Foto | Meetvak | Wit-vak | Status |
|---|---|---|---|---|---|
| 17 baksteen | #796f6c (gem. van #6b6362 en #877c77) | 847178885881787 | 1858,205,40,90 en 1858,330,40,70 `--schaduw` | `--wit 1790,190,38,60` (witte hoekblokken, zelfde schaduw) | gemeten (anker is natuursteen i.p.v. kozijn) |
| 19a pleister | #a1a09f (#9c9b9b / #a6a49f) | 847178885881787 | 1475,320,40,110 en 1400,300,40,100 `--schaduw` | zelfde anker als nr. 17 (zelfde foto, zelfde schaduw) | gemeten, anker van het buurpand |
| 22 baksteen | #7f8080 | 3986002818149661 | 714,336,27,27 `--schaduw` | 443,120,35,150 (muur van nr. 20, aangenomen wit) | geschat (anker = aanname) |
| 20 pleister | #e4e0d6 | idem | — | — | geschat: de muur is zelf wit, dus geen onafhankelijk anker |
| 15 pleister | #ddd9cf | 144160377690343 | 1880,150,80,400 | 1700,337,40,10 (ruitroede, donkerder dan de muur) / 1610,230,18,8 | geschat: klemt aan wit, anker onbetrouwbaar |

## Gezien vs geschat

**Gezien:** volgorde en nummers (plaatjes 17, 20, 22 op de foto), 15 (twaalfruits ramen, plint, hekjes), 17 (deuromlijsting, hoekblokken, bruine baksteen), 19a (boogdeur, boogramen, balkon op consoles), 20 (boogdeur, boograam), 22 (donkere gevel, boogramen).
**Geschat:** alle bovenste lagen en dakvormen, aantal assen buiten het zichtbare deel (17 rechts), 20 en 15 en 22 kleuren, deurkleur 19a (#5b2f28), kroonlijsthoogtes (BAG-hoogte − 0,5..1 m).
