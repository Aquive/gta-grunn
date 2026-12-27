# fix-butjes2 (Butjesstraat plak 2)
- Gebakken: alleen Oude Boteringestraat 47 / Butjesstraat 12 (BAG 927600), `scripts/bake/butjesstraat-2.mjs`, doc `docs/panden/butjesstraat-2.md`. 2,95k driehoeken, 48 kB, +0 draw calls, glb-coplanar niet gemeten (test bakeKit/panden groen).
- Niet gebakken (geen bruikbare foto): 927602, 913427, 920472 (C48303431 = kattencafé Oude Ebbingestraat 53), 934591 (C28215786 = OB 37-39), 906495 (alleen randje).
- Baksteen `#8e5948`: bewolkte foto, geschat; wb-vak 1486,1290,12,220. Spel oogt oranjer dan de foto; niet op het oog bijgesteld.
- Valkuil: een ronding die binnen de BAG-hoek ligt wordt door de schilhoek verborgen; oplossing = extra knoop `bs12-hoek` op de diagonaal (pushShell).
- Spawn: http://localhost:5173/?campos=-187.1,1.6,-88.4&look=-178.7,4.6,-87.9&fov=56&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog
- Open: HUIS Groningen-vlag (2017), mast, kleur van tegels/banden geschat, noordgevel-traveeën geschat.
