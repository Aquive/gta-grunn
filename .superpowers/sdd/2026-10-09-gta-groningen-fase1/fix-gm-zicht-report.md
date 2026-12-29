# gm-zicht: losse zichtpanden (30-12)

## Gebakken
1. **Gedempte Zuiderdiep, BAG 0014100010953158 (H&M-Home-blok), zuidgevel 12 m** — `scripts/bake/gedempte-zuiderdiep-16.mjs`, doc `docs/panden/gedempte-zuiderdiep-16.md`. 1855 driehoeken, 27 kB. Baksteen `#785855` (3 vakken, --zon, Mapillary 912113339569179), meanderbanden/kozijn geschat. Spawn: `?campos=125.5,2.2,477.2&look=116.6,2.5,481.7&fov=53&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`. Gezien x 0–8 m (gerectificeerd, pose yaw −3°), x 8–12 m en alles boven 9,6 m geschat. Oost-/noordzijde (binnenblok) niet gebakken: geen foto.
2. **Oude Boteringestraat 1 (BAG 0014100010946111), zuidgevel 29,7 m** — `oude-boteringestraat-8.mjs`, doc `oude-boteringestraat-8.md`. 2326 driehoeken, 31 kB. Steen `#7f786f`, toren `#677d91` (--zon, Mapillary 310921190525077). Westelijke ~13 m gezien, oostelijke ~16 m en dakrand (13 m) geschat. Spawn: `?campos=-71.2,2.3,92.2&look=-75.8,2.8,83.4&fov=53&date=2026-06-21&time=12:00&weer=droog&wolken=0`.
   Footprint is een grote L; west-, oost- en Herestraat-zijde niet gebakken.
## Overgeslagen
- **Herestraat 2 en 4** (BAG 934647 / 955937): geen bruikbare foto (alleen 2018-fotogrammen op 20–35 m, tegenlicht, door mensen bedekt; 2024-beelden kijken er langs). Niet gebakken.
## Opvallend / open
- gz37 (`gedempte-zuiderdiep-9`) draagt meanderbanden en het H&M HOME-bord op BAG 923302 (6,6 m). De overlay suggereert dat de meandergevel bij BAG 953158 hoort (nu hier gebakken). Mogelijk dubbel/misplaatst: in het spel nakijken, niet aangepast.
- `find.mjs` uit gm1-mkt2 (scratchpad) gebruikte `R[8]` i.p.v. `-R[7]` als kijkrichting en een omgekeerde zijde-test: de beeldlijsten van eerdere agents zijn daarmee onbetrouwbaar. Gecorrigeerde versie: scratchpad/gm-zicht/find.mjs, plus plan.mjs (plattegrond met poses), overlay/rectify/solve.
- Rectify gaf pas goede gevels na een kleine yaw-correctie (−3°); `rectify.mjs <id> <hoek> <hoek> <H> <uit> 0 0 <yaw> 0`.
- Volledige vitest: 4226 groen. Vite op 5471 gestopt.
