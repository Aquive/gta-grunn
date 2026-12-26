# Peperstraat, plak 2 (8, 10, 12, 14, 15, 17)

Script `scripts/bake/peperstraat-2.mjs` (+ `peperstraatKit.mjs`) → `public/models/peperstraat-2.glb`: zes knopen (`pe8-voor`, `pe10-voor`, `pe12-voor`,
`pe14-voor`, `pe15-voor`, `pe17-voor`). ~10,4k driehoeken, 176 kB (neon/letters ~4,5k: ovaal + schreefletters Caïro), geen nieuwe materialen, +0 draw calls.
glb-coplanar 0,5 m² (kozijn/glas van pe8). Rondes: 1 + 1 verbetering (luifel van Caïro stond verkeerd om en over het naambord).
BAG-id's waren nog niet gebakken (placements.json, `scripts/bake/*.mjs`, docs gecontroleerd).

## Gezien vs geschat

| Knoop | BAG | Opschrift | Gevel |
|---|---|---|---|
| `pe8-voor` | 0014100010909214 (8, 8a) | Caïro grillroom (OSM 2026-03; foto 2018: Cairo Restaurant Shoarma-Grill) | **Gezien** (Mapillary 2675930595986876, 1364990990550719, schuin, 2018-09-04): witte bovengevel, oranje onderpui, rode kozijnen/deur, wijnrode luifel met tegelpatroon, zwarte granieten plint, crème ovaal naambord met rood schrift (sfinx **niet** nagebouwd). Bovenramen, lijst en top **geschat**. Oranje is uit een deels beschaduwde pixel gemeten (`#a1621d`, zon-hex `#764c1d`): bakkleur `#9a6020` is **geschat** |
| `pe10-voor` | 0014100010909215 (10, 10a, 10b) | Karaokebar Sing Along (OSM 2026-03); Asbran (speelgoed, OSM) niet nagebouwd | **Geheel geschat** (geen beeld): rode baksteen, zwarte pui, twee assen |
| `pe12-voor` | 0014100010906613 (12, Poelestraat 35) | 't Pakhuis (OSM, adres Peperstraat 8-2) | **Geheel geschat**: hoog pakhuisfront (BAG 15,1 m), vier lagen |
| `pe14-voor` | 0014100010932660 (14; RCE 18658) | geen | **Geheel geschat**: gepleisterde lijstgevel, zesruitsvensters (RCE kern 1450) |
| `pe15-voor` | 0014100010906533 (15; RCE 18659) | Donovan's (OSM 2026-03) | **Gezien**: alleen de bakstenen pijler naast de zwarte poort (Mapillary 2675930595986876, schaduw: gemeten `#473835` → `#755f57` via `hexUitFoto(…, LICHT.schaduw)`). Rest **geschat** (RCE: zadeldak met voorschild, geblokte kroonlijst); de zwarte poort (2,7 m, z 165–167,7) hoort niet bij een BAG-pand en is niet gebakken |
| `pe17-voor` | 0014100010909219 (17, Papengang 52…) | Club Bordeaux (OSM 2022-07; laatst bewerkt oud, kan verouderd zijn) | **Geheel geschat** (bouwjaar 1940): brede baksteengevel, zwarte clubpui |

Commons: geen enkele van de ~68 Commons-foto's rond deze plak toont deze gevels (de 2015-serie 1510-3xx is de Pepergasthuis-binnenplaats); de frontale Commons-foto's van de straat (Peperstraat 7-7a, 18-18c, 23) vallen in plak 1 en 3.

## Standpunten / spawn-URL's (poort 5173; voor kleur `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 8 `?campos=281.0,1.7,165.9&look=287.4,3.8,162.9&fov=60`; straat van noord naar zuid (10, 12, 14, 15, 17) `?campos=288.6,1.7,166.5&look=293.5,5,182&fov=75`
- 17 + 15 `?campos=292.0,1.7,171.5&look=283.5,5,181.5&fov=70`; 10 `?campos=286.1,1.7,174.8&look=292.6,4.5,172.0&fov=60`; 12 `?campos=288.2,1.7,182.0&look=295.6,7,178.8&fov=60`; 14 `?campos=292.1,1.7,191.0&look=299.4,4.5,187.8&fov=60`; 15 `?campos=289.7,1.7,168.0&look=283.3,4.5,170.8&fov=60`

## Bronnen

Mapillary, CC BY-SA 4.0, 2018-09-04 (beelden alleen in `.cache/mapillary/img/`): 2675930595986876 (8, 15 vanuit het zuiden), 1364990990550719 (8, 11). Mapillary-poses van deze steeg liggen ~6–9 m zuidelijk (zie peperstraat-1); alleen met het oog herkend, geen overlay.

```standpunten
1 mapillary:2675930595986876 dz=-7
2 mapillary:1364990990550719 dz=-7
```

## Herijking schaduwmuren (2026-12-26, fix-herijk)
pe15 (#755f57) blijft staan, **geschat (oude schaduwregel)**: er zijn geen meetvakken genoteerd en in de pand-doc staat geen wit kozijn in dezelfde schaduw; niet opnieuw te meten zonder nieuw foto-onderzoek.
