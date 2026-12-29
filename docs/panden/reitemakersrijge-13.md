# Reitemakersrijge 13: Telefooncentrale PTT/KPN (1958)

Script `scripts/bake/reitemakersrijge-13.mjs` → `reitemakersrijge-13.glb`, knoop `rr13-voor` (BAG 0014100010916189, niet eerder gebakken). Alleen de zuidwestgevel aan het gazon (53,5 m; de rest van het complex niet). 3480 driehoeken, 42 kB, 118 ramen als gat + glas + kozijnring, +0 draw calls.

## Bron
Commons File:20130401 vm Telefooncentrale PTT (KPN) Reitemakersrijge Groningen NL.jpg (Wutsje, 2013-04-01, CC BY-SA 3.0; coördinaten 53.21519722, 6.56044167 gecontroleerd: Groningen, categorie Telefooncentrale Groningen). Alleen kijkmateriaal in `.cache`, niet in de repo. Afgeleide feiten: schaal 33,06 px/m (bouwhoogte 17,09 m = 565 px), cameraafstand ≈ 27 m (brandpunt ≈ 890 px), linkerhoek = px 250.

## Gezien vs geschat
**Gezien:** raamritme en -maten (3 verdiepingen, pitch 1,87 m; bovenbouw pitch 1,68 m; kleine ramen onder de kroonlijst pitch 2,05 m), terugliggende bovenbouw (hier vlak voorgevel gemodelleerd: de BAG-schil laat geen echte terugligging toe), vleugel links met balkonramen, cortenblok (13,3 m breed, 7,7 m hoog) met zeven kleine ramen, entree, inrit, KPN-beeldmerk en letters, regenpijpen, luchtroosters in de plint.
**Geschat:** gevel rechts van px 1460 (schuilt achter de Academie van Bouwkunst; ritme doorgetrokken), kleur van lijsten (overbelicht, ondergrens #d5c3a4), kozijnwit, glas, beeldmerk (bol met kroon vereenvoudigd), panelenvoegen in het corten, diepte van de terugliggende bovenbouw.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --zon`, foto 1920×823)
| Onderdeel | Meetvakken | Gemeten hex (zonfoto) | hex in script |
|---|---|---|---|
| baksteen (zon) | 1045,447,295,22 (#9a7351, deels boomschaduw: niet gebruikt); 1190,552,160,26; 1040,292,300,20; 1000,196,420,26; 700,196,150,30 | #c08958 / #bb8a60 / #b99170 / #b38c6d | **#b98b66** (gemiddelde van de vier volledig bezonde vakken) |
| corten | 1100,468,60,16; 1050,556,60,40; 760,466,100,14 | #5a4231 / #533a2c / #6a503d | **#5b4332** |
Geen wb (geen neutraal vak in dezelfde zon; kozijnen overbelicht). Schaduwdelen links (boomschaduw) niet gemeten. Geschat: lijsten #d9c9ab, wit #e6e3da, glas #55677b.

## Spawn
`?campos=-403.4,1.7,467.3&look=-391.3,9.2,443.2&fov=60&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`; lopend `?x=-403&z=467&h=1.7`.

```standpunten
1 foto:panden/reitemakersrijge-13/ref/c31368564-p.jpg campos=-403.4,1.7,467.3 look=-391.3,9.2,443.2 fov=77.7
```
(Foto gepad naar 4:3 met grijs; fov 77,7° = verticaal van het gepadde beeld.)

## Ronde
Eén ronde + één correctie (entreevlakken lagen in de muurplaat, balkonrail te dik). Vorm komt overeen (overlay: ramen, cortenblok en vleugel vallen op elkaar). glb-coplanar 2,0 m² (corten-blok tegen de betonstijl; < 5).
