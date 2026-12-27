# Spilsluizen, plak 4: nr. 30 en 28 (zuidwand)

Script `scripts/bake/spilsluizen-4.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/spilsluizen-4.glb`: twee gevelknopen (`s30-voor`, `s28-voor`).
Geen van de zes BAG-id's van de plak was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs` en de worktrees van de andere agents).
Spilsluizen is hier een (gedempte) brede straat, geen water: de huizen staan aan de zuidzijde, gevels kijken naar het noordnoordwesten; links gezien vanaf de straat = oost.
Volgorde van west naar oost: Oude Boteringestraat 75 (0014100010938869, kantoorblok 20 m) – **30** – **28** – 26 – 24 – (22) – 20.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `s30-voor` | 0014100010937258 (Spilsluizen 30, 30-1, 30a; h 14,18) | rode baksteen, vier assen met hoge boogramen in witte stucomlijsting, portaal in de tweede as, balkon op console boven de rechter drie assen, witte kroonlijst met tandlijst | 8,36 m | Commons 'Groningen Spilsluizen 30.JPG' (2010, schuin ±55°) + Mapillary 3495524923881828 (2020-04-26, grazend) |
| `s28-voor` | 0014100010934577 (Spilsluizen 28, 28a, 28b; h 10,9) | jaren-twintig baksteen, donkere plint, deur met ruit rechts, erker met wit lijstwerk op de eerste verdieping, witte kroonlijst met dakkapellen | 9,88 m | idem (alleen de rechter ±6,5 m gezien) |

**Niet gebakken:**
- Spilsluizen 26 (0014100010930267), 24 (0014100010934578) en 20 (0014100010909143): alleen grazende Mapillary-opnamen (2020, fietser in de straat, kijkrichting langs de straat; poses ± meters mis: een verificatieshot zette de huizen op de verkeerde plek), geen Commons-foto die deze nummers toont. Welk huis op welke opname 26, 24 of 22 is, is niet met zekerheid vast te stellen.
- Oude Boteringestraat 75 (0014100010938869, 20,35 m): alleen een stuk van de Spilsluizen-kant aan de foto-rand van nr. 30 (kantoorblok met witte raamkozijnen) en de generatorschil; de Oude Boteringestraat-gevel is nergens gezien. 
Alle vier open voor een betere foto. De Commons-foto's 'Grand hotel Corps de Guarde …' (1510-171…175) en 'Spilsluizen Groningen 1510-174/-177' zijn andere straten (Oude Boteringestraat/Pausgang); 'Tweede Drift Spilsluizen.JPG' is een straatnaambord.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600): File:Groningen Spilsluizen 30.JPG (pageid 11702205, 2010, CC BY-SA 3.0 nl; coördinaten kloppen: ± 20 m, Groningen). Mapillary 3495524923881828 en 538476857160242 (2020-04-26, CC BY-SA 4.0; kijken langs de straat). Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --wb <vak>`; Commons-foto bewolkt: fotogemiddelde, dus **geschat**)
| Pand | Foto | Meetvak | wb-vak | **hex in script** |
|---|---|---|---|---|
| 30 baksteen | Commons Spilsluizen 30 (1920×2560, ICC naar sRGB) | 880,1180,26,280 (pijler tussen de ramen) | 130,890,100,30 (witte kroonlijst nr. 28; tweede wb-vak 700,430,120,20 gaf dezelfde factoren 0,97/1,01/1,04) | **#866962** (vak 640,680,60,270 onder de kroonlijst: #74615d, niet gebruikt) |
| 28 baksteen | idem | 25,930,150,230 | idem | **#805f59** |
Geschat: wit stuc (#e6e2d8, #ece8de), daken, ijzerwerk, donkere plint (#45332f), dakkapellen. De Mapillary-opnamen zijn in de avondzon (grazend); zonder wit kozijn in diezelfde zon niet bruikbaar voor een zonmeting.

## Gezien vs geschat
**Gezien:** 30: aantal en volgorde van de assen, ramen met krullen, portaal, balkon, kroonlijst; 28: rechter 6,5 m (deur, raam, erker, kroonlijst, dakkapel).
**Geschat:** assenafstand van 30 (projectieve schatting uit de schuine foto, 1,4/3,3/5,1/7,0 m), alle hoogtes (78 px/m aan de linkerkant), 28 links van de erker (twee ramen, geen poort), daken, diepte.

## Standpunten

```standpunten
1 foto:panden/spilsluizen-4/ref/c11702205-43.jpg campos=-201.7,1.6,-213.0 look=-208.4,6.5,-200.7 fov=60
2 mapillary:3495524923881828
3 mapillary:538476857160242
```

Vite `--url http://localhost:5474/`; foto gepad naar 4:3 (`.cache/panden/spilsluizen-4/ref/`, niet in git). Standpunt 1 is geschat (de camera staat te dicht bij 28), 2 en 3 zijn onbewerkte Mapillary-poses (meters mis).

## Rondes en kosten
Eén ronde (3 shots), geen verbeterronde: vorm en volgorde (28 | 30 | kantoorblok) kloppen met de foto, de afwijking zit in de pose. ~3,6k driehoeken, 56 kB.
