# Grote Markt, wand met wederopbouw (gm-zuid)


Script `scripts/bake/gm-zuid.mjs` → `public/models/gm-zuid.glb` (7,8k driehoeken, 571 kB; materialen uit `MATERIALS`, +0 draw calls).
Opmerking: de brief noemt dit de "zuidwand"; `selectGroteMarktBuildings` labelt hem 'N' (z ≈ 10–30 in spelcoördinaten).
De foto's laten zien dat dit géén arcade van gele/rode baksteen is zoals de generator toonde, maar het ABN AMRO-kantoor en een bakstenen pand met rond balkon.

| Knoop | BAG | Gevel | Bron maten |
|---|---|---|---|
| `abn-voor` | 0014100010913458 | ABN AMRO, 21,2 m: travertijnen pijlers, glasgevel met 3 vlakken, uitkragend dak, attiek met letters | BAG-breedte, Mapillary 114206340733192/237172968176883/2611954995763947 |
| `baksteen-voor` | 0014100010941669 | bruinrood bakstenen pand, 12,2 m: 4 rijen raamgroepen, patrijspoorten, rond balkon | idem |

## Bronnen
Alleen vorm-/kleurreferentie, lokaal in `.cache/panden/gm-zuid/ref/`, niet in git of spel.

| Bron | Datum | Kijkrichting | Licentie |
|---|---|---|---|
| Mapillary 2932245113699237, 114206340733192 | 2020-06-24 | O/ZO langs de wand | CC BY-SA 4.0 |
| Mapillary 237172968176883 | 2020-06-12 | vanuit het oosten (NW) | CC BY-SA 4.0 |
| Mapillary 2611954995763947 | 2018-09-04 | vanaf het plein, noordwaarts | CC BY-SA 4.0 |

**Gezien:** pijlers voor donkere baksteen, glasgevel met travertijnen banden en balkons, uitkragend dak, ronde balkon, patrijspoorten, kleuren.
**Geschat:** verdiepingshoogtes (3,6 m ABN; 3,1 m baksteen), pijlerafstand 3 m, uitkraging bovenbouw (1,8 m, groter dan in de BAG), attiek, balkonmaat, de rechterstrook van het bakstenen pand, de binnenzijde van de pui.
**Niet gedaan:** het blok links (BAG 924962 met Smoke) en de blokken ten oosten; blijven generator.

```standpunten
1 mapillary:2932245113699237
2 mapillary:114206340733192
3 mapillary:237172968176883
4 mapillary:2611954995763947
```

**Ronde gm-zuid2:** de travertijn-zuilen tonen vlekkerige schaduwblokken. Oorzaak: VSM-zelfschaduw op vlakke kubuszuilen (platte normalen). Fix: ronde zuilen via `turned` (16 zijden, vloeiende normalen, gesloten voet/kop). Het blok links (Smoke) staat nu in `docs/panden/gm-smoke.md`.

## Neutraal gemaakt

In het spel neutraal gemaakt (geen echte merknamen of logo's; de bronnen hierboven beschrijven wat er in het echt staat): ABN·AMRO (twee borden) → BANK; het groene driehoekje van het logo is weg, het gele vlak blijft.
