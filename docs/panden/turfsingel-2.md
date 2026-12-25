# Turfsingel, plak 2

Script `scripts/bake/turfsingel-2.mjs` → `public/models/turfsingel-2.glb`: acht gevelknopen op zeven BAG-panden, 4857 driehoeken, 108 kB,
zelfde drie materiaalgroepen (+0 draw calls). Geen opschriften gebakken (de foto's tonen alleen een "TE HUUR"-sticker op nr. 14).
Zichtlijnmeting (`dek.mjs`) telde alle 7 als gedekt; met de foto's zelf bleken alle 7 bruikbaar, maar schuin (grazend, 15–50°).

## BAG ↔ gevels (controle op de foto's)

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `t14-voor` | 0014100010932064 (Turfsingel 14) | baksteen, één verdieping, drie vensters, witte kroonlijst, lichtgrijze pui met garagedeur | 10,0 m |
| `p-oost` | 0014100010954934 (Turfsingel 16-aa / Reitdiepskade 1) | tankstationpaviljoen 1953, oostvlak met glas en blauwe panelen | 7,2 m |
| `p-noord` | idem | noordvlak met twee blauwe deuren en twee ramen | 9,3 m |
| `t15-voor` | 0014100010934583 (Turfsingel 15) | rode baksteen, oranje garagedeur, drie lagen | 6,4 m |
| `t13-voor` | 0014100010920479 (Turfsingel 13) | smal wit gepleisterd huis, zwarte kozijnen | 3,8 m |
| `t11-voor` | 0014100010927589 (Turfsingel 11) | donkergrijs geschilderde baksteen, witte pui (huisnummer 11 zichtbaar op de deur) | 4,3 m |
| `t9-voor` | 0014100010932125 (Turfsingel 9; Hofstraat 8c-8u is achterhuis) | wit herenhuis met groene deur (nr. 9 op de foto) | 6,2 m |
| `t7-voor` | 0014100010955893 (Turfsingel 7) | donkerbruine baksteen, dubbele garagedeur, voordeur, erker | 7,3 m |

De BAG-indeling klopt met de gevels. Volgorde van de rij op de foto's (oost → west): 15, 13, 11, 9, 7, daarna nr. 5 (buurpand). Het gele stuk Turfsingel 12 (trapgevel
met bruine baksteen) tussen 10 en 14 staat niet in deze plak. De BAG-hoogtes van 9 (6,5 m) en 14 zijn van het achterhuis/dakvoet; hoogtes zijn aan de foto's afgemeten
(deurhoogte ≈ 2,3 m als maat): 14: pui 3,55 m, verdieping tot 7,15 m, kroonlijst tot 8,3 m; rij 7–15: begane grond 3,4–3,5 m, twee verdiepingen van ± 3,4 m,
goot op 10,0–10,8 m.

## Bronnen (alleen vorm/kleur; `.cache`, niet in git)
Mapillary, CC BY-SA 4.0: 953538815444558, 494540795306147, 769196870461069, 346656550215797 (nr. 14 en paviljoen, 2020-04/06), 279211330597416, 273050731224599,
214641417136120 (paviljoen, 2020-06 en 2020-03), 915898372287483, 502521130949090, 214234923583632, 3427918703975939, 514440789730477 (rij 7–15, 2020-03/-04, 2020-06).

## Gezien vs geschat
- **Gezien**: nr. 14 (kleur, drie vensters, kroonlijst, pui, markies, garagedeur); paviljoen (blauwe panelen met oranje streep, glaswand, twee blauwe deuren, pijler op de hoek, vleugeldak);
  nr. 11 (witte omlijsting, deur met "11", donkergrijs), 13 (wit, twee assen), 15 (oranje garagedeur, hoge smalle vensters met lateien), 9 (groene deur met nr. 9, groot winkelraam), 7 (erker met betonnen onderkant, dubbele deur en voordeur).
- **Geschat**: verdiepingsindeling van 9, 7, 13 (bovenste verdieping grazend), vensterbreedtes, daken en schoorstenen, dieptes van het paviljoendak, noordvlak van het paviljoen (alleen schuin gezien).
- **Niet in het model**: plantenbak, afzetpalen, fietsen en bomen voor de gevels.

## Standpunten

```standpunten
1 mapillary:953538815444558
2 mapillary:279211330597416
3 mapillary:494540795306147
4 mapillary:915898372287483 dx=-5 dz=1
5 mapillary:502521130949090
6 mapillary:214234923583632 dx=-4 dz=1
```

## Rondes (drie vergelijkingsrondes, `.cache/panden/turfsingel-2/ronde1…3`)
r1 eerste bak: indeling en hoogtes kloppen, vlakke wit werd grijs-beige, 14 met te smalle vensters, 7-erker te hoog. r2: witten lichter, 14 vensters breder en baksteen oranjer, erker lager, HERO_PANDEN, standpunt 3 vervangen
(346656 keek langs 14) en poses bijgesteld (SfM ± 4–5 m: dx). r3: zwarte boog op 11, fronton op 9, schoorstenen op 15 en 7. Een vierde run toetste de laatste poses (dz 1 i.p.v. -2, die de camera in het water zette).
Rest van het verschil: de BAG-gevelrij ligt in het spel ± 2 m dichter bij de straat dan op de foto's (stoep 2,7 m i.p.v. 4 m: BGT/BAG, niet aan het model te corrigeren), auto's, fietsen, bomen,
ornamenten (nr. 9, 13), roeden en lijstwerk vereenvoudigd.
Spawn: `http://localhost:5173/?campos=-18.4,1.8,-294.1&look=-8.7,1.8,-296.3&fov=54` (rij) en `?campos=-22.5,2.0,-357.6&look=-26.5,2.5,-348.5&fov=52` (paviljoen).

## Straatdek
Plak 2 van de straat: profiel `Turfsingel` uit plak 1 geldt ook hier; geen wijziging.

## Herkleur (2026-12-24)

Baksteen `brick` en `brickDark` ×1,4 lineair lichter (`brick` `#7a4630` → `#8e5339`); was tegen de oude shader donkerder gekozen. **Gezien**: bruine baksteen nr. 7, donkergrijs geschilderde baksteen nr. 11 (Mapillary, bewolkt). **Geschat**: de factor.
