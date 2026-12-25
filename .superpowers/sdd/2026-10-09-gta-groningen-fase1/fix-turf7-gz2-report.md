# Rapport turf7-gz2 (turfsingel-7 + gedempte-zuiderdiep-2)
Branch wt/turf7-gz2 (fase1 erin gemerged voor `--schaduw`). Geen van de 12 BAG-id's was al gebakken.

## turfsingel-7 (docs/panden/turfsingel-7.md)
6 knopen (51, 72, Kruitlaan 1, 90, 83, 92), 6.294 driehoeken, 112 kB. Hex: 51 #c4c0ba (bewolkt, geen wb), 72 #ab918a (zon, geen wb), Kruitlaan 1 #89685e (zon+wb), 90 #7c6358 (zon+wb), 83 #675858 (bewolkt+wb betonpijler), 92 #958986 (--schaduw).
Spawn: `?campos=260.9,3.0,-202.3&look=249.2,5.0,-194.7&fov=40` (51), `?campos=294.8,1.7,-188.4&look=298,6,-216&fov=45` (72), `?campos=357.657,1.957,-89.484&look=352.941,2.511,-98.285&fov=55` (K1/90), `?campos=321.576,2.019,-84.803&look=326.355,2.076,-76.019&fov=53` (83), + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## gedempte-zuiderdiep-2 (docs/panden/gedempte-zuiderdiep-2.md)
6 knopen (108, 110, 112a, 116, 118, 120), 3.444 driehoeken, 84 kB. Hex: 108 #7d6260 (--schaduw+wb), 110/112a #979096 (bewolkt), 116 #9d7962, 118/120 #dcba93 (--schaduw).
Spawn: `?campos=-153.0,3.0,540.0&look=-153.0,5.5,556.0&fov=45` (110/112a).

## Open punten
- 110/112a spel lichtgrijs-lavendel vs donkerbruin op de foto (gemeten uit overbelichte/HDR Commons-foto, niet bijgesteld).
- 116/118/120: geen bruikbare foto (≥ 30 m, schuin): alles geschat; of 118 en 120 één gevel zijn onzeker. Identificatie via labelsInImage.
- Turfsingel 72, Kruitlaan 1, 83, 92: alleen schuin gezien, assen/hoogtes geschat; 92 mist opschriften en de ronde pijlers staan op geschatte plaats; standpunt 5 (Mapillary 914379082675668) stond in een bushokje.
- 72: wb met 3-px-vak verworpen; 90 gele kozijn #d9c27a geschat.
- Commons-API-zoekopdrachten gaven niets terug; alleen straatref-cache gebruikt.
- Volledige vitest: zie onder.
