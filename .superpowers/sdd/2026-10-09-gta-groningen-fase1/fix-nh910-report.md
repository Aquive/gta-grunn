# Rapport nh910 (noorderhaven-9 + noorderhaven-10)

Branch `wt/nh910` (niet gemerged/gepusht). 10 van 12 BAG-id's gebakken; geen was eerder gebakken (ook Hoge der A 37 zat niet in hoge-der-a-*).

## noorderhaven-9 (docs/panden/noorderhaven-9.md)
6 knopen: nh60-nw (De Compagnie), nh62a-nw, nh64-nw, nh64-w (hoekhuis, 2 gevels), nh65-so, nh-wf1c-so (Melkinrichting). 7.314 driehoeken, 131 kB.
Hex gemeten: 62a #9f7368 en 60 #a49192 (`--schaduw --wb` op wit stucco van 64 in de schaduw, Commons 44699871); 64 wit #ece9e2 (geklipt); 65/Wf1c #c7c1b8 (`--zon`, geen wb, Commons 10395475).
Spawn: `?campos=-622.0,5.3,-4.0&look=-592.0,6.5,8.0&fov=55` (60/62a/64), `?campos=-612.0,5.3,-24.0&look=-634.0,6.5,-39.0&fov=60` (65, Wf1c), `?campos=-626.0,5.3,38.0&look=-596.0,6.5,14.0&fov=50` (64 westgevel) + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## noorderhaven-10 (docs/panden/noorderhaven-10.md)
6 knopen: nh66-w, nh68-w, nh70-w, nh72-w, hda37-w, hda37-z. 4.902 driehoeken, 97 kB.
Hex gemeten (`--zon`, Commons 10675018 met `--wb` op wit stucco 64 in dezelfde zon): 66/68 #605956, 70 #5c4742, 72 #8b7c64 (dak #2f2e2f); Hoge der A 37 (Commons 11402244, `--zon`, geen wb want enige wit vlak in schaduw): baksteen #68574d (gem. van #5f4f47/#71604f), olijf #716e5c, geel #837344.
Spawn: `?campos=-626.0,5.3,40.0&look=-590.0,6.5,30.0&fov=55` (66-72), `?campos=-552.0,5.3,76.0&look=-568.0,6.5,58.0&fov=50` (Hoge der A 37) + referentielicht.

## Niet gebakken
- **Noorderhaven 63a (0014100010945852):** geen foto waarop het pand herkenbaar is (alleen smalle kopgevel naar het water).
- **Grote Markt 3 (0014100010904962):** adres klopt niet; klein gebouwtje (4,3 m, 1942) in het plantsoen bij de Werfstraat, geen foto/zichtbaar. Backlog-zorg: het adres in plakken.json corrigeren.

## Open punten
- Vorm 65/Wf1c is een vereenvoudigde doos (echte pand: hoge gevel met balustrades, ronde erker, schuine hoek); verbeterronde niet gedaan. Wf1c-erker weggelaten.
- 66/68: aantal assen geschat; torentje van 68 niet gebouwd. Daken overal geschat (gemeten dakvlakken lagen in schaduw).
- Hoge der A 37: de zuidgevel oogt in het spel lichter/roziger dan de foto; hex is gemeten (zon, geen wb) en niet bijgesteld.
- Commons-rate-limit: 7 agents tegelijk; downloads met retry.
- Dev-server 5476 gestopt.
