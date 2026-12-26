# Rapport gz1011 (Gedempte Zuiderdiep plak 10 en 11)

Branch `wt/gz1011`. Geen van de 12 BAG-id's was eerder gebakken (placements.json, scripts/bake, docs/panden gecontroleerd).

## gedempte-zuiderdiep-10 (47, 49, 51, 53, 55, 57) — 8.621 driehoeken, 156 kB, glb-coplanar < 2 m²
Hexen: 47 #795349, 49 #654b46, 51 #504444 (alle `--zon`, zonder wb), 53 #835854 en 55 #7d504c (Commons 2014 bewolkt, geschat), 57 stuc #f6efd6 (`--zon`). Vakken/foto's in `docs/panden/gedempte-zuiderdiep-10.md`. Geen `--schaduw` gebruikt.
## gedempte-zuiderdiep-11 (59, 61, 63, 65, 69, 71) — 9.622 driehoeken, 166 kB, glb-coplanar 2,8 m²
Hexen: 63 #745756, 65 #946c65, 69 #ad9180, 71 #827970 (`--zon`), 59 en 61 wit overbelicht → geschat #e6e6e2. Details in `docs/panden/gedempte-zuiderdiep-11.md`.
3 shots per plak, geen verbeterronde (volgorde/massa/hoogtes kloppen in de vergelijkingen; Luna → Cabin links→rechts klopt met foto).

## Spawn-URL's (poort 5173; + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 47/49/51: `?campos=78.419,1.956,497.738&look=69.098,2.643,501.294&fov=52`
- 47–55: `?campos=67.44,1.985,502.49&look=58.13,2.631,506.083&fov=52`
- 53–61: `?campos=49.439,2.019,509.811&look=40.169,2.748,513.492&fov=52`
- 59–63: `?campos=42.955,2.056,512.551&look=33.775,2.669,516.471&fov=52`
- 63/65 (Ekoplaza): `?campos=35.719,2.065,515.875&look=26.441,2.79,519.533&fov=52`
- 69/71 (Luna, Cabin): `?campos=-11.231,1.626,531.247&look=-20.479,5.142,529.794&fov=68`

## Open punten
- Identiteit 69/71: Mapillary-poses wijken enkele meters af. Op basis van BAG-breedte en de 2018-foto's: 69 = Café de Luna, 71 = The Cabin (hoekpand). OSM okt. 2026 noemt op 71 Hamming van Seventer; en plak 12 heeft 73 als Chaplin's Pub met dezelfde donkergroene pui/crème: mogelijk dezelfde zaak (The Cabin → Chaplin's). Controleren. Opschrift THE CABIN staat er nu op (zichtbaarheid van de letters in het spel niet beoordeeld).
- 53/59: 2020 stond De Herbivoor op 59, OSM 2026 op 53 → bord op 53, 59 = Don Juan (geschat, geen foto).
- Kleuren 53/55 (bewolkt, geschat), 59/61 (overbelicht, geschat), 71 (klein vak met voeg), kozijnen/luifels/pui's overal geschat.
- Nr. 67 (tussen 65 en 69) en de ontbrekende hoeken liggen buiten de plakken.
- 49/51 bovenste lagen en alle daken geschat; Amsterdamse-Schoolronding van 49 en 61 benaderd met blokken.
- Meetvakken zijn met de hand gekozen op schuine foto's; een vak met rand-contaminatie is vervangen (zie docs).
- `docs/straatref/gedempte-zuiderdiep.md` bestaat in mijn branch alleen met mijn sectie: bij het landen met de andere agents samenvoegen (add/add-conflict verwacht). placements-conflict: `node .superpowers/merge-placements.mjs`.
