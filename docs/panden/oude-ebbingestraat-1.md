# Oude Ebbingestraat, plak 1 (84, 87, 85 gebakken; 89, 82, 78/80 niet)

Script `scripts/bake/oude-ebbingestraat-1.mjs` → `public/models/oude-ebbingestraat-1.glb`. Drie knopen, 5194 driehoeken,
81 kB (gecomprimeerd), geen extra draw calls (dezelfde materialen). Werkwijze: `docs/panden.md`.

| baksteen | schrijnwerk | glas | natuursteen | pleister | neon |
|---|---|---|---|---|---|
| 620 | 2988 | 78 | 264 | 40 | 1204 |

## Gevel ↔ BAG (gecontroleerd met de opgeloste camera van Mapillary 949961365776804)

De straatref-spec nam aan dat 813745722874760 (Food Matterz) en 949961365776804 het Turfsingel-hoekpand **89** laten zien.
Teruggeprojecteerd klopt dat niet: 813 staat op (-80, -270) en kijkt naar het ronde erkerhoekpand van **86** (Zaal, nu
café Food Matterz), 89 zit er niet op. Op 949 vallen alleen 84 (rechts voorgrond), 87 (Nightshop), 85 (wit
zonnescherm) en 83 (rood-bruine golfgevel, niet in deze plak) in beeld. 589095218745199 (Halfords, Hardewikerstraat)
toont geen pand uit deze plak. Er zijn in de gecachte Mapillary-set geen andere beelden binnen 40 m van 89, 82 of 78/80.

| Pand | BAG | Beeld | Besluit |
|---|---|---|---|
| 84, 84a | 0014100010930265 | Commons 56999650 (Hardscarf, 2017-02-12, CC BY-SA 4.0) + Mapillary 949 (2020-06-09) | gebakken, knoop `oe84-voor` |
| 87, 87a, 87b | 0014100010927593 | Mapillary 949961365776804 (2020-06-09, dashcam, schuin) | gebakken, knoop `oe87-voor` |
| 85, 85a, 85b | 0014100010934588 | idem | gebakken, knoop `oe85-voor` |
| 89 (Turfsingel 1a) | 0014100010958797 | geen | **niet gebakken**: geen beeld dat 89 toont (links buiten beeld op 949) |
| 82, 82a | 0014100010906486 | geen | **niet gebakken**: alleen op afstand en verdekt achter 84 |
| 78, 78a–c, 80 | 0014100010923212 | geen | **niet gebakken**: geen beeld |

## Gezien en geschat

- **84**: *gezien* (Commons 2017): donkerbruine baksteen, drie lagen, twee paar witte ramen (2 + 2) en een tweelaagse erker
  op een witte betonnen console, een enkel raam en de witte deur aan de zuidkant, zwart granieten plint, houten etalages met kleine
  ruitjes erboven, grijsblauwe ZAAL-borden. *Geschat*: traveematen uit pixelverhoudingen (de foto is schuin), lagen op 4,4–6,1
  en 7,4–9,2 m, kroonrand 10,2 m. **Conflict**: op Mapillary 2020 staat op de plek van de pui een zwarte glazen pui met
  FREESTYLE HAIRDESIGN en lichte bovengevel; OSM (2026) noemt weer Zaal Leatherwear, dus de naam en pui van 2017 (OSM
  wint van de oudere foto). De 2020-bovengevel is niet overgenomen (baksteen volgens Commons).
  De ZAAL-toren boven de hoek hoort bij 86 (niet in deze plak).
- **87**: *gezien*: bruine naoorlogse baksteen, links witte staande ramen, rechts twee op elkaar gestapelde erkers met gele
  kast, glazen deurpartij met witte kozijnen, NIGHTSHOP in grijze letters, klein oranje bordje. *Geschat*: bovenste laag,
  dak, raammaten (foto schuin en klein).
- **85**: *gezien*: bruine baksteen, twee lagen witte ramen, witte kroonlijst, wit zonnescherm, winkelpui met witte
  kozijnen. *Geschat*: de baksteen puntgevel erboven en alle hoogtes. BAG zegt 4,5 m, de foto laat drie lagen zien (≈ 9,4 m); het model
  volgt de foto, de schil wijkt.
- Brickkleur: foto ≈ #4a2c22 → vertexkleur `4c2a1f` (de dag/schaduw in het spel maakt hem net donker genoeg; eerst
  `34201a` was te grijs-zwart).

## Standpunten

```standpunten
1 mapillary:949961365776804
2 foto:panden/oude-ebbingestraat-1/ref/zaal-43.jpg campos=-58,1.7,-253 look=-68,5.5,-261 fov=60
3 foto:panden/oude-ebbingestraat-1/ref/c87-43.jpg campos=-62,1.7,-262 look=-51,5.5,-254 fov=55
```

Standpunt 2 kijkt vanuit het zuiden langs de gevel (de Commons-foto is vanaf de hoek genomen, dat standpunt ligt onder
het gele zonnescherm van het pand op de Turfsingel-hoek). Standpunt 3 vergelijkt met een uitsnede van 949.

## Rondes (vergelijkingen in `.cache/panden/oude-ebbingestraat-1/ronde*/`, gitignored)

1. Eerste bak, baksteen `34201a`: te donker/grijs, 84 en 87/85 op de goede plek.
2. Baksteen naar `4c2a1f`, standpunt 2 verzet (zonnescherm in beeld): kleur klopt met de foto's.
3. ZAAL-bord groter, bovenlicht boven de deuren van 87, NIGHTSHOP hoger op de fries.

Verschil dat overblijft zit buiten de panden (fiets/terras, parasols, het zonnescherm van 89/91, dat in het spel generiek is) of is
niet te zien op de beelden (dak, achterkant).

## Bronnen en licenties

- Wikimedia Commons *Oude Ebbingestraat 86 - Spilsluizen 2-4.jpg* (Hardscarf, 2017-02-12, CC BY-SA 4.0): alleen referentie.
- Mapillary 949961365776804 (2020-06-09, CC BY-SA 4.0), 813745722874760 (2020-04-26): alleen referentie.
- BAG, OSM (Zaal Leatherwear, Nightshop). Straatdek: `docs/straatdek.md` § Oude Ebbingestraat.
- De beelden staan alleen in `.cache/panden/oude-ebbingestraat-1/ref/` (gitignored), nooit in het spel.

## Herkleur (2026-12-25)

Baksteen `brick` `#4c2a1f` → `#5a3226`, `brickD` `#3c2018` → `#47271e` ×1,4 lineair lichter (compensatie voor de oude steenshader). **Gezien**: donkerbruine baksteen op Commons 56999650 (2017). **Geschat**: de factor. Zwart graniet, wit, hout, crème niet aangeraakt.
Spawn: `?campos=-62,1.7,-262&look=-51,5.5,-254&fov=55&time=12:00&kerstmarkt=0&sneeuw=0`
