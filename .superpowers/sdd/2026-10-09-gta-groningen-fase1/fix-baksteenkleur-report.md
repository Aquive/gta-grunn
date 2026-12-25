# fix-baksteenkleur: overschiet de kleurpijplijn bij verzadigde baksteen? (branch wt/baksteenkleur, niet gemerged of gepusht)

## Conclusie
**De pijplijn klopt.** De gebakken-pandenpijplijn voegt geen verzadiging en geen helderheid toe ten opzichte van de rest
van de stad. Dat "te fel oranje" komt van drie andere dingen:
1. **Het licht waarin beoordeeld wordt.** Zonder `date=` speelt het spel op vandaag: nu december, met de zon op 13°,
   zonkleur 1/0,74/0,41 en een belichtingsadaptatie van 1,45×. Een muur naar de zon wordt dan oranje strijklicht:
   grijs `#808080` wordt `#bba98c`. Ook `verify-pand` (16-03 14:00) is al warmer en lichter dan de zomer.
2. **De hex wordt op het oog gekozen en is feller dan de foto.** Op zonfoto's gemeten (fotokleur.mjs) hoort bij
   Akerkhof 11 `#7e655f` en bij Akerkhof 15 `#91746a`. De scripts hebben `#86503f` en `#946a52`: ongeveer even licht,
   maar 1,7–2× zo verzadigd.
3. **Contrast met de buren en met de stenen dichtbij.** Generatorburen zijn grauwer (backlog). Dichtbij zijn de
   stenen ~1,3× zo verzadigd als het muurgemiddelde, omdat de voeg grijs is. Op echte foto's is dat 1,1–1,3×:
   binnen het bereik, iets aan de hoge kant.

Er is geen fix in `src/panden.js` nodig, en ik heb de shader niet aangeraakt. De kalibratie klopt: met de herkleurde
hex geven de A-kerk en de Martinitoren in de zomerzon ongeveer hun zonfoto terug.

## Metingen
Kleurchips (`scripts/meet-kleur.mjs`): vlak 1×1 m op 7 m, eigen camera 90 m boven de stad (geen schaduw of
occlusie), loodrecht naar de zon of ervan af, `wolken=0&sneeuw=0&kerstmarkt=0`, post hoog (AgX). Eindpixel =
lineair gemiddelde van het binnenste 70 %. "steen" = de donkerste 70 % van de pixels (voegen eruit). Varianten:
`lambert` (= generator), `std` (MeshStandard r1), `steenVer` (gebakken steenmateriaal, patroon uitgefaded) en
`steenDicht` (baksteenpatroon op ware grootte).

| hex (L/C OKLab) | licht | lambert | std | steenVer | steenDicht gem. | steenDicht steen |
|---|---|---|---|---|---|---|
| `#8e4530` (.48/.105) | jun 12:00 zon | `#b65636` .57/.133 | `#b55f43` .58/.119 | `#b75a3b` .57/.128 | `#b65a3e` .57/.126 | `#bb421f` .54/.163 |
| `#ac543b` (.55/.122) | jun 12:00 zon | `#cb6946` .63/.134 | `#cb7050` .64/.124 | `#cc6c4a` .64/.131 | `#ce6c4c` .64/.132 | `#d4542b` .61/.170 |
| `#654339` (.42/.050) | jun 12:00 zon | `#88523f` .50/.078 | `#8b5c4b` .52/.068 | `#8a5643` .51/.075 | `#8b5846` .51/.074 | `#8b4832` .48/.097 |
| `#808080` (.60/0) | jun 12:00 zon | `#98938b` .67/.013 | `#9b968e` | `#9a958d` | `#97928b` | `#8d8a83` |
| `#ac543b` | jun 12:00 schaduw | `#772e1d` .40/.106 | `#773324` | `#77301f` | `#793325` .42/.102 | `#7f200b` .40/.133 |
| `#808080` | jun 12:00 schaduw | `#4a5157` .43/.013 | `#4d535a` | `#4b5258` | `#4a5157` | — |
| `#ac543b` | **mrt 16 14:00 zon** (verify-pand) | `#e07e56` .69/.133 | — | — | `#e37f5a` .70/.134 | `#e86839` .67/.170 |
| `#808080` | mrt 16 14:00 zon | `#afa799` .73/.022 | — | — | `#aea698` | — |
| `#ac543b` | **dec 25 12:00 zon** (standaarddatum nu) | `#eb8252` .71/.144 | `#eb8759` | `#ec8455` | `#ed8256` .72/.144 | `#f26c3b` .69/.177 |
| `#808080` | dec 25 12:00 zon | `#bba98c` .74/.045 | `#beab8f` | `#bdab8e` | `#baa88c` | — |
| `#563830` (.37/.045) | dec 25 12:00 zon | `#9e5735` .53/.105 | — | — | `#9e5c3c` | `#9e4c2b` |

Zonlicht in het spel: juni kleur 1/0,92/0,78 (adapt 1,01); maart 14:00 1/0,88/0,67 (adapt 1,18); december
1/0,74/0,41 (adapt 1,45).

- **Pijplijn tegen de referentie:** `steenVer` en `steenDicht` (gemiddelde) wijken overal ≤ 0,01 L en ≤ 0,006 C af
  van Lambert. MeshStandard (volle glans) is iets fletser. De pandpijplijn voegt dus niets toe.
- **Licht:** een hex in de zomerzon wordt +0,08 L, met wat meer chroma en een tint +3°. In maart om 14:00 is dat
  +0,14 L, in december +0,16 L en gelen alle kleuren mee (grijs C 0,045).
- **Model:** `src/lib/kleurmeting.js` (`renderHex`, JS-tweeling van de grade met E zomer 1,28/1,23/1,14 en schaduw
  0,26/0,30/0,34) volgt de spelmeting binnen 4/255 (unit-test).

Foto tegen spel (zomerzon, model; zonbeschenen muurvak, lineair gemiddelde met voegen):

| pand | zonfoto (Commons) | gemeten gemiddelde | hex in het script | die hex in de spelzon | `hexUitFoto` |
|---|---|---|---|---|---|
| A-kerk, toren | 54374014 | `#925f4b` L .54 C .073 | `#654339` | `#8b5440` L .50 C .080 | `#6d4b41` |
| Martinitoren, steen | 54607578 | `#a08f75` L .66 C .042 | `#867d6e` | `#a2937c` L .67 C .037 | `#837867` |
| Akerkhof 15 | akerkhof-1/ref/p15 | `#ad8b79` L .66 C .049 | `#946a52` | — (C ~1,7× foto) | `#91746a` |
| Akerkhof 11 | akerkhof-1/ref/p11 | `#9e7c6e` L .61 C .047 | `#86503f` | — (C ~1,8× foto) | `#7e655f` |
| Akerkhof 13 | akerkhof-1/ref/p13 (half zon, flets) | `#837067` L .56 C .028 | `#865240` | — | — |
| Blekerstraat 1 | Mapillary s442 (bewolkt, vak onzeker) | ~`#6d5c56` | `#ac543b` | `#cb6946` | niet betrouwbaar |

Steen tegen gemiddelde chroma op foto's: A-kerk 1,11–1,19; Akerkhof 13 1,22–1,27 (witte voeg). In het spel 1,27–1,31.

## Opgeleverd (4 commits op wt/baksteenkleur)
- `src/lib/kleurmeting.js` met pure functies: `grade` (tweeling van src/post.js), `renderHex(hex, E)`,
  `hexUitFoto(foto, E)` (inverse), `LICHT`, `oklab`. Test `tests/kleurmeting.test.js` (9 tests: model tegen de
  spelmeting, inverse, A-kerk en Martinitoren).
- `scripts/fotokleur.mjs <foto> x,y,w,h [--zon]`: meet op een foto het gemiddelde, de steen en de voeg, en geeft de
  hex voor het bakscript.
- `scripts/meet-kleur.mjs`: de chipmeting, herhaalbaar.
- `docs/panden.md`: nieuwe sectie **Kleur kiezen** (meten, niet op het oog; beoordelen in
  `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0`; geen compensatie per script). Stap 5 verwijst
  ernaar.
- `docs/map.md`: verwijzingen in de regel "Gebakken panden".
- Niet aangeraakt: src/panden.js, src/post.js, de lucht, main.js en de bakscripts.

## Advies voor de bakscripts (niet zelf gedaan)
- **De 18 herkleurde scripts (×1,4 baksteen, ×1,6 natuursteen) niet terugzetten.** De A-kerk en de Martinitoren geven
  in de zomerzon hun zonfoto terug (ΔL ≤ 0,03, ΔC ≤ 0,006). Gemeten met `hexUitFoto` zijn ze 0–8 % te donker; dat
  rechtvaardigt geen nieuwe ronde.
- **Martinitoren "nog donkerder dan de zonfoto"** (backlog: `#605f58` tegen `#968874`): die meting was een
  schaduwmuur. In de zon geeft de hex `#a2937c` tegen een foto van `#a08f75`. Dat backlogpunt mag weg.
- **akerkhof-1 en -2 en blekerstraat-1**: niet met een factor aanpassen, maar per pand de hex opnieuw meten met
  `scripts/fotokleur.mjs --zon` op een zonfoto. Akerkhof 11 en 15 komen dan grijzer en bruiner uit (C ~0,04 in plaats
  van ~0,08) en de lichtheid blijft ongeveer gelijk. Blekerstraat-1 heeft alleen bewolkte foto's: laten staan tot
  er een zonfoto is.
- Andere scripts met "op het oog" gekozen, sterk verzadigde baksteen (C > 0,10) kunnen op dezelfde manier
  steekproefsgewijs gemeten worden.

## Backlog (voor de hoofdsessie)
- **Weg:** Middel "Baksteenkleur na kleurfix": opgelost als meetregel, de pijplijn klopt. Ook weg: "Martinitoren nog
  donkerder dan zonfoto" (dat was een schaduwmeting).
- **Nieuw (Middel):** de standaarddatum is vandaag. In de winter is het daardoor altijd oranje strijklicht met
  belichting 1,45×. Overwegen: een witbalans in de grade die naar de zonkleur meeloopt (zoals een camera of het oog
  zich aanpast), of een minder rode lage zon (blauw 0,41 is warmer dan ~4000 K). Dat raakt de hele stad en hoort
  bij lucht/AgX. Het eerdere zorgpunt uit fix-kleur ("zon vrij geel") hoort hier ook bij.
- **Nieuw (Licht, optioneel):** de steen dichtbij is 1,3× zo verzadigd als het gemiddelde, op foto's 1,1–1,3×. Ook
  is de voeg in het spel grijzer (C 0,035) dan op de zonfoto van de A-kerk (C 0,06, h 50). `VOEG.mix` 0,65 → ~0,5
  zou dat dempen zonder het gemiddelde te veranderen. Niet gedaan, want het is binnen het bereik.
- **Nieuw (Licht):** `verify-pand` vergelijkt standaard in het licht van 16-03 14:00 (+0,06 L warmer dan juni).
  Voor kleurrondes `--time 12:00 --extra "&date=2026-06-21"` gebruiken (staat in docs/panden.md), of een vlag
  `--kleurlicht` toevoegen.
- **Blijft:** "Gevelstijl uit Mapillary te grauw". `calibrateWall` maakt foto-hexen 1,12× lichter. Volgens het model
  is een zonfoto ~10 % donkerder als hex, maar Mapillary is meestal bewolkt. Dat is niet onderzocht.

## Testen (spawn-URL's)
- Zelfde pand in drie lichten: A-kerk `?x=-320&z=330&kerstmarkt=0&sneeuw=0&wolken=0` met `&date=2026-06-21&time=12:00`,
  `&date=2026-03-16&time=14:00` of zonder datum (december).
- Akerkhof (feller dan de foto): de spawn-URL's in fix-akerkhof-12-report.md, met `&date=2026-06-21&time=12:00`.
- Rekenen zonder browser: `node -e "import('./src/lib/kleurmeting.js').then(k=>console.log(k.renderHex('#ac543b')))"`.

## Controle
- `npx vitest run tests/kleurmeting.test.js`: 9/9 groen. Volledige suite (browserlock, maxWorkers 3): 361 bestanden, 4015 tests groen.
- Drie browserruns (chips juni, maart en december; de eerste run viel af door een ontbrekende `debug=1`), geen
  losse screenshots. Vite 5491 is gestopt.
- Hulpscripts: /private/tmp/claude-501/s/219603948244/scratchpad/baksteenkleur/ (meet.mjs, ana.mjs, foto.mjs,
  cmp.mjs, jun/mrt/dec.json + -zon.png).
