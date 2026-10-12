# NDW-brugopeningen-spike

**Vraag:** publiceert NDW (opendata.ndw.nu) brugopeningen voor de Groningse binnenstadsbruggen (Herebrug, Oosterbrug, Abrug, Poelebrug), zodat we een realistisch openingspatroon per brug en dagtype kunnen afleiden?
**Run:** `node spikes/ndw-brugopeningen/spike.mjs` (cachet in `.cache/ndw-brugopeningen/`, `REFRESH=1` haalt opnieuw op). Uitkomst: `.cache/spikes/ndw-brugopeningen.json`. Geen token nodig.

## Bron en formaat
- **Bestand:** `https://opendata.ndw.nu/planningsfeed_brugopeningen.xml.gz` (~120 kB gz, ~3,6 MB XML), elke paar minuten ververst. Productpagina: docs.ndw.nu "Planningsfeed Brugopeningen" (productgroep Situatieberichten v3).
- **Formaat:** DATEX II v3 `SituationPublication`; per brugopening een `situation` met een `GeneralNetworkManagement`-record, `generalNetworkManagementType = bridgeSwingInOperation` (ook voor bascule- en draaibruggen), `probabilityOfOccurrence` (`riskOf` = gepland, `certain` = nu open volgens sensor/brugsysteem), `validity` (start-/eindtijd), `PointLocation` met WGS84-coördinaten en `externalLocationCode` (RIS-index-code, ISRS-achtig, bv. `NLGRQ000130123300004`). **Geen brugnaam, geen brugsoort.** Bron-prefix in het id: `BMS01` (gepland, brugbeheersysteem) of `MOS01` (sensor/live).
- **Inhoud:** een **vooruitblik**: gepland ~2 weken vooruit (bij mijn run 30 sep t/m 13 okt), alleen bruggen waar BMS plant. Geen historie in het bestand. NDW-FAQ: historische openingen staan in **Dexter** (dexter.ndw.nu, webportaal; geen gewone download gevonden, mogelijk account nodig; niet verder uitgezocht).
- Betekenis volgens NDW: "brug open = brug niet beschikbaar voor wegverkeer".

## Licentie
Open data via opendata.ndw.nu; NDW noemt bij dit product geen expliciete licentietekst (ook niet bij de verkeersborden, zie `spikes/ndw-verkeersborden`). Behandelen als open data met bronvermelding **"NDW, Planningsfeed Brugopeningen (opendata.ndw.nu)"**; voor opname in het spel bevestiging vragen via info@ndw.nu.

## Bevindingen (run 12 okt 2026)
| Meting | Uitkomst |
|---|---|
| Records / locaties | 1618 records, 74 verschillende bruggen in heel Nederland (max 34 geplande openingen per brug in 2 weken) |
| Geplande duur | 1598 met eindtijd: **4–6,5 min**, mediaan 6 min (planning gebeurt in blokken van 6 min); 20 live-records zonder eindtijd |
| Binnenstad (53,205-53,225 N, 6,55-6,59 E) | **0 records** |
| Gemeente Groningen (ruimer vak) | 2 records: `NLFOX…077` (53,179 / 6,678, Foxham, buiten de stad) en `NLGRQ000130123300004` (53,2196 / 6,5971, **live, nu open**; oostrand, bij Oosterhamrikkade/Eemskanaal-zijde, niet een van de vier binnenstadsbruggen) |
| Rest Noord-Nederland | o.a. Leeuwarden (53,193 / 5,836), Gaarkeuken (53,249 / 6,313) |

## Conclusie en risico's
- De vier gekoppelde binnenstadsbruggen (Herebrug, Oosterbrug, Abrug, Poelebrug) komen **niet** voor. De Groninger binnenstadsbruggen worden door de gemeente bediend en gaan niet (of niet als planning) via het BMS/BGV-systeem naar NDW; NDW levert vooral rijks-/provinciale bruggen en grote vaarwegen.
- Zelfs bij dekking zou een patroon per dagtype niet te leiden zijn: het bestand is een **momentopname van de komende 2 weken** (geen historie). Er zou dus een eigen logger nodig zijn die wekenlang de feed pollt, of toegang tot Dexter. Een patroon per dagtype zou ook alleen de gepland-geregistreerde openingen tonen.
- Geen brugnaam in de feed: koppeling aan onze bruggen alleen op coördinaat (<~30 m) en met onzekerheid.
- Licentie niet expliciet.

## Besluit
**Niet gebruiken voor de binnenstadsbruggen** (dekking nul, geen historie, geen naam). Alleen **referentie**: het formaat is bruikbaar als er ooit een Groningse brug in voorkomt; dan zou een logger + `isBridgeOpen` zinvol zijn. Praktisch alternatief: een **plausibele eigen schema-regel** (zie rapport), eventueel getoetst aan de bekendgemaakte brugtijden van de gemeente Groningen (vaartijden/brugopeningen voor de recreatie- en beroepsvaart; de Diepenring heeft vaste bedieningstijden en spitsafsluitingen). Dat is een openbare tabel op gemeente-/Vaarwegen-informatie, buiten deze spike om op te zoeken.
