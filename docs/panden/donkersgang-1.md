# Donkersgang, plak 1 (Donkersgang 3-3b, 5, Gelkingestraat 46 en 42)

Script `scripts/bake/donkersgang-1.mjs` → `public/models/donkersgang-1.glb`. Werkwijze: `docs/panden.md`.

## Standpunten

```standpunten
1 mapillary:477359126863193
2 foto:panden/donkersgang-1/ref/43-Donkersgang_5_2014.jpg campos=174.8,1.6,248.4 look=178.9,4.2,257.4 fov=80
3 mapillary:293466838923119
```

Vijf knopen, 8109 driehoeken, 133 kB (baksteen 443, schrijnwerk 3132, glas 120, pleister 2840, natuursteen 60, dak 20, ijzer 204, neon 1290); geen extra draw calls. Alle vier BAG-panden staan in `HERO_PANDEN`.
Straatdek: profiel `Donkersgang` (`klinkerOker`, één niveau) in `src/lib/streetProfiles.js`, test in `tests/groundSurface.test.js`.

## BAG ↔ gevel (gecontroleerd met footprint-overlay op Mapillary 2020)

| Knoop | BAG | Adres | Gezien / geschat |
|---|---|---|---|
| `dg3-voor` | 0014100010918478 | Donkersgang 3, 3a, 3b (6,3 m) | Rood geverfde baksteen, garagedeur, 3 ramen, dakkapel. **Gezien** (Commons 'Donkersgang 3-3b.jpg', Hardscarf 2017-03-22, CC BY-SA 4.0); hoogtes geschat (schuine foto) |
| `dg5-voor` | 0014100010925583 | Donkersgang 5 (8,2 m, monument 1713) | Pakhuis-topgevel. **Gezien** (Commons 'Donkersgang 5 2014.JPG', BenS 2014-05-16, CC BY-SA 3.0 nl), frontaal; opschrift KACHELS/FORNUIZEN **geschat** (deels onleesbaar), KOOKPOTTEN / HUISHOUDELIJKE ARTIKELEN gezien |
| `gk46-voor` | 0014100010909222 | Gelkingestraat 46 (voorgevel 10,7 m) | Lichtgroen stucwerk, limoengroene kozijnen/kroonlijst, erker, zwarte pui, opschrift GELKINGE HOF (2020). **Gezien** (Commons 'Gelkingestraat 46 (1)/(2)', Hardscarf 2014-03-02, CC BY-SA 3.0 nl; Mapillary 477359126863193, 843922209809404, 181026100584997, 2020); raamverdeling en hoogtes geschat |
| `gk46-noord` | idem | noordgevel (29,5 m) | Kale bakstenen zijgevel. **Gezien** alleen het eerste ~14 m (2014), de rest **geschat** |
| `gk42-voor` | 0014100010939084 | Gelkingestraat 42 (RGB Bar, 5,05 m) | Oranjerode baksteen, 'BAR SILENT DISCO'. **Gezien** (Mapillary 293466838923119, 298475188439067, schuin); bovenste lagen geschat |

BAG-indeling: langs de Gelkingestraat staan (noord→zuid) 87987, 55997 (niet in deze plak), 39084, een open kavel (muurschildering 2020) en 09222. 'BAR Silent Disco' staat op 39084, niet op 87987.

## Niet gebakken
- Donkersgang 2 (zuidgevel/alleengevel aan de steeg van 39084), Poelestraat 24e: geen foto van de steeggevel.
- 87987 (Gelkingestraat 40, Donkersgang 6a-d, Herestraat 100): alleen een sliver (Club White) zichtbaar, geen bruikbare gevelfoto.
- De muurschildering/muur op het open kavel (geen BAG-pand) en de Donkersgang-zijde van 39084 (grijze geribbelde gevel, zichtbaar in de 3-3b-foto).

## Rondes (eerlijk geteld)
Drie vergelijkingsrondes; elke ronde bekeken (`.cache/panden/donkersgang-1/ronde1..3`).
1. Eerste bak: posities en vormen kloppen (pakhuis vrijwel één-op-één); bakstenen te rood/licht.
2. Baksteen donkerder (pakhuis `3f2219`, Donkersgang 3 `6a2c1e`): pakhuis nu goed; standpunt 3 (Donkersgang 3-3b) bleef onbruikbaar (steeg te smal om de foto na te maken, camera zit in het schilpand).
3. Standpunt 3 vervangen door Mapillary-beeld van RGB Bar; stucwerk 46 en noordgevel iets lichter. Bekeken: standpunt 1 (46) en 3 (42). Donkersgang 3 is alleen in ronde 1-2 (rechts van het pakhuis) beoordeeld.
Open: Donkersgang 3-3b niet vanuit het fotostandpunt vergeleken; verdeling ramen 46 en dakkapel geschat.
