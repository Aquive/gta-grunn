# Peperstraat, plak 1 (Poelestraat 25/27-hoek, 2, 4, 7, 9 en 11)

Script `scripts/bake/peperstraat-1.mjs` → `public/models/peperstraat-1.glb`: zes knopen (`pe25-voor`, `pe2-voor`, `pe4-voor`, `pe7-voor`,
`pe9-voor`, `pe11-voor`). ~10,1k driehoeken, 168 kB (neon/letters ~4,7k), geen nieuwe materialen, dus geen extra draw calls.
Rondes: 2 (nulmeting + volledige ronde met 5 standpunten, daarna een verbeterronde op 1–3); alles uit schuine 2018-foto's.

**Pose-afwijking:** de Mapillary-poses van deze steeg liggen ~6–9 m te zuidelijk (SfM-drift langs de wandeling). De standpunten
hieronder gebruiken daarom `dx`/`dz`-correcties (gevonden door de gebouwen in het beeld te herkennen).

## BAG ↔ gevel (gecontroleerd)

De BAG-nummering klopt met de gevels (Het Feest = 7 noordelijkst op de westwand, dan Chupitos = 9, dan de gele-kozijnenwand = 11),
mits de foto's met de pose-correctie gelezen worden. De straatref-foto bij 956004 (Mapillary 244340110814115) toont niet dat pand maar
de crème hoek met grote etalage aan de westkant van de monding (BAG 0014100010916214, Poelestraat 23): **niet gebakken** (staat niet in
deze plak).

| Knoop | BAG | Gevel (gezien / geschat) |
|---|---|---|
| `pe7-voor` | 0014100010923266 (7, 7a, 7b; OSM Het Feest) | Rode baksteen, rode dubbele deur met witte panelen in gemetselde boog links, twee hoge boogramen met witte roeden, smalle deur met lantaarns en bank, witte houten erker, HET FEEST verticaal in neonroze. **Gezien**: Mapillary 1951299588379701 en 298411785102145 (2018-09-04). Bovenste maten en top **geschat** |
| `pe9-voor` | 0014100010916215 (9; OSM Chupitos) | Zwart geschilderde onderpui met zwart houtwerk, zwarte baksteenpijler, Heineken-schijf links, lantaarn; crème pleister erboven met twee witte hoge ramen. **Gezien** (Mapillary 906937093489795): onderpui; bovenverdiepingen deels geschat |
| `pe11-voor` | 0014100010906612 (11; RCE 18657) | Wit gesauste gevel, gele omlijstingen, donkerblauwe plint, twee assen hoge zesruitsvensters en een smalle gele ingang met boog, consolekroonlijst, Grolsch-uithangbord. **Gezien** (Mapillary 1364990990550719 en 908438439947958). De pui rechts en de lijst **geschat** |
| `pe2-voor` | 0014100010941771 (2) | Wit gepleisterde, bijna blinde gevel met lijst; deur en ramen **geschat** (alleen schuin en gedeeltelijk gezien) |
| `pe4-voor` | 0014100010927725 (4; OSM Shooters) | Wit geschilderd; noordhelft twee paar witte deuren, zuidhelft donkere pui met gouden Shooters-letters onder zwarte luifel en een Shooters/Heineken-schijf; drie luikramen. **Gezien** (Mapillary 906937093489795, 1364990990550719); indeling van de zuidhelft **geschat** |
| `pe25-voor` | 0014100010956004 (Poelestraat 27, 27a; OSM De Brouwerij) | Crème pleister op zwarte plint met twee grote etalages en gele omlijstingen. **Geen bruikbare foto** (de straatref-foto toont een ander pand): volledig **geschat**; opschrift De Brouwerij volgens OSM (2026) |

## Opschriften

| Pand | Naam | Bron | Besluit |
|---|---|---|---|
| 7 | Het Feest | Mapillary 2018 (neonroze verticaal), OSM | gezien |
| 9 | Chupitos | Mapillary 2018 (witte hoekige letters op zwarte fries), OSM | gezien; lettervorm geschat |
| 11 | Grolsch / Muziekcafé de Spiegel (2018) | Mapillary 2018; OSM kent geen naam | Grolsch-bord bewaard; naam van het café niet nagebouwd (geen OSM-bevestiging) |
| 4 | Shooters (MAX in 2018 op de noordhelft) | Mapillary 2018, OSM Shooters (2026) | Shooters in goud (schreef), MAX weggelaten (niet in OSM) |
| 25 | De Brouwerij | OSM 2026, website cafedebrouwerij.com | geschat (letter/kleur) |

## Bronnen

Beelden alleen in `.cache/mapillary/img/` (gitignored), nooit in het spel. Alle: Mapillary, CC BY-SA 4.0, 2018-09-04.

| Beeld | Inhoud |
|---|---|
| 1951299588379701 | westwand 7, 9 en oostwand 4 vanuit het zuiden. Standpunt 1 |
| 906937093489795 | 9 (Chupitos), 11 en 4. Standpunt 2 |
| 1364990990550719 | 11, 4 en straatdek. Standpunt 3 |
| 298411785102145 | monding, 2 en straatdek. Standpunt 4 |
| 244340110814115 | monding Poelestraat (pand 956004 niet zichtbaar). Standpunt 5 |
| 908438439947958, 2675930595986876, 152241516871560, 1087787055063932 | alleen gekeken |

## Straatdek (plak 1)

`Peperstraat` in `src/lib/streetProfiles.js` bleef `klinkerDonker` (strekverband, één niveau); alleen de kleur is warmer gemaakt
(`#6f645b` → `#86705e`: zonkant ~`#9a8466`, schaduwkant ~`#6b5a4d` in de foto's; de spelweergave was te koud/grijs). De
middenstrook van blauwgrijze natuurstenen goot is nog **niet** apart getekend (zie `docs/straatdek.md`). Kleurwijziging niet met een eigen shot gecontroleerd.

## Standpunten

```standpunten
1 mapillary:1951299588379701 dx=-6 dz=-9
2 mapillary:906937093489795 dx=-3.5 dz=-6
3 mapillary:1364990990550719 dx=-8 dz=-6
4 mapillary:298411785102145 dz=-8
5 mapillary:244340110814115 dx=2 dz=1
```
