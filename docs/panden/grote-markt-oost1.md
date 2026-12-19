# Grote Markt 40, 45 en 46a: standpunten (verify-doel)

Groepsdocument voor `scripts/verify-pand.mjs grote-markt-oost1`. Per pand staan bronnen en maten in
`docs/panden/grote-markt-40.md`, `grote-markt-45.md` en `grote-markt-46a.md`. Script: `scripts/bake/gm-oost1.mjs`.

Frontale Commons-foto's zijn rechtgezet; daarom staat de camera op oogpuntshoogte van het beeldmidden (geen kanteling, verticalen blijven recht). Portretfoto's zijn voor de vergelijking met grijze zijkanten tot 4:3 aangevuld (`*-4x3.jpg`); de beeldhoek blijft die van de foto.

```standpunten
1 mapillary:473849880366247
2 mapillary:474753903632509
3 foto:panden/grote-markt-45/ref/commons-56998061-4x3.jpg campos=38.24,6.1,123.64 look=51.7,6.1,147.05 fov=30.5 up=0,1,0
4 foto:panden/grote-markt-40/ref/commons-11624482-4x3.jpg campos=80.36,6.3,117.33 look=85.7,6.3,130.49 fov=50 up=0,1,0
```

## Notities

- `up=0,1,0` bij de foto-standpunten is nodig: `verify-pand.mjs` zet de camera met `__setCamPose` en de `up` van een vorig Mapillary-standpunt blijft anders hangen (beeld kantelt).
- De 4:3-versies maak je met `magick <foto>.jpg -background '#808080' -gravity center -extent 3840x2880 <foto>-4x3.jpg` (GM45) resp. `-extent 3413x2560` (GM40).
- Mapillary 4218113631574101 (82,4 / 107,3) staat na correctie in een generator-object op de markt (oranje kast bij x≈88, z≈113): als standpunt onbruikbaar, daarom vervangen door 473849880366247.
- Rondes: `.cache/panden/grote-markt-oost1/ronde1|2|3/`.

## Neutraal gemaakt

In het spel neutraal gemaakt: Vic → CAFÉ (GM45).
