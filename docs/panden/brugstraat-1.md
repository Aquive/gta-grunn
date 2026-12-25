# Brugstraat, plak 1 (3, 5, 7, 9, 2, 6 en 8)

Script `scripts/bake/brugstraat-1.mjs` → `public/models/brugstraat-1.glb`. Zie *Rondes*.

```standpunten
1 foto:panden/brugstraat-1/ref/m-3932002693587826.jpg campos=-338.464,2.15,307.967 look=-347.946,2.857,311.064 up=0.081,0.997,0.02 fov=50
2 foto:panden/brugstraat-1/ref/m-317038203290352.jpg campos=-341.066,2,308.745 look=-350.373,2.105,312.401 up=-0.015,0.998,-0.066 fov=53.8
3 foto:panden/brugstraat-1/ref/m-883202448892269.jpg campos=-361.823,1.9,313.008 look=-371.66,2.354,311.269 up=0.041,0.999,0.027 fov=50
4 mapillary:774015426813257 h=1.6
```

## BAG ↔ gevel (gecontroleerd met projectie van de BAG-hoeken op de Mapillary-beelden)

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `bs3-voor` | 0014100010942194 (Brugstraat 3, hoek Lutkenieuwstraat) | wit gepleisterd, twee lagen, drie zwarte ramen, zwarte pui; opschrift SUITABLE (OSM 2025) | vorm gezien (2020), opschrift geschat: in 2020 hing hier CAVALLARO |
| `bs5-voor` | 0014100010930454 (nr. 5) | laag, pui met gele/rode kozijnen; CAVALLARO napoli (OSM 2026-07) | pui gezien (2020, toen ZIENGS), boven geschat |
| `bs7-voor` | 0014100010910134 (nr. 7, rijksmonument 485452) | Art Nouveau 1904-05, zes traveeën, twee erkers met geveltoppen, drie tegeltableaus; pui 1956 geel; portiek met gouden hek; ANDROESJA, SETPOINT | bovenkant gezien (Commons 17607378), pui gezien, hoogtes geschat |
| `bs9-voor` | 0014100010909329 (nr. 9) | rode baksteen, drie ramen per laag, leisteen pui BROODJE VAN EIGEN DEEG | gezien (Mapillary 883202448892269, 803540390276859); OSM noemt nog Setpoint |
| `bs2-voor` | 0014100010937296 (nr. 2) | wit gepleisterd, drie lagen | volume gezien, indeling grotendeels geschat |
| `bs6-voor` | 0014100010920609 (nr. 6) | donkerbruin, vier assen, Doppio (oranje 'doppio') | ramen uit rectificatie, pui geschat (terras ervoor) |
| `bs8-voor` | 0014100010944470 (nr. 8, monument 18432) | donkerbruin, vijf traveeën, balkon, opgang met trap; 12,7 m breed (BAG-voorbouw 2 m = opgang) | indeling geschat (symmetrie), balkon gezien |
| `bs7-oost` | 0014100010910134 (oostwand van nr. 7, rand (-354,6; 302,3) → (-358; 279), 23,5 m, alleen het hoge deel van 6,3 m boven de daken van 5 en 3 gemodelleerd) | crème verblendmuur met de reclametekst HEREN-/KLEDING/L. de Vries Hzⁿ in zwarte schildersletters bij de voorhoek, drie schoorstenen op de muur | **gezien**: tekst, schoorstenen, muurkleur (RCE-beeldbank 20397164, Commons, Zicht vanaf het A-kerkhof; Mapillary 774015426813257, 2020-03-20, kijkt W); **geschat**: tekstmaten en schoorsteenhoogte (± 0,3 m), diepte van het hoge deel |
| `bs3-oost` | 0014100010942194 (Lutkenieuwstraat-zijde van nr. 3, rand (-350,8; 277,7) → (-346,4; 300,5), 23,2 m) | wit gepleisterd, kroonlijst, puntgevel (nok parallel aan de straat), zes vensters boven, vier beneden en een zijdeur (BAG: Lutkenieuwstraat 2f) | alles **geschat** (kleur/kroonlijst van de voorgevel): voor het steegje is geen enkel beeld (geen Mapillary tussen 3 en Brugstraat 1, Commons zonder zicht); alleen de ligging (BAG) en de hoogte (11,17 m) zijn feiten |

Niet gebakken: niets. De zijgevels (oostwand van 7 en de Lutkenieuwstraat-zijde van 3) zijn in ronde 3 toegevoegd; de achterzijden en de rest van het steegje (nr. 1, 2f) niet.

## Bronnen

Referenties lokaal in `.cache/panden/brugstraat-1/ref/` (niet in git, niet in het spel).

| Beeld | Gebruikt voor | Licentie |
|---|---|---|
| Mapillary 3932002693587826, 806621600041483, 318707842973912 (2020-05-29/07-08) | 2, 6, 8, straatdek | CC BY-SA 4.0 |
| Mapillary 317038203290352, 1879287252233653, 463594431401677, 3057185337851989 (2020) | 3, 5, 7 | CC BY-SA 4.0 |
| Mapillary 883202448892269, 803540390276859 (2020-05-29) | 9 | CC BY-SA 4.0 |
| Commons 17607378 (Brugstraat 7, Crcd, 2011-11-19) | 7 boven | CC BY-SA 3.0 |
| RCE-beeldbank 20397164 (Commons, 'Zicht op de voorgevel en omliggende, gezien vanaf het A-kerkhof', rijksmonument 485452) | oostwand 7 (tekst, schoorstenen) | CC BY-SA 4.0, bronvermelding RCE |
| Mapillary 774015426813257 (2020-03-20) | oostwand 7 (tekst op de muur, hoogte t.o.v. 3 en 5) | CC BY-SA 4.0 |

## Straatdek (docs/straatdek.md)

Goudgele klinkers van gevel tot gevel op één niveau: rijbaan keperverband (`keperBrugstraat`), zones langs de gevels strekverband (`klinkerBrugstraat`), grijze granietband; geen asfalt, geen rode klinker (**G**: Mapillary 3932002693587826, 317038203290352, 2024-07 3174624279341213).

## Rondes

Kosten (ronde 3): 16 621 driehoeken (schrijnwerk 8 369, neon 3 020), 262 kB, geen extra draw calls; was 19 079 (schrijnwerk 11 350, neon 3 020) en na de lean-ramen alleen 14 571 (schrijnwerk 6 750): de twee zijgevels kosten ~2 050 driehoeken, waarvan ~1 600 de schildersletters en ramen.
- **Ronde 1** (`ronde1/`): eerste versie op drie standpunten; ligging en volumes kloppen, straatdek nog rood.
- **Ronde 2** (`ronde2/`): straatdek goudgeel; verder ongewijzigd. Open: details van 6 (pui), 2 en 8, zijgevels van 7 en 3.
- **Ronde 3** (2026-12-25): zijgevels `bs7-oost` en `bs3-oost` toegevoegd en de ramen zuiniger gemaakt: `k.pane(..., { lean: true })` in `scripts/bake/kit.mjs` (alleen zichtbare vlakken, roeden als plat voorvlak; zonder `lean` ongewijzigd, andere scripts raakt het niet). `node scripts/glb-coplanar.mjs public/models/brugstraat-1.glb`: 49,4 → 46,5 m², geen nieuwe overlap. Spawn: `http://localhost:5173/?campos=-328,1.6,309&look=-354,9.5,296&fov=54` (tekst op de oostwand van 7, boven de daken van 3 en 5) en `http://localhost:5173/?campos=-343.2,1.7,289.9&look=-348.5,6,289&fov=70` (Lutkenieuwstraat-zijde van 3, vanuit het steegje).
