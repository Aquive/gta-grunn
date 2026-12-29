# Grote Leliestraat, plak 1: Nieuwe Kijk in 't Jatstraat 32, Grote Leliestraat 4, 6, 3 en 1-1

Script `scripts/bake/grote-leliestraat-1.mjs` (agent glel12, hulpjes `huisKit.mjs`) → `public/models/grote-leliestraat-1.glb`: vijf gevelknopen (`gl1-nk32-voor`, `gl1-4-voor`, `gl1-6-voor`, `gl1-3-voor`, `gl1-11-voor`), ~2,8k driehoeken, 69 kB, +0 draw calls.
Geen van de zes BAG-id's stond eerder in `placements.json` of een bakscript (gecontroleerd). Grote Leliestraat 7/8 (plak 7, `grote-leliestraat-7.mjs`) is niet geraakt.
Commons heeft geen bruikbare foto bij deze panden (binnen 90 m alleen Nieuwe Kijk 23 (al gebakken in `kleine-leliestraat-3`), het Vrouw Anna Varvers Gasthuis en een hofje-foto bij nr. 12); Street View-sleutel ontbreekt (exit 2). Alleen Mapillary 2018-09-04 (GoPro, één rit vooruitkijkend door de straat, ≈ 3 m tussen de beelden).

## Oriëntatie en pose
De straat loopt ZW–NO (as ≈ (−0,84; 0,54) in spelcoördinaten). Even nummers aan de ZO-kant (gevel naar het NW, in de schaduw), oneven aan de NW-kant (gevel naar het ZO, zonbeschenen). De camera kijkt steeds naar het ZW, hangt op ≈ 1,1 m (volgt uit de autohoogte in beeld) en staat 5–9 m anders dan de SfM-pose in `meta-diepenring.json`: de poses hieronder zijn met een overlay van de BAG-gevels op de foto bijgesteld (de linkerrij 4/6 pastte). Alle gevels zijn **schuin gezien** (60–75° van de normaal): indeling uit asverhoudingen, niet uit frontale maten.

## Gebakken (BAG ↔ gevel)
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `gl1-nk32-voor` | 0014100010956535 (Nieuwe Kijk in 't Jatstraat 32; 1915; 8,6 m) | gele gestucte gevel met hoekquoins, donkergrijze deur met bovenlicht (huisnr. 32 op de foto), twee schuiframen, zwarte plint; links (NO) ± 3,5 m witte geribbelde zijmuur | 9,63 m | Mapillary 177893484244229 (±50° schuin) |
| `gl1-4-voor` | 0014100010914041 (GL 4; 1914; 10,7 m) | drie lagen donkerbruine baksteen, houten voordeur met huisnummer 4 (NO), groot raam met grijs paneel, tweede houten deur (ZW), witte kozijnen boven | 7,10 m | Mapillary 256820769568117 en 487586259248184 (±65–75°) |
| `gl1-6-voor` | 0014100010921082 (GL 6; 1870; 9,8 m) | crème gestucte gevel, groot zwart raam links, twee zwarte deuren met sierlijke stucomlijsting, zwarte kozijnen boven | 6,30 m | Mapillary 180449487184474 (±75°, dichtbij) en 487586259248184 |
| `gl1-3-voor` | 0014100010921084 (GL 3, 3a; 1915; 6,95 m) | bakstenen gevel: links toegang, rechts raam, twee ramen met witte kozijnen erboven, doorlopende zwarte dakgoot, donker mansardedak | 4,13 m | Mapillary 487586259248184 (zonzijde, ±60°) |
| `gl1-11-voor` | 0014100040022471 (GL 1-1; 1915; 8,4 m) | zelfde baksteengevel: raam + grijze deur met bovenlicht, twee ramen erboven, donker mansardedak | 4,55 m | idem |

**Hoekpand-controle (regel 27-12):** NK 32 ligt aan het NO-eind van de even rij. `gevel()` pakt de 9,6 m-zijde langs de Grote Leliestraat (parallel aan de straat-as; links grenst ze aan de straat, rechts aan nr. 14039, het grijze glazuurbaksteenhuis ertussen). De korte zijde van 5,4 m aan de Nieuwe Kijk is niet gezien en niet gebakken (daar blijft de generatorgevel). Geen ronde hoek.
De witte geribbelde zijmuur (links van het gele huis) valt binnen de BAG-gevel van NK 32 (9,6 m = ± 3,5 m wit + ± 6,1 m geel); verhouding uit de projectieve schaal van de buurbreedtes 14039 (4,4 m) en nr. 4 (7,1 m) op dezelfde foto. Hoogte en bestemming van het witte deel zijn onbekend (geschat).
3 en 1-1 zijn op de foto één doorlopende gevel van twee huizen (twee ingangen, doorlopende goot): gesplitst op de BAG-grens (4,13 + 4,55 m); de splitsing is geschat, er is geen zichtbare voeg.

## Niet gebakken
- **0014100010917548 (GL 5, 1880)**: grenst aan 3, maar staat op elke foto achter struiken of parkerende auto's of onder een boom; assen en deur niet af te lezen. Niet gebakken.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> ...`)
| Onderdeel | Foto | Meetvak | Modus | wit/wb-vak | **hex in script** |
|---|---|---|---|---|---|
| NK 32 geel stuc | Mapillary 177893484244229 (2048×1536) | 225,440,140,370 | `--schaduw --wit` | **710,722,110,14** (witte raamdorpel, zelfde schaduw; raw #909b93, L 0,68, geen LET OP) | **#c3a97d** |
| idem, andere ankers | idem | idem | idem | 692,380,10,300 (kozijnstijl) / 1000,280,12,60 (kozijn buurpand) | #e0cfa6 / #ac9772 (spreiding ± 15 %; dorpel gekozen: horizontaal vlak, in de schaduw het helderst) |
| GL 4 baksteen | Mapillary 256820769568117 | 470,380,180,450 | `--schaduw --wit` | **468,300,20,45** (wit emaillen huisnummerbordje, raw #aeb6ba, L 0,77) | **#686059** (fotogemiddelde #3b3937) |
| GL 6 crème | Mapillary 180449487184474 | 400,500,120,350 | `--schaduw --wit` | **785,200,14,500** (witte regenpijp in dezelfde schaduw, raw #8f8c85, L 0,64) | **#d2cec6** |
| GL 3 / 1-1 baksteen (zon) | Mapillary 487586259248184 | 1350,580,76,24 en 1434,574,56,14 | `--zon --wb` | **1424,440,5,100** (wit raamkozijn in de zon; tweede meting met wb 1362,562,34,6: #866b5f/#83695c) | #856c5d / #82695a → **#846a5d** (rood niet weggepoetst: tint 58°) |
Geschat (niet gemeten): witte ribbels (#dfe0dc), zwarte plint NK 32 (#2b2d2f), plint 6 (#4a4d50), kozijnen 6 (zwart #1d2023), deurkleuren (o.a. houten deur 4 #8a5a2e), grijs paneel 4 (#6f747a), alle daken (grijs/leisteen; niet gezien), dakgoten (#2c3033).
De ankers voor NK 32 en 4 zijn kleine witte vlakken in de schaduw; de uitkomst is gevoelig voor het anker (NK 32: ± 15 %). Herrekenen kan met bovenstaande vakken.

## Gezien vs geschat
**Gezien:** NK 32: deur links met bovenlicht, twee ramen (groot 2×3, klein met klepraam), quoinvoegen, zwarte plint, witte geribbelde muur; 4: donkere baksteen, houten deur met nr. 4 en pier, raam met grijs paneel, tweede deur, smalle witte verdiepingsramen; 6: groot zwart raam, twee zwarte deuren met bovenlicht en rijke stucomlijsting; 3/1-1: segmentbogen, witte kozijnen, grijze deur met bovenlicht, doorlopende zwarte goot, donker mansardedak met dakkapel.
**Geschat:** alle hoogtes (deur 2,1 m en raamverhoudingen; bouwlagen uit BAG), de breedte van het witte deel van NK 32, de plaats van de assen (schuine foto, ± 0,3 m), dakvorm en dakkleur van alles, de ornamenten van 6, het aantal ramen op de bovenverdieping van 4, de splitsing 3/1-1; dakkapellen zijn niet gebakken.

## Standpunten

```standpunten
1 foto:mapillary/img/487586259248184.jpg campos=-452.5,1.1,-281.4 look=-462.0,1.1,-278.3 fov=82.4
2 foto:mapillary/img/177893484244229.jpg campos=-446.0,1.1,-286.0 look=-453.7,1.1,-279.6 fov=82.4
```

Bron per beeld (Mapillary, CC BY-SA 4.0, opname 2018-09-04, kijkrichting ZW; origineel niet in de repo): 487586259248184 (SfM −461,9/−281,3 → bijgesteld −452,5/−281,4, yaw 161,6°), 177893484244229 (SfM −453,7/−288,4 → −446,0/−286,0, yaw 140°), 256820769568117 (SfM −460,2/−282,4), 180449487184474 (SfM −467,1/−277,7).

## Rondes
Ronde 1 (2 standpunten): poses bijgesteld met een overlay van de BAG-gevels (SfM 5–9 m ernaast); 4 (donker, drie assen), 6 (crème), 3/1-1 (bruinroze baksteen, witte ramen) kwamen in vorm overeen met de foto, NK 32 niet: de verhouding wit/geel stond op 4,4/5,2 m. Verbeterronde: 3,5/6,1 m, assen herberekend uit de projectieve schaal van de buurbreedtes (deur 5,3, ramen 7,15 en 8,8 vanaf links), daarna 2e vergelijking (NK 32 klopt: deur links, ramen rechts, wit links).
Bekende afwijkingen: de generator-buurman 14039 (rood-oranje baksteen) ziet er in het spel anders uit dan de grijze glazuurbaksteen op de foto (niet van deze plak); het mansardedak van 3/1-1 heeft geen dakkapel.

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Straatzijde NK 32 en nr. 4/6 (links 4 donker en 6 crème, rechts 3/1-1): `?campos=-452.5,1.1,-281.4&look=-462.0,1.1,-278.3&fov=82.4`
- NK 32 (geel, wit geribbeld links): `?campos=-446.0,1.1,-286.0&look=-453.7,1.1,-279.6&fov=82.4`
