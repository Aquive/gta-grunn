# Gedempte Zuiderdiep, plak 2: nr. 108, 110, 112a, 116, 118, 120 (even zijde, gevels kijken naar het noorden)

Script `scripts/bake/gedempte-zuiderdiep-2.mjs` → `public/models/gedempte-zuiderdiep-2.glb`: zes gevelknopen (`gz108-voor`, `gz110-voor`, `gz112a-voor`, `gz116-voor`, `gz118-voor`, `gz120-voor`).
Geen van de zes BAG-id's was eerder gebakken (placements.json, scripts/bake, docs/panden gecontroleerd). Nr. 114 (Art en Nostalgie) en 106a staan niet in de plak.

## BAG ↔ gevels (met beeldprojectie `labelsInImage` op Mapillary 2849701755361377 gecontroleerd)
| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `gz108-voor` | 0014100010941714 (106a, 108; 1875) | rode baksteen, rondboogramen/-deur beneden, dakkapel; bord '108' | 5,1 m |
| `gz110-voor` | 0014100010913509 (110, 110a; 1908, gem. monument; Warung Trimoh Sejeh) | donkere baksteen, witte banden, rondboogramen, balustrade | 5,0 m |
| `gz112a-voor` | 0014100010948935 (112a; 1908, gem. monument) | idem (rechterhelft van dezelfde gevel) | 4,4 m |
| `gz116-voor` | 0014100010941718 (116 e.a.; 1895; perfect damp) | rode topgevel met pinakel, crème banden, drie rondboogramen | 6,8 m |
| `gz118-voor` | 0014100010955965 (118; 1910) | gele baksteen met oranje banden, zwarte pui | 3,6 m |
| `gz120-voor` | 0014100010906571 (120; Driemolendrift 2; 1885) | idem, lager | 3,5 m |

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons: *Groningen - Gedempte Zuiderdiep 110-112a.jpg* (2017-02-12, CC BY-SA 4.0; frontaal; straatref-cache). Mapillary CC BY-SA 4.0: 466267854636735 (2018), 1652866759228968, 2849701755361377 (2025-12-29), 486273456024049; geen Street View.
Commons-zoekopdrachten naar 116/118/120/108 leverden niets (API gaf geen resultaat); alleen de straatref-cache is gebruikt.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--schaduw] [--wb <vak>]`; GZ-even zijde = noordgevel)
| Pand | Foto | Meetvak | Modus | wb-vak | hex in script |
|---|---|---|---|---|---|
| 108 baksteen | Mapillary 466267854636735 (zonnig) | 1690,500,35,160 | `--schaduw --wb` | 1731,600,6,80 (wit kozijn in de schaduw) | **#7d6260** |
| 110/112a baksteen | Commons 110-112a (bewolkt) | 285,420,50,220 | bewolkt, geen wb (wb op de kroonlijst gaf paars) | – | **#979096** (andere pijlers #8e8587, #a39da2) |
| 110 wit / kozijn | idem | 150,196,300,10 / 114,420,8,180 | bewolkt | – | #c2c1b7 / #676e87 |
| 116 baksteen | Mapillary 2849701755361377 | 1485,655,30,65 | `--schaduw` | geen | **#9d7962** |
| 118 baksteen | idem | 1690,470,40,120 | `--schaduw` | geen | **#dcba93** (ook voor 120; 120-vak 1958,580,25,120 → #b39779, op een dorpel) |
Geschat: crème banden/kozijnen 116/118/120, oranje banden, daken, winkelpuien (zwart), alle schrijnwerkkleuren behalve 110-kozijn.

## Gezien vs geschat
**Gezien:** 110/112a frontaal (assen, banden, bogen, balustrade, pui); 108, 116, 118 schuin (indeling, kleurfamilie).
**Geschat:** alle assen en hoogtes van 108, 116, 118, 120 (de foto's zijn schuin of op > 30 m), dakvorm, topgevel van 116, winkelpuien van 108/116/118/120; of 118 en 120 één gevel vormen is niet zeker. Opschriften ('Sur.-Javaans afhaalcentrum', Art en Nostalgie e.d.) niet nagebouwd (staan op glas / andere panden).

## Standpunten

```standpunten
1 foto:panden/gedempte-zuiderdiep-2/ref/c110-43.jpg campos=-153.0,3.0,540.0 look=-153.0,5.5,556.0 fov=45
2 mapillary:1652866759228968
3 mapillary:2849701755361377
4 mapillary:466267854636735
```

## Rondes en kosten
Ronde 1: 4 standpunten (referentielicht), geen verbeterronde voor de vorm (volgorde, breedtes, hoogtes en gevelvormen komen overeen op 118/116/108). Afwijking: 110/112a oogt in het spel lichtgrijs-lavendel (gemeten hex #979096 uit een HDR-achtige, bewolkte Commons-foto, voegen wit); de foto toont donkerbruin. Niet bijgesteld (regel: meten); een andere foto is er niet. 116–120 staan in het spel iets te veel op de voorgrond; asverdeling geschat.
Kosten: 3.444 driehoeken, 84 kB, +0 draw calls.
Spawn (plus `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`): `?campos=-153.0,3.0,540.0&look=-153.0,5.5,556.0&fov=45` (110/112a), Mapillary-poses van standpunt 2-4 in de doc via `verify-pand`.

## Herijking schaduwmuren (2026-12-26, fix-herijk)
De hex van 108 was gemeten met de oude `--schaduw --wb`-regel. Opnieuw gemeten met het witte anker (`--schaduw --wit`, `docs/panden.md` "Kleur kiezen").

| pand | oud | nieuw | meting |
|---|---|---|---|
| 108 baksteen | #7d6260 | **#a67d76** | `node scripts/fotokleur.mjs` Mapillary 466267854636735, vak 1690,500,35,160 `--schaduw --wit 1731,600,6,80` (het oude wb-vak, wit kozijn in dezelfde schaduw) |

GLB opnieuw gebakken (plaatsing ongewijzigd).
116 (#9d7962) en 118 (#dcba93) blijven staan, **geschat (oude schaduwregel)**: foto 2849701755361377 is bewolkt/tegenlicht, geen `--schaduw`-foto en `--wit` is daar niet toegestaan.
