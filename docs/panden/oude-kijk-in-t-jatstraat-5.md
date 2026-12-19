# Oude Kijk in 't Jatstraat, plak 5 (10, 8, 6, 4, 5 en 3)

Script `scripts/bake/oude-kijk-in-t-jatstraat-5.mjs` → `public/models/oude-kijk-in-t-jatstraat-5.glb`. Het model heeft
zes knopen, 18 140 driehoeken en 1105 kB. Er komen geen draw calls bij, want het gebruikt dezelfde materialen
(niet apart gemeten met `?stats=1`). Werkwijze: `docs/panden.md`. Dit is de laatste plak van de straat.

Verdeling over de materialen (driehoeken):

| baksteen | schrijnwerk | glas | pleister | natuursteen | dak | ijzer |
|---|---|---|---|---|---|---|
| 1761 | 7802 | 193 | 5714 | 888 | 30 | 1752 |

## BAG ↔ gevel (gecontroleerd)

De straatref-skeleton heeft alleen BAG/OSM-rijen; er is geen spec met gevelbeschrijvingen. De indeling is
gecontroleerd met huisnummers op foto's:

- **"12"** op de pui rechts van de houten neorenaissancepui (Commons, CWKramer 2010). Die pui is dus 10.
- **"4"** naast de deur van het gasthuis met de stichtingssteen (RCE 20365381, 1998).
- **"1"** op het hoekpand ten zuiden van het pand met de erker (Mapillary 1624806497730075). Het pand met de erker is
  dus 3, en het bakstenen pand met de klokgevel ernaast is 5.
- De Commons-categorieën per rijksmonument (5, 8, 10, Hinckaertshuis, Mepschengasthuis) en de RCE-omschrijvingen
  (negen traveeën voor 8, zeven traveeën met acht consoles voor 4, twee topgevels met stoep voor 6) passen bij de
  BAG-breedtes.

De BAG-indeling klopt; er zijn geen gaten tussen de BAG-gevels, dus er zijn geen strookknopen nodig.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `ok10-voor` | 0014100010910758 | 10, 10a, 10b | Rijksmonument 486114. Roodbruine baksteen, drie traveeën, gestucte rustica-hoekblokken, vensters met omlijsting en fronton, kroonlijst met bakgoot. Donkerbruine houten neorenaissancepui (1895) met pilasters, twee deuren met frontonnetje, etalage met glas-in-loodbovenlicht en ossenkop. Gezien |
| `ok8-voor` | 0014100010935122 | 8, 8a | Rijksmonument 18649. Negen smalle vensters onder ontlastingsbogen met sluitstukken, tien siermuurankers, gootlijst met zes consoles, twee dakkapellen. Crème rustica-pui met etalage, poort met ijzeren hek, deur en twee vensters. Gezien |
| `ok6-voor` | 0014100010930446 | 6, 6a (Hinckaertshuis) | Rijksmonument 18648. Wit gepleisterd met blokverdeling, twee rechte topgevels met muizentanden en pinakels, drie traveeën per top, kelderdeurtjes onder rondbogen, stoep met bordes en trap. Gezien, verdeling over de twee toppen geschat |
| `ok4-voor` | 0014100010947908 | 4, 4a–c (Mepschengasthuis) | Rijksmonument 18647. Beige gepleisterd, zeven traveeën, gootlijst met acht voluutconsoles, omlijste ingang met stichtingssteen (geel vlak, zonder tekst), muurankers, hoog zwart dak met schoorstenen. Gezien |
| `ok5-voor` | 0014100010920491 | 5 | Rijksmonument 18644. Donkerrode baksteen, vijf traveeën, ontlastingsbogen met visgraatveld, crème rococotrommels, klokgevel met drie vensters, veel ankers. Gezien (frontaal) |
| `ok3-voor` | 0014100010930255 | 3, 3a | Gemeentelijk monument (1905, art nouveau). Lichte verblendsteen met rode banden, witte houten erker, hoefijzerboog met rood-witte boogstenen, zwarte winkelpui met schuine kap. **Grotendeels geschat** (alleen schuin gezien) |

Er staan geen opschriften op de gevels; de stichtingssteen van het gasthuis is een effen geel vlak.

## Bronnen

De referentiebeelden staan alleen in `.cache/panden/oude-kijk-in-t-jatstraat-5/` (gitignored), nooit in het spel.

**Mapillary** (CC BY-SA 4.0):
- [256166496255168](https://www.mapillary.com/app/?pKey=256166496255168&focus=photo): 2020-06-22, naar het zuiden; 5 en 3 links, 4 rechts. Standpunt 1.
- [234056155146482](https://www.mapillary.com/app/?pKey=234056155146482&focus=photo): 2020-05-24, naar het noorden; 6 met de stoep. Standpunt 2.
- [1142185682922770](https://www.mapillary.com/app/?pKey=1142185682922770&focus=photo): 2020-05-09, naar het zuiden langs 8. Standpunt 3.
- [1624806497730075](https://www.mapillary.com/app/?pKey=1624806497730075&focus=photo): 2020-05-24, huisnummer 1 en de erker van 3.
- Verder bekeken: de reeksen van 2020-05-09 en 2020-05-24 tussen z = 80 en 150, 947343542749128, 808984540017681,
  1339686556414641, 117251363921072 en 917966722377562.

**Wikimedia Commons** (licentie per foto):

| Foto | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Groningen Oude Kijk in 't Jatstraat 5.JPG](https://commons.wikimedia.org/wiki/File:Groningen_Oude_Kijk_in_%27t_Jatstraat_5.JPG) | 5 frontaal. Standpunt 4 | CWKramer, 2010 | CC BY-SA 3.0 nl |
| [Groningen Oude Kijk in 't Jatstraat 10.JPG](https://commons.wikimedia.org/wiki/File:Groningen_Oude_Kijk_in_%27t_Jatstraat_10.JPG) | 10 met 8 en 12 (huisnummer 12). Standpunt 5 | CWKramer, 2010 | CC BY-SA 3.0 nl |
| [Groningen Oude Kijk in 't Jatstraat 8.jpg](https://commons.wikimedia.org/wiki/File:Groningen_Oude_Kijk_in_%27t_Jatstraat_8.jpg) | 8, gerectificeerd voor de maten | CWKramer, 2010 | CC BY-SA 3.0 nl |
| [Hinckaertshuis.jpg](https://commons.wikimedia.org/wiki/File:Hinckaertshuis.jpg) | 6 vanuit het zuiden | ZanderZ, 2010 | CC BY-SA 3.0 |
| [Mepschengasthuis.jpg](https://commons.wikimedia.org/wiki/File:Mepschengasthuis.jpg) | 4, gerectificeerd voor de maten | ZanderZ, 2010 | CC BY-SA 3.0 |
| [Mepschengasthuis Groningen.jpg](https://commons.wikimedia.org/wiki/File:Mepschengasthuis_Groningen.jpg) | Stichtingssteen (kleur) | Gouwenaar, 2011 | CC0 |
| [Overzicht voorgevels … 20365381 – RCE](https://commons.wikimedia.org/wiki/File:Overzicht_voorgevels_-_Groningen_-_20365381_-_RCE.jpg) | 4 en 6, huisnummer 4 | IJsbrand Heins (RCE), 1998 | CC BY-SA 4.0 |
| [Voorgevels … 20094180 – RCE](https://commons.wikimedia.org/wiki/File:Voorgevels_-_Groningen_-_20094180_-_RCE.jpg) | 8 en 10, alleen ter vergelijking | A. J. van der Wal (RCE), 1966 | CC BY-SA 4.0 |
| [Oude Kijk in 't Jatstraat, Groningen 1231.jpg](https://commons.wikimedia.org/wiki/File:Oude_Kijk_in_%27t_Jatstraat,_Groningen_1231.jpg) | Straatbeeld vanuit het zuiden | C messier | CC BY-SA 4.0 |

Ook gedownload, niet gebruikt: RCE 20094174 (1966), 20094175 (1971), 20094176 (1967), 20094177 (1967), alle CC BY-SA 4.0.

**RCE-monumentomschrijvingen**: 486114 (10), 18649 (8), 18648 (6), 18647 (4), 18644 (5).

## Maten: gezien vs geschat

- **10 (gezien).** Foto 10.JPG gerectificeerd op 6,22 m breed en een kroonlijst op 11,0 m. Pui tot 4,95 m,
  vensters 5,25–7,2 en 8,6–10,35 m (assen op 1,35 / 3,0 / 4,75 m), kroonlijst 11,05–11,55 m.
- **8 (gezien).** Foto 8.jpg gerectificeerd op 11,81 m en een gootlijst op 8,8 m (3D BAG). Pui tot 4,75 m met lijst,
  vensters 5,25–7,85 m (assen om de 1,2 m vanaf 0,95 m), gootlijst 8,4–9,05 m. Etalage 0,45–4,45 m, poort 4,55–5,95 m,
  deur 6,95–7,65 m, vensters 8,4–9,4 en 9,95–10,95 m.
- **6 (gezien, verdeling geschat).** Hinckaertshuis.jpg en RCE 1998. De 3D BAG legt de kilgoot op 8 m vanaf de
  noordhoek, maar op de foto's zijn de toppen ongeveer even breed; de kilgoot staat op 7,0 m vanaf de zuidhoek.
  Schouders op 10,3 m, toppen 15,9 en 16,8 m (3D BAG: 15,8 en 17,2). Vensters 2,55–5,95 en 6,65–9,2 m. Een posetest op
  234056155146482 kwam niet onder 59 px rms: de deur ligt mogelijk ~1 m noordelijker en is mogelijk lager.
- **4 (gezien).** Mepschengasthuis.jpg gerectificeerd op 18,47 m en een goot op 8,0 m. Assen op 1,6 / 3,75 / 5,9 /
  8,5 / 11,05 / 13,7 / 16,4 m, deur op de derde as; vensters 0,55–3,5 en 4,85–7,0 m. Een posetest op 256166496255168
  (rms 20 px) geeft een goot van ~7,1 m; de goot op 8,0 m (3D BAG 8,2 m) is aangehouden.
- **5 (gezien).** 5.JPG (frontaal, schuin omhoog) geschaald op 7,21 m, met een lineair aflopende verticale schaal.
  Benedenvensters 0,85–3,8 m, visgraatbogen tot ~4,9 m, verdieping 5,15–7,95 m, trommels tot ~8,9 m, aanzet van de top
  9,45 m, top 13,3 m (3D BAG 13,1 m).
- **3 (geschat).** Alleen schuin gezien. Pui tot 3,9 m met schuine zwarte kap, erker 4,35–8,55 m, hoefijzerboog
  9,3–10,9 m, bovenkant 11,3 m (3D BAG 11,3 m).

## Standpunten

- Standpunt 1 en 2 zijn opgelost met de camerapose-solver (scratchpad `oude-kijk-in-t-jatstraat-5/solve.mjs`, met
  `sx −1` en een grens op roll en pitch). De SfM-poses van deze reeksen lagen 1,5–7 m naast de echte plek, sommige
  in een pand. Rms: standpunt 1 20 px, standpunt 2 59 px.
- Standpunt 3 is de SfM-pose met de hand verschoven.
- Standpunt 4 en 5 zijn Commons-foto's (staand, met grijze banden aangevuld tot 4:3). De pose is met de hand gezet.

```standpunten
1 foto:panden/oude-kijk-in-t-jatstraat-5/ref/256166496255168.jpg campos=-247.39,1.5,114.36 look=-242.34,1.99,122.98 fov=54.1
2 foto:panden/oude-kijk-in-t-jatstraat-5/ref/234056155146482.jpg campos=-246.86,1.5,116.5 look=-251.49,1.89,107.64 fov=54.3
3 mapillary:1142185682922770 dx=2.3 dz=-1.2
4 foto:panden/oude-kijk-in-t-jatstraat-5/ref/c11739280-43.jpg campos=-247.3,1.6,124.1 look=-239.45,5.85,118.81 fov=57
5 foto:panden/oude-kijk-in-t-jatstraat-5/ref/c11964256-43.jpg campos=-261.5,1.6,82.4 look=-265.54,4.9,88.99 fov=76
```

## Rondes

- **Ronde 1** (`ronde1/`, standpunten 1–5):
  - de BAG-indeling en de plaatsing zijn bevestigd;
  - de baksteen van 5 was te oranje;
  - het kelderdeurtje van 6 stond te ver naar het noorden;
  - standpunt 4 en 5 stonden te dichtbij.
- **Ronde 2** (`ronde2/`, standpunten 4 en 5):
  - 5 is donkerder, en de benedenverdieping en de verdieping zijn 0,25–0,3 m lager;
  - de camera's zijn bijgesteld;
  - 10 valt nu goed over de foto.
- **Ronde 3** (`ronde3/`, alle standpunten, met `&kerstmarkt=0`): standpunt 4 is verschoven, omdat er een object
  vóór de camera stond.

Wat nog verschilt:
- De rococotrommels van 5 zijn effen crème vlakken en geen reliëf.
- De verticale verdeling van 5 ligt in de overlay ~0,3 m te hoog (dat kan ook aan de pose liggen).
- 3 is geschat.
- Generatorburen in beeld: 9/7 aan de oostkant (rood-wit-blauw gestreept) en het hoekpand 1.

## Spawn-URL's

- 5, 3 en 4 (standpunt 1): `?campos=-247.39,1.5,114.36&look=-242.34,1.99,122.98&fov=54.1&date=2020-06-22&kerstmarkt=0`
- 6 met stoep (standpunt 2): `?campos=-246.86,1.5,116.5&look=-251.49,1.89,107.64&fov=54.3&date=2020-05-24&kerstmarkt=0`
- 10 en 8 (standpunt 5): `?campos=-261.5,1.6,82.4&look=-265.54,4.9,88.99&fov=76&kerstmarkt=0`
- Lopen: `?x=-248&z=114&kerstmarkt=0` (niet gecontroleerd op h of gebouwinval)
