# Noorderhaven, plak 1 (3, 5, 6, 4 en Oude Kijk in 't Jatstraat 66)

Script `scripts/bake/noorderhaven-1.mjs` → `public/models/noorderhaven-1.glb`. Zie *Rondes*.

```standpunten
1 foto:panden/noorderhaven-1/ref/p-c-nh3.jpg campos=-395.807,5.31,-143.021 look=-409.223,5.31,-169.854 fov=24.9
2 foto:panden/noorderhaven-1/ref/p-c-nh57.jpg campos=-407.327,5.40,-137.132 look=-421.072,5.40,-163.798 fov=29.8
3 foto:panden/noorderhaven-1/ref/p-c-rce4067.jpg campos=-409.103,4.36,-131.349 look=-393.345,4.36,-105.821 fov=32.4
4 foto:panden/noorderhaven-1/ref/p-c-ok66.jpg campos=-353.9,4.8,-119.2 look=-366.4,4.8,-117.3 fov=60
5 mapillary:828829794426251 h=1.6
6 mapillary:2805144976465123 h=1.6
```

## BAG ↔ gevel (gecontroleerd met projectie van de BAG-hoeken op Mapillary 828829794426251/2805144976465123 en met de nummerplaatjes op de Commons-foto's)

De BAG-indeling wijkt hier twee keer af van wat je zou verwachten:

- **Noorderhaven 4 (0014100010928101)** is niet het witte huisje dat naast nr. 6 staat, maar het hoge bakstenen blok uit 1940 (deurbellen 4a/b/c) *links* van nr. 6 gezien vanaf het water; het witte huisje rechts van nr. 6 is nr. 8.
- **Oude Kijk in 't Jatstraat 66 (0014100010956475)** is het gele hoekhuis: de Commons-foto toont de *oostmuur* van dit BAG-pand (6,1 m, drie assen) aan de Oude Kijk in 't Jatstraat; de 8,7 m brede noordmuur (aan het water) ligt er schuin achter en is niet gebakken. De 'gevel' 64|66 uit BAG 0014100010944630 (de winkelpui met luifel) is `ok64-voor` in `docs/panden/oude-kijk-in-t-jatstraat-1.md`.
- Nr. 3 en 5 staan aan de noordwand (gevels naar het zuiden, `normaal` ≈ (0,45; 0,89)), nr. 4, 6 en 66 aan de zuidwand (gevels naar het noorden/oosten). Nr. 5 is 10,9 m breed (vier assen, twee deuren); nr. 7 (met de omlijste ingang en de lantaarns) ligt ten westen en is niet in deze plak.

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `nh3-voor` | 0014100010921078 (nr. 3, gemeentelijk monument, 1650) | saliegrijs gepleisterd, 3 assen × 2 lagen, witte omlijstingen, brede witte kroonlijst, schilddak | gezien (Commons 2018, frontaal); dak geschat (3D BAG nok 11,3) |
| `nh5-voor` | 0014100010949455 (nr. 5, RCE 18586, 1640) | wit-grijs gepleisterd, 4 assen, omlijste middeningang met twee gaslantaarns, tweede deur aan de oostkant, dakkapel | gezien (Commons 2018/2010, frontaal; Mapillary 2020); wisteria niet nagebouwd; dakhelling uit schijnbare hoogte afgeleid (nok 9,9 i.p.v. BAG 12,0) |
| `nh6-voor` | 0014100010907035 (nr. 6, RCE 18592, 1850) | zes traveeën baksteen, oranje strekken, crème kozijnen en kroonlijst met gouden rozetten, dakkapel, smeedijzeren hek | gezien (RCE 1967 frontaal, Commons 2010 schuin); assen gelijkmatig verdeeld (perspectief) |
| `nh4-voor` | 0014100010928101 (nr. 4, 4a-c, 1940) | bakstenen blok, donkere plint met oranje banden, zwarte dubbele deuren, twee boogramen per laag | **grotendeels geschat**: alleen de onderste twee lagen links in beeld (Commons 2010, RCE 1967); bovenste laag en dak uit 3D BAG (goot 12,8) |
| `ok66-voor` | 0014100010956475 (OK 66, 1650) | mosterdgeel gepleisterd, 3 assen, antracieten winkelpui, crème kroonlijst met tandlijst, hoekschoorsteen; opschrift Vin Natuur | gezien (Commons 2014, schuin); hoogtes door de schuine opname herberekend (3D BAG-goot 7,0 m lijkt te laag) |

**Niet gebakken: Noorderhaven 2 (0014100010935111).** Geen enkele bruikbare gevelfoto in de bronnen: Mapillary kijkt vanaf de Oude Kijk in 't Jatstraat naar de achterkant, aan de overkant van het water rijdt de camera langs de gevels, en Commons heeft geen beeld van nr. 2 (zoektermen *Noorderhaven 2/4*, categorieën *Noorderhaven 3/5/6/7*). Het pand blijft de generatorgevel. Zodra er een foto komt (bv. Mapillary vanaf de kade aan de noordzijde): opnieuw proberen.

## Bronnen

Alleen kijkmateriaal in `.cache/panden/noorderhaven-1/ref/` (nooit in git of in het spel).

| Beeld | Gebruikt voor | Licentie |
|---|---|---|
| Commons *Groningen - Noorderhaven 3.jpg* (user:hardscarf, 2018-05-12) | 3 | CC BY-SA 3.0 |
| Commons *Groningen - Noorderhaven 5-7.jpg* (user:hardscarf, 2018-05-12), *Groningen Noorderhaven 5.jpg* (CWKramer, 2010-09-30) | 5 | CC BY-SA 3.0 (nl) |
| Commons *Groningen Noorderhaven 6.jpg* (CWKramer, 2010-09-29), RCE *Voorgevel - Groningen - 20094067/20094068* (1966–67) | 6, 4 (links) | CC BY-SA 3.0 (nl) / CC BY-SA 4.0 |
| Commons *Groningen - Oude Kijk in 't Jatstraat 66.jpg* (Hardscarf, 2014-04-11) | OK 66 | CC BY-SA 3.0 (nl) |
| RCE *Voorgevels - Groningen - 20094058/62* (1967), *Zicht op het pand vanaf de overkant van de Noorderhaven … 20416946* (2007) | 3, 5 (controle) | CC BY-SA 4.0 |
| Mapillary 828829794426251, 2805144976465123, 501341464324995, 903150320230148, 936422053849047, 1420396631642881 (2020-03-19/20, 2020-06-08) | 3, 5, straatdek | CC BY-SA 4.0 |
| Mapillary 2908180442759742, 1222321338186411 (2020-05-24, 2021-04-20) | OK 66 (omgeving), niet frontaal bruikbaar | CC BY-SA 4.0 |
| RCE-omschrijvingen 18586 (nr. 5) en 18592 (nr. 6), OSM (Vin Natuur, `shop=wine`, 2026) | tekst, opschrift | — |

Geen Google Street View. 3D-BAG-hoogtes (goot / nok): 3 8,76 / 11,3 · 5 7,5 / 12,0 · 6 7,5 / 12,8 · 4 12,8 / 17,7 · OK 66 7,0 (oostmuur; gevel 8,9) / 11,0.

## Opschrift (echte namen)

- **Vin Natuur** (OK 66): OSM `shop=wine`, vinnatuur.nl (2026). Op de foto van 2014 stond de winkel leeg, dus er is geen origineel bord: antracieten fries met crème kapitalen (`archivo`), **geschat**.
- Verder geen opschriften op deze panden.

## Straatdek (docs/straatdek.md)

Noorderhaven: asfalt met rood fietsvak, stoep van grijze betontegels, parkeerstrook langs het water in grijze graniet-keien (profielsleutel `parkeren`, `kinderkopjesGrijs`). Zie `docs/straatdek.md`.

## Kosten

8,3k driehoeken, 136 kB, 5 knopen (~1,7k per gevel), +0 draw calls (dezelfde 3 materiaalgroepen).

## Rondes

- **Ronde 1** (`.cache/panden/noorderhaven-1/ronde1/`): eerste bak; vier standpunten (frontale Commons-foto's op de BAG-breedte met een verre, smalle camera). 3 en 5 stonden direct goed; de dakkapellen toonden geen ruit (ruit achter het blok); het dak van 5 was te steil; standpunt OK 66 stond in een muur.
- **Ronde 2** (`ronde2/`): dakkapellen gefixt, dak 5 lager (nok 9,9), dak 6 hoger (12,3), standpunt OK 66 verplaatst, Mapillary-standpunt voor de straat erbij.
- **Ronde 3** (`ronde3/`): schoorstenen 5 (alleen rechts, de linker hoort bij nr. 7) en OK 66, tandlijst OK 66, extra Mapillary-standpunt.
- Het restverschil zit in dingen buiten het pand: wisteria (nr. 5), bomen, auto's, fietsen en het hek voor nr. 6; het niet gebakken nr. 2 en de generatorgevels van de buren (nr. 7, 8) vallen bij nr. 4/5/6 nog op.

## Spawn-URL's (http://localhost:5173)

- Nr. 3: `?x=-404&z=-159&date=2026-05-24&kerstmarkt=0`
- Nr. 5: `?x=-412&z=-155&date=2026-05-24&kerstmarkt=0`
- Nr. 6 en 4 (vanaf de kade): `?x=-400&z=-114&date=2026-05-24&kerstmarkt=0`
- OK 66: `?x=-355&z=-121&date=2026-05-24&kerstmarkt=0`
- Straat (fietsvak, tegels, keien): `?campos=-408.3,1.6,-164.2&look=-417.4,1.8,-160&fov=52&date=2026-05-24&kerstmarkt=0`
