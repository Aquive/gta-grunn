# Boterdiep, plak 1

Script `scripts/bake/boterdiep-1.mjs` → `public/models/boterdiep-1.glb`: knopen `b2-4-voor`, `b6-voor`, `b8-voor`, `uno-voor`; ~6,5k driehoeken (neon/letters 2,7k), 112 kB, dezelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010953933 | Boterdiep 2, 2a, 4 (slagerij De Groene Weg) | **gebakken**: rode baksteen met witte erkerhoek, twee dakkapellen (gevel 10,7 m) |
| 0014100010939634 | Boterdiep 6, 6a | **gebakken**: laag donkerbruin huis, grijs pannendak (5,6 m) |
| 0014100010946900 | Boterdiep 8, 8a | **gebakken**: wit gepleisterd, drie boogvensters, rood pannendak (5,9 m) |
| 0014100010960038 | Nieuwe Ebbingestraat 5 (UNO) + fotowinkel ernaast | **gebakken**: de 13,2 m lange zuidoostgevel; UNO links (bakstenen puntgevel), pasfoto's/Foto Bouchier rechts (geschat) |
| 0014100010933651, 933653, 933652, 926611 | Boterdiep 14-9, 14-6/14b-g, 14-8/16b, 14 | niet gebakken: geen foto (Mapillary/Commons kijkt er niet naar) |
| 0014100010937700 | Boterdiep 2b (grijs hoekhuis) | niet in dit plak |

BAG-indeling: UNO staat in de OSM op de lange zuidoostgevel van 960038 (niet op de korte NO-gevels :7/:9). De footprint is niet convex: `gevel()` gaf 2,6 m uitsteek, vervangen door vaste 12 cm (zie poststraat-1).

## Gezien vs geschat

- **Gezien**: slagerij (donkere fascia met groene letters), rode baksteen met witte vensterkaders, witte hoek met erker; nr. 6 donkerbruin met witte kroonlijst en vier vensters; nr. 8 wit met drie boogvensters, zwarte fascia, rood pannendak met dakkapel; UNO: donkerrode baksteen, puntgevel met rond luik, zes witte vensters, antracieten pui met rode letters UNO, posters, uithangbord; buurman met erker, 'pasfoto's' (geel op zwart) en groen FUJI PRINT-bord.
- **Geschat**: hoogtes (± 0,5 m; BAG-hoogte wijkt af van de foto), vensterverdeling van nr. 6, de witte hoek van nr. 2-4 (achter een boom), dakdiepten, de fotowinkelgevel, plint/ingang slagerij. Logo's UNO (vork/lepel) niet nagebouwd.
- Opschriften: BIOLOGISCHE SLAGERIJ / DE GROENE WEG (groen/wit), UNO (rood, archivoBlack), pasfoto's (geel).

## Bronnen

Mapillary (CC BY-SA 4.0): 807895690101576, 299385038312569, 182066063781367, 498388917970738, 3563165377120594, 4210359919014071, 1153169808488659. Wikimedia Commons: *Uno, Groningen (2023) 01/02.jpg* (Donald Trung, 2023-01-03, CC BY-SA 4.0). Alleen in `.cache`, nooit in git.

## Straatdek

`STREET_PROFILES.Boterdiep = { stoep: 'betonsteen' }`; test in `tests/groundSurface.test.js`. Gezien: asfalt met rood fietsstrook, grijsbruine betonstenen met granieten band. Verschil: het spel toont een middenband tussen rijbaan en fietspad die op de foto een lage berm is.

## Rondes (drie vergelijkingsrondes, `.cache/panden/boterdiep-1/ronde1…3`)

r1 eerste bak (camera's stonden op de stoep: Mapillary-poses ± 6 m ernaast, dx/dz bijgesteld; UNO-camera zat in een tegenoverliggende muur); r2 pui UNO/buurman stond dicht (donker blok over het glas), baksteenkleur 2-4 lichter; r3 UNO schuin bekeken (smalle straat, geen frontaal standpunt mogelijk): inhoud klopt (puntgevel, zes vensters, letters, pui), maten niet pixel-voor-pixel. Resterend verschil: standpunt 3 is niet gelijk aan de foto; UNO-letters zonder vork/lepel; kozijnroeden vereenvoudigd.

```standpunten
1 mapillary:807895690101576 h=1.6 dx=-4 dz=5
2 mapillary:3563165377120594 h=1.6 dx=-4 dz=5
3 foto:panden/boterdiep-1/ref/uno-43.jpg campos=-107.5,2.2,-347.6 look=-105.5,5.5,-352.5 fov=85
```

## Herkleur (2026-12-24)

Baksteen `brick24`, `brick6`, `brickU`, `brickN` ×1,4 lineair lichter (`brick24` `#7a3a28` → `#8e4530`); was tegen de oude shader donkerder dan de foto gekozen. **Gezien**: rode baksteen nr. 2-4 en donkerbruin nr. 6 (Mapillary-foto's zijn bewolkt, dus de zonkleur is geschat). **Geschat**: de factor.
