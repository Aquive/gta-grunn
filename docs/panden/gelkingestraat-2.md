# Gelkingestraat, plak 2 (3a-7, 9, 13 westwand; 14, 16, 18 oostwand)

Script `scripts/bake/gelkingestraat-2.mjs` (hulpjes `scripts/bake/huisKit.mjs`, `merk.mjs`) → `public/models/gelkingestraat-2.glb`: zes gevelknopen
(`g3a-voor`, `g9-voor`, `g13-voor`, `g14-voor`, `g16-voor`, `g18-voor`). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in
`placements.json`, `scripts/bake/*.mjs`). Westwand (gevels kijken naar het oosten; links = zuid): 3a-7, 9, 13 (van noord naar zuid: 3a-7, 9, 13).
Oostwand (gevels kijken naar het westen; links = noord): 14, 16, 18.

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `g3a-voor` | 0014100010960216 (3a-3f, 5, 5-1…5-6, 7; 1983) | vier lagen donkerbruine baksteen met beige baksteenvelden, witte kozijnen met rode paneelstroken, rode kistjes; begane grond: Döner Kebab, Thais restaurant Cho Fah eathai (zwart zonnescherm), oranje winkel | 18,12 m | Mapillary 1482632878750499, 252933036626845 (2020-06): schuin; de getrapte BAG-gevel is één vlak |
| `g9-voor` | 0014100010909221 (9, 9a-9k; 1908; Café de Doos) | crème houtwerk, roestrode panelen, hoge paneeldeuren, tweelaagse erker op consoles, Jupiler-uithangbord | 6,84 m | Mapillary 893114441247004, 793850747906437 (2020-06): schuin, tegen het licht |
| `g13-voor` | 0014100010934693 (13; 1870; Café Tram 13) | crème pleister, wit boograam en raam, kroonlijst, donkere pui met groen zonnescherm, bord TRAM 13 | 4,74 m | Mapillary 893114441247004: schuin |
| `g14-voor` | 0014100010941763 (14, 14a; gem. monument, 1450) | crème gestuct, twee ramen met gebrandschilderd bovenlicht, pui met bord Bar Restaurant en SIDE | 5,16 m | Commons 'Gelkingestraat 14-16.jpg' (frontaal) |
| `g16-voor` | 0014100010927714 (16; gem. monument, 1700) | lichtgrijs gestuct, twee hoge ramen met oranje kozijn, zwarte fries CAFE DE BARRAGE, glazen pui | 5,16 m | idem |
| `g18-voor` | 0014100010941764 (18, 18a-c; gem. monument, 1650, Art Nouveau) | oranjerode baksteen, witte houten erker, trapgevelstuk links, roodbruine kozijnen, zwarte pui (Imono) | 7,19 m | Commons 'Gelkingestraat 18-18c.jpg' (frontaal) |

Opschriften (echte namen): **Cho Fah eathai**, **Döner Kebab** (g3a), **café de doos** + Jupiler (g9), **TRAM 13** (g13), **Bar Restaurant** + **SIDE**
(g14), **CAFE DE BARRAGE** (g16), **imono** (g18). Namen zoals op de foto's (Mapillary 2020, Commons 2014/2017); huidige zaken niet nagelopen.

## Gemeten kleuren (`node scripts/fotokleur.mjs <foto> <vak> [--zon|--bewolkt] [--wit/--wb <vak>]`)
| Pand | Foto | Meetvak | Modus | wit/wb-vak | **hex in script** |
|---|---|---|---|---|---|
| 3a donkere baksteen | Mapillary 1482632878750499 (bewolkt) | 1720,80,70,150 | bewolkt | geen | **#7f7671** (gemeten) |
| 3a beige velden | Mapillary 252933036626845 (zon) | 1440,110,60,170 | `--zon` | geen | **#eccba6** (7 % overbelicht: geschat) |
| 9 crème houtwerk | Mapillary 893114441247004 (zon) | 1960,640,14,250 | `--zon` | geen | **#867c68** (smal vak: geschat) |
| 9 roestrode panelen = wand | idem | 1812,908,32,30 | `--zon` | geen | **#543930** (wand geschat = panelen) |
| 13 pleister | idem | 1498,380,20,130 | `--zon` | geen (wit kozijn 1523,370,10,150 meet L 0,72: te donker voor een anker) | **#d0bdad** (smal vak: geschat) |
| 14 pleister | Commons 14-16 (bewolkt, ICC c2→sRGB) | 230,900,230,250 | `--bewolkt --wb` | **745,850,20,330** (wit kozijn in schaduw) | **#bdb2aa** (zonder wb #b2b4b5; geschat) |
| 16 pleister | idem | 1405,1100,70,280 | `--bewolkt --wb` | idem | **#b6b2b0** (zonder wb #abb4bb; geschat) |
| 18 baksteen | Commons 18-18c (zon, ProPhoto→sRGB) | 320,1100,70,700 | `--zon --wit` | **720,755,600,25** (witte kroonlijst in dezelfde zon, 0 % overbelicht) | **#ad655d** (zonder anker #8c5951) |

Geschat (niet gemeten): kozijnkleuren (14 #cfd0cc, 16 oranjebruin #b0552d (vak te smal), 18 #7b3d40), daken, plinten, zwarte puien, bordkleuren, ijzerwerk.

## Gezien vs geschat
**Gezien:** 14, 16 en 18 frontaal (asverdeling, raamhoogtes, puien, opschriften); 9 en 13 en 3a schuin (indeling, kleuren, opschriften).
**Geschat:** de asverdeling van 3a, 9 en 13 (schuine foto's, breedte uit BAG), alle daken en dakhoogten (hoogtes uit de foto's, niet uit de BAG: 3D BAG geeft een lagere
waarde voor de goot), diepte van erkers/luifels, de gevelsprongen van 3a-7.

## Standpunten

```standpunten
1 foto:panden/gelkingestraat-2/ref/c31540274.jpg campos=108.8,1.7,189.1 look=115.8,5.2,186.3 fov=70
2 foto:panden/gelkingestraat-2/ref/c57558170.jpg campos=111.2,1.7,197.8 look=119.1,6.0,194.75 fov=72
3 mapillary:893114441247004
```
