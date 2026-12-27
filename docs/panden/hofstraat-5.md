# Hofstraat, plak 5: nr. 32, 34 en 36 (noordzijde)

Script `scripts/bake/hofstraat-5.mjs` (hulpjes `huisKit.mjs`) → `public/models/hofstraat-5.glb`: drie gevelknopen (`hf32-voor`, `hf34-voor`, `hf36-voor`). Geen van de BAG-id's was eerder gebakken (gecontroleerd in `placements.json` en `scripts/bake/*.mjs`).
Gevels kijken naar het zuiden; links = west (32 → 34 → 36 van west naar oost).

```standpunten
1 foto:mapillary/img/947802715985297.jpg campos=75.4,2.6,-208.4 look=78.8,2.5,-216.0 fov=82.6
```

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `hf32-voor` | 0014100010934586 (32, 32a; 1915) | bruine baksteen met crème banden, tandjes en sluitstenen; twee ramen en twee zwart-groene deuren in crème omlijsting beneden, vier ramen boven, bakstenen dakkapel | 7,05 m | Mapillary 947802715985297 (schuin; x-posities als fractie van de breedte, hoogtes uit de deur) |
| `hf34-voor` | 0014100010934585 (34; gem. monument, 1700) | crème pleister, salie-grijze pilasters, twee ramen en roodbruine deur beneden, drie ramen boven, pannendak met dakkapel | 5,70 m | Mapillary 947802715985297 (bijna frontaal) |
| `hf36-voor` | 0014100010906489 (36; 1850) | crème rustica, blauwgrijze omlijstingen, brede deur met glas-in-lood, groot raam beneden, twee hoge ramen met zonneschermen boven | 6,15 m | Mapillary 947802715985297 (frontaal, foto eindigt op ±5,5 m) |

**Niet gebakken (geen bruikbare foto):**
- **Hofstraat 30** (0014100010913438): alleen zeer schuin (>60°) en voor een klein deel in beeld (Mapillary 134895792003127, 799664297346865, linkerrand van 947802715985297/538651060875044).
- **Hofstraat 21** (0014100010927616): 33 m lange monumentale muur, alleen op zeer schuine foto's langs de gevel (Mapillary 134895792003127, 480628566588643, 947981892633926); Commons 11619593 is een baksteendetail (Tibbetoren, geen gevel) en 10227234 het Kantongerecht Kattenhage 1 (ander pand).
- **Hofstraat 38** (0014100010920481): de foto's tonen alleen de zwart geschilderde gevel zeer schuin (Mapillary 1057722031421043, 480628566588643); Commons 10227234 is niet dit pand.
Open: op Mapillary 1057722031421043 lijkt Hofstraat 36 nog een derde opening rechts van het grote raam te hebben (de BAG-breedte 6,15 m laat daar geen ruimte voor); de gevel is nu op de BAG-breedte gehouden.

## Bronnen (alleen kijkmateriaal, niet in git)
Mapillary 947802715985297 (2018-09-04, CC BY-SA 4.0), oriëntatie: 538651060875044, 1057722031421043, 134895792003127, 799664297346865, 480628566588643, 947981892633926. Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --zon`, foto 2048×1536, zonfoto)
| Wat | Vak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|
| 32 baksteen | 818,300,26,150 | `--zon` | geen | **#e4c1a5** (9 % overbelicht: ondergrens) |
| 34 pilasters | 1140,600,35,230 | `--zon` | geen | **#5a5e5f** |
| 34 deur / 36 deur | 1225,660,70,190 / 1488,650,50,200 | `--zon` | geen | **#2c201f** / **#382923** |
| 36 kozijnen | 1740,600,10,200 | `--zon` | geen | **#5f6c84** |
| 36 zonnescherm | 1750,60,30,40 | `--zon` | geen | **#624f54** |
| 34/36 crème muur | 1140,300,60,170 / 980,370,45,100 | `--zon` | — | **geschat #f2ecdc** (36–41 % overbelicht, hex klemt aan wit) |
| 34/36 dakpan | 1200,70,120,70 | `--zon` | — | **geschat #9a5a42** (21 % overbelicht) |
Een wit kozijn in dezelfde zon voor `--wit`/`--wb` ontbrak (kozijnen zijn overbelicht of in de schaduw): geen wb.
Beoordelen in `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.
