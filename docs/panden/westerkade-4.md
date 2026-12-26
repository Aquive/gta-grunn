# Westerkade, plak 4: nr. 16 (Noordnederlands Effektenkantoor) en nr. 15 (Pakhuis Bremen-De Lauwers)

Script `scripts/bake/westerkade-4.mjs` → `public/models/westerkade-4.glb`: zeven knopen: `wk16-voor` en voor nr. 15 de ronde voorkant (R ≈ 23,2 m, middelpunt −581,4/469,1) in zes BAG-vlakken: `wk15-w` (westkop, toren), `wk15-dc`, `wk15-bd` (erker links + entree), `wk15-eb` (erker rechts), `wk15-ea`, `wk15-s` (zuidkop, toren). ~6,5k driehoeken, 122 kB, +0 draw calls, `dakKleur` #494a4b.
Spawn: `?x=-600&z=498&h=1.7&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.
Geen van de BAG-id's was eerder gebakken (gecontroleerd). **Niet gebakken (geen enkele foto van de gevel): Westerkade 12a (0014100010934956), 13 (…934957), 14 (…934958) — noordgevels aan de weg langs de Westerhaven — en Westerhaven 17-41 (0014100010932583, 125 m winkelcentrum 2001; alleen een foto van de binnenstraat).** Alleen de BAG-schil.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `wk16-voor` | 0014100010906878 (16, 1891; OSM 2025 MashaSan) | baksteen, topgevel, 2 pilasters, 3 erkers met blauwe kozijnen en witte banden, 3D-opschrift NOORDNEDERLANDS EFFEKTENKANTOOR, garagedeur | 8,03 m | Commons Westerkade 16 (1)-(3), frontaal |
| `wk15-*` | 0014100010939133 (15, 1891; gem. monument) | donkerbruine baksteen, vier lagen kleine boogramen, middenerker 1891, witte etalagelijst, leien dak, torens met rode luiken aan de koppen | 7,83 / 7,47 / 5,04 / 7,46 / 3,83 / 6,31 m | Commons 2010-06-04 (cilinderpanorama) |

Opschrift Computerland (foto 2010) niet gebakken: niet meer in OSM/2018-foto's. Opschrift 16: het 3D-letterwerk op de gevel zelf (foto 2017).

## Bronnen (alleen kijkmateriaal, niet in git)
Commons: '20100604 Westerkade 15 (Pakhuis Bremen-De Lauwers) Groningen NL.jpg' (CC BY-SA 3.0; geotag (−611, 500) = SW van het pand, bevestigd), 'Groningen - Westerkade 16 (1)-(3).jpg' (2017-08-22, CC BY-SA 4.0), 'Westerkade 15-16, Groningen (2018).jpg' (reliëf Kaasdragers, niet gemodelleerd).

## Gemeten kleuren (`fotokleur.mjs`)
| Onderdeel | Foto | Vak | Modus | wb-vak | hex |
|---|---|---|---|---|---|
| 15 baksteen (rechtervleugel) | p15a (1920×1280) | 1175,420,45,400 | `--zon` | 1065,1030,14,130 (wit etalagekader, zelfde zon; rood blijft rood, tint 24°→45°) | **#716767** (zonder wb #6c686d) |
| 15 pijler / luik / lei / erker / entree | idem | 1010,400,30,400 / 1538,330,14,60 / 770,120,200,40 / 760,620,12,120 / 800,1020,180,160 | `--zon` | idem | #675f5f / #865b5e / #494a4b / #2e3139 / #363531; wit klemt → #f2f2f2 |
| 16 baksteen | w16c (1920×2880) | 735,1000,70,800 | `--zon` | geen (wit overbelicht) | **#82736f** (9 % overbelicht: geschat) |
| 16 blauw / rolluik | idem | 1530,2400,150,150 / 540,2310,60,150 | `--zon` | geen | #1f2847 / #71706a |
Geschat: witte banden/kozijnen, glas, daken van 16, oranje boogrand van de erker (niet gebouwd).

## Gezien vs geschat
Gezien: 16 frontaal volledig (assen, hoogtes, erkers, letters); 15 vleugels en erker uit het panorama. Geschat: vensterassen van 15 op de boog (panoramaschaal 55,5 px/m, ±1 m), de torens (W/S kop, nauwelijks zichtbaar), alle daken (dakkapellen niet), de erker is vlak (twee vlakken over de knik B), de oranje boog en pijlertoppen.

## Standpunten

```standpunten
1 foto:panden/westerkade-4/ref/p15a.jpg campos=-611.0,1.6,500.1 look=-590.7,7.0,478.1 fov=52
2 foto:panden/westerkade-4/ref/w16b-43.jpg campos=-577.5,3.0,505.5 look=-577.5,8.5,492.5 fov=75
```

## Rondes
Ronde 1 (12:00, 21 juni): 16 klopt in positie/maat/assen/opschrift; 15 klopt in volume en ritme, de camera staat dichter dan de foto (boom ervoor) en de panoramafoto is cilindrisch, dus de overlay wijkt af. Geen verbeterronde.
