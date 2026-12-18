# Prioriteit: welke panden en straten eerst nabouwen

Gemaakt door `node scripts/prioriteer-panden.mjs` (pure scorelogica: `src/lib/pandPrioriteit.js`, test: `tests/pandPrioriteit.test.js`). Peildatum 2026-12-18. Uitvoer voor de wachtrij: `.cache/prioriteit/plakken.json` (gitignored, opnieuw te maken).

**Stand:** 2778 panden binnen de Diepenring met straat (279 zonder straat, 33 al klaar in `placements.json`), 2063 bakbaar (met foto), 694 wachten op foto, **394 plakken met foto** (+ ~161 plakken zodra de foto's er zijn) in 174 straten, 8 iconen op een aparte lijst.

## Werkwijze: per straat afwerken

1. Elk pand krijgt een **pandscore** (hieronder). Panden die al in `placements.json` staan zijn klaar en tellen niet mee.
2. Elk pand hoort bij **één straat**: de straat (of het plein) van zijn langste gevel, de voorgevel. Pleingevels wegen 1,25× zodat een hoekpand aan een plein bij het plein hoort. Pleinen tellen als straat.
3. De **straatscore** = som van de top-10 pandscores van de nog te bakken panden (zodat lange straten niet vanzelf winnen) + bonus: plein +60, gracht/singel/haven +25, voetgangersstraat +30, winkelstraat +40. Alleen panden mét foto tellen mee: wat niet gebakken kan worden, drijft de straat niet omhoog.
4. Straten worden op straatscore gesorteerd. Binnen een straat gaan **alle** bakbare panden (geen schuurtjes < 25 m²) in **straatvolgorde** (booglengte langs de wegen met die naam; pleinen rondom het midden) in **plakken van ~6 buren** (naam `p-<straat>-<n>`). Pas als de hele straat klaar is volgt de volgende.
5. **Iconen** (landmarks, Wikidata-gewicht ≥ 8, rijksmonumentale kerken/poorten/musea) staan niet in de plakken maar op de aparte lijst `iconen`; ook die net buiten de ring (≤ 300 m, bv. Sint-Jozefkathedraal) komen daar op. Losse topmonumenten in een laag scorende straat komen dus niet naar voren.
6. **Zonder foto** (geen Mapillary-beeld met selectiescore ≥ 15 en geen sterke Commons-foto: ≤ 8 m, of ≤ 40 m met de straatnaam in de bestandsnaam, of de Wikidata-afbeelding): niet in de wachtrij, wel in `wachtOpFoto` en in de tellingen hieronder.

## Pandscore (punten)

| Onderdeel | Regel |
|---|---|
| Monument | landmark +45; rijksmonument +30; gemeentelijk monument +12 |
| Cultuur | Wikidata-item +8 + 1.2×gewicht (max 26); bouwjaar ≤ 1700 +8, ≤ 1850 +5, ≤ 1940 +2; naam (BAG/OSM/Wikidata/monument) +4 |
| Winkels/horeca | per winkel +2, per horecazaak +1.5 (max 10) |
| Zichtbaarheid | aan een plein +12 (tegenover een plein, ≤ 50 m voor de gevel: +5); hoek +6; aan een gracht/kade +6; gevelbreedte (6 m → 0, tot +8); hoogte (8 m → 0, tot +5) |
| Drukte | aan een voetgangersstraat +8; buslijn ≤ 15 m +2; fietsroute ≤ 12 m +2; nabijheid iconen (Grote Markt, Vismarkt, Martinitoren/-kerk, Forum, Prinsenhof, Academiegebouw, station, Noorderplantsoen, ...) tot +10 (lineair tot 250 m) |
| Foto | per Mapillary-beeld +1 (max 6); Commons dichtbij +2 |

De bijdrage per onderdeel staat per pand in de code (`pandScore().delen`). De gewichten staan in `GEWICHT` en `STRAAT` bovenin `src/lib/pandPrioriteit.js`; daar stel je ze bij.

## Gezond-verstandcontrole

Doel: Prinsenhof, Academiegebouw, Sint-Jozefkathedraal, Pepergasthuis, de Oude Boteringestraat-monumenten, Ossenmarkt 5 en de Noorderhaven-pakhuizen moeten hoog eindigen (pandrang = plek van ~3000 panden; straatrang = plek van ~175 straten). Uitkomst (door het script berekend):

```
Prinsenhof: Prinsenhof (6060) score 106.1, pandrang 2/3057, straat Martinikerkhof (rang 13), icoon ja, foto ja
Academiegebouw: Academiegebouw (4755) score 116.9, pandrang 1/3057, straat Professorgang (rang 154), icoon ja, foto ja
Sint-Jozefkathedraal: Sint-Jozefkathedraal (0014100010941689) score 76, pandrang -/3057, straat - (rang -), icoon ja, foto ja
Pepergasthuis: Pepergasthuis (0014100010951589) score 57.1, pandrang 200/3057, straat Peperstraat (rang 10), icoon nee, foto ja
Pepergasthuis: Pepergasthuiskerk (0014100010956007) score 67.5, pandrang 71/3057, straat Peperstraat (rang 10), icoon nee, foto ja
Ossenmarkt 5: Huis met renaissancegevel (0014100010953479) score 72.3, pandrang 48/3057, straat Ossenmarkt (rang 12), icoon nee, foto ja
Oude Boteringestraat: 32 monumenten, beste pandrangen 53, 96, 105, 115, 153, 162
Noorderhaven: 29 monumenten, beste pandrangen 125, 158, 192, 247, 314, 325
```

Wat is bijgesteld na de eerste ronde, en waarom:

- **Landmark + BAG-pand** (Prinsenhof, Academiegebouw, Forum) kwamen dubbel in de lijst. Een BAG-pand waarvan het zwaartepunt in de landmark-footprint ligt (of andersom) gaat nu op in de landmark (één entry met beide id's); een landmark met rijksstatus telt het monumentpunt niet dubbel (zwaarste + 8).
- **Landmarks hebben geen gevelselectie** (geen Mapillary-picks): voor hen telt het aantal beelden ≤ 45 m van de footprint (grove schatting). Sint-Jozefkathedraal ligt ± 140 m buiten de Diepenring-polygoon; daarom de buffer van 300 m voor iconen.
- **Commons te mild**: alle foto's ≤ 25 m gaven bijna elk centrumpand "een foto" (3/4 bakbaar). Nu telt alleen ≤ 8 m of ≤ 40 m met de straatnaam in de bestandsnaam, plus de Wikidata-afbeelding (Ossenmarkt 5 heeft er een).
- **Plein** = straatnaam komt overeen met een benoemd plein uit `city.plazas` (de pleingevel-test alleen gaf Vismarkt/Ossenmarkt geen pleinbonus omdat daar een weg met die naam voor ligt).
- Noorderhaven en Oude Boteringestraat hebben veel monumenten maar geen plein-, winkel- of iconenpunten; hun beste panden staan op pandrang ~50–125 en de straten in de top 15. Dat is bewust: het zijn lange, gelijkmatige monumentenstraten, geen toppanden.

## Straten op volgorde

| # | Straat | Panden | Bakbaar (met foto) | Wacht op foto | Score | Plakken | Waarom | Belangrijkste panden |
|---|---|---|---|---|---|---|---|---|
| 1 | Vismarkt | 28 | 27 | 0 | 707.8 | 5 | 15 monumenten; plein, winkelstraat; top-10 = 607.8 | Vismarkt 14 (75.8); Pelsterdwarsstraat 7 e (66.6); Vismarkt 44 (62.9) |
| 2 | Poelestraat | 29 | 29 | 0 | 628.2 | 5 | 17 monumenten; voetgangersstraat, winkelstraat; top-10 = 558.2 | Poelestraat 14 (69); Nieuwe Markt 5 (64.7); Poelestraat 17 A (64.1) |
| 3 | Oude Kijk in 't Jatstraat | 48 | 29 | 19 | 627.3 | 5 | 28 monumenten; winkelstraat; top-10 = 587.3 | Mepschengasthuis (79.8); Oude Kijk in 't Jatstraat 19 (72.2); Hinckaertshuis (67.2) |
| 4 | Herestraat | 79 | 69 | 10 | 622.7 | 12 | 34 monumenten; voetgangersstraat, winkelstraat; top-10 = 552.7 | Tussen beide Markten 2 a (80.4); Herestraat 52 (78.6); Café Suisse (69.6) |
| 5 | Hoge der A | 30 | 30 | 0 | 606.2 | 5 | 19 monumenten; gracht; top-10 = 581.2 | Hoge der A 22 (66.6); Hoge der A 17 (60.5); Hoge der A 20 (59.9) |
| 6 | Poeleplein | 10 | 10 | 0 | 605.6 | 2 | 4 monumenten; plein; top-10 = 545.6 | Poelestraat 37 (84); Poelestraat 29 (72.7); Poelestraat 28, 28a, 28/1 en 28/2 (58.1) |
| 7 | Oude Boteringestraat | 44 | 44 | 0 | 604.3 | 7 | 32 monumenten; top-10 = 604.3 | Oude Boteringestraat 38 (72); Skins Cosmetics (65.1); Oude Boteringestraat 52 (64.5) |
| 8 | Zwanestraat | 39 | 20 | 19 | 584.8 | 3 | 20 monumenten; voetgangersstraat, winkelstraat; top-10 = 514.8 | Zwanestraat 47 ea, bedrijfspand met wonen (62.9); Zwanestraat 30 (61.9); Zwanestraat 28 (58.7) |
| 9 | Akerkhof | 32 | 31 | 1 | 583.6 | 5 | 20 monumenten; winkelstraat; top-10 = 543.6 | Claudia Sträter (68.1); Akerkhof 13 (63.2); 11-48 Dental Wellness (58.9) |
| 10 | Peperstraat | 23 | 23 | 0 | 578 | 4 | 9 monumenten; voetgangersstraat; top-10 = 548 | Pepergasthuiskerk (67.5); Peperstraat 11 (61.5); Peperstraat 15 (60.1) |
| 11 | Brugstraat | 26 | 26 | 0 | 569 | 4 | 15 monumenten; top-10 = 569 | Gotisch Huis (74.8); Brugstraat 8 (66.8); Broodje van Eigen Deeg (64.4) |
| 12 | Ossenmarkt | 12 | 12 | 0 | 547.5 | 2 | 7 monumenten; plein; top-10 = 487.5 | Huis met renaissancegevel (72.3); Sichtermanhuis (67.6); Ossenmarkt 7 (62.4) |
| 13 | Martinikerkhof | 15 | 14 | 0 | 545.9 | 2 | 10 monumenten; top-10 = 545.9 | Feithhuis (81.1); Martinikerkhof 28 (63.1); Martinikerkhof 24 (59.6) |
| 14 | Oosterstraat | 43 | 43 | 0 | 534.6 | 7 | 22 monumenten; winkelstraat; top-10 = 494.6 | Oosterstraat 53 (57.9); Oosterstraat 51 (54.4); Oosterstraat 59 A (52.9) |
| 15 | Noorderhaven | 63 | 60 | 3 | 525.7 | 10 | 29 monumenten; top-10 = 525.7 | Hoge der A 37, 37a (62.8); Café de Sleutel (59.8); Noorderhaven 64 A (57.4) |
| 16 | Hardewikerstraat | 26 | 21 | 5 | 516.2 | 4 | 17 monumenten; top-10 = 516.2 | Oude Boteringestraat 73 (66.7); Oude Boteringestraat 71, 71a (63.4); Corneliagasthuis (62.9) |
| 17 | Turfsingel | 49 | 44 | 5 | 506.4 | 7 | 18 monumenten; top-10 = 506.4 | Oude Ebbingestraat 91 (65.2); Turfsingel 41 (52.3); Turfsingel 24 (52.3) |
| 18 | Gedempte Zuiderdiep | 92 | 92 | 0 | 503.1 | 15 | 32 monumenten; top-10 = 503.1 | Gedempte Zuiderdiep 17 (64.8); Four Rose's (61.8); Gedempte Zuiderdiep 40 (55.9) |
| 19 | Oude Ebbingestraat | 49 | 49 | 0 | 493.4 | 8 | 23 monumenten; winkelstraat; top-10 = 453.4 | Plato Groningen (55.2); Jacobijnerklooster (55); Used Products (54.7) |
| 20 | Lage der A | 32 | 31 | 1 | 489 | 5 | 17 monumenten; gracht; top-10 = 464 | Kranepoort (52.8); Lage der A 17 (49.6); Lage der A 18 (49.5) |
| 21 | Westerkade | 26 | 23 | 3 | 483.6 | 4 | 7 monumenten; plein; top-10 = 423.6 | Westerkade 15, Pakhuis Bremen (52.8); McDonald's (47.3); Westerkade 16, Pakhuis Volharding (45.2) |
| 22 | Munnekeholm | 13 | 13 | 0 | 480.8 | 2 | 9 monumenten; top-10 = 480.8 | monument in het postkantoor (76.6); Aduardergasthuis (69.2); Munnekeholm 10 (56.7) |
| 23 | Pelsterstraat | 33 | 33 | 0 | 480.2 | 6 | 11 monumenten; top-10 = 480.2 | Vismarkt 20 (64.5); Voormalige Rijks hogere burgerschool (R.H.B.S) (62.2); Pelstergasthuiskerk (61.8) |
| 24 | Folkingestraat | 59 | 56 | 0 | 462.1 | 9 | 21 monumenten; winkelstraat; top-10 = 422.1 | Vismarkt 56 (56.7); Folkingestraat 7 (55.3); Synagoge Groningen (50.9) |
| 25 | Gelkingestraat | 32 | 31 | 1 | 462 | 5 | 16 monumenten; top-10 = 462 | Drie Gezusters (66.1); Gelkingestraat 33 (57.5); Gelkingestraat 25 A (52) |
| 26 | Stationsstraat | 15 | 15 | 0 | 458.3 | 3 | 10 monumenten; top-10 = 458.3 | Stationsstraat 11 (58.1); Zuiderkerk (57.3); Coehoornsingel 117 (55.3) |
| 27 | Visserstraat | 53 | 32 | 21 | 455 | 5 | 12 monumenten; top-10 = 455 | Zeylsgasthuis (74.2); Hoge der A 35, 35a (59.8); Wytzes- of Schoonbeeksgasthuis (59.1) |
| 28 | Carolieweg | 26 | 22 | 4 | 434.8 | 4 | 6 monumenten; voetgangersstraat, winkelstraat; top-10 = 364.8 | Carolieweg 33 A (64.6); Looks for Tall (48); Oosterstraat 55, bedrijfspand (43.3) |
| 29 | Grote Markt | 20 | 6 | 0 | 433.3 | 1 | 16 monumenten; plein; top-6 = 373.3 | Martinikerkhof 2 (80.8); Oude Boteringestraat 1 (61.2); Oosterstraat 1 (60.1) |
| 30 | Marktstraat | 22 | 19 | 3 | 426.7 | 3 | 9 monumenten; top-10 = 426.7 | Marktstraat 17 (54.9); Marktstraat 19 (54.6); Marktstraat 13 (53.3) |
| 31 | Haddingestraat | 41 | 23 | 18 | 425.4 | 4 | 15 monumenten; top-10 = 425.4 | Vismarkt 40 (76.3); Lutherse Kerk (67.3); Vismarkt 42 (66.4) |
| 32 | Guldenstraat | 14 | 14 | 0 | 424.8 | 2 | 5 monumenten; winkelstraat; top-10 = 384.8 | Guldenstraat 42/1 en Zwanestraat 2 (64.6); Guldenstraat 2 (51.7); Guldenstraat 20 en 22, vml. bedrijfspand Geubels (48.6) |
| 33 | Donkersgang | 9 | 9 | 0 | 419.1 | 2 | 5 monumenten; voetgangersstraat; top-9 = 389.1 | Oosterstraat 29 (75.8); Oosterstraat 31 (64.5); Oosterstraat 33 (61.1) |
| 34 | Lutkenieuwstraat | 25 | 19 | 6 | 405.9 | 3 | 7 monumenten; top-10 = 405.9 | Turftorenstraat 28 (67.4); Akerkhof 49 (61.4); Turftorenstraat 26 (59.4) |
| 35 | Schoolstraat | 17 | 9 | 8 | 405.5 | 2 | 4 monumenten; voetgangersstraat; top-9 = 375.5 | Schoolstraat 4 (69.2); Schoolstraat 11 5 (64.1); Schoolstraat 13 (64.1) |
| 36 | Spilsluizen | 24 | 24 | 0 | 382.1 | 4 | 9 monumenten; top-10 = 382.1 | Spilsluizen 7 (51.4); Spilsluizen 5 (50.1); Spilsluizen 30 (49) |
| 37 | Turftorenstraat | 30 | 30 | 0 | 380.4 | 5 | 10 monumenten; top-10 = 380.4 | Turftorenstraat 8 (55.9); BY Turftorenstraat 13, Groningen (46.7); Turftorenstraat 13 (46.6) |
| 38 | Akerkstraat | 24 | 24 | 0 | 372.5 | 4 | 6 monumenten; top-10 = 372.5 | Armhuiszitten Convent (70.1); Akerkhof 29 (57.5); Akerkstraat 2 (50.1) |
| 39 | Stoeldraaierstraat | 11 | 11 | 0 | 370.1 | 2 | 6 monumenten; winkelstraat; top-10 = 330.1 | Stoeldraaierstraat 2-70 + Akerkhof 7 (48.6); Stoeldraaierstraat 25 + Soephuisstraatje 18 (46.9); Stoeldraaierstraat 2-70 + Akerkhof 7 (46.9) |
| 40 | Westersingel | 50 | 48 | 2 | 369.4 | 8 | 14 monumenten; top-10 = 369.4 | Westersingel 19 3 (45.2); Westersingel 34 (44.4); Westersingel 31 (43.8) |
| 41 | Grote Kromme Elleboog | 17 | 17 | 0 | 367.3 | 3 | 8 monumenten; top-10 = 367.3 | Grote Kromme Elleboog 15 (59.1); Grote Kromme Elleboog 6 A (55.4); Oude Kijk in "t Jatstraat 2 (41.5) |
| 42 | Lopendediep | 16 | 8 | 8 | 360 | 1 | 6 monumenten; top-8 = 360 | Boteringepoort (78.5); Lopendediep 1 (62.9); Lopendediep 8 c (55.6) |
| 43 | Nieuwstad | 43 | 9 | 34 | 347.5 | 2 | 4 monumenten; voetgangersstraat; top-9 = 317.5 | Pelstergasthuis (72.2); Rabbinaatshuis (65); Zuiderbewaarschool (De Pinksterbloem) (58.2) |
| 44 | Waagstraat | 10 | 10 | 0 | 342.9 | 2 | voetgangersstraat; top-10 = 312.9 | Caffelo (42.2); Payt (42.2); Van Dalen Cigars (33) |
| 45 | Schoolholm | 34 | 33 | 1 | 341.9 | 6 | 9 monumenten; top-10 = 341.9 | Jan Tuin Centrum (76.3); Schoolholm 8, 8a en 8b (36.5); Schoolholm 6 + poortje (32) |
| 46 | Uurwerkersplein | 5 | 5 | 0 | 336.5 | 1 | 2 monumenten; plein; top-5 = 276.5 | Turftorenstraat 7 (80.2); Uurwerkersgang 9 (62.4); De Uurwerker (56.4) |
| 47 | Koude Gat | 6 | 6 | 0 | 335.6 | 1 | 4 monumenten; voetgangersstraat; top-6 = 305.6 | Vismarkt 12 1 (70.6); Vismarkt 6 (62.1); Herestraat 9, winkel/woonhuis (57) |
| 48 | Hofstraat | 31 | 31 | 0 | 334.7 | 5 | 9 monumenten; top-10 = 334.7 | Hofstraat 36 (49.5); Hofstraat 21 en Sint Walburgstraat 24, school (37.1); Oude Ebbingestraat 75 en Hofstraat 1 (34.3) |
| 49 | Burchtstraat | 17 | 16 | 1 | 322.9 | 3 | 6 monumenten; top-10 = 322.9 | Café Knarie (62.9); Oosterstraat 67, herenhuis (49.9); Gedempte Zuiderdiep 15 (48.8) |
| 50 | Singelstraat | 9 | 8 | 1 | 319.7 | 1 | 3 monumenten; top-8 = 319.7 | Provinciehuis Groningen (74.5); Martinikerkhof 14 (73.9); GRID Grafisch Museum Groningen (69.4) |
| 51 | Muurstraat | 20 | 15 | 5 | 303.5 | 3 | 5 monumenten; top-10 = 303.5 | Oude Boteringestraat 72 (64.8); Muurstraat 12 (47.2); Muurstraat 1, woonhuis (37.6) |
| 52 | Kleine der A | 8 | 8 | 0 | 297.2 | 1 | 6 monumenten; top-8 = 297.2 | Brugstraat 30 (65.5); Kleine der A 4 (45.9); Kleine der A 3 (45.1) |
| 53 | Papengang | 10 | 7 | 3 | 296 | 1 | 7 monumenten; voetgangersstraat; top-7 = 266 | Peperstraat 21 (71.4); Oosterstraat 36 en Papengang 1 (45); Peperstraat 23 en Papengang 9 (41.7) |
| 54 | Rodeweeshuisstraat | 8 | 8 | 0 | 294.3 | 1 | 4 monumenten; top-8 = 294.3 | Rode Weeshuis, straatzijde (63.5); Oude Boteringestr. 13, Rodeweeshuisstr. 12, bankgebouw met… (45.4); Oude Ebbingestraat 20 + Rodeweeshuisstraat 1, 3, 5 (42.8) |
| 55 | Grote Leliestraat | 60 | 54 | 6 | 290.3 | 9 | 11 monumenten; top-10 = 290.3 | Pieternellagasthuis (59.1); Sint Martinusgasthuis, Grote Leliestraat 23/1 e.a. (29); Sint Martinusgasthuis, Grote Leliestraat 23/1 e.a. (29) |
| 56 | Sint Walburgstraat | 9 | 9 | 0 | 287.3 | 2 | 5 monumenten; top-9 = 287.3 | Sint Walburgstraat 1 (57.7); Hofstraat 21 en Sint Walburgstraat 24, school (45.6); Sint Walburgstraat 9 (38.2) |
| 57 | Turfstraat | 17 | 17 | 0 | 286.9 | 3 | 4 monumenten; top-10 = 286.9 | Turfsingel 45 (65.8); Turfstraat 9 (37.1); Turfstraat 2 (33.1) |
| 58 | Butjesstraat | 13 | 13 | 0 | 263.8 | 2 | 3 monumenten; top-10 = 263.8 | Oude Ebbingestraat 52 (49.8); Oude Ebbingestraat 50, woonhuis (40.1); Oude Boteringestraat 47 en Butjesstraat 12 (38) |
| 59 | Astraat | 15 | 15 | 0 | 259 | 3 | 7 monumenten; top-10 = 259 | Groninger Friethuys (43.2); Astraat 7, winkelwoonhuis (30.2); Astraat 19, winkel met bovenwoning (29.1) |
| 60 | Hoogstraatje | 9 | 4 | 5 | 253.5 | 1 | 3 monumenten; voetgangersstraat; top-4 = 223.5 | Herestraat 40 (73.6); Gelkingestraat 21 (67.2); Paterskerk (44.1) |
| 61 | Kerkplein | 3 | 3 | 0 | 253.3 | 1 | 3 monumenten; plein; top-3 = 193.3 | Doopsgezinde kerk (70.6); Ginyson Presentatie Specialisten (61.7); Oude Boteringestraat 31 (61) |
| 62 | Nieuwe Kijk in 't Jatstraat | 39 | 33 | 6 | 252.8 | 6 | 5 monumenten; top-10 = 252.8 | Nieuwe Kijk in 't Jatstraat 12 (45.1); Nieuwe Kijk in 't Jatstraat 8 (41.6); Nieuwe Kijk in "t Jatstraat 3, vml. ambachtsschool (33.6) |
| 63 | Kattenhage | 10 | 7 | 3 | 241 | 1 | 4 monumenten; top-7 = 241 | Kattenhage 2 (65.7); Aaffien Olthofsgasthuis (65.4); Aaffien Olthofsgasthuis (34.4) |
| 64 | Nieuwe Ebbingestraat | 15 | 14 | 1 | 240.9 | 2 | 5 monumenten; top-10 = 240.9 | Nieuwe Ebbingestraat 2 (64.2); Nieuwe Ebbingestraat 6, winkel/woonhuis (31.3); Nieuwe Ebbingestraat 18, bedrijfspand met wonen (30.8) |
| 65 | Broerstraat | 5 | 5 | 0 | 238.2 | 1 | 3 monumenten; top-5 = 238.2 | Calmershuis (85.8); Oude Boteringestraat 26 (52.6); Broerstraat 1 (40.7) |
| 66 | Schuitendiep | 18 | 15 | 3 | 216.4 | 3 | 2 monumenten; top-10 = 216.4 | Schuitendiep 9 (45.7); Bikes in Groningen (33.6); Schuitendiep 11 (28.1) |
| 67 | Westerhavenstraat | 40 | 37 | 3 | 215 | 6 | 5 monumenten; top-10 = 215 | Astraat 14 (38.5); Pims Fietsen (27.6); Westerhavenstraat 4 (27.2) |
| 68 | Hoekstraat | 39 | 10 | 29 | 214 | 2 | 8 monumenten; top-10 = 214 | Oude Kijk in "t Jatstraat 58 (42.9); Noorderhaven 38 + Hoekstraat 29 (38.9); Vijfde Drift Noorderhaven 1, 1a; Hoekstraat 41, 43 (27.3) |
| 69 | Rectorsgang | 3 | 3 | 0 | 209.7 | 1 | 3 monumenten; voetgangersstraat; top-3 = 179.7 | Oude Kijk in 't Jatstraat 9 (74.2); Oude Kijk in "t Jatstraat 7 (nu: 5 links) (53); Zwanestraat 33, vm. universiteitsbibliotheek (52.5) |
| 70 | De Laan | 21 | 13 | 8 | 209.1 | 2 | 2 monumenten; top-10 = 209.1 | Visserstraat 66 (45.3); Jacob en Annagasthuis (31.1); De Laan 26a t/m 26g (25.2) |
| 71 | Ganzevoortsingel | 41 | 30 | 11 | 206.1 | 5 | 6 monumenten; top-10 = 206.1 | Ganzevoortsingel 59, 59a (39.9); Ganzevoortsingel 61 (26.9); Ganzevoortsingel 57, woonhuis (26.2) |
| 72 | Kleine Pelsterstraat | 8 | 8 | 0 | 204.9 | 1 | 3 monumenten; top-8 = 204.9 | Herestraat 69 (67.6); Kleine Pelsterstraat 5 (31.1); Franky Brown Vintage (26.8) |
| 73 | Bruine Ruiterstraat | 9 | 9 | 0 | 200.8 | 2 | 3 monumenten; top-9 = 200.8 | Ged. Zuiderdiep 31, Herestr. 83-83a, Bruine Ruiterstr. 2, De Faun… (46.2); Bruine Ruiterstraat 10 (44.7); De Faun (41.2) |
| 74 | Reitemakersrijge | 18 | 11 | 7 | 195.7 | 2 | top-10 = 195.7 | Academie van Bouwkunst (37.8); Reitemakersrijge 13, 13-1, 13-10, 13-100, 13-101, 13-102, 13-103, 13-104, 13-105, 13-106, 13-107, 13-108, 13-109, 13-11, 13-110, 13-111, 13-112, 13-113, 13-114, 13-115, 13-116, 13-117, 13-118, 13-119, 13-12, 13-120, 13-121, 13-122, 13-123, 13-124, 13-125, 13-126, 13-127, 13-128, 13-129, 13-13, 13-130, 13-131, 13-132, 13-133, 13-134, 13-135, 13-136, 13-137, 13-138, 13-139, 13-14, 13-140, 13-141, 13-142, 13-143, 13-144, 13-145, 13-146, 13-147, 13-148, 13-149, 13-15, 13-150, 13-151, 13-152, 13-153, 13-154, 13-155, 13-156, 13-157, 13-158, 13-159, 13-16, 13-160, 13-161, 13-162, 13-163, 13-164, 13-165, 13-166, 13-167, 13-168, 13-169, 13-17, 13-170, 13-171, 13-172, 13-173, 13-174, 13-175, 13-176, 13-177, 13-178, 13-179, 13-18, 13-180, 13-181, 13-182, 13-183, 13-184, 13-185, 13-186, 13-187, 13-188, 13-189, 13-19, 13-190, 13-191, 13-192, 13-193, 13-194, 13-195, 13-195a, 13-196, 13-197, 13-198, 13-199, 13-2, 13-20, 13-200, 13-21, 13-22, 13-23, 13-24, 13-25, 13-26, 13-27, 13-28, 13-29, 13-3, 13-30, 13-31, 13-32, 13-33, 13-34, 13-35, 13-36, 13-37, 13-38, 13-39, 13-4, 13-40, 13-41, 13-42, 13-43, 13-44, 13-45, 13-46, 13-47, 13-48, 13-49, 13-5, 13-50, 13-51, 13-52, 13-53, 13-54, 13-55, 13-56, 13-57, 13-58, 13-59, 13-6, 13-60, 13-61, 13-62, 13-63, 13-64, 13-65, 13-66, 13-67, 13-68, 13-69, 13-7, 13-70, 13-71, 13-72, 13-73, 13-74, 13-75, 13-76, 13-77, 13-78, 13-79, 13-8, 13-80, 13-81, 13-82, 13-83, 13-84, 13-85, 13-86, 13-87, 13-88, 13-89, 13-9, 13-90, 13-91, 13-92, 13-93, 13-94, 13-95, 13-96, 13-97, 13-98, 13-99, 13b; Schuitemakersstraat 2-1, 2-11, 2-12, 2-13, 2-2, 2-21, 2-22, 2-23, 2-24, 2-3, 2-31, 2-32, 2-33, 2-34, 2-41, 2-42, 2-43, 2-44, 2-51, 2-52, 2-53, 2-54 (33.5); Reitemakersrijge 6-35, 6-36, 6-37, 6-38, 6-39, 6-40, 6-41, 6e (19.4) |
| 75 | Pottebakkersrijge | 17 | 7 | 10 | 195.6 | 1 | 4 monumenten; gracht; top-7 = 170.6 | Astraat 2, woonhuis (46.6); Pottebakkersrijge 2 (31.8); Westerhavenstraat 40; Pottebakkersrijge 21 (26.5) |
| 76 | Weeshuisgang | 8 | 5 | 3 | 193.4 | 1 | 4 monumenten; top-5 = 193.4 | Olde Convent (75.1); Rodeweeshuisstraat 11, vm. hypotheekbank (40.1); Oude Ebbingestraat 32, 32-1, 32a, 32b en 32c (34.3) |
| 77 | Nieuwe Boteringestraat | 8 | 5 | 3 | 191.2 | 1 | 3 monumenten; top-5 = 191.2 | Guyotplein 1 (65.8); Nieuwe Boteringestraat 24 (47.7); Ossenmarkt 1, Nieuwe Boteringestraat 1 e.a. (32.5) |
| 78 | Kleine Leliestraat | 20 | 20 | 0 | 188.4 | 3 | 3 monumenten; top-10 = 188.4 | Nieuwe Kijk in "t Jatstraat 23 ea (43.1); Kleine Leliestraat 5, woonhuis (31.9); Kleine Leliestraat 12, woonhuis (29.2) |
| 79 | 1e Drift Ged. Zuiderdiep | 8 | 5 | 3 | 187.5 | 1 | 5 monumenten; top-5 = 187.5 | Gedempte Zuiderdiep 24 (60.5); Herestraat 88 (47.9); Gedempte Zuiderdiep 26 (36.2) |
| 80 | Havenstraat | 18 | 15 | 3 | 183 | 3 | 4 monumenten; top-10 = 183 | Zoutstraat 15-aa, 15-ab, 17-1, 17-2, 17-3, 17-4, 17-5, 17-6, 17-7, 17-8 (44.9); Noorderhaven 35, woonhuis (41.7); Grote Leliestraat 34, Pieternella Gasthuis (28) |
| 81 | Helmsgang | 4 | 3 | 1 | 182.4 | 1 | 1 monument; voetgangersstraat; top-3 = 152.4 | Oosterstraat 11 (79.1); Multea Choice (38.3); Yummy Gyros (35) |
| 82 | Achter de Muur | 7 | 5 | 2 | 179.8 | 1 | voetgangersstraat; top-5 = 149.8 | Stadtlander (39.8); 0014100022188606 (31); Café Poolcenter (29.4) |
| 83 | Aweg | 11 | 10 | 1 | 179.2 | 2 | top-10 = 179.2 | mobilefix (26.9); Torenbeek schoenen (24.8); Aweg 6, 6a (24.4) |
| 84 | Verlengde Visserstraat | 10 | 9 | 1 | 177.8 | 2 | 2 monumenten; top-9 = 177.8 | Lage der A 33 / Verlengde Visserstraat 2 (37.1); Lage der A 33 / Verlengde Visserstraat 2 (25.4); Issam Scissors (23.7) |
| 85 | Tweede Drift Spilsluizen | 7 | 7 | 0 | 176 | 1 | 4 monumenten; top-7 = 176 | Hardewikerstraat 29 (55.5); Hardewikerstraat 31 (50.7); Spilsluizen 22 en Tweede Drift Spilsluizen 6 (24.8) |
| 86 | Praediniussingel | 14 | 10 | 4 | 171.7 | 2 | 2 monumenten; top-10 = 171.7 | Praediniussingel 35, Groningen (52.5); Praediniussingel 37, Groningen (52.3); Praediniussingel 39, 39a (11.1) |
| 87 | Nieuwe Markt | 4 | 2 | 2 | 164.5 | 1 | 2 monumenten; plein; top-2 = 104.5 | Poelestraat 30, vm. bioscoop (63.3); Nieuwe Markt 23 (41.2) |
| 88 | Bleekveld | 35 | 6 | 29 | 163.8 | 1 | voetgangersstraat; top-6 = 133.8 | Turfsingel 58, 58a, 58b, 58c, 58d, 58e (30.8); Bleekveld 33-40 (28.1); Walstraat 26, 26a, 26b (27.8) |
| 89 | Museumstraat | 8 | 7 | 1 | 163.4 | 1 | 2 monumenten; top-7 = 163.4 | Oude Groninger Museum (65.8); Museumstraat 2, woonhuis (23); Museumstraat 4, 4-1, 4-2, 4a, 5, 5a, 5b, 5c, 6, 6a, 6c (22.8) |
| 90 | Ubbo Emmiusstraat | 4 | 4 | 0 | 154 | 1 | 1 monument; top-4 = 154 | Gemeentewerken (Dienst RO/EZ) (65.5); gedenkteken Ben Ali Libi (34.6); Geldmaat (32.5) |
| 91 | Westerbinnensingel | 46 | 8 | 38 | 151.4 | 1 | 14 monumenten; top-8 = 151.4 | Westelijke Bewaarschool (St. Monument & Materiaal) (65.4); Astraat 13, bedrijfspand met wonen (37.5); Westerbinnensingel 1; Astraat 11 (22.7) |
| 92 | Tussen beide Markten | 2 | 2 | 0 | 150.4 | 1 | 1 monument; voetgangersstraat; top-2 = 120.4 | Tussen beide Markten 4 a 2 (78.2); Tussen beide Markten 1-47 (42.2) |
| 93 | Bentelaarsgang | 5 | 3 | 2 | 149 | 1 | 3 monumenten; voetgangersstraat; top-3 = 119 | Oosterstraat 25, woonhuis (54.7); Klup de Dag (42.6); G&W Gezondheidswinkel (21.7) |
| 94 | Jacobijnerstraat | 5 | 3 | 2 | 148.9 | 1 | 4 monumenten; top-3 = 148.9 | Oude Ebbingestraat 39 (59.7); Oude Ebbingestraat 25 (44.7); Jacobijnerstraat 12 (44.5) |
| 95 | Uurwerkersgang | 8 | 7 | 1 | 147.7 | 1 | top-7 = 147.7 | PS (42); Uurwerkersgang 10a (25.4); Uurwerkersgang 3 (18.8) |
| 96 | Engelenpoortje | 2 | 2 | 0 | 145.4 | 1 | 1 monument; voetgangersstraat; top-2 = 115.4 | Pachamama (75.1); Poelestraat 14a; Engelenpoortje 2 (40.3) |
| 97 | Haddingedwarsstraat | 10 | 9 | 0 | 144.9 | 2 | 1 monument; top-9 = 144.9 | Simsalabim (37); Tapasco (19.6); Haddingedwarsstraat 2a, 2b, 2c, 2d, 2e (15.9) |
| 98 | Poststraat | 6 | 3 | 3 | 143.8 | 1 | 3 monumenten; top-3 = 143.8 | Poststraat 2 (57.3); Oude Boteringestraat 10 en Poststraat 5 (48.7); Rölinggebouw (37.8) |
| 99 | Kwinkenplein | 2 | 2 | 0 | 142.2 | 1 | plein; top-2 = 82.2 | Bommen Berend (49.2); NewFysic (33) |
| 100 | Kruitstraat | 2 | 2 | 0 | 141.2 | 1 | 2 monumenten; top-2 = 141.2 | Stadsschouwburg (70.9); Praedinius Gymnasium (70.3) |
| 101 | Burengang | 3 | 3 | 0 | 139.9 | 1 | 1 monument; voetgangersstraat; top-3 = 109.9 | Guldenstraat 4 (49.7); JD Sports (39.3); Guldenstraat 6 (20.9) |
| 102 | Zeilsgang | 5 | 2 | 3 | 134.4 | 1 | 2 monumenten; voetgangersstraat; top-2 = 104.4 | Pakhuis Amsterdam (74.4); Visserstraat 49 (30) |
| 103 | Kleine Gelkingestraat | 6 | 5 | 1 | 130.2 | 1 | 1 monument; top-5 = 130.2 | Burchtstraat 2 (39.6); Stardust (33.7); Revista (28) |
| 104 | Raamstraat | 13 | 11 | 2 | 128.2 | 2 | 4 monumenten; top-10 = 128.2 | Herestraat 109, bedrijfspand (34.4); Herestraat 105/107, bedrijfspand met wonen (24.3); Herestraat 101, winkel met bovenwoning (18) |
| 105 | Boterdiep | 9 | 8 | 1 | 127.3 | 1 | top-8 = 127.3 | Boterdiep 14-9; Nieuwe Ebbingestraat 44-14 (22.4); Boterdiep 14-6, 14b, 14c, 14d, 14e, 14f, 14g (21.7); Boterdiep 14 (21) |
| 106 | Stalstraat | 4 | 4 | 0 | 126.7 | 1 | 2 monumenten; top-4 = 126.7 | Oude Boteringestraat 5, bedrijfspand (45.5); Oude Boteringestraat 7, bedrijfspand met wonen (43.1); Stalstraat 2-aa, 2b, 2c (20.1) |
| 107 | Zoutstraat | 24 | 24 | 0 | 126 | 4 | 2 monumenten; top-10 = 126 | Zoutstraat 16 (41.2); Noorderhaven 41 + Zoutstraat 1 (29.1); Zoutstraat 3, 5, 5a, 5b, 5c, 7, 7a, 7b, 9, 9a (11.8) |
| 108 | Blekerstraat | 15 | 14 | 1 | 125.4 | 2 | top-10 = 125.4 | Westersingel 22 (19.9); Blekerstraat 10 (14.4); 0014100010918024 (14.3) |
| 109 | Torenstraat | 19 | 5 | 14 | 124.2 | 1 | 3 monumenten; top-5 = 124.2 | Gedempte Zuiderdiep 141, winkelwoonhuis (42); Schoolholm 37, 37a, 37b (27.7); Gedempte Zuiderdiep 137 (24.2) |
| 110 | Walstraat | 20 | 6 | 14 | 122 | 1 | top-6 = 122 | Walstraat 2 (24); VRIJDAG kunstencentrum (23.9); Turfsingel 64, 64a, 64b (20.7) |
| 111 | Reitdiepskade | 5 | 5 | 0 | 119.7 | 1 | 4 monumenten; top-5 = 119.7 | Westersingel 55-93 (oneven), Westersingelflat (38); Reitdiepskade 3, woonhuis (25.8); Reitdiepskade 4, woonhuis (25.4) |
| 112 | Gasthuisstraatje | 3 | 3 | 0 | 114.6 | 1 | 2 monumenten; top-3 = 114.6 | Jacob en Annagasthuis (72.1); Gasthuis Ketelaar-Bos (35.9); Gasthuisstraatje 3 (6.6) |
| 113 | Pelsterdwarsstraat | 4 | 3 | 1 | 113.5 | 1 | 1 monument; top-3 = 113.5 | Winkelmagazijn met bovenwoning (67.8); Pelsterstraat 15 (30); Pelsterdwarsstraat 11 (15.7) |
| 114 | Harmonieplein | 2 | 1 | 1 | 112.8 | 1 | 1 monument; plein; top-1 = 52.8 | 0014100010918328 (52.8) |
| 115 | Spoormakersgang | 2 | 2 | 0 | 109.9 | 1 | 1 monument; voetgangersstraat; top-2 = 79.9 | Pelsterstraat 12 , woonhuis (47.6); Pelsterstraat 10, 10-1, 10a (32.3) |
| 116 | Pot- en Pannengang | 2 | 1 | 1 | 109.7 | 1 | 1 monument; voetgangersstraat; top-1 = 79.7 | Pakhuis Hamburg (79.7) |
| 117 | Egyptengang | 4 | 1 | 3 | 109.5 | 1 | 1 monument; voetgangersstraat; top-1 = 79.5 | Latteringe Gasthuis (79.5) |
| 118 | Schuitemakersstraat | 15 | 5 | 10 | 109 | 1 | top-5 = 109 | Lente Verswaren (37); Schuitemakersstraat 19, 19a (25.5); Schuitemakersstraat 17 (20.5) |
| 119 | Pausgang | 4 | 3 | 1 | 108.5 | 1 | 3 monumenten; top-3 = 108.5 | Oude Boteringestraat 63 (59.2); Pausgang 6 (35); Pausgang 1-41 (14.3) |
| 120 | Kleine Kromme Elleboog | 9 | 2 | 7 | 104.8 | 1 | 2 monumenten; voetgangersstraat; top-2 = 74.8 | Turftorenstraat 1/1a, woonhuis (57.3); Kleine Kromme Elleboog 20, 20a, 20b, 20c, 20d; Munnekeholm 3a (17.5) |
| 121 | Entensgang | 3 | 2 | 1 | 104.4 | 1 | 1 monument; voetgangersstraat; top-2 = 74.4 | Gelkingestraat 29, woonhuis (41.9); Junia Schaartje (32.5) |
| 122 | Sieboldsgang | 2 | 2 | 0 | 100.7 | 1 | 1 monument; voetgangersstraat; top-2 = 70.7 | Gelkingestraat 37 (45.1); Smooth Sailing Tattoo (25.6) |
| 123 | Bibliotheekgang | 4 | 2 | 2 | 98.8 | 1 | 1 monument; voetgangersstraat; top-2 = 68.8 | Yankees Streetfood (39.3); Zwanestraat 27, 27a (29.5) |
| 124 | Zuiderkuipen | 6 | 6 | 0 | 98.3 | 1 | 1 monument; top-6 = 98.3 | Academie Minerva (28.6); Zuiderkuipen 18 (27.3); Zuiderkuipen 1-7 (13.5) |
| 125 | De Hooze | 1 | 1 | 0 | 97.4 | 1 | 1 monument; voetgangersstraat; top-1 = 67.4 | Martinikerkhof 9 (67.4) |
| 126 | 't Klooster | 7 | 4 | 3 | 97.3 | 1 | 1 monument; top-4 = 97.3 | 0014100010941654 (31.1); "t Klooster 2, Pakhuis Insulinde (30.2); 't Klooster 4-12 (19.9) |
| 127 | Speldemakersgang | 4 | 1 | 3 | 95.1 | 1 | 1 monument; voetgangersstraat; top-1 = 65.1 | Lage der A 21 (65.1) |
| 128 | Haaksgang | 3 | 2 | 1 | 90.4 | 1 | 1 monument; voetgangersstraat; top-2 = 60.4 | CICCI'S (31.7); Hotel Miss Blanche (28.7) |
| 129 | 2e Drift Ged. Zuiderdiep | 4 | 3 | 1 | 90.2 | 1 | top-3 = 90.2 | Amsterdam's Broodjeshuis (31.6); Coffee Break (31.4); 0014100010938859 (27.2) |
| 130 | Kruithuisgang | 2 | 2 | 0 | 87 | 1 | 1 monument; voetgangersstraat; top-2 = 57 | Gedempte Zuiderdiep 154, bedrijfspand met wonen (38.9); Gedempte Zuiderdiep 156 (18.1) |
| 131 | W.A. Scholtenstraat | 11 | 2 | 9 | 85.2 | 1 | 3 monumenten; top-2 = 85.2 | Het Schip (54.9); Turfsingel 46 (30.3) |
| 132 | Werfstraat | 11 | 8 | 3 | 81.3 | 1 | top-8 = 81.3 | Grote Leliestraat 64, 64a, 64b, 64c (15.7); Werfstraat 5, 5a, 5b, 5c (14.4); Werfstraat 7 (13.8) |
| 133 | Apoortenmolendrift | 8 | 3 | 5 | 76.3 | 1 | 1 monument; top-3 = 76.3 | Westerhavenstraat 22 (37.6); Pottebakkersrijge 13 (21.7); Pottebakkersrijge 12; Apoortenmolendrift 3, 3b, 3c, 3e, 3f (17) |
| 134 | Jonkerstraat | 7 | 3 | 4 | 74.3 | 1 | 1 monument; top-3 = 74.3 | Gedempte Zuiderdiep 148 (37.9); Toko Semarang (26.8); Jonkerstraat 4-20 (9.6) |
| 135 | Kleine Butjesstraat | 8 | 8 | 0 | 73.8 | 1 | top-8 = 73.8 | Sparkle Skin and Health Clinic (17.9); Kleine Butjesstraat 62, 62-aa, 64, 66, 68, 70, 72, 74, 76, 78, 80, 82, 84, 86, 88, 90, 92, 94, 96, 98, 100, 102, 104, 106 (14.1); Kleine Butjesstraat 11 (9.5) |
| 136 | Derde Drift Lopendediep | 4 | 2 | 2 | 72.9 | 1 | 1 monument; top-2 = 72.9 | Lopendediep 10, 10a; Derde Drift Lopendediep 5 (53); Derde Drift Lopendediep 1, 3; Muurstraat 9 (19.9) |
| 137 | Vijfde Drift Noorderhaven | 4 | 4 | 0 | 69.1 | 1 | 1 monument; top-4 = 69.1 | Noorderhaven 56, woonhuis (30.2); 0014100010913979 (22.2); Vijfde Drift Noorderhaven 3, 3a (9) |
| 138 | Hoendiepskade | 3 | 3 | 0 | 69.1 | 1 | 1 monument; top-3 = 69.1 | Hoendiepskade 4 (39.8); Hoendiepskade 1, 2, 2a (19.7); Hoendiepskade 3, 3a (9.6) |
| 139 | Kleine Raamstraat | 12 | 3 | 9 | 69 | 1 | top-3 = 69 | Makelaardij van Santen de Hoog (25.2); Palace (23.9); 0014100010954949 (19.9) |
| 140 | Keerweer | 6 | 6 | 0 | 67.5 | 1 | 1 monument; top-6 = 67.5 | Gedempte Zuiderdiep 114, winkelwoonhuis (24.3); Driemolendrift 8 (10.8); Driemolendrift 4 (10.5) |
| 141 | Sledemennerstraat | 35 | 5 | 30 | 65.6 | 1 | 1 monument; top-5 = 65.6 | Astraat 9; Sledemennerstraat 2a (27); Verlengde Visserstraat 6, 6a (16.9); Sledemennerstraat 1-1, 1-2, 1-3, 1a, 1b, 1c, 1d, 1e, 1f, 1g (10.3) |
| 142 | Prinsenstraat | 24 | 4 | 20 | 63.2 | 1 | 2 monumenten; top-4 = 63.2 | Klinkhamer Vitrineverhuur (21.4); 0014100010941724 (20.7); Prinsenstraat 2, 2a, 2b (13.8) |
| 143 | Munsterstraatje | 3 | 3 | 0 | 63 | 1 | 1 monument; top-3 = 63 | Gelkingestraat 41, bedrijfspand (25.8); Gelkingestraat 39, 39a, 39b, 39c, 39e, 39f (20.5); Gelkingestraat 39-10, 39-11, 39-12, 39-13, 39-14, 39-15, 39-16, 39-17, 39-18, 39-19, 39-20, 39-21, 39-22, 39-23, 39-24, 39-4, 39-5, 39-6, 39-7, 39-8 (16.7) |
| 144 | Kleine Haddingestraat | 9 | 3 | 6 | 61.9 | 1 | 1 monument; top-3 = 61.9 | Pension Tivoli (23.7); Pierement (20.8); Kleine Haddingestraat 1, 3, 3a, 3b, 3c, 3d (17.4) |
| 145 | Soephuisstraatje | 17 | 2 | 15 | 61.7 | 1 | 4 monumenten; top-2 = 61.7 | Blue Tomato (32.2); Stoeldraaierstraat 27+Soephuisstraatje 15, 17, 19 (29.5) |
| 146 | Tingtangstraatje | 1 | 1 | 0 | 59.4 | 1 | voetgangersstraat; top-1 = 29.4 | Tussen beide Markten 2a, 4a (29.4) |
| 147 | Boteringeplaats | 5 | 2 | 3 | 58.9 | 1 | 3 monumenten; top-2 = 58.9 | Oude Boteringestraat 66, bedrijfspand met wonen (39.1); Muurstraat 8, 8a (19.8) |
| 148 | Driemolendrift | 8 | 3 | 5 | 57.3 | 1 | top-3 = 57.3 | Gedempte Zuiderdiep 124; Driemolendrift 2a (28.1); Toko Melati (23.2); Driemolendrift 5, 5a, 5b, 5c, 5d, 5e, 5f, 5g (6) |
| 149 | Guyotplein | 3 | 3 | 0 | 56.5 | 1 | top-3 = 56.5 | Guyotplein 5, 5-1, 5-2, 5-3 (23); Guyotplein 5a (21); Guyotplein 4a, 4b, 4c, 4d, 4e, 4f, 4g, 4h, 4k, 4m (12.5) |
| 150 | Bloemstraat | 8 | 3 | 5 | 56.3 | 1 | top-3 = 56.3 | Domino's (28.5); Anne&Max (21.4); Bloemstraat 2 (6.4) |
| 151 | Westerhaven | 4 | 2 | 2 | 56.3 | 1 | top-2 = 56.3 | Nederlands Stripmuseum (44.3); Hoendiepskade 1a, 1b, 1c (12) |
| 152 | Achter de Barakken | 4 | 1 | 3 | 55.5 | 1 | 1 monument; top-1 = 55.5 | Friesch-Groningsche Hypotheekbank (55.5) |
| 153 | Bleekersgang | 3 | 3 | 0 | 54.5 | 1 | top-3 = 54.5 | SiMode (25.5); Gedempte Zuiderdiep 144; Bleekersgang 2, 2-1, 4, 6, 10, 12, 14, 16 (21.8); Stationsstraat 3 (7.2) |
| 154 | Professorgang | 2 | 1 | 0 | 48.5 | 1 | 2 monumenten; top-1 = 48.5 | Broerstraat 9, vml. Laboratorium RUG (48.5) |
| 155 | Vierde Drift Noorderhaven | 3 | 2 | 1 | 46.8 | 1 | 1 monument; top-2 = 46.8 | Noorderhaven 24, woonhuis (35.7); Hoekstraat 23; Vierde Drift Noorderhaven 3 (11.1) |
| 156 | Kleine Peperstraat | 5 | 2 | 3 | 45.2 | 1 | top-2 = 45.2 | Bien (29.1); Gedempte Kattendiep 8-130 (16.1) |
| 157 | Gymnasiumstraat | 7 | 2 | 5 | 41.2 | 1 | top-2 = 41.2 | Turfsingel 74, 74a, 74b (26.3); Gymnasiumstraat 1 (14.9) |
| 158 | Rijstebrijgang | 5 | 2 | 3 | 39.8 | 1 | 1 monument; top-2 = 39.8 | Heykens (28.3); Akerkstraat 19, 19-15, 19-16, 19-17, 19-a1, 19-a2, 19-a3 (11.5) |
| 159 | Sint Jansstraat | 5 | 2 | 3 | 39.8 | 1 | top-2 = 39.8 | Bever (27.2); Sint Jansstraat 23a, 23b (12.6) |
| 160 | Achter de Noorderkuipen | 6 | 2 | 4 | 39.2 | 1 | top-2 = 39.2 | Turfsingel 60 (26.4); Turfsingel 62 (12.8) |
| 161 | Folkingedwarsstraat | 19 | 2 | 17 | 37.9 | 1 | top-2 = 37.9 | Richard ter Borg (20); Folkingedwarsstraat 7, 7-1, 9, 9a, 9b, 9c, 9d, 9e, 9f (17.9) |
| 162 | Herepoortenmolendrift | 7 | 3 | 4 | 35.9 | 1 | top-3 = 35.9 | 0014100010939491 (19.1); Buckshot (9.4); Coffeeshop de Medley (7.4) |
| 163 | Nieuwe Sint Jansstraat | 7 | 3 | 4 | 32.3 | 1 | top-3 = 32.3 | TrendEwheels (20); Nieuwe Sint Jansstraat 6 (7.4); Nieuwe Sint Jansstraat 10, 10a (4.9) |
| 164 | Ypenmolendrift | 9 | 1 | 8 | 31.8 | 1 | top-1 = 31.8 | Sint Anthonygasthuis (31.8) |
| 165 | Wipstraat | 1 | 1 | 0 | 29.4 | 1 | top-1 = 29.4 | 't Binnenhuis (29.4) |
| 166 | Eerste Drift Spilsluizen | 3 | 3 | 0 | 27 | 1 | top-3 = 27 | Eerste Drift Spilsluizen 2-16; Stalstraat 3c; Grote Markt 5f, 5g (9.8); Eerste Drift Spilsluizen 3 (9.1); Eerste Drift Spilsluizen 1 (8.1) |
| 167 | Kreupelstraat | 1 | 1 | 0 | 25 | 1 | top-1 = 25 | Sociëteit de Harmonie (25) |
| 168 | Kruitlaan | 3 | 1 | 2 | 23.1 | 1 | top-1 = 23.1 | Praedinius Gymnasium (23.1) |
| 169 | Ruiterstraat | 5 | 3 | 2 | 20.9 | 1 | top-3 = 20.9 | Gedempte Zuiderdiep 70 (8.7); Ruiterstraat 11-17 (7.1); Ruiterstraat 2, 2b (5.1) |
| 170 | Postrijdersgang | 4 | 1 | 3 | 18.6 | 1 | top-1 = 18.6 | Sint Walburgstraat 22a, 22b, 22c, 22d, 22e, 22f, 22g, 22h, 22k, 22m, 22n (18.6) |
| 171 | Steenhouwerskade | 1 | 1 | 0 | 16.1 | 1 | top-1 = 16.1 | MediaMarkt (16.1) |
| 172 | Gedempte Kattendiep | 1 | 1 | 0 | 14.1 | 1 | top-1 = 14.1 | Bowling & Partycentrum Groningen (14.1) |
| 173 | Nieuwe Kerkhof | 7 | 1 | 6 | 12.2 | 1 | top-1 = 12.2 | Nieuwe Kerkhof 4, 4a, 4b (12.2) |
| 174 | Oostersingel | 1 | 1 | 0 | 7.4 | 1 | top-1 = 7.4 | Oostersingel 154, 154a (7.4) |
| 175 | Vlasstraat | 13 | 0 | 13 | 0 | 0 | – | – |
| 176 | Kruitgracht | 12 | 0 | 12 | 0 | 0 | – | – |
| 177 | Vishoek | 10 | 0 | 10 | 0 | 0 | – | – |
| 178 | Herebinnensingel | 6 | 0 | 6 | 0 | 0 | – | – |
| 179 | Kuiperplaats | 6 | 0 | 6 | 0 | 0 | – | – |
| 180 | Dwarsstraat | 5 | 0 | 5 | 0 | 0 | 2 monumenten | – |
| 181 | Melkweg | 5 | 0 | 5 | 0 | 0 | – | – |
| 182 | Polsgang | 3 | 0 | 3 | 0 | 0 | 2 monumenten; voetgangersstraat | – |
| 183 | Hoedemakersgang | 2 | 0 | 2 | 0 | 0 | 2 monumenten; voetgangersstraat | – |
| 184 | Guichardsgang | 1 | 0 | 1 | 0 | 0 | voetgangersstraat | – |
| 185 | Van Zwieterengang | 1 | 0 | 1 | 0 | 0 | 1 monument; voetgangersstraat | – |

## Belangrijkste panden per straat (top 40 straten)

### 1. Vismarkt (score 707.8)

- Vismarkt 14 — Vismarkt 16, 16a, 16b, 16c, 16d: 75.8, rijks 18718 (`0014100010923297`)
- Pelsterdwarsstraat 7 e — Vismarkt 26; Pelsterdwarsstraat 7a, 7b, 7d, 7e: 66.6, rijks 486656 (`0014100010944528`)
- Vismarkt 44 — Vismarkt 44, 44a: 62.9, rijks 18722 (`0014100010941699`)
- Vismarkt 48: 61.4, rijks 18724 (`0014100010934675`)
- Vismarkt 46: 61.2, rijks 18723 (`0014100010903933`)
- Vismarkt 41+ Stoeldraaierstraat 1 — Vismarkt 41: 60.7, gemeentelijk (`0014100010913481`)

### 2. Poelestraat (score 628.2)

- Poelestraat 14: 69, rijks 18666 (`0014100010920518`)
- Nieuwe Markt 5 — Poelestraat 8, 8a: 64.7, rijks 18665 (`0014100010958687`)
- Poelestraat 17 A — Poelestraat 17, 17a: 64.1, rijks 486156 (`0014100010923269`)
- Poelestraat 11 — Poelestraat 9-1, 11: 59.9, rijks 486150 (`0014100010941760`)
- Poelestraat 54: 56.6, rijks 18667 (`0014100010934619`)
- Poelestraat 40, bedrijfspand — Poelestraat 40, 40a; Schoolstraat 1b: 50.7, gemeentelijk (`0014100010933685`)

### 3. Oude Kijk in 't Jatstraat (score 627.3)

- Mepschengasthuis — Oude Kijk in 't Jatstraat 4, 4a, 4b, 4c: 79.8, rijks 18647 (`0014100010947908`)
- Oude Kijk in 't Jatstraat 19: 72.2, rijks 486108 (`0014100010960308`)
- Hinckaertshuis — Oude Kijk in 't Jatstraat 6, 6a: 67.2, rijks 18648 (`0014100010930446`)
- Oude Kijk in 't Jatstraat 5: 62.4, rijks 18644 (`0014100010920491`)
- Oude Kijk in 't Jatstraat 18: 57.3, rijks 18650 (`0014100010907059`)
- Oude Kijk in 't Jatstraat 73 — Oude Kijk in 't Jatstraat 73-79: 53.6, rijks 18646, wacht op foto (`0014100010939111`)

### 4. Herestraat (score 622.7)

- Tussen beide Markten 2 a — Herestraat 1; Tussen beide Markten 2b, 2c: 80.4, rijks 485759 (`0014100010916228`)
- Herestraat 52 — Herestraat 52, 52-1, 52-B; Gelkingestraat 39-9: 78.6, rijks 485785 (`0014100010939702`)
- Café Suisse — Herestraat 26: 69.6, rijks 485779 (`0014100010955946`)
- Herestraat 13 — Herestraat 13; Vismarkt 6a-1: 61.9, rijks 18497 (`0014100010906544`)
- Herestraat 28: 57.9, rijks 18498, wacht op foto (`0014100010955947`)
- Herestraat 30: 57.8, rijks 18499, wacht op foto (`0014100010927660`)

### 5. Hoge der A (score 606.2)

- Hoge der A 22 — Hoge der A 22, 22-1, 22-10, 22-11, 22-12, 22-2, 22-3, 22-4, 22-5, 22-6, 22-7, 22-8, 22-9, 23, 23-1, 23-10, 23-11, 23-12, 23-13, 23-14, 23-15, 23-16, 23-17, 23-18, 23-2, 23-3, 23-4, 23-5, 23-6, 23-7, 23-8, 23-9: 66.6, rijks 18527 (`0014100010910782`)
- Hoge der A 17: 60.5, rijks 18522 (`0014100010921045`)
- Hoge der A 20 — Hoge der A 20, 20a, 20b, 20c, 20d, 20e: 59.9, rijks 18525 (`0014100010924806`)
- Hoge der A 21: 58.2, rijks 18526 (`0014100010917806`)
- Hoge der A 16, 16a, 16b, 16c: 58, rijks 18521 (`0014100010907052`)
- Hoge der A 19 — Hoge der A 19, 19a, 19b, 19c: 58, rijks 18524 (`0014100010946128`)

### 6. Poeleplein (score 605.6)

- Poelestraat 37 — Achter de Muur 2, 4; Poelestraat 37: 84, rijks 454134 (`0014100010941774`)
- Poelestraat 29: 72.7, rijks 18664 (`0014100010956005`)
- Poelestraat 28, 28a, 28/1 en 28/2 — Poelestraat 28, 28a: 58.1, gemeentelijk (`0014100010925594`)
- Bouwman Curiosa — Poelestraat 38-1; Schoolstraat 1, 1a: 55.2 (`0014100010906523`)
- City Vintage — Poelestraat 23, 23a, 23b, 23c, 23d, 23e, 23f: 53.6 (`0014100010916214`)
- Poelestraat 38 — Poelestraat 38, 38b, 38b-1, 38b-2, 38c, 38c-1, 38c-2, 38d, 38e, 38f, 38g: 52.3, gemeentelijk (`0014100010916153`)

### 7. Oude Boteringestraat (score 604.3)

- Oude Boteringestraat 38: 72, rijks 18633 (`0014100010920487`)
- Skins Cosmetics — Oude Boteringestraat 12; Poststraat 7, 7a, 7b, 7e: 65.1, rijks 18629 (`0014100010927606`)
- Oude Boteringestraat 52 — Oude Boteringestraat 52; Havenstraat 1-2: 64.5, rijks 18638 (`0014100010916147`)
- The Dog's Bollocks — Oude Boteringestraat 17, 17a: 63.4, rijks 486040 (`0014100010934594`)
- Oude Boteringestraat 44 — Hardewikerstraat 5b; Oude Boteringestraat 44; Grote Appelstraat 33d: 60.3, rijks 18636 (`0014100022188730`)
- Oude Boteringestraat 14 — Noorderhaven 63; Oude Boteringestraat 14; Poststraat 7c, 7d, 7f, 7g, 7h, 7k: 59.6, rijks 18630 (`0014100010955910`)

### 8. Zwanestraat (score 584.8)

- Zwanestraat 47 ea, bedrijfspand met wonen — Zwanestraat 45, 47, 47a; Oude Kijk in 't Jatstraat 1a: 62.9, gemeentelijk (`0014100010906505`)
- Zwanestraat 30 — Zwanestraat 30, 30a: 61.9, rijks 18745 (`0014100010920521`)
- Zwanestraat 28: 58.7, rijks 18744 (`0014100010960305`)
- Bakkerscafe — Zwanestraat 26, 26a, 26b, 26c, 26d, 26e: 56.6, rijks 18743 (`0014100010958697`)
- Zwanestraat 9 A — Zwanestraat 9, 9a: 55.8, rijks 486713 (`0014100010906507`)
- Oude Boteringestraat 2 en Zwanestraat 1 — Zwanestraat 1-1: 51.5, gemeentelijk (`0014100010927604`)

### 9. Akerkhof (score 583.6)

- Claudia Sträter — Akerkhof 11; Stoeldraaierstraat 46a, 46b, 46c, 46d, 46e, 46f: 68.1, rijks 18416 (`0014100010921028`)
- Akerkhof 13: 63.2, rijks 18417 (`0014100010956480`)
- 11-48 Dental Wellness — Akerkhof 36, 38, 40a, 40b, 40c: 58.9, rijks 485433 (`0014100010927733`)
- Bij Akerkhof 8 — Akerkhof 10, 10-1, 10-10, 10-11, 10-12, 10-13, 10-2, 10-3, 10-4, 10-5, 10-6, 10-7, 10-8, 10-9, 10a, 10b, 10d, 10e, 10g, 10h, 10k: 57.9, rijks 18425 (`0014100010906576`)
- Akerkhof 17, 17a, 17b, 19-1: 56.1, rijks 18419 (`0014100010947954`)
- Akerkhof 30 A — Akerkhof 30, 30a, 30b: 55.7, rijks 485423 (`0014100010927735`)

### 10. Peperstraat (score 578)

- Pepergasthuiskerk — Peperstraat 20: 67.5, rijks 18661 (`0014100010956007`)
- Peperstraat 11: 61.5, rijks 18657 (`0014100010906612`)
- Peperstraat 15: 60.1, rijks 18659 (`0014100010906533`)
- Peperstraat 14 — Peperstraat 14; Poelestraat 35-3c5, 35-3c6, 35-3e5, 35-3e6: 59, rijks 18658 (`0014100010932660`)
- Peperstraat 19: 58.9, rijks 18660 (`0014100010956008`)
- Pepergasthuis — Peperstraat 22-1, 22-10, 22-11, 22-12, 22-13, 22-14, 22-15, 22-16, 22-17, 22-18, 22-19, 22-2, 22-20, 22-21, 22-22, 22-23, 22-24, 22-25, 22-26, 22-27, 22-28, 22-29, 22-3, 22-4, 22-5, 22-6, 22-7, 22-8, 22-9; Poelestraat 39d: 57.1 (`0014100010951589`)

### 11. Brugstraat (score 569)

- Gotisch Huis — Brugstraat 24; Aweg 4-4p: 74.8, rijks 18433 (`0014100010920608`)
- Brugstraat 8: 66.8, rijks 18432 (`0014100010944470`)
- Broodje van Eigen Deeg — Brugstraat 11, 11a: 64.4, rijks 18430 (`0014100010935112`)
- Brugstraat 17 — Brugstraat 17, 17a, 17b, 17c: 61, rijks 18431 (`0014100010935114`)
- Brugstraat 7 — Brugstraat 7, 7a, 7a-1, 7a-2, 7a-3, 7b: 59.4, rijks 485452 (`0014100010910134`)
- Noordelijk Scheepvaartmuseum — Brugstraat 28: 55.2, gemeentelijk (`0014100010948983`)

### 12. Ossenmarkt (score 547.5)

- Huis met renaissancegevel — Ossenmarkt 5: 72.3, rijks 18611 (`0014100010953479`)
- Sichtermanhuis — Ossenmarkt 4: 67.6, rijks 18610 (`0014100010946480`)
- Ossenmarkt 7: 62.4, rijks 18612 (`0014100010928166`)
- Ossenmarkt 6 — Ossenmarkt 6, 6a: 57.8, rijks 18613 (`0014100010930490`)
- Ossenmarkt 8: 57.3, rijks 18614 (`0014100010914040`)
- Ossenmarkt 1, Nieuwe Boteringestraat 1 e.a. — Ossenmarkt 1: 53.3, gemeentelijk (`0014100010904063`)

### 13. Martinikerkhof (score 545.9)

- Prinsenhof — W.A. Scholtenstraat 39; Martinikerkhof 23: 106.1, rijks 18562, icoon (`6060`)
- Feithhuis — Martinikerkhof 10: 81.1, rijks 18557 (`0014100010934572`)
- Martinikerkhof 28 — Martinikerkhof 28, 28a: 63.1, rijks 18565 (`0014100010916155`)
- Martinikerkhof 24: 59.6, rijks 18563 (`0014100010948874`)
- Martinikerkhof 25: 57.6, rijks 18564 (`0014100010920503`)
- Martinikerkhof 22: 57.3, rijks 18561 (`0014100010948877`)

### 14. Oosterstraat (score 534.6)

- Oosterstraat 53: 57.9, rijks 18605 (`0014100010944563`)
- Oosterstraat 51: 54.4, rijks 18604 (`0014100010953820`)
- Oosterstraat 59 A — Oosterstraat 59, 59a: 52.9, rijks 486023 (`0014100010951591`)
- Vera / Club for the International Pop Underground — Oosterstraat 44: 50.2, rijks 18608 (`0014100010953685`)
- Oosterstraat 57 b — Oosterstraat 57, 57a, 57b, 57c, 57d, 57e: 49.5, rijks 486014 (`0014100010941758`)
- Oosterstraat 19 — Oosterstraat 19, 19a-1, 19a-10, 19a-11, 19a-12, 19a-13, 19a-14, 19a-15, 19a-16, 19a-17, 19a-18, 19a-19, 19a-2, 19a-20, 19a-21, 19a-22, 19a-3, 19a-4, 19a-5, 19a-6, 19a-7, 19a-8, 19a-9: 47.7, rijks 485994 (`0014100010938879`)

### 15. Noorderhaven (score 525.7)

- Hoge der A 37, 37a: 62.8, rijks 18531 (`0014100010914002`)
- Café de Sleutel — Noorderhaven 72: 59.8, rijks 18599 (`0014100010928106`)
- Noorderhaven 64 A — Noorderhaven 64, 64a, 64b: 57.4, rijks 485984 (`0014100010916330`)
- Noorderhaven 34: 54.6, rijks 18594 (`0014100010942191`)
- Noorderhaven 5: 50, rijks 18586 (`0014100010949455`)
- Noorderhaven 36 — Noorderhaven 38: 49.6, rijks 18595 (`0014100040038459`)

### 16. Hardewikerstraat (score 516.2)

- Oude Boteringestraat 73 — Hardewikerstraat 41; Oude Boteringestraat 73: 66.7, rijks 18626 (`0014100010933660`)
- Oude Boteringestraat 71, 71a: 63.4, rijks 18625 (`0014100010948859`)
- Corneliagasthuis — Hardewikerstraat 39: 62.9, rijks 18495 (`0014100010934581`)
- Hardewikerstraat 17 — Hardewikerstraat 17, 17a: 56.4, rijks 18487 (`0014100010909161`)
- Hardewikerstraat 19 — Hardewikerstraat 19; Kleine Kromme Elleboog 5c; Stalstraat 3; Hoekstraat 6h: 47.9, rijks 18488 (`0014100010916158`)
- Hardewikerstraat 7 — Hardewikerstraat 7, 9: 46.7, rijks 18486 (`0014100010923187`)

### 17. Turfsingel (score 506.4)

- Oude Ebbingestraat 91: 65.2, rijks 18643 (`0014100010910765`)
- Turfsingel 41 — Turfsingel 28-5, 41: 52.3, gemeentelijk (`0014100010923213`)
- Turfsingel 24: 52.3, rijks 18707 (`0014100010952033`)
- Turfsingel 29 — Turfsingel 29, 29a, 29b, 29c, 29d, 29e: 51.1, rijks 18704 (`0014100010955894`)
- Dudok aan het Diep — Turfsingel 16-aa; Reitdiepskade 1: 50.2, rijks 530857 (`0014100010954934`)
- Turfsingel 47: 49.6, rijks 486441 (`0014100010909158`)

### 18. Gedempte Zuiderdiep (score 503.1)

- Gedempte Zuiderdiep 17: 64.8, rijks 18740 (`0014100010937330`)
- Four Rose's — Oosterstraat 71: 61.8, rijks 18607 (`0014100010920591`)
- Gedempte Zuiderdiep 40: 55.9, rijks 485587 (`0014100010941707`)
- Ged. Zuiderdiep 31, Herestr. 83-83a, Bruine Ruiterstr. 2, De Faun…: 52.2, gemeentelijk (`0014100010938881`)
- Gemeente Groningen — Coehoornsingel 59; Gedempte Zuiderdiep 98: 48.2 (`0014100010906570`)
- Gedempte Zuiderdiep 113 (zuidelijke deel) — Gedempte Zuiderdiep 113: 47.7, gemeentelijk (`0014100010909195`)

### 19. Oude Ebbingestraat (score 493.4)

- Plato Groningen — Oude Ebbingestraat 41, 41a: 55.2, rijks 486061 (`0014100010923190`)
- Jacobijnerklooster — Oude Ebbingestraat 45, 45-1, 45a, 45b, 45c, 45d: 55, rijks 486071 (`0014100010913461`)
- Used Products — Oude Ebbingestraat 49, 49-1, 49-2, 49a: 54.7, rijks 486077 (`0014100010955918`)
- Oude Ebbingestraat 32, 32-1, 32a, 32b en 32c — Oude Ebbingestraat 32, 32-1: 43.7, gemeentelijk (`0014100010955903`)
- TrainMore — Oude Ebbingestraat 54, 54a: 42.8, rijks 486093 (`0014100010906493`)
- Oude Ebbingestraat 46, woonhuis — Oude Ebbingestraat 46a, 46b, 46c, 46d, 46e, 46f, 46g, 46h: 42.2, gemeentelijk (`0014100010941658`)

### 20. Lage der A (score 489)

- Kranepoort — Reitdiepskade 1: 52.8, rijks 486306 (`0014100010949356`)
- Lage der A 17: 49.6, rijks 18539 (`0014100010913823`)
- Lage der A 18: 49.5, rijks 18542 (`0014100010920864`)
- Lage der A 24: 49.3, rijks 18543 (`0014100010942045`)
- Lage der A 8: 48.1, rijks 18540 (`0014100010936784`)
- Astraat 1 en Lage der A 1, winkel + bovenwoningen — Lage der A 1, 1a; Astraat 1a: 47.8, gemeentelijk (`0014100010906926`)

### 21. Westerkade (score 483.6)

- Westerkade 10 — Westerkade 10, 10a: 61.7, rijks 486707, wacht op foto (`0014100010905515`)
- Westerkade 15, Pakhuis Bremen — Westerkade 15, 15-1, 15-2, 15-3, 15-4, 15-5: 52.8, gemeentelijk (`0014100010939133`)
- McDonald's — Westerhaven 66-71: 47.3 (`0014100010903847`)
- Westerkade 16, Pakhuis Volharding — Westerkade 16, 16-2, 16-3, 16-4: 45.2, gemeentelijk (`0014100010906878`)
- Lamberink — Westerkade 1, 1-1: 44.5 (`0014100010911255`)
- Westerkade 4, woonhuis — Westerkade 4, 4a, 4b, 4c: 41.6, gemeentelijk (`0014100010934959`)

### 22. Munnekeholm (score 480.8)

- monument in het postkantoor — Munnekeholm 1; Schuitemakersstraat 2-10, 2-14, 2-15, 2-16, 2-17, 2-18, 2-19, 2-20, 2-25, 2-26, 2-27, 2-28, 2-29, 2-30, 2-35, 2-36, 2-37, 2-38, 2-39, 2-4, 2-40, 2-45, 2-46, 2-47, 2-48, 2-49, 2-5, 2-50, 2-55, 2-56, 2-57, 2-58, 2-59, 2-6, 2-60, 2-61, 2-62, 2-7, 2-8, 2-9: 76.6, rijks 485880 (`0014100010919290`)
- Aduardergasthuis — Munnekeholm 3b, 3c: 69.2, rijks 18569 (`0014100010925011`)
- Munnekeholm 10: 56.7, rijks 485895 (`0014100010934718`)
- Munnekeholm 4: 56, rijks 485886 (`0014100010923299`)
- Munnekeholm 12: 51.3, rijks 485901 (`0014100010934717`)
- Munnekeholm 2 — Munnekeholm 2; Parklaan 10a-1: 49, gemeentelijk (`0014100010944532`)

### 23. Pelsterstraat (score 480.2)

- Vismarkt 20: 64.5, rijks 486641 (`0014100010933687`)
- Voormalige Rijks hogere burgerschool (R.H.B.S) — Pelsterstraat 37: 62.2, rijks 18652 (`0014100010948911`)
- Pelstergasthuiskerk — Pelsterstraat 39: 61.8, rijks 18653 (`0014100010948912`)
- Pelsterstraat 2 — Pelsterstraat 2, 2-1, 2a, 2b, 2c: 53.3, rijks 18655 (`0014100010958877`)
- Pelsterstraat 19: 51.3, rijks 18651 (`0014100010927696`)
- Pelsterstraat 44: 41.8, rijks 486141 (`0014100010955939`)

### 24. Folkingestraat (score 462.1)

- Synagoge — Folkingestraat 60, 62: 60.3, rijks 18452, icoon (`0014100010937344`)
- Vismarkt 56: 56.7, rijks 18726 (`0014100010944521`)
- Folkingestraat 7 — Folkingestraat 7, 7a: 55.3, rijks 18451 (`0014100010906587`)
- Synagoge Groningen — Gedempte Zuiderdiep 87, 87a: 50.9, gemeentelijk (`0014100010948933`)
- Folkingestraat 63 — Folkingestraat 63, 63a, 63b, 63c: 44.1, gemeentelijk (`0014100010926628`)
- Nieuwstad 25 en Folkingestraat 59 + 61 — Folkingestraat 59a, 61: 41.3, gemeentelijk (`0014100010946791`)

### 25. Gelkingestraat (score 462)

- Drie Gezusters — Grote Markt 39: 66.1, rijks 18472 (`0014100010955989`)
- Gelkingestraat 33 — Gelkingestraat 33, 33a, 33b: 57.5, rijks 18458 (`0014100010930332`)
- Gelkingestraat 25 A — Gelkingestraat 25, 25a: 52, rijks 485600 (`0014100010909223`)
- Gelkingestraat 20 g — Gelkingestraat 20a, 20b, 20c, 20d, 20e, 20f, 20g: 51.4, rijks 18461 (`0014100010923276`)
- Gelkingestraat 24: 49, rijks 18462 (`0014100010927713`)
- Gelkingestraat 12 — Gelkingestraat 12, 12a: 43, rijks 18460, wacht op foto (`0014100010958775`)

### 26. Stationsstraat (score 458.3)

- Stationsstraat 11: 58.1, rijks 486371 (`0014100010941730`)
- Zuiderkerk — Stationsstraat 12a-1, 12a-2, 12a-3, 12a-4, 12a-5, 12a-6, 12b-1, 12b-2, 12b-3, 12b-4, 12b-5, 12c-1, 12c-2, 12c-3, 12c-4, 12c-5, 12c-6, 12c-7, 12d-1, 12d-2, 12d-3, 12d-4, 12d-5, 12d-6, 12d-7: 57.3, rijks 486384 (`0014100010917975`)
- Coehoornsingel 117: 55.3, rijks 485501 (`0014100010913576`)
- T.A.S Temporary Art Space — Stationsstraat 7, 7b-2, 7b-3, 7b-4, 7b-5, 7c-1, 7c-2, 7c-3, 7c-4, 7c-5, 7d-1, 7d-2, 7d-3, 7d-4, 7d-5, 7e-1: 49.3, rijks 486348 (`0014100010939089`)
- Stationsstraat 9, 9b: 44.6, rijks 486357 (`0014100010951569`)
- Gedempte Zuiderdiep 138 en Stationsstraat 2 — Gedempte Zuiderdiep 138: 44.5, gemeentelijk (`0014100010955951`)

### 27. Visserstraat (score 455)

- Zeylsgasthuis — Visserstraat 50: 74.2, rijks 18730 (`0014100010921052`)
- Hoge der A 35, 35a: 59.8, rijks 18530 (`0014100010942210`)
- Wytzes- of Schoonbeeksgasthuis — Visserstraat 52: 59.1, rijks 18731 (`0014100010935133`)
- Visserstraat 54: 48.3, rijks 18732 (`0014100010907025`)
- Visserstraat 55, 57: 47.8, rijks 18729 (`0014100010935108`)
- Visserstraat 15: 45.5, rijks 18728, wacht op foto (`0014100010942215`)

### 28. Carolieweg (score 434.8)

- Carolieweg 33 A — Carolieweg 33, 33a, 33b, 33c: 64.6, rijks 485487 (`0014100010916224`)
- Looks for Tall — Carolieweg 23; Burchtstraat 6-1, 6-2, 6-3: 48, rijks 486822 (`0014100010917972`)
- Oosterstraat 55, bedrijfspand — Oosterstraat 55: 43.3, gemeentelijk (`0014100010948967`)
- VerduurzamingHUB — Herestraat 68; Carolieweg 1a, 1b: 34.5 (`0014100010903927`)
- Carolieweg 3 — Carolieweg 3, 3a: 34.3, gemeentelijk (`0014100010909225`)
- Carolieweg 18, bedrijfspand met wonen — Carolieweg 18, 18a, 18b: 32.3, gemeentelijk (`0014100010934689`)

### 29. Grote Markt (score 433.3)

- Martinikerkhof 2: 80.8, rijks 18554 (`0014100010931999`)
- Oude Boteringestraat 1: 61.2 (`0014100010946111`)
- Oosterstraat 1 — Oosterstraat 1, 1a, 1b, 1c: 60.1, gemeentelijk (`0014100010909218`)
- Herestraat 2 + Grote Markt 50 — Herestraat 2: 59.1, gemeentelijk (`0014100010934647`)
- Herestraat 4, winkel/woonhuis — Herestraat 4: 56.5, gemeentelijk (`0014100010955937`)
- WERKMAN — Grote Markt 41, 41a, 41d: 55.6 (`0014100010944510`)

### 30. Marktstraat (score 426.7)

- Marktstraat 17: 54.9, rijks 18550 (`0014100010956509`)
- Marktstraat 19: 54.6, rijks 18551 (`0014100010942227`)
- Marktstraat 13: 53.3, rijks 18549 (`0014100010916607`)
- Marktstraat 12: 51.7, rijks 485858 (`0014100010916608`)
- Marktstraat 14: 48.4, rijks 18552 (`0014100010956520`)
- By Ossenmarkt 7, Groningen: 42.1, rijks 485865 (`0014100010949439`)

### 31. Haddingestraat (score 425.4)

- Vismarkt 40: 76.3, rijks 18720 (`0014100010941698`)
- Lutherse Kerk — Haddingestraat 23: 67.3, rijks 18483 (`0014100010909231`)
- Vismarkt 42: 66.4, rijks 18721 (`0014100010923290`)
- Juffer Margarethagasthuis — Haddingestraat 19a, 19b, 19c: 60.5, rijks 18482 (`0014100010917778`)
- Haddingestraat 7: 54.5, rijks 18479, wacht op foto (`0014100010941741`)
- Haddingestraat 9: 45.3, rijks 18480, wacht op foto (`0014100010958783`)

### 32. Guldenstraat (score 424.8)

- Guldenstraat 42/1 en Zwanestraat 2 — Guldenstraat 42-1: 64.6, gemeentelijk (`0014100010940681`)
- Guldenstraat 2: 51.7, gemeentelijk (`0014100010941686`)
- Guldenstraat 20 en 22, vml. bedrijfspand Geubels — Guldenstraat 20, 22; Vismarkt 7-aa; Westerkade 13d; Zwanestraat 19-1: 48.6, gemeentelijk (`0014100010955928`)
- Guldenstraat 8: 47.3, gemeentelijk (`0014100010934629`)
- Guldenstraat 30-42 (even) - winkelwoningcomplex — Guldenstraat 30, 32, 34, 36, 36a, 38, 40, 42: 45.4, gemeentelijk (`0014100010948887`)
- Goudkantoor — Guldenstraat 15: 40.1 (`0014100010927608`)

### 33. Donkersgang (score 419.1)

- Oosterstraat 29 — Oosterstraat 29, 29a, 29b: 75.8, rijks 18601 (`0014100010923271`)
- Oosterstraat 31 — Oosterstraat 31, 31a: 64.5, rijks 18602 (`0014100010923273`)
- Oosterstraat 33: 61.1, rijks 18603 (`0014100010913533`)
- Gelkingestraat 46, winkel/woonhuis — Gelkingestraat 46, 46a, 46b, 46c, 46d, 46e: 53.6, gemeentelijk (`0014100010909222`)
- Donkersgang 5, pakhuis — Donkersgang 5: 33.8, gemeentelijk (`0014100010925583`)
- Oosterstraat 29-1; Gelkingestraat 36, 36a: 30 (`0014100010951594`)

### 34. Lutkenieuwstraat (score 405.9)

- Turftorenstraat 28: 67.4, rijks 18712 (`0014100010935126`)
- Akerkhof 49: 61.4, rijks 18422 (`0014100010935104`)
- Turftorenstraat 26 — Turftorenstraat 26; Lutkenieuwstraat 33: 59.4, rijks 486495 (`0014100010956492`)
- Lutkenieuwstraat 36/38, woonhuis — Lutkenieuwstraat 36: 39, gemeentelijk (`0014100010921041`)
- Lutkenieuwstraat 32/34, woonhuis — Lutkenieuwstraat 34: 35.2, gemeentelijk (`0014100010914000`)
- Simon Lévelt — Zwanestraat 38; Brugstraat 1: 33.9 (`0014100010942190`)

### 35. Schoolstraat (score 405.5)

- Schoolstraat 4 — Schoolstraat 4, 4a, 6, 6a, 6a-1, 6a-2, 6b, 6c: 69.2, rijks 486313 (`0014100010923194`)
- Schoolstraat 11 5 — Schoolstraat 9: 64.1, rijks 18674 (`0014100010953391`)
- Schoolstraat 13: 64.1, rijks 18675 (`0014100010954918`)
- Schoolstraat 3 en 5, bedrijfspand met wonen — Schoolstraat 3, 5: 47.9, gemeentelijk (`0014100010930252`)
- Schoolstraat 2a, 2b: 36 (`0014100010953134`)
- Schoolstraat 7: 28.6 (`0014100010927626`)

### 36. Spilsluizen (score 382.1)

- Spilsluizen 7: 51.4, rijks 18688 (`0014100010959147`)
- Spilsluizen 5: 50.1, rijks 18687 (`0014100010909593`)
- Spilsluizen 30 — Spilsluizen 30, 30-1, 30a: 49, rijks 18690 (`0014100010937258`)
- Spilsluizen 18: 47.3, rijks 18689 (`0014100010941634`)
- Spilsluizen 1: 45.8, rijks 18686 (`0014100010959146`)
- Oude Boteringestraat 75, 75-1, 75-2, 75-3, 75-4, 75-5, 75-6, 75-7, 75-8, 75-9: 30.8 (`0014100010938869`)

### 37. Turftorenstraat (score 380.4)

- Turftorenstraat 8: 55.9, rijks 18711 (`0014100010913997`)
- BY Turftorenstraat 13, Groningen — Turftorenstraat 11, 11a: 46.7, rijks 18710 (`0014100010935117`)
- Turftorenstraat 13 — Turftorenstraat 13; Uurwerkersgang 10: 46.6, rijks 18709 (`0014100010949388`)
- Turftorenstraat 38 — Turftorenstraat 38, 38a: 43.5, rijks 18713 (`0014100010932123`)
- Turftorenstraat 22, vml. woonhuis — Turftorenstraat 22, 22a: 33.1, gemeentelijk (`0014100010956481`)
- Turftorenstraat 14: 32.5, gemeentelijk (`0014100010921025`)

### 38. Akerkstraat (score 372.5)

- Armhuiszitten Convent — Akerkstraat 22-1, 22-10, 22-11, 22-12, 22-13, 22-2, 22-3, 22-4, 22-5, 22-6, 22-7, 22-8, 22-9: 70.1, rijks 485440 (`0014100010925043`)
- Akerkhof 29: 57.5, rijks 485406 (`0014100010956479`)
- Akerkstraat 2: 50.1, rijks 18420 (`0014100010911005`)
- Roma — Akerkhof 31: 37.4 (`0014100010907044`)
- Grote Kromme Elleboog 16, winkel/woonhuis — Grote Kromme Elleboog 16, 16a, 16b: 36.3, gemeentelijk (`0014100010942205`)
- Akerkstraat 24 — Akerkstraat 24, 24a, 26: 33.7, gemeentelijk (`0014100010928120`)

### 39. Stoeldraaierstraat (score 370.1)

- Stoeldraaierstraat 2-70 + Akerkhof 7 — Stoeldraaierstraat 2-52; Westersingel 20a: 48.6, gemeentelijk (`0014100010921031`)
- Stoeldraaierstraat 25 + Soephuisstraatje 18 — Stoeldraaierstraat 25: 46.9, gemeentelijk (`0014100010909141`)
- Stoeldraaierstraat 2-70 + Akerkhof 7 — Stoeldraaierstraat 56-70: 46.9, gemeentelijk (`0014100010921034`)
- Akerkhof 3 + Stoeldraaierstraat 2c, 2d — Stoeldraaierstraat 2b, 2c, 2d: 44.2, gemeentelijk (`0014100010928118`)
- Stoeldraaierstraat 2-70 + Akerkhof 7 — Akerkstraat 17-1; Stoeldraaierstraat 54: 33.2, gemeentelijk (`0014100010921022`)
- Vismarkt 41+ Stoeldraaierstraat 1 — Stoeldraaierstraat 1, 1a, 1b, 1c, 1d, 1e, 1f, 1g: 31.9, gemeentelijk (`0014100010904384`)

### 40. Westersingel (score 369.4)

- Westersingel 19 3 — Westersingel 19-1, 19-2, 19-3, 19a: 45.2, rijks 485285 (`0014100010913934`)
- Westersingel 34 — Westersingel 30-aa: 44.4, rijks 485232 (`0014100010919218`)
- Westersingel 31: 43.8, rijks 485300 (`0014100010927960`)
- Astraat 23 en Westersingel 1 — Westersingel 1, 1a; Astraat 23: 42.1, gemeentelijk (`0014100010927948`)
- Westersingel 27, 27a, 27b: 41.7, rijks 485292 (`0014100010920889`)
- Westersingel 11 — Westersingel 11, 11a: 41.7, rijks 486891 (`0014100010931996`)

## Iconen (aparte lijst)

| Pand | Straat | Score | Foto |
|---|---|---|---|
| Academiegebouw | Professorgang | 116.9 | 1054 Mapillary, 4 Commons |
| Prinsenhof | Martinikerkhof | 106.1 | 230 Mapillary, 16 Commons |
| Harmoniegebouw | – | 92.4 | 1061 Mapillary, 17 Commons |
| Universiteitsbibliotheek | – | 91.7 | 880 Mapillary, 55 Commons |
| Groninger Museum (buiten ring) | – | 78 | wacht op foto |
| Sint-Jozefkathedraal (buiten ring) | – | 76 | 0 Mapillary, 1 Commons |
| Nieuwe Kerk (buiten ring) | – | 72 | 32 Mapillary, 1 Commons |
| Synagoge | Folkingestraat | 60.3 | 3 Mapillary, 1 Commons |

## Beperkingen

- Commons-foto's zijn op locatie van de camera gekoppeld (≤ 8 m van het pand, of ≤ 40 m met de straatnaam in de bestandsnaam), niet op onderwerp; ze tellen als "er is waarschijnlijk iets te zien", niet als bewijs dat het pand erop staat. Check de foto altijd voor je bouwt.
- Straatnaam komt van de dichtstbijzijnde weg voor de gevel (`streetOfFacade`); panden zonder gevel met straat (binnenterreinen) staan niet in de plakken.
- De wachtrij is een voorstel: de wekelijkse ijking gebeurt via de gewichten in `src/lib/pandPrioriteit.js`.
