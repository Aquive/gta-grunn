# Oude Kijk in 't Jatstraat, plak 1 (64, 62, 56, 54, 59, 57)

Script `scripts/bake/oude-kijk-in-t-jatstraat-1.mjs` → `public/models/oude-kijk-in-t-jatstraat-1.glb` (zes knopen,
6654 driehoeken, 431 kB, +0 draw calls). Werkwijze: `docs/panden.md`.

## BAG ↔ gevel (gecontroleerd)

| Knoop | BAG | Adres | Gevel (gezien) |
|---|---|---|---|
| `ok64-voor` | 0014100010944630 | 64, 64a (ook Noorderhaven 4b/c) | donkere baksteen, witte winkelpui met luifel, erker, brede dakkapel. Het BAG-gat 64\|62 (0,36 m) zit in deze knoop |
| `ok62-voor` | 0014100010942192 | 62 | smal, donkere baksteen, **blauwe pui** met rode kozijnen, één groot kruisvenster |
| `ok56-voor` | 0014100010907030 | 56, 56a | eclectisch: rode baksteen met zandstenen speklagen en blokpilasters, aedicula met vaas, fries met consoles; zwarte pui |
| `ok54-voor` | 0014100010914009 | 54 (ook Hoekstraat 2a) | roodbruine baksteen, 4 assen × 2 verdiepingen, grijs gepleisterde winkelpui (tweedehandswinkel) |
| `ok59-voor` | 0014100010920522 | 59, 59a | donkere baksteen, 3 assen × 2 verdiepingen, donkergroene houten pui |
| `ok57-voor` | 0014100010923198 | 57, 57a | wit gepleisterde bovenbouw (3 assen, muurankers) op een **granieten pui met rondbogen** |

- De granieten pui en de zwarte band van 57 lopen door over het lage buurpand **0014100010913482** (plak 2, geen adres in
  de index; bovenbouw met lintramen). Op 57 staan de deur en de eerste twee bogen; de volgende drie bogen horen bij 913482.
- Tussen 62 en 56 liggen 60 (0014100010913988, baksteenhoek 1935 met erkers) en 58 (0014100010907029, blauwgrijs
  gepleisterd); die zitten niet in deze plak en zijn generatorgevels gebleven.
- De dashcamfoto 1222321338186411 (2021-04-20 14:35:30) ligt volgens de SfM-pose bij 62, maar toont een smalle steeg:
  pose onbruikbaar, niet gebruikt.

## Bronnen

Alleen kijkmateriaal in `.cache/` (nooit in git of in het spel).

- Mapillary (CC BY-SA 4.0), reeks 2020-05-24, kijkend naar het noorden of over de Visserstraat naar het oosten:
  - [534466427937897](https://www.mapillary.com/app/?pKey=534466427937897&focus=photo): 59 en 57 frontaal (vanaf de Visserstraat, kijkt O).
  - [557648478730902](https://www.mapillary.com/app/?pKey=557648478730902&focus=photo) (2020-05-29): bogen van 57/913482.
  - [328649718633957](https://www.mapillary.com/app/?pKey=328649718633957&focus=photo): 54 en 56 (kijkt NNW).
  - [143699287743424](https://www.mapillary.com/app/?pKey=143699287743424&focus=photo): 56 dichterbij.
  - [164388735621712](https://www.mapillary.com/app/?pKey=164388735621712&focus=photo): 54 met daklijst.
  - [2908180442759742](https://www.mapillary.com/app/?pKey=2908180442759742&focus=photo) en [518590432472670](https://www.mapillary.com/app/?pKey=518590432472670&focus=photo): 62 en 64 (schuin, kijkt NNW).
- Wikimedia Commons (gecontroleerd, niet gebruikt voor maten): categorie *Oude Kijk in 't Jatstraat*. De RCE-overzichten
  20092318, 20092244 en 20092245 (1980, CC BY-SA 4.0) tonen de kruising met de Hoekstraat, maar niet de gevels van deze
  plak frontaal. 'Koekoek57d481.JPG' (Vis met 1 oog, 2007, CC BY-SA 3.0) toont een kelderkoekoek vóór 57 die op de
  beelden van 2020 niet meer te zien is (niet nagebouwd).
- 3D BAG-hoogtes uit `buildings.bin` (goot aan de voorgevel / nok): 64 7,8/11,8 · 62 7,4 · 56 8,4/9,7 · 54 10,5/12,0 ·
  59 9,8–10,0/12,2 · 57 11,0/13,2 · 913482 7,0.

## Maten: gezien vs geschat

- **59, 57 (gezien):** frontale foto 534466427937897 rechtstreeks geschaald op de BAG-breedte (59: 62,6 px/m, 57:
  58,7 px/m op 1024 px).
  - 59: pui 0–4,45, groene fries 3,1–4,45, vensters 4,5–6,5 en 7,2–9,2 m (assen s 0,93/2,57/4,20 vanaf de noordhoek).
  - 57: zwarte band 3,9–4,05, vensters 5,1–7,6 m (assen s 0,94/3,03/5,28), deur s 0,73–1,62 (bovenlicht tot 3,07 m),
    bogen s 2,47–4,09 en 4,43–6,05 (top 3,1 m).
  - **Geschat:** de tweede verdieping van beide (buiten beeld; 57: vensters 8,9–10,4 m, goot 11,0 m) en de daklijsten.
- **54 (gezien, schuin):** pose van 328649718633957 bijgesteld op hoek-correspondenties (`fit.mjs`: dx −4,5, dz −1,8,
  h 1,15; restfout 18 px). Teruggeprojecteerd: vensters 3,9–6,1 en 6,7–8,7 m, ~1,2 m breed met smalle penanten (~0,2 m),
  etalage tot 3,0 m, grijze band tot 3,9 m. **Geschat:** de zijmarges van de vensterreeks (±0,3 m) en de daklijst
  (verweerd opschrift, onleesbaar, niet overgenomen).
- **56 (gezien, schuin):** zelfde pose; pui 0–3,7, vensters 4,0–6,3, fries tot 7,0, kroonlijst 7,7–8,3 m. **Geschat:** de
  vensters symmetrisch op de BAG-breedte (de terugprojectie gaf ze ±0,3 m meer naar links) en het detail van de aedicula.
- **62, 64 (alleen schuin gezien, grotendeels geschat):** de indeling is gezien (blauwe pui met rode kozijnen en één
  kruisvenster; pui met luifel, smal raam plus erker, brede dakkapel). Alle maten zijn geschat binnen de 3D BAG-hoogtes.
  De pose van 2908180442759742 liet zich niet eenduidig oplossen (te weinig zichtbare hoeken); standpunt 1 is met de hand
  gezet.
- **Opschrift:** 59 heeft een verlicht naamvak boven de deur (winkelnaam); op de foto 534466427937897 (2020) staat **Rå** (wit op donker naamvak); sinds ronde 2 staat er **COSMAN** (OSM 2026: Cosman Kitchen), letter geschat.

## Standpunten

```standpunten
1 mapillary:2908180442759742 h=1.6 dx=-3 dz=1.5 yaw=-7
2 mapillary:328649718633957 h=1.15 dx=-4.5 dz=-1.8
3 mapillary:534466427937897 h=1.6 dx=3.0 dz=-1 yaw=6.5
```

Vergelijken: `.superpowers/browserlock.sh node scripts/verify-pand.mjs oude-kijk-in-t-jatstraat-1 --extra "&date=2026-05-24&kerstmarkt=0"`.
Let op: het teken van `yaw` in verify-pand is hier tegengesteld aan dat van `fit.mjs` (scratchpad).

## Rondes

- **Ronde 0** (`ronde0/`): nulmeting met de ruwe SfM-poses; de camera's stonden 4–7 m naast de echte plek (in gevels).
- **Ronde 1** (`ronde1/`): eerste bak; standpunten 2 en 3 bijgesteld met `fit.mjs`. 57/59 kloppen in indeling, 54/56 in
  hoogtes; standpunt 1 nog verdraaid.
- **Ronde 2** (`ronde2/`): standpunten 1 en 3 bijgedraaid; straatdek (rood-roze stoep) toegevoegd.
- **Ronde 3** (`ronde3/`): kleuren van 54 (baksteen) en 56 (puipanelen); deur 57 daarna nog donkerder gebakken. Het
  restverschil zit vooral in de pose van standpunt 1, in fietsen en in straatmeubilair.

## Spawn-URL's

- 54/56: `?x=-341&z=-78&date=2026-05-24&kerstmarkt=0`
- 62/64: `?x=-351&z=-100&date=2026-05-24&kerstmarkt=0`
- 57/59 (vanaf de Visserstraat): `?campos=-343.32,1.6,-58.19&look=-333.62,1.73,-60.62&fov=52&date=2026-05-24&kerstmarkt=0`

**Echte namen ronde 2 (2026-12-19):** naamcontrole (foto vs OSM), gezien/geschat per naam: tabel *Echte namen, ronde 2* in `docs/panden.md`.
