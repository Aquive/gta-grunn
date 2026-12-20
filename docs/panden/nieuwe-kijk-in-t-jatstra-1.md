# Nieuwe Kijk in 't Jatstraat, plak 1

Script `scripts/bake/nieuwe-kijk-in-t-jatstra-1.mjs` → `public/models/nieuwe-kijk-in-t-jatstra-1.glb`: zes gevelknopen
(`n50-voor`, `n48-voor`, `n44-voor`, `n42-voor`, `n33-voor`, `n31-voor`). 4537 driehoeken, 94 kB, geen extra draw calls (zelfde materiaalgroepen).

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010949483 | 50 (olijf-beige winkelpui, donkere baksteen erboven) | gebakken, geschat uit schuine foto's |
| 0014100010956561 | 48 (donkergrijs, witte etalagepui) | gebakken |
| 0014100010949484 | 44 (laag, donkere baksteen, grote ruit, oranje deur) | gebakken, **matig zeker** (welk pand de foto toont is afgeleid uit de camerapositie) |
| 0014100010935198 | 42 (crème stuc met pilasters) | gebakken, **zeer geschat** (alleen ver/schuin in beeld) |
| 0014100010935166 | 33 (Borgmanschool, 32,6 m) | gebakken: 8 hoge ramen met crème omlijsting, gele roedes, pannendak |
| 0014100010907094 | 31 / Nieuwe Ebbingestraat 2c | gebakken: wit stucwerk, 3 traveeën, schilddak (alleen verre foto) |

Nr. 46 (BAG 935197) en 54 vallen buiten deze plak. Geen opschriften zichtbaar op de foto's (geen winkelnamen gebakken).

## Bronnen
Mapillary (ankeric, 2018-09-04, GoPro, zeer schuin langs de gevel): 135041678569353, 132406612267119, 325342649083745,
770333600340875 (alleen in `.cache`). Commons-foto's in de index liggen allemaal verder zuidelijk: niet gebruikt.

## Gezien vs geschat
- **Gezien**: beige/taupe houten-stenen winkelpui met reuzenruit en panelen (50), donkergrijze verdiepingen met witte hoge ramen, witte pui met ruitjes (48), Borgmanschool in rode baksteen met gele roedes en crème omlijsting, witte hoek met schilddak en schoorsteen (31), oranje deur en grote ruit met gordijn (44).
- **Geschat**: alle maten (± 0,3 m), aantallen ramen per verdieping, dakvormen, kleuren (zonlicht/reflecties), 42 en 31 grotendeels.
- Straatdek (`src/lib/streetProfiles.js`): rijbaan bruinrode keper (`rijklinker`), stoep nieuw materiaal `tegelAntraciet` (grote donkere betontegels, granieten band).

```standpunten
1 mapillary:135041678569353
2 mapillary:325342649083745
3 mapillary:770333600340875
4 mapillary:132406612267119
```

## Rondes
Ronde 0 nulmeting (generator), ronde 1 eerste bak, ronde 2 (stoepmateriaal, kleuren, 44 gespiegeld), ronde 3 (school donkerder).
Drie vergelijkingsrondes, alle echt bekeken (`.cache/panden/nieuwe-kijk-in-t-jatstra-1/ronde1…3`). Rest: ruiten tonen een
winkelinterieur i.p.v. weerspiegeling, school nog iets te roze, 44/42/31 ver van de foto's.
Spawn: `http://localhost:5173/?campos=-469.1,2,-330&look=-466,1.5,-320&fov=83`.
