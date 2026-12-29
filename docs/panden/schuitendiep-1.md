# Schuitendiep, plak 1 (Sint Jansstraat 25 / Schuitendiep 1)

Script `scripts/bake/schuitendiep-1.mjs` → `public/models/schuitendiep-1.glb`: drie gevelknopen: `sj25-noord` (BAG 0014100010941679, 7,2 m, 1939, hoekpand Bike Shop), `sj25-oost` (zelfde pand, Schuitendiep-gevel, 6,6 m) en `sd1-oost` (BAG 0014100010906522, Schuitendiep 1, 7,1 m, 1939). Geen nieuwe materialen (+0 draw calls). 3186 driehoeken, 59 kB.
Geen van de BAG-id's was eerder gebakken (gecontroleerd in placements.json en scripts/bake).

## Niet gebakken
| Pand | BAG | Reden |
|---|---|---|
| Schuitendiep 1a–c | 0014100010941680 | oostgevel maar 3,7 m en op de foto's grotendeels door verkeersbord/fietsen verborgen; generatorpand blijft |
| Schuitendiep 3, 3a, 3b | 0014100010951532 | laag (4,4 m), geen duidelijke foto |
| Schuitendiep 6, 6a, 6b | 0014100010958907 | triage: Mapillary 36° op 4 m (grazend, pose ± meters); gevelfoto's alleen ≥ 40 m ver en onscherp |
| Sint Jansstraat-gevel (west) van 25 | 0014100010941679 | geen foto van de westzijde |

## Bronnen (alleen kijkmateriaal, lokaal)
Mapillary 2020 (4032 px, CC BY-SA): 3864881920296669 (2020-03, noordgevel frontaal, bewolkt; **pose klopt hier** (overlay BAG ↔ beeld), rechtgetrokken met `rectify` voor maten), 519050619102032 (2020-04, zon, kleur), 629624547954654 en 223645782510729 (oostgevel, schuin 20–25°; poses ± 8 m naast: alleen indeling gelezen), 912290116010286. Commons: geen treffer binnen 150 m. Geen Street View (sleutel ontbreekt).

## Gemeten kleuren
| Onderdeel | Foto | Meetvak | Modus | hex |
|---|---|---|---|---|
| baksteen | 519050619102032 (2048×1536) | 1292,200,35,100 en 1292,360,35,70 | `--zon`, geen wb (geen wit in dezelfde zon) | #a17165 / #a57264 → gebruikt **#a36e65** |
Opmerking: lage avondzon (april): kan warmer/oranjer zijn dan de steen echt is; in het referentielicht oogt de gevel roze. Bewolkte foto 3864881920296669 gaf #4e3c3e (bewolkt = geschat, belichting onbekend): niet gebruikt. Wit (plint, lijsten, kozijnen #e9e6dc/#efece4), zwarte voet #2a2d2f, dak #3c3f46, deur: **geschat** (overbelicht/niet gemeten).

## Gezien vs geschat
**Gezien:** noordgevel: drie assen op drie verdiepingen, witte begane grond met zwarte voet, deur links, etalage met stalen roeden, kroonlijst, pannendak (rechtgetrokken foto). Oostgevel: witte etalage, brede erker met meerdere lichten op de eerste verdieping, drie ramen per verdieping erboven; Schuitendiep 1: wit gepleisterde plint met deur, drie verdiepingen smalle ramen.
**Geschat:** de afgeronde/afgeschuinde hoek (niet als aparte knoop; het model schuift 1 m naar buiten voor de hoek), exacte raamverdeling op de oostgevel, hoogtes van Schuitendiep 1, daken, plintafwerking.

## Standpunten
```standpunten
1 foto:panden/schuitendiep-1/zicht-noord campos=329.9,2.05,-70.6 look=338,8,-38 fov=50
```
(Geen bestandsnaam beschikbaar in `.cache/panden`; vergelijken via Mapillary 3864881920296669 met `mapillary:`-regel in verify-pand: pose klopt.)

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Noordgevel hoek: `?campos=329.9,2.05,-70.6&look=338,8,-38&fov=50`
- Oostgevels Schuitendiep: `?campos=360,1.7,-40&look=345,6,-31&fov=60`
