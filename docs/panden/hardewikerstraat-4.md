# Hardewikerstraat, plak 4: nr. 35, 42-58, 41 en Oude Boteringestraat 71

Script `scripts/bake/hardewikerstraat-4.mjs` (hulpjes `scripts/bake/huisKit.mjs`) → `public/models/hardewikerstraat-4.glb`: vier gevelknopen (`hw35-voor`, `hw42-58-voor`, `hw41-voor`, `ob71-hw`), ~6,4k driehoeken, 94 kB, +0 draw calls (bestaande materialen), glb-coplanar zie rapport.
Dubbelcheck: geen van de 5 BAG-id's was eerder gebakken (placements.json, bakscripts, docs/panden; ook geen obs-*/oude-boteringestraat-*). **Niet gebakken: Hardewikerstraat 39 (Corneliagasthuis, 0014100010934581, 18 m, RCE 18495 zeven traveeën): geen foto** (de Mapillary-reeks van 2018 en de Commons-foto's bij deze plak tonen hem niet).
Noordzijde van de straat (gevels kijken naar het zuiden): 35 (oost) → 41 (west). Zuidzijde (gevels kijken naar het noorden): 42-58 → Oude Boteringestraat 71 (hoek, westelijk).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `hw35-voor` | 0014100010951533 (35, 35a-c; gem. monument 1700) | okerbeige stuc met rustica-voegen, ochergele lijsten, grijze plint; onder raam links + groene deur rechts, boven twee ramen met glas-in-lood bovenlicht | 5,50 m | gezien (Mapillary schuin 3-5 m): indeling; maten geschat (pose-drift); deur/ramen-volgorde van de foto's niet eenduidig |
| `hw42-58-voor` | 0014100010958684 (42-58, Pausgang 10; 1987) | lange noordgevel, drie lagen, beige 'steenstrip'-paneel, lichtgrijs-lila kozijnen | 34,47 m | eerste ±12 m grazend gezien; ramen (12 assen) door herhaling geschat |
| `hw41-voor` | 0014100010933660 (41 / Oude Boteringestraat 73; RCE 18626) | wit stuc met rustica-voegen, zwarte plint, keldervensters, hoge ramen, kroonlijst | 19,66 m | rechter gevel van Mapillary 222350375934686: kleur, plint, kozijnen; aantal assen geschat |
| `ob71-hw` | 0014100010948859 (Oude Boteringestraat 71, 71a; RCE 18625) | crème stuc (grote platen), witte omlijste ramen, kelder, bordes + omlijste ingang | 23,57 m | linker gevel van dezelfde foto: eerste ±8 m; assen, bordes, deur geschat |
Geen opschriften (geen naamborden zichtbaar).

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0, 2018-09-04): 495454458166475, 132645582242496, 222350375934686 (uit `.cache/mapillary/img`; token niet nodig). Commons-foto's bij de plak ('Spilsluizen 30', 'Corps de Guarde 171-174', 'Oude Boteringestraat 1483') toonden mijn panden niet; Corps de Guarde en Spilsluizen 30 zijn andere straten. Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wb <vak>]`)
| Pand | Foto | Vak | Modus | wb-vak | gemeten | **hex in script** |
|---|---|---|---|---|---|---|
| 35 muur | 495454458166475 (2048×1536) | 1770,290,60,100 (muur onder het raam rechtsboven; vak 1713,100 verworpen: raam/geklipt) | `--zon` | geen (alleen witte folie achter glas, niet betrouwbaar) | #cdbd9a | **#cbba92** (met wb folie: #d6b799; tweede vak 1800,300,100,100: #c5b694) |
| 35 kozijnen/lijsten | idem | 1738,560,12,150 | `--zon` | geen | #c5b688 | **#baac7c** |
| 35 plint | idem | 1580,770,130,60 | `--zon` | geen | #464b51 | **#373c43** |
| 42-58 muur | 132645582242496 | 60,700,300,300 | schaduw (noordgevel; `hexUitFoto(…, LICHT.schaduw)`) | 700,1180,200,90 (grijze stoeptegels in dezelfde schaduw; geen wit kozijn aanwezig → ondergeschikt) | #625751 | **#9c877b** (zonder wb #5f5854; tweede vak 60,380,200,200: #675c56) |
| 71 muur | 222350375934686 | 100,800,300,250 | schaduw (noordgevel) | 672,90,22,100 (wit kozijn in dezelfde schaduw) | #8c857b | **#e6d0ba** (zonder wb #86867c; ander vak 120,1300,250,150: #817a72) |
| 41 muur | idem | 1580,380,100,150 (schaduwpatroon op de zuidgevel) | — | zelfde wb als 71 | #d4d0c8 | **#efe9dc, geschat**: terugrekenen geeft #ffffff (rest 62, buiten bereik) en het zonvlak (1440,300,110,200) is geklipt (L 0,97): overbelicht |
Geschat (niet gemeten): kozijnkleuren (35 geel = gemeten lijstkleur; 42-58 grijs-lila #8a8794; 41/71 wit #e8e4d6), zwarte plint 41, deurkleuren (groen), daken, bordes, bovenlichten.

## Standpunten

```standpunten
1 mapillary:495454458166475
2 mapillary:132645582242496
3 mapillary:222350375934686
```

## Rondes en kosten
3 shots in het referentielicht (`&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`); daarna één controleronde (shots 1 en 3) na het herberekenen van de schaduwkleuren (de eerste hexen waren het fotogemiddelde zelf en gaven te donkere muren; nu via `hexUitFoto` in de schaduw). Vorm: volgorde en volumes kloppen; de Mapillary-pose ligt ~8 m ernaast (zoals elders in de Hardewikerstraat), dus de overlay valt niet exact.
Kosten: ~6,4k driehoeken, 94 kB, +0 draw calls. Straatdek: ongewijzigd (Hardewikerstraat-profiel uit plak 1).

## Spawn (poort 5173 + referentielicht)
- 35 en 42-58: `?campos=-170.4,2.0,-188.2&look=-180.0,1.3,-185.5&fov=83`
- 41 en 71: `?campos=-204.5,2.9,-176.1&look=-213.9,2.7,-172.6&fov=82`

## Herijking schaduwmuren (2026-12-26, fix-herijk)
Alle drie blijven staan, **geschat (oude schaduwregel)**: 71 (#e6d0ba): de muur is lichter dan het witte kozijn, het anker klemt op #ffffff; 42-58 (#9c877b): op foto 132645582242496 staat geen wit kozijn in dezelfde schaduw (alleen grijze stoeptegels); 41 (#efe9dc): was al geschat.
