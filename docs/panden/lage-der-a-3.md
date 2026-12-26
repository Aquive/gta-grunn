# Lage der A, plak 3: nr. 24, 23, 22, 19/20, 18, 17, 16

Script `scripts/bake/lage-der-a-3.mjs` (hulpjes `scripts/bake/ldaKit.mjs`, `huisKit.mjs`) → `public/models/lage-der-a-3.glb`: zeven gevelknopen (`lda24-voor`, `lda23-voor`, `lda22-voor`, `lda19-voor`, `lda18-voor`, `lda17-voor`, `lda16-voor`).

```standpunten
1 foto:panden/lage-der-a-3/ref/18543_Lage_der_A_24_Groningen_NL.jpg campos=-545.0,5.5,120.0 look=-554.2,6.0,130.4 fov=50
2 foto:panden/lage-der-a-3/ref/18539_Lage_der_A_17_Groningen_NL.jpg campos=-515.1,5.5,150.8 look=-525.1,6.0,159.0 fov=50
3 foto:panden/lage-der-a-3/ref/18542_Lage_der_A_18_Groningen_NL.jpg campos=-518.5,5.5,146.6 look=-528.4,6.0,155.0 fov=50
```

Geen van de zeven BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`). Westwand van de Lage der A (huisnummers lopen naar het noorden op; gevels kijken naar het noordoosten het water in; links = zuid). Camera bij de beoordeling op de overkant (Hoge der A).
Opmerking: 'BAG h' is de mediane dakhoogte (bij puntgevels ruim onder de nok); de gevelhoogtes komen uit de foto.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `lda24-voor` | 0014100010942045 (24; 1850) | witte puntgevel, twee schuiframen + deur, hoog raam in de punt | 5,32 m | Commons 18543 (frontaal) |
| `lda23-voor` | 0014100010918029 (23; 1910) | rode baksteen, twee lagen hoge ramen, steenbanden, rondboogdeur, kroonlijst | 5,33 m | alleen de rechterstrook (±1,5 m) op Commons 18543; rest GESCHAT |
| `lda22-voor` | 0014100010934960 (22; 1910) | rode baksteen met graniet, hoog boogvenster, mansardedak | 5,19 m | strook op Commons 485811 / 2018; GESCHAT |
| `lda19-voor` | 0014100010906985 (19/20; BAG 1800 maar na-oorlogs pand) | rode baksteen, grijze begane grond, witte balkonplaten | 9,92 m | strook links op Commons 18542; verder GESCHAT |
| `lda18-voor` | 0014100010920864 (18; 1850) | witte puntgevel, drie assen beneden, hoog raam met roeden | 5,11 m | Commons 18542 (frontaal) |
| `lda17-voor` | 0014100010913823 (17; 1850) | rode baksteen, witte lijsten en portaal, marineblauwe kozijnen, dakkapel | 5,04 m | Commons 18539 (frontaal) |
| `lda16-voor` | 0014100010951075 (16; 1915) | rode baksteen, grijze begane grond, trapsgewijze afsluiting | 6,45 m | rechterstrook op Commons 18539; GESCHAT |

## Bronnen (alleen kijkmateriaal, niet in git; Commons iiurlwidth=1600, 6 s pauze; coördinaten/categorie gecontroleerd: Lage der A, Groningen, Rijksmonumenten-reeks 2010-09-26, CC BY-SA 3.0 nl)
File:18543 Lage der A 24 Groningen NL.jpg, File:18542 Lage der A 18 Groningen NL.jpg, File:18539 Lage der A 17 Groningen NL.jpg, File:485811 Lage der A 21 Groningen NL.jpg (buurpand), File:Groningen - Lage der A 21.jpg (2018-05-05, CC BY-SA 4.0, buurpand), RCE-foto's 1969–1980 (CC BY-SA 4.0, alleen vorm/oriëntatie, nooit kleur).
Geen Mapillary. Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak>`; alle foto's bewolkt → fotogemiddelde = GESCHAT, geen wit anker, `--schaduw` niet gebruikt)
| Pand | Foto | Vak | Modus | hex in script |
|---|---|---|---|---|
| 24 wit | 18543 | 490,1220,140,360 | bewolkt, geen wb | **#c6c1ac** |
| 24 dakpan (ook 18 en 17-dakkapel niet) | 18543 | 340,860,100,200 | bewolkt | **#543b29** |
| 23 baksteen | 18543 | 200,560,75,260 | bewolkt | **#673922** (ook voor 22, geschat) |
| 22 | Lage der A 21 (2018) | 1488,1440,50,300 | `--zon` (ProPhoto→sRGB) | #70615a: niet gebruikt (graniet/boomschaduw in het vak); nr. 23 aangehouden |
| 19/20 baksteen / grijs | 18542 | 1482,122,226,854 / 1465,1450,150,300 | bewolkt | **#5c3525** / **#5c6464** |
| 18 wit | 18542 | 975,380,230,230 | bewolkt | **#b0b2ad** (onderste strook onder de boom #b7b9b4) |
| 17 baksteen / kroonlijst / kozijn / dak | 18539 | 960,1000,80,340 / 450,805,700,45 / 445,1635,180,170 / 855,330,250,250 | bewolkt | **#6b4837** / **#979588** (schaduw) / **#080e2c** / **#818589** |
| 16 baksteen / grijs | 18539 | 20,380,300,150 / 12,1390,350,120 | bewolkt | **#643227** / **#747672** |
Geschat (niet gemeten): kozijnzwart (#1c2422), zinken/leien daken van 23/22, witte omlijstingen, ijzerwerk, dakpannen van 18 (die van 24 aangehouden: geen schone meting), alle daken en dakkapellen.

## Gezien vs geschat
**Gezien:** 24, 18, 17 frontaal (assen, raamhoogtes, deur, punt/kroonlijst, dakkapel); 23, 19/20, 16 alleen een smalle strook op een buurfoto.
**Geschat:** 22 en 23 (asverdeling), 19/20 (raster), 16, alle daken; het exacte dak achter de gevels.

## Rondes en kosten
Ronde 1: 3 standpunten (referentielicht, overkant), geen verbeterronde nodig voor de vorm (ligging, breedtes en hoogtes kloppen). Kosten: 4,8k driehoeken, 111 kB, +0 draw calls; glb-coplanar 2,5 m².
