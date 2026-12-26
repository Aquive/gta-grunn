# fix-oe67: Oude Ebbingestraat plak 6 en 7

Branch wt/oe67, `fase1` erin gemerged (schaduwijk was geland: `--schaduw --wit`). Docs: `docs/panden/oude-ebbingestraat-6.md`, `-7.md`.

## Gebakken (11 van 12 BAG-id's; geen enkele eerder gebakken)
Plak 6 (`oude-ebbingestraat-6`, ~6,5k driehoeken, 120 kB, coplanair 0,32 m²): 55, 53, 51, 49, 46. **Niet:** 46a-h (0014100010941658) = achterpand (35 m rij achter nr. 46/44), geen straatgevel, geen foto.
Plak 7 (`oude-ebbingestraat-7`, ~4,0k driehoeken, 86 kB, coplanair 0,41 m²): 47, 45, 44, 42, 40, 38.

## Spawn-URL's (poort 5173, + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- 53/51/49 (+47): `?campos=-25.0,2.0,-139.0&look=-9.0,7.0,-137.5&fov=62`
- 55: `?campos=-26.0,2.0,-148.0&look=-14.0,6.0,-148.5&fov=50`
- 46: `?campos=-14.0,2.0,-134.0&look=-27.7,5.0,-137.2&fov=50`
- 45: `?campos=-15.5,1.6,-125.0&look=-3.1,6.5,-122.5&fov=50`
- 47: `?campos=-22.0,2.0,-130.0&look=-4.0,6.0,-128.5&fov=62`
- 42/40/38: `?campos=-4.0,2.0,-117.0&look=-18.0,5.0,-117.5&fov=60`

## Gemeten hexen
53 #d4c8c5, 51 rood #9a695c (beige = 53, geschat: overbelicht), 49 #dfcabe + pui #6d5953 (allen Mapillary 2012 `--zon`); 55 wit geschat #f2f2f2 (klemt); 47 #655653 (`--zon`); **45 #86685d (`--schaduw --wit 579,478,5,68`, vakken 447,490,27,90 en 683,550,50,90)**; 46 #52575f / #39404b (schemerfoto, `--bewolkt --wb`, geschat); 42/40/38 #9d9e9a, band #67696e (dashcam bewolkt, geschat). Vakken/wit-vak/foto per pand in de docs; 45 is herrekenbaar bij een nieuwe `--schaduw`-ijking.

## Open punten / zorgen
- 45: in het referentielicht (westgevel in de schaduw) oogt de gebakken baksteen grijsbruin/mauve, de foto toont rood-bruin. Niet op het oog bijgesteld (strikte regel); eventueel nalopen bij herijking van de schaduwrekening.
- 47 is één BAG-pand met twee huizen (2,6 + 4,9 m); als één knoop gebakken.
- 44 (BAG h 3,7 m, voorbouw voor de Weeshuisgang) geheel geschat; 42/40/38 alleen globaal uit dashcambeelden (grazend), erkers/ramen geschat. Betere foto's (Commons/Mapillary frontaal) zouden de westwand 44–38 sterk verbeteren.
- Commons-GPS van de 2017-foto's (SNS Bank, Yantra enz.) wijkt tot ~25 m af: niet bruikbaar voor adrestoewijzing. Yantra = nr. 61.
- Trapgevels (53, 49) zijn driehoeken; erkers geschat (diepte 0,7 m).
- Mapillary-pose van 284478333130198 is onbruikbaar (kijkt naar het noorden): standpunten met `foto:` + campos/look. Mogelijk meer panden met dezelfde fout.
- Geen opschriften 30ML / Dance Pointe (foto 2012 toont andere namen), merken verder niet gezien.
- Volledige vitest-suite niet gedraaid (alleen tests/bakKit, panden, pandenStream: groen).
