# Visserstraat, plak 1 (Visserstraat 1, 2, 4, 10, 12 en Oude Kijk in 't Jatstraat 48)

Script `scripts/bake/visserstraat-1.mjs` → `public/models/visserstraat-1.glb`: zes knopen, 6331 driehoeken, 114 kB
(baksteen 1324, schrijnwerk 4068, glas 107, pleister 392, natuursteen 108, neon 288, dak 32, ijzer 12). Geen extra draw calls
(dezelfde materialen; niet apart met `?stats=1` gemeten). Alle zes staan in `HERO_PANDEN`. Werkwijze: `docs/panden.md`.
Straatdek: `docs/straatdek.md` (profiel `Visserstraat`).

## BAG ↔ gevel (gecontroleerd)

De straatref-skeleton heeft alleen BAG/OSM-rijen. De indeling is gecontroleerd op footprints (plot) en foto's (Mapillary 2020):

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `ok48-voor` | 0014100010942222 | OKJ 48 (5,7 m, noordgevel aan de Visserstraat) | Hoekwinkel: gele houten pui (deur links, etalage), crème kroonlijstje, band glasblokken, donkerbruine baksteen, gele kozijnen. Gezien (164145198975118), hoogtes geschat. De OKJ-gevel (oost) is niet gebakken: geen foto |
| `v1-voor` | 0014100010944631 | Visserstraat 1 / OKJ 50, 52 (11,1 m) | Rode/bruine baksteen, drie lagen, witte vensters, groene deur links, etalage en donkerblauwe kap op de hoek. Gezien (164145198975118, 829090797699179), traveeverdeling **geschat** |
| `v2-voor` | 0014100010949418 | Visserstraat 2, 2a (11,0 m) | Donkerbruine baksteen, gele kozijnen, crème deur met trede, strekken. Gezien (829090797699179, 164145198975118); verdeling ramen bovenverdieping geschat |
| `v4-voor` | 0014100010910783 | Visserstraat 4 (4,6 m) | Lage schuur/huisje, olijfgroen geschilderd met messing plaatje. Gezien (829090797699179); het affiche is tijdelijk en weggelaten |
| `v10-voor` | 0014100010956498 | Visserstraat 10, 10a (5,3 m) | Wit gepleisterd, ronde pijler, teruggelegen erker, smalle hoge ramen. Gezien (491190381928335, 528849154793007); uitkraging geschat |
| `v12-voor` | 0014100010921050 | Visserstraat 12, 12a, 12b (3,9 m) | Roodbruine baksteen, vier lagen, witte boogvensters, zwarte boogdeur. Gezien (491190381928335, 313106213595231); aantal lagen en hoogtes geschat |

BAG-bouwjaren wijken af van de foto's (12: BAG 1930, foto lijkt 19e eeuw; 10: BAG 1870, foto lijkt 1930-stijl): de gevels
volgen de foto's en de footprints. Visserstraat 6 en 8 (BAG 0014100010946130, 21049) vallen buiten deze plak.

## Opschriften

Alleen OKJ 48: **VULPUNT** (OSM: copyshop, 2026): geen leesbare naam op de 2020-foto's; bordkleur en -vorm **geschat**
(donkerblauw, wit). Lilos Vintage en La Ca (OSM, Visserstraat 1 / OKJ 50-52) zijn niet op een foto te plaatsen: niet gebouwd.

## Bronnen

Mapillary (CC BY-SA 4.0, alleen kijkmateriaal, in `.cache`): 164145198975118, 829090797699179 (2020-03-20, kijken ENE),
491190381928335 (2020-03-20), 528849154793007 (2020-05-29), 313106213595231 (2020-05-24), 1163901534084327 (2020-03-20, OKJ).
De Mapillary-posities liggen 2-3 m naast de straatas: correctie via `dx`/`dz` hieronder. Commons: niets bruikbaars.

```standpunten
1 mapillary:164145198975118 dz=2 dx=1
2 mapillary:829090797699179 dz=2.5
3 mapillary:491190381928335 dz=2 dx=0.5
```

## Rondes (eerlijk geteld)

Drie vergelijkingsrondes, elk met drie standpunten, geen vierde (de rest zit buiten het plak: buurpanden Visserstraat 3-8/14
tussen de camera en de doelen, fietsen, affiches, goot van keien in de straat).
1. Eerste bak: posities kloppen; baksteen te rood/paars → kleuren naar de foto's; nis van Visserstraat 10 liet de BAG-schil zien.
2. Kleuren bruiner, achterwand in de nis.
3. Boogdeur Visserstraat 12 en iets bruiner Visserstraat 1. Bekeken: standpunt 2 en 3 (standpunt 1 opnieuw gebakken, niet opnieuw bekeken).
Niet gezien/open: ramen-indeling Visserstraat 1 en 12 bovenverdieping, de OKJ-gevel van nr. 48, geen eigen ronde per pand.
