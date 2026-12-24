# fix-boot-figuur — speler zweeft/staat "op het water" bij zelf varen

Branch `wt/boot-figuur` (worktree `../gta-grun-wt-boot-figuur`). Niet gemerged/gepusht.

## Oorzaak (twee samenhangende fouten)

1. **Zoolprofiel in wereldcoördinaten** (`src/character.js`, `animatedMinY`/`createGroundProfile`, sinds 41de8de, 2026-10-09).
   Het profiel (per clip 48 skinning-scans, daarna gecachet) mat het laagste punt van de huid via `node.matrixWorld`,
   dus inclusief de hoogte van de spelergroep. Lift = `max(0, -minY)`. Op straat (groep op y ≥ 0) viel dat weg (lift 0),
   maar wordt het profiel berekend terwijl de groep op het dek staat (y ≈ −1,64, bv. met `?boat=1` of na instappen
   voordat een clip zijn profiel had), dan wordt de lift ≈ 1,64 m en blijft die voor altijd in de cache staan →
   `modelRoot.position.y = baseModelY + 1,64`. Dat is de 1,65 m die de hoofdsessie mat; omdat het per clip en per
   moment van berekenen verschilt, "verschoof" de meting na wisselen naar lopen.
   Fix: meten in het assenstelsel van de ouder (`parent.matrixWorld⁻¹ · node.matrixWorld`).
   Neveneffect: op verhoogde plekken (straat > 0) krijgt de figuur nu ook de kleine zoolcorrectie die er altijd al
   bedoeld was (een paar mm–cm), i.p.v. 0.

2. **Grond-uitsparing tekent over de figuur** (`src/world.js` depthCutter, renderOrder −3). De vuller schrijft diepte
   op GROUND-hoogte (y ≈ 0) over de gracht; alles in het grachtgat moet dus vóór die vuller tekenen (RO_SUNKEN = −5),
   zoals water, kades en het bootje al doen. De speler (renderOrder 0) tekende erna → alleen het deel boven y ≈ 0
   (het hoofd) haalde de dieptetest. Vanuit de achtervolgcamera zie je dan alleen een hoofdje dat "op het water" ver
   vóór de console lijkt te drijven. Na fix 1 alléén was precies dat het beeld (controleshot: alleen zwarte haardos
   op het water, met `group.visible=false` weg).
   Fix: `character.setRenderOrder(ro)` (traverse, ook geneste FBX-groepen — hun renderOrder is de groupOrder van hun
   kinderen; opnieuw toegepast na het laden van het model), doorgegeven via `player.js` (`onFoot.setRenderOrder`), en
   in `main.js` vóór `onFoot.update`: `RO_SUNKEN` zolang `onFoot.active && boten.driving`, anders 0.

Was het al vóór 2026-12-24 zo? Ja: fout 1 bestaat sinds de eerste versie van character.js; fout 2 sinds zelf varen
(36c0b25/904d5c3, 2026-12-18). 18ff4b6 (HELM_BACK) veranderde niets aan de hoogte.

## Gewijzigd
- `src/character.js`: `animatedMinY` in ouder-assenstelsel; `createGroundProfile` geëxporteerd; `setRenderOrder`.
- `src/player.js`: `setRenderOrder` doorgeven.
- `src/main.js`: import `RO_SUNKEN`, één regel vóór `onFoot.update(pose, dt)`.
- `tests/character.test.js`: test met een SkinnedMesh in een groep op y = 0 / −1,64 / 3,2 (met draaiing) → lift
  steeds 0,103 m. Faalt zonder fix met 1,743 (precies +1,64).

## Controle
- Browser (`?fresh=1&x=-177.8&z=836.8&h=0&boat=1&time=12:00&debug=1`, GPU): groep y −1,639, laagste zool −1,636
  (lift 3 mm). Shots achter + iets gedraaid: figuur staat op het dek, achter de console, heel zichtbaar.
- `npx vitest run tests/character.test.js`: 5/5. Volledige suite (via browserlock): 347 bestanden, 3909 tests groen.

## Open / zorgpunten
- Ook ándere figuren in het grachtgat (bv. passagiers op rondvaartboten, als die ooit SkinnedMesh/normale meshes
  met renderOrder 0 worden) lopen tegen dezelfde uitsparing aan: alles onder GROUND in de gracht hoort RO_SUNKEN.
- Tijdens de overgang aan/van boord (`boat.transfer`) staat de figuur al op RO_SUNKEN; op de kade boven y=0 is dat
  onschuldig (eerder tekenen, diepte blijft correct).
- Te testen: http://localhost:5173/?fresh=1&x=-177.8&z=836.8&h=0&boat=1&time=12:00 (meteen aan boord) en ook E bij een
  steiger, daarna uitstappen en lopen (toets 1): figuur hoort op straat niet te zweven of te zakken.
