# Bruine Ruiterstraat, plak 1: Grote Markt 46 (hoekpand) en G-Star Raw

Script `scripts/bake/bruine-ruiterstraat-1.mjs` → `bruine-ruiterstraat-1.glb`; knopen `gm46-noord` (11,6 m, Bruine Ruiterstraat), `gm46-oost` (8,1 m, Herestraat) en `gstar-oost` (6,8 m, Herestraat).

## Bronnen

| Bron | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|
| [Mapillary 798333374450528](https://www.mapillary.com/app/?pKey=798333374450528&focus=photo) | 2018-09-04 | ZZO, vanaf Herestraat/Bruine Ruiterstraat naar de hoek | arcade (Herestraatgevel), deur en ramen (Bruine Ruiterstraatgevel) van Grote Markt 46 (zeer donker, tegenlicht) |
| [Mapillary 143329937757565](https://www.mapillary.com/app/?pKey=143329937757565&focus=photo) | 2018-09-04 | ZZO, Herestraat | arcade en baksteenhoek |
| [Mapillary 1010315962836227](https://www.mapillary.com/app/?pKey=1010315962836227&focus=photo) en 472785953837731 | 2018-09-04 | Z, Herestraat | G-Star Raw: pleisterband, winkelraam, zwarte deur, bord |

**Gezien:** Grote Markt 46 (monument Delftse School): donkerrode baksteen, ronde arcade met baksteenpijlers op de begane grond van de Herestraatgevel (oost), witte kozijnen met jaloezieën, witte dubbele deur met kap in de gevel aan de Bruine Ruiterstraat (noord, bij de hoek). G-Star Raw: lichte pleisterband, groot winkelraam, zwarte deur, wit-op-zwart bord; daarboven baksteen met een klein glas-in-loodraam.
**Geschat:** alle kleuren. De foto's zijn blauw/tegenlicht (`fotokleur` met `--zon` geeft #434653, `--schaduw --wit` klemt: niet bruikbaar), dus baksteen #713d33 (Delftse School), banden #5d3128, pleister #c9c6bf, kozijnwit #ece8de geschat; aantal en plaats van de ramen op de bovenverdiepingen (foto's tonen alleen de onderste lagen), boogmaten, dak. G-Star: bovenverdiepingen en hoogte (BAG 15 m) geschat.
**Niet gebakken (geen bruikbare foto):** Bruine Ruiterstraat 1a-c (0014100010930340), Bruine Ruiterstraat 3 (…927661), Gedempte Zuiderdiep 31 / H&M (…953158: alleen Mapillary 322503092605804 van 2020-05-05 op 37° en 11 m, nog niet verwerkt), en de Bruine Ruiterstraat-gevels van G-Star. Commons 9996146 is een restaurantinterieur (vals-positief) en 11736400 toont Bruine Ruiterstraat 10 (andere kant van de straat).

```standpunten
1 mapillary:798333374450528 dx=-2 dz=-3
2 mapillary:143329937757565 dx=-1 dz=-3
3 mapillary:1010315962836227
```

Spawn: `http://localhost:5173/?x=124&z=428&h=0&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

**Kosten:** 3022 driehoeken, 57 kB (waarvan neon 476 = bord G-Star Raw); coplanair 0,4 m² (`glb-coplanar`).
