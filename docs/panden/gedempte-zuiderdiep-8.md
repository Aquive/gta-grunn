# Gedempte Zuiderdiep, plak 8: nr. 11, 13, 17, 19 (Burchtstraat 5b), 21 en 23/23a

Script `scripts/bake/gedempte-zuiderdiep-8.mjs` → `public/models/gedempte-zuiderdiep-8.glb`: knopen `gz11-voor`, `gz13-voor`, `gz17-voor`, `gz17-zij` (Burchtstraat-gevel), `gz19-voor`, `gz21-voor`, `gz23-voor`.

```standpunten
1 mapillary:465524821176965
2 mapillary:2880739705472905
3 mapillary:506550273722707
```

Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`). Oneven zijde van de Gedempte Zuiderdiep; gevels kijken naar het zuidoosten (de voetgangersstraat/busbaan), links = zuidwest. Volgorde van noordoost naar zuidwest: 11 → 13 → 17 → (Burchtstraat) → 19 → 21 → 23/23a → 25a (plak 9).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `gz11-voor` | 0014100010910976 (11; 1915; h 10,07) | wit geschilderd, twee lagen hoge ramen, witte kroonlijst, beneden winkel met rode luifels (La Martina, glasopschrift) | 5,10 m | Mapillary 465524821176965 en 1213821299071409 (schuin) |
| `gz13-voor` | 0014100010948977 (13; 1915; gem. monument) | rode baksteen, vier segmentboogramen met crème omlijsting, brede crème kroonlijst met krullen, rood pannendak met witte dakkapel, beneden café met donkere luifel | 5,78 m | Commons 'Gedempte Zuiderdiep 13.jpg' (frontaal) |
| `gz17-voor` | 0014100010937330 (17; 1850; h 10,79) | hoekhuis: bruinrode baksteen, vier hoge ramen met witte omlijsting, witte kroonlijst + dakkapel, rode pan, beneden winkelpui met groene luifels | 8,80 m | Commons 'Groningen Gedempte Zuiderdiep 17.JPG' (schuin) |
| `gz17-zij` | idem | zijgevel aan het Burchtstraat-steegje, drie lagen ramen | 7,93 m | Mapillary 506550273722707, 5638429229531429 (schuin) |
| `gz19-voor` | 0014100010931885 (19, Burchtstraat 5b-5d; 1986; h 14,63) | modern appartementengebouw: beige baksteen, witte betonkolom, balkons, beneden donkere arcade met stalen kolommen | 11,97 m | Mapillary 506550273722707 (schuin, Burchtstraat) |
| `gz21-voor` | 0014100010919446 (21; 1915; h 10,82) | rode baksteen, zandsteenbanden, twee lagen hoge ramen, brede grijze winkelpui | 5,47 m | Mapillary 2880739705472905 (rand van de foto) |
| `gz23-voor` | 0014100010946098 (23/23a; 1904; h 10,35) | gele baksteen met paarsbruine banden, twee erkers, getrapte topgevel; beneden snackbar LEKKEL LEKKEL WOK (rood bord) en deur 23a | 9,49 m | Mapillary 2880739705472905 (schuin, zon) |

Opschrift: **LEKKEL LEKKEL WOK** (rood bord, crème letters) met `merkBord`, zoals op de foto van 2020-06-26. Winkelnamen verder niet geplaatst (nr. 11/13 La Martina staat alleen als glasopschrift/luifel; geen bord gezien).

## Bronnen (alleen kijkmateriaal, niet in git)
- Mapillary (CC BY-SA 4.0): 465524821176965, 1213821299071409, 258435452723347 (2020-05-05); 2880739705472905 (2020-06-26); 506550273722707, 5638429229531429 (2020-07-05). Geen Street View.
- Wikimedia Commons (iiurlwidth=1600, 6 s pauze; coördinaten/categorie gecontroleerd, alle in Groningen): 'Gedempte Zuiderdiep 13.jpg' (2017-02-12, CC BY-SA 4.0), 'Groningen Gedempte Zuiderdiep 17.JPG' (2010-10-05, CC BY-SA 3.0 nl), 'Groningen - Burchtstraat 7.jpg' (2017-02-12, CC BY-SA 4.0; alleen bekeken, Burchtstraat 7a hoort bij nr. 13 maar niet gebakken).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--schaduw|--bewolkt] [--wb <vak>]`)
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 13 baksteen | Commons 13 (1920×2688, ProPhoto → sRGB omgezet met magick; zonder omzetting mat het grijs #4d2d27) | 560,1110,40,170 | `--zon` | geen (kroonlijst is crème) | **#741f27** (zonvak 235,1100,50,180: #611d26) |
| 13 kroonlijst/kozijn | idem | 400,860,700,50 (40 % overbelicht) | `--zon` | — | **#d8c7b1** (geschat, ondergrens) |
| 17 baksteen | Commons 17 (zonzijde overbelicht: 22 % ≥ 250) | 400,1560,250,300 (schaduwzijde) | `--schaduw` | geen | #6c554a; **gebruikt #654637** (Mapillary 506550273722707, vak 480,600,150,150, bewolkt, `--wb 1790,500,100,400` witte betonkolom, neutraal #c8c5c3) — **geschat** (bewolkt) |
| 19 baksteen | Mapillary 506550273722707 | 1410,100,130,250 | `--bewolkt` | **1790,500,100,400** (witte betonkolom, zelfde licht; factoren 0,97/1,01/1,03) | **#c9b598** (zonder wb #cbb496) — geschat (bewolkt) |
| 19 wit beton | idem | 1790,500,100,400 | `--bewolkt` | — | **#c8c5c3** |
| 21 baksteen | Mapillary 2880739705472905 (2048×1536) | 1895,130,50,200 | `--zon` | geen (het verkeersbord is retroreflecterend wit; wb-factoren ≈ 1,0) | **#87584f** |
| 23 gele baksteen | idem | 1541,400,14,100 | `--zon` | 1648,200,12,200 (wit verkeersbord; factoren 0,99/1,00/0,98) | **#dfa067** (zonder wb #dda066; vak 1810,180,50,70 deels in bordschaduw: #cc905a) |
| 25a baksteen | idem | 1322,320,30,50 | `--zon` | geen | **#645f63** (plak 9) |
| 11 wit | Mapillary 465524821176965 | 1870,240,40,160 | `--schaduw` | geen | meting klemt op wit (#ffffff): **geschat #f0efec** |
Geschat (niet gemeten): paarsbruine band (#7c5a62) en crème kozijn (#e6d8a8) van 23, zandsteenbanden van 21, daken (13 #8a4a35, 17 #9c4a2e, rest leisteen/grijs), luifelkleuren, kozijnen van 11/13/17/19/21 (wit/crème), stalen kolommen van 19.

## Gezien vs geschat
**Gezien:** 13 frontaal (assen, raamhoogtes, kroonlijst, dakkapel); 23 schuin (pui, deur, erkers, banden, top); 17 hoek en Burchtstraat-zijde schuin; 11 en 19 schuin (volumes, ramen).
**Geschat:** verdiepingshoogtes uit BAG (nr. 19, 21, 11), vensterassen van 21 en 11, topgevel van 23, rooflijnen en dakkapellen, alle kozijn- en luifelkleuren hierboven, de Burchtstraat-zijde van 19 (niet gebakken: BAG-schil blijft staan), de zijgevel van 13 aan Burchtstraat 7 (niet gebakken).

## Rondes en kosten
3 standpunten (referentielicht), 1 ronde, geen verbeterronde nodig voor de vorm (volgorde, breedtes en volumes kloppen; 19 mist de Burchtstraat-zijde). Kosten: 5,2k driehoeken (letters ~0,6k), 110 kB, +0 draw calls (`neon` bestond al); glb-coplanar 0,05 m².

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 11, 13, 17 vanaf het noordoosten (kijkend naar het zuidwesten): `?campos=264.544,1.2,400.666&look=256.23,1.569,406.211&fov=54.78`
- 21, 23, 25a: `?campos=216.845,1.2,430.909&look=207.974,1.797,435.486&fov=54.62`
- 17 (zijgevel) en 19 vanuit het Burchtstraatje: `?campos=207.259,3.429,403.349&look=212.452,3.715,411.89&fov=52.5`

## Straatdek
Ongewijzigd.

Noot `--schaduw` (herijking 25-12): in plak 8 is geen `--schaduw` gebruikt voor een gebruikte hex (17: zijde-meting #6c554a is niet gebruikt; gebruikt is de bewolkte meting). Nr. 11: `--schaduw` klemde op wit → geschat.
