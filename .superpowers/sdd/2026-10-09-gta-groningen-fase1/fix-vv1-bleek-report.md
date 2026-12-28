# fix-vv1-bleek: Verlengde Visserstraat 7–13 gebakken, Bleekveld niet

## Plak 1: Verlengde Visserstraat (gebakken, commit op wt/vv1-bleek)
- Panden 13, 11, 9, 7 (BAG 0014100010925146 / …949359 / …913963 / …939272) → `public/models/verlengde-visserstraat-1.glb`, ~3,9k driehoeken, 76 kB, +0 draw calls (bestaande materialen). Script `scripts/bake/verlengde-visserstraat-1.mjs`, doc `docs/panden/verlengde-visserstraat-1.md`.
- Spawn: `http://localhost:5173/?x=-636&z=100&h=-0.22&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`
- Nr. 3 (…935093) NIET gebakken: alleen een zijdelingse foto (Mapillary 186728706651278, ± 40°), geen frontale.
- Foto's: Mapillary 447696040052595, 481906069933063, 259770879474205 (alle 2021-12-08, dashcam, lage winterzon: gevel overbelicht, kozijnen wit geklipt), 186728706651278 (2020, bewolkt). Poses lagen meters ernaast → `foto:`-standpunten met eigen campos/look, 4:3 met grijze banden. Volgorde 13→11→9→7 bevestigd op drie beelden.
- Kleur: baksteen **#654c46** gemeten op de bewolkte foto (oostrand nr. 7, vak 52,250,26,140, `--bewolkt --wb 26,330,9,100`); dit is een fotogemiddelde = *geschat*. Voor 9/11/13 dezelfde hex (zonfoto's te overbelicht om apart te meten). Kozijnen/deuren/dak geschat.
- Vergelijking: 1 ronde (3 standpunten), volgorde/breedtes/hoogtes kloppen; geen verbeterronde nodig. Controle gaf wel dat de steen donkerder paarsbruin is dan de zonfoto's (die zijn overbelicht).
- Geschat: asposities (±0,2 m), verdeling 9/11/13, deur van 11, brede witte deur van 7, dakkapel van 7.

## Plak 2: Bleekveld (NIET gebakken)
- Bleekveld 19 (…928368), 18 (…928369), 58 (…942455): BAG-panden uit 1983, 2 lagen, 5,6 m. Op de Mapillary-beelden van 2025-06-13 (617221334060580, 704267365647617, 594553539907527, 1411252840122552) staat op die plek een grasstrook met bomen en een modern appartementenblok, géén laagbouw: de BAG-data in het spel lijkt verouderd (gesloopt/vervangen). Geen bruikbare foto → niet bakken. **Open punt:** ook de generatorpanden op deze footprints kloppen waarschijnlijk niet meer (backlog).
- Turfsingel 58 (…944661): alleen grazende beelden (909889186262616, 215179936837572, 206602824441242; ± 65° van de gevel, ≈ 3 van de 10,5 m zichtbaar); moderne bruine baksteen met mintgroene kozijnen, 3 lagen, balkonvleugel links. Te weinig gevel zichtbaar → niet bakken. Een frontale foto (of Commons) zou genoeg zijn.
- Walstraat 26 en Bleekveld 33-40 volgens opdracht niet.
