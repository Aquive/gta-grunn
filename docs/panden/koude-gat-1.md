# Koude Gat, plak 1 (alleen Vismarkt 6)

Script `scripts/bake/koude-gat-1.mjs` → `public/models/koude-gat-1.glb`: één knoop `v6-voor` (BAG 0014100010909237,
Vismarkt 6, RCE 486633; gevel 4,88 m).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010909237 | Vismarkt 6 | **gebakken**: Commons 2010 frontaal door het steegje |
| 0014100010953142 | Vismarkt 12 (backWERK) | al gebakken in `vismarkt-12-24` |
| 0014100010906532 | Tussen beide Markten 6 | al gebakken in `vismarkt-12-24` |
| 0014100010930336 | Vismarkt 4 | niet gebakken: geen foto (Mapillary kijkt weg, Commons niets) |
| 0014100010920538 | Vismarkt 8 (Falafel Killisly) | niet gebakken: geen foto |
| 0014100010906545 | Vismarkt 10 (Pure) | niet gebakken: geen foto |
| 0014100010944529 | Herestraat 9 / Vismarkt 2 (GrandOptical) | niet gebakken: geen foto |

## Bronnen

- Commons: *Groningen Vismarkt 6.JPG* (CWKramer, 2010-10-25, CC BY-SA 3.0 nl), pageid 11878353. Alleen in `.cache`.
- RCE 486633: Vismarkt 6, classicistisch winkelhuis ± 1840, drie bouwlagen onder schilddak, drie raamtraveeën, gestuct met
  schijnvoegen, cordonlijst met balkon, dakkapel met rolwerk en hijsbalk.

## Gezien vs geschat

- **Gezien**: gele omlijstingen en kroonlijst op crème stuc, donkerrode kozijnen met roeden, middenraam met rondboog en
  waaier (beide verdiepingen met balkon), gele balusters, gele pui met boogdeur (waaier, nr. 6), twee etalageruiten, gele
  plankendeur rechts, schilddak met dakkapel en bruingroene pannen.
- **Geschat**: maten (± 0,2 m; schaal 132 px/m op de BAG-breedte), de dakvorm achter de gevel, kleuren (foto op regenachtig licht).
- Opschriften: geen (de foto toont "Mijn Sieraadje" als affiche; OSM noemt nu Bob's Wafels op nr. 6 maar zonder foto van het bord).

## Standpunten

```standpunten
1 foto:panden/koude-gat-1/ref/p6-43.jpg campos=-5.5,1.6,182.1 look=3.4,5.0,193 fov=44
2 foto:panden/koude-gat-1/ref/p6-43.jpg campos=-7,6.5,185 look=3.4,8.5,193 fov=50
```

## Rondes en kosten

Acht vergelijkingsruns (`.cache/panden/koude-gat-1/ronde1…8/`, gitignored). Lessen: de eerste camera stond in het naastgelegen
baksteenpand (BAG-ray-test: de vrije kijkrichting naar de gevel is 230°, afstand ± 14 m); `steppedProfile` stapelt de hoogtes
(mijn kroonlijst was 1,15 m i.p.v. 0,7 m en verborg het dak); een dakkapel of dakdeel vóór z = −0,5 telt voor `fitShells` als
gevelplaat; het dak moet ≥ 2 m diep zijn zodat de schil de dakhelling volgt. Resultaat: 2083 driehoeken, 30 kB, geen extra
draw calls (zelfde drie materiaalgroepen). Verschil dat blijft: het dak is bij dit standpunt grotendeels verborgen achter
het buurpand, de dakkapel is kleiner dan op de foto, pannenkleur geschat, winkelinterieur en fietsen ontbreken.
Spawn: `http://localhost:5173/?campos=-5.5,1.6,182.1&look=3.4,5.0,193&fov=44`.
