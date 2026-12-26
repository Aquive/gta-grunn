# Gedempte Zuiderdiep, plak 5: nr. 46, 40, 38, 36, 34 en 32 (zuidwand, westelijk van de Herestraat)

Script `scripts/bake/gedempte-zuiderdiep-5.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/gedempte-zuiderdiep-5.glb`: zes gevelknopen
(`zd46-voor`, `zd40-voor`, `zd38-voor`, `zd36-voor`, `zd34-voor`, `zd32-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`; `herestraat-3.mjs` noemt 0014100010937348 alleen in een opmerking: de rij loopt daar door).
Zuidwand (even nummers, gevels kijken naar het noordnoordwesten; links gezien vanaf de straat = oost). Volgorde van west naar oost: 46 (hoek Kleine Raamstraat) → (44 en een ander blok) → 40 → 38 → 36 → 34 → 32 (hoek Herestraat). Niet gebakken (niet in de plak): Kleine Raamstraat 3/Zuiderdiep 44, 42.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `zd46-voor` | 0014100010931340 (44, 46, 46a–e; Kleine Raamstraat 3a; 1900) | rode baksteen, vier lagen met witte kozijnen, zwarte luifelpui (Yanagi, Zizi Coffee) | 6,9 m | alleen de westzijgevel op Mapillary 805763297032303 (2020); voorgevel **geschat** |
| `zd40-voor` | 0014100010941707 (40; 1850, verhoogd 1928; RCE 485587) | donkerbruine baksteen op grijze souterrainband, crème portaal met trap en ijzeren leuning (links), serre met gebrandschilderd raam (rechts), twee lagen ramen met crème omlijsting en siertegels | 8,3 m | Mapillary 913823685844634 (2020-06-27), 1969289716568885 |
| `zd38-voor` | 0014100010927662 (38; 1880, gem. monument) | donkerbruine baksteen, vier assen in drie lagen, hoge witte kozijnen, witte schelpkappen, witte boogomlijsting rond de donkergroene deur, ijzeren hekwerk | 8,0 m | Mapillary 835877100643140 (2020-06-24, dichtbij), 913823685844634 |
| `zd36-voor` | 0014100010906556 (36, 36a, 36b; 1902, gem. monument) | roodbruine baksteen, drie lagen witte kozijnen, houten pui met groene luifel en uithangbord (Da Carlo) | 7,5 m | Mapillary 1969289716568885 (2020-05-23), 835877100643140, 913823685844634 |
| `zd34-voor` | 0014100010958791 (34, 34a; 1895, gem. monument) | crème stucgevel met pilasters over vier lagen, ijzeren balkon, donkere pui met neonbord Barber/Salon | 7,2 m | Mapillary 1969289716568885 (schuin, zon van achter), 835877100643140 |
| `zd32-voor` | 0014100010937348 (32, 32-1; Herestraat 91b; 1895, gem. monument) | blauwgrijze/donkere stucgevel met banden, vier lagen, smalle ramen in lichte omlijsting, pui Mystro Telecom | 7,3 m | Mapillary 297423018493799 en 624694728692869 (2018-09-04, ver, ±26°) |

Opschriften: **YANAGI** (foto 2020 en OSM), **Da Carlo** (OSM + luifel/uithangbord foto's mei 2020; juni 2020 hing er 'De Hollandsche Fruitwinkel' aan de pui: de OSM-naam is recenter), **Barber/Salon** (neonbord foto 2020; OSM 'Amoeri' = BAG-import 2014), **MYSTRO TELECOM** (foto 2018, OSM). Zizi Coffee (OSM, nr. 46) niet geplaatst.

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0; `.cache/mapillary/img`): 913823685844634 (2020-06-27 17:20), 835877100643140 (2020-06-24 10:45), 1969289716568885 (2020-05-23 15:42), 805763297032303 (2020-06-24 10:45, hoek Kleine Raamstraat), 297423018493799 en 624694728692869 (2018-09-04 12:44). Geen Street View; geen Commons-foto's (de Commons-foto's 'Gedempte Zuiderdiep 43/45/39' zijn de noordwand).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--schaduw|--bewolkt]`)
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 40 baksteen | Mapillary 913823685844634 (bewolkt) | 1846,380,22,140 | bewolkt | geen | **#5a504d** (geschat: bewolkt) |
| 38 baksteen | Mapillary 835877100643140 (zon, gevel in de schaduw) | 1738,420,50,300 (controle 913823685844634 1498,300,26,160: #616064, met wit in het vak) | `--schaduw` | geen | **#8b7e7b** |
| 36 baksteen | idem | 1670,120,22,280 | `--schaduw` | geen | **#8f7b74** |
| 34 stuc | Mapillary 1969289716568885 (zon van achter) | 1448,10,35,150 | `--schaduw` | geen (crème is niet neutraal) | gemeten #ffffde = **geklipt** (te licht voor de schaduwhex); gebruikt **#f4f0d6** |
| 32 stuc | Mapillary 297423018493799 (zon, schaduwgevel) | 1228,285,130,40 (de wandband boven de pui) | `--schaduw` | geen | **#4b4855** (andere foto 1969…: #776e68 op een pilaster, niet gebruikt) |
| 46 baksteen | Mapillary 805763297032303 (westgevel in diepe schaduw) | vier vakken (o.a. 1993,140,35,90; 1853,260,30,120) | `--schaduw` | geen | **#8f7b74 = nr. 36, GESCHAT**: de vier metingen geven bijna zwart-grijs (#3f2e2c…#4d4745, L ≤ 0,27) door onderbelichting: niet bruikbaar |
Geschat (niet gemeten): crème omlijsting 40 (#e2d6a8), grijze souterrainband (#767a7c), witte kozijnen (#ece9e0), pui-kleuren (36: #5b2a22), luifel (#6e8a55), lichte omlijstingen 32 (#bfbcc2), daken (#4a4b50).

**Herijking `--schaduw` (coördinator, 25-12 23:50):** de hexen met modus `--schaduw` in de tabel hierboven (38, 36, 34 en 32 (en de metingen bij 46)) kunnen te licht zijn; foto, vak en wb-vak (geen) staan in de tabel zodat ze opnieuw te rekenen zijn. Mapillary-JPEG's zijn sRGB (geen ICC-omzetting nodig).

## Gezien vs geschat
**Gezien:** 40 (portaal, serre, ramen), 38 (assen, kappen, deur), 36 (ramen, pui, luifel, uithangbord), 34 (pilasters, balkon, borden), 32 (banden, ramen, pui; ver).
**Geschat:** 46 volledig (alleen de westzijgevel gezien; geen foto van de voorgevel), aantal assen van 36 (4), 34 (4) en 32 (3), alle hoogtes van de bovenste laag/daken, alle dakvlakken (hoogtes uit BAG), kleuren van 46 en 34, kozijnkleuren.

## Standpunten

```standpunten
1 mapillary:913823685844634 dx=0 h=2.0
2 mapillary:1969289716568885 dx=0 h=2.0
3 mapillary:297423018493799 dx=0 h=2.0
```

## Herijking schaduwmuren (2026-12-26, fix-herijk)
38 (#8b7e7b), 36 (#8f7b74), 32 (#4b4855) en 46 (= 36, geschat) blijven staan: **geschat (oude schaduwregel)**. Voor 38/36 is op Mapillary 835877100643140 geprobeerd het witte kozijn van de eerste verdieping van 36 als anker te nemen: twee vakken op dezelfde jamb (1588,260,6,100 en 1590,200,5,150) geven anker L 0,60 en 0,75 en daarmee #a38a7a en #7f6a5d voor 36: een factor 1,8 verschil, dus geen betrouwbaar anker (smalle lijst, weerkaatsing van de blauwe lucht, h 253-262°). Voor 32 (foto 297423018493799) en 34 (stuc, klemt) is geen wit kozijn in dezelfde schaduw gezocht/gevonden.
