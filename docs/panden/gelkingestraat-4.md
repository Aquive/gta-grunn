# Gelkingestraat, plak 4: oostwand 40, 48, 52, 54 en westwand 33, 41

Script `scripts/bake/gelkingestraat-4.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/gelkingestraat-4.glb`: zes gevelknopen
(`gk40-voor`, `gk33-voor`, `gk41-voor`, `gk48-voor`, `gk52-voor`, `gk54-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Straat loopt noord (Grote Markt, z≈250) → zuid (z≈350). Oostwand = even nummers (gevels kijken naar het westen); westwand = oneven (kijken naar het oosten).
Volgorde oostwand noord→zuid: 40 · (44, gat met muurschildering, niet in de plak) · (46 Gelkingehof, plak Donkersgang) · **48** · (50, 4,7 m crème-gele baksteen met erker, niet in de plak) · **52** · **54** · 56 (plak 5).
Westwand noord→zuid: **33** · 35 (tattoo) · 39 (Sieboldsgang) · **41** · 43 (plak 5).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `gk40-voor` | 0014100010955997 (40, 42; horeca, 1870) | modern bakstenen blok van drie lagen met donkere kozijnen, begane grond met donkergroene deur (RGB BAR) en twee etalages met affiches (Silent Disco) | 5,95 m | Mapillary 1843780199132194 (schuin ±54°, 14 m); assen/hoogtes geschat |
| `gk33-voor` | 0014100010930332 (33, 33a/b, 35…; rijksmonument 18458, 1500) | crème gepleisterd herenhuis, drie assen, deur links met gouden waaier, hoog souterrain met hek, mansardedak | 6,80 m | Commons 'Groningen Gelkingestraat 33.JPG' (frontaal) |
| `gk41-voor` | 0014100010925008 (41, 43-4; 1600) | crème stucgevel met tandlijst, drie assen, marineblauwe pui, bord HAASTJE REPJE | 5,95 m | Commons 'Gelkingestraat 41.jpg' (frontaal) |
| `gk48-voor` | 0014100010927708 (48, 48a-c, 50; monument 1344) | olijfgroen herenhuis, crème kroonlijst, portaal links, twee lagen hoge ramen, souterrain, pannendak met dakramen | 9,65 m | Commons 'Gelkingestraat 48.jpg' (frontaal) |
| `gk52-voor` | 0014100010916222 (52, 52a-g; monument 1545) | witte stucgevel met brede kroonlijst, drie lagen, begane grond met boogramen | 7,59 m | Mapillary 304964594443136, 971014007050430 (schuin ±55°, 16 m); alles geschat |
| `gk54-voor` | 0014100010919523 (54; 1900) | donkerrode baksteen met zandstenen banden en getoogde ramen, witte balustrade-balkons, mansardedak met dakkapel, donkere pui | 4,71 m | Commons 'Gelkingestraat 54 (Groningen) (91).jpg' (frontaal) |

**Identificatie:** de Mapillary-poses liggen meters naast de foto. Gecontroleerd met een overlay van de BAG-footprints op de beelden (hulpscript in de scratchpad) en met de adreslabels op Commons-foto's (41 Haastje Repje, 48 met huisnummer, 33 met huisnummer, 54 Hotel-balkons). Twijfel: nr. 52/54 (BAG-volgorde noord→zuid 48, [4,7 m niet in de plak = nr. 50], 52 = 7,6 m, tussenstrook 1 m, 54 = 4,7 m). 54 is gekozen als de bakstenen gevel met balkons uit Commons '54 (91)' (twee assen op 4,7 m lijkt krap maar past op de breedte van de BAG-gevel).
Opschriften (echte namen): **HAASTJE REPJE** (zo op de foto 2014; huisstijl: marineblauw bord, crème letters), **RGB BAR** (groene neonletters op de deur; foto 2020).

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (thumbs 1920 px via thumb.wikimedia.org, 6 s pauze; breedte 1600 gaf een fout bij het ophalen): File:Groningen Gelkingestraat 33.JPG (2010-10, CC BY-SA 3.0 nl), File:Gelkingestraat 41.jpg en File:Gelkingestraat 48.jpg en File:Gelkingestraat 50.jpg (alle 2014-03-02, CC BY-SA 3.0 nl), File:Gelkingestraat 54 (Groningen) (91).jpg (2016-09-07, CC BY-SA 2.0). Commons-foto's van een andere stad: geen (alle gecontroleerd op de straatnaam en coördinaten in Groningen).
Mapillary (CC BY-SA 4.0, 2020-06/07): 1843780199132194, 971014007050430, 917110532190474, 304964594443136, 391913765280583. Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wb <neutraal vak>]`)
Geen schaduwmuren in deze plak (`--schaduw`/`--wit` niet nodig). Foto's: bewolkt = fotogemiddelde, geschat (niet fotometrisch).
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 40 baksteen | Mapillary 1843780199132194 (westgevel in lage avondzon) | 314,150,80,115 (muur naast het raam) | `--zon` | geen | **#795951** (lage warme zon: noteer als geschat) |
| 33 pleister | Commons 33 (1280×1707, bewolkt) | 510,450,66,250 | bewolkt | geen (geen wit vlak) | **#cfcabe** (geschat) |
| 41 pleister | Commons 41 (1920×2560, bewolkt) | 920,960,130,360 | bewolkt | geen (geen neutraal vak; de foto is koel: meting blauwgrijs, h 237°) | **#abb0b4** (geschat) |
| 48 pleister | Commons 48 (1920×2400, bewolkt) | 830,864,110,400 (tussen de ramen) | bewolkt | geen (kroonlijst is crème, niet neutraal: #aaa199) | **#82816a** (geschat) |
| 52 pleister | Mapillary 304964594443136 (bewolkt) | 7,314,54,150 | bewolkt + wb | 690,1300,260,60 (asfalt, factoren 1,01/1,00/0,99) | **#cdd0ce** (geschat) |
| 54 baksteen | Commons 54 (1920×2880, zon) | 370,915,120,240 en 1405,680,85,470 | `--zon` | geen | **#554c4a** (gemiddelde van #504645 en #5b5250) |
Geschat (niet gemeten): kozijnkleuren (groen 33 #2f4a3f, donker 48 #1f2c2c, marine 41 #1b2236, roodbruin 54 #7a2f26), daken (33 #b5552f, 48 #b45a32, overige leien #4a4b50 of #2f2f33), natuursteen, ijzerwerk, affichekleuren van 40.

## Gezien vs geschat
**Gezien:** 33, 41, 48 en 54 frontaal (assen, raamhoogtes, portaal/pui, kroonlijst); 40 en 52 alleen schuin.
**Geschat:** alle daken, 40 (assen en balkon), 52 (aantal assen, bogen, hoogtes), de diepte van balkons/trappen, souterrainhekken.

## Standpunten

```standpunten
1 mapillary:1843780199132194
2 mapillary:971014007050430
3 mapillary:304964594443136
```

## Straatdek
Ongewijzigd.
