# Brugstraat, plak 4 (29, 27, 25, 23 en 28, 24)

Script `scripts/bake/brugstraat-4.mjs` → `public/models/brugstraat-4.glb`: zeven gevelknopen op zes BAG-panden.

```standpunten
1 foto:panden/brug4-mkh2/ref/c10415920.jpg campos=-456.5,1.7,319.5 look=-441.0,8,306.0 fov=64
2 mapillary:2889538511314051 h=1.6
3 mapillary:2696098260629402 h=1.6
```

12,7k driehoeken, 195 kB, +0 draw calls; glb-coplanar 55 m² (kozijn-achterkant/glas, zelfde patroon als brugstraat-3: 27,6 m²). Geen van de BAG-id's was eerder gebakken. 3 vergelijkingen, 1 verbeterronde (baksteen en oker minder verzadigd, begane grond westgevel 29).

| Knoop | BAG | Gezien / geschat |
|---|---|---|
| `bs29-voor`, `bs29-west` | 0014100010907021 (Brugstraat 29, Hoge der A 1a-d; The Society Shop) | **gezien frontaal-schuin** Commons 10415920 (2010-05-23, CC BY-SA 3.0): wit geglazuurde baksteen (zon gemeten `#8f9298`), grijze banden, erker, boogramen begane grond, pilaren (graniet `#62504d`). De afgeschuinde hoek zit niet in het model (BAG-rechthoek); aantal assen westgevel, dak geschat |
| `bs27-voor` | 0014100010935103 | schuin gezien (Commons 10415920, Mapillary 989521848531460, 2889538511314051): okerbaksteen, drie boogramen met turquoise lijsten. Oker `#857550` en bandkleur **geschat**; lagen geschat |
| `bs25-voor`, `bs23-voor` | 0014100010928102, 0014100010917805 (Muts, OSM) | schuin gezien (Mapillary 2889…, 2696098260629402, bewolkt): rode baksteen boven de galerij; assen, lagen en baksteenkleur **geschat** |
| `bs28-voor` | 0014100010948983 (DE Café, OSM) | schuin (Mapillary 509672140380798, 162444655741280): crème pleister, roze baksteen `#947b6d` (bewolkt = geschat), drie boogramen per laag; **identificatie 28 onzeker** (ligging via BAG-voetafdruk), pui geschat |
| `bs24-voor` | 0014100010920608 (RCE 18433) | schuin (Mapillary 2696098260629402, 2889…): taupe pleister `#847e72` (bewolkt), hoge boogvensters met gele omlijsting. BAG-pand (4,8 + 3,5 m) als één gevel van 8,4 m; RCE noemt gotische nissen, de foto toont een 19e-eeuwse boogfront: opgenomen zoals gezien |

Galerij (23–29): bovenmuur 1,15 m voor de BAG-lijn (zoals brugstraat-3). Pilaren, gele band: Commons 10415920 en Mapillary.
Bronnen (alleen lokaal in `.cache/panden/brug4-mkh2/ref/`): Commons 10415920 (CC BY-SA 3.0), 105601060 (CC BY-SA 4.0); Mapillary 2889538511314051, 2696098260629402, 989521848531460, 509672140380798, 162444655741280, 468344250918668 (CC BY-SA 4.0, 2020).
Open: Mapillary-poses wijken af (standpunt 1 is een eigen pose); ruwe kleuren; kozijnkleuren geschat.
