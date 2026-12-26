# Lage der A, plak 5 (5, 4, 3, 2, 1-1, 1)

Script `scripts/bake/lage-der-a-5.mjs` → `public/models/lage-der-a-5.glb`: zes gevelknopen (`lda5-voor`, `lda4-voor`, `lda3-voor`, `lda2-voor`, `lda11-voor`, `lda1-voor`), westwand langs de Aa, kijkt naar het oosten (water); van noord naar zuid. Geen van de zes BAG-id's was eerder gebakken.

```standpunten
1 foto:panden/lage-der-a-5/ref/Appartementen_Groningen_1510_101.jpg campos=-461,1.6,272 look=-490,6,272 fov=40
2 foto:panden/lage-der-a-5/ref/Appartementen_Groningen_1510_111.jpg campos=-462,1.6,252 look=-490,7,250 fov=45
```

Volgorde noord→zuid bevestigd met Commons 1510-101/-111 en OSM ('Achterpand' op 1-1) en met hoogtes/breedtes: 5 De Vooruitgang (17,9 m, 16,3 m hoog), 4 De Oude Drogisterij (7,6 m), 3 Frankrijk (6,0 m), 2 Dekkleeden (6,2 m, 17,8 m), 1-1 Achterpand (7,1 m), 1 hoekpand (13,2 m). 15,6k driehoeken, 218 kB (zwaar door de ramen van nr. 5; +0 draw calls).
Kijkrichting: alle Commons-foto's hier zijn vanaf de Hoge der A kade naar het westen (de Lage der A-gevels); geen verwarring met de overkant.

## Kleuren (fotokleur.mjs, alle HDR/bewolkt → fotogemiddelde, dus **geschat**; geen `--schaduw` gebruikt)
| Pand | Foto | Vak | modus | hex |
|---|---|---|---|---|
| 5 baksteen | Commons 1510-111 (2015-10-23) | 797,336,86,48 / 1200,230,77,96 / 1330,250,60,90 | `--bewolkt`, 11–12 % overbelicht | **#b48b77** (#b5856f, #b48b77, #b48c79) |
| 4 baksteen | 1510-101 | 1127,487,280,25 (2e vak 1130,624,300,26 → #9d8d7b) | `--bewolkt`, 12 % overbelicht | **#9a928c** |
| 3 baksteen | 1510-101 | 1020,660,60,30 | idem, 17 % | **#ac958b** |
| 2 baksteen | 1510-101 | 625,380,150,40 | idem, 21 % | **#b49c93** |
| 1-1 pleister | 1510-101 | 200,655,260,22 | `--bewolkt`, niet overbelicht | #7b8a85 (HDR: geschat) |
| 1 baksteen | 1510-101 (zuidzijde, linkerrand) | 100,700,70,60 | idem, 10 % | **#9a948f** |
Groen balkon (#2c6659), stenen banden, luiken, wit: geschat. Vooral 5/2/3 oogt in het spel te bleek/roze t.o.v. de foto (HDR + overbelichte voegen): herijken met een niet-bewerkte zonfoto.

## Niet gezien
Pand 1: oostgevel nauwelijks gezien (alleen de zuidzijde linksonder op 1510-101); indeling geschat; Astraat-gevel en hoekerker niet gebouwd. Ruitverdeling overal geschat.

## Bronnen (alleen vorm/kleur; lokaal in .cache, niet in git)
Commons 'Appartementen Groningen 1510-101/-111/-102' (2015-10-23) en 'Groningen - Lage der A 5-7 / 2' (2017-08-22), CC BY-SA 4.0; 3D BAG (hoogtes).

## Spawn (poort 5173, + &date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog)
- `?campos=-461,1.6,272&look=-490,6,272&fov=40` (vanaf de Hoge der A-kade, 1–5)
- `?campos=-462,1.6,252&look=-490,7,250&fov=45` (De Vooruitgang)

## Straatdek
Ongewijzigd.
