# Burchtstraat, plak 1 (gebakken: Oosterstraat 67 en 69)

Script `scripts/bake/burchtstraat-1.mjs` → `public/models/burchtstraat-1.glb`.

```standpunten
1 mapillary:185784643408561
2 mapillary:1875092659309660
3 mapillary:526181805059014
```

## BAG ↔ gevel

De plak bestaat uit vijf BAG-panden. De Burchtstraat is hier een steegje van ~3 m breed tussen 925015 en de huisjes aan de overkant: er is geen enkel Mapillary-beeld waarop de steeggevels te zien zijn (alle sightlines geblokkeerd). Gebakken zijn daarom alleen de gevels aan de **Oosterstraat**, waar wél beelden van zijn.

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `o67-voor` | 0014100010925281 (Oosterstraat 67, gem. monument, 6,3 m) | donkerrode baksteen, twee bouwlagen segmentboogramen met ruitjesglas, donkergroene pui met O'Malley's (vergulde letters), granieten plint, bordes links | gezien (1875092659309660, 185784643408561, 777850693102595); verdiepingshoogtes geschat; schreeflettertype geschat |
| `o69-voor` | 0014100010925015 (Oosterstraat 69, 1699, 8,3 m) | Café Knarie op de hoek met het Burchtstraatje: donkerrode baksteen, drie assen, witte omlijstingen, kroonlijst met consoles (RCE 18606), omlijste rondboogingang rechts | gezien (185784643408561, 1875092659309660); ingang en begane grond deels achter boom/terras, geschat |

NB: de straatref-spec van de Oosterstraat (`docs/straatref/oosterstraat.md`) kent RCE 18606 aan nr. 67 toe; volgens de BAG-koppeling is dat nr. 69 (Knarie). O'Malley's = 925281.

**Niet gebakken (geen bruikbare foto):** 0014100010913555, 0014100010913554 en 0014100010948976 (1915-huisjes aan de zuidzijde van het steegje, ~5,8 m breed), en de Burchtstraat-/steegzijde (19,5 m) van 925015 en de lange zijkant van 925281. Opnieuw proberen zodra er beeld van binnen het steegje komt.

## Bronnen (alleen kleur-/vormreferentie, niet in git)

| Beeld | Gebruikt voor | Licentie |
|---|---|---|
| Mapillary 185784643408561 (2020-05-09), 1875092659309660 (2020-04-25), 526181805059014 (2020-05-03) | 67, 69, straatdek | CC BY-SA 4.0 |
| Mapillary 777850693102595 (2018-09-04) | 67 (pui, deur) | CC BY-SA 4.0 |

Wikimedia Commons: geen bruikbare foto. Referenties lokaal in `.cache/panden/burchtstraat-1/ref/`.

## Straatdek

Niet gewijzigd: `Oosterstraat: { rijbaan: 'asfalt', stoep: 'klinkerOker' }` (oosterstraat-1) klopt met de foto's hier (asfalt, grijze klinkerstrook westzijde, oker klinkerstoep). Het Burchtstraat-steegje zelf is niet gefotografeerd: geen profiel.

## Rondes (eerlijk: 2, niet 3)

Kosten: 7 536 driehoeken (schrijnwerk 2196, neon 3357), 107 kB, geen extra draw calls.
- **Ronde 1** (`ronde1/`): ligging en volumes goed; nr. 69 te laag (drie bouwlagen i.p.v. vier) en pui O'Malley's te groen.
- **Ronde 2** (`ronde2/`, standpunten 1–3): nr. 69 met drie bovenverdiepingen, kroonlijst op 11,7 m, pui O'Malley's bijna zwart. Daarna komt het geheel globaal overeen; het resterende verschil zit buiten het pand (platanen, terrasbank, fietsen, Knarie-eendjesborden, mensen). Een derde ronde is niet gedaan omdat de plak maar twee fotografeerbare gevels heeft.
