# Oude Kijk in 't Jatstraat, plak 2 (913482, 53, 37, 35, 33, 32)

Script `scripts/bake/oude-kijk-in-t-jatstraat-2.mjs` → `public/models/oude-kijk-in-t-jatstraat-2.glb` (zeven knopen,
12 020 driehoeken, 817 kB, +0 draw calls). Werkwijze: `docs/panden.md`.

## BAG ↔ gevel (gecontroleerd)

| Knoop | BAG | Adres | Gevel (gezien) |
|---|---|---|---|
| `ok482-voor` | 0014100010913482 | geen adres (tussen 57 en 53) | granieten boogpui van 57 loopt door: drie bogen (etalage, glazen deur, etalage), zwarte band 3,9–4,05 m; crème pleister bovenbouw met lintraam, 6,9 m hoog |
| `ok53-voor` | 0014100010934634 | 53, 53a | rode baksteen, 2 × 3 brede witte vensters; donkergroene pui met glas-in-loodstrook en okergele houten deuren |
| `ok37-voor` | 0014100010955900 | 37 | lange witte pleistergevel (14,5 m), 8 traveeën: 7 rondboogvensters en een deur met kuif op de begane grond, 8 vensters op de verdieping; bordeauxrode plint en kozijnen; opschriften |
| `ok37-strook` | (gat 39\|37) | — | BAG-gat van 2,5 m tussen 39 en 37; alleen de rand gezien (donkere winkelpui) |
| `ok35-voor` | 0014100010944408 | 35, 35a, 35b (Broerstraat 5) | witte winkelpui met gestreept zonnescherm, baksteen verdieping, witte gootlijst met dakkapel |
| `ok33-voor` | 0014100010927598 | 33, 33a–c | baksteen met crème pleisterwerk, 3 assen × 3 verdiepingen; crème pui met consoles, groene deur (nr. 33), drie rolluiken met blauwe zonneschermen |
| `ok32-voor` | 0014100010956499 | 32 (westwand) | zwarte natuurstenen pui met glas-in-loodstrook; baksteen bovenbouw met crème kozijnen en schelpvormige boogvelden |

- De straatref-skeleton heeft voor deze plak geen spec-rijen (alleen BAG-maten); de indeling hierboven komt uit de beelden.
- **913482** sluit aan op de boogpui van 57 (plak 1): dezelfde band, granietkleur en vitrinelijsten. De pui is niet
  verdubbeld: 57 houdt de deur en twee bogen, 913482 de volgende drie. Teruggeprojecteerd is de boogsteek op 913482
  ~1,7 m (op 57 1,96 m).
- **53:** de gevel tot de regenpijp mat 3,9 m (pose 557648) en 4,6 m (pose 161502), tegen 5,2 m in de BAG. De indeling
  is over de volle BAG-breedte verdeeld (geschat); 51a (generator) begint op de BAG-grens.
- **32** ligt in de rooilijn met 30 (de BAG-sprong van 2,3 m is de bouwmuur, geen terugliggende gevel).
- **Gat 39|37:** de footprints van 39 en 37 laten een strook van ~2,3 m open; die is gevuld met `ok37-strook` (geschat).

## Bronnen

Alleen kijkmateriaal in `.cache/` (nooit in git of in het spel). Mapillary, CC BY-SA 4.0:

- [557648478730902](https://www.mapillary.com/app/?pKey=557648478730902&focus=photo) (2020-05-29, vanaf de Visserstraat): 913482 en de pui/eerste verdieping van 53.
- [990141121527767](https://www.mapillary.com/app/?pKey=990141121527767&focus=photo) en [379315530080600](https://www.mapillary.com/app/?pKey=379315530080600&focus=photo) (2020-05-24): frontaal op 57/913482 (boogposities, lintraam).
- [161502642595005](https://www.mapillary.com/app/?pKey=161502642595005&focus=photo) en [469476224327972](https://www.mapillary.com/app/?pKey=469476224327972&focus=photo): 53.
- [491104022310226](https://www.mapillary.com/app/?pKey=491104022310226&focus=photo), [751604052184198](https://www.mapillary.com/app/?pKey=751604052184198&focus=photo), [778915116324629](https://www.mapillary.com/app/?pKey=778915116324629&focus=photo), [1140206459832679](https://www.mapillary.com/app/?pKey=1140206459832679&focus=photo): 37 en 35.
- [320658902762667](https://www.mapillary.com/app/?pKey=320658902762667&focus=photo), [483094489587094](https://www.mapillary.com/app/?pKey=483094489587094&focus=photo), [877035592876644](https://www.mapillary.com/app/?pKey=877035592876644&focus=photo): 33.
- [466337077786865](https://www.mapillary.com/app/?pKey=466337077786865&focus=photo): 32.
- Wikimedia Commons (categorie Oude Kijk in 't Jatstraat) gecontroleerd: geen bruikbare foto voor deze plak.
- 3D BAG-hoogtes aan de voorgevel (`buildings.bin`): 913482 6,9–7,0 · 53 9,0–10,0 · 37 8,2 (dak 10,6) · 35 8,0 · 33 13,5 · 32 7,3 (randen) / 10,2 (midden).

## Maten: gezien vs geschat

- **913482 (gezien):** pose 557648 opgelost uit 7 hoekpunten van 57/913482 (`solve.mjs` met een guard tegen punten
  achter de camera, vaste fov 52,5° uit de Mapillary-meta, restfout 9,5 px). Bogen s 0,31–1,88 / 2,01–3,47 / 3,71–5,21,
  top 3,13; lintraam s 0,2–4,7, borstwering 4,65, glas tot 6,2, kop 6,4. **Geschat:** de dekrand en de ruitverdeling van
  het lintraam (drie groepen, smal + breed).
- **53 (deels gezien):** hoogtes teruggeprojecteerd (fries 3,4–4,05, glas-in-lood 2,8–3,4, deuren tot 2,45, vensters
  4,3–6,35). **Geschat:** de breedteverdeling (zie boven), de tweede verdieping (6,95–8,55) en de daklijst (9,2).
- **37 (indeling gezien, maten geschat):** acht traveeën met de deur op de zesde (geteld op 491104, 751604 en 1140206);
  steek 1,76 m (vluchtlijnschatting, ± 0,3 m); hoogtes uit 751604 bij de deur (plint 0,75, vensters 0,8–3,0, deur 3,3,
  kuif 3,75, verdieping 4,1–6,75, kroonlijst 7,3–8,2). Opschriften ONGERING en LIJSTENMAKERIJ (bordeauxrood, zoals op 751604); de winkelnaam
  staat links, het vak bij de deur noemt het ambacht.
- **35, 33, 32 (indeling gezien, maten geschat** binnen de 3D BAG-hoogtes; alleen schuine beelden). 33: de rolluiken zijn
  op alle beelden dicht en zo nagebouwd. 32: opschrift BLACK & BLOOM (gezien op 466337077786865).

## Standpunten

```standpunten
1 foto:mapillary/img/557648478730902.jpg campos=-337.09,2.20,-56.00 look=-327.17,1.63,-57.15 up=0.052,0.997,-0.051 fov=52.5
2 mapillary:491104022310226 dx=-6.5 dz=2
3 mapillary:320658902762667 dx=0.5 dz=-1.5
4 mapillary:466337077786865 dx=-4.8
```

Vergelijken: `.superpowers/browserlock.sh node scripts/verify-pand.mjs oude-kijk-in-t-jatstraat-2 --extra "&date=2026-05-24&kerstmarkt=0"`.
Standpunt 1 is opgelost (campos/look/up). Standpunten 2–4 zijn SfM-poses die in de gevels lagen; die zijn met de hand verschoven.

## Rondes

- **Ronde 1** (`ronde1/`): eerste bak. Standpunt 1 klopt (bogen en lintraam van 913482 vallen samen). Standpunten 2 en 4
  lagen in 37/33, standpunt 3 lag te ver naar het zuiden.
- **Ronde 2** (`ronde2/`): standpunten 2–4 verschoven; deuren van 53 donkerder.
- **Ronde 3** (`ronde3/`): standpunten 3 en 4 bijgesteld, deuren van 53 nog bruiner. Het restverschil zit in de
  generatorburen (30/28 aan de westwand, 31, 51a), het straatdek, fietsen en de etalage-shader in de bogen.

## Spawn-URL's

- 913482/53 (vaste camera): `?campos=-337.09,2.2,-56.00&look=-327.17,1.63,-57.15&fov=52.5&date=2026-05-24&kerstmarkt=0`
- 37/35: `?x=-305&z=10&date=2026-05-24&kerstmarkt=0`
- 33: `?x=-305&z=5&date=2026-05-24&kerstmarkt=0`
- 32: `?x=-306&z=2&date=2026-05-24&kerstmarkt=0`
