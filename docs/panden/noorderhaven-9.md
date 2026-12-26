# Noorderhaven, plak 9: nr. 60 (De Compagnie), 62a, 64 (hoekhuis, twee gevels) en 65, Werfstraat 1c (Melkinrichting)

Script `scripts/bake/noorderhaven-9.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/noorderhaven-9.glb`: zes gevelknopen (`nh60-nw`, `nh62a-nw`, `nh64-nw`, `nh64-w`, `nh65-so`, `nh-wf1c-so`).
Gecontroleerd: geen van de BAG-id's was eerder gebakken (`placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).

**Niet gebakken (met reden):**
- **Noorderhaven 63a (BAG 0014100010945852, 1850, h 8,56):** langgerekt pand (±7,5 × 17 m) achter de westwand; alleen de smalle kopgevel (7,5 m) kijkt naar het water en er is geen foto waarop dit pand te herkennen is (Mapillary 2020 toont alleen de straatzijde van de buren). Geen gok gedaan.
- **Grote Markt 3 (BAG 0014100010904962, 1942, h 4,3):** de BAG-id ligt niet op de Grote Markt maar als klein vrijstaand gebouwtje (±9 × 6 m) in het plantsoen bij de Werfstraat (-666, -21); het adres in plakken.json klopt niet (geen verblijfsobject in de BAG-cache). Op Mapillary 2020 (1137781176700297, 7 m ernaast) is het gebouwtje niet te zien (bomen/struiken). Overgeslagen.

Oostwand (water links van de camera; gevels kijken naar het westen/noordwesten; links = noord/noordoost): 60 → 62a → 64 (noordwestgevel) → 64 (westgevel, hoek). Westwand (gevels kijken naar het zuidoosten): Werfstraat 1c → 65 (links = zuidwest).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `nh60-nw` | 0014100010937436 (60-1…60-17; 1915) | voormalig pakhuis De Compagnie, donkere baksteen, vier rijen smalle ramen, hoog dak; opschrift DE COMPAGNIE | 13,40 m | Commons 'Groningen Noorderhaven.jpg' (2015-09-29): gezien (vorm, opschrift), ramen geschat |
| `nh62a-nw` | 0014100010951698 (62a; 1915) | rood bakstenen pand, crème pui met pilasters, vier ramen boven, dakkapel | 6,54 m | idem, gezien (vorm); assen uit de foto |
| `nh64-nw` | 0014100010916330 (64, 64a, 64b; 1750, rijksmonument 485984) | wit hoekhuis, vijf assen, drie lagen, schilddak | 10,12 m | idem + Commons 'Hoek van Ameland Noorderhaven' (2010-06-02) |
| `nh64-w` | idem | westgevel met adelaarsfronton, vier assen, deur rechts | 8,00 m (BAG-gevel knikt 1 m, `uit` 1,02) | idem |
| `nh65-so` | 0014100010909388 (65; 1909) | bleekgele baksteen, rode kozijnen, twee boogramen, balkon, balustrade | 10,64 m | Commons '20100521 Noorderhaven 65 Werfstraat 1 (Melkinrichting Stad en Lande)' |
| `nh-wf1c-so` | 0014100010949481 (Werfstraat 1c; 1909) | rechtervleugel, boogdeuren, bord MELKINRICHTING | 9,20 m | idem; ronde hoekerker vereenvoudigd tot een vlak |

Opschriften (echte namen zoals op de foto): **DE COMPAGNIE** (witte letters op de muur, foto 2015), **MELKINRICHTING** (originele gevelreclame 1909, foto 2010). Geen merklogo's.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze; coördinaten en categorieën gecontroleerd: alle Groningen, geen Harlingen): File:Groningen Noorderhaven.jpg (2015-09-29, CC BY-SA 4.0), File:20100521 Noorderhaven 65 Werfstraat 1 (Melkinrichting Stad en Lande) Groningen NL.jpg (2010-05-21, CC BY-SA 3.0), File:20100602 Hoek van Ameland Noorderhaven Groningen NL.jpg (2010-06-02, CC BY-SA 3.0).
Mapillary (alleen oriëntatie): 489208592280927, 137902584980641 (2018-09-04 / 2020-03-19); geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--schaduw] [--wb <vak>]`)
Foto A = Commons 44699871 (1920×1080, 2015-09-29, wolken/zon), foto B = Commons 10395475 (65), foto C = Commons 10675018 (pano 2010).
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 62a baksteen | A | 765,505,115,10 (tweede vak 765,600,110,14: #997570) | `--schaduw` (NW-gevel in de schaduw van de zon) | **930,478,90,32** (wit stucco van 64, ook in de schaduw; blauwig #a3afb8) | **#9f7368** |
| 60 baksteen | A | 645,440,100,18 | `--schaduw` | idem | **#a49192** |
| 64 wit stucco | A en C | A: 930,478,90,32 (schaduw); C: 1198,275,62,16 (zon: #efeee8) | geklipt (wit) | — | **#ece9e2** (geklipt, geschat) |
| 65 / Wf1c baksteen | B | 700,260,150,100 (700,545,130,110: #bfb7ab) | `--zon` | geen (geen neutraal vak in dezelfde zon) | **#c7c1b8** |
Geschat (niet gemeten): daken (60/62a/65/Wf1c pan #7a4a3c; 64 leisteen #4a4c52: de gemeten dakvlakken lagen in schaduw en gaven onbruikbare waarden), kozijnen (rood #8a2a22, antraciet), bandjes (oker #c8a45a), balustrades, deuren (#b4825b).
Foto A: de NW-gevels (60, 62a, 64 NW) liggen in de schaduw en zijn daarom met `--schaduw` gemeten; de westgevel van 64 en de brug-/gevelrij 66-72 (plak 10) staan in de zon.

## Gezien vs geschat
**Gezien:** 64 (beide gevels frontaal/schuin: assen, lagen, fronton), 62a (pui, bovenramen), 60 (muur, opschrift, aantal rijen), 65 (boogramen, balkon, kruiskozijn), Wf1c (boogdeuren, bord).
**Geschat:** alle daken en dakkapellen (hoogtes uit BAG), raamafmetingen van 60, de ronde erker van Wf1c, balustraden, deurkleuren, 62a-pilasters.

## Standpunten

```standpunten
1 foto:panden/noorderhaven-10/ref/c44699871.jpg campos=-622.0,5.3,-4.0 look=-592.0,6.5,8.0 fov=55
2 foto:panden/noorderhaven-10/ref/c10395475.jpg campos=-612.0,5.3,-24.0 look=-634.0,6.5,-39.0 fov=60
3 foto:panden/noorderhaven-10/ref/c10675018.jpg campos=-626.0,5.3,38.0 look=-596.0,6.5,14.0 fov=50
```

## Herijking schaduwmuren (2026-12-26, fix-herijk)
| pand | oud | nieuw | meting |
|---|---|---|---|
| 62a baksteen | #9f7368 | **#8b6256** | Commons 'Groningen Noorderhaven.jpg', vak 765,505,115,10 `--schaduw --wit 930,478,90,32` (wit stuc van 64 in dezelfde schaduw) |
| 60 baksteen | #a49192 (roze, h 14°) | **#8f7b75** | idem, vak 645,440,100,18 |

GLB opnieuw gebakken.
