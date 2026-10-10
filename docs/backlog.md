# Backlog GTA Grunn

Eigen ideeën en gevonden tekortkomingen (uit agentrapporten en tests). Bovenaan = eerst. Afgerond → weghalen
(de git-geschiedenis bewaart het). Vragen aan de gebruiker staan apart onderaan.

## Nu (klein, duidelijk)
- [ ] Meshes die per-vertex-offsets bewaren (zoals abri `posterQuads.start`) moeten `geometry.userData.lifted` of `userData.noLift` zetten; liftMesh deelt driehoeken op bij opritten.
- [ ] Halte "Hoofdstation" heeft geen weg binnen 30 m (valt terug op de OSM-rotatie).
- [ ] Screenshot-spot `kaart-hoogkerk`: fix gemerged, nog visueel controleren.

- [ ] Verkeer: `capped()` en het opnieuw inzetten van wachtende auto's in `src/lib/traffic.js` schalen kwadratisch met het aantal agents.
- [ ] Een door `safe()` (src/lib/guard.js) uitgeschakeld onderdeel blijft uit tot herladen; nu alleen een console-melding, een HUD-melding ontbreekt.
- [ ] `fetch-commons.mjs` herschrijft `public/references/commons.json` en `docs/references/commons-overzicht.md` (66 regels verschil): nagaan of de nieuwe versie mee moet.

## Uiterlijk
- [ ] Gevelstijl uit Mapillary maakt het centrum te grauw/donker: kleuren warmer en lichter kalibreren, foute kleuren (parasol, schaduw) eruit filteren; raamverhouding en 'geglazuurd' nog gebruiken.
- [ ] Bomen: zichtbare overgang naar de simpele kroon op 120 m → echte impostor; bladkaartjes van heel dichtbij plat.
- [ ] Bestrating: kleine sprong in het verband op hoekpunten; Folkingestraat/Oosterstraat nog met stoepstroken en kantstrepen; blauwgrijze banden per straat variëren.
- [ ] Voetgangers: hoekig lang haar, benen door de rok, wielen van kinderwagen/rollator draaien niet.
- [ ] Studentenverenigingen: drink-animatie, dubbele deur bij Dizkartes, bierfiets met botsing.
- [ ] Corridor Hoendiep: detailniveau springt op 450 m en op tegelgrenzen; blokkige donkere struikvlakken in Hoogkerk; lichte erfvlekken.
- [ ] Boerderijen en schuren in de corridor een eigen uiterlijk geven.

- [ ] BGT: OSM-wegstroken bijsnijden op de BGT-rijbaan/fietspadvormen (nu verdwijnt BGT grotendeels onder OSM); samen met bestrating.
- [ ] BGT: gebakken klinkers te rood (`src/groundMaterials.js`); kleine verschillen BGT/OSM langs grachtranden; BGT niet opgetild op brugopritten (ligt daar onder de grondlap).

## Gameplay en gedrag
- [ ] Groepjes voetgangers: volgers (kind, partner, hond) aanrijdbaar maken en niet in gevels laten lopen.
- [ ] Verkeer en voetgangers reageren op het paard, de terrassen en de bierfiets.
- [ ] Stadhuis: botsing voor bordes en trap.
- [ ] Missies kiezen soms corridorstraten → erg lange ritten; afstand begrenzen.
- [ ] Hoogte verkeersauto's per carrosserie (nu één wielmaat voor alle auto's).

## Techniek en prestaties
- [ ] Echt streamen van tegels (nu laadt alle tegel-JSON bij de start); buildings.bin 10 MB verkleinen (T33/T38).
- [ ] Props/borden/geveldetails per tegel cullen.
- [ ] `WEBGL_multi_draw` ontbreekt in sommige browsers → bomen worden 1 draw call per boom; testen in Safari/Firefox.
- [ ] Eindreview van de hele branch (Opus) en afronden van fase 1.

## Lopend
- [ ] Kades met verlaagd water en brugopritten (klaar, fase1 wordt in de branch gemerged). Daarna nog:
  - beweegbare bruggen begrensd op 1,5 m (AHN meet 2,2–2,5 m), Laan 1940-1945 begrensd op 4 m;
  - boezempeil NAP −0,93 m is een aanname;
  - panden aan bruggenhoofden staan tot ~1 m in de oprit; massieve landhoofden bij de Herebrug;
  - water van de contextring buiten het speelgebied nog op het oude peil.

## Zorgen: dag-nacht
- Schaduwlicht heeft een ondergrens van 11 graden elevatie; geen extra lange schaduwen bij lage zon.
- Fietsers en bussen volgen de nachtdichtheid niet; zonsop/-ondergang vast 06:00/21:00, geen seizoenen of weerkoppeling.
- Lichtvlek koplampen: plat vlak op 4 cm, kan zweven/snijden op hellingen; geen mist-demping. Bussen zonder gloeiende koplampjes.
- `facadegen.js` heeft een eigen kopie van de raamdrempel-formule (niet de gedeelde `WINDOW_GATE_GLSL`).
- Herestraat 50–58 fps overdag gemeten na nachtlook (geen voormeting).

## Zorgen: verkeer en jongens
- Verkeer: Hoendiep ~35% rustiger door capaciteit per wegklasse (`CAR_SPACING`/`CAP_FILL`); auto's klonteren soms op korte tertiary-kanten.
- Jongens: donkerblond oogt lichtbruin; geparkeerde auto deels voor de spawn-view.

## Vragen aan de gebruiker
- Mapillary-licentie (CC BY-SA): mogen afgeleide gevelkleuren/foto's mee in de publieke versie?
- Publiceren op GitHub Pages: repo en toestemming om te pushen.
- Ondertitel "Stad in de steigers" op het titelscherm vervangen?
- Busbaanmarkering: rood asfalt / "BUS" op de weg?
- Pakhuizen (B04) en gasthuizen (B15) worden nu gegenereerd, tegen §5 van het geveldocument in: akkoord?
- Verkeersplan: rijdt verkeer via Prinsenstraat → Herestraat → Raamstraat terwijl dat in het echt niet kan?
