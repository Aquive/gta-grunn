# Kattenhage, plak 1

Script `scripts/bake/kattenhage-1.mjs` → `public/models/kattenhage-1.glb`: knopen `k2-oost`, `k4-oost`, `k8-oost`, `k10-oost`, `k12-oost`;
3225 driehoeken, 71 kB, zelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010911008 | Kattenhage 2 (hoekhuis, okergele baksteen) | **gebakken**: oostgevel 12,4 m (Mapillary 1353192851731964, 646140056240457, 291004709341734) |
| 0014100010918001 | Kattenhage 4 (Aafje Wilsoorhofje, RCE 18535) | **gebakken**: witte gevel met bakstenen topgevel boven de ingang |
| 0014100010953152 | Kattenhage 8 | **gebakken**: geschat (drie vensters; geen ingang gezien) |
| 0014100010960306 | Kattenhage 10 | **gebakken**: geschat (ingang in het midden, twee vensters) |
| 0014100010941639 | Kattenhage 12 | **gebakken**: geschat (twee vensters) |
| 0014100010910746 | Kattenhage 1, 1a / Sint Walburgstraat 9-20 | niet gebakken: geen foto (straatref: geen beeld; de linkerbouwblok op 1353/646 is een ander pand) |
| 0014100010968039 | (horeca, 1974, h 2,9 m, achter de muur) | niet gebakken: geen foto |

BAG-indeling: de gevels van 4–12 liggen netjes op de BAG-lijnen (8,7 / 5,7 / 7,7 / 5,6 m); Kattenhage 2 heeft in de BAG één oostgevel van 12,4 m.

## Gezien vs geschat

- **Kattenhage 2, gezien**: okergele baksteen, blauwgrijze plint (~1,1 m), blinde hoektravee met straatnaambord en regenpijp, rode kozijnen met roeden en voordeur nr. 2, twee verdiepingsvensters met zwarte luiken, gouden kroonlijst met klossen, rood pannendak met twee dakkapellen en schoorstenen. **Geschat**: maten ± 0,3 m (schuine foto's, Mapillary-pose ± 3–5 m ernaast), positie van de vensters per travee, dakdiepte (nok 2,9 m achter de gevel), schoorsteenpositie.
- **Hofjeswoningen, gezien**: lage witte (geverfde) gevels met wit omlijste donkere vensters, zwart/blauwgrijs pannendak, bakstenen schoorstenen, bakstenen topgevel met witte windborden (nr. 4). **Geschat**: vensterverdeling per huis (RCE: nr. 4 zesruitsvenster, nr. 8 drie vensters van 15 ruiten, nr. 10 en 12 twee zesruitsvensters; de foto's zijn schuin en door haag en bussen gedeeltelijk bedekt), gootconsoles niet gemodelleerd, plint, deuren.
- Opschriften: geen (woonhuizen).
- Niet in het model: de gesnoeide lindes en de haag voor de woningen (props buiten het pand).

## Straatdek

`STREET_PROFILES.Kattenhage = { stoep: 'betonsteen' }` (grijsbruine betonstraatstenen, zoals de Turfsingel), zie `docs/straatdek.md`; rijbaan en rode fietsstroken volgen de BGT. Test: `tests/groundSurface.test.js`.

## Bronnen

Mapillary (CC BY-SA 4.0, 2018-09-04 en 2020-06-10): 1353192851731964, 646140056240457, 291004709341734, 273573301179640, 300963781498990, 302180451395694, 521390982202663. RCE 18535 (Aafje Wilsoorhofje). Alleen in `.cache`, nooit in git.

## Rondes (vijf vergelijkingsrondes, `.cache/panden/kattenhage-1/ronde1…5`)

r1 eerste bak: kleuren te fel, rode/witte kozijnblokken bedekten de ramen; r2 omlijstingen als vier stroken, kleuren donkerder; r3 pose-offset ontdekt (SfM ± 5 m: dx=-2,5 in de standpunten); r4 ground-floor-gaten lagen onder de muurplaat (plaat vanaf 0,4 m) en ruiten > 1,25 × 1,3 m geven de shader-etalage (twee smalle ruiten per venster); r5 schoorstenen op de dakvlakken, straatprofiel. Resterend verschil: kroonlijst en ramen vereenvoudigd, lindeboom en haag ontbreken, de woningen 8–12 grotendeels geschat, het dak van nr. 2 niet gedetailleerd.

```standpunten
1 mapillary:1353192851731964 dx=-2.5 h=1.7
2 mapillary:291004709341734 dx=-6 h=1.6
3 mapillary:646140056240457 dx=-2.5 h=1.7
```
