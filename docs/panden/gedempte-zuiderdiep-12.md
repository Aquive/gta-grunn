# Gedempte Zuiderdiep, plak 12 (73, 75, 77, 79, 81, 83, 85)

Script `scripts/bake/gedempte-zuiderdiep-12.mjs` → `public/models/gedempte-zuiderdiep-12.glb`: zeven gevelknopen
(`zd73-voor` … `zd85-voor`), 11 158 driehoeken, 183 kB, zelfde drie materiaalgroepen (geen extra draw calls). Noordwand,
gevels kijken naar het zuiden. Straatdek: al vastgelegd in plak 1 (`gedempte-zuiderdiep-1.md`), niet gewijzigd.

## BAG ↔ gevel (gecontroleerd met zichtlijnscript + foto's)

Huisnummers gelden oplopend naar het westen (73 het oostelijkst). Bevestigd met OSM (Chaplin's Pub 73, d'Ouwe Brandweer 75, Kapsoones 2 op 81, De IJscobar 83, Toet 85), het huisnummer "79" op de pijler en Commons 83-83a.

| Knoop | BAG | Adres | Gevel | Gezien / geschat |
|---|---|---|---|---|
| `zd73-voor` | 0014100010944535 | 73 (Chaplin's Pub, 1898) | 5,2 m, zwart/donkergroene pui met crèmegele kozijnen, donkerbruine baksteen erboven | pui en 1e verdieping gezien (grazend, 2018); 2e verdieping en dak geschat |
| `zd75-voor` | 0014100010937387 | 75 (d'Ouwe Brandweer) | 5,4 m, rode remisedeur, witte paneelwand, crème stuc | begane grond gezien (grazend); verdiepingen geschat, geen opschrift gezien |
| `zd77-voor` | 0014100010913508 | 77a/b/c | 5,5 m, rode pui, crème stuc, 3 verdiepingen | pui gezien (grazend); verdiepingen en vensters geschat |
| `zd79-voor` | 0014100010934670 | 79, 79a (Kapsoones colorbar) | 4,6 m, beige baksteen, wit omlijste boogruit met bank | pui gezien (2018, 2020); verdiepingen uit Commons 83-rand en schuine foto's |
| `zd81-voor` | 0014100010937347 | 81, 81a, 81b (Kapsoones 2) | 4,6 m, beige baksteen, roze luifel, gele erker | gezien (Commons 2011 rand + Mapillary 2020), erkerafmeting geschat |
| `zd83-voor` | 0014100010948934 | 83, 83a (nu GINO / De IJscobar) | 5,7 m, art-decobaksteen met crème pijlers, ronde ramen, groenkoperen tentdak | **gezien** (Commons 2011 frontaal, ~86 px/m; hoogtes op de foto gemeten) |
| `zd85-voor` | 0014100010955964 | 85 (café Toet) | 8,8 m, crèmegeel stuc, vier boogvensters, café-pui | **gezien** (Mapillary 2020 frontaal, ~95 px/m; hoogtes gemeten); dak geschat |

Alle zeven BAG-panden zijn gebakken (alle hadden een bruikbare foto). Tussen 73 en 75 ligt in de BAG een steegje van ~1,5 m;
daar blijft de generieke bakstenen schil zichtbaar (in de foto een donkere bakstenen strook onder het uithangbord).
Niet gebakken: de westgevel van 85 (zijgevel aan de steeg).

Opschriften: CHAPLIN'S PUB (uithangbord, wit op zwart), kapsoones (roze, op de ruit van 79 en op de luifel van 81 als
"kapsalon kapsoones"), GINO (wit op rood; OSM noemt De IJscobar, bord zelf niet gezien), TOET (wit op zwart) plus de
raamteksten NATUURLIJK VERS & PUUR en MET LIEFDE GEMAAKT. Het cyaan C-logo van Kapsoones is niet nagebouwd.

## Bronnen

Mapillary (CC BY-SA 4.0; alleen in `.cache`): 307762684081587 (2020-06-26), 1099729850536133 en 4214555158589883 (2020-06-26),
372539040802204 en 2947345272177130 (2018-09-04), 486692765717193, 1698026303717792, 1253964378370054 (2018-09-04).
Wikimedia Commons: *20110320 Gedempte Zuiderdiep 83-83a Groningen NL.jpg* (CC BY-SA 3.0, 2011-03-20) en *20130401 Gedempte
Zuiderdiep 85 Groningen NL.jpg* (CC BY-SA 3.0, 2013-04-01). Geen Street View.

## Rondes (eerlijk geteld: drie vergelijkingsrondes, elk met alle zes standpunten)

Ronde 1 (`.cache/panden/gedempte-zuiderdiep-12/ronde1/`): massa, volgorde en hoogtes kloppen; begane grond toont de BAG-baksteenschil
(geen achterwand), ronde ramen 83 waren vierkant, 83 te roze, 79/81 te olijf. Ronde 2 (`ronde2/`): achterwanden achter alle puien,
ronde ramen, 83 bruiner, beige lichter, bank wit, erker smaller. Ronde 3 (`ronde3/`): achterwand achter de bovenvensters van 83.
Rest-verschil: bomen, terrassen en fietsen; verdiepingen van 73–77 en dakvormen geschat; pui-details en lettertypen
vereenvoudigd; de roll van de 2020-foto (standpunt 2) is niet in het spel nagebootst.

```standpunten
1 mapillary:307762684081587
2 mapillary:1099729850536133
3 mapillary:372539040802204
4 mapillary:486692765717193
5 mapillary:1698026303717792
6 foto:panden/gedempte-zuiderdiep-12/ref/83-43.jpg campos=-62.5,7.0,550.7 look=-62.5,7.0,531 fov=41
```

Spawn: `http://localhost:5173/?campos=-62.5,7.0,550.7&look=-62.5,7.0,531&fov=41` (frontaal op 83) en
`?campos=-70.554,1.889,549.493&look=-71.78,2.544,539.59&fov=50` (85).

## Herkleur (2026-12-25)

Baksteen zd73 `#3c2a22` → `#473229`, zd83 `BR` `#4e2a20` → `#5c3227`, `BR2` `#42221a` → `#4e2920` ×1,4 lineair lichter (compensatie voor de oude steenshader). **Gezien**: donkerbruin (73) en rode baksteen (83) op Mapillary 2018/2020 (bewolkt). **Geschat**: de factor. Doek, beige baksteen (79/81), crème, kozijnen niet aangeraakt.
Spawn: `?campos=-62.5,7.0,550.7&look=-62.5,7.0,531&fov=41&time=12:00&kerstmarkt=0&sneeuw=0`
