# Herestraat, plak 8 (39, 41, 43 en 36; 45 en 47 niet gebakken)

Script `scripts/bake/herestraat-8.mjs` → `public/models/herestraat-8.glb`: vijf knopen (`h39-voor`, `h41-voor`,
`h43-voor`, `h43-strook`, `h36-voor`), 5 289 driehoeken, 419 kB. Geen nieuwe materialen, dus geen extra draw calls
(niet apart gemeten met `?stats=1`). Het straatdek is in plak 1 vastgelegd (`docs/straatdek.md`); hier niet aangeraakt.

| schrijnwerk | neon | baksteen | pleister | natuursteen | steenplaat | glas | ijzer | dak |
|---|---|---|---|---|---|---|---|---|
| 1912 | 1572 | 681 | 463 | 276 | 192 | 141 | 36 | 16 |

## BAG ↔ gevel (gecontroleerd)

De straatref-spec had voor alle zes panden geschatte rijen; Mapillary heeft hier niets (API-query op de hele wand:
nul beelden). De indeling is gecontroleerd met:

- **Huisnummers via OSM-winkels met winkelsite:** de schoenenwinkel in 917798 noemt "herestraat-39" in de URL;
  OSM-winkels per blok: 917798 schoenen, 953159 erotiek, 960313 juwelier, 946122 schoenen, 917799 kleding (URL
  "herestraat-47"). De POI van 927746 (kleding) staat er verkeerd: die winkel zat in 2010 en 2023 in het hoekpand 40.
- **Posetest op de frontale foto van 2019** (39-41-43 in één beeld): met de BAG-hoeken 37|39, 39|41 en 41|43 en het
  witte kader van 41 (twee punten op gelijke hoogte) lost de solver de pose op met rms 2,7 px; de breedteverhouding
  in het beeld (41 lijkt breder dan 39) komt volledig uit het perspectief. Geen afwijking van de BAG.
- **Buren aan de fotoranden:** rechts van 39 de gele baksteengevel van 37 (in 2023 met een andere winkel, dezelfde
  gele baksteen); links van 43 de donkere hardstenen penant en de witte gevel van 45 (2019). Oostwand: 36 ligt tussen
  34 (huisnummer "34" op de pui, Commons 2023) en het hoekpand 38 (huisnummer "38" op de hoekpenant, Hoogstraatje).

Gaten: 43|45 (0,28 m) zit in `h43-strook` (donkere penant, daarboven wit); 37|39, 39|41, 41|43, 34|36 en 36|38 vallen
samen.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h39-voor` | 0014100010917798 | 39 | Rode baksteen, drie assen; 1e verdieping diepe neggen met lichtgrijze dagkanten, 2e verdieping vensters met boogkop; hardstenen penanten tot 3,2 m, mahoniehouten winkelpui, rode losse letters (opschrift: zie *Opschriften*), wit uithangbord. **Gezien** (2018, 2019); goot en dak **geschat** (bovenrand niet op de foto's; BAG 10,0) |
| `h41-voor` | 0014100010953159 | 41 | Wit kader over twee bouwlagen (0–7,47 m) met glas, stijlen en een opschriftband (opschrift: zie *Opschriften*), daarboven rood gepleisterd met een breed tweeruits raam en een topgeveltje met donkere windveren en bakgoten. **Gezien** (2019, frontaal, gerectificeerd); de 3D-BAG-hoogte 4,0 m hoort bij het achterhuis, de gevel is ~11,6 m |
| `h43-voor` | 0014100010960313 | 43 | Donkere baksteen, twee hoge vensters met witte stucomlijsting, getoogde kop en kuif; hardstenen pui met glazen pui en losse letters (opschrift: zie *Opschriften*). 1e verdieping en pui **gezien** (2019); 2e verdieping en goot **geschat** (alleen de onderkant van een venster aan de fotorand) |
| `h43-strook` | 0014100010960313 | (gat 43\|45) | Donkere hardstenen penant (**gezien**, rand 2019), daarboven wit (geschat) |
| `h36-voor` | 0014100010927746 | 36 | Oostwand. Zwarte bekleding tot ~5,4 m met etalage en witte letters (opschrift: zie *Opschriften*), baksteen met drie assen wit geschilderde kozijnen, witte gootlijst. Alleen **schuin gezien** (2023, foto's van 34 en 38): grotendeels **geschat** |

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): Foot Locker (rode letters en uithangbord), Specsavers (groen ovaal, Audiciens/Opticiens), SIDESTEP (rood, met ovaal S-logo), CHASIN' (36).

### Niet gebakken (geen bruikbare recente foto)

- **Herestraat 45** (0014100010946122, 6,1 m) en **47** (0014100010917799, 12,2 m), beide BAG-bouwjaar 1960: alleen
  RCE-overzichtsfoto's uit 1980 (licht beklede gevels met uitgebouwde raamkaders) en in 2019 de rand van 45 (wit, donkere
  kozijnen, hardstenen penant). Te oud of te weinig om te bakken; nu generator.

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-8/` (gitignored) en komen nooit in het spel. Commons-bestandsnamen
noemen winkelnamen, daarom als pagina-id.

| Foto (pagina-id) | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 76435336](https://commons.wikimedia.org/?curid=76435336) | 43, 41, 39 en de rand van 37, bijna frontaal. Standpunt 1, maten (solver) | Donald Trung Quoc Don, 2019-02-06 | CC BY-SA 4.0 |
| [Commons 76435337](https://commons.wikimedia.org/?curid=76435337) | 41 frontaal (staand), randen van 43 en 39. Standpunt 2, rectificatie van 41 | Donald Trung Quoc Don, 2019-02-06 | CC BY-SA 4.0 |
| [Commons 76433786](https://commons.wikimedia.org/?curid=76433786), [76433788](https://commons.wikimedia.org/?curid=76433788) | 39, pui en eerste verdieping (alleen gekeken) | Donald Trung Quoc Don, 2019-02-06 | CC BY-SA 4.0 |
| [Commons 67853685](https://commons.wikimedia.org/?curid=67853685) | 39 schuin met de tweede verdieping en 37 (alleen gekeken) | Donald Trung, 2018-03-30 | CC BY-SA 4.0 |
| [Commons 76433883](https://commons.wikimedia.org/?curid=76433883), [76433884](https://commons.wikimedia.org/?curid=76433884) | 43, pui; rand van 45 en de penant in het gat (alleen gekeken) | Donald Trung Quoc Don, 2019-02-06 | CC BY-SA 4.0 |
| [Commons 127650926](https://commons.wikimedia.org/?curid=127650926) | Hoekpand 38 met 36 links (schuin). Standpunt 3 (met de hand) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |
| [Commons 127650927](https://commons.wikimedia.org/?curid=127650927), [127651141](https://commons.wikimedia.org/?curid=127651141), [127651142](https://commons.wikimedia.org/?curid=127651142) | 36 schuin, pui van 34 met huisnummer (alleen gekeken) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |
| [Commons 23551285](https://commons.wikimedia.org/?curid=23551285), [23551283](https://commons.wikimedia.org/?curid=23551283) | Overzicht Herestraat bij het Hoogstraatje (RCE, 1980; 45/47 alleen als context) | A. J. van der Wal, 1980 | CC BY-SA 4.0 |

Bekeken maar niet gebruikt: RCE-foto's van Herestraat 40 (1966/1975), de foto's van een drogisterij die in 2019 naast
37 zat (niet in deze plak) en de putdekselfoto's (2020).

## Maten: gezien vs geschat

- **Breedtes** uit de BAG: 39 5,11; 41 4,70; 43 4,34; 36 5,91; gat 43|45 0,26 m.
- **39/41/43:** camerapose met de solver (`scratchpad/herestraat-8/s36f.json`, fov vast 40° in 16:9, rms 2,7 px; de
  camera komt op ~3,5 m, met h ≤ 2,2 m wordt de rms 10 px) en terugprojectie op de BAG-gevellijnen. 39: pui tot 4,55,
  penanten tot 3,2, ramen 1e 5,16–6,74 (assen 1,09 / 2,45 / 3,86), 2e vanaf 7,46. 43: pui-steen tot 4,45, letters
  3,5–3,9, ramen 4,7–7,45. ± 0,3 m.
- **41:** gerectificeerd op het witte kader (breedte 4,70, hoogte 7,47 uit de solver): glas 4,0–7,0, regel 3,75–4,0,
  opschriftband 3,0–3,75, raam boven 8,35–10,25, goot 10,45, top ~11,6.
- **Geschat:** goot en dak van 39 en 43, de tweede verdieping van 43, en vrijwel alles aan 36 (hoogtes naar de band van
  38 op de foto en de 3D BAG 9,35 m).

## Standpunten

- 1: de frontale foto van 39-41-43 (2019), met grijze banden tot 4:3; pose uit de solver (fov 40° → 51,8° na het
  aanvullen). Hoofdstandpunt.
- 2: de staande foto van 41 (2019), grijze zijbanden; pose uit de solver (rms 10 px, h ≤ 2,2).
- 3: de hoekfoto van 38 met 36 (2023); de solver vond geen nette pose (de generatorbuur 38 en de schuine kijkhoek), het
  standpunt is met de hand gezet: alleen een grove controle van 36.

```standpunten
1 foto:panden/herestraat-8/ref/p39-43.jpg campos=69.40,3.50,269.07 look=59.43,3.97,269.65 up=0.047,0.999,0.005 fov=51.8
2 foto:panden/herestraat-8/ref/p41.jpg campos=69.18,2.22,269.81 look=59.32,3.88,269.68 up=0.167,0.986,0.015 fov=60.7
3 foto:panden/herestraat-8/ref/p36.jpg campos=62.3,1.6,278.5 look=70.10,3.6,268.71 fov=52
```

## Rondes

- **Ronde 1** (`ronde1/`): eerste versie. 41 en 39 vallen goed; 43 lag ~0,5 m te hoog in beeld omdat standpunt 1 de
  pose met h ≤ 2,2 gebruikte, terwijl de maten uit de pose met rms 2,7 px kwamen. Standpunt 3 te dichtbij.
- **Ronde 2** (`ronde2/`): bogen van de tweede verdieping van 39 ronder, houten pui donkerder en slanker.
- **Ronde 3** (`ronde3/`): standpunt 1 op de pose van de maten (43, 41 en 39 vallen nu vrijwel één-op-één, ook de
  letters); standpunt 3 verder terug; zwarte bekleding van 36 hoger (tot ~5,4 m, naast de band van 38).

Wat nog verschilt:
- Het verschil zit vooral buiten de panden: de generatorburen 37 (rood met groene kozijnen; echt gele baksteen),
  38 (generator; echt bruine baksteen met een gekleurde band) en 45/47.
- De kuiven van 43 en de diepe neggen van 39 zijn vereenvoudigd; de etalages renderen licht (etalage-shader).

## Spawn-URL's

- 39-41-43 frontaal: `?campos=69.40,3.50,269.07&look=59.43,3.97,269.65&fov=52&kerstmarkt=0`
- 41 van dichtbij: `?campos=66.5,1.6,270.5&look=57.4,5.5,269.8&fov=60&kerstmarkt=0`
- 36 vanaf het zuiden: `?campos=62.3,1.6,278.5&look=70.10,3.6,268.71&fov=52&kerstmarkt=0`
- Lopen: `?x=62&z=270&kerstmarkt=0`
