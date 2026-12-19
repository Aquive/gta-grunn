# Pelsterstraat, plak 1

Script `scripts/bake/pelsterstraat-1.mjs` → `public/models/pelsterstraat-1.glb`.

```standpunten
1 foto:panden/pelsterstraat-1/ref/c-ps2.jpg campos=-27.0,1.6,259.5 look=-19.5,4.0,251.5 fov=70
2 foto:panden/pelsterstraat-1/ref/c-ps4-43.jpg campos=-21.4,1.6,270.7 look=-16.4,4.2,262.3 fov=68
```

Standpunt 1 = Pelsterstraat 2 (zes traveeën), standpunt 2 = Pelsterstraat 4 met het Etos-pand ernaast en nr 2 in de verte.

## BAG ↔ gevel

Plakopdracht: Vismarkt 20 (0014100010933687) en 0014100010919561 (= Vismarkt 18) zijn al gebakken in `vismarkt-12-24` / `vismarkt-33-41` (Vismarkt 20 incl. zijgevel aan de Pelsterstraat). Pelsterstraat 1 hoort bij BAG 0014100010938882 (Vismarkt 22/24, ook al gebakken).

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `pe2-voor` | 0014100010958877 (Pelsterstraat 2) | rode baksteen, zes traveeën witte schuiframen, ronde ontlastingsboogjes, witte kroonlijst, donker schilddak, deur met witte omlijsting in travee 4 | gezien (Commons Pelsterstraat 2, 2010); dakramen, schoorsteen en leien-plint geschat/weggelaten |
| `pe-etos-voor` | idem (2-1/2a-2c) | smal zwart pand, wit uitbouwtje, Etos op de begane grond | gezien links op Pelsterstraat 4 (2010); breedte 2,4 m geschat; Etos-opschrift volgens foto 2010 (huidige zaak niet gecontroleerd) |
| `pe4-voor` | idem (Pelsterstraat 4, RCE 18656) | hoekpand, drie traveeën, drie lagen onder kroonlijst, stoep met hek en kelderramen | gezien (Commons Pelsterstraat 4, 2010); breedte 5,0 m en hoogtes uit de foto geschat |
| `pe4-zij` | idem | zwart geteerde zijgevel langs het steegje | gezien rechts op dezelfde foto; indeling geschat |

**Niet gebakken (geen bruikbare foto: Mapillary heeft geen beeld in dit deel van de Pelsterstraat, Commons geen foto's van deze nummers):** Pelsterstraat 1-1 (0014100010916234), 5a-7 (0014100010930341, gemeentelijk monument) en 8a-10c (0014100040038467).

## Bronnen

Referenties lokaal in `.cache/panden/pelsterstraat-1/ref/` (niet in git, niet in het spel).

| Beeld | Gebruikt voor | Licentie |
|---|---|---|
| Commons 'Groningen Pelsterstraat 2.JPG' (CWKramer, 2010-10-15) | nr 2, stoep | CC BY-SA 3.0 nl |
| Commons 'Groningen Pelsterstraat 4.JPG' (CWKramer, 2010-10-15) | nr 4, Etos, zijgevel, straatdek | CC BY-SA 3.0 nl |
| RCE-omschrijving 18655 (nr 2), 18656 (nr 4) | traveeën, kroonlijst, hek | n.v.t. |

## Straatdek

Zie `docs/straatdek.md` (Pelsterstraat): profiel `Pelsterstraat: { stoep: 'klinkerWarm' }`, rijbaan asfalt met rood fietsstrookje (BGT).

## Rondes

Kosten: 5431 driehoeken (schrijnwerk 2856, baksteen 1426), 91 kB, geen extra draw calls.
- **Ronde 1** (`ronde1/`): eerste versie; camera te dichtbij en gekanteld, kon niet vergeleken worden.
- **Ronde 2** (`ronde2/`): standpunten verschoven; baksteen donkerder; nr 2 klopt in indeling; standpunt 2 keek nog te ver.
- **Ronde 3** (`ronde3/`): standpunt 2 goed; kroonlijsten vereenvoudigd (minder gestreept).
- **Ronde 4** (`ronde4/`, alleen standpunt 2): baksteen nr 4 donkerder, Etos-uitbouw grijzer. Open: dakramen en schoorsteen nr 2, kleine bovenramen nr 4, zijmuur nr 4 niet vergeleken (staat achter de buurman).
