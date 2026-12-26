# fix-schaduwijk: schaduwregel van fotokleur.mjs ijken (branch wt/schaduwijk, niet gemerged of gepusht)

## Conclusie
**Er bestaat geen vaste factor voor `--schaduw`.** Een camera belicht een schaduwgevel naar wat er verder in beeld is.
Daardoor ligt de zon/schaduw-verhouding van één materiaal op foto's tussen 2,3× en 12×, terwijl die in het spel 4,2× is
(LICHT.zomer / LICHT.schaduw). Gemiddeld klopt de oude regel ongeveer, maar per foto zit hij er tot 3× naast:
- **gevel vult het beeld** (Commons frontaal, Mapillary vlak langs de gevel): de camera belicht de schaduw op. Dan wordt de hex te licht
  en roze (Turfsingel 37 en 33-1, Noorderhaven 60/62a);
- **smalle straat met zon in beeld**: de schaduw is onderbelicht. Dan wordt de hex te donker (Hardewikerstraat, Gedempte Zuiderdiep 108).

Tweede oorzaak, de vraag over `--wb`: `--schaduw --wb <wit kozijn>` trok het kozijn naar de tint van **grijs** in de schaduw.
Die is blauw (R/G/B 0,86/1/1,13). Wit rendert in de schaduw door AgX echter bijna neutraal (0,94/1/0,99). Het kozijn werd dus
te blauw gemaakt, en na het terugrekenen werd de muur roziger. Voorbeelden: Noorderhaven 60 h 14° → 37°, Hardewikerstraat 3 oost h 351° → 31°.

**Nieuwe regel:** schaduwmuren meet je met een **wit anker**: `--schaduw --wit x,y,w,h`, met een wit geschilderd kozijn of een
witte lijst in dezelfde schaduw. Het script maakt dat vak precies `WIT` (`#efece4`, de gangbare kozijnhex uit de bakscripts) zoals
het in `LICHT.schaduw` rendert. Daarmee worden witbalans en belichting in één keer gecorrigeerd, waarna het script terugrekent
met `hexUitFoto(…, LICHT.schaduw)`. De uitkomst is ongevoelig voor de belichting van de camera; dat staat in een unit-test.

## Metingen
### Eén materiaal deels in de zon en deels in de schaduw

| foto | materiaal | zonvak → `--zon` | schaduwvak | verhouding Y zon/schaduw | `--schaduw` oud | met wit anker |
|---|---|---|---|---|---|---|
| Mapillary 898161267428758 (Hardewikerstraat 17, smalle straat) | baksteen, zelfde gevel | 1705,30,45,150 → **#796f6c** (L .55) | 1665,500,35,350 | 12,6 | #4e4846 (L .41) | **#786f68** (L .55, ΔE .003) |
| idem | idem | idem | 1935,450,60,350 (roder deel) | 10,5 | #584c48 (L .43) | #89766a (L .58) |
| Mapillary 290813296009743 (muur met klimopschaduw) | baksteen, slagschaduw | 1900,560,50,90 → #9c815d | 1862,520,18,110 | 5,3 | #836f5a | – (geen wit) |
| Mapillary 222350375934686 (Hardewikerstraat 41) | wit stuc, slagschaduw van schoorsteen | 1420,500,100,80 (9 % geklipt) | 1660,590,55,100 | ≥ 2,3 (zon geklipt) | #ffffff | – (muur is zelf wit) |
| idem 898161267428758 | crème stuc nr. 15 | geklipt (95 %) | geklipt (43 %) | 1,4 (onbruikbaar) | – | – |
| spel (model) | – | – | – | **4,2** | – | – |

Witanker bij `--zon`: Akerkhof p15 (zonfoto). De witte kozijnen in de zon zijn 97 % geklipt, dus het anker is daar
onbruikbaar en `--zon` blijft de regel. Het script waarschuwt als het witte vak voor meer dan 5 % overbelicht is.

### Belichtingsfactor van het anker per foto (laat zien dat een vaste factor niet kan)
Luminantiefactor = hoeveel het anker de foto bijstelt. Bij 1 klopte de belichting van de camera al met het spel.

| pand | foto | witvak | factor |
|---|---|---|---|
| Hardewikerstraat 13/17 | 898161267428758 | 1711,560,9,300 | 3,06 |
| Hardewikerstraat 3 oost | 2833824550202431 | 293,175,8,500 | 2,33 |
| Gedempte Zuiderdiep 108 | 466267854636735 | 1731,600,6,80 | 1,85 |
| Hardewikerstraat 71 | 222350375934686 | 672,90,22,100 | 1,79 |
| Hardewikerstraat 3 voor | 1436834543329951 | 680,410,10,230 | 1,29 |
| Turfsingel 25/27 | 954948521944238 | 1296,454,62,193 | 0,70 |
| Noorderhaven 60/62a | Commons 44699871 | 930,478,90,32 | 0,68 |
| Turfsingel 33/33-1 | 317412066410589 | 1628,690,12,230 | 0,56 |
| Turfsingel 37 | turfsingel-5/ref/c37-43.jpg | 1019,600,4,250 (7 % geklipt) | 0,38 |

## Opgeleverd (3 commits op wt/schaduwijk)
- `src/lib/kleurmeting.js`: `WIT`, `witAnker(ref, E)` en `hexMetWit(wand, ref, E)` (pure functies).
- `scripts/fotokleur.mjs`:
  - nieuwe optie `--wit x,y,w,h`. Alleen samen met `--zon`/`--schaduw`; vervangt dan `--wb`;
  - waarschuwing bij `--schaduw` zonder `--wit` en bij een overbelicht witvak;
  - **ICC**: heeft de foto een ingebed profiel dat geen sRGB is, dan worden de pixels eerst met `-profile "/System/Library/ColorSync/Profiles/sRGB Profile.icc"` omgezet en meldt de uitvoer dat. Getest met een ROMM-kopie van p15: #94756a tegen #947569 voor het origineel. In .cache vond ik geen echte niet-sRGB-foto;
  - een vak buiten de foto geeft een foutmelding. Eerder werd dan stil een onzinwaarde gemeten.
  - De bestaande CLI-opties werken ongewijzigd: `--zon`, `--schaduw`, `--bewolkt` en `--wb`.
- `tests/kleurmeting.test.js`: 4 nieuwe tests:
  - het anker maakt het witvak precies WIT;
  - de uitkomst is ongevoelig voor de belichting;
  - **het zon- en schaduwdeel van één muur (Hardewikerstraat 17) geven met het anker dezelfde hex, ΔE OKLab ≤ 0,02**;
  - de oude regel wijkt daar ΔL > 0,1 af.
- `docs/panden.md` "Kleur kiezen": de schaduwregel is herschreven (`--wit`, waarom geen factor, wanneer 'geschat'), met de ICC-regel erbij.

## Te herijken panden (alleen berekend; bakscripts NIET aangepast)
Nieuw = `node scripts/fotokleur.mjs <foto> <vak> --schaduw --wit <witvak>`, met de vakken uit de pand-docs.

| pand (doc) | materiaal | oud | nieuw | in de spelzon | opmerking |
|---|---|---|---|---|---|
| gedempte-zuiderdiep-2 | 108 baksteen | #7d6260 | **#a67d76** | #bd9384 | witvak = het oude wb-vak (wit kozijn) |
| hardewikerstraat-2 | 13 baksteen | #564e49 | **#89776d** | #a58e7c | witvak 1711,560,9,300 (kozijnstijl van 17; het oude vak 1720,… raakte de rand) |
| hardewikerstraat-3 | 10-40 voorgevel | #746461 | **#856e67** | #a38576 | |
| hardewikerstraat-3 | 10-40 oostgevel | #625d5f | **#8d8381** | #a7988e | oud was violet (h 351) |
| turfsingel-4 | 25 en 27 baksteen | #8b7772 | **#7d685f** | #9c7f6e | witvak = witte gevel 29 |
| turfsingel-5 | 33 baksteen | #75645e | **#615048** | #816553 | |
| turfsingel-5 | 33-1 baksteen | #cc7d6f | **#a16354** | #c07b63 | smal vak |
| turfsingel-5 | 37 baksteen | #e9b69c | **~#b68573, geschat** | #c89a81 | het doc-vak 991,948,110,268 meet nu #fff0f1 (geen baksteen?); gemeten op de penant 1230,580,70,300 met kozijnstijl 1019,600,4,250 (7 % geklipt, dus eerder iets donkerder). Andere stijlen: #c48d78 / #cb937d |
| noorderhaven-9 | 62a baksteen | #9f7368 | **#8b6256** | #ac7964 | witvak = wit stuc van 64 in de schaduw |
| noorderhaven-9 | 60 baksteen | #a49192 | **#8f7b75** | #aa9184 | oud was roze (h 14) |
| hardewikerstraat-4 | 71 wit stuc | #e6d0ba | (#ffffff, klemt) | – | de muur is lichter dan het kozijn: anker onbruikbaar; laten staan of #efe9dc geschat |
| hardewikerstraat-4 | 42-58 | #9c877b | – | – | wb was grijze stoep, geen wit: opnieuw meten met een wit vak, anders geschat |
| hardewikerstraat-2 | 15 crème | #ffffff | – | – | geklipt; geschat laten |
| gedempte-zuiderdiep-2 | 116 / 118 | #9d7962 / #dcba93 | – | – | foto 2849701755361377 is bewolkt/tegenlicht met crème kozijnen: eigenlijk een `--bewolkt`-foto; opnieuw beoordelen |
| noorderhaven-6 | 40, 42, 46 | #c7a89b / #f2f2f2 / #a97d61 | – | – | de Commons-foto (1280×1707) staat niet in .cache (b40.jpg is 750×1000) |
| turfsingel-5 | 35 stuc | #dad9d3 | – | – | geschat (geklipt), laten staan |
| peperstraat-2 pe15, peperstraat-4 pe29/pe31 | baksteen | #755f57, #7b6260, #41444b | – | – | geen vakken genoteerd; opnieuw meten met `--wit` |

Algemeen beeld: Mapillary in smalle straten wordt **lichter**, frontale foto's en gevels die het beeld vullen worden **donkerder en minder roze**.

## Open punten en zorgen (voor de backlog)
- **Middel:** de bakscripts van de tabel hierboven herijken. Dat is werk voor de bakagents per plak: hex vervangen, bakken en
  één vergelijking in `&date=2026-06-21&time=12:00…`.
- **Licht:** `WIT` = `#efece4` is een aanname over de albedo van wit schilderwerk. Kozijnen die in werkelijkheid crème of
  vergrijsd zijn, maken de muur te donker. Daarom kozijnstijlen kiezen die er op de foto echt wit uitzien.
- **Licht:** bij `--bewolkt` is `--wit` bewust niet toegestaan, omdat het spellicht dan onbekend is. Voor bewolkte foto's
  zou je met een albedoverhouding kunnen werken (muur/wit × WIT). Dat is niet onderzocht.
- De validatie met zon en schaduw op één muur steunt op één strikte meting (Hardewikerstraat 17). Daarnaast zijn er drie
  verhoudingsmetingen zonder wit. Ik vond in .cache geen tweede foto met baksteen half in de zon, half in de schaduw én een
  wit kozijn in die schaduw.

## Controle
- `npx vitest run tests/kleurmeting.test.js`: 16/16 groen.
- Volledige suite via browserlock (maxWorkers 2):
  - uitkomst: 3974 geslaagd, **4 mislukt, 3 errors**, met een time-out bij het afsluiten van de worker voor tests/poeleplein.test.js;
  - de run duurde 6066 s (normaal ~10 s per 1200 tests), omdat de machine vol liep met de parallelle bakagents;
  - welke tests mislukten is niet bekend: ik bewaarde alleen het staartje van de uitvoer;
  - de gewijzigde code (kleurmeting.js, fotokleur.mjs) wordt alleen door fotokleur.mjs en tests/kleurmeting.test.js geïmporteerd. De verwante tests kleurmeting, facadeStyle en pandenKleur zijn groen (43/43);
  - vóór het mergen de suite opnieuw draaien op een rustige machine.
- Geen browser gebruikt. Hulpscripts staan in /private/tmp/claude-501/s/219603948244/scratchpad/schaduwijk/
  (meet.mjs, anker.mjs, px.mjs, grid.sh, zoom.sh).
