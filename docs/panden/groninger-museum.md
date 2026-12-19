# Groninger Museum (Museumeiland)

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/groninger-museum.mjs` → `public/models/groninger-museum.glb`.
Eén knoop `museum` op landmark-footprint `8624` (OSM, `landmark: 'museum'`); het model is het hele gebouw, zonder BAG-schil.
Anker = midden van de georiënteerde bbox van de footprint, richting 176,3° (de "voorkant" is de zuidkant, naar het
Hoofdstation), `y = 0` (straatpeil; het museum staat in het Verbindingskanaal, de wanden lopen door tot −2,1 m).
`breedte` = 149 m: de Coop Himmelb(l)au-platen kragen boven het water uit.

1994, Alessandro Mendini met Philippe Starck (zilveren trommel), Michele de Lucchi (bakstenen onderbouw) en
Coop Himmelb(l)au (oostpaviljoen). Indeling (u west → oost, v noord → zuid) = de handgemaakte versie in
`src/landmarks-south.js` (`museum()`): die blijft de botsing (`museumSolids`), de vrije passage onder de luchtbrug en het
water bepalen. Het handgemaakte model zelf wordt overgeslagen zodra het gebakken model geladen is (`bakedLandmark`);
de betonnen landhoofden bij de bruggen blijven (`museumAbutments`).

| Onderdeel | Maat / uitvoering | Bron |
|---|---|---|
| De Lucchi-onderbouw | 31 × 31 m, 6,5 m hoog, getaluden baksteenwanden (boven 1,1 m terug), betonnen dakrand 1 m, deur en twee schuine trappen op de noordwand, steiger | Commons 2014-06-14 (noord), 2015-03-22 positie2 (west) |
| Starck-trommel | r 14,3 m, 7,4–16,6 m, zilveren aluminium (`ijzer`), 40 panelen met voegen, rij witte vazen in de bovenste paneelrij, glazen band eronder; kleurig windvaanbeeld (bol, gele/grijze/mintgroene vlakken) | Commons 2008-12-23 (detail), 2014-06-14 |
| Gouden toren | 12 × 8,5 × 30 m, goudgele tegelpanelen (`steenplaat`: voegen uit de shader), vier blauwe pinakels, vlaggenmast | Commons 2015-03-22, 2015-08-03 |
| Mendini-paviljoens | mintgroen pleister met turquoise tegelstipjes, rijen ramen met wit kozijn, blauwgroene voet met boogjes op de waterlijn; lila opbouw | Commons 2015-08-03, 2026-08-29 |
| Westvleugels bij de passage | lila met blauwgroene voet | Commons 2015-08-03 |
| Oostpaviljoen | wit blok met een dicht, kleurig tegelmozaïek (oranje, blauw, turquoise, geel, wit), lichtstrook onder de dakrand | Commons 2026-08-29 (Werkmanbrug) |
| Coop Himmelb(l)au | gekantelde staalwiggen, wit uitkragend volume, rode dakplaten, schuine glasscherven, zwarte scherf, rode reling | idem; vormen uit de handgemaakte versie |

Kosten: ~11,5k driehoeken, 682 kB; +0 draw calls (de gebakken panden delen 3 meshes; het handgemaakte museum verdwijnt uit de
merge van de zuid-landmarks).

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/groninger-museum/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons "20140614 Groninger Museum Groningen NL.jpg" (Wutsje) | CC BY-SA 3.0 | 2014-06-14 | vanaf het noorden (overkant kanaal) | onderbouw, trappen, deur, trommel, vazen |
| Commons "Groningen, het Groninger Museum positie2 foto9 2015-03-22 12.33.jpg" (Michielverbeek) | CC BY-SA 4.0 | 2015-03-22 | vanaf het westen | getaluden baksteen, toren, pinakels, paviljoenvoet met boogjes (standpunt 2) |
| Commons "Groningen Groninger Museum 01.jpg" (Zairon) | CC BY-SA 4.0 | 2015-08-03 | vanaf het stationsplein | totaalbeeld, kleuren lila/mint (standpunt 1) |
| Commons "Groninger Museum as seen from the Werkmanbrug.jpg" (Ferdi Tuinman) | CC BY 4.0 | 2026-08-29 | vanaf de Werkmanbrug (oost) | mozaïek, Coop-paviljoen, mintgroene gevel met stipjes |
| Commons "Groninger Museum.jpg" (Gouwenaar) | publiek domein | 2008-12-23 | detail | vazen, windvaanbeeld |

**Gezien:** de onderbouw met getaluden wanden en trappen, de zilveren trommel met vazen en het windvaanbeeld, de gouden
toren met pinakels, de kleuren van de paviljoens en de voet met boogjes, het mozaïek en de rode/witte Coop-delen.
**Geschat:** alle maten op de footprint en de handgemaakte indeling (geen eigen fotometing), de raamindeling van de
paviljoens, de vorm en stand van de Coop-platen (overgenomen), de turquoise trappentoren, de groene gangen en de blauwe
ronde schakel (niet op de gebruikte foto's), het mozaïekpatroon (vast patroon, niet het echte).
**Niet gedaan:** opschriften en tentoonstellingsdoeken, de loopbrug naar het station (eigen brugobject), het interieur.

## Standpunten

```standpunten
1 foto:panden/groninger-museum/ref/06.jpg campos=-110,1.7,900 look=-20,9,795 fov=55 up=0,1,0
2 foto:panden/groninger-museum/ref/05.jpg campos=-135,1.7,800 look=-40,9,792 fov=50 up=0,1,0
```

Spawn: `?x=-100&z=905&h=0.63` (stationsplein, zicht op het museum), overzicht `?cam=museum&from=e&d=110&y=22`,
vergelijking `?campos=-110,1.7,900&look=-20,9,795&fov=55`.
