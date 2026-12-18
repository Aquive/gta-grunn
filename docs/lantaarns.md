# Straatlantaarns en verkeerslichten

Wat het spel tekent, waar de keuze vandaan komt, en wat **gezien** en wat **geschat** is. Code: `src/lib/lampTypes.js`
(type per plek), `src/lib/lampStyles.js` + `src/lib/furnitureModels.js` (modellen), `src/props.js` (lantaarns),
`src/lib/signalModels.js` + `src/furniture.js` (verkeerslichten).

## Lantaarns

### Typen

| Type | Waar | Model | Licht | Aantal (city.json, dec 2026) |
|---|---|---|---|---|
| `classic` | binnen de Diepenring en aan de overkant van het water (marge 60 m), behalve primary/trunk | zwarte mast Ø 10 cm met dikkere onderhul, glazen cilinder met staafjes, grote platte schijfkap Ø 1 m (~4,5 m) | warm, 2500 K | 818 |
| `modern` | buiten de Diepenring aan gewone straten (residential, tertiary, service, …) | slanke conische mast 6 m, gebogen arm 1,2 m, plat LED-armatuur over de weg | 3000 K | 920 |
| `highway` | hoofdwegen (primary/secondary/trunk + opritten; binnen de ring alleen primary/trunk) | hoge mast 9 m, uitlegger 2,2 m, groot LED-armatuur | neutraalwit, 4000 K | 115 |
| wand (`walllamp`) | gemeentebron *wandverlichting*, aan de gevel | plaat, arm, lantaarntje | warm, 2700 K | 303 |
| overspanning (`spanlamp`) | gemeentebron *overspanningsverlichting*, aan kabels tussen de gevels (winkelstraten) | hangarmatuur aan een doorhangende kabel | warm, 2700 K | 334 |

De **plek** komt uit de gemeentebron (Lichtmast, CC BY 4.0; ongewijzigd). Het **type** werd eerst bij het bouwen gekozen
(straal 650 m rond de Grote Markt = klassiek); nu kiest `props.js` het bij het laden uit de dichtstbijzijnde rijweg
(OSM `highway`, `gemeenteObjecten.roadIndex`) en de Diepenring-polygoon (`lib/diepenring.js`, `inRingArea`). Volgorde en
aantal blijven gelijk, dus de instance-indexen (omrijden, lantaarnposters) veranderen niet. `?lampentype=0` = de oude
keuze uit city.json (A/B).

Lichtkleur: de gloeiende vertexkleur heeft r = 1 (markering "gloeit") en g/b uit de kleurtemperatuur van het type
(`kelvinRgb`, 35 % naar wit geschoven). Het lantaarnmateriaal vermenigvuldigt de emissie met die kleur; overdag houdt
het glas een bleke, neutrale kleur. Zelfde materiaal, dus +0 draw calls.

### Gezien en geschat

- **Gezien (bron):** posities van alle masten, wand- en overspanningsverlichting (gemeente Groningen, WFS, CC BY 4.0);
  verder alleen uit zoekresultaten (documenten zelf niet geopend, dus te controleren): een gemeentelijke bekendmaking
  uit 2022 over overspanningsdraden voor openbare verlichting o.a. boven de Grote Markt en de Oude Ebbingestraat
  (gemeenteblad, zoek.officielebekendmakingen.nl), een raadsstuk met een grens van 3000 K voor nieuwe verlichting, en
  het verlichtingsplan binnenstad (kredietaanvraag 2025) op basis van de leidraad *Nieuwe Stadsruimtes* (2018).
- **Gezien (eerdere ronde):** het klassieke model is nagemaakt naar de lantaarns op de Vismarkt (zie het commentaar in
  `classicLampGeometry`).
- **Geschat:** dat de hele binnenstad binnen de Diepenring dat model heeft (de gemeentebron kent geen masttype);
  de grens is de benaderde polygoon + 60 m; de masthoogtes en armlengtes buiten de binnenstad; de kleurtemperaturen
  (2500 / 3000 / 4000 K) zijn gekozen binnen het gemeentelijke kader en de gangbare praktijk (hoofdwegen neutraler wit).
- **Niet bekeken in deze ronde:** Commons-/Mapillary-foto's per straat (de PDF's van de gemeente waren voor de
  automatische ophaler geblokkeerd of te groot). Wie een foto heeft van de Herestraat, Grote Markt of een buitensingel:
  model en type zijn per type aan te passen in `furnitureModels.js` / `lampTypes.js`.
- **Ontbreekt:** lichtpoelen op de grond (er is nog geen systeem voor; zie de backlog).

## Verkeerslichten

Nederlandse uitvoering (`lib/signalModels.js`), per paal:

- **Hoofdkasten** rug aan rug (beide rijrichtingen): zwarte kasten met kappen boven elke lamp, op een zwarte
  achterplaat met **witte rand**; rood boven, geel, groen.
- **Fietslicht** met fietssymbool in de fasekleur; rond het rode fietslicht een **wachttijdvoorspeller** (ring van 12
  stippen die met de resterende roodtijd leeglopen).
- **Voetgangerslicht** naar de rijbaan: rood staand en groen lopend poppetje (groen zolang de auto's op deze weg rood
  hebben).
- **Drukknopkastje** naar de stoep met het **WACHT**-lampje (brandt zolang voetgangers rood hebben).
- **Mast met bovenarm** (6,3 m, arm 4,6 m over de rijbaan, tweede hoofdkast eronder, onderkant ~4,6 m) bij rijbanen
  ≥ 9 m breed, hooguit één per 18 m (`signalVariants`); verder een paal van 3,55 m.

Fasen: de bestaande cyclus (`lib/trafficSignals.js`, 24 s); `signalRedLeft` geeft de resterende roodtijd. De lampen
staan in één mesh per variant met een eigen shader (`signalLampMaterial`): de instancekleur codeert de fase
(r = rood + roodtijd, g = geel, b = groen) en een vertexattribuut `aSlot` zegt welke lamp bij welke fase brandt.
Onverlicht en niet tone-mapped, dus ook 's nachts fel (er is geen bloom-pass in het spel). Draw calls: 4 (paal-mesh +
lampen-mesh voor `post` en voor `arm`), evenveel als eerst (paal + rood + geel + groen).

- **Geschat:** het hele ontwerp volgt de algemene Nederlandse uitvoering (CROW-richtlijnen; zwarte kasten, witte of
  geel-zwarte rand), niet per kruispunt bekeken. Geel-zwarte randen, aftellers voor voetgangers, losse voetgangerspalen
  aan de overkant en de echte aantallen per kruispunt zijn niet nagemaakt. Wachttijdvoorspellers staan in Groningen
  bij veel fietsoversteken; hier staan ze op elke paal.

## Testen

- Kruispunt Emmaplein (armmasten, fiets- en voetgangerslichten): `?x=-328&z=757&h=3.14` (overdag) en `&time=night`.
- Binnenstad 's nachts (klassiek + overspanning, warm): `?x=130&z=430&h=2.74&time=night` (Herestraat).
- Vismarkt overdag: `?x=-90&z=255&h=1.17`.
- Hoofdweg 's nachts (neutraalwit): `?x=-80&z=850&h=1.57&time=night` (Stationsweg).
- A/B: `&lampentype=0` (oude typekeuze).
