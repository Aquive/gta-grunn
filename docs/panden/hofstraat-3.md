# Hofstraat, plak 3

Script `scripts/bake/hofstraat-3.mjs` → `public/models/hofstraat-3.glb` (4652 driehoeken, 110 kB, geen extra draw calls). Zeven gevelknopen op 7 BAG-panden; geen van de 7 was eerder gebakken. De straat loopt west-oost (nummers naar het oosten); even zijde noord (gevel naar het zuiden), oneven zijde zuid.

```standpunten
1 mapillary:760695167973636
2 mapillary:144431997700092
3 mapillary:1918737651598005
4 mapillary:541138473580413
```

## BAG ↔ gevel

| Knoop | BAG | Gevel | Gezien / geschat | Hex (bron) |
|---|---|---|---|---|
| `hf12-voor` | 0014100010941640 (Hofstraat 12, 4,0 m, h 10,2) | donkere baksteen, drie lagen boogramen met gelige kozijnen, links boograam, rechts poort, crème kroonlijst | gezien schuin (Mapillary 144431997700092, 22°, 6 m); assen geschat | #a67c64 geschat (zonmuur overbelicht; foto 144431997700092 vak 1445,560,55,140 gaf --zon #c1a88e, wb-vak 1613,150,10,250 niet bruikbaar) |
| `hf14-voor` | 0014100010948856 (nr. 14, 3,9 m, h 8,8) | oranjerode baksteen, witte kozijnen, twee ramen met roedenbovenlicht, crème band, kroonlijst | gezien schuin (144431997700092) | #c98f6a geschat (vakken 1535,250,60,140 / 1540,330,50,60: 17–21 % overbelicht, hex klemt) |
| `hf16-voor` | 0014100010920482 (nr. 16, 13,1 m, h 11,8) | rode baksteen, crème banden, beige plint, drie lagen, dubbele zwarte deur met rond bovenlicht | gezien schuin (1918737651598005, 541138473580413); assen uit de breedte, rechterdeel geschat | #b98368 geschat (foto 1918737651598005 vak 1660,570,130,110: 22 % overbelicht, klemt) |
| `hf18-voor` | 0014100010948855 (nr. 18, 4,8 m, h 7,5) | lage topgevel, boogpoort + raam, groot raam met kleurrijk boogveld | gezien schuin (541138473580413) | #b8805f geschat (vak 1850,120,80,120: 21 % overbelicht) |
| `hf13-voor`, `hf11-voor`, `hf9-voor` | 0014100010958689 (10,8 m), 0014100010939658 (6,9 m), 0014100010913466 (6,3 m) | donkerrode baksteen (jaren dertig), donkere plint, witte kozijnen, drie lagen; 13a houten boogdeur + erker met donker overstek | alleen als schaduwrand links in de Mapillary-foto's (541138473580413, 760695167973636, 1918737651598005); welk nummer welke gevel is volgt uit de ligging (± 3 m); indeling geschat | #998278: `--schaduw --wit 492,420,14,250` op foto 541138473580413, vak 415,260,35,300 (tweede vak 385,600,60,120: #806961); anker zwak (factoren 1,06/1,35/1,70) |

Commons c27416828 (Hofstraat 20, 2013-07-22, 53.2213 N 6.5669 E: binnen 150 m) toont nr. 20 met links een vlak van nr. 18; niet gebruikt voor de hexen. Commons c68611854 hoort bij plak 2 (en is een Koningsdag-foto).

## Bronnen
Mapillary 760695167973636, 144431997700092, 1918737651598005, 541138473580413 (2018-09-04, CC BY-SA 4.0; kijkrichting gecontroleerd: west-zuidwest, links = zuid); Commons 'Hofstraat 20' (Wutsje, CC BY-SA 3.0). Lokaal in `.cache/panden/hofstraat-3/` (niet in git).

## Open punten
- Alle zonbeschenen muren zijn overbelicht (Mapillary-zomerzon): hexen 'geschat', herijken met een bewolkte foto.
- Even zijde: gevels met arch-ramen (12) tonen rechthoekige ramen in het model (`zuinigePane` laat bogen vallen).
- Hofstraat 9/11/13: nummertoewijzing en indeling geschat; geen frontale foto.
- Hofstraat 20 hoort bij plak 4 en is niet gebakken.
