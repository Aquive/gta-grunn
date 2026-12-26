# Gedempte Zuiderdiep, plak 13 (89, 91, 93, 95/Nieuwstad 44, 99, 101)

Script `scripts/bake/gedempte-zuiderdiep-13.mjs` → `public/models/gedempte-zuiderdiep-13.glb`: zes gevelknopen (`zd89-voor` … `zd101-voor`).
Noordwand, gevels kijken naar het zuiden; huisnummers lopen naar het westen op. Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`). Alleen de straatgevels (Zuiderdiep-zijde); de Nieuwstad-zijde van 95 is niet gebakken. Tussen 95 en 99 (x −123…−129,6) en tussen 99 en 101 (4,4 m) ligt in de BAG een pand dat niet in de plak zit; de generieke schil blijft daar staan.

| Knoop | BAG | Adres / zaak | Gevel | Gezien / geschat |
|---|---|---|---|---|
| `zd89-voor` | 0014100010931891 | 89 (koffiezaak/sportwinkel, parasols doppio) | 10,4 m, rode baksteen, witte kozijnen, twee lagen, etalagepui | grazend gezien (Mapillary 2020); kolommen, hoogtes geschat |
| `zd91-voor` | 0014100010927675 | 91 (Lash&Brow Bar) | 5,0 m, hoge baksteengevel (BAG 17,5 m) met erker | alleen oostrand gezien; verdeling, kleur geschat |
| `zd93-voor` | 0014100010934668 | 93 (2ndcloset) | 7,5 m, crème pleister, rijke kroonlijst, rode zonneschermen, paarse luifel | grazend gezien; kleur geschat (= nr. 101) |
| `zd95-voor` | 0014100010931892 | 95 / Nieuwstad 44 (Fietsverhuur Groningen) | 12,3 m, blauw stuc in het midden, grijze plaat links/rechts, 4 lagen, glazen pui | gezien vanaf oost; **kleuren geschat** (klemmen) |
| `zd99-voor` | 0014100010955957 | 99 (The Wrap House) | 6,4 m, rode baksteen, twee lagen, rolluik | gezien vanaf oost (76 px/m) |
| `zd101-voor` | 0014100010911537 | 101 (HAARDESIGN-luifel) | 6,8 m, crème pleister boven, baksteen beneden, groene fries | gezien vanaf oost |

Opschriften: FIETSVERHUUR GRONINGEN (groene neon, zichtbaar op de foto). Verder geen namen op de gevel gezet (HAARDESIGN op de luifel van 101 en de parasols van 89 niet nagebouwd).

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary (CC BY-SA 4.0): 309324144100472, 490561392143045 (2020-06-26), 139610321520025 (2020-06-26), 392233568569546 (2020-06-26), 945859629507542, 299876681614629, 4548171738531093 (2020-05-05), 285652819923860. Geen Street View, geen Commons-foto's van deze panden.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --zon [--wb <vak>]`; alle foto's zonnig, wand in de zon; foto's hebben geen ICC-profiel)
| Pand | Foto | Vak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 89 baksteen | 309324144100472 | 1848,100,35,160 | `--zon` | geen | **#745a54** (foto-gem. #967062) |
| 99 baksteen | 139610321520025 | 1190,735,55,22 (controle 1257,537,57,32: #684644) | `--zon` | geen (crème wand in dezelfde foto meet neutraal) | **#7b534d** |
| 101 crème pleister | 392233568569546 | 1828,330,40,130 | `--zon --wb` | 1870,420,6,60 (wit kozijn, zelfde zon) | **#e8e7df** (zonder wb #dde7f3) |
| 95 blauw / grijs | 139610321520025 | 1568,150,130,300 / 1748,260,170,100 | `--zon` | — | klemt aan 255 → **geschat** #5ea8e8 / #b9c0d0 (foto: #8cbbda / #caccd3) |
| 91, 93 | — | — | — | — | **geschat**: baksteen = nr. 89, crème = nr. 101; 101 beneden baksteen = nr. 103/105 (#5b4b4a; vak lag in luifelschaduw) |
Geschat: alle kozijnen, daken, luifels (rood, paars, donkergrijs), de groene fries van 101 (#2f4a3c), de balustrade op 91.

## Standpunten

```standpunten
1 mapillary:309324144100472
2 mapillary:139610321520025
3 mapillary:392233568569546
```
Spawn: `?campos=-100,5.5,546&look=-100,8,528&fov=62` (89–93), `?campos=-125,5.5,545&look=-125,8,527&fov=62` (95, 99, 101), beide plus `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.
