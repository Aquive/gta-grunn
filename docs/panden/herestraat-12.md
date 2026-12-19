# Herestraat, plak 12 (1, 3, 5, 7, 6, 8 en 10)

Script `scripts/bake/herestraat-12.mjs` → `public/models/herestraat-12.glb`: acht knopen (`h1-voor`, `h1-noord`,
`h3-voor`, `h5-voor`, `h7-voor`, `h6-voor`, `h8-voor`, `h10-voor`), 22 102 driehoeken, 1 587 kB. Geen nieuwe
materialen, dus geen extra draw calls (niet apart gemeten met `?stats=1`). Laatste plak van de Herestraat; het
straatdek is in plak 1 vastgelegd (`docs/straatdek.md`) en hier niet aangeraakt.

| pleister | schrijnwerk | neon | ijzer | baksteen | steenplaat | glas | natuursteen | dak |
|---|---|---|---|---|---|---|---|---|
| 7531 | 6268 | 4150 | 3180 | 503 | 288 | 142 | 24 | 16 |

Het zwaarst zijn de gietijzeren hekken van 1 (ijzer) en de letters van de naambalk van 7 (neon).

## BAG ↔ gevel (gecontroleerd)

De straatref-spec had voor 3, 4/6, 8 en 10 alleen geschatte rijen en noemde 927651 "Herestraat 4". Mapillary heeft
hier niets bruikbaars (de beelden op Tussen beide Markten kijken van de panden weg).

- **OSM-winkels in de footprints:** 916228 koffiebar (1), 916230 sieraden (3), 958780 sneakers (5), 944511 café (7),
  955937 juwelier (4), 927651 snackbar (6), 913493 sieraden (8), 948908 jeans (10).
- **Huisnummers:** "10" op de penant rechts van de etalage van 10, "8" op de penant tussen 8 en 10 (Commons 2023).
  De Hardscarf-foto "Herestraat 4" (2014) toont de juwelier, dus 955937 = 4 en 927651 = 6 (straatref-spec fout).
- **Adressen BAG:** 958780 heeft de adressen 5 en 7; de winkelpui van het rijksmonument 485767 ("Herestraat 5-7")
  staat op de grens: onderdoorgang Koude Gat en gebogen etalage op 944511, de deur met "TELEPH. No 1733" in 958780.
  944511 stond in geen enkele plak en is meegenomen om die pui.
- **Hoekfoto 2010:** de pose (rms 11 px) legt de hoek, de zuidhoek van de Herestraatgevel en de westhoek van de
  noordgevel op de BAG-hoeken; vijf traveeën langs de Herestraat, drie op de noordgevel, zoals de RCE-omschrijving.
- **Rand van de hoekfoto en straatbeeld 2012:** links van 1 de donkere baksteen met de rondboogloggia (3), daarnaast
  de smalle witte gevel (5).

Gaten: geen (de BAG-grenzen vallen samen). Hoekpand **38** ligt niet in of naast deze plak.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h1-voor` | 0014100010916228 | 1 (Herestraatgevel, 14,8 m) | Wit stucwerk, vijf traveeën, vensters met architraaf, erker met balkon voor de middentravee en fronton erboven, gebosseerde hoeken, bakgoot op consoles, houten balustrade; houten pui met twee etalages, portiek in het midden, stucpenanten met consoles en zwart granieten voet, cordonlijst met tandlijst en gietijzeren hek. Verdeling en hoogtes **gezien** (2010); pui-indeling deels **geschat** (2023 alleen schuin) |
| `h1-noord` | 0014100010916228 | 1 (noordgevel, 6,0 m) | Idem, drie traveeën, één brede etalage met bovenlichten. **Gezien** (2010) |
| `h3-voor` | 0014100010916230 | 3 | Donkere grijsbruine baksteen, breed driedelig venster, hoge rondboogloggia met hek, getrapte fries, borstwering; zwarte fascia (opschrift: zie *Opschriften*). **Gezien** schuin (2010, 2012), maten teruggeprojecteerd |
| `h5-voor` | 0014100010958780 | 5 | Wit pleister, één venster, houten bovenbouw met drie raampjes onder een overstek, hogere witte muur erachter; pui: mahonie deur en naambalk van de pui van 7, rechts een donkere winkelpui (opschrift: zie *Opschriften*). Grotendeels **geschat** (alleen ver weg en aan de fotorand gezien) |
| `h7-voor` | 0014100010944511 | 7 | Mahoniehouten winkelpui 1912: onderdoorgang Koude Gat, gebogen etalage op zwart basement, messing roeden, naambalk zwart glas met gouden letters ("SCHOENENMAGAZIJN"; de firmanaam is weggelaten); wit pleister met paren draairamen. Pui en eerste laag **gezien** (2010 frontaal), tweede laag en dak **geschat** |
| `h6-voor` | 0014100010927651 | 6 | Glad wit pleister, twee assen, drie lagen, kroonlijst; donkere pui (opschrift: zie *Opschriften*). Rand **gezien** (2014, 2023), grotendeels **geschat** |
| `h8-voor` | 0014100010913493 | 8 | Lichte verticale beplating met een band vierkante ramen, zwarte luifelbalk, lichte etalage (opschrift: zie *Opschriften*). Pui **gezien** (2023), bovenbouw **geschat** |
| `h10-voor` | 0014100010948908 | 10 | Idem met zwarte kozijnen, zwarte penant met huisnummer 10, rode letters (opschrift: zie *Opschriften*). Pui en onderste beplating **gezien** (2023), ramenband en bovenkant **geschat** |

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): PANDORA (OSM), het historische opschrift SCHOENENMAGAZIJN · FIRMA K.T. MEIER · TELEPH. No 1733 (goud), RICHIE
SNEAKERS (OSM), LA BAMBA 2.0 (OSM), SWAROVSKI met zwaan en Levi's met batwing en uithangbord.

### Niet gebakken

- Hoekpand **38** (Herestraat/Hoogstraatje) ligt ver ten zuiden van deze plak.
- **4** (955937) en de hoek **2** (934647) horen bij `p-grote-markt-1`; **9** (944529) bij `p-koude-gat-1`.

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-12/` (gitignored) en komen nooit in het spel. Commons-bestandsnamen
noemen soms winkelnamen, daarom als pagina-id.

| Foto (pagina-id) | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 11792470](https://commons.wikimedia.org/?curid=11792470) | 1 vanaf de Grote Markt (beide gevels), rand van 3 en 5. Standpunt 1, maten | CWKramer, 2010 | CC BY-SA 3.0 nl |
| [Commons 11949722](https://commons.wikimedia.org/?curid=11949722) | Pui van 7/5 met de onderdoorgang, frontaal. Standpunt 2, maten | CWKramer, 2010 | CC BY-SA 3.0 nl |
| [Commons 127651596](https://commons.wikimedia.org/?curid=127651596), [127651597](https://commons.wikimedia.org/?curid=127651597) | 8 en 10 (pui, beplating), rand van 6. Standpunt 3 | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |
| [Commons 19014380](https://commons.wikimedia.org/?curid=19014380) | Straatbeeld naar het zuiden: pui van 1, 3, 5, oostwand 4–10 schuin. Standpunt 4 | Rickazio, 2012-04-08 | CC BY-SA 3.0 |
| [Commons 127651910](https://commons.wikimedia.org/?curid=127651910), [127651911](https://commons.wikimedia.org/?curid=127651911) | Pui van 1 (penanten, portiek; alleen gekeken) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |
| [Commons 32175905](https://commons.wikimedia.org/?curid=32175905), [127651845](https://commons.wikimedia.org/?curid=127651845), [127651846](https://commons.wikimedia.org/?curid=127651846) | 4 met de rand van 6 (alleen gekeken) | Hardscarf 2014-04-11 (CC BY-SA 3.0 nl); Donald Trung Quoc Don 2023 (CC BY-SA 4.0) | zie maker |
| RCE 485759 en 485767 | Omschrijvingen (traveeën, pui, erker, balustrade; winkelpui 1912) | monumentenregister | feiten |

Bekeken maar niet gebruikt: Mapillary op Tussen beide Markten (13 beelden, kijken weg), Commons 11792394, 56593934,
195991758 (andere gevels), historische foto's 204736445 (1922) en 204751737 (1913–1918).

## Maten: gezien vs geschat

- **Breedtes** uit de BAG: 1 14,76 + 5,99; 3 4,83; 5 3,18; 7 6,98; 6 4,12; 8 4,16; 10 6,49.
- **1** (terugprojectie op de solverpose, ± 0,3 m): bovenkant muur 14,25 (consoles/bakgoot tot 15,15, balustrade
  tot 16,05; 3D BAG 16,1); vensters tweede verdieping 10,45–13,05, eerste verdieping tot 9,1 (onderkant achter het
  hek, 7,2 aangenomen); erker 7,0–10,15; cordonlijst 5,85–6,45, hek tot 7,25; bovenlichten 3,3–4,9. Assen langs de
  Herestraat 1,94/4,57/7,29/10,3/12,3 m vanaf de hoek → symmetrisch 2,55 m gezet; noordgevel 1,13/2,69/4,26.
  Penanten 1,0 m en portiek 2,2 m **geschat** uit de schuine foto van 2023 (pose niet eenduidig).
- **3:** fascia 2,45–3,41; venster 4,25–6,34; loggia 7,09 tot de boog 9,36; borstwering tot 10,95 (3D BAG 10,7).
- **7** (pose met vaste fov 42,5°, de grens 7|5 op de deur aangenomen): naambalk 3,85–4,65 (zwart glas 3,97–4,32),
  etalage tot 3,85, basement 0,9; draairamen 4,7–6,3. Tweede laag, goot 7,9 en dak (3D BAG 9,7) **geschat**.
- **5:** venster 4,7–6,3, bovenbouw 6,8–8,7 met raampjes 7,1–7,85 (terugprojectie van ver, ± 0,5 m); de 3D-BAG-hoogte
  17,3 hoort bij een achterhuis; de muur erachter tot 10 m is **geschat**.
- **8/10** (pose met aangenomen fov 46°): luifelbalk 3,26–3,82 (8) en 3,26–4,15 (10); ramenband 7,0–8,2 en
  10,0–11,2 en bovenkant 13,9 **geschat** (3D BAG 14,1–14,2).
- **6:** vensters 1e laag 4,75–6,3 (teruggeprojecteerd, ± 0,4 m), rest **geschat**; 3D BAG 13,86.

## Standpunten

1 en 4 met de solver uit BAG-hoeken (rms 11 en 8 px); 2 met vaste fov (rms 12 px); 3 met aangenomen fov (rms 11 px).
De staande en de 16:9-foto zijn met grijze banden op 4:3 gebracht.

```standpunten
1 foto:panden/herestraat-12/ref/p1.jpg campos=12.83,1.11,135.53 look=10.78,2.98,145.13 up=0.075,0.982,-0.175 fov=43.7
2 foto:panden/herestraat-12/ref/p7.jpg campos=24.61,2.32,179.34 look=15.57,2.90,183.59 up=0.055,0.998,-0.020 fov=42.5
3 foto:panden/herestraat-12/ref/p10.jpg campos=24.52,2.27,191.10 look=29.83,3.48,182.72 up=-0.059,0.993,0.106 fov=59.0
4 foto:panden/herestraat-12/ref/p12.jpg campos=9.34,1.27,164.09 look=15.50,3.01,171.78 up=-0.079,0.984,-0.159 fov=73.5
```

## Rondes

- **Ronde 1** (`ronde1/`, met kerstmarkt): eerste versie. Standpunt 1 grotendeels achter terrasparasols; 7: naambalk
  te hoog en te dik, de onderdoorgang dicht (de BAG-schil van 944511 loopt over het Koude Gat); 8/10: beplating met
  steenplaatvoegen en donkere strepen.
- **Ronde 2** (`ronde2/`, `&kerstmarkt=0`): naambalk 7 lager, doorgang als donkere tunnelwand met lichte boog,
  beplating als pleister met ondiepe latten, luifelbalk 10 hoger.
- **Ronde 3** (`ronde3/`): naambalk 3,85–4,65, draairamen lager; penanten van 1 breder (1,0 m), portiek 2,2 m;
  standpunt 4 (straatbeeld 2012) toegevoegd.
- **Ronde 4** (`ronde4/`): luifelbalk van 10 tot 4,15 m (de hoge balk was 0,8 m te hoog).

Wat nog verschilt:
- Standpunt 1: de terrassen op de Grote Markt (parasols) staan voor de pui van 1; alleen de bovenbouw is te vergelijken
  (kroonlijst, balustrade en traveeën vallen erop).
- De onderdoorgang Koude Gat is niet echt open: de BAG-schil van 944511 sluit hem; het model tekent een tunnelwand.
- Over 9 en 7 loopt een donkere balk op ~3,3 m die niet uit dit model komt (generatoronderdeel van een buurpand).
- 6 lijkt in het spel breder dan op de foto van 2023 (de beplating begint daar ~0,5 m eerder).
- Etalages renderen licht (kamer-shader), zelfde punt als vorige plakken.

## Spawn-URL's

- 1 vanaf de Grote Markt: `?campos=12.83,1.11,135.53&look=10.78,2.98,145.13&fov=44&kerstmarkt=0`
- 7/5 (pui Koude Gat): `?campos=24.61,2.32,179.34&look=15.57,2.90,183.59&fov=43&kerstmarkt=0`
- 8/10: `?campos=24.52,2.27,191.10&look=29.83,3.48,182.72&fov=59&kerstmarkt=0`
- Straat naar het zuiden: `?campos=9.34,1.27,164.09&look=15.50,3.01,171.78&fov=74&kerstmarkt=0`
- Lopen: `?x=16&z=172&kerstmarkt=0` (niet gecontroleerd op gebouwinval)

**Echte namen ronde 2 (2026-12-19):** naamcontrole (foto vs OSM), gezien/geschat per naam: tabel *Echte namen, ronde 2* in `docs/panden.md`.
