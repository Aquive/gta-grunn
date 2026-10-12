# Spike: RDW Open Data, kleuren en carrosserie

## Vraag
Wat is de werkelijke kleurverdeling (en grofweg carrosserietype) van personenauto's en bestelauto's, en hoe verhoudt het autopalet in het spel zich daartoe?

## Bron en licentie
Dataset "Open Data RDW: Gekentekende_voertuigen" (`m9d7-ebf2`), Socrata-API `https://opendata.rdw.nl/resource/m9d7-ebf2.json`. CC0. Geen app-token nodig voor aggregatie-queries (`$select=eerste_kleur,count(*)&$group=eerste_kleur&$where=voertuigsoort='Personenauto'`). Geen volledige download.

## Bevindingen
- Regionaal filter: niet mogelijk. De dataset heeft geen woonplaats, postcode, gemeente of regio (gecontroleerd op veldnamen). We gebruiken de landelijke verdeling.
- Omvang: 10,8 mln personenauto's, 1,5 mln bedrijfsauto's.
- Kleur personenauto's (`eerste_kleur`): GRIJS 33,3% (zilver valt hieronder), ZWART 24,5%, WIT 15,3%, BLAUW 12,8%, ROOD 6,0%, GROEN 3,1%, BRUIN 2,2%, GEEL 0,9%, ORANJE 0,7%, BEIGE 0,7%, PAARS 0,4%, rest < 0,2%.
- Alleen auto's vanaf 2015: meer wit (18,6%) en zwart (25,2%), minder blauw (11,7%) en rood (5,2%).
- Bestelauto's: `eerste_kleur` is voor de hele categorie Bedrijfsauto "N.v.t." (niet geregistreerd); geen kleurinfo. Het wit-overwicht bij bestelauto's/MPV's in het spel blijft dus een aanname.
- Inrichting personenauto's: hatchback 36,3%, stationwagen 30,1%, MPV 20,8%, sedan 5,8%, cabriolet 2,4%, kampeerwagen 1,8%, coupe 1,3%. SUV bestaat niet als inrichting (SUV's staan als hatchback/stationwagen/MPV), dus de SUV-share in `MODEL_SHARE` is niet uit RDW te controleren (`voertuigklasse`/`carrosserietype` bestaan wel in andere RDW-tabellen).
- Bedrijfsauto's: inrichting gesloten opbouw 76,2% (bestelbus), opleggertrekker 7,9%, pick-up 1,8%.
- Huidig palet (`PALETTE` in `src/lib/carModels.js`) lag al dichtbij: grijs-achtig 33%, zwart 22%, wit 15%, blauw 14%, rood 8%. Verschillen: bruin (2,2%), oranje, paars ontbraken; geel (2%) was te hoog; zwart iets te laag; rood iets te hoog.

## Besluit
Gebruiken (klein): `npm run fetch:rdw-kleuren` schrijft de landelijke aandelen naar `src/lib/rdwKleurData.js`; `src/lib/rdwKleuren.js` koppelt elke RDW-kleur aan nette tinten (GRIJS = zilver/grijs/antraciet, BLAUW = donker/gewoon, ROOD = rood/bordeaux) en bouwt `PALETTE`. Rijdende en geparkeerde auto's lotten daar deterministisch uit (`carPaint`). Carrosserieverdeling blijft ongewijzigd (RDW kent geen SUV-inrichting). Bestelauto-wit blijft een aanname.

## Uitvoeren
`node spikes/rdw/spike.mjs` (cache `.cache/rdw/`, `REFRESH=1` haalt opnieuw op).
