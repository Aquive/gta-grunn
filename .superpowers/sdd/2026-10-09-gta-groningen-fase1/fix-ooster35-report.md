# fix-ooster35: Oosterstraat herijking 46/51/53 + plak 3 + plak 5
Branch `wt/ooster35` (commits per onderdeel), niet gemerged/gepusht. Volledige vitest: 364 bestanden / 4032 tests groen. Vite 5471 gestopt.

## 1. Herijking oosterstraat-2 (met `fotokleur.mjs --zon --wb`)
| Pand | voor | na | wb-vak |
|---|---|---|---|
| 46 (+52 geschat) | #b4b8b4 | #b4b8b7 | 640,1450,100,40 wegmarkering (foto 883360812242357) |
| 47 / 49 (ook meegenomen: zelfde Mapillary-foto) | #463433 / #4d4746 | #463434 / #4e4748 | idem |
| 51a / 51b | #9ca9be / #7e899a | #a4a7b1 / #858891 | 392,110,10,80 wit kozijn (foto 238556074709997) |
| 53 | #888f93 | #8d8e8b | 765,450,35,100 witte zonbeschenen gevel van 51 (foto 821740931805985) |
Conclusie: de witbalans verandert weinig; het "blauwgrijs" komt vooral van `hexUitFoto` (koeler hex tegen de warme spelzon), niet van de camera. Bij 53 geven neutrale vlakken verschillende uitkomsten (wegmarkering #828fa5, asfalt #848f9f, witte gevel #8d8e8b): witte gevel gekozen (zelfde zon), alternatieven in de doc. Backlogpunt verwijderd.

## 2. oosterstraat-3 (45, 43, 41, 44, 42, 40; geen eerder gebakken)
13,8k driehoeken, 221 kB, +0 draw calls, glb-coplanar 3,2 m². Hexen (alle `--wb`): 45 #7f8fa0, 43 #433a38, 41 #abaaa3, 44 #604846, 42 #433d41, 40 #484144 (vakken/foto's in `docs/panden/oosterstraat-3.md`).
Spawn (poort 5173 + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`): `?campos=237.2,2.6,270.9&look=232.1,3.3,262.4&fov=53.6`; `?campos=238.2,2.5,275.5&look=235.4,3.7,266.0&fov=54.5`; `?campos=237.0,2.5,271.8&look=232.8,3.3,262.8&fov=51.7`.

## 3. oosterstraat-5 (24, 23, 22, 21, 20, 19; geen eerder gebakken)
11,3k driehoeken, 184 kB, +0 draw calls, glb-coplanar 1,0 m². Hexen: 19 #e3d9c8 (Commons-foto 'Oosterstraat 19.JPG', wb witte lucht), 20 #765f63, 21 #4f4b4f, 22 #abbab8 (Mapillary, `--wb`); 23 en 24 geschat (kleur van 21 resp. 20).
Spawn: `?campos=206.8,2.5,201.7&look=201.6,3.2,193.2&fov=52`; `?campos=209.6,2.5,205.6&look=206.4,2.7,196.1&fov=51.6`; `?campos=200.6,2.3,189.1&look=196.7,3.5,180.0&fov=51.5`.

## Open punten / zorgen
- **Shots:** plak 3 had 4 standpunten (1 meer dan max 3), plak 5 had 3; per plak 1 shot echt bekeken, geen verbeterronde gedaan (geen duidelijke VORM-afwijking gezien).
- **Baksteenhexen oogt in de zomerzon grauwer/donkerder dan de foto** (o.a. 21, 43, 20): smalle meetvakken tussen ramen en warme wegmarkering als wb-vak; niet op het oog bijgesteld. Herijken met een groter schoon vak of een Commons-foto. Lage zon/tegenlicht maakt `--zon` + `--wb` dubbel corrigeren mogelijk (wb haalt zonkleur weg, hexUitFoto compenseert de spelzon nog eens): methodiek bevestigen.
- **Oosterstraat 41:** foto toont ±13 m hoge crème gevel, BAG 6,4 m (waarschijnlijk mediaan over diep perceel); model 13,2 m. Idem 43/45 hoger dan BAG-eave. Gele portiek van 41 is massief blok i.p.v. nis; Vera-bord (44) groot.
- 24 en 23 bovenverdiepingen niet gezien (geschat), pui 23 uit RCE-omschrijving; 40 pui/bord geschat; Gelkingestraat-zijde van 41 niet gebakken.
- Commons: alleen Oosterstraat 19 had bruikbare foto's (ook File:Art nouveau in de Oosterstraat.jpg, PD, niet gebruikt). Mapillary-poses meters af, geen dx gezet.
- `.cache/mapillary/img/813302169287947.jpg` aan de gedeelde cache toegevoegd (gitignored) voor verify-pand.
- Hulpscripts: scratchpad `ooster35/` (proj.mjs: foto-projectie van BAG-punten, vis.mjs: foto's per gevel).
