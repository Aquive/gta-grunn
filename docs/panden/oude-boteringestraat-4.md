# Oude Boteringestraat, plak 4 (37, 39, 40, 41, 42 en 43)

Script `scripts/bake/oude-boteringestraat-4.mjs` (hulpjes in `scripts/bake/gevelFoto.mjs`) → `public/models/oude-boteringestraat-4.glb`:
zes knopen (`ob37-voor`, `ob39-voor`, `ob40-voor`, `ob41-voor`, `ob42-voor`, `ob43-voor`) op zes BAG-panden. Geen nieuwe materialen
(letters/uithang als `neon`): +0 draw calls. Straatdek: al vastgelegd door plak 1, niet gewijzigd.

Oostwand (oneven, kijkt naar WZW) van zuid naar noord: 37, 39, 41, 43. Westwand (even, kijkt naar ONO) van zuid naar noord: 40, 42.
Gezien vanaf de straat staat het zuiden links.

## BAG ↔ gevel (gecontroleerd)

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `ob37-voor` | 0014100010920489 | 37 (rijksmonument 18619; OSM SRC Reizen) | Drie traveeën roodbruine baksteen, witte kozijnen, brede witte kroonlijst, waterlijst, links witte deuromlijsting met consoles, rechts twee ramen met boogstrek en hek. **Gezien** (Commons 11640478, 94 px/m op 6,35 m; hoogtes met factor 0,9 op de BAG-hoogte) |
| `ob39-voor` | 0014100010905500 | 39 (kantoor 1924; zonder BAG-adres in de lijst) | Wit gepleisterd pand met glazen pui en drie lagen vensters. **Gezien** alleen aan de rand van Commons 56999252 (2017, wit) en Mapillary 2020; verdeling **geschat**. Op de foto van 2013 was de bovenbouw nog baksteen met witte kroonlijst; de recentste foto wint |
| `ob40-voor` | 0014100010944412 | 40 (gemeentelijk monument) | Drie lagen oranjebruine baksteen, witte kroonlijst met tandlijst, rechts deur met witte omlijsting en ruitvormig bovenlicht. **Gezien** de rechterhelft aan de linkerrand van Commons 28215788; linkerhelft **geschat** |
| `ob41-voor` | 0014100010913442 | 41, 41a (gemeentelijk monument) | Smal, donkerbruine baksteen met halsgevel, dakkapel, witte kroonlijstvleugels op consoles, pui met blauwgrijs marmer en witte band 'philip elchers'. **Gezien** (Commons 56999252, 2017, 110,7 px/m op 5,6 m) |
| `ob42-voor` | 0014100022188731 | 42 (rijksmonument 18634) | Drie traveeën grijsbruine baksteen, witte kozijnen en kroonlijst met fries, deur met pilasters/fronton en waaier, hardstenen stoep. **Gezien** (Commons 28215788, 2013, 69 px/m op 6,3 m) |
| `ob43-voor` | 0014100040038458 | 43 (rijksmonument 18620; OSM Hotel Halbert) | Drie traveeën oranjerode baksteen met boogvormige donkere ramen, witte kroonlijst met tandlijst, ingang met luifel. **Gezien** (Commons 11640486, 2010-09-29, 93 px/m op 5,9 m) |

BAG-indeling bevestigd met de huisnummers op de foto's (37-39 op de deurplaat, 41-41a, hotel naast het antiquariaat) en de volgorde van de gevelfronten.

## Opschriften

| Pand | Naam | Bron | Besluit |
|---|---|---|---|
| 37 | SRC (Reizen) | Commons 11640478 (2010): uithangbord 'SRC cultuur vakanties', posters 'Take Five Travel'; OSM 2025: SRC Reizen | uithangbord SRC (rood op wit) nagebouwd; de posters niet |
| 41 | philip elchers | Commons 56999252 (2017): zwarte kleine letters op een crème band, 'antiquariaat en kunstboeken' op het glas; OSM heeft geen naam | letters naar de foto; of de zaak er in 2026 nog zit is onbekend (**geschat**) |
| 43 | HOTEL HALBERT | foto 2010: NH Hotel De Ville; OSM 2023: Hotel Halbert (Garde Hotels) | OSM wint (foto ouder); luifel van de foto, letterkleur/vorm **geschat** |
| 39, 40, 42 | (geen) | woon/kantoor | geen opschrift |

## Bronnen

Beelden alleen in `.cache/panden/obs-34/ref/` en `.cache/panden/oude-boteringestraat-4/ref/` (gitignored), nooit in het spel.

| Beeld | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 56999252](https://commons.wikimedia.org/?curid=56999252) | 41 frontaal, 43 links en 39 rechts. Standpunt 1 | 2017-02-12 | CC BY-SA 4.0 |
| [Commons 11640478](https://commons.wikimedia.org/?curid=11640478) | 37 (met SRC). Standpunt 2 | 2010-09-29 | CC BY-SA 3.0 nl |
| [Commons 28215788](https://commons.wikimedia.org/?curid=28215788) | 42, met 40 links. Standpunt 3 | 2013-09-08 | CC BY-SA 3.0 nl |
| [Commons 11640486](https://commons.wikimedia.org/?curid=11640486) | 43 (NH Hotel De Ville) | 2010-09-29 | CC BY-SA 3.0 nl |
| [Commons 28215786](https://commons.wikimedia.org/?curid=28215786) | 37-39 (alleen gekeken) | 2013-09-08 | CC BY-SA 3.0 nl |
| Mapillary 960265421468199, 2809907616005785, 174528494588526 | straatbeelden vanuit het noorden (39, 40, 42) | 2020-03/05 | CC BY-SA 4.0 |

## Maten: gezien vs geschat

- 37 (94 px/m, vs 0,9): bovenvensters 8,5–9,5; 1e verdieping 5,4–7,6 (hoogte x 0,9); waterlijst 3,6–4,1; ramen begane grond 0,6–2,9; kroonlijst tot 9,2.
- 41 (110,7 px/m): vensters 4,7–6,9; naamband 3,4–4,0; etalage 0,5–3,5; halsgevel tot 9,9, kap tot 10,3.
- 42 (69 px/m): deur 0–3,0; benedenramen 0,8–3,2; 1e verdieping 4,8–7,4; fries/kroonlijst tot 10,3.
- 43 (93 px/m): ramen begane grond 0,8–4,0; 1e verdieping 4,3–6,9; bovenramen 7,5–8,4; kroonlijst tot 9,3, nok 10,4.
- 39, 40: geschat.

```standpunten
1 foto:panden/oude-boteringestraat-4/ref/p1.jpg campos=-178.7,5.0,-66.5 look=-170.66,5.0,-70.55 fov=66
2 foto:panden/oude-boteringestraat-4/ref/p2.jpg campos=-171.6,4.4,-55.0 look=-164.51,4.4,-58.74 fov=71
3 foto:panden/oude-boteringestraat-4/ref/p3.jpg campos=-174.1,4.1,-69.7 look=-182.19,4.1,-65.65 fov=83
```
