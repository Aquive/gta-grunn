# Westerkade, plak 2 (2, 3, 4)

Script `scripts/bake/westerkade-2.mjs` → `public/models/westerkade-2.glb`: drie gevelknopen (`wk2-voor`, `wk3-voor`, `wk4-voor`), oostwand langs de Westerhaven, kijkt naar het westen; links = noord.

```standpunten
1 mapillary:1731127414043224
2 foto:panden/westerkade-2/ref/Groningen___Westerkade_4_4a.jpg campos=-595,1.6,375.2 look=-575.6,5.5,380.6 fov=40
```

Gebakken: 2 (Specht), 3 (Clear), 4/4a. 3,1k driehoeken, 62 kB, +0 draw calls. Geen van de BAG-id's was eerder gebakken. Kijkrichting: gevels naar het westen (Westerhaven/plein); volgorde noord→zuid 2, 3, 4 (bevestigd met Commons 'Westerkade 4-4a', waar links nr. 3 staat).

## Niet gebakken (geen enkel bruikbaar beeld; alleen BAG-schil)
Westerkade 5a-c (0014100010956318, winkelcentrum Westerhaven 1988), 6/7 (0014100010915677, monument), 11 (0014100010934955, Albert Heijn): geen Mapillary- of Commons-beeld in de cache; RCE-foto's en 'Westerhaven (Groningen)' tonen ze niet bruikbaar. Wachten op foto.

## Kleuren
| Pand | Foto | Vak | modus | hex |
|---|---|---|---|---|
| 4 baksteen | Commons 'Groningen - Westerkade 4-4a.jpg' (2017-08-22 16:31, zon op de gevel) | 1225,1590,80,340 (2e vak 1228,830,78,330 → #9f928b, 20 % overbelicht) | `--zon`, 8 % overbelicht | **#777370** (geschat; ondergrens) |
| 2, 3 baksteen | Mapillary 1731127414043224 (2024-02-06, bewolkt dashcam) | 1642,703,60,17 → #696461; 1850,703,60,16 → #68625d | `--bewolkt` | **#696461** (geschat) |
Pui crème (#c9c2b0), wit stuc (#e6e1d2), zonneschermen (#1d2b5c): geschat. Geen `--schaduw`.

## Standpunten / vergelijking
```standpunten
1 mapillary:1731127414043224
2 foto:panden/westerkade-2/ref/Groningen___Westerkade_4_4a.jpg campos=-595,1.6,375.2 look=-575.6,5.5,380.6 fov=40
```
Standpunt 1 is door de SfM-pose-afwijking (zie westerkade-1) niet bruikbaar (zicht op een ander gebouw); standpunt 2 klopt in vorm (nr. 4 met boogdeur, drie ramen).
Bronnen: Commons 4-4a (CC BY-SA 4.0), Mapillary (CC BY-SA 4.0), 3D BAG.

## Spawn (poort 5173, + &date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog)
- `?campos=-595,1.6,375.2&look=-575.6,5.5,380.6&fov=40`

## Straatdek
Ongewijzigd.
