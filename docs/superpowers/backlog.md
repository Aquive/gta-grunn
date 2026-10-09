# GTA Groningen – backlog (100 punten, geprioriteerd op herkenning)

Prioriteit: P1 = direct herkenbaar voor een Groninger, P2 = sfeer en geloofwaardigheid, P3 = gameplay en afwerking, P4 = techniek en polish. Binnen een klasse: hoogste herkenning per uur werk eerst. Status: ☐ open, ◐ in plan (taaknummer), ☑ klaar.

## P1 – Herkenning (wat Groningen Groningen maakt)
1. ☑ T15 Echte gebouwhoogtes en dakvormen uit 3D BAG
2. ☑ T17 Stadhuis: wit, pilasters, fronton, zuilen
3. ☑ T17 Goudkantoor: trapgevel, zandstenen banden
4. ☑ T17 Noordwand Grote Markt: wederopbouw met arcade
5. ☑ T14 Martinitoren: geledingen, zandsteen, groene spits
6. ☑ T14 Der Aa-kerk: gele baksteen, donkere ui-spits
7. ☑ T14 Forum: schuine lichte platen
8. ☑ T24 Academiegebouw: neorenaissance speklagen, twee torentjes, centrale ingang met trap
9. ☑ T24 Martinikerk: steunberen, hoog koor, leien dak, roosvenster
10. ☑ T24 Korenbeurs aan de Vismarkt: neoclassicistisch, zuilenfront, beelden-nissen
11. ◐ T35 Hoofdstation (buiten bbox-rand): bbox 150 m naar het zuiden uitbreiden en station als landmark
12. ◐ T34 Prinsenhof en Prinsentuin: tuinmuur, zonnewijzerpoort, hagen
13. ☑ T24 Nieuwe Kerk op het Nieuwe Kerkhof: kruisvorm, toren met lantaarn
14. ◐ T35 Groninger Museum (Mendini): kleurige gestapelde paviljoens op het water, bbox zuid
15. ◐ T34 Harmoniegebouw / universiteitsbibliotheek: rood-witte blokken
16. ◐ T35 Oosterpoort: donkere cultuurblok, grote glaspui
17. ◐ T34 Herestraat: winkelpuien, luifels, geen auto's (voetgangers later)
18. ◐ T21 Vismarkt: markt (T21), Korenbeurs (10), Der Aa-kerk (6)
19. ◐ T18 Fietsenrekken overal uit OSM-capaciteit
20. ◐ T18 Bomen uit OSM-punten
21. ◐ T18 Gele Qbuzz-bussen bij haltes
22. ◐ T20 Winkel- en horecanamen als gevelborden
23. ◐ T21 Markt op Vismarkt en Grote Markt
24. ◐ T21 Terrassen zuidzijde Grote Markt
25. ◐ T25 Grachtkades: kademuur 1,2 m langs waterranden (uit water-polygonen), donkere baksteen
26. ◐ T25 Bruggen: waar wegen water kruisen een brugdek met leuningen; de "Herebrug" en "Visserbrug" als ophaalbrug-silhouet
27. ◐ T26 Kinderkopjes op alle `highway=pedestrian` met `surface=sett` of `cobblestone` uit OSM
28. ◐ T26 Rode fietspaden alleen waar OSM `cycleway` of `bicycle=designated` zegt (nu alle cycleways)
29. ◐ T26 Gele wegmarkering: Nederlandse onderbroken kantlijnen, haaientanden bij voorrangskruisingen (OSM `highway=give_way`)
30. ◐ T32 Nederlandse verkeersborden: 30-zone, inrijverbod, voorrang; uit OSM `traffic_sign` en maxspeed
31. ◐ T32 Straatnaamborden ook in 3D op gevelhoeken (klein blauw bordje) bij straatbegin
32. ☐ Nederlandse huisnummers op gevels (BAG-adressen via PDOK, later)
33. ☐ Gronings vlag-kleuren in UI-accenten (rood-wit-blauw-groen)
34. ☑ T19 Beiaard Martinitoren (T19) en kerkklok op het hele uur
35. ☑ T19 Fietsbel en meeuwen als stadsgeluid
36. ◐ T34 Wederopbouw-stijl Oostwand/ Waagstraat (Natalini) juist zetten: rode baksteen, ronde erkers
37. ◐ T20 Jumbo/AH/HEMA-huiskleuren op hun borden (T20 woordenboek)
38. ◐ T40 Stadsbus rijdend over OSM-busroutes (relations `route=bus`) — fase 2
39. ◐ T40 Fietsers rijdend over fietspaden en straten — fase 2
40. ◐ T41 Voetgangers in de Herestraat en op de Grote Markt — fase 2

## P2 – Sfeer en geloofwaardigheid
41. ◐ T37 Dakkleur per pand uit PDOK-luchtfoto (gemiddelde kleur boven footprint)
42. ◐ T28 Gevelstijl per bouwjaarklasse (T15 era-palet) verfijnen: dakkapellen, kroonlijsten vóór 1900
43. ◐ T28 Trapgevels en klokgevels op panden van vóór 1700 (BAG bouwjaar) als geveltop-vorm
44. ◐ T28 Schoorstenen op schuine daken (1 per 8 m nok)
45. ◐ T28 Dakkapellen op schuine daken van woonhuizen
46. ◐ T28 Ramen alleen op buitenmuren (BAG `on_footprint_edge`), niet op scheidingsmuren
47. ◐ T28 Deuren op de begane grond aan de straatkant
48. ☐ Regenpijpen en luifels voor winkels
49. ◐ T29 Water: lichte golfanimatie (uv-scroll) en reflectiekleur van de lucht
50. ◐ T25 Bootjes in de Diepenring (statisch, 6 stuks)
51. ◐ T32 Bankjes, prullenbakken, fietsnietjes uit OSM `amenity=bench`/`waste_basket`
52. ◐ T29 Lantaarns branden bij nacht (emissive) — dag/nacht-cyclus met toets T
53. ☐ Schaduwen hoger van kwaliteit (cascaded of PCF soft) binnen 60 fps
54. ◐ T29 Lucht: zachte wolkenlaag (procedurele noise-sprite) i.p.v. effen kleur
55. ◐ T37 Regenmodus (Groningen!) met druppels op het scherm en nat wegdek (hogere reflectie)
56. ◐ T37 Vogels (meeuwen) als kleine sprites boven de Diepenring
57. ◐ T26 Trottoirbanden: 0,12 m verhoogde stoep langs wegen, auto hobbelt (kleine pitch)
58. ◐ T26 Zebrapaden uit OSM `crossing=zebra`
59. ◐ T32 Verkeerslichten (statisch) bij `highway=traffic_signals`
60. ◐ T32 Grasranden en perken uit OSM `landuse=flowerbed`
61. ◐ T26 Geparkeerde auto's langs straten met `parking:lane` (OSM) in NL-kleuren (veel grijs/zwart/wit)
62. ◐ T37 Ambient occlusion-achtig donkerder voetstuk van gevels (vertex color onderaan)
63. ◐ T29 Gevel-variatie: ramen willekeurig verlicht in de avond
64. ◐ T37 Reclame-uitingen op blinde muren (procedureel, Gronings: "Groningen, er gaat niets boven")
65. ◐ T37 Gronings dialect in UI-teksten als optie ("Moi!", "Goud zo")

## P3 – Gameplay en afwerking
66. ☑ T23 Missies "rij naar straat X" met snelheidspunten
67. ◐ T31 Missietypes: bezorg bij landmark, haal op bij station, "fotografeer" (stop binnen 10 m, 2 s)
68. ◐ T31 Combo-bonus: meerdere missies zonder botsing
69. ◐ T31 Tijdslimiet-modus en highscore-lijst in localStorage
70. ◐ T41 Politie-achtervolging na 3 botsingen (wanted-sterren) — fase 2
71. ◐ T36 Checkpoints-race over de Diepenring (ronde om de binnenstad)
72. ◐ T31 Drift-score: punten voor gecontroleerde slides
73. ◐ T31 Richting-pijl boven de auto naar het missiedoel
74. ☐ Minimap: zoom met +/−, noorden-vast-optie
75. ◐ T30 Grote kaart (toets M → nu geluid; kaart op toets K) over het scherm met alle straatnamen
76. ◐ T36 Gamepad-ondersteuning (Gamepad API)
77. ◐ T36 Touch-bediening (virtuele joystick) voor mobiel
78. ◐ T36 Auto-keuze: 3 kleuren/modellen (hatchback, bestelbus, Qbuzz-bus rijden!)
79. ◐ T30 Achteruitrijcamera / vrije camera (toets C)
80. ◐ T30 Fotomodus met vrije camera en zonder HUD (toets P), download PNG
81. ☐ Schade-indicatie (deuken via mesh-offset) en respawn-kosten
82. ◐ T29 Koplampen aan bij nacht, met echte spotlights
83. ◐ T30 Pauzemenu (Esc) met bediening, geluid aan/uit, kwaliteit laag/hoog
84. ◐ T22 Instructies-overlay bij eerste start (T22 titelscherm)
85. ◐ T36 Deelbare link naar positie (URL-sync van ?x=&z=&h= tijdens rijden, debounced)

## P4 – Techniek en polish
86. ◐ T38 Buildings.bin gzip/brotli via hosting en loader met voortgangsbalk
87. ◐ T33 Frustum-culling per 100 m-tegel: gebouwen in tegels mergen i.p.v. per materiaal stadsbreed
88. ◐ T38 LOD: buiten 400 m alleen blokken zonder ramen
89. ☐ Instancing van ramen i.p.v. textuur (optioneel, mooier bij dichtbij)
90. ◐ T38 Textuur-atlas voor alle gevelstijlen (1 materiaal, minder draw calls)
91. ◐ T33 Web Worker voor het decoderen van buildings.bin en het bouwen van geometrie
92. ◐ T33 Deterministische seed voor alle "willekeur" (kleuren, kramen) via één PRNG
93. ◐ T38 Playwright-screenshots in CI (GitHub Actions) + GitHub Pages deploy
94. ◐ T38 Unit tests voor hud-hysterese en missie-UI (DOM-tests met jsdom)
95. ◐ T33 Performance-HUD (fps, draw calls, triangles) achter toets F
96. ◐ T33 Foutpad voor WebGL-niet-beschikbaar met nette melding
97. ◐ T33 Pipeline-stap `npm run build:all` die OSM + BAG + city.json + bin in één keer doet, met checksum-cache
98. ◐ T33 README met screenshots, bronvermeldingen en "hoe voeg je een landmark toe"
99. ◐ T38 Spec en plan bijwerken naar de werkelijke architectuur (BAG, props, missies)
100. ◐ T38 Code-opschoning: dubbele texture-caches, magic numbers naar constanten, ESLint

## Afgewerkt / in uitvoering
- Klaar: T1–T17, T19, T23, T24, T27, T39 (changelog)
- Loopt: T18 (props), T20 (borden)
- Gepland: T21 T22 T25 T26 T28 T29 T30 T31 T32 T33 T34 T35 T36 T37 T38
