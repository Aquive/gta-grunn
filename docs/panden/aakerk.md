# Der Aa-kerk (A-Kerkhof 2)

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/aakerk.mjs` → `public/models/aakerk.glb`.
Eén knoop `aakerk` voor toren én kerk op landmark-footprint `102` (OSM, `landmark: 'aakerk'`); geen BAG-schil.
`markPanden` zet `pand3d`, waardoor `buildLandmarks` de grove extrusie (`aakerk` in `src/landmarks.js`) overslaat.
Met `?panden=0` komt de oude extrusie terug.

Anker = westgevel van de toren (u = −5,6 in het planframe), richting 252,5°. Planframe: oorsprong (−300; 333,5),
as −17,5° (gemiddelde van noord- en zuidmuur van de footprint), u = oost, v = zuid. `breedte` = 38,6 m (hele kerk
dwars op de as), zodat de rooktest in `tests/panden.test.js` het complex dekt. Test: `tests/aakerkPand.test.js`.

Gotische kruisbasiliek (13e–15e eeuw, rijksmonument 18423) van baksteen. Westtoren: bakstenen romp met gebande
hoeklisenen, bekroning 1711–1718 van hout, okergeel geschilderd met leien velden (uurwerk, twee open lantaarns,
koepeltje en windvaan).

| Onderdeel | Maat | Bron |
|---|---|---|
| Toren, romp | ~10,6 m vierkant, kroonlijst 40,3–41,2 m | footprint 102 (westgevel, steunberen), AHN4-DSM (40–42 m, ±6,1 m incl. kroonlijst) |
| Uurwerkgeleding | 41,2–51,2 m, afgeschuind vierkant 8,8 m, schuine vlakken lopen onderaan uit | DSM (51–52 m, ±4,5), Commons 26729045, 54374014, 30304610 |
| Klok, lantaarn 1 | 51,2–55 / 55–60,4 m, achtkant ~7,2 m | DSM (60–61 m, ±3,6), Commons 26729045 |
| Omloop, lantaarn 2 | 61–62 / 63,4–67,7 m | DSM (66–67 m, ±2,5–2,8) |
| Koepeltje, bol, vaan | tot 71,4 / bol ~73,7 / vaan ~76 m | DSM-top 73,7 m; vaan uit Commons 26729045 (verhouding) |
| Schip en koor | muren v = −7 / +5, goot 26,8, nok 35,0 m | DSM (27 → 35) |
| Kruisbeuk | u 20,5–31,5; noordkop v = −18, zuidkop 14,9; schilddaken | footprint, DSM |
| Zijbeuken | lessenaarsdaken, goot 14, aanzet 19,5 m | DSM (13–14 → 19–20) |
| Koor | vijfzijdige sluiting R 6 m, kooromgang tot R ≈ 12,2 m, goot 12,5 m | footprint (oostrand), DSM (12–18) |
| Aanbouwen | noord 5,6/8,4 m, zuid 7,2/10,4 m, lage strook 6 m | footprint, DSM |

## Kosten

31 254 driehoeken, GLB 1 777 kB (baksteen 7 590, ijzer 3 364, schrijnwerk 16 121, natuursteen 3 764, dak 415); één knoop, alleen bestaande materialen → +0 draw calls. `?panden=0` toont de oude extrusie (gecontroleerd: `.cache/panden/aakerk/nul-1.png`).

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/aakerk/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| [Commons 40923190](https://commons.wikimedia.org/?curid=40923190) (Gouwenaar) | CC0 | 2015-06-11 | vanaf de Vismarkt (WNW), tele | koor, kruisbeuk, toren van ver; standpunt 1 (pose via PnP) |
| [Commons 30304610](https://commons.wikimedia.org/?curid=30304610) (Michielverbeek) | CC BY-SA 3.0 nl | 2013-08-04 | vanaf Schoolholm (NW) | zuidkruisarm, zijbeuk, toren schuin; standpunt 2 (PnP) |
| [Commons 26729045](https://commons.wikimedia.org/?curid=26729045) (Gouwenaar) | CC0 | 2013-06-17 | vanaf de UB (ZW), van boven | zijaanzicht noord, daken, dakkapellen, bekroning |
| [Commons 54374008–54374014, 54373996–54374005](https://commons.wikimedia.org/?curid=54374014) (Zairon) | CC BY-SA 4.0 | 2015-08-03 | toren en koor dichtbij | bekroning, kleuren, uurwerk, koorsluiting |
| [Commons 16663945–16663947](https://commons.wikimedia.org/?curid=16663947) (Aristonico) | CC BY-SA 3.0 nl | 2011-05-17 | Vismarkt, Korenbeurs | silhouet van ver |
| [Commons 62117859, 62117862, 51190599, 51327668](https://commons.wikimedia.org/?curid=62117862) (C messier) | CC BY-SA 4.0 | 2016 | toren noord, Brugstraat | romp, galmgaten, hoeklisenen |
| [Commons 19190791](https://commons.wikimedia.org/?curid=19190791), 5989148, 15054381 (Wutsje) | CC BY-SA 3.0 | 2009–2012 | westportaal, toren | portaal |
| [Commons 120376995–120391891](https://commons.wikimedia.org/?curid=120376995) (Agnes Monkelbaan) | CC BY-SA 4.0 | 2022-06-13 | portaal, steunbeer | portaal, diagonale steunberen |
| Commons 117975703, 117975378 (Gouwenaar), 134330354, 134331131, 45894024 (Michielverbeek), 42518979/80, 21156865/66, 194156696/699, 162264497, 50438940, 104852444 | CC BY-SA 4.0 / 3.0 nl / CC0 / PD | 2011–2023 | diverse | controle |
| Mapillary 292113085906341 | CC BY-SA 4.0 | 2020-06-21 | Brugstraat (oost) | standpunt 3 |
| AHN4 DSM/DTM (PDOK), bladen 933/934_2326/2327 | CC0 | — | boven | alle hoogtes |

**Gezien:** silhouet en hoogtes (DSM), de bekroning van alle kanten (geledingen, uurwerk in rood kader, vensters en
rode luiken, open lantaarns met balustrades, omloop, vlaggenmasten, vaan), romp met gebande hoeklisenen en galmgaten,
westportaal, zuid- en noordkruisarm met groot venster, zijbeuken met vensters, steunberen en dakkapellen, koorsluiting
met kooromgang, daken met dakkapellen.

**Geschat:**
- de onderste geledingen van de toren aan noord-, zuid- en oostkant (achter de zijbeuken en het schip);
- traceerwerk (eenvoudig: montants, roeden en een ring in de kop), de vensterhoogtes van de lichtbeuk;
- de indeling van de aanbouwen (sacristie/consistorie noord, kosterij zuid) en hun vensters;
- het aantal en de plaats van de dakkapellen; de dakruiter op de viering.

## Standpunten

```standpunten
1 foto:panden/aakerk/ref/c40923190-43.jpg campos=-49.50,2.04,202.10 look=-135.09,12.79,252.69 fov=17.5 up=0.092,0.994,-0.056
2 foto:panden/aakerk/ref/c30304610-43.jpg campos=-253.92,1.86,359.38 look=-332.71,42.53,313.15 fov=66.0 up=0.328,0.913,0.243
3 mapillary:292113085906341
```

Spawn (camera): Vismarkt `?campos=-49.50,2.04,202.10&look=-135.09,12.79,252.69&fov=17.5`,
Schoolholm `?campos=-253.92,1.86,359.38&look=-332.71,42.53,313.15&fov=66`, Brugstraat zie standpunt 3. Oud: plus `&panden=0`.

## Rondes

Vergelijkingen in `.cache/panden/aakerk/ronde<n>/vergelijk-<standpunt>.png` (niet in git).

1. Eerste bak (27,5k drh). Vismarkt: toren op plek, klok- en kroonlijsthoogte kloppen. Te doen: lantaarns dicht (moeten doorzichtig), spits ~10 % te breed, oker te citroen, lei te licht, baksteen te rood, maaswerkringen te fel, te weinig dakkapellen.
2. Lantaarns open (alleen klokkenstoel), lantaarn-/klokgeleding apothema 3,6→3,3 en 2,8→2,5, koepel slanker; kleuren bijgesteld; maaswerk als twee spitsboogjes + pas in steenkleur; 12 kapellen op schip/koor, 6 op de kribbe; hoekbanden toren vanaf 20 m.
3. Baksteen donkerder (zon maakt het roze), galmgaten hoger/smaller (35,6–38,4 m), blinde boog kleiner, zuidtransept-venster smaller en hoger beginnend (Schoolholm-foto).
4. Schip/koor 1,2 m lager (goot 25,6, nok 33,9: Vismarkt-foto t.o.v. torenkroonlijst), smalle kooromgangvensters, blinde spitsboog op oostwand zuidarm, kapellen op de kruisbeukschilden, kleine pinakels naast de hoektorentjes.
5. Torenbanden minder contrastrijk (Mapillary Brugstraat), baksteen iets bruiner. Restverschil zit vooral buiten de kerk (marktkramen, generatorpanden, bomen) en in de belichting; gestopt.

Bewust niet: open galmgaten met klokken, maaswerk in detail, westportaal-beelden, de kooromgang-kapellen van dichtbij (geen foto-standpunt).

## Herkleur (2026-12-24)

Baksteen (`brick`, `brickDark`, `brickTower`, `brickWarm`) is ×1,4 lineair lichter gemaakt: ronde 2 en 3 hadden het donkerder gekozen tegen de oude steenshader (~1,4–1,6× te licht). Hex = muurkleur overdag (`#563830` → `#654339`). **Gezien**: steenkleur op Commons 54374014/40923190 (zonbeschenen, warm roodbruin). **Geschat**: de exacte factor (1,4); lei, natuursteen en oker ongewijzigd. A/B: `?pandkleur=0` toont de oude kleurweg.
