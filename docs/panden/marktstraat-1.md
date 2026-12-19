# Marktstraat, plak 1

Script `scripts/bake/marktstraat-1.mjs` → `public/models/marktstraat-1.glb`.

```standpunten
1 mapillary:491560672179310
2 mapillary:537164057278186
3 mapillary:112987837527033
4 mapillary:4082290391854915
5 mapillary:3028268237404324
```

Alle standpunten zijn Mapillary van 2020-03-19 (één rit, CC BY-SA 4.0). De SfM-poses liggen enkele meters/graden naast; standpunt 3 is het minst nauwkeurig.

## BAG ↔ gevel

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `ne20-w` | 0014100010937697 (Nieuwe Ebbingestraat 20/20a, 1928, 13,95 m), west, 7,05 m | hoekpand van donkerbruine baksteen, witte pleisterbenedenverdieping met zwarte plint; winkelpui **Fig & Olive** (delicatessen · patisserie): dubbele deur, etalage rechts, witte fascia met teal ronde letters en vierkant uithangbord | gezien (491560672179310, 751253505561582): indeling, kleuren, naam. Verdiepingshoogtes geschat (bovenkant niet in beeld) |
| `ne20-n` | idem, noordzijde 2,5 m | één raamas per verdieping, nis en etalageraam beneden | gezien (491560672179310, schuin); maten geschat |
| `ne20-ne`, `ne20-o` | idem, 4,5 m en 8,9 m | bakstenen bovenbouw met witte winkelverdieping | alleen schuin gezien (112987837527033); het erkerrondje van de foto is niet nagebouwd; indeling geschat |
| `ne22-voor` | 0014100010952017 (Nieuwe Ebbingestraat 22, Mandi Huis, 1650, 9,9 m), 8,8 m | wit geschilderd, twee lagen, overstekende goot, oranje pannendak, donkergroene kozijnen met ruitjes in de bovenlichten | gezien (112987837527033, schuin); indeling begane grond geschat; opschrift Mandi Huis (OSM) niet gezien en niet gebouwd |
| `m1-voor` | 0014100022186255 (Marktstraat 1a-1d, gem. monument, 1915), 8,8 m | rode baksteen, witte lijsten, balkon met witte balustrade op de eerste verdieping, boogramen beneden, getrapte topgevel | gezien (537164057278186, 112987837527033). De BAG-hoogte (7,9 m) is lager dan wat de foto toont: model ~12 m, geschat |
| `m3-voor` | 0014100010909588 (Marktstraat 3/3a, 1915), 8,1 m | donkerbruine baksteen, drie assen boogramen, witte lijsten, zwarte goot | gezien (537164057278186, 3028268237404324); bovenste verdieping geschat |
| `m5-voor` | 0014100010952018 (Marktstraat 5, 1870), 5,6 m | donkerbruin, twee assen boogramen, zwarte voordeur met witte lijst rechts | gezien (3028268237404324, 4082290391854915) |

**Niet gebakken:** Marktstraat 8/8a-8e (0014100010923635): geen foto in de straatref-index en niet zichtbaar in de beschikbare Mapillary-beelden (zuidwand, niet in beeld). Opnieuw proberen zodra er een beeld van de even kant bij komt.
Marktstraat 2 (0014100010909590, zelfde 1928-blok als nr 20) is geen onderdeel van deze plak en niet gebakken; de geheel gelijkende gevel loopt daar door.

## Bronnen

Referenties lokaal in `.cache/panden/marktstraat-1/ref/` (niet in git, niet in het spel).

| Beeld | Gebruikt voor | Licentie |
|---|---|---|
| Mapillary 491560672179310, 751253505561582, 287778739662960 (2020-03-19) | ne20 | CC BY-SA 4.0 |
| Mapillary 112987837527033 (2020-03-19) | ne20 (zij), ne22, m1 | CC BY-SA 4.0 |
| Mapillary 537164057278186, 3028268237404324, 4082290391854915 (2020-03-19) | m1, m3, m5, straatdek | CC BY-SA 4.0 |

Wikimedia Commons: geen bruikbare foto voor deze panden. Opschrift Fig & Olive: gezien op de foto's van 2020; de huidige exploitant is niet gecontroleerd (OSM noemt op dit adres Pantopolion, shop=convenience).

## Straatdek (docs/straatdek.md)

`Marktstraat: { rijbaan: 'asfalt', stoep: 'tegel' }` en `'Nieuwe Ebbingestraat': { rijbaan: 'asfalt', stoep: 'klinkerWarm' }` (`src/lib/streetProfiles.js`; verwachting in `tests/groundSurface.test.js`). Gezien: grijs asfalt, smalle stoep van grijze tegels met granietband en goot (Marktstraat), brede roodoranje klinkerstoep bij de hoek met de Nieuwe Ebbingestraat. Er is geen rijbaanmarkering te zien.

## Rondes

Kosten: 11 485 driehoeken (schrijnwerk 6480, neon 613), 183 kB, geen extra draw calls.
- **Ronde 1** (`ronde1/`): eerste versie; ligging en volumes goed, baksteen te licht/roze, rechthoekige ramen, winkelpui Fig & Olive nog zonder oostzijden.
- **Ronde 2** (`ronde2/`): boogramen m1/m3/m5, hoekpand aan oost- en zuidzijde bijgebouwd, standpunt 5 toegevoegd.
- **Ronde 3** (`ronde3/`, standpunten 1, 2, 5): bakstenen warmer/donkerder, donkere kozijnen op 1a, lijsten per verdieping, straatdek Marktstraat (grijze tegel) en Nieuwe Ebbingestraat (klinkers). Het hoekpand en de wand 1a–5 komen globaal overeen.
- Open: erker/ronde hoek van nr 20, de zwarte goten en dakkapellen, de tweede verdieping van nr 1a (hoogte geschat), leien-/pannendaken van de buren, Mandi Huis-opschrift. Verschil zit verder vooral in geparkeerde auto's, fietsen en bomen. Drie rondes gedaan (niet meer).
