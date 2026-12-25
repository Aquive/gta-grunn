# Poststraat, plak 1

Script `scripts/bake/poststraat-1.mjs` → `public/models/poststraat-1.glb`: knopen `w10-ob`, `w5-poststraat`, `o8-ob`, `o8-poststraat`, `r18-ob`, `r18-vleugel`; ~10,9k driehoeken, 162 kB, dezelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010923202 | Oude Boteringestraat 10 / Poststraat 5 (Kruidenier Wolters, monument) | **gebakken**: OB-gevel (6,1 m) en Poststraatgevel (15 m), witgeschilderd; OB-gevel gezien, Poststraatgevel geschat |
| 0014100010934600 | Oude Boteringestraat 8 (Pho Saigon) | **gebakken**: witte hoek (gelijkvloers + eerste verdieping) met bakstenen verdiepingen; OB-gevel 5,9 m en Poststraatgevel 10 m |
| 0014100010916148 | Rölinggebouw (OB 18, Poststraat 7d–11, Noorderhaven 63; 1992) | **gebakken**: bakstenen kopgevel OB (6,8 m, noord) en de lange noordvleugel (50,8 m, zuinige ruiten). **Niet gebakken**: Poststraat 9/11 (40,7 m aan de Poststraat) en de zuidelijke OB-kop (7 m): geen foto van die gevels (Mapillary kijkt er niet naar, Commons toont de overkant) |
| 0014100010927606 | Oude Boteringestraat 12 / Poststraat 7 (Skins Cosmetics) | niet in dit plak (niet gevraagd), geen eigen foto |
| — | Oude Boteringestraat 8: BAG-indeling | de BAG-footprints zijn hier niet convex; voor de vleugel is de automatische uitsteek van `gevel()` (13 m) vervangen door vaste 12 cm |

## Gezien vs geschat

- **OB 10 / Poststraat 5, gezien**: witgeschilderde pui met zwarte plint (~0,6 m), grote etalageruiten, hoogopgaande schuiframen met witte lijsten, blauw uithangbord Kruidenier Wolters (donkerblauw, witte letters). **Geschat**: aantal en positie van de vensters, de Poststraatgevel als geheel (alleen schuin gezien op de hoek), dakvorm en kroonlijst, de hoogte van de verdiepingen (± 0,4 m).
- **OB 8, gezien**: witte hoek tot ± 7 m, zwarte plint, bakstenen verdiepingen met donkere kozijnen, uithangbord Pho Saigon (wit met schaaltje). **Geschat**: vensterverdeling bovenin, kleur baksteen (donkerder gekozen i.v.m. de shader), dak.
- **Rölinggebouw, gezien**: oranjerode baksteen, vijf rijen zwarte kozijnen met witte omlijsting, ± 3,5 m rijhoogte (kopgevel 3 vensters). **Geschat**: aantal vensters (2,2 m steek) van de vleugel, zonder kozijnroeden; de glazen verbinding en het hek niet gemodelleerd.
- Opschriften: Kruidenier Wolters (blauw/wit), Pho Saigon (wit bord, bruine letters; het logo-schaaltje is niet nagebouwd).

## Bronnen

Mapillary (CC BY-SA 4.0): 823269118294338 (2020-03-20), 299776578381400, 1368531343523518, 936305220555052 (2018-09-04), 488819605790900 (2020-05-09), 159271622811367 (2020-05-03), 3837466633032761. Wikimedia Commons (alleen bekeken, niet gebruikt voor maten): *Oude Boteringestraat 1496.jpg* (C messier, 2016-08-28, CC BY-SA 4.0), *Poststraat 6/8.jpg* (2017-03-11, CC BY-SA 4.0; andere zijde van de straat). RCE-omschrijving Oude Boteringestraat 14 (nabuur). Alleen in `.cache`, nooit in git.

## Straatdek

`STREET_PROFILES.Poststraat = { rijbaan: 'keperGeel', stoep: 'winkel' }`, zie `docs/straatdek.md`; test in `tests/groundSurface.test.js`. Vergelijking: ronde3 standpunt 1 en 2.

## Rondes (drie vergelijkingsrondes, `.cache/panden/poststraat-1/ronde1…3`)

r1 eerste bak (kleuren te donker/grijs, witte hoek te laag, geen vleugel); r2 kleuren lichter, OB 8 met witte hoek tot 6,9 m, vleugel toegevoegd; r3 vleugel stond 13 m te ver naar buiten (gevel()-uitsteek), vaste 12 cm. Resterend verschil: de standpunt-poses van Mapillary (SfM) wijken enkele meters af (standpunt 1 en 4), dus de vleugel en de Poststraatgevels zijn op straatniveau niet echt tegen de foto gelegd; de hoek OB 8 (standpunt 2) en de kopgevel OB 18 (standpunt 3) kloppen redelijk; blauw uithangbord en Pho Saigon-bord niet zichtbaar in de vergelijking; Poststraat 9/11 zonder foto.

```standpunten
1 mapillary:823269118294338 h=1.6
2 mapillary:299776578381400 h=1.5
3 mapillary:488819605790900 h=1.6
4 mapillary:159271622811367 h=1.6
```

## Herkleur (2026-12-25)

Baksteen `brickOB8` `#6a3424` → `#944932` en `brickOB18` `#7d3a29` → `#af5139` (×1,4 lineair); was tegen de oude shader donkerder dan de foto gekozen. **Gezien**: bakstenen verdiepingen boven de witte hoek (Mapillary, bewolkt, dus de zonkleur is geschat). **Geschat**: de factor. Wit/stuc, plint en dak niet aangeraakt. Na de bak: Rölingvleugel (`r18-vleugel`) ongewijzigd (uitsteek 0,12 m door de `gevel()`-cap, anker/breedte identiek aan voor de herbak, 50,8 m).
