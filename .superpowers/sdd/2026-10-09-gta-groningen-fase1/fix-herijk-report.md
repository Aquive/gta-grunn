# fix-herijk: schaduwmuren herijkt met wit anker (branch wt/herijk, niet gemerged of gepusht)

Regel: `node scripts/fotokleur.mjs <foto> <vak> --schaduw --wit <wit kozijn in dezelfde schaduw>` (docs/panden.md "Kleur kiezen"). Placements ongewijzigd; per aangepast script de GLB opnieuw gebakken.

| pand | oud | nieuw | hoe |
|---|---|---|---|
| GZ 108 | #7d6260 | #a67d76 | rapport fix-schaduwijk |
| HW 13 | #564e49 | #89776d | idem |
| HW 10-40 voor | #746461 | #856e67 | idem |
| HW 10-40 oost | #625d5f | #8d8381 | idem |
| Turfsingel 25/27 | #8b7772 | #7d685f | idem |
| Turfsingel 33 | #75645e | #615048 | idem |
| Turfsingel 33-1 | #cc7d6f | #a16354 | idem |
| Turfsingel 37 | #e9b69c | #b68573 (geschat) | idem |
| Noorderhaven 62a | #9f7368 | #8b6256 | idem |
| Noorderhaven 60 | #a49192 | #8f7b75 | idem |
| GZ 30 baksteen | #f2f0ec (geschat) | #dfc7ac | nieuw gemeten, wit 1682,40,12,200 (anker L .81) |
| GZ 30 houten delen | #beb1a3 | #948475 | idem |
| GZ 30-2 stuc | #ffe3b8 (geschat) | #c2a482 | idem |
| GZ 28 stuc | #c3b6a7 | #978878 | idem |
| GZ 28 pui wit | #f2eee2 | ongewijzigd, geschat | meting #ccae8f onder het anker: onbetrouwbaar |
| GZ 37 | #7e6a62 | #8e726a | nieuw gemeten, wit 1722,260,10,150 |
| GZ 31, 136, 134, 38, 36, 32, 34, 46 | – | ongewijzigd, geschat (oude schaduwregel) | geen wit kozijn in dezelfde schaduw; 38/36-proef: twee vakken op één jamb geven anker L .60 en .75 → hex 1,8× verschil, niet bruikbaar |
| HW 71, 42-58, 41, 15 | – | ongewijzigd, geschat | 71 klemt, 42-58 geen wit kozijn, 41/15 al geschat |
| GZ 116/118 | – | ongewijzigd | bewolkte foto, `--wit` niet toegestaan |
| NH 40/42/46 | – | ongewijzigd | Commons-foto niet in .cache |
| Peperstraat pe15/29/31 | – | ongewijzigd | geen vakken genoteerd |

Gebakken GLB's: gedempte-zuiderdiep-2, -6, -9, hardewikerstraat-2, -3, turfsingel-4, -5, noorderhaven-9.

## Open punten
- Het wit-anker is gevoelig voor de gekozen vak (smalle lijsten die de blauwe lucht weerkaatsen). Zorg voor ≥ 8 px brede, vlakke kozijndelen.
- GZ 28 pui: de gemeten pui (#ccae8f) is donkerder dan het anker; mogelijk luifelschaduw. Geschat laten.
- De geschatte panden hierboven kunnen met een nieuwe foto (wit kozijn in schaduw) alsnog gemeten worden.
