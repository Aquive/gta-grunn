# Turfstraat, plak 3: nr. 14, 16 en Turfsingel 45

Script `scripts/bake/turfstraat-3.mjs` → `public/models/turfstraat-3.glb` (3 gevelknopen, ~1,8k driehoeken, 41 kB). Geen van de zes BAG-id's was eerder gebakken (gecontroleerd in `placements.json`, `scripts/bake/*.mjs`).
Straat: oneven kant (oost) 11, 13/15, BAG …958703, daarna de hoek Turfsingel 45; even kant (west) 14, 16. De gevels van 14 en 16 kijken naar het oosten, die van Turfsingel 45 naar de singel (zuidoost).

## Standpunten

```standpunten
1 mapillary:2621962758112127
2 mapillary:968776330553828
3 mapillary:3026138687711257
4 foto:panden/turfstraat-3/ref/c45p.jpg campos=242.0,1.6,-224.0 look=233.9,3.6,-212.7 fov=63
```
Standpunt 4: Commons-foto 3:4 op een grijze 4:3-achtergrond gezet (verify-pand rekt anders).

## BAG ↔ gevels
| Knoop | BAG | Gevel | Breedte | Bron |
|---|---|---|---|---|
| `t14-voor` | 0014100010927620 (Turfstraat 14, 1850) | lage crème rij, pannendak, deur en drie ramen | 9,08 m | Mapillary 5531550653582649 (schuin); asverdeling geschat |
| `t16-voor` | 0014100010934614 (Turfstraat 16, 1850) | crème, rode deur aan de noordkant, drie ramen, pannendak | 9,22 m | Mapillary 2621962758112127 (deur), 968776330553828; ramen geschat |
| `t45-voor` | 0014100010906521 (Turfsingel 45, 1750) | klokgevel, blauwgrijs benedenhuis met vijf assen, crème kozijnomlijsting, kroonlijst, crème klokgevel met twee ramen | 9,10 m | Commons 'Groningen Turfsingel 45.JPG' (frontaal, bewolkt; coördinaten kloppen met het pand; CC BY-SA 3.0 nl, CWKramer) |

**Niet gebakken (geen bruikbare frontale foto, alleen schuin in schaduw langs de straat):** Turfstraat 11 (0014100010916156), 13/15 (0014100010948879) en BAG 0014100010958703 (1923, 10,4 m, geen adres). Mapillary 3869090369793803 en 133484458819618 uit de triage tonen deze panden niet (de eerste kijkt langs een andere straat, de tweede is Turfsingel-wegdek). Turfsingel 47 was al gebakken (turfsingel-6).

## Gemeten kleuren (`scripts/fotokleur.mjs`)
| Onderdeel | Foto | Meetvak | Modus | wb/wit | hex in script |
|---|---|---|---|---|---|
| 14/16 crème muur | Mapillary 5531550653582649 | 1828,800,120,110 | `--zon --wit` op kozijnvak 1800,766,60,12 | wit vak ligt in de schaduw/onderkant: anker onbetrouwbaar | **#fff4c9**, **geschat**: fotokleur meldt klemmen (muur lichter dan het anker); in de spelzon #dfd5ba |
| 14/16 dak | Mapillary 968776330553828 | 120,300,120,80 | `--zon` | geen | **#917b78** (geschat: vak bevat ook voegen/lichte pan) |
| 16 deur | Mapillary 2621962758112127 | 1988,620,40,140 | `--zon` | geen | meting #371f26 te donker (deur in de schaduw van de nis): gebruikt **#9c1f2c**, **geschat** (rood zoals op de foto) |
| 45 blauwgrijs benedenhuis | Commons c45 (1920×2560) | 490,1380,60,200 | `--bewolkt` | geen (kozijn is crème, geen wit) | **#8b9095** (geschat, bewolkt) |
| 45 plint | idem | 300,1760,170,60 | `--bewolkt` | geen | **#5d6064** (geschat) |
| 45 klokgevel | idem | 700,560,260,100 | `--bewolkt` | geen | **#d2d3d3** (20 % overbelicht: geschat) |
| 45 dak | idem | 400,940,140,120 | `--bewolkt` | geen | **#787b7c** (geschat) |
Niet gemeten: kozijnkleuren (crème #ddd6c0/#e6e0cc, donkergroen/zwart), glas, ijzerwerk.
Let op: in het schaduwdeel (11, 13/15, 958703) is geen wit kozijn in dezelfde schaduw beschikbaar: daarom niet gebakken.

## Gezien vs geschat
**Gezien:** Turfsingel 45 (assen, hoogtes, klokgevel, kleuren), rode deur en crème muur van 16, crème rij van 14.
**Geschat:** asverdeling en ramen van 14 en 16, alle daken en hoogtes uit de BAG, deurkleur 16, alle kleuren behalve de metingen hierboven (zie 'geschat' in de tabel).
