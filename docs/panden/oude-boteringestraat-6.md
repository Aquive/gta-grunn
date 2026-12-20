# Oude Boteringestraat, plak 6 (61, 59, 57, 55, 53)

Script `scripts/bake/oude-boteringestraat-6.mjs` → `public/models/oude-boteringestraat-6.glb`: vijf knopen (`ob61-voor`, `ob59-voor`,
`ob57-voor`, `ob55-voor`, `ob53-voor`) op vijf BAG-panden, oostwand (kijkt naar WZW) van noord naar zuid. 7,5k driehoeken
(letters/neon ~0,5k), 116 kB, geen nieuwe materialen: +0 draw calls. Alle vijf BAG-id's staan in `HERO_PANDEN`.
Straatdek: al vastgelegd door plak 1 (`docs/panden/oude-boteringestraat-1.md`), niet gewijzigd.

## BAG ↔ gevel (gecontroleerd)

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `ob61-voor` | 0014100010941646 | 61, 61a (3,6 m, 1915) | Smalle bakstenen gevel, twee boogvensters op de eerste verdieping, twee vensters met witte strek erboven, witte kroonlijst. **Gezien** schuin (bovenverdiepingen); begane grond (achter een bus) **geschat** |
| `ob59-voor` | 0014100010909151 | 59 (5,8 m, 1897) | Art nouveau: twee deuren met fronton, twee boogramen, houten erker op stenen console, getrapte topgevel met pinakel. **Gezien** schuin; erkerhoogte (± 3 m), deuren en gevelmaten ± 0,3 m; topgevel **geschat** |
| `ob57-voor` | 0014100010917770 | 57, 57a-d (6,8 m) | Drie traveeën bruine baksteen, okergele kozijnen, twee boogramen + boogdeur beneden, hoge vensters boven, okergele kroonlijst. **Gezien**; streepmarkiezen en voortuinbeplanting niet nagebouwd |
| `ob55-voor` | 0014100010948860 | 55, 55a, 55b (5,8 m, 1936) | Donkerbruine baksteen, witte kozijnen, twee verdiepingen hoge erker rechts, etalage met tochtroosterpoort en betonluifel. **Gezien** schuin; verdeling bovenverdiepingen ± 0,3 m |
| `ob53-voor` | 0014100010923201 | 53 (OSM Metamorphose) | Crème gestuct, drie traveeën met salmon kozijnen, houten pui (okergeel), gele markies, lichtblauwe beschilderde reclameband, gele piramide-uithang. **Gezien** schuin; de BAG geeft 7 m, de foto's tonen drie lagen (± 11 m) |

BAG-indeling klopt met de foto's. De gele piramide-uithang hangt op de foto op de grens van 53 en 51; hij staat hier aan de rechterrand van 53.

Niet gebakken (geen bruikbare foto): **Oude Boteringestraat 52 / Havenstraat 1-2** (0014100010916147) en **60 / Boteringeplaats 1-3-1** (0014100010923199)
op de westwand: alle Mapillary-opnamen langs de straat kijken in de rijrichting (±150°) en zien de westwand alleen op het uiterste randje van het beeld;
geen frontale opname, geen Commons-foto. De opdracht noemde zeven BAG-panden; twee daarvan zijn niet gebakken (de zichtlijnmeting telde de
streepgevels van de westwand als 'zicht', maar het zijn rand-op-beelden).

## Opschriften

| Pand | Naam | Bron | Besluit |
|---|---|---|---|
| 53 | Metamorfose (OSM: Metamorphose) | Mapillary 805217043725053 (2021): gele piramide-uithang met 'METAMORFOSE' en piramidelogo in de etalage; lichtblauwe schildering op de reclameband | uithang nagebouwd met letters (archivoBlack, bruin op geel); de schildering als vlak met donkere figuren, **geschat** |
| 61, 59, 57, 55 | (geen) | woonhuizen, geen gevelopschrift | geen |

## Bronnen

Beelden alleen in `.cache/mapillary/img/` en `.cache/panden/oude-boteringestraat-6/` (gitignored), nooit in het spel.
Mapillary (CC BY-SA 4.0, 2021-04 / 2021-06 / 2020): 842258376374443, 805217043725053, 2988697714683488, 328258015304094, 2597992683838290,
287307903058736, 825178834787794, 371635887602311, 207795497878529, 389957749116619, 300093291596188. Geen Commons-foto's van deze gevels.

## Maten: gezien vs geschat

Alle foto's zijn grazend (≥ 50° t.o.v. de gevelnormaal), daarom geen pixelmaat: breedtes uit de BAG, hoogtes uit deurhoogte (2,5 m) en
verdiepingen. 59: erker 4,5–7,6 m, topgevel 9,6 → 12,5 m (+ pinakel). 57: ramen 4,75–7,7 / 8,35–11,0, kroonlijst 11,25. 55: etalage 0,45–3,15,
luifel 3,25, erker 4,2–10,2. 53: pui 0,55–3,45, band 3,9–4,95, ramen 5,0–7,3 / 8,3–10,1. 61: boogvensters 3,9–5,7, vensters 6,3–8,0.

## Kosten

7.460 driehoeken (letters ~0,5k), 116 kB, +0 draw calls.

## Rondes (eerlijk geteld: 4 vergelijkingsrondes, `.cache/panden/oude-boteringestraat-6/ronde1…4`)

r1: eerste bak; de SfM-pose wees ~10° ernaast (cameraverschuiving `dx=-1 dz=3` nodig). r1b: pose bijgesteld (dx/dz) en vergeleken. r2: kleuren van 59 en 61 donkerder
(shader maakt baksteen lichter). r3: erker van 59 was twee verdiepingen hoog, op de foto ± 3 m: teruggebracht, vensters links/rechts van de erker herverdeeld.
r4: kleur 57 warmer, extra hoge standpunten (4, 5) voor topgevel en pui. Resterend verschil: bovenste verdiepingen van 59 en 55 vereenvoudigd,
streepmarkiezen en bloemen ontbreken, begane grond 61 geschat, de generator-gevel van 63 en 51 staat ernaast.

Spawn: `http://localhost:5173/?campos=-205.1,1.6,-127.8&look=-200.6,1.85,-118.9&fov=52` (59/57/55) en `?campos=-206,9,-124&look=-192,9,-124&fov=75` (bovenaanzicht).

```standpunten
1 mapillary:842258376374443 dx=-1 dz=3 h=1.6
2 mapillary:805217043725053 dx=-2.5 dz=-1.5 h=1.6
3 mapillary:2988697714683488 dx=-1 dz=3 h=1.6
4 foto:mapillary/img/842258376374443.jpg campos=-206,9,-124 look=-192,9,-124 fov=75
5 foto:mapillary/img/842258376374443.jpg campos=-205,3,-108 look=-188,6,-107 fov=60
```
