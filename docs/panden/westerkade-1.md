# Westerkade, plak 1 (Westerkade 1/1-1 Lamberink, 1a-c)

Script `scripts/bake/westerkade-1.mjs` → `public/models/westerkade-1.glb`: twee knopen (`wk1-voor` 17 m, `wk1a-voor` 7,9 m), samen één
doorlopende gevel van ~25 m. Geen nieuwe materialen, dus +0 draw calls. 5,4k driehoeken, 75 kB.

```standpunten
1 mapillary:1764915430688222 h=1.4 dx=-4 dz=-7 yaw=4
3 mapillary:948692456667931 h=1.4 dx=-5 dz=-6 yaw=4
```

De SfM-pose van deze reeks wijkt ~7 m af: de correcties (dx/dz/yaw) zijn gefit op de hoek Astraat (BAG-hoek → pixel). Spawn: `?x=-585&z=352&h=1.7`
(of kijk vanaf het plein: `?campos=-607,1.4,354&look=-597,2.1,352&fov=54`).

## Bronnen (alleen vorm- en kleurreferentie; lokaal in `.cache/mapillary/img/`, niet in git of in het spel)

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| Mapillary 1764915430688222, 948692456667931, 1438773817018723, 353182624297944 | CC BY-SA 4.0 | 2024-02-06 | O, vanaf het plein | gevel Westerkade 1 en 1a-c: indeling, kleuren, opschrift, straatdek |
| Mapillary 642941573766914, 923951768443043 | CC BY-SA 4.0 | 2020-05-29 | langs de Westerhaven | Westerhaven 66-71 (niet gebakken) |
| 3D BAG (`.cache/bag`) | CC BY 4.0 | — | — | hoogtes (14,3 / 14,45 m) |

## BAG ↔ gevel

| Knoop | BAG | Gevel | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `wk1-voor` | 0014100010911255 (Westerkade 1, 1-1; Astraat 22) | Eén vlak met 1a-c: crème stucwerk met taupe lisenen en omlijstingen, drie lagen + mansardedak met vier dakkapellen; ATM-vlak (dichtgezet) en deur links, Lamberink-hoekpui met bord 'Lamberink Makelaars & Adviseurs' (blauw, logo = blauwe schijf met witte vleugel, nagebouwd) | 17 m | Gezien: indeling, kleuren, bord; geschat: dakkapelmaat, ruitverdeling |
| `wk1a-voor` | 0014100010939337 (1a-c) | Rechts: etalage, ingang ('Pand van de Toekomst'), erker/torentje (hier als gesloten blok met donkere vensters) | 7,9 m | Gezien; geschat: erker (open balkons niet nagebouwd) |

BAG-controle: de BAG-grens tussen 1 en 1a-c ligt op de vlakke gevellijn (geen knik); op de foto is de scheiding de lisene bij s ≈ 17 m. Westerkade 2 (0014100010927967) is een lager
pand rechts van het torentje en niet in dit plak.

## Niet gebakken

- Westerkade 6 en 7, 8/8a, 9/9a-e: geen Mapillary- of Commons-beeld (de straat tussen z 380 en 520 is niet bereden in de cache); alleen de BAG-schil.
- Westerhaven 66-71 (McDonald's/Kruidvat/Ziengs, 2001, gebogen baksteenmuur met zandsteenlisenen): één schuine foto (41°, 2020), vijf gevelstukken; alleen de BAG-schil.

## Straatdek

`src/lib/streetProfiles.js`: `Westerkade` (rijbaanstuk + stoep) en `Hoendiepskade` (het plein voor nr. 1 hoort in de BGT bij de Hoendiepskade, trottoir/verhard) →
`keperWesterkade` (roodbruine klinkers in keperverband, één niveau, `vlak`). Gezien: Mapillary 2024-02-06 (visgraat/keper roodbruin met grijze granietbanden, rood fietspad op
de Westerhaven, dat de BGT al heeft). Geschat: exacte steenkleur. Let op: het `Hoendiepskade`-profiel geldt voor de hele straat (tot x ≈ −980), daar niet met foto's gecontroleerd.
Test: `tests/groundSurface.test.js` ('Westerkade').

## Rondes

Zes bakrondes (ronde 1–6 in `.cache/panden/westerkade-1/`), per ronde vergelijking bekeken (`.cache/panden/westerkade-1/ronde1…5`):
1. Eerste bak; positie en breedte kwamen goed uit (pose gecorrigeerd op de BAG-hoek), kleuren te geel, mansarde onzichtbaar, dakkapellen te klein.
2. Crème minder geel, vensters lichter glas, ATM-vlak kleiner, torentje smaller.
3. Dakkapellen hoger (mansarde in werkelijkheid ~14,6 m), opschrift breder; het dak bleef onzichtbaar: `fitShells` liet de BAG-muur boven het model uitsteken omdat de steile mansarde < 2 m diep was.
4. Mansarde als doorlopend vlak ≥ 2 m diep (zie `docs/panden.md`, *Schil onder het model*), dubbelzijdig; straatdek-profiel.
5. Plein roodbruin (profiel `Hoendiepskade`), mansarde nog bleek: de schil stak erdoor.
6. Per deel `schil: { hoogte: 12.2, helling: 0.85 }`: de schil blijft onder de mansarde, het dak is donker. Eindstand: positie, breedte, vensterassen, kleur, opschrift en dakkapellen kloppen met de foto; resterend: torentje (open balkons), pui-details, dakkapel-profiel, mansarde zonder ruitpatroon.
