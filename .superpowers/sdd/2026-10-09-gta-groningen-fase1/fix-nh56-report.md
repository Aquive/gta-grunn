# Rapport nh56 (noorderhaven-5 + noorderhaven-6)

Branch `wt/nh56` (niet gemerged/gepusht). Geen van de 12 BAG-id's was eerder gebakken. Docs: `docs/panden/noorderhaven-5.md`, `noorderhaven-6.md`.

## noorderhaven-5 (31, 29, 25, 34, 36, 38)
6 knopen, 4.662 driehoeken, 99 kB, glb-coplanar 2,3 m². 3 shots, geen verbeterronde.
Hexen: 34 #6d5b56 (bewolkt, zonder wb: met wb op de crème sokkel wordt het roze), 36 #6d5559 (--zon --wb witte sokkel), 38 #8c6038 (wb witte band), 31 #61433d / 29 #6d544c / tegelplint #4d4f51 (Mapillary, wb wit kozijn), 25 baksteen #4c3f3a (script #5a4a43 geschat) en pleister geschat #c9c9c4.
Spawn: `?campos=-497.0,5.3,-86.0&look=-484.0,6.5,-62.0&fov=55` (34/36/38), `?campos=-500.8,5.3,-92.5&look=-510.0,6.5,-116.0&fov=50` (31/29), `?campos=-485.6,5.3,-100.1&look=-497.0,6.5,-123.0&fov=50` (25) + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## noorderhaven-6 (40, 42, 44, 46, 37, 39)
6 knopen, 6.885 driehoeken (letters ANTIQUITEITEN en CANNABIS LIGHT SHOP ~2,7k neon), 125 kB, glb-coplanar 0,7 m². 2 shots.
Hexen: 40 #c7a89b (--schaduw, zuidwand), 42 wit #f2f2f2 (--schaduw, geklipt) en baksteen = 40 (geschat), 44 = 40 (geschat, geen foto), 46 #a97d61 (--schaduw, smal vak), 37 wand #dbe7fb / kozijn #273e56 / kroonlijst #222f3a (--zon), 39 #ab857d (wb wit kozijn).
Spawn: `?campos=-518.0,5.3,-72.0&look=-504.0,6.5,-49.0&fov=60` (40–46), `?campos=-530.3,5.3,-76.7&look=-545.0,6.5,-98.0&fov=50` (37, 39).

## Open punten / zorgen
- **44 geheel geschat** (geen foto, gem. monument): overweeg weghalen.
- **42 en 46** grotendeels geschat (alleen randstrook op de foto's van 40 en 48); 42 baksteenkleur = 40 geschat.
- **25/27 (BAG 935165)**: één BAG-pand met twee uitbouwen (2,8 m en 1,8 m) die 8 m dieper naar het water steken; die staan nu als generatorgevel (rode baksteen) vóór mijn voorgevel van nr. 25 (zie spawn). De werkelijke gevel van 25 is op Mapillary alleen grazend gezien; welke uitbouw 'nr. 25' is, is onzeker. Achterbouw 27 niet gebakken.
- **Zuidwandkleur**: de zuidwandgevels staan in de schaduw; in het spel (schaduw) oogt 34/36/38 paarsgrijs. 34 is op een bewolkte foto gemeten, 36 en 38 op zonnige: als de gevel op de foto toch in de zon stond, zijn 40/42/46 (--schaduw) te licht en 36/38 goed. Niet op het oog bijgesteld.
- 38: één frontale bron (2017, oranjebruin); de foto van 36 (2010) toont dezelfde muur roder.
- 39: BAG-hoogte 3,5 m, foto's tonen twee lagen: model 7 m. Naam op de foto 'Cannabis Light Shop' (2020), OSM 'Seeds Shop'. 40: bord ANTIQUITEITEN is van een foto ±2010 (huidige zaak onbekend).
- Fotodekking: Mapillary alleen noordwand grazend (±65–70°); zuidwand alleen Commons. RCE-foto's uit 1980 zijn zwart-wit (alleen oriëntatie).
- Commons-rate-limit (429) door 7 agents: titels via pageids opgehaald; geen Harlingen-bestanden gebruikt.
- Nieuwe `--schaduw`-regel gemerged (`git merge fase1`).
