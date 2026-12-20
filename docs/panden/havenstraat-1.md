# Havenstraat, plak 1

Script `scripts/bake/havenstraat-1.mjs` → `public/models/havenstraat-1.glb`: vijf gevelknopen (`h3-voor`, `n35-oost`, `n35-kade`, `n31-kade`, `n31-west`);
5513 driehoeken, 97 kB, zelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

BAG-indeling gecontroleerd: Havenstraat 1-1/1-3/1-4 hoort bij de kadehoek **Noorderhaven 31** (907091), niet bij Havenstraat 1/1a (914035);
Noorderhaven 35 deelt BAG 916579 met Havenstraat 2. Havenstraat 3 en 1/1a liggen aan de oostzijde van de straat, nr. 4 en Noorderhaven 35 aan de westzijde.

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010921081 | Havenstraat 3 (1915) | **gebakken**: Commons 2010, frontaal; zwart geglazuurde baksteen, wit stuc, segmentbogen, gebogen kroonlijst |
| 0014100010916579 | Noorderhaven 35 / Havenstraat 2 (1665, gem. monument) | **gebakken**: oostgevel (3 vensters, dakkapel met fronton) en noordgevel/topgevel; Mapillary 2020 + RCE 1980 |
| 0014100010907091 | Noorderhaven 31 / Havenstraat 1-1, 1-3, 1-4 (1936) | **gebakken**: kadegevel en westgevel (vijf boogvensters, erker); Mapillary 2020 + RCE 1980, grotendeels geschat |
| 0014100010914035 | Havenstraat 1, 1a (1936) | niet gebakken: geen herkenbaar beeld (kade-Mapillary ziet alleen de zijkant; RCE 1980 toont het blok niet eenduidig) |
| 0014100010959117 | Havenstraat 4 (1625) | niet gebakken: geen foto |

## Gezien vs geschat

- **Havenstraat 3, gezien**: zwarte baksteen, zwarte balk boven de begane grond, drie vensters per verdieping met segmentboog en drie witte sluitstenen, witte tussen- en waterlijsten, witte voordeur met bovenlicht, witte garagedeur, gebogen witte kroonlijst. **Geschat**: maten (± 0,15 m; 148 px/m op de BAG-breedte), de dikte van de kroonlijst, roedenverdeling, dakvorm erachter.
- **Noorderhaven 35, gezien**: grijs geschilderde baksteen, ruwe hoekblokken, witte kozijnen en zware witte kroonlijst, rode dakkapel met wit fronton, donker pannendak, topgevel met deur en vensters, spits. **Geschat**: positie van de vensters en de dakkapel (schuin gezien, Mapillary-pose ± 3–5 m), de rechterhelft van de topgevel (alleen de linkerhelft is op foto 2828056377434156 zichtbaar), de hoekpinakels.
- **Noorderhaven 31, gezien**: donkerbruine baksteen, witte kozijnen, groot venster met bovenlicht aan de kade, vijf boogvensters met lood op de 1e verdieping van de westgevel, erker op de 2e verdieping bij de kadehoek (RCE 1980, Mapillary 2020). **Geschat**: alle posities (schuin gezien), de bovenste verdieping/het dak (1980: wit dakkapellenlint), de deur; de kadegevel zonder erker.
- Opschriften: geen (woonhuizen; geen zaak op de foto's).
- Niet in het model: fietsenrekken, bomen, de plantenbakken voor nr. 3.

## Straatdek

`STREET_PROFILES.Havenstraat = { rijbaan: 'keperHavenstraat', stoep: 'kinderkopjesTaupe' }` (donkere grijsbruine visgraat; grijsbruine keien langs de gevels), uit Commons 2010 (nr. 3) en RCE 1980 (visgraat met granieten band). Noorderhaven stond al vast (`noorderhaven-1`). Test: `tests/groundSurface.test.js`. **Geschat**: het huidige materiaal van de stoep (1980: tegels; 2010: keien voor nr. 3) en of er een band ligt.

## Bronnen

- Commons: *20100904 Havenstraat 3 Groningen NL.jpg* (Wutsje, 2010-09-04, CC BY-SA 3.0).
- Commons/RCE: *Overzicht Havenstraat - Groningen - 20092229 - RCE.jpg*, *Overzicht Noorderhaven-Havenstraat - 20092304*, *Overzicht Noorderhaven - 20092301* (RCE, 1980, CC BY-SA 4.0). Alleen kleur-/vormreferentie; de gevels zijn sindsdien veranderd.
- Mapillary (CC BY-SA 4.0, 2020-03-19 en 2020-06-08): 567145580917131, 2881826892083519, 578692336435051, 3967771873314334, 220673242866366, 268419505016190, 2828056377434156, 236584464892029. Alleen in `.cache`, nooit in git.

## Rondes (vier vergelijkingsrondes, `.cache/panden/havenstraat-1/ronde1…4`)

r1 eerste bak: kade-indeling van nr. 31 klopte niet (groot venster stond links, erker hoorde bij de westgevel), Mapillary-pose te dicht op het huis (dx=+4,5); r2 hs3 in beeld gebracht (camera in nr. 4), kroonlijst slanker, nh35 grijs minder blauw en fronton wit, nh31 baksteen donkerder; r3 westgevel nh31 vergeleken met RCE 1980 (indeling klopt, erker te groot), hs3 donkere roeden; r4 hs3 witte dagkanten rond alle vensters. Resterend verschil: de kroonlijst van nr. 3 is vlakker dan op de foto, ramen vereenvoudigd, nh31 deels geschat, de topgevel van nr. 35 half geschat, het bovenste deel van nr. 31 ontbreekt.

```standpunten
1 foto:panden/havenstraat-1/ref/c-havenstraat3-43.jpg campos=-541.5,7,-121.5 look=-531.15,5.0,-127.95 fov=62
2 mapillary:567145580917131 h=1.7 dx=4.5 dz=-2.2
3 mapillary:2828056377434156 h=1.7 dx=2 dz=-1
4 foto:panden/havenstraat-1/ref/rce-20092229-43.jpg campos=-524.2,1.6,-105.8 look=-528.1,2.6,-112.8 fov=50
```
