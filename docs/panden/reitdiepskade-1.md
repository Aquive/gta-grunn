# Reitdiepskade 3, 4, 5 en Westersingel 57-93

```standpunten
1 foto:panden/reitdiepskade-1/ref/m293996102432745.jpg campos=-659.359,1.779,30.22 look=-649.404,0.848,30.403 fov=82.73
2 foto:panden/reitdiepskade-1/ref/m507409083731654.jpg campos=-671.294,1.769,32.225 look=-661.373,1.056,33.253 fov=82.73
3 foto:panden/reitdiepskade-1/ref/m477907719929117.jpg campos=-679.291,1.973,33.7 look=-669.313,1.445,34.113 fov=82.73
4 foto:panden/reitdiepskade-1/ref/m142634874539426.jpg campos=-693.019,2.15,35.283 look=-683.176,1.673,36.985 fov=82.73
```

Bak: `node scripts/bake/reitdiepskade-1.mjs` (BAG 0014100010946393 nr 4, 0014100010922727 nr 3, 0014100010956443 nr 5, 0014100010931997 Westersingel 57-93 noordgevel). Reitdiepskade 2 niet gebakken (geen eigen frontale foto; alleen een schuine Mapillary-foto en Commons-detail van een andere gevel). Alle gevels kijken naar het noorden (water); links = oost.

## Bronnen
Mapillary (CC BY-SA, opname 2018-09-04 ±16:20, schaduwzijde): 293996102432745, 507409083731654, 477907719929117, 142634874539426; beelden niet in de repo (`.cache/panden/reitdiepskade-1/ref/`). Commons 'Westelijke Bewaarschool (detail)' (pageid 16817100) is een ander gebouw (Bewaarschool) en niet gebruikt; Commons 'Noorderhaven RA' (1926444) is een pakhuis, niet gebruikt. Poses (SfM) komen goed overeen met het spel (standpunten hieronder, `foto:` met eigen campos uit de pose).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --schaduw --wit <wit-vak>`)
| Pand | Foto | Meetvak | wit-vak (zelfde schaduw) | hex in script |
|---|---|---|---|---|
| 4 baksteen | 507409083731654 | 1890,325,60,45 | 1590,425,70,22 (wit borstweringpaneel) | **#78635b** |
| 3 baksteen | — | — | — | **#78635b** (= nr 4, **geschat**) |
| 5 baksteen | 477907719929117 | 1812,250,36,60 (2e vak 1812,400,36,60: #7a5e5b) | 1566,631,34,10 (witte band van nr 4) | **#866661** |
| Westersingel baksteen | 142634874539426 | 1700,420,40,50 | 1426,705,26,20 (wit geschilderde begane grond) | **#947975** (anker is geen kozijn: kans op te lichte hex) |
Geschat: crème kozijnen nr 5 (#e8e2c8, geklemd boven wit), wit #e8e6dd, kozijnkleuren, deuren, daken, alle assen van nr 3 en 5 (schuin gezien), raster en aantal assen van het flatblok, balkons.

## Gezien vs geschat
Gezien (schuin): rustica-pijlers en borstweringen nr 4, balkon en trapgevel nr 3, twee hoge ramen per laag nr 5, vensterverdeling flatblok. Geschat: al het overige (zie boven).

## Spawn (poort 5173; `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Nr 3 en 4 vanaf de overkant/kade: `?campos=-671.3,1.8,32.2&look=-661.4,1.1,33.3&fov=82`
- Nr 5 en 4: `?campos=-679.3,2.0,33.7&look=-669.3,1.4,34.1&fov=82`
- Flatblok Westersingel: `?campos=-693.0,2.2,35.3&look=-683.2,1.7,37.0&fov=82`

## Kosten
~5,1k driehoeken, 87 kB, +0 draw calls.
