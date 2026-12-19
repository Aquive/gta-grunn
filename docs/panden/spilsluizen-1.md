# Spilsluizen, plak 1: nrs 1, 3 (noordwand) en Oude Ebbingestraat 86, Spilsluizen 2 (zuidwand)

Gebakken volgens `docs/panden.md`: `scripts/bake/spilsluizen-1.mjs` → `public/models/spilsluizen-1.glb` (vier gevelknopen op vier BAG-panden).

## Standpunten

```standpunten
1 foto:panden/spilsluizen-1/ref/c11647376.jpg campos=-110.7,1.6,-289.7 look=-121,5.5,-306 fov=62
2 mapillary:491892362088051
3 mapillary:934432890691416
4 mapillary:162465919153092
```

Vite `--url http://localhost:5399/`. Pose = OpenSfM zonder correctie.

## Bronnen

- Wikimedia Commons *20100906 Spilsluizen 1-3 Groningen NL.jpg* (pageid 11647376, CWKramer, CC BY-SA 3.0 nl) en *Groningen Spilsluizen 1-3.JPG* (11628671, CC BY-SA 3.0 nl), gezien: schelpen, witte banden, deuren met waaier, trapgevel.
- Mapillary 491892362088051, 258374496032801 (2020-06-08, noordwand), 934432890691416 (2020-03-19), 162465919153092, 754483015226401 (2020-06-11, zuidwand), 290222306166367 en 368726244574448 (2021-03-05): CC BY-SA 4.0.
- RCE 18686 (Groningen F 2653): zeventien traveeën, trapgevel 1631 boven de middelste drie traveeën, schelpvullingen en sierankers. OSM (tile-2): Oude Ebbingestraat 86 = *Barista Cafe*, old_name *Food Matterz Cafe* (2026-03); Spilsluizen 3 = SKSG Hummelhuis (kinderopvang).

## BAG ↔ gevels

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `s1-voor` | 0014100010959146 (Spilsluizen 1) | rode baksteen met witte banden, schelpen, deur met waaier in het midden | 9,8 m |
| `s3-voor` | 0014100010937699 (Spilsluizen 3 / Tuinbouwdwarsstraat 19b) | idem, deur aan de westkant, Vlaamse trapgevel | 10,1 m |
| `o86-voor` | 0014100010927587 (Oude Ebbingestraat 86) | Art Deco-hoek: donkerbruine baksteen, ronde hoektoren met schoorsteen *ZAAL leer-suede*, houten pui | 7,3 m |
| `s2-voor` | 0014100010927586 (Spilsluizen 2, 2a) | donkere baksteen, houten pui en bandraam, twee witte ramen | 8,0 m |

**Niet gebakken:** Spilsluizen 4 (0014100010941635) en 4a/4b (0014100010913433): alleen strijklicht en bijna-hoek-beelden (290222306166367, 368726244574448), geen bruikbare gevelfoto. Open voor een betere foto.

## Opschriften

- 86: rond zwart uithangbord met witte letters. Foto 2020/21: *Food Matterz Cafe*; OSM (2026-03) noemt het nu *Barista Cafe* en wint: tekst BARISTA CAFE, bordvorm uit de foto (geschat voor de nieuwe tekst). Neonletters ZAAL / leer- / suede op de schoorsteen: gezien (934432890691416, 162465919153092).

## Gezien vs geschat

**Gezien:** schelpen, banden, deuren, trapgevel, rode valuiken (2020) op 1 en 3; hoektoren, schoorsteenletters en houten pui van 86; houten bandraam van 2.
**Geschat:** raamverdeling per travee, hoogtes (BAG + marge), dakvormen, de zijgevel van 86 aan de Oude Ebbingestraat (niet gebakken), bovenverdiepingen achter de trapgevel.

## Rondes en kosten

3 vergelijkingsrondes (`.cache/panden/spilsluizen-1/ronde1..3`, laatste = `vergelijk-1..4.png`; ronde 3 alleen standpunt 1-3). R1: eerste bouw. R2: gevelhoogte 8,7 → 9,6 m, donkerder baksteen, kleinere valuiken, trapgevel naar de grens nr. 1/3, dakkapellen, stoepprofiel. R3: hogere trapgevel, koel grijze stoeptegel. Resterend verschil: trapgevel deels achter het (schuine) dakvlak verborgen, geen sierankers/lunetten per verdieping zoals op de foto, hoektoren 86 plat benaderd, uithangborden alleen rond bord 86. **8689 driehoeken, 136 kB**, 3 materiaalgroepen (geen extra draw calls).

## Straatdek

`Spilsluizen` in `src/lib/streetProfiles.js`: stoep `tegelGrijs` (nieuw, `#767b80`, pave `tegel`): lichtgrijze betontegels met granieten band (Mapillary 491892362088051, 258374496032801); rijbaan asfalt met rood asfalt fietspad en witte onderbroken strepen (BGT). Open: een smalle strook direct langs de gevels (OSM-/erfvlak) blijft geelbruine klinker in het spel. Test: `tests/groundSurface.test.js`.
