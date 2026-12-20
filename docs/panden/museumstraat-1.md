# Museumstraat, plak 1

Script `scripts/bake/museumstraat-1.mjs` → `public/models/museumstraat-1.glb`: knopen `m2-voor`, `m3-voor`, `m1-voor`, `m4-hoek`, `m4-noord`, `mus-zuid`, `mus-midden`, `mus-noord`;
~14,5k driehoeken (doel was < 12k, niet gehaald), 216 kB, zelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010937450 | Museumstraat 2, 2a (gemeentelijk monument 1902) | **gebakken**: trapgevel met erker, Commons 2010 frontaal |
| 0014100010951711 | Museumstraat 3, 3a | **gebakken**: lichte baksteen met rode banden (uitsnede van dezelfde foto) |
| 0014100010951710 | Museumstraat 1, 1a / Ganzevoortsingel 61 | **gebakken**: gele erker en boogkap gezien; rechter deel (ingang, ramen) geschat; SW-vlak (4,9 m) niet |
| 0014100010937451 | Museumstraat 4-6 e.o. | **gebakken**: westgevel verdeeld in hoekhuis (4,7 m, gezien) en noordelijk stuk (7,2 m, schuin gezien, geschat) |
| 0014100010919599 | Praediniussingel 59 (Oud Natuurmuseum) | **gebakken**: oostgevel in drie vlakken (gevelvleugel met topgevel, ingang + 2 traveeën, 2 traveeën) |
| 0014100010941692 | Museumstraat 7, 7a | niet gebakken: geen foto (gevel kijkt naar de Reitemakersrijge; Mapillary alleen op de Zuiderkuipen) |
| 0014100010930312 | Museumstraat 8-18 (1985) | niet gebakken: geen foto |
| 0014100022189501 | Museumstraat 16, 19 (2014) | niet in de opdracht; geen foto |

BAG-indeling: de gevels op x ≈ −427 kloppen met de foto (nr. 3 = 6,1 m, nr. 2 = 5,9 m). Het hoekhuis van nr. 4 zit in de BAG als één westgevel van 11,9 m met nr. 4-6; het is in twee delen gesplitst (`sub()` in het script). Het museum is in de BAG een langs de straat doorlopende gevel met kleine nissen (0,4–0,9 m); het model blijft op de rechte lijn.

## Gezien vs geschat

- **Gezien**: kleur- en bandpatroon van 2, 3, 1 en 4 (hoek), de erkers (nr. 2 met zinken luifel, nr. 1 geel hout), trapgevel van 2, kroonlijst met kantwerk van 3, bruine hoekhuis met winkelraam, deur en dakkapel; museum: topgevel met drie spleetvensters, ingangsportiek met trap, vier traveeën met boogvensters, luiken op de begane grond, consolefries, kelderramen, leistenen dak met dakkapelletjes.
- **Geschat**: hoogtes ± 0,3 m (schaal per foto op BAG-breedte), nr. 1 rechter deel, noordelijk stuk van nr. 4, dakvormen achter de gevels, gevelsteen- en ankerdetails, plaquette-tekst van het museum (geen letters), kleuren (foto's in zon, spel-shader ~1,6× lichter).
- Opschriften: geen (woonhuizen en museum zonder bord; de tekst "Natuurhistorisch Museum" is alleen als donkere band aangegeven).

## Straatdek

`STREET_PROFILES.Museumstraat = { stoep: 'klinkerRoodroze' }` (rood-roze klinkers met grijze granieten band, rijbaan bruinrode klinkers volgens de BGT). **Gezien**: Mapillary 2020-06-09 536612737513089, 1688370931366603, 315945036712228. **Geschat**: kleur (foto's op bewolkt licht). Test: `tests/groundSurface.test.js`. Zie `docs/straatdek.md`.

## Bronnen

Commons (CC BY-SA 3.0, Wutsje): *20100415 Hoek Museumstraat-Ganzevoortsingel-Praediniussingel* (pageid 31122071), *20100415 Ganzevoortsingel 59* (10017314), *20100416 Praediniussingel 59* (10272210). Mapillary (CC BY-SA 4.0, 2020-06-09): 536612737513089, 1610199802487134, 315945036712228, 1688370931366603. Alleen in `.cache`, nooit in git. De Mapillary-SfM-poses lagen hier tot ~20 m ernaast (camera in een muur); daarom eigen standpunten.

## Rondes (drie vergelijkingsrondes, `.cache/panden/museumstraat-1/ronde1…3`)

r1 eerste bak (19k driehoeken, kleuren te fel, etalage-shader op de brede benedenruit van nr. 2); r2 sparser banden, onzichtbare vlakken weg, benedenruit in drie lichten (14,3k); r3 museumvensters in twee lichten (geen etalage-shader), kleinere luiken, minder boogsegmenten (14,5k). Resterend verschil: de bandpatronen zijn gestileerd (geen echte baksteenschakering), museumdak en dakkapelletjes vereenvoudigd, bij standpunt 2 staan er grote grijze vlakken aan de nabije gevelvleugel (ruiten of luiken die in dit standpunt niet kloppen: niet uitgezocht), nr. 1 rechterdeel en nr. 4-noord geschat, aantal driehoeken boven het doel.

```standpunten
1 foto:panden/museumstraat-1/ref/p31122071.jpg campos=-433.5,1.7,494 look=-427,6.5,472 fov=62
2 foto:panden/museumstraat-1/ref/p10272210.jpg campos=-428.5,2.5,505 look=-435.5,6.5,482 fov=62
3 foto:panden/museumstraat-1/ref/p10017314.jpg campos=-433,2.2,480 look=-427,6.0,479.8 fov=85
```
