# Hoendiep stadskant: Van Heemskerckstraat en de kades naar het station

Opdracht van de gebruiker: "Wil je Hoendiep ook toevoegen? Van Heemskerckstraat en de kade richting het station etc."
De smalle Hoendiep-corridor naar Hoogkerk bestond al; dit voegt de stadskant toe, ten zuiden van het Hoendiep en het
Eendrachtskanaal (rand van de Zeeheldenbuurt), en sluit die aan op de binnenstad-rechthoek bij de Westerhaven, de
Paterswoldseweg en de Emmasingel. Geen hele wijk: de Piet Heinstraat, de Van Brakelvijver en het zuidelijke deel van
de Admiraal de Ruyterlaan blijven buiten.

## Spawnlinks (hoendiep)
- Van Heemskerckstraat, halverwege, kijkrichting noordoost (Abel Tasmanplein): `?x=-1180&z=714&h=1.2`
- Abel Tasmanstraat richting de Peizerweg: `?x=-875&z=769&h=2.44`
- Kade halverwege: zuidelijke Eendrachtskade langs het Eendrachtskanaal, kijkrichting oost (Westerhaven): `?x=-851&z=601&h=1.69`
- Paterswoldseweg-noord (lag net buiten de rechthoek), kijkrichting zuid: `?x=-720&z=711&h=3.05`
- Kade bij het station: Emmasingel langs het Verbindingskanaal, kijkrichting het Hoofdstation: `?x=-434&z=756&h=1.98`

## Speelgebied
| Vorm | Wat | Buffer |
|---|---|---|
| `van-heemskerckstraat` (polygoon `ZH_BLOK`) | Van Heemskerckstraat (way 6454263) + Hoendiep-as (way 166124247): het blok aan de zuidoever met de straat 'Hoendiep', woonboten en de bouwblokken aan beide kanten van de Van Heemskerckstraat | 50 m |
| `abel-tasman` (lijn `ZH_TASMAN`) | Abel Tasmanbrug → Abel Tasmanplein → Abel Tasmanstraat → Peizerweg | 40 m |
| `eendrachtskade-zuid` (polygoon `ZH_KADE`) | zuidelijke Eendrachtskade, Witte de Withstraat, Van Speykstraat-oost, Eelderstraat, Paterswoldseweg-noord en Peizerweg tot de kern (x = −690, overlapt de rechthoek) | 12 m |

De route langs het water naar het station: Westerhaven → Eendrachtskade (beide oevers van het Eendrachtskanaal) →
Eeldersingel → Emmasingel/Sluiskade/Marwixkade langs het Verbindingskanaal → Stationsplein. Het deel vanaf de
Eeldersingel ligt in de binnenstad-rechthoek.

## Code en data
- `src/lib/zeehelden.js` (`zeeheldenShapes`, in `lib/hoogkerk.js` `playShapes`), tests `tests/zeehelden.test.js`.
- Geen nieuwe caches of bronnen: OSM uit de contextringtegels (`.cache/osm/tile-2x`) en `.cache/hk/osm`, 3D BAG uit
  `.cache/bag-context` en `.cache/hk/bag`, gebruiksdoel en luchtfoto uit de Hoogkerk-caches (zuidgrens lat 53,2118:
  de paar panden ten zuiden van de Abel Tasmanstraat-zuid hebben geen gebruiksdoel/dakkleur uit de luchtfoto),
  gemeentebomen/-objecten en parkeervakken uit de bestaande stadsbox, BGT/AHN via `fetch-bgt`/`fetch-ahn` op de playArea.
- Opnieuw bouwen na een wijziging van de vormen:
  ```
  npm run build:city && node scripts/fetch-bgt.mjs && node scripts/fetch-ahn.mjs && npm run build:city && npm run build:context
  node scripts/build-wegwijzers.mjs   # bewegwijzering is op playArea geknipt
  # parkeervakken opnieuw afleiden uit .cache/parkeervakken/parkeervakken.json (fetch-parkeervakken.mjs --derive)
  ```
- Tegels: x < −849 → `city-w0.json`, de strook x −849..−690 hoort bij de kern (`city.json`).

## Gezien vs geschat
- **Gezien (OSM/BAG/BGT/gemeente):** tracés, kades, bruggen (Abel Tasmanbrug, Hoendiepbrug), woonboten, bebouwing (3D BAG),
  bomen, lantaarns, borden (NDW), bushaltes.
- **Geschat:** de buffers (50/40/12 m) — gekozen zodat de bouwblokken aan beide kanten erin vallen en de rijgrens door
  achtertuinen loopt, niet door gevels.
