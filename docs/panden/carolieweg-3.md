# Carolieweg, plak 3: alleen nr. 18 (Westpoint Outdoor)

```standpunten
1 foto:panden/carolieweg-3/ref/c18-43.jpg campos=192.0,1.6,350.3 look=196.0,5.5,342.0 fov=72
```

Script `scripts/bake/carolieweg-3.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/carolieweg-3.glb`: één gevelknoop (`c18-voor`) op BAG 0014100010934689. Gecontroleerd: geen van de zes plak-BAG-id's stond in `placements.json`, `scripts/bake/*.mjs` of de doc's; ook niet in de branch `wt/car12` (Carolieweg 23, 31, 33).
Straatindeling: Carolieweg loopt van west-zuidwest (Herestraat) naar oost-noordoost (Oosterstraat). Noordrij (gevels kijken naar het zuidzuidoosten; links = west): 18, 20 (930334), 22. Zuidrij (gevels kijken naar het noordnoordwesten; links = oost): 17, 19, 21. Links van 18 staat Carolieweg 16-1 (Brasserie Groen, generator), rechts 20 (Talens, generator).
**Niet gebakken (geen bruikbare foto):** Carolieweg 22 (…934720), 21 (…909227), 19 (…934691), 20 (…930334), 17 (…934702). De Carolieweg is autovrij: Mapillary heeft geen beeld van de straat zelf (de 2020-opnamen liggen op de Gelkingestraat en kijken zuidwaarts); Commons heeft voor deze plak alleen nr. 18 (kleur) en de zwart-witte RCE-overzichten uit 1980 (grazend, alleen oriëntatie). De buren op de foto van 18 (links baksteen met gele banden, rechts grijs stuc met kroonlijst en consoles) zijn te onvolledig gezien om te bakken.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `c18-voor` | 0014100010934689 (Carolieweg 18, 18a, 18b; BAG 1915, gemeentelijk monument, de gevel oogt 19e-eeuws) | rode baksteen, drie assen, witte vensteromlijstingen met getoogde rollagen, wit fries met consoles en grijze kroonlijst; witte onderpui met pilasters, houten winkelpui, groene deur rechts, stalen luifel met wit doek | 6,59 m | Commons 'Carolieweg 18.jpg' (2014-03-02, CC BY-SA 3.0 nl) |

Opschrift: **WEST POINT** (ruitbord op de luifel, zoals op de foto van 2014; OSM 2020: Westpoint Outdoor, Carolieweg 18) met `merkBord`. De donkere fascia boven de pui draagt op de foto tekst die niet leesbaar is: niet gebouwd.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth 1600 → geleverd als 1920, 6 s pauze): File:Carolieweg 18.jpg (CC BY-SA 3.0 nl, 2014). RCE-overzichten 20092172/-73/-74 (1980, zwart-wit; alleen oriëntatie). Mapillary: niets bruikbaar van de Carolieweg. Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon]`)
| Onderdeel | Foto | Meetvak | Modus | wb/wit-vak | **hex in script** |
|---|---|---|---|---|---|
| baksteen | c18 (1920×3414, zon, ICC c2→sRGB) | 785,1050,80,400 (pijler tussen twee ramen) | `--zon` | geen: de witte omlijsting is 14 % overbelicht (met wb op 746,1150,16,250: #7a6861, factoren 0,985/1,006/0,983: verwaarloosbaar) | **#7c6762** (steen #755649, voeg #f0d4c5; gemiddelde #9b7e71) |
| witte onderpui (pilaster) | idem | 225,2000,90,700 | `--zon` | geen | **#a39e99** (gemiddelde #b5aca0) |
| groene deur | idem | 1420,2650,80,400 | `--zon` | geen | **#191e1d** |
| witte omlijsting / fries | idem | overbelicht | — | — | **#e4e0d8** (**geschat**) |
Geschat (niet gemeten): kozijnen #2f4a3c, kroonlijst #6c6e72, luifeldoek, hout van de pui, dak. Beoordeeld in het referentielicht (21-06 12:00).

## Gezien vs geschat
**Gezien:** drie assen en raamvormen (hoog beneden, laag boven), getoogde rollagen, omlijstingen, fries met consoles, luifel en winkelpui, groene deur.
**Geschat:** verdiepingshoogtes (hoge verticaal-perspectief: foto is schuin vanaf links en onderaf), de assen op 1,35 / 3,3 / 5,25 m (projectieve verdeling), interieur van de winkel, dak.

## Rondes en kosten
Ronde 1: drie standpunten (1 en 2 verworpen: camera te ver); ronde 3 komt dicht bij de foto. Geen verbeterronde voor de vorm nodig. Kosten: ~1,3k driehoeken, 27 kB, +0 draw calls; glb-coplanar 1,2 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 18 vanaf de straat (hoek Gelkingestraat): `?campos=192.0,1.6,350.3&look=196.0,5.5,342.0&fov=72`

## Straatdek
Ongewijzigd.
