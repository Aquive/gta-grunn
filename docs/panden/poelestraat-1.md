# Poelestraat 3, 5, 7, 8, 10/10a en 14 (plak 1)

Dit model is gebakken volgens `docs/panden.md`: het script `scripts/bake/poelestraat-1.mjs` maakt `public/models/poelestraat-1.glb`.
Het gaat om het westelijke deel van de Poelestraat, vanaf de Grote Markt:
- zuidwand: 3, 5 en 7;
- noordwand: 8, 10/10a en het hoekpand 14 bij de versmalling (Engelenpoortje).

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): Domino's Pizza met domino-steentje (blauw/rood, witte stippen) op 3, STADSGARDEROBE in oranje op 8 (OSM). 5, 7, 10 en 14:
geen opschrift.

**BAG ↔ gevels.** Gecontroleerd met de footprints in `public/city.json` en met de volgorde van de panden op de foto's.

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `p3-voor` | 0014100010934707 | Rode baksteen, neorenaissance. Hoofdgevel 6,2 m (oost): erker op consoles, rondboogvensters met witte boogvelden, blinde arcade, fries met ruitjes, kroonlijst, smalle middentop met pinakels en makelaar. Strook van 2,4 m (west): boogdeur 3a, vensters, getrapte top. Zwarte pui met reclameband (spel: PIZZA). | 8,6 m | Commons 'Poelestraat 3-3a.jpg' (frontaal) |
| `p5-voor` | 0014100010934708 | Wit gepleisterd, drie assen, twee vensterrijen, kroonlijst, pannendak met brede witte dakkapel. Pui met okergeel fries, twee gebogen donkerrode etalages en een okergele deur met rond bovenlicht. | 8,4 m | Commons 'LG-Groningen- Poelestraat 5.JPG' (frontaal) |
| `p7-voor` | 0014100010932094 | Rode baksteen, vijf assen witte ramen in drie lagen, witte kroonlijst, pannendak, rode pui met luifel. | 6,8 m | randen van de LG-foto's van 5 en 9 |
| `p8-voor` | 0014100010958687 | Grijze natuurstenen plaatpui met zwarte streepjes (spel: GARDEROBE). Verdieping in donkere baksteen met drie vensters onder schelpvormige boogvelden. Zandstenen top: voluten, venster, lijst, opzetstuk met fronton. Daarnaast 0,78 m van de crème strook 10a. | 5,3 m | Commons 'Overzicht voorgevel - Groningen - 20414069 - RCE.jpg' (frontaal) |
| `p10-voor` | 0014100010927634 | Wit gepleisterd. Pui onder een witte halve koepel als luifel, pilaster met rooster, erker op de eerste verdieping, balkon met zwart hek, fries met tandlijst en paneelattiek. Links de crème strook met deur 10a (0,3 m terug, BAG-inham). | 5,8 m | Commons 'LG-Groningen- Poelestraat 10.JPG' (frontaal) |
| `p14-zuid` | 0014100010920518 | Donkere paarsbruine baksteen, witte kozijnen (boven 12-ruits), kelderlichten, witte kroonlijst met consoles, tentdak met twee schoorstenen op de graten, deur aan de oostkant. | 8,3 m | Commons 'Groningen Poelestraat 14.jpg' (schuin) |
| `p14-west` | 0014100010920518 | Dezelfde gevel, naar de versmalling, vier assen. | 6,0 m | idem; RCE 20414068 |

**Afwijkingen van de straatref-spec.** `public/straatref/poelestraat.json` is niet aangepast.
- **0014100010927634** staat in de spec als "hotel Hofmann 1935, RCE 486170".
  - De bakstenen hoek met de afgeronde travee is BAG **0014100010951526** (bouwjaar 1936).
  - 927634 is Poelestraat 10, het witte pand met de koepelluifel.
- **Poelestraat 7** staat in de spec als "crème-geel met erker".
  - Op de foto's uit 2013 is 7 rode baksteen met een rode pui.
- **Poelestraat 3**: de BAG-gevel van 8,6 m omvat de deurstrook 3a.
- **Poelestraat 14**: twee vrije gevels (zuid en west) en een tentdak; de 3D BAG heeft de top boven het midden.

## Bronnen

De bronnen dienen alleen als vorm- en kleurreferentie. Ze staan lokaal in `.cache/panden/poelestraat-1/ref/` en `.cache/mapillary/` (niet in git en niet in het spel).

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons 'Poelestraat 3-3a.jpg' (Hardscarf) | CC BY-SA 4.0 | 2017-02-12 | Z, frontaal | maten 3; standpunt 1 |
| Commons 'LG-Groningen- Poelestraat 5.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | Z, frontaal | maten 5, rand 7; standpunt 2 |
| Commons 'LG-Groningen- Poelestraat 9.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | Z | rand 7 |
| Commons 'Overzicht voorgevel - Groningen - 20414069 - RCE.jpg' (RCE) | CC BY-SA 4.0 | 2008-02 | N, frontaal | maten 8, strook 10a; standpunt 3 |
| Commons RCE 20414068 / 20414071 / 20414072 | CC BY-SA 4.0 | 2008-02 | O / NO | 14 vanuit het westen, luifel 10 |
| Commons 'LG-Groningen- Poelestraat 10.JPG' (Effeietsanders) | CC BY-SA 3.0 NL | 2013-09-08 | N, frontaal | maten 10; standpunt 4 |
| Commons 'Groningen Poelestraat 8.jpg' (CWKramer) | CC BY-SA 3.0 NL | 2010-09-28 | N | controle 8 |
| Commons 'Groningen Poelestraat 14.jpg' (CWKramer) | CC BY-SA 3.0 NL | 2010-09-28 | NO, van onder | 14; standpunt 5 |
| Mapillary 323720205932605, 801443857162593, 1215882922539970, 683767382323876, 1381459445542224, 3418555324912205, 301328374832521 | CC BY-SA 4.0 | 2018-09-04 | W langs de straat | kleuren 2018, strook 3a, straatdek; standpunt 6 |
| Mapillary 479832816672189 | CC BY-SA 4.0 | 2018-09-04 | NW (oostelijk deel) | straatdek; standpunt 7 |
| 3D BAG-schil (`buildings.bin`) | CC BY 4.0 | — | — | hoogtes, dakvorm 14 |

Hoe de standpunten zijn bepaald:
- **1–4:** de camera staat loodrecht op de gevel, op 11–12 m afstand, op beeldmidden-hoogte. De fov volgt uit de schaal (px/m). De foto's zijn naar 4:3 opgevuld (`c-p*-43.jpg`).
- **5:** met de hand bepaald.
- **6–7:** SfM-poses, ongecorrigeerd.

## Standpunten

```standpunten
1 foto:panden/poelestraat-1/ref/c-p3-43.jpg campos=188.82,7.74,112.48 look=188.82,7.74,123.98 fov=76.4
2 foto:panden/poelestraat-1/ref/c-p5-43.jpg campos=194.91,5.74,112.68 look=194.91,5.74,123.68 fov=80.2
3 foto:panden/poelestraat-1/ref/c-p8-43.jpg campos=184.26,5.25,122.90 look=183.36,5.25,110.94 fov=76.0
4 foto:panden/poelestraat-1/ref/c-p10-43.jpg campos=190.69,8.19,122.81 look=189.66,8.19,110.86 fov=85.9
5 foto:panden/poelestraat-1/ref/c-p14-43.jpg campos=191.0,1.6,120.5 look=203.9,4.6,115.1 fov=48
6 mapillary:323720205932605
7 mapillary:479832816672189
```

Draai de vergelijking met `--extra "&kerstmarkt=0&date=2026-09-04"`. Dan is het zomer, zoals op de foto's; op de standaarddatum ligt er sneeuw.

**Gezien:**
- **3:** indeling, vensterhoogtes, banden, boogvelden, fries, kroonlijst, middentop, strook 3a en de pui.
- **5:** assen, rijen, kroonlijst, dakkapel en pui (2013, kleuren 2018).
- **8:** pui, vensters met schelpen en de zandstenen top.
- **10:** koepelluifel, erker, balkon, fries en attiek, strook 10a.
- **14:** baksteen, kroonlijst, ramen, kelderlichten, ingang en schoorstenen.
- **7:** kleur, ramen, kroonlijst en pui, maar alleen van de randen van twee foto's.

**Geschat:**
- **3:** de schaal. De BAG-breedte past niet op de zichtbare gevel; deur- en venstermaten geven 6,2 m plus de strook 3a.
- **7:** het aantal assen (vijf).
- **14:** de hoogtes (kroonlijst 8,3 m), de assen van de zuidgevel, de dakhoogte (15 m) en de oriëntatie van de foto.
- **10:** de diepte van de luifel (1,8 m).
- **Alle panden:** de daken achter de gevels.

**Kosten:** 14 619 driehoeken over 7 knopen, 943 kB, +0 draw calls.

**Rondes** (bewaard in `.cache/panden/poelestraat-1/ronde1`–`ronde3`):
1. Eerste bouw. Wat niet goed was:
   - de BAG-schil stak boven 3 uit;
   - de luifel van 10 was een kwartcilinder;
   - 14 had een zadeldak.
2. Verbeteringen:
   - 3 donkerder, met witte boogvelden, `schil: { hoogte: 13.6 }` en een getrapte strook 3a;
   - luifel van 10 als halve koepel;
   - 14 met tentdak en een nieuwe camera.
3. Verbeteringen:
   - deur en pui van 5;
   - assen van de westgevel van 14;
   - strook 10a verdeeld over 8 en 10, omdat de rooktest ±1 m eist;
   - straatdek.

**Straatdek** (plak 1): zie `docs/straatdek.md`.
- De klinkers liggen in strekverband met de lange kant dwars op de straat: `klinkerBruin90`.
- Het BGT-vlak bij de Grote Markt viel onder Engelenpoortje en had daardoor gele winkelklinker. Het heeft nu hetzelfde profiel.
- **Nog niet gedaan:** de granieten middenstrook.

**Spawn-URL's:**
- 3/5/7: `?x=193&z=118`
- 8/10: `?x=186&z=118`
- 14 (vaste camera): `?campos=191.0,1.6,120.5&look=203.9,4.6,115.1&fov=48`
- straatdek: `?campos=193.98,1.2,118.2&look=184.57,-0.33,115.19&fov=83&date=2026-09-04`

**Echte namen ronde 2 (2026-12-19):** naamcontrole (foto vs OSM), gezien/geschat per naam: tabel *Echte namen, ronde 2* in `docs/panden.md`.
