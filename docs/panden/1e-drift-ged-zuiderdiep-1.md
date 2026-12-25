# 1e Drift Ged. Zuiderdiep, plak 1

Script `scripts/bake/1e-drift-ged-zuiderdiep-1.mjs` → `public/models/1e-drift-ged-zuiderdiep-1.glb`: knopen `z24-west`, `z24-noord`, `z26-noord`, `z26-hoek`, `z26-oost`, `d3-oost`, `h88-west`; 24075 driehoeken, 317 kB, zelfde drie materiaalgroepen (geen extra draw calls). Zwaar door de raamkozijnen van Gedempte Zuiderdiep 24 (schrijnwerk ~12k).

## Indeling (BAG vs gevel)

De 1e Drift loopt N-Z tussen Gedempte Zuiderdiep 26/1e Drift 3 (west) en 24/11-17 (oost). Pand 24 (Nieuwsblad) is een hoekpand met twee gevels van 18,5 m (west aan de 1e Drift, noord aan de Gedempte Zuiderdiep); pand 26 heeft de voorgevel aan de Gedempte Zuiderdiep (BAG-zijde 6,2 m + schuine hoektravee 2,2 m) en de lange blinde-boogmuur (12,2 m) aan de 1e Drift. De Commons-camerapunten in de index zijn globaal (soms binnen een pand); de zijde is afgeleid uit de foto's.

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010916241 | Gedempte Zuiderdiep 24 (Nieuwsblad van het Noorden, 1903, RCE 485581) | **gebakken** west + noord: Commons 7721268 (BK59, 2008, CC BY 2.0), 17642750 (Wutsje, 2011, CC BY-SA 3.0), Mapillary 486840079186726 e.a. (2020-06, CC BY-SA 4.0) |
| 0014100010951612 | Gedempte Zuiderdiep 26-26c (Coffee Break, nu Taranté081) | **gebakken** noord, hoek, oost: Commons 56829692/56829693 (Hardscarf, 2017, CC BY-SA 4.0); naam uit OSM (okt. 2026, wint van de foto) |
| 0014100010960312 | 1e Drift Ged. Zuiderdiep 3 (1910) | **gebakken**: Commons 56829632 (Hardscarf, 2017, CC BY-SA 4.0), frontaal, 103 px/m |
| 0014100010906557 | Herestraat 88 (RCE 18501) | **gebakken, geschat**: alleen grazende Mapillary (229568662271106, 1077130119444522, 2018-09-04); standpunt 4 liep niet goed, dus niet vergeleken |
| 0014100010960218 | 1e Drift 11-17 (woningen 1995) | niet gebakken: geen foto |

## Gezien vs geschat

- **24**: gezien: rode baksteen, grijze steen (plint, bogen, banden), olijfgroene kozijnen, boogramen onderin, keramisch fries (goud, groen) met opschrift NIEUWSBLAD / VAN HET NOORDEN in donkerrood, boogportaal met houten deur en trap (west), ijzeren hek met penanten. Geschat: peilen (± 0,3 m), asverdeling (zes assen), verdiepingsramen, welke tekst waar staat (west: NIEUWSBLAD + VAN HET NOORDEN, noord: de hele regel), dak.
- **26**: gezien: gele pui met fascia, drie assen met gele omlijsting en booglijsten, hoektravee met balkon en puntgevel, roze-grijze lange muur met blinde bogen. Geschat: plaats van de blinde bogen, raamverdeling, hoogtes. Opschrift Taranté081: bordvorm van de oude foto, kleur/letter geschat.
- **3**: gezien: alles (deur nr. 3, boogdeur, drie bovenramen, pilasters met kapjes, kroonlijst).
- **88**: alles geschat uit twee schuine foto's (wit omlijste ramen, donkere pui); RCE: oranjerode baksteen, rechte kroonlijst.

## Straatdek

`STREET_PROFILES['1e Drift Ged. Zuiderdiep'] = { rijbaan: 'klinkerOker', stoep: 'klinkerOker', vlak: true }`: oker-oranje klinkers van gevel tot gevel (Commons 56829692/693/632). Gezien op de foto's; de grens met de Gedempte Zuiderdiep (klinkerWarm, bestond al) is niet apart onderzocht. Test: `tests/groundSurface.test.js`.

## Rondes (4 vergelijkingsrondes, `.cache/panden/1e-drift-ged-zuiderdiep-1/ronde1…4`)

r1 eerste bak (kleuren, kozijnen goed); r2 goud/groen van het fries aangepast, pand 3: gaten onder de muurplaat (slab begon op 0,3 m, deuren ontbraken); r3 pand 3 matcht (boogramen), portaal van 24 zonder plint; r4 noordgevel 24 en 26 gecontroleerd. Lessen: camera in pand 26 gaf spookframes door backface culling; standpunt 4 (Mapillary-pose) bleef onbruikbaar. Resterend verschil: ornament in het fries (groene krullen), glas van de pui van 26, dak en schoorstenen, bomen/terrassen.

```standpunten
1 mapillary:486840079186726 dx=0 h=1.9
2 foto:panden/1e-drift-ged-zuiderdiep-1/ref/p56829692-43.jpg campos=180.1,1.7,460.8 look=185.1,6.5,471.7 fov=65
3 foto:panden/1e-drift-ged-zuiderdiep-1/ref/p56829632-43.jpg campos=201.9,1.7,485.4 look=196.15,3.9,487.55 fov=75
4 mapillary:1077130119444522 dx=3 dz=2 h=1.6
5 foto:panden/1e-drift-ged-zuiderdiep-1/ref/p7721268-43.jpg campos=196,1.7,455 look=199.5,6,474 fov=55
```

## Herkleur (2026-12-25)

Baksteen `brick`/`brickHi` (Nieuwsblad, `#6c2c20` → `#7e3527`, `#7a3426` → `#8e3e2e`), nr. 3 (`#78402c` → `#8c4c35`) en nr. 88 (`#6e3626` → `#81402e`) ×1,4 lineair lichter; het script koos ze donkerder dan de foto tegen de oude shader. **Gezien**: rode baksteen op Commons 7721268 / Mapillary (bewolkt, zonkleur geschat). **Geschat**: de factor. Steen, kozijnen, goud/groen fries, dak niet aangeraakt.
Spawn: `?campos=196,1.7,455&look=199.5,6,474&fov=55&time=12:00&kerstmarkt=0&sneeuw=0`
