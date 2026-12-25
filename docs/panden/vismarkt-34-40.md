# Vismarkt 34, 36, 38 en 40 (Haddingestraat 2)

Gebakken model volgens `docs/panden.md`. Script `scripts/bake/vismarkt-34-40.mjs` → `public/models/vismarkt-34-40.glb`
(werknaam van de agent: `vm-34-40`). Alleen voorgevels; de BAG-schil blijft erachter (`fitShells`). Gevellijn via `gevel()`
op de korte noordwestzijde van elke footprint.

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `vm34-voor` | 0014100010923287 | Vismarkt 34: Van Gend & Loos expeditiekantoor 1911-12 (RCE 486664), baksteen met zandstenen speklagen, trapgevel | 8,9 m | BAG, Commons 2010 (CWKramer) |
| `vm36-voor` | 0014100010946352 | Vismarkt 36: gemeentelijk monument 1903, rode baksteen met witte banden, spitsboogarcade, rondboogramen | 7,3 m | BAG, Commons 2013 (Wutsje, rechterdeel), Mapillary |
| `vm38-voor` | 0014100010948905 | Vismarkt 38: smal baksteenpand, witte kozijnen, iRepair-pui | 3,9 m | BAG, Commons 2013 (Wutsje) |
| `vm40-voor` | 0014100010941698 | Vismarkt 40: halsgevel 1723 (RCE 18720), bordes met voluten, YAYA | 8,9 m | BAG, Commons 2012 (Wutsje) |

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/vismarkt-34-40/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons `20130401 Vismarkt 38 (Marktkantoor) Groningen NL.jpg` | CC BY-SA 4.0 (Wutsje) | 2013-04-01 | frontaal | maten 38, rechterdeel 36, linkerdeel 40; standpunt 2 |
| Commons `20120411 Vismarkt 40 Groningen NL.jpg` | CC BY-SA 3.0 (Wutsje) | 2012-04-11 | frontaal | maten 40, halsgevel |
| Commons `Groningen Vismarkt 34-34a.JPG` | CC BY-SA 3.0 nl (CWKramer) | 2010-10 | schuin van rechts | kleur, bandwerk en trapgevel 34 |
| Commons RCE 20365389 (`Overzicht voorgevel en rechter zijgevel met omgeving`) | CC BY-SA 4.0 (RCE) | 1998-07 | schuin | zijgevel 40, kroonlijst 36 |
| Mapillary 808809846732521 | CC BY-SA 4.0 | 2020-06-20 | ZW | standpunt 1: 34 en 36 |
| Mapillary 140150381464813 | CC BY-SA 4.0 | 2020-06-22 | ZW | arcade 36 |
| Mapillary 960672331140504, 198100488808675, 2940716339547497, 326944295463556 | CC BY-SA 4.0 | 2020-05-23 | Z | standpunt 3: 38 (iRepair), 40 (YAYA, stoep, zonneschermen) |
| Mapillary 5681409018567776 | CC BY-SA 4.0 | 2020-06-22 | NW (langs de Haddingestraat) | zijgevel 40: hoekvak, YAYA-letters, zwarte plint, kleur stuc |
| Mapillary 968823323927909 | CC BY-SA 4.0 | 2020-06-20 | NW | zijgevel 40: zonneschermen, plint, hoek met de voorgevel |
| Commons RCE 20365389 (zie boven, uitsnede zijde) | CC BY-SA 4.0 (RCE) | 1998-07 | schuin ZO→NW | zijgevel 40: gevelindeling (hoge begane grond, lagen, kroonlijst, bijgebouwen) |
| Mapillary 808809846732521 | CC BY-SA 4.0 | 2020-06-20 | ZW | vlaggen en bord: Basarz (34/36), Slijterij Groningen (36) |
| OSM (`.cache/osm`, okt. 2026) | ODbL | 2020–2025 | — | namen: Basarz (34, 2025-10), Slijterij Groningen (36, 2020-03) |
| RCE 18720, 486664 | — | — | — | stijl en datering |

## Standpunten

```standpunten
1 foto:panden/vismarkt-34-40/ref/c-34-43.jpg campos=-89.5,1.6,242.1 look=-79.2,7.5,251.9 fov=66
2 foto:panden/vismarkt-34-40/ref/c-38-43.jpg campos=-105.6,6.3,229.5 look=-89.66,6.3,258.05 fov=28
3 foto:panden/vismarkt-34-40/ref/c-40-43.jpg campos=-110.25,9.8,230.4 look=-95.35,9.8,260.94 fov=37.7
4 mapillary:808809846732521
5 mapillary:960672331140504
```

Rest van de standpunten (4, 5): Mapillary-beelden uit 2020 als extra controle (marktkramen, fietsen en mensen ervoor).

**Gezien:** volgorde en kleur van de vier gevels; verticale verdeling van 40 (pui, drie rijen, halsgevel) en 36/38 op de Commons-foto's (frontaal, hoogtes op ± 10 cm van de foto af te lezen);
trapgevel met speklagen van 34; spitsbogen en rondboogramen van 36; iRepair-pui van 38; bordes met voluten, zonneschermen en YAYA-letters van 40 (Mapillary 2020).
**Geschat:** bijzonderheden aan het raster van 34 (4 assen uit één schuine foto), aantal spitsbogen op de begane grond van 36 (Commons 2010: winkelpui met rondbogen; Mapillary 2020: spitsboog met poort; gekozen: 3 gelijke bogen), raamverdeling en kleur van de ruiten, hoogte van de kroonlijst van 36, firmatekst op de fries van 34 (alleen bij Commons 2010 gelezen).
**Niet gedaan:** 44a-achtige bijgebouwen (ook niet als lager volume aan de zijgevel), fietsrekken, het lage ijzeren hek langs de kelderramen van 40, het reliëf van het witte beeldhouwwerk bovenin 40 (blijft een vlakke vorm met twee ronde vensters en wapenschild).
**Kosten:** ± 13k driehoeken in totaal (3,3k per gevel gemiddeld, 36 en 40 het zwaarst), 902 kB, 4 knopen, +0 draw calls. Letters: 34 (fries, ± 35 tekens, 1 krommesegment), 38, 40.
**Rondes:** 5 (`ronde1`–`ronde5` in `.cache/panden/vismarkt-34-40/`; ronde 1 = eerste bouw, 2 = kleuren en as-afstand van 36, standpunten 1 en 3 vervangen door Commons-foto's, 3 = trapgevel 34 zonder extra dakkamerrij, 4 = halsgevel 40 (neus, vensteropening, wapenschild), 5 = eindcontrole). Rest van het verschil: marktkramen, bomen, fietsen, reliëf in het steen, kleur van het licht.
Spawn: `?x=-94&z=249&h=2.63` (38/40), `?x=-84&z=244&h=2.63` (34), `?x=-89&z=247&h=2.67` (36), `?x=-100&z=252&h=2.69` (40).

## Ronde 6 (2026-12-25): zijgevel 40, vlaggen en borden, baksteenkleur

Knoop `vm40-zij` (BAG 0014100010941698, hoek met de Vismarkt = links, x = −W/2; 22 m; `gevel(id, [-99.3,263], [-89.2,282.5])`).
- **Gezien:** gestucte, licht crèmekleurige gevel met voegen (Mapillary 2020; RCE 1998: ashlar-lagen), zwarte plint ± 0,9 m, hoog hoekraam op de begane grond met zwart zonnescherm, YAYA in donkere, ruim gespatieerde letters op de muur boven dat raam (Mapillary 5681409018567776), regenpijp bij de hoek, kroonlijst op ± 11,4 m (RCE: ± 11,7 m uit de 13,2 m van de voorgevel afgeleid), twee lagen hoge ramen met zonneschermen (RCE 1998 gestreept, 2020 zwart).
- **Geschat:** alle raamassen verder dan het hoekvak (triple op de begane grond, paar, de lagere uitbouw met de deur op d = 20,9 m; afgelezen uit één schuine zwart-wit foto, ± 0,5–1 m), de ramen van het achterste deel (geen foto), kleur van de voegen, regenpijp-hoogte, kelderramen niet gemodelleerd, dakkapel(len) van de RCE-foto weggelaten (de BAG-schil heeft zijn eigen dak), 'Bloemenatelier In de Roos' (OSM Vismarkt 40, 2021-11) niet geplaatst: geen foto die de plek laat zien.
- **Vlaggen/borden (voorgevel):** Basarz = rode vlag met witte kleine letters (OSM: deli op Vismarkt 34, 2025-10): één boven de luifel van 34 (u ≈ 7,0 m) en één bij de linkerpijler van 36. Slijterij Groningen (OSM Vismarkt 36, 2020-03): zwart bord met witte hoofdletters in de eerste spitsboog en twee zwarte vlaggen boven de bogen (witte fles uit de foto niet nagebouwd: alleen de tekst). Alle vlaggen 40° gedraaid om de bevestiging (schuin op de stok, zoals op de foto). Vorm en hoogte uit Mapillary 808809846732521; tekstrichting (op de foto langs de vlag) is horizontaal vereenvoudigd.
- **Baksteen:** 34 `8d4a3a` → `8a523f`, 36 `a04230` → `9a4e3d` (zelfde helderheid, minder verzadigd; 38 en 40 waren al bruiner).
- **Kosten:** nu ± 25k driehoeken, 333 kB (+ ± 4,5k voor zijgevel en borden), +0 draw calls. `glb-coplanar`: +9 m² (was 80,8, nu 89,8): alleen verborgen onder-/achterzijden van blokken in de zijgevel (plint, omlijstingen), geen zichtbare z-fighting.
- Spawn: zijgevel `?x=-105&z=267.3&h=1.09`; vlaggen en Slijterij-bord `?x=-87&z=246&h=2.67`.
