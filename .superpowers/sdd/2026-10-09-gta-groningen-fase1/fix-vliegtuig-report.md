# vliegtuig — reclamevliegtuig met sleepbanner
Spawn-URL: http://localhost:5173/?vliegtuig=1&x=47&z=113.5&h=0.14&time=12:00&weer=droog (vliegtuig komt na ~0,5 s speltijd, 120-250 m hoog; kijk omhoog / gebruik V of de camera). `?vliegtuig=0` = uit; zonder = elke 3-6 min (eerste 2-4 min), 8-19,5 u, droog, wind < 0,6.
- `src/lib/vliegtuig.js` (pure logica: route Catmull-Rom langs 2-4 Verken-landmarks incl. de plek bij de speler, bochtstraal >= 180 m, tekstkeuze met context, doppler, bannergeometrie), `src/vliegtuig.js` (mesh: romp, prop, banner = 3 draw calls, golving in vertexshader, canvas-texture per vlucht), `src/lib/propSound.js` (WebAudio, via `audio.context()`, schaalt met geluid.levels.ambience; geen wijziging in audio.js/geluid.js).
- 51 teksten (`vt.*` in strings.js nl, 15 ook gn), context: modus, minuten, km/u, score, ontdekt, tijd, weer, plaats onder de route.
- main.js: 1 import, 1 create-regel, 1 safe()-aanroep. Verbeteringen-item `reclamevliegtuig`. Tests `tests/vliegtuig.test.js` (19, groen) + verken/strings groen.
- Controle: 2 shots, 58-60 fps, tekst leesbaar en juist gericht, 152 -> 157 calls in beeld (incl. 3 nieuwe).
Open: geen schaduw; banner onbelicht (dimt 's avonds via kleur); gn-teksten beperkt.
