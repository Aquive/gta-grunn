# Oude Boteringestraat, plak 7 (62, 64, 65, 67, 68 en 69)

Script `scripts/bake/oude-boteringestraat-7.mjs` (hulpjes in `scripts/bake/gevelFoto.mjs`) → `public/models/oude-boteringestraat-7.glb`:
zes knopen (`ob65-voor`, `ob67-voor`, `ob69-voor`, `ob62-voor`, `ob64-voor`, `ob68-voor`) op zes BAG-panden. 4,1k driehoeken, 95 kB, geen
nieuwe materialen (SPAAK-vlag als `neon`): +0 draw calls. glb-coplanar 0,0 m². Straatdek: al vastgelegd door plak 1, niet gewijzigd.

Het noordelijk eind van de straat (bocht naar het westen). Oostwand (oneven, kijkt naar WZW) van zuid naar noord: 65, 67, 69.
Westwand (even, kijkt naar ONO) van zuid naar noord: 62, 64, 68 (het gat tussen 64 en 68 is een pand zonder id in de lijst, niet gebakken).

**Alle zes gevels zijn grazend gezien** (Mapillary 2020-2021 langs de straat; er zijn geen Commons-foto's): breedtes en hoogtes komen uit de BAG, verdiepingshoogtes uit de
beelden (± 0,4 m), traveeën en kleuren zijn geschat. De Mapillary-beelden kijken in deze straat naar het zuiden (links = oostwand).

## BAG ↔ gevel

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `ob65-voor` | 0014100010941644 | 65, 65a (1485) | Donkerbruine baksteen, drie rijen hoge smalle vensters met okergele kozijnen, okergele kroonlijst. **Gezien** op Mapillary 961342941278721 / 371635887602311 (grazend); verdeling **geschat** |
| `ob67-voor` | 0014100010920484 | 67 (1450) | Bruine baksteen met witte kozijnen, winkelpui. Alleen aan de rand gezien: **geschat** |
| `ob69-voor` | 0014100010906494 | Pausgang 10a-10m, 69 (1450) | Crème gepleisterd hoekpand aan de Pausgang, brede pui. Als het witte pand links gezien op Mapillary 961342941278721; **geschat** |
| `ob62-voor` | 0014100010941648 | 62, 62a (1900) | Crème pleister van vier lagen, zwarte deur. Op Mapillary 961342941278721 en 371635887602311 (grazend); **geschat** |
| `ob64-voor` | 0014100010944411 | 64, 64a, 64b; Boteringeplaats 3a (1940) | Donkerrode baksteen, boogdoorgang met houten deur, witte erker op de eerste verdieping, SPAAK-vlag. **Gezien** op Mapillary 1142266606277459 (2021-06-22) en 307871710797565 (2020-03-20), grazend |
| `ob68-voor` | 0014100010927597 | 68 (1915) | Smal rood bakstenen pand met erker over twee lagen. Ver weg gezien (Mapillary 371635887602311): **geschat** |

Onzeker: welke van de twee witte/stenen panden naast elkaar op de westwand 'SPAAK koffie & koers' zijn. De witte koffiezaak zelf staat op het BAG-gat tussen 64 en 68 (niet in de plak); de vlag hangt aan 64 (donkerrode baksteen met boogdoorgang).

## Opschriften

| Pand | Naam | Bron | Besluit |
|---|---|---|---|
| 64 | SPAAK (koffie & koers) | Mapillary 307871710797565 (2020-03) en 1142266606277459 (2021-06): grijsgroene vlag met witte letters; geen OSM-vermelding bij dit adres | vlag nagebouwd (archivoBlack, wit op grijsgroen); letterkleur/vorm **geschat**, of de zaak er in 2026 nog zit is onbekend |
| 65, 67, 69, 62, 68 | (geen) | woonhuizen/winkelpuien zonder leesbaar opschrift | geen |

## Bronnen

Beelden alleen in `.cache/mapillary/img/` en `.cache/panden/oude-boteringestraat-7/` (gitignored), nooit in het spel.

| Beeld | Inhoud | Datum | Licentie |
|---|---|---|---|
| Mapillary 961342941278721, 371635887602311, 120326213586982 | oostwand 65/67/69 en westwand vanaf het noorden | 2020-05 / 2020-03 / 2021-06 | CC BY-SA 4.0 |
| Mapillary 307871710797565, 1142266606277459 | SPAAK, 64 en de overkant | 2020-03 / 2021-06 | CC BY-SA 4.0 |

## Maten: gezien vs geschat

Alles geschat uit grazende beelden: bovenverdiepingen 4,0–7,0 en 7,3–9,8 m; begane grond 0,6–3,4 m; kroonlijsten 8,9–12,9 m (BAG-hoogte min dakopbouw).

```standpunten
1 mapillary:1142266606277459
2 mapillary:307871710797565
3 mapillary:961342941278721
```
