# Stationsstraat, plak 1 (Coehoornsingel 117, Stationsstraat 14, 12a-d (Zuiderkerk), 11 en 9)

Script `scripts/bake/stationsstraat-1.mjs` → `public/models/stationsstraat-1.glb`.

```standpunten
1 mapillary:2806916952951859
2 mapillary:1954925065121827
3 mapillary:486650305890554
4 foto:panden/stationsstraat-1/ref/c10835611-43.jpg campos=-262,1.7,626.5 look=-252,5,616 fov=62
5 foto:panden/stationsstraat-1/ref/c26996127-43.jpg campos=-263.5,11,596 look=-252,11.5,595.5 fov=95
```

Negen gevelknopen in één GLB (22,5k driehoeken, 318 kB, zelfde 3 materiaalgroepen, geen extra draw calls).

## BAG ↔ gevel (gecontroleerd met overlay van de BAG-footprints op de Mapillary-poses)

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `zk-voor` | 0014100010917975 (Zuiderkerk, 12a-d) | 11,95 m, rode baksteen, twee portalen + groot middenvenster, loggia, pijlers, tuitgevel met roosvenster, hoge klokkentoren met wijzerplaat, lage toren rechts | **gezien** (Commons 26996127, frontaal, 2011, 850 px = BAG-breedte); torenhoogte (~25 m) uit de foto geschat |
| `ss14-voor` | 0014100010948923 | 5,1 m, 3 bouwlagen rode baksteen met witte banden, deur links | rand van foto's, geschat |
| `c117-voor/-hoek/-zij` | 0014100010913576 | hoekpand 1893: Stationsstraat 8,2 m (tuitgevel noord), afgeschuinde hoek, Coehoornsingel 5,2 m (balkon op consoles, trap, tuitgevel); oranje-witte zonneschermen | **gezien** (Commons 10835611, 2010, en Mapillary 2025); maten geschat, dakkapellen vereenvoudigd |
| `ss11-voor/-hoek/-zij` | 0014100010941730 | hoekpand 1881 met grijs stuc, ronde balkons, torendak | gezien (Mapillary 2018), maten geschat |
| `ss9-voor` | 0014100010951569 | 12,9 m, zandgele gebosseerde begane grond, baksteen verdieping, portiek met balkon | gezien (Mapillary 2018), geschat. Let op: de bruine bakstenen gevel met boogvensters en het crème-gebosseerde pand daarnaast zijn 9 resp. 7 |

Opschriften: 'orthodontiepraktijk h.g. buitenveld' (raam van 11, Mapillary 2018); 'Finim & Partners' (2010) / 'Art of Adverts' (2025) op 117 niet nagebouwd. Niet gebakken: zijgevels/achterbouw, Ganzevoortsingel-zijde nauwelijks gezien.

## Bronnen
Mapillary (CC BY-SA 4.0): 2806916952951859, 486650305890554, 308866377430979, 184395296888548, 1356008788113402 (2018-09-04), 1954925065121827 (2025-12-29). Wikimedia Commons: 26996127 ('Zuiderkerk Groningen', 2011-09-03, Wutsje, CC BY-SA 3.0), 10835611 ('Coehoornsingel 117', 2010-06-26, Wutsje, CC BY-SA 3.0), 10025187 (2010-04-15, CC BY-SA 3.0). RCE-omschrijvingen 485501, 486371, 486357, 486384. Geen Street View.

## Rondes (3)
1: massa en posities kloppen; baksteen te licht, gabellijsten van 117 lopen door. 2: baksteen donkerder, lijsten weg, 9 minder geel. 3: tentdakkapellen en extra banden op 117. Eerste: `.cache/panden/stationsstraat-1/ronde1/vergelijk-1.png`; laatste: `.cache/panden/stationsstraat-1/vergelijk-5.png` (ronde 3). Rest-verschil: baksteenkleur kerk vlakker dan de foto, kerktorenspits/gargouilles vereenvoudigd, 117 mist de leien kapellen, rode fietsstrook is generator.

## Straatdek
Profiel `Stationsstraat: { stoep: 'klinkerOker' }`, zie `docs/straatdek.md`.
