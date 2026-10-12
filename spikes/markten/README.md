# Markten Groningen (spike)

Geen `spike.mjs`: er valt niets te downloaden.

## Zoekresultaat
- **Geen open dataset** over warenmarkten, kramen of standplaatsen. Gecontroleerd: GeoServer `maps.groningen.nl` (`GetCapabilities`: geen laag met markt/standplaats/kraam/venter), data.overheid.nl/data.groningen.nl (alleen rapporten: "Effecten van evenementen op de locatie van de warenmarkt", effectanalyse Grote Markt oostzijde; geen geodata of tijden). De gemeentepagina `gemeente.groningen.nl/warenmarkt` geeft HTTP 403 voor scripts.
- **Handmatige bron:** Marktverordening/Regeling markten Vismarkt en Grote Markt, CVDR652586 (lokaleregelgeving.overheid.nl, versie 2021-01-01 t/m 2022-06-16; staat inmiddels als vervallen per 21-07-2026 gemarkeerd, opvolger niet gevonden), aangevuld met de gemeentepagina over de warenmarkt (via zoekresultaten) en de informatiefolder werkzaamheden Grote Markt (2022).

## Vastgelegd (zonder dataset: handmatig, met bronvermelding)
| Dag | Locatie | Tijden |
|---|---|---|
| dinsdag, vrijdag, zaterdag | Grote Markt en Vismarkt (met A-Kerkhof) | 9:00-17:00 |
| dinsdag extra | Koopmansplein | 13:00-17:00 |
| vrijdag extra | Raadshuisplein | 14:00-20:00 |
| woensdag | Vismarkt NZ en A-Kerkhof NZ | 9:00-17:00 |
| donderdag | trottoirs Grote Markt/Vismarkt | 10:00-18:00 |
| zondag (binnenstad) | Grote Markt en/of Vismarkt | 12:00-17:00 (pilot 2015-2016; status onzeker) |
| Goede Vrijdag | bloemen-/plantenmarkt rond Grote Markt, Vismarkt, A-Kerkhof | 8:00-17:00 |
Opbouw ten vroegste 3 uur voor opening, afbouw uiterlijk 1,5 uur na sluiting. Bij de kermissen (mei, augustus) verhuist de markt. Sinds 1 juni 2022 is de warenmarkt (de kramen voor het Stadhuis) geconcentreerd in het gebied Vismarkt/A-Kerkhof; de Grote Markt wordt evenementenplein. Een boerenmarkt komt in de verordening niet voor. Kramenaantallen en plattegrond: niet beschikbaar (de kraamindeling in het spel is afgeleid, `src/market.js`).

## Besluit
**Handmatige bron, in het spel gebruikt als regel:** `src/lib/marketSchedule.js` (di/vr/za, kramen zichtbaar en botsend van 6:00 opbouw tot 18:30 afbouw; feestdagen geen markt). Donderdag/woensdag/zondag/Goede Vrijdag/kermis en boerenmarkt: niet gemodelleerd (onzeker of marginaal). Nog te verifiëren door de gebruiker: of de Grote Markt na 2022 nog kramen heeft (anders kramen daar schrappen) en de actuele verordening.
