# Kleine Leliestraat, plak 1

Script `scripts/bake/kleine-leliestraat-1.mjs` → `public/models/kleine-leliestraat-1.glb`: knoop `n5-voor` (alleen Kleine Leliestraat 5).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010921086 | Kleine Leliestraat 5 (gemeentelijk monument 102445, eclecticisme, 1700) | **gebakken**: frontale Commons-foto 2017 |
| 0014100010958920 | Kleine Leliestraat 1, 1a (11,2 m) | niet gebakken: geen foto (Mapillary ziet de straat niet in; RCE-foto's 1967/1971 tonen een ander, inmiddels vervangen hoekpand) |
| 0014100010942263 | Kleine Leliestraat 3 (1935, 10,9 m) | niet gebakken: alleen een smalle rand links op de foto van nr. 5 (baksteen, erker, regenpijp) |
| 0014100010907097 | Kleine Leliestraat 7 (1939, 9,5 m) | niet gebakken: alleen een smalle rand rechts op de foto van nr. 5 (baksteen, blauwwit zonnescherm) |
| 0014100010907096 | Kleine Leliestraat 9 | niet gebakken: geen foto |
| 0014100010942262 | Kleine Leliestraat 11 | niet gebakken: geen foto |
| 0014100010914044 | Kleine Leliestraat 13 | niet gebakken: geen foto |

Zoektocht: `scripts/straatref.mjs --streets "Kleine Leliestraat"` (geen enkel Mapillary-beeld met zicht op deze zeven gevels,
ook niet na een BAG-zichtlijntest op alle beelden binnen 80 m) en Commons (geosearch + zoeken op straatnaam).
De BAG-indeling van nr. 5 klopt met de foto (gevel 4,4 m, stuc tussen twee bakstenen buren).

## Bronnen

- Commons: *Groningen - Kleine Leliestraat 5.jpg* (Hardscarf, 2017-06-04, CC BY-SA 4.0), pageid 61516677. Alleen in `.cache`.
- Commons/RCE 1967 en 1971 (CC BY-SA 4.0): *Hoek Kleine Leliestraat* (20094049), *Overzicht* (20093557): alleen bekeken, niet gebruikt (verouderd).
- Gemeentelijke monumentenlijst: Kleine Leliestraat 5, woonhuis, eclecticisme.

## Gezien vs geschat

- **Gezien**: crèmewit stuc met schijnvoegen, ruwe hoekblokken en lateien, twee vensters (links breed, rechts smal) met tussendorpel en
  gele dorpels, donkerpaarse voordeur met 2 × 2 ruitjes en bovenlicht, gouden consoles, donkerpaarse kroonlijst, dakkapel met
  gestuct frontvlak, venster met witte latei en gebroken fronton in paars, oranje pannendak met loden randen.
- **Geschat**: maten ± 0,1 m (200 px/m op de BAG-breedte; foto perspectiefgecorrigeerd), dakdiepte en nokhoogte (BAG 8,35 m; nok 2,9 m achter de gevel),
  de holle (bolle) dakvorm is recht gemaakt, dakkapelcheeks en achterkant, bovenkant van de schijnvoegen.
- Opschriften: geen (woonhuis).
- Niet in het model: rozen, stokrozen, fiets en plantenbak (props), regenpijpen van de buren.

## Straatdek

Zie `docs/straatdek.md` (Kleine Leliestraat).

## Standpunten

```standpunten
1 foto:panden/kleine-leliestraat-1/ref/nr5-2017-43.jpg campos=-375.1,2.45,-326.1 look=-381.65,2.45,-336.2 fov=44
```

## Rondes en kosten

Vier vergelijkingsrondes (`.cache/panden/kleine-leliestraat-1/ronde2…4`, gitignored; de allereerste run is niet bewaard). 951 driehoeken, 20 kB, geen extra draw calls (zelfde drie materiaalgroepen).
r1: de BAG-schil stak boven de goot uit (dakkapel vóór z = −0,5 telt als gevelplaat) en de deur/dakkapelvenster ontbraken (gaten onder de muurplaat, geen gat in de dakkapelwand) → `schil: { hoogte: 4,0, helling: 1,2 }`, deurgat vanaf 0,45 m, venstergat;
r2: hoekblokken staken in de deur, kleuren van kozijn en deur lichter dan de foto, fronton te laag; r3: straatdek naar grijs-paarse klinkers (was bruinrode visgraat met stoeprand), dak met afgeschuinde zijkanten (zoals op de foto); r4: straatkleur lichter.
Resterend verschil: rozen, stokrozen, fiets en plantenbak (props), schijnvoegen en dakkrommingen vereenvoudigd, het linkerraam toont de shader-kamer (boekenkast) i.p.v. jaloezieën, buren (generator) niet gelijk aan de foto.
Spawn: `http://localhost:5173/?campos=-375.1,2.45,-326.1&look=-381.65,2.45,-336.2&fov=44`.
