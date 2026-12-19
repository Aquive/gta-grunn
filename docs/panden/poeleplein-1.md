# Poeleplein, plak 1: Poelestraat 28, 34, 38, Schoolstraat 1 / Poelestraat 38-1 en Poelestraat 37

Gebakken volgens `docs/panden.md`: `scripts/bake/poeleplein-1.mjs` → `public/models/poeleplein-1.glb` (acht knopen,
~12,5k driehoeken, 945 kB, +0 draw calls). Het Poeleplein is de verbrede Poelestraat tussen de Peperstraat en Achter de
Muur; de BAG-panden van de plak liggen niet aaneen (30, 920520 en 953134 horen bij andere plakken).

**Opschriften** volgen de projectregel van 2026-12 (echte namen zoals op de foto, logo als eenvoudige vorm):
"DE GRONINGER STADSKRANT" (28, 2013–2018), "Heineken" met rode ster (bierreclame op de pui van 34, 2018) en "BOUWMAN"
met een wit vlak met rode streep als beeldmerk (Schoolstraat 1, 2008–2018). 38 en 37 hebben geen zichtbaar opschrift
op de gebruikte foto's.

## BAG ↔ gevels

Gecontroleerd met de footprints in `public/city.json`, OSM-zaken per footprint (Concerthuis = 934632, Time-Out = 930263,
Turkse bakkerij = 916153, Bouwman Curiosa = 906523, Bess = 941774), de buren op de foto's, de Commons-categorieën en een
projectie van de BAG-hoeken in Mapillary 484445919471286.

| Knoop | BAG | Gevel | Breedte | Bron maten |
|---|---|---|---|---|
| `p28-voor` | 0014100010925594 (28, 28a) | Grijsbeige gepleisterde lijstgevel, twee assen, kroonlijst op ~11,2 m; crèmekleurige pilasterpui met hoofdgestel en opschrift | 3,81 m | Commons 'LG-Groningen- Poelestraat 28.JPG' (gerectificeerd) |
| `p28-strook` | — (gat 28\|30, knoop bij 28) | Doorlopende pui met smalle deur (huisnummer 28); erboven 0,5 m donkere baksteen en 0,6 m witte hoekstrook van 30 | 1,12 m | idem |
| `p34-voor` | 0014100010930263 (34) | Wit gepleisterd, twee assen, twee verdiepingen, donkere pui met groene luifel en bierreclame | 5,26 m | Mapillary 484445919471286 / 2861324880773367 (schuin, half achter parasols) |
| `p38-voor` | 0014100010916153 (38, 38b … 38g) | Oranjerode baksteen, drie assen, witte banden en kroonlijst, plat dak, pui met groene luifel; loopt 0,4 m over het gat 38\|953134 | 5,80 m (+0,4) | rand van 'Groningen Poelestraat 38.JPG', Mapillary 2861324880773367 |
| `s1-west` | 0014100010906523 (Schoolstraat 1, 1a; Poelestraat 38-1) | Schoolstraatgevel: rode baksteen, twee bouwlagen, diep wit overstek, glas-in-lood bovenlichten, winkelpui met donkere fries "BOUWMAN" | 13,23 m | RCE 20414074 (2008, perspectiefgecorrigeerd) |
| `s1-voor` | idem | Poelestraatgevel, alleen het zichtbare deel 316,9–320,8 (de rest ligt achter het hoekstuk van 40, 933685) | 4,03 m | RCE 20414073 (2008) |
| `p37-voor` | 0014100010941774 (Poelestraat 37, Achter de Muur 2, 4; rijksmonument 454134) | Oker gepleisterd blokpand, vijf assen, ingang met snijraam in de middelste, lisenen, band, gootlijst, schilddak met twee dakramen, kelderhek | 11,98 m | 'Groningen Poelestraat 37.JPG' (solver), RCE 20094242 (1966) |
| `p37-west` | idem | Zijgevel aan Achter de Muur, twee assen | 8,18 m | idem (zeer schuin) |

**Afwijkingen.**
- De Commons-foto **'Groningen Poelestraat 38.JPG'** toont niet 916153 maar het gepleisterde hoekpand **953134**
  (rijksmonument Schoolstraat 4, categorie 'Schoolstraat 2-6'); 916153 staat alleen aan de linkerrand.
- Tussen 30 (934632) en 34 ligt een wig van ~7,6 m aan de straat: **BAG 0014100010937252** (bouwjaar 1896, de
  bakstenen gevel met witte banden van La Brasse/Pinchazz). Die heeft status 'Verbouwing pand' en wordt door
  `build-city` weggelaten (`status` ≠ 'Pand in gebruik'): in het spel is daar een gat met zicht op het Forum. Niet
  gebakken (geen BAG-schil, buiten de plak); zie het rapport.
- De gevel van 34 lijkt op de Mapillary-beelden iets breder dan de BAG-zijde (5,3 m); het model volgt de BAG.

## Bronnen

Alleen vorm- en kleurreferentie; lokaal in `.cache/panden/poeleplein-1/ref/` en `commons/` (niet in git, niet in het spel).

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Commons 'LG-Groningen- Poelestraat 28.JPG' (Effeietsanders, pagina 28193986) | CC BY-SA 3.0 NL | 2013-09-08 | N, schuin omhoog | maten 28 en gat; standpunt 1 |
| Commons 'LG-Groningen- Poelestraat 30.JPG' (Effeietsanders, 28193987) | CC BY-SA 3.0 NL | 2013-09-08 | N | buren 28/30, pui |
| Commons 'Groningen Poelestraat 37.JPG' (CWKramer, 11787863) | CC BY-SA 3.0 NL | 2010 | ZO | maten 37 (pose met de solver); standpunt 3 |
| Commons 'Voorgevel - Groningen - 20094242 - RCE.jpg' (A. J. van der Wal, 23554957) | CC BY-SA 4.0 | 1966-06 | Z, frontaal | asindeling en ingang 37 |
| Commons 'Poelestraat vanuit het oosten.jpg' (Hardscarf, 137832608) | CC BY-SA 4.0 | 2021-12-22 | W | kleur 37 (2021) |
| Commons 'Zicht op de Schoolstraat, gezien vanaf de Poelestraat - Groningen - 20414074 / 20414073 - RCE.jpg' (Kris Roderburg, 24121571 / 24121570) | CC BY-SA 4.0 | 2008-02 | N | Schoolstraat 1 (beide gevels); standpunt 4 |
| Commons 'Groningen Poelestraat 38.JPG' (CWKramer, 11729065) | CC BY-SA 3.0 NL | 2010 | N | rand 916153, hoogte via 953134 |
| Mapillary 484445919471286 en 2861324880773367 (ankeric) | CC BY-SA 4.0 | 2018-09-04 | N | 34, 38, 920520, straatdek; standpunt 5 |
| Commons 'Poeleplein, Groningen 1445.jpg' (C messier, 51144963), 'Poeleplein Stipo.jpg' (Stipo team), 'Groningen (NL) - panoramio.jpg' (Geert Budenaerts), RCE 'Overzicht Poelestraat' 20092330–34 (1980), WK-2010-foto's (Wutsje) | CC BY-SA 4.0 / 2.0 / 3.0, CC BY 3.0 | 1980–2016 | divers | alleen gekeken |
| 3D BAG (`.cache/bag`) | CC BY 4.0 | — | — | goot- en nokhoogtes |

**Werkwijze maten.**
- **28:** de foto is met `rectref.mjs` gerectificeerd op de pui (4,9 m breed = 28 + gat, puihoogte 4,9 m aangenomen).
  Uitkomst: vensters 5,4–7,9 en 8,8–10,1 m, kroonlijst 10,35–11,2 m (3D BAG: 50p 10,2, nok 12,3).
- **37:** camerapose met `solve.mjs` uit de vier gevelhoeken (goot 10,0 m uit de 3D BAG) en de band (vrij → 5,5 m),
  restfout 20 px. Assen teruggeprojecteerd (1,6 / 3,7 / 5,8 / 8,3 / 10,7 m), gelijkgetrokken tot een symmetrische reeks.
- **Schoolstraat 1:** de RCE-foto is perspectiefgecorrigeerd (één verdwijnpunt). Camera met de hand: horizon y = 797,
  verdwijnpunt x = 195 (op 800 px breed), uit de grond- en overstekslijn f = 1010 px, ooghoogte 1,5 m, 5,7 m naast de
  gevel; de foto is onder en opzij grijs aangevuld zodat een waterpas camera past.
- **34 en 38:** alleen schuin gezien; maten uit de verhoudingen op de Mapillary-beelden en de 3D BAG (grotendeels geschat).

## Standpunten

```standpunten
1 foto:panden/poeleplein-1/ref/c-p28-43.jpg campos=264.90,5.20,119.73 look=262.89,5.20,110.95 fov=73.3
3 foto:panden/poeleplein-1/ref/c-p37-43.jpg campos=310.89,1.00,98.67 look=316.71,2.89,106.57 fov=33.6
4 foto:panden/poeleplein-1/ref/c-s1-43.jpg campos=314.13,1.48,114.19 look=313.30,1.48,104.22 fov=76.6
5 foto:mapillary/img/484445919471286.jpg campos=274.91,1.59,126.70 look=276.32,2.24,116.80 fov=58
```

Draai met `--extra "&kerstmarkt=0&date=2026-03-04"`.
- **1:** gerectificeerde referentie, loodrechte camera op 9 m.
- **3:** solver; de pui van Schoolstraat 1 dekt de linkerrand van het beeld af (de echte camera stond iets verder op het plein).
- **4:** met de hand (zie boven); de foto beslaat alleen het midden van het 4:3-beeld.
- **5:** de OpenSfM-pose heeft een te kleine brandpuntsafstand (fov 83° in plaats van ~58°) en ~8° yaw-fout; daarom als
  `foto:` met dezelfde positie, gedraaid en met fov 58°. Standpunt 2 (Mapillary 2861324880773367) is vervallen: de
  SfM-camera staat in het spel vlak voor een gevel aan de zuidkant.

**Gezien:** 28 geheel (2013); 37 voor- en (schuin) zijgevel, kleur 2010/2021, asindeling 1966; Schoolstraat 1
Schoolstraatgevel en de hoek met de pui (2008); 34 bovenbouw en pui half; 38 bovenbouw schuin.
**Geschat:** pui-indeling en dak van 34; pui en verdiepinghoogtes van 38; noordelijke vensters en dak van Schoolstraat 1;
westgevel van 37 (twee assen); alle dakdieptes.

## Rondes

`.cache/panden/poeleplein-1/ronde1` … `ronde3`.
1. Eerste bak: 28 en 37 passen goed op de overlay; Mapillary-standpunten 2 en 5 kloppen niet (camera in een gevel /
   verkeerde fov).
2. Standpunt 5 als `foto:` met fov 58°; kleuren baksteen donkerder, 37 meer oker; dak van 34 lager; strook 28|30 donkerder.
3. 37 oranjer oker, plint oker met lage hardstenen voet; hoofdgestel van 28 binnen de eigen knoop (rooktest).
   Wat overblijft zit vooral buiten de panden: het gat van BAG 937252, terrassen en parasols.

## Straatdek

Zie `docs/straatdek.md` (Poelestraat met Poeleplein): `Poeleplein` = `klinkerBruin90` op één niveau.
