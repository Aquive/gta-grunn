# Gemeentelijke monumenten Groningen (spike)

**Run:** `node spikes/gemeentelijke-monumenten/spike.mjs [--write]` (ruwe WFS-download gecachet in `.cache/gemeente-monumenten/ruw.json`, uitkomst `.cache/spikes/gemeentelijke-monumenten.json`; `--write` schrijft `public/gemeentelijke-monumenten.json`).

## Bron
- WFS `https://maps.groningen.nl/geoserver/ows`, laag `geo-data:Monumenten_gemeente_Groningen` (WFS 2.0, `outputFormat=application/json`, `srsName=EPSG:28992`, geen sleutel). Ook op data.overheid.nl (organisatie data-groningen-nl). **Licentie CC BY 4.0** (vermelding "Gemeente Groningen"), dataset maandelijks bijgewerkt.
- 5699 polygonen (kadaster-/pandcontouren, RD), 7 MB JSON. De laag is méér dan monumenten; veld `beschermingscode`:
  | code | betekenis | totaal | binnen playArea |
  |---|---|---|---|
  | G | Gemeentelijk monument | 681 | 426 |
  | GL | Gemeentelijk monument light | 214 | 214 |
  | Y | Karakteristiek pand | 4080 | 1593 |
  | B2 | Beeldondersteunend | 602 | 401 |
  | B | Beeldbepalend | 73 | 12 |
  | N | Overig, geen status | 49 | 37 |
- **Monumenten (G+GL) in `playArea`: 640 polygonen** (895 totaal); gekoppeld aan **744 BAG-panden** (zwaartepunt van het pand in de polygoon; een polygoon kan een heel blok dekken, dus soms te ruim).

## Velden
`objectid`/`objectcode` (archief-id, **geen BAG-pand-id**), `mon_objectnaam` (adres + omschrijving in één tekst, bv. "Grote Leliestraat 34, Pieternella Gasthuis"; parken zonder nummer), `beschermingscode`/`-omschrijving`, `bouwstijl` (91% gevuld; vrije tekst: Eclecticisme, Ambachtelijk-traditionele bouwtrant, Art Nouveau, Neo-Classicisme, Neo-Renaissance, ...), `url` (archieven.nl), `erfgoed_thema`, `erfgoed_classe`, `samenvatting` (altijd leeg). **Geen bouwjaar, geen aparte adresvelden, geen omschrijving.** BAG-id dus alleen via ruimtelijke koppeling.

## Overlap met rijksmonumenten
Slechts **5 panden** zijn zowel rijks (`building.monument`, 486 in de kaart) als gemeentelijk gekoppeld: de gemeentelijke laag is vrijwel aanvullend. **739 extra panden** in het spel worden zo herkenbaar als monument (naast 486 rijks).

## Besluit
**Gebruiken, als lichte aanvulling.** Alleen codes G en GL tellen als monument (Y/B/B2 zijn beleidsstatus, geen bescherming; hooguit later `bouwstijl` als gevelhint). Compacte lijst: `public/gemeentelijke-monumenten.json` (`{bron, ids}`, 739 pand-id's zonder rijks, 14 KB). Logica: `src/lib/gemeentelijkeMonumenten.js` (`matchMonumentBuildings`, `monumentIdList`). Koppeling in het spel: zie rapport (nog niet ingebouwd: WIP in `monumenten.js`/`photofacades.js`). Bij gebruik: bron toevoegen aan `src/credits.js` en README-bronnentabel.
