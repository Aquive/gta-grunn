# Stadhuis Groningen (Grote Markt 1)

Gebakken model volgens `docs/panden.md`. Het script is `scripts/bake/stadhuis.mjs` en schrijft `public/models/stadhuis.glb`.
Het hele gebouw is één knoop `stadhuis` op landmark-footprint `2392` (OSM, `landmark: 'stadhuis'`). De anker is het midden van
de oostgevel (Grote Markt, 38,3 m), richting 68,4°. `edgePlacement` wordt direct gebruikt, niet `gevel()`: het model moet
op de footprint staan en niet 12 cm naar buiten.

Neoclassicistisch, Jacob Otten Husly, 1793–1810 (jaartal MDCCCX op het hoofdgestel).

| Onderdeel | Maat | Bron |
|---|---|---|
| Gevelbreedte oost | 38,3 m | footprint |
| Diepte | 30,8 m | footprint |
| Souterrain (rustica) | tot 4,45 m (waterlijst), bordes 3,94 m | Commons 120739916 frontaal, geschaald op de breedte |
| Vensters | 1e verdieping 5,3–8,8 m, 2e 11,5–14,2 m, 9 + 3 assen | Commons 120739916 |
| Kroonlijst | 17,0–18,3 m | Commons 120739916 |
| Portiek | 4 Korinthische zuilen 4,8–17,4 m, zuilassen ±2,38 / ±7,15 m, 4,05 m vóór de gevel | Commons 120739916, 21156868 |
| Fronton | top 23,0 m, klok in het timpaan | Commons 120739916 |
| Dak | schilddak met platte top (6 m ingesprongen), top 23,2 m; koepel + windvaan tot 28,4 m | PDOK-luchtfoto (Actueel_orthoHR), Commons 23973447 |
| Schoorstenen | 4, tot 25,0 m, 1,6 × 1,1 m | Commons 120739916 |
| Trappen | twee, langs de gevel, 22 treden, van |x| 13,45 m naar het bordes | Commons 120739916, 21156870 |

## Botsing

Het oude Stadhuis (`buildStadhuis` in `src/landmarks-grotemarkt.js`) gaat alleen uit als het model geladen is
(`b.pand3d` → `buildLandmarks` slaat het over, `stadhuisBordesPolygon` vervalt). Met `?panden=0` komt het oude terug.
Het bordes en de trappen steken buiten de OSM-footprint; daarvoor staat in `placements.json` bij dit deel een eigen
botsvlak (`botsing`, modelcoördinaten), dat `botsingPolygons` (`src/lib/panden.js`) naar de wereld zet en `world.js`
toevoegt. Test: `tests/stadhuisPand.test.js`.

## Kosten

32 371 driehoeken, 1 976 kB GLB (natuursteen 21 250, schrijnwerk 7 464, ijzer 2 458, baksteen 640, dak 230,
glas 201, neon 128). Geen extra draw calls (gedeelde materialen).

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/stadhuis/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| [Commons 120739916](https://commons.wikimedia.org/?curid=120739916) (Agnes Monkelbaan), ook 120739915/917 | CC BY-SA 4.0 | 2022 | frontaal vanaf de Grote Markt (oost) | alle hoogtes, assen, kleuren, standpunt 2 |
| [Commons 21156868](https://commons.wikimedia.org/?curid=21156868), [21156870](https://commons.wikimedia.org/?curid=21156870) (Weefemwe) | CC BY-SA 3.0 nl | 2012 | schuin, portiek | zuilen, kapitelen, trappen |
| [Commons 31465004](https://commons.wikimedia.org/?curid=31465004) (Marcelmulder68) | CC BY-SA 3.0 nl | 2014 | noordgevel | zijgevel |
| [Commons 51120761](https://commons.wikimedia.org/?curid=51120761) (C messier) | CC BY-SA 4.0 | 2016 | schuin | kleur baksteen |
| [Commons 195990932](https://commons.wikimedia.org/?curid=195990932) (JAHensens) | CC BY 4.0 | 2025 | schuin | dak, koepel |
| [Commons 23973447](https://commons.wikimedia.org/?curid=23973447), [24100354](https://commons.wikimedia.org/?curid=24100354) (RCE) | CC BY-SA 4.0 | — | archief | dak, achtergevel |
| Mapillary 316353676538744, 470229714057675 | CC BY-SA 4.0 | 2020–2022 | markt (oost), Waagstraat (zuid) | standpunten 1 en 3 |
| PDOK Actueel_orthoHR | CC BY 4.0 | 2024 | boven | dakvorm, schoorsteenplaatsen |

**Gezien:** oostgevel (indeling, hoogtes, portiek, fronton, trappen, bordes, schoorstenen), noordgevel globaal, dakvorm van boven.

**Geschat:**
- de indeling van de zuid- en westgevel (8 en 9 assen, middelste 3–4 in natuursteen);
- de kelderramen in het souterrain;
- de dakhoogte en de inspringing van de platte top;
- de dakkapellen;
- de kapitelen (acanthusblokken, voluten als staven) en de festoenen;
- de diepte van lijsten en de trapwang.

## Rondes

`.cache/panden/stadhuis/ronde1/` … `ronde3/` (vergelijk-1..3).
1. Model laadt, oude landmark weg; kleuren te rood/te licht.
2. Frontaal (standpunt 2) bijna gelijk; dak lager en plat, schoorstenen, fronton.
3. Schoorstenen breder en lager, souterrain donkerder. Wat overblijft zit vooral buiten het pand (grasstrook en
   marktkramen in het spel, bus/hekken op de foto).
4. Fix 2026-12-24 (F8 2026-12-20, `?x=43.6&z=72.1&h=3.38`): de schuine afdekking van de trapwangen liep van beneden naar
   boven; `ledgeAlong` legt het profiel links van de looprichting, dus hing de afdekking ín de trapwang met haar
   onderkant precies op de schuine bovenkant (2 × 2,4 m² coplanair → z-fighting in beweging). Nu van boven naar
   beneden, plus een vlakke afdekking op het korte horizontale stuk bij het bordes. De 'grasstrook' was het BGT-erf om
   het pand (`yardCentre` → tuin); nu visgraat via `GROUND_OVERRIDES` (`src/lib/streetProfiles.js`).

## Standpunten

```standpunten
1 mapillary:316353676538744 yaw=-5.8
2 foto:panden/stadhuis/ref/commons-120739916-43.jpg campos=100.43,11.8,70.51 look=44.65,11.8,92.6 fov=28.9 up=0,1,0
3 mapillary:470229714057675
```

Spawn: `?x=78&z=75&h=4.2` (Grote Markt, kijkt naar de oostgevel), Waagplein `?x=5&z=98&h=4.6`.
