# Zuiderkuipen 19: Academie van Bouwkunst

Script `scripts/bake/zuiderkuipen-19.mjs` → `zuiderkuipen-19.glb`, knoop `zk19-voor` (BAG 0014100010948918, niet eerder gebakken; gecontroleerd in placements.json, scripts/bake, docs/panden). Gevel aan het gazon (westzijde, 10,0 m volgens BAG-snap). 410 driehoeken, 12 kB, +0 draw calls; lamellen = 32 dunne latten (geen spijlen).

## Bron
Commons File:20140629 Zuiderkuipen 19 (Academie van Bouwkunst) Groningen NL.jpg (Wutsje, 2014-06-29, CC BY-SA 3.0; categorieën Reitemakersrijge/Zuiderkuipen (Groningen), coördinaten 53.21535278, 6.56040833 = Groningen). Alleen kijkmateriaal in `.cache`, niet in de repo.
Afgeleide feiten: schaal 100 px/m (gevelbreedte ≈ 10 m ↔ ±960 px); bouwhoogte blok ≈ 14 m en liftschacht ≈ 16 m op de foto (BAG: 12,88 m): schaal is dus ±10 % onzeker.

## Gezien vs geschat
**Gezien:** zwart lamellenscherm met kader boven, verticale regels, donkere achterwand met grote glaspartij en lint van kleine ramen, wit sokkelvlak, glazen liftschacht rechts (stalen kader, lichtblauwe panelen, banden per verdieping) en een verticale lamel ernaast.
**Geschat:** alle maten (±10 %), de zijkanten van het scherm (golvende lamellen links, schuine kopse kanten), de ruimte onder het scherm links van de sokkel (hier dichtgezet door de BAG-schil), kleuren van lamellen/achterwand (geen bruikbaar meetvak: gemengd met lucht).

## Gemeten kleuren (`fotokleur.mjs <foto> <vak> --zon`, foto 1920×1920)
| Onderdeel | Vak | Meting | hex in script |
|---|---|---|---|
| liftpaneel (glas) | 1215,1040,160,80 | #abd3eb (spelzon #b8c9cb) | **#abd3eb** |
| lamellen/achterwand | 520,990,190,40; 1060,1010,80,160 | #555759 / #585a5c (gemengd met lucht door de latten) | **geschat** #3c3f41 / #25282a |
| kader schacht (wit) | 1185,600,12,500 | klemt aan #ffffff | **geschat** #e4e2dc |
| sokkel | 650,1575,60,40 | #9cab92 (groen: gras of fiets) | **geschat** #d2d2cc |

## Spawn
`?campos=-405.6,1.7,450&look=-383.6,9.5,459.7&fov=44&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`

```standpunten
1 foto:panden/zuiderkuipen-19/ref/c34069047.jpg campos=-405.6,1.7,450.0 look=-383.6,9.5,459.7 fov=43.6
```
De camerapositie uit de Commons-coördinaten ligt in het spel aan de straatkant, hoger/verder dan op de foto: de overlay klopt in vorm en verhouding, niet pixelgelijk.

## Ronde
Eén ronde; breedte ↔ hoogte en indeling (blok links, schacht rechts, lamellenritme) kloppen met de foto; geen verbeterronde.
