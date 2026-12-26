# Gedempte Zuiderdiep, plak 14 (103/105, 109, 113, 117, 121, 123)

Script `scripts/bake/gedempte-zuiderdiep-14.mjs` → `public/models/gedempte-zuiderdiep-14.glb`: zes gevelknopen (`zd103-voor` … `zd123-voor`).
Noordwand, gevels kijken naar het zuiden. Geen van de zes BAG-id's was eerder gebakken. Alleen de Zuiderdiep-gevels; de Nieuwstad-zijden van 103/105 (Nieuwstad 42a–56) en 113 (58a/b) zijn niet gebakken. Tussen 109 en 113 (3,5 m) ligt een klein pand (waarschijnlijk 111) zonder plak; de schil blijft staan.

| Knoop | BAG | Adres / zaak | Gevel | Gezien / geschat |
|---|---|---|---|---|
| `zd103-voor` | 0014100010932679 | 103/105 (Tainted Love Tattoo, Kledingreparatie) | 12,7 m, rode baksteen, witte banden, erkers, boogramen, pannendak | grazend (Mapillary 2020); ramen/erkers geschat |
| `zd109-voor` | 0014100010906565 | 109 | 5,0 m, baksteen met trapgevel, winkel beneden | **grotendeels geschat** (in 2020 achter steiger) |
| `zd113-voor` | 0014100010909195 | 113 | 11,5 m, klimop op grijs pleister, schilddak oranje pannen | **frontaal gezien** (Commons 2013, 67 px/m): assen en hoogtes gemeten |
| `zd117-voor` | 0014100010927667 | 117 (Veilinghuis Klinkhamer) | 11,0 m, rode baksteen, boogramen, fascia met opschrift | grazend gezien; kolommen geschat |
| `zd121-voor` | 0014100010913505 | 121 (ModieS) | 4,9 m, laag, roze pleister met gele kozijnen, leien dak met dakkapel | schuin gezien + buurpand op Commons 123 |
| `zd123-voor` | 0014100010927670 | 123 | 5,4 m, rode baksteen, gele kozijnen/fries, drie boogramen boven, mansardedak met fronton | **frontaal gezien** (Commons 2013, 137 px/m): gemeten |

Opschriften: VEILINGHUIS KLINKHAMER (fascia, 117), ModieS (etalage, 121), TATTOO (luifel, 103). Het Nieuwstad-adres Kledingreparatie-bord is niet nagebouwd.

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0): 392233568569546, 168295381891880, 3995904037166674 (2020-06-26), 2318393034958652 (2020-06-26), 312925123803673 (2020-06-26), 4212693872103514 (2020-06-26), 320182849624864.
Wikimedia Commons: *20130401 Zuiderdiep 123 Groningen NL.jpg* (Wutsje, CC BY-SA 3.0, 2013-04-01) en *20130403 Zuiderdiep 113 Groningen NL.jpg* (Wutsje, CC BY-SA 3.0, 2013-04-03); coördinaten gecontroleerd (Groningen, Gedempte Zuiderdiep). Geen Street View.

## Gemeten kleuren (`--zon`; foto's zonnig, geen ICC-profiel)
| Pand | Foto | Vak | wb-vak | **hex in script** |
|---|---|---|---|---|
| 103/105 baksteen | Mapillary 392233568569546 | 1718,60,150,150 | geen | **#5b4b4a** (109 = zelfde, geschat) |
| 113 pleister / klimop | Mapillary 4212693872103514 | 1395,650,60,250 / 1700,400,250,250 | geen | **#8d8e88** / **#29322b** |
| 113 dakpan | Commons 31221443 (2013) | 500,230,300,150 | geen | **#805e4b** |
| 117 baksteen | Mapillary 2318393034958652 | 1753,275,60,45 | geen | **#7f6161** |
| 121 pleister / leisteen | Mapillary 312925123803673 | 1758,975,185,37 / 1798,480,120,35 | geen | **#58413c** (onder de dorpel, mogelijk te donker) / **#545861** |
| 123 baksteen | Commons 31221267 (2013) | 340,1140,600,50 | **60,1300,100,120** (witte buurgevel 125, zelfde zon; factoren 1,06/0,98/0,98, rood blijft rood) | **#9b6852**, maar 7 % overbelicht → **geschat** (ondergrens; zonder wb #966954) |
| 123 leisteen | idem | 400,470,100,90 | geen | **#575756** |
Geschat: gele kozijnen/frontons van 121 en 123 (68–81 % overbelicht, #e0bc4a / #d9b64a), 109 (alles), groene luiken, luifels, schoorsteen.

## Standpunten

```standpunten
1 mapillary:168295381891880
2 mapillary:2318393034958652
3 foto:straatref/commons/31221443.jpg campos=-168,1.7,539 look=-168,3.5,524 fov=50
4 mapillary:312925123803673
```
Spawn: `?campos=-157,5.5,543&look=-157,7,525&fov=62` (103–113), `?campos=-208,5.5,539&look=-208,6,520&fov=62` (117–123), plus `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.
