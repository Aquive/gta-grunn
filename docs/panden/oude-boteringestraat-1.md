# Oude Boteringestraat, plak 1 (9, 3, 1-1, 12, 6 en 4)

Script `scripts/bake/oude-boteringestraat-1.mjs` → `public/models/oude-boteringestraat-1.glb`: zes knopen
(`ob9-voor`, `ob3-voor`, `ob1-voor`, `ob12-voor`, `ob6-voor`, `ob4-voor`). ~15,5k driehoeken, 241 kB (neon/letters ~8,3k),
geen nieuwe materialen, dus geen extra draw calls. Rondes: 3 (twee volledige, één op standpunt 1-2).

Oostwand (kijkt naar WZW) van noord naar zuid: 9, 3, 1-1. Westwand (kijkt naar ONO): 12, 6, 4.

## BAG ↔ gevel (gecontroleerd)

Er is geen straatref-spec voor de Oude Boteringestraat; indeling uit de beelden, OSM en RCE.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `ob9-voor` | 0014100010934605 | 9 (BAG: 7, 7a, 9; art nouveau, A.Th. van Elmpt 1902-03) | Rode baksteen met natuursteen, boogingang links met houten deur en bordes, groot boogvenster met glas-in-lood, driezijdige houten erker met koperen kap, trapgevel met dakkapel. **Gezien** (Commons 28215652, 2013, frontaal): alle maten; opschrift 2013 LAND VAN KOKANJE, nu Kijff (OSM): **geschat** |
| `ob3-voor` | 0014100010913455 | 3 (OSM Marquant) | Donkerrode baksteen met natuurstenen banden en rondboogvensters, houten pui. **Gezien** de rechterhelft (Commons 28208196, 2013); linkerhelft en de top **geschat** |
| `ob1-voor` | 0014100010934606 | 1-1 (OSM Artsy Avenue, 2023) | Wit pleister, gouden omlijstingen, klokgevel, houten pui met stenen pilasters. **Gezien** (Commons 28208196, 2013, toen DEPARTMENT; foto ~1,45× verticaal uitgerekt); Artsy Avenue-opschrift **geschat** |
| `ob12-voor` | 0014100010927606 | 12 (Skins Cosmetics, OSM 2025) | Rode baksteen met gele kozijnen, voordeur rechts met bordes en groen hek. **Gezien** schuin (Mapillary 2020); indeling en hoogtes **geschat** |
| `ob6-voor` | 0014100010906509 | de oostgevel van het strookpand (BAG 'Poststraat 2, 4'; de opdracht noemt Poststraat 6) | Twee bakstenen huizen, links grote vensters, rechts ingang met bordes. Alleen schuin gezien; grotendeels **geschat**. De lange noordgevel aan de Poststraat (32 m) niet gebakken (geen foto) |
| `ob4-voor` | 0014100010906508 | 4 (Het Opstapje, croissanterie en boulangerie) | Crème-bruine neorenaissancegevel op granieten pui. **Gezien** (Commons 56998634, 2017, frontaal): alle maten ± 0,1 m |

Niet gebakken: 5, 7 (en Stalstraat), 8/10 (Poststraat-hoek, 0014100010923202), Zwanestraat 1-1 (EXPO/Salsa Shop-hoek) en de panden aan de
Poststraat 7a/7b/7e (in dezelfde BAG-boekhouding als 12; de Poststraatzijde van 0014100010927606 heeft geen foto).
Alleen de oostzijden van 6 en 4 ontbreken in rijk detail.

## Opschriften

Naam op de recentste foto; is die ouder dan de huidige OSM-vermelding, dan wint OSM (zie `docs/panden.md`).

| Pand | Naam | Bron | Besluit |
|---|---|---|---|
| 4 | Croissanterie Het Opstapje, Boulangerie | Commons 56998634 (2017): gouden schrijfletters + witte krijtletters in de etalages; OSM idem | gezien |
| 9 | Land van Kokanje → **Kijff** | Commons 2013 Kokanje; OSM Kijff (nr. 9, 2014) | Kijff in wit op het boogvenster, plek van het oude opschrift: geschat |
| 3 | Marquant | Mapillary 2018 (uithangbord bruin/crème, driehoek); OSM 2020 | klein uithangbord (alfaslab): vorm geschat |
| 1-1 | DEPARTMENT (2013) → **Artsy Avenue** | OSM (2023) | crème letters (lobster) op de houten balk: geschat |
| 12 | Skins Cosmetics | Mapillary 2020 (witte letters op de baksteen, grijs vierkant uithangbord met S) | gezien |

## Bronnen

Beelden alleen in `.cache/panden/oude-boteringestraat-1/` en `.cache/mapillary/img/` (gitignored), nooit in het spel.

| Beeld | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 56998634](https://commons.wikimedia.org/?curid=56998634) | nr. 4 frontaal. Standpunt 1 | 2017-02-12 | CC BY-SA 4.0 |
| [Commons 28215652](https://commons.wikimedia.org/?curid=28215652) | nr. 9 frontaal. Standpunt 2 | HenkvD, 2013-09-08 | CC BY-SA 3.0 nl |
| [Commons 28208196](https://commons.wikimedia.org/?curid=28208196) | nr. 3 (rechterhelft) en 1-1 (maten) | HenkvD, 2013-09-08 | CC BY-SA 3.0 nl |
| [Commons 51190604](https://commons.wikimedia.org/?curid=51190604), [11620949](https://commons.wikimedia.org/?curid=11620949), [56998679](https://commons.wikimedia.org/?curid=56998679), [137835522](https://commons.wikimedia.org/?curid=137835522) | straatbeeld (alleen gekeken) | 2016 / 2010 / 2017 / 2021 | CC BY-SA 4.0 / 3.0 |
| Mapillary 936305220555052 | oostwand 3, 1-1 vanaf de straat. Standpunt 3 | 2018-09-04 | CC BY-SA 4.0 |
| Mapillary 1392588294451635 | westwand 12 (Skins) en straatdek. Standpunt 4 (dx=-3 om het uithangbord van 3 te ontwijken) | 2020-05-03 | CC BY-SA 4.0 |
| Mapillary 203080908164147 | 4 en 6 schuin. Standpunt 5 | 2020-05-03 | CC BY-SA 4.0 |
| Mapillary 895639781285424, 252459096677312, 477599320174750, 224463426149307, 3815156458607059 | alleen gekeken | 2018–2020 | CC BY-SA 4.0 |

## Maten: gezien vs geschat

- 4 (px/m 122,4 horizontaal = BAG 7,8 m; verticaal op dezelfde schaal, nok 13,4 tegen BAG 13,0): pui 0–4,5; ramen 0,86–3,68; verdieping 1 vensters 5,18–7,59; verdieping 2 9,03–11,2 (rondboog); fries 11,9–12,7.
- 9 (px/m 123,7 = BAG 7,6 m): plint 1,45; boogingang 0,72–2,14 tot 4,4; boogvenster 3,27–6,34 tot 4,55; erker 3,5–6,2, 5,46–8,5; dakkapel 4,0–5,7 tot 10,9. Gevelpijp bij s ≈ 2,6.
- 1-1: verticale schaal teruggebracht (foto ~1,45× uitgerekt) op nok 10,98 BAG; pui tot 3,5.
- 3, 12 en 6: hoogtes en assen geschat (indeling uit schuine beelden).

## Straatdek (plak 1)

Vastgelegd in `src/lib/streetProfiles.js`: `'Oude Boteringestraat': { rijbaan: 'keperGeel', stoep: 'winkel' }` (was rode keper + baksteen).
Gezien (Mapillary 936305220555052, 1392588294451635, 203080908164147, 2018-09-04/2020; Commons 51190604, 2016): beige-bruine klinkers,
rijbaan in visgraat, stoepen in strekverband, een goot van grijze natuurstenen band met blauwgrijze keien; de straat loopt van gevel tot gevel
in dezelfde tint. `node scripts/ground-mix.mjs --check`: geen lappendeken-regressie. Markering: geen (voetgangersgebied met laden/lossen).
Zie ook `docs/straatdek.md`.

## Standpunten

1 (4) en 2 (9): frontale Commons-foto's met grijze banden op 4:3, camera 14 m/9 m voor de gevel (fov uit de vertikale schaal);
3, 4, 5: Mapillary-poses (4 met dx=-3).

```standpunten
1 foto:panden/oude-boteringestraat-1/ref/p1.jpg campos=-84.56,6.41,67.06 look=-95.31,6.41,76.02 fov=58.5
2 foto:panden/oude-boteringestraat-1/ref/p2.jpg campos=-114.30,5.0,42.15 look=-106.50,5.0,37.66 fov=75.0
3 mapillary:936305220555052
4 mapillary:1392588294451635 dx=-3
5 mapillary:203080908164147
```
