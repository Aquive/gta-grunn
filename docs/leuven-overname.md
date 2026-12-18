# Wat kunnen we nog overnemen uit leuven.site?

Bron: github.com/bart6114/leuven.site (MIT; bij overname bronvermelding in het bestand + `src/credits.js` + README). Inventaris van de repo op 2026-12-18 (2465 bestanden). Leuven-specifieke plekken (pleinen, straten, panden) tellen niet mee; alleen herbruikbare systemen.

**Al overgenomen of loopt:** post-processing, ramen/glas, water, bestrating, lucht, het Leuven-proces (gebakken panden), Verken + ansichtkaarten (`discover`/`postcards`, agent `verken`), paragliden + longboard (agent `glijden`), fietsmodellen + bus-inspiratie (agent `voertuigen`), voetgangers/fietsers (`mensen`, in de wachtrij).
**Goedgekeurd:** terrassen-rendering (`engine/terraces.ts`, `game/terrace.ts`, `chairMotion.ts`, `cafeLanterns.ts`, `terraceSound.ts`).

## Voorstellen

**Besluit gebruiker 2026-12-18:** alles goedgekeurd (A t/m U), behalve **S Multiplayer** (nu niet). Volgorde: terrassen, A, G, D+F, B+C, E, H+I, J, L+M, K+N, T, P, Q, R, O (na `mensen`), U (architectuur, als laatste).

| # | Groep | Leuven-bestanden (kB) | Wat het geeft in Groningen | Inschatting |
|---|---|---|---|---|
| A | **Regen & natte stad** | `weather` 5, `streetRain` 4, `wetPaving` 1, `windowRain` 2, `wetHeadlights` 3, `tyreSpray` 8, `awningRain` 2, `canvasRunoff`, `rainwear` | regenbuien, natte glimmende straten met reflecties, druppels op ruiten, opspattend water achter auto's, mensen met paraplu/regenjas. Heel Gronings. | middel, groot effect |
| B | **Wind** | `streetWind` 1, `canvasWind` 5 | luifels, vlaggen, spandoeken en parasols die wapperen | licht |
| C | **Zonsondergang & licht** | `sunset` 4, `streetLighting` 10, `cafeSun`, `skyline` | warmere avondzon, straatverlichting-sfeer, silhouet van de skyline | licht–middel |
| D | **Dieren** | `pigeons` 5, `mallards` 4, `butterflies` 12 | duiven op de Grote Markt die opvliegen, eenden in de grachten, vlinders in het plantsoen | licht |
| E | **Geluid** | `audio` 25, `footsteps` 7, `roadSound`, `driveSound`, `terraceSound`, `livingSound`, `dijleSound` (water) | voetstappen per ondergrond, verkeersruis, terrasgeroezemoes, water, stadsgeluid | middel |
| F | **Carillon Martinitoren** | `carillon` 3, `organ` 9 | het carillon speelt op het uur/kwartier (Martinitoren), orgel in de Martinikerk | licht |
| G | **Zelf fietsen** | `takeBike` 23, `playerBike` 3, `riderFall` 14, `bikeBell` 1 | een fiets pakken uit een rek, zelf fietsen met bel, vallen bij een botsing. Essentieel voor Groningen! | middel–zwaar |
| H+I ✔ (2026-12-18, agent `lv-ov`; zie map.md) | **Bus als passagier** | `busTrip` 11, `busCabin` 3, `busQueue`, `busAnnouncement`, `nightBus` 8 | instappen, meerijden met halteomroep ("volgende halte: Grote Markt"), nachtbus | middel |
| G | **Zelf fietsen** (geport 2026-12-18, `src/rideBike.js`) | `takeBike` 23, `playerBike` 3, `riderFall` 14, `bikeBell` 1 | een fiets pakken uit een rek, zelf fietsen met bel, vallen bij een botsing. Essentieel voor Groningen! | middel–zwaar |
| H | **Bus als passagier** | `busTrip` 11, `busCabin` 3, `busQueue`, `busAnnouncement`, `nightBus` 8 | instappen, meerijden met halteomroep ("volgende halte: Grote Markt"), nachtbus | middel |
| I | **Treinen** | `railway` 27, `trainMotion` 4, `railPassengers`, `stationPassengers` | rijdende treinen van/naar het Hoofdstation met reizigers | middel–zwaar |
| J | **Boten** | `boating` 7, `rowing` 4, `scull`, `mooring` 5, `marina`, `skipper`, `boatMotion` | rondvaartboten en roeiers in de Diepenring, zelf een bootje varen | middel. **Gedaan** (wt/lv-boten, zie `docs/map.md` Boten): `skipper` (lesboot) en `marina` (Leuvense jachthaven) niet overgenomen, Haven.glb niet gebruikt (eigen geometrie). **Assets**: geen GLB, textuur of geluid uit leuven.site overgenomen (boten, roeiers en schuim zijn eigen geometrie in lib/boatModels.js, geen boot-audio); alleen code (MIT) |
| K | **Navigatie & gids** | `navigation.nl.json`, `routes`, `walkingRoute` 7, `guide` 19, `walkTips`, `flightTips` | stem/tekstnavigatie in het Nederlands, wandelroutes langs landmarks, een gids met tips | middel |
| L | **Bewegen te voet** | `jump` 1, `traversal` 13, `zipline` 4 | springen, klimmen over lage muurtjes/hekken, eventueel een tokkelbaan | licht–middel |
| M | **Besturing** | `gamepad` 2, `moveStick` 1, `keyboardLayout`, `actionKeys` | gamepad-ondersteuning, betere touch-stick, AZERTY/QWERTY | licht |
| N | **Camera & delen** | `closeUp` 2, `galleryCamera` 1, `cameraLook`, `locationLink` 2, `returnPoint` 2, `localProgress` | close-ups bij interactie, link naar je huidige plek delen, terugkeerpunt, voortgang bewaren | licht |
| O | **Levende stad** | `livingCity` 13, `population` 64, `crowd` 2, `livingActivity`, `activityPose`, `greeting`/`waveBack`, `streetSpeech` | mensen die dingen doen (bellen, praten, zwaaien terug), drukte per tijdstip | zwaar (na `mensen`) |
| P | **Bezorgers** | `deliveries` 3, `van` 8, `koerier`, `friesDelivery` | bezorgbusjes en fietskoeriers die stoppen bij winkels; eventueel bezorgmissies | licht–middel |
| Q | **Kerstmarkt** | `kerstmarkt` 20 | kerstmarkt op de Vismarkt/Grote Markt in december (speldatum) | middel |
| R | **Minigames** | `espresso`, `pizza`, `chipOrders` (friet), `lunchGame`, `windowPuzzle`, `tableCards` | korte spelletjes in zaken (friet bakken, koffie zetten…); Groningse varianten | middel per stuk |
| S | **Multiplayer** | `multiplayer` 8, `roam*`, `cityPlayers`, `remoteMotion` | samen rondlopen in de stad. **Vereist een server** (publiceren/beveiliging): apart beslissen | zwaar |
| T | **Daken & metselwerk** | `roofNormals` 1, `masonry` 2, `limestone`, `drapeOverlay` | betere dakreliëf-normalen, metselwerk- en natuursteendetail | licht |
| U | **Tegels & streaming** | `tiles` 38, `tile.worker` | kaarttegels in een worker laden: minder haperen, grotere stad mogelijk | zwaar (architectuur) |

Bij overname per groep: een agent port de bestanden zo letterlijk mogelijk (TS → JS), sluit ze aan op onze systemen, en past alleen het stadsspecifieke aan.
