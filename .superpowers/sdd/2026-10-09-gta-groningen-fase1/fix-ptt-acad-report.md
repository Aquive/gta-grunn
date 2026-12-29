# ptt-acad: rapport (wt/ptt-acad, 3 commits + dit rapport)

| Pand | BAG | Script | Driehoeken | glb-coplanar |
|---|---|---|---|---|
| Reitemakersrijge 13, Telefooncentrale PTT/KPN (53,5 m zuidwestgevel) | 0014100010916189 | reitemakersrijge-13.mjs | 3480 (42 kB) | 2,0 m² |
| Zuiderkuipen 19, Academie van Bouwkunst | 0014100010948918 | zuiderkuipen-19.mjs | 410 (12 kB; 32 lamellen als dunne latten) | 0,4 m² |
| Westersingel 36 hoek, zuidgevel Verlengde Visserstraat | 0014100010942169 | westersingel-36.mjs | 966 (19 kB) | 0,0 m² |
Geen nieuwe materialen/draw calls. Vitest volledig: 381 bestanden / 4226 tests groen.

Spawn (altijd `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`):
- PTT: `?campos=-403.4,1.7,467.3&look=-391.3,9.2,443.2&fov=60`
- Academie: `?campos=-405.6,1.7,450&look=-383.6,9.5,459.7&fov=44`
- Westersingel 36: `?campos=-686,1.5,127.5&look=-704,5,100&fov=50`

Kleuren: PTT baksteen #b98b66 en corten #5b4332 gemeten (`--zon`, 4 resp. 3 zonvakken); lijsten/kozijnen/glas geschat. Academie: liftpaneel #abd3eb gemeten, lamellen/achterwand/sokkel/kader geschat (vakken gemengd met lucht/gras/overbelicht). Westersingel 36: baksteen #5c4640 (bewolkte dashcam, geschat); de `--schaduw --wit`-meting (#ac7d69) is verworpen (veel lichter dan de dashcam).

## Zorgen / open punten
- **Westersingel 36:** Mapillary 304797904476497 is NIET frontaal op nr. 36 (de brief/oude doc zei dat wel); de pose is ver af. Alleen de zuidgevel gebakken (3 assen, schuin gezien: assen ±0,7 m); de Westersingel-gevel (oost, 8,2 m) niet. Geen frontale foto beschikbaar; Street View-sleutel ontbreekt.
- **PTT:** terugliggende bovenbouw is vlak voorgevel gemodelleerd; gevel rechts van de Academie-lamellen is doorgetrokken (geschat); linkerdeel foto in boomschaduw (niet gemeten). Schaal afgeleid uit bouwhoogte 17,09 m = 565 px (overlay klopt visueel).
- **Academie:** schaal ±10 % (foto-hoogte 14 m vs BAG 12,9 m); zijkanten van het lamellenscherm niet gemodelleerd; camerapositie uit Commons-coördinaten ligt in het spel aan de straatkant (overlay niet pixelgelijk).
- Standpunten voor PTT gebruiken een met grijs naar 4:3 gepadde kopie van de foto (alleen in .cache).
- Niet gemerged/gepusht; vite 5472 gestopt.
