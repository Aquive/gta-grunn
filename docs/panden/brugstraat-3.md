# Brugstraat, plak 3 (15, 17, 19, 21 en 22)

Script `scripts/bake/brugstraat-3.mjs` → `public/models/brugstraat-3.glb`: vijf gevelknopen op vijf BAG-panden. Zie *Rondes*.

```standpunten
1 mapillary:912469409320437 h=1.6 dx=-2
2 mapillary:491627168944933 h=1.6 dx=1
3 mapillary:282038530334231 h=1.6
4 mapillary:521192452391788 h=1.6 dx=-2 dz=-2
5 foto:panden/brugstraat-3/ref/m-3943462555766823.jpg campos=-397,1.6,313.5 look=-411,3.6,320 fov=54
```

## Wat wel en niet gebakken is

De Mapillary-opnamen van deze straat volgen de rijrichting (kijken langs de straat); de zichtlijnmeting (`dek.mjs`, alleen opnamen op schijf) geeft alleen voor 18 een kijkhoek ≤ 35° t.o.v. de gevelnormaal, en dan aan de rand van het beeld. Alle andere gevels worden schuin (± 40–60°) gezien. Gebakken is wat daarop leesbaar is (galerij met pilaren, vensterindeling, kleuren); de rest is geschat.

| BAG | Adres | Besluit | Foto's (kijkhoek t.o.v. normaal) |
|---|---|---|---|
| 0014100010956477 | Brugstraat 21, 21a-f / Hoge der A 2-6 | **gebakken** (`bs21-voor`) | 521192452391788 (53°), 912469409320437 (64°) |
| 0014100010928110 | Brugstraat 19, 19a-f | **gebakken** (`bs19-voor`) | 912469409320437 (50°), 521192452391788 |
| 0014100010935114 | Brugstraat 17, 17a-c | **gebakken** (`bs17-voor`) | 491627168944933, 158373682902300, 282038530334231 (51–74°) |
| 0014100010913987 | Brugstraat 15, 15a-d | **gebakken** (`bs15-voor`) | 491627168944933, 158373682902300 (52–54°) |
| 0014100010923251 | Brugstraat 22, 22a-c (Roka) | **gebakken** (`bs22-voor`) | 3943462555766823, 491554388702131, 282038530334231 (± 60°) |
| 0014100010923252 | Brugstraat 18, 18a-e | **niet gebakken**: geen bruikbare foto (laag winkeltje, alleen aan de beeldrand) | 464960074580918 (27°, maar 45° van de beeldas) |
| 0014100022186250 | Brugstraat 20a, 20b | **niet gebakken**: geen foto waarop de gevel te zien is (OSM noemt geen zaak) | 278156920691862 (41°, beeldrand) |

BAG ↔ gevel (gecontroleerd met OSM-adressen, RCE en de foto's): OSM zet Roka op Brugstraat 22 (node naast 22a), Cave Oporto op 17, Suitsupply op 15, Ace & Tate op 19, SLA op 21 en Muts op 23. De gevel met rode luiken ernaast is Brugstraat 24 (RCE 18433, niet in dit plak). **Let op:** de Mapillary-poses (SfM) wijken in deze straat 2–3 m af (standpunt 1 en 4 zijn bijgesteld met `dx`/`dz`), de ligging van de panden volgt dus de BAG-lijn, niet de foto.

Winkelgalerij (19 en 21, Huurman 1909, RCE 485459): de BAG-voetafdruk ligt op de achterwand van de galerij; de bovenmuur en de pilaren staan 1,15 m voor die lijn (`gevelUit`, uitsteek 1,15 m), de gevel van 17 staat 0,4 m verder naar voren (zichtbaar op de foto als terugspringende pilaar). De galerij is in het script één opbouw (`galerij()`), 19 sluit met `along()` op dezelfde rechte lijn aan op 21 (de BAG-footprint van 19 heeft er een afgeschuind stuk).

## Gezien vs geschat

- **21 en 19, gezien**: roodbruine baksteen in drie lagen met witte kozijnen (smalle hoge ramen), gele geglazuurde band met donkergrijze lijst boven ronde pilaren van roodbruin graniet met grijze kapitelen en voetblokken, houten etalagekozijnen (oranjebruin) achter de pilaren, Muts / Ace & Tate / SLA in de galerij. **Geschat**: aantal en plaats van de pilaren (bay ± 2,8 m), vensterbreedtes, hoogte van de band en de goot, dakvorm en nok, de eerste-verdiepingserker van de galerij (niet gemodelleerd), kleuren ± 10 %.
- **17, gezien**: baksteen met grote witte kozijnen (drie traveeën), poortje met luifel en bordje "CAVE OPORTO", rode deur; pui geschat. **15, gezien**: baksteen met twee grote ramen per laag, gebeeldhouwde witte rondboogpoort rechts; pui (zwart, Suitsupply, OSM 2026) geschat want niet op de foto's van 2020.
- **22 (Roka), gezien**: witte pui met grote etalage, zwart bord ROKA, gele consoles, donkerbruine baksteen in twee lagen met witte ramen; **geschat**: aantal ramen en de gootlijn (de gevel is op alle foto's afgesneden).
- Opschriften: ROKA (zwart bord, witte letters, gezien), Cave Oporto (crème bord, donkerblauwe schreef, gezien), Suitsupply (zwart, witte hoofdletters, OSM 2026; logo geschat), Ace & Tate en SLA (kleine borden in de galerij, geschat).

## Bronnen

Referenties lokaal in `.cache/panden/brugstraat-3/ref/` (niet in git, niet in het spel).

| Beeld | Gebruikt voor | Licentie |
|---|---|---|
| Mapillary 912469409320437, 521192452391788, 282038530334231 (2020-07-08) | 19, 21, 17 | CC BY-SA 4.0 |
| Mapillary 491627168944933, 158373682902300 (2020-05-29 / 07-08) | 15, 17 | CC BY-SA 4.0 |
| Mapillary 3943462555766823, 491554388702131, 464960074580918, 278156920691862 (2020-03-20) | 22 (Roka), zichtcontrole 18 en 20 | CC BY-SA 4.0 |
| OSM (okt. 2026) | namen en adressen (Roka, Cave Oporto, Suitsupply, Ace & Tate, SLA, Muts) | ODbL |
| RCE 485459 (Brugstraat 19), 18431 (17) | galerij, stijl | feiten |

## Straatdek

Het straatdek van Brugstraat staat al vast (plak 1, `docs/straatdek.md`). Nieuw: de BGT-strook onder/voor de winkelgalerij is klasse `erf` en kwam groen in beeld; `STREET_PROFILES.Brugstraat.erf = 'klinkerBrugstraat'` (zelfde goudgele klinker). Test in `tests/groundSurface.test.js`.

## Rondes

Kosten: 7 093 driehoeken (schrijnwerk 2 404, neon 2 617, natuursteen 1 484), 129 kB, geen extra draw calls (dezelfde materiaalgroepen).
Vier vergelijkingsrondes, elk bekeken (`.cache/panden/brugstraat-3/ronde1…4`, gitignored):
- **Ronde 1**: eerste bak. Roka-pui was één witte doos die de etalage afdekte; borden hingen voor de pilaren; baksteen te licht-roze; poses nog zonder correctie (standpunt 1 en 4 stonden 2–3 m ernaast).
- **Ronde 2**: Roka-pui open (glas, witte pijler, zwarte fries), borden achter de pilaren, baksteen donkerder, poses bijgesteld (`dx`/`dz`). Zichtbaar: een groene strook voor de galerij (BGT `erf`).
- **Ronde 3**: baksteen nog iets donkerder, Roka-kozijnen wit. Groene strook zonder panden (`&panden=0`) nog aanwezig → komt uit het straatdek, niet uit het model.
- **Ronde 4** (na de laatste wijziging, alle vijf standpunten bekeken): `erf`-profiel (strook nu klinker), gele band lichter, extra Roka-standpunt. Resterend verschil: de pilaren zijn iets te dik, de gele band is iets groener dan op de foto, de pui van 17 en 15 is geschat, 18/20 en de gotische buren zijn generiek, mensen/fietsen/rode lopers ontbreken, het weer in het spel (regen) maakt het beeld grijzer.

Spawn: `http://localhost:5173/?campos=-404.6,1.6,314.7&look=-414.5,2.7,314&fov=54` (galerij 21/19 vanaf de straat) en `http://localhost:5173/?campos=-387.8,1.6,314.8&look=-397.7,2.9,315.3&fov=54` (15 en 17 vanaf het oosten).

## Herkleur (2026-12-25)

Baksteen `brick` `#51251e` → `#71342a`, `brickD` `#431f1a` → `#5e2b24`, `brickBr` `#40221b` → `#5a3026`, pilaren (`granite`, rendert met baksteenstructuur) `#55302c` → `#77433d` (×1,4); r2/r3 hadden de baksteen steeds donkerder gemaakt voor de oude shader. **Gezien**: rode/donkerbruine baksteen, roodbruin graniet (Mapillary 2020, bewolkt). **Geschat**: de factor. Crème, steen, hout, dak niet aangeraakt.
