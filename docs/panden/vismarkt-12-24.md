# Vismarkt 12, 14, 16, 20, 22/24 en Tussen beide Markten 6

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/vismarkt-12-24.mjs` → `public/models/vismarkt-12-24.glb`
(werknaam van de agent: `vm-12-24`). Oostkant van de zuidwand van de Vismarkt, van Tussen beide Markten tot Vismarkt 26.
Gezien vanaf de Vismarkt staat 12 links (oost) en 24 rechts, naast 26 (`vismarkt-26-32`).

**BAG en adressen kloppen niet één-op-één met de gevels** (vastgesteld met RCE-puntcoördinaten, OSM-winkelnodes en foto's):
- BAG 0014100010924785 ('Vismarkt 12, 12a, 14, 14a, 14b', bouwjaar 1450) is een smalle strook van 4,8 m. Aan de straat is
  dat alleen de gevel van **Vismarkt 14** (RCE 18718, drie vensters breed; WAAR in 2020, Bandolera in 2010).
- De backWERK-gevel (**Vismarkt 12**, RCE 18716 + 18717: twee panden met één verdiepingsgevel van zes traveeën) ligt op
  BAG 0014100010953142 (9,0 m). Dat pand heeft in de straatref-spec geen adres. OSM zet Backwerk ook daar.
- **Vismarkt 20** (RCE 486641, hoek Pelsterstraat) ligt op BAG 0014100010933687 (6,7 m), niet op 0014100010938882.
- BAG 0014100010938882 ('Pelsterstraat 1; Vismarkt 20, 24', 12,8 m) draagt twee gevels:
  - **22**: de neogotische tuitgevel (RCE 486649), de oostelijke 6,0 m. De 3D BAG-top van 18,6 m ligt op 3 m;
  - **24**: de westelijke 6,8 m.
- De straatref-spec (`public/straatref/vismarkt.json`) is hier dus deels verschoven: backWERK staat bij 0014100010924785,
  met 3 assen en een breedte van 3,5 m. Ik heb de spec niet aangepast.

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `vm12-voor` | 0014100010953142 | Vismarkt 12: rood-bruine baksteen, zes traveeën witte schuiframen met strekken, wit gestucte fries en forse kroonlijst; backWERK-pui (baksteen, zwart open front, grijze glazen deuren) | 9,0 m | Commons 2010 (rechtgetrokken), Mapillary 2020 (frontaal) |
| `vm14-voor` | 0014100010924785 | Vismarkt 14: rode baksteen met lichte voegen, drie assen hoge vensters, donkere kozijnen (2020), witte kroonlijst; WAAR-pui met luifelkast | 4,8 m | Commons 2010 en 2012, Mapillary 2020 |
| `vm16-voor` | 0014100010923297 | Vismarkt 16: crème pleister, vier assen boogvensters met stucbekroningen, olijfgrijze pilasters en hoofdgestel (kroonlijst tot 13,3 m); houten pui met zeven boogvakken (Flying Tiger) | 11,3 m | Commons 2012 (Wutsje, frontaal), Commons 2015 |
| `vm20-voor` | 0014100010933687 | Vismarkt 20: roodbruine baksteen met witte speklagen en negblokken, rondboogvensters, middenrisaliet met balkon, tandlijst, mansarde met dakkapel; antraciet pui met boogetalage | 6,7 m | Commons 2010 (CWKramer, schuin), 3D BAG-goot |
| `vm20-zij` | 0014100010933687 | Vismarkt 20, zijgevel aan de Pelsterstraat: zelfde lagen, rechte vensters met negblokken en sluitstenen, witte houten trapeziumerker | 16,7 m | Commons 2010 (schuin), RCE-tekst |
| `vm22-24-voor` | 0014100010938882 | 22: rode perssteen met hardstenen banden, tuitgevel met pinakels, trapeziumerker, glas-in-lood bovenlichten. 24: rode baksteen met witte omlijstingen, drie assen, fronton. Grijze puifries (So Low) | 12,8 m | 22: Commons 2011 (frontaal); 24: Mapillary 2020 (schuin) |
| `tbm6-voor` | 0014100010906532 | Tussen beide Markten 6 (wederopbouw): donkerbruine baksteen, elf assen witte kozijnen, wit overstek op klossen; pui met grijze pijlers en koperbruine luifelband | 17,2 m | Mapillary 2020 (bijna frontaal), 3D BAG-goot 12,5 m |

## Bronnen

Alleen als vorm- en kleurreferentie. Lokaal in `.cache/panden/vismarkt-12-24/ref/` (Commons) en `.cache/mapillary/img/`;
niet in git en niet in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons `Groningen Vismarkt 12.JPG` (CWKramer) | CC BY-SA 3.0 nl | 2010 | frontaal, iets omhoog | maten 12 (rechtgetrokken op 9,04 m) |
| Commons `Vismarkt 14.JPG` (CWKramer) | CC BY-SA 3.0 nl | 2010 | frontaal, omhoog | assen en vensters 14 |
| Commons `20120909 Vismarkt 16 Groningen NL.jpg` (Wutsje, nr. 21236710) | CC BY-SA 3.0 | 2012-09-09 | frontaal (gecorrigeerd) | alle maten 16; hoogtes 14; standpunt 1 |
| Commons `Vismarkt 16 (Groningen).JPG` | CC BY-SA 4.0 | 2015-08-27 | schuin | kleur 16 bij bewolking, pui Flying Tiger |
| Commons `Vismarkt22.jpg` (D1N0F070) | CC BY-SA 3.0 nl | 2011-09-08 | frontaal (gecorrigeerd) | maten 22, tuitgevel, erker; standpunt 3 |
| Commons `Groningen Vismarkt 20-20a.JPG` (CWKramer, nr. 11878527) | CC BY-SA 3.0 nl | 2010 | schuin van links | voor- en zijgevel 20; standpunt 5 (alleen naast elkaar) |
| Mapillary 1087392748338030 | CC BY-SA 4.0 | 2020-06-22 | frontaal op 12/14 | pui 12 en 14, kleuren 2020; standpunt 2 |
| Mapillary 1162564720874742 | CC BY-SA 4.0 | 2020-06-20 | bijna frontaal | Tussen beide Markten 6; standpunt 4 |
| Mapillary 760589527950035 | CC BY-SA 4.0 | 2020-06-20 | van dichtbij | kozijnen en baksteen TbM 6 |
| Mapillary 216155660051522, 741053349905549 | CC BY-SA 4.0 | 2020 | langs de wand | pui Flying Tiger |
| Mapillary 306124860957693, 295457712069531 | CC BY-SA 4.0 | 2020 | langs de wand | 24 en de pui van 22/24 (So Low) |
| RCE 18716, 18717, 18718, 18719, 486641, 486649 | — | — | — | indeling, stijl, toewijzing gevel ↔ adres |
| 3D BAG (buildings.bin) | — | — | — | gootprofielen (12: 10,9 m; 14: 11,9 m; 16: 13,2 m; 20: 14,4 m; 22: top 18,6 m; TbM 6: 12,5 m) |

## Standpunten

```standpunten
1 foto:panden/vismarkt-12-24/ref/c-16-43.jpg campos=-36.08,7.46,196.10 look=-23.33,7.46,211.51 fov=57.6
2 foto:mapillary/img/1087392748338030.jpg campos=-21.94,2.1,191.63 look=-14.14,2.1,203.74 fov=52.4
3 foto:panden/vismarkt-12-24/ref/c-22-43.jpg campos=-59.51,9.1,215.26 look=-49.04,9.1,232.30 fov=55.4
4 foto:mapillary/img/1162564720874742.jpg campos=-27.25,1.6,200.65 look=-15.26,3.8,188.23 fov=55
5 foto:panden/vismarkt-12-24/ref/c-20-43.jpg campos=-36.2,1.6,213.4 look=-41.5,7.5,227.9 fov=75
```

- **Standpunten 1 en 3** zijn frontaal op de gecorrigeerde Commons-foto's: camera op de gevelnormaal, horizontaal, fov uit
  de fotohoogte bij de BAG-schaal. De foto's zijn met grijze banden op 4:3 gebracht.
- **Standpunten 2 en 4** zijn handmatige poses voor de Mapillary-foto's. De SfM-poses liggen hier 5–10 m naast de echte plek.
- **Standpunt 5** alleen naast elkaar vergelijken (schuine compactcamerafoto).
- Draai met `--extra "&date=2026-03-16&kerstmarkt=0"`.

**Gezien:**
- volgorde, breedte en kleur van alle gevels;
- 12: zes traveeën en de hoogtes (2010 rechtgetrokken en 2020 frontaal, ± 15 cm);
- 14: drie assen en de vensterhoogtes (2012 frontaal, aan de rand van de foto);
- 16: de hele verdeling (raster op 11,29 m, ± 10 cm), met bekroningen, pilasters, hoofdgestel en de pui met zeven boogvakken;
- 22: tuitgevel, pinakels, vensters en erker;
- 20: speklagen, rondboogvensters, balkon, tandlijst en mansarde;
- TbM 6: elf assen en vier vensterrijen.

**Geschat:**
- 24 helemaal: alleen schuin gezien en deels achter bomen. Drie assen, witte omlijstingen, fronton en een kroonlijst op 12,6 m zijn aangenomen;
- de zijgevel van 20: vensterposities geschat, de erker in het midden volgens de RCE;
- de diepte van alle lijsten;
- de hoogtes van 14 boven de tweede verdieping: de foto's van 2010 en 2012 wijken ± 0,4 m van elkaar af;
- TbM 6 boven de tweede rij (sterk perspectief);
- de vorm van de stucbekroningen (vlakke kuiven) en de kleur van de ruiten;
- de pleisterkleur van 16: bewust warmer dan neutraal gezet, omdat de noordwestgevel in het spel in de schaduw blauwig wordt.

**Niet gedaan:**
- uithangborden: het vlagbord van backWERK en dat van Flying Tiger;
- reclameletters op de pui van 20;
- bij 22 het balkon op de erker en wat erboven zit;
- de schoorstenen van 12;
- het dak van 24: de BAG-schil vormt daar een hoge spits (3D BAG: 16,9 m);
- de zijgevel van 20 voorbij de erker in detail.

**Kosten:** 28 303 driehoeken in totaal (7 knopen, ~4k per gevel), 1825 kB, +0 draw calls (alleen materialen uit
`MATERIALS`). Letters: backWERK (2×), WAAR, FLYING TIGER en So Low (2×), met 1 krommesegment.

**Rondes:** 3, bewaard in `ronde1`–`ronde3` in `.cache/panden/vismarkt-12-24/`:
1. eerste bouw;
2. baksteenkleuren van 12, 14 en TbM 6, nieuwe pose voor TbM 6, zijgevel van 20 erbij, standpunt 5;
3. hoekkeper in de mansarde van 20 (de V-spleet is weg), pleisterkleur van 16, donkere latten in de pui van 16.

Wat nog verschilt, zit vooral buiten de panden: bomen voor 20–24, het licht (gouden uur op de foto van 2012), interieurs en mensen.

Spawn: `?x=-16&z=196&h=2.6` (12/14), `?x=-29&z=205&h=2.6` (16), `?x=-45&z=221&h=2.6` (hoek 20), `?x=-55&z=226&h=2.6` (22/24),
`?x=-22&z=192&h=0.94` (TbM 6).

## Neutraal gemaakt

In het spel neutraal gemaakt (geen echte merknamen of logo's; de bronnen hierboven beschrijven wat er in het echt staat): back+WERK (2×) → brood+HUIS; WAAR → WINKEL; FLYING TIGER → CADEAUS; So Low (2×) → Lounge.
