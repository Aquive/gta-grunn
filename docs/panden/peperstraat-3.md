# Peperstraat, plak 3 (16, 18, 19, 20, 25)

Script `scripts/bake/peperstraat-3.mjs` (+ `peperstraatKit.mjs`) → `public/models/peperstraat-3.glb`: vijf knopen (`pe16-voor`, `pe18-voor`, `pe19-voor`,
`pe25-voor`, `pe20-voor`). ~5,8k driehoeken, 105 kB (neon/letters 0,8k), geen nieuwe materialen, +0 draw calls. glb-coplanar 0,31 m².
Rondes: 1 + 1 verbetering (spitsboogbanden van 20 braken de triangulatie; kroonlijst 18 naar `pleister`). BAG-id's waren nog niet gebakken.

## Gezien vs geschat

| Knoop | BAG | Opschrift | Gevel |
|---|---|---|---|
| `pe18-voor` | 0014100010923267 (18–18c) | geen | **Gezien, frontaal** (Commons 57000077 "Peperstraat 18-18c", 2017-02-12, CC BY-SA 4.0): maten uit de foto (117,7 px/m op de BAG-breedte 8,2 m): zwarte pui met pilasters en consoles, twee grote etalageramen 3×2 met witte jaloezieën tussen twee deuren met bovenlicht, vier boograamen, crème kroonlijst, schilddak. Kleuren: baksteen `#877562` (--zon), pui `#353847`, lijst `#e0e3c3` gemeten; kozijnkleur geschat |
| `pe20-voor` | 0014100010956007 (20; Pepergasthuis, RCE 18661) | geen | **Gezien, frontaal** (Commons 105602335, 2015-10-23, CC BY-SA 4.0): topgevel 1834 met drie spitsboogvensters, rondboogdeur, gedenksteen, twee ronde blinde vensters, wijzerplaat, leien torentje; maten uit de foto (148 px/m). Baksteen `#90736d` uit een **bewolkte** foto (geschat). Gotische roedeverdeling vereenvoudigd (geen maaswerk) |
| `pe25-voor` | 0014100010941772 (25, 25a) | Dorst!? (OSM 2026-03) | **Deels gezien** (Commons 57000120 "Peperstraat 23 – Papengang 9", 2017: het linkerbuurpand): blauwpaars geschilderde baksteen `#72759c` (bewolkt, geschat) met trapgevel, onderpui ruwe steen-look met rondboogdeur en twee lantaarns, kleine ramen met boogjes. Alleen ~1,5 m van de breedte zichtbaar: indeling, trapgevel en hoogtes **geschat**. In 2017 hing er een rood-geel schild (hand met bier); naam daarvan onbekend, het huidige Dorst!? uit OSM |
| `pe16-voor` | 0014100010913565 (16, Poelestraat 35-…) | Streetlife (OSM 2026-03) | **Geheel geschat**: lage baksteengevel van twee lagen, zwarte pubpui |
| `pe19-voor` | 0014100010956008 (19; RCE 18660) | geen | **Geheel geschat**: gepleisterde lijstgevel van drie lagen |

De rest van de ~84 Commons-foto's (2015-serie 1510-3xx, panoramio, 1787445) toont de Pepergasthuis-binnenplaats, het 1640-poortje (zuidelijker, hoort bij 22) en het Papengang; niet gebruikt. Het poortje van 1640/1743 staat niet op BAG 956007 en is niet gebakken.

## Standpunten / spawn-URL's (poort 5173; voor kleur `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 18 `?campos=298.1,1.7,208.1&look=305.7,4.5,205.6&fov=60`; 20 `?campos=300.9,1.7,216.3&look=308.4,6,213.6&fov=60`; 25 `?campos=305.7,1.7,209.6&look=299.0,4.5,211.9&fov=60`
- 19 `?campos=298.4,1.7,189.0&look=291.8,5.5,191.4&fov=60`; 16 `?campos=294.1,1.7,199.2&look=302.6,4.5,196.4&fov=60`

## Bronnen

Wikimedia Commons (beelden alleen in `.cache/panden/peperstraat-23/ref/`): 57000077 (18), 105602335 (20), 57000120 (25, deels), CC BY-SA 4.0. Overige bekeken: 105602322/359/377/391/406/417/423 (Pepergasthuis).

```standpunten
1 foto:panden/peperstraat-23/ref/c57000077.jpg campos=298.1,1.7,208.1 look=305.7,4.5,205.6 fov=60
2 foto:panden/peperstraat-23/ref/c105602335.jpg campos=300.9,1.7,216.3 look=308.4,6,213.6 fov=60
3 foto:panden/peperstraat-23/ref/c57000120.jpg campos=305.7,1.7,209.6 look=299.0,4.5,211.9 fov=60
```
