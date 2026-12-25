# Martinikerkhof, plak 2 (noordwand 22, 24, 25; westwand 28, 29, 30, 31)

Script `scripts/bake/martinikerkhof-2.mjs` → `public/models/martinikerkhof-2.glb`: zeven gevelknopen.

```standpunten
1 foto:panden/brug4-mkh2/ref/c10176044.jpg campos=155.5,1.7,-119.5 look=147.4,5,-133.4 fov=58
2 foto:panden/brug4-mkh2/ref/c10176083.jpg campos=141.3,1.7,-95.1 look=127.4,5,-96.5 fov=60
3 mapillary:206985121263486 h=1.6
```

11,1k driehoeken, 176 kB, +0 draw calls. Geen van de 7 BAG-id's was eerder gebakken. 3 vergelijkingen (25 en 30 frontaal op Commons, 28/29 op Mapillary), 1 verbetering (baksteen minder oranje).

| Knoop | BAG | Gezien / geschat |
|---|---|---|
| `mk25-voor` | 0014100010920503 (RCE 18564, 1660) | **gezien frontaal** Commons 10176044 (2010-04-27, publiek domein; 83 px/m) en Commons 28192924 (CC BY-SA 3.0): indeling, maten, Vlaamse top, kleuren. Baksteen `#9a5a45` na meting (zon) en bijstelling; top-hoogte (9,7 m) en dakvormen geschat |
| `mk30-voor` | 0014100010937255 (RCE 18567) | **gezien frontaal** Commons 10176083 (2010-04-27, publiek domein; 124 px/m): assen, balkon, rustica; wandkleur `#a8abb2` bewolkt = geschat |
| `mk28-voor` | 0014100010916155 | schuin, scherp genoeg (Mapillary 206985121263486, 2020): rood geschilderd, deuren/ramen/dakkapel; rood `#a8372c` en hoogtes geschat |
| `mk29-voor` | 0014100010927621 (RCE 18566) | schuin (Mapillary 206985121263486; RCE-foto 1966 op Commons 23554541 voor de zeven traveeën); crème `#d6ceac` geschat; stucbogen en mansarde geschat |
| `mk31-voor` | 0014100010920505 | Commons 10176083 (linkerrand) en RCE-foto 1966: assen/hoogtes **geschat**, baksteen geschat |
| `mk22-voor` | 0014100010948877 (RCE 18561) | Commons 63559168 (2016-09-07, CC BY-SA 2.0): witte gevel, hoog zwart schilddak; foto toont twee panden onder één dak, hier alleen het BAG-deel; assen **geschat**; niet in de vergelijking (geen standpunt) |
| `mk24-voor` | 0014100010948874 (RCE 18563) | alleen de rand op Commons 28192924 en Mapillary 618842745665667: baksteen, groene zonneschermen; assen/lagen **geschat** |

Niet gebakken: niets; alle 7 zijn gedaan. Opschriften: geen (woonhuizen). Bronnen alleen lokaal in `.cache/panden/brug4-mkh2/ref/`: Commons 10176044, 10176083, 28192924, 63559168, 23554541 (RCE 1966, CC BY-SA 4.0); Mapillary 206985121263486, 618842745665667 (CC BY-SA 4.0, 2020).
