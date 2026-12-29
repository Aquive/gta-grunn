# Grote Leliestraat, plak 6: nr. 34 (gasthuisgevel met poort, 34-3/34-5 en 34-9/34-15) en nr. 31

Script `scripts/bake/grote-leliestraat-6.mjs` (agent glel6-whs, hulpjes `huisKit.mjs`) → `public/models/grote-leliestraat-6.glb`: drie gevelknopen (`gl6-34-3-voor`, `gl6-34-15-voor`, `gl6-31-voor`), zie rapport voor driehoeken, +0 draw calls.
Geen van de BAG-id's stond eerder in `placements.json` of een bakscript (gecontroleerd). Grote Leliestraat 1/2/7/8 (andere plakken) zijn niet geraakt. Street View-sleutel ontbreekt (exit 2): alleen Mapillary (2018-09-04, GoPro, CC BY-SA 4.0, origineel niet in de repo).
Commons: de treffers uit `plakken.json` (C12443438 Havenstraat 3, C53223229/C11890212 Zoutstraat) zijn vals-positieven (andere straat, > 85 m); niet gebruikt.

## Oriëntatie en pose
Straat ZW–NO. Gebouwen 34 (hofje-gasthuis met poort) staan aan de ZO-kant, de gevel kijkt naar het NW (schaduw, noordgevel); nr. 31 staat aan de NW-kant met gevel naar het ZO (zon).
Mapillary-poses zijn hier redelijk (BAG-overlay op de foto's: 906036030244534, 473177920594417 en 941113206706348 liggen binnen ± 1–2 m); wel zijn alle gevels **schuin gezien** (10–35°): indeling uit asverhoudingen en raamhoogte, niet uit frontale maten.

## Gebakken (BAG ↔ gevel)
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `gl6-34-3-voor` | 0014100010932313 (GL 34-3, 34-5; 5,4 m) | donkere baksteen, vijf hoge segmentboogramen met witte omlijsting en zwarte ruitenramen, grijze plint, witte kroonlijst | 10,07 m | Mapillary 906036030244534 en 1396138807428066 |
| `gl6-34-15-voor` | 0014100010960219 (GL 34-9, 34-15; 5,4 m) | zelfde gevel: witte poort (rondboog, pilasters) met smeedijzeren hekwerk naar het hofje links, rechts twee ramen | 8,54 m | Mapillary 941113206706348, 549301539392948, 285539059968934 |
| `gl6-31-voor` | 0014100010928155 (GL 31; 5,2 m) | wit modern huis, plat dak: links witte wand met deur en klein raam, rechts twee glaspartijen met grijze kozijnen over beide lagen | 11,29 m | Mapillary 473177920594417 |

**Hoekpand-controle (27-12):** geen hoekpanden. Voor elke knoop is de gekozen footprintzijde de straatzijde (gecontroleerd met BAG-overlay op de foto's; 34-3: NW-zijde van 10 m, 34-15: NW-zijde van 8,5 m (rechtstreeks in het verlengde, 34-15 → 34-3 vormen één doorlopende gevellijn), 31: ZO-zijde van 11,3 m); geen gedeelde muur gebruikt.

## Niet gebakken
- **0014100010949441 (GL 34-11, 34-17), 0014100010926617 (GL 37), 0014100010935158 (GL 39):** geen bruikbare foto. 949441 ligt achter 960219 in het hofje; 37 en 39 staan aan de NW-kant van het stuk straat waar de rit (richting ZW) ze alleen aan de rand van het beeld heeft (906036030244534: slechts twee traveeën van nr. 39, "CHR. BEWAAR…" in de topgevel, te weinig voor een knoop); Commons-treffers zijn andere straten.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> ...`)
| Onderdeel | Foto | Meetvak | Modus | wit/wb-vak | **hex in script** |
|---|---|---|---|---|---|
| GL 34 baksteen (noordgevel, schaduw op zonnige foto) | Mapillary 1396138807428066 (2048×1536) | 290,150,130,420 (muur tussen twee ramen, voegen mee) | `--schaduw --wit` | **205,60,50,480** (witte kozijnomlijsting in dezelfde schaduw; raw #6f6a6a, L 0,53, geen LET OP) | #b9a8a7 (raw foto #594e51) → **verworpen** (in het spel lila-roze; wit-anker L 0,53 te donker) |
| **gekozen: geschat** | analogie met GL 4 (zelfde straat, zelfde rit, donkere baksteen) | n.v.t. | n.v.t. | n.v.t. | **#686059** |
| idem, controle | Mapillary 906036030244534 | 195,140,80,400 | zonder anker | n.v.t. | raw #504a50 (bewolkt/zonder anker: alleen ter controle; het wit-anker-vak daar viel buiten de omlijsting en klemde → niet gebruikt) |
| GL 31 wit pleister | Mapillary 473177920594417 | 760,480,120,100 | `--zon` | n.v.t. | wit **overbelicht** (68 % ≥ 250, LET OP) → **geschat** #e9e6dc |
Geschat (niet gemeten): plint 34 (#77787a), kozijnen 34 (#27292b), dak (#4a4540), kozijnen 31 (#3d4448), glasvlakken, plint 31.
De baksteenmeting is één foto met één anker en gaf in het spel een lila-roze muur (foto: donkerbruin); daarom is de baksteen **geschat** op #686059 (GL 4); de camera belicht een schaduwgevel zwak (raw #594e51), de uitkomst is dus ± 15 % onzeker. Herrekenen kan met bovenstaande vakken.

## Gezien vs geschat
**Gezien:** 34: lange donkere bakstenen gevel, hoge boogramen met witte omlijsting en kruisroeden, plint van grijze steen, witte kroonlijst met klossen, poort met pilasters en hekwerk; 31: witte wand, deur, glaspartij met grijze kozijnen over twee lagen, plat dak.
**Geschat:** aantal en plaats van de ramen (5 gelijkmatig in 34-3, 2 naast de poort in 34-15; schuin gezien), poortbreedte, dakvorm/-kleur, raamverdeling van 31 (kolommen en rijen), dakhoogte van 31 (BAG), alle kleuren behalve de baksteen van 34.

## Standpunten

```standpunten
1 foto:mapillary/img/1396138807428066.jpg campos=-543.9,1.2,-218.1 look=-551.5,1.2,-212.1 fov=81.8
2 foto:mapillary/img/941113206706348.jpg campos=-540.1,1.2,-229.0 look=-544.6,1.0,-220.1 fov=82.4
3 foto:mapillary/img/473177920594417.jpg campos=-538.8,1.2,-210.4 look=-541.6,1.2,-220.0 fov=83.2
```

Bron per beeld (Mapillary, CC BY-SA 4.0, opname 2018-09-04; origineel niet in de repo; poses uit `meta-diepenring.json`): 1396138807428066, 906036030244534 (34-3), 941113206706348, 549301539392948, 285539059968934 (34-15/poort), 473177920594417 (31).
