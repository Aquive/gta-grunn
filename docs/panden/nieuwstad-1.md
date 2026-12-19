# Nieuwstad, plak 1: Rabbinaatshuis (nr. 30) en nr. 51-53

Gebakken volgens `docs/panden.md`: `scripts/bake/nieuwstad-1.mjs` → `public/models/nieuwstad-1.glb` (drie gevelknopen op twee BAG-panden, ~3,4k driehoeken, ~58 kB).

## Standpunten

```standpunten
1 mapillary:177807400801583
2 mapillary:3427261430709416
3 mapillary:321717529309856 dx=2
```

Vite `--url http://localhost:5400/`. Pose = OpenSfM; standpunt 3 met `dx=2` (de pose wijkt ~2 m af). Spawn-URL's: `?campos=-91.7,2.5,478.4&look=-88.5,2.8,487.8` (Rabbinaatshuis), `?campos=-172.6,2.4,517&look=-172.3,2.7,507` (nr. 51-53).

## BAG ↔ gevels

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `n30-noord` | 0014100010906569 (Nieuwstad 30 + 14 appartementen; Rabbinaatshuis, RCE 485955, badhuis 1890) | noordgevel (Folkingestraat-kant): crème stucwerk hoek met twee rondboogramen, poort, pilasters met spiegels, groot driedelig venster + blindnis, geveltop met rondvenster | 24,3 m |
| `n30-west` | idem | westgevel aan de Nieuwstad: donkere baksteen, crème pilasters, drie kruisvensters | 13,0 m |
| `n51-voor` | 0014100010925012 (Nieuwstad 51, 53) | grijs gepleisterd huis met zwarte houten pui (drie glasvlakken, middendeur), drie witte ramen, bolkroonlijst | 10,9 m |

**Niet gebakken (geen bruikbare foto of geen straatgevel):** Nieuwstad 25 (0014100010958785): de enige straatgevel is 4 m breed aan de dwarsstraat, de oostmuur ligt achter een ander pand; Nieuwstad 27a/b (0014100010938861) en Nieuwstad 3 / Haddingestraat 47 (0014100010927656): geen foto die de gevel toont. In de Mapillary-beelden staat bij de Nieuwstad de pui *De Boergondiër* (gele deuren, Groninger vlag) en *Bonne Saucisse*: dat zijn andere BAG-panden dan de lijst van deze plak, dus buiten de opdracht.

## Bronnen (alleen vorm-/kleurreferentie, niet in git)

| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Mapillary 177807400801583, 3427261430709416, 942165229955155, 431134014586700, 311014703731634 | CC BY-SA 4.0 | 2020 | Rabbinaatshuis |
| Mapillary 321717529309856, 312119386989579 | CC BY-SA 4.0 | 2020 | nr. 51-53 |
| RCE-omschrijving rijksmonument 485955 | feiten | | indeling Rabbinaatshuis |

## Gezien vs geschat

**Gezien:** crème hoekpartij met twee rondboogramen, pilasters met spiegels, poort, geveltop met rondvenster, bakstenen vlakken; grijs huis met zwarte pui en drie witte ramen.
**Geschat:** het oostelijke deel van de noordgevel (verborgen achter huizen), alle kroonlijst- en nokhoogtes, de westgevel-indeling (scherpe hoek), hoogte van nr. 51-53 (BAG 6,55 m lijkt laag ten opzichte van de foto; model 7,6 m), glasindeling.

## Opschriften

Geen winkelnamen op deze gevels (Rabbinaatshuis = wonen; nr. 51-53 toont geen opschrift op de foto, OSM geeft er niets).

## Straatdek

Niet vastgelegd: de Nieuwstad is in het spel al een klinkerstraat (visgraat) en de beelden tonen dezelfde herringbone met granietgoten; geen profielwijziging in deze plak (open punt: lichte granietgoot zoals op de foto's).

## Rondes

4 vergelijkingsrondes (1 = eerste bak; 2 = kleur + nr. 51 volle breedte; 3 = raamhoogtes Rabbinaatshuis, nr. 25 geschrapt; 4 = ramen nr. 51). Vergelijkingen in `.cache/panden/nieuwstad-1/ronde1…4/`.
