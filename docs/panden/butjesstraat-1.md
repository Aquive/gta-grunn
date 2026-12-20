# Butjesstraat, plak 1

Script `scripts/bake/butjesstraat-1.mjs` → `public/models/butjesstraat-1.glb`: vier knopen, drie BAG-panden.

```standpunten
1 foto:panden/butjesstraat-1/ref/28195877-43.jpg campos=-25,1.6,-158 look=-37,6,-159 fov=69
2 foto:panden/butjesstraat-1/ref/50253929-43.jpg campos=-62,1.6,-146.2 look=-71,6,-139.5 fov=80
```

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010927595 | Oude Ebbingestraat 52 (RCE 18642, 1900, G. Nijhuis) | **gebakken**: oostgevel (trapgevel) en zuidgevel aan de Butjesstraat |
| 0014100010923189 | Butjesstraat 2, 2a, 4, 4c (Insulinde, nr. 2) | **gebakken** (`ins-2`) |
| 0014100010937240 | Butjesstraat 4a, 4b, 4d, 4g | **gebakken** (`ins-4`) |
| 0014100010941657 | Oude Ebbingestraat 50 / Butjesstraat 2b-2p | niet gebakken: geen bruikbare foto |
| 0014100010955896, 0014100010955897, 0014100010958709 | Butjesstraat 1, 3-3b, Kleine Butjesstraat 1 | niet gebakken: geen foto (de Commons-foto van het kattencafé en LG-171 staan aan Oude Ebbingestraat 53 resp. elders) |

Let op: de erkergevel op de foto (Oude Ebbingestraat 54a) is BAG 0014100010906493, geen deel van dit plak. De BAG-indeling van de oudere straatref-doc (906493 voor de trapgevel) klopt niet: de trapgevel is 927595 (RCE 18642, nr. 52).

## Bronnen

- Commons *LG-Groningen- 182.JPG* en *183.JPG* (Effeietsanders, 2013-09-08, CC BY-SA 3.0 nl): Oude Ebbingestraat 52 met Handyman. Alleen in `.cache`.
- Commons *Groningen - fabriekspand Insulinde.jpg* (2016-02-19, CC BY-SA): Butjesstraat 2-4g, nachtopname.
- RCE 18642 / 486093 (omschrijving trapgevel, nissen, schelpbogen).

## Gezien vs geschat

- **Gezien**: trapgevel met gele speklagen, drie vensters met schelpbogen, nissen met de Johannessen, Handyman-pui (rood paneel, blauwe onderband, 2013); Insulinde: donkere baksteen, driedelige boogvensters, INSULINDE boven de deur van nr. 2, brede poort en smalle deur rechts.
- **Geschat**: alle maten (± 0,3 m), baaibreedtes van Insulinde (4,2/3,6/3,7/3,2 m), de zijgevel van nr. 52 (vensterverdeling), daken, kleuren (foto's op daglicht resp. nacht; Insulinde in het donker, baksteenkleur onzeker). De huidige zaak op nr. 52 is onbekend (Handyman is 2013; TrainMore zit op nr. 54).
- Straatdek Butjesstraat: warmgrijze kinderkopjes in de rijbaan (`kinderkopjesTaupe`), stoep `klinkerWarm` (gezien op LG-182 en Insulinde); verder geen markering.

## Rondes en kosten

Drie vergelijkingsrondes (`.cache/panden/butjesstraat-1/ronde1…3/`, gitignored). Ronde 1: gevel te geel (speklagen te zwaar, shader lichter), standpunt Insulinde keek langs de straat; ronde 2: baksteen donkerder/roder, speklagen dunner, standpunt 2 verlegd; ronde 3: Insulinde-baksteen donkerder, INSULINDE-letters kleiner, Handyman-bord kleiner, fov 80. Resultaat: 12018 driehoeken, 157 kB, geen extra draw calls. Blijft verschil: de smalle straat laat Insulinde niet frontaal zien (alleen schuin), diagonale ruitpatronen en tandlijst zijn vereenvoudigd, gevelbeelden en fiets ontbreken.
Spawn: `http://localhost:5173/?campos=-25,1.6,-158&look=-37,6,-159&fov=69` en `?campos=-62,1.6,-146.2&look=-71,6,-139.5&fov=80`.
