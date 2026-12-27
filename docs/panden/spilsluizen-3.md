# Spilsluizen, plak 3: nr. 18 (zuidwand), 13 en 15 (noordwand)

Script `scripts/bake/spilsluizen-3.mjs` → `public/models/spilsluizen-3.glb`: drie gevelknopen (`s18-voor`, `s13-voor`, `s15-voor`).

## Standpunten

```standpunten
1 foto:panden/spilsluizen-3/ref/c11702338-43.jpg campos=-165.4,5.7,-242.65 look=-158.9,5.7,-225.65 fov=50
2 mapillary:962652844538450
3 mapillary:1699357093570481
```

Vite `--url http://localhost:5476/`. Beoordeeld in `--time 12:00 --extra "&date=2026-06-21&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog"`. Standpunt 1: 3:4-foto eerst op 4:3 met grijze banden (`c11702338-43.jpg`), camera 5,7 m hoog zonder pitch. Standpunt 2 en 3: Mapillary-pose zonder correctie; de pose klopt met de BAG (13 ligt 6–12 m vóór camera 962…, 15 ligt 5–11 m vóór camera 1699…, dat bevestigt dat het bruine pand met twee deuren 13 is en het rode pand met erker/balkon 15).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010941634 | Spilsluizen 18 (rm 18689, 1775) | **gebakken** `s18-voor` (8,10 m), twee frontale Commons-foto's |
| 0014100010942239 | Spilsluizen 13 | **gebakken** `s13-voor` (7,16 m), alleen schuin gezien |
| 0014100010942240 | Spilsluizen 15 | **gebakken** `s15-voor` (6,76 m), alleen schuin gezien |
| 0014100010944428 | Spilsluizen 12 (hoek Kleine Kromme Elleboog) | niet gebakken: geen foto |
| 0014100010949438 | Spilsluizen 11 | niet gebakken: alleen de linkerhelft op één schuine foto (aan de rand) |
| 0014100010938871 | Spilsluizen 16 | niet gebakken: geen foto (alleen als rechterbuur van 18 aangeknipt) |

Geen van de zes BAG-id's was eerder gebakken (placements.json, scripts/bake, docs/panden gecontroleerd). De zuidwand ligt aan het water: de Commons-foto's van nr. 18 zijn vanaf de straatzijde genomen (kijkrichting = tegen de BAG-normaal in; buurpand links grijs gepleisterd, rechts baksteen met witte banden).

## Bronnen (alleen kijkmateriaal, niet in git)

- Commons *Gronngen Spilsluizen 18.JPG* (pageid 11702338, 2010-10, CC BY-SA 3.0 nl, bewolkt, 3:4) en *20130501 Spilsluizen 18 Groningen NL.jpg* (27265394, 2013-05-01, CC BY-SA, vlak voor zonsondergang, vierkant, frontaal; gebruikt voor de maten).
- Mapillary 962652844538450 en 1699357093570481 (2020-06-08, CC BY-SA 4.0, bewolkt, 4032×3024 → 2048×1536).
- RCE 18689 (nr. 18: herenhuis, kroonlijst met segmentvormig verhoogd midden, rococo snijwerk 1775, boogvormige ingang).

## Gemeten kleuren (bewolkte foto's: fotogemiddelde, **geschat**)

| Wat | Foto | Meetvak | wb-vak | hex in script |
|---|---|---|---|---|
| 18 baksteen | c11702338 (1280×1707) | 455,450,50,300 (controle 460,900,50,250: #9d796d) | geen wit vlak in de foto | **#9d7b70** |
| 18 omlijsting / plint / dak | idem | 326,500,10,220 / 300,1330,700,60 / 600,160,300,60 | geen | **#cfbba3** / **#918570** / **#85807c** |
| 15 baksteen | Mapillary 962… (2048×1536) | 1480,150,20,100 | 1442,610,8,100 (wit raamkozijn, factoren 0,96/1,01/1,06) | **#a37570** |
| 15 plint / steenband / dak | idem | 1340,880,130,60 / 1325,420,30,60 / 1300,5,40,50 | idem (band) | **#6d6f6f** / **#6a6668** / **#7d828c** |
| 13 baksteen | idem | 1880,360,60,120 (controle 1530,300,40,100: #806d64) | geen (wb op het kozijn gaf een blauwfactor 1,17: onbetrouwbaar; met wb #746462) | **#77645a** |
| 13 donkere plint | idem | 1760,960,200,40 | geen | **#56504a** |

Eerste vakken op 962… (1478,520 e.d.) lagen in de schaduw van balkon en luifel (#5f4542) en zijn verworpen.

## Gezien vs geschat

**18, gezien:** vijf traveeën met ochre omlijstingen en boogvensters, plint, ingang met waaierlicht, kroonlijst met consoles en cartouche MDCCLXXV, twee schoorstenen. **Geschat:** dakhelling/-diepte, kozijnverdeling, kleur goud/plaat.
**15, gezien (schuin):** grijze plint met keldervenster, rode luifel, hoog raam, balkon, smalle ramen, steenbanden. **Geschat:** assen, breedtes, hoogtes (eave 9,0 m uit BAG 9,75), dak.
**13, gezien (schuin):** twee smalle deuren met bovenlicht, hoog raam met baksteenboog, ramen met consoles. **Geschat:** de rechterhelft (x > 5 m), verdiepingshoogtes, dak (BAG 13,57 m), vier lagen.

## Rondes en kosten

R1: eerste bouw met 13 = rood pand; de camerapose toonde dat dat 15 is en het bruine pand 13 → R2: 15 (rood, 9 m) en 13 (bruin) herschreven, ramen van 18 breder. Resterend verschil: 13 en 15 zijn eenvoudige hoofdvormen (geen consoles, bay-erker, schoorstenen), kleur rendert in zon lichter dan de bewolkte foto. **4061 driehoeken, 72 kB**, glb-coplanar 2,4 m², geen extra draw calls.
