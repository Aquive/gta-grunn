# Martinitoren en Martinikerk (Martinikerkhof 1 en 3)

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/martinitoren.mjs` → `public/models/martinitoren.glb`.
Eén knoop `martini` voor toren én kerk, op landmark-footprints `5103` (martinitoren) en `5104` (martinikerk); beide
ids staan in `bag`, dus `markPanden` zet `pand3d` op allebei en `buildLandmarks` slaat `buildMartinitoren` en
`buildMartinikerk` over. Met `?panden=0` komen de oude modellen terug (gecontroleerd, `.cache/panden/martinitoren/nul-2.png`).
Anker = midden van de westgevel van de toren (106,19; 4,772), richting 250,76°. `breedte` staat op 46,4 m (volle
kerkbreedte), zodat de rooktest in `tests/panden.test.js` het hele complex dekt. Test: `tests/martinitorenPand.test.js`.

Toren: Bentheimer zandsteen, vier verjongende geledingen 1469–1482, houten koperbeklede bekroning 1627 (RCE 18553).
Kerk: baksteen, schip met vijf dwarse zadeldaken (topgevels noord en zuid), hoogkoor met kooromgang (RCE 18555).

| Onderdeel | Maat | Bron |
|---|---|---|
| Voet toren | 16,0 × 16,8 m | footprint 5103 |
| Geleding 1 / 2 | tot 15,1 / 40 m, breedte ~15 m | AHN4 DSM-profiel, Commons 54607578 |
| Geleding 3 | 40–57 m, ~13,2 m | AHN4 DSM, Commons 54607578 |
| Geleding 4 (klok) | 57–70 m, ~11 m, klok Ø 3,5 m op 62,3 m | AHN4 DSM, Commons 54607578 |
| Lantaarn 1 / 2 | 70,6–76,9 / 77,8–84,0 m, galerijen 77,8 en 84,8 m | AHN4 DSM (~78/~83,5), Commons 54607578 (verhoudingen) |
| Kroon, bol, vaan | kroon tot 90,7, bol 92–93, windvaan tot 96,9 m | AHN4 DSM-top, Commons 54607578, 117975842 |
| Schip | goot 16,5, nok 24 m, 5 dwarskappen (nokken N-Z) + langsnok | AHN4 DSM |
| Koor | lichtbeuk goot 26,5, nok 34,5 m; omgang goot 12,8 → 18,5 m | AHN4 DSM, Commons 117975842 |
| Noordkapel / zuidaanbouw | nok 20 m / ~10 m | AHN4 DSM |

## Bezoekers: beklimmen en uitzicht (eerste trans)

In het spel: `src/lib/torenUitzicht.js` (puur, `tests/torenUitzicht.test.js`) + `src/torenUitzicht.js` (hekwerk, deuren,
bordjes, overgang, verrekijker); koppeling in `main.js` via `lib/walkables.js` (samen met het Forum). `?toren=0` = uit.

| Wat | Waarde | Gezien / geschat | Bron |
|---|---|---|---|
| Bezoekersomloop | eerste trans, **39 m** (alleen deze is open; de andere transen zijn dicht) | gezien (tekst) | gemeente Groningen, *Boek Martinitoren* (plan centrale entree, z.d., binnenstadvoorjou.groningen.nl/media/1/Martinikerk/BOEK-MARTINITOREN-v12-gecomprimeerd.pdf, geraadpleegd 2026-12-18): "Op de eerste trans, op 39 meter hoogte, stap je naar buiten"; VisitGroningen: "walk around the tower at a height of 39 metres"; nl.wikipedia: "3 transen, waarvan één toegankelijk voor publiek" |
| In het model | bovenkant kroonlijst geleding 2 = **40,0 m** boven de stoep (AHN4-dakrand); omloop tussen muur geleding 3 (hu 6,5 / hv 6,7) en balustrade (7,6–7,85 / 7,9–8,15) | gebouwd | `scripts/bake/martinitoren.mjs` `tierTop(t1)`; bake ongewijzigd (plateau en balustrade bestonden al) |
| Treden | hint "± 260" (en.wikipedia: wenteltrap van 260 treden); gemeente noemt 311 tot boven, VisitGroningen "nearly 300" | bronnen verschillen | zie links |
| Ingang | in het **torenportaal aan de westzijde (Grote Markt)**, achter een draaihek naar de wenteltrap; de doorgang onder de toren is sinds 2001 met hekken dicht | gezien (tekst), plek in het portaal geschat | Boek Martinitoren ("De ingang naar de toren is afgeschermd door een streng hekwerk", "het huidige, strenge draaihek ... naar de wenteltrap"); nl.wikipedia |
| Kaartjes | Groninger Store / VVV in het Forum (begane grond), munt voor het draaihek | gezien (tekst) | visitgroningen.nl, kidsproof.nl |
| Hekwerk op de omloop | sinds de valongelukken; in het spel 2,3 m boven de vloer, spijlen h.o.h. 0,16 m | bestaan gezien (tekst), vorm en hoogte geschat | nl.wikipedia ("hekwerk geplaatst op de eerste torenomgang") |
| Trapdeur boven | westkant onder de zuidelijke zijnis van geleding 3 | geschat | — |

Spawn: deur `?x=102.4&z=6.1&h=1.23` (portaal, E = beklimmen), omloop `?toren=omloop` (E bij de trapdeur = naar beneden).
Verrekijker: **Z** of **rechtermuis** ingedrukt houden op de omloop (fov 60 → 14, muis op/neer = kijkhoek).
Uitzicht: op de omloop wijkt de mist (×1,7 / ×1,8, overdag 595–1980 m) en gaat `camera.far` naar 2200 m (`?torenzicht=0` = zonder);
gemeten 60 fps (vsync), 185–285 draw calls boven (beneden op de Grote Markt ~190–300). Geen cel- of afstandscull die vanaf
hoogte iets weghaalt (`cellCull` = alleen frustum, bomen via impostors).

## Kosten

44 740 driehoeken, 2 353 kB GLB (natuursteen 33 168, schrijnwerk 5 374, ijzer 1 863, baksteen 4 059, dak 276).
Geen glas (donkere ruiten in ijzer), geen extra draw calls (gedeelde materialen). Geen strepen < 5 cm en geen
overlappende coplanaire vlakken van verschillende kleur (galmborden als brede planken, steenvlekken als echte vlakken),
dus geen flikkering op afstand.

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/martinitoren/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| [Commons 54607578](https://commons.wikimedia.org/?curid=54607578) (Zairon), ook 54607569/570/574/577 | CC BY-SA 4.0 | 2015 | westgevel vanaf de Grote Markt | geledingen, nissen, klok, bekroning, standpunt 1 |
| [Commons 117975842](https://commons.wikimedia.org/?curid=117975842), 117975684 (Gouwenaar) | CC BY-SA 4.0 | 2022 | van boven uit het oosten (Forum) | schip, topgevels, koor, daken, standpunt 2 |
| [Commons 120737402](https://commons.wikimedia.org/?curid=120737402), 121289466 (Agnes Monkelbaan) | CC BY-SA 4.0 | 2022 | toren schuin | steenkleur, portaal |
| [Commons 23552293](https://commons.wikimedia.org/?curid=23552293) (A. J. van der Wal) | CC BY-SA 4.0 | 1983 | archief | toren |
| [Commons 85793442](https://commons.wikimedia.org/?curid=85793442) (hardscarf) | CC BY-SA 3.0 | 2019 | toren | bekroning |
| [Commons 51114208](https://commons.wikimedia.org/?curid=51114208) (C messier) | CC BY-SA 4.0 | 2016 | koor oost | koor, omgang |
| Commons 194156586/588/597 (Dosseman) | CC BY-SA 4.0 | 2014 | diverse | details portaal, galerijen |
| Commons 28216186 (Effeietsanders) | CC BY-SA 3.0 nl | 2013 | interieur/kerk | kerk |
| Commons 23874325 (plattegrond) | CC BY-SA 4.0 | — | plan | plattegrond kerk |
| Commons 54123654, 10429410 (Wutsje) | CC BY-SA 4.0 / 3.0 | 2014 / 2010 | kerk noord | noordgevel, kapel |
| Commons 45894025 (Michielverbeek), 34031604 (Tenar80), 21233468 (Baykedevries), 21255477 (Ziko) | CC BY-SA 4.0 / 2.5 / 3.0 nl / 3.0 nl | 2004–2015 | diverse | controle |
| Mapillary 2611954995763947, 910490856184381 | CC BY-SA 4.0 | 2018 / 2020 | Grote Markt, Oosterstraat | toren van ver, standpunt 3 |
| AHN4 DSM/DTM (PDOK), blad 935_2328 | CC0 | — | boven | alle hoogtes |
| RCE monumentenregister 18553, 18555 | CC0 | — | tekst | bouwgeschiedenis, indeling |

**Gezien:** westgevel van de toren (alle geledingen, portaal, nissen, galmgaten, klok, balustrades, waterspuwers,
bekroning), zuid- en noordkant van de toren schuin, schip en koor van boven/oost (topgevels, vensters, daken, dakruiter),
alle hoogtes uit de DSM.

**Geschat:**
- de oostgevel van de toren (gelijk aan de west, zonder portaal) en het traceerwerk in de nissen;
- de beelden in het portaal (eenvoudige blokvormen) en het zonnewijzer-vlak op de zuidgevel;
- de vorm van de kroonribben en het paardje op de windvaan;
- de indeling van de noordgevel van de kerk, de sacristie en de zuidaanbouw;
- de steenkleur (verweerde Bentheimer, grijsbruin; in het spel ~20 % donkerder dan gemeten, omdat het spel lichter belicht).

## Rondes

`.cache/panden/martinitoren/ronde1/` … `ronde4/` (vergelijk-1..3).
1. Model laadt, oude landmarks weg; toren te licht en egaal beige, kerk te rood.
2. Standpunt 1 vervangen door een dichtbij-foto (Commons 54607578, pose via PnP); steen donkerder, kroon en topgevels (grote witte nissen) bijgesteld.
3. Hele torenwanden gemêleerd (blokken met eigen tint, ook tussen de nissen), baksteen donkerder.
4. Steen nog donkerder, lantaarns ~12 % hoger (verhouding kroon/toren klopt nu met de foto's). Wat overblijft zit
   vooral buiten het pand (bomen, Forum, belichting/lucht), plus de iets lichtere steen bij tegenlicht.

## Standpunten

```standpunten
1 foto:panden/martinitoren/ref/c54607578-43.jpg campos=36.65,30.62,52.79 look=120.56,42.10,-0.38 fov=59.1 up=-0.105,0.993,0.048
2 foto:panden/martinitoren/ref/c117975842.jpg campos=226.24,38.21,33.52 look=158.11,38.55,-39.68 fov=63.6 up=0.025,1.000,-0.018
3 mapillary:910490856184381
```

Spawn (camera): Grote Markt `?campos=36.65,30.62,52.79&look=120.56,42.10,-0.38&fov=59.1`,
Martinikerkhof van boven `?campos=226.24,38.21,33.52&look=158.11,38.55,-39.68&fov=63.6`,
Oosterstraat van ver `?campos=212.908,2.478,215.503&look=209.003,3.603,206.366&fov=56.67`. Oude modellen: plus `&panden=0`.

## Herkleur (2026-12-24)

Steen (`stone*`, `ashlar`, `louvre`) ×1,6 en baksteen (`brick*`) ×1,4 lineair lichter: ronde 2 én ronde 3 (−20 %) waren tegen de oude steenshader donkerder gekozen. Hex = steenkleur overdag (`stone` `#6c6458` → `#867d6e`). **Gezien**: verweerde Bentheimer, grijsbruin met donkere blokken (Commons 54607578/120737402). **Geschat**: de factoren. De regel 'in het spel ~20 % donkerder dan gemeten' geldt niet meer.
