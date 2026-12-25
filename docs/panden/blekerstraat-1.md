# Blekerstraat, plak 1 (alleen Westersingel 22, oostgevel)

Script `scripts/bake/blekerstraat-1.mjs` → `public/models/blekerstraat-1.glb`: één knoop `w22-oost` (BAG 0014100010909649, gevel 9,03 m aan de
Westersingel, uitsteek 0,25 m door de knik in de footprint); 1361 driehoeken, 23 kB, dezelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

De Blekerstraat zelf is niet bereden door Mapillary (alle opnamen liggen op de Westersingel, kijkrichting langs de straat); Commons heeft
alleen Blekerstraat 11-15a en 12. Een zichtlijntest op alle footprintranden (≥ 2,5 m) van het plak gaf alleen foto's voor de oostgevel van nr. 22.

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010909649 | Westersingel 22 | **gebakken**: alleen de oostgevel (Westersingel). De lange zuidgevel (16,6 m, Blekerstraat) en de noordgevel: geen foto |
| 0014100010913936 | Westersingel 18c/d, Blekerstraat 2, 2a | niet gebakken: geen foto |
| 0014100010958156 | Blekerstraat 2-1 (kapper Natas) | niet gebakken: geen foto |
| 0014100010915682 | Blekerstraat 4, 4a | niet gebakken: geen foto |
| 0014100010956365 | Blekerstraat 6 | niet gebakken: geen foto |
| 0014100010918024 | Blekerstraat 3a (0014100010918024) | niet gebakken: geen foto |
| 0014100010920904 | Blekerstraat 8, 8a | niet gebakken: geen foto |

BAG-controle: de footprints sluiten op de geveltekeningen in de foto's (nr. 22 = grote rode hoekvolume noord van de monding; Westersingel 18/20
(wijnwinkel, niet in dit plak) zuid van de monding).

## Gezien vs geschat

- **Gezien**: rood-oranje baksteen met crème natuursteenbanden, getrapte lateien en dorpels, schelpvormige velden boven de ramen van de begane
  grond, deur met stoep aan het noordeinde, drie bouwlagen, donker leien dak met dakkapellen (Mapillary 2020 en 2024).
- **Geschat**: aantal en plaats van de kolommen (4 × 2,2 m; de foto's zijn grazend), raamhoogtes en etagehoogtes (± 0,4 m), dakvorm
  (de hoektoren en dakkapellen niet exact), kleuren (donkerder gekozen i.v.m. de shader).
- Opschriften: geen (woonhuis).

## Straatdek

Niet aangepast: de Blekerstraat is op geen enkele foto te zien, dus geen profiel uit foto's af te leiden.

## Bronnen

Mapillary (CC BY-SA 4.0): 346445423537477 (2020-04-06), 184247146901085 (2020-05-29), 442630012105363 (2024-07-07), 3698894223760036, 1044590303699237. Alleen in `.cache`, nooit in git.

## Rondes (drie vergelijkingsrondes, `.cache/panden/blekerstraat-1/ronde1…3`)

r1 eerste bak (baksteen te donker, stenen banden grijs); r2 lichtere baksteen en steen, schelpvelden en stoep bij de deur; r3 dakkapel, steen
lichter, standpunt 1 met dx=-4. Resterend verschil: de SfM-poses wijken enkele meters af (standpunt 1 en 3 staan op het trottoir i.p.v. in het fietspad);
op standpunt 1 zit de gevel net buiten beeld, dus alleen standpunt 2 en 3 laten de gevel zien en die zijn grazend. De gevel is dus niet één-op-één
tegen de foto gelegd. Hoektoren, kozijnroeden en etagehoogtes zijn bij benadering.

```standpunten
1 mapillary:184247146901085 dx=-4 h=1.6
2 mapillary:346445423537477 h=1.6
3 mapillary:442630012105363 h=1.6
```

## Herkleur (2026-12-25)

Baksteen `brick` `#8f4631` → `#ac543b` (alleen ×1,2, niet ×1,4): de proefrender met ×1,4 (`#c86245`) werd een vlak, te oranje gevel naast de buurpanden; de oude hex was dus maar beperkt gecompenseerd. **Gezien**: oranjerode baksteen met crème lijsten (Mapillary, bewolkt). **Geschat**: de factor 1,2 (niet fotometrisch). Natuursteen, kozijnen en dak niet aangeraakt.
