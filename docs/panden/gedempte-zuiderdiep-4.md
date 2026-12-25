# Gedempte Zuiderdiep, plak 4 (86, 88, 62, 54, 56, 50, 48)

Script `scripts/bake/gedempte-zuiderdiep-4.mjs` → `public/models/gedempte-zuiderdiep-4.glb`: zeven gevelknopen
(`zd86-voor`, `zd88-voor`, `zd62-voor`, `zd54-voor`, `zd56-voor`, `zd50-voor`, `zd48-voor`), ~16,5k driehoeken (boven het doel
van 12k: boogramen en letters), ~250 kB, zelfde drie materiaalgroepen (geen extra draw calls). Straatdek: al vastgelegd in
plak 1 (`gedempte-zuiderdiep-1.md`), niet gewijzigd.

## BAG ↔ gevel (gecontroleerd met overlay: BAG-gevel op de Mapillary-pose geprojecteerd)

| Knoop | BAG | Adres | Gevel | Gezien / geschat |
|---|---|---|---|---|
| `zd86-voor` | 0014100010905469 | 86 (gem. monument) | 6,4 m, crème stuc, tanbruine omlijstingen, 4 boogvensters, 2 ingangen + 2 etalages, dakkapel | **gezien** (Commons frontaal, 152 px/m) |
| `zd88-voor` | 0014100010938860 | 88, 88a | 6,0 m, bruinrode baksteen, CHRISTINE le DUC, blauwe deur tussen witte stijlen, steil zwart dak | schuin gezien, maten geschat |
| `zd62-voor` | 0014100010910221 | 60, 62 (gem. monument) | 4,5 m, gebosseerde crème steen + donkere baksteen, boogvensters, koffieshop-bord | schuin gezien (auto bedekt rechts) |
| `zd54-voor` | 0014100010931339 | 52–54c | 5,6 m, donkerbruine baksteen, crèmeboog, witte pui, fascia KON NED VER EHBO | schuin gezien, 2e verdieping geschat |
| `zd56-voor` | 0014100010945559 | 56, 56a (gem. monument) | 10,8 m, Mr. Bakels: oranjerode baksteen met crème speklagen, fries, luifels, erker met balkon | schuin gezien; friestekst onleesbaar, niet nagebouwd |
| `zd50-voor` | 0014100010917262 | 50, 50a (gem. monument) | 4,8 m, La Coupe, zwarte pui, rode baksteen, drie verdiepingen | op afstand gezien, verdiepingen geschat |
| `zd48-voor` | 0014100010945561 | 48, 48a | 4,0 m, oranje deur, Pizza Slice, mansardedak | schuin gezien, dak geschat |

Huisnummers zijn niet op de foto's leesbaar; de toewijzing volgt uit de overlay + OSM (La Coupe op 50, Mr. Bakels op 56,
Rode Kruis-fascia op 54) en de BAG-breedtes. Open twijfel: 62 (de gevel lijkt op foto iets breder dan de BAG-4,5 m) en de
grens 48|50 (Pizza Slice kan op 48 of 50 horen).

## Bronnen

Mapillary (CC BY-SA 4.0; alleen in `.cache`): 804454816843130, 1139744776488997, 2095228043953704 (56), 1770775383101126,
400415051431204 (54), 1893003310876276, 819700971981563 (62), 300271408230156, 381070769845210 (48), 4151118928260861 (50),
165414435515850, 497034945054574 (88), 3946535192081213, 1962927191297702 (86; 2020 blauw geschilderd, 2025 weer crème).
Wikimedia Commons: *Gedempte Zuiderdiep 88-88a.jpg* (Hardscarf, 2017-03-11, CC BY-SA 4.0; toont feitelijk nr. 86). Geen Street View.

## Rondes (eerlijk geteld: drie vergelijkingsrondes)

Ronde 1: alle 5 standpunten (`.cache/panden/gedempte-zuiderdiep-4/ronde1/`): massa, volgorde links/rechts en kleuren kloppen;
86-dak te hoog, 62 te donker/grijs, 56 te rood. Ronde 2: standpunten 2 en 3 (`ronde2/`) na bijstelling van dak 86, steenkleur 62,
baksteen/fries 56. Ronde 3: alle 5 opnieuw (`ronde3/`). Rest-verschil: bomen, fietsen, terrassen, auto's; 86-dak nog iets hoog;
deuren/etalages vereenvoudigd; verdiepingshoogtes van 50, 54, 56 geschat; opschriften: CHRISTINE le DUC, La Coupe, Pizza Slice,
koffie shop, Mr. Bakels/LUNCH DINER CAFE, KON NED VER EHBO (huisstijl/vorm geschat, logo's als eenvoudige vorm).

```standpunten
1 mapillary:804454816843130
2 mapillary:1893003310876276
3 foto:panden/gedempte-zuiderdiep-4/ref/86-commons-43.jpg campos=-44.4,3.6,540.3 look=-44.4,3.6,564 fov=28
4 mapillary:165414435515850
5 mapillary:300271408230156
```

## Herkleur (2026-12-24)

Baksteen (`BR` per pand) ×1,4 lineair lichter (nr. 54 `#55291f` → `#643126`); was tegen de oude shader donkerder gekozen. Stuc, doek en deuren ongewijzigd. **Gezien**: donkerbruinrode baksteen (Commons 86, Mapillary 2020/2025). **Geschat**: de factor.
