# Herestraat, plak 2 (99, 97, 95, 90, 92 en 94)

Script `scripts/bake/herestraat-2.mjs` → `public/models/herestraat-2.glb`: zeven knopen, 8 021 driehoeken, 563 kB.
Dezelfde materialen als de andere panden, dus geen extra draw calls (niet apart gemeten met `?stats=1`). Werkwijze:
`docs/panden.md`. Het straatdek is in plak 1 vastgelegd (`docs/straatdek.md`) en hier niet aangeraakt.

| baksteen | schrijnwerk | glas | natuursteen | dak | pleister | neon |
|---|---|---|---|---|---|---|
| 438 | 4272 | 108 | 1622 | 48 | 464 | 1069 |

## BAG ↔ gevel (gecontroleerd)

De straatref-spec had voor deze panden alleen geschatte BAG/OSM-rijen ("niet op beeld gezien"). Gecontroleerd met:

- het huisnummer "99¹" op het groene deurpaneel rechts van de zwarte pui van 99 (Commons 2018). Links daarvan staat
  101 (witte art-nouveaugevel, plak 1): de bakstenen gevel met de zwarte stenen pui is dus 99. Het deurpaneel zit in het
  BAG-gat van 0,8 m tussen 99 en 97 (knoop `h99-strook`);
- de schoenwinkel (OSM: 95) onder de lichte natuurstenen gevel en het uitzendbureau (OSM: 90) op de dashcambeelden van
  2020-06-09;
- de volgorde op de beelden. Westwand: 99, strook, donkere baksteen (97), lichte steen (95) en daarna het crèmekleurige
  pand met boogvensters (93, generator). Oostwand: 90 (baksteen met ronde erker), rastergevel (92) en witte gevel met
  uitkragende bak (94), daarna 96 uit plak 1;
- posetests: met deze indeling sluiten de gevelgrenzen op twee dashcambeelden aan op rms 22 px (fov vrij).

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h99-voor` | 0014100010937310 | 99, 99a–c | 1930. Roodbruine baksteen, zwarte stenen pui met dikke penanten en luifelrand, glazen winkelpui met wit kozijn en matglas in de bovenlichten, bakstenen erker met witte vensterband over het zuidelijke deel, twee vensterrijen erboven. Pui **gezien** (Commons, schuin), bovenbouw **geschat** |
| `h99-strook` | (gat, bij 0014100010937310) | opgang 99-1 | Grijsroze stenen penant, groen stalen deurpaneel, baksteen erboven. Gezien, maten geschat |
| `h97-voor` | 0014100010923260 | 97, 97a | Donkerbruine baksteen, drie assen met witte kruiskozijnen in grijze omlijstingen, drie vensterrijen, kroonlijst, wit houten dakkapelletje. Zwarte stalen pui (2018 leeg, 2020 te huur). **Geschat** (verhoudingen) |
| `h95-voor` | 0014100010944487 | 95, 95-1, 95a, 95b | 1932. Lichte grijsbeige natuursteen, vier assen met diepliggende vensters, vier vensterrijen, teruggezette dakopbouw. Zwarte pui met gele kozijnen en het neutrale opschrift "SCHOENEN". **Geschat** (verhoudingen) |
| `h90-voor` | 0014100010941723 | 90, 90a | 1888. Roodbruine baksteen met witte omlijstingen, ronde erker aan de zuidkant, witte kroonlijst. Donkerblauwe pui met grijze penanten en het neutrale opschrift "WERK". **Geschat** |
| `h92-voor` | 0014100010937311 | 92, 92a–e | Vliesgevel met een donkergrijs raster over drie bouwlagen, terugliggende pui met een donker zonnescherm. **Geschat** |
| `h94-voor` | 0014100010958760 | 94, 94a, 94b | Wit pleister, uitkragende witte bak boven de pui (neutraal "BEAUTY" in donkerpaars), brede witte erker erboven, terugliggende donkere pui met een witte kolom. **Geschat** |

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): megaSun (uithangbord op 99, Commons 2018), 2theMax (geel, 95), Actief Werkt! (OSM) en Touches Beauty (dashcam 2020).

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-2/` (gitignored), nooit in het spel.

**Mapillary** (CC BY-SA 4.0):
- [1170035736769628](https://www.mapillary.com/app/?pKey=1170035736769628&focus=photo): dashcam 2020-06-09, naar het noorden; beide wanden. Standpunt 1.
- [765497077494446](https://www.mapillary.com/app/?pKey=765497077494446&focus=photo): idem; 95 links, 90 rechts. Standpunt 2.
- [149812747124125](https://www.mapillary.com/app/?pKey=149812747124125&focus=photo), [1245306699221462](https://www.mapillary.com/app/?pKey=1245306699221462&focus=photo) en [950154972409349](https://www.mapillary.com/app/?pKey=950154972409349&focus=photo): dashcam, noordelijke buren (alleen gebruikt voor de volgorde).
- Reeks 2018-09-04 (voetganger op de westelijke stoep, naar het zuiden): 858112391406221 (pui en bovenbouw 97), 297145778614828, 854037058514086, 232391068660899 (erker en pui van 99, de stenen penant van de strook), 465447238055213, 1915488415257023, 313294813525141 en 487648162474926 (oostwand schuin).

**Wikimedia Commons**:

| Foto | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [MegaSun, Groningen (2018).jpg](https://commons.wikimedia.org/wiki/File:MegaSun,_Groningen_(2018).jpg) | Pui van 99 met deurpaneel "99¹", links 101 en 103. Standpunt 3 (midden bijgesneden tot 4:3) | Donald Trung, 2018-01-26 | CC BY-SA 4.0 |
| [Overzicht Herestraat - Groningen - 20092235 - RCE.jpg](https://commons.wikimedia.org/wiki/File:Overzicht_Herestraat_-_Groningen_-_20092235_-_RCE.jpg) | Overzicht vanaf de Gedempte Zuiderdiep (1980), alleen gekeken | A. J. van der Wal, 1980 | CC BY-SA 4.0 |

## Maten: gezien vs geschat

- **Breedtes:** uit de BAG (99 7,81; strook 0,81; 97 7,61; 95 8,24; 90 7,68; 92 5,77; 94 5,77 m).
- **Hoogtes:** uit de 3D BAG (gevelrand 99 13,1; 97 15,0; 95 15,3–18,0; 90 10,7–12,4; 92 8,4–10,6; 94 9,0 m). Het
  aantal bouwlagen en assen komt van de dashcambeelden.
- **99:** de pui is gezien. Penanten, luifelrand en bovenlichtband zijn op standpunt 3 in de overlay gecontroleerd. De
  bovenbouw is geschat.
- **Overige gevels:** alleen schuin gezien. Verhoudingen, raamhoogtes en kleuren zijn geschat uit de beelden van 2020
  en 2018.

## Standpunten

- 1 en 2: dashcam (1920×1080, met grijze banden tot 4:3). De pose is opgelost met
  `scratchpad/herestraat-2/solve.mjs` (`sx −1`, fov vrij) uit de gevelgrenzen op de stoep. Het resultaat is rms 22 px bij
  een verticale fov van 45–51°; na het aanvullen tot 4:3 is dat 58–65°. De camera staat op 1,0 m.
  - De SfM-fov van 64,4° uit plak 1 gaf hier rms 51–59 px en zette 97/95 zichtbaar verkeerd.
  - Standpunt 2 is daarna met de hand 1 m oostelijk gezet.
- 3: Commons, midden bijgesneden tot 4:3. Eerst opgelost (fov 91°, camera te dichtbij) en daarna met de hand
  bijgesteld.

```standpunten
1 foto:panden/herestraat-2/ref/m117003-43.jpg campos=162.63,1.0,538.44 look=161.51,2.15,528.57 fov=58.2
2 foto:panden/herestraat-2/ref/m765497-43.jpg campos=161.0,1.0,526.0 look=159.9,2.31,516.2 fov=64.8
3 foto:panden/herestraat-2/ref/c99-43.jpg campos=158.0,2.0,525.8 look=150.5,3.6,532.6 fov=68
```

## Rondes

- **Ronde 1** (`ronde1/`, 1–4):
  - Van de twee poses voor de eerste dashcam paste die met fov 58 het best; de pose met fov 80 is vervallen.
  - Standpunt 4 (Commons) stond te dichtbij.
  - Het opschrift van 94 was te groot.
  - De bakstenen erker van 99 liep over de hele breedte.
- **Ronde 2** (`ronde2/`, 1–3):
  - 97 donkerder gemaakt, fijner raster op 92, kleiner opschrift op 94.
  - De standpunten van de Commons-foto en de tweede dashcam bijgesteld.
  - Daarna bleek de erker van 99 alleen het zuidelijke deel te beslaan. De ronde erker van 90 lag te hoog.
- **Ronde 3** (`ronde3/`, 1–3): erker 99 over 3,2 m met een plat venster ernaast; eerste verdieping en erker van 90
  0,4 m lager.

Wat nog verschilt:
- De pui van 97 oogt in het spel grijs, want de etalage-shader maakt het glas licht. Op de foto is hij zwart.
- De bovenbouw van 99 en de kap van 97 zijn geschat.
- De generatorburen 93 (crème met boogvensters, op de foto) en 906557/916347 (in het spel fel oranje baksteen) wijken af.
- In het spel staat een stilstaande bus in beeld bij de Zuiderdiep.

## Spawn-URL's

- Beide wanden (dashcam): `?campos=162.63,1.0,538.44&look=161.51,2.15,528.57&fov=58.2&kerstmarkt=0`
- 95 en 90: `?campos=161.0,1.0,526.0&look=159.9,2.31,516.2&fov=64.8&kerstmarkt=0`
- Pui 99: `?campos=158.0,2.0,525.8&look=150.5,3.6,532.6&fov=68&kerstmarkt=0`
- Lopen: `?x=160&z=522&kerstmarkt=0` (midden op de rijbaan, niet gecontroleerd op gebouwinval)

**Echte namen ronde 2 (2026-12-19):** naamcontrole (foto vs OSM), gezien/geschat per naam: tabel *Echte namen, ronde 2* in `docs/panden.md`.
