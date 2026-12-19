# Herestraat, plak 4 (65, 67 met strook, 77, 70 en 72)

Script `scripts/bake/herestraat-4.mjs` → `public/models/herestraat-4.glb`: zes knopen, 6 977 driehoeken, 426 kB.
Er zijn geen nieuwe materialen, dus er komen geen draw calls bij (niet apart gemeten met `?stats=1`). De werkwijze staat
in `docs/panden.md`. Het straatdek is in plak 1 vastgelegd (`docs/straatdek.md`); hier is het niet aangeraakt.

| pleister | schrijnwerk | glas | dak | baksteen | natuursteen | steenplaat | ijzer |
|---|---|---|---|---|---|---|---|
| 2374 | 3840 | 181 | 94 | 124 | 120 | 88 | 156 |

## BAG ↔ gevel (gecontroleerd)

De straatref-spec had voor alle zes panden geschatte rijen ("niet op beeld gezien"). Dit voetgangersdeel heeft maar één
Mapillary-reeks (2018-09-04, voetganger met groothoek) en weinig Commons-foto's. De indeling is op vier manieren
gecontroleerd.

- **Commons "Herestraat 67" (2016).** Op deze foto staan links de lage leien uitbouw en daarnaast 69 (rode baksteen,
  granieten penant, RCE-omschrijving), rechts de lichte baksteengevel van 65. Op de BAG-breedte van 903931 (8,75 m)
  gerectificeerd. De leien uitbouw (~1,8 m) valt precies in het BAG-gat tussen 903931 en 958781 (69).
- **OSM-winkels.**
  - Het punt van de winkel in 65 ligt in 941747. Diezelfde winkel staat op de Commons-foto van 2018 met een witte
    stenen pui en een blauwe luifelkast.
  - De winkel in 67 ligt in 903931.
  - De winkel in 72 ligt in 934680.
- **Huisnummer "70"** naast de pui op de Commons-foto van 2023: 906610 is het smalle bakstenen pand met de witte
  benedengevel.
- **Posetest op Mapillary 130815232423617** (vanaf de Kleine Pelsterstraat over de straat; de pose is opgelost met
  rms 12–25 px).
  - In de nulmeting en in ronde 2 vallen het bakstenen pand en de drie gevels wit, geel en wit precies op 906610 en
    934680 (15,1 m).
  - Het crème hoekpand met het rode schilddak is 903927 (Herestraat 68).
- **Mapillary 472785953837731** (naar het zuiden): de donkerblauwe puiband valt op 937336 (77). Links daarvan staan de
  witte stenen deurstrook en het bakstenen blok van 79/81. Op Commons 2023 beslaat de winkel op de hoek beide panden.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h65-voor` | 0014100010941747 | 65 | Licht grijsbeige baksteen, twee assen met donkere kozijnen, donkere afdeklijst, witte stenen pui met donkerblauwe luifelkast. Pui **gezien** (2018); bovengevel alleen aan de rand van de foto van 67, assen **geschat**. Op die foto steekt de gevel hoger uit dan de 3D BAG (10,4 m): afdeklijst op 11,3 m |
| `h67-voor` | 0014100010903931 | 67; Pelsterstraat 42 | Taupe gepleisterde lijstgevel, drie assen: hoge vensters op de eerste verdieping en lage zoldervensters. Crème kroonlijst met oren, pannendak met dakkapel, glazen winkelpui met brons kozijn. **Gezien** (gerectificeerd; de verticale schaal is geschat op de kroonlijst = 12 m) |
| `h67-strook` | (BAG-gat, aan 903931) | – | Lage uitbouw van dezelfde winkel: glazen pui, witte band, donkere leien tot ~9 m, lessenaarsdak. Indeling **gezien**, maten geschat |
| `h77-voor` | 0014100010937336 | 77, 77a–i | Gebouw uit 1968: donkerblauwe puiband boven een glazen pui met witte penanten, witte paneelbanden met drie raamstroken. Pui **gezien** (2018), bovenbouw **geschat** (achter de bomen) |
| `h70-voor` | 0014100010906610 | 70 | Donkerrode baksteen, twee assen met witte omlijstingen en boogkappen, witte kroonlijst, rood pannendak met een witte dakkapel van drie vensters, wit gepleisterde benedengevel met rolluik (2018). Indeling **gezien**, maten geschat |
| `h72-voor` | 0014100010934680 | 72 | Drie gevels achter één donkere winkelpui: blauwwit neorenaissance (drie smalle vensters per laag, opgetrokken top), smal geel art nouveau (erker, boogvenster, opengewerkte top met pinakel) en wit met drie assen segmentboogvensters, kroonlijst en mansarde. Bovenste twee lagen en de toppen **gezien** (schuin); de eerste verdieping zit achter de bomen en is **geschat**. Ook de pui is geschat (donker, Commons 2023 aan de rand) |

**Niet gebakken:** Herestraat 75 (0014100010906583). Er is geen bruikbare foto: het pand staat achter de camera's van
de Mapillary-reeks, en Commons heeft alleen een poster in de etalage (2019). Het blijft generator.

Er staan geen merknamen of logo's op de gevels, en er zijn geen opschriften.

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-4/` (gitignored) en komen nooit in het spel.

**Wikimedia Commons**:

| Foto | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Herestraat 67.jpg](https://commons.wikimedia.org/wiki/File:Herestraat_67.jpg) | 67 schuin van links, met de strook, 69 en 65 aan de randen. Standpunt 1 | Hardscarf, 2016-01-28 | CC BY-SA 4.0 |
| [River Island, Groningen (2018).jpg](https://commons.wikimedia.org/wiki/File:River_Island,_Groningen_(2018).jpg) | Pui van 67 en de strook, rand van 65 | Donald Trung, 2018-03-21 | CC BY-SA 4.0 |
| [Wam Denim, Groningen (2018).jpg](https://commons.wikimedia.org/wiki/File:Wam_Denim,_Groningen_(2018).jpg) | Pui van 65 | Donald Trung, 2018-03-21 | CC BY-SA 4.0 |
| [Van Delft, Groningen (2023) 03.jpg](https://commons.wikimedia.org/wiki/File:Van_Delft,_Groningen_(2023)_03.jpg) en [04](https://commons.wikimedia.org/wiki/File:Van_Delft,_Groningen_(2023)_04.jpg) | Pui van 70 met huisnummer, randen van 68 en 72 | Donald Trung, 2023-01-03 | CC BY-SA 4.0 |
| [G-Star Raw shop, Groningen (2023) 02.jpg](https://commons.wikimedia.org/wiki/File:G-Star_Raw_shop,_Groningen_(2023)_02.jpg) | 79/81, rand van 77 | Donald Trung, 2023-01-03 | CC BY-SA 4.0 |
| [Voorgevel - Groningen - 20093903 - RCE.jpg](https://commons.wikimedia.org/wiki/File:Voorgevel_-_Groningen_-_20093903_-_RCE.jpg) | 67 in 1967 (alleen gekeken) | A. J. van der Wal, 1967 | CC BY-SA 4.0 |

**Mapillary** (CC BY-SA 4.0), reeks 2018-09-04:
- [130815232423617](https://www.mapillary.com/app/?pKey=130815232423617&focus=photo): vanaf de Kleine Pelsterstraat naar
  het oosten, met 68, 70 en 72. Standpunt 2.
- [472785953837731](https://www.mapillary.com/app/?pKey=472785953837731&focus=photo): naar het zuiden, met de pui van 77
  en 79/81. Standpunt 3.
- Alleen gekeken: [1010315962836227](https://www.mapillary.com/app/?pKey=1010315962836227&focus=photo),
  [771532743520115](https://www.mapillary.com/app/?pKey=771532743520115&focus=photo),
  [2619180205046092](https://www.mapillary.com/app/?pKey=2619180205046092&focus=photo) en
  [186167360023355](https://www.mapillary.com/app/?pKey=186167360023355&focus=photo).

## Maten: gezien vs geschat

- **Breedtes** komen uit de BAG: 65 5,11; 67 8,75; strook 1,84; 77 7,25; 70 5,24; 72 15,08 m (A 5,0, B 3,3, C 6,8 m,
  verdeeld op het Mapillary-beeld).
- **67:**
  - gerectificeerd op de BAG-breedte. De assen liggen op 1,85, 4,5 en 7,15 m vanaf de zuidhoek.
  - De vensters van de eerste verdieping lopen van 6,1 tot 9,3 m, de zoldervensters van 10,0 tot 11,2 m.
  - Kroonlijst 11,5–12,6 m, pui tot 4,6 m.
  - De verticale schaal hangt aan een aangenomen kroonlijst op 12 m; de 3D BAG geeft 12,7 m aan de gootrand.
- **70 en 72:** de verdiepingshoogtes zijn afgelezen op het Mapillary-beeld (± 0,5 m). De twee bovenste lagen van 72
  liggen hoger dan die van 70; de toppen komen tot ~16–17 m (3D BAG 16,0 m).
- **65, 77 en de pui van 72:** grotendeels geschat.

## Standpunten

- **1:** de foto van 67 is niet frontaal, maar wel perspectiefgecorrigeerd (de verticalen lopen evenwijdig).
  - Ik heb hem onder en opzij aangevuld (5920×4440, de horizon in het midden) en daarna verkleind tot 2400×1800.
  - De pose is opgelost met `scratchpad/herestraat-4/solve.mjs` (camera in de straat begrensd), rms 22 px.
- **2:** Mapillary-groothoek. De SfM-pose lag in een gebouw.
  - Opgelost uit vier grondpunten en twee goothoeken met de SfM-fov (80,9°).
  - Daarna ~1,5 m naar de straat geschoven, want de camera stond in de etalage van het hoekpand 906609.
- **3:** de SfM-pose met `dx=5 dz=-1.5`, zodat de puiband van 77 op de foto valt.

```standpunten
1 foto:panden/herestraat-4/ref/c67-43.jpg campos=113.53,1.79,372.46 look=103.56,2.46,372.21 fov=93.1
2 foto:mapillary/img/130815232423617.jpg campos=102.0,1.2,394.6 look=111.76,-0.98,394.18 fov=80.9
3 mapillary:472785953837731 dx=5 dz=-1.5
```

## Rondes

- **Ronde 0** (`ronde0/`): nulmeting met de generator (`&panden=0`). Hierin zitten ook de posetests voor de
  BAG-indeling.
- **Ronde 1** (`ronde1/`): eerste versie.
  - Standpunt 2 stond in een etalage en is opnieuw gezet.
  - 65 was te laag.
  - De kroonlijst van 67 was te zwaar.
  - De baksteen van 70 was te oranje.
  - De puiband van 77 was te hoog.
- **Ronde 2** (`ronde2/`): 65 hoger, kroonlijst 67 slanker, 70 donkerder, erker van 72-B hoger, puiband 77 lager.
  - De bovenste laag en de toppen van 72 lagen nog te laag.
- **Ronde 3** (`ronde3/`): de derde laag, de kroonlijsten en de toppen van 72-A en 72-C ~0,5 m hoger, de top van 72-B
  hoger.

Wat nog verschilt:
- Etalages renderen licht (etalage-shader). Op de foto is de pui van 67 donker brons.
- De top van 72-A is vereenvoudigd tot een dakhuis met een gebogen kap. Op de foto is het een rijker gevormde top.
- De buren 68 (903927), 69, 75 en 79/81 zijn nog generator.

## Spawn-URL's

- 67, 65 en de strook: `?campos=113.53,1.79,372.46&look=103.56,2.46,372.21&fov=70&kerstmarkt=0`
- 70 en 72 vanaf de Kleine Pelsterstraat: `?campos=102.0,1.6,394.6&look=111.76,3,394.18&fov=70&kerstmarkt=0`
- 77 (naar het zuiden): `?campos=120.0,1.6,403.9&look=112.5,3,414.5&fov=70&kerstmarkt=0`
- Lopen: `?x=117&z=392&kerstmarkt=0`
