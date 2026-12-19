# fix-echtenamen2: echte namen, ronde 2

Branch `wt/echtenamen2`. Huisstijl op de 15 teruggedraaide panden, controle van de namen die alleen uit OSM kwamen,
verouderde namen bijgewerkt en 'steps' cursief. Alle GLB's opnieuw gebakken (gecomprimeerd). `placements.json` is
inhoudelijk niet veranderd (save sorteert anders, teruggezet).

## Nieuw in `scripts/bake/merk.mjs`
`schildOmtrek`/`schild` (schildvorm), `abnSchild` (groen schild met geel vlak), `schijfUithang` (rond bord haaks op de
gevel; standaard de Heineken-schijf: groen, witte rand, rode ster, witte letters).

## brandStyles
FEBO naar de foto (rode lichtbak met witte letters, was geel/rood). Hooghoudt naar de dakletters (groen, koperen
accent). Nieuw: Yasumi, Blue Tomato, StadsGarderobe en Actief Werkt!.

## Per pand (oud → nieuw)
Spawn = camerastandpunt van de fotovergelijking; plak `&kerstmarkt=0` erachter als de kerstmarkt in de weg staat.

| Pand | Oud | Nieuw | Spawn |
|---|---|---|---|
| drie-gezusters | Heineken dun; GROOTE GRIET op het fries; 'Hoppe' archivo | Heineken vet groen met ster; GROOTE GRIET goud + Heineken op de baksteen, groen fries met wit 'Heineken café DE GROOTE GRIET Heineken'; 'Café Hoppe' rood slab | `?campos=110,1.6,104&look=110,7,123&fov=55` |
| gm-oost1 (GM 45) | Vic schreefloos | Vic in witte schreefletters | `?campos=38.24,6.1,123.64&look=51.7,6.1,147.05&fov=30.5` |
| gm-oostwand | HOOGHOUDT archivo, schild als blokken | vet groen met witte rand, koperen regel, wit schild met koperen H en kantelenkroon | `?campos=94.8,1.6,50.6&look=104.2,1.6,47.2&fov=83` |
| gm-smoke | FUJIYAMA/SMOKE archivo | smalle rode neon FUJIYAMA, SMOKE wit, Heineken-schijf haaks | `?campos=62.1,1.2,29.6&look=52.2,1.8,30.7&fov=53` |
| gm-zuid | ABN·AMRO zwart + geel/groen blokje; pui goud | donkergroen woordmerk met ABN-schild (dak), witte letters met klein schild (pui) | `?campos=112.9,1.2,56.9&look=107.4,1.8,48.5&fov=55` |
| grote-markt-42 | RESTAURANT archivo | RESTAURANT vet schreef (Alfa Slab) | `?campos=66.25,1.6,127.77&look=69.7,6.25,137.89&fov=65` |
| grote-markt-48-50 | SCOTCH&SODA / Telfort archivo | SCOTCH & SODA schreef goud; Telfort ronde letters | `?campos=22.1,1.7,140.7&look=31.15,1.7,158.55&fov=46` |
| vismarkt-1-17 | FEBO rode letters; Saigon schreef | FEBO rode lichtbakken met wit, F op het paneel; Saigon schrijfletter; gouden Cappuvino-schijf | `?campos=-21.8,1.4,189.4&look=-30.3,1.9,184.1&fov=54` |
| vismarkt-12-24 | back/WERK, WAAR, FLYING TIGER archivo | 'back' rond + 'WERK' vet + zwart uithangbord; WAAR vet; FLYING TIGER vet cursief | `?campos=-21.94,2.1,191.63&look=-14.14,2.1,203.74&fov=52` |
| vismarkt-21-31 | ONLY (29); BASIC-FIT archivo | **blue-tomato** + blauwe tomaat (foto 2024, OSM); BASIC-FIT vet | `?campos=-83.8,2.0,211.3&look=-92.6,2.3,216.0&fov=52` |
| vismarkt-26-32 | HOCK SIENG / STADJER archivo | HOCK SIENG smal (Bebas), STADJER schreef | `?campos=-83.45,5.83,216.39&look=-64.70,5.83,242.32&fov=26` |
| vismarkt-34-40 | iRepair archivo | iRepair rood vet + haaks bord iRepair/CALLSHOP | `?campos=-88.5,2.2,239.4&look=-93.7,2.6,247.9&fov=54` |
| vismarkt-42-50 | Cantina Mexicana archivo | rode neon-schrijfletters (Pacifico) | `?campos=-110.6,2.6,257.5&look=-118.4,3.3,263.8&fov=52` |
| vismarkt-52-56 | wagamama (54); DE BEURS Lobster | **YASUMI** rood vet schreef (Mapillary 2020, OSM); DE BEURS vet blauw | `?campos=-170.8,2.0,285.3&look=-163.5,1.9,292.1&fov=54` |
| herestraat-9 | steps rechtop | steps cursief | `?campos=57.85,5.12,249.44&look=49.70,5.12,253.25&fov=64` |
| herestraat-2 | Actief Werkt! (OSM) | gezien op dashcam 2020: ACTIEF vet + WERKT! dun op de navy fries | `?campos=161,1,526&look=159.9,2.31,516.2&fov=65` |
| herestraat-11 (h12) | free record shop.nl (2014) | **odido** (OSM 2026; bord uit brandStyles, geschat) | `?campos=23.74,6.75,195.35&look=31.10,6.75,191.10&fov=88` |
| herestraat-6 (h54) | uithangbord SUPERSTAR (2010) | **GUESS** zwart bord (OSM 2024; geschat) | `?campos=88.58,2.24,339.21&look=98.26,4.69,339.81&fov=52` |
| oude-kijk-in-t-jatstraat-1 (59) | Rå | **COSMAN** in hetzelfde naamvak (OSM 2026; geschat) | `?campos=-343.3,1.6,-58.2&look=-333.6,1.7,-60.6&fov=52` |
| oude-kijk-in-t-jatstraat-3 (27) | rood bord 'koffie thee taart lunch brocante · Bij Britta' | **Bij Roel** op bord van dezelfde vorm, zwart/goud uit `resolveStyle` (geschat) | `?campos=-293.53,0.99,43.23&look=-288.84,1.71,34.43&fov=58` |
| poelestraat-1 (8) | STADSGARDEROBE oranje kapitalen | gezien 2018: 'Stads' wit + 'Garderobe' oranje | `?campos=184.26,5.25,122.90&look=183.36,5.25,110.94&fov=76` |
| vismarkt-33-41 (35) | NEW YORKER + SCAPINO (2012) | NEW YORKER ×2 (OSM 2025; oosthelft zwart bord, geschat) | `?campos=-123.58,6.98,259.93&look=-139.50,6.98,228.78&fov=30` |

## Namen gecontroleerd (punt 2)
Met de foto: Actief Werkt! (2020) en StadsGarderobe (2018). Bar Players: de foto van 2018 toont VAPIANO; OSM heeft
sinds 2024-11 Bar Players en geen Vapiano meer, dus Bar Players blijft (de foto is verouderd). Geen bruikbare foto
in Mapillary-cache of Commons voor GrandOptical, New Cvltr, Pandora, Richie Sneakers, La Bamba, De Pizzabakkers en We
Love Hair. Die houden hun OSM-naam, met een geschatte huisstijl. Volledige tabel met gezien/geschat:
`docs/panden.md` → *Echte namen, ronde 2*. Elke betrokken pand-doc verwijst ernaar.

## Controle
- Tests `panden*`, `placement*`, `bakeKit*`, `brandStyles*`, `sign*` en `pandenStream*`: 12 bestanden, 116/116 groen.
- Fotovergelijking: één standpunt per pand, 22 shots in één browserrun (eigen multi-variant van verify-pand in de
  scratchpad, via browserlock en GPU_ARGS) → `.cache/panden/<pand>/vergelijk-<n>.png`. Bekeken: alle opschriften staan
  op hun plek en in de goede kleur. gm-zuid en gm-oostwand zijn vanaf hun standpunt klein of half achter bomen te zien.
  Daarna is alleen de oostelijke NEW YORKER nog aangepast (zwart bord, want wit op crème was onleesbaar), zonder
  nieuwe shot.

## Open / zorgpunten
- Dommelsch Bier is op de foto gotisch; we hebben geen blackletter-font, dus Playfair blijft (geschat).
- Hooghoudt: de witte rand is een iets grotere witte letter erachter en loopt niet overal gelijk rond.
- Geschat zonder foto: Odido (Herestraat 12), Guess (Herestraat 54), Cosman (OK 59), Bij Roel (OK 27), de tweede NEW
  YORKER (Vismarkt 35-oost) en de huisstijl van de zeven OSM-namen zonder foto.
- Buiten de lijst, op de foto van 2024: Vismarkt 29 is Blue Tomato (meegenomen). Mogelijk zijn er meer
  2020-namen verouderd. Een ronde met de Mapillary-beelden van 2024-07-07 langs de Vismarkt loont.
- In een paar scripts staat nog een ongebruikte `archivo`-fontlading (onschuldig).
