# Stoeldraaierstraat, plak 1: oostkant (oneven) nr. 31-35, 25 en 23

Script `scripts/bake/stoeldraaierstraat-1.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/stoeldraaierstraat-1.glb`: drie gevelknopen (`sd31-voor`, `sd25-voor`, `sd23-voor`).
Gecontroleerd: geen van de drie BAG-id's was eerder gebakken (`placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`). Uit plak 1 **niet** gebakken: 921034 (56-70, west), 921022 (Akerkstraat 17-1 / nr. 54: Akerkstraat-agent), 941687 (17-19, geen bruikbare foto in de opdracht).
Oostkant: gevels kijken naar het westen, links = noord. Volgorde van noord naar zuid: 31-35 → (Soephuisstraatje-pand 27-29, niet in de plak) → 25 → 23.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `sd31-voor` | 0014100010906531 (31-35; 1950, h 13,54) | bruine baksteen, vier lagen, brede winkelpui met donkere fascia en oranje luifel, links een breed raam met glasopdruk 'Groningen', rechts een klein raam, bovenin twee ramen | 11,85 m | Mapillary 461496024917819 en 1607692046089891 (2020) |
| `sd25-voor` | 0014100010909141 (Stoeldraaierstraat 25 + Soephuisstraatje 18-1…18-5; 1954, h 13,54) | wit geschilderde baksteen, vier lagen: etalageboxen, ingangen met pijlers en ronde Woldring-bordjes, grijze glaspui/panelen, grijze erkers, olijfgroene balkondoos, uitkragend dak | 13,70 m | Commons c32149123 (2014, vanaf het noordwesten), Mapillary 167343391989602 en 3946848675393324 |
| `sd23-voor` | 0014100010920516 (23, 23a, 23b; 1952, h 9,61) | gele baksteen met witte kozijnen, drie lagen, glazen pui, wit luifeltje, breed raam met gele gordijnen, balkonbakje, wit uitkragend dak | 6,52 m | Mapillary 167343391989602, 277237360810226 en 2893701387537841 |

Opschrift: **woldring** (ronde witte bordjes op de pijlers van nr. 25, zoals op Commons 2014; de bordjes staan nog op Mapillary 2020 al leeg/Pasta Fabriek op de linker etalage). De glasopdruk 'Groningen' van nr. 31-35 is niet nagemaakt.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons: File:Groningen - Stoeldraaierstraat 21-25 Soephuisstraatje 18.jpg (pageid 32149123, 2014-04-11, CC BY-SA 3.0 nl; categorie gemeentelijke monumenten Groningen; wand in de schaduw, zon van rechts; ICC-profiel 'c2'). Het buurpand 27 (File:Groningen - Stoeldraaierstraat 27 - Soephuisstraatje 15-19.jpg, pageid 32149478) staat niet in de plak.
Mapillary (CC BY-SA 4.0, 2020, schuin 45-55°, zon): 461496024917819 (2020-05-29), 1607692046089891 (2020-06-22), 167343391989602 en 3946848675393324 (2020-05-29), 277237360810226 (2020-05-29), 2893701387537841 (2020-04-16). Geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon] [--wit]`)
| Pand | Foto | Meetvak | Modus | wb/wit-vak | **hex in script** |
|---|---|---|---|---|---|
| 31-35 baksteen | Mapillary 461496024917819 (2048×1536) | 400,140,50,260 | `--zon` | geen (geen wit in dezelfde zon) | **#908575** (controle vak 260,510,160,60: #8a7d71) |
| 23 gele baksteen | Mapillary 167343391989602 | 530,200,30,200 | `--zon` | geen | **#bba285** (6 % overbelicht: ondergrens, **geschat**) |
| 25 wit geschilderd | Mapillary 167343391989602 | 10,300,55,250 | `--zon` | geen | `#ffffff` klemt: **geschat** als #e8e6dd (zelfde wit als de kozijnen) |
| 25 grijs (erkers/panelen) | Commons c32149123 (wand in schaduw) | 1520,1190,90,190 | geen anker | geen wit kozijn ≥ 8 px in dezelfde schaduw | #cfd1d4 (schaduw) → **#c4c7ca geschat** |
| 25 olijfdoos / pijlers | idem | 1120,760,45,400 / 1270,1800,100,400 | idem | idem | #807e72 / #6d7c8b → **#86846f / #aeb2b6 geschat** |
Geschat (niet gemeten): alle kozijnen (wit #e8e6dd), glas, ijzerwerk, daken (#5d6166), fascia (#3d3f42) en oranje luifel (#c4552b) van 31-35, houten dakonderkant van 25 (#8c8575).

## Gezien vs geschat
**Gezien:** 25 de indeling in vier lagen en vier assen (Commons, Mapillary), ingangen met pijlers en bordjes, erkers, balkondoos; 23 pui, luifel, gordijnraam, balkonbakje, dakrand; 31-35 pui, fascia, luifel, brede ramen links en kleine ramen rechts op de eerste twee lagen.
**Geschat:** alle hoogtes en asposities (62 px/m aan de noordhoek van 25; 125 px/m bij 23; 75 px/m bij 31-35), de bovenste verdieping van 31-35, de volledige rechterhelft van 23 bovenin, daken.

## Standpunten

```standpunten
1 mapillary:167343391989602
2 mapillary:461496024917819
3 foto:panden/stoeldraaierstraat-1/ref/c32149123-43.jpg campos=-221.0,1.7,161.0 look=-207.0,7.0,180.0 fov=60
```

Vite `--url http://localhost:5473/`; Commons-foto gepad naar 4:3 met grijze banden (`.cache/panden/stoeldraaierstraat-1/ref/c32149123-43.jpg`, niet in git). Beoordelen in het referentielicht (`--time 12:00 --extra "&date=2026-06-21&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog"`).
