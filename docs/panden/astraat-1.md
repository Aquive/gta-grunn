# Astraat, plak 1: nr. 3, 5 (noordwand) en 4, 6, 8 (zuidwand)

Gebakken volgens `docs/panden.md`: `scripts/bake/astraat-1.mjs` → `public/models/astraat-1.glb` (vijf gevelknopen op vijf BAG-panden).

## Standpunten

```standpunten
1 mapillary:2896650907154252 dz=3 h=1.4
2 mapillary:467047351040547 dz=-2
3 mapillary:791045021599404 dz=3.3
```

Vite `--url http://localhost:5412/`.

## BAG ↔ gevels

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `a3-voor` | 0014100010920866 (Astraat 3, Moustache Barbershop) | rode baksteen, crème banden | 5,1 m |
| `a5-voor` | 0014100010920865 (Astraat 5, Sledemennerstraat 1-x erachter; Groninger Kaasboetiek) | donkerbruine baksteen, witte pui | 6,4 m |
| `a4-voor` | 0014100010949245 (Astraat 4, Shampoo) | crème stuc, zwarte pui | 5,7 m |
| `a6-voor` | 0014100010927952 (Astraat 6, Mr. Dam; Pottebakkersrijge 2-1 erachter) | crème stuc, okergele boogpui | 4,4 m |
| `a8-voor` | 0014100010918025 (Astraat 8, De Stijlmeester; Pottebakkersrijge 2-2 erachter) | donkere baksteen, witte pui, zwarte fries | 4,8 m |

Sledemennerstraat 1-x en Pottebakkersrijge 2-x zijn achter-/steegadressen van deze panden: geen foto, niet gebakken.

## Bronnen (alleen kleur-/vormreferentie, niet in git)

Mapillary (CC BY-SA 4.0): 2896650907154252 en 1843194132834571 (2024-07), 751828622167428, 467047351040547, 983970849006458, 791045021599404, 2818816421664198, 204215651518884 (2020). OSM 2026: namen.

## Gezien vs geschat

**Gezien:** pui's van 3, 5, 4, 6, 8, kleuren, vensterassen, Mr. Dam-uithangbord, Kaasboetiek-opschrift, zwart zonnescherm 3.
**Geschat:** aantal verdiepingen/hoogtes (BAG-gebaseerd), dakvormen, de siergevel van 3, bovenlagen van 8, Moustache-logo (alleen tekst).

## Rondes

Drie vergelijkingsrondes (`.cache/panden/astraat-1/ronde1..3`). Ronde 1 had standpunten 3 m te dicht op de gevel (SfM-pose); daarna `dz`-correcties. Ronde 2 en 3: pui's en kleuren kloppen, zonnescherm/banieren bijgesteld. Niet gedaan: extra rondes voor bovenverdiepingen (weinig foto's).

## Straatdek

`Astraat` in `src/lib/streetProfiles.js`: rijbaan `keperAstraat` (visgraat), stoepzones `klinkerAstraat` (oker, strekverband), één niveau. Gezien: Mapillary 2020/2024. Niet gemodelleerd: blauwgrijze granietstrook en goot. Open: de OSM-oneway geeft witte wegmarkering (stippellijnen) in de straat, die er niet hoort (geldt ook voor Brugstraat).
