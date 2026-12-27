# Visserstraat, plak 5: nr. 68, 70, 72-80, hoekpand Hoge der A 35 (zuidwand) en 63, 61 (noordwand)

Script `scripts/bake/visserstraat-5.mjs` → `public/models/visserstraat-5.glb`: zeven gevelknopen (`v68-voor`, `v70-voor`, `v72-voor`, `v35-voor` = Visserstraat-zijde van Hoge der A 35, `v35-west` = Hoge der A-zijde, `v63-voor`, `v61-voor`), 5,3k driehoeken, 111 kB. Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, ook `hoge-der-a-*`).
Zuidwand (even; links = oost): 68 → 70 → 72-80 → Hoge der A 35 (westelijkst, hoek). Noordwand (oneven; links = west): 63 → 61.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `v68-voor` | 0014100010942209 (1915, 5,28 m) | laag wit pand, zwarte plint, groot raam, zwarte overstekende goot met consoles | 5,92 m | Mapillary 377000860336352 (schuin); raam/deur geschat |
| `v70-voor` | 0014100010935125 (1904, 9,33 m) | wit geschilderde baksteen, zwarte plint, drie lagen smalle ramen | 4,36 m | Mapillary 1632264067163377, 781694659204054 (schuin) |
| `v72-voor` | 0014100010949406 (72-80; 1915) | rode baksteen, drie lagen hoge ramen, twee witte deurportalen met groene deuren | 8,08 m | Mapillary 1632264067163377, 3832123700175126; verdeling geschat |
| `v35-voor` / `v35-west` | 0014100010942210 (Hoge der A 34, 35, 35a; rijksmonument 18530) | hoekpand, baksteen met witte omlijsting en forse kroonlijst; Hoge der A-zijde vier assen met boogvensters en deur 35a, Visserstraat-zijde vijf hoge ramen | 13,99 m / 8,97 m | Commons '20100806 Hoge der A 35-35A' (frontaal, **gezien**), Mapillary 3832123700175126 (Visserstraat-zijde, schuin, ramen geschat) |
| `v63-voor` | 0014100010956489 (Vishoek 1a, Visserstraat 63; gem. monument) | crème-roze stuc, grijze plint, groot raam, zwarte deur, smalle ramen | 10,83 m | Mapillary 3832123700175126 (schuin); asverdeling geschat |
| `v61-voor` | 0014100010921042 (gem. monument, 1650) | smal stucpand, zelfde stuc als 63 | 4,00 m | idem; **geheel geschat** |

Opschriften: geen. (Hoge der A is gedeeltelijk al gebakken, maar niet dit pand: BAG 942210 stond niet in `hoge-der-a-*`.)

## Gemeten kleuren
| Pand | Foto | Meetvak | Modus | wit/wb-vak | **hex** |
|---|---|---|---|---|---|
| Hoge der A 35 baksteen | Commons Hoge der A 35-35A (zon, 2010) | 478,830,34,180 | `--zon` | geen (lijsten deels overbelicht) | **#815545** |
| Visserstraat-zijde HdA 35 (niet gebruikt) | Mapillary 3832123700175126 (schaduw) | 1760,250,150,150 | `--schaduw --wit` | 1585,420,16,400 (anker #818c89) | #a5837e (zonfoto gaat voor) |
| 63 stuc | Mapillary 3832123700175126 | 230,280,80,100 | `--schaduw --wit` | **398,560,22,380** (wit deurkozijn, zelfde schaduw; anker #9ea9ae) | **#e8dbd3** (61: idem, geschat) |
| 70 wit metselwerk | Mapillary 1632264067163377 (bewolkt) | 1300,300,60,90 | bewolkt + `--wb` | **1388,410,15,200** (wit raamkozijn) | **#b1b1b3** (geschat) |
| 72-80 baksteen / groene deuren | idem | 1440,200,60,200 / 1620,680,50,100 | bewolkt + `--wb` | idem | **#716865** / **#404842** (geschat; nat beeld) |
| 68 | Mapillary 377000860336352 | 1810,300,80,200 | `--schaduw --wit` 1585,420,14,250 | klemt aan #ffffff (kozijn donkerder dan muur) | **geschat #b1b1b3** (= 70) |
Geschat zonder meting: kozijnen, daken, plinten, goot van 68.

## Gezien vs geschat
**Gezien:** Hoge der A-zijde van nr. 35 frontaal (assen, boogramen, deur); 63, 70, 72-80 en 68 schuin (hoofdindeling). **Geschat:** ramen Visserstraat-zijde HdA 35, 61 geheel, deuren 63, daken.

## Standpunten

```standpunten
1 mapillary:3832123700175126 dz=2
2 mapillary:781694659204054 dz=2
3 foto:panden/visserstraat-5/ref/hda35-43.jpg campos=-558.5,1.7,72.5 look=-547.0,5.5,60.5 fov=50
```

## Rondes
Eén ronde, drie standpunten (1 en 3 bekeken: volgorde, hoogtes en vormen kloppen; HdA 35 hoogte/kroonlijst iets vlakker dan de foto); geen verbeterronde. Camera-boom/boom in standpunt 3 hoort bij de straat.

## Spawn (`&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 63, 61 en HdA 35/72-80 vanaf de hoek: `?campos=-551.2,1.8,54.2&look=-542.6,2.4,49.2&fov=55`
- 68/70: `?campos=-535.4,1.7,45.8&look=-526.5,2.1,41.3&fov=55`
- Hoge der A 35 west: `?campos=-558.5,1.7,72.5&look=-547.0,5.5,60.5&fov=50`
