# Akerkhof, plak 4 (zuidwand)

Script `scripts/bake/akerkhof-4.mjs` → `public/models/akerkhof-4.glb`: knopen `ak30-voor`, `ak28-voor`, `ak26-voor`, `ak24-voor`, `ak20-voor`, `ak18-voor`; ~7,8k driehoeken (neon/letters ~2,3k), 132 kB, dezelfde materiaalgroepen (+0 draw calls). `node scripts/glb-coplanar.mjs`: 0,19 m². De zuidwand kijkt naar het noorden (het plein); nummers lopen van oost (18) naar west (30).

## Welke gevel op welk BAG-pand
Geen van de zes was eerder gebakken (gecontroleerd in `public/models/placements.json`, `scripts/bake/*.mjs` incl. akerkhof-1…3 en `docs/panden/*.md`).

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010927735 | Akerkhof 30 (RCE 485423 "30 A", koetshuis 1897, G. Nijhuis; Stadswerkplaats; 14,0 m) | **gebakken, frontaal gezien**: drie brede traveeën + smalle ingangstravee met trapgevel en ijzeren balkon, drie segmentboog-openingen met zwart-groene koetsdeuren, drie kajuiten, witte speklagen |
| 0014100010906622 | Akerkhof 28 (gem. monument 1911, 5,4 m) | **gebakken, voor ± 60 % gezien** (rechterkant van de foto van 30): donkerrode baksteen, wit/zwart erker, leaded venster, zwarte lijst met witte panelen, witte dakkapel; linkerhelft en begane grond onder de lijst geschat |
| 0014100010916247 | Akerkhof 26 (1813, 6,1 m) | **gebakken, geschat** (witte pleistergevel van drie lagen, donker winkelfront) |
| 0014100010920607 | Akerkhof 24 (1880, 8,0 m) | **gebakken, geschat** (idem, drie traveeën) |
| 0014100010909238 | Akerkhof 20 / Schoolholm 2 (Hof van Holland, gem. monument, 11,5 m) | **gebakken, geschat**: wit gepleisterde gevel van drie lagen met zwarte dubbele voordeur (20A) links |
| 0014100010944531 | Akerkhof 18 / Schoolholm (Dumo; 11,5 m, BAG 3,9 m hoog) | **gebakken, geschat**: laag wit pand met brede etalage, bord DUMO |

## Gezien vs geschat
- **Gezien**: 30 (alle assen, traveeën, vensters, openingen, kleur: Commons-foto, frontaal, 61 px/m; Stadswerkplaats-uithangbord gele plaat/zwarte letters op Mapillary 2021 en de Commons-foto); 28 voor een groot deel (erker, venster, lijst, kajuit).
- **Geschat**: 26, 24 (alleen een sliver links van 28 op de dashcam 2021-06-22: aantal vensters, hoogte, kleuren), 20 (alleen de zijkant en de zwarte deur 20A gezien: vensterindeling), 18 (hoogte volgt de BAG, niet gezien); alle daken en zijkanten; de linkerhelft van 28.
- **Namen**: Stadswerkplaats (OSM shop=hardware + bord op de foto); DUMO (OSM Dumo, dumofietsen.nl; bakfietsreclame op het plein; het bord zelf niet gezien). Niet nagebouwd: Stadswerkplaats-logo's (gele vlakken met zaag/aambeeld) op de koetsdeuren, "Huis van Groningen" op 20.

## Kleur (gemeten, geen factor)
Referentielicht `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

| Pand | Meting | Hex |
|---|---|---|
| 30 baksteen | `fotokleur.mjs --zon` op p30 (Commons, bewolkt maar met `--zon` omgezet, zie akerkhof-1.md); vakken tussen de speklagen: steen `#a77f6f`/`#a68b7c`/`#906e63`/`#a3796e` → hexUitFoto `#876860`/`#89746d`/`#6f5855`/`#82625f`; in het spel eerst `846560` (mauve), daarna naar de lichtere kant van het bereik `8e6f64` omdat de speklagen minder dicht zijn gemodelleerd dan op de foto | `8e6f64` |
| 28 baksteen | p30, linkerrand `--zon`: `#61474a`/`#6d4d50`/`#674e59` | `684b4d` |
| 20 (en 24, 26) pleister | Mapillary 374990183848066 zonwand `#868c8c` (gemiddeld, L 0,63); 24 en 26 afzonderlijk alleen in schaduw/onderbelicht op de dashcam gemeten (blauwgrijs `#7d828a`/`#959ba4`): niet betrouwbaar, daarom dezelfde hex | `868c8c` |
| 18 pleister | niet gemeten (geschat, lichter) | `dcdad2` |
| dak 30 | `#898e88` (bewolkt, p30) | `5d6650` (schildak geschat) |

## Bronnen
Beelden alleen in `.cache/panden/akerkhof-4/ref/` en `.cache/mapillary/img/` (gitignored), nooit in git of het spel.

| Beeld | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 11783191](https://commons.wikimedia.org/?curid=11783191) "Groningen Akerkhof 30.JPG" | Akerkhof 30 frontaal, 28 links, 32 rechts. Standpunt 1 | CWKramer, 2010 (upload 2010-10-14) | CC BY-SA 3.0 nl |
| [Commons 11783146](https://commons.wikimedia.org/?curid=11783146) "Groningen Akerkhof 22.JPG" | Akerkhof 22 (De Globe) en de erker/trapgevel ernaast; alleen gekeken | CWKramer, 2010 | CC BY-SA 3.0 nl |
| Mapillary 169579955140723, 2921949874736593 (dashcam 2021-06-22) | rij 24–30 vanaf het plein, grazend | CC BY-SA 4.0 | |
| Mapillary 504824387526136 (2021-06-22), 374990183848066 | Schoolholm met 20/18 en de zwarte deur 20A | CC BY-SA 4.0 | |
| RCE 485423 | omschrijving van 30 A | RCE | CC0 |

## Straatdek
Ongewijzigd (oker klinkers in visgraat, grijze goot, kinderkopjes): komt overeen met de dashcambeelden 2021.

## Spawn-URL's
Het ongetrapte spel, poort 5173 (of 5471 in de worktree); voor kleur `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`:
- 30: `?campos=-315.4,1.7,353.5&look=-308.7,5.5,372.3&fov=60`; 28: `?campos=-303.4,1.7,357.9&look=-299.4,5.5,369.2&fov=60`
- 26: `?campos=-297.9,1.7,355.9&look=-293.9,5.0,367.3&fov=60`; 24: `?campos=-291.8,1.7,351.7&look=-287.2,5.0,365.0&fov=60`
- 20: `?campos=-259.5,1.7,333.6&look=-251.6,4.5,346.3&fov=60`; 18: `?campos=-247.3,1.7,327.8&look=-240.3,3.0,338.8&fov=60`

## Rondes
r1: eerste bak + vergelijking 1 (Commons p30): assen, traveeën en vensters sluiten in de overlay; baksteen te mauve/donker → `846560` → `8e6f64`. Standpunten 2 en 3 (Mapillary-dashcam) afgevallen: SfM-poses wijken ± 8 m en 40° af, bruikbaar voor niets; daarom alleen standpunt 1. Resterend verschil: ground-floor openingen op de foto zijn rechthoekig met een ondiepe boog (mijn bogen zijn te diep), de speklagen op de foto zijn dichter, kajuiten zijn hoger gedetailleerd, de dakkleur komt uit de BAG-schil.

```standpunten
1 foto:panden/akerkhof-4/ref/p30.jpg campos=-314.4,1.5,356.4 look=-308.7,4.8,372.45 fov=50
```
