# Turftorenstraat plak 4+5 (agent turf-4-5): alleen Hoge der A 15-1 / 15 gebakken

Script `scripts/bake/hoge-der-a-15.mjs` → `public/models/hoge-der-a-15.glb`: BAG 0014100010937434 (Hoge der A 14/15/15-1, 1600), twee gevelknopen:
- `hda15-voor` (8,52 m, kijkt naar het westen, de Hoge der A/Aa): links crème hoekpand 15-1 (grote pui met drie ruiten, deur met luifel en trap, twee assen met grijze stucomlijsting, borstweringen), rechts nr. 15 (bordeaux kozijnen, winkelpui met glas-in-lood bovenlicht, zwarte tegelplint, drie boogramen, twee ramen).
- `hda15-zij` (19,54 m, kijkt naar het noorden, de Turftorenstraat in): vlak gepleisterd met twee bandjes en acht assen smalle ramen (assen **geschat**; op de foto alleen de westhoek schuin).

**Hoekpandcontrole:** de zuidzijde van deze footprint (−459,5/192,2 → −446/186,9) is de gedeelde muur met Hoge der A 14 (BAG 909323, gebakken in `hoge-der-a-4`); de voorgevel is daarom de westzijde (8,5 m). De eerste poging (zuidzijde als voorgevel) stond onzichtbaar achter dat buurpand.

## Bron en kleuren
Commons `File:20100806 Hoge der A 15 15-1 Groningen NL.jpg` (2010-08-06, CC BY-SA 3.0, zon, schuin vanaf het zuidwesten; Commons-categorie 'Hoge der A 15 (Groningen)', coördinaten gecontroleerd). Standpunt = foto, `.cache/panden/turftorenstraat-5/ref/hda15.jpg` (gitignored).
| Onderdeel | Vak (foto 1920×2743) | Modus | hex | status |
|---|---|---|---|---|
| grijze stucomlijsting | 638,620,18,110 | `--zon` | **#94968d** | gemeten |
| bordeaux kozijnen/pui | 1372,1800,18,110 | `--zon` | **#56363f** | gemeten |
| crème gevel 15-1 | 470,1560,150,90 | `--zon` | `#fcf9ec` | **geschat**: foto klemt (LET OP: #fffff6; gemiddeld #e1dccc) |
| lila-witte gevel nr. 15 | 1500,1670,180,70 | `--zon` | `#f4f1f0` | **geschat**: klemt (gemiddeld #ccc5c2) |
| noordgevel | 230,1630,90,100 | `--schaduw --wit` | `#cfc6b4` | **geschat**: het witte anker (smal kozijn) gaf #3b4246 (onbetrouwbaar), geen herberekening mogelijk |
| dak | — | — | `#2f3033` | geschat (leien) |
Geen wb nodig of mogelijk (geen neutraal vak in dezelfde zon dat niet klemt).

## Gezien vs geschat
Gezien: voorgevel 15-1/15 (assen, hoogtes, lijsten, pui, kleuren). Geschat: breedteverdeling 5,3 m crème / 3,2 m nr. 15 (perspectief), noordgevel volledig (assen, ramen), daken.

## Niet gebakken (geen bruikbare foto)
Zie het rapport `.superpowers/sdd/2026-10-09-gta-groningen-fase1/fix-turf-4-5-report.md`.

```standpunten
1 foto:panden/turftorenstraat-5/ref/hda15.jpg campos=-474.0,2.5,198.0 look=-460.0,5.5,186.0 fov=40
```

## Spawn (poort 5173)
`?campos=-474.0,2.5,198.0&look=-460.0,5.5,186.0&fov=40&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`
Kosten: 3,3k driehoeken, 49 kB, +0 draw calls, glb-coplanar 0,9 m² (< 5).
