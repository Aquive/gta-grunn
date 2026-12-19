# fix-geluid2: lopen- en rijgeluid, water, verkeer, warenmarkt

Melding gebruiker: "het lopen en autorijden geluiden zijn een beetje raar". Branch `wt/geluid2` (fase1 gemerged vóór de start; vismarktmarkt zat erin).

Ik kan niet luisteren: alles is offline gerenderd (OfflineAudioContext in Chromium via `.superpowers/browserlock.sh`, GPU_ARGS) en geanalyseerd op RMS/piek, spectrum (pieken, centroid, bandverdeling). Scripts + WAV's: `/private/tmp/claude-501/s/219603948244/scratchpad/geluid2/` (`render.mjs`, `engine.js`, `misc.js`, `traffic.js`, `market.js`, `smoke.mjs`; WAV's in `out/`).

## 1. Motorgeluid (eigen auto)
**Was:** zaagtand + blokgolf (f/2) door lowpass 800 Hz met 25 Hz-tremolo, toonhoogte lineair 55 + 6·v Hz, gain alleen van het gaspedaal → zoemer.

**Nu:** `src/lib/engineSynth.js` (nieuw) + toerentalmodel in `src/lib/audioMath.js`.
- `createEngineModel()`: kleine hatchback, 4 cilinders, 5 versnellingen (`ENGINE`: stationair 850, toerenbegrenzer 6400 tpm). Opschakelen bij 5400 tpm met gas / 3000 tpm zonder (rustig rijden = vroeg schakelen), terugschakelen onder 1700. Tijdens het schakelen 0,16 s gas los en het toerental zakt snel; slippende koppeling bij wegrijden (toeren lopen op vóór de snelheid); vrij optoeren bij stilstand; motortraagheid (op 0,12 s, af 0,2 s); achteruit = versnelling -1. Remmen (gas tegen de rijrichting) = gas los.
- Klank: één oscillator met een periodieke golf op de krukasfrequentie, 32 harmonischen waarvan de even (2 = ontsteking: 4-cilinder = 2× toerental) domineren en zwakkere oneven voor de ongelijkmatigheid → zachte tanh-verzadiger (drive groeit met belasting) → lowpass (`engineTone`: gas los ~620 Hz, vol gas tot ~3,4 kHz) → body-piek 170 Hz → hoogdoorlaat 45 Hz. Plus inlaat/uitlaatruis door een bandpass op 2,5× de ontstekingsfrequentie, amplitudegemoduleerd op de ontsteking (puf-puf), sterker onder last. Stationair een trage detune-schommeling (7 + 4 cent).
- Gemeten (16 s rit: stationair, optoeren, vol gas door 5 versnellingen, uitrollen, remmen): stationair RMS -34,6 dB, harmonische reeks 28/56/85/113/141 Hz aanwezig, bandverdeling 42 % < 100 Hz / 45 % 100-300 / 13 % 300-1000; vol gas RMS -22 dB, centroid 1,8 kHz; uitrollen -31 dB (doffer, centroid 1,0 kHz); piek overal ≤ -14,7 dBFS (geen clipping). Schakelmomenten in de log: 1→2 bij 9 m/s, 2→3 bij 14, 3→4 bij 19, 4→5 bij 24,5 m/s.
- Sample: niet gedaan. Kenney heeft geen motorloops en freesound-CC0 vraagt een login om te downloaden; de synth is nu wel een echte toerental-/lastmotor. Kan later met een CC0-loop als de gebruiker er een aanlevert.

## 2. Rolgeluid en piepende banden (eigen auto)
- Nieuw rolgeluid van de eigen banden (`tyreTone`: ruis door een bandpass 260 + 32·v Hz, gain tot 0,045 rond 22 m/s); dat was er niet.
- Piepen (`skidGain`): was breedbandige ruis bandpass 1200 Hz tot gain 0,45 (sissen). Nu twee smalle bandpasses (1100 + 2250 Hz, Q 9/12) met 7 Hz-trilling = tonaal piepen; pas vanaf 1 m/s dwarsslip, handrem pas boven 3 m/s, lichte piep bij hard remmen boven 14 m/s, totaal max 0,2 en stil bij stilstand.

## 3. Verkeer (roadSound, leuven.site)
`roadTone`: bandenruis-midden 440 + 89·v → 320 + 52·v Hz en lowpass 4600 → 3400 Hz (minder gesis naast het nieuwe motorgeluid). Auto op 3 m bij 12 m/s: centroid 3,2 → 2,5 kHz, 300-1000 Hz 12 → 24 %; niveau RMS -35 dB (blijft onder het eigen motorgeluid, -22..-31). Niveau niet verlaagd: leuven zet verkeer op ~0,2 (ambience 0,45²), maar bij ons zou een passerende auto dan zachter zijn dan een voetstap.

## 4. Voetstappen
Vergeleken met leuven.site (`web/src/game/audio.ts` `footstep()`, `street.ts` r. 5473-5492). Afwijkingen die ik heb rechtgezet:
- **Timing** liep niet gelijk met de animatie: wij telden 0,72 m lopen / 1,05 m rennen, terwijl de survivor-gang 0,765 m / 1,675 m per stap zet (rennen gaf veel te veel stappen). Nu op het echte voetcontact van de animatie: `character.gait()` → `onFoot.gait` → `geluid.update({gait})`; links landt op fase 0, rechts op 0,5 (`walkClearance`/`runClearance` in `survivorGait.js`), `gaitContact()` vangt elke kruising, ook bij lage fps en achteruit lopen. Zonder survivor-figuur (Kenney) terugval op afstand met de leuven-pas 0,65 + 0,08·v.
- **Poort zoals leuven:** pas boven 0,45 m/s, niet bij een sprong > 1,2 m per frame; niet in de lucht/in voertuigen (bij fietsen is de walker-snelheid 0).
- **Klank zoals leuven:** speler altijd actor `runner` (wij gebruikten `walker` bij lopen), playbackRate 0,91 + 0,15·effort + 0–0,08 toeval (effort = v/5), gain 0,68 + 0,31·effort × 0,64 (leuven-effectsbus 0,8²), iets links/rechts gepand per voet. Variatie: 4 buffers per ondergrond (voet × toeval) + toonhoogtetoeval.
- **Voetgangers:** stonden op het Effecten-kanaal ×2,2 (≈ 11× luider dan leuven). Nu zoals leuven: Omgeving-kanaal, `level × 0,2` (leuven-ambiencebus), panner refDistance 2,4 / rolloff 0,92, hooguit 2 tegelijk; pas 0,765 m (survivor).
- Gemeten piek per stap (lopen): tegels -17, asfalt -16, klinkers -16, gras -15, pad -17 dBFS; centroid gras 5 kHz (ritselend) vs klinkers 3,9 kHz.
- In het spel (headless, Vismarkt): 4 s lopen = 12 stappen (2,4 m/s / 0,765 m ≈ 3,1/s), stilstaan = 0, in de auto = 0. Geen consolefouten.
- **Hout:** geen aparte ondergrond; BGT `kunstwerk` (steiger/keermuur/perron) is gemengd, dus blijft `tile`. Open punt.

## 5. Water
`currentBuffer` (stromende Dijle: breedbandig geruis + 175 opstijgende toontjes) vervangen door stil grachtwater tegen de kade: zachte lage ondertoon, om de 0,8–2,6 s een golfje dat klotst (ruis door een meelopend lowpass 120 → ~800 Hz, aanzwellen/wegzuigen), soms een hol klokje in een voeg, een paar druppels; hoogdoorlaat 70 Hz tegen onhoorbare sub-bas. Gemeten op 2 m van de kade: RMS -43 dB (was -41), centroid 640 Hz (was 3,1 kHz; 25 % boven 3 kHz → 0 %). Bereik/niveau (`waterLevel`, 12 m) ongewijzigd.

## 6. Warenmarkt (extra)
`src/marketSound.js` + pure `src/lib/marketSound.js`, aangeroepen uit `src/geluid.js` (Omgeving-kanaal) met `market.life.actors`; main.js geeft `market` mee aan `createGeluid`.
- Alleen als de marktfiguren zichtbaar zijn (= marktdag + marktfase uit `marketLife`), binnen 38 m, sterker naarmate er meer mensen dichtbij zijn (`marketMix`).
- Geroezemoes: de bestaande terrasopname (Terras.mp3, CC0, xkeril) in overlappende stukken van 7–12 s, iets lager afgespeeld, lowpass 1,9 kHz, panner op het zwaartepunt van wat je hoort. Gemeten met 40 mensen rond je: RMS -36 dB.
- Marktgeroep: formantsynthese (zaagtand met vibrato door drie bandfilters per klinker) met het ritme/de klinkers van "verse haring!", "drie voor tien!", "kijken kijken!" e.d.; toon stijgt naar de beklemtoonde lettergreep en zakt op de laatste; man- of vrouwenstem; vanaf de dichtstbijzijnde koopman (≤ 26 m), elke 3,5–12 s (drukker = vaker), lowpass 3,2 kHz. Op 6 m: piek ≈ -30 dBFS (zacht, boven het geroezemoes uit). In het spel: 3 roepen in 12 s stilstaan op de Vismarkt.
- Credits/README: Terras.mp3-regel vermeldt nu ook de warenmarkt (geen nieuwe bron).

## Gewijzigde bestanden
`src/audio.js`, `src/lib/audioMath.js`, `src/lib/engineSynth.js` (nieuw), `src/lib/roadSound.js`, `src/lib/footsteps.js`, `src/geluid.js`, `src/lib/waterSound.js`, `src/marketSound.js` (nieuw), `src/lib/marketSound.js` (nieuw), `src/character.js` (+`gait()`), `src/player.js` (+`gait`-getter), `src/main.js` (2 kleine wijzigingen: `market` in `createGeluid`, `gait` in `geluid.update`), `src/credits.js`, `README.md`, `docs/map.md`, `tests/audioMath.test.js`, `tests/geluid.test.js`.

Tests: `tests/audioMath.test.js` (toerenmodel: stationair, optrekken door alle versnellingen met dip bij het schakelen, koppelingsslip, cruise, terugschakelen, achteruit; lastklank; banden; piepen) en `tests/geluid.test.js` (voetcontact op fase incl. lusgrens/fps/achteruit, leuven-pas, stapklank, gekabbel-lus, marktmix/roep). 64 tests groen in de eigen + verwante bestanden; volledige suite niet gedraaid (doet de landing).

## Luisteren (http://localhost:5173)
- Auto optrekken/remmen (stationair, schakelen, uitrollen, piepen met spatie): `?x=-80&z=850&h=0` — W vol gas, loslaten, S remmen, spatie in een bocht.
- Lopen op klinkers (Vismarkt, marktdag, met geroezemoes en marktgeroep): `?x=-90&z=255&h=1.17&date=2026-12-19&time=11:00` — E uitstappen, W lopen, Shift rennen.
- Lopen op gras (Noorderplantsoen): `?x=-735&z=-552&h=0.49`
- Lopen op asfalt: `?x=-80&z=850&h=0` (uitstappen op de rijbaan).
- Water (kade): `?x=-552&z=86&kerstmarkt=0` — naar de kaderand lopen.
- Zonder het stadsgeluid (A/B): `&geluid=0` (motor blijft het nieuwe).

## Open punten / zorgen
- Geen motorsample (CC0-loop) — synth; als de gebruiker het nog "synthetisch" vindt: CC0-loop zoeken die zonder login te downloaden is.
- Geen houten ondergrond voor voetstappen (BGT `kunstwerk` gemengd).
- Rennen niet in-game geverifieerd (headless liep de figuur vast tegen een kraam); de fase-logica is unit-getest voor beide clips.
- Verkeersniveau bewust niet naar leuven's 0,2 verlaagd; als het verkeer te dominant blijkt: `RoadSound`-uitgang in `geluid.js` via een eigen gain (~0,5).
- Mute (M) en de kanaalknoppen werken voor alles (alles hangt aan master/kanalen); marktgeroep loopt niet via speechSynthesis.
