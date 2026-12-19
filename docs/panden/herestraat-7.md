# Herestraat, plak 7 (40a en 42; 941748, 51 en 53 niet gebakken)

Script `scripts/bake/herestraat-7.mjs` → `public/models/herestraat-7.glb`: drie knopen (`h40a-voor`, `h42-strook`,
`h42-voor`), 3 670 driehoeken, 269 kB. Geen nieuwe materialen, dus geen extra draw calls (niet apart gemeten met
`?stats=1`). Het straatdek is in plak 1 vastgelegd (`docs/straatdek.md`); hier niet aangeraakt.

| pleister | schrijnwerk | neon | steenplaat | ijzer | natuursteen | glas | dak |
|---|---|---|---|---|---|---|---|
| 1828 | 828 | 662 | 144 | 108 | 64 | 28 | 8 |

## BAG ↔ gevel (gecontroleerd)

De straatref-spec had voor alle vijf panden geschatte rijen (alleen 42 had een foto uit 2017). Mapillary heeft hier
niets. De indeling is gecontroleerd met:

- **OSM-winkels per BAG-blok:** telefoonwinkel in 937335 (40a), kledingwinkel in 953355 (42), juwelier in 918579 (46),
  telefoonwinkel in 925487 (51), drogisterij in 932582 (53). In 941748 staat geen winkel.
- **Huisnummers op foto's:** "38" op de hoek ten noorden van 40 (Commons 2023): de noordelijke buren zijn 38 (bakstenen
  hoekpand) en 40 (zelfde zandsteen als 40a, maar met hoge vensters: BAG 0014100010947930, 7,0 m).
- **Buren aan de fotoranden:** op de foto's van 40a (2023) rechts de witte pilaster en het uithangbord van 42; op de
  foto van 42 (2017) links het dak en de glazen dakkapel van 40a en rechts de gesloopte gevel van 941748.

Geen afwijkingen van de BAG gevonden. Het gat 40a|42 (0,36 m) zit in `h42-strook` (regenpijp, grijze plint, witte
pilaster); de hoeken 42|941748 vallen samen.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h40a-voor` | 0014100010937335 | 40a | Granieten pui (grote platen, getrapte bovenrand), zandsteenband in blokverband met smeedijzeren ankers en staven, gele gootlijst, pannendak met twee glazen dakkapellen; brede aluminium winkelpui met vouwdeuren onder een donkere latei, witte lichtbak (opschrift: zie *Opschriften*). **Gezien** (2023, 2017); hoogtes via de horizon ± 0,3 m |
| `h42-strook` | 0014100010953355 | (gat 40a\|42) | Regenpijp, grijze plint, witte pilaster. **Gezien** (rand) |
| `h42-voor` | 0014100010953355 | 42 | Gemeentelijk monument (Eclecticisme). Wit geschilderd met schijnvoegen, drie assen, pilasters met voluutconsoles, hoge vensters met bovenlicht (1e), lage vensters (2e), fries, modillonkroonlijst met tandlijst. Bovengevel **gezien** (2017), maten uit de schuine foto (± 0,3 m); pui (grijs, etalage, letters stradivarius en uithangbord met S) **geschat** (in 2017 dichtgezet, in 2023 alleen de rand) |

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): kpn-lichtbak met groene bloem; stradivarius (letters op 42) met wit uithangbord met S.

### Niet gebakken (geen bruikbare foto)

- **0014100010941748** (Entensgang 2-11, Gelkingestraat 27-2 … 27-10; Herestraat-gevel van 10,8 m tussen 42 en 46):
  in 2017 gesloopt tot op de bouwmuur (foto van 42, bouwbord "appartementen"); van de nieuwe gevel is geen foto
  gevonden.
- **Herestraat 51** (0014100010925487, westwand, 8,0 m) en **53** (0014100010932582, westwand, 12,7 m): alleen
  interieurfoto's (Commons 2023); geen gevelbeeld.

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-7/` (gitignored) en komen nooit in het spel.

**Wikimedia Commons**:

| Foto (pagina-id; titels noemen winkelnamen) | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 127650871](https://commons.wikimedia.org/?curid=127650871) | 40a schuin van het zuiden, met de buren 40 en 38 en de rand van 42. Standpunt 1 | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |
| [Commons 127650872](https://commons.wikimedia.org/?curid=127650872) | 40a, pui en zandsteenband (alleen gekeken) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |
| [Commons 63307575](https://commons.wikimedia.org/?curid=63307575) | 40a, pui, dakkapellen (alleen gekeken) | Donald Trung, 2017-10-10 | CC BY-SA 4.0 |
| [Herestraat 42.jpg](https://commons.wikimedia.org/wiki/File:Herestraat_42.jpg) | 42 schuin van het zuiden tijdens de verbouwing, met de gesloopte gevel van 941748 en het dak van 40a. Standpunt 2 | Hardscarf, 2017-03-22 | CC BY-SA 4.0 |
| [Commons 127650926](https://commons.wikimedia.org/?curid=127650926), [127650927](https://commons.wikimedia.org/?curid=127650927) | Huisnummer 38 (noordbuur van 40; alleen gekeken) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |

Bekeken maar niet bruikbaar: de drogisterijfoto's (2023, interieur), de foto van een kraam voor een warenhuispui
(2019, alleen de pui; ligging onzeker) en de putdekselfoto's (2020).

## Maten: gezien vs geschat

- **Breedtes** uit de BAG: 40a 6,85; 42 6,22; gat 0,35 m.
- **40a:** camerapose met de solver (`scratchpad/herestraat-7/solve2.mjs`, rms 7 px); de hoogte van de winkelpui
  (3,1 m) volgt uit de horizon in twee foto's (oog op ~1,5 m). Graniet tot 5,0 m (rechterdeel tot 5,6 m, in ronde 2
  bijgesteld), zandsteen tot 6,5 m, gootlijst tot 6,85 m, nok ~8,8 m (rand van de foto van 42; BAG 8,16). Zijkant en
  achterkant van de dakkapellen geschat.
- **42:** de foto is perspectiefgecorrigeerd en bijgesneden; hoogtes via de horizon langs de noordrand: pui 4,3; ramen
  4,45–8,25 (bovenlicht 7,1) en 9,35–10,45; consoles 8,25–9,3; fries 10,55–11,0; kroonlijst tot 11,75 (BAG 12,04 met
  dak). Asassen met een 1D-projectieve fit op de BAG-breedte; de rechteras is breder (1,3 m). De pui is geschat.

## Standpunten

- 1: de schuine foto van 40a (2023), met grijze banden tot 4:3. Pose met de solver (rms 7 px, fov 28,4° → 37,3° na
  het aanvullen). Hoofdstandpunt.
- 2: de foto van 42 (2017), met grijze banden tot 4:3. De solver vond geen pose zonder verschoven hoofdpunt (de foto
  is gecorrigeerd en bijgesneden); het standpunt is met de hand gezet en alleen een grove controle.

```standpunten
1 foto:panden/herestraat-7/ref/p40a.jpg campos=73.20,1.49,294.71 look=76.45,2.26,285.29 up=-0.023,0.997,0.074 fov=37.3
2 foto:panden/herestraat-7/ref/p42c.jpg campos=73.8,1.6,305.5 look=81.0,5.0,293.0 fov=52
```

## Rondes

- **Ronde 1** (`ronde1/`): eerste versie. Winkelpui van 40a valt precies; het graniet liep op de foto hoger door dan
  4,4 m. Standpunt 2 (pose met verschoven hoofdpunt) stond in een straatmeubel.
- **Ronde 2** (`ronde2/`): graniet tot 5,0/5,6 m, zandsteen en gootlijst hoger, staven verlegd; standpunt 2 met de
  hand.
- **Ronde 3** (`ronde3/`): graniet donkerder, kroonlijst van 42 zwaarder (modillons, overstek 0,75 m), standpunt 2
  verder naar het zuiden.

Wat nog verschilt:
- Het verschil zit vooral buiten de panden: de generatorbuur 941748 (rode baksteen; in 2017 gesloopt, nu nieuwbouw),
  de bouwschutting (2017) en de generatorbuur 40 (wit met markies; op de foto dezelfde zandsteen als 40a met hoge
  vensters).
- Etalages renderen licht (etalage-shader).
- De consoles en het stucwerk van 42 zijn vereenvoudigd; de pui van 42 is geschat.

## Spawn-URL's

- 40a: `?campos=73.20,1.49,294.71&look=76.45,2.26,285.29&fov=40&kerstmarkt=0`
- 42 vanaf het zuiden: `?campos=73.8,1.6,305.5&look=81.0,5.0,293.0&fov=55&kerstmarkt=0`
- Lopen: `?x=74&z=292&kerstmarkt=0`
