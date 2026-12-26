# Gedempte Zuiderdiep, plak 6 (28, 30-2, 30, Albert Heijn-blok)

Script `scripts/bake/gedempte-zuiderdiep-6.mjs` → `public/models/gedempte-zuiderdiep-6.glb`: zeven gevelknopen (`zd28-voor`, `zd30-2-voor`, `zd30-voor`, `zd-ahtoren-voor`, `zd12a/b/c-voor`), 5,4k driehoeken, 115 kB, glb-coplanar 3,97 m². Zuidwand van de Gedempte Zuiderdiep bij de Herestraat; gevels kijken naar het noordnoordwesten, links = oost.
**Overgeslagen:** Herestraat 89 (BAG 0014100010941736) was al gebakken (`herestraat-3`).

## BAG ↔ gevel
| Knoop | BAG | Adres | Gevel | Gezien / geschat |
|---|---|---|---|---|
| `zd28-voor` | 0014100010920573 | ZD 28 (Nice Mood, 'Girley fashion'-bord) | 6,5 m, crème stuc, witte pui met luifel, dakkapel | schuin gezien (46°), assen geschat |
| `zd30-2-voor` | 0014100010932604 | ZD 30-2 (VastgoedKeukens) | 6,58 m, zandkleurig stuc, 3 boogramen, gele baksteenpijler | schuin gezien; tweede laag/dak geschat |
| `zd30-voor` | 0014100010927692 | ZD 30 / Herestraat 80 (vm. Dagblad van het Noorden, 1960) | 10,16 m, drie lagen lichte baksteen, grote witte kozijnen, houten delen op de begane grond | schuin gezien; assen geschat; Herestraat-zijde niet gemaakt |
| `zd-ahtoren-voor` | 0014100010917776 (geen adres, 1999) | Albert Heijn-toren | 7,0 m, 18 m hoog, baksteen + glaslint | gezien (grazend); detail geschat |
| `zd12a/b/c-voor` | 0014100010904049 | ZD 12 / Prinsenstraat (AH Service Center, 2000) | drie gevelstukken (5,95 / 10,64 / 9,9 m) | gezien (Mapillary 2020); overkraging van het bovenvolume niet gemaakt |

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0): 200201715271165 (2020-06-24 12:45), 523575761973826, 542619173392916 (2020-05-05 20:29, lage zon, onscherp), 694814125251745 en 302223788201297 (2020-07-05/06-10). Wikimedia Commons: 'Herestraat 82.jpg' (2012) en 'Herestraat 84.jpg' (2017) alleen ter oriëntatie. Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--schaduw|--zon|--bewolkt] [--wb <vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak | hex in script |
|---|---|---|---|---|---|
| 30 baksteen | Mapillary 200201715271165 | 1839,143,110,220 | `--schaduw` (noordgevel, zonnige foto 12:45) | 1682,40,12,200 (wit kozijn, zelfde schaduw) | #ffffff **geklipt** → gebruikt #f2f0ec (geschat; foto lichter dan het spel in de schaduw haalt) |
| 30 houten delen | idem | 1790,500,70,400 | `--schaduw` | idem | #beb1a3 |
| 30-2 stuc | idem | 1230,585,150,40 | `--schaduw` | idem | #ffe3b8 (R geklipt: geschat) |
| 28 stuc | idem | 1155,500,36,58 | `--schaduw` | idem | #c3b6a7 |
| 28 pui wit | idem | 1127,700,80,90 | `--schaduw` | idem | #fff3d1 geklipt → #f2eee2 (geschat) |
| AH baksteen | Mapillary 694814125251745 | 1002,300,200,146 | `--bewolkt` | 658,1156,175,58 (wit zebrapad; ander licht dan de muur: geschat) | #887a6e |
| AH natuursteen | idem | 819,519,220,102 | `--bewolkt` | idem | #6f716f |
Geschat (niet gemeten): witte kozijnen (#f2f2f2), gele baksteenpijler 30-2, glas, daken (BAG-dakkleur), luifelkleuren, neonbord-kleuren, AH-blauw. De tool geeft voor schaduwgevels vaak een geklipte hex; die zijn als geschat gemarkeerd, niet op het oog bijgesteld.

## Gezien vs geschat
**Gezien:** volgorde, breedtes (BAG), kleur en grove indeling van 28/30-2/30; AH-volume met ribbon-ramen en natuurstenen sokkel. **Geschat:** aantal ramen en hoogtes van de verdiepingen (schuin beeld), dakkapel 28, tweede raamrij 30-2, alle daken, AH-toren (detail), geen zijgevels.

## Standpunten
```standpunten
1 mapillary:200201715271165
2 mapillary:694814125251745
3 mapillary:302223788201297
```

## Rondes en kosten
Ronde 1 (3 standpunten, referentielicht): volgorde, breedtes en kleur kloppen globaal; geen verbeterronde voor de vorm nodig. Kosten: 5,4k driehoeken, 115 kB, +0 draw calls, glb-coplanar 3,97 m².

## Spawn (poort 5173; `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 28, 30-2, 30 vanaf het westen: standpunt 1 = Mapillary 200201715271165 (≈ `?campos=154.9,2.4,477.9&look=175,5,476&fov=60`)
- AH-blok: Mapillary 694814125251745 (≈ `?campos=231.7,1.8,439.8&look=248,5,438&fov=60`)

## Herrekenen (aanvulling 25-12 23:50)
`--schaduw` is in herijking. Gebruikt voor 30, 30-2 en 28 (foto Mapillary 200201715271165, vakken 1839,143,110,220 / 1790,500,70,400 / 1230,585,150,40 / 1155,500,36,58, wb-vak 1682,40,12,200, schaduw); de hexen van 30 en 30-2 zijn geklipt en dus 'geschat', 28 (#c3b6a7) moet bij herijking opnieuw. Alle foto's zijn sRGB zonder eigen ICC-profiel (gecontroleerd).

## Herijking schaduwmuren (2026-12-26, fix-herijk)
Opnieuw gemeten met het witte anker: `node scripts/fotokleur.mjs .cache/mapillary/img/200201715271165.jpg <vak> --schaduw --wit 1682,40,12,200` (wit kozijn in dezelfde schaduw; anker L 0,81, niet geklipt).

| pand | oud | nieuw | vak |
|---|---|---|---|
| 30 baksteen | #f2f0ec (geschat, klemde) | **#dfc7ac** | 1839,143,110,220 |
| 30 houten delen | #beb1a3 | **#948475** | 1790,500,70,400 |
| 30-2 stuc (ook luifelblok) | #ffe3b8 (geschat) | **#c2a482** | 1230,585,150,40 |
| 28 stuc (ook dakkapel) | #c3b6a7 | **#978878** | 1155,500,36,58 |
| 28 pui wit | #f2eee2 | ongewijzigd, **geschat (oude schaduwregel)** | 1127,700,80,90 meet #ccae8f: onder het anker, dus de pui zit in luifelschaduw of weerkaatst geel; geen betrouwbare meting |

GLB opnieuw gebakken.
