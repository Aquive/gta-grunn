# fix-vblur: bewegingsonscherpte (`?blur=1`) en vollere bomen (`?bomen=2`), naar Volta

Branch `wt/vblur`. Beide staan standaard uit en kosten +0 draw calls.

## 1. Bewegingsonscherpte `?blur=1`

- Zit **in de bestaande grade-pass** (`smear()` in `src/post.js`), dus er komt geen extra pass bij. Per pixel wordt de diepte geherprojecteerd met `prevVP × inverse(curVP)`. Die matrix wordt op de CPU in double precision uitgerekend, en de shader doet er één vermenigvuldiging mee. Alleen camerabeweging telt, er zijn geen bewegingsvectoren per object. De shader neemt 6 monsters langs de veeg, met IGN-jitter. Een veeg is hoogstens 2,2 % van de beeldhoogte (Volta) en wordt overgeslagen onder 0,75 px. Midden in beeld blijft het dus vanzelf scherp.
- **Sterkte** (`src/lib/post.js` `createBlurState`/`blurAmount`/`blurScale`): de snelheid komt uit de camerabeweging zelf en wordt glad gemaakt over ~0,25 s. Onder 45 km/u gebeurt niets, vanaf 95 km/u is de sterkte vol. De sluiter staat op 180°, omgerekend naar 60 beelden/s, zodat de veeglengte niet van de framerate afhangt. Bij een gladde fps onder 38 gaat de veeg uit en boven 43 weer aan (hysterese). Bij een sprong (> 90 m/s, zoals respawn of snelreis) blijft dat frame leeg.
- **De eigen auto blijft scherp.** `post.setBlurFocus(x, y, z, r)` krijgt elk frame een bol om de auto (r = 3,2 m, bus 7 m) of om de figuur/fiets (1,6 m). Pixels in die bol worden niet geveegd, en monsters uit die bol tellen niet mee. Zo wordt de auto ook niet over de achtergrond getrokken.
- **Haak** in `src/gameLoop.js` `drawFrame`: 5 regels vóór `render.drawFrame(dt)`, alleen actief als `post.blurOn`. `renderSystem.js` (vschaduw2) is niet aangeraakt.
- Dev: `__post.blurState` = `{k, speed, fps, gate}`, en `__post.blurBench = 0.5` zet een vaste sterkte voor metingen.

## 2. Vollere bomen `?bomen=2`

Ik heb Volta's groeiwijze gevolgd: takmassa's × klonten × kaarten, plus een bladhart.

- `generateTree(type, seed, { full: true })` (`src/lib/treeGen.js`) houdt **hetzelfde skelet**: de extra's gebruiken een eigen PRNG, dus de gewone stroom en de gewone bomen blijven bit-gelijk (getest). Erbij komt per klont 1 extra kaart, iets groter en verder uitgespreid (`TREE_FULL`). Ook komen er tot 18 klonten van 2 kaarten binnen in de kroon, tussen de as en bestaande klonten, dus binnen de bestaande bladwolk. Dat geeft ~1,3–1,7× zoveel kaarten.
- `heartMesh` maakt een **donker, ondoorzichtig bladhart** van 80 driehoeken, op 0,6 × de kroonmaat. Het gebruikt het dichte midden van het eigen bladvak en staat vooraan in de bladgeometrie, zodat het afdekt wat erachter ligt. Er schijnt dus geen lucht meer door het midden van de kroon. Het hart valt mee met de eerste derde van het blad (`leafSeed` 0,35), dus 's winters blijft er geen groene bol staan.
- **Impostor:** die wordt van precies hetzelfde model gebakken, met hart en extra kaarten. Kleur en omvang verspringen dus niet bij 112–128 m.
- **Schaduw:** via de bestaande `customDepthMaterial` (dezelfde geometrie). Het hart werpt een volle schaduw, de kaarten geven vlekken.
- **Wind:** met `#define TREE_STREETWIND` volgen richting en stoten `WIND`/`STREET_GUST` uit `src/wind.js` (golven door de straat), en de sterkte volgt het weer (0,5 + 1,5 × sterkte). Zonder `?bomen=2` blijft de oude boomwind.

## Metingen (1280×720, echte GPU via Metal, `?stats=1`, headless)

De fps liep in alle runs tegen de vsync van 60, daar is dus geen verschil te zien. Daarom heb ik ook de GPU-tijd per frame gemeten met `readPixels`-sync.

| Plek | Uit | Aan | Verschil |
|---|---|---|---|
| Herestraat, rijden 79 km/u: fps | 58,98 | 58,60 | −0,6 % (ruis, haperingen door streaming) |
| Herestraat: post-passes | 0,51 ms | 0,64 ms | **+0,13 ms** |
| Oosterstraat, rijden 79 km/u: fps | 60,17 | 60,13 | 0 % |
| Oosterstraat: post-passes | 0,50 ms | 0,63 ms | **+0,13 ms** |
| Herestraat/Oosterstraat: draw calls | 254,8 / 261,4 | 254,4 / 261,4 | ±0 |
| Noorderplantsoen (zomer): bomen | 0,60 ms | 0,76 ms | **+0,16 ms** |
| Noorderplantsoen: driehoeken | 1,65 M | 1,69 M | +43 k |
| Noorderplantsoen: draw calls | 167 | 169 | ±0 (verschil = mensen/verkeer) |
| Ubbo Emmiussingel (zomer): bomen | 0,32 ms | 0,34 ms | +0,02 ms |
| Ubbo Emmiussingel: draw calls | 198 | 198 | ±0 |

Bij rijden met `?blur=1` was de veeg in 94–100 % van de frames actief, met k ≈ 0,58–0,66.

## Testen op http://localhost:5173

- Blur, Herestraat zuidwaarts rijden: `?x=8&z=156&h=2.7&blur=1`; zonder: `?x=8&z=156&h=2.7`
- Blur, Oosterstraat: `?x=165&z=120&h=2.6&blur=1`; zonder: `?x=165&z=120&h=2.6`
- Bomen, Noorderplantsoen (zomer): `?x=-735&z=-552&h=0.49&date=2026-07-15&bomen=2`; zonder: dezelfde URL zonder `&bomen=2`
- Bomen, Ubbo Emmiussingel: `?x=-188&z=736&h=1.84&date=2026-07-15&bomen=2`; zonder: dezelfde URL zonder `&bomen=2`

## Tests

- Nieuw: `tests/postBlur.test.js` (7 tests: schakelaar, sterkte, fps-poort, framerate-onafhankelijkheid, toestand per frame, sprong, herprojectie zoals in de shader) en `tests/treeFull.test.js` (5 tests: schakelaar, zelfde skelet/gewone boom ongewijzigd, omvang, hart, model).
- Volledige suite (via browserlock): 376 bestanden, 4150 tests groen.

## Kredieten

De bestaande Volta-regel in `src/credits.js` en de README-bronnentabel is uitgebreid met "bewegingsonscherpte, bomen". Er is een MIT-kop toegevoegd in `src/post.js`, `src/lib/post.js` en `src/lib/treeGen.js`.

## Zorgpunten

- **De blurkosten schalen met de pixels.** Bij 1280×720 is het +0,13 ms. Op een retinascherm (2560×1440 intern, zonder dynres) is dat naar schatting ~0,5 ms, nog binnen 0,7 ms. Dit is niet gemeten op volle retinaresolutie.
- **AO en bloom worden niet meegeveegd**, alleen de scènekleur. Bij zware AO op randen kan dat een licht scherpe AO-rand op een vage gevel geven. In de screenshots zag ik dat niet.
- **Andere bewegende dingen** (tegenliggers, voetgangers) krijgen de camera-veeg alsof ze stilstaan. Dat volgt uit "geen per-object motion vectors". Tegenliggers worden daardoor iets te weinig geveegd, meerijders iets te veel.
- **Draaien met de muis** bij hoge snelheid veegt ook, want de herprojectie bevat de rotatie. Stilstaan of langzaam rondkijken doet niets, want de sterkte hangt aan de verplaatsing.
- **Geen menu-knop of sneltoets** voor de twee schakelaars: ze werken alleen via de URL, zoals de andere Volta-proeven (`?schaduw=2` e.d.). Volgens de afspraak "features bereikbaar" moet dat er nog bij als ze standaard worden.
- **`?bomen=2` is subtiel**: kronen zijn voller en donkerder van binnen, geen hele andere bomen. Er is ruimte in het budget (+0,16 ms van 0,7) voor `TREE_FULL.extra = 2` als de gebruiker het voller wil, maar dan stijgt de fragmentlast op retina mee.
- **Afstands-thinning** zoals bij Volta (kaarten krimpen tussen 36 en 84 m) heb ik niet gedaan. Dan zou de impostor-bak niet meer overeenkomen.
- **Hart bij smalle soorten:** bij vaasvormige iepen kan het hart onderaan net zichtbaar zijn als een donkere vlek. Dit is niet apart bekeken.
