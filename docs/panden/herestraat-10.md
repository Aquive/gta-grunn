# Herestraat, plak 10 (18, 20, 22 en 24)

Script `scripts/bake/herestraat-10.mjs` → `public/models/herestraat-10.glb`: vijf knopen (`h18-voor`, `h20-voor`,
`h22-voor`, `h24-strook`, `h24-voor`), 10 911 driehoeken, 734 kB. Geen nieuwe materialen, dus geen extra draw calls
(niet apart gemeten met `?stats=1`). Het straatdek is in plak 1 vastgelegd (`docs/straatdek.md`); hier niet aangeraakt.

| schrijnwerk | baksteen | neon | pleister | natuursteen | ijzer | glas | steenplaat | dak |
|---|---|---|---|---|---|---|---|---|
| 4640 | 2045 | 1435 | 1032 | 1004 | 288 | 279 | 132 | 56 |

## BAG ↔ gevel (gecontroleerd)

De straatref-spec had voor alle panden geschatte rijen; Mapillary heeft hier niets (voetgangersgebied). Controle:

- **Huisnummer en monumentnaam:** de Commons-foto "Groningen - Herestraat 20" (2014) en de foto "Voormalig Metropole
  Herestraat 20" (2010) tonen dezelfde art-nouveaugevel; de straatref-spec noemt 20 het voormalige café-restaurant
  (gemeentelijk monument).
- **Buren aan de fotoranden (2014):** links (noord) de bruine baksteengevel met rondboogvensters = 18 (11,2 m BAG,
  hoofdlijst op de 3D-BAG-hoogte), rechts (zuid) de bruine baksteen met lichte pilaster = 22.
- **OSM-winkels:** 948916 kleding (22), 920545 kleding (24), 955946 kleding (26). Op de foto van 2023 staat de
  winkel van 22 tussen de lichte pilaster naast 20 en de leigrijze pui van 24; daarna volgt 26 (witte pui met balkon,
  plak 9) met het uithangbord van de OSM-winkel van 26. Klopt met de BAG-volgorde.
- **Reeks 2019:** de etalage van 20 spiegelt de winkels van de westwand (15–21), dus de foto kijkt langs de
  oostwand naar het noorden; volgorde 18 | 20 | 22 bevestigd.
- **Posetests met de solver** (`scratchpad/herestraat-10/sE*.json`, `sO.json`): foto 2019 op de BAG-hoeken 16|18,
  18|20 en 20|22 rms 7,6 px (fov 40° aangenomen); foto 2023 op 22|24 en 24|26 rms 1 px (fov 43° aangenomen; de fov
  is uit deze punten niet te bepalen).
- Geen afwijkingen van de BAG; geen aanwijzing voor sloop of nieuwbouw.

Gaten: 22|24 (0,32 m) zit in `h24-strook`; 24|26 (0,1 m) is te klein; de andere grenzen vallen samen.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h18-voor` | 0014100010920544 | 18 | Bruine baksteen, twee lagen rondboogvensters in paren, wit hoofdgestel; glaspui met lichtblauwe fascia (opschrift: zie *Opschriften*) en lichte natuurstenen penanten. Zuidelijk paar en pui **gezien** (2014; 2019 schuin); de andere drie paren **geschat** (zelfde ritme) |
| `h20-voor` | 0014100010958774 | 20 | Crèmekleurig geglazuurd metselwerk met bruine accenten en lateien, witte pleisterband met brede vensterpartij onder een oplopende boog (vitrage onder, glas-in-lood boven), halfronde erker met console en hekje, topgevel met pinakel, dakterrashek. **Gezien** (2014 frontaal, 2010). Pui volgens 2019 (grijze platen links, licht stenen portaal met ingang rechts), **gezien** (schuin) |
| `h22-voor` | 0014100010948916 | 22 (ook Gelkingestraat 13a) | Bruine baksteen tussen lichte pleisterpilasters, twee assen (hoge vensters, segmentbogen), houten kroonlijst op klossen; lichte natuurstenen pui op granieten plint (opschrift: zie *Opschriften*). Noordelijke as **gezien** (2014), zuidelijke as gespiegeld (**geschat**); pui **gezien** (2023) |
| `h24-strook` | 0014100010920545 | (gat 22\|24) | Leigrijze puistijl, daarboven pleister (**geschat**) |
| `h24-voor` | 0014100010920545 | 24 (ook Gelkingestraat 13) | Leigrijze pui met hoge glasvakken en oranje letters (opschrift: zie *Opschriften*), **gezien** (2023, schuin). Bovenbouw (pleister, drie assen, vier lagen, kroonlijst op ~15 m) **geschat**: geen foto |

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): WE, Etos (navy, swoosh en uithangbord, 2019), ONLY & SONS, Superdry. (oranje).

### Niet gebakken

- **Herestraat 16, 16a** (0014100010927659): alleen heel schuin en ver weg op de foto van 2019 (donkere gevel met
  verticale stroken); geen bruikbare foto.
- **Herestraat 31** (0014100010917796, westwand, smal pand naast 33 met een lange zijgevel): geen foto gevonden.
- Hoekpand **38** grenst niet aan deze plak (het ligt naast 36, plak 8) en is niet meegenomen.

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-10/` (gitignored) en komen nooit in het spel. Commons-bestandsnamen
noemen soms winkelnamen, daarom als pagina-id.

| Foto (pagina-id) | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 32177198](https://commons.wikimedia.org/?curid=32177198) | 20 frontaal, perspectiefgecorrigeerd; randen van 18 en 22. Standpunt 1, maten | Hardscarf, 2014-04-11 | CC BY-SA 3.0 nl |
| [Commons 11316554](https://commons.wikimedia.org/?curid=11316554) | Bovenbouw van 20 frontaal (alleen gekeken) | Gouwenaar, 2010-08-19 | publiek domein |
| [Commons 76433721](https://commons.wikimedia.org/?curid=76433721) | Pui van 20, 18 en 16 schuin naar het noorden. Standpunt 2 (solver) | Donald Trung Quoc Don, 2019-02-06 | CC BY-SA 4.0 |
| [Commons 76433722](https://commons.wikimedia.org/?curid=76433722) | Vensters van 18 van dichtbij (alleen gekeken) | Donald Trung Quoc Don, 2019-02-06 | CC BY-SA 4.0 |
| [Commons 127651183](https://commons.wikimedia.org/?curid=127651183) | Pui van 22, 24 en de rand van 26. Standpunt 3 (solver) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |
| [Commons 127651184](https://commons.wikimedia.org/?curid=127651184) | Pui van 22 en de baksteen erboven (alleen gekeken) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |

Bekeken maar niet gebruikt: de 2023-reeks van de westwand (13–21) en elders in de straat, de Hardscarf-reeks 2014 van
de westwand (12–25), RCE-foto's 1966–1975 (te oud).

## Maten: gezien vs geschat

- **Breedtes** uit de BAG: 18 11,19; 20 7,07; 22 6,13; 24 6,45; gat 22|24 0,32 m.
- **Schaal van de foto van 20:** horizontaal 85,6 px/m (op 1000 px breed, 7,07 m BAG). De foto is bij de
  perspectiefcorrectie verticaal ~1,26× uitgerekt: met dezelfde schaal kwam 20 op ~20 m en de deur op 2,8 m. De
  verticale schaal 108 px/m komt uit de hoofdlijst van 18 op de 3D-BAG-hoogte 12,4 m; daarmee wordt de deur 2,24 m
  en de etalage 2,5 m. Hoogtes ± 0,3 m.
- **20:** pui tot 5,23; vensterpartij 5,55–7,89, boog tot 8,95; erker 8,95 (console) tot 12,8 (lijst); vensters in
  het metselwerk 9,14–10,57 en 10,25–12,0; topgevel tot 14,97, pinakel 15,76, pijler 15,25. De 3D BAG (7,9 m) is het
  achterhuis.
- **22:** pui tot 5,0 (ronde 2; pose van de foto van 2023), vensters 5,9–10,0 en 11,13–13,54, kroonlijst 14,4–15,1.
- **18:** pui tot 3,9, vensters 5,99–8,44 en 8,75–10,75, hoofdlijst tot 12,43.
- **Geschat:** zuidelijke as van 22, drie noordelijke vensterparen van 18, de hele bovenbouw van 24.

## Standpunten

- 1: frontale foto van 20 (2014), verticaal met 0,79 geschaald (zie boven) en met grijze banden tot 4:3; camera
  loodrecht op 11 m, op de beeldmiddenhoogte (7,6 m).
- 2: foto van 2019, pose uit de solver (fov 40° aangenomen; rms 7,6 px).
- 3: foto van 2023 (22/24), pose uit de solver (fov 43° aangenomen).

```standpunten
1 foto:panden/herestraat-10/ref/p20.jpg campos=37.41,7.62,225.79 look=47.36,7.62,221.12 fov=73.6
2 foto:panden/herestraat-10/ref/pE.jpg campos=46.34,1.55,228.61 look=48.26,1.97,218.80 up=-0.018,0.999,0.039 fov=51.8
3 foto:panden/herestraat-10/ref/pO.jpg campos=44.99,1.90,225.09 look=54.18,1.90,229.05 up=0.001,1.000,-0.001 fov=55.4
```

## Rondes

- **Ronde 1** (`ronde1/`): eerste versie. 20, 18 en 22 vallen op standpunt 1 vrijwel één-op-één (vensterpartij,
  erker, pui, vensters van de buren).
- **Ronde 2** (`ronde2/`): console van de erker breder en ronder; pui van 22 hoger (5,0); blok rond de ingang van 20
  lichte natuursteen (2019).
- **Ronde 3** (`ronde3/`): pui van 20 naar de indeling van 2019 (brede etalage, ingang rechts in een stenen portaal).

Wat nog verschilt:
- Standpunt 1 toont de pui van 2014 (ingang verder links, grijze tegels); het model volgt 2019.
- Op standpunt 3 ligt de pui van 22 ~100 px naast de foto: de fov van die foto is aangenomen (posefout); de
  indeling zelf klopt.
- De ornamenten van 20 (reliëf in de lateien, glas-in-lood) en het precieze ritme van 18 zijn vereenvoudigd.

## Spawn-URL's

- 20 frontaal: `?campos=37.41,7.62,225.79&look=47.36,7.62,221.12&fov=74&kerstmarkt=0`
- 18-20 naar het noorden: `?campos=46.34,1.6,228.61&look=48.26,1.97,218.80&fov=52&kerstmarkt=0`
- 22-24 naar het zuiden: `?campos=44.99,1.9,225.09&look=54.18,1.90,229.05&fov=55&kerstmarkt=0`
- Lopen: `?x=43&z=224&kerstmarkt=0`
