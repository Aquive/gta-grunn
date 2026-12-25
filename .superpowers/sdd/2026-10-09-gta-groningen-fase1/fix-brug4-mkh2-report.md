# fix-brug4-mkh2: Brugstraat plak 4 en Martinikerkhof plak 2
Branch `wt/brug4-mkh2` (2 commits + rapport), niet gemerged of gepusht. Geen van de 13 BAG-id's was eerder gebakken. Volledige vitest: 364 bestanden / 4030 tests groen.

| Plak | Script → GLB | Knopen | Driehoeken | kB | glb-coplanar | Draw calls |
|---|---|---|---|---|---|---|
| brugstraat-4 (29 hoek, 27, 25, 23, 28, 24) | `scripts/bake/brugstraat-4.mjs` | 7 (29 heeft voor- en westgevel) | 12,7k | 195 | 55 m² (kozijn/glas, zelfde patroon als brugstraat-3: 28 m²) | +0 |
| martinikerkhof-2 (22, 24, 25, 28, 29, 30, 31) | `scripts/bake/martinikerkhof-2.mjs` | 7 | 11,1k | 176 | 79 m² | +0 |

Docs: `docs/panden/brugstraat-4.md`, `docs/panden/martinikerkhof-2.md` (gezien vs geschat per knoop, bronnen).

## Spawn-URL's (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Brugstraat 29 hoek `?campos=-456.5,1.7,319.5&look=-441.0,8,306.0&fov=64`; galerij 23–27 (vanuit het oosten) `?campos=-413.8,1.6,313.8&look=-423.7,1.7,315.2&fov=54`; 24/28 zuidwand `?campos=-414.4,1.6,314.1&look=-424.3,2.8,313.5&fov=54`
- Martinikerkhof 25 `?campos=155.5,1.7,-119.5&look=147.4,5,-133.4&fov=58`; 30 (west) `?campos=141.3,1.7,-95.1&look=127.4,5,-96.5&fov=60`; 28/29 `?campos=152.2,1.6,-128.5&look=143.5,2.2,-123.5&fov=53`

## Bevindingen / zorgen
- **Adres-id's:** Brugstraat 24 (RCE 18433, "oudste woonhuis") komt op de foto als taupe 19e-eeuwse boogfront; BAG-pand 24 is 4,8 + 3,5 m en is als één gevel van 8,4 m gebakken. Brugstraat 28 (crème/roze, 3 boogramen) is onzeker geïdentificeerd (alleen schuin, via BAG-ligging).
- Martinikerkhof 22: de foto toont twee panden onder één schilddak; alleen het BAG-deel (7,1 m) gebakken, assen geschat. 24 en 22 niet vergeleken (geen standpunt, max 3 shots).
- Hoek Brugstraat 29: de afgeschuinde hoek zit niet in het model (BAG is rechthoek); west- en zuidgevel zijn aparte knopen.
- Kleuren: wit (zon gemeten), granietpilaren (zon gemeten); baksteen, oker, taupe, roze, rood van 28 zijn bewolkt/geschat of op het oog bijgesteld na de vergelijking (te oranje in zon) — herijken kan met een zonfoto.
- Commons-downloads stuiten snel op 429 (rate limit upload.wikimedia.org); met `iiurlwidth=1600` en 6 s pauze lukt het.
- Open: `public/changelog.json` niet gecommit; vite 5471 gestopt. Hulpscripts: `/private/tmp/claude-501/s/219603948244/scratchpad/brug4-mkh2/`; referenties `.cache/panden/brug4-mkh2/ref/` (gitignored).
