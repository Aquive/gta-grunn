# Kwinkenplein, plak 1

Script `scripts/bake/kwinkenplein-1.mjs` → `public/models/kwinkenplein-1.glb`: knopen `k1-west`, `k1-mid`, `k1-oost` (BAG 0014100010937257) en `k4-noord` (BAG 0014100010920496);
6568 driehoeken, 104 kB, zelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010937257 | Kwinkenplein 1-73 / Kreupelstraat 10-aa / Oude Ebbingestraat 17 (Bommen Berend, woonblok 1963, 20,6 m) | **gebakken**: alleen de zuidgevel aan het plein, drie delen (west 12,0 m, 0,55 m vooruitspringend middenstuk 4,5 m, oost 28,5 m) |
| 0014100010937257 | west-, noord- en oostwanden (Kreupelstraat, Oude Ebbingestraat) | niet gebakken: geen foto |
| 0014100010920496 | Kwinkenplein 4 (OSM: NewFysic; op de foto Pasfoto Shop) | **gebakken**: noordgevel 8,6 m (bakstenen kopgevel 1958) |
| 0014100010920496 | oost- en zuidwand | niet gebakken: geen foto |

BAG-indeling: de zuidwand van 937257 is in de BAG een trap van drie rechte stukken (jogs van 0,5 m); `gevel()` per stuk geeft 12 cm uitsteek (geen grote
automatische uitsteek, de footprint is niet-convex: gecontroleerd op straatniveau). De witte plaatblok met de Pasfoto Shop-pui (rechts van Kwinkenplein 4 op de foto) en het donkere balkonblok links ervan zijn andere BAG-panden (niet in dit plak).

## Gezien vs geschat

- **Woonblok (937257), gezien** (Mapillary 2020-06-17/18, 2628975457400063 en 991902621579928): beige baksteenpenanten, crème borstweringen en
  raamstroken met witte kozijnen, afwisselend raamstrook en balkonstrook met brede crème balkonplaten en een stalen hek, vijf woonlagen boven een
  glazen begane grond (Bommen Berend met terras), crème dakrand, een groen uitvalscherm op de tweede woonlaag.
  **Geschat**: aantal en breedte van de traveeën (periode ~7,3 m, per knoop op de breedte gevend), welk raam het scherm heeft, de verdelingen op het
  oostelijke deel (in beeld grotendeels door bomen en parasols bedekt), laagenhoogte (4,3 m + 5 × 3,1 m), alle kleuren (foto's in zon en schaduw).
  Geen opschrift gezien (Bommen Berend zonder bord op de foto's: niet gemodelleerd).
- **Kwinkenplein 4, gezien** (Mapillary 2794590874204944, 2020-06-17): donkerrode baksteen, één raam per verdieping rechts van het midden met wit kozijn
  en hardstenen dorpel, glasdeur links met groen/wit Pasfoto-paneel en 'PASFOTO SHOP'-bord, regenpijp langs de rand. **Geschat**: laagenhoogte
  (begane grond 4,6 m, 3 × 3,4 m, attiek), raambreedte (~1,5 m), kleur.
- Opschriften: PASFOTO (groen/wit, ARCHIVO BLACK, `neon`), PASFOTO SHOP (bordje). Het grote Pasfoto Shop-bord zit op de buurpui, niet in dit model.
- Niet in het model: parasols, terras, fietsen, de lindes en de reclamezuil voor het blok (props), de zij- en achterwanden.

## Straatdek

`STREET_PROFILES.Kwinkenplein = { stoep: 'klinkerOker' }` (oker-oranje klinkers in strekverband met grijze granieten band en goot, zoals de Jacobijnerstraat);
de rijbaan volgt de BGT (asfalt). `scripts/ground-mix.mjs --street Kwinkenplein`: 0 van 1550 monsters gemengd (was 100 %, kinderkopjes over BGT). Test: `tests/groundSurface.test.js`.
**Open**: op de foto's ligt op het kruispunt met de Oude Ebbingestraat (camera op het zebrapad) asfalt, het spel toont daar visgraat (BGT-rijklinker van
de Oude Ebbingestraat); dat profiel hoort bij een plak van de Oude Ebbingestraat en is hier niet gewijzigd.

## Bronnen

Mapillary (CC BY-SA 4.0, 2020-06-17/18; alleen in `.cache`, nooit in git): 2628975457400063, 991902621579928, 2794590874204944 (2609057696063361 niet gedownload). Geen Commons-foto's
(`commons.json` heeft geen treffer bij het Kwinkenplein).

## Rondes (vijf vergelijkingsrondes, `.cache/panden/kwinkenplein-1/ronde1…5`)

r1 eerste bak met de ruwe Mapillary-poses (SfM-drift ± 6–10 m: gebouw stond te groot in beeld), plus kalibratiebeelden (dz, yaw); r2 poses gecorrigeerd, baksteen donkerder/crème lichter,
Kwinkenplein 4 met de maten uit de foto (3 verdiepingen van 3,4 m, begane grond 4,6 m); r3 penantkleur, groen uitvalscherm, rood van de baksteen van nr. 4; r4 standpunt 3 dichterbij en met yaw
(torenbreedte 13 % → 17 % van het beeld, zoals de foto), regenpijp; r5 alle drie de standpunten met de eindpose. Resterend verschil: bomen, parasols, fietsen en het terras bedekken het blok, de buurpanden
(het donkere balkonblok en de Pasfoto-plaatblok) zijn generator-gevels, de kleurtoon is in het spel egaler dan in de zonnige foto's, de balkons zijn eenvoudiger (geen plantenbakken, geen deur/raam-onderscheid).

```standpunten
1 mapillary:2628975457400063 h=1.7 dz=6
2 mapillary:991902621579928 h=1.7 dx=-4 dz=8
3 mapillary:2794590874204944 h=1.7 dx=-7 dz=9.5 yaw=22
```

Spawn: `http://localhost:5173/?campos=28.9,1.7,-13.4&look=27.7,2.2,-23.4&fov=55` (woonblok) en `?campos=70.4,1.7,-36.7&look=65.9,2.3,-27.8&up=0.05,0.998,-0.044&fov=54.5` (Kwinkenplein 4).

## Herkleur (2026-12-25)

Baksteen `brickA` (bruinbeige pijlers/borstweringen) `#66543a` → `#8f7651`, `brickB` (rode baksteen) `#552a1f` → `#773b2b` (×1,4); r2 had de baksteen donkerder gekozen voor de oude shader. **Gezien**: bruinbeige en rode baksteen (Mapillary, bewolkt). **Geschat**: de factor. Crème, plint, staal, dak niet aangeraakt.
