# Pelsterstraat, plak 5: 44 (bankgebouw, hoek Kleine Pelsterstraat) en 46

Script `scripts/bake/pelsterstraat-5.mjs` → `public/models/pelsterstraat-5.glb`: knopen `pe44-voor`, `pe44-kleine`, `pe46-voor`.

```standpunten
1 foto:panden/pelsterstraat-5/ref/ov2324.jpg campos=37,2,407 look=47.5,5,401 fov=60
2 foto:panden/pelsterstraat-5/ref/ov2324.jpg campos=45.4,2,385 look=50,5,396.2 fov=60
3 foto:panden/pelsterstraat-5/ref/ov2323.jpg campos=49.7,2,430.7 look=60.4,4,425.2 fov=60
```

Gecontroleerd vóór het bakken: de zes BAG-id's van deze plak ontbraken in `placements.json`, `scripts/bake/*.mjs` en `docs/panden/*.md`. Oostwand (even) kijkt naar het westen; links = noord.

**Niet gebakken (geen foto van de straatgevel; Mapillary 2018 dekt alleen het hof van het Pelstergasthuis, steegjes en grazende straatbeelden):** Pelsterstraat 36e/36f/40 (BAG …909276, h 3,2 m), 42 (…941704), 39 Pelstergasthuiskerk (…948912, ligt aan het hof; de straatpoort is niet gezien) en Kleine Pelsterstraat 9 (…920539). De Commons-foto 'Kleine Pelsterstraat 5' (gele gevel met spitsbogen) is een ander pand.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `pe44-voor` | 0014100010955939 (Pelsterstraat 44; 1905/1910; h 11,39; RCE 486141 bankgebouw, Berlagiaans, A.J. Sanders / A.Th. van Elmpt) | gele verblendsteen met natuursteen, twee lagen en zolder, leien schilddak, topgevel met vierdelige vensterstrook | 7,11 m | RCE-omschrijving en zwart-wit Commons 'Overzicht Pelsterstraat - Kleine Pelsterstr. 20092324' (1980): vorm **geschat uit zwart-wit** |
| `pe44-kleine` | idem | zijgevel aan de Kleine Pelsterstraat | 8,97 m | idem, **geschat** |
| `pe46-voor` | 0014100010920540 (Pelsterstraat 46; 1948; h 8,32) | donkere baksteen, hoge smalle witte ramen, plat dak | 9,66 m | RCE 20092323 (1980, zwart-wit): vorm **geschat** |

## Kleuren
Geen meetbare kleurenfoto: **alle hexen geschat, niet gemeten**. 44: baksteen #b8a275 (RCE 'gele verblendsteen'), natuursteen #d8d2c0, leisteen #4c4f55. 46: baksteen #7a4e3f, kozijnen #ece8dc. De RCE-foto's zijn zwart-wit (1967/1980); Commons 'Voor- en zijgevel 20093904' (1967) toont Herestraat 69-71 (Lorjé), niet dit pand.

## Vergelijking
Ronde 1 (standpunt 1, ov2324): het standpunt lag in het Pelstergasthuis-hof/achter gebouwen (gras en een bakstenen muur in beeld): de straatligging is niet af te leiden uit de BAG-normalen; standpunten daarna vrij rond de gevels gezet. Vorm en kleur van deze plak zijn dus onzeker; zie rapport.

## Spawn (`&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 44 westgevel: `?campos=37,2,407&look=47.5,5,401&fov=60`
- 44 zijgevel Kleine Pelsterstraat: `?campos=45.4,2,385&look=50,5,396.2&fov=60`
- 46: `?campos=49.7,2,430.7&look=60.4,4,425.2&fov=60`
