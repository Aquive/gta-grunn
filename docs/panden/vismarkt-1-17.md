# Vismarkt 1 (Cappuvino) en 3/5 (Het Rousenhuis); Vismarkt 7 en 15–17 niet gebakken

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/vismarkt-1-17.mjs` → `public/models/vismarkt-1-17.glb`
(werknaam van de agent: `vm-1-17`). Oostkant van de noordwand van de Vismarkt, op de hoek met Tussen beide Markten.

**BAG ↔ gevels** (vastgesteld met OSM-winkelnodes: Cappuvino/Saigon/FEBO in 24700, Belsimpel in 0014100010938324,
Kruidvat in 0014100010906528, JD Sports in 0014100010911359):
- 0014100010924700 (Vismarkt 1) is een hoekpand met drie gevels: zuid aan de Vismarkt (4,6 m), oost aan Tussen beide
  Markten (9,8 m) en een korte noordoostgevel (3,8 m).
- 0014100010927631 (Vismarkt 3/5) is het smalle lichtgele pand **Het Rousenhuis** (SNEAKERS, 2020), direct links van
  Cappuvino. De straatref-spec noemt hier "ronde hoge vensters en Belsimpel": dat is de buurman 0014100010938324
  (rode baksteen, rondboogvensters). De spec heb ik niet aangepast.

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `vm1-zuid` | 0014100010924700 | donkere bakstenen pijler, één glasvak over drie lagen, gemengd rode bakstenen band met gouden letters CAPPUVINO, entree | 4,6 m | Mapillary 1142137069541128, 1151788351951463 |
| `vm1-oost` | 0014100010924700 | drie glasvakken in bronskleurige stijlen, zwarte band met witte letters per laag, terugliggende pui met crème kolommen: Saigon (rolluik), FEBO (rood paneel, automaten) | 9,8 m | idem, 379338190038329 |
| `vm1-noord` | 0014100010924700 | één glasvak met zwarte zonneschermen per laag | 3,8 m | 379338190038329, 1151788351951463 (randen) |
| `vm3-voor` | 0014100010927631 | lichtgeel pleister, drie assen, drie vensterrijen met zwarte kozijnen, fries 'Het Rousenhuis', witte kroonlijst; grijze pui met blauwe bovenlichten en SNEAKERS | 4,1 m | Mapillary 1142137069541128, 5857300077621052 |

**Niet gebakken (geen bruikbare foto):**
- **Vismarkt 7 + Westerkade (0014100010958683, 5,9 m)**: op geen enkele foto herkenbaar. Alle Mapillary-beelden
  voor de gevel staan tussen de marktkramen (2018, 2020) of kijken ernaast; vanaf de zuidwand staat er een marktwagen voor.
- **Vismarkt 15–17 (0014100010906528, 5,9 m, OSM: Kruidvat)**: alleen schuin en half verdekt gezien (Mapillary
  187977623182824 en 1934391690367151, 2020/2024): wit modern pand met een raamband. De BAG-hoogte (6,2 m) klopt niet
  met het beeld (eerder ~11 m, zo hoog als buurman 0014100010927607, Vero Moda). Te weinig voor een nabouw.

## Bronnen

Alleen als vorm- en kleurreferentie; lokaal in `.cache/mapillary/img/` (niet in git, niet in het spel).

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Mapillary 1142137069541128 | CC BY-SA 4.0 | 2020-05-29 | WNW, bijna frontaal op de oostgevel | lagen, vakken, pui; Rousenhuis-hoogtes; standpunt 3 |
| Mapillary 1151788351951463 | CC BY-SA 4.0 | 2020-05-29 | WNW | idem; standpunt 1 |
| Mapillary 5857300077621052 | CC BY-SA 4.0 | 2020-06-20 | NNW, op de hoek | Rousenhuis (fries, vensters); standpunt 2 |
| Mapillary 379338190038329 | CC BY-SA 4.0 | 2020-06-20 | NNW langs Tussen beide Markten | bakstenen band, pui, zonneschermen; standpunt 4 |
| Mapillary 187977623182824, 5842629755762062, 836597546934300, 1934391690367151 | CC BY-SA 4.0 | 2020/2024 | over de markt / langs de wand | identificatie 7 en 15–17 (niet gebakken) |
| 3D BAG (buildings.bin) | — | — | — | goot Vismarkt 1 ±15,2 m, muur Vismarkt 3/5 15,4 m |
| OSM-winkelnodes (city.json) | ODbL | — | — | gevel ↔ BAG |

Commons (`Groningen Vismarkt 1.jpg`, `Groningen Vismarkt 3.jpg`, Zairon 2015) bekeken: die tonen de zuidwand en de
Korenbeurs, niet deze panden.

## Standpunten

```standpunten
1 mapillary:1151788351951463 dx=-3.5 dz=-2.8
2 mapillary:5857300077621052
3 mapillary:1142137069541128
4 mapillary:379338190038329
```

- De SfM-poses zijn bruikbaar (Belsimpel en Cappuvino vallen op de goede plek); standpunt 1 is 4,5 m naar voren geschoven.
- Draai met `--extra "&date=2026-03-16&kerstmarkt=0"`. Let op: `verify-pand.mjs` zet zelf `&date=2026-06-23` (een
  dinsdag, marktdag) vóór `--extra`, en de eerste waarde wint. Mijn rondes liepen met een lokale kopie met 2026-03-16.

**Gezien:**
- Vismarkt 1: volgorde en aantal vakken (1 + 3), pijler links, bakstenen band, zwarte banden met letters, zonneschermen op de
  noordoosthoek, pui-indeling (Cappuvino-entree, Saigon-rolluik, FEBO met rood paneel, kolommen);
- verhoudingen pui : band : laag ≈ 3,25 : 1,1 : 3,7 m (frontaal, vak 3,27 m ≈ 66 px/m);
- Rousenhuis: drie assen, drie vensterrijen, fries met letters, kroonlijst, pui (geschaald op de Cappuvino-band).

**Geschat:**
- de bovenste laag en de dakrand van Vismarkt 1 (foto's kappen af); het dakterras/hekwerk is weggelaten;
- de diepte van de pui (0,7 m): de BAG-lijn ligt op de terugliggende pui, dus het glas staat 0,7 m vóór de BAG-lijn;
- de noordoostgevel (alleen op de rand van foto's);
- kleuren van het glas (de foto's tonen spiegeling, het spel toont kamers).

**Kosten:** 13 767 driehoeken (4 knopen, ~3,4k per gevel), 1368 kB, +0 draw calls. Letters zijn het zwaarst
(schrijnwerk 8,9k: elf keer CAPPUVINO klein, 'Het Rousenhuis', SNEAKERS; neon 2,2k), 1 krommesegment.

**Rondes:** 4, bewaard in `ronde0` (nulmeting) en `ronde1`–`ronde4` in `.cache/panden/vismarkt-1-17/`:
1. eerste bouw;
2. pui 4,4 → 3,25 m, lagen op de frontale foto, Rousenhuis hoger (kroonlijst 14,9 m), standpunt 1 naar voren;
3. pui en kolommen stonden achter de BAG-schil (onzichtbaar): Vismarkt 1 schuift 0,7 m naar buiten;
4. logovlakken weg, glas blauwer.

Wat nog verschilt, zit vooral buiten het pand: spiegeling in het glas, mensen en fietsen, de Belsimpel-buurman (generator).

Spawn: `?x=-29&z=178&date=2026-03-16&kerstmarkt=0` (hoek), vaste camera `?campos=-24.2,1.4,187.3&look=-32,1.6,181&fov=55&date=2026-03-16&kerstmarkt=0`.

## Neutraal gemaakt

In het spel neutraal gemaakt (geen echte merknamen of logo's; de bronnen hierboven beschrijven wat er in het echt staat): CAPPUVINO (11×) → KOFFIE; Saigon → NOEDELS; FEBO (2×) → SNACK; SNEAKERS → SCHOENEN. Blijft: Het Rousenhuis.
