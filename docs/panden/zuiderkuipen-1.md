# Zuiderkuipen, plak 1 (17, 18, 9-16, 8, 1-7)

Script `scripts/bake/zuiderkuipen-1.mjs` → `public/models/zuiderkuipen-1.glb`: 11 gevelknopen op 5 BAG-panden, 6960 driehoeken, 134 kB, +0 draw calls, coplanair 1,75 m². Overgeslagen: Gedempte Zuiderdiep 158 / Westerkade 2 (BAG 0014100010955931: groot binnenblok, geen bruikbare gevelfoto), Zuiderkuipen 19 (al gebakken, `zuiderkuipen-19`).

| Knoop | BAG | Gevel | Status |
|---|---|---|---|
| zk17-voor | 937298 (Zuiderkuipen 17, 1900) | oost, 5,9 m | crème gestuct tot 3,9 m + rode deur, baksteen erboven: **gezien** (ritme uit gerectificeerde foto, ±0,5 m); hoogtes boven 7 m **geschat** (boom) |
| zk18-voor | 920547 (Zuiderkuipen 18, 1895) | oost, 6,0 m | winkelpui + baksteen: **gezien**; hoogte/dak **geschat** |
| zk9-oost | 916190 (9-16, BAG 1988) | oost, 13,5 m | crème gestucte rij met bandrustiek, boogopeningen, rode deur: **gezien** in grote lijnen (schuin, Mapillary 978532569585739); aantal traveeën **geschat** |
| zk9-west | 916190 | west, 10,1 m | generiek 1988-blok, **geschat** (geen foto) |
| zk8-oost, zk8-sw | 948897 (8) | oost 11,2 m / zuidwest 9,5 m | oranje baksteen, gepaarde ramen, glaspui: **geschat** uit overbelichte dashcamfoto 321890492632612 |
| zk1-oost, zk1-west | 951565 (1-7) | oost 9,9 m / west 11,4 m | gele baksteen: **geschat** idem |

De zuidwestgevel van 16190 is een gedeelde muur met nr. 8 en is niet gebakken (bij de eerste poging per ongeluk wel: gecorrigeerd).

```standpunten
1 mapillary:978532569585739
2 mapillary:321890492632612
3 mapillary:135393725305435
```
Mapillary-poses wijken af: standpunt 2 ligt in het model op de gevel van nr. 8 (≈ 5–10 m naast de echte positie, straat ligt oostelijker); standpunt 1 klopt in vorm (rode deur nr. 17 en pui nr. 18 vallen op de foto).

## Gemeten kleuren
Geen enkele kleur is gemeten: foto 978532569585739 is tegenlicht/boomschaduw (L 0,38–0,63, rood/steen niet te scheiden), foto 321890492632612 is sterk overbelicht (20–54 % van de vakken ≥ 250: `fotokleur.mjs` meldt 'LET OP'; vakken 20,340,90,70 → #d2b68e, 505,240,50,70 → #d9c397 als ondergrens). Alle hexen zijn dus **geschat**: baksteen nr. 17 `#8a5a4c`, nr. 18 `#865a4e`, crème `#d9d3bf` / `#e3dcc6`, geel `#c9a96e`, oranje `#b9825c`, deur `#8c2a2e`.

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0): 978532569585739 (2018-09-04), 321890492632612 (2021-04-20), 479718510006683 (2020-06-09), 135393725305435 (2021-04-20). Geen Street View (sleutel ontbreekt).
