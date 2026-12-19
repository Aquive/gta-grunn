# Grote Markt 42 (Café Hooghoudt, rijksmonument 18474)

Gebakken model volgens `docs/panden.md`. Script: `scripts/bake/grote-markt-42.mjs` → `public/models/grote-markt-42.glb`. Rode baksteen met klokgevel, begane grond met twee groene luifels en een stenen portaal met cartouche (monogram NL).

| Knoop | BAG | Gevel | Bron maten |
|---|---|---|---|
| `gm42-voor` | 0014100010923282 (monument 18474, bouwjaar 1850) | 7,25 m, 3 verdiepingen op een café-pui, klokgevel tot ~16,3 m met voluten en dakvenster, gevelletters Dommelsch Bier / RESTAURANT / Café Hooghoudt | BAG-breedte; hoogtes en assen uit Commons 11624410 (niet rechtgezet; per hoogte geschaald met de gevelranden, ≈ 65–79 px/m) |

## Bronnen

Alleen als vorm- en kleurreferentie; lokaal in `.cache/panden/gm42-44/ref/` (niet in git, niet in het spel).

| Bron | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|
| [Commons 11624410 "GroteMarkt42.JPG"](https://commons.wikimedia.org/?curid=11624410), Rjacobs, CC BY-SA 3.0 NL (Wiki Loves Monuments 2010) | 2010-09-24 | frontaal vanaf de markt (~11 m), schuin omhoog, ~7° links van de gevelnormaal | alle maten, kleuren, details; standpunt 1 |
| BAG / `public/city.json` | — | — | gevellijn (7,25 m), monumentnummer |

**Gezien:** assen en afmetingen van de vensters, ritme van de verdiepingen, luifels, gevelletters, portaal met cartouche, klokgevelcontour tot het dakvenster.

**Geschat:** de top van de klokgevel (buiten beeld, ~16,3 m); de ruitverdeling van de vensters; de diepte van lijsten, luifels en portaal; de achterkant en alle lichtkleuren; de vorm van de voluten.

## Standpunten

```standpunten
1 foto:panden/gm42-44/ref/commons-11624410.jpg campos=66.25,1.6,127.77 look=69.7,6.25,137.89 fov=65
```

## Kosten en rondes

- 8.243 driehoeken (natuursteen 6.780 waarvan het merendeel letters, schrijnwerk 1.162, baksteen 229, glas 20, ijzer 40, neon 12), GLB 783 kB. Letters met 1 krommesegment. Geen extra draw calls (dezelfde 3 groepen).
- 4 rondes (kopieën in `.cache/panden/grote-markt-42/ronde1..4/`). Ronde 1: eerste script, ramen en gevelbreedtes te breed. Ronde 2: raamassen en -breedtes uit de foto (crop per hoogte), smallere klokgevelhals, lichte schaduwrand om de rode letters. Ronde 3: camerapitch van het standpunt, klokgevelhals 2,0 m, achterwand dakvenster. Ronde 4: letters met minder segmenten.
- Verify: `scripts/verify-pand-gm-oost2.mjs grote-markt-42 --url http://localhost:5263/`.

## Open verschillen

- De klokgevel loopt in de foto buiten beeld door; de top (16,6 m) en de bovenste curve zijn een schatting, de bovenkant is te rond.
- De luifels van de eerste verdieping zijn olijfgroen-oranje met tekst in de foto (hier gestreept geel/oranje); het Hooghoudt-logo op de groene luifels ontbreekt.
- Het cartouche (monogram NL) is een eenvoudige schijf met letters, geen sierwerk; de voluten zijn eenvoudiger dan in de foto.
- De foto heeft ~5° camerarol (links hoger); dat is niet nagebootst.
- Het dakvenster toont achter het glas de BAG-schil.
- GM41, GM43 en GM44 zijn niet gebakken: geen bruikbare actuele frontale foto's gevonden (Commons heeft alleen archieffoto's van 1910–1966; Mapillary kijkt vanaf de overkant niet naar deze gevels).

## Neutraal gemaakt

In het spel neutraal gemaakt (geen echte merknamen of logo's; de bronnen hierboven beschrijven wat er in het echt staat): Dommelsch Bier → Biercafé; Café Hooghoudt → Eetcafé. Blijft: RESTAURANT, monogram NL.
