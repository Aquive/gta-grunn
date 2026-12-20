# Kerkplein, plak 1 (Oude Boteringestraat 31, 33, 35)

Script `scripts/bake/kerkplein-1.mjs` → `public/models/kerkplein-1.glb`.

```standpunten
1 foto:panden/kerkplein-1/ref/11694729-43.jpg campos=-157,1.5,-47.3 look=-142.8,5.6,-54.2 fov=55
2 foto:panden/kerkplein-1/ref/lg33-43.jpg campos=-166.5,1.6,-43.2 look=-148,6.5,-52.5 fov=62
3 foto:panden/kerkplein-1/ref/28215786-43.jpg campos=-173,1.6,-50.5 look=-161,6.5,-57 fov=62
```

## BAG ↔ gevel

| Knoop | BAG | Adres | Gezien / geschat |
|---|---|---|---|
| `kp33-voor` | 0014100010932668 | Oude Boteringestraat 33, ingangspartij Doopsgezinde Kerk (1815), 7,5 m, 10,5 m hoog | gezien (frontaal); dak, dakhelling geschat |
| `kp35-voor` | 0014100010941655 | OB 35/35a/35b (1898), 6,3 m | gezien schuin; deur links, markiezen (2013); verdiepingshoogtes uit verhoudingen |
| `kp31-voor` | 0014100010927601 | OB 31 (1898), 6,3 m | linkertravee gezien; deur rechts geschat (spiegel van 35) |
| `kp35-plein`, `kp31-plein` | idem | zijgevels aan het voorplein | beige stuc met schijnvoegen gezien; raamverdeling geschat |

Let op: de BAG-hoek 0014100010941655 is 35 (niet 33): de kerk staat op 932668. Het voorplein heeft geen straatdek-profiel van zichzelf (Oude Boteringestraat heeft `keperGeel`/`winkel`, plak 1 al gedaan); het groene plein-vlak is generieke BGT-grond, de poort en fietsen ontbreken.

## Bronnen (alleen in `.cache`)
Commons 11694729 (CWKramer 2010, CC BY-SA 3.0 nl), 28215836 (Effeietsanders 2013-09-08, CC BY-SA 3.0 nl), 28215786 en 28215778 (idem), RCE 20093194 (1960, CC BY-SA 4.0; zwart-wit, alleen vormen).

## Rondes en kosten
Drie vergelijkingsrondes (`.cache/panden/kerkplein-1/ronde1…3`): ronde 1 massa/maten, ronde 2 baksteen- en stuckleuren donkerder (shader ~1,6× lichter), ronde 3 baksteen nog bruiner + controle 35 schuin. 10.017 driehoeken (5 knopen), 137 kB, geen extra draw calls. Rest: poort, fietsen, groene pleinvloer, kerkdak/dakkapel, borden (geen opschriften op deze gevels).
Spawn: `http://localhost:5173/?campos=-166.5,1.6,-43.2&look=-148,6.5,-52.5&fov=62`
