# Munnekeholm, plak 1 (3b/3c, 5, 12, 14, 16, 18, 20)

```standpunten
1 mapillary:523659125477200
2 mapillary:813008195999591
3 mapillary:2830211167270673
4 mapillary:1143099572824690
5 mapillary:498648281357055
```

Script `scripts/bake/munnekeholm-1.mjs` → `public/models/munnekeholm-1.glb`: 8,6k driehoeken, 148 kB, dezelfde 3 materiaalgroepen.

## BAG ↔ gevel

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `mh12-voor` | 0014100010934717 | rode baksteen, zwarte pui, witte erker, 9,5 m | schuin gezien (Mapillary 2018-09), maten geschat |
| `mh14-voor` | 0014100010920612 | paarsbruine baksteen, boogvensters, 5,3 m | schuin gezien; indeling geschat (lijkt op 18) |
| `mh16-voor` | 0014100010958787 | donkere baksteen, zwarte pui, witte erker (OSM: Marc's) | schuin gezien; geen opschrift gezien, dus niet gebouwd |
| `mh18-voor` | 0014100010941711 | paarsbruine baksteen, ingang + 2 boogvensters, 3 boogvensters erboven | gezien (2021-04, 2018-09) |
| `mh20-voor` | 0014100010955952 | hoekwinkel: greige pleister, grijsgroene pui, gele kozijnen, bordeaux luifelband | gezien (2021-04, 2018-09); de blinde zijgevel niet gemodelleerd |
| `mh3-voor` | 0014100010925011 | 27,8 m: blinde-bogenmuur (zuid) + laag huis met 6-ruits kozijnen en ingang | gezien; dakvorm en bovenzijde geschat |
| `mh5-voor` | 0014100010948917 | Galerie Muskee (1997): steenplaten, granieten pilasters, rode letters | begane grond gezien (2018-09), bovenverdiepingen geschat |

## Bronnen

Alleen kijkmateriaal in `.cache` (gitignored): Mapillary CC BY-SA 4.0: 523659125477200, 1165900327172512, 1143099572824690,
498648281357055, 134012478786290 (2021-04-20); 813008195999591, 2830211167270673, 2760470810950446, 3736479266451673,
307980967522860, 461229685108896, 156652543071610 (2018-09-04); 489811405622106, 3666657920106459. Geen Street View.

## Rondes en rest

Drie vergelijkingsstanden (5 standpunten): ronde 1 massa/indeling, ronde 2 baksteen donkerder en straatdek, ronde 3 controle
vanuit standpunt 4 en 5 (zonder verdere wijziging). Eerste vergelijking `.cache/panden/munnekeholm-1/ronde1/vergelijk-1.png`,
laatste `.cache/panden/munnekeholm-1/vergelijk-5.png`. Rest: de erker van 16 is een kale doos, 14/16-indeling geschat, Muskee
bovenverdiepingen, 20 zijgevel, Marc's ontbreekt (geen foto van het opschrift), straatdek 2018 was nog asfalt.

## Straatdek

`STREET_PROFILES.Munnekeholm = { rijbaan: 'keperGeel', stoep: 'klinkerWarm', vlak: true }`. **Gezien** (Mapillary 2021-04 na de
herinrichting): gele/oranje klinkers van gevel tot gevel, keper op de rijbaan, blauwgrijze steenrij en goot. **Geschat**: kleur
(dashcam heeft een gele tint). In 2018-09 was het nog asfalt met verhoogde stoep.
