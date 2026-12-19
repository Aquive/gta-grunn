# Hoge der A, plak 1 (34, 33, 32, 31, 30 en 29)

Script `scripts/bake/hoge-der-a-1.mjs` → `public/models/hoge-der-a-1.glb`: acht knopen (`hda34-voor`, `hda33-voor`,
`hda32-voor`, `hda32-strook`, `hda31-voor`, `hda31-strook`, `hda30-voor`, `hda29-voor`). Kosten: zie *Rondes*.
Geen nieuwe materialen, dus geen extra draw calls. Eerste plak van de Hoge der A: het straatdek is hier vastgelegd
(`docs/straatdek.md`).

De wand ligt aan de oostkant van de Aa en kijkt naar het westzuidwesten, over de kade. "Links" = noord (de
Visserstraat), "rechts" = zuid (De Laan).

## BAG ↔ gevel (gecontroleerd)

Er is geen straatref-spec voor de Hoge der A; de indeling komt uit de beelden.

- **Volgorde in de beelden.** De wand is van noord naar zuid in drie series gezien: Mapillary 2018-09-04 (lopend
  over de kade), de dashcam van 2020-05-25 (over de rijbaan) en Commons 74897809 (2017, vanaf de overkant). In alle
  drie staat dezelfde volgorde: okergele houten pui met witte bovenbouw → wit pand (2020 in de steigers) → antraciete
  moderne gevel → rode baksteen met gele zonneschermen → eclectische gevel (rood met witte banden, geblokte pui) →
  wit geblokt pleister met drie lagen → grijsbeige gevel (28, plak 2).
- **Hoek Visserstraat.** Mapillary 960657911417104 (2020-05-23, vanuit de Visserstraat) toont het rode bakstenen
  hoekpand met het straatnaambord "Hoge der A" = 35 (0014100010942210, ook Visserstraat 72/74) en direct rechts
  daarvan de okergele pui = 34.
- **Posetest.** De pose van Mapillary 292384215759537 is op vijf gevelgrenzen opgelost (31|32, 30|31, 29|30, 28|29,
  27|28 bij 1,5 m, plus twee voetpunten; rms 0,9 px, camera 1,0 m hoog, 3,5 m zuidelijker dan de SfM-pose). Met deze
  indeling komen de teruggeprojecteerde breedtes uit op 5,8 m (31, BAG 5,80), 6,9 m (30, BAG 7,41) en 6,4 m (29, BAG
  6,62). De pinhole-pose van Commons 74897809 (rms 5 px) zet de grens 30|29 op 7,32 m (BAG 7,41).
- **BAG-gaten:** 32|31 (0,32 m, `hda32-strook`) en 31|30 (0,36 m, `hda31-strook`). Het gat 29|28 (0,32 m) hoort bij
  plak 2.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `hda34-voor` | 0014100010928127 | 34 (ook Visserstraat 78/80; gem. monument) | Witte pleistergevel, twee assen: hoge rondboogvensters (twee lichten, bovenlicht) en kleinere rondboogvensters erboven, okergele kozijnen; kroonlijst met okergele consoles. Okergele houten winkelpui: pilasters, hoofdgestel, bovenlichtband, etalage links, donkerbruine deur en smal raam rechts. Pui en eerste verdieping **gezien** (dashcam 2020, schuin); hoogtes en bovenste laag **geschat** |
| `hda33-voor` | 0014100010951696 | 33, 33a (gem. monument) | Wit pleister, balkon met witte balustrade op de pui, drie assen met rood-witte zonneschermen, kroonlijst op consoles, leien schilddak met dakraam en stalen rookkanaal. Alleen schuin en deels **gezien** (Mapillary 2018; in 2020 in de steigers); indeling en hoogtes **geschat** |
| `hda32-voor` | 0014100010923373 | 32, 32a | Antraciete baksteen, lichte betonnen plint, glazen pui, glasband met rechts een loggia met stalen hek, drie vensters met witte kozijnen, brede witte daklijst. **Gezien** (2018, teruggeprojecteerd); linker venster en dak **geschat** |
| `hda32-strook` | 0014100010909322 | gat 32\|31 | Antraciete hoek met de regenpijp van 31 |
| `hda31-voor` | 0014100010909322 | 31, 31a | Rode baksteen boven een witte pleisterpui (twee lichtblauwe deuren, groot venster), drie assen, gele zonneschermen (2018), segmentboogvensters op de tweede, witte houten kroonlijst met tandlijst, leien dak met wit rookkanaal. **Gezien** (2018, teruggeprojecteerd); dak **geschat** |
| `hda31-strook` | 0014100010930443 | gat 31\|30 | Rode baksteen boven witte pui |
| `hda30-voor` | 0014100010930443 | 30, 30-1 t/m 30-4 (gem. monument) | Geblokte witte pui met twee vensters en de voordeur rechts, verdieping van rode baksteen met witte banden, witte lateien met sluitsteen, balkonhekje links, kroonlijst op consoles, leien dak met witte dakkapel. **Gezien** (2018, 2017) |
| `hda29-voor` | 0014100010930444 | 29, 29-1 t/m 29-5 (gem. monument) | Wit geblokt pleister, drie lagen, drie assen, grijze plint, kroonlijst, donker pannendak. **Gezien** (2017 frontaal, 2018) |

Er staan geen opschriften of logo's op het model: op de foto's (2017–2020) draagt geen van de zes gevels een leesbare
naam (woningen en kantoren; in de etalage van 34 alleen een onleesbare sticker). Met de nieuwe regel (echte namen)
is er dus niets na te bouwen.

## Bronnen

De beelden staan alleen in `.cache/panden/hoge-der-a-1/` en `.cache/mapillary/img/` (gitignored) en komen nooit in
het spel.

| Beeld | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| Mapillary 292384215759537 | Wand 32–27 schuin vanaf de kade. Standpunt 1, maten 32/31/30/29 | 2018-09-04 (reeks eKtf5a) | CC BY-SA 4.0 |
| [Commons 74897809](https://commons.wikimedia.org/?curid=74897809) | 30 (rechterhelft), 29, 28, 27 vanaf de overkant. Standpunt 2, maten 29/30 | Sjaak Kempe, 2017-11-24 | CC BY 2.0 |
| Mapillary 1980198442132445 (dashcam) | 34 (pui, verdieping), 33 in de steigers, 31/30 schuin. Standpunt 3 | 2020-05-25 (reeks YIXlws) | CC BY-SA 4.0 |
| Mapillary 3899033583537129, 261029855807930 (dashcam) | 33 in de steigers, 32, 31, 30 schuin (alleen gekeken) | 2020-05-25 | CC BY-SA 4.0 |
| Mapillary 960657911417104 | Hoekpand 35 en de rand van 34 (alleen gekeken) | 2020-05-23 | CC BY-SA 4.0 |
| Mapillary 2771500623111956, 172189171450153 | 33 (balustrade, zonneschermen, dak) en 31–28 schuin (alleen gekeken) | 2018-09-04 | CC BY-SA 4.0 |

Bekeken maar niet gebruikt: Commons-categorie "Hoge der A" (97 bestanden; de foto's vanaf de overkant tonen vooral
de pakhuizen 16–23 en 24–28), Mapillary 135396915250588 (2015, tele; de witte villa met rode pannen staat niet in
deze plak), de dashcam over de Lage der A (2021).

## Maten: gezien vs geschat

- **Breedtes** uit de BAG: 34 4,72; 33 6,93; 32 6,57; 31 5,80; 30 7,41; 29 6,62.
- **31** (standpunt 1, ± 0,3 m): pui tot 4,2; deuren s 0,5–1,36 en 4,57–5,5, venster 1,8–4,25 (onderkant 1,15);
  vensters 1e 4,5–6,6 (bovenkant achter het zonnescherm), 2e 7,55–8,55; assen 0,9–2,2 / 2,6–3,95 / 4,3–5,55;
  kroonlijst 9,3–9,9 (3D BAG 9,89).
- **30** (standpunt 1 en 2): pui tot 4,3; vensters begane grond 0,75–3,45, deur rechts; vensters 1e 4,85–7,6;
  kroonlijst 8,5–9,0; dakkapel tot 10,4, nok 11,1. De assen lagen in de twee beelden ~0,6 m uit elkaar
  (2018: middens 1,9 / 4,0 / 6,2; 2017: 3,5 / 5,7): gemiddeld 1,5 / 3,55 / 5,75.
- **29** (standpunt 2, ± 0,2 m; standpunt 1 bevestigt): vensters 0,8–3,5 / 4,1–6,65 / 7,2–8,6; assen 0,7–1,95 /
  2,75–4,05 / 4,95–6,3 (symmetrisch gezet: 0,72 / 2,78 / 4,88, breedte 1,25); kroonlijst 9,3; nok 12,2 (3D BAG 11,34).
- **32** (standpunt 1): plint tot 1,0; pui 1,0–3,55; glasband 4,3–7,5; vensters 2e 7,7–9,35; daklijst 9,45–10,5.
  Linker venster **geschat** (alleen een kozijnrand aan de beeldrand).
- **34** en **33:** verhoudingen uit schuine beelden, alle hoogtes **geschat** (34: pui 3,7, vensters 4,25–6,85 en
  7,35–8,3, kroonlijst 8,55; 33: pui 3,9, vensters 4,55–6,6 en 7,2–8,25, kroonlijst 8,6).

## Standpunten

1 uit de Mapillary-pose met de solver bijgesteld (dx 0,47, dz 3,46, h 1,0, yaw/pitch/roll op het OpenSfM-lensmodel;
als `foto:` omdat verify-pand geen roll kent). 2 met de pinhole-solver uit BAG-hoeken (rms 5 px) en grijze banden
tot 4:3 (fov omgerekend). 3 is de dashcampose, met de solver bijgesteld op de grenzen 35|34, 34|33 en 33|32 (rms 3,9 px; h 1,3 vast; de
SfM-pose lag ~10 m ernaast), met grijze banden tot 4:3.

```standpunten
1 foto:panden/hoge-der-a-1/ref/p1.jpg campos=-557.076,1,87.712 look=-547.644,-1.056,90.324 up=0.187,0.978,0.095 fov=82.87
2 foto:panden/hoge-der-a-1/ref/p2.jpg campos=-575.41,2.20,102.35 look=-565.58,1.96,104.18 up=0.022,1.000,0.017 fov=46.2
3 foto:panden/hoge-der-a-1/ref/p3.jpg campos=-567.824,1.3,67.014 look=-558.722,2.106,71.076 up=-0.099,0.995,0.024 fov=47.46
```

## Rondes

Kosten: 8 561 driehoeken, 539 kB (pleister 3382, schrijnwerk 4312, ijzer 228, baksteen 303, glas 173, natuursteen
120, dak 43). Geen letters.

- **Ronde 1** (`ronde1/`, `&kerstmarkt=0`): eerste versie. Verschillen: de loggia van 32 lag 1,1 m terug en toonde de
  generatorgevel van de BAG-schil (rode baksteen met groen raam) erdoorheen; baksteen van 31 en 30 te oranje, 30 te
  veel witte banden; rookkanaal van 31 te hoog; de kadestrook was geel-bruine `baksteen` en de keien geel-bruin.
  Standpunt 3 (SfM-pose dashcam) lag ~10 m naast.
- **Ronde 2** (`ronde2/`): loggia als glas 10 cm terug met hek ervoor; baksteen 32 donkerder, 31 en 30 bruiner; drie
  witte banden op 30; rookkanaal kleiner en verder naar achteren; straatdek `kinderkopjesGrijs` (rijbaan en
  kadestrook); standpunt 3 met de solver bijgesteld.
- **Ronde 3** (`ronde3/`): baksteen van 31 nog iets donkerder.

Wat nog verschilt (vooral buiten het model):
- Ruiten renderen donker of als kamer/etalage (shader), op de foto's spiegelen ze; gele zonneschermen van 31 hangen op
  de foto lager over de vensters.
- 28 en verder (plak 2) zijn generatorgevels in oranje baksteen; op de foto grijsbeige en rood met witte banden.
- De groene leuning langs de kademuur, de bomen en de lantaarns komen uit de generator.
- 33 is in 2020 in de steigers en in 2018 alleen schuin gezien: de gevel blijft een schatting.

## Spawn-URL's (http://localhost:5173)

- Wand 32–29 vanaf de kade (standpunt 1): `?campos=-557.08,1,87.71&look=-547.64,-1.06,90.32&up=0.187,0.978,0.095&fov=83&kerstmarkt=0`
- 30/29 vanaf de overkant (standpunt 2): `?campos=-575.41,2.20,102.35&look=-565.58,1.96,104.18&fov=46&kerstmarkt=0`
- 34/33 vanaf de hoek Visserstraat (standpunt 3): `?campos=-567.82,1.3,67.01&look=-558.72,2.11,71.08&fov=47&kerstmarkt=0`
- Lopen op de kadestrook: `?x=-552&z=86&kerstmarkt=0`
