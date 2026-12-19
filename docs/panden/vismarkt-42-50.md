# Vismarkt 42/44/44a, 46, 48 en 50

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/vismarkt-42-50.mjs` → `public/models/vismarkt-42-50.glb`
(werknaam van de agent: `vm-42-50`). Alleen voorgevels; de BAG-schil blijft erachter (`fitShells`). Gevellijn via `gevel()`
op de korte noordwestzijde van elke footprint (de lange randen zijn de zijmuren van diepe percelen).

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `vm42-voor` | 0014100010941699 | Vismarkt 42/44/44a: rode baksteen, witte kozijnen, 4 lagen (RCE 18722) | 5,1 m | BAG, Mapillary 2587081304930366 (kleur, lagen) |
| `vm46-voor` | 0014100010903933 | Vismarkt 46: wit gepleisterd, siervelden, 4 lagen (RCE 18723) | 4,2 m | Mapillary 475659066989058, 4405996506091916 |
| `vm48-voor` | 0014100010934675 | Vismarkt 48: donkergrijze natuursteen, balkon met gietijzeren hek op de eerste laag (RCE 18724) | 4,65 m | Mapillary 4405996506091916, 475659066989058 |
| `vm50-voor` | 0014100010927682 | Vismarkt 50 (1967): lichtgrijze bovenbouw met raamstroken, turquoise pui, rode neon Cantina Mexicana | 6,0 m | Mapillary 1125403144633410, 468885990864558, 4405996506091916 |

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/vismarkt-42-50/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Mapillary 2587081304930366 | CC BY-SA 4.0 | 2020-06-20 | Z (langs de rij) | standpunt 1: kleuren en volgorde 42→50 |
| Mapillary 475659066989058 | CC BY-SA 4.0 | 2020-06-22 | ZW | standpunt 2: 46, 48, 50 |
| Mapillary 4405996506091916 | CC BY-SA 4.0 | 2020-06-20 | ZW | standpunt 3: 46, 48 (balkon), 50 (pui) |
| Mapillary 1130904044042840, 1303109330086769, 385389922680217, 1125403144633410, 468885990864558 | CC BY-SA 4.0 | 2020 | ZW | aanvullend bekeken |
| RCE 18721–18724 | — | — | — | stijl en kroonlijst |

## Standpunten

```standpunten
1 mapillary:2587081304930366 yaw=-6
2 mapillary:475659066989058 yaw=-6
3 mapillary:4405996506091916 yaw=-6
```
De SfM-pose liep ~6° uit de yaw (correctie `yaw=-6`).

**Gezien:** volgorde en kleur van de vier gevels (rood/wit/donkergrijs/lichtgrijs), balkon van 48, turquoise pui en neonletters van 50, rechte kroonlijsten.
**Geschat:** raamverdeling (2 assen per gevel, rij-hoogtes), hoogtes (42 10,4 m, 46 10,6 m, 48 10,7 m, 50 12,8 m), siervelden van 46, pui's van 42/44/46/48 (grotendeels door bomen, fietsen en containers verborgen), toewijzing wit ↔ 46 en rood ↔ 42/44.
**Niet gedaan:** gevel van het diepe zadeldakpand 44a (zijkant), uithangborden en vlaggen, stucwerk van 46, Textieldruk-zonneschermen.
**Kosten:** 5,1k driehoeken, 385 kB, 4 knopen, +0 draw calls.
**Rondes:** 3 + nulmeting (`ronde0`–`ronde2` in `.cache/panden/vismarkt-42-50/`). Rest van het verschil: bomen, fietsen, containers, marktkramen.
Spawn: `?x=-112&z=262&h=2.7` (kijkt naar de rij).

**Materiaal:** de witte gevel van 46 (muur, omlijstingen, lijsten, siervelden) is `pleister`: in de GLB via een materiaal-override in `placements.json` (`vm46-voor`), in het script via `mat: 'pleister'`. Let op: de straatref-spec noemt Vismarkt 46 bruine baksteen; de toewijzing wit ↔ 46 is hier geschat (zie boven).

## Neutraal gemaakt

In het spel neutraal gemaakt (geen echte merknamen of logo's; de bronnen hierboven beschrijven wat er in het echt staat): Cantina Mexicana → MEXICAANS.
