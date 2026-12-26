# Oude Ebbingestraat, plak 2 (83, 81, 79, 72, 70 gebakken; 76 al gebakken)

Script `scripts/bake/oude-ebbingestraat-2.mjs` → `public/models/oude-ebbingestraat-2.glb`. Vijf knopen, 5246 driehoeken, 104 kB
(gecomprimeerd), geen extra draw calls (zelfde materialen). Werkwijze: `docs/panden.md`. glb-coplanar: 1,4 m² (< 5 m²).

## Gevel ↔ BAG

| Pand | BAG | Gevel (links → rechts, vanaf de straat) | Beeld | Besluit |
|---|---|---|---|---|
| 83 | 0014100010934587 | (-50,5, -248,8) → (-49,3, -244,1) | Mapillary 949961365776804 (2020-06-09, dashcam, bewolkt, schuin) | gebakken, `oe83-voor` |
| 81 (Vincent van Ellen) | 0014100010948857 | → (-48,2, -239) | idem | gebakken, `oe81-voor` |
| 79 (Hercules) | 0014100010923209 | → (-47,3, -234,6) | idem | gebakken, `oe79-voor` |
| 76 | 0014100010920478 | – | – | **overgeslagen**: staat al in `hardewikerstraat-1` (knoop `hw1o-voor`) |
| 72 | 0014100010941642 | (-56,3, -213,1) → (-57,2, -218,2) | Mapillary 166561858804819 (2020-06-09, bewolkt, schuin) | gebakken, `oe72-voor` |
| 70 (Ozan) | 0014100010948858 | (-54, -208,5) → (-55, -212,8) | Mapillary 318736276312645 (idem) | gebakken, `oe70-voor` |

Oostwand: gevel kijkt naar het westen (links = noord); westwand kijkt naar het oosten (links = zuid). De Mapillary-poses driften 5–10 m;
de panden zijn herkend aan de volgorde in de rij, niet aan een exacte projectie. Aan de westwand kan de toewijzing van foto-gevel aan BAG-pand
**±1 pand** afwijken.

## Gemeten kleuren

`scripts/fotokleur.mjs`, bewolkte foto's → hex = fotogemiddelde (**geschat**, niet fotometrisch; `--schaduw` niet gebruikt).

| Pand | Foto | Vak (x,y,b,h) | Modus | wb-vak | Hex | Opmerking |
|---|---|---|---|---|---|---|
| 83 baksteen | 949961365776804 | 524,498,50,14 | bewolkt | 500,790,350,60 (asfalt) | `4f4345` | donker; vak 502,120,36,40 gaf `766779` (raam/lucht: verworpen) |
| 81 pleister | 949961365776804 | 662,533,80,18 | bewolkt | 500,790,350,60 | `b4b4b5` | 79 heeft dezelfde witte verf (niet te scheiden): geschat |
| 79 pleister | idem | idem | | | `b4b4b5` | geschat |
| 72 pleister | 166561858804819 | 1413,100,45,70 | bewolkt | 420,770,400,80 (asfalt) | `90918e` | |
| 70 pleister | 318736276312645 | 1520,355,90,25 | bewolkt | 550,850,400,80 (asfalt) | `8a8b85` | crème van de witte rij; geschat |

## Gezien en geschat

- **83**: *gezien*: rood-bruine baksteen, winkelpui, erker op de eerste laag, twee hoge ramen met nis op de tweede, golvende klokgevel met
  schoorsteentje. *Geschat*: alle maten en hoogtes (grazend beeld), de witte inlegstippen zijn weggelaten.
- **81, 79**: *gezien*: wit gepleisterd, twee lagen witte ramen, kroonlijst; 81 met groen bord (Vincent van Ellen, OSM) en blauwe vlaggen,
  79 Hercules (OSM). *Geschat*: raamverdeling, dakkapel op 81, pui-indeling (grazend beeld).
- **72**: *gezien*: wit/crème gepleisterd, hoge ramen, grijze pui, in 2020 leeg (TE HUUR). *Geschat*: raamverdeling, zonnescherm en het
  uithangbord CH CO café (OSM noemt Chocolate Company op 72; de witte etalage "CHOCOLATE COMP" op de foto's staat op de Hardewikerstraat-hoek
  (BAG 0014100010934589, `hw72-voor`): **open vraag** welk pand de naam echt draagt; OSM-naam gevolgd).
- **70**: nauwelijks los gezien; wit gepleisterd naar de rij. OSM: Ozan (kebab): gele plaat met rood opschrift is **geschat**.

## Standpunten

```standpunten
1 mapillary:949961365776804
2 mapillary:166561858804819
3 mapillary:318736276312645
```

## Rondes (`.cache/panden/oude-ebbingestraat-2/`, gitignored)

1. Eerste bak, drie vergelijkingsshots (949, 166, 318): rijvolgorde, hoogtes, klokgevel van 83 en erker kloppen globaal. Verschil: de witte gevels (81/79/72/70) renderen grijzer dan op de foto, omdat de hex het bewolkte fotogemiddelde is (geschat, volgens docs/panden.md); niet bijgesteld op het oog. Geen verbeterronde nodig voor de vorm.

## Bronnen en licenties

- Mapillary (CC BY-SA 4.0): 949961365776804, 166561858804819, 318736276312645 (alle 2020-06-09). Alleen referentie, niet in de repo.
- OpenStreetMap (ODbL): winkelnamen. BAG: footprints en bouwjaar.

## Spawn-URL's

- 83/81/79 vanaf het westen: http://localhost:5173/?campos=-64,1.7,-241&look=-49,6,-241&fov=55&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog
- 72/70 vanaf het oosten: http://localhost:5173/?campos=-44,1.7,-213&look=-56,6,-213&fov=55&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog

Straatdek ongewijzigd.
