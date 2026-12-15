# Wikimedia Commons-spike

## Vraag

Zijn Commons-afbeeldingen bruikbaar als juridisch traceerbare referentie voor herkenbare Groningse landmarks en historische geveldetails?

## Uitvoering

```bash
npm run spike:commons
```

De productie-import `npm run fetch:commons` zoekt afbeeldingen en laat alleen CC0, Public Domain, CC BY en CC BY-SA door. Deze spike meet vervolgens de echte index in `public/references/commons.json` en schrijft `.cache/spikes/wikimedia-commons.json`.

## Uitkomst op de huidige index

- 283 toegestane foto's verdeeld over 32 referentiegroepen;
- 80 verschillende auteurs;
- 100% heeft auteur en originele bestandslink;
- 86,9% heeft een bruikbare datum, met bereik 1858–2026;
- grootste licentiegroep: CC BY-SA 4.0 (136 foto's).

## Advies: geselecteerd gebruiken als landmarkreferentie

Commons is waardevoller voor Martinitoren, kerken, monumenten en historische details dan voor massale automatische geveltexturering. Elke foto behoudt pagina-URL, auteur en licentie. Laat een foto alleen door naar een afgeleide asset als de concrete licentie en attributie bij die asset meegaan; historische foto's zijn bovendien geen bewijs voor de huidige toestand.

Bron: [Wikimedia Commons API](https://commons.wikimedia.org/w/api.php) · licentie verschilt per bestand.
