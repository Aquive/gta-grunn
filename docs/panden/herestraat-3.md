# Herestraat, plak 3 (93, 91, 89, 86, 84 en 82)

Script `scripts/bake/herestraat-3.mjs` → `public/models/herestraat-3.glb`: acht knopen, 10 306 driehoeken, 628 kB.
Dezelfde materialen als de andere panden, dus geen extra draw calls (niet apart gemeten met `?stats=1`). Werkwijze:
`docs/panden.md`. Het straatdek is in plak 1 vastgelegd (`docs/straatdek.md`) en hier niet aangeraakt.

| pleister | schrijnwerk | glas | baksteen | natuursteen | ijzer | dak | steenplaat |
|---|---|---|---|---|---|---|---|
| 4060 | 4476 | 210 | 1170 | 192 | 120 | 66 | 12 |

## BAG ↔ gevel (gecontroleerd)

De straatref-spec was voor 93 en 91 geschat ("niet op beeld gezien"); 82, 84 en 86 hadden beelden. Gecontroleerd met:

- de frontale Commons-foto's van 82 (2012) en 84 (2017). Op de foto van 82 staat rechts 84 (grijze plaatband) en
  links het hoekpand uit 1960 (0014100010927692). Op de foto van 84 staan links 82 (okerkleurige omlijstingen) en
  rechts 86 met de kledingwinkel uit OSM. In de verify sluiten de gevelgrenzen op de BAG aan (82: 4,46 m, 84: 5,65 m);
- de hoekfoto (Commons 2014) als overlay op de BAG-blokken van het spel (nulmeting `ronde0/vergelijk-3`). Het donker
  leigrijze eclectische hoekpand beslaat aan de Herestraat 0014100010941736 (Herestraat 89, 2,8 m, één as) en
  0014100010948919 (Herestraat 91, 6,0 m, drie assen). Het crème pand met boogvensters ernaast is 93; het witte pand met
  de glazen opbouw daarachter is 95 (plak 2);
- aan de Gedempte Zuiderdiep loopt dezelfde donkere gevel door: 941736 tot en met de blinde nis, daarna
  0014100010937348 (Gedempte Zuiderdiep 32, met de deur "32" op de foto's) tot het witte buurpand.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h93-voor` | 0014100010927663 | 93, 93a–c | Crème pleister, vier assen boogvensters met kuiven, twee vensterrijen, kroonlijst op consoles, teruggezette wit beklede opbouw met hoge ramen (3D BAG 16,6 m), donkere horecapui. **Geschat** (alleen schuin) |
| `h91-voor` | 0014100010948919 | 91, 91a–c | Donker leigrijs pleister met mauve banden en fries, crème kroonlijst, pilasters met kapitelen, drie assen, klein fronton boven het middelste venster van de eerste verdieping, donkere pui. Verdiepingshoogtes **gezien** (hoekfoto), assen geschat |
| `h89-voor` | 0014100010941736 | 89 | Idem, één as (Herestraatdeel van het hoekpand). **Niet in de plaklijst**: zelfde pand als 91 |
| `h89-hoek` | 0014100010941736 | 89 | Afgeschuinde hoek: groot venster, balkon op consoles op de tweede verdieping, wit torentje met groene deur en een blauw-rood bord als vlak (geen tekst). **Gezien** |
| `h89-zuiderdiep` | 0014100010941736 | 89 | Gevel aan de Gedempte Zuiderdiep: hoekvenster, blinde rondboognis, twee vensters. Indeling gezien, maten geschat |
| `h86-voor` | 0014100010916347 | 86, 86a–d | Donkerbruine baksteen, drie assen, twee vensterrijen met geel glas-in-lood in de bovenlichten, siermetselband, zwarte pui. **Geschat** (verhoudingen; rand van de foto van 84, Mapillary 2018) |
| `h84-voor` | 0014100010927693 | 84, 84a | Bruine baksteen, drie assen onder segmentbogen, witte kroonlijst met fries, schoorsteen op een pannendakje, grijze plaatband, witte luifel, glazen pui tussen grijze penanten. **Gezien** (frontaal) |
| `h82-voor` | 0014100010920574 | 82 | Donkerrode baksteen, twee assen met okerkleurige omlijstingen en kuiven, kroonlijst op consoles, crème dakkapel met oeil-de-boeuf, donkerrode puiband met wit bord. **Gezien** (frontaal) |

Er staan geen merknamen of logo's op de gevels. Het bord op het torentje is alleen een blauw vlak met een rode band.

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-3/` (gitignored), nooit in het spel.

**Wikimedia Commons**:

| Foto | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [20120220 Herestraat 82 Groningen NL.jpg](https://commons.wikimedia.org/wiki/File:20120220_Herestraat_82_Groningen_NL.jpg) | 82 frontaal, randen van 927692 en 84. Standpunt 1 | Wutsje, 2012-03-17 | CC BY-SA 3.0 |
| [Herestraat 84.jpg](https://commons.wikimedia.org/wiki/File:Herestraat_84.jpg) | 84 frontaal, randen van 82 en 86. Standpunt 2 | Hardscarf, 2017-03-11 | CC BY-SA 4.0 |
| [Groningen - Gedempte Zuiderdiep 32-34.jpg](https://commons.wikimedia.org/wiki/File:Groningen_-_Gedempte_Zuiderdiep_32-34.jpg) | Hoekpand 89/91 vanuit het noordoosten, 93 en 95 schuin. Standpunt 3 | Hardscarf, 2014-04-11 | CC BY-SA 3.0 nl |

**Mapillary** (CC BY-SA 4.0):
- [1245306699221462](https://www.mapillary.com/app/?pKey=1245306699221462&focus=photo): dashcam 2020-06-09, naar het noorden; 82, 84, 86 rechts, 91 links. Standpunt 4.
- [950154972409349](https://www.mapillary.com/app/?pKey=950154972409349&focus=photo) en [792510095028366](https://www.mapillary.com/app/?pKey=792510095028366&focus=photo): dezelfde rit, dichter bij de Zuiderdiep (alleen gekeken).
- Reeks 2018-09-04 (voetganger op de westelijke stoep, naar het zuiden): [908558469986710](https://www.mapillary.com/app/?pKey=908558469986710&focus=photo) en [1077130119444522](https://www.mapillary.com/app/?pKey=1077130119444522&focus=photo) (84, 86, 88 en 90 schuin), [264167925414166](https://www.mapillary.com/app/?pKey=264167925414166&focus=photo) en [469092830868248](https://www.mapillary.com/app/?pKey=469092830868248&focus=photo) (hoek en Zuiderdiepgevel van het hoekpand, deur "32").
- [521450132554274](https://www.mapillary.com/app/?pKey=521450132554274&focus=photo) en [2578613582439613](https://www.mapillary.com/app/?pKey=2578613582439613&focus=photo) (2020, vanaf de Zuiderdiep naar het oosten; 82 aan de rand).

## Maten: gezien vs geschat

- **Breedtes:** uit de BAG (93 7,96; 91 6,04; 89 2,82 + hoek 1,28 + Zuiderdiep 8,67; 86 6,12; 84 5,65; 82 4,46 m).
- **82 en 84:** geschaald op de BAG-breedte van de frontale foto's (82 ~65 px/m, 84 ~113 px/m): vensters, banden, pui,
  kroonlijst. De kroonlijst van 82 ligt op de foto op 11,0–11,5 m (de 3D BAG-goot van 11,8 m ligt erachter).
- **Hoekpand 89/91:** verdiepingshoogtes op de afgeschuinde hoek van de hoekfoto (bijna frontaal, ~65 px/m); assen
  en pilasters per gevel geteld, posities geschat. De BAG-hoek heeft uitstekende stukjes tot 0,6 m; de hoek- en
  Zuiderdiepknoop staan daarom 0,55 en 0,62 m voor de BAG-lijn (anders prikt de schil door), met wangen op de naden.
- **93 en 86:** alleen schuin gezien; verhoudingen en kleuren geschat.

## Standpunten

- 1 en 2: perspectiefgecorrigeerde frontale foto's, opzij aangevuld tot 4:3. Camera recht voor de gevel, op 11 m, op
  de hoogte van het fotomidden (6,5 en 5,5 m), pitch 0.
- 3: gecorrigeerde hoekfoto; de horizon ligt bijna onderaan. De foto is onder aangevuld (horizon in het midden,
  7880×5910) en de pose is met `scratchpad/herestraat-3/solve.mjs` opgelost uit de hoek en de kroonlijst (rms ~1 %).
- 4: dashcam, tot 4:3 aangevuld. Eerst opgelost uit de gevelgrenzen op de stoep (fov 71°, rms 31 px), daarna met de
  hand 1,1 m oostelijk en 1,8 m zuidelijk gezet met fov 78°. Lensvertekening is niet verwijderd.

```standpunten
1 foto:panden/herestraat-3/ref/c82-43.jpg campos=150.0,6.5,493.1 look=160.6,6.5,490.15 fov=75.7
2 foto:panden/herestraat-3/ref/c84-43.jpg campos=151.23,5.5,497.93 look=161.93,5.5,495.38 fov=59.6
3 foto:panden/herestraat-3/ref/c89-43.jpg campos=154.37,0.97,475.62 look=148.36,0.04,483.56 fov=91.9
4 foto:panden/herestraat-3/ref/m124530-43.jpg campos=161.0,1.1,507.5 look=158.4,2.0,497.9 fov=78
```

## Rondes

- **Ronde 0** (`ronde0/`): nulmeting met de generator. 941736 en 948919 zijn daar bruine baksteen en crème; de
  overlay legde de indeling van het hoekpand vast.
- **Ronde 1** (`ronde1/`): eerste versie. Een baksteenstrook van de BAG-schil prikte op de hoek door; de dakkapel van
  82 verdween achter de schil (stond vóór z = −0,5 en tilde zo het schilprofiel op); 82 te licht, 84 te rozig.
- **Ronde 2** (`ronde2/`): dakkapel achter z = −0,5, kroonlijst 82 omlaag, kleuren 82/84, grotere schoorsteen;
  dashcampose bijgesteld.
- **Ronde 3** (`ronde3/`): hoek- en Zuiderdiepknoop voorbij de uitstekende BAG-stukjes gezet (strook weg); de
  Zuiderdiepgevel stond gespiegeld (de hoek ligt links gezien vanaf die straat); kap achter de afgeschuinde
  kroonlijst dicht.
- **Ronde 4** (`ronde4/`): alleen standpunt 4 opnieuw gezet.

Wat nog verschilt:
- Het pannendakje van 84 valt in het spel achter de kroonlijst weg; alleen de schoorsteen is te zien.
- De etalages renderen licht (etalage-shader); op de foto's zijn de puien donker.
- De donkere gevel loopt aan de Gedempte Zuiderdiep door over 0014100010937348 (generator, rode baksteen in het spel).
- 88 (0014100010906557, rijksmonument, plak 1e Drift) is nog generator (fel oranje baksteen).
- Het torentje en de dakopbouwen zijn geschat.

## Spawn-URL's

- 82 frontaal: `?campos=150.0,6.5,493.1&look=160.6,6.5,490.15&fov=75.7&kerstmarkt=0`
- 84 frontaal: `?campos=151.23,5.5,497.93&look=161.93,5.5,495.38&fov=59.6&kerstmarkt=0`
- Hoekpand 89/91 en 93: `?campos=154.37,1.6,475.62&look=148.36,2.5,483.56&fov=80&kerstmarkt=0`
- Dashcam naar het noorden: `?campos=161.0,1.1,507.5&look=158.4,2.0,497.9&fov=78&kerstmarkt=0`
- Lopen: `?x=155&z=500&kerstmarkt=0` (midden op de rijbaan)
