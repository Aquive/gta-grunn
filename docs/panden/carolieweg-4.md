# Carolieweg, plak 4: alleen Herestraat 68 / Carolieweg 1a-1b (hoekpand)

```standpunten
1 foto:mapillary/img/130815232423617.jpg campos=96.5,2.0,394.0 look=131.0,2.0,394.4 fov=60
2 foto:mapillary/img/2946702788939512.jpg campos=100.0,1.9,394.0 look=127.0,2.5,381.4 fov=60
```

Script `scripts/bake/carolieweg-4.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/carolieweg-4.glb`: twee gevelknopen (`h68-west`, `h68-noord`) op één BAG-pand, 0014100010903927. Gecontroleerd: geen van de vijf plak-BAG-id's stond in `placements.json`, `scripts/bake/*.mjs` of de doc's (`docs/panden/herestraat-4.md` noemt 903927 als "nog generator"); ook niet in de branch `wt/car12`.
**Hoekpand en gedeelde muur gecontroleerd:** de footprint is een strook van 17 × 5,3 m. De westzijde (129,8/392,0 → 132,0/396,8; 5,28 m) grenst aan de Herestraat (open plein), de noordzijde (129,8/392,0 → 144,9/384,4; 16,91 m) aan de Carolieweg. De zuidzijde (132,0/396,8 → 147,3/389,3) is de gedeelde muur met BAG 906610 en is niet gebouwd; de oostzijde is de gedeelde muur met …925005.
**Niet gebakken (geen bruikbare foto):** Carolieweg 15 (…913556), Carolieweg 14 (Hema, 1970, …930338), Carolieweg 3 (…909225) en …925005. De Carolieweg is autovrij: Mapillary heeft alleen opnamen vanaf het kruispunt met de Herestraat (2018, telefoon) en die tonen alleen het hoekpand; van Hema bestaan alleen grazende glimpen en de zwart-witte RCE-overzichten uit 1980 (20092172/-73/-74): voor een 50 m lange gevel te weinig.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `h68-west` | 0014100010903927 (Herestraat 68; Carolieweg 1a, 1b; BAG 1450, gevel 20e eeuw) | crème stuc, drie hoge ramen met donkere kozijnen boven drie kleinere witte ramen, donkergroene kroonlijst, oranje schilddak; winkel pieces (zwarte fascia, witte letters) | 5,28 m | Mapillary 130815232423617 (2018-09-04, zon) |
| `h68-noord` | idem | zelfde verf, negen smalle hoge ramen boven negen zolderramen, winkelpui (vier vakken) | 16,91 m | Mapillary 2946702788939512 / 130815232423617 (grazend) en RCE 20092174 (1980, alleen indeling) |

Opschrift: **pieces** (witte letters op zwarte fascia, zoals op de foto's van 2018; OSM noemt Pieces) met `merkBord`. Marianne (1980) is verouderd.

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary 130815232423617, 2946702788939512 en 313859723425576 (alle 2018-09-04, Herestraat/Kleine Pelsterstraat gezien naar het oosten; geen Street View). Wikimedia Commons: RCE-overzicht File:Overzicht Carolieweg- Herestraat - Groningen - 20092174 - RCE.jpg (1980, CC BY-SA 4.0, zwart-wit, alleen oriëntatie). Mapillary-poses uit de SfM zijn onbruikbaar voor deze beelden (camera 15° gerold): standpunten zijn met de hand uit de camerapositie gezet.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon]`)
| Onderdeel | Foto | Meetvak | Modus | wb/wit-vak | **hex in script** |
|---|---|---|---|---|---|
| crème stuc (westgevel, in de zon) | Mapillary 130815232423617 (2048×1536) | 984,416,115,19 | `--zon` | geen (kozijnen 3-4 px: geen wit anker ≥ 8 px) | gemiddelde #dbdac9; de hex klemt (#f8ffed): **#efeee0 (geschat)**; rendert in de zomerzon ≈ #d5d3c5 |
| crème stuc (noordgevel, schaduw) | idem | geen wit kozijn in de schaduw | — | — | zelfde verf: **#efeee0 (geschat)** |
| dak (tegels) | idem | 975,135,80,25 | `--zon` | geen | **#bf8d7d** (10 % overbelicht: geschat) |
Groene kroonlijst/goot (vak 947,170,60,12 meet #3c4247 maar raakt de lucht): **#2c4a40 geschat**; kozijnen #1f2a26 / #f2f0ea, fascia #1b1b1b geschat. Beoordeeld in het referentielicht (21-06 12:00).

## Gezien vs geschat
**Gezien:** westgevel (3+3 assen, winkel, kroonlijst, dak), de noordgevel grazend (rijen hoge en lage ramen, hoogte van de kroonlijst).
**Geschat:** verdiepingshoogtes (eave 9,45 m; BAG-nok 12,49 m), het aantal assen en de pui van de noordgevel (9 assen op 1,75 m uit RCE 1980), dak (hip alleen als één vlak achter de gevel; de schil doet de rest), alle kleuren behalve het stuc-gemiddelde en het dak.

## Rondes en kosten
Ronde 1: SfM-pose bleek onbruikbaar (camera 15° gerold, kijkt naar de grond); ronde 2: twee handmatige standpunten, vorm en plaats van het hoekpand kloppen op beide beelden (hoek op 40-62 % van de breedte, zelfde als de foto). Geen verbeterronde voor de vorm. Kosten: ~2,8k driehoeken (letters ~0,5k), 45 kB, +0 draw calls; glb-coplanar 3,1 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Hoek vanaf de Herestraat (westgevel): `?campos=96.5,2.0,394.0&look=131.0,2.0,394.4&fov=60`
- Noordgevel langs de Carolieweg: `?campos=100.0,1.9,394.0&look=127.0,2.5,381.4&fov=60`

## Straatdek
Ongewijzigd.
