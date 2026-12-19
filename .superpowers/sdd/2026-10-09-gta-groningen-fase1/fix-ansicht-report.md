# fix-ansicht: ansichtkaart-kadermodus

Toets **I** (vrij; P = fotomodus, O = route, V = Verken) en pilknop "Ansichtkaart I" rechtsboven (touch: dezelfde pil in de HUD).
- `src/ansicht.js` overlay: kader met de echte kaartlaag (rand, Groeten uit Groningen + plaatsnaam van de speler, postzegel, stempel), rest gedimd; wereld bevroren via freecam.
- Slepen/1 vinger = kijken, wiel/knijpen/+/- = zoom (fov 22-80), WASD/pijltjes = verschuiven, Enter/"Maak kaart" = render op volle resolutie, uitsnede = beeldvlak van het kader. Resultaat: Bewaar (Verken-galerij) / Download PNG / Opnieuw kadreren; Esc = terug of stop.
- `src/postcard.js` is nu de enige bron voor kaartlaag en samenstelling (verken.capture gebruikt hem ook). Exportbreedte 1600-3200 px afhankelijk van schermpixels.
- Camera-occlusie: kadermodus gebruikt de vrije camera, waar camClip toch idle is: geen conflict, geen merge nodig.
- Controle: tests/ansicht, controls, verken, verkenFoto groen; 1 browserrun (frame + resultaat 1600x1067, geen consolefouten).

Zorgen
- `src/touch.js` gebruikt `gas`, `brake`, `menuBtn`, `vBtn`, `eBtn` zonder definitie (ReferenceError op touchapparaten?) - bestond al op fase1, niet aangeraakt.
- Verticale zwarte lijn midden in beeld op het Waagplein (bij ?x=-8&z=60) in canvas zelf, ook in de kaart: bestaand renderartefact (naad), niet van deze taak.
- Export is niet hoger dan schermresolutie (geen extra pixelratio) ivm post-processing; op retina ~2x.
