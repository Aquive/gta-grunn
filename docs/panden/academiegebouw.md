# Academiegebouw Rijksuniversiteit Groningen (Broerstraat 5)

Gebakken model volgens `docs/panden.md`. Het script is `scripts/bake/academiegebouw.mjs` en schrijft `public/models/academiegebouw.glb`.

Neorenaissance, 1906–1909, architect J.A.W. Vrijman (Rijksgebouwendienst), na de brand van 1906; rijksmonument 485446.

## Plaatsing

- Knoop `academiegebouw` (voorbouw, toren) op de voorgevellijn van BAG `0014100010960215` (Broerstraat/Academieplein). Die lijn loopt
  van de westhoek (-258,8; 31,8) naar de oosthoek (-192,2; 0,5) en is 73,6 m lang. Het anker ligt op (-225,5; 16,15),
  de richting is 154,8°.
- `edgePlacement` wordt direct gebruikt, niet `gevel()`: het model is het hele pand en staat precies op de footprint.
- Het pand stond dubbel in de stadsdata:
  - als OSM-landmark `academiegebouw` (id 4755, de rode hand-gebouwde extrusie met torens uit `src/landmarks.js`);
  - als BAG-schil met generatorgevel. Die schil bleef staan, omdat het zwaartepunt van de U-vormige footprint buiten
    de landmark valt (`outsideLandmarks`).

  Beide staan nu in `bag` van placements.json. De landmark wijkt dus (`buildLandmarks` slaat `b.pand3d` over) en de schil
  gaat helemaal plat (`schil: { hoogte: 0, helling: 0 }`).
- Het model bevat ook de achterbouw:
  - de westvleugel langs het binnenterrein;
  - de kern achter de risaliet;
  - de lage galerij aan de noordkant;
  - het oude pand `0014100010927596` (1625). Dat valt in de landmark-footprint, maar heeft geen schil in de stadsdata.
- Knoop `academiegebouw-achter` bevat de achterbouw. Die heeft dezelfde richting en zijn oorsprong ligt 11,5 m achter
  de voorgevellijn: (-232,56; 6,76) op model-x −2,4. De achterbouw loopt van x −45 tot +40 en is daarmee breder dan
  de voorgevel. Met een eigen knoop blijft elk deel binnen zijn breedte (rooktest), en `schil: false` geldt hier.
- De bordestrap steekt 3,4 m buiten de footprint en heeft een eigen botsvlak (`botsing` in placements.json).

## Maten

| Onderdeel | Maat | Bron |
|---|---|---|
| Voorgevel | 73,6 m: westpaviljoen 9,7 · westvleugel 16,5 (2,1 m terug) · risaliet 20,1 (2,15 m vóór de lijn) · oostvleugel 16,3 (1,8 m terug) · oostpaviljoen 9,9 | BAG-footprint |
| Assen | risaliet 5 (h.o.h. 3,9 m, symmetrisch), oostvleugel 4 (4,07 m), westvleugel 3 en een blinde travee naast het paviljoen | Commons 63559166 (risaliet frontaal), 24045254, 17987351 |
| Lagen | plint tot 1,5 · vensters bg 2,3–6,3 + boogveld · cordon 7,25 · verdieping 8,4–12,9 + fronton · kroonlijst 14,6–15,2 · balustrade tot 16,2 | geschaald op de assen (24045254), AHN |
| Vleugelkap | nok 21,5 m op 8 m achter de lijn | AHN4-DSM (21–22) |
| Risaliet | arcade van vijf rondbogen (loggia), balkon over de middelste drie, vijf hoge vensters, topgevel tot 26,7 + beeld, kap 28 | AHN (kap 28), 63559166 |
| Paviljoens | topgevel 24,2 (west) / 24,8 (oost), nok 22,2; west veelhoekige erker vanaf de grond met koepel (~16), oost erker op kraagstenen | AHN (22–23 / 15), 24045254, 23553182 |
| Toren | schacht ~7 × 7 m achter het westpaviljoen, galerij 38,4–39,6, achtkantige uurwerkgeleding tot 44,4, koperen kap, open lantaarn, ui, spits tot ~61 m | AHN (galerij 39, top 58–59 in de 0,5 m-cel), Commons 21156874, 26729156 |
| Achterbouw | westvleugel + kern 17 m, achter de oostvleugel 13,5 m, galerij 3,2 m, pand 1625 9,5 m | AHN4-DSM |

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/academiegebouw/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| [Commons 24045254](https://commons.wikimedia.org/?curid=24045254) (RCE) | CC BY-SA 4.0 | 1998-06-30 | vanaf het zuidoosten, verticalen gecorrigeerd | indeling, assen, lagen, standpunt 1 |
| [Commons 23553181](https://commons.wikimedia.org/?curid=23553181), [23553182](https://commons.wikimedia.org/?curid=23553182) (RCE) | CC BY-SA 4.0 | 1981 | west resp. oost | paviljoens, erkers, zijgevels, standpunt 3 |
| [Commons 91970729](https://commons.wikimedia.org/?curid=91970729) (Erekle K) | CC BY-SA 4.0 | 2019-05-27 | zuidoost, dichtbij | kleuren, standpunt 2 |
| [Commons 17987351](https://commons.wikimedia.org/?curid=17987351) (Wutsje) | CC BY-SA 3.0 | 2009-05-29 | panorama vanaf het plein | hele voorgevel, aantal assen |
| [Commons 63559166](https://commons.wikimedia.org/?curid=63559166) (Flickr) | CC BY-SA 2.0 | 2016-09-07 | risaliet frontaal | assen en topgevel van de risaliet |
| [Commons 21156874](https://commons.wikimedia.org/?curid=21156874), [26729156](https://commons.wikimedia.org/?curid=26729156) | CC BY-SA | — | toren | torenbekroning |
| [Commons 23553178](https://commons.wikimedia.org/?curid=23553178), [23553187](https://commons.wikimedia.org/?curid=23553187), [23553189](https://commons.wikimedia.org/?curid=23553189), [23553193](https://commons.wikimedia.org/?curid=23553193) (RCE) | CC BY-SA 4.0 | 1981 | details | ingang, geveltoppen |
| AHN4 DSM/DTM (PDOK), bladen 933/934_2327/2328 | CC0 | — | boven | alle hoogtes |
| PDOK Actueel_orthoHR | CC BY 4.0 | 2024 | boven | dakvorm, plaats van toren en koepels |

## Gezien en geschat

**Gezien:**
- de indeling van de voorgevel: paviljoens, vleugels, risaliet, assen, arcade, balkon, topgevels en ACADEMIA;
- de torenbekroning;
- de plaats van de toren achter het westpaviljoen (AHN en luchtfoto);
- de hoogtes van kappen, toren en achterbouw (AHN);
- de kleuren (rode baksteen, lichte zandsteen, leien, groen koper).

**Geschat:**
- alle beelden, reliëfs, wapens en het snijwerk van balkon en geveltoppen. Ze zijn vereenvoudigd tot sokkel, gewaad,
  romp en hoofd, of tot een schild met krullen;
- de precieze vorm van de krullen langs de geveltoppen;
- de indeling van de zij- en achtergevels en de vensters van de achterbouw;
- de loggia achter de arcade (diepte 3 m, drie deuren);
- de ronde hoektoren aan de oostkant van de risaliet (op een kraag vanaf ~11 m);
- de kap van het pand uit 1625, dat plat is gehouden.

## Standpunten

```standpunten
1 foto:panden/academiegebouw/ref/commons-24045254-43.jpg campos=-199.0,1.6,30.2 look=-230.0,11,18.3 fov=60
2 foto:panden/academiegebouw/ref/commons-91970729.jpg campos=-204.6,1.6,22.9 look=-227.3,14,17.0 fov=58
3 foto:panden/academiegebouw/ref/commons-23553181-43.jpg campos=-252.3,1.6,53.1 look=-225.5,12,16.2 fov=58
```

Spawn: `?x=-214&z=40&h=-0.44` (Academieplein, kijkt naar de voorgevel).

Kosten: 39,5k driehoeken, 407 kB GLB (gecomprimeerd). De eerste versie had 55,8k en 3,4 MB. Daarna zijn de balusters versimpeld,
zijn er minder roeden in de ramen, en zijn de dubbele lijstjes bij de achterbouwvensters en de onzichtbare
onderkanten weg.

Hoeken en naden (2026-12-24): de binnenflank van beide paviljoens liep alleen tot de vleugelgevel, waardoor de 2 m
diepe hoek tussen vleugel en paviljoenvoorgevel open was (je keek in het holle paviljoen: dunne zwarte stippellijnen).
Verder lagen op elke hoek de kopse kanten van de ene muurplaat coplanair in het buitenvlak van de andere (z-fighting
over 0,45 m langs de hele hoek: paviljoenhoeken, risalietflanken, toren, trap). Muurplaten eindigen nu binnen de
dwarsmuur; loggia kreeg zijwanden; de speklagen van de oosterker zweefden onder de erker; koepels en kappen hebben een
dichte onderkant. Coplanaire overlap in het model: 451 → 61 m² (rest: plint onder de grond, kroonlijst/balkon in de muur).

