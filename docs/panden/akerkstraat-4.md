# Akerkstraat, plak 4: Grote Kromme Elleboog 16 (Van Erp), Akerkstraat 24/26 (Brussels Lof), 23, 25 en 27

Script `scripts/bake/akerkstraat-4.mjs` → `public/models/akerkstraat-4.glb`: vijf gevelknopen (`ak-gke16-voor`, `ak24-voor`, `ak23-voor`, `ak25-voor`, `ak27-voor`), 6,5k driehoeken (letters ±3,1k), 117 kB. Geen van de BAG-id's stond al in `placements.json`/`scripts/bake`.
Straat loopt noord–zuid (noord = Grote Kromme Elleboog). **Hoekpand 942205 (GKE 16):** de footprint is een lange vleugel langs de Grote Kromme Elleboog (38 m, noordzijde) met aan de oostkant een 6,30 m kop. De gevel is die oostkop (genormaal `[1, -0,03]`, kijkt de Akerkstraat in), de zuidmuur is gedeeld met 24/26 (BAG 928120) en de lange noordzijde ligt langs de Grote Kromme Elleboog (geen model: geen foto); de rechterbuur Dille & Kamille (GKE 14) is geen onderdeel van deze plak.

**Niet gebakken:** nr. 29 (BAG …956485, driehoekig perceeltje): geen bruikbare foto.
Bronnen: Wikimedia Commons File:Grote Kromme Elleboog 16.jpg (2017-03-11, CC BY-SA 4.0, bewolkt, 1920 px, 6 s pauze; coördinaten (-286,161) = het pand), Mapillary 336500354523948, 519085172581105, 283081413536804 (2020-07-08, iPhone, bewolkt). Geen Street View. (Commons 'Groningen A-Kerkstraat 2.JPG' is nr. 2: plak akst12.)

```standpunten
1 foto:panden/akerkstraat-4/ref/gke16-43.jpg campos=-271.0,1.7,151.5 look=-277.2,5.0,157.5 fov=55
2 mapillary:336500354523948
3 mapillary:519085172581105
4 mapillary:283081413536804
```

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron | Gezien / geschat |
|---|---|---|---|---|---|
| `ak-gke16-voor` | 0014100010942205 (GKE 16, 16a, 16b; 1550) | crème gestuct, drie lagen ochre omlijste ramen, rood-paarse gevelkroon, twee winkelramen met glas-in-lood, middendeur met rode pilasters, fries 'Distilleerderij', letters VAN ERP | 6,30 m | Commons GKE 16 (frontaal, 144 px/m) | gezien: assen, ramen, pui, kroon (hoogtes uit de foto); geschat: dakvorm, schoorsteen |
| `ak24-voor` | 0014100010928120 (24/26; 1870) | aubergine geschilderd stuc, witte kroonlijst/kozijnen, vijf hoge ramen, twee witte deuren, restaurantpui BRUSSELS LOF, dakkapel | 13,87 m | Mapillary 336500354523948, 519085172581105 | gezien: indeling; geschat: asafstanden (perspectief, ±0,4 m) |
| `ak23-voor` | 0014100010907049 (23; 1993) | crème nieuwbouw, ronde raam, geel/perzik omlijste ramen, ochre baksteen beneden | 5,41 m | Mapillary 283081413536804 | geschat: assen (±60° gezien) |
| `ak25-voor` | 0014100010907050 (25; 1650) | donkere bruine baksteen, donkerblauwe kozijnen, deur 'nr. 25' | 4,55 m | Mapillary 283081413536804 | geschat: assen en hoogtes |
| `ak27-voor` | 0014100010913994 (27; 1870) | taupe-grijze baksteen, oranje boogramen, zwarte kozijnen | 8,42 m | Mapillary 519085172581105 (alleen de rand) | grotendeels geschat |

Opschriften (echte namen, merk.mjs): VAN ERP (groen, neon) + Distilleerderij (gouden fries) en BRUSSELS LOF (goud, playfair), zoals op de foto's.

## Gemeten kleuren
| Pand | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| Van Erp muur | Commons GKE 16 (ProPhoto → sRGB, bewolkt) | 750,700,70,300 | bewolkt | geen (crème: geen wb) | **#d9d2c2** (vak 450,440,80,160: #caccc9, schaduw naast de dakrand) |
| Van Erp kroon / frame | idem | 480,215,300,14 / 540,435,10,70 | bewolkt | geen | **#7d4462** (rood-paars) / **#b29f8f** (geschat: bewolkt) |
| 24/26 muur | Mapillary 336500354523948 (bewolkt) | 1140,140,90,230 | bewolkt + wb | **692,620,14,250** (witte deurpost, zelfde licht; factoren 0,98/1,00/1,10) | **#6f6f7d** (zonder wb #706f77; 519085172581105 vak 1385,220,80,300 --wb 1472,700,20,400: #777988) |
| 23 pleister / baksteen | Mapillary 283081413536804 (bewolkt) | 800,110,110,160 / 760,700,45,250 | bewolkt | geen | **#c6bfad** / **#967e60** (geschat) |
| 25 baksteen | idem | 405,210,50,140 (pijler; plint 30,1030,230,120: #6d665c) | bewolkt | geen | **#847c75** (geschat) |
| 27 | geschat (tint van 25) | | | | #857c77 |
| rest (deuren, dak, goud, letters) | geschat | | | | |

Let op: op de bewolkte foto's meet de baksteen grijzig (voegen + camera) en wordt in de zonnige referentie `?date=2026-06-21` lichter/tan dan op de foto; dat is de bekende bewolkt-versus-zon-afwijking (docs/panden.md "Kleur kiezen"), niet bijgesteld.
