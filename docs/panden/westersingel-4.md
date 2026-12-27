# Westersingel, plak 4 (Westersingel 19/19a)

Script `scripts/bake/westersingel-4.mjs` → `public/models/westersingel-4.glb`: één knoop `ws19-voor` (9,8 m). Geen nieuwe materialen (+0 draw calls). ~2k driehoeken, 31 kB.

```standpunten
1 foto:panden/westersingel-4/ref/w19.jpg campos=-635.6,5,266 look=-620.15,8.3,258.75 fov=64
```

Foto = Commons 'Westersingel 19' (portret 3:5, met grijze banden naar 4:3 gebracht). Spawn: `?campos=-635.6,5,266&look=-620.15,8.3,258.75&fov=64&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog` of lopend `?x=-632&z=262&h=1.7`.

## Bronnen (alleen vorm- en kleurreferentie; lokaal, niet in git)

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons '20110327 Westersingel 19 Groningen NL.jpg' (GPS 53.217008, 6.556961 = standpunt op de westkant) | CC BY-SA 3.0 | 2011-03-27 | O, frontaal | gevel 19/19a: indeling, kleuren, maten |
| 3D BAG (`.cache/bag`) | CC BY 4.0 | — | — | footprint, 9,8 m gevel |

## BAG ↔ gevel

Oneven nummers staan aan de oostkant (OSM: nr. 11 op x −610). Gevel 19 = footprintzijde (−622, 254,2) → (−618,3, 263,3), gedeelde muur met 21 ligt op de noordzijde (niet de gevel).

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `ws19-voor` | 0014100010913934 (19-1…3, 19a) | baksteen met witte speklagen, 3 lagen, 4 assen, boogvensters met boogveld op de verdieping, twee dubbele deuren + twee boogramen, kroonlijst, risaliet-dakkapel met voluten | gezien: indeling, kleuren; geschat: kozijnverdeling, dakvorm, voluten vereenvoudigd |

## Gemeten kleuren (fotokleur.mjs --zon, geen wb: wit is overbelicht)

Foto 20110327_Westersingel_19 (1920×3200): baksteen vakken 1246,1380,110,110 → #7f6c6e; 1240,2665,120,80 → #87726e; 1625,1195,75,100 → #74696c (gebruikt gemiddelde #7f6d6d; vak 1240,2410,125,85 viel af: 7 % overbelicht). Deur vak 1420,2650,40,100 → #282d30. Plint vak 1250,2800,100,60 → #637089. Boogveld vak 1385,1660,60,25 → #97664e (overbelicht: geschat). Wit #e9e6dc, kozijnen #3d4a44 en dak #3a3d46: geschat.

## Niet gebakken (geen bruikbare foto)

| Nr. | BAG | Reden |
|---|---|---|
| 18 | 0014100010935015 | alleen Mapillary 2020/2024 onder ≥ 76° (grazend) |
| 20 | 0014100010922717 | idem (≥ 74°); Commons 'Gudema … Westersingel 20' zijn portretfoto's, geen gevel |
| 21 | 0014100010949226 | Mapillary 62–66° grazend, 4000 px-beelden met 594 px gevelbreedte, posities ± meters naast |
| 23 | 0014100010929762 | grazend (≥ 70°) |
| 25 | 0014100010915678 | grazend (52–62°), onscherp; gevel nog gedeeltelijk door boom |

Mapillary-poses lagen hier meters naast de BAG (projectie van 19 op 832587202153049 viel naast het pand): geen betrouwbare kalibratie zonder handwerk.
