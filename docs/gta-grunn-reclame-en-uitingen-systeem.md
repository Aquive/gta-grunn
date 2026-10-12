# GTA Grunn — Reclame- en uitingensysteem

**Status:** ontwerpvoorstel, bijgewerkt na codereview (2026-10-12); implementatie volgt later. Bij tegenstrijdigheid gaat §13 *Afspraken voor GTA Grunn* voor.  
**Platform:** Three.js / JavaScript  
**Doel:** eerst generieke objecten en plaatsingslogica bouwen; daarna campagnes en content invullen.

## 1. Uitgangspunten

GTA Grunn krijgt een samenhangend systeem voor fictieve reclame, politieke satire, evenementen, gemeentelijke mededelingen en straatdetails. De gamewereld moet met een beperkt aantal herbruikbare 3D-objecten veel verschillende uitingen kunnen tonen.

**Huidige situatie:** bushokjes met een poster bestaan al. Hergebruik deze implementatie waar mogelijk.

**Ontwerpprincipes:**

- Scheid **fysiek object**, **reclamevlak (surface)**, **plaatsing (placement)** en **campagne/content**.
- Bouw één generieke texture-/materiaalpipeline voor alle reclamevlakken.
- Ondersteun vaste geografische locaties én regelgebaseerde plaatsing.
- Laad campagnes als data, zonder Three.js-objecten per campagne te wijzigen.
- Verwerk en optimaliseer assets vooraf; vermijd externe API-calls tijdens gameplay.
- Maak het systeem geschikt voor uitbreiding met missies, radioreclames en NPC-reacties.

## 2. Te ontwikkelen reclameobjecten

| Prioriteit | Object | Uitvoering | Contenttype | Status |
|---|---|---|---|---|
| Bestaand | Abri / bushokje | Poster in bestaand bushokje, eventueel verlicht | Verticale poster | Aanwezig |
| P0 | Lantaarnpaalposter | Eén of twee posterpanelen aan een paal | Kleine verticale poster | Nieuw |
| P0 | Reclamezuil | Vrijstaande zuil met één of meer vlakken | Verticale poster | Nieuw |
| P0 | Verkiezingsbord | Groot bord met meerdere onafhankelijke posterplaatsen | Kleine posters, variabel | Nieuw |
| P0 | Billboard | Vrijstaand of gevelgemonteerd groot vlak | Horizontale reclame | Nieuw |
| P1 | Stoepbord | Dubbelzijdig A-bord bij horeca/winkels | Verticale poster | Nieuw |
| P1 | Spandoek | Tussen gebouwen of aan een gevel | Brede banner | Nieuw |
| P1 | Prikbord | Meerdere kleine flyers/posters | Kleine poster/flyer | Nieuw |
| P1 | Vlag / vlaggenmast | Hangende of staande vlag | Vlag | Nieuw |
| P1 | Winkelraamposter | Reclamevlak op bestaand raam | Verticale poster | Nieuw surface-type |
| P1 | Bouwhek met reclame | Paneel op herbruikbaar bouwhek | Banner / horizontaal | Nieuw |
| P2 | Sticker / graffiti | Decal op muur, paal, bakfiets of prullenbak | Transparante texture | Nieuw surface-type |
| P2 | Voertuigreclame | Branding op busje, auto of bakfiets | Variabel | Nieuw |
| P2 | Digitaal reclamescherm | Wisselende advertenties | Verticaal/horizontaal | Nieuw |

**Aanbevolen eerste oplevering:** de vier P0-objecten plus de bestaande abri. Daarna stoepbord, spandoek, prikbord en decals.

## 3. Andere objecten met uitingen

Deze kunnen later dezelfde contentbibliotheek benutten, zonder allemaal onder `AdvertisingSystem` te vallen:

- Straatnaamborden, bushalteborden, verkeersborden en gemeentelijke informatieborden.
- Terrasschermen, parasols, marktkramen, winkelpuien en etalages.
- Afvalbakken, fietsenrekken, pakketautomaten en geldautomaten.
- Bouwhekken, openbare prikborden, ramen en voertuigen.

Voor elk object wordt bepaald of het een reclamevlak, tekstlabel, logo of decal ondersteunt.

## 4. Standaard contentformaten

| Sleutel | Aspectratio | Bronbestand (export) | Slot in de atlas (in het spel) | Gebruik |
|---|---:|---:|---:|---|
| `poster_abri` | 1185:1750 (≈ 0,677) | 1024 × 1512 | 512 × 756 | Abri (A0-achtig formaat, `POSTER_W_M`/`POSTER_H_M` in `src/lib/abriPosters.js`) |
| `poster_vertical` | 2:3 | 1024 × 1536 | 512 × 768 | Reclamezuil, winkelraam |
| `poster_small` | 2:3 | 512 × 768 | 256 × 384 | Lantaarnpaal, verkiezingsbord |
| `billboard` | 16:9 | 2048 × 1152 | 1024 × 576 | Billboard, grote gevelreclame |
| `banner` | 3:1 | 1536 × 512 | 768 × 256 | Spandoek, bouwhek |
| `square` | 1:1 | 512 × 512 | 256 × 256 | Stickers, vierkante vlakken |
| `flag` | 2:3 | 512 × 768 | 256 × 384 | Vlaggen |

De **bronbestanden** mogen groter zijn; in het spel wordt elke uiting verkleind naar het **atlasslot** (zie §13.1). De abri heeft een eigen verhouding (1185:1750): het bestaande ontwerp van **1024 × 1512** past daar precies op en is dus géén afwijking van 2:3 die gecorrigeerd moet worden. Elk oppervlak krijgt een expliciete `aspectRatio`; met `contain` of `cover` wordt voorkomen dat tekst onbedoeld wordt afgesneden. De bestaande abri-code snijdt nu met `coverCrop`.

## 5. Architectuur

```text
AdvertisingSystem
├── CampaignRegistry       # Campagnes en beschikbare assets
├── ContentResolver        # Bepaalt welke uiting een placement toont
├── PlacementManager       # Vaste en procedurele locaties
├── AdvertisingFactory     # Maakt Three.js-objecten aan
├── SurfaceFactory         # Poster-, banner-, billboard- en decalvlakken
├── PosterAtlas            # Eén gedeelde atlas per formaatgroep (uitbreiding van de abri-atlas), UV per surface
└── (zichtbaarheid)        # Geen eigen manager: aansluiten op cel-culling (`src/cellCull.js`) en lantaarn-LOD

GameWorld
├── Abri
├── LampPostPoster
├── AdvertisingColumn
├── ElectionBoard
├── Billboard
├── SidewalkSign
├── Banner
└── NoticeBoard
```

### Kernbegrippen

- **Campaign:** fictief merk, partij of evenement, bijvoorbeeld `ptt` of `eierbal-express`.
- **Asset:** concrete afbeelding voor een bepaald formaat.
- **Surface:** vlak in de 3D-wereld waarop een asset wordt getoond.
- **Placement:** positie, rotatie, objecttype en regels voor een specifieke locatie.
- **Assignment:** welke campagne/asset op welke surface zichtbaar is.

Een verkiezingsbord bevat meerdere surfaces, die elk een eigen assignment hebben. Een lantaarnpaalposter kan twee surfaces (voor- en achterkant) bevatten.

De boom hierboven is een **logische** indeling, geen klassenstructuur. In GTA Grunn worden dit pure functies in `src/lib/` (registry, keuze, plaatsing, atlasindeling; unit-testbaar zonder browser) plus één bouwmodule in `src/` die per objectsoort één samengevoegde of instanced mesh maakt, net als `src/abri.js`.

## 6. Voorbeeld datamodel

### 6.1 Campagne

```json
{
  "id": "ptt",
  "name": "Partij Tegen Tegenwind",
  "category": "fictional_politics",
  "assets": {
    "poster_abri": "ads/ptt/poster-abri.webp",
    "poster_vertical": "ads/ptt/poster.webp",
    "poster_small": "ads/ptt/poster-small.webp",
    "billboard": "ads/ptt/billboard.webp",
    "banner": "ads/ptt/banner.webp",
    "square": "ads/ptt/sticker.webp"
  },
  "source": { "author": "…", "license": "…", "origin": "eigen ontwerp | AI-gegenereerd (tool) | …" },
  "tags": ["election", "groningen", "satire"]
}
```

Assetpaden zijn **relatief** (`ads/…`, onder `public/`), zoals `abri/index.json` nu: een pad dat met `/` begint breekt zodra het spel in een submap draait (bijv. GitHub Pages). Het veld `source` is verplicht; zonder herkomst en licentie komt een asset niet in het spel.

### 6.2 Vaste plaatsing

```json
{
  "id": "grote-markt-lamppost-01",
  "objectType": "lamp_post_poster",
  "position": [120, 85],
  "heading": 1.5708,
  "surfaces": [
    {
      "id": "front",
      "aspectRatio": 0.666667,
      "campaignId": "ptt",
      "assetKey": "poster_small"
    },
    {
      "id": "back",
      "aspectRatio": 0.666667,
      "campaignId": "ptt",
      "assetKey": "poster_small"
    }
  ]
}
```

De positie is fictief. `position` is `[x, z]` in meters in het lokale wereldstelsel van de game (dezelfde coördinaten als de spawn-URL `?x=&z=`); de hoogte wordt bij het plaatsen berekend met `surfaceY(x, z)` uit `src/lib/surface.js` en staat dus niet in de data. `heading` is in radialen met dezelfde conventie als `?h=` (0 = noord). Een lantaarnpaalposter verwijst bij voorkeur naar een bestaande lantaarn (`lampIndex`) in plaats van naar een losse positie.

### 6.3 Procedurele plaatsingsregel

```json
{
  "id": "centrum-lamppost-campaigns",
  "objectType": "lamp_post_poster",
  "allowedAreas": ["grote_markt", "vismarkt", "herestraat"],
  "placementSource": "existing_lampposts",
  "minimumSpacingMeters": 25,
  "spawnProbability": 0.3,
  "maxPerArea": 20,
  "allowedCategories": ["fictional_politics", "events"],
  "seed": 50050
}
```

Gebruik een vaste random seed voor reproduceerbare plaatsing. De locaties komen bij voorkeur uit reeds aanwezige lantaarnpalen; plaats geen extra palen midden op wegen of stoepen.

## 7. Three.js-implementatie

### Surface-component

Elke surface heeft minimaal:

- `width`, `height` en/of `aspectRatio`.
- `texture`, `material` en optioneel `frame`.
- `fitMode`: `contain`, `cover` of `stretch` (standaard `contain`; `stretch` alleen expliciet).
- `doubleSided` of afzonderlijke voor-/achtervlakken.
- Optioneel `emissive` voor verlichte abri's.
- Een kleine offset om z-fighting met muren of frames te voorkomen.

### Performance

- Alle uitingen komen uit een **gedeelde posteratlas** (uitbreiding van de abri-atlas): de keuze van een campagne is alleen een andere UV-uitsnede, nooit een eigen texture of materiaal. Zo kunnen alle objecten van één soort in één draw call, hoeveel verschillende posters er ook zijn.
- Per objectsoort één samengevoegde of instanced mesh voor frame/constructie en één voor de postervlakken (zie §13.2 voor het budget).
- Gebruik WebP voor bronbestanden; de atlas wordt in de browser (of in een worker, zie `src/atlasWorker.js`) opgebouwd.
- Cache per assetpad; laad identieke posters niet opnieuw.
- Maak verre objecten eenvoudiger en schakel kleine details op afstand uit, via de bestaande cel-culling en LOD.
- Er zijn geen wereldchunks: de kaart laadt per tegel (`city.json` + `city-w0..w4.json`) en wordt per cel van 160 m gecult.

### Renderingdetails

- Zorg voor correcte UV-oriëntatie en geen spiegeling aan de achterzijde.
- Houd rekening met sRGB-kleurruimte voor kleurtextures.
- Voorkom dat posters door frames worden afgesneden.
- Houd tekst leesbaar op de verwachte kijkafstand.
- Verlichte posters moeten 's nachts zichtbaar zijn zonder volledig overbelicht te raken.

## 8. Contentverdeling

Ondersteun twee modi:

**Handmatig:** specifieke campagne op een specifieke locatie, bijvoorbeeld PTT op een verkiezingsbord op de Grote Markt.

**Automatisch:** selecteer uit toegestane campagnes met gewichten en contextregels.

Voorbeelden van context:

- Politieke campagnes op verkiezingsborden en lantaarnpalen.
- Horeca-uitingen rond uitgaansgebieden.
- Evenementenposters bij pleinen en prikborden.
- Lokale winkelreclame bij winkelstraten.
- Gemeentelijke campagnes bij verkeers- en openbare-ruimteobjecten.

Voorkom visuele herhaling door dezelfde poster niet op vijf opeenvolgende objecten te tonen, tenzij dit bewust een campagnestijl is.

## 9. Geografische plaatsing

### Vaste locaties

Gebruik echte of handmatig gecontroleerde locaties voor bestaande bushokjes, lantaarnpalen, gevels en reclamezuilen.

### Procedurele locaties

Gebruik regels voor tijdelijke verkiezingsborden, flyers, stickers en spandoeken. Controleer bij plaatsing:

- Geen overlap met wegen, deuren, ramen of andere objecten.
- Geen blokkade van loop- en fietsroutes.
- Correcte hoogte en oriëntatie.
- Minimaal ingestelde afstand tussen gelijksoortige objecten.
- Alleen toegestane oppervlakken en buurten.

## 10. Fases en acceptatiecriteria

### Fase A — Fundament

- [ ] Gedeelde posteratlas met formaatgroepen (§13.1), afgeleid van de huidige abri-atlas in `src/abri.js`.

- [ ] Bestaande abri koppelen aan generieke `Surface` en `CampaignRegistry`.
- [ ] Campagnes als JSON kunnen laden.
- [ ] Eén texture in meerdere placements kunnen hergebruiken.
- [ ] Correcte beeldverhouding zonder onbedoeld bijsnijden.
- [ ] Debugmodus: surface-ID, afmetingen, positie en huidige asset tonen.

**Klaar wanneer:** één campagne zonder codewijziging op twee verschillende abri's kan worden getoond.

### Fase B — Vier nieuwe hoofdobjecten (P0)

- [ ] Lantaarnpaalposter, inclusief voor- en achterkant.
- [ ] Reclamezuil.
- [ ] Verkiezingsbord met meerdere onafhankelijke vlakken.
- [ ] Billboard.

**Klaar wanneer:** dezelfde campagne op alle vijf typen (inclusief abri) kan verschijnen en het verkiezingsbord meerdere campagnes tegelijk toont.

### Fase C — Stadsaankleding (P1)

- [ ] Stoepbord.
- [ ] Spandoek.
- [ ] Prikbord met meerdere kleine posters.
- [ ] Vlaggen en winkelraamposters.
- [ ] Bouwhek met reclamevlak.

**Klaar wanneer:** objecten op vaste locaties kunnen worden geplaatst zonder campagne-specifieke modelcode.

### Fase D — Automatische verdeling

- [ ] Regels per buurt en objecttype.
- [ ] Gewogen selectie van campagnes.
- [ ] Reproduceerbare random seed.
- [ ] Minimaal afstandsfilter en overlapcontrole.
- [ ] Aansluiten op cel-culling (`src/cellCull.js`) en, bij latere tegelstreaming, op het laden van tegels.

**Klaar wanneer:** een nieuwe campagne toevoegen uitsluitend nieuwe content en JSON-configuratie vereist.

### Fase E — Optionele uitbreidingen (P2)

- [ ] Stickers en graffiti als decals.
- [ ] Voertuigbranding.
- [ ] Digitale schermen met wisselende advertenties.
- [ ] Campagnes die veranderen door spelprogressie.
- [ ] Koppelingen met missies, NPC-dialogen en radioreclames.

## 11. Eerste testcase: PTT

De **Partij Tegen Tegenwind** is de eerste fictieve campagne om de infrastructuur te testen.

| Object | Gewenste uiting |
|---|---|
| Abri | Grote verticale poster: “Het is tijd dat de wind draait.” |
| Lantaarnpaal | Compacte poster: “STEM PTT” |
| Verkiezingsbord | Kleine verkiezingsposter tussen andere fictieve partijen |
| Billboard | Horizontale slogan: “TEGENWIND IS EEN KEUZE” |
| Spandoek | “SAMEN NAAR WIND MEE” |
| Sticker | PTT-logo |

Deze varianten hoeven **nog niet** ontworpen te worden. De testcase is bedoeld om te verifiëren dat één campagne meerdere contentformaten en plaatsingen ondersteunt.

## 12. Opdracht aan de ontwikkelagent

1. Inspecteer eerst de bestaande Three.js-projectstructuur en de implementatie van posters in bushokjes.
2. Ontwerp de kleinste herbruikbare `Surface`-, `Campaign`- en `Placement`-abstracties die daarop aansluiten.
3. Implementeer **Fase A** zonder bestaande gameplay of bushokjes te breken.
4. Voeg daarna de vier **P0-objecten** toe, liefst met gedeelde geometrie- en texturelogica.
5. Gebruik tijdelijke testafbeeldingen waar campagne-assets ontbreken.
6. Documenteer hoe een nieuwe campagne en een nieuw reclameobject toegevoegd worden.
7. Bouw nog geen uitgebreide campagnegenerator, missies of multiplayerintegratie voordat de basis werkt.

**Definitie van succes:** GTA Grunn kan op meerdere typen objecten verschillende posters en reclame-uitingen tonen, terwijl campagnes volledig data-gedreven blijven.

## 13. Afspraken voor GTA Grunn

Deze afspraken volgen uit een review tegen de bestaande code (abri-posters in `src/abri.js` en `src/lib/abriPosters.js`) en gaan voor bij tegenstrijdigheid met eerdere paragrafen.

### 13.1 Textures en geheugen

- Eén gedeelde atlas per formaatgroep, maximaal **2 atlassen van 4096²** voor alle reclame samen (één 4096²-atlas kost met mipmaps ~90 MB videogeheugen).
- Uitingen worden naar de atlasslots uit §4 verkleind; grotere bronbestanden zijn toegestaan.
- Kleurruimte sRGB, anisotropie zoals de abri-atlas.

### 13.2 Draw calls en driehoeken

- Alle reclameobjecten samen: **+≤ 4 draw calls** bovenop de abri (meten met `?stats=1`), bijvoorbeeld constructie instanced per soort en alle postervlakken in één samengevoegde mesh op de atlas.
- Objecten doen mee met de cel-culling; kleine objecten (lantaarnposters, stickers) vallen op afstand weg.

### 13.3 Plaatsing en hoogte

- Hoogte altijd via `surfaceY(x, z)` / `footprintY(...)`; nooit een vaste y.
- Meshes met per-vertexoffsets (zoals `posterQuads.start`) zetten `geometry.userData.lifted`/`noLift`, zodat `src/terrain.js` ze niet nog eens optilt (bekende valkuil bij opritten).
- Vaste plekken: echte of handmatig gecontroleerde locaties. OSM heeft in het speelgebied maar enkele `advertising=column`; de meeste plekken komen dus uit regels of handwerk.
- Procedurele plaatsing gebruikt de bestaande hulpmiddelen: botsingsgrid, BGT-stoepvlakken en de afstand tot wegen; niets midden op rijbaan, fietspad of voor deuren.

### 13.4 Koppeling met bestaande systemen

- **Lantaarnpaalposters** volgen hun lantaarn: mee met de verre LOD-variant (`userData.lodFar`, 70/63 m) en weg of mee als de lantaarn wordt omgereden (`lamps.breakLamp`).
- **Verkiezingsborden** staan alleen in de weken vóór een verkiezing, bepaald door de speldatum (`?date=`, `lib/dayType.js`, `day.onDayChange`).
- **Verlichting** ('s nachts verlichte abri's, zuilen en billboards) via de bestaande dagcyclus en emissive-atlas, zoals de abri nu.
- **Bekijkmodus (E)** toont campagnenaam en eventueel slogan via `src/lib/interactSources.js`; teksten in `src/strings.js` (nl en gro).
- **Debug** via `?debug=1` en `window.__game` in plaats van een aparte debugmodus.

### 13.5 Content en licenties

- Alleen fictieve merken, partijen en evenementen; geen echte bedrijven, partijen of personen nadoen.
- Elk asset heeft een herkomst- en licentieveld (§6.1). De bestaande `public/abri/ptt-tegenwind.webp` krijgt dat ook.
- Externe bronnen voor uitingen (bijv. foto's) komen in `src/credits.js` en de bronnentabel van `README.md`.
- Referentiefoto's van echte straten zijn alleen vorm- en kleurreferentie, nooit zelf een poster in het spel.

### 13.6 Code en tests

- Pure functies in `src/lib/` (campagneregistry, keuze per surface met vaste seed, atlasindeling, plaatsingsregels) met vitest-tests; de bouwmodule in `src/` houdt alleen three.js-werk.
- Uitbreiding van de abri mag de bestaande abri-tests en het uiterlijk van de abri's niet breken.
- `docs/map.md` bijwerken met het nieuwe systeem en de URL-parameters.
