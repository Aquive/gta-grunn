# Winterstad / kerstmarkt (Grote Markt)

**Wat is echt (bronnen: openbare evenementenpagina's, geraadpleegd 2026-12-18; alleen feiten, geen beeld of logo's):**
- *Winterstad* (reuzenrad, ijsbaan, kerstmarkt) staat op de **Grote Markt**, 27 november 2026 t/m 3 januari 2027, dagelijks 11:00-21:00 (ijsbaan tot 22:00). Pagina's: discovergroningen.com (Wintergoud/Winterstad), groningencityclub.nl (Wintergoud en Winterstad), wintergoud.nl.
- *WinterWelVaart* (historische boten en markt aan de Hoge/Lage der A en Vismarkt): vr 11 t/m zo 13 december 2026. Niet nagebouwd (backlog).

**In het spel:** `src/kerstmarkt.js` + `src/lib/kerstmarkt.js`, speldatum 27 nov t/m 3 jan (`kerstmarktSeason`), open 11-21 u (mensen en kramen bemand), lichtjes en gloed 's avonds. `?kerstmarkt=1` altijd, `?kerstmarkt=0` uit.
**Gezien vs geschat:** periode, plek (Grote Markt), reuzenrad, ijsbaan, kerstmarkt = gezien (bronnen); de exacte opstelling (51 kramen, tunnel, kersttoren) is die van Leuven op de Grote Markt gelegd (ligging door een zoekscript gekozen: vrij van gebouwen/wegen/bomen) = geschat; kraamtitels (Oliebollen, Glühwein, Groninger koek, Chocolademelk, Kaarsen, Kerstballen) zijn een Groninger invulling op de Leuvense modellen (Waren0-5).
**Assets:** `public/models/leuven/Kerstmarkt.glb` (2,8 MB: gweld, gededupliceerd, simplify 0,6, gequantiseerd met gltf-transform; het origineel was 5,6 MB) = eigen Blender-modellen van leuven.site (`cities/leuven/bake/kerstmarkt.py`), MIT (LICENSES.md van leuven.site: "original Blender models ... under the project's MIT license"; opschriften en lichtjes worden lokaal getekend). Geen geluid overgenomen.
**Spawn:** `?x=121&z=78&h=-1.57&kerstmarkt=1&time=21:00` (lichttunnel met het rad erachter), `?x=83&z=78` onder het rad.
