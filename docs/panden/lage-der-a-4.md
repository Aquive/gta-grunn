# Lage der A, plak 4: nr. 15, 14, 11, 10, 9, 8

Script `scripts/bake/lage-der-a-4.mjs` (hulpjes `scripts/bake/ldaKit.mjs`, `huisKit.mjs`) → `public/models/lage-der-a-4.glb`: zes gevelknopen (`lda15-voor`, `lda14-voor`, `lda11-voor`, `lda10-voor`, `lda9-voor`, `lda8-voor`).
Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`). Westwand van de Lage der A (nummers lopen naar het noorden op; gevels kijken naar het oosten/noordoosten het water in; links = zuid). Camera bij de beoordeling op de overkant (Hoge der A).

```standpunten
1 foto:panden/lage-der-a-3/ref/18541_Lage_der_A_14_Groningen_NL.jpg campos=-503.0,5.5,160.0 look=-515.5,6.0,171.5 fov=50
2 foto:panden/lage-der-a-3/ref/485817_Lage_der_A_9-10b_Groningen_NL.jpg campos=-476.0,5.5,225.0 look=-493.5,6.0,222.0 fov=50
3 foto:panden/lage-der-a-3/ref/18540_Lage_der_A_8_Groningen_NL.jpg campos=-476.0,5.5,238.0 look=-491.8,6.0,235.0 fov=50
```

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `lda15-voor` | 0014100010956320 (15; 1650) | crème pleisterwerk, drie assen, deur met portaal links, schilddak | 7,03 m | Commons 18541 (frontaal) |
| `lda14-voor` | 0014100010934961 (14; 1915; monument) | linkerhelft van hetzelfde dubbelpand, drie assen, donkere kroonlijst | 6,04 m | Commons 18541 (frontaal) |
| `lda11-voor` | 0014100010915679 (11; 1913) | rode baksteen, wit omlijste ramen, boogdeuren/-ramen, wit gekanteeld bandje | 7,54 m | linker ±4,5 m op Commons 485817; rest geschat |
| `lda10-voor` | 0014100010908672 (10; 1933) | functionalistisch blok (rechterhelft), crème stalen kozijnen, balkonbanden, loggia | 8,73 m | Commons 485817 (frontaal) |
| `lda9-voor` | 0014100010942152 (9; 1933; monument) | functionalistisch blok (linkerhelft), trappetje en twee deuren in het midden | 8,53 m | Commons 485817 (frontaal) |
| `lda8-voor` | 0014100010936784 (8; 1850) | rode trapgevel met witte kozijnen, drie assen, deur links | 5,66 m | Commons 18540 (frontaal) |

## Bronnen (alleen kijkmateriaal, niet in git; Commons iiurlwidth=1600, 6 s pauze; Lage der A, Groningen: categorie en RCE-bestanden gecontroleerd; Rijksmonumenten-reeks 2010-09-26, CC BY-SA 3.0 nl)
File:18541 Lage der A 14 Groningen NL.jpg, File:485817 Lage der A 9-10b Groningen NL.jpg, File:18540 Lage der A 8 Groningen NL.jpg, File:485842 Lage der A 12-13 Groningen NL.jpg (buurpand 12/13; keek ook naar 11), RCE-foto's 1969–1980 (CC BY-SA 4.0, alleen vorm/oriëntatie). Geen Mapillary. Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak>`; alle foto's bewolkt → fotogemiddelde = GESCHAT, geen wit anker, geen `--schaduw`)
| Pand | Foto | Vak | Modus | hex in script |
|---|---|---|---|---|
| 14 crème / omlijsting / dak / kroonlijst | 18541 | 466,690,36,180 / 1112,660,12,190 / 1100,200,200,60 / 500,345,430,30 | bewolkt | **#98947a** / **#77735f** / **#4a4846** / #0c0e10 (script: #1d2024) |
| 15 crème / dak | 18541 | 1425,690,35,150 / 700,200,150,90 (5 % overbelicht) | bewolkt | **#938c72** / #52514c |
| 11 baksteen / wit kozijn | 485817 | 1620,560,260,32 / 1650,410,15,130 | bewolkt | **#8d6348** / **#b3b49f** |
| 9+10 baksteen | 485817 | 620,590,600,45 | bewolkt | **#80513a** |
| 9+10 crème kozijn | 485817 | 610,435,200,8 | bewolkt (11 % overbelicht) | #f0d4a4 → **#e2d2a8** (geschat) |
| 8 baksteen / wit kozijn | 18540 | 858,650,60,180 / 732,635,12,200 | bewolkt | **#774f35** / **#a69f8c** |
Geschat (niet gemeten): plint van 9/10 (#3b2a25), daken van 11/9/10/8 (8: dakpan van nr. 24), deuren, ijzerwerk, kleur van de rode band en bogen bij 11, de stalen kozijnen van het blok (overbelicht).

## Gezien vs geschat
**Gezien:** 14, 15, 9, 10, 8 frontaal (assen, hoogtes, banden, loggia, trapgevel); 11 de linker ±4,5 m.
**Geschat:** 11 rechterdeel, alle daken, plint en trappetje van het blok, schoorstenen (hoogte).
**Nummering 14/15:** de BAG koppelt de rechter (noordelijke, bredere 7,03 m) helft aan nr. 15 en de linker (6,04 m) aan nr. 14; op de foto lijkt bij de deur '14' te staan. De breedtes kloppen alleen met de BAG-koppeling. Open punt.

## Rondes en kosten
Ronde 1: 3 standpunten (referentielicht, overkant); ligging, breedtes en hoogtes kloppen, geen verbeterronde nodig. De daken van 14/15 zijn lage leunvlakken (geen echte schilddaken met zijvlakken zoals op de foto), de kleur van de crème gevel oogt in het spel iets olijfgroener dan de foto (gemeten hex, niet bijgesteld).
Kosten: 4,6k driehoeken, 95 kB, +0 draw calls; glb-coplanar 1,1 m².
