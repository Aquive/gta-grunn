# Oosterstraat, plak 4: nr. 39, 37, 35 (westwand) en 38, 30, 28, 26 (oostwand)

Script `scripts/bake/oosterstraat-4.mjs` → `public/models/oosterstraat-4.glb`: zeven gevelknopen (`o39-voor`, `o37-voor`, `o35-voor`, `o38-voor`, `o30-voor`, `o28-voor`, `o26-voor`);
12238 driehoeken, 213 kB, zelfde drie materiaalgroepen (geen extra draw calls). Alle zeven staan in `HERO_PANDEN`.

## Wat wel en niet gebakken is

| BAG | Adres | Breedte | Besluit |
|---|---|---|---|
| 0014100010953817 | Oosterstraat 39, 39a–d (Vive la Vie) | 5,78 m | gebakken: zwarte pui met openslaande deuren, zwarte band met letters, luifel, ovaal uithangbord, donkere baksteen erboven |
| 0014100010932589 | 37, 37a | 4,98 m | gebakken: rolluik, erker op zwart onderstuk (2020: Boretti; OSM 2026: Vegter's Eierballen, OSM wint) |
| 0014100010904368 | 35, 35a | 5,55 m | gebakken: baksteen, drie lagen, erker rechts, ronde etalage (ViVi Atelier, OSM) |
| 0014100010946665 | 36c, 36e, 38 | 6,82 m | gebakken: rondboogvensters, tandlijst, koperkleurige luifel, VRIND-uithangbord |
| 0014100010910978 | 30 | 8,96 m | gebakken: crème-gele stuc, zwarte pui met witte etalage (2020 El Santo; OSM La Cubanita wint) |
| 0014100010930328 | 28, 28a | 5,50 m | gebakken: blauwgrijze gevel met drie smalle schuiframen, stenen pui (OSM Las Sabrozas) |
| 0014100022189679 | 26–26c, Poelestraat 35-12 | 5,37 m | gebakken: baksteen met witte roedevensters, houten deuromlijsting KokoToko |

Alle zeven hebben een bruikbare (schuine) foto; geen enkel pand is overgeslagen. De zichtlijnmeting (`dek.mjs`) gaf voor elk pand één straatgevel
met 220–265 beelden; daarvan waren de hieronder genoemde in `.cache/mapillary/img` aanwezig. Alle foto's zijn schuin (11–30°) en grazend; de gevels zijn dus
deels geschat. **Toewijzing 30/28/26:** op de foto's volgt de volgorde van noord naar zuid uit KokoToko (26) en het zusje van André Dokter (24); de
gele gevel is 30, de blauwgrijze 28, de smalle bakstenen 26. De Mapillary-poses wijken enkele meters af (daarom `dx` in de standpunten); één pand
verschuiving in deze toewijzing is niet uit te sluiten.

## Bronnen (alleen kijkmateriaal, niet in git)

Mapillary (CC BY-SA 4.0): 948787330350098 (2024-07-07), 476579527002005 (2020-07-08), 155347196543878, 1412081152489324, 3949068235179430, 473534920614461 (2020),
2628814510748928 (2020-07-05), 949687855766756 (2020-06-17), 856263712502049, 1117028052136110, 910490856184381. BAG en OSM (`.cache/osm`, 2026) voor de namen.

## Gezien vs geschat

- **Gezien:** kleuren en materialen, de verdeling van de pui van 39 (deuren, band, luifel, lettering), de erkers van 37 en 35, de rondbogen en luifel van 38, de
  twee rijen vensters en ronde etalage van 30, de drie smalle vensters van 28, de vensters en deuromlijsting van 26.
- **Geschat:** alle verdiepingshoogtes (BAG-hoogte als bovengrens, 2 verdiepingen boven de pui; 35: drie), aantal en breedte van de vensters, dakvormen en -hoogten, ingangen aan de niet-geziene kant,
  bovenverdiepingen van 39 en 37. Meting: hoogtes zijn op de vergelijkingsfoto's (pose-gecorrigeerd met `dx`) afgelezen en via de vergelijking bijgesteld; er is geen frontale foto.
- **Opschriften:** VIVE LA VIE (gezien 2024 en OSM), VRIND (gezien 2020 en OSM; marineblauwe driehoek met hoofd als eenvoudige vorm), KOKO TOKO (gezien, klein op de deur).
  *Vegter's Eierballen* (37), *ViVi Atelier* (35), *La Cubanita* (30), *Las Sabrozas* (28): OSM 2026 is nieuwer dan de foto's (2020: Boretti, leeg, El Santo, El Santo-bord), huisstijl geschat.

## Standpunten

```standpunten
1 mapillary:948787330350098
2 mapillary:476579527002005 dx=-3
3 mapillary:2628814510748928 dx=-3
4 mapillary:949687855766756 dx=-2
```

Spawn (standpunt 2): `http://localhost:5173/?campos=229,2.5,258.8&look=227,3.7,250.2&fov=52`

## Rondes

Drie vergelijkingsrondes (`.cache/panden/oosterstraat-4/ronde1…3`): r1 eerste bak (4 standpunten): vorm en volgorde kloppen, letters te zwaar (13,5k driehoeken); r2 standpunten bijgesteld (`dx`), speculatieve opschriften geschrapt, scriptlettertypen lichter (12,2k); r3 gele en grijze kleuren lichter en minder verzadigd, pui van 28 lichter. Resterend verschil: schuine foto's, verdiepingshoogtes, de uithangborden en het interieur; poses ± 3 m.
Eerste: `ronde1/vergelijk-1.png`; laatste: `ronde3/vergelijk-{1..4}.png`.

## Straatdek

Dit is plak 4 van de Oosterstraat: het straatdek is al vastgelegd in plak 1 (`docs/panden/oosterstraat-1.md`, `klinkerOker`).

## Herkleur (2026-12-25)

Baksteen per pand (`BR`) ×1,4: nr. 39 `#4c241d` → `#6a3229`, nr. 37 `#4f2820` → `#6f382d`, nr. 35 `#54281f` → `#76382b`, nr. 38 `#5e2a22` → `#843b30`, nr. 26 `#58281f` → `#7b382b`; was tegen de oude shader donkerder dan de foto gekozen. **Gezien**: roodbruine baksteen (Mapillary, bewolkt). **Geschat**: de factor. Zwart doek/luifel, stuc en steen niet aangeraakt.
