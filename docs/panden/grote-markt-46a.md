# Grote Markt 46a (ijssalon)

Gebakken model volgens `docs/panden.md`; script `scripts/bake/gm-oost1.mjs` → `public/models/gm-oost1.glb`, knoop `gm46a-voor`. BAG 0014100010930335, gemeentelijk monument (Eclecticisme), gevel 5,16 m.

## Bronnen

| Bron | Licentie | Datum | Kijkrichting | Gebruikt voor |
|---|---|---|---|---|
| [Commons 56998061](https://commons.wikimedia.org/?curid=56998061) (Hardscarf) | CC BY-SA 4.0 | 2017-02-12 | frontaal; van 46a is alleen de linker ~2 m zichtbaar | vensterhoogtes, hoekblokken, lijsten, rolluik, reclamebalk, kleur |

**Gezien:** wit/crème pleisterwerk, hoekblokken (bossage), twee verdiepingen met schuiframen in donkere kozijnen, waterlijst en kroonlijst op dezelfde hoogte als de gevelkap van nr. 45 (~10,6 m), rolluik met witte reclamebalk.

**Geschat (de foto toont alleen de linkerhelft):** het tweede venster en de rechterhelft (gespiegeld, dus twee assen); de tekst op de reclamebalk (weggelaten); dieptes van de lijsten; rolluikkleur. De BAG-hoogte (10,9 m) komt overeen met de foto.

**Dak:** geen eigen dakvlak boven de kroonlijst (de foto toont daar niets); de BAG-schil wijkt onder de lijst (`fitShells`).

## Standpunten

Zie `grote-markt-oost1.md` (standpunt 3, rechts in beeld). Spawn: `http://localhost:5173/?x=43&z=142&h=2.76`.

**Materiaal:** al het wit/crème pleisterwerk (muur, hoekblokken, lijsten) is `pleister` (override in `placements.json` op `gm46a-voor`, in `gm-oost1.mjs` `mat('pleister')`).
