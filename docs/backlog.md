# Backlog GTA Grunn

Alles wat de gebruiker zegt komt hier eerst op (gemarkeerd met **[G]**), plus eigen ideeën en zorgpunten uit
agentrapporten. Oppakken van **licht naar zwaar**: eerst alles uit *Licht*, dan *Middel*, dan *Zwaar*; binnen een
groep gaan [G]-punten voor. Afgerond → weghalen (git bewaart de geschiedenis).

Zwaarte: **Licht** = één bestand / constante / kleine fix (Haiku/Sonnet, < ~15 min) · **Middel** = feature of fix
over een paar bestanden (Sonnet) · **Zwaar** = nieuw systeem, rendering-architectuur, hele stad (Opus).

## Lopend
- [ ] **[G]** Itereren gaat te traag: procesoptimalisatie (land.sh/new-wt.sh, snellere smoke, laadtijd 13,5 s omlaag, kleinere taken).
- [ ] **[G]** Z-fighting in het centrum bij de spawn (wt/zf2).
- [ ] **[G]** Uniform straatprofiel uit BGT voor alle straten: één textuur per plek, Oosterstraat/Brugstraat e.d. (wt/profiel).
- [ ] **[G]** Bushokjes globaal goed geplaatst + haltebord met plaat aan beide kanten van de paal (wt/abri2).

## Licht
- [ ] **[G]** Verlichte ramen hebben allemaal dezelfde kleur: variatie per pand/raam (warm wit, geel, oranje, koel wit/tv-blauw, gedimd).
- [ ] Jongens: donkerblond oogt lichtbruin (één kleur in `CELL_OVERRIDES`); geparkeerde auto deels voor de spawn-view.
- [ ] BGT: gebakken klinkers te rood (`src/groundMaterials.js`) — mogelijk opgelost door het straatprofiel.
- [ ] `fetch-commons.mjs` herschrijft `public/references/commons.json` en `docs/references/commons-overzicht.md`: nagaan of de nieuwe versie mee moet.
- [ ] HUD-melding als `safe()` (src/lib/guard.js) een onderdeel uitschakelt (nu alleen console).
- [ ] `facadegen.js` gebruikt een eigen kopie van de raamdrempel-formule i.p.v. `WINDOW_GATE_GLSL`.
- [ ] Bussen zonder gloeiende koplampjes; lichtvlek koplampen zonder mist-demping.
- [ ] Screenshot-spot `kaart-hoogkerk` controleren.
- [ ] Meshes met per-vertex-offsets (zoals abri `posterQuads.start`) moeten `geometry.userData.lifted`/`noLift` zetten: nalopen bij nieuwe meshes.
- [ ] Stadhuis: botsing voor bordes en trap.
- [ ] Missies kiezen soms corridorstraten → erg lange ritten; afstand begrenzen.

## Middel
- [ ] Verkeer: `agents.some()` (10 m-check) in `relocate` is O(n) per poging; auto's klonteren op korte tertiary-kanten; Hoendiep ~35% rustiger (`CAR_SPACING`/`CAP_FILL`).
- [ ] Fietsers en bussen volgen de nachtdichtheid niet.
- [ ] Lichtvlek koplampen zweeft/snijdt op hellingen (plat vlak op 4 cm).
- [ ] Hoogte verkeersauto's per carrosserie (nu één wielmaat).
- [ ] Voetgangers: hoekig lang haar, benen door de rok, wielen kinderwagen/rollator draaien niet.
- [ ] Groepjes voetgangers: volgers (kind, partner, hond) aanrijdbaar en niet in gevels.
- [ ] Studentenverenigingen: drink-animatie, dubbele deur Dizkartes, bierfiets met botsing.
- [ ] Verkeer en voetgangers reageren op paard, terrassen en bierfiets.
- [ ] Gevelstijl uit Mapillary maakt het centrum te grauw/donker: warmer/lichter kalibreren, foute kleuren filteren.
- [ ] Corridor Hoendiep: LOD-sprong op 450 m en tegelgrenzen; blokkige struikvlakken Hoogkerk; lichte erfvlekken.
- [ ] Boerderijen en schuren in de corridor een eigen uiterlijk.
- [ ] Kades: beweegbare bruggen begrensd op 1,5 m (AHN 2,2–2,5 m), Laan 1940-1945 op 4 m; panden aan bruggenhoofden ~1 m in de oprit; landhoofden Herebrug; contextring-water op oud peil; boezempeil NAP −0,93 m is een aanname.
- [ ] Herestraat 50–58 fps overdag: meten en zo nodig optimaliseren.
- [ ] `WEBGL_multi_draw` ontbreekt in sommige browsers (bomen 1 draw call per boom): testen in Safari/Firefox.

## Zwaar
- [ ] Bomen: echte impostor i.p.v. zichtbare overgang op 120 m; bladkaartjes van dichtbij plat.
- [ ] Schaduwen bij lage zon (nu ondergrens 11°); seizoenen/weer koppelen aan zonsop- en ondergang.
- [ ] Props/borden/geveldetails per tegel cullen.
- [ ] Echt streamen van tegels; buildings.bin 10 MB verkleinen.
- [ ] Eindreview van de hele branch (Opus) en afronden van fase 1.

## Vragen aan de gebruiker
- Mapillary-licentie (CC BY-SA): mogen afgeleide gevelkleuren/foto's mee in de publieke versie?
- Publiceren op GitHub Pages: repo en toestemming om te pushen.
- Ondertitel "Stad in de steigers" op het titelscherm vervangen?
- Busbaanmarkering: rood asfalt / "BUS" op de weg?
- Pakhuizen (B04) en gasthuizen (B15) worden nu gegenereerd, tegen §5 van het geveldocument in: akkoord?
- Verkeersplan: rijdt verkeer via Prinsenstraat → Herestraat → Raamstraat terwijl dat in het echt niet kan?
