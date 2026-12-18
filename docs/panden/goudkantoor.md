# Goudkantoor (Waagplein 1)

Gebakken model volgens `docs/panden.md`. Het script is `scripts/bake/goudkantoor.mjs` en schrijft
`public/models/goudkantoor.glb`. Maniëristisch, 1635 (provinciaal ontvangkantoor; inscriptie DATE CAESARI QVAE SVNT
CAESARIS ANNO DOMINI 1635). Vrijstaand pand, BAG 0014100010938867, met vier gevels (alle via `gevel()`):

| Knoop | Gevel | Breedte, richting | Bron maten |
|---|---|---|---|
| `goudkantoor-voor` | trapgevel noord-noordwest (Waagplein/Grote Markt) | 10,16 m, 336° | Commons 44235857 frontaal, geschaald op de breedte (47,2 px/m breed, 49,5 px/m hoog) |
| `goudkantoor-west` | zijgevel west-zuidwest met dakkapel, met het dakschild erboven | 9,86 m, 240° | Commons 54637732–41, Mapillary 957661605057363 |
| `goudkantoor-oost` | zijgevel oost-noordoost (onder de glazen overkapping), gelijk aan west | 9,05 m, 59° | geschat (spiegel van west) |
| `goudkantoor-achter` | trapgevel zuid-zuidoost | 10,11 m, 152° | geschat (voorgevel zonder deur) |

| Onderdeel | Maat |
|---|---|
| Kruiskozijnen | 1e 1,62–5,55 m, 2e 6,97–10,0 m, met zandstenen omlijsting, schelpen in de boogvelden en open rode luiken |
| Speklagen | elke 0,62 m, 0,19 m hoog |
| Goot/kroonlijst | 11,05–11,5 m (3D BAG noemt ~10 m tot de goot; op de foto 11,5) |
| Topgevel | twee trappen (15,6 en 18,9 m), klauwstukken met krullen, pinakels, nis met wapen, frontonnetje en makelaar |
| Nok | 17,4 m (3D BAG 17,3) |

## Kosten

26 827 driehoeken, 1 734 kB GLB (natuursteen 13 054, schrijnwerk 7 308, ijzer 5 633, baksteen 704, glas 92, dak 36);
per gevel: voor 8 317, west/oost 6 350, achter 5 810. Geen extra draw calls.

## Bronnen

Alleen als vorm- en kleurreferentie, lokaal in `.cache/panden/goudkantoor/ref/`, niet in git of in het spel.

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| [Commons 44235857](https://commons.wikimedia.org/?curid=44235857) (JoachimKohler-HB) | CC BY-SA 4.0 | 2015 | frontaal noord-noordwest | alle maten van de voorgevel, standpunt 2 |
| [Commons 54637732–54637741](https://commons.wikimedia.org/?curid=54637732) (Zairon) | CC BY-SA 4.0 | 2016 | details en schuin | schelpen, klauwstukken, wapen, inscriptie, zijgevel |
| [Commons 121323120](https://commons.wikimedia.org/?curid=121323120), 121323154, 121323155 (Agnes Monkelbaan) | CC BY-SA 4.0 | 2022 | schuin | speklagen, kleuren |
| [Commons 15835400](https://commons.wikimedia.org/?curid=15835400) (Vitold Muratov) | CC BY-SA 3.0 | 2011 | schuin | kleur |
| [Commons 19014661](https://commons.wikimedia.org/?curid=19014661) (Rickazio) | CC BY-SA 3.0 | 2012 | schuin | dak |
| [Commons 28207995](https://commons.wikimedia.org/?curid=28207995) (HenkvD), [29441452](https://commons.wikimedia.org/?curid=29441452) (Marcelmulder68) | CC BY-SA 3.0 nl | 2013 | achter en zij | achtergevel, overkapping |
| [Commons 62630318](https://commons.wikimedia.org/?curid=62630318) (Maxine Roberta) | CC BY-SA 4.0 | 2017 | schuin | luiken |
| Mapillary 957661605057363, 140209318090044, 154318149973894 | CC BY-SA 4.0 | 2021–2022 | Waagplein, Oude Ebbingestraat | standpunt 1, oriëntatie (voorgevel kijkt naar noord-noordwest) |

**Gezien:** voorgevel (indeling, hoogtes, inscriptie, wapen, deur), westgevel met dakkapel, dakvorm, kleuren.

**Geschat:**
- de achtergevel (zuid-zuidoost) en de oostgevel (achter de glazen overkapping): gespiegeld/overgenomen;
- de vorm van klauwstukken, schelpen en leeuwen (gestileerd);
- de gootlijn (11,5 m op de foto tegen ~10 m in 3D BAG);
- de diepte van de omlijstingen.

## Rondes

`.cache/panden/goudkantoor/ronde1/` … `ronde4/`.
1. Vorm klopt; te geel/licht, standpunten 2/3 (Mapillary) zaten in een buurpand.
2. Baksteen en zandsteen donkerder, frontaal standpunt uit Commons 44235857, holle klauwstukken.
3. Bredere speklagen (drie lagen), inscriptie in Archivo (minder driehoeken).
4. Dak naar de zijgevels verplaatst (dakschild per zijde, volgt de scheve footprint). Wat overblijft zit vooral buiten
   het pand: de glazen overkapping, lantaarnpaal en terrassen op de foto.

## Standpunten

```standpunten
1 mapillary:957661605057363 dx=3 dz=9
2 foto:panden/goudkantoor/ref/commons-44235857-43.jpg campos=-19.21,9.48,88.84 look=-15.17,9.48,97.99 fov=114.1 up=0,1,0
```

Spawn: `?x=5&z=98&h=4.6` (Waagplein, west van de Grote Markt; voor je het Goudkantoor, achter je de westgevel van het Stadhuis).
