# Grote Markt, plak 1 (hoekpanden): voorlopig alleen Oosterstraat 1

Script `scripts/bake/grote-markt-1.mjs` → `public/models/grote-markt-1.glb` (knoop `o1-voor`).
BAG-controle: geen van de 13 id's van plak grote-markt-1 en marktstraat-2 stond in placements.json of een bakscript.

```standpunten
1 foto:panden/grote-markt-1/ref/c-oost1.jpg campos=174.65,6.5,126.4 look=164.9,6.5,130.55 fov=75
```

| Knoop | BAG | Gevel | Bron |
|---|---|---|---|
| `o1-voor` | 0014100010909218 (Oosterstraat 1, 1300, h 14,12; Oosterstraatgevel 6,2 m) | crème pleister, 2 verdiepingen × 3 donkere ramen met bovenlichten, twee halfronde lisenen, dakkapel, pui Dönerix | Commons 'Oosterstraat 1-1f.jpg' (2017-02-12, Hardscarf, CC BY-SA 4.0), frontaal vanaf de overkant van de Oosterstraat, ~118 px/m |

**Valkuil (eerste poging):** de gevel lag op footprintzijde 155,4,127,7 → 162,3,124,7 (7,5 m): dat is de scheidingsmuur met Grote Markt 34a (Snackbar 't Hoek, `gm-west`), die ervoor staat. Daardoor zag verify-pand vanaf de Grote Markt alleen 't Hoek en leek het gebakken model te ontbreken. Oosterstraat 1 heeft alleen een gevel aan de Oosterstraat: zijde 164,7,130,4 → 162,3,124,7 (6,2 m, in lijn met Oosterstraat 3). Maten herschaald met 6,2/7,5; standpunt verplaatst naar de overkant van de Oosterstraat (foto 1:1 eerst naar 4:3 met grijze banden).

## Gemeten kleur
Commons-foto (ProPhoto→sRGB door fotokleur), lage februarizon op hetzelfde gevelvlak als Oosterstraat 3 (ook met `--zon` gemeten): `fotokleur.mjs oost1.jpg 1040,790,600,70 --zon` (band tussen de verdiepingen, 1920 px) → **#c2b4b2** (vak 1063,806,130,90 → #bfb5b0; vak 1260,430,300,90 boven de bovenramen → #c2becd). Geen wb-vak (de kozijnen zijn donker). Kozijnen #1f2124 en pui geschat.
