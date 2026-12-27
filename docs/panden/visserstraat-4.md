# Visserstraat, plak 4: nr. 58a, 58/60, 62, 64 (zuidwand) en 51, 53, 55/57 (noordwand)

Script `scripts/bake/visserstraat-4.mjs` → `public/models/visserstraat-4.glb`: zeven gevelknopen (`v58a-voor`, `v58-voor`, `v62-voor`, `v64-voor`, `v51-voor`, `v53-voor`, `v55-voor`), 2,4k driehoeken, 83 kB. Geen van de zeven BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Zuidwand (even, gevels kijken naar het noorden; links = oost): 58a → 58/60 → 62 → 64 (westwaarts). Noordwand (oneven; links = west): 55/57 → 53 → 51 (oostwaarts).
Identificatie: Mapillary-poses liggen 2–3 m naast de straat; de volgorde is gecontroleerd met footprint-overlays op de foto's (`dz=2` in de standpunten corrigeert).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `v58a-voor` | 0014100010921016 (56, 56a, 56b, 58a; 1930) | smal: begane grond wit met zwarte tegelplint en winkelruit, erboven baksteen met smalle witte ramen | 4,38 m | Mapillary 264620515345946, schuin; asverdeling geschat |
| `v58-voor` | 0014100010928108 (58, 60, Westerkade 7; 1930, 11,97 m) | luifelflat: teruggelegen winkelpui, brede lichte betonnen balkonbak, daarachter baksteen met grote glazen erker | 5,59 m | Mapillary 264620515345946 + 965966174200484, schuin; bovenste laag en kroonlijst geschat |
| `v62-voor` | 0014100010907028 (gem. monument, 1679) | witte puntgevel, zwarte deur met bovenlicht, twee hoge ramen, raam in de top, muurankers | 4,16 m | Commons 'Visserstraat 62.jpg' (frontaal): **gezien** |
| `v64-voor` | 0014100010907027 (1915) | rode baksteen, deur met boogvak links, hoog raam rechts, rond raampje boven | 5,28 m | Mapillary 965966174200484 + Commons 62 (buurpand); verdeling geschat |
| `v51-voor` | 0014100010916340 (1915) | rode baksteen, breed raam beneden met witte lateiband, boven twee dubbele ramen | 5,55 m | Mapillary 264620515345946 (schuin) |
| `v53-voor` | 0014100010928107 (1932, winkel) | moderne glazen gevel met donkere stalen kozijnen en grijze metalen borstwering | 7,47 m | Mapillary 965966174200484 en 264620515345946; kozijnverdeling geschat |
| `v55-voor` | 0014100010935108 (55, 57; rijksmonument 18729, ±16e eeuw) | crème stuc begane grond, oude baksteen erboven, puntgevel met vlechtingen | 8,86 m | Mapillary 965966174200484 (schuin, nat); 57 (westelijke helft) niet gezien |

Opschriften: geen (geen leesbaar bord op de foto's; Amac bij 58/60 niet gebouwd: huidige pui niet gezien).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon | --schaduw --wit <vak>] [--wb <vak>]`)
| Pand | Foto | Meetvak | Modus | wit/wb-vak | **hex** |
|---|---|---|---|---|---|
| 58/60 baksteen | Mapillary 264620515345946 (zon, muur in schaduw) | 1760,40,40,50 | `--schaduw --wit` | **1590,80,14,180** (witte stijl erker, zelfde schaduw; anker #afb8c6) | **#684435** |
| 58/60 balkonbak | idem | 1648,300,100,60 | `--schaduw --wit` | idem | **#ecd0b8** |
| 58a begane grond | idem | 1395,640,25,60 | `--schaduw --wit` | idem | **#d9c0a6**; baksteen erboven = 58/60 (geschat) |
| 62 pleister | Commons Visserstraat 62 (bewolkt) | 520,930,300,250 | bewolkt + `--wb` | 392,1700,28,600 (deurkozijn) | **#bec8cf** (geschat) |
| 64 baksteen | Commons Visserstraat 62 (buurpand) | 1775,1300,60,600 | bewolkt | geen | **#976554** (geschat; Mapillary natte foto gaf #91726b) |
| 51 baksteen | Mapillary 264620515345946 (zon) | 595,300,30,100 | `--zon` | geen (kozijnen overbelicht) | **#524040** |
| 53 band | Mapillary 965966174200484 (bewolkt) | 580,150,60,150 | bewolkt | geen | **#a0a6a9** (geschat) |
| 55/57 stuc / baksteen | idem | 80,540,40,180 / 15,170,80,100 | bewolkt (onderbelicht) | geen | **#b4ae9a** / **#4f443d** (geschat: donkere natte foto) |
Geschat zonder meting: kozijnen (wit #e9e4d6, donker #2c3434), daken, plinten, stalen kozijnen 53.

## Gezien vs geschat
**Gezien:** 62 frontaal (alle maten); 58/60, 58a, 51, 53, 55 schuin (volgorde, balkonbak, erker, lateiband). **Geschat:** ramenverdeling van 58a, 51, 53, 55/57 en 64, bovenste laag 58/60, alle daken.

## Standpunten

```standpunten
1 mapillary:264620515345946 dz=2.5 dx=-1
2 mapillary:965966174200484 dz=2
3 mapillary:347029576942462 dz=2.5 dx=-1
```

## Rondes
Ronde 1: poses 2–3 m te noordelijk (camera stond in 53) → `dz`/`dx` in de standpunten; model niet veranderd. Eén extra run met dezelfde 3 standpunten. Vorm klopt (volgorde, hoogtes, puntgevel 62). Grootste verschil: 58/60-pui en 53-kozijnen vereenvoudigd.

## Spawn (poort 5173; `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Zuidwand 58a–64 vanaf het westen: `?campos=-502.3,1.6,27.8&look=-493.6,1.75,23.0&fov=55`
- 62/64 en 55/57/53 vanaf het oosten: `?campos=-508.4,1.6,30.5&look=-499.7,1.9,25.4&fov=51`
