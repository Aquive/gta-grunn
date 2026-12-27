# Stoeldraaierstraat, plak 3: westkant (even) nr. 2-52 (BAG 921031) en hoekpand 2b / Akerkhof 5 (BAG 928118)

Script `scripts/bake/stoeldraaierstraat-3.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/stoeldraaierstraat-3.glb`: vijf gevelknopen.

Gecontroleerd: geen van de twee BAG-id's stond in `placements.json`, `scripts/bake/*.mjs` of `docs/panden/*.md` (stoeldraaierstraat-1/-2 bakten 906531, 909141, 920516, 946112).
Westkant (even): gevels kijken naar het ONO (normaal 0,93; -0,38), links = zuid, rechts = noord. Volgorde van noord naar zuid: 921022 (Akerkstraat 17-1 / nr. 54, **niet** aangeraakt: Akerkstraat-agent) → 921031 stuk A (18 m) → B (13,6 m) → C (11,6 m) → 928118.
**Gedeelde muren, niet als gevel gebruikt:** 921031↔921022 op (-216,7;188,7)→(-241,3;198,7) (zuidgrens van 921022, 26,6 m, ligt achter het gebouw); 928118↔937446 op (-202,4;234,4)→(-195,4;252,5) (westzijde van 928118, 19,2 m); 921031↔928118 op (-198,3;232,8)→(-206,5;236). 937446 (1949, h 14,3) en 944832 (1954, h 15,4) liggen daarachter en zijn niet in deze plak.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `sd2n-voor` | 0014100010921031 (stuk A, nr. 36-52; 1954, h 12,66) | winkelblok met luifel op kolommen en bord AMERICA TODAY; wit tegelblok met brede raamstroken, bruin-gele baksteen met balkonnissen, smalle tegelstrook | 18,03 m | Mapillary 1481495058865338, 4147295978646621 (2020) |
| `sd2m-voor` | 0014100010921031 (stuk B, nr. 20-34) | donkerrode baksteen, grote ramen in grijze omlijsting en balkonnissen, luifel, bord TRES BIEN; uitsteek 0,69 m t.o.v. de rechte lijn (BAG-stap) | 13,59 m | Mapillary 1752412214936918, 136434578478665 (2020) |
| `sd2z-voor` | 0014100010921031 (stuk C, nr. 2-18) | rode baksteen met boogvensters in drie rijen, wit geschilderde begane grond met etalages, rond raampje en boogdeur | 11,63 m | Mapillary 161192632608832, 811634979748354 (2020) |
| `sd2b-voor` | 0014100010928118 (2b-2f; 1897, h 12,96, gem. monument) | jugendstil: donkerrode baksteen, twee rijen boogvensters, kroonlijst met consoles, vier dakkapellen, winkel di Capolavori met marineblauwe zonneschermen | 18,03 m | Commons c57605529 (vorm), Mapillary 246090400644592 (kleur) |
| `sd2b-akerkhof` | 0014100010928118 (Akerkhof 5) | witte uitkragende erker met smeedijzeren balustrade, boognis, trapgevel met hardstenen afdekstukken | 3,96 m | Commons c57605529 |

Opschriften (echte namen, foto 2020): **AMERICA TODAY** (witte letters op de tegelband boven de luifel en marineblauw bordje met witte letters op de luifelrand), **TRES BIEN** (wit bordje met zwarte letters op de luifelrand), **diCapolavori** (marineblauwe vlag naast de hoek, tekst van onder naar boven; huisletter geschat: archivo, het origineel is een schreefloos schrift). Het zonnescherm-opschrift van di Capolavori is niet nagemaakt.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons: File:Groningen - Stoeldraaierstraat/Akerkhof (c57605529, Hardscarf, 2017, CC BY-SA 4.0; straatnaamborden Akerkhof en Stoeldraaierstraat zichtbaar: Groningen bevestigd; ICC ProPhoto → sRGB, sterk bewerkt/HDR: mortel overbelicht, wand in schaduw).
Mapillary (CC BY-SA 4.0, 2020, schuin 40-55°, zon): 1481495058865338 (2020-05-29), 4147295978646621 (2020-05-29), 811634979748354 (2020-06-22), 1752412214936918 (2020-05-29), 136434578478665 (2020-06-24), 161192632608832, 246090400644592. Geen Street View. De bijgeleverde kompashoeken van Mapillary kloppen niet altijd (4 beelden kijken naar het zuiden terwijl de hoek 0° of 56° meldt): de pose komt uit OpenSfM.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --zon [--wit <vak>]`)
| Deel | Foto | Meetvak | Modus | wit-anker | **hex in script** |
|---|---|---|---|---|---|
| 928118 baksteen | Mapillary 246090400644592 (2048×1536) | 1678,230,120,70 en 1828,70,200,80 | `--zon` + `--wit` | **2010,350,35,140** (wit geschilderde pilaster, zelfde zon, 76 % helder, geen klip) | #614d4a / #57413c → gemiddeld **#5c4945** (zonder anker #4f403e; met `--wb` #4f403e/#483632) |
| 921031 stuk C baksteen | Mapillary 161192632608832 | 1338,281,110,122 | `--zon` + `--wit` | **1387,513,86,159** (wit geschilderde begane grond, zelfde zon, 80 %, geen klip) | **#564240** (zonder anker #4b3c3c) |
| 921031 stuk B baksteen | Mapillary 1752412214936918 | 1853,230,60,40 | `--zon` | geen wit in dezelfde zon (kolom in schaduw, anker ×2,4: onbruikbaar) | **#493e3a** (geschat: belichting niet verankerd) |
| 921031 stuk A gele baksteen | Mapillary 1481495058865338 | 1570,417,145,55 | `--zon` + `--wit` | 1804,267,178,78 (tegelband, **aanname** dat de tegel wit/lichtgrijs is) | **#6e635b** (zonder anker #585350; **geschat**) |
| tegel A | idem | 1804,267,178,78 | — | — | #d8d6cf (geschat: lichtgrijs) |
| zonnescherm, dakkapelwang, hardsteen, erker, omlijsting B, kolommen/luifel | Commons c57605529 (schaduw, bewerkt) | o.a. 1163,1658,165,44 (scherm #99a2b0), 1355,833,38,44 (zink #607a98), 775,100,50,150 (steen #c6cdd1), 537,987,150,150 (erker, 27 % overbelicht) | bewolkt | geen | **geschat**: #232b3b / #4d5a68 / #d6d2c7 / #e8e6dd / #7c8084 / #e0ded6 (de Commons-foto is koel door de schaduw en overbelicht in wit: de meetwaarden zijn niet gebruikt, alleen de tint) |
Alle kozijnen wit (#e8e6dd), glas #1d2328, daken (#798277 = BAG roofColor, #5a625c dakkapelkap): geschat. De steenkleur van 928118 uit Commons zou lichter zijn (#a88077, mortel 11 % overbelicht, wand in schaduw): niet gebruikt (zonfoto gaat voor).

## Gezien vs geschat
**Gezien:** 928118 straatgevel (aantal en ligging van de vensters via perspectiefcorrectie op Commons: onderste rij 2,8/4,7/7,8/9,4/12,6 m, bovenste 5,2/7,5/9,7/11,8/13,6 m, twee sleuven rechts, vier dakkapellen, consoles, hoekpijler met witte blokken), Akerkhofgevel (erker, nis, trapgevel); 921031: C boogvensters, wit begane grond, boogdeur, rond raampje; A: luifel, bord, tegel/baksteen-indeling; B: luifel, grote ramen, nissen.
**Geschat:** alle hoogtes (floor-to-floor 2,8 m, luifel 3,7-4,2 m; eaves 12,4/12,2/9,7 m), de breedte van de drie banen van A (tegelblok 8,5 m / baksteen 7 m / strook 2,3 m) en de exacte aspositie op A en B (de rechterhelft van A en de zuidhelft van B staan nauwelijks in beeld), de daken, de achterkant van de nissen (platte glasvlakken), de trapgevel (stappen en krul), de hoogte van de erker.
Niet gebakken: de binnenhoeken en terugliggende muren tussen A/B/C (de BAG-schil vult dat); het stuk van 921031 aan de Westersingel/Akerkhof-kant.

## Standpunten

```standpunten
1 mapillary:1481495058865338
2 mapillary:1752412214936918
3 mapillary:161192632608832
4 foto:panden/stoeldraaierstraat-3/ref/c576-43.jpg campos=-176.0,1.7,258.0 look=-192.0,6.5,249.0 fov=55
5 mapillary:246090400644592
```

## Rondes en kosten
Ronde 1 (3 standpunten: 1481, 161, Commons) + ronde 2 (1752, Commons-camera verplaatst, 246): vorm klopt (hoekpand: volgorde, kroonlijst, dakkapellen, erker, trapgevel; blok: luifel, drie stukken). Verbeterd: luifelkolommen te dik en te ver naar voren (r 0,14, uitsteek 2,3 m). Open: de BAG-afschuining van 1,4 m tussen straat- en Akerkhofgevel van 928118 toont de schil (rode baksteen) op de hoek; de gevel van stuk A is aan de noordkant (tegelblok) geschat.
Kosten: ~10,9k driehoeken (letters ~2,5k), 164 kB.

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Hoekpand vanaf Akerkhof: `?campos=-176.0,1.7,258.0&look=-192.0,6.5,249.0&fov=55`
- Stuk C (2-18) en hoek vanaf het noorden: `?campos=-198.074,1.877,221.943&look=-195.399,2.246,231.571&fov=52`
- Stuk A (America Today): `?campos=-210.096,2.074,192.87&look=-206.108,2.102,202.04&fov=49`
- Stuk B (Tres Bien): zie Mapillary 1752412214936918 (standpunt 2)
