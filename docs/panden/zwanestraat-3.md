# Zwanestraat, plak 3: nr. 1-1, 1, 3, 5, 7 (noordkant) en 2-2, 2-3 (zuidkant)

Gebakken volgens `docs/panden.md`: `scripts/bake/zwanestraat-3.mjs` (hulpjes `zwanestraatKit.mjs`, `gevelFoto.mjs`) →
`public/models/zwanestraat-3.glb`: acht gevelknopen op zeven BAG-panden (1-1 met een zuid- en een oostgevel).

## Standpunten

```standpunten
1 foto:panden/zwanestraat-3/ref/c-11-43.jpg campos=-80.0,1.8,85.5 look=-91.0,5.0,84.0 fov=62
```

Draai met `--extra "&date=2026-03-04"`. Foto gepad naar 4:3 (`.cache/panden/zwanestraat-3/ref/`, niet in git).

## BAG ↔ gevels

| Knoop | BAG | Gevel | Breedte | Gezien / geschat |
|---|---|---|---|---|
| `z11-voor` | 0014100010927604 (1-1; 1891, gem. monument 'Oude Boteringestraat 2 en Zwanestraat 1') | hoekpand, zuidgevel: zandkleurig stuc, 4 assen met rode kozijnen, zwartgranieten hoekpui (2017 EXPO, OSM 2025 Salsa Shop) | 10,11 m | **gezien** schuin: Commons 56998679 (2017-02-12); assen/hoogtes geschat |
| `z11-oost` | idem | oostgevel met topgevel '1891', twee boogvensters, waaier, drie assen | 7,84 m | **gezien** (zelfde foto, ~35° gedraaid) |
| `z1-voor` | 0014100010951530 (1; 1850, kantoor, zelfde monument) | zelfde stuclijn, 4 assen, balkon + dakkapel links | 10,73 m | **gezien** grazend (lange linkergevel van dezelfde foto); balkon/dakkapel geschat |
| `z3-voor` | 0014100010955909 (3; 1880, eclecticisme; bar de Prins) | smal, 2 assen donkere baksteen, trapgevel | 4,43 m | **geschat** (geen foto) |
| `z5-voor` | 0014100010948867 (5; 1915; One More Chapter) | 2 assen baksteen, witte kozijnen, groene fascia | 5,55 m | **geschat** |
| `z7-voor` | 0014100010944415 (7; 1915; Kosa Dome) | gepleisterd, 2 assen, zwarte fascia | 5,10 m | **geschat** |
| `z22-voor` | 0014100010934627 (2-2; 1940; Cooking Life) | wederopbouwblok, baksteen, 2 assen | 6,31 m | **geschat** |
| `z23-voor` | 0014100010934626 (2-3; 1940; Cosmé) | idem, donkerder baksteen | 5,81 m | **geschat** |

Spawn-URL's: `?x=-93&z=95&h=1.7&fresh=1` (1-1), `-102/99` (1), `-110/102` (3), `-114/104` (5), `-119/107` (7), `-110/111` (2-2), `-116/114` (2-3), of de `?campos=`-URL uit het standpuntenblok.
Correctie op de straatref: 1-1 is niet het donkerrode Douglas-pand (dat is Guldenstraat 42-1, BAG 940681, zuidkant) maar het zandkleurige neo-renaissance hoekpand.

## Opschriften

| Pand | Naam | Bron | Besluit |
|---|---|---|---|
| 1-1 | Salsa Shop | OSM 2025-10; foto 2017: EXPO | OSM wint; amberkleurige letters op zwartgranieten fascia (huisstijl geschat) |
| 3 | de Prins | OSM 2024 | goud op donkere fascia, geschat |
| 5 | One More Chapter | OSM 2025 | crème op donkergroen, geschat |
| 7 | Kosa Dome | OSM | wit op zwart, geschat |
| 2-2, 2-3 | Cooking Life, Cosmé | OSM 2026 | `merkBord`, kleur geschat |

## Bronnen (alleen vorm-/kleurreferentie, niet in git)
Commons 56998679 (Hardscarf, CC BY-SA 4.0, 2017-02-12); RCE 20092424-26 (1977, alleen gekeken); OSM (ODbL). Er staat geen Mapillary-beeld in de straat zelf (voetgangersstraat); de Guldenstraat-beelden tonen alleen het hoekpand van ver.

## Rondes
Ronde 1: zwartgranieten band dekte de etalage af (nu plint/pijlers/fascia), glas dubbel getekend, vensters van 2-2 buiten de wand, camera te ver naar het zuiden. Ronde 2 (standpunt 1): structuur en hoekpui kloppen met de foto; hoekstroken tegen de uitstekende BAG-schilhoek.
Open: 3, 5, 7, 2-2, 2-3 volledig geschat; kleuren van de rij 1-1/1 in schaduw lichter dan op de foto; 1977-balkon op 1 niet gecontroleerd.

Kosten: ~11,2k driehoeken (neon 1,8k), 192 kB, +0 draw calls. glb-coplanar zie rapport. Straatdek ongewijzigd.
