# Hoge der A, plak 2 (28, 27, 26, 25, 24 en 22/23)

Script `scripts/bake/hoge-der-a-2.mjs` → `public/models/hoge-der-a-2.glb`. Zie *Rondes*.

```standpunten
1 foto:panden/hoge-der-a-2/ref/s-1.jpg campos=-525.5,2,155.0 look=-492.7,6.3,132.2 fov=40
2 foto:panden/hoge-der-a-2/ref/s-g28.jpg campos=-546.57,6.92,117.95 look=-522.72,6.92,99.77 fov=29.2
3 foto:panden/hoge-der-a-2/ref/s-g27.jpg campos=-541.04,7.31,121.90 look=-517.46,7.31,103.36 fov=34.8
4 foto:panden/hoge-der-a-2/ref/s-g26.jpg campos=-535.13,6.85,128.64 look=-511.28,6.85,110.43 fov=33.0
5 foto:panden/hoge-der-a-2/ref/s-g22.jpg campos=-513.82,7.22,152.24 look=-489.73,7.22,134.36 fov=32.6
```

## BAG ↔ gevel (gecontroleerd)

Volgorde van noord naar zuid (frontale foto's, de gevelreeks van 2016 en RCE 1965): 28 greige pleister | 27 eclectische
baksteen | 26 baksteen met witte kroonlijst | 25 zandkleurige baksteen met groene zonneschermen (1950) | 24 grijs
betonblok (1950) | 22/23 drie pakhuisgevels | 21 London (plak 3). **BAG 0014100010910782 (22/23)** heeft een
verspringende gevellijn: 12,4 m (twee gevels, ~6,0 + 6,4 m) en na een zijwand van 2,5 m nog 7,2 m (de derde gevel,
'Voorheen J.G. Adriani', 2,5 m achteruit, op één lijn met 21). BAG-gaten 27|26 (1,1 m) en 26|25 (1,1 m) zijn stroken.

| Knoop | BAG | Gevel |
|---|---|---|
| `hda28-voor` | 0014100010947906 | 28: greige gepleisterd, rustica-voegen, 3 assen, witte kroonlijst met zolderluiken. **Gezien** (Commons 28203873) |
| `hda27-voor`, `hda27-strook` | 0014100010912479 | 27: baksteen met witte banden, trapgevel met fronton; strook = crème zijmuur. **Gezien** (Commons 28203874) |
| `hda26-voor` | 0014100010919550 | 26: baksteen, 3 assen, witte zolder, kroonlijst op consoles, schilddak. **Gezien** (Commons 20100806) |
| `hda26-strook`, `hda25-voor` | 0014100010926629 | 25: zandbaksteen 1950, groene zonneschermen. Alleen RCE 1965 en een rand van 2010: grotendeels **geschat** |
| `hda24-voor` | 0014100010949407 | 24: grijs beton 1950, balkonhekken, schilddak. RCE 1965 + Commons 2010 (schuin): **geschat** |
| `hda22a-voor`, `hda22b-voor`, `hda22-zij`, `hda22c-voor`, `hda22c-adriani` | 0014100010910782 | pakhuisgevels met boogvensters. Derde: **gezien** (Commons 28203683); eerste twee naar de reeks 2016/2010 met dezelfde indeling: **geschat** |

Opschrift: VOORHEEN J.G. ADRIANI (derde gevel) als lichte letters op donkere band, zoals op de foto's (2010–2016).
Geen andere opschriften op de foto's.

## Bronnen

Referenties lokaal in `.cache/panden/hoge-der-a-2/ref/` (niet in git, niet in het spel). Alleen vorm en kleur.

| Beeld | Gebruikt voor | Maker, datum | Licentie |
|---|---|---|---|
| Commons 28203873 / 28203874 / 28203682 / 28203683 (Groningen Hooge der A 28/27/26/22) | frontaal, standpunt 2, 3, 5 | HenkvD, 2013-09-08 | CC BY-SA 3.0 |
| Commons 11112445 (Hoge der A 26) | standpunt 4, 26 | Wutsje, 2010-08-06 | CC BY-SA 3.0 |
| Commons 62117846 (Hoger de Aa 21-23) | gevelreeks, standpunt 1 | C messier, 2016-08-28 | CC BY-SA 4.0 |
| Commons 11617173 (18528 Hoge der A 23) | kleur, schuin | Crcd, 2010-09-26 | CC BY-SA 3.0 nl |
| Commons 23554375, 24045356 (RCE) | 25 en 24 in 1965, verspringing 22/23 | G. Dukker 1965 / IJ. Heins 1998 | CC BY-SA 4.0 |
| Mapillary 561332675255663, 323913585995380, 479377940043784 | volgorde langs de kade | 2018-09-04 | CC BY-SA 4.0 |

## Rondes

Kosten: 12 824 driehoeken, 218 kB (pleister 2247, schrijnwerk 6012, glas 467, natuursteen 1428, dak 48, baksteen
2226, ijzer 396). Geen extra draw calls.
- **Ronde 1** (`ronde1/`): eerste versie; baksteen te zalmroze, ligging klopt (standpunt 5 op de derde gevel binnen ~0,1 m).
- **Ronde 2** (`ronde2/`): baksteen donkerder.
- **Ronde 3**: baksteen nog donkerder, boogvensters en zijvensters op de pakhuizen groter. Het verschil zit nu vooral
  in de textuur (voegen en kleurvariatie van de baksteen), bomen, auto's en de weerkaats.

Niet gebakken: niets; alle zes BAG-panden hebben een foto. 25 en 24 zijn alleen schuin/historisch gezien.

## Spawn-URL's (http://localhost:5173)

- Gevelreeks 24–22/23 vanaf de overkant: `?campos=-525.5,2,155.0&look=-492.7,6.3,132.2&fov=40&kerstmarkt=0`
- 28 frontaal: `?campos=-546.57,6.92,117.95&look=-522.72,6.92,99.77&fov=29&kerstmarkt=0`
- 27 frontaal: `?campos=-541.04,7.31,121.9&look=-517.46,7.31,103.36&fov=35&kerstmarkt=0`
- 26 frontaal: `?campos=-535.13,6.85,128.64&look=-511.28,6.85,110.43&fov=33&kerstmarkt=0`
- Derde pakhuisgevel (Adriani): `?campos=-513.82,7.22,152.24&look=-489.73,7.22,134.36&fov=32.6&kerstmarkt=0`
- Lopen op de kade: `?x=-505&z=122&kerstmarkt=0`
