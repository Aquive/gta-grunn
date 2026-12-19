# Herestraat, plak 1 (111, 103, 101, 96, 98 en 102)

Script `scripts/bake/herestraat-1.mjs` → `public/models/herestraat-1.glb`: zeven knopen, 8 987 driehoeken, 581 kB.
Dezelfde materialen als de andere panden, dus geen extra draw calls (niet apart gemeten met `?stats=1`). Werkwijze:
`docs/panden.md`. Plak 1 van de Herestraat, dus ook het straatdek (zie onder en `docs/straatdek.md`).

| baksteen | schrijnwerk | glas | pleister | natuursteen | dak | ijzer | neon |
|---|---|---|---|---|---|---|---|
| 472 | 4868 | 154 | 2288 | 370 | 264 | 288 | 283 |

## BAG ↔ gevel (gecontroleerd)

De straatref-spec had voor deze panden alleen BAG/OSM-rijen (behalve 111). Gecontroleerd met:

- het naambordje "101 ¼–101f" naast de opgang links van de witte gevel (Commons 2014): de witte art-nouveaugevel is 101;
- de kapsalon (OSM: 98) op de etalage en het uithangbord op de zuidgrens van 98 (Mapillary 232391068660899, 2018);
- een posetest op 843163106557940: met 98 = gestreept pand / 96 = pand met witte erker rms 19 px, met de alternatieve
  indeling (98 en 96 een pand opgeschoven) 59 px;
- 102 = het smalle pand tussen de Prinsenstraat-hoek (0014100010906636) en het bakstenen blok uit 1928.

Tussen 103 en 101 zit een BAG-gat van 1,0 m: dat is de opgang van 101a–f (knoop `h101-strook`).

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h111-voor` | 0014100010951581 | 111, 111a, 111b | Gemeentelijk monument. Bruinrode baksteen, zijvensters onder witte strekken, tweelaagse betonnen erker met balkon, trapgeveltje met rondboogdeur, witte gootlijsten met klossen. Rode pui met zwarte plint, drie ingangen, neon "SATÉ" (neutraal, geen zaaknaam). **Gezien** (frontaal) |
| `h103-voor` | 0014100022186507 | 103 | Gele baksteen (1950), donkere pui, glazen vensterband met schuine erker aan de zuidkant, drie reliëfs, bovenste vensterband, donkere dakrand. **Grotendeels geschat** (alleen schuin gezien) |
| `h101-strook` | (gat, bij 0014100010927666) | opgang 101a–f | Houten deur, grijs paneel, terugliggende donkere nis met witte balkonplaten. Gezien, maten geschat |
| `h101-voor` | 0014100010927666 | 101, 101a–f | Gemeentelijk monument (1903, art nouveau). Wit gepleisterd, blauwe kozijnen, tegelkappen en -stroken, stadswapen, tegeltableau (effen vlakken), tandlijst, mansarde met middenrisaliet en hoekpijlers. Zwarte pui met paars bord zonder tekst (2020: kapsalon). **Gezien** (frontaal) |
| `h96-voor` | 0014100010951582 | 96, 96a | Donkerrode baksteen, witte schuine erker aan de noordkant, zwarte pui met schuin wit luifelbord. **Grotendeels geschat** |
| `h98-voor` | 0014100010958759 | 98, 98a–c | Rode baksteen met witte stucbanden (ontwerp van het hoekpand aan de Prinsenstraat), drie assen, witte kroonlijst, zwarte pui met donkerhouten deur. **Geschat** (verhoudingen) |
| `h102-voor` | 0014100010927745 | 102 | Lichtgrijze stenen pui met etalage en houten deur, wit pleisterwerk met brede schuine erker, witte overstekende goot. **Geschat** |

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): Satehuis (neonletters) met een Heineken-schijf met ster.

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-1/` (gitignored), nooit in het spel.

**Mapillary** (CC BY-SA 4.0):
- [456876995411213](https://www.mapillary.com/app/?pKey=456876995411213&focus=photo): dashcam 2020-06-09, naar het noorden; 103, 101 links, 98 rechts. Standpunt 3.
- [843163106557940](https://www.mapillary.com/app/?pKey=843163106557940&focus=photo): idem; 98 en 96 rechts, 101 links. Standpunt 4.
- [184713526856753](https://www.mapillary.com/app/?pKey=184713526856753&focus=photo) en [1659899477536416](https://www.mapillary.com/app/?pKey=1659899477536416&focus=photo): 102 en de Prinsenstraat-hoek (posetest mislukt, alleen gekeken).
- [232391068660899](https://www.mapillary.com/app/?pKey=232391068660899&focus=photo), 523197038820065: 2018-09-04, naar het zuiden; zaaknaam op de etalage van 98.
- Reeks 2018-09-04 (voetganger, westelijke stoep) voor het straatdek: 854702238418787, 363461458441414, 1448010812202720, 584757259169970, 792830744942669.

**Wikimedia Commons**:

| Foto | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Groningen - Herestraat 111-111b.jpg](https://commons.wikimedia.org/wiki/File:Groningen_-_Herestraat_111-111b.jpg) | 111 frontaal. Standpunt 1 | Hardscarf, 2017-02-12 | CC BY-SA 4.0 |
| [Herestraat 101.jpg](https://commons.wikimedia.org/wiki/File:Herestraat_101.jpg) | 101 frontaal met strook en rand van 103. Standpunt 2 | Hardscarf, 2014-01 | CC BY-SA 3.0 |
| [Herestraat 101 groningen.jpg](https://commons.wikimedia.org/wiki/File:Herestraat_101_groningen.jpg) | 101 bovenbouw, controle | Arie m den toom, 2008-11-01 | CC BY-SA 3.0 |
| [Herestraat 101 Groningen ATh van Elmpt.jpg](https://commons.wikimedia.org/wiki/File:Herestraat_101_Groningen_ATh_van_Elmpt.jpg) | 101 bovenbouw (kleuren) | Gouwenaar, 2010-08-19 | Publiek domein |
| [Herestraat 101 Groningen (detail) ATh van Elmpt.jpg](https://commons.wikimedia.org/wiki/File:Herestraat_101_Groningen_(detail)_ATh_van_Elmpt.jpg) | Tegeltableau en wapen (kleuren) | Gouwenaar, 2010-08-19 | Publiek domein |

## Maten: gezien vs geschat

- **111 (gezien).** Foto geschaald op 8,43 m (77,4 px/m bij 800 px). Plint tot 1,2 m, pui tot 3,92 m; zijvensters
  4,55–6,6 en 7,62–9,62 m; erker 3,92–10,42 m, 0,6 m uit; goot 10,45–10,9 m; trapgeveltje tot 13,5 m.
- **101 (gezien).** Foto geschaald op 7,30 m; hoogtes in het midden gemeten (de foto heeft licht perspectief van
  links, links ~3 % te hoog, rechts ~3 % te laag). Pui tot 5,3 m, vensters 5,65–8,85 en 9,65–12,2 m, tandlijst 12,6 m,
  goot 13,35 m, risaliet tot 15,55 m.
- **103, 96, 98, 102 (geschat).** Hoogtes uit de 3D BAG (12,0 / 11,0 / 12,4–13,3 / 8,7 m), verdeling en kleuren van
  schuine dashcambeelden.

## Standpunten

- 1 en 2: Commons, perspectiefgecorrigeerd/frontaal; camera op halve beeldhoogte horizontaal gericht, met de hand gezet.
- 3 en 4: dashcam (1920×1080, met grijze banden tot 4:3). De SfM-brandpuntsafstand (1,07) klopt niet (echt ~0,47);
  pose opgelost met `scratchpad/herestraat-1/solve.mjs` (`sx −1`), rms 18 en 19 px; verticale fov 64,4° → 80° na het
  aanvullen. De camera hangt op ~1 m (fiets).
- Standpunt 4 valt in het spel in een stilstaande bus (ook met `&cars=0&ov=0`); alleen de rechterkant is bruikbaar.

```standpunten
1 foto:panden/herestraat-1/ref/c111-43.jpg campos=171.9,6.7,577.57 look=161.07,6.7,579.53 fov=70.3
2 foto:panden/herestraat-1/ref/c101-43.jpg campos=167.79,8.3,535.85 look=154.97,8.3,537.98 fov=69.7
3 foto:panden/herestraat-1/ref/m456876-43.jpg campos=167.11,1.10,554.60 look=165.79,2.43,544.77 fov=80.0
4 foto:panden/herestraat-1/ref/m843163-43.jpg campos=162.35,1.0,543.94 look=162.53,2.41,534.05 fov=80.0
```

## Rondes

- **Ronde 1** (`ronde1/`, 1–3): baksteen 111 te rood; zwarte vlakken vóór de deuren van 111 (fout in het script);
  open portiek van 101 liet de schil zien; stoep langs het asfalt was roodbruin (foto: gele winkelklinker).
- **Ronde 2** (`ronde2/`, 1–4): pui 111 met gaten, portiek met plafond, standpunt 2 1 m verder, straatdek geel.
- **Ronde 3** (`ronde3/`, 1–4, `&cars=0&ov=0`): baksteen 111 bruiner, neon kleiner.
- **Ronde 4** (`ronde4/`, 1–2): hoekpijler 101 lager.

Wat nog verschilt: tegeltableau en tegelkappen zijn effen vlakken; generatorburen (99, 109, 941786) wijken af;
103/96/98/102 geschat.

## Spawn-URL's

- 111 frontaal: `?campos=171.9,6.7,577.57&look=161.07,6.7,579.53&fov=70.3&kerstmarkt=0`
- 101 frontaal: `?campos=167.79,8.3,535.85&look=154.97,8.3,537.98&fov=69.7&kerstmarkt=0`
- 103/101 en 98 (dashcam): `?campos=167.11,1.10,554.60&look=165.79,2.43,544.77&fov=80&kerstmarkt=0`
- Lopen: `?x=163&z=548&kerstmarkt=0` (midden op de rijbaan, niet gecontroleerd op gebouwinval)
