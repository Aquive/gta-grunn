# De Drie Gezusters (Grote Markt 36–39)

Gebakken model volgens `docs/panden.md`. Het script is `scripts/bake/drie-gezusters.mjs` en schrijft `public/models/drie-gezusters.glb`. De delen (knopen):

| Knoop | BAG | Gevel | Bron maten |
|---|---|---|---|
| `gm39-voor` | 0014100010923283 | GM39, 9,53 m, kroonlijst ~15,2 m, fronton tot 16,4 m | BAG-breedte; hoogtes uit Commons 24300520 (geschaald op de breedte) en buildings.bin (muur 14,1 m) |
| `gm39-zij` | 0014100010923283 | Gelkingestraat, eerste 6,76 m van 14,1 m | BAG, Mapillary 469931414088442 |
| `gm38-voor` | 0014100010913535 | Hoppe, 4,81 m, halsgevel tot ~13,1 m | BAG, Mapillary 133734702124660, Commons 24300520 |
| `gm37-voor` | 0014100010906600 | Groote Griet, 6,56 m, kroonlijst ~12,7 m | BAG, buildings.bin |
| `gm36-klok` | 0014100010913536 (west) | klokgevel 1730, 7,5 m, top 17,3 m | 3D BAG/buildings.bin, Mapillary 133734702124660 |
| `gm36-doelen` | 0014100010913536 (oost) | Hotel de Doelen, 10,75 m, kroonlijst ~15,4 m | BAG; indeling geschat uit Commons 11624605 |

## Bronnen

Alleen als vorm- en kleurreferentie. Ze staan lokaal in `.cache/panden/drie-gezusters/ref/` en komen niet in git of in het spel.

| Bron | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|
| [Commons 24300520](https://commons.wikimedia.org/?curid=24300520), CC BY 2.0 | 2008 | frontaal vanaf de markt (noord) | assen, raamhoogtes, kroonlijst/fronton GM39, Hoppe-top, letters (standpunt 4) |
| Commons 23507100 (CC BY-SA 4.0), 11523894 (CC BY-SA 2.0), 21233574 | 2007–2012 | schuin | kleuren, pui's |
| Commons 11612750 / 11612793 / 11624605 (CC BY-SA 3.0 nl) | 2010 | close-ups GM36/GM38 | Hoppe-pui, klokgevel, Hotel de Doelen |
| Commons 47721650 (CC BY-SA 4.0) | nacht | frontaal | neonkleuren |
| Commons 1807029 (PD) | luchtfoto | boven | dakvorm, schoorstenen GM39 |
| Mapillary 133734702124660, 469931414088442, 161097709211577 (CC BY-SA 4.0) | 2019–2021 | markt (noord), Gelkingestraat | standpunten 1–3, camerapose uit OpenSfM |
| RCE-monumentregister 18469–18471 | — | — | bouwjaren, klokgevel 1730, halsgevel Hoppe, verhoogde Groote Griet |

**Geschat** (niet gemeten):
- dieptes van lijsten en dorpels;
- de vorm van de klauwstukken en voluten;
- de indeling van Hotel de Doelen achter de parasols;
- de neonmaten: breedte uit de foto, dikte 7 cm;
- de vorm van de schoorstenen.

## Standpunten

```standpunten
1 mapillary:133734702124660
2 mapillary:469931414088442
3 mapillary:161097709211577
4 foto:panden/drie-gezusters/ref/commons-24300520.jpg campos=110,1.6,104 look=110,7,123 fov=55
```

## Neutraal gemaakt

In het spel neutraal gemaakt (geen echte merknamen of logo's; de bronnen hierboven beschrijven wat er in het echt staat): Heineken → BIER (rode ster → ronde schijf); CAFÉ 'T VAATJE → KELDERCAFÉ; Hoppe → CAFÉ; GROOTE GRIET → BRASSERIE; STEAKHOUSE BRONCO → STEAKHOUSE; HOTEL DE DOELEN → HOTEL · RESTAURANT. Blijft: "Drie Gezusters" en 1730 (historische gebouwnaam/jaartal).
