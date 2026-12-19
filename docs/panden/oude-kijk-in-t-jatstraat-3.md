# Oude Kijk in 't Jatstraat, plak 3 (29, 27, 25, 23, 22)

Script `scripts/bake/oude-kijk-in-t-jatstraat-3.mjs` → `public/models/oude-kijk-in-t-jatstraat-3.glb`. Het model heeft
zes knopen, 10 819 driehoeken en 704 kB, en kost geen extra draw calls. Werkwijze: `docs/panden.md`.

> **Correctie (plak 4).** De bruine frontongevel die hier als `ok22-voor` stond, is in werkelijkheid **nr. 20**
> (0014100010935137; huisnummer op de RCE-foto 20414722, posetest in plak 4: rms 23 px tegen 41–72 px). De knoop is
> verhuisd naar `scripts/bake/oude-kijk-in-t-jatstraat-4.mjs` (`ok20-voor`, geschaald naar 7,96 m BAG-breedte);
> het echte nr. 22 en `ok22-strook` zitten nu ook in plak 4. Dit model telt daarna vier knopen, 8275 driehoeken en
> 550 kB. Wat hieronder over 22 staat, gaat dus over de gevel van 20. Zie `docs/panden/oude-kijk-in-t-jatstraat-4.md`.

## BAG ↔ gevel (gecontroleerd)

| Knoop | BAG | Adres | Gevel (gezien) |
|---|---|---|---|
| `ok29-voor` | 0014100010944409 | 29, 29a, 29b | Donkere roodbruine baksteen. Noordtravee met een poortje in een natuurstenen spitsboog en twee smalle vensters per verdieping. Witte winkelpui met crème puilijst en groen zonnescherm, drie vensters per verdieping onder segmentbogen |
| `ok27-voor` | 0014100010958693 | 27, 27a–c | Oranjerode baksteen tussen natuurstenen hoeklisenen. Eerste verdieping drie vensters met sluitsteen, tweede verdieping rondboogvensters. Witte winkelpui met rood opschriftbord en rechts een portiek |
| `ok25-voor` | 0014100010909150 | 25, 25-1, 25a–e | Baksteen (1938): breed vierdelig venster met markieskast, rechts een gestapelde erker, een pannen luifel en een terugliggende bovenverdieping. Pui: links een kapsalon, in het midden een donkere ingang, rechts een oranjerode cafépui |
| `ok23-voor` | 0014100010955901 | 23, 23a | Donkere pui onder een grijze pleisterband met bordeauxrood zonnescherm. Donkere baksteen met witte vensters en een topgevel |
| ~~`ok22-voor`~~ → plak 4 `ok20-voor` | ~~0014100010949420~~ 0014100010935137 | 20 (niet 22) | Donkerbruine baksteen, vier assen. Crème sluitstenen, kroonlijst met consoles en fronton, smeedijzeren borstweringen. Witte houten pui met twee rode deuren en rondboogbovenlichten. Zinken dakkapel |
| ~~`ok22-strook`~~ → plak 4 | (gat 24\|22) | — | BAG-gat van ~1,0 m tussen 24 en 22. Op de foto sluiten de gevels zonder steeg op elkaar aan. Geschat: baksteen, kroonlijst en pui van 22 lopen door |

- De straatref-skeleton geeft voor deze plak alleen BAG-maten en OSM-zaaknamen, geen spec-rijen.
- De indeling klopt met de BAG:
  - 29, met het spitsboogpoortje aan de noordkant, ligt tussen 31 (crème, rondbogen) en 27;
  - 25 is het pand met de erker en het "25"-cafébord;
  - 23 is het donkere pand naast de hoek met de Broerstraat (21).
- 29 is 9,8 m breed. De noordtravee met het poortje (s 0–3,85) hoort erbij; de winkelpui begint op s 3,85.
- Het opschrift op 27 was op de foto's het rode bord 'koffie thee taart lunch brocante · Bij Britta' (dashcam 2020/2021); sinds ronde 2 staat er **Bij Roel** (OSM 2026) op een bord van dezelfde vorm, kleur en letter geschat (zwart/goud). Er staan geen andere
  zaaknamen op.

## Bronnen

Alleen kijkmateriaal in `.cache/` (nooit in git of in het spel). Mapillary, CC BY-SA 4.0:

- [2592319034402623](https://www.mapillary.com/app/?pKey=2592319034402623&focus=photo) (2021-04-20): dashcam vanuit de Uurwerkersgang, frontaal op 27, 25 en 23. Ontvertekend met de OpenSfM-parameters (k1 −0,264, k2 0,036).
- [2889005958014215](https://www.mapillary.com/app/?pKey=2889005958014215&focus=photo), [270303784762070](https://www.mapillary.com/app/?pKey=270303784762070&focus=photo), [1173990123074339](https://www.mapillary.com/app/?pKey=1173990123074339&focus=photo), [1438712479818406](https://www.mapillary.com/app/?pKey=1438712479818406&focus=photo) en [512672876526762](https://www.mapillary.com/app/?pKey=512672876526762&focus=photo) (2021-04-20): 29, 27 en de bovenkant van 25.
- [319949052875273](https://www.mapillary.com/app/?pKey=319949052875273&focus=photo) (2020-07-08, vanuit de Broerstraat, frontaal op 22) en [304449257820836](https://www.mapillary.com/app/?pKey=304449257820836&focus=photo).
- [275230367663702](https://www.mapillary.com/app/?pKey=275230367663702&focus=photo), [924273368353587](https://www.mapillary.com/app/?pKey=924273368353587&focus=photo) en [3096395057246072](https://www.mapillary.com/app/?pKey=3096395057246072&focus=photo) (2020-05-24), en [1482233782127485](https://www.mapillary.com/app/?pKey=1482233782127485&focus=photo) (2018-09-04): 23 en 25, schuin.
- Wikimedia Commons: niets bruikbaars voor deze plak. De zoekfunctie van Commons was overbelast; de straatref-index bevat in deze buurt alleen De Harmonie en Broerstraat 9.
- 3D BAG-hoogtes aan de voorgevel (`buildings.bin`):

  | Pand | Hoogte |
  |---|---|
  | 29 | 10,7 |
  | 27 | 11,6 aan de randen, 13,9 in het midden |
  | 25 | 11,2 (achter 15,1) |
  | 23 | 12,0 aan de randen, 14,2 in het midden |
  | 22 | 10,5 |

## Maten: gezien vs geschat

- **22 (gezien).** Frontaal op 319949052875273, geschaald op de BAG-breedte 6,84 m (165 px/m) en gecontroleerd met de
  opgeloste pose.
  - Pui tot 3,9 m.
  - Vensters eerste verdieping 4,45–6,9 m (assen s 1,09 / 2,67 / 4,27 / 5,82, breedte 1,1 m); tweede verdieping 7,6–9,0 m.
  - Kroonlijst 9,55–10,3 m, fronton tot 10,9 m.
  - Deuren op s 0,58–1,55 en 5,47–6,39.
  - **Geschat:** de dakdiepte en de dakkapel (alleen de voorkant gezien).
- **25 (gezien).** Frontaal op 2592319034402623 (ontvertekend), 100 px/m.
  - Pui tot 3,55 m.
  - Breed venster op s 0,8–3,83, hoogte 3,93–5,67 en 6,86–8,6 m.
  - Erker op s 4,97–7,8.
  - Kapsalonpui s 0,4–3,9, ingang s 3,9–5,0, cafépui s 5,0–8,5.
  - **Geschat:** luifel, bovenste verdieping en dak (alleen schuin vanuit de Uurwerkersgang gezien) en de diepte van
    de erker (0,5 m).
- **27 (deels gezien).** Pose van 2592 opgelost uit zes punten van 25 (restfout 4,6 px), maten teruggeprojecteerd.
  - Vensters eerste verdieping op s 0,1–1,7 / 2,6–4,15 / 5,0–6,5, van 5,07 tot 7,45 m.
  - Opschriftbord 4,0–4,42 m.
  - Portiek vanaf s 5,43.
  - **Geschat:** de tweede verdieping (rondboogvensters gezien op 270303784762070, niet gemeten), de kroonlijst en de
    middenopbouw tot 13,9 m (alleen uit de 3D BAG).
- **29 (deels gezien).** Pose van 2889 opgelost uit vijf punten van 27 (restfout 11 px), maten teruggeprojecteerd.
  - Poort op s 1,65–3,3.
  - Noordvensters op s 2,0–4,0, hoogte 4,3–6,45 m.
  - Hoofdvensters op s 5,0–6,0 / 6,55–7,55 / 8,0–9,2, hoogte 4,7–6,95 m.
  - Puilijst tot 4,5 m.
  - **Geschat:** de tweede verdieping, de dekrand en de vlakke strook s 0–1,6.
- **23 (indeling gezien, maten geschat).** Alleen schuin gezien.
  - Vier vensters per verdieping: twee gezien aan de rand van 2592, de andere twee geteld op 1482233782127485.
  - Puiband 3,2–4,7 m.
  - Topgevel uit de 3D BAG-hoogtes.

## Standpunten

```standpunten
1 foto:panden/oude-kijk-in-t-jatstraat-3/ref/2592319034402623-u43.jpg campos=-294.36,2.01,46.63 look=-285.77,2.06,41.51 up=0.001,1.000,0.013 fov=58.5
2 foto:panden/oude-kijk-in-t-jatstraat-3/ref/2889005958014215-u43.jpg campos=-293.53,0.99,43.23 look=-288.84,1.71,34.43 up=-0.131,0.991,0.010 fov=58.5
3 foto:panden/oude-kijk-in-t-jatstraat-3/ref/319949052875273.jpg campos=-269.33,2.21,49.99 look=-278.70,2.67,53.44 up=0.044,0.999,-0.013 fov=53.4
```

- **Vergelijken:** `.superpowers/browserlock.sh node scripts/verify-pand.mjs oude-kijk-in-t-jatstraat-3 --extra "&date=2021-04-20&kerstmarkt=0"`.
- **Referenties:** de beelden in `ref/` zijn Mapillary-beelden, ontvertekend en met grijze banden aangevuld tot 4:3
  (`undist.mjs` in de scratchpad).
- **Poses:** alle drie opgelost met `solve.mjs` van plak 2, met een vaste fov uit de Mapillary-camera.
  - Let op: bij `sx −1` (de normale oplossing) geeft die solver de `up` met het verkeerde rolteken. Voor standpunt 2
    is de rol daarom omgedraaid.
- **Camera's in een pand:** de foto's zijn genomen vanaf plekken die in de BAG-geometrie net binnen een pand vallen.
  Standpunt 1 staat ~0,7 m binnen de BAG-footprint van 24, standpunt 3 vlak achter de hoek van 21.

## Rondes

- **Ronde 1** (`ronde1/`): eerste bak met de teruggeprojecteerde maten. Standpunten 1 en 3 vallen goed samen;
  standpunt 2 had het verkeerde rolteken.
- **Ronde 2** (`ronde2/`): baksteen donkerder (29, 27, 25, 22) en het opschrift op 27 kleiner. De rol van standpunt 2
  is gecorrigeerd; bord, pui en vensters van 27 en 29 vallen nu samen.
- **Ronde 3** (`ronde3/`): zijramen in de erker van 25. Het restverschil zit in:
  - de generatorburen (31, 21, 20, 24);
  - de etalage-shader;
  - fietsen;
  - de kleur van het zonlicht;
  - de groothoekrand van de dashcam.

## Spawn-URL's

- 27/25/23 (vaste camera): `?campos=-294.36,2.01,46.63&look=-285.77,2.06,41.51&fov=58.5&date=2021-04-20&kerstmarkt=0`
- 29/27 (vaste camera): `?campos=-293.53,0.99,43.23&look=-288.84,1.71,34.43&fov=58.5&date=2021-04-20&kerstmarkt=0`
- 22 (vaste camera): `?campos=-269.33,2.21,49.99&look=-278.70,2.67,53.44&fov=53.4&date=2021-04-20&kerstmarkt=0`
- Lopen: `?x=-287.5&z=42&date=2021-04-20&kerstmarkt=0`

**Echte namen ronde 2 (2026-12-19):** naamcontrole (foto vs OSM), gezien/geschat per naam: tabel *Echte namen, ronde 2* in `docs/panden.md`.
