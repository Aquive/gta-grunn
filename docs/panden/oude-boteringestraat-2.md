# Oude Boteringestraat, plak 2 (17, 19, 21, 23, 14 en 11)

Script `scripts/bake/oude-boteringestraat-2.mjs` → `public/models/oude-boteringestraat-2.glb`: zeven knopen
(`ob17-voor`, `ob17z-voor`, `ob19-voor`, `ob21-voor`, `ob23-voor`, `ob14-voor`, `ob11-voor`) op zes BAG-panden. ~19,2k driehoeken, 268 kB
(neon/letters ~4,2k), geen nieuwe materialen, dus geen extra draw calls. Rondes: 4 (drie volledige, één op standpunt 2 en 4).
Alle zes BAG-id's staan in `HERO_PANDEN`.

Oostwand (kijkt naar WZW) van noord naar zuid: 23, 21, 19, 17 (met zuidgevel aan de Rodeweeshuisstraat), 11. Westwand (kijkt naar ONO): 14.

## BAG ↔ gevel (gecontroleerd)

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `ob23-voor` | 0014100010938868 | 23 (rijksmonument 18615, 'Huis met de 13 tempels', ± 1710, rococo na 1756) | Zeven traveeën bruinrode baksteen, zandkleurige kozijnen met rode strekken, middenrisaliet met rococo-lijst, ovaal bovenlicht, dubbele stoep met hekken, acht consoles, schilddak met dakkapelband. **Gezien** (Commons 28215771, frontaal, 80 px/m op de BAG-breedte 15,2 m; kroonlijst 9,3 m tegen BAG 9,6); dak en schoorstenen uit Commons 51385873 |
| `ob21-voor` | 0014100010913443 | 21 (kantoor, 1939) | Smalle trapgevel oranjebruine baksteen, groot etalageraam, boogdeur, bakstenen balkonband, breed vijflichtsraam. **Gezien** (Commons 56998867, 100 px/m op 6,4 m; nok 13,25 m tegen BAG 13,2) |
| `ob19-voor` | 0014100010941656 | 19 (Van Swinderen Huys, gemeentelijk monument 1913, neogotiek; OSM conferentiecentrum) | Vier traveeën baksteen met zandsteen, dubbele voordeur, zandlopermotief-luiken, rozetten, boogfries, open galerij, hoekerkertjes, trapgevel met pinakels en middentorentje. **Gezien** (Commons 56998867, frontaal, 61,5 px/m op 10,2 m); top 21,6 m + spits tegen BAG 22,8 |
| `ob17-voor` | 0014100010934594 | 17 (The Dog's Bollocks; rijksmonument 486040, agentschap Nederlandsche Bank 1892, A. Salm) | Vier traveeën wit stuc/natuursteen met rode en gele baksteenvelden, boogramen, rondboogdeur met trap en hardstenen balustrade, twee topgevels. **Gezien** (Commons 28215764, schuin maar met vier gevelhoeken gerectificeerd, breedte 11,0 m = BAG) |
| `ob17z-voor` | idem | 17, zuidgevel (5,3 m, Rodeweeshuisstraat) | Baksteen met driehoekige topgevel, erker met drie ramen op de begane grond. **Gezien** op Commons 28215764 (rechts); ramen op de verdieping **geschat** |
| `ob14-voor` | 0014100010955910 | 14 (OSM Semsom, restaurant; BAG omvat ook Noorderhaven 63 en Poststraat 7c–7k aan de achterkant) | Wit onderstuk met donkere plint, drie verdiepingen donkere baksteen met witte omlijstingen, witte kroonlijst met blokjes. **Gezien** schuin (Mapillary 2020-05-23, 2020-06-22); raamindeling en deur **geschat** |
| `ob11-voor` | 0014100010906514 | 11 (OSM Essenza Home; 11a/11b = achterhuis) | Vier lagen donkerrode baksteen uit 1954 met twee boven elkaar uitkragende wit omlijste erkers en balkonhek, winkelpui met grijze band. **Gezien** schuin (Commons 51190604, Mapillary 2020); erkerbreedte en -plaats **geschat** |

Het BAG-pand 0014100010934594 (17) is een hoekpand: de noordzijde ligt tegen 19 aan (geen straatwand), de voorgevel (11,0 m) en de zuidgevel (5,3 m) zijn zichtbaar.
De BAG-indeling klopt met de foto's; de lange zijde (Poststraat 7c–7k) en de achterkant van 14 hebben geen foto en blijven de generator.

Niet gebakken: **Oude Boteringestraat 28 / Broerstraat 3a** (0014100010941651, Mr. Mofongo's Cocktail Bar & Distillery): geen enkele Mapillary-opname kijkt naar de gevel en er is geen Commons-foto; **Noorderhaven 63** (Dokjard) en **Poststraat 7c, 7d, 7f, 7g, 7h, 7k**: achter- en zijkanten van BAG 955910 zonder foto; **11a, 11b**: achterhuis van 11.

## Opschriften

Naam op de recentste foto; is die ouder dan de huidige OSM-vermelding, dan wint OSM (zie `docs/panden.md`).

| Pand | Naam | Bron | Besluit |
|---|---|---|---|
| 17 | The Dog's Bollocks | Commons 28215764 en Mapillary 2020: rond uithangbord met de bul (cream met oranje bul), groen Heineken-plaatje, donkere krijtbord-planken onder de ramen; OSM 2025 idem | uithangbord en naamplaten nagebouwd (cream letters op donker, slab); de stier **geschat** (vlak ovaal) |
| 14 | semsom | Mapillary 2020-06-08: teal letters, verticaal (gedraaid) op de witte gevel met een klein embleem erboven; 2020-05-23 stond er nog 'CHO' (andere zaak); OSM Semsom | 'semsom' verticaal in teal, embleem als schijf: gezien |
| 11 | Essenza Home | OSM; op de foto's alleen 'KLEUR KLEUR' (2013) | letters op de grijze band, kleur en vorm **geschat** |
| 19 | (geen) | Van Swinderen Huys: geen bord op de foto's | geen opschrift |
| 21 | (geen) | kantoor 1939 | geen opschrift |
| 23 | (geen) | monument, kantoren | geen opschrift |

## Bronnen

Beelden alleen in `.cache/panden/oude-boteringestraat-2/` en `.cache/mapillary/img/` (gitignored), nooit in het spel.

| Beeld | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 28215771](https://commons.wikimedia.org/?curid=28215771) | nr. 23 frontaal. Standpunt 1 | HenkvD, 2013 | CC BY-SA 3.0 nl |
| [Commons 51385873](https://commons.wikimedia.org/?curid=51385873) | nr. 23 en 21 schuin (dak, schoorstenen) | 2016 | CC BY-SA 4.0 |
| [Commons 56998867](https://commons.wikimedia.org/?curid=56998867) | 21, 19 en 17 frontaal. Standpunten 2 en (uitsnede) 21 | 2021 | CC BY-SA 4.0 |
| [Commons 28215764](https://commons.wikimedia.org/?curid=28215764) | nr. 17 schuin, gerectificeerd. Standpunt 3 | HenkvD, 2013 | CC BY-SA 3.0 nl |
| [Commons 51190604](https://commons.wikimedia.org/?curid=51190604) | nr. 11 en 9 schuin (KLEUR KLEUR, 2016). Standpunt 4 | 2016 | CC BY-SA 4.0 |
| [Commons 44260527](https://commons.wikimedia.org/?curid=44260527) | 19 en 17 schuin (alleen gekeken) | 2014 | CC BY-SA |
| Mapillary 320602202749787, 845642439683320, 2832011317049996 | 14 en 11 schuin vanaf de straat (nr. 14 'CHO'/'semsom'). Standpunt 5 (indeling) | 2020-05-23, 2020-06-22, 2020-06-08 | CC BY-SA 4.0 |
| Mapillary 760618624644005, 149798110449063, 1990200734460474, 2798077687110252, 2978220605780507, 783405395647846, 667518860711253, 676519273212352 | 19, 17, 21 (en 14) vanaf de straat: details van luiken, deur, uithangbord | 2018-09-04 – 2020-06-24 | CC BY-SA 4.0 |

## Maten: gezien vs geschat

- 23 (80 px/m = BAG 15,2 m): kroonlijst 9,3; benedenramen 1,7–5,0; bovenramen 6,1–8,5; deur 1,06–3,55; dakkapelband 9,55–10,55; dak naar nok 11,7 (geschat uit de schoorstenen).
- 21 (100 px/m = BAG 6,4 m): etalage 0,95–3,5; band 3,9–4,75; vijflichtsraam 4,85–6,95; kleine vensters 8,15–9,5 / 10,1; nok 13,3.
- 19 (61,5 px/m = BAG 10,2 m): deur 0,5–2,7; begane-grondramen 1,6–4,7; verdieping 6,4–9,15; boogfries 10,2–10,85; galerij 11,3–12,4; schouders 13,9 / 16,5 / 19,2; pinakels 16,0 / 18,5 / 21,4; torentje 21,5.
- 17 (rechtgetrokken foto, 70 px/m = BAG 11,0 m): plint 1,7; boogramen 1,95–5,1; waist 6,1; verdiepingsramen 6,65–9,65; kroonlijst 10,75; topgevels 14,0 en 14,9.
- 14 en 11: indeling en hoogtes geschat; 14: begane grond tot 4,5 (wit), kroonlijst 14,3; 11: erkers 5,0–7,2 en 8,0–10,2, dakrand 11,4.

## Kosten

19.194 driehoeken en 268 kB (zeven knopen), geen nieuwe materialen: +0 draw calls (de drie panden-BatchedMeshes).
Straatdek: plak 1 legde het straatdek al vast (`keperGeel`/`winkel`); niet gewijzigd.

## Standpunten

1 (23): frontale Commons-foto, camera 10,5 m van de gevel. 2 (19): uitsnede met grijze banden op 4:3, camera 14 m, fov 79.
3 (17): gerectificeerde uitsnede van Commons 28215764 (de camera staat aan de Rodeweeshuisstraat). 4 (11): Commons 51190604, camera aan de overkant.
5 (14 en 11): Mapillary uitsnede 14 vanaf de noordkant. Mapillary-poses wijken door de SfM-drift enkele meters af, daarom eigen standpunten.

```standpunten
1 foto:panden/oude-boteringestraat-2/ref/p1.jpg campos=-150.7,6.0,-15.04 look=-141.7,6.0,-20.44 fov=60
2 foto:panden/oude-boteringestraat-2/ref/p2.jpg campos=-143.0,11.4,3.42 look=-131.35,11.4,-4.38 fov=79
3 foto:panden/oude-boteringestraat-2/ref/p6.jpg campos=-130,1.7,16 look=-123.5,7.5,4 fov=65
4 foto:panden/oude-boteringestraat-2/ref/p7.jpg campos=-119.3,1.7,34.8 look=-110.3,6.5,30.4 fov=55
5 foto:panden/oude-boteringestraat-2/ref/p5.jpg campos=-113,1.7,24 look=-118.7,5,42.2 fov=50
```
