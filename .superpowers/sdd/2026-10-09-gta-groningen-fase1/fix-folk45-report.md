# fix-folk45: Folkingestraat plak 4 en 5 (12 panden)
Branch wt/folk45 (poort 5476, gestopt). Docs: docs/panden/folkingestraat-4.md, -5.md (hexen, foto, vak, wit-anker per pand).
- Plak 4 (22, 24, 26, 25, 27, 29): 6,3k driehoeken, 129 kB. Plak 5 (31, 30, 34, 36, 35, 37): 11,6k driehoeken, 196 kB. +0 draw calls. Geen overlap/glb-coplanar-meldingen.
- Gemeten met nieuwe regel (`--schaduw --wit`): 29 #635650, 25 #5f5d64, 31 #95736c, 34 #796664. `--zon`: 30 #856d64 (2 vakken), 35 #352827, 37 #262224 (ondergrens). 36 #4b4c53 geschat (anker 14 % overbelicht). Witte pleisterwanden (22, 24, 27) en 26 geschat.
- Volledige vitest na `git merge fase1`: 364 bestanden / 4037 tests groen.
Open punten: Mapillary-poses liggen meters naast de foto, vergelijking indicatief; BAG-hoogte 26 (3,76 m) wijkt af van de foto (gebakken 6,6 m); É ontbreekt in lettertype (HET KADOCAFÉ); 24: OSM 't Voor Thee wint van foto The Clown; straatref-tabel verwisselde nummers 25/27/29/31 (hersteld via OSM); donkere baksteen 37/35 en 36 mogelijk te donker (belichting foto); 31-noordhelft en dakken geschat.
Spawn: zie docs/panden/folkingestraat-4.md/-5.md (referentielicht-parameters).
