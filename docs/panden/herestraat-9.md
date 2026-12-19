# Herestraat, plak 9 (37, 35, 33, 26, 32 en 34)

Script `scripts/bake/herestraat-9.mjs` → `public/models/herestraat-9.glb`: zeven knopen (`h37-voor`, `h35-strook`,
`h35-voor`, `h33-voor`, `h26-voor`, `h32-voor`, `h34-voor`), 9 701 driehoeken, 721 kB. Geen nieuwe materialen, dus geen
extra draw calls (niet apart gemeten met `?stats=1`). Het straatdek is in plak 1 vastgelegd (`docs/straatdek.md`); hier
niet aangeraakt.

| schrijnwerk | pleister | neon | ijzer | baksteen | natuursteen | steenplaat | glas | dak |
|---|---|---|---|---|---|---|---|---|
| 3716 | 2468 | 2039 | 540 | 318 | 266 | 240 | 90 | 24 |

## BAG ↔ gevel (gecontroleerd)

De straatref-spec had voor alle zes panden geschatte rijen; Mapillary heeft hier niets. De indeling is gecontroleerd met:

- **OSM-winkels per BAG-blok:** 924804 kleding (37), 931893 kleding (35), 917797 kleding (33), 934652 beenmode (32),
  906552 lingerie (34), 955946 kleding (26). Dezelfde winkelsoorten staan op de foto's van 2023 op de verwachte plek.
- **Huisnummers op de foto's:** "37" op de penant links van 35 (Commons 2014), "34" op de penant van 34 (Commons 2023).
  Commons-categorie "Café Suisse" en de RCE-omschrijving (485779) bevestigen 26.
- **Buren aan de fotoranden:** 37 ligt tussen het rode baksteenpand 39 (plak 8) en het witte 35; 33 is de
  crèmekleurige stucgevel noordelijk van 35 (rand van de foto van 2014, schuin op die van 2023); 34 ligt tussen 32 en
  de zwarte pui van 36 (plak 8). Geen afwijkingen van de BAG; geen aanwijzing voor sloop of nieuwbouw.
- **Posetests:** foto 26 (rms 4 px), foto 34 (rms 13 px) en foto 37 (rms 14 px) met de solver op de BAG-hoeken.
  Op de foto van 34 lijkt de pui van 34 ~0,5 m breder dan de BAG-gevel (4,25 m; terugprojectie van de zuidpenant op
  s = 4,4–4,8). Dat kan ook een posefout zijn; niet aangepast.

Gaten: 37|35 (0,28 m) zit in `h35-strook` (zwarte penant, daarboven de gele baksteen van 37); 26|28 (0,14 m) is te
klein voor een strook; de andere grenzen vallen samen.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h37-voor` | 0014100010924804 | 37 | Gele baksteen, vier assen, wit gekozijnde vensters met roedenbovenlicht, witte gootlijst; beige pilasters en lijst, zwarte fascia met gouden letters (opschrift: zie *Opschriften*), zwarte glaspui, hangkast. Vensterhoogtes **gezien** (2014, frontaal), pui **gezien** (2023); goot **geschat** |
| `h35-strook` | 0014100010931893 | (gat 37\|35) | Zwarte penant (**gezien** 2014), daarboven gele baksteen |
| `h35-voor` | 0014100010931893 | 35 | Wit gepleisterd, drie assen, stenen band, kroonlijst; zwarte pui met wit bord en rode letters (opschrift: zie *Opschriften*). **Gezien** (2014, frontaal, perspectiefgecorrigeerd). De 3D-BAG-hoogte 3,6 m hoort bij het achterhuis; de gevel is ~10,1 m |
| `h33-voor` | 0014100010917797 | 33 (ook Pelsterstraat 4) | Crèmekleurige stucgevel, drie assen met omlijsting en kuif, balkonhekjes, zware kroonlijst; donkere pui (opschrift: zie *Opschriften*). Zuidelijke as tot 10,6 m **gezien** (2014); de rest schuin gezien (2023): kroonlijst en noordelijke assen **geschat** |
| `h26-voor` | 0014100010955946 | 26 | Rode baksteen met witte stucomlijstingen en speklagen, tussenverdieping, fries met segmentfronton, balkon met smeedijzeren hek, kroonlijst, leien mansarde; natuurstenen pui (opschrift: zie *Opschriften*). **Gezien** (2010, frontaal opwaarts; pose met de solver, camerahoogte 1,5 m aangenomen, hoogtes ± 0,5 m). De 3D BAG (8,9 m) is het achterhuis; de gevel is ~14 m |
| `h32-voor` | 0014100010934652 | 32 | Baksteen, twee smalle hoge vensters met puntvormige borstwering, zwarte pui (opschrift: zie *Opschriften*). Pui en eerste verdieping **schuin gezien** (2023); goot **geschat** (BAG 8,6) |
| `h34-voor` | 0014100010906552 | 34 | Grijze natuurstenen pui tot ~5,3 m (opschrift: zie *Opschriften*), baksteen met twee hoge vensters in olijfgele omlijstingen. Pui **gezien** (2023), bovenbouw grotendeels **geschat** |

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): PME LEGEND (goud), steps (rood), NEW CVLTR (OSM), LADY STING met rood bord NETWORK OF BRANDS, CALZEDONIA, intimissimi (Italian lingerie).

### Niet gebakken

- **Achtergevel van 33 aan de Pelsterstraat** (Pelsterstraat 4, westkant van het diepe BAG-blok 917797): geen foto.

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-9/` (gitignored) en komen nooit in het spel. Commons-bestandsnamen
noemen soms winkelnamen, daarom als pagina-id.

| Foto (pagina-id) | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 31539889](https://commons.wikimedia.org/?curid=31539889) | 35 frontaal, perspectiefgecorrigeerd; randen van 37 (huisnummer) en 33. Standpunt 1, maten | Hardscarf, 2014-03-02 | CC BY-SA 3.0 nl |
| [Commons 11949667](https://commons.wikimedia.org/?curid=11949667) | 26 frontaal opwaarts. Standpunt 2, maten (solver) | CWKramer, 2010 | CC BY-SA 3.0 nl |
| [Commons 127651141](https://commons.wikimedia.org/?curid=127651141) | 34 (huisnummer) en 32 schuin. Standpunt 3 (solver) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |
| [Commons 127651142](https://commons.wikimedia.org/?curid=127651142) | Pui en eerste verdieping van 34 (alleen gekeken) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |
| [Commons 127651013](https://commons.wikimedia.org/?curid=127651013) | 37, 35 en 33 schuin vanaf het zuiden. Standpunt 4 (solver) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |
| [Commons 127651014](https://commons.wikimedia.org/?curid=127651014) | 37 en 35 (staand; assen van 37) (alleen gekeken) | Donald Trung Quoc Don, 2023-01-03 | CC BY-SA 4.0 |

Bekeken maar niet gebruikt: RCE-overzichten 1966–1980 (te oud), de Café Suisse-foto's uit 1925–1937 en avondfoto's
(2016–2017).

## Maten: gezien vs geschat

- **Breedtes** uit de BAG: 37 8,19; 35 4,97; 33 5,91; 26 6,40; 32 4,61; 34 4,25; gat 37|35 0,27 m.
- **35 en 37:** foto 2014 geschaald op de BAG-breedte van 35 (585 px = 5,0 m, 116 px/m): 35 pui 0–4,41, band 4,41–5,13,
  ramen 5,34–7,63 en 8,1–8,9, kroonlijst 9,6–10,1; 37 ramen 5,52–7,59 en 8,88–10,56. ± 0,2 m.
- **33:** zuidelijke as van dezelfde foto (venster 5,25–7,63, tweede verdieping vanaf 8,75); boven 10,6 m geschat.
- **26:** pose `scratchpad/herestraat-9/s26.json` (fov 52,7° uit de EXIF, h = 1,5 m vast), terugprojectie: pui-steen
  tot 4,25, fascia 4,34–4,66, ramen 5,56–7,37 / 7,76–8,45 / 9,86–12,17, kroonlijst 12,68–13,92.
- **32/34:** pose `s34.json` (fov uit de EXIF): pui van 32 tot ~4,2–4,4, steen van 34 tot ~5,0–5,3, glas ~3,45.
- **37 pui:** pose `s37.json`: lijst tot 5,45, fascia vanaf 4,1.
- **Geschat:** goot van 37, kroonlijst en tweede verdieping van 33, bovenbouw van 32 en 34.

## Standpunten

- 1: frontale foto van 35 (2014), grijze banden tot 4:3; camera loodrecht op 9 m, op de beeldmiddenhoogte (5,1 m)
  zodat de verticalen recht blijven.
- 2: foto van 26 (2010), pose uit de solver.
- 3: foto van 34/32 (2023), pose uit de solver (rms 13 px).
- 4: foto van 37 vanaf het zuiden (2023), pose uit de solver (rms 14 px).

```standpunten
1 foto:panden/herestraat-9/ref/p35.jpg campos=57.85,5.12,249.44 look=49.70,5.12,253.25 fov=64.2
2 foto:panden/herestraat-9/ref/p26.jpg campos=45.09,1.50,243.48 look=53.53,5.41,239.81 up=-0.365,0.920,0.141 fov=52.7
3 foto:panden/herestraat-9/ref/p34.jpg campos=60.14,2.29,263.03 look=64.93,3.14,254.29 up=-0.045,0.996,0.072 fov=53.1
4 foto:panden/herestraat-9/ref/p37.jpg campos=60.41,2.30,263.73 look=51.63,4.17,259.33 up=0.123,0.978,0.170 fov=53.1
```

## Rondes

- **Ronde 1** (`ronde1/`): eerste versie. 35, 37 en 33 vallen op standpunt 1 vrijwel één-op-één; 26 goed op
  standpunt 2; standpunt 4 met de hand stond te dicht op de gevel.
- **Ronde 2** (`ronde2/`): witte stucplaat achter de hele vensterpartij van 26 (er zat baksteen tussen de vensters),
  balkon van 26 breder en het hek lager, pui van 34 donkerder, fascia van 37 hoger met een dunne lijst; standpunt 4
  met de solver.
- **Ronde 3** (`ronde3/`): hangkast van 37 hoger en groter.

Wat nog verschilt:
- Op de foto van 34 is de pui van 34 breder dan in het spel (pose of BAG, zie boven).
- De etalages renderen licht (etalage-shader); de ornamenten van 26 en 33 zijn vereenvoudigd.
- De puien van 35 en 33 zijn op de foto van 2014 anders dan nu; het model volgt 2023 waar die foto er is.

## Spawn-URL's

- 37-35-33 frontaal: `?campos=57.85,5.12,249.44&look=49.70,5.12,253.25&fov=64&kerstmarkt=0`
- 26: `?campos=45.6,1.6,243.2&look=53.53,5.41,239.81&fov=53&kerstmarkt=0`
- 32-34 vanaf het zuiden: `?campos=60.14,2.29,263.03&look=64.93,3.14,254.29&fov=53&kerstmarkt=0`
- 37 vanaf het zuiden: `?campos=60.41,2.30,263.73&look=51.63,4.17,259.33&fov=53&kerstmarkt=0`
- Lopen: `?x=57&z=250&kerstmarkt=0`

**Echte namen ronde 2 (2026-12-19):** naamcontrole (foto vs OSM), gezien/geschat per naam: tabel *Echte namen, ronde 2* in `docs/panden.md`.
