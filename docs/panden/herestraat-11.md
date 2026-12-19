# Herestraat, plak 11 (15, 13, 11, 12 en 14)

Script `scripts/bake/herestraat-11.mjs` → `public/models/herestraat-11.glb`: zes knopen (`h15-voor`, `h13-voor`,
`h11-voor`, `h12-voor`, `h14-strook`, `h14-voor`), 9 834 driehoeken, 675 kB. Geen nieuwe materialen, dus geen extra
draw calls (niet apart gemeten met `?stats=1`). Het straatdek is in plak 1 vastgelegd (`docs/straatdek.md`); hier
niet aangeraakt.

| schrijnwerk | pleister | neon | natuursteen | baksteen | ijzer | glas | steenplaat | dak |
|---|---|---|---|---|---|---|---|---|
| 3536 | 3193 | 1226 | 632 | 469 | 420 | 194 | 120 | 44 |

## BAG ↔ gevel (gecontroleerd)

De straatref-spec had voor 11, 12, 14 en 15 alleen geschatte rijen; Mapillary heeft hier niets (voetgangersgebied).

- **Huisnummers op foto's:** op de foto van 13 (2010) hangt het nummerbord "15" op de pui links (zuid) van 13; op
  de foto van 12 (2014) staan "10" op de noordbuur en "14" op de zuidbuur.
- **OSM-winkels:** 906544 accessoires (13, dezelfde winkel als op de foto's van 2010 en 2014), 906535 telefonie (12),
  934651 kleding (14), 948908 kleding (10, de grijze plaatgevel links van 12), 944529 opticien (noordbuur van 11).
- **Buren aan de fotoranden:** op de foto van 13 links de witte gevel van 15 met de groene pui, rechts de witte gevel
  van 11 met een opticien (2014/2019); op de foto van 15 rechts het metselwerk van 13; de reeks 2019 en 2023 toont
  11 als witte gevel naast het metselwerk van 13.
- **Rectificatie:** de vier gevelhoeken van 13 en 12 vallen in de gerectificeerde beelden op de BAG-breedte; 15 is
  met de bovenbouw (3,58 m) geschaald (de pui loopt op de foto ~0,5 m verder door, vermoedelijk perspectief).
- Geen afwijkingen van de BAG.

Gaten: 12|14 (0,2 m) zit in `h14-strook`; 14|16 (0,14 m) is te klein; de andere grenzen vallen samen.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h15-voor` | 0014100010941703 | 15 | Crèmewit pleister met voegen, twee assen met omlijstingen, consoles en kuiven, kroonlijst, leien mansarde met dakkapel; donkergroene pui (opschrift: zie *Opschriften*). **Gezien** (2014 frontaal) |
| `h13-voor` | 0014100010906544 | 13 (ook Vismarkt 6a-1) | Rode baksteen met natuurstenen speklagen, ontlastingsbogen met siersteentjes, muurankers, drie kruisvensters, topvenster, afgeknotte top met witte kop; hoge pui met houten omlijsting en zwarte glazen fascia (opschrift: zie *Opschriften*). **Gezien** (2014, 2010) |
| `h11-voor` | 0014100010927653 | 11 | Witgeschilderde baksteen, drie assen, bovenste laag alleen de middenas met hekje, witte kroonlijst; witte puibalk met antraciet kozijnen (opschrift: zie *Opschriften*). Linker twee assen en pui **gezien** (rand 2014, 2019, 2023 schuin); rechter as **geschat** |
| `h12-voor` | 0014100010906535 | 12 | Wit pleister met blokvoegen, drie assen korfboogvensters met okerkleurige omlijsting en vergulde kuif, grijze lijsten, oker fries, witte kroonlijst met consoles; lichtgrijze stenen pui met donkere kozijnen (opschrift: zie *Opschriften*). **Gezien** (2014) |
| `h14-strook` | 0014100010934651 | (gat 12\|14) | Donkere baksteen boven, grijze natuursteen in de pui, **gezien** (2014) |
| `h14-voor` | 0014100010934651 | 14 | Donkere baksteen met witte hoekblokken, witte erkers over twee lagen, zwarte luifelbalk, grijze penant (opschrift: zie *Opschriften*). Noordelijke erker, hoekblokken en pui-noordkant **gezien** (rand 2014); tweede erker (gespiegeld), middenvenster, kroonlijst en hoogtes **geschat** |

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): THE BODY SHOP., pieces + ACCESSORIES, GrandOptical (OSM), free record shop.nl (2014), VILA (OSM).

### Niet gebakken

- **Achtergevel van 13 aan de Vismarkt-kant (Vismarkt 6a-1):** de gele gevel op "Groningen Vismarkt 6" (Commons
  11878353) staat aan het eind van een steeg; niet eenduidig aan 906544 toe te wijzen (de straatref-spec noemt hem
  17) en niet vanaf de Herestraat te zien.
- Hoekpand **38** ligt niet in of naast deze plak.

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-11/` (gitignored) en komen nooit in het spel. Commons-bestandsnamen
noemen soms winkelnamen, daarom als pagina-id.

| Foto (pagina-id) | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 32178961](https://commons.wikimedia.org/?curid=32178961) | 13 schuin, verticaal gecorrigeerd; randen van 15 en 11. Standpunt 1 (gerectificeerd), maten 13 en 11 | Hardscarf, 2014-04 | CC BY-SA 3.0 |
| [Commons 32176814](https://commons.wikimedia.org/?curid=32176814) | 15 frontaal, verticaal gecorrigeerd. Standpunt 2, maten | Hardscarf, 2014-04-11 | CC BY-SA 3.0 nl |
| [Commons 32176629](https://commons.wikimedia.org/?curid=32176629) | 12 schuin, verticaal gecorrigeerd; rand van 14, huisnummers 10 en 14. Standpunt 3 (gerectificeerd), maten | Hardscarf, 2014-04-11 | CC BY-SA 3.0 nl |
| [Commons 12014146](https://commons.wikimedia.org/?curid=12014146) | 13 frontaal met huisnummer 15 op de buur (alleen gekeken) | CWKramer, 2010 | CC BY-SA 3.0 nl |
| [Commons 76433537](https://commons.wikimedia.org/?curid=76433537), [76433538](https://commons.wikimedia.org/?curid=76433538) | Pui en eerste verdieping van 11 (alleen gekeken) | Donald Trung Quoc Don, 2019-02-06 | CC BY-SA 4.0 |
| [Commons 127651473](https://commons.wikimedia.org/?curid=127651473), [127651474](https://commons.wikimedia.org/?curid=127651474) | 11 schuin met de pui van 2023 (alleen gekeken) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |

Bekeken maar niet gebruikt: de reeks 2019/2023 elders in de straat, RCE-foto's 1966–1975, Commons 50240037 (andere
straat), 11878353 (achterkant, zie boven).

## Maten: gezien vs geschat

- **Breedtes** uit de BAG: 15 3,58; 13 5,59; 11 4,70; 12 6,00; 14 8,29; gat 12|14 0,2 m.
- **Verticale schaal:** de foto's van 2014 zijn verticaal perspectiefgecorrigeerd. 13 en 12 zijn met vier gevelhoeken
  gerectificeerd (100 px/m). Verticale factor: 13 × 0,93 (top van de kop = 3D-BAG-nok 13,8 m; daarmee komt ook de
  goot van 11 op 12,4 m tegen 3D BAG 12,15); 15 × 0,915 (bovenkant mansarde = plat dak 3D BAG 12,8 m); 12 × 1,0
  (pui-bovenkant 5,0 m aangenomen, geen eenduidig 3D-BAG-anker: het dak is diep). Hoogtes ± 0,3 m (12: ± 0,5 m).
- **13:** pui tot 5,63 (fascia 3,44–5,35); vensters 6,16–8,81; speklaag 9,72–9,95; topvenster 9,86–12,1; kop 12,6–13,7.
- **15:** pui tot 4,93 (glas tot 3,84); vensters 5,15–7,45 en 8,35–10,62; kroonlijst 11,45–11,85; mansarde tot 12,85.
- **11:** glas tot 3,16, puibalk tot 4,25; vensters 4,5–6,8, 7,15–9,0, 9,5–11,1; kroonlijst tot 12,45.
- **12:** pui tot 5,0; vensters 5,3–8,0, 9,05–10,2, 10,6–11,25; kroonlijst tot 12,3.
- **14 (geschat):** pui tot 5,6, erkers 6,2–12,6, kroonlijst 13,0–13,8, dak tot 15,7 (3D BAG max 15,7); hoogtes ruw
  uit de schuine rand van de foto van 12.

## Standpunten

Alle drie zijn gerectificeerde beelden met een camera loodrecht op de gevel op 8,5 m, op de beeldmiddenhoogte
(hulpscript `scratchpad/herestraat-11/rectref.mjs`): een vlakke gevel komt dan exact overeen; uitstekende delen
(kroonlijsten, erkers) wijken iets af.

```standpunten
1 foto:panden/herestraat-11/ref/p13.jpg campos=31.90,6.28,194.56 look=24.15,6.28,198.05 fov=84.2
2 foto:panden/herestraat-11/ref/p15.jpg campos=33.70,5.90,198.40 look=26.10,5.90,202.20 fov=81.1
3 foto:panden/herestraat-11/ref/p12.jpg campos=23.74,6.75,195.35 look=31.10,6.75,191.10 fov=88.3
```

## Rondes

- **Ronde 1** (`ronde1/`): eerste versie. 13, 15 en 12 vallen op hun standpunt vrijwel één-op-één (pui, vensters,
  top/kroonlijst binnen ~0,3 m). Fout: de pui van 11 kreeg het dakmateriaal (leipatroon).
- **Ronde 2** (`ronde2/`): pui van 11 weer pleister; baksteen van 13 donkerder en bruiner.
- **Ronde 3** (`ronde3/`): glazen fascia van 13 als zwarte plaat (de glas-shader toonde er een bruine kamer achter);
  houten omlijsting donkerder.

Wat nog verschilt:
- De etalages renderen licht (kamer-shader), de foto's tonen donkerder glas (zelfde punt als vorige plakken).
- De ornamenten (kuiven van 12 en 15, siersteentjes van 13) zijn vereenvoudigd.
- 14 en de rechter as van 11 zijn grotendeels geschat (geen frontale foto).

## Spawn-URL's

- 13 frontaal: `?campos=31.90,6.28,194.56&look=24.15,6.28,198.05&fov=84&kerstmarkt=0`
- 15 frontaal: `?campos=33.70,5.90,198.40&look=26.10,5.90,202.20&fov=81&kerstmarkt=0`
- 12 (en rand 14): `?campos=23.74,6.75,195.35&look=31.10,6.75,191.10&fov=88&kerstmarkt=0`
- Lopen: `?x=28&z=196&kerstmarkt=0` (niet gecontroleerd op gebouwinval)

**Echte namen ronde 2 (2026-12-19):** naamcontrole (foto vs OSM), gezien/geschat per naam: tabel *Echte namen, ronde 2* in `docs/panden.md`.
