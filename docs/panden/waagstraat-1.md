# Waagstraat, plak 1

```standpunten
1 mapillary:457768058648736 yaw=24
2 mapillary:305804674478583 yaw=24
3 mapillary:1419663728410973 yaw=24
4 foto:panden/waagstraat-1/ref/c2-43.png campos=5,2.2,117 look=-11,6.5,128.5 fov=50
```

Gebakken volgens `docs/panden.md`: `scripts/bake/waagstraat-1.mjs` → `public/models/waagstraat-1.glb` (5 gevelknopen, ~5,6k driehoeken, ~95 kB, 3 materiaalgroepen). Vite `--url http://localhost:5401/`.

## Bronnen

Mapillary 457768058648736, 305804674478583, 1419663728410973 (gebruiker ankeric, 2018-09-04, CC BY-SA 4.0). De OpenSfM-pose wijkt ~24° in yaw af (GoPro), daarom `yaw=24`; alleen kijkmateriaal, niet in git of spel. Standpunt 4 is een eigen frontaal camerastandpunt naast een uitsnede van foto 305804674478583.

## BAG ↔ gevels

Het Waagstraatcomplex (alle BAG-bouwjaar 1996, ~17 m) is één doorlopende gevel van vijf BAG-panden van 5,7 m, van links (zuidelijk einde, Guldenstraat/Tussen beide Markten) naar rechts (Waagplein), gezien vanaf de straat. De toewijzing komt uit projectie van de BAG-hoeken op de foto's (met de yawfout); de verdeling over de traveeën is **geschat**.

| Knoop | BAG | Gevel (geschat per travee) |
|---|---|---|
| `w913-voor` | 0014100010913454 | hoektravee: smalle glazen boog (2,4 m), crème hoekpilaster, blauw straatnaambord *Waagplein* |
| `w934-voor` | 0014100010934603 | brede glazen boog (3,5 m), zwart kozijnwerk, middenbalk, rond wit logo |
| `w955-voor` | 0014100010955915 | pijlertravee: baksteen, crème plint, smal hoog raam |
| `w948-voor` | 0014100010948870 | brede glazen boog |
| `w941-voor` | 0014100010941666 (Waagstraat 8) | pijlertravee |

## Gezien vs geschat

**Gezien:** paarsbruine baksteen, crème zandstenen imposten op de pijlers, rollaag boven de bogen, zwart kozijnwerk met middenbalk en bovenlicht, bovenramen met kruisroeden en crème omlijsting, bandlijsten, rond logo, straatnaambord *Waagplein*.
**Geschat:** patroon boog–boog–pijler–boog, alle hoogtes (boogaanzet 6,2 m, banden 8,4/12,3 m, goot 15,9 m), vensterverdeling (2 per travee), dakvorm, rechter pijlertravee.

## Opschriften

Geen zaaknaam vast te stellen (niet in OSM, niet leesbaar): het logo is een wit schijfje met donkere letters *vc* (script), zoals op de foto.

## Straatdek

`Waagstraat` in `src/lib/streetProfiles.js`: roodbruine klinkers in strekverband (`klinkerRoodroze`, zoals het Waagplein), van gevel tot gevel op één niveau; de lichtgrijze granietband langs de terrasgrens is niet gemodelleerd. Test: `tests/groundSurface.test.js`.

## Generator-wijkingen

`streetstyles.js` en `signPlan.js` slaan de generator-erkers (halve cilinders met zandsteenbanden) over voor panden met `b.pand3d`: ze staan niet op de foto's en zouden door het model steken.

## Herkleur (2026-12-25)

Baksteen `brick` `#6a4037` → `#945a4d`, `brickArch` `#7c4e43` → `#ae6d5e` (×1,4); komt nu overeen met de fotokleur (~#8b5a50, bewolkt) waar het script al "shader ~1,6× lichter" noemde. **Gezien**: paarsbruine baksteen, crème zandsteen. **Geschat**: de factor/zonkleur. Zandsteen `stone`, kozijnen en dak niet aangeraakt.
