# Achter de Muur / Poelestraat 35 (plak 1)

```standpunten
1 foto:panden/achter-de-muur-1/ref/m3234746616752777.jpg campos=354.471,2.158,205.04 look=350.319,1.28,195.985 fov=82.94
2 foto:panden/achter-de-muur-1/ref/m209706280734481.jpg campos=340.0,1.8,193.5 look=332.5,2.5,185.5 fov=82.94
3 foto:panden/achter-de-muur-1/ref/m511385306878551.jpg campos=334.64,1.548,178.659 look=324.691,1.41,177.664 fov=82.94
```

Bak: `node scripts/bake/achter-de-muur-1.mjs`. BAG 0014100022188606 (wit blok, zuidgevel), 0014100010953833 (Poelestraat 35-4, café-pand, oostgevel), 0014100010932607 (Poelestraat 35-3, steegwand noordgevel). Achter de Muur 6-80 (0014100010956010) en Poelestraat 35 (0014100010946346) niet gebakken: alleen Commons zonder bruikbare foto. Links = vanaf de straatkant gezien (zie `gevel()`-hoeken in het script).

## Bronnen
Mapillary (CC BY-SA, 2018-09-04): 3234746616752777 (wit blok, 21 m), 209706280734481 (café-pand, 5 m), 511385306878551 (steeg); beelden niet in de repo (`.cache/panden/achter-de-muur-1/ref/`). Commons 'Poelestraat 33-33a' (pageid 56999767, 53-63 m) is een ander pand en niet gebruikt. De SfM-poses liggen een paar meter naast het spel (standpunt 2 verschoven; standpunt 3 staat in de steeg, binnen de BAG-footprint, en is alleen indicatief).

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> ...`)
| Pand | Foto | Meetvak | Modus / wit-vak | hex in script |
|---|---|---|---|---|
| wit blok wand | 3234746616752777 | 1250,230,150,70 | `--zon`, geklemd boven wit | **#d9d8d2** (**geschat**) |
| wit blok glasbouwsteen | idem | 1480,160,40,40 | `--zon` | **#596c7e** |
| 35-4 baksteen | 209706280734481 | 358,150,35,100 | `--schaduw --wit 220,110,10,150` (wit raamkozijn) | **#816257** |
| 35-4 graniet | idem | 20,430,100,60 | idem | **#62504b** (pijler 668,500,20,150: #8f7a6c; weerspiegeling) |
| 35-3 steegwand | 511385306878551 | 360,500,60,200 | fotogemiddelde, geen wit in dezelfde schaduw | **#6a4a42** (**geschat**; gemiddelde #483530) |
Geschat: alle assen en verdiepingshoogtes (schuine foto's), café-ramen, deuren, daken, luifel en Franse balkons; de toewijzing van de steegwand aan 0014100010932607 (foto in de steeg, zeer schuin).

## Spawn (poort 5173; `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Wit blok: `?campos=354.5,2.2,205.0&look=350.3,1.3,196.0&fov=83`
- Café-pand Poelestraat 35-4: `?campos=340.0,1.8,193.5&look=332.5,2.5,185.5&fov=83`
- Steegwand 35-3: `?campos=328.0,1.6,170.5&look=316.0,3.0,172.8&fov=70` (in de steeg)

## Kosten
~3,6k driehoeken, 58 kB, +0 draw calls.
