# Westersingel, plak 1: nr. 2 (hoek Aweg, Integra Video) en nr. 1 (hoek Astraat)

Script `scripts/bake/westersingel-1.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/westersingel-1.glb`: drie gevelknopen
(`ws2-oost`, `ws1-west`, `ws1-zuid`). Westersingel loopt N-Z; de oneven nummers (1, 3) staan aan de oostkant (gevel kijkt naar het westen),
de even (2, 2a, 4, 6) aan de westkant (gevel kijkt naar het oosten).

**Niet gebakken (geen bruikbare foto):** 2a (BAG 0014100010956422), 3 (0014100010913821), 4 (0014100010928054), 6 (0014100010936782): alleen
grazend en op grote afstand in beeld (Mapillary rijdt langs de straat), niet betrouwbaar aan een pand te koppelen. Geen van de zes BAG-id's
was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `ws2-oost` | 0014100010928053 (2; 1930; h 11,41) | donkere baksteen, witte banden en omlijstingen, 4 assen, winkelpui Integra Video met wit fries, mansardedak met dakkapel | 8,25 m | Mapillary 303040221440400 (2020-05-29, bijna frontaal vanaf Astraat) |
| `ws1-west` | 0014100010927948 (1, 1a, Astraat 23; 1880, gem. monument; h 11,1) | baksteen, crème hoekpijler met hoekstenen, drie lagen, winkels | 15,86 m | Mapillary 1123917338093409 (2020-05-29, schuin vanuit het zuiden): **assen en ramen geschat** |
| `ws1-zuid` | idem | zuidgevel (Astraat-zijde), twee assen, tegelplint | 6,26 m | idem, alleen de rand zichtbaar: **geschat** |

Hoekpanden: bij `gevel()` is gecontroleerd dat de gekozen zijde de vrije gevel is (2: oostzijde 8,25 m, normaal (0,92, −0,39); niet de gedeelde noordmuur met 2a;
1: westzijde 15,86 m, normaal (−0,92, 0,39); niet de muren met nr. 3 en de achterbuurman).

Opschrift: **Integra Video** (zwarte letters op wit fries, zoals op de foto).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon | --schaduw --wit <vak>]`)
| Pand | Foto | Meetvak | Modus | anker (wit) | **hex in script** |
|---|---|---|---|---|---|
| 2 baksteen (oostgevel in de schaduw) | Mapillary 303040221440400 (2048×1536) | 1278,300,150,160 (tweede vak 1758,300,90,140: #655855) | `--schaduw --wit` | witte band 1300,273,100,8 in dezelfde schaduw (raw #838793); controle op wit blokje 1276,328,24,9: #6d6360 | **#716865** |
| 2 dak, wit, penanten | idem | — | — | — | #3c4048 / #e8e4da / #2a2d33: **geschat** (dak blauwt door de lucht; wit = anker) |
| 1 baksteen (westgevel in de zon) | Mapillary 1123917338093409 (2048×1536) | 1500,170,80,150 (tweede vak 1700,60,50,80: #7f6c66) | `--zon` | geen | **#8c746c** |
| 1 hoekpijler (crème steen) | idem | 1830,30,50,120 (controle 1810,720,50,120) | `--zon` | geen | **#efdcc3** |
| 1 tegelplint | idem | 1820,560,50,260 | `--zon` | — | klemt aan 255 (LET OP): **geschat** #ded5c3 (spelzon-uitkomst van de meting) |
Een wit kozijn als anker (1092,300,10,160) gaf #a59893: de kozijnstijl ligt in de nis (te donker) en is niet gebruikt.

## Gezien vs geschat
**Gezien:** 2: assen, raamhoogtes, banden, winkelpui, fries, mansardedak en dakkapel (oostgevel). 1: hoekpijler, het eerste raam en de hoogteverdeling.
**Geschat:** alle daken (hoogtes uit BAG), de rest van de assen van 1 (west), de winkelpuien van 1 (rood/geel = Westersingelbar, uit de foto), zuidgevel van 1, alle kozijnkleuren en raamdetails.

## Standpunten

```standpunten
1 mapillary:303040221440400 h=1.6
2 mapillary:1123917338093409 h=1.6
```

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Nr. 2 (Integra Video) vanaf het oosten: `?campos=-590,1.6,328.5&look=-610,4,328.5&fov=55`
- Nr. 1 westgevel vanaf de straat: `?campos=-606,1.6,316&look=-596,4,316&fov=55`; hoek Astraat: `?campos=-593.7,1.6,336.4&look=-596,2,326.6&fov=54`

## Straatdek
Ongewijzigd.

## Rondes
Ronde 1 (2 standpunten): vorm en hoek kloppen (mansarde, dakkapel, fries, hoekpijler); de Mapillary-poses liggen een paar meter naast de foto (model oogt kleiner dan de foto), geen verbeterronde gedaan. Kleur: het spel (zon) oogt lichter dan de schaduwfoto, zoals de schaduwregel voorschrijft.
Kosten: ~3,0k driehoeken, 63 kB.
