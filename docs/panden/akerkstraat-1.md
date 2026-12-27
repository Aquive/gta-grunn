# Akerkstraat, plak 1: Akerkhof 31 en 29 (hoeken), Akerkstraat 2, 6 (westwand) en 1, 3 (oostwand)

Script `scripts/bake/akerkstraat-1.mjs` (hulpjes `scripts/bake/huisKit.mjs`, `merk.mjs`) → `public/models/akerkstraat-1.glb`: acht gevelknopen
(`ak31-oost`, `ak31-zuid`, `ak29-zuid`, `ak29-west`, `as2-oost`, `as6-oost`, `as1-west`, `as3-west`) op zes BAG-panden; ~9,2k driehoeken (letters/neon ~2,1k), 166 kB, dezelfde materiaalgroepen (+0 draw calls); `node scripts/glb-coplanar.mjs`: 0,2 m².
Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `public/models/placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`; de Akerkhof-plakken 1–5 bevatten nr. 29 en 31 niet).
De Akerkstraat loopt noord-zuid (zuid = Akerkhof). Westwand (even): gevels kijken naar het **oosten**, links gezien vanaf de straat = zuid. Oostwand (oneven): gevels kijken naar het **westen**, links = noord.

**Hoekpanden (controle van de gekozen footprintzijde):** Akerkhof 31 (0014100010907044, 8,10 × 4,30 m): oostgevel = straatzijde (de buur 56479 ligt 3–5 m verder, daartussen de straat), zuidgevel = pleingevel; de westzijde grenst aan 2 (gedeelde muur), niet gebakken. Akerkhof 29 (0014100010956479, 15,34 × 4,49 m): westgevel = straatzijde, zuidgevel = pleingevel (Mercado); de oostlange zijde is gedeeld met het buurpand 25042 en de noordkant met 35116 (niet gebakken, onzichtbaar).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `ak31-oost` | 0014100010907044 (Akerkhof 31) | crèmeroze pleister, blauwgrijze plint, bakstenen hoekblok, drie assen ramen met zwarte roeden, deur met bovenlicht | 8,10 m | Mapillary dashcam 2021-06-22, telefoon 2020-07-08 (grazend): geschat |
| `ak31-zuid` | idem | pleingevel: houten winkelpui (bruin), baksteenhoeken, één as boven | 4,30 m | Mapillary 854991938702772 / 168238141997973 (2021, plein): geschat |
| `ak29-zuid` | 0014100010956479 (Akerkhof 29; 1900) | donkere paarsbruine baksteen met natuurstenen speklagen en hoekblokken, MERCADO-pui met oranje luifel, drieluikerker, twee ramen, kroonlijst met consoles | 4,49 m | **Commons 11736340 (frontaal, gezien)**; hoogtes ± 0,3 m |
| `ak29-west` | idem | baksteen (zelfde als 1), café-etalage, twee lagen ramen, speklagen | 15,34 m | Mapillary 603773204348766 (2020, links in beeld): café en drie ramen gezien, rest geschat |
| `as2-oost` | 0014100010911005 (Akerkstraat 2; 1850) | crèmeroze pleister, blauwgrijze plint (1,9 m), twee lagen hoge donkere ramen, zwarte deur met bovenlicht | 13,91 m | Mapillary 603773204348766, 509921943473683 (2020), 775190883146065 (2021): kleur en deur gezien, verdeling geschat |
| `as6-oost` | 0014100010949397 (Akerkstraat 6, 6a; 1860) | café (zwart uithangbord CAFÉ UIT DE KAST, wit etalageraam, bruine deur), crème erboven | 6,61 m | Mapillary 117250517245585, 775190883146065 (2021): gezien; verdeling geschat |
| `as1-west` | 0014100010935116 (Akerkstraat 1, adres in de BAG-cache leeg; 1850) | baksteen, hoge witte boogramen met zwarte roeden, grote winkel/caféruit met bloembak, zwarte deur | 10,21 m | Mapillary 603773204348766 (2020) links in beeld: ramen en café gezien, deur geschat |
| `as3-west` | 0014100010913992 (Akerkstraat 3; 1860) | hoog baksteenpand met boogramen en zwarte deur met witte omlijsting | 5,65 m | Mapillary 509921943473683 (2020): gezien; verdeling geschat |

Opschriften: **MERCADO** (donkerrood bord, gouden letters, zoals op de Commons-foto 2010; winkel bestaat mogelijk niet meer: foto verouderd) en uithangbord **CAFÉ UIT DE KAST** (Mapillary 2021; spelling van de kleine regel 'uit de' uit het beeld gelezen: geschat). Niet nagebouwd: oranje Koningsdag-doeken, vlag, fietsen, verkeersborden.

## Gezien vs geschat
- **Gezien**: voorgevel van Akerkhof 29 (Commons, frontaal), kleur en de indeling (ramen, plint, deur) van Akerkstraat 2, 1, 3 en 6 op de telefoonfoto's 2020-07-08 (overdag, bewolkt, ~5 m afstand).
- **Geschat**: alle daken en zijkanten, de verdeling over de lengte van 29-west en 2, hoogtes van de verdiepingen (ramen op BAG-hoogte uitgezet), kleur van wit (`ece8de`), zwart (`25272b`) en dak (`606068`), het type bovenlicht.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--wb <vak>]`, alle foto's bewolkt → fotogemiddelde = **geschat**, niet fotometrisch)
Foto's staan alleen in `.cache/panden/akerkstraat-1/ref/` (gitignored). Telefoon = Mapillary 2020-07-08 (2048×1536, warm), dashcam = 2021-06-22 (1920×1080, koel).
| Pand | Foto | Meetvak (px) | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| crème pleister (2, 6, 31) | telefoon 603773204348766 | 1360,29,100,146 (muur links boven het bord) | bewolkt, **geen wb** (crème vak) | – | **#d2c0b1** (met wb op de kozijnstijl 1685,200,30,350 #ccc0bf: roze-grijs, trok het crème weg; niet gebruikt) |
| blauwgrijze plint | idem | 1560,690,120,150 | bewolkt | – | **#8e959b** (met wb #8a95a7) |
| baksteen oostwand (1) | telefoon 603773204348766 | 40,20,110,120 (muur boven het eerste raam) | bewolkt, **geen wb** (wb op het witte kozijn 207,330,18,350 gaf grijs #92847d: het meetvak was geen wit, rood weggepoetst) | – | **#9a8375** (tweede vak 320,200,60,300: #95857a) |
| baksteen 3 (en 5, 7) | telefoon 463832818037990 | 219,161,160,175 | bewolkt | – | **#907d73** (zie plak 2) |
| baksteen Akerkhof 29 westgevel | dashcam 168238141997973 | 160,200,200,200 (hoekmuur bij het plein) | bewolkt + wb | 10,150,50,300 (wit kozijn links; factoren 1,11 / 1,00 / 0,79) | **#5f4e40** (hoeksteen 375,300,40,300: #534d42) |
| donkere baksteen Akerkhof 29 (voorgevel) | Commons 'Groningen Akerkhof 29 Akerkstraat 1-3.JPG' (c11736340.jpg, 1920×2560) | 1140,985,50,130 (rechter baksteenpilaar) | bewolkt, wb 850,1330,10,250 (witte middenstijl, factoren ≈ 1,0) | **850,1330,10,250** | **#927c75** (**geschat**: de Commons-foto is licht belicht, de baksteen oogt in het spel te pastel/roze tegenover de foto; niet bijgesteld; eerste vak 660,930,90,160 #968887 had 7 % overbelicht en is niet gebruikt) |
| witte kozijnen, zwarte deuren, dak, natuursteen | – | – | – | – | `ece8de`, `25272b`, `606068`, `c9c7c1`: **geschat** |
De dashcam geeft donkerder/koeler waarden (bv. baksteen nr. 1 #534233 met wb 365,60,30,260 op 854991938702772, vak 240,510,120,100; crème #64656d zonder wb) dan de telefoon: voor de pleisterkleur en de baksteen van nr. 1 is daarom de telefoonfoto gekozen (neutraler wit; de dashcam is koel). Beoordeeld in het referentielicht `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## Bronnen (alleen kijkmateriaal, niet in git)
- Wikimedia Commons, iiurlwidth=1920 (6 s pauze), geotag ~(-274, 280) m, categorie Groningen: **File:Groningen Akerkhof 29 Akerkstraat 1-3.JPG** (CWKramer, 2010-10-09, CC BY-SA 3.0 nl). 'Groningen A-Kerkstraat 2.JPG' (geotag 190 m noordelijker) toont het gasthuis aan de Lutkenieuwstraat en is niet gebruikt.
- Mapillary (CC BY-SA 4.0): 603773204348766, 509921943473683, 520614232293302, 463832818037990, 874177589829709 (2020-07-08, telefoon), 775190883146065, 854991938702772, 168238141997973, 117250517245585, 2599110653727233, 1772457276258454, 790639644983520, 218982920046174 (dashcam 2021-06-22). Geen Street View.

## Straatdek
Ongewijzigd: de generator toont klinkers in visgraat (grijs/roodbruin) met een grijze goot, passend bij Mapillary 2020/2021.

## Rondes
r1: eerste bak + 3 vergelijkingen (Commons-foto van Akerkhof 29 frontaal; Mapillary 603773204348766 en 509921943473683 met dx = −8 / −6,5 m: de SfM-positie ligt in de smalle straat meters naast het wegdek; na die correctie sluiten assen en plint aan). Afwijkingen in VORM: toren van 29 ontbrak (kroonlijst als bovenkant), plint van 2 te laag en de deur stond aan de zuidkant. r2 (verbeterronde): torentje met piramidedak toegevoegd, plint 2,5 m, deur aan de noordkant; standpunt 4 (schuin van onderen) liet het torentje zien, maar de piramide stond er met binnenwaartse winding (niet zichtbaar): omgedraaid in de definitieve bak en niet opnieuw bekeken. Resterend verschil: baksteen van Akerkhof 29 (voorgevel) pastelliger dan op de foto (de Commons-foto is licht belicht; gemeten hex niet bijgesteld), geen luifelkasten of erker op 31, geen fietsen en borden.

## Spawn-URL's
Het ongetrapte spel, poort 5173 (5476 in de worktree); voor kleur `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`:
- ak31-oost (8.1 m): `?campos=-276.4,1.7,275.3&look=-279.6,4.0,276.3&fov=70`
- ak31-zuid (4.3 m): `?campos=-279.5,1.7,284.2&look=-280.5,4.0,281.0&fov=70`
- ak29-zuid (4.5 m): `?campos=-270.0,1.7,281.4&look=-271.0,4.0,278.2&fov=70`
- ak29-west (15.3 m): `?campos=-278.9,1.7,272.5&look=-275.7,4.0,271.4&fov=70`
- as2-oost (13.9 m): `?campos=-279.9,1.7,264.8&look=-283.1,4.0,265.9&fov=70`
- as6-oost (6.6 m): `?campos=-283.0,1.7,255.1&look=-286.3,4.0,256.1&fov=70`
- as1-west (10.2 m): `?campos=-282.8,1.7,260.4&look=-279.6,4.0,259.3&fov=70`
- as3-west (5.7 m): `?campos=-285.2,1.7,252.5&look=-281.9,4.0,251.7&fov=70`

## Standpunten
```standpunten
1 foto:panden/akerkstraat-1/ref/c11736340-43.jpg campos=-272,1.6,293 look=-271,7.5,278.2 fov=67
2 mapillary:603773204348766 h=1.6 dx=-8
3 mapillary:509921943473683 h=1.6 dx=-6.5
4 foto:panden/akerkstraat-1/ref/c11736340-43.jpg campos=-262,1.6,289 look=-271,11,278.2 fov=60
```
