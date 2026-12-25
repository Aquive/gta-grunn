# Westerbinnensingel, plak 1

Script `scripts/bake/westerbinnensingel-1.mjs` → `public/models/westerbinnensingel-1.glb`: 13 gevelknopen op 8 BAG-panden; ~13k driehoeken, 236 kB, dezelfde drie materiaalgroepen (geen extra draw calls). Letters: Barista Cafe (fascia) en Napoli (ovaal onder het zonnescherm).

## Wat gebakken is

| BAG | Adres | Knopen | Bron |
|---|---|---|---|
| 0014100010908685 | Westerbinnensingel 48 (Westelijke Bewaarschool 1893, RCE 486693) | `s48-oost` (33 m), `s48-zuid` (waaiervenster), `s48-noord` | Mapillary 119290063909610, 860585671300180 (2021-12-08) |
| 0014100010956370 | Westerbinnensingel 83-99 (1987) | `w83-zuid`, `w83-noord` (twee BAG-vlakken) | idem |
| 0014100010928050 | Westerbinnensingel 23 | `w23` | Mapillary 1076161983131395, 283064203767312 |
| 0014100010920969 | Westerbinnensingel 21, 21a, 21b | `w21` | 283064203767312 |
| 0014100010929764 | Westerbinnensingel 19, 19a-d | `w19` | 265220435670377, 964982337759937 |
| 0014100010942151 | Westerbinnensingel 11, 11a | `w11` | 909128253074602, 964982337759937 |
| 0014100010942043 | Astraat 13 (Barista Cafe) | `a13-zuid`, `a13-oost` | Mapillary 1186446908467174 (2020), 8016247895161171 (2024) |
| 0014100010949237 | Westerbinnensingel 1 / Astraat 9-11 (Napoli) | `n1-west`, `n1-zuid` | Mapillary 8016247895161171, 7668538023244115, 443545565345589 (2024) |

Alleen de gevels met beeld; achter-/binnenkanten niet. Commons: *Westelijke Bewaarschool (detail)* (Wutsje, 2010-05-19, CC BY-SA 3.0) alleen voor baksteenkleuren.

## Gezien vs geschat

- **Gezien**: school: donkere bruinpaarse baksteen met gele banden, rode rollagen, hoge ramen, topgevel met waaiervenster (zuid); 83-99: donkerbruine baksteen, witte kozijnen, turquoise entree, ronde balkons; 21: rode baksteen, gele banden, witte schuiframen, deur nr. 21; 19 en 11: donkerblauw stucwerk met witte kozijnen; Barista Cafe: groene tegelpui met fascia; Napoli: donkerrode pui, rood-crème zonnescherm.
- **Geschat**: aantal en plaats van de ramen van de school (ingangsrisaliet, hoekrisaliet, noordgevel), daken en kroonlijsten overal, 23 (grijs/garage), 11 (grijze erker), bovenverdiepingen van Astraat 13 en Napoli, oostgevel Astraat 13 grotendeels, hoogtes (BAG ± 0,4 m).
- Opschriften: Barista Cafe (OSM + foto 2024), Napoli (foto 2021/2024; huisstijl = crème ovaal, rode letters, geschat).

## Straatdek

`STREET_PROFILES.Westerbinnensingel = { rijbaan: 'klinkerDonker', stoep: 'tegel' }` (zoals Schoolholm: roodbruine visgraat, grijze betontegels met granieten band; Mapillary 2021-12-08); test in `tests/groundSurface.test.js`. Niet gemodelleerd: haaientanden/dwarsmarkering.

## Rondes (drie, `.cache/panden/westerbinnensingel-1/ronde1…3`)

r1: eerste bak; SfM-poses stonden in een muur of op een auto (standpunt 1 en 2); r2: poses bijgesteld (`dx/dz`), 83-99 met grotere ramen en minder traveeën, roedes beperkt tot één kruis (driehoeken 14,4k → 13k); r3: pose 2 en 3 nogmaals bijgesteld en straatprofiel. Eerlijk: de verificatie is zwak. De dashcamposes (±3-5 m) zitten in een smalle straat tussen andere gebouwen; alleen standpunt 1 (school oostgevel, 83-99) en 3 (Napoli, Barista) laten mijn gevels goed zien, standpunt 2 toont 19-23 maar vanaf de westelijke stoep. Niet één-op-één: ramen van de school, daken, bovenverdiepingen Astraat 13/Napoli. Drie kleine rondes, geen vierde.

```standpunten
1 mapillary:119290063909610 h=1.6 dx=3 dz=2
2 mapillary:283064203767312 h=1.6 dx=1.2 dz=1
3 mapillary:8016247895161171 h=1.6 dx=2 dz=-2
```

## Herkleur (2026-12-25)

Baksteen ×1,4 lineair lichter (compensatie voor de oude steenshader): schoolBrick `#4f3329` → `#5d3d31`, schoolRed `#7d3524` → `#923f2c`, b83 `#3f3029` → `#4b3931`, brick21 `#85402b` → `#9b4c34`, aBrick `#6e3626` → `#81402e`, nBrick `#77402e` → `#8b4c37`. **Gezien**: baksteenkleuren op de Mapillary-sequenties (bewolkt). **Geschat**: de factor. Geel/gele banden, steen, beton, tegels, luifels, kozijnen, nRed (pui) niet aangeraakt.
Spawn (bij de s48-gevel): `?campos=-612,1.7,135&look=-624,6,135&fov=60&time=12:00&kerstmarkt=0&sneeuw=0`
