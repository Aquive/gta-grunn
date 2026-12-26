# Turfsingel, plak 4

Script `scripts/bake/turfsingel-4.mjs` → `public/models/turfsingel-4.glb`: zes gevelknopen op zes BAG-panden (24, 28, 25, 36, 27, 29), met `huisKit.mjs`.

Zes gevelknopen (7.036 driehoeken, 120 kB, glb-coplanar 4,1 m², +0 draw calls). Geen van de BAG-id's was eerder gebakken.

## BAG ↔ gevels
| Knoop | BAG | Pand | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `t24-voor` | 0014100010952033 | Turfsingel 24/26, rijksmonument 18707 | 9,55 m | gezien (Commons frontaal): baksteen, bolle kroonlijst, klokgevel-dakkapel, trap, kelderramen. Geschat: roeden, dakhelling, schoorstenen |
| `t28-voor` | 0014100010935144 | Turfsingel 28 (21 appartementen, 1915) | 10,2 m | alleen als buurpand gezien: geheel geschat (assen, ramen, hoogte) |
| `t25-voor` | 0014100010927590 | Turfsingel 25 (1937) | 6,3 m | niet apart gezien: zusterpand van 27, geschat |
| `t36-voor` | 0014100010930487 | Turfsingel 36 (1966) | 22,2 m | gezien schuin: blokvormig, vensterrijen; aantal en plaats geschat. De oostkant (BAG-gevel 11,7 m) niet gemodelleerd |
| `t27-voor` | 0014100010927591 | Turfsingel 27 (1937) | 6,1 m | gezien (Mapillary schuin): boogpoort, donkere stenen blokken, ramenrijen; aantal ramen geschat |
| `t29-voor` | 0014100010955894 | Turfsingel 29, rijksmonument 18704 | 10,0 m | gezien schuin (Commons): twee omlijste ingangen. BAG-hoogte 4,07 m klopt niet met de foto (eave 7,4 m gekozen) |

Kijkrichting: 24/28/36 kijken naar het zuiden, 25/27/29 naar het noorden (links = oost).

## Gemeten kleuren (hex · foto · vak · wb)
| Pand | Hex | Foto | Vak (px) | Methode |
|---|---|---|---|---|
| 24 baksteen | #73524b | Commons 11419438 (zon, 2010-09) | 346,1018,86,326 | `--zon`, geen wb |
| 24 plint | #7d8389 | Mapillary 519638429043606 (2020-06, bewolkt) | 1673,724,159,50 | geschat (bewolkt); 2010: lichtblauw, overbelicht |
| 24 wit (dakkapel/lijst) | #e6e2d4 | idem | 691,557,48,250 | geschat (clipt) |
| 25 en 27 baksteen | #8b7772 | Mapillary 954948521944238 (2020-06, gevel in schaduw) | 1839,165,234,289 | `--schaduw --wb 1296,454,62,193` (witte gevel nr. 29, zelfde schaduw); 25 = 27 (geschat). Foto oogt roder dan de meting; niet bijgesteld |
| 28 baksteen | #665558 | geen bruikbaar vak | – | geschat (meting #868485 raakte raam/lucht en is verworpen) |
| 29 stuc | #b7b4ad | Commons 11701135 (bewolkt) | 614,288,115,480 | `--bewolkt`, geschat |
| 36 baksteen | #826c61 | Mapillary 2881472875503191 (bewolkt) | 1503,230,90,340 | `--bewolkt`, geschat. De zonmeting #6d594f (395422374838799) bleek de oostbuur van 38/40 en is verworpen |

## Bronnen (alleen vorm/kleur; `.cache`, niet in git)
Wikimedia Commons: *20100906 Turfsingel 24-26 Groningen NL.jpg* (CC BY-SA 3.0, 2010-09-06), *Groningen Turfsingel 29.JPG* (CC BY-SA 3.0 nl, 2010). Coördinaten gecontroleerd (Groningen, 53,222 N 6,567 E).
Mapillary (CC BY-SA 4.0, 2020): 954948521944238, 519638429043606, 1273786263023147, 317412066410589, 2881472875503191, 395422374838799, 504990054033999, 955406311957561.

## Rondes
Ronde 1: drie shots. Verbetering (alleen VORM): klokgevel van 24 was een smalle spijker (neck/waist) en de nok te laag → dakkapel als rechthoek + klokkap, nok 7,9 m. Verder niet bijgesteld.
Open: 24 dakkapel nog smaller/lager dan de foto; kleur 27 mauve t.o.v. de foto (meting is gevolgd); 28 en 25 geschat; geen naamborden (woonhuizen).

Spawn (in referentielicht `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`): `?campos=32.45,2.2,-333.7&look=39.05,4.4,-349.3&fov=36` (24, 28 rechts), `?campos=40.0,1.75,-305.0&look=49.6,2.4,-302.3&fov=53` (25, 27, 29), `?campos=52.4,1.9,-341.0&look=43.2,1.8,-344.8&fov=53` (24, 28 schuin).

## Standpunten

```standpunten
1 foto:panden/turfsingel-4/ref/c24-43.jpg campos=32.45,2.2,-333.7 look=39.05,4.4,-349.3 fov=36
2 mapillary:954948521944238
3 mapillary:519638429043606
```

## Herijking schaduwmuren (2026-12-26, fix-herijk)
| pand | oud | nieuw | meting |
|---|---|---|---|
| 25 en 27 baksteen | #8b7772 | **#7d685f** | Mapillary 954948521944238, vak 1839,165,234,289 `--schaduw --wit 1296,454,62,193` (witte gevel nr. 29, zelfde schaduw) |

GLB opnieuw gebakken.
