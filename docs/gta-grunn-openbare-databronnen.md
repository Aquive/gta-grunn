# GTA Grunn — Openbare databronnen voor een realistische spelwereld

**Project:** GTA Grunn · **Engine:** Three.js · **Gebied:** Groningse binnenstad binnen de diepenring  
**Doel:** Een herkenbare, grotendeels automatisch opgebouwde 3D-stad met correcte geometrie, aankleding, textures en locaties voor gameplay.

> **Let op:** Openbaar toegankelijk betekent niet automatisch vrij herbruikbaar. Controleer per dataset de actuele licentie, attributie, API-voorwaarden en rechten op afgeleide textures voordat je assets distribueert.

## 1. Databronnen in één overzicht

| Prioriteit | Bron | Gebruik in GTA Grunn | Website / documentatie |
|---|---|---|---|
| P0 | **3DBAG** | 3D-gebouwen, daken, hoogtes, LOD | https://3dbag.nl/ · https://api.3dbag.nl/ |
| P0 | **BGT (PDOK)** | Werkelijke contouren van wegen, pleinen, stoepen, water en groen | https://www.pdok.nl/ |
| P0 | **OpenStreetMap (OSM)** | Straatnetwerk, fiets- en looproutes, winkels, horeca, POI's | https://www.openstreetmap.org/ |
| P0 | **Mapillary** | Straatfoto's als referentie voor gevels, materialen en objecten | https://www.mapillary.com/ · https://graph.mapillary.com/ |
| P1 | **AHN** | Maaiveldhoogtes, kades, bruggen, terrein, LiDAR | https://www.ahn.nl/ |
| P1 | **PDOK Luchtfoto** | Referentie voor daken, verharding en groen | https://www.pdok.nl/ |
| P1 | **BAG** | Pand-ID, bouwjaar, adressen, gebruiksdoel | https://www.pdok.nl/ |
| P1 | **Gemeente Groningen open data** | Mogelijk bomen, openbare kunst, straatmeubilair, lokale objecten | https://data.groningen.nl/ · https://gemeente.groningen.nl/open-data |
| P1 | **PDOK 3D Basisvoorziening** | 3D-terrein, wegen en andere objecten als aanvulling op 3DBAG | https://api.pdok.nl/kadaster/3d-basisvoorziening/ogc/v1 |
| P1 | **Overpass API** | Gericht OSM-objecten ophalen per gebied of categorie | https://wiki.openstreetmap.org/wiki/Overpass_API |
| P2 | **Wikimedia Commons** | Referentiefoto's van monumenten en bijzondere panden | https://commons.wikimedia.org/ |
| P2 | **Wikidata** | Namen, relaties, beschrijvingen van bezienswaardigheden | https://www.wikidata.org/ |
| P2 | **Rijksmonumentenregister** | Monumentidentificatie en historische gebouwinformatie | https://www.cultureelerfgoed.nl/ |
| P2 | **NDW** | Verkeersinformatie en mogelijke input voor verkeerssimulatie | https://www.ndw.nu/ |
| P2 | **OpenOV / OVapi** | Haltes, lijnen en mogelijk dienstregelinggegevens | https://ovapi.nl/ |
| P3 | **OpenAerialMap** | Eventuele aanvullende luchtbeelden; dekking controleren | https://openaerialmap.org/ |
| P3 | **OpenChargeMap** | Laadpaallocaties voor straatdetails | https://openchargemap.org/ |
| P3 | **OSM-historie** | Veranderingen in de stad, historische scenario's | https://www.openstreetmap.org/ |

**Geen dubbele imports:** BGT en 3D Basisvoorziening overlappen deels; BAG en 3DBAG ook. Kies per objecttype één primaire geometriebron en gebruik andere bronnen voor verrijking/controle.

## 2. Aanbevolen bron per onderdeel

| Wereldonderdeel | Primaire bron | Verrijking / fallback |
|---|---|---|
| Gebouwvorm, dak, hoogte | 3DBAG | BAG, 3D Basisvoorziening |
| Gebouwidentiteit en bouwjaar | BAG | OSM, Wikidata |
| Weg-, plein- en stoepoppervlak | BGT | OSM voor routelogica |
| Fiets-/loop-/autoroutes | OSM | BGT voor fysieke breedte/oppervlak |
| Maaiveld en kades | AHN | 3D Basisvoorziening |
| Water en oevers | BGT | AHN, luchtfoto |
| Geveluiterlijk | Mapillary | Wikimedia Commons, procedurele gevels |
| Dak- en straatmaterialen | PDOK Luchtfoto | Mapillary, materiaalbibliotheek |
| Bomen en straatmeubilair | Gemeente Groningen (indien beschikbaar) | OSM, beeldherkenning, procedurele plaatsing |
| Winkels, cafés en missielocaties | OSM/Overpass | BAG-adressen, eigen redactie |
| Monumenten | Erfgoedregister, Wikidata | Commons, handmatige modellen |
| Buslijnen en haltes | OSM + OV-data | Handmatig gecontroleerde routes |

## 3. Belangrijkste bronnen: praktische inzet

### 3.1 3DBAG — gebouwen

- Importeer gebouwen in een vaste lokale coördinatenruimte.
- Gebruik een herkenbaar gebouw-ID zodat latere updates dezelfde gebouwen terugvinden.
- Gebruik gedetailleerdere daken dichtbij de speler en eenvoudige LOD verder weg.
- Markeer landmarks (Martinitoren, Forum, Stadhuis, Korenbeurs enz.) voor handmatige correctie.
- **Niet aanwezig:** fotografische geveltextures.

### 3.2 BGT — grondgeometrie

- Haal objectgeometrieën op voor wegen, paden, pleinen, groen en water.
- Trianguleer polygonen naar meshes.
- Ken materialen toe op basis van objectklasse; verbeter met beeldreferenties.
- Gebruik OSM voor het **netwerk** waarover NPC's navigeren; BGT voor het **zichtbare oppervlak**.
- Controleer expliciet de classificatie van voetpaden en fietspaden: niet elk pad is op dezelfde manier gecodeerd.

### 3.3 AHN — hoogtes

- Sample het digitale terreinmodel voor maaiveldhoogtes.
- Zorg dat gebouwvoeten, straatoppervlakken en bruggen hetzelfde hoogtereferentiesysteem gebruiken.
- LiDAR-puntenwolken zijn optioneel voor bomen/objectherkenning, niet noodzakelijk voor de eerste speelbare versie.

### 3.4 Mapillary — gevels en straatbeeld

- Inventariseer foto's met GPS, camerahoek en opnamejaar.
- Selecteer per gevel foto's op **afstand én kijkrichting**, niet alleen op afstand.
- Corrigeer perspectief; reconstrueer afgedekte delen waar nodig.
- Sla image-ID en bronmetadata op; CDN-thumbnail-URL's kunnen verlopen.
- Gebruik een backend/offline-importer; zet geen API-token in browsercode of Git.
- Controleer de rechten op het opslaan en verspreiden van bronbeelden en afgeleide textures.

**Eerder bevestigde testbbox (Grote Markt):** `6.565,53.218,6.569,53.220` (minLon,minLat,maxLon,maxLat).

Voorbeeld:

```bash
curl -sS -G 'https://graph.mapillary.com/images' \
  -H "Authorization: OAuth ${MAPILLARY_ACCESS_TOKEN}" \
  --data-urlencode 'bbox=6.565,53.218,6.569,53.220' \
  --data-urlencode 'fields=id,geometry,compass_angle,thumb_1024_url' \
  --data-urlencode 'limit=5' | jq .
```

Gebruik `.env` en `.gitignore`. Neem tokens en client secrets niet op in dit document.

### 3.5 OSM / Overpass — gameplay en aankleding

Haal onder meer op:

- `amenity=cafe|restaurant|bar` voor horeca en missies;
- `amenity=bicycle_parking` voor fietsparkeerplaatsen;
- `highway=traffic_signals` voor verkeerslichten;
- `highway=street_lamp` voor lantaarnpalen;
- `natural=tree` voor bomen;
- `tourism=artwork` en `historic=monument` voor landmarks.

Voorbeeldquery (rechthoek rond centrum; **niet** exact de diepenring):

```overpass
[out:json][timeout:25];
(
  node["amenity"="cafe"](53.215,6.555,53.225,6.580);
  way["amenity"="cafe"](53.215,6.555,53.225,6.580);
);
out center;
```

Gebruik een polygon van de diepenring om resultaten na import ruimtelijk te filteren. Respecteer API-limieten; cache resultaten en vermijd requests tijdens gameplay.

### 3.6 Gemeente Groningen — lokale objecten

Onderzoek eerst of er daadwerkelijk downloadbare datasets zijn voor:

- Bomen (positie, soort, eventueel stamdiameter/kroonhoogte);
- Straatlantaarns;
- Afvalbakken, banken, fietsenrekken;
- Bruggen, openbare kunst, monumenten;
- Groenbeheer, pleinen en speelvoorzieningen.

**Status:** beschikbaarheid, actualiteit en licenties per categorie nog te verifiëren. Neem deze objecten niet aan als gegarandeerd aanwezige API-collecties.

### 3.7 PDOK Luchtfoto — materialen

Gebruik luchtfoto's bij voorkeur als **referentie** voor materiaalclassificatie en dakindeling. Rechtstreeks als game-texture gebruiken kan schaduwen, geparkeerde auto's en andere tijdelijke details vastbakken in de wereld. Controleer gebruiksrechten per product.

## 4. Voorgestelde offline pipeline

```text
3DBAG ────────────────> gebouwmeshes ──────┐
BGT ──────────────────> grondpolygonen ────┤
AHN ──────────────────> hoogtes ───────────┤
BAG ──────────────────> gebouwmetadata ────┤
OSM / Overpass ───────> routes + POI's ────┼──> normalisatie / matching
Gemeente Groningen ───> straatobjecten ────┤             │
Mapillary ────────────> gevelreferenties ──┤             ▼
PDOK Luchtfoto ───────> materiaalreferentie┘      chunks + LOD + assets
                                                        │
                                                        ▼
                                               GLB / KTX2 / JSON
                                                        │
                                                        ▼
                                                     Three.js
```

### Normalisatie

1. Definieer de diepenring als polygon voor het daadwerkelijke speelgebied.
2. Converteer geografische data naar één metrisch coördinatenstelsel (bijv. RD New / EPSG:28992) tijdens preprocessing.
3. Zet pas bij export om naar lokale Three.js-wereldcoördinaten, met één vaste oorsprong.
4. Normaliseer hoogtes naar een consistente verticale referentie.
5. Houd per object `source`, `source_id`, `license`, `updated_at` en `confidence` bij.
6. Match gebouwen op BAG-pand-ID waar mogelijk; gebruik ruimtelijke matching als fallback.
7. Deel de wereld op in ruimtelijke chunks; exporteer statische meshes en aparte dynamische objectlocaties.
8. Laad in de browser alleen assets, niet de ruwe externe API's.

## 5. Datastructuur (voorstel)

```json
{
  "id": "object-001",
  "type": "street_lamp",
  "source": "osm",
  "source_id": "node/123456",
  "position": { "x": 125.4, "y": 0.0, "z": -83.2 },
  "rotation_y": 1.57,
  "asset": "street-lamp-a.glb",
  "properties": {},
  "license": "verify-at-import",
  "confidence": 0.8,
  "updated_at": "2026-10-10"
}
```

De waarden zijn **fictief** en illustreren alleen het schema.

## 6. Asset- en prestatiebeleid voor Three.js

- **Gebouwen:** glTF/GLB met LOD en herbruikbare materialen.
- **Textures:** WebP of KTX2 waar passend; atlases voor veel kleine gevels.
- **Straatobjecten:** `InstancedMesh` voor herhaalde lantaarnpalen, banken en prullenbakken.
- **Chunks:** laad alleen omgeving en zichtbare nabije chunks.
- **Gameplay:** houd een apart routenetwerk voor fietsers, auto's en voetgangers.
- **Physics:** alleen actieve objecten dichtbij de speler.
- **Landmarks:** handmatig verbeteren waar herkenbaarheid zwaarder weegt dan automatische import.
- **Kwaliteitscontrole:** visuele vergelijking met luchtfoto's/straatfoto's; detecteer ontbrekende of verkeerd uitgelijnde data.

## 7. Roadmap

### Fase A — Wereldbasis (P0)

- [ ] Definitieve polygon van de diepenring vastleggen.
- [ ] Bestaande 3DBAG-import controleren op coördinaten en hoogtes.
- [ ] BGT-importer voor straten, stoepen, pleinen, groen en water bouwen.
- [ ] OSM-routenetwerk en POI's importeren.
- [ ] Eén proefgebied rond Grote Markt / Vismarkt end-to-end renderen.

**Acceptatie:** herkenbare straatcontouren, gebouwen op juiste plek, beloopbare grond en een bruikbaar fiets-/loopnetwerk.

### Fase B — Realistische aankleding (P1)

- [ ] AHN-hoogtes integreren voor kades, bruggen en terrein.
- [ ] Gemeentelijke bomen-/straatmeubilairstatistieken en datasets inventariseren.
- [ ] Lantaarnpalen, bomen, fietsenrekken en afvalbakken als instanced assets plaatsen.
- [ ] Mapillary-fotodekking binnen de diepenring meten.
- [ ] Eerste echte geveltexture koppelen aan een 3DBAG-gebouw.
- [ ] Weg- en dakmaterialen verbeteren op basis van referentiebeelden.

**Acceptatie:** Grote Markt en omliggende straten ogen herkenbaar vanaf ooghoogte, niet alleen van bovenaf.

### Fase C — Landmarks en gameplay (P2)

- [ ] Martinitoren, Forum, Stadhuis en andere landmarks apart verfijnen.
- [ ] Horeca, winkels en POI's koppelen aan missiepunten.
- [ ] Verkeerslichten en fietsstromen koppelen aan navigatienetwerk.
- [ ] Bronnen koppelen aan een herhaalbare buildpipeline.

**Acceptatie:** een nieuwe datasetimport kan zonder handmatig herstel van bestaande game-objecten plaatsvinden.

## 8. Eerste opdracht voor een AI-coding-agent

> Onderzoek de bestaande GTA Grunn-projectstructuur en bouw een offline BGT-importer voor een klein testgebied rond Grote Markt en Vismarkt. Gebruik één consistente projectie en lokale oorsprong. Importeer polygonen voor verharding, groen en water, exporteer een reproduceerbaar formaat voor Three.js en laat de huidige gebouwen ongemoeid. Documenteer de bron-API, datasetversie, licentie, performance en eventuele ontbrekende objectklassen. Voeg een debugweergave toe waarin BGT-oppervlakken per categorie verschillende kleuren krijgen. Start nog niet met het automatisch genereren van geveltextures.

## 9. Licenties en bronvermelding

- **OSM:** ODbL; let op attributie en voorwaarden voor afgeleide databanken.
- **Wikimedia Commons:** licentie verschilt per afbeelding, vaak specifieke naamsvermelding vereist.
- **Mapillary:** controleer de actuele beeldlicentie, platformvoorwaarden en hergebruik van afgeleide textures.
- **PDOK/BGT/BAG/AHN/3D-data:** controleer de licentie van het **specifieke** product; ga niet uit van één uniforme licentie voor alles.
- **Gemeentelijke datasets:** controleer licentie, actualiteit en herkomst per dataset.

Houd een machineleesbaar `sources.json` of `ATTRIBUTION.md` bij, zodat bronvermeldingen later in de game of credits getoond kunnen worden.

---

**Samenvatting:** combineer **3DBAG + BGT + OSM** voor de basiswereld; voeg **AHN, Mapillary, luchtfoto's en lokale gemeentelijke data** toe voor realisme. Verwerk alles offline naar geoptimaliseerde Three.js-assets en maak de import reproduceerbaar.
