# fix-artefacten2: zwarte lijn Waagplein en AO-vegen op gevels

Branch `wt/artefacten2`. Commits: `f728126` (backlog) en `85d4510` (AO-fix). Niet gemerged.

## 1. Verticale zwarte lijn Waagplein: was al opgelost
- Dit backlogpunt stamt van 19-12 15:13. Agent `artefacten` heeft het dezelfde dag om 16:10 opgelost, maar het punt
  stond nog op de backlog. Oorzaak was de hoeklijn (`gevel-randen`) van pand 0014100010927611, gezien vanuit een camera
  ín dat pand. Oplossing: `hideBackEdges` in `src/depth.js`, zie `fix-artefacten-report.md`, punt 4.
- Nagemeten met een kolomscan op de screenshot (per kolom het aandeel rijen dat ≥ 25 eenheden donkerder is dan kolom
  x±3), op 1280×720 met `dynres=0`:
  - `?x=-8&z=60&h=0`: hoogste kolom 16 %. Dat is gewone beeldinhoud; vóór de fix stond de lijn op x≈740.
  - `?x=5&z=117`: 20 %.
  - `?campos=5,2.2,117&look=-11,6.5,128.5&fov=50`: 66 % op x=656. Dat is de echte rand van het pand op de voorgrond
    (gecontroleerd in de shot), geen lijn over het hele beeld.
- Geen codewijziging. Het punt is uit de backlog gehaald.

## 2. Donkere AO-vegen rond kozijnen en lijsten (pleisterwerk)
- Gereproduceerd bij Appel & Ei, Oosterstraat: `?campos=202.9,1.7,200.2&look=194.0,4.5,204.3`. In de AO-buffer
  (`__post.debug='ao'`) zie je brede grijze vlekken van ~0,5 m rond elk kozijn en onder de lijsten. Alleen het
  midden van de muurvlakken blijft licht. Dat komt overeen met de F8-foto's van 18-12 (Mamamini, Appel & Ei).
- Oorzaak (`src/post.js`, AO-pass): een monster telde mee zodra `cos(hoek) > 0,14`. Een kozijn dat ~10–25 cm
  uitsteekt, haalt die drempel tot op ~7× zijn eigen hoogte. Met de hoge versterking (aoGain 3,2 × aoDay 1,5 ≈ 4,8)
  werd dat een brede veeg. Radius, reversed depth en normaal zijn wel goed: een vlakke muur geeft geen AO.
- Oplossing:
  - Elk monster weegt nu met `smoothstep(hMin, 3·hMin, hoogte boven het vlak)`. `hMin` = `aoMinH` (0,1 m) bij
    `aoRadius` en schaalt mee met de straal op afstand. Kozijnen en lijsten tot ~10 cm geven zo geen AO meer.
  - De hoekdrempel `aoBias` gaat van 0,14 naar 0,35. Daarmee blijft de halo binnen ~3× de hoogte van het uitsteeksel.
  - De factor `0,86/(1−bias)` houdt echte hoeken (muur–grond, toonbank) even donker.
  - Beide waarden staan als tuning in `POST_TUNING` (`src/lib/post.js`) en zijn live te wijzigen via
    `__post.tuning.aoBias` en `__post.tuning.aoMinH`.
  - Pure tegenhanger `aoSampleWeight` met 4 tests in `tests/post.test.js`.
- Gemeten in de AO-buffer, zelfde camera, gemiddelde (1 = geen AO):

  | | voor (0,14 / 0) | na (0,3–0,4 / 0,1) |
  |---|---|---|
  | naast kozijn | 0,78 | 0,85–0,89 |
  | onder lijst tussen ramen | 0,53 | 0,66–0,75 |
  | grijs aandeel (< 0,85) van het beeld | 37 % | 27–30 % |
  | contactschaduw voet stoepbord | 0,48 | 0,52–0,53 (blijft) |

  - Foodtrucks festival `?campos=-720.5,1.7,-498.5&look=-715.3,1.8,-495.6`: de schaduw onder toonbank en laadbak
    blijft. De wielkasten worden lichter.
  - Een kleinere `aoRadius` (0,7–0,8) is geprobeerd en verworpen: de contactschaduw bij het stoepbord ging van 0,48
    naar 0,72–0,77.
- Kosten: gelijk (zelfde taps en passes, 2 uniforms extra), draw calls ongewijzigd.

## Testen op http://localhost:5173
- Appel & Ei, lage camera: `?campos=202.9,1.7,200.2&look=194.0,4.5,204.3`. Te voet: `?x=200&z=201`. Rond de kozijnen
  en onder de lijsten zouden geen grijze vegen meer moeten staan.
- Mamamini: `?campos=195.3,1.7,183.8&look=185.5,4.5,188.4`.
- Contactschaduw nog aanwezig: festival `?campos=-720.5,1.7,-498.5&look=-715.3,1.8,-495.6`.
- Waagplein (geen lijn): `?x=-8&z=60&h=0` en `?campos=5,2.2,117&look=-11,6.5,128.5&fov=50`.
- A/B in de console: `__post.tuning.aoBias=.14; __post.tuning.aoMinH=0` (oud) of `=.35` / `=.1` (nieuw).

## Tests
- `tests/post.test.js`: 13/13 groen.
- Volledige suite (via browserlock, maxWorkers 3): 355 bestanden, 3966 tests, allemaal groen.

## Zorgen / open
- Onder brede lijsten (cornice) blijft een smalle donkere band. Dat is grotendeels terecht (overstek), maar door de
  totale versterking van ≈ 4,8 is hij nog vrij sterk. Wil de gebruiker het nog zachter, dan `aoBias` naar 0,4. Dat
  maakt de wielkasten en de schaduw onder auto's ook lichter.
- De wielkasten van de foodtrucks zijn lichter geworden. Dat is een smaakkeuze.
- Het voor/na-verschil in de eindkleur is in de Mamamini-shot klein. De gevel daar is sinds 18-12 opnieuw gekleurd of
  gebakken. Bij Appel & Ei is het effect duidelijker.
