# Herestraat, plak 5 (56, 58, 60, 59, 61 en 63)

Script `scripts/bake/herestraat-5.mjs` → `public/models/herestraat-5.glb`: acht knopen, 11 956 driehoeken, 774 kB.
Er zijn geen nieuwe materialen, dus er komen geen draw calls bij (niet apart gemeten met `?stats=1`). De werkwijze staat
in `docs/panden.md`. Het straatdek is in plak 1 vastgelegd (`docs/straatdek.md`); hier is het niet aangeraakt.

| pleister | schrijnwerk | glas | natuursteen | neon | baksteen | steenplaat | ijzer | dak |
|---|---|---|---|---|---|---|---|---|
| 3777 | 3872 | 301 | 952 | 994 | 456 | 698 | 892 | 14 |

## BAG ↔ gevel (gecontroleerd)

De straatref-spec had voor alle zes panden geschatte rijen. Mapillary heeft hier geen beelden (alleen de reeks
2018-09-04 bij de Kleine Pelsterstraat). De indeling is gecontroleerd met:

- **huisnummers:** "56" naast de pui op de Commons-foto van 56, "59" op de pui van 59 (beide Hardscarf 2014);
- **buren aan de fotoranden:** de foto van 58 toont links de witte gevel van 56 (met "56") en rechts de gele
  kroonlijst en het verticale bord van 60; de foto van 60 toont links de baksteen van 58 en rechts het warenhuis op 62;
- **OSM-winkels:** juwelier in 918582 (60), kleding in 946982 (56), winkel in 918581 (58; Commons 2023 bevestigt de
  pui van 58 naast de klok van 60), lingerie in 955990 (61; ook op de rand van de foto's van 59) en sport in 906596 (63);
- **foto 2004** (Fruggo): de westwand vanaf 67 naar het noorden: 65 (licht baksteen), 63 (rood met witte banden), 61
  (grijs, vlak) en 59 (met verticaal bord);
- **posetest:** in de nulmeting (`ronde0/`) en ronde 1 valt elke gerectificeerde gevel op zijn BAG-blok (overlay).

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `h56-voor` | 0014100010946982 | 56; Gelkingestraat 45 | Wit eclectisch pleister, vier assen, vensters met afgeronde hoeken tussen pilasters, stucornament, arcadefries, donkere kroonlijst; witte pui met opschrift MODE. **Gezien** (gerectificeerd). De RCE-omschrijving (topgevel 1557) gaat over het achterhuis |
| `h56-strook` | (BAG-gat 56\|58, 0,2 m) | – | Witte gevelrand met kroonlijst |
| `h58-voor` | 0014100010918581 | 58 | Art Deco: gemêleerde baksteen, oranjerode kozijnen, gefacetteerde erker met luifel, twee raamstroken, getrapte top met sierstuk; pui grijs graniet met donkere banden. **Gezien** (gerectificeerd) |
| `h58-strook` | (BAG-gat 58\|60, 0,1 m) | – | Donkere naad |
| `h60-voor` | 0014100010918582 | 60; Gelkingestraat 45b | Neo-Barok: donker paarsbruine baksteen, rondboogvensters in gele omlijstingen met kuiven, geel hoofdgestel met consoleparen; zwart granieten pui, beige zonneschermen, groen opschrift JUWELIER. **Gezien**; onderkant van de foto afgesneden, schaal via de lekdorpel (4,95 m) op de foto van 58 |
| `h59-voor` | 0014100010948960 | 59 | Crème pleister met olijfgroene vensterpanelen en wit stucornament, kroonlijst op modillons, rood schilddak; roodbruin granieten pui, grijze luifelkast, oranje bordkast (merkkleur als vlak, opschrift WONEN). De BAG-gevel omvat aan de noordkant ook de gangdeur (1,6 m). **Gezien** (gerectificeerd) |
| `h61-voor` | 0014100010955990 | 61 | 1963: lichtgrijze marmerplaten, twee raamstroken met ringen in de borstwering, zwarte pui. Alleen de noordrand gezien; **grotendeels geschat** |
| `h63-voor` | 0014100010906596 | 63 | 1915: rode baksteen met witte banden langs de penanten, drie assen, rondbogen boven, opgetrokken middenstuk; donkere pui. Alleen klein en schuin op de foto uit 2004: kleur en type **gezien**, maten **geschat** |

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): ONLY (witte letters), SCHAAP+CITROEN (groen) met verticaal ROLEX-bord, BLOKKER op de oranje bordkast plus een verticaal BLOKKER-bord.

## Bronnen

De beelden staan alleen in `.cache/panden/herestraat-5/` (gitignored) en komen nooit in het spel.

**Wikimedia Commons**:

| Foto | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Groningen - Herestraat 56.jpg](https://commons.wikimedia.org/wiki/File:Groningen_-_Herestraat_56.jpg) | 56 frontaal (van links). Standpunt 1 | Hardscarf, 2014-04-11 | CC BY-SA 3.0 nl |
| [Groningen - Herestraat 58.jpg](https://commons.wikimedia.org/wiki/File:Groningen_-_Herestraat_58.jpg) | 58 frontaal, randen van 56 en 60. Standpunt 2 | Hardscarf, 2014-04-11 | CC BY-SA 3.0 nl |
| [Herestraat 60.jpg](https://commons.wikimedia.org/wiki/File:Herestraat_60.jpg) | 60 frontaal. Standpunt 3 | Hardscarf, 2014-03-02 | CC BY-SA 3.0 nl |
| [Groningen - Herestraat 59 (2).jpg](https://commons.wikimedia.org/wiki/File:Groningen_-_Herestraat_59_(2).jpg) | 59 frontaal, rand van 61. Standpunt 4 | Hardscarf, 2014-04-11 | CC BY-SA 3.0 nl |
| [Groningen - Herestraat 59 (1).jpg](https://commons.wikimedia.org/wiki/File:Groningen_-_Herestraat_59_(1).jpg) | 59 van rechts, noordrand van 61 (alleen gekeken) | Hardscarf, 2014-04-11 | CC BY-SA 3.0 nl |
| [Herestraat 58 Groningen PMA Huurman.jpg](https://commons.wikimedia.org/wiki/File:Herestraat_58_Groningen_PMA_Huurman.jpg) | Bovengevel van 58 (alleen gekeken) | Gouwenaar, 2010-08-19 | Publiek domein |
| [Herestraat Groningen.JPG](https://commons.wikimedia.org/wiki/File:Herestraat_Groningen.JPG) | Straatbeeld naar het noorden, 63 en 61. Standpunt 5 | Fruggo, 2004-08 | CC BY 1.0 |
| [Normal, Groningen (2023) 01](https://commons.wikimedia.org/wiki/File:Normal,_Groningen_(2023)_01.jpg) en [02](https://commons.wikimedia.org/wiki/File:Normal,_Groningen_(2023)_02.jpg) | Pui van 58 in 2023, rand van 60 (alleen gekeken) | Donald Trung, 2023-01-03 | CC BY-SA 4.0 |

## Maten: gezien vs geschat

- **Breedtes** uit de BAG: 56 7,56; 58 7,62; 60 7,88; 59 9,36 (gevel 7,75 + gangdeur); 61 7,47; 63 7,96 m.
- **56, 58, 59, 60:** de foto's zijn niet perspectiefgecorrigeerd. Per foto is de camerapose opgelost uit de gevelhoeken
  op de BAG-breedte (`scratchpad/herestraat-5/solve2.mjs`, de solver van plak OK-2 met vrije hoofdpuntverschuiving en
  vrije breedtes), daarna is de gevel gerectificeerd (100 px/m) en afgelezen. Hoogtes ± 0,3 m:
  56 pui 4,85, kroonlijst 13,0–13,8; 58 pui 4,45, schouders 12,65, top 13,4; 60 lekdorpel 4,7–4,95, kroonlijst 11,55;
  59 pui 4,7, kroonlijst 9,6.
- De foto's spreken elkaar ~5 % tegen in de verticale schaal (56/60 tegen 58); gekozen is de oplossing met de laagste
  restfout, voor 60 met de lekdorpelhoogte van de foto van 58.
- **61 en 63:** grotendeels geschat (assen, verdiepingshoogtes, top).

## Standpunten

- 1–4: frontale Commons-foto's, aangevuld tot 4:3 (grijze banden; bij 56 links extra, zodat het hoofdpunt in het
  midden ligt). Poses met de solver, camera binnen de straat begrensd (rms 4–12 px). De vrije poses lagen 1–4 m in de
  puien van de overkant (fotograaf in een portiek); daar staat in het spel een muur.
- 5: de foto uit 2004, met de hand gezet; alleen een grove controle van 63/61 (de camera staat niet precies goed).

```standpunten
1 foto:panden/herestraat-5/ref/p56.jpg campos=88.58,2.24,339.21 look=98.26,4.69,339.81 up=-0.248,0.968,0.046 fov=52.4
2 foto:panden/herestraat-5/ref/p58.jpg campos=91.59,1.49,349.59 look=101.13,4.42,350.20 up=-0.291,0.956,-0.034 fov=50.2
3 foto:panden/herestraat-5/ref/p60.jpg campos=94.30,2.20,354.91 look=103.87,4.62,356.46 up=-0.242,0.970,-0.018 fov=43.1
4 foto:panden/herestraat-5/ref/p59.jpg campos=104.02,2.20,347.98 look=94.49,4.29,345.80 up=0.205,0.978,0.041 fov=48.2
5 foto:panden/herestraat-5/ref/p2004.jpg campos=112.5,1.7,385.0 look=106.0,2.4,375.6 fov=50
```

## Rondes

- **Ronde 0** (`ronde0/`): nulmeting met de generator (`&panden=0`); standpunten 1 en 3 stonden in een gebouw en zijn
  met de begrensde pose opnieuw gezet.
- **Ronde 1** (`ronde1/`): eerste versie. Breedtes en hoogtes vallen binnen een paar procent op de foto's. De bordkast
  van 59 had een witte voorplaat; de baksteen van 58 was te effen roze.
- **Ronde 2** (`ronde2/`): 58 grijzer, bordkast 59 oranje met opschrift, schilddak van 59 steiler (was achter de lijst
  verdwenen), standpunt 5 toegevoegd.
- **Ronde 3** (`ronde3/`): alle vijf standpunten; **ronde 4** (`ronde4/`): alleen standpunt 5 verzet.

Wat nog verschilt:
- In standpunt 2 en 3 hangt een spandoek (generator) voor 60.
- Etalages renderen licht (etalage-shader); de puien van 58 en 60 zijn op de foto donkerder.
- 61 en 63 zijn grotendeels geschat; 63 heeft op de foto rijker sierwerk in de top.
- Buren 54 (geel baksteen op de foto, rood in het spel), 57 (zwarte natuursteen) en 62 (warenhuis) zijn generator.

## Spawn-URL's

- 56/58/60: `?campos=91.6,1.6,349.6&look=101.1,4.4,350.2&fov=60&kerstmarkt=0`
- 59 en 61: `?campos=104.0,1.7,348.0&look=94.5,4.3,345.8&fov=60&kerstmarkt=0`
- 63 en 61 (naar het noorden): `?campos=104.0,1.7,368.0&look=94.0,4.0,352.0&fov=60&kerstmarkt=0`
- Lopen: `?x=98&z=350&kerstmarkt=0`
