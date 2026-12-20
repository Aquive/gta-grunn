# Akerkhof, plak 3

Script `scripts/bake/akerkhof-3.mjs` → `public/models/akerkhof-3.glb`: knopen `ak45-voor`, `ak43a-voor`, `ak43-voor`, `ak41-voor`, `ak39-voor`, `ak40-oost`, `ak40-noord`, `ak36-voor`; ~13,1k driehoeken (letters ~2k), 210 kB, dezelfde drie materiaalgroepen (+0 draw calls). Iets boven het doel van 12k: de ramen kosten het meest.

## Welke gevel op welk BAG-pand
| BAG | Adres | Besluit |
|---|---|---|
| 0014100010942189 | Akerkhof 45 (+ Lutkenieuwstraat 3-2, 49) | **gebakken**: bakstenen trapgevel met drie boogvensters (8,4 m), zwarte pui, bord THE OUTLET |
| 0014100010956471 | Akerkhof 43-1…7 (1951) | **gebakken** (7,0 m, 5 lagen, roze gepleisterd, donkere omlijstingen) |
| 0014100010949377 | Akerkhof 43 (Klassieke Academie) | **gebakken** (6,9 m); het rode bord Van der Velde (foto: ingang) is op deze gevel gezet |
| 0014100010909327 / …928117 | Akerkhof 41 / 39 (Wereldburgers) | **gebakken, grotendeels geschat** (alleen grazend gezien, 43–54° t.o.v. de normaal) |
| 0014100010927732 | Brugstraat 2 + Akerkhof 40a/40c (hoek, doppio) | **gebakken**: oostgevel (Akerkhof) en noordgevel (Brugstraat, geschat) |
| 0014100010927733 | Akerkhof 36, 38, 40a-c (26,9 m) | **gebakken**: noordelijk het bankgebouw (stenen begane grond met portaal, bolle lampen), zuidelijk deel geschat |

BAG-opmerking: de generator-/OSM-namen kloppen niet overal met de foto's (Van der Velde staat in OSM op 45, de banner hangt op 41–43); er is niets aan de BAG-indeling veranderd. Een zichtlijnmeting (`dek.mjs`) gaf voor alle 7 panden foto's, maar bijna allemaal grazend of op 29–36 m; echt bruikbaar (≤ 20° t.o.v. de normaal) zijn alleen de hoek (…732), de bank (…733) en 45.

## Gezien vs geschat
- **Gezien**: hoek: donkerbruine baksteen, witte schuiframen, begane grond met witte kozijnen en grijs stalen stootbord, bord doppio. Bank: grijze natuursteen met portaal en bolle lampen, bruine baksteen met stenen venstergewanden (Mapillary + Commons *Groningen Akerkhof 34.JPG*, CWKramer, CC BY-SA 3.0). 45: boogvensters, zwart bord THE OUTLET. 43/43-x: roze betonskeletgevel, rood bord Van der Velde, oranjebruine pui met zwarte luifel. 39: donker bord Wereldburgers.
- **Geschat**: aantal en maat van de vensters, de hoogtes van 39/41 (BAG 8,0/12,1 m), de Brugstraatgevel van de hoek, de hele zuidhelft van 36-40c (de BAG-hoogte 7,5 m past niet bij de foto's: gebouw is lager/hoger per deel), dak, kozijnkleuren van 41/39. Het logo van Wereldburgers en doppio is niet nagebouwd (alleen het opschrift).
- Niet gebakken: Akerkhof-westwand zuidelijk van 40c (niet in dit plak). De A-kerk is niet aangeraakt.

## Bronnen
Mapillary (CC BY-SA 4.0): 502096041130783, 494728054933339, 325227392651694 (2021-06-22), 1196699874088934, 523403495340945 (2020-05-25), 1461733034164997, 204000851541412, 2929855313929184, 886886331888424, 765096717529880. Commons: *Groningen Akerkhof 34.JPG* (CC BY-SA 3.0, 2010-10-14, alleen bekeken). Alleen in `.cache`, nooit in git.

## Straatdek
Plak 3 van de straat (plak 1 is overgeslagen): geen wijziging; het huidige dek (oker visgraat, grijze band, kinderkopjes) komt op de foto's overeen.

## Rondes (eerlijk geteld: 3 vergelijkingsrondes + 1 pose-ronde, `.cache/panden/akerkhof-3/ronde1, ronde1b, ronde2, ronde3`)
r1: eerste bak (+ nulmeting `?panden=0`); stand 1/3 stonden ernaast (SfM-pose): yaw=25 resp. -6 (ronde1b). r2: banken stenen begane grond was een massief blok zonder ramen → slab met gaten; borden The Outlet / Van der Velde / Wereldburgers; baksteen lichter. r3: portaal van de bank naar de hoek geschoven (op de foto 2 m wand ertussen), ramen verdeeld; ramen versoberd. Resterend verschil: standpunten 1 en 5 staan dichtbij de gevel zodat de pose-fout groot is; de generatorbomen/terras zitten ervoor; 41/39 alleen grazend.

Spawn: `http://localhost:5173/?campos=-323,1.6,323&look=-331,1.0,329&fov=40` (bank + hoek), `?campos=-327.8,1.6,324.3&look=-325.4,2.2,314.6&fov=48` (noordwand 45-39).

```standpunten
1 mapillary:502096041130783 h=1.6 yaw=25
2 mapillary:1196699874088934 h=1.6
3 mapillary:1461733034164997 h=1.6 yaw=-6
4 mapillary:204000851541412 h=1.6
5 mapillary:325227392651694 h=1.6
```
