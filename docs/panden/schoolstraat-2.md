# Schoolstraat, plak 2: Poelestraat 38 / Schoolstraat 2a-2b (hoek, twee gevels) en Schoolstraat 3-5

Script `scripts/bake/schoolstraat-2.mjs` → `public/models/schoolstraat-2.glb`: drie gevelknopen (`sch2a-poel`, `sch2a-zij`, `s35-voor`), ~4,2k driehoeken, 66 kB, geen extra draw calls; glb-coplanar 1,1 m².

## Per BAG-id (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`: geen eerder gebakken)
| BAG | Adres | Besluit |
|---|---|---|
| 0014100010953134 | Poelestraat 38b-2; Schoolstraat 2a, 2b (1850, 12,55 m) | **gebakken**, hoekpand: zuidgevel aan de Poelestraat (9,2 m, edge 300,3/102,4 → 309,3/100,6) en oostgevel aan de Schoolstraat (14,1 m). Hoekregel gecontroleerd: beide zijden zijn vrij (de westzijde is de gedeelde muur met Poelestraat 38, niet gekozen) |
| 0014100010930252 | Schoolstraat 3, 5 (1650, gem. monument) | **gebakken**: westgevel (15,6 m), `gevel(.., [309,3 75,4], [313,2 90,5])` |
| 0014100010927626 | Schoolstraat 7 | niet gebakken: geen foto waarop dit pand betrouwbaar herkenbaar is (Commons 'Schoolstraat 9-11' en RCE 1966 tonen 9/11; de buur links is niet te koppelen) |
| 0014100010923194 | Schoolstraat 4, 6 (+ Poelestraat 38c-2, 1913) | niet gebakken: alleen heel schuin en klein te zien (RCE 2008), geen bruikbare maten |

## Bronnen (alleen kijkmateriaal, lokaal in `.cache/panden/schoolstraat-2/ref/`)
| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Commons 'Groningen Poelestraat 38.JPG' (CWKramer) | CC BY-SA 3.0 nl | 2010-10-08, bewolkt | assen/ramen/hoogtes van 2a, standpunt 1 |
| Commons 'Zicht op de Schoolstraat, gezien vanaf de Poelestraat - 20414073 / 20414074 - RCE' | CC BY-SA 4.0 | 2008-02, zonnig | kleur voorgevel (`--zon`), zijgevel, standpunt 2 |
| Commons 'Schoolstraat 3-5 (1) en (2).jpg' (Hardscarf) | CC BY-SA 4.0 | 2017-03-11, zon (ProPhoto→sRGB) | Schoolstraat 3-5 en kleur, standpunt 3 |

## Gemeten kleuren (`node scripts/fotokleur.mjs`)
| Deel | Foto | Vak | Modus | hex |
|---|---|---|---|---|
| 2a stuc (voorgevel) | RCE 20414073 (1920x2696) | 490,1300,80,340 | `--zon`, geen wb/wit (geen wit kozijn) | **#e5e8c5** (vak 236,1300,54,340 klemt aan #ffffde: niet gebruikt). Rendert in het spel groenig-crème, de foto is warm-crème: mogelijk te groen; bewolkte Poelestraat-foto geeft grijzer beige |
| 2a omlijsting | idem | 223,1360,10,150 | `--zon` | **#bdbc9d** |
| 2a zijgevel | — | — | — | = voorgevel (zelfde stuc, geschat; schaduwkant zonder wit kozijn) |
| 3-5 geel stuc | Commons 3-5 (1) (1920x2400) | 1540,1400,160,200 | `--zon` | **#d0aa65** (controle 1560,1560,140,120: #cba561) |
| 3-5 plint | idem | 1660,2130,100,60 | `--zon` | **#2f3846** |
Geschat: leien dak (#3d4147: geen meetbaar vak), kozijnen (donkergroen #2f4a3c bij 2a, crème #e9e4d2 bij 3-5), luiken (#27344a), deuren.

## Gezien vs geschat
Gezien: 2a-voorgevel (vier assen, drie lagen, omlijstingen met kroonstukken, kroonlijst), 3-5 (etalage, twee deuren, ramen, luiken, klokvormige dakkapel, plint; posities via verdwijnpuntberekening, vorm klopt in het overlay). Geschat: zijgevel 2a (aantal en plaats van de ramen, trapdaken), daken, ornamenten, deurdetails.

## Standpunten
```standpunten
1 foto:panden/schoolstraat-2/ref/cp38-43.jpg campos=320.5,1.8,113.0 look=306.5,5.0,98.0 fov=58
2 foto:panden/schoolstraat-2/ref/crce1-43.jpg campos=313.0,2.0,128.0 look=307.5,6.0,88.0 fov=60
3 foto:panden/schoolstraat-2/ref/c35a-43.jpg campos=310.8,1.6,97.5 look=314.5,4.85,88.3 fov=66
```
Ronde 1 + camera-correctie voor 2 en 3 (de eerste camera van 3 lag in de muur). Standpunt 2 ligt nog te ver zuidelijk (kijkt niet in de straat); vorm van de hoek ziet er goed uit op standpunt 1.
