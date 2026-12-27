# Carolieweg, plak 2: alleen nr. 23

```standpunten
1 foto:panden/carolieweg-2/ref/c23-43.jpg campos=211.5,1.7,334.5 look=217.3,7.5,337.3 fov=60
```

Script `scripts/bake/carolieweg-2.mjs` → `public/models/carolieweg-2.glb`: één gevelknoop `c23-voor` (BAG 0014100010917972, Carolieweg 23 / Burchtstraat 6, rijksmonument 486822). Gecontroleerd: geen van de vijf BAG-id's stond al in `placements.json`/bakscripts. **Niet gebakken (geen bruikbare foto):** Carolieweg 27 (0014100010934690), 0014100010913531 (adres uit de plak ontbreekt in de BAG-cache; ligt in de noordrij tussen 30 en 24/26), 25 (0014100010951709) en 24/26 (0014100010923332). Op Commons en Mapillary staat alleen Carolieweg 23 (Commons 'Groningen Carolieweg 23.JPG', 2010-10-14); de RCE-overzichten uit 1980 zijn zwart-wit.

| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `c23-voor` | 0014100010917972 | rode baksteen met crème banden en consoles, links smal deel met getrapte topgevel (paarsgewijze ramen), rechts breder deel met één groot raam per laag, twee getoogde puien met beige luifels (Sundance Kid) | 6,30 m | Commons 'Groningen Carolieweg 23.JPG' (schuin, van onderaf) |

## Gemeten kleuren (`fotokleur.mjs`, bewolkt, ICC c2→sRGB, geen wb: geen neutraal wit)
| Onderdeel | Meetvak (c23.jpg, 1920×2560) | **hex** |
|---|---|---|
| baksteen | 834,1190,29,58 | **#815750** (geschat) |
| crème banden | 1130,1470,70,20 | **#ccc1ae** (geschat) |
| luifel | 330,1500,40,60 | **#a7938a** (geschat) |
Dak (leien) #4c4f55 niet gemeten: geschat.

## Gezien vs geschat
**Gezien:** asverdeling en lagen, topgevel, pui met luifels. **Geschat:** hoogtes (BAG 7,98 m is het lage achterdeel; model eave 13,0 m, topgevel 17,2 m uit de fotoverhoudingen), ramenverdeling in de topgevel, dak.

## Rondes en kosten
Ronde 1: 1 standpunt. ~1,0k driehoeken, 19 kB, +0 draw calls.

## Spawn
- 23 vanaf de straat: `?campos=211.5,1.7,334.5&look=217.3,7.5,337.3&fov=60` (+ `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)

## Straatdek
Ongewijzigd.
