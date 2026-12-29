# Ganzevoortsingel, plak 2: nr. 4 en nr. 6 (6a)

Script `scripts/bake/ganzevoortsingel-2.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/ganzevoortsingel-2.glb`: twee gevelknopen (`gz4-voor`, `gz6-voor`), 1218 driehoeken (31 kB), geen extra draw calls boven de gewone pand-batch.
Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json` en `scripts/bake/*.mjs`).
Noordoostwand (gevels kijken naar het noordoosten; links = zuidoost): 2a (48941), **4 (37300)**, **6/6a (27687)**, 8/8a (34676), 10 (17793); 17/17a (27686) staat aan de overkant.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `gz4-voor` | 0014100010937300 (Ganzevoortsingel 4; h 9,11) | rode baksteen, begane grond vierkant raam + boograam, rechts dubbele zwarte deur met bovenlicht en witte middenstijl, drie hoge ramen boven, witte banden en consoles | 5,28 m | Mapillary 517491996283484 (frontaal), 2853584414901151 |
| `gz6-voor` | 0014100010927687 (Ganzevoortsingel 6, 6a; h 8,94) | zusterpand: twee boograamen, deur rechts met witte middenstijl, drie hoge ramen boven | 5,24 m | Mapillary 2853584414901151 |

**Niet gebakken:** 2a (48941: foto 517 laat maar het rechterdeel zien, ± 3 van 8 m; groene dubbele deur met nis en kruis), 8/8a (34676, alleen aan de rand van foto 285, oranje kozijnen), 10 (17793) en 17/17a (27686): geen bruikbare foto. De enige Commons-treffer (`Herman van der Veer.jpg`, 38323090) is een selfie en is niet gebruikt (verwijderd uit de cache).

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary-beelden (CC BY-SA 4.0), dashcam, 1920×1080, opname 2020-05-25 ±16:32 (beide beelden uit één rit):
- 517491996283484: computed positie (53.214115, 6.561714), kijkrichting 192°; frontaal op nr. 4.
- 2853584414901151: (53.214166, 6.561730), kijkrichting 204°; frontaal op nr. 4 + 6, tegenlicht (flare).
De beelden zijn naar 4:3 gepad (`.cache/panden/laan-ganz/ref/*-43.jpg`). Geen Street View (sleutel ontbreekt).
Identificatie: foto 517/285 laten dezelfde gevel zien (smal raam links, breed boograam, deur rechts met middenstijl) met links daarvan het smalle groene-deur-pand (2a); BAG-volgorde en breedte (5,3 m ≈ 1125 px aan de gevel) bevestigen nr. 4 (linkerhelft in foto 285), nr. 6 (rechterhelft).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --schaduw --wit <vak>`)
De gevels staan op de foto's in de schaduw (zon in het westnoordwesten, 16:32; flare rechtsboven).
| Wat | Foto | Meetvak | wit-vak (zelfde schaduw) | **hex in script** |
|---|---|---|---|---|
| baksteen nr. 4 / 6 | 517 | 1370,420,60,240 (#af8c74) en 765,420,35,250 (#b39881) | 1092,380,24,320 (wit kozijn, anker #a3a29f, L 0,71, niet overbelicht) | **#b08f78** (gemiddelde van de twee pijlers) |
| plint | 517 | 1000,770,250,60 | idem | **#816f60** |
| deur | 517 | 1650,560,100,220 (rechter blad; linker blad geeft weerspiegeling) | idem | **#393835** |
| kozijnen / banden | — | wit anker | — | **#efece4** (`WIT`) |
Controle: gamepixel op de baksteen in schaduw (#6d5c50) ≈ fotopixel in de pijler (#705a4a). Foto 285 niet voor kleur gebruikt (blauwe flare/tegenlicht: wit anker #898d98 geeft roze hexen). Geschat: dak (#4d4a4a), glas, dakhelling/nokhoogte (BAG h), deurblad nr. 6 (klimop).

## Gezien vs geschat
**Gezien:** assen van ramen en deuren (foto 517 en 285 geven dezelfde plaatsing), boogramen, consoles tussen de lagen, banden, plint, bovenlicht.
**Geschat:** raamhoogtes (uit ≈ 106 px/m en de schaal van foto 517), dakvorm en kleur, kroonlijst/goot, diepte.

## Standpunten

```standpunten
1 foto:panden/laan-ganz/ref/m517491996283484-43.jpg campos=-318.6,1.5,587.7 look=-320.7,1.5,597.5 fov=42
2 foto:panden/laan-ganz/ref/m2853584414901151-43.jpg campos=-317.6,1.5,582.0 look=-321.7,1.5,591.1 fov=42
```

Cameraposes: Mapillary `computed_geometry` + `computed_compass_angle`, camerahoogte 1,5 m (fietsdashcam; aanname), fov 42° (verticaal in de 4:3-pad). Beoordeeld in `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.
Spawn-URL: `http://localhost:5173/?campos=-318.6,1.5,587.7&look=-320.7,1.5,597.5&up=0,1,0&fov=42&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`
