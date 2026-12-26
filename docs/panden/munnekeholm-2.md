# Munnekeholm, plak 2: nr. 10, 8, 6, 4, 2 (oostwand) en nr. 1 (hoofdpostkantoor, oostgevel)

Script `scripts/bake/munnekeholm-2.mjs` (hulpjes `huisKit.mjs`) → `public/models/munnekeholm-2.glb`: zes gevelknopen
(`mh10-voor`, `mh8-voor`, `mh6-voor`, `mh4-voor`, `mh2-voor`, `mh1-oost`). Geen van de zes BAG-id's was eerder gebakken
(gecontroleerd in `placements.json`, `scripts/bake/*.mjs`). Munnekeholm loopt noord (Akerkhof, z ≈ 375) → zuid (z ≈ 465);
oostwand = even nummers (gevels kijken naar het westen, links = noord), westwand = het hoofdpostkantoor (nr. 1, kijkt naar het oosten).

```standpunten
1 foto:panden/munnekeholm-2/ref/Munnekeholm_10_1239-43.jpg campos=-309,1.7,437 look=-296,5.5,439 fov=55
2 foto:panden/munnekeholm-2/ref/Groningen_-_Munnekeholm_8-43.jpg campos=-312,1.7,431 look=-298,3.5,431 fov=40
3 foto:panden/munnekeholm-2/ref/mapillary/221400936040947.jpg campos=-313.5,1.7,420 look=-328,6,400 fov=60
```

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron / gezien vs geschat |
|---|---|---|---|---|
| `mh10-voor` | 0014100010934718 (Munnekeholm 10, rijksmonument 485895, Groninger Bank) | natuursteen, drie hoge vensterassen met reliëfpanelen, rechts toren-pijler met ingang (USVA), leien schilddak | 10,28 m | Commons 'Munnekeholm 10 1239.jpg' (2016-08-27, CC BY-SA 4.0) en 'Groningen - Munnekeholm 10.jpg' (2014, CC BY-SA 3.0): gezien; hoogtes uit perspectief geschat (eave 9,8) |
| `mh8-voor` | 0014100010909275 (Munnekeholm 8, gem. monument, 1840) | baksteen met strekken, vier hoge assen, twee deuren, crème kroonlijst, donker pannendak | 7,15 m | Commons 'Groningen - Munnekeholm 8.jpg' (frontaal, 2014?): gezien |
| `mh6-voor` | 0014100010937388 (Munnekeholm 6) | zwart/donkergrijs geschilderde baksteen, art-deco-pijlers, drie lagen, winkelpui met luifels | 8,88 m | Mapillary 459487271816725 (2018-09-04): gezien, indeling geschat |
| `mh4-voor` | 0014100010923299 (Munnekeholm 4, rijksmonument 485886, pleister 1880) | taupe pleistervleugel, omlijste vensters, deur zuidzijde, hoge bovenvensters | 20,40 m | Commons 'Groningen Munnekeholm 4.JPG' en Mapillary 2018 (schuin): asverdeling geschat; mural niet nagebouwd |
| `mh2-voor` | 0014100010944532 (Munnekeholm 2, gem. monument, eclecticisme 1880) | noordelijk hoge hoekblok met groot paneel in de flank, daarnaast dezelfde taupe vleugel | 21,77 m | Commons 'Munnekeholm 4' (de hoek, schuin) + Mapillary 212136597140972: breedteverdeling hoekblok/vleugel geschat |
| `mh1-oost` | 0014100010919290 (Munnekeholm 1, hoofdpostkantoor 1909, rijksmonument 485880) | rode baksteen met steenbanden, twee lagen hoge boogramen, pilasters, kroonlijst, leien dak, twee getrapte topgevels | 52,56 m | RCE 20390149 (2006, overcast), Mapillary 221400936040947 / 212136597140972 (2018): vorm gezien; 10 vaste traveeën en gevelposities geschat. De bakstenen noord-aanbouw uit 2006 (zichtbaar op RCE-foto) is inmiddels vervangen en is niet apart gemodelleerd |

Niet gebakken: noord-, zuid- en westgevel van nr. 1, de bakstenen kopgevel van nr. 2 (aan de zijstraat), de zuidwand van nr. 10 langs het steegje.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze): File:Munnekeholm 10 1239.jpg (2016, CC BY-SA 4.0), File:Groningen - Munnekeholm 10.jpg (2014, CC BY-SA 3.0),
File:Groningen - Munnekeholm 8.jpg, File:Groningen Munnekeholm 4.JPG, File:Overzicht van de gevel aan de Munnekeholm - Groningen - 20390149 - RCE.jpg (2006, CC BY-SA 4.0),
File:Munnekeholm - hoofdpostkantoor Groningen.jpg, File:Overzicht voorgevels - Groningen - 20365432 - RCE.jpg (B/W-overzicht 8/10).
Mapillary (CC BY-SA 4.0): 459487271816725, 221400936040947, 212136597140972, 258638009371336, 193228609194096, 1139734096523046 e.a. (2018-09-04 / 2020-06-09). Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--schaduw --wit ..|--bewolkt] [--wb ..]`)
| Pand / deel | Foto | Meetvak | Modus | wb/wit-vak | **hex in script** |
|---|---|---|---|---|---|
| 10 natuursteen | Commons 10 1239 (1920×2567) | 545,1160,60,810 | `--zon` | geen (zwarte kozijnen, geen wit) | **#827875** |
| 8 baksteen | Commons Munnekeholm 8 (1920×2697) | 575,1180,92,354 | `--zon` | geen (met `--wb` op crème lijst 354,909,944,35 → #6a5e5c, niet gebruikt: lijst is crème, geen wit) | **#685e5d** |
| 8 kroonlijst / kozijn | idem | 354,909,944,35 / 300,1130,20,200 | `--zon` | geen | **#c1c5c3** / **#2d3238** |
| 6 pleister (zwart geschilderd) | Mapillary 459487271816725 (2048×1536) | 1100,435,30,25 en 1190,432,60,30 | `--zon` | geen (witte kozijnen in de zon; met `--wb` 998,308,4,100 → #7e7d7d/#898989: marginaal verschil) | **#7f8489** (gemiddelde van #7a7e81 en #848a90) |
| 1 baksteen | Mapillary 221400936040947 (2048×1536; muur in schaduw) | 1280,480,420,300 | `--schaduw --wit` | 1402,20,22,250 (kozijn in dezelfde schaduw, anker #777676 niet overbelicht, **maar het kozijn is crème natuursteen, geen wit**) | **#7f746f: GESCHAT** (RCE-foto 2006, bewolkt en filmkleur, gaf #635642; een zonbeschenen stuk muur ontbreekt: vak 1780,300,200,400 `--zon` was ook schaduw, #2d282a) |
| 4 / 2 taupe pleister | Commons Munnekeholm 4 (1920×1440, bewolkt) | 880,700,110,120 | `--bewolkt` | geen | **#726860** (geschat; Mapillary 459487271816725 `--zon` vak 100,300,300,100 gaf #4b4847, andere hoek/belichting: niet gebruikt) |
| 4 / 2 baksteen (hoekblok) / crème lijst | idem | 1075,830,60,280 / 1148,480,14,150 | `--bewolkt` | geen | **#7a6b63** / **#9e9385** (geschat) |
Geschat (niet gemeten): kozijnkleuren zwart/groen, plinten, leien daken, pilasters 1 (donkerder baksteen #6a4a3e), steenbanden 1 (#9a9382), reliëfpanelen en kelderroosters.

## Gezien vs geschat
**Gezien:** 10 en 8 frontaal/schuin (assen, bijna alle maten), 6 en 4 schuin (indeling globaal), 1 de bouwstijl en bandenindeling.
**Geschat:** alle daken (hoogtes uit BAG), 6 en 2 (assen), de hoekblok/vleugelgrens van 2 (8,4 m), het aantal traveeën van nr. 1 (10 × 5,26 m), topgevelposities, alle kozijnkleuren.

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 10, 8, 6 vanaf de overkant: `?campos=-309,1.7,437&look=-296,5.5,439&fov=55`
- 8 frontaal: `?campos=-312,1.7,431&look=-298,3.5,431&fov=40`
- 1 (hoofdpostkantoor, oostgevel), 2 en 4 vanuit de straat: `?campos=-313.5,1.7,420&look=-328,6,400&fov=60` en `?campos=-318,1.7,372&look=-312,5,395&fov=55` (2 en 4 vanaf het noorden)

## Straatdek
Ongewijzigd (Munnekeholm staat al in `STREET_PROFILES`, plak 1).

## Rondes en kosten
Ronde 1: 3 standpunten; twee waren onbruikbaar door mijn standpunt (camera binnen de BAG-schil van nr. 4 en vlak bij nr. 12) en door 3:4-foto's die `verify-pand` naar 4:3 rekt. Ronde 2: standpunten verplaatst en de foto's van 10 en 8 met grijze banden op 4:3 gebracht (`-43.jpg`). Vorm van 10, 8, 6 en nr. 1 klopt in hoofdlijnen (volgorde, breedtes, assen, hoogtes); geen verdere verbeterronde.
Bekende afwijking: de baksteen van nr. 1 (#7f746f, geschat) rendert in het referentielicht lichter en grijzer dan de donkerrode baksteen op de foto; de muur ligt in de foto in de schaduw en er was geen wit kozijn in dezelfde schaduw (de kozijnen zijn crème natuursteen). Herrekenen kan met een zonbeschenen foto van deze muur.
Kosten: ~9,2k driehoeken, 137 kB, +0 draw calls; glb-coplanar 4,4 m².
