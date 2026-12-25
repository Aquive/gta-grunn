# Turfsingel, plak 6

Script `scripts/bake/turfsingel-6.mjs` → `public/models/turfsingel-6.glb`: zeven gevelknopen op zeven BAG-panden, 6411 driehoeken, 122 kB,
zelfde drie materiaalgroepen (+0 draw calls). Geen opschriften (woonhuizen; geen leesbare naamborden op de foto's).
Zichtlijnmeting (`dek.mjs`) telde alle 7 als gedekt; met de foto's zelf waren alle 7 bruikbaar, maar 47 en 49 alleen schuin (Mapillary) en via Commons (47).

## BAG ↔ gevels (met foto's en Commons-titels gecontroleerd)

| Knoop | BAG | Gevel | Breedte |
|---|---|---|---|
| `t39-voor` | 0014100010913437 (Turfsingel 39) | gele stucgevel, twee assen, grote begane-grondramen met glas-in-lood bovenlicht | 6,23 m |
| `t41-voor` | 0014100010923213 (Turfsingel 28-5, 41) | bakstenen rij van ± drie huizen met witte pilasters en lijsten (één BAG-gevel van 15 m) | 15,0 m |
| `t47-voor` | 0014100010909158 (Turfsingel 47) | rijk gestuct bedrijfspand 1880 (RCE 486441): drie traveeën, kajuit | 8,6 m |
| `t49-voor` | 0014100010948880 (Turfsingel 49) | lichte gepleisterde gevel met rode deur en zwarte tegelplint | 6,6 m |
| `t66-voor` | 0014100010907264 (Turfsingel 66) | tuitgevel woningbouwcomplex Bouma 1937 (RCE 486455) | 6,0 m |
| `t68-voor` | 0014100010928373 (Turfsingel 68) | idem, met gestreept zonnescherm | 5,8 m |
| `t70-voor` | 0014100010914254 (Turfsingel 70) | idem, met zonnescherm | 7,1 m |

Controle van de BAG-indeling: de **cream versierde gevel met nummer 51 en lantaarn** op de Mapillary-foto's van het kruispunt (264802135381553 e.a.) is
Turfsingel 51 (Commons *Groningen Turfsingel 51*), **niet** 47 en niet in dit plak; 47 is de grijs/crème gestucte gevel met donkere begane grond ernaast
(Commons *Groningen Turfsingel 47*, met de rode deur van nr. 49 links ervan). Het grote bakstenen gebouw met zuilen en glas ten zuidoosten van 51 is ook
geen deel van dit plak. De 66-68-70-rij zijn de drie opeenvolgende tuitgevels (van noord naar zuid) van het complex Bouma; 64 (laag huis met poort), 72 en 74 staan er
omheen maar horen niet bij dit plak. In de BAG ligt 39 apart van 41; de gele gevel is 39, de bakstenen rij ernaast 41 (en 28-5).

## Bronnen (alleen vorm/kleur; `.cache`, niet in git)
Mapillary, CC BY-SA 4.0: 311188073795860, 165426748847466, 760087154682710, 391077182018542 (39/41, 2020-06/-07 en 2021), 264802135381553, 927319554756415, 481881096569070, 1693484290853070
(47/49 en omgeving, 2020-03/04), 4067225506705700, 315095450177512, 812499059676350, 160760952661167 (66-70, 2020-06 en 2021).
Wikimedia Commons: *Groningen Turfsingel 47.JPG* en *Groningen Turfsingel 51.JPG* (CWKramer, 2010-10, CC BY-SA 3.0 nl), *20100904 Turfsingel 64-74b Groningen NL.jpg* (Wutsje, 2010-09-04, CC BY-SA 3.0).
RCE 486441 (Turfsingel 47), 486455 (woningbouwcomplex Turfsingel/Walstraat/Gymnasiumstraat).

## Gezien vs geschat
- **39, gezien**: lichtgele stuc, grijze plint (± 0,7 m), grote begane-grondramen met donkergroen kozijn en glas-in-lood bovenlicht, tweede en derde verdieping met witte omlijsting, regenpijp rechts, kroonlijst. **Geschat**: aantal verdiepingen (3), hoogtes, roeden, dak.
- **41, gezien**: donkerrode bakstenen gevel, witte pilasters en omlijstingen, hoge begane-grondvensters, groene deuren (schuin gezien). **Geschat**: indeling in drie huizen van 5 m, vensterbreedtes, de oostelijke hoektravee (daar staat een balkon op de foto), dak.
- **47, gezien** (Commons 2010): drie traveeën, getoogde vensters met lijstwerk, donkere gebosseerde begane grond met meandercordon, grote deuren in de terugliggende middentravee, kajuit met fronton, consoles onder de goot. Kleur: grijs in 2010 (de Mapillary-foto's tonen het pand niet vrij). **Geschat**: diepte van de kajuit, ornamenten (vereenvoudigd), dak.
- **49, gezien**: lichte gevel, rode voordeur met ovaal raampje, zwarte tegelplint, grote drieruits ramen boven (Commons en Mapillary). **Geschat**: vensterindeling per verdieping, hoogte.
- **66/68/70, gezien**: rode baksteen boven, zwartbruine begane grond, tuitgevels met schoorsteen, roedenvensters in groepen, crème omlijsting, groene-wit gestreepte zonneschermen (68, 70). **Geschat**: aantal vensters per gevel (de foto's zijn schuin en ver), de galerij met trappen en poorten (niet gemodelleerd), top van de tuit (trapvorm benaderd), schoorstenen.
- Niet in het model: parkeerplaatsen, fietsen, bomen, de galerij van het Bouma-complex.

## Standpunten

```standpunten
1 mapillary:311188073795860
2 mapillary:760087154682710
3 mapillary:4067225506705700
4 mapillary:264802135381553
5 foto:panden/turfsingel-6/ref/c47-43.jpg campos=256.3,1.7,-212.7 look=240.6,5.0,-207 fov=38
6 foto:panden/turfsingel-6/ref/c74-43.jpg campos=294.8,1.7,-188.4 look=288,6,-228 fov=51
7 foto:panden/turfsingel-6/ref/c74-43.jpg campos=277.9,2.5,-218.9 look=291,6,-228 fov=52
8 foto:panden/turfsingel-6/ref/c47-43.jpg campos=252,2.5,-214.7 look=242,5,-205 fov=52
9 foto:panden/turfsingel-6/ref/c47-43.jpg campos=103.8,2.5,-294.2 look=100,5,-279 fov=52
```

## Rondes (vijf vergelijkingsrondes, `.cache/panden/turfsingel-6/ronde1…5`; ronde 1 en 2 deels, 3 t/m 5 volledig bekeken)
r1 eerste bak: 41 te rood, 39 te verzadigd geel, tuitgevels zonder ramen (`wC` stond op W/2 i.p.v. het midden: gaten buiten de plaat). Camera 47 stond in een bus (verkeer; `&cars=1&parkeren=0&date=2026-03-15` helpt).
r2: tuitgevels met ramen, baksteen donkerder, 49-plint lager, 47-standpunt (Commons) verder weg (campos 256,−213). r3: 39/41 en 47/49 komen overeen met de foto (indeling, kleuren, kajuit),
tuitgevelbaksteen nog te zalmkleurig. r4: baksteen donkerder en warmer (`4c1f17`), alle negen standpunten bekeken. r5: laatste controle van alle standpunten (zie `ronde5`).
Mapillary-poses wijken 3-6 m af (SfM), dus standpunt 2, 3 en 4 liggen visueel enkele meters naast de foto. Rest van het verschil: ornamenten van 47 (loofwerk, dierenkoppen, meander) vereenvoudigd,
kajuit te kistachtig, de galerij en poorten van het Bouma-complex ontbreken, tuitgevels als gewone trapvorm, auto's/fietsen/bomen.

Spawn: `http://localhost:5173/?campos=103.8,2.5,-294.2&look=100,5,-279&fov=52` (39 en 41), `?campos=256.3,1.7,-212.7&look=240.6,5,-207&fov=38` (47 en 49),
`?campos=277.9,2.5,-218.9&look=291,6,-228&fov=52` (66, 68, 70).

## Straatdek
Plak 6 van de straat: profiel `Turfsingel` uit plak 1 geldt ook hier (betonsteen-stoep, rode fietsstroken); geen wijziging.

## Herkleur (2026-12-24)

Baksteen `brick41`, `brick41D`, `brick`, `brickGF` ×1,4 lineair lichter (`brick` `#4c1f17` → `#5a261d`); was tegen de oude shader donkerder gekozen. Stuc en daken ongewijzigd. **Gezien**: tuitgevelbaksteen (Bouma-complex) en nr. 41. **Geschat**: de factor.
