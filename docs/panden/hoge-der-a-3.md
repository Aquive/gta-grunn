# Hoge der A, plak 3 (21, 20, 19, 18, 17 en 16)

Script `scripts/bake/hoge-der-a-3.mjs` → `public/models/hoge-der-a-3.glb`. Zie *Rondes*.

```standpunten
1 foto:panden/hoge-der-a-3/ref/s-1.jpg campos=-525.5,2,155.0 look=-492.7,6.3,132.2 fov=40
2 foto:panden/hoge-der-a-3/ref/s-g21.jpg campos=-510.68,6.00,156.80 look=-485.65,6.00,140.27 fov=26.3
3 foto:panden/hoge-der-a-3/ref/s-g20.jpg campos=-507.34,5.50,162.20 look=-481.50,5.50,146.96 fov=24.5
4 foto:panden/hoge-der-a-3/ref/s-g19.jpg campos=-501.87,6.55,169.84 look=-476.60,6.55,153.66 fov=28.3
5 foto:panden/hoge-der-a-3/ref/s-g18.jpg campos=-500.49,6.28,171.34 look=-473.06,6.28,159.20 fov=27.3
6 foto:panden/hoge-der-a-3/ref/s-g17.jpg campos=-497.18,6.55,178.90 look=-469.66,6.55,166.95 fov=28.3
7 foto:panden/hoge-der-a-3/ref/s-g16.jpg campos=-494.23,6.60,186.24 look=-466.16,6.60,175.64 fov=28.4
```

## BAG ↔ gevel (gecontroleerd)

Volgorde van noord naar zuid langs de Aa (frontale foto's HenkvD 2013 en de gevelreeks 2016): 22c (Voorheen J.G. Adriani,
plak 2) | **21 London** (wit) | **20** (baksteen, drie assen) | zijmuur | **19** (donkere baksteen, bordes) | **18**
(baksteen, crème luiken) | gang | **17** (grijs/crème gepleisterd) | **16 Batavia** (hoekpand met Brugstraat-zijgevel).
De BAG-indeling klopt met de foto's; alleen de gaten 20|19 (1,0 m) en 18|17 (1,0 m) zijn extra knopen (stroken).

| Knoop | BAG | Gevel |
|---|---|---|
| `hda21-voor` | 0014100010917806 | 21: witgeschilderde pakhuisgevel (rijksmonument 18526), puntgevel met nok 11,6 m, vlakke middenstrook met drie groene balkons en groene hijsluifel, boogvensters, kleine vensters, deuren (LONDON). **Gezien** (28203681, 62117846) |
| `hda20-voor` | 0014100010924806 | 20: rode baksteen, 3 assen, vier lagen, witte omlijstingen met strekken, deur links met kap, blokkenkroonlijst met schoorsteen. **Gezien** (28203675 frontaal) |
| `hda20-strook` | 0014100010946128 | zijmuur van 19 met groene deur in het gat 20\|19. **Gezien** (rand van 28203675) |
| `hda19-voor` | 0014100010946128 | 19: donkere baksteen, 3 assen, bordes met trap en hekken, blokkenkroonlijst, schilddak. **Gezien** (28203674); dakvorm grotendeels geschat |
| `hda18-voor` | 0014100010932121 | 18: baksteen, 3 assen, bordes met stoeppalen, crème luiken, kroonlijst met consoles, schoorsteen. **Gezien** (28203676) |
| `hda18-strook` | 0014100010921045 | gang met rondboogpoortje in het gat 18\|17. **Gezien** (11401491, rand) |
| `hda17-voor` | 0014100010921045 | 17: grijze rustica-onderbouw, crème bovenbouw met frontons en luiken, zware kroonlijst, bordes met hek. **Gezien** (11401491 frontaal, lenskromming genegeerd) |
| `hda16-voor` | 0014100010907052 | 16 Batavia: baksteen, 5 assen, ingang met kap en opschrift BATAVIA, bordes met trap, blokkenkroonlijst. **Gezien** (11112423, schuin, gerectificeerd); dak geschat |
| `hda16-zij` | 0014100010907052 | zijgevel (zuid, Brugstraat-kant): vier assen. Alleen als geschuinde strook rechts op 11112423 gezien: **geschat** |

Opschriften: LONDON (zwarte letters op wit bord boven de deur van 21, zoals op de foto's 2010–2016) en BATAVIA (kleine
lichtgrijze letters op de lijst boven de deur van 16). Verder geen opschriften of winkels op de foto's (alle zes zijn
woonhuizen/kantoren).

## Bronnen

Referenties lokaal in `.cache/panden/hoge-der-a-3/ref/` (niet in git, niet in het spel). Alleen vorm en kleur.
Gerectificeerd met een perspectieftransformatie op de vier gevelhoeken (100 px/m); horizontaal op de BAG-breedte,
verticaal op een deurhoogte (±2,2 m) en de 3D-BAG-nok.

| Beeld | Gebruikt voor | Maker, datum | Licentie |
|---|---|---|---|
| Commons 28203681 (Groningen Hooge der A 21) | 21, standpunt 2 | HenkvD, 2013-09-08 | CC BY-SA 3.0 |
| Commons 28203675 (Hooge der A 20) | 20, standpunt 3 | HenkvD, 2013-09-08 | CC BY-SA 3.0 |
| Commons 28203674 (Hooge der A 19) | 19, standpunt 4 | HenkvD, 2013-09-08 | CC BY-SA 3.0 |
| Commons 28203676 (Hooge der A 18) | 18, standpunt 5 | HenkvD, 2013-09-08 | CC BY-SA 3.0 |
| Commons 11401491 (Hoge der A 17) | 17, standpunt 6 | Wutsje, 2010-09-06 | CC BY-SA 3.0 |
| Commons 11112423 (Hoge der A 16 (Batavia)) | 16, standpunt 7 | Wutsje, 2010-08-06 | CC BY-SA 3.0 |
| Commons 62117846 (Hoger de Aa 21-23) | gevelreeks, standpunt 1 | C messier, 2016-08-28 | CC BY-SA 4.0 |
| Commons 11112440, 11112437, 11112431 (21, 20, 18), 28203671 (17), 11783547 (19) | controle van de maten (alleen gekeken) | Wutsje 2010 / HenkvD 2013 / CWKramer 2010 | CC BY-SA 3.0 (nl) |

Baksteenkleur (aanwijzing uit `hoge-der-a-2.md`: daar bleef de baksteen te licht/rozig): de baksteen-shader maakt de
vertexkleur ~1,6× lichter. Daarom zijn de basiskleuren hier donker en bruinig gekozen (20 `613f36`, 19 `583c34`, 18
`633d33`, 16 `653f33`), zodat het spel op de gemiddelde fotokleur uitkomt.

## Rondes

Kosten: 22 042 driehoeken, 303 kB (schrijnwerk 12 438: kozijnen, roeden en luiken; pleister 5 315, baksteen 1 685,
natuursteen 1 572, ijzer 772, glas 232, dak 28). Dezelfde materiaalgroepen als de eerdere panden: geen extra draw calls
(niet apart gemeten met `?stats=1`). Zes BAG-panden, negen knopen (twee stroken, één zijgevel).
- **Ronde 1** (`ronde1/`): ligging en maten kloppen vanaf alle zes standpunten (horizontaal binnen ~0,1 m, hoogtes
  binnen ~0,3 m). Baksteen te zalmroze (de shader maakt de vertexkleur ~1,6× lichter), de sleuf van 21 liet de BAG-schil
  zien (een sleuf dieper dan ~8 cm kan niet), de hoge dakvlakken van 19 en 16 te prominent, 19 ~4 % te hoog.
- **Ronde 2** (`ronde2/`): baksteen donkerder en bruiner, sleuf van 21 vlak met uitkragende balkons, schilddak 19 en 16
  als korte nok, hoogtes van 19 geschaald (0,96·y − 0,1).
- **Ronde 3** (`ronde3/`): sleufkleur van 21 donkerder. Het verschil zit nu vooral in de textuur (voegen en kleurspel van
  de baksteen, geschilderd metselwerk van 21), de bomen, auto's en de lantaarn, en in details die klein zijn (stoeppalen
  met kettingen, hijsbalk, gebogen trap van 17, luikstanden).

## Niet gebakken / open

- Alle zes BAG-panden hebben een bruikbare (frontale of gerectificeerde) foto; niets overgeslagen.
- Zijgevel van 16 (zuid): geschat (alleen schuin gezien), vensterassen en hoogten van de voorgevel overgenomen.
- Dakvormen (19, 16, 18) zijn geschat; de BAG-schil verlaagt zich eronder.
- Achterkant van de bordessen en de trapleuning van 17 zijn vereenvoudigd.

## Spawn-URL's (http://localhost:5173)

- Gevelreeks 22c–20 vanaf de overkant: `?campos=-525.5,2,155.0&look=-492.7,6.3,132.2&fov=40&kerstmarkt=0`
- 21 frontaal: `?campos=-510.68,6.0,156.8&look=-485.65,6.0,140.27&fov=26.3&kerstmarkt=0`
- 20 frontaal: `?campos=-507.34,5.5,162.2&look=-481.5,5.5,146.96&fov=24.5&kerstmarkt=0`
- 19 frontaal: `?campos=-501.87,6.55,169.84&look=-476.6,6.55,153.66&fov=28.3&kerstmarkt=0`
- 18 frontaal: `?campos=-500.49,6.28,171.34&look=-473.06,6.28,159.2&fov=27.3&kerstmarkt=0`
- 17 frontaal: `?campos=-497.18,6.55,178.9&look=-469.66,6.55,166.95&fov=28.3&kerstmarkt=0`
- 16 (Batavia) frontaal: `?campos=-494.23,6.6,186.24&look=-466.16,6.6,175.64&fov=28.4&kerstmarkt=0`
- 16 met de Brugstraat-zijgevel: `?campos=-480,4.5,185&look=-464,5.5,176&fov=60&kerstmarkt=0`
- Lopen langs de gevels: `?x=-486.7&z=150&kerstmarkt=0`
