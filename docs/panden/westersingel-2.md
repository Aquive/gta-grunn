# Westersingel, plak 2: nr. 11

Script `scripts/bake/westersingel-2.mjs` (hulpjes `huisKit.mjs`, `merk.mjs`) → `public/models/westersingel-2.glb`: één gevelknoop `ws11-voor` (BAG 0014100010931996, 5,96 m breed, BAG h 11,3 m; 1884).
Plak `p-westersingel-2` bevatte zes BAG-panden (5, 8, 7, 10, 9, 11). **Alleen nr. 11 is gebakken**: alleen daarvoor bestaat een foto van de eigen gevel (Commons, twee opnamen). Voor 5, 7, 9 (oostzijde, kijken naar het westen) en 8, 10 (westzijde) is er geen Commons-foto (de categorie Westersingel (Groningen) heeft alleen 11, 19, 27-29, 31, 33-37; 'Westersingel 5/7/8/9/10' in Commons zijn Leeuwarden/Bergum) en Mapillary dekt de straat alleen in de lengterichting (zichthoek op de gevel 55–68°, huisnummers niet te lezen, gevels maar half in beeld). Niet bakken: bij 10 en 8 zou dat een bay-window-gok worden.
Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `ws11-voor` | 0014100010931996 (11, 11a; 1884) | donkerbruine baksteen, crème lijsten, drie assen; zuilen + boogkap rond het middenraam beneden; fries "Anno 1884", kroonlijst met boogfronton, leien tentdak; winkelpui (fysiotherapie) met luifel | 5,96 m | Commons '20110327 Westersingel 11 Groningen NL.jpg' (frontaal), Commons 'Groningen Westersingel 11.JPG' (schuin), Mapillary 600938487551426 (2020-05-29; huisstijl 2020) |
Hoekpand-check: de gevelrand (−611,6/279,9 → −609,3/285,4) is de enige naar het westen (straat) kijkende footprintzijde; de zijmuren (noord naar 13, zuid naar 9) liggen op de gedeelde muren en zijn niet gekozen.
Nummering: oneven nummers staan aan de oostzijde van de straat en lopen van zuid (5) naar noord (11, 13). Het Commons-nr. 11 is de fysiotherapie-gevel; linkerbuur (noord, gele baksteen) = 13, rechterbuur (zuid, bakstenen huis met kap) = 9.

Opschriften (2020, Mapillary 600938487551426): rode fascia met witte letters: links "Fysiotherapie", luifel "fysio4", rechts "Therapie & Training" (merkBord, rood **geschat** `#c8202a`, niet gemeten: overbelicht). Op de foto van 2011 waren de banden crème met grijze letters.

## Bronnen (alleen kijkmateriaal, niet in git)
Wikimedia Commons (iiurlwidth=1600, 6 s pauze): File:20110327 Westersingel 11 Groningen NL.jpg (2011-03-27, CC BY-SA 3.0; GPS 53.216792), File:Groningen Westersingel 11.JPG (2010-11-10, CC BY-SA 3.0 nl; alleen ter controle van buurpanden).
Mapillary: 600938487551426 (2020-05-29, huisstijl 2020), 512345213457289, 403003334020785, 802729020376164, 3670909543164015 (alleen oriëntatie); geen Street View.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> --zon`)
| Onderdeel | Foto | Meetvak | Modus | wb-vak | **hex in script** |
|---|---|---|---|---|---|
| baksteen | Commons 11 (1600×3200) | 175,1520,50,500 en 540,1150,100,220 | `--zon` | geen (geen neutraal vak: crème pui is geen wit) | **#665c5b** (gemiddelde van #675d5c en #64595a; vak 930,1150,120,220 onder boomschaduw: #50494a, verworpen) |
| fries/lijsten (crème) | idem | 200,845,350,50 | `--zon` | geen | **#d0d5ce** (koel gemeten; crème sluitstenen/zuilen/penanten: **#e7e3c5**, vak 175,2450,70,400) |
| plint | idem | 420,2850,180,70 | `--zon` | geen | **#818586** |
| deur | idem | 690,2690,150,150 | `--zon` | geen | **#252826** |
| dak | idem | 560,450,300,130 | `--zon` | geen | **#424652** |
Geschat (niet gemeten): witte kozijnen `#ece8dc`, rode fascia 2020 `#c8202a`, donkere etalage-achterwand `#3b3f40`, glas. Boomtakken en luifelschaduw vallen deels in de baksteenvakken: de meting kan iets te donker zijn.

## Gezien vs geschat
**Gezien:** assen en raamhoogtes, sluitstenen, kuiven, zuilen, boogkap, fries, kroonlijst, fronton, pui met luifel en etalages (alles frontaal).
**Geschat:** roeden, achterwand van de etalages, dakkapel en schoorstenen (weggelaten), hellingen van het dak (tentdak 3,4 m diep).

## Standpunten

```standpunten
1 foto:panden/westersingel-2/ref/c11-43.jpg campos=-622.5,6.5,287.7 look=-610.45,6.5,282.65 fov=62
```

## Spawn (poort 5173; kleur: `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`)
- Westersingel 11 vanaf de overkant: `?campos=-622.5,4.0,287.7&look=-610.45,6.5,282.65&fov=50`

## Straatdek
Ongewijzigd.
