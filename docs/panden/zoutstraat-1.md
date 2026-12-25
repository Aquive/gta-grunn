# Zoutstraat, plak 1 (alleen de Noorderhavengevels van nr. 1)

Script `scripts/bake/zoutstraat-1.mjs` → `public/models/zoutstraat-1.glb`: knopen `nh41w-voor` (BAG 0014100010916574) en `nh41-voor` (BAG 0014100010916575); 2913 driehoeken, 46 kB, zelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010916574 | Zoutstraat 1 / Noorderhaven 41 | **gebakken**: alleen de Noorderhavengevel (5,2 m, twee boogvensters, schuin gezien op Mapillary 2020). De Zoutstraatgevel (6,7 m) is nergens gezien: niet gebakken |
| 0014100010916575 | Noorderhaven 41, 41a, 41b (niet in de spec) | **gebakken**: de gevel op de Commons-foto (4,7 m, drie assen, topgevel). Staat naast nr. 1 en is de enige frontale foto in de buurt |
| 0014100010923424 | Zoutstraat 4 | niet gebakken: geen foto |
| 0014100010909561 | Zoutstraat 3–9 (blok 1983) | niet gebakken: geen foto |
| 0014100010907086 | Zoutstraat 6, 6a | niet gebakken: geen foto |
| 0014100010923606 | Zoutstraat 11 | niet gebakken: geen foto |
| 0014100010914031 | Zoutstraat 8 | niet gebakken: geen foto |

Waarom geen foto: in de Mapillary-metadata (Diepenring, 29.928 beelden) ligt geen enkel beeld binnen 14 m van de Zoutstraat; de dashcams rijden over de Noorderhaven en zien de straatgevels alleen over de kop (>38 m, geblokkeerd door de overkant of op ~90°). Commons (categorie Zoutstraat, geosearch 35 m) heeft alleen Zoutstraat 16 (andere kant, geen spec-pand), de panoramio-opname en Noorderhaven 41. Zodra er een foto uit de straat zelf komt: opnieuw proberen.

BAG-indeling: de BAG splitst Noorderhaven 41 in 916574 (west, 5,2 m, hoek met de Zoutstraat) en 916575 (oost, 4,7 m). Op de Commons-foto is de topgevel met de deuren 41 en 41-b 916575 (breedte op de foto 4,4–4,7 m); het boogvenster links ervan hoort bij 916574.

## Gezien vs geschat

- **916575, gezien**: donkerpaarsbruine baksteen met witte speklagen, twee ingangen (rood, boogvormig bovenlicht) en een boogvenster met muntins, drie verdiepingsvensters met bovenlichten en witte hoofdlijsten met consoles en tegelveld, waterlijst, goot- en kroonlijst, steile topgevel met witte rand, kruin, venster met schelpkap. **Geschat**: maten (± 0,15 m, 179 px/m op de BAG-breedte), de diepte en nok van het dak (9–10 m, nok loodrecht), de ruitverdeling, het ruitpatroon van de plint (vereenvoudigd tot een band).
- **916574, gezien**: twee grote boogvensters met witte ruitverdeling en blinden, witte speklagen, zware gelede band (kordon) en verdiepingsvensters, polychroom tegelwerk. **Geschat**: aantal en breedte van de assen (Mapillary schuin, 45–60°), het dak (schilddak, nok evenwijdig), schoorsteen, de hele Zoutstraatzijde.
- Opschriften: geen. Niet in het model: de fiets, de bolle bomen, het naamplaatje.

## Bronnen

Commons *Noorderhaven41.jpg* (Peter Millenaar, 2016-05-30, CC BY-SA 4.0, gemeentelijk monument); Mapillary (CC BY-SA 4.0, 2020-03-19/20): 866424523938993, 811431632800685, 1934026203412750, 276185774181816. Commons *Zoutstraat - panoramio.jpg* (2011, CC BY-SA 3.0) voor het straatdek. Alleen in `.cache`, nooit in git.

## Straatdek

`STREET_PROFILES.Zoutstraat = { rijbaan: 'kinderkopjes' }` (panoramio 2011: keien op de rijbaan, smalle tegelstoepen), test in `tests/groundSurface.test.js`. Let op: de Noorderhaven-stoep (Mapillary) is grijze rechthoekige betonstraatstenen met granieten band; het profiel `Noorderhaven` geeft nu tegels (zie de bestaande test) — niet aangepast, staat op de backlog.

## Rondes (drie vergelijkingsrondes, `.cache/panden/zoutstraat-1/ronde1…3`)

r1 eerste bak (camera te dichtbij; boogvensters als één groot glasvlak gaven de shader-etalage met gekleurde boeken; plint te licht; BAG-schil stak boven de topgevel uit); r2 ruiten gesplitst (twee smalle ruiten + waaier, `archWin`), `schil: { hoogte: 7.2, helling: 0 }` voor de topgevel, dak 10,2 m diep; r3 speklagen dikker, verdiepingsvensters hoger, baksteen en tegelvelden donkerder. Resterend verschil: de foto is verticaal ~1,2× uitgerekt (perspectiefcorrectie), de plint heeft geen ruitpatroon, de fiets en de nummerplaatjes ontbreken; standpunten 2/3 (Mapillary-pose ± 5 m) laten alleen globaal zien dat de boogvensters van 916574 op de juiste plek staan.

```standpunten
1 foto:panden/zoutstraat-1/ref/nh41-43.jpg campos=-545.3,5.0,-76.1 look=-553.9,5.0,-93.5 fov=34
2 mapillary:866424523938993 h=2
3 mapillary:811431632800685 h=2
```

## Herkleur (2026-12-25)

Baksteen `brick` `#35201b` → `#4a2d26`, speklaag `brickPat` `#4a2f22` → `#684230`, tegelvelden `tile` `#6a4328` → `#945e38` (×1,4 lineair); was tegen de oude shader donkerder dan de foto gekozen (r3: "baksteen en tegelvelden donkerder"). **Gezien**: donkerpaarsbruine baksteen (~#58382f op de foto, bewolkt), wit stuc. **Geschat**: de factor en de tegelkleur. Stuc, glas en dak niet aangeraakt.
