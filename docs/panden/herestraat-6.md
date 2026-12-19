# Herestraat, plak 6 (50, 52 en 54; 46, 48 en 57 niet gebakken)

Script `scripts/bake/herestraat-6.mjs` → `public/models/herestraat-6.glb`: drie knopen, 10 145 driehoeken, 666 kB.
Er zijn geen nieuwe materialen, dus er komen geen draw calls bij (niet apart gemeten met `?stats=1`). De werkwijze staat
in `docs/panden.md`. Het straatdek is in plak 1 vastgelegd (`docs/straatdek.md`); hier is het niet aangeraakt.

| pleister | schrijnwerk | glas | natuursteen | neon | ijzer | steenplaat | baksteen | dak |
|---|---|---|---|---|---|---|---|---|
| 3907 | 2616 | 136 | 1776 | 919 | 684 | 84 | 10 | 13 |

## BAG ↔ gevel (gecontroleerd)

De straatref-spec had voor 46, 48, 50, 54 en 57 geschatte rijen; alleen 52 had een RCE-omschrijving. Mapillary heeft
hier één beeld uit 2012 zonder bruikbare afbeelding. De indeling is gecontroleerd met:

- **OSM-winkels per BAG-blok:** juwelier in 918579 (46), kleding in 904570 (48), kleding in 946981 (50), fastfood én
  een jeanswinkel in 939702 (52: de twee puien onder één gevel, zoals op de foto), kleding in 918580 (54) en een groot
  kledingwarenhuis in 904348 (57, westwand);
- **Commons-categorie "Hotel Willems (Groningen)"** (52) en RCE 485785: zeven traveeën over de volle BAG-breedte van
  14,60 m;
- **buren aan de fotoranden:** op beide foto's van 52 links de witte rondboogvensters van 50 en rechts de gele baksteen
  van 54; op de foto van 56 (plak 5) links de gele baksteen, de witte stenen pui en de rand van de glazen erker van 54;
- **foto 2004** (Fruggo): de oostwand vanaf 67 naar het noorden: 58, 56, de glazen erker van 54, de balustrade van 52
  en het lagere witte pand 50.

Geen afwijkingen van de BAG gevonden. De BAG-hoeken 50|52 en 52|54 vallen samen: geen strookknopen nodig.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h50-voor` | 0014100010946981 | 50; Gelkingestraat 31 | Gemeentelijk monument (Eclecticisme). Wit pleister, drie assen: rondboogvensters met sierkuif (1e) en profielboog (2e), kroonlijst, dakkapel; lichtgrijze pui met beige luifelband. Twee assen op de rand van de foto's van 52: stijl en kleur **gezien**, maten en de noordas **geschat** |
| `h52-voor` | 0014100010939702 | 52, 52-1, 52-B; Gelkingestraat 39 | Rijksmonument, voormalig Hotel Willems (1892, P.M.A. Huurman). Crème stucwerk met schijnvoegen, zeven traveeën, okergele kozijnen, risalerende 2e en 6e travee met balkondeur en kuif, cordonlijsten, mezzanine, okergele kroonlijst met consoles, witte balustrade met penanten; twee uitkragende balkons; twee puien (donkergroen met lattenband en BURGERS; zwart met rode bordkast en JEANS), grijze stenen band en penant. **Gezien** (frontaal en schuin) |
| `h54-voor` | 0014100010918580 | 54 | Lichtgele baksteen met een glazen erker (donkerblauwe stijlen) over de bovenbouw, hoger dan de balustrade van 52; witte natuursteen pui met grote etalage, op de zuidpijler tot ~6,4 m; zwart verticaal bord zonder tekst. Randen **gezien**, erker en hoogtes **geschat** |

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): McDonald's (witte letters en groen bord met gele M), .SCORE op de rode bordkast en het uithangbord SUPERSTAR (2010).

### Niet gebakken (geen bruikbare foto)

- **Herestraat 46** (0014100010918579, beeldondersteunend, "Nieuwe zakelijkheid elementen") en **48**
  (0014100010904570, BAG 1989): geen Commons- of Mapillary-beeld; de RCE-overzichten uit 1980 zijn te oud.
- **Herestraat 57** (0014100010904348, ook Pelsterstraat 24, beeldondersteunend, zakelijk-traditioneel; gevel van
  ~29 m aan de westwand): alleen ver weg en schuin op de foto uit 2004 (grijs blok met vlaggen op het dak). Een
  frontale of schuine foto vanaf de oostwand is nodig.

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-6/` (gitignored) en komen nooit in het spel.

**Wikimedia Commons**:

| Foto | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Herenstraat52 Groningen.jpg](https://commons.wikimedia.org/wiki/File:Herenstraat52_Groningen.jpg) | 52 frontaal, perspectiefgecorrigeerd, zonder pui; randen van 50 en 54. Standpunt 2 | Gouwenaar, 2012-08-27 | CC0 |
| [Groningen Herestraat 52.JPG](https://commons.wikimedia.org/wiki/File:Groningen_Herestraat_52.JPG) | 52 schuin van het zuiden met de pui; randen van 50 en 54. Standpunt 1 | CWKramer, 2010 | CC BY-SA 3.0 nl |
| [Groningen - Herestraat 56.jpg](https://commons.wikimedia.org/wiki/File:Groningen_-_Herestraat_56.jpg) | Zuidrand van 54. Standpunt 3 (uit plak 5) | Hardscarf, 2014-04-11 | CC BY-SA 3.0 nl |
| [Herestraat Groningen.JPG](https://commons.wikimedia.org/wiki/File:Herestraat_Groningen.JPG) | Straatbeeld naar het noorden: silhouet van 54, 52, 50 en 57 (alleen gekeken) | Fruggo, 2004-08 | CC BY 1.0 |
| [Herestraat Groningen ter hoogte van juwelier Brugsma (1920-1930)](https://commons.wikimedia.org/wiki/File:Herestraat_Groningen_ter_hoogte_van_juwelier_Brugsma_(1920-1930)_NL-GnGRA_1785_1202.jpg) | Hotel Willems historisch (alleen gekeken) | Piet Kramer, 1920–1930 | Publiek domein |

Bekeken maar niet bruikbaar: de RCE-overzichten van de Herestraat uit 1980 (CC BY-SA 4.0; panden sindsdien
vernieuwd), de feestverlichtingsfoto's (2016) en de Koningsdagfoto's (2018) van Donald Trung (ander deel of alleen
de pui).

## Maten: gezien vs geschat

- **Breedtes** uit de BAG: 50 6,67; 52 14,60; 54 7,43 m.
- **52:** de frontale foto is perspectiefgecorrigeerd; geschaald op de BAG-breedte (74 px/m, horizontaal en verticaal
  gelijk). De pui staat niet op die foto: de hoogte tot de onderkant van de ramen op de 1e verdieping (4,7 m) komt uit
  een projectieve fit langs de zuidrand van de schuine foto (vier bekende hoogtes uit de frontale foto). Hoogtes:
  pui 4,45; ramen 4,7–7,2, 8,2–10,55 en 11,75–13,05 (mezzanine); fries 13,3–14,45; bakgoot 14,9; balustrade 16,05
  (± 0,3 m). De 3D BAG geeft 12,8 m: dat is het lagere achterhuis; de RCE noemt het pand "boven zijn omgeving
  uitstekend". De asassen liggen ~0,3 m links van het BAG-midden (afgelezen in ronde 2).
- **50 en 54:** grotendeels geschat (assen, verdiepingshoogtes, erker); kleuren en type gezien.

## Standpunten

- 1: de schuine foto van 52 (2010), aangevuld tot 4:3. Pose met de solver (`scratchpad/herestraat-6/solve3.mjs`,
  kopie van de solver van plak 5): rms 63 px op 3264 px, camera laag (0,85 m); alleen een grove controle.
- 2: de frontale foto (2012): camera 11 m voor de gevel op de hoogte van het fotomidden (9,84 m), pitch 0, vfov
  62,2° (beeldhoogte 13,27 m). Dit is het hoofdstandpunt.
- 3: het standpunt van 56 uit plak 5 (zuidrand van 54).

```standpunten
1 foto:panden/herestraat-6/ref/p52s.jpg campos=90.91,0.85,347.01 look=93.87,3.77,337.91 up=-0.109,0.956,0.272 fov=45.3
2 foto:panden/herestraat-6/ref/p52f.jpg campos=85.69,9.84,331.32 look=95.79,9.84,326.95 fov=62.2
3 foto:panden/herestraat-6/ref/p56.jpg campos=88.58,2.24,339.21 look=98.26,4.69,339.81 up=-0.248,0.968,0.046 fov=52.4
```

## Rondes

- **Ronde 1** (`ronde1/`): eerste versie. Breedte en verdiepingshoogtes van 52 vallen op de frontale foto. De 2e en 6e
  as ontbraken (het risalietblok dekte de ramen af); de erker van 54 stond te ver naar het noorden.
- **Ronde 2** (`ronde2/`): risalieten alleen nog als lisenen, wandkleur geler, erker van 54 naar de zuidpijler,
  witte steen op die pijler tot ~6,4 m.
- **Ronde 3** (`ronde3/`): asassen van 52 naar de foto verschoven (niet symmetrisch om het BAG-midden); alle drie
  standpunten.

Wat nog verschilt:
- De kuiven boven de balkondeuren en het stucornament van de risalieten zijn eenvoudiger dan op de foto.
- Standpunt 1 staat niet precies (pose-rms 63 px); de pui-hoogte heeft daardoor ± 0,3 m onzekerheid.
- Etalages renderen licht (etalage-shader).
- 50 en 54 zijn grotendeels geschat; 46, 48 en 57 blijven generator.

## Spawn-URL's

- 52 frontaal: `?campos=85.69,9.84,331.32&look=95.79,9.84,326.95&fov=62&kerstmarkt=0`
- 52 en 54 vanaf het zuiden: `?campos=90.9,1.6,347.0&look=93.9,4.4,337.9&fov=60&kerstmarkt=0`
- 50 en 52 vanaf het noorden: `?campos=88.0,1.6,310.0&look=95.0,5.0,322.0&fov=60&kerstmarkt=0`
- Lopen: `?x=90&z=326&kerstmarkt=0` (niet gecontroleerd op gebouwinval)

**Echte namen ronde 2 (2026-12-19):** naamcontrole (foto vs OSM), gezien/geschat per naam: tabel *Echte namen, ronde 2* in `docs/panden.md`.
