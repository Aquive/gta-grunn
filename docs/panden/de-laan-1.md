# De Laan, plak 1: nr. 9-11 (BAG 0014100010958867)

Script `scripts/bake/de-laan-1.mjs` → `public/models/de-laan-1.glb`: één gevelknoop (`laan9-voor`), 2054 driehoeken (30 kB). Gevel 12,48 m, BAG h 12,27; kijkt naar het zuidwesten (links = noordwest).
Geen van de zeven BAG-id's van de plak was eerder gebakken (gecontroleerd in `placements.json` en `scripts/bake/*.mjs`).

## Wel / niet gebakken
| BAG | Adres | Besluit |
|---|---|---|
| 0014100010958867 | De Laan 9, 9a, 9b, 11, 11a, 11b | **gebakken** (Mapillary 488755812268793, grazend) |
| 0014100010928131 | De Laan 13 | niet: alleen Commons 1510-116 (zijkant/trappenhuis met blauwe glaspui en glazen-bakstenen ronde voet, geen gevel) |
| 0014100010928130 / 0014100010942213 | Turftorenstraat 27 / De Laan 1 | niet: Mapillary 290187662573862 en 173027431367123 (2018-09-04) staan in het spel ≈ 14° naast de foto (zelfde straat, wit hoekpand met eenrichtingsbord = BAG 56492/35126, geen deel van deze plak); welke gevel links in beeld hoort bij 28130/42213 is niet eenduidig |
| 0014100010953387 | De Laan 2a-2d (23 hoeken, nieuwbouwcomplex) | niet: alleen een glimp (dakkapellen) in foto 488 |
| 0014100010953388 | Vismarkt 40; De Laan 16-24 | niet: alleen Commons `Hoge der A 26` (11112445), geotag 45 m ernaast en een ander pand (Hoge der A) |
| 0014100010942207 | De Laan 26 (monument) | idem, geen foto |
Commons-treffers gefilterd op coördinaten: `Impression from Groningen (16)` (112168546, 2021) toont het steegje De Laan met de Aa-kerk, geen frontale gevel; `Woongebouw 1510-116` (105601254, 2015) toont de glazen trappentoren van nr. 13.

## Bron (alleen kijkmateriaal, niet in git)
Mapillary 488755812268793 (CC BY-SA 4.0), opname 2018-09-04, GoPro 4000×3000 op fiets (camerahoogte ≈ 1,1 m: horizon zit op sporthoogte van het pand), computed positie (53.218275, 6.560343), kijkrichting 311° (computed). Camera staat ±2,3 m van de gevel en kijkt bijna evenwijdig (6°): assen uit de hoeken in het beeld teruggerekend (grote ruit x 4,2-6,8 m, glas-in-lood x 2,9-3,7 m, gele ruit rechts x 7,5-8,7 m).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --zon`; muur in de zon, foto niet geklemd)
| Wat | Vak | Resultaat | In script |
|---|---|---|---|
| plint (donkere baksteen) | 1700,820,300,240 | #74655d | **#74655d** (gemeten) |
| baksteen bovenlagen | 1200,30,130,200 | #a2867f, 10 % overbelicht | **#a2867f** (GESCHAT, ondergrens) |
| blauw borstweringpaneel | 1055,335,30,90 | #8aa2cc | **#8aa2cc** (geschat, smalle strook) |
| geel kozijn | 1795,150,60,450 | klemt (74 % overbelicht) | **#ead98e** (GESCHAT) |
Geen witbalans: de regenpijp (1125,60,24,450) was te smal als wit anker (`--wb` gaf identieke hexen, factoren ≈ 1). Wit kozijn/luifelrand: geschat (#efece4).

## Gezien vs geschat
**Gezien:** plint met baksteenverband, gele pui met brede ruit, smal glas-in-lood-raam en tweede ruit, witte luifelrand erboven, hoge witte ramen met blauwe panelen op de bovenlagen (op afstand), hoogte vier lagen.
**Geschat:** raamverdeling bovenlagen (zes assen), deur, de zuidoostelijke 4 m en noordwestelijke 3 m van de begane grond, dakrand; kleur van het baksteen boven (zie tabel).

## Standpunten

```standpunten
3 foto:panden/laan-ganz/ref/m488755812268793.jpg campos=-409.9,1.1,125.1 look=-417.5,1.1,118.5 fov=75
```

Spawn-URL: `http://localhost:5173/?campos=-409.9,1.1,125.1&look=-417.5,1.1,118.5&up=0,1,0&fov=75&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`
Speler-URL (loopniveau): `?x=-407&z=123&h=...` (zelfde straat).
