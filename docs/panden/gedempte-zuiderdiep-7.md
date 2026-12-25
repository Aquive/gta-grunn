# Gedempte Zuiderdiep, plak 7 (Weeva 8-10, Oosterstraat 71, ZD 3, 5, 9a, BAG 0014100010941745)

Script `scripts/bake/gedempte-zuiderdiep-7.mjs` → `public/models/gedempte-zuiderdiep-7.glb`: zes gevelknopen (`zd8-10-voor`, `oo71-voor`, `zd3-voor`, `zd-x41745-voor`, `zd5-voor`, `zd9a-voor`), 9,5k driehoeken, 149 kB, glb-coplanar 1,13 m². Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in placements.json, scripts/bake, docs/panden). Oostkop van de Gedempte Zuiderdiep bij de Rademarkt: Weeva/Martini Hotel (even kant, gevel kijkt naar het noordwesten, links = noordoost), de oneven westwand (gevels kijken naar het zuidoosten, links = zuidwest) 9a → 5 → 3 → 41745, en Oosterstraat 71 op de hoek (links = west).

## BAG ↔ gevel
| Knoop | BAG | Adres | Gevel | Gezien / geschat |
|---|---|---|---|---|
| `zd8-10-voor` | 0014100010953684 | ZD 8, 8-10, 10 / Rademarkt 5a (Weeva, Martini Hotel; gem. monument 1850, ANNO 1874) | 41,84 m, donkerrode baksteen, witte kroonlijst, 15 assen, 3 lagen links / 4 rechts, grijsgroene pilasters, gestreepte luifels, bord WEEVA | schuin gezien (Commons 2013); assen op ritme geschat |
| `oo71-voor` | 0014100010920591 | Oosterstraat 71 (Four Rose's; rijksmonument 18607) | 6,39 m, rode baksteen, 2 lagen witte ramen, oker houten pui | gezien (Commons 2013) |
| `zd3-voor` | 0014100010923281 | ZD 3, 3a, 3b (De Oude Wacht, 1935) | 9,57 m, rode baksteen, 4 lagen, erker, luifels | schuin gezien (Mapillary 2020); pui geschat |
| `zd-x41745-voor` | 0014100010941745 | **geen adres in BAG** (tussen 3 en de Oosterstraat, 1800, geen verblijfsobject) | 10,84 m, bruinrode baksteen, 2 lagen, gele luifels, groene deur | schuin gezien; rechterhelft geschat |
| `zd5-voor` | 0014100010920603 | ZD 5 (Proeflokaal 't Kelderke, 1915) | 4,46 m, olijfgroen stuc, 3 lagen | van ver gezien; assen geschat |
| `zd9a-voor` | 0014100010941770 | ZD 9a, 9d, 9k (wonen, 1850) | 8,87 m, rode gevel, vier lagen | **geen foto**: geheel geschat (kleur van het rode buurpand) |

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons: '20130420 Gedempte Zuiderdiep 8-10 (vm Hotel WEEVA - Martini Hotel) Groningen NL.jpg' (2013-04-20, CC BY-SA 3.0), 'LG-Groningen- Oosterstraat 71.JPG' (2013-09-08, CC BY-SA 3.0 nl); coördinaten/categorie gecontroleerd (Groningen). Mapillary (CC BY-SA 4.0): 313856513567906 (2020-06-26 10:51), 547262029595119, 1133051053867053, 171918188179324, 198264208781916. Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --zon [--wb <vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak | hex in script |
|---|---|---|---|---|---|
| Weeva baksteen | Commons Weeva (1280×768) | 881,345,20,50 | `--zon` | 905,330,3,85 (wit kozijn, zelfde zon); controle 850,244,40,6 → #6e5c52 | **#6f5c53** |
| Weeva hotelpilaster | idem | 410,420,10,30 | `--zon` | idem | **#7b7c7a** |
| Weeva kroonlijst | idem | 905,232,50,10 | `--zon` | idem | **#a0998e** (donkerder dan het oog: strookje met schaduw, niet bijgesteld) |
| Oosterstraat 71 baksteen | Commons Oosterstraat 71 | 560,420,40,30 | `--zon` | 650,430,5,85 (wit kozijn) | **#7d6160** (zonder wb #a98074 roze; hoekvak 560,480,17,30: #b37e7b niet gebruikt) |
| Oosterstraat 71 pui | idem | 600,520,25,8 | `--zon` + wb | idem | **#825127** (7 % overbelicht: geschat) |
| 3 baksteen | Mapillary 313856513567906 | 1568,375,95,80 | `--zon` | 1693,512,14,88 (wit kozijn, zelfde zon) | **#705c56** |
| 41745 baksteen | idem | 1680,340,35,25 | `--zon` | idem | **#6a5c58** |
| 5 stuc | idem | 1420,445,25,60 | `--zon` | idem | **#737461** (klein vak) |
| 9a (buur, rood) | Mapillary 547262029595119 | 1335,290,50,70 | `--zon` | 1300,247,14,85 | **#856b62 geschat** (buurpand, niet 9a zelf) |
Geschat: kozijnen/lijsten (wit/crème), luifelkleuren, plint oost, dakkleuren (BAG), bordkleuren, pilasters buiten het hotel.

## Gezien vs geschat
**Gezien:** massa, kleur en gevelritme Weeva; Oosterstraat 71 (pui, twee lagen); 41745/3 (bakstenen vlakken, luifels, erker). **Geschat:** aantal assen 3/5/9a/41745, rechterhelft 41745, 9a volledig, dakvormen, achtergevels, zijgevels (Oosterstraat-zijde, Rademarkt).

## Standpunten
```standpunten
1 foto:straatref/commons/27834037.jpg campos=245.4,1.7,418.5 look=285,7,413 fov=40
2 mapillary:313856513567906
3 foto:straatref/commons/28193077.jpg campos=296,1.7,382 look=289.5,5,369 fov=45
4 mapillary:171918188179324
```

## Rondes en kosten
Ronde 1 (4 standpunten) + één kleine verbeterronde: luifels waren achterwaarts gewikkeld (alleen zijdriehoeken zichtbaar) → gedraaid; standpunt 3 stond in het pand → verplaatst. Vorm verder in orde (Weeva kloppend in lengte en rooilijn; Oosterstraat 71 hoogte en pui goed). Kosten: 9,5k driehoeken, 149 kB, +0 draw calls (luifels als `pleister`), glb-coplanar 1,13 m².

## Spawn (`&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Weeva: `?campos=245.4,1.7,418.5&look=285,7,413&fov=40`
- 41745/3/5/9a: `?campos=287.4,1.3,383.9&look=262,5,392&fov=60`
- Oosterstraat 71: `?campos=296,1.7,382&look=289.5,5,369&fov=45`
