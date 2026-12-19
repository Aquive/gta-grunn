# Turfsingel, plak 1

Gebakken volgens `docs/panden.md`: `scripts/bake/turfsingel-1.mjs` → `public/models/turfsingel-1.glb` (negen knopen op zes BAG-panden).

## BAG ↔ gevels (met posetests en foto's gecontroleerd)
| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `ne1-voor` | 0014100010910518 (Nieuwe Ebbingestraat 1, Riemer Boekhandel) | trapgevel naar de Turfsingel (SO-rand), gemeentelijk monument | 10,39 m |
| `ne1-zij` | idem | zijgevel (ZW-rand, hoek Spilsluizen) | 6,96 m |
| `oe91-west` | 0014100010910765 (Oude Ebbingestraat 91) | rode westgevel met vier assen (RCE 18643) | 8,25 m |
| `oe91-noord` | idem | lichtgrijs geschilderde Turfsingelgevel met stoep en rondboogdeur | 13,28 m |
| `oe91-hoek` | idem | rode hoekpartij die 1,5 m vooruitsteekt (west van de grijze gevel) | 4,85 m |
| `t3-voor` | 0014100010913435 (Turfsingel 3) | bankgebouw 1905 (A.Th. van Elmpt, Art Nouveau), middenstuk 1,3 m terug | 12,20 m |
| `t5-voor` | 0014100010955892 (Turfsingel 5) | donkerbruin woonhuis 1930 met erker | 6,91 m |
| `t8-voor` | 0014100010924525 (Turfsingel 8) | wit gepleisterd hoekpand met café (Grolsch) | 9,31 m |
| `t10-voor` | 0014100010944916 (Turfsingel 10) | rode baksteen met erkers, De 3 Gebroeders | 6,72 m |

De BAG-indeling klopt met de gevels. Het BAG-pand Oude Ebbingestraat 91 is één pand met drie gevels (west, grijs noord, rode
hoekpartij); de u-as van `gevel()` loopt van oost (links) naar west, dus de stoep staat rechts. De uitsteeksels van de BAG
(hoekpartij 1,5 m, bordes) zijn uit de breedtetest gehaald (`gevelUit`) en apart gebouwd.

## Bronnen (alleen vorm/kleur; lokaal in `.cache/`, niet in git)
| Bron | Licentie | Datum | Gebruikt voor |
|---|---|---|---|
| Mapillary 893945727850125, 827974144514095 | CC BY-SA 4.0 | 2020-06-08, 2017-02 | Riemer-gebouw, standpunt 1 |
| Mapillary 175991034321621, 300894501645445 | CC BY-SA 4.0 | 2020-03-19 | Oude Ebbingestraat 91 noord, standpunt 2 |
| Mapillary 5471969256178376, 294949265609697 | CC BY-SA 4.0 | 2020-06-17, 2020-06-08 | Turfsingel 8 en 10, standpunten 3-4 |
| Mapillary 265447631932401, 566575820986704 | CC BY-SA 4.0 | 2020-04-26, 2020-06-11 | Turfsingel 3 en 5, standpunten 5 en 8 |
| Commons 'Groningen Oude Ebbingestraat 91.JPG' (Wikipedia-fotograaf, 2008) | CC BY-SA 3.0 | 2008 | westgevel 91, standpunt 6 |
| Commons 'Groningen Turfsingel 3.JPG' | CC BY-SA 3.0 | 2008 | bankgebouw, standpunt 7 |
| Commons 'Groningen End Oude Ebbingestraat seen from Nieuwe Ebbingestraat' (Wikiklaas) | CC BY-SA 4.0 | 2015-01-21 | straatbeeld |
| RCE 18643 (Oude Ebbingestraat 91), 18706 (Turfsingel 10), rijksmonument Turfsingel 3 | | | datering, onderdelen |

## Opschriften
**Gezien:** RIEMER BOEKHANDEL (bruin uithangbord, crème letters), Lagro | Eburg makelaars & taxateurs (witte letters op de grijze gevel, 2020),
MAKELAARDIJ HYPOTHEKEN VERZEKERINGEN (crème letters op de westgevel, 2008: mogelijk verouderd), Grolsch (groene dakletters en rond
uithangbord), DE 3 Gebroeders (witte schrijfletters op grijs paneel), 'ATELIER VOOR GLASTOEPASSING' en 'ballast & bonekamp' (uithangborden
op het bankgebouw), vlag 'Tuitman' (niet gebakken). **Niet leesbaar en daarom niet overgenomen:** de naam van het café op Turfsingel 8 (groene
schrijfletters op de luifel). Logo's als eenvoudige vormen: alleen letters, geen afbeelding.

## Standpunten

```standpunten
1 mapillary:893945727850125
2 mapillary:300894501645445
3 mapillary:5471969256178376
4 mapillary:294949265609697
5 mapillary:265447631932401
6 foto:panden/turfsingel-1/ref/oe91-43.jpg campos=-78.29,6.5,-260.22 look=-58.01,6.5,-268.75 fov=40
7 foto:panden/turfsingel-1/ref/t3-43.jpg campos=-43.04,6.5,-305.34 look=-34.00,6.8,-283.11 fov=40
8 mapillary:566575820986704
```

## Rondes
`.cache/panden/turfsingel-1/ronde1`, `ronde2`, laatste in `vergelijk-*.png`. 1: eerste bak: indeling en hoogtes klopten, maar baksteen te oranje
(shader), grijze gevel te blauw en met te kleine vensters, het paneel van De 3 Gebroeders veel te groot, grijze plaat over de hele begane grond.
2: baksteen donkerder, grijs neutraal, grotere vensters en de deur verschoven, begane grond van Turfsingel 10 met grote etalage. 3: bankgebouw
van geelbruin naar grijsbeige met donkerder kozijnen, paneel-letters passend. Rest van het verschil: auto's, fietsen, bomen, terrassen,
camera-drift van Mapillary (enkele meters).

## Kosten
~31,8k driehoeken voor negen knopen (3,5k per gevel), 428 kB, +0 draw calls. Neon (letters) is het zwaarst (15,7k: Grolsch-dakletters en het lange
opschrift van de westgevel); een volgende ronde kan die inkorten.

## Gezien vs geschat
**Gezien:** assen en lagen van 91-west (frontaal), bankgebouw (frontaal: torens, terugliggend midden, boogramen), kleuren en opschriften zoals boven,
stoep en rondboogdeur van 91-noord, trapgevel Riemer (panorama).
**Geschat:** hoogtes (BAG-hoogtes zijn van het achterhuis), vensterverdeling van 91-noord en de hoekpartij, Turfsingel 5 (alleen schuin, indeling
geraden), Turfsingel 8 (indeling uit schuine foto), dak en schoorstenen overal, ornamenten vereenvoudigd.
**Niet gebakken:** niets uit de lijst; Bloemstraat 8c valt onder BAG 0014100010955892 (Turfsingel 5) en is mee ingevuld.

## Straatdek
Profiel `Turfsingel` in `src/lib/streetProfiles.js`: stoep `betonsteen` (grijsbruine rechthoekige betonstraatstenen in halfsteensverband, band van grijs
natuursteen) i.p.v. vierkante tegels, asfaltrijbaan en rood fietspad uit de BGT. Gezien op Mapillary 265447631932401 en 566575820986704 (2020). Test in
`tests/groundSurface.test.js` aangepast. Warme klinkerstrook op de hoek met de Oude Ebbingestraat niet apart gemodelleerd.
