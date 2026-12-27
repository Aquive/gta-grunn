# Gelkingestraat, plak 5: oostwand 56, 58 (twee delen), Carolieweg 16-1; westwand 43, 49a, Carolieweg 16

Script `scripts/bake/gelkingestraat-5.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/gelkingestraat-5.glb`: zeven gevelknopen
(`gk56-voor`, `gk43-voor`, `gk49a-voor`, `gkC16-voor`, `gk58a-voor`, `gk58b-voor`, `gkC161-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Het zuidelijk eind van de Gelkingestraat naar de Carolieweg (z≈310–350). Oostwand = even nummers (gevels kijken naar het westen), westwand = oneven (naar het oosten).
Oostwand noord→zuid: 54 (plak 4) · **56** · **58a** · **58b** · **Carolieweg 16-1**. Westwand noord→zuid: 41 (plak 4) · **43** · **49a** · **Carolieweg 16**.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `gk56-voor` | 0014100010951595 (56, 56a-g; 1910) | okergele baksteen met zandstenen banden, drie lagen witte schuiframen, begane grond met zwarte plint en witte roedenramen, bord SpareRibs HOUSE | 6,14 m | Mapillary 3001669480114339 (schuin ±52°, 16 m); geschat |
| `gk58a-voor` | 0014100010948961 (58; 1903; horeca), eerste deel | rode baksteen met zandstenen banden, witte houten erker over twee lagen, kastanjebruine pui (restaurant Proevens) | 4,59 m | Mapillary 3001669480114339, 4316950981671531 (schuin, 12 m); geschat |
| `gk58b-voor` | idem, tweede deel | crème gepleisterd pand met sierlijsten en getoogde ramen op een grijze rustica-plint, groen opschrift igi groen | 7,99 m | Mapillary 4316950981671531, 950011488872519, 866232817259865 |
| `gk43-voor` | 0014100010946344 (43, 43-1, 43-3; 1995) | rode baksteen, vier lagen witte ramen, begane grond met muntgroene kozijnen, uithangbord Haastje Repje | 10,34 m (6,2 + 4,0, één lijn) | Commons 'Gelkingestraat 41.jpg' (linkerbuur, frontaal) en Mapillary 3001669480114339 |
| `gk49a-voor` | 0014100010937327 (49a/b) | graniet begane grond met luchtroosters en ingang, daarboven groenblauwe glazen vliesgevel | 9,96 m | Mapillary 4316950981671531, 3001669480114339 (schuin) |
| `gkC16-voor` | 0014100010944508 (Carolieweg 14a, 16; 1932) | witgepleisterd pand, twee lagen ramen, etalage en donkergroene deur | 15,97 m | **GESCHAT**: alleen aan de rand van Mapillary 950011488872519 / 219922326261479 |
| `gkC161-voor` | 0014100010917973 (Carolieweg 16-1, 18; Gelkingestraat 64a; monument) | rode baksteen met okergele kozijnen, zes boogetalages met rode penanten (Apriori), twee lagen ramen | 17,21 m | Mapillary 866232817259865, 950011488872519 (schuin ±45°, 11 m) |

**Identificatie:** poses liggen meters naast de foto; BAG-volgorde en maten (breedtes 4,6/6,1/8,0/10,0/16,0/17,2 m) vergeleken met de straatwanden op de beelden. 58 heeft twee gevelknopen (4,6 m rode baksteen met erker + 8,0 m crème, beide in BAG 0014100010948961, hoogte 10,54 m); de rode erkergevel steekt in het model iets boven de BAG-hoogte uit. 49a en Carolieweg 16 onderling verwisselbaar op de beelden (twijfel): 49a = glazen vliesgevel op graniet (volgens het beeld ten zuiden van 43), Carolieweg 16 = witte stucgevel.
Opschriften (echte namen, foto 2020): **SpareRibs HOUSE** (wit bord, donkerblauw), **Proevens** (wit/blauw bordje), **igi groen** (groene letters), Haastje Repje (uithangbord; schijf crème), geen Apriori-opschrift (verticaal in de ruiten).

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (thumb 1920 px, 6 s pauze): File:Gelkingestraat 41.jpg (2014-03-02, CC BY-SA 3.0 nl; alleen de linkerbuur nr. 43). Mapillary (CC BY-SA 4.0, 2020-06): 3001669480114339, 1160106551095894, 4316950981671531, 219922326261479, 866232817259865, 950011488872519. Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wb <neutraal vak>]`)
Geen schaduwmuren (`--schaduw`/`--wit` niet nodig). Bewolkt = fotogemiddelde, geschat.
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 56 baksteen | Mapillary 3001669480114339 (bewolkt) | 416,55,48,273 | bewolkt + wb | 1100,1200,200,80 (asfalt, factoren 1,05/0,99/0,98) | **#c3a182** (geschat; zonder wb #bfa284) |
| 58a baksteen | idem | 555,320,45,140 (schone steen tussen ramen) | bewolkt + wb | idem | **#835648** (zonder wb #805749; het eerste vak 519,171,113,89 bevatte zandsteen: #8d7d70, verworpen) |
| 58b pleister | Mapillary 4316950981671531 (bewolkt, stormachtig licht) | 202,150,89,180 | bewolkt | geen | **#b9ad8f** (geschat) |
| 43 baksteen | Commons 41 (linkerbuur, 1920×2560, bewolkt) | 195,70,100,130 | bewolkt + wb | **105,60,16,190** (wit raamkozijn van het pand zelf, zelfde licht; factoren 1,14/0,98/0,87, tint 30° i.p.v. 24°: het rood blijft rood) | **#a36e65** (zonder wb #9a706c) |
| C16-1 baksteen | Mapillary 866232817259865 (bewolkt, wazig) | 1625,410,82,82 | bewolkt | geen (asfalt gaf factoren 0,93/1,00/1,23: geen neutraal vak) | **#c58b73** (geschat) |
| C16 pleister | Mapillary 950011488872519 (bewolkt) | 1695,400,50,60 | bewolkt | geen (asfalt niet neutraal) | **#bab5a5** (geschat) |
| 49a graniet | Mapillary 4316950981671531 (stormachtig) | 1580,960,300,70 | bewolkt | geen | **#72716e** (geschat) |
Geschat (niet gemeten): alle kozijnen (wit/geel/maroon/muntgroen), glas van de vliesgevel (#5f8189), daken, zandsteenbanden, ijzerwerk, bordkleuren (SpareRibs #2b3d73, igi groen #3fae49).

## Gezien vs geschat
**Gezien:** 56, 58a/b, 43 en Carolieweg 16-1 schuin op de gevelwand (assen, lagen, pui-indeling); 49a (vliesgevel en granietvoet).
**Geschat:** alle daken, Carolieweg 16 (alles), aantal assen/vakken, de erker van 58a (diepte en hoogtes), erker- en kapelhoogtes boven de BAG-hoogte.

## Standpunten

```standpunten
1 mapillary:3001669480114339
2 mapillary:4316950981671531
3 mapillary:950011488872519
```

## Straatdek
Ongewijzigd.
