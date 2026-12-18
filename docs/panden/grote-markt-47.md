# Grote Markt 47 (de rode halsgevel uit 1669)

Gebakken model volgens `docs/panden.md`. Script: `scripts/bake/grote-markt-47.mjs` → `public/models/grote-markt-47.glb`. Tussen GM46a (links, wit gepleisterd) en GM48 (rechts, donkere baksteen met mansarde).

| Knoop | BAG | Gevel | Bron maten |
|---|---|---|---|
| `gm47-voor` | 0014100010906543 | 3,89 m, rood geschilderde baksteen, 2 verdiepingen + dakraam, halsgevel met voluten, festoen, oeil-de-boeuf en driehoekig fronton met 1669, witte houten pui met twee kolommen | BAG-breedte; hoogtes uit Commons 63502891 (86 px/m op de gevelbreedte, stoep = 0) |

## Bronnen

Alleen als vorm- en kleurreferentie; lokaal in `.cache/panden/gm47/ref/` (niet in git, niet in het spel).

| Bron | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|
| [Commons 63502891 "Groningen - Grote Markt 48-54.jpg"](https://commons.wikimedia.org/?curid=63502891), Rudolphous, CC BY-SA 4.0 | 2016-02-13 | vanaf de markt, ~27 m af, licht omhoog | alle maten, kleuren en details; standpunt 1 |
| RCE-monumentregister 18475 | — | — | jaartal 1669, halsgevel |
| BAG / `public/city.json` | — | — | gevellijn (3,89 m) |

## Standpunten

```standpunten
1 foto:panden/gm47/ref/commons-63502891.jpg campos=27.9,1.6,130 look=40.1,4.3,154 fov=64
2 foto:panden/gm47/ref/commons-11624394.jpg campos=38.7,1.6,144.45 look=42.7,4.75,152.64 fov=65
```

**Gezien:** assen, afmetingen en kleuren van de gevel (Commons 63502891 en 11624394, frontaal), volutes, festoen, oeil-de-boeuf, fronton met jaartal, zonneschermen, pui met kolommen en drie treden.

**Geschat:** de diepte van lijsten, luifels en pui; de vorm van het bladwerk in de klauwstukken en het festoen; de ruitverdeling (twee schuiframen met middenregel); de achterkant en het dak (blijft de BAG-schil); het interieur achter het glas (donkere achterwand).

Twee panden komen uit hetzelfde kader: `docs/panden/grote-markt-48-50.md` (rechterbuur GM48, donkere baksteen met mansarde). De straatref koppelde de 1669-halsgevel eerst ten onrechte aan GM48; dat is hersteld in `public/straatref/grote-markt.json` en `docs/straatref/grote-markt.md`.

Foto 11613076 ("Grote Markt 47.JPG", CWKramer, 2010, CC BY-SA 3.0 NL) is alleen gebruikt voor details (pui, cartouche), niet als standpunt.

## Kosten en rondes

- 3.089 driehoeken (natuursteen 2.231, schrijnwerk 742, ijzer 80, glas 12, neon 24), GLB 226 kB. Geen extra draw calls (dezelfde 3 groepen).
- 5 rondes (kopieën in `.cache/panden/grote-markt-47/ronde1..5/`). Ronde 1: geometrie klopte, maar zonneschermen hingen verkeerd om en de pui had geen achterwand (BAG-schil scheen door het glas). Ronde 2-3: foto 2 (frontaal) gaf kleur (crème kozijnen en pui), vensterhoogtes en een hogere hals; luifels met schort en drie treden. Ronde 4-5: camerapitch van standpunt 2 bijgesteld, fronton hoger, lichtere pui-achterwand.
- Verify: `scripts/verify-pand-gm-oost2.mjs grote-markt-47 --url http://localhost:5263/` (portretfoto's: viewport = beeldverhouding).

## Open verschillen (vooral buiten het pand)

- De BAG-schil van GM46a (links) is een lichtgrijs blok dat boven de gevel uitsteekt; die hoort bij GM46a (gm-oost1).
- Glas en pui lezen in de schaduw donkerder dan in de foto (zonnige opname).
- Mensen, fietsen, terras en de gele luifel van GM46a ontbreken.
