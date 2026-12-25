# Rapport ooster7-nh2 (oosterstraat-7 + noorderhaven-2)

Branch `wt/ooster7-nh2`, 2 commits (niet gemerged/gepusht). Geen van de 12 BAG-id's was eerder gebakken.

## oosterstraat-7 (docs/panden/oosterstraat-7.md)
8 knopen (o10, o8, o6, o2-voor, o2-hoek, o2-poele, o5, o3), 10.112 driehoeken, 190 kB, glb-coplanar 0,63 m². 6 shots in 2 rondes (verbeterronde: zonneschermen o5 materiaal, HASRET-letters, erkerruit coplanar, hoekkleuren herijkt met wb).
Gemeten hex: o5 #e9e3de (wb), o3 #75725c (--zon, geen wb), o2 rood #a6967a (wb kraagstenen) / geel #d4bc7f (--zon --wb spaarvelden) / toren #94816c, o6 #76787a (wb), o8 #8a7974 (wb), o10 #bab5a4 (wb).
Spawn: `?campos=176.5,2.4,148.0&look=186.0,5.0,152.5&fov=60` (6/8), `?campos=177.0,2.4,142.0&look=165.0,6.0,137.0&fov=60` (5/3), `?campos=168.5,2.4,121.0&look=179.0,9.0,131.0&fov=45` (hoek), + referentielicht-parameters.
Nieuw: `huisKit.mjs` optie `zones` (additief).

## noorderhaven-2 (docs/panden/noorderhaven-2.md, docs/straatref/noorderhaven.md nieuw)
6 knopen, 4.282 driehoeken, 93 kB, coplanar 0,23 m². 2 shots (overkant), geen verbeterronde.
Hex: n12 #c8cace, n10 #85796b, n8 #e1e1e5, n7 #cfcecb, n9 #837369 (wb), n11 #71554d (wb). Spawn: `?campos=-422.0,5.3,-142.0&look=-433.0,6.5,-158.0&fov=55`, `?campos=-409.0,5.3,-114.0&look=-401.0,6.0,-100.0&fov=50`.

## Open punten / zorgen
- Commons-metingen zonder neutraal vak (o3, o2 deels, n12/n10/n8/n7) zijn "geschat"; wb op schaduwkozijn gaf perzik (n7) en is verworpen.
- Foto's tonen Noorderhaven-baksteen roder dan gemeten hex (voegen/HDR); niet op het oog bijgesteld.
- o6/o8/o10 en Noorderhaven 8/10/12 alleen schuin/van ver of uit één foto: assen/hoogtes/pui geschat. Poelestraatgevel van de hoek en alle daken geschat.
- Konbu-bord, Hartendief-kleur geschat; Pearle: foto turquoise, `brandStyles` navy.
- Oosterstraat 1a (Dönerix) niet gebakken (ander BAG-id).
- Mapillary-pose-projectie onbetrouwbaar bij telefoonbeelden.
- Volledige vitest: 364 bestanden / 4033 tests groen. Vite 5471 gestopt.
