# Folkingestraat, plak 1: nr. 3, 5, 7, 9 (westwand) en Vismarkt 56 / 2-aa (oostwand)

Gebakken volgens `docs/panden.md`: `scripts/bake/folkingestraat-1.mjs` → `public/models/folkingestraat-1.glb` (zes gevelknopen op zes BAG-panden).

## Standpunten

```standpunten
1 mapillary:479532563258326
2 mapillary:2949117335410191
3 mapillary:792959648009938
4 mapillary:377848613550430
```

Vite `--url http://localhost:5388/`.

Camerapose = OpenSfM-pose uit `.cache/mapillary/meta-diepenring.json` (zonder correctie; de pose wijkt een paar meter af, dus maten komen uit
de BAG-breedtes en verhoudingen op de foto's). Extra beelden gedownload met het Mapillary-token (alleen `.cache`).

## BAG ↔ gevels (de spec-tekst klopt hier niet overal)

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `f3-voor` | 0014100010927698 (Folkingestraat 3, 3a) | klein grijsblauw gepleisterd pand, twee lagen, café (OSM 2024) | 4,4 m |
| `f5-voor` | 0014100010910974 (5, 5a) | grijsblauwe pleistergevel met crème omlijstingen, etalage + rondboogdeur | 9,3 m |
| `f7-voor` | 0014100010906587 (7, 7a) | witte houten pilasterpui, donkere baksteen erboven | 5,6 m |
| `f9-voor` | 0014100010955978 (9, 9a-c, Praediniussingel 8, Aweg 2b, Akerkhof 10-15) | rode baksteen met ruitmozaïek, glazen pui | 10,0 m |
| `vm56-zij` | 0014100010944521 (Vismarkt 56, RCE 18726) | lage baksteenmuur met bakgoot, kant Folkingestraat | 15,4 m |
| `f2aa-voor` | 0014100010905388 (Folkingestraat 2-aa) | lage baksteenschuur met lamellendeur | 7,5 m |

**Let op:** de straatref-spec beschrijft 5 en 7 omgekeerd: de grijsblauwe pleistergevel met crème omlijsting (ascoli) is **nr. 5**, de witte
pilasterpui met baksteen is **nr. 7**. Het ruitmozaïek en de glazen pui (spec: 'geen foto') staan op nr. 9 (Mapillary 1607790532751914, 377848613550430).
Vismarkt 56 hoekpand (0014100010955971, Pronk) is al gebakken in `vismarkt-52-56`; 0014100010944521 is het lage deel ernaast aan de Folkingestraat.

## Bronnen (alleen vorm-/kleurreferentie, niet in git)

| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Mapillary 479532563258326, 792959648009938, 486114505972740 | CC BY-SA 4.0 | 2020-07-19 / 05-24 / 06-21 | 3, 5, 7, lage muur (standpunt 1, 3) |
| Mapillary 2949117335410191, 315823786734172 | CC BY-SA 4.0 | 2020-06-27 | 5, 7, 2-aa (standpunt 2) |
| Mapillary 223320822540209, 881518805730678, 4654499854576861 | CC BY-SA 4.0 | 2020-06-24 / 05-23 / 06-21 | Vismarkt 56 en 2-aa |
| Mapillary 1607790532751914, 377848613550430, 159839379410310 | CC BY-SA 4.0 | 2020-06-22 / 04-25 | 9 (standpunt 4) |
| RCE 18726 (Vismarkt 56), 18451 | — | — | traveeën, dak |
| BAG, OSM (`.cache/osm`) | CC0 / ODbL | 2026 | footprints, namen |

## Opschriften

- **5**: foto 2020 *ascoli* (blauwe kleine letters, ruitvormig uithangbord); OSM (mei 2026) *Lily & Rose* → OSM wint; huisstijl geschat (wijnrood, schreef, op de crème fries).
- **7**: *Your Fashion Finds* (OSM 2026), letter/kleur geschat. **9**: *Willem Tredgett* (OSM 2023, juwelier), gouden letters op de pui: geschat. **3**: café zonder naam: geen bord.

## Gezien vs geschat

**Gezien:** 5 (pui, kleuren, traveeën, kroonlijst), 7 (pilasterpui, paneelplint, deur), 9 (ruitmozaïek, hoge vensters, deur, glazen pui), de lage muur (bakgoot, kleine ramen, lamellendeur).
**Geschat:** alle verdiepingshoogtes (BAG + 0,5-1 m), dakvormen, 3 grotendeels (alleen een randje op beeld), verdiepingen van 9 (niet op beeld), de rooster/klossen op de lage muur, de ruitmozaïek-indeling.
Geen bruikbare foto: de achter- en zijgevels (Praediniussingel, Aweg): niet gebakken.

## Straatdek

`Folkingestraat` in `src/lib/streetProfiles.js`: rijbaan en stoep `klinkerZand` (`#b98e5c`, oranje-zandkleurig, één vlak) i.p.v. `winkel` (grijs-beige): de foto's (2020) tonen oranje-zand klinkers in strekverband, rijbaan met twee blauwgrijze granieten stroken en een gebogen band (gezien: Mapillary 881518805730678, 377848613550430). De blauwgrijze stroken zijn niet apart getekend (geschat/overgeslagen); in de rijbaan ligt geen visgraat.
