# Akerkstraat, plak 2: nr. 8, 10, 12, 14 (westwand) en 5, 7 (oostwand)

Script `scripts/bake/akerkstraat-2.mjs` (hulpjes `scripts/bake/huisKit.mjs`, `merk.mjs`) → `public/models/akerkstraat-2.glb`: zeven gevelknopen
(`as8-oost`, `as10-oost`, `as12-oost`, `as14-oost`, `as5-west`, `as7-west`, `as7-noord`) op zes BAG-panden; ~7,2k driehoeken (letters/neon ~2,4k), 139 kB, dezelfde materiaalgroepen (+0 draw calls); `node scripts/glb-coplanar.mjs`: ~0 m².
Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `public/models/placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).
De Akerkstraat loopt noord-zuid. Westwand (even): gevels kijken naar het **oosten**, links gezien vanaf de straat = zuid. Oostwand (oneven): gevels kijken naar het **westen**, links = noord.

**Hoekpanden:** Akerkstraat 7 (0014100010935102, 4,90 × 9,22 m) is het laag gebouwde noordelijke hoekpand van de oostwand: westgevel = straatzijde, noordgevel (HEYKENS) kijkt naar het kruispunt; de oost- en zuidzijde grenzen aan binnenterrein en nr. 5 (niet gebakken). Akerkstraat 14 (0014100010942203; ook Lutkenieuwstraat 9n/15a) is een vrijstaand-achtig hoekpand van 6,42 (oost) × 11,63 m (noord): alleen de oostgevel is gebakken (de noordgevel is niet gezien). Akerkstraat 12 (0014100010913993): oostgevel = straatzijde; de noordzijde (8,9 m) is niet gezien.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `as8-oost` | 0014100010949396 (Akerkstraat 8, 8a; 1860) | donkere baksteen, hoge witte ramen met zwarte roeden, twee zwarte deuren met bovenlicht en een groot raam met vitrage | 7,65 m | Mapillary 463832818037990 (2020), 2599110653727233 (2021): deuren/raam gezien, bovenverdiepingen geschat |
| `as10-oost` | 0014100010949389 (Akerkstraat 10; 1923) | winkelpui met wit kozijn en bovenlichtroeden op een donkere plint, zwarte deur, baksteen erboven | 5,03 m | Mapillary 1772457276258454 (2021, rechterrand): pui gezien, boven geschat |
| `as12-oost` | 0014100010913993 (Akerkstraat 12; 1930) | bruinrode baksteen op een grijze tegelplint (2,9 m), groot winkelraam, twee marineblauwe deuren, witte luifelrand, oranje uithangbord Thuisbezorgd.nl (Hub Groningen) | 7,65 m | Mapillary 218982920046174, 790639644983520 (2021), 874177589829709, 493435772090630 (2020): pui, tegels, deuren, bord gezien; ramen boven schuin gezien (geschat) |
| `as14-oost` | 0014100010942203 (Akerkstraat 14, 14a; 1890) | baksteen met hoge witte boogramen en baksteenbogen, ronde zwarte muurankers, cementplint, boogdeur | 6,42 m | Mapillary 790639644983520 (2021, rechts), 493435772090630, 176869487657254 (2020): gezien, verdeling geschat |
| `as5-west` | 0014100010942200 (Akerkstraat 5, 5-2; 1860) | baksteen met zwarte garagedeur in een boogopening met wit meerruits raam erboven, zwarte deur en boogramen met witte omlijsting | 8,13 m | Mapillary 2599110653727233, 463832818037990: garage en deur gezien; ramen geschat |
| `as7-west` | 0014100010935102 (Akerkstraat 7; 1947) | laag baksteenpand, twee lagen, witte ramen en deur | 4,90 m | geschat (alleen schuin gezien) |
| `as7-noord` | idem | witte dubbele deur, geel bord **HEYKENS**, ramen | 9,22 m | Mapillary 317767353058019 (dashcam 2021-04-20): bord en deuren gezien; rest geschat |

Opschriften: **HEYKENS** (geel bord, zwarte letters, dashcam 2021-04-20; kleine tweede regel niet gelezen) en uithangbord **Thuisbezorgd.nl** op nr. 12 (oranje, witte letters; 2021). De Hub-Groningen-folie op de deur is niet nagebouwd.

## Gezien vs geschat
- **Gezien**: pui, plint, deuren en kleuren van nr. 12 en 10; de garagedeur en deuren van nr. 5; de twee deuren en het raam van nr. 8; ramen, bogen en plint van nr. 14.
- **Geschat**: alle daken, zijkanten en bovenverdiepingen van 8/10/5/7, de volgorde van assen op de verdiepingen, de baksteenkleur van nr. 10 (= nr. 8) en nr. 7 (= nr. 5), alle witte/zwarte onderdelen.
- **Let op, niet gebakken:** Akerkstraat 14 noordgevel en 12 noordzijde (geen foto).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--wb <vak>]`, alle foto's bewolkt → fotogemiddelde = **geschat**)
Foto's alleen in `.cache/panden/akerkstraat-1/ref/` (gitignored). Telefoon = Mapillary 2020-07-08 (warm), dashcam = 2021-06-22 (koel).
| Pand | Foto | Meetvak (px) | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 12 baksteen | dashcam 218982920046174 | 940,10,50,90 (muur boven de luifelrand) | bewolkt + wb | 1445,250,14,300 (witte deurstijl; factoren 1,14 / 0,98 / 0,84) | **#80534e** |
| 12 tegelplint | idem | 1310,170,110,300 | bewolkt + wb | idem | **#6d6562** |
| 10 plint (donkere baksteen) | dashcam 1772457276258454 | 1330,560,140,100 | bewolkt + wb | 1458,150,35,300 | **#5e5c5b** |
| 8 en 10 baksteen | telefoon 463832818037990 | 1719,761,117,260 (muur rechtsonder, schaduwkant) | bewolkt, geen wb | – | **#6c5444** (nr. 10 gelijk gesteld: geschat) |
| 5 en 7 baksteen | telefoon 463832818037990 | 219,161,160,175 (muur linksboven) | bewolkt, geen wb | – | **#907d73** (nr. 7 gelijk gesteld: geschat; dashcam met wb #544440/#725b4f: te donker t.o.v. de telefoon) |
| 14 baksteen | dashcam 790639644983520 | 1815,200,40,450 (rechterrand, in schaduw) | bewolkt + wb | 1633,260,36,350 | **#60514c** |
| 14 plint | idem | 1600,720,100,50 | bewolkt + wb | idem | **#7e7f75** (groenig, kan mos/stoep bevatten) |
| witte kozijnen, zwart, marine, dak | – | – | – | – | `ece8de`, `25272b`, `1f2740`, `606068`: **geschat** |
**Spreiding:** de dashcam (koel, donker) en de telefoon (warm, lichter) geven voor hetzelfde type muur 0,1–0,15 L verschil; dat is niet gladgestreken. Nr. 12 en 14 zijn alleen op de dashcam gemeten, de andere op de telefoon. Beoordeeld in `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0): 218982920046174, 790639644983520, 1772457276258454, 2599110653727233, 117250517245585, 775190883146065 (dashcam 2021-06-22), 317767353058019, 129567272474421 (dashcam 2021-04-20), 874177589829709, 463832818037990, 493435772090630, 176869487657254, 520614232293302 (telefoon 2020-07-08). Geen Street View; geen bruikbare Commons-foto's (Commons 'A-Kerkstraat 2' = gasthuis Lutkenieuwstraat, andere plek).

## Straatdek
Ongewijzigd (klinkers in visgraat met grijze goot, zie plak 1).

## Rondes
r1: eerste bak + 3 vergelijkingen met Mapillary-poses van 2020-07-08: de SfM-positie ligt in de smalle straat 1–7 m naast het wegdek (camera in een muur bij dx = −1,5), daarom r2 met dx/dz-correcties (874177589829709: dx = −4, dz = 7; 463832818037990: dx = −6). Vormen sluiten aan: pui, plint, deuren en uithangbord van 12, garagedeur van 5, het café van 6 (zie plak 1) en het HEYKENS-bord. Resterend verschil: erker boven de pui van 12 niet nagebouwd; baksteen 8/10 oogt olijfbruin (gemeten schaduwmuur op de telefoon, tint 55°) terwijl de foto roder oogt; nr. 7 noordgevel in schaduw (noordmuur) en donker.

## Spawn-URL's
Het ongetrapte spel, poort 5173 (5476 in de worktree); voor kleur `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`:
- as8-oost (7.7 m): `?campos=-285.2,1.7,248.3&look=-288.4,4.0,249.3&fov=70`
- as10-oost (5.0 m): `?campos=-287.1,1.7,242.3&look=-290.3,4.0,243.3&fov=70`
- as12-oost (7.6 m): `?campos=-288.5,1.7,236.5&look=-291.8,4.0,237.1&fov=70`
- as14-oost (6.4 m): `?campos=-287.5,1.7,229.1&look=-290.7,4.0,228.1&fov=70`
- as5-west (8.1 m): `?campos=-287.2,1.7,244.3&look=-283.9,4.0,243.5&fov=70`
- as7-west (4.9 m): `?campos=-288.8,1.7,236.7&look=-285.5,4.0,236.0&fov=70`
- as7-noord (9.2 m): `?campos=-282.1,1.7,228.8&look=-281.3,4.0,232.1&fov=70`

## Standpunten
```standpunten
1 mapillary:874177589829709 h=1.6 dx=-4 dz=7
2 mapillary:463832818037990 h=1.6 dx=-6
3 mapillary:520614232293302 h=1.6 dx=-5.6
```
