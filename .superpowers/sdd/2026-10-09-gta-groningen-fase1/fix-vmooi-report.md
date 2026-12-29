# fix-vmooi
- `src/lib/graphicsFlags.js` (puur: `resolveGraphics`, `parseStored`, `createFpsWatch`) + `src/lib/graphicsBoot.js` (eerste import van main.js; zet aan-vlaggen in de URL, dus alle bestaande lezers ongewijzigd: geen enkel lezerbestand aangeraakt, ook niet van vschaduw2/vstijl2).
- Rangorde: losse URL-vlag > `?mooi=1|0` > bewaarde menukeuze (`gta-grun.grafisch`) > uit.
- `src/grafischMenu.js`: blok "Grafisch (proef)" onder Instellingen (schakelaar per onderdeel, Alles mooi/Alles uit; wisselen herlaadt, URL-vlaggen worden gewist zodat keuze telt), sneltoets F9, fps-wacht (alleen als er onderdelen aan staan; 5 s < 40 fps → één melding, schakelt niets uit). menu.js: `addSection`, `show` op de api. Help: F9 in controls.js + `?mooi=1` in URL-lijst, strings nl/gn.
- Tests: tests/graphicsFlags.test.js, controls.test.js groen. Browserrun: `?mooi=1&blur=0` → URL krijgt de zeven andere vlaggen; F9 opent menu bij Instellingen, geen consolefouten.
- Poort 5292 was bezet door vstijl2 (snap0); ik gebruikte 5293.
- Open: wisselen herlaadt (geen live); 'Alles uit' en herlaad na toggle niet end-to-end in browser getest (logica in apply(), simpel).
