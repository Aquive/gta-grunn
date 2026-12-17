# Straatreferentie: een straat herkenbaar maken (werkwijze)

Naar het voorbeeld van leuven.site (`STOREFRONTS.md`, `CENTRAL_STOREFRONTS.md`, ROAM "Photo studies"): per straat
de panden opsommen, per pand open beelden bekijken en vastleggen wat je ziet, en de gevelgenerator dat laten
overnemen. **Geen Google Street View** (voorwaarden). Bronnen: Mapillary (CC BY-SA 4.0), Wikimedia Commons (per
foto CC BY/BY-SA), RCE-monumentenregister, gemeentelijke monumenten, OSM (`name`, `shop`, `addr:*`), BAG/3D BAG,
AHN, luchtfoto's. **Beelden komen nooit in het spel en nooit in git**: alleen afgeleide feiten in de spec.

Pilot: Grote Markt (12 panden) en Herestraat (nu alle 92 panden: 14 met beeld/RCE, 78 geschat, zie onder). Per straat in plakken van ~15 min (zie onder).

## Onderdelen

| Wat | Waar |
|---|---|
| Straatlijst + koppeling pand ↔ beeld | `scripts/straatref.mjs` (CLI), pure logica `src/lib/streetRefIndex.js` (`buildStreetIndex`, `streetOfFacade`, `labelsInImage`, `matchPointsToBuildings`, `parseOsmNodes`) |
| Werkbestanden (gitignored) | `.cache/straatref/streets.json` (alle straten binnen de Diepenring), `.cache/straatref/<slug>/index.json` (panden in straatvolgorde met adres, OSM-namen, RCE-omschrijving, beelden), `skeleton.json` (concept-spec), `sheets/` (kijkvellen), `commons.json`; beelden in `.cache/mapillary/img/` en `.cache/straatref/commons/` |
| Spec (in git) | `public/straatref/<slug>.json` + lijst `public/straatref/index.json`; schema bovenin `src/lib/streetRef.js` |
| Bronnenindex (in git) | `docs/straatref/<slug>.md`: per pand adres, beelden (link, datum, kijkrichting), wat eraan ontleend is, wat geschat is, spawn-URL |
| Toepassen in het spel | `src/straatref.js` (laden, `?straatref=0` = uit) → `lib/streetRef.js` `applyStreetRefs`: `b.sr` (spec), `b.fc` (stijl, pui, geveltop, lagen) en `b.ps` (kleur, materiaal, kozijn, winkelpui met zekerheid 1) |

Wat de generator overneemt (allemaal +0 draw calls, in bestaande merges):

- **kleur/materiaal/accent/kozijn** → `b.ps` → `facadePalette.photoFacadeChoice`, `frameHex`, `accentHex` (lijstkleur);
- **stijl S01–S08** (raamtype, kroonlijst) en **pui** (woon/etalage/modern/horeca/kantoor/pakhuis → G01–G06) → `b.fc` → `facadegen.js`;
- **lagen** en **assen** → vaste aantallen op de straatgevel (`layoutPlane` `bays`/`floors`);
- **top** (trap/klok/hals/punt/lijst/orn/plat) → `facades.js gableKind` (spec gaat voor monument en classificatie);
- **luifel** (zonnescherm/vaste luifel, kleur, strepen) → `awningQuads` in de luifelmerge van `buildingDetails.js`;
  een spec-pand krijgt geen willekeurige OSM-luifel meer, `luifel: null` = gezien: geen;
- **reclame** (tekst, kleuren, vorm plat/letters/uithang) → koppelt aan de OSM-poi met dezelfde naam of maakt er
  één (`signPoisWithSpecs`), bordstijl via `signStyleWithSpec` in `signs.js`;
- **plein** (alleen Grote Markt): `gen` haalt een pleinwandpand naar de generator, of kies een wandstijl;
  historische panden (< 1940) liepen al via de generator en krijgen met een spec ook hun geveltop.
- **erker / balkon / portiek / puivorm** → bouwkit `specDetailQuads` (`lib/streetRef.js`), getekend in `buildingDetails.js`
  in dezelfde vertexkleur-merge als de luifels (+0 draw calls; gemeten Grote Markt 167 vs 169 en Herestraat 181 vs 181
  met/zonder `?straatref=0`). Velden: `erker {laag, hoogte, pos, breedte, diepte, kleur}`, `balkon {laag, pos, breedte,
  diepte, kleur(plaat), hek}` (beide ook als lijst ≤ 3), `portiek {pos, breedte, diepte, kleur}`, `puivorm`
  = `portiek` (pilasters + latei + donkere deurnis + opstap) | `zijdeur` (smalle deur aan een gevelkant met luifeltje)
  | `groot` (horeca: plint + groot glas met stijlen over de pui). `laag` 1 = eerste verdieping; `pos` = links/midden/rechts
  **gezien vanaf de straat** of een fractie 0..1; hoogtes volgen uit BAG-goot en `lagen` (`detailFloors`), grond uit
  `surfaceY`. De kit is nog schematisch (dozen + quads, geen eigen textuur); erker/portiek-vlakken staan 1–3 cm voor
  de shader-gevel (geen z-fight gezien, wel letten op bij `?dynres`).
- Niet overgenomen (alleen informatief): `raam` (volgt uit de stijl), `details`, `maten` (BAG-maten staan al in de geometrie).

## Een straat doen (plakken van ~15 min)

**Plak 1: index en beelden (≈ 10 min, script).**
```
node scripts/straatref.mjs --list                                   # straten + dekking (panden / met beeld)
node scripts/straatref.mjs --streets "Folkingestraat" --download --commons --sheets --per 2
```
`--download` haalt ontbrekende Mapillary-thumbs (token uit `.env.local`, ≤ 5 req/s), `--commons` geozoekt Commons
langs de straat (rustig: 1 req/s, bij 429 wacht hij), `--sheets` maakt kijkvellen met op elk beeld de
pandnummers (`#order`) geprojecteerd. Geen Mapillary voor de straat (bv. de voetgangers-Herestraat)? Dan Commons
en de RCE-omschrijvingen (in `index.json`, veld `rce`) als bron, en kleuren in `est`.

**Plak 2–n: specs schrijven (≈ 10–15 panden per plak).**
1. Kopieer per pand de concept-spec uit `.cache/straatref/<slug>/skeleton.json` (adres, BAG-maten, OSM-naam,
   bronnen) naar `public/straatref/<slug>.json`; zet de slug in `public/straatref/index.json`.
2. Bekijk de kijkvellen (`Read .cache/straatref/<slug>/sheets/sheet-NN.jpg`, 6 beelden per vel) en de
   Commons-foto's (`.cache/straatref/commons/<pageid>.jpg`; maak zo nodig zelf een vel met `montage`).
3. Leg per pand vast: materiaal + muurkleur (hex, zoals overdag bedoeld, niet de schaduwkleur), kozijnkleur,
   stijl S01–S08 (raamtype), lagen (incl. begane grond) en raamassen, pui, geveltop, luifel (of `null`),
   gevelreclame (tekst alleen als leesbaar of uit OSM; bij een ouder beeld dan OSM: OSM-naam laten staan),
   details in een paar woorden. Maten in meters met bron (`BAG`, `AHN`, of `beeld`: deurhoogte ≈ 2,2 m als
   maatstok).
4. **Gezien of geschat**: alles wat je niet op een beeld zag maar uit tekst/gewoonte afleidde, gaat in `est`.
5. `bronnen`: alle gebruikte beelden (`mapillary:<id>`, `commons:<pageid>`), `rce:<nr>`, `osm`, `bag`.
6. `node scripts/straatref.mjs --streets "<straat>" --doc` → `docs/straatref/<slug>.md` (bronnenindex met spawn-URL's).
7. `npx vitest run tests/streetRef.test.js` (valideert alle bestanden en weert beeldverwijzingen).

**Plak laatste: controleren (≈ 10 min, één browser).** Per pand met de spawn-URL uit de bronnenindex:
- [ ] op loophoogte vanuit beide looprichtingen van de straat (`?x=&z=&h=`, en `h` + π) en één keer van bovenaf (freecam);
- [ ] kleur, lagen en assen kloppen met het beeld; topgevel staat op de goede zijde;
- [ ] de pui sluit aan op de grond (`surfaceY`), deuren op straatniveau, niets steekt door de stoep of het buurpand;
- [ ] luifel en bord hangen boven de pui (luifel 2,25–2,6 m, bord ≥ 3,5 m) en niet voor een buurpand;
- [ ] `?straatref=0` voor de vergelijking met de generieke gevel; `?stats=1`: draw calls gelijk (spec = +0);
- [ ] console zonder `straatref`-waarschuwingen (ongeldige specs worden overgeslagen en gemeld).

## Panden zonder beeld: geschatte specs (voetgangers-Herestraat)

Voor straten zonder Mapillary (en met maar enkele Commons-foto's) is de spec een **schatting uit data**: BAG-bouwjaar,
gevelclassificatie `b.fc` (stijl, top), gemeentelijk monument (`b.monument.stijl` → S04 eclecticisme, S05 art nouveau,
S06 art deco/Delftse School), RCE-tekst en OSM-winkelsoort (horeca/modern/etalage). Kleur en kozijn komen uit een
palet per periode (< 1700 donkerbruine baksteen, 1700–1910 rood of gepleisterd roomwit, 1910–1940 donkere baksteen,
na 1945 grijs/beige/donker) met een vaste variatie per pand-id. Alles zo bepaald staat in `est`, en `lagen`/`assen`
blijven weg (de generator kiest die uit de BAG-hoogte). Overschrijf per pand zodra er een beeld is (Commons-zoeken
gaf tijdens dit werk steeds `cirrussearch-too-busy`; geosearch werkt wel en staat in `commons.json`). Een
generatorscript staat niet in git: de specs zelf zijn de bron.

## Valkuilen

- **Blinde gevel met geveltop (Hoppe, GM38):** `wallPlanes` knipte de gevel op `Δd` van `p·n`; 0,5° normaalruis in de
  driehoeken langs de topgevel geeft op 100–400 m van de oorsprong al > 0,35 m verschil, dus drie stukken van 1,2–2,3 m
  (< 1,6 m = geen raamassen). Opgelost door op de hoekpuntafstand tot het vlak te vergelijken. Zie je een gevel met
  een top die grotendeels blind is: controleer eerst `wallPlanes` voor dat pand.

- De pandnummers (`order`) gelden per index-run; de spec gebruikt altijd het **BAG-id**.
- `labelsInImage` projecteert het gevelmidden op 3 m met de Mapillary-camerapose: bij schuine beelden liggen
  labels dicht op elkaar; bij twijfel het adres (OSM-naam op de pui) laten beslissen.
- Commons-geotags zijn soms het onderwerp en soms de camera: `near` in `index.json` is alleen een hint.
- Commons-zoekacties kunnen tijdelijk 429/`too-busy` geven: het script bewaart `commons.json`; zonder `--commons`
  gebruikt het die opnieuw.
- `top` werkt alleen als de 3D BAG-gevel ruimte heeft (`facades.js`: top − goot ≤ max(2, 1,1 × breedte), gevel ≤ 14 m
  behalve `lijst`); een spec-trapgevel op een plat BAG-dak komt er dus (nog) niet.
- De Herestraat-puien van `streetstyles.js` (zwarte glasplaat + luifel) vervallen voor spec-panden.
