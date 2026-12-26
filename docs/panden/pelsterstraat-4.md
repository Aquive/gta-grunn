# Pelsterstraat, plak 4: nr. 31, 37 (westwand) en 26, 28, 30 (oostwand)

Script `scripts/bake/pelsterstraat-4.mjs` (hulpjes `huisKit.mjs`) → `public/models/pelsterstraat-4.glb`: vijf gevelknopen
(`ps37-voor`, `ps31-voor`, `ps26-voor`, `ps28-voor`, `ps30-voor`). Geen van de vijf BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Westwand (oneven; gevels kijken naar het oosten; links = zuid): 37 (voormalige Rijks-HBS, zuidelijkst, 48,5 m) en daarnaast, noordelijker, 31 (nieuwbouw 2023). Oostwand (even; gevels kijken naar het westen; links = noord): 26 → 28 → 30 (28-32 = één gemeentelijk monument, functionalisme).

Mapillary: geen beeld (0). Commons: 10 treffers uit de plakkenlijst gecontroleerd; **bruikbaar zijn er twee** (Pelsterstraat 37, Pelsterstraat 28-30b). De rest: RCE-opnamen 1969/1980 in zwart-wit van het zuidelijke deel bij de Kleine Pelsterstraat (andere panden), gevelborden/winkelfoto's met het middelpunt als positie, 'Der Aa-kerk', 'Pelsterstraat 12' (plak mh2-pel2). Voor nr 31 is er géén foto (de Commons-foto's dateren van vóór de nieuwbouw van 2023).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | BAG-h | Bron |
|---|---|---|---|---|---|
| `ps37-voor` | 0014100010948911 (37; rijksmonument 18652; 1862) | dertien traveeën, twee lagen rode baksteen op donkere plint, hoge ramen met cream omlijsting (8 ruiten beneden, 6 boven), middenrisaliet (3 traveeën) met omlijste ingang, kroonlijst, leien schilddak | 48,53 m | 14,41 m | Commons 'Groningen Pelsterstraat 37.JPG' (schuin langs de gevel) + RCE-omschrijving 18652; assen geschat uit 13 traveeën |
| `ps31-voor` | 0014100040020572 (31, 31-1…31-29, 31a-d; 2023) | nieuwbouwblok van vier lagen, winkelpui, regelmatig raamraster | 25,22 m | 13,58 m | **geen foto**: geheel geschat |
| `ps26-voor` | 0014100010927655 (26, 26a; 1915) | gepleisterd, crème, drie lagen, donkerblauwe deur rechts | 8,28 m | 9,28 m | alleen de rechterrand gezien (links op 'Pelsterstraat 28-30b.jpg'); rest geschat |
| `ps28-voor` | 0014100010955941 (28; gem. monument; 1930) | drie lagen rode baksteen, brede bandvensters in witte kozijnen met blauwgrijs draairaam, grijze glaspui, matglazen balkonhek | 5,24 m | 9,31 m | Commons 'Pelsterstraat 28-30b.jpg' (frontaal, ± 93 px/m) |
| `ps30-voor` | 0014100010927654 (30, 30a-b; gem. monument; 1936) | hoger blok van vier lagen: doorgang met hekken, breed erkerraam, terugliggende bovenlaag met glazen terrashek | 7,03 m | 12,54 m | linker ±2 m gezien (zelfde foto), rest geschat |

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [...]`)
| Pand | Foto (1920 px breed, geen ICC-fout: ProPhoto → sRGB door het script) | Meetvak | Modus | wit/wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 28/30 baksteen | Commons 'Pelsterstraat 28-30b.jpg' (2017-03-11 15:49, 1920×2400) | 350,1550,550,55 (tussen raam en glaspui) | `--schaduw --wit` (diffuus/schaduwlicht, geen harde schaduwen) | **285,1125,17,310** (witte kozijnstijl, #e1e2e4, niet overbelicht) | **#9f644d** (bewolkt-gemiddelde was #aa6147) |
| 26 stuc | idem | 100,1450,55,200 (smalle strook rechts van nr 26) | `--schaduw --wit` idem | idem | **#d6bd95** (nr 26: slechts een strookje, geschat) |
| 26 deur | idem | 0,1700,60,350 | `--schaduw --wit` idem | idem | **#1f273c** |
| 37 baksteen | Commons 'Groningen Pelsterstraat 37.JPG' (2010, 1920×1440, regen) | 585,660,70,340 (muur tussen twee ramen) | `--bewolkt` (gemiddelde; **geschat**: natte steen) | geen | **#685248** |
| 37 omlijsting / plint | idem | 533,680,26,270 / 300,1250,600,120 | `--bewolkt` | geen | **#828176** / **#494b4d** |
| 31 | — | geen foto | — | — | **#8b7e72** (geschat) |

Let op: de schaduw/wit-regel (fix-schaduwijk, 26-12) is gebruikt; de oostwand (gevels op het west-zuidwesten) kan in de middag zon krijgen: op de foto is het licht diffuus (zonder harde schaduwen), het witte kozijn hoort bij dezelfde gevel. Bij herijking: foto/vak/wit-vak staan hierboven.

## Gezien vs geschat
**Gezien:** 28 (alles frontaal), 30 (linker twee meter), 26 (rechterrand: kleur, deur), 37 (raamverdeling, plint, omlijsting en risaliet schuin; dertien traveeën volgens RCE).
**Geschat:** asverdeling 37 (13 gelijke traveeën), ingangsomlijsting 37, geheel 31, rest van 26 en 30, alle daken (hoogtes en kleur uit BAG), de breedte van de bovenste laag van 30 en de plek van het balkonhek.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze): File:Groningen Pelsterstraat 37.JPG (2010-10-15, CC BY-SA 3.0 nl), File:Pelsterstraat 28-30b.jpg (2017-03-11, CC BY-SA 4.0). Gecontroleerd en niet gebruikt: File:Groningen, Vismarkt 46 RM-18723-WLM.jpg, File:Groningen, Der Aa-kerk (2) RM-18423-WLM.jpg, File:Pelsterstraat 44.jpg (Oppenheimbank, ander deel van de straat), RCE 20092323/20092324/20093643 (zwart-wit, andere panden), File:Cleopatra ASG augustus 2002.jpg (te klein).
RCE-omschrijving 18652 (nr 37); gemeentelijk monument 103046 (28/30/32, functionalisme).

## Standpunten
```standpunten
1 foto:panden/pelsterstraat-34-ref/p28-30b.jpg campos=15.0,2.2,349.0 look=27.0,5.5,359.0 fov=58
2 foto:panden/pelsterstraat-34-ref/p37.jpg campos=31.0,2.4,378.0 look=22.0,6.0,360.0 fov=58
```
