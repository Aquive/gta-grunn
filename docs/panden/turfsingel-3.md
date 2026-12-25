# Turfsingel, plak 3: nr. 21, 19 en 17

Script `scripts/bake/turfsingel-3.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/turfsingel-3.glb`: drie gevelknopen (`t21-voor`, `t19-voor`, `t17-voor`), 1,5k driehoeken, 41 kB, +0 draw calls, glb-coplanar 0,4 m² (plint tegen muur).
Dubbelcheck: geen van de 6 BAG-id's was eerder gebakken (placements.json, bakscripts, docs/panden). **Niet gebakken: 23 (0014100010941637), 20a/b (0014100010944940), 22/30 (0014100010916633): geen bruikbare foto** (geen Mapillary; van de Commons-foto's bij deze plak toont alleen 'Turfsingel 195' de rij 17-21; 'Turfsingel 24-26' en '29' zijn andere panden). 23: RCE 18703 noemt gepleisterd pand met topgevel, omlijste ingang en goot op hoekconsoles; zonder beeld niet gebouwd.
Noordwand (gevels kijken naar het noorden); van links naar rechts gezien vanaf de straat: 21 (oost) → 19 → 17 (west).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `t21-voor` | 0014100010906488 (21, 1860) | rode baksteen, witte kroonlijst met console | 5,24 m | alleen de rechterrand (±1 m) gezien; assen, hoogte, dak geschat |
| `t19-voor` | 0014100010913436 (19, RCE 18702) | rode baksteen, twee hoge ramen met witte omlijsting (2×3 ruiten) en drie 15-ruits ramen boven, deur met ovaal bovenlicht rechts, blauwgrijze plint, pannendak | 6,69 m | **frontaal gezien** (alle assen en hoogtes uit de foto); klimop genegeerd; bovenlicht-ornament niet getekend |
| `t17-voor` | 0014100010909160 (17, 1953) | wit gepleisterde bovenbouw, bruin overstek, onder donkergrijze lijst met bakstenen ruitpatroon met glasstenen | 16,88 m | alleen de linkerrand (±1,2 m) gezien; de rest (5 assen, portaal) geschat |
Geen opschriften.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze): File:Groningen Turfsingel 195.JPG (CC BY-SA 3.0 nl, 2010-10, frontaal vanaf de stoep; 'Turfsingel 19' met de buren). Overige Commons-foto's bij deze plak (Turfsingel 24-26, 29, panorama 2007) toonden mijn panden niet. Geen Street View, geen Mapillary.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --wb 326,760,14,300`)
Foto: c11701218 (Commons 195, 1920×2560, bewolkt). wb-vak 326,760,14,300 = wit raamkozijn van de linkerbovenste ruit van 19 (zelfde licht als de muur; rood niet weggepoetst: factoren 0,93/1,03/0,95).
| Onderdeel | Vak | **hex in script** | Opm. |
|---|---|---|---|
| 19 baksteen | 130,830,140,350 | **#b08f82** | zonder wb #b68d85, met ander wb (onderkozijn) #bd8d78 |
| 19 plint | 130,2090,150,45 | **#769099** | |
| 19 deur | 1377,1712,180,250 | **#605b63** | |
| 19 dak | 640,390,350,100 | **#c3c6a1** | bemost, lijkt lichter dan verwacht |
| 21 baksteen | 4,1200,45,400 | **#c7b0a8** | smalle strook, veel voeg |
| 17 bovenbouw | 1700,150,170,300 | **#dde3dc** | bijna wit |
| 17 ruitwerk | 1740,1430,110,200 | **#a19a9a** | mengsel met glasstenen |
Geschat (niet gemeten): witte kozijnen/omlijstingen, zwarte roeden, glas, stoep, bruin overstek 17, leien dak 21, 17-portaal.
Let op: de foto is hoog-key (dak L 0,81, baksteen L 0,68); in het spel oogt de baksteen daardoor bleker/roziger dan op de foto. Niet op het oog bijgesteld; zie open punten.

## Standpunten

```standpunten
1 foto:panden/turfsingel-3/ref/c11701218-43.jpg campos=22.0,1.8,-312.0 look=25.3,3.4,-298.4 fov=42
2 foto:panden/turfsingel-3/ref/c11701218-43.jpg campos=15.0,3.2,-314.0 look=24.0,5.0,-298.0 fov=50
3 foto:panden/turfsingel-3/ref/c11701218-43.jpg campos=34.0,3.2,-314.0 look=24.0,5.0,-298.0 fov=50
```

## Rondes en kosten
3 shots in het referentielicht (`&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`): vorm, assen en plint van 19 kloppen met de foto (deur, ramen op de juiste plek); boom voor het midden van shot 1. Geen verbeterronde nodig. Straatdek ongewijzigd.

## Spawn (poort 5173 + referentielicht)
- `?campos=15.0,3.2,-314.0&look=24.0,5.0,-298.0&fov=50`
- `?campos=34.0,3.2,-314.0&look=24.0,5.0,-298.0&fov=50`
