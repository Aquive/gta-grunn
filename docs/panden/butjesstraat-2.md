# Butjesstraat, plak 2

Script `scripts/bake/butjesstraat-2.mjs` → `public/models/butjesstraat-2.glb`: drie knopen op één BAG-pand, het Amsterdamse-School-hoekpand
**Oude Boteringestraat 47 / Butjesstraat 12 (BAG 0014100010927600, gemeentelijk monument)**: `bs12-west` (4,0 m, Oude Boteringestraat, met de
afgeronde toren en de winkelpui), `bs12-noord` (19,2 m, Butjesstraat, twee rijen smalle ramen) en `bs12-hoek` (stukje dakrand op de diagonaal:
de ronding ligt 0,5 m binnen de BAG-hoek, deze knoop laat `pushShell` de schilhoek erachter drukken). 2,95k driehoeken, 48 kB, +0 draw calls.

```standpunten
1 foto:panden/butjesstraat-2/ref/56999386-43.jpg campos=-187.1,1.6,-88.4 look=-178.7,4.6,-87.9 fov=56
```

Hoekpandcontrole: de gekozen zijden zijn de buitenzijden (west = straatzijde Oude Boteringestraat, noord = Butjesstraat); de gedeelde muren
met de buren (oost- en zuidzijde) zijn niet gebakken.

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010927600 | Butjesstraat 12, 12a; Oude Boteringestraat 47 | **gebakken** (Commons 56999386, 2017) |
| 0014100010927602 | 'Non scholae, sed vitae' | niet gebakken: geen foto. C50253929 (Insulinde, nachtfoto) toont de overkant (Butjesstraat 2-4g) |
| 0014100010913427 | Butjesstraat 8 | niet gebakken: idem, geen foto |
| 0014100010920472 | Kleine Butjesstraat 2-60 | niet gebakken: C48303431 is het kattencafé aan de Oude Ebbingestraat 53 (overbelicht), niet dit pand |
| 0014100010934591 | Butjesstraat 15 | niet gebakken: C28215786 is Oude Boteringestraat 37-39 (ander pand, 43 m) |
| 0014100010906495 | Oude Boteringestraat 49 / Butjesstraat 17 | niet gebakken: alleen een randje rechts op 56999386, te weinig voor een gevel |

## Bronnen

- Wikimedia Commons *Oude Boteringestraat 47 - Butjesstraat 12-12a.jpg* (Hardscarf, 2017-02-12, CC BY-SA 4.0; coördinaten 53,2202 N 6,5639 E = dit pand). Alleen in `.cache`, niet in de repo.
- Standpunt: 3:4-foto, met grijze banden naar 4:3 gezet (`56999386-43.jpg`); camera ± 12 m ten westnoordwesten van de hoek (geschat).

## Gemeten kleuren

| Wat | Hex | Foto / vak | Wb-vak | Status |
|---|---|---|---|---|
| Baksteen | `#8e5948` | `56999386.jpg` vakken 1325,960,125,200 (`#8f5949`) en 860,880,300,220 (`#8d584b`), bewolkte foto, `fotokleur.mjs` zonder `--zon` | wit kozijn 1486,1290,12,220 (L 0,82, niet overbelicht; factoren 1,06/0,98/0,99) | **geschat** (bewolkt = fotogemiddelde, niet fotometrisch) |
| Zwarte tegelplint, natuursteenbanden, luifel, kozijnwit, dak | `#181a1e`, `#a7a59f`, `#dcd9d1`, `#e6e3da`, `#5b5d60` | op het oog uit dezelfde foto | – | geschat |

## Gezien vs geschat

- **Gezien**: afgeronde toren met twee kromme ramen, platte ramen rechts ervan, vier natuursteenbanden, luifel rond de hoek, glazen pui met zwarte tegelplint en pier, smalle ramen langs de Butjesstraat (twee rijen), schoorsteen met steenkruis.
- **Geschat**: alle maten (± 0,3 m; verdiepingen ~1,2 m baksteen tussen de banden, 10,0 m = BAG-hoogte), traveeën van de noordgevel (7 per rij, 4 getraliede ramen), luchtrooster, dak, ronding RC = 1,85 m. Niet gebakken: makelaarsvlag HUIS Groningen (2017, ongewis of de zaak er nog zit), de hoogspantmast naast de schoorsteen.
- Straatdek ongewijzigd.

Spawn: `http://localhost:5173/?campos=-187.1,1.6,-88.4&look=-178.7,4.6,-87.9&fov=56&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`

## Rondes en kosten

Twee vergelijkingsrondes (ronde 1: ronding lag binnen de BAG-schil en werd door de schilhoek verborgen → hoekknoop; camera 12 → 8,5 m). Eén foto, één verbeterronde.
