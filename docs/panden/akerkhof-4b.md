# Akerkhof, plak 4b (22 en 32/34)

Script `scripts/bake/akerkhof-4b.mjs` → `public/models/akerkhof-4b.glb`: knopen `ak22-oost`, `ak22-west`, `ak22-schoolholm`, `ak34-oost`, `ak34-zuid`; ~7,5k driehoeken, 115 kB, dezelfde materiaalgroepen (+0 draw calls). `node scripts/glb-coplanar.mjs`: 0,07 m².

## Welke gevel op welk BAG-pand
Geen van beide was eerder gebakken (gecontroleerd in `public/models/placements.json`, `scripts/bake/*.mjs`, `docs/panden/*.md`). **"Akerkhof 34" in akerkhof-3/de opdracht is de Commons-bestandsnaam**: de foto "Groningen Akerkhof 34.JPG" toont rechts het bankgebouw (36–40c, akerkhof-3) en links het hoekpand 32/34 (Lente Verswaren).

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010948986 | Akerkhof 22 / Schoolholm 3 (1908, RCE 485413 voormalig klooster; Eeterie de Globe, 10,2 m) | **gebakken, frontaal gezien** (Commons 11783146): oostelijk deel 8,4 m (3 traveeën, dubbele rondboogjes, pijlers), westelijk deel 7,4 m (poort, erker met kegeldak, trapgevel; schuin gezien), Schoolholm-zijgevel (15,9 m) **geschat** |
| 0014100010920610 | Akerkhof 32, 34a-f (1906, 15,5 m; Lente Verswaren) | **gebakken, deels gezien**: oostgevel 11,6 m (plein-zijde, uit Commons 11783268 schuin en Mapillary 272241694629681) en zuidgevel 18,7 m (alleen grazend gezien); traveeën, raamhoogtes en dakvorm **geschat** |

BAG-opmerking: het skelet (`straatref`) kende alleen de smalle 4,3 m-oostrand van 32/34; de BAG-footprint heeft een 11,6 m lange oostzijde (van [-336.3,358.0] tot [-333.5,369.3]) en een 18,7 m lange zuidzijde, beide gebakken.

## Gezien vs geschat
- **Gezien**: 22 oost: alle traveeën, vensterassen en -hoogtes, boogjes, pijlers, kleur (frontale foto, 88,7 px/m). 22 west: poort, erker, trapgevel (schuin, maten ± 0,3 m). 34 oost: wit/grijs gestreept portaal met zwarte deur, donkere baksteen met witte speklagen en witte kozijnen, vier lagen. 34 zuid: dezelfde bouwstijl, bakstenen onderbouw met grote ramen, plint donkergrijs.
- **Geschat**: aantal en verdeling van de traveeën van 34 (4 oost, 7 zuid), de hoogte van de lagen (BAG 15,5 m), daken, Schoolholm-gevel van 22, achterzijden.
- **Names**: Eeterie de Globe en Humanitas staan als opschrift op de ruiten (niet nagebouwd), Lente Verswaren (OSM shop=deli) is niet als bord nagebouwd (niet op de foto's).
- Opmerking voor akerkhof-3: "Van Daal & Meyer" (Commons 11783268, drie traveeën met leien dak, kajuiten, stenen onderbouw) staat links van het bankgebouw en lijkt het zuidelijke, **geschatte** deel van BAG …733 te zijn; dat deel zou naar deze foto herbouwd kunnen worden.

## Kleur (gemeten, geen factor)
Referentielicht `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`. **Let op**: de gevels van 22 kijken naar het NNW en 34 oost naar het oosten: op 12:00 staan ze in de schaduw (alleen hemellicht: donker en blauwig), dus de kleur is hier niet naast de foto te beoordelen; de hex volgt de bewolkt-maar-met-`--zon`-regel van akerkhof-1 (autobelichte foto's, L gelijk aan een zonfoto).

| Deel | Meting | Hex |
|---|---|---|
| 22 baksteen | `fotokleur.mjs --zon` op c22 (vakken 1040,620,120,280 · 1500,680,120,300 · 750,1100,120,200 van 3264 px): `#a7796c`/`#a5786a`/`#976656` | `85625c` (donker/impost `6b4a42`, natuursteen `a9a396`) |
| 34 baksteen | Mapillary 272241694629681 (2020, bewolkt) vak 1550,480,40,150: `#60524e`; speklaag/steen `#694f4c` → hexUitFoto | `4d3f41` |
| 34 portaal | vak 1600,400,140,220: wit en grijs (`#827f84` gemiddeld; stroken `#6b686c`) | wit `d8d6d4`, grijs `52535b` |

## Bronnen
Beelden alleen in `.cache` (gitignored), nooit in git of het spel.

| Beeld | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Commons 11783146](https://commons.wikimedia.org/?curid=11783146) "Groningen Akerkhof 22.JPG" | 22 frontaal (oost + west). Standpunt 1 | CWKramer, 2010 | CC BY-SA 3.0 nl |
| [Commons 11783268](https://commons.wikimedia.org/?curid=11783268) "Groningen Akerkhof 34.JPG" | 32/34 schuin van het plein, links van het bankgebouw | CWKramer, 2010-10-14 | CC BY-SA 3.0 nl |
| Mapillary 272241694629681, 211801677202594, 534705424223469 (dashcam 2020-06-09) | 34 oost/zuid, grazend | CC BY-SA 4.0 | |
| RCE 485413 | omschrijving 22 (klooster) | RCE | CC0 |

## Spawn-URL's
Poort 5173 (of 5471 in de worktree); voor kleur `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`:
- 22 oost: `?campos=-270.4,1.7,344.5&look=-265.9,5,357.8&fov=60`; 22 oost+west (foto-standpunt): `?campos=-264.4,1.6,342.2&look=-270,5.5,360&fov=50`
- 22 west: `?campos=-282.0,1.7,349.4&look=-279.8,5,363.2&fov=60`; 22 Schoolholm: `?campos=-244.1,1.7,355.7&look=-255.6,5,363.6&fov=60`
- 34 oost: `?campos=-319.4,1.7,359.8&look=-334.9,7,363.6&fov=60`; 34 zuid: `?campos=-318,1.7,392&look=-340,7,372&fov=60`

## Rondes
r1: bakken + 3 spawnshots (22 oost/west, 34 oost, 34 zuid) + 1 overlay met Commons 22. Erker van 22-west eerst met verkeerd gewikkelde vlakken (binnenkant naar buiten) → herschreven als zeshoekige ring met kegeldak. Overlay: assen, vensterrijen en pijlers van 22 oost sluiten; de BAG-schil (donkerpaars baksteen) bedekt een deel van de westvleugel.

```standpunten
1 foto:panden/akerkhof-4/ref/c22.jpg campos=-264.4,1.6,342.2 look=-270,5.5,360 fov=50
```
