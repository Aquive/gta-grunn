# Rapport nh78 (noorderhaven-7 + noorderhaven-8)

Branch `wt/nh78` (niet gemerged/gepusht). `fase1` is bij de start van het kleurwerk in de branch gemerged (`--schaduw`).
Van de 12 BAG-id's was er 1 al gebakken: **0014100010916575 (Noorderhaven 41)** in `zoutstraat-1` → overgeslagen. De overige 11 zijn gebakken.

## noorderhaven-7 (docs/panden/noorderhaven-7.md)
5 knopen (nh48, nh50, nh52, nh54, nh45), 6.239 driehoeken (letters kunsthandel/Peter ter Braak ~1,9k), 110 kB, glb-coplanar 1,0 m². 1 verify-run (2 standpunten), geen verbeterronde.
Hexen: 48 #d2aa88 (`--zon --wb` op wit kozijn van de buur; zonder wb #dca86e), 50 #433937 (`--zon --wb`), 45 #756767 (bewolkt, wb op wit kozijn buur), olijf #484438, 48 kozijn #ffbc49 (dun vak, geklipt), 52 #433937 en 54 #787074 = **geschat** (geen foto).
Spawn: `?campos=-538.0,3.0,-58.0&look=-524.5,5.5,-37.0&fov=48` (48+50), `?campos=-552.0,3.0,-50.0&look=-536.0,5.0,-30.0&fov=50` (52+54), `?campos=-576.5,2.0,-63.8&look=-580.0,5.0,-81.0&fov=50` (45) + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## noorderhaven-8 (docs/panden/noorderhaven-8.md)
7 knopen (nh56-voor, nh56-zij, nh58, nh47, nh49, nh51, nh61), 5.193 driehoeken, 103 kB, glb-coplanar 0,6 m². 2 verify-runs (3+2 shots; de tweede alleen omdat de Mapillary-pose in het spel niet klopte).
Hexen: 56 #b25041 (wb op wit kozijn), 56 zijgevel #dbccb5, 47 poort #12202d/omlijsting #7e7d6c, 49 #787074, 51 #918589 (klein vak), 61 #c7c0b0 (kozijn #786259, plint #987b60), 58 #756767 = **geschat** (= 45).
Spawn: `?campos=-571.5,2.5,-26.0&look=-548.0,6.0,-20.0&fov=55` (56), `?campos=-585.0,3.0,-30.0&look=-566.0,6.0,-11.0&fov=55` (58), `?campos=-576.5,2.0,-63.8&look=-584.0,5.0,-78.0&fov=60` (45/47/49/51), `?campos=-603.0,2.0,-44.5&look=-618.2,5.5,-57.5&fov=55` (61) + referentielicht.

## Open punten / zorgen
- **52, 54 en 58 geheel geschat** (geen enkele foto: Commons-treffers op die nummers zijn Harlingen, Mapillary dekt de zuidwand niet). Overweeg weghalen als dat te gokkerig is.
- **Volgorde 45/47/49/51** is afgeleid uit footprintbreedtes en de volgorde in Mapillary; niet bevestigd met een adresbord.
- **ProPhoto-valkuil**: Commons 'Noorderhaven 56.jpg' had een ProPhoto-profiel; `fotokleur.mjs` meet dan grijs. Eerst `magick … -profile "/System/Library/ColorSync/Profiles/sRGB Profile.icc"`. Overweeg `fotokleur.mjs` dit zelf te laten doen.
- **Mapillary-kleuren (49, 51, 45, 61) zijn grauw** (bewolkt, telefoon-HDR; C ≈ 0,01-0,02): de gebakken gevels staan lichter/roze-grijzer dan de foto's op het oog lijken. Niet bijgesteld (regel: meten); een zonfoto zou beter zijn.
- 51: meetvak klein (14×80 px, grazend); 48-kozijn dun vak, geklipt.
- Commons 2010 'Noorderhaven 48.jpg' staat tegen de zon in: `--schaduw` gaf #fffff5 (overbelicht) → niet gebruikt; kleur 48/50 uit de zonfoto van 2013 met wb.
- Mapillary-pose (`mapillary:<id>`) valt hier in het spel enkele meters/graden ernaast; gebruik `foto:` met eigen campos.
- 56: hoek gezien op ±50°, hoogtes/dakkapellen geschat; zijgevel is de eerste 6,7 m van de 5e Drift-wand.
- 47: de muur boven de garagepoort is in werkelijkheid de zijgevel van 49; BAG-hoogte 8,1 m klopt niet met de lage garage (model 5 m, schil zakt mee).
