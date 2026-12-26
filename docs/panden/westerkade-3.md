# Westerkade, plak 3: nr. 17, 18 en 19

Script `scripts/bake/westerkade-3.mjs` → `public/models/westerkade-3.glb`: drie gevelknopen (`wk17-voor`, `wk18-voor`, `wk19-voor`), zuidwand aan het plein, gevels kijken naar het zuiden (links = west). ~3,0k driehoeken, 60 kB, +0 draw calls, glb-coplanar 5,2 m² (alle overlap baksteen/pleister bij ramen). `dakKleur` #6d757e (schildak).
Spawn: `?x=-556&z=505&h=1.7&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.
Geen van de BAG-id's was eerder gebakken (gecontroleerd). **Niet gebakken: Westerkade 20 (0014100010956316) en 21 (0014100010920862): geen enkele foto (Commons/Mapillary) gevonden; alleen de BAG-schil.**

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `wk17-voor` | 0014100010956317 (17, 1895; BAG-hoogte 3,56 m = achterbouw) | oranjebruine baksteen, okergele banden, grijze pui (OSM 2025: s-k-i-n) | 8,33 m | alleen de linker ±2 m gezien (Commons Westerkade 16); traveeën, hoogtes, rechterhelft geschat |
| `wk18-voor` | 0014100010943913 (18, 1890; BAG 3,77 m = achterbouw) | baksteen, witte kroonlijst, vier boogramen met witte omlijsting, witte begane grond met latten, marineblauwe plint/kozijnen, mansarde met kapel (OSM: Amari) | 9,04 m | Commons 'La compagnie office.JPG' frontaal; kapel geschat; geen naambord gebakken (niet op de foto) |
| `wk19-voor` | 0014100010915676 (19, 1890) | marineblauw, crème omlijsting, rood-witte valances, deur links met trap | 7,13 m | zelfde foto, alleen de linker ±5,6 m; rechterrand geschat |

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons: 'La compagnie office.JPG' (2008-03-11, CC BY 3.0, Westerkade (Groningen), bewolkt), 'Groningen - Westerkade 16 (2).jpg' en '(3)' (2017-08-22, CC BY-SA 4.0, zon). Volgorde 16 | gang | 17 | 18 | tuin | 19 bevestigd met de BAG-tussenruimtes (1,2 m en 2 m).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> ...`)
| Onderdeel | Foto | Vak | Modus | wb-vak | hex |
|---|---|---|---|---|---|
| 18 baksteen | La compagnie office (1920×1440) | 585,470,60,250 | bewolkt | 165,820,45,200 (wit latten, zelfde licht) | **#927f7a** (geschat: bewolkt = fotogemiddelde) |
| 18 wit / plint / dak | idem | 165,820,45,200 / 400,1075,300,30 / 250,125,150,100 | bewolkt | idem | #b5b5b5 / #1c2743 / #6d757e |
| 19 marine / crème / valance / dak | idem | 1350,440,70,200 / 1400,255,400,30 / 1446,352,12,100 / 1500,125,200,70 | bewolkt | idem | #333544 / #aaa697 / #7d5259 / #7c848a (alle geschat) |
| 17 baksteen / oker / pui | w16b (Westerkade 16 (2)) | 1610,1000,55,300 / 1675,956,175,40 / 1640,1760,200,150 | `--zon` | geen | #a28476 (14 % overbelicht: geschat) / #c8976e (27 % overbelicht: geschat) / #4f5563 |
Zon-foto's van 17 zijn overbelicht; kleur dus geschat. Overige kozijnkleuren (wit #e8e6dd, glas) geschat.

## Gezien vs geschat
Gezien: 18 en 19 (linker deel) frontaal; 17 alleen de linkerrand. Geschat: 17 (assen, verdiepingen, pui-indeling, dak), 18 kapel en achterkant, 19 rechterhelft, alle daken.

## Standpunten

```standpunten
1 foto:panden/westerkade-3/ref/lacomp.jpg campos=-556.0,1.6,509.0 look=-556.0,4.5,494.0 fov=50
```

## Rondes
Ronde 1 (12:00, 21 juni): positie en breedtes kloppen, assen van 18 en 19 kloppen met de foto; de 18-baksteen oogt lichter/roziger dan de schemerige foto (de hex is het fotogemiddelde, niet bijgesteld). Het schildak liet de BAG-baksteen zien: `dakKleur` gezet.
