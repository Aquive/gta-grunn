# Gedempte Zuiderdiep, plak 10 (47, 49, 51, 53, 55, 57)

Script `scripts/bake/gedempte-zuiderdiep-10.mjs` (hulpjes `gz1011Kit.mjs`, `huisKit.mjs`, `merk.mjs`) → `public/models/gedempte-zuiderdiep-10.glb`: zes gevelknopen (`zd47-voor` … `zd57-voor`). Noordwand, gevels kijken naar het zuiden (iets oost); links = west. Huisnummers lopen naar het westen op (47 oostelijkst). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).

## BAG ↔ gevel
| Knoop | BAG | Adres | Gevel | Gezien / geschat |
|---|---|---|---|---|
| `zd47-voor` | 0014100010920549 | 47 (Firma Mulder, feestartikelen; 1915) | 5,7 m, rode baksteen, drie lagen met twee ramen in crème kozijnen, oranjegele pui, rood-geel gestreepte luifel | schuin gezien (Mapillary 2020-06-26); aantal lagen/ramen deels geschat |
| `zd49-voor` | 0014100010934657 | 49 (Poké Spot; 1934) | 6,0 m, Amsterdamse School: donkere baksteen, afgeronde erker over twee lagen, oranje opschrift POKÉ SPOT | schuin gezien; ronding benaderd (3 blokken) |
| `zd51-voor` | 0014100010951611 | 51 (Diana Hairdesign; 1935) | 8,8 m, donkerbruine baksteen, witte hoek-/erkerramen, zwart bord DIANA | schuin gezien; bovenste lagen geschat |
| `zd53-voor` | 0014100010909239 | 53 (De Herbivoor per OSM; 1910, gem. monument) | 5,6 m, rode baksteen met crème banden, gele kozijnen, gele erker, kantelen | frontaal gezien (Commons 2014) |
| `zd55-voor` | 0014100010951610 | 55 (Hanasato; 1904, gem. monument) | 4,9 m, rode baksteen, groene kozijnen, groene erker, rood-wit gestreepte luifels | frontaal gezien (Commons 2014) |
| `zd57-voor` | 0014100010948920 | 57 (Bootcentrum per OSM; 1915) | 3,8 m, crème stuc, marineblauwe mansardekap, doekluifel | schuin gezien |

Opschriften: Firma Mulder, POKÉ SPOT, DIANA, de herbivoor, HANASATO, BOOTCENTRUM (zie scriptcommentaar voor bron per naam).
Naamafwijking: de 2020-foto toont 'de herbivoor' op nr. 59 en Giovanni's (leeg) op 53; OSM (okt. 2026, nieuwer) zet De Herbivoor op 53. OSM wint; 59 kreeg de OSM-naam Don Juan (plak 11).

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0): 319011776335646, 972590003550726, 3974583182632239, 1432573190414235, 471495160627064, 489289022284616 (alle 2020-06-26, zonnig). Commons: *Gedempte Zuiderdiep 53-55.jpg* en *Gedempte Zuiderdiep 55.jpg* (CC BY-SA 3.0, 2014-01), *Groningen Gedempte Zuiderdiep 45.JPG* (2010, alleen buurpand). Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wb <vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 47 baksteen | Mapillary 319011776335646 | 1920,240,45,70 | `--zon` | geen (geen wit vlak in dezelfde zon) | **#795349** |
| 49 baksteen | idem | 1660,548,100,35 | `--zon` | geen (de sill op 1651,512,200,8 gaf wb-factoren 0,85/1,05/1,11 en maakte het rood grijzer; verworpen) | **#654b46** (vak 1660,545,150,45 met rood luifelrandje: #7d4f43, verworpen) |
| 51 baksteen | Mapillary 3974583182632239 | 1755,170,30,150 | `--zon` | geen | **#504444** |
| 53 baksteen | Commons 53-55 (2014, bewolkt/schemer) | 1225,880,40,90 | bewolkt | geen (crème banden te smal; vak 1237,846,33,12 bleek baksteen) | **#835854** (geschat) |
| 55 baksteen | idem | 392,660,45,200 | bewolkt | geen | **#7d504c** (geschat) |
| 57 stuc | Mapillary 489289022284616 | 2010,330,30,200 / 1875,400,30,110 | `--zon` | geen | **#f6efd6** (tweede vak #f6efd9) |
Geschat (niet gemeten): kozijnkleuren (crème, geel, groen, marine), luifels, plinten, pui-kleuren, daken, ijzerwerk.

## Gezien vs geschat
**Gezien:** volgorde, breedtes (BAG), pui-indeling en kleurfamilies; 53/55 frontaal (assen, erkers, kantelen). **Geschat:** aantal lagen van 47/49/51 binnen de BAG-hoogte, alle daken, achterkanten, kleine opschriften.

## Standpunten

```standpunten
1 mapillary:319011776335646
2 mapillary:3974583182632239
3 mapillary:489289022284616
```

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
Zie het rapport `.superpowers/sdd/2026-10-09-gta-groningen-fase1/fix-gz1011-report.md`.

## Straatdek
Ongewijzigd.
