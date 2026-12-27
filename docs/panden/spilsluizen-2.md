# Spilsluizen, plak 2: nr. 5 en 7 (noordwand)

Script `scripts/bake/spilsluizen-2.mjs` → `public/models/spilsluizen-2.glb`: twee gevelknopen (`s5-voor`, `s7-voor`).

## Standpunten

```standpunten
1 foto:panden/spilsluizen-2/ref/c11921219.jpg campos=-127.9,5.7,-287.6 look=-134.45,5.7,-299.65 fov=50
2 foto:panden/spilsluizen-2/ref/c11921262.jpg campos=-139.5,6.2,-278.9 look=-145.65,6.2,-293.65 fov=50
```

Vite `--url http://localhost:5476/`. Beoordeeld in `--time 12:00 --extra "&date=2026-06-21&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog"`. Camera op 5,7–6,2 m hoogte zonder pitch (de Commons-foto's zijn rechtgetrokken).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010909593 | Spilsluizen 5 (rm 18687) | **gebakken** `s5-voor` (11,95 m), frontale Commons-foto |
| 0014100010959147 | Spilsluizen 7 (rm 18688, Lege Opslag) | **gebakken** `s7-voor` (13,46 m), frontale Commons-foto |
| 0014100010916157 | Spilsluizen 6 (coffeeshop Reykjavik) | niet gebakken: alleen dashcam 2021 onder een scherpe hoek met steiger |
| 0014100010934582 | Spilsluizen 8 | niet gebakken: dashcam 2021, gevel onder steigerdoek |
| 0014100010910767 | Eerste Drift Spilsluizen 3 | niet gebakken: alleen een flard rode baksteen met witte kozijnen op dashcam |
| 0014100010930741 | Spilsluizen 9 | niet gebakken: alleen aangeknipt links op de foto van nr. 7 |

Geen van de zes BAG-id's was eerder gebakken (placements.json, scripts/bake, docs/panden gecontroleerd). Mapillary 512383763233384 en 559511908363124 (2021-03-05) zijn getoetst en afgewezen.

## Bronnen (alleen kijkmateriaal, niet in git)

- Commons *Groningen Spilsluizen 5.JPG* (pageid 11921219, 2010-10, CC BY-SA 3.0 nl) en *Groningen Spilsluizen 7.JPG* (11921262, idem): beide frontaal, vanaf de straat (noordwand), bewolkt. Kijkrichting gecontroleerd: nr. 5 heeft nr. 3 (banden) rechts, nr. 7 links.
- Commons RCE 20093843 (1967, nr. 7 links, nr. 5 midden), alleen ter controle.
- RCE 18687 (nr. 5: vijf traveeën, omlijste ingang, twee consoles aan de kroonlijst), RCE 18688 (nr. 7: hoekschoorstenen, omlijste ingang, datumsteen 1634).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--wb <vak>]`, bewolkte foto, dus **geschat** (fotogemiddelde, geen zonmeting))

| Wat | Foto | Meetvak | wb-vak | hex in script |
|---|---|---|---|---|
| 5 baksteen | c11921219 (1920×1440) | 830,640,60,200 (controle 1100,640,40,200: #836a62) | 900,1000,12,250 (wit kozijn deuromlijsting; factoren 0,99/1,00/1,03) | **#8a746d** |
| 5 kroonlijst | idem | 400,520,400,25 | idem | **#c6c4c0** |
| 5 dakpan / deur | idem | 620,330,120,80 / 930,1120,120,200 | idem | **#a88e8e** / **#925427** |
| 7 baksteen | c11921262 | 1290,640,70,180 (controle 1290,950,70,180: #84726c) | geen (kroonlijst is crème, wb 0,94/1,01/1,09 zou het rood wegpoetsen: #907b75) | **#947b71** |
| 7 kroonlijst | idem | 480,520,330,20 | geen | **#cdc4bb** |
| 7 valuik / dakpan | idem | 1120,560,130,25 / 620,330,150,80 | geen | **#914a45** / **#a58581** |

Goud van de letters (#c8a24a), zwart houtwerk, torentje: geschat.

## Gezien vs geschat

**Gezien:** vijf traveeën met witte omlijstingen en zwarte schuiframen, kroonlijst met frieslettertekst (DE SPILSLUIZEN goud; LEGE OPSLAG goud op zwarte plaat), dakkapel met MDCXXXIV (5), deur met waaierlicht (5: houten deur; 7: spitsboog, zwart, gouden krul), klokkentorentje (7), rode valuiken en sierankers (7).
**Geschat:** hoogtes (BAG-hoogte is de gemiddelde dakhoogte; nok uit de foto ~11,2 m), dakdiepte, schoorstenen, torentjesdak, ijzerwerk, kozijnverdeling (3 rijen).

## Rondes en kosten

R1: eerste bouw; R2: dak hoger (nok 8,7 → 11,2 m: de foto toont een groot pannendak), dakkapel van 5 verkleind, schoorstenen hoger. Resterend verschil: valuiken (7) zijn platte rechthoeken, de gebouwen links en rechts zijn generator (grijs/rood), baksteenkleur rendert in zon lichter dan de bewolkte foto (zie *Kleur kiezen*). **5464 driehoeken, 84 kB**, glb-coplanar 0,4 m², geen extra draw calls (de gouden letters gebruiken `neon`).
