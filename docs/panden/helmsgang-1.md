# Helmsgang, plak 1 (Oosterstraat 7, 9, 11/11a)

Script `scripts/bake/helmsgang-1.mjs` → `public/models/helmsgang-1.glb`: knopen `o7-voor`, `o9-voor`, `o11-voor`; 7830 driehoeken (neon/letters 3915), 122 kB, zelfde drie materiaalgroepen (+0 draw calls).

## BAG ↔ gevels (de BAG-indeling klopt niet met de adressen)

| BAG | Gevel op de foto | Besluit |
|---|---|---|
| 0014100010904126 (nr. 7, 5,76 m) | crème stuc, blinde eerste verdieping die over de zaak steekt, King Döner 050, drie ramen met blauwe kozijnen | **gebakken** |
| 0014100010951641 (9, 9a, 9b; 6,32 m) | bakstenen pand met drie hoge segmentboogvensters, donkerbruine houten pui met witte tegelpilasters | **gebakken** (de spec zet dit pand bij nr. 9/11 op de verkeerde BAG) |
| 0014100010944565 (11, 11a; 9,39 m) | links witte stucgevel (RCE 18600, 6,2 m), rechts een smal donkergrijs pand (3,2 m, witte dubbele deur) | **gebakken** als één knoop; OSM-posities: 11a = donkergrijs, 11 = wit |

Tussen 7 en 9 ligt het gangetje (de Helmsgang, ± 2,6 m): geen gevel, de BAG-schil blijft.

## Gezien vs geschat

- **Gezien**: alles van nr. 7 behalve de achterkant (reclamebalk, rolluik, overstek, ramen, kroonlijst, uithangbord met kroon); nr. 9 de drie boogvensters, baksteen, pui met tegelpilasters en trapjes; nr. 11 witte gevel met deurtravee en etalage, donkergrijs pand met witte deur en groot venster.
- **Geschat**: hoogtes (± 0,3 m, uit BAG en de verhoudingen op schuine foto's), raamindeling van de witte gevel, bladconsoles, dakvormen, het fronton van 11a, de hoogte van de boog- en dakzone.
- **Opschriften**: *King Döner 050* (foto 2020 is jonger dan OSM 2019 "Yummy Gyros": foto wint; donkerblauwe letters op witte balk, uithangbord met kroon). *Multea Choice* (OSM 2024), *Kuro by Konbu* (nr. 11, OSM 2025) en *Konbu Jiro* (11a, OSM 2025): **geschat**, de foto's (2020) tonen leegstand (TE HUUR); bordvorm/kleur geschat.

## Bronnen

Mapillary (CC BY-SA 4.0, 2020): 759835874691973, 4219941271396856 (nr. 7), 792928648032168, 135760938598251 (9, 11). RCE 18600 (Oosterstraat 11). OSM (okt. 2026). Alleen in `.cache`.

## Straatdek

Niet gewijzigd: Oosterstraat heeft al een profiel (plak 1 `oosterstraat-1`, `klinkerOker`). Op de foto's is de goot grijs graniet met een rij donkere stenen; in het spel rood-bruine goot (zie `docs/straatdek.md`, Gelkingestraat-open punt).

## Rondes (drie vergelijkingsrondes, `.cache/panden/helmsgang-1/ronde1…3`)

r1 eerste bak: Mapillary-pose ± 3 m te ver oostelijk; r2 dx=-2,5/-3 in de standpunten, baksteen roder; r3 dark pand 11a lager, grijs lichter, crème warmer. Resterend: dakdetails, ramen vereenvoudigd, wit pand 11 grotendeels geschat, kleine ornamenten ontbreken, winkelinterieur, fietsen en mensen.

```standpunten
1 mapillary:759835874691973 h=1.6 dx=-2.5
2 mapillary:792928648032168 h=1.6 dx=-3
3 mapillary:135760938598251 h=1.6 dx=-3
```

Spawn: `http://localhost:5173/?campos=181.6,1.6,153.3&look=177.1,2.1,144.4&fov=52`.
