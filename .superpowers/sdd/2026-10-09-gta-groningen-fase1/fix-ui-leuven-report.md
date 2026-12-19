# fix-ui-leuven — UI in de stijl van leuven.site, Verkennen met een foto per plek

Branch `wt/ui-leuven`. Volledige suite (browserlock, maxWorkers=2): **320 bestanden / 3544 tests groen**.
Bron: leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), gekloond in de scratchpad.

## Wat er is
- **Stijl** (`src/ui/theme.css`): de tokens `--gg-*` hebben nu de waarden van Leuven, zodat alle modules die ze gebruiken (bewaren, glijden, minigames, torenuitzicht) meeveranderen.
  - Kleuren: diep groenblauw glas `#0e2725e8`, paneel `#0f2a28fa`, crème tekst `#fffdf6`, warm goud `#ffdb91` (hun `--mint`), hover `#284e47`, haarlijnen `#fff3`.
  - Serif-titels (Newsreader → Georgia), 500, letterafstand −0,03em. Hoofdletterkopjes 13 px/650/.065em in goud. Pilknoppen met radius 24.
  - Dialogen met radius 24, een kopstrook met verloop `#1d443e → #11322f` en een achtergrond `#06171566` met blur 5 px.
  - De vlagstreep is weg; `--gg-flag` is nu een haarlijn.
- **HUD** (`src/hud.js` + theme), zoals Leuven `.street-head`, `.street-actions` en `.minimap-disc`:
  - Linksboven: klok + "· GRONINGEN" als kopje, met de straatnaam groot in serif.
  - Rechtsboven: pilknoppen **Verkennen V** (goud), **Kaart K**, **alle toetsen H** (het bestaande `#help`, verplaatst) en **Menu Esc**. Een klik stuurt dezelfde toets.
  - Score, wanted en highscores schuiven onder die knoppen.
  - Minimap: kleuren uit Leuvens `minimap.ts` (blok `#1e2b34`, gracht `#27728b`, straat `#697c84`, pad `#9da89f`, gras `#436653`). Witte ring met N in een glazen bolletje. Speler mint `#92ffe5`, route goud op een donkere rand. Buiten de rijgrens een rood waas met een zalmkleurige stippellijn.
  - Toetshints als glazen pillen.
- **Grote kaart** (`src/bigmap.js`): hetzelfde palet als de minimap, plaatsnamen in serif en panelen met radius 18 en haarlijn.
- **Verkennen** (`src/verken.js`), zoals Leuven `.roam-guide` (guide.ts/street.css):
  - Kop "Verken Grunn" in serif 35 px met de teller "x/39 ontdekt" en een ronde sluitknop.
  - Zoekbalk met loep; tabbladen als pillen (Landmarks · Verbeteringen · Wandelroutes · Ansichtkaarten) met filterchips eronder.
  - **Fotokaarten** in drie kolommen (twee onder 760 px, één onder 480 px). Elke kaart heeft een foto met verloop en de titel in serif erover, een kopje (categorie of datum en soort), een korte tekst (3 regels) en de knoppen **Ga erheen** (goud), Bekijk en Route. Wandelroutes hebben één knop Start.
  - Ontdekte landmarks krijgen een badge "✓ ontdekt". Ansichtkaarten verschijnen ook als kaart.
  - Toetsen: pijltjes = kiezen in het raster, Shift+←/→ = categorie of filter, Enter = ga erheen, Shift+Enter = bekijken, Ctrl+Enter = route, Tab, Esc en typen = zoeken. De hints en `ctl.panel.pick` zijn bijgewerkt, zonder nieuwe toetscodes.
- **Foto's per plek** (`scripts/verken-fotos.mjs`, naar `explore.mjs` en `verify-explore.mjs`):
  - Het spel laadt één keer met `&time=11&clock=0&date=2026-05-13&weer=droog&kerstmarkt=0`. Daarna verzet `__setCamPose` per plek alleen de camera, met de HUD verborgen. Elk shot gaat met ImageMagick naar 288×192 in één atlas van 10 kolommen.
  - Uitvoer: `public/verken/fotos.webp` (**650 kB**, 102 unieke standpunten voor 115 plekken) en `public/verken/fotos.json` (sleutels → index, plus de positie per foto).
  - Standpunt: de `view` van het item. Heeft een item alleen een `walk`, dan staat de camera zoals de loopcamera (5,5 m terug, 2,65 m hoog) en kijkt 25 m vooruit.
  - Dekking: alle 39 landmarks, alle handmatige verbeteringen en alle 47 gebakken panden. Een wandelroute krijgt de foto van zijn eerste stop.
  - Changelog-regels en nieuwe items zonder eigen foto nemen de dichtstbijzijnde foto binnen 40 m (`photoIndex`). Is die er niet, dan staat er een groen verloop.
  - De atlas laadt lui, bij het eerste openen van V.
- Pure logica in `src/lib/verkenFoto.js` (`photoKey`, `photoPose`, `planShots`, `photoIndex`, `atlasCrop`) met tests in `tests/verkenFoto.test.js`. Die tests controleren ook dat alle landmarks en routestarts in de gecommitte atlas zitten en dat die onder 1,5 MB blijft.
- **main.js**: één regel. `__setCamPose` (alleen dev) verzet nu ook het inspectiepunt, zodat de schaduw meeloopt naar het nieuwe standpunt. Dat helpt ook `verify-pand.mjs`.
- Bronvermelding staat in de bestandskoppen, in `src/credits.js` ("leuven.site (UI)") en in de bronnentabel van `README.md`.

## Overgenomen uit Leuven
- Palet, glaspanelen, radii en schaduwen. Pilknoppen met goud voor de hoofdactie. Serif-koppen en hoofdletterkopjes.
- Opbouw van de Explore-dialoog: kopstrook met verloop, zoekbalk, pil-tabbladen, fotokaarten met een verloop en de titel erover, scrollbar-kleur.
- Atlas met spelshots plus background-position per kaart (explore.mjs/guide.ts).
- Minimapkleuren, witte ring, N-bolletje, rijgrens in rood met een stippellijn.
- Straatkop linksboven en actieknoppen rechtsboven.

## Niet overgenomen
- **Fonts**: Newsreader en Instrument Sans (beide OFL) zijn niet meegeleverd, omdat licenties overleg vragen. De stacks noemen ze eerst; zonder fonts zie je Georgia en de systeemletter. Meeleveren kan als `public/fonts/*.woff2` + OFL.txt + credits.
- Leuvens "Activities"-sectie, de winkelroute en de keuze "markeren of springen": hier blijven de knoppen Ga erheen/Bekijk/Route.
- Hun live-feed, live-viewers en luchtbeeld-modus (mast, rail, labels in de 3D-wereld): die passen niet bij het spel.
- Geen beelden, logo's of merknamen. Alle foto's zijn eigen spelshots.
- Het titelscherm heeft alleen nieuwe kleuren en letters. **De toetsenrij is niet teruggezet** (index.html niet aangeraakt).

## Te testen (http://localhost:5173)
- `?x=60&z=-40&h=0.6&fresh=1&time=11&clock=0`: kop linksboven (klok · GRONINGEN, straatnaam in serif), pillen rechtsboven (klik Verkennen, Kaart, alle toetsen, Menu), nieuwe minimap.
- Druk **V**: fotokaarten. Pijltjes, typ "toren", Shift+→ voor een categorie, Enter = ga erheen. Met Tab ga je naar Verbeteringen (panden met foto), Wandelroutes en Ansichtkaarten.
- `?verken=improvements` of `?verken=routes` opent het menu direct op dat tabblad.
- **K**: grote kaart in het nieuwe palet. **Esc**: menu met pil-tabbladen. **H**: help.
- Foto's opnieuw maken: `npx vite --port 5346 --strictPort` en dan `.superpowers/browserlock.sh node scripts/verken-fotos.mjs --url http://localhost:5346/` (ongeveer 6 min).

## Controleshots (scratchpad, 4 stuks)
- `/private/tmp/claude-501/s/219603948244/scratchpad/ui-leuven/check/1-hud.png`
- `/private/tmp/claude-501/s/219603948244/scratchpad/ui-leuven/check/2-verken.png`
- `/private/tmp/claude-501/s/219603948244/scratchpad/ui-leuven/check/3-verbeteringen.png`
- `/private/tmp/claude-501/s/219603948244/scratchpad/ui-leuven/check/4-menu.png`
- Atlasvoorbeeld: `/private/tmp/claude-501/s/219603948244/scratchpad/ui-leuven/atlas-preview.jpg`

Daarna kleiner gemaakt: de knoppen per kaart passen nu op één regel, de titel is beperkt tot 2 regels en de focusrand om het paneel is weg. Daar is geen nieuw shot van.
Draw calls: geen 3D-wijzigingen. In de shots 192–304 calls, afhankelijk van de kijkrichting, net als voorheen.

## Zorgen / open punten
- Een paar foto's zijn zwak omdat het standpunt in `verkenLandmarks.js` dat is:
  - **Academiegebouw**: een gestreepte gevel van het nabije pand vult de linkerhelft.
  - **UB** en **Forum**: een vlakke gevel dichtbij.
  - **Der Aa-kerk**: een luifel op de voorgrond.
  Een beter `view` voor die landmarks lost dat op; daarna het script opnieuw draaien.
- Nieuwe verbeteringen en panden krijgen pas een eigen foto als iemand het script opnieuw draait. Tot die tijd valt de foto terug op een naburige foto of een verloop.
- De fonts (zie hierboven) zijn een beslissing voor de gebruiker.
- `#hud::before` is een donkere vlek linksboven voor de leesbaarheid van de kop. Op lichte luchten kan hij als schaduw opvallen.
- De DRIS-balk (bus) en de missiekaart staan nog steeds allebei bovenaan in het midden (bestond al).
