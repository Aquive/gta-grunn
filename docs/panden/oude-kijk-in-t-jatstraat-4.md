# Oude Kijk in 't Jatstraat, plak 4 (22, 20, 18, 16, 14, 12 en 19)

Script `scripts/bake/oude-kijk-in-t-jatstraat-4.mjs` → `public/models/oude-kijk-in-t-jatstraat-4.glb`. Het model heeft
twaalf knopen, 16 963 driehoeken en 1063 kB, en kost geen extra draw calls (dezelfde materialen). Werkwijze: `docs/panden.md`.

Verdeling over de materialen (driehoeken):

| baksteen | schrijnwerk | glas | pleister | natuursteen | dak | ijzer | neon |
|---|---|---|---|---|---|---|---|
| 3393 | 9039 | 481 | 885 | 1603 | 40 | 1164 | 358 |

## BAG ↔ gevel (gecontroleerd; wijkt af van de straatref en van plak 3)

De straatref en plak 3 namen aan dat de trapgevel nr. 20 was en de bruine frontongevel nr. 22. Dat klopt niet:

- **Posetest** op Mapillary 319949052875273:
  - Trapgevel = 18 en frontongevel = 20: de camera past met rms 23–24 px. Hij staat dan in de Broerstraat, met fov 48.
  - Trapgevel = 20 en frontongevel = 22: rms 41–72 px, met onmogelijke camera's.
- **Huisnummers** op de RCE-foto's van 2008:
  - "18" op de deur van de trapgevel;
  - "20" op de bruine gevel;
  - "16" op de deur van het hoekpand.
- **RCE-monument 18650** (nr. 18) beschrijft een Vlaamse top met klauwstukken.

Daarom is de knoop `ok22-voor` uit plak 3 hierheen verhuisd als `ok20-voor`. Hij is in de breedte geschaald van 6,845 m
naar de BAG-breedte van 20 (7,96 m), en in de hoogte met 1,04. Plak 3 telt nu vier knopen.

| Knoop | BAG | Adres | Gevel |
|---|---|---|---|
| `ok22-voor` | 0014100010949420 | 22, 22a–g | Bruine baksteen met drie witte segmentboogvensters. Crème kroonlijst 7,7–8,45 m. Rode pannen met witte dakkapel. Donkere pui met gele deur. **Grotendeels geschat** (alleen schuin en deels gezien) |
| `ok22-strook` | (gat 24\|22) | — | BAG-gat van ~1 m. Geschat: baksteen en kroonlijst van 22 lopen door |
| `ok20-voor` | 0014100010935137 | 20, 20a, 20b | Bruine frontongevel uit plak 3, gezien op 319949052875273. Geschaald naar 7,96 m |
| `ok18-voor` | 0014100010907059 | 18 | Trapgevel met drie treden, witte banden en klauwstukken. Schelpvormige bekroning met windvaan, muurankers. Gele portiekomlijsting met hoofdgestel en pilasters, donkere deur met bovenlicht. Gezien |
| `ok16-voor` | 0014100010916331 | 16 / Kleine Kromme Elleboog 3 | Mauve pleister met drie assen. Kroonlijst met consoles, schilddak met dakkapel. Donkergrijze stenen pui met brede hoekpijler. Gezien |
| `ok16-zij` | (noordwand van 16, 2,95 m) | — | Noordwand aan de Kleine Kromme Elleboog: rondboogdeur, ramen met glazen balkonhekjes, stenen hoekpijler. Gezien op 930349914428670 |
| `ok14-voor` | 0014100010949399 | 14 / KKE 2 | Crème pilasterpui met het opschrift BLUE MOUNTAIN. Donkere baksteen met twee vensters per verdieping, kroonlijst 9,8–10,15 m. **Grotendeels geschat** |
| `ok14-zij` | (zijwand van 14, 3,5 m) | — | Zijwand aan de steeg. Geschat |
| `ok12-voor` | 0014100010958865 | 12 / KKE 2-1, 2-2 | Wit pleister met twee vensters per verdieping. Witte pui met rood-wit gestreept zonnescherm. **Grotendeels geschat** |
| `ok19-west` | 0014100010960308 | 19 | Lange westgevel (14,2 m) met vijf traveeën, details hieronder |
| `ok19-hoek` | 0014100010960308 | 19 | Afgeschuinde hoek, details hieronder |
| `ok19-noord` | 0014100010960308 | 19 | Noordgevel van 6,8 m: een ingangstravee van 1,4 m plus twee traveeën |

Details van 19:

- **`ok19-west`, onder:** pijlers met stenen voet en zwarte banden, glazen puien, stalen latei 4,0–4,3 m.
- **`ok19-west`, boven:**
  - rondboogvensters 5,15–7,4 m en drielichten 8,2–10,1 m;
  - lisenen, boogfries en een bakgoot tot 11,2 m;
  - leien dak tot 14,0 m met twee dakkapellen.
- **`ok19-west`, zuidtopgevel:** over travee 4–5, tot 14,3 m, met rondboogvenster en hijskap.
- **`ok19-hoek`:**
  - beneden een dubbele deur onder een driedelig glas-in-loodbovenlicht;
  - een erker op consoles van 4,0–8,0 m, met balkon;
  - een topgevel tot 14,55 m met halfrond venster en pinakels.

**Opschriften: echte namen hersteld** (2026-12-19; huisstijl en logo als eenvoudige vorm via `scripts/bake/merk.mjs`): BLUE MOUNTAIN in blauwe letters op de fries van 14 (Mapillary 1103541956806188).

## Bronnen

De referentiebeelden staan alleen in `.cache/panden/oude-kijk-in-t-jatstraat-4/` (gitignored), nooit in het spel.

**Mapillary** (CC BY-SA 4.0):
- [319949052875273](https://www.mapillary.com/app/?pKey=319949052875273&focus=photo): 2020-07-08, vanuit de Broerstraat naar het westen, op 22–16. Standpunt 1.
- [930349914428670](https://www.mapillary.com/app/?pKey=930349914428670&focus=photo): 2020-05-29, vanaf de hoek met de Kleine Kromme Elleboog naar het noorden, op 16 (noordwand) en 19. Standpunt 3.
- Verder bekeken, zonder standpunt: 143611944416279, 1103541956806188, 175012584522832, 144232141018396 en 474368093677645.
  Van 1238144183268999 is de pose niet op te lossen.

**Wikimedia Commons** (licentie per foto):

| Foto | Inhoud | Maker, datum | Licentie |
|---|---|---|---|
| [Overzicht straatbeeld … 20414721 – RCE](https://commons.wikimedia.org/wiki/File:Overzicht_straatbeeld_-_Groningen_-_20414721_-_RCE.jpg) | 22–16 vanuit de Broerstraat. Standpunt 2 (16 was toen nog crème) | Chris Booms (RCE), 2008-03-05 | CC BY-SA 4.0 |
| [Overzicht voorgevel … 20414722 – RCE](https://commons.wikimedia.org/wiki/File:Overzicht_voorgevel_-_Groningen_-_20414722_-_RCE.jpg) | Trapgevel 18, huisnummers 18 en 20 | Chris Booms (RCE), 2008-03-05 | CC BY-SA 4.0 |
| 20414723 – RCE (Commons-pagina 24122708) | 18 met ingang | Chris Booms (RCE), 2008-03-05 | CC BY-SA 4.0 |
| [Bovenste deel van de voorgevel … 20414724 – RCE](https://commons.wikimedia.org/wiki/File:Bovenste_deel_van_de_voorgevel_met_gevelbekroning_-_Groningen_-_20414724_-_RCE.jpg) | Top van 18 | Chris Booms (RCE), 2008-03-05 | CC BY-SA 4.0 |
| [Groningen Oude Kijk in ' t Jatstraat 1.JPG](https://commons.wikimedia.org/wiki/File:Groningen_Oude_Kijk_in_%27_t_Jatstraat_1.JPG) | 18 | CWKramer, 2010 | CC BY-SA 3.0 nl |
| [Groningen Oude Kijk in 't Jatstraat 15-19.JPG](https://commons.wikimedia.org/wiki/File:Groningen_Oude_Kijk_in_%27t_Jatstraat_15-19.JPG) | Hoek van 19 | CWKramer, 2010 | CC BY-SA 3.0 nl |
| [Oude Kijk in t Jatstraat 19 (detail)](https://commons.wikimedia.org/wiki/File:Oude_Kijk_in_t_Jatstraat_19_(detail)_ATh_van_Elmpt.jpg) | Detail van 19 | Gouwenaar, 2010 | Publiek domein |
| [Oude Kijk in 't Jatstraat, Groningen 1231.jpg](https://commons.wikimedia.org/wiki/File:Oude_Kijk_in_%27t_Jatstraat,_Groningen_1231.jpg) | Straatbeeld | C messier | CC BY-SA 4.0 |
| Winkelpand Groningen 1510-125/126/127/[132](https://commons.wikimedia.org/wiki/File:Winkelpand_Groningen_1510-132.jpg) | Puien van 14, 12 en 19 | Jan Geerling, 2015-10-23 | CC BY-SA 4.0 |
| Commons-pagina 23551430 | Straatbeeld 1980, alleen ter vergelijking | A. J. van der Wal, 1980 | CC BY-SA 4.0 |

**RCE-monumentomschrijving** 18650 (nr. 18): Vlaamse top met klauwstukken.

## Maten: gezien vs geschat

- **20 (gezien in plak 3).** De maten staan in `docs/panden/oude-kijk-in-t-jatstraat-3.md` onder "22". Hier geschaald
  met ×(7,96/6,845) in de breedte en ×1,04 in de hoogte.
- **18 (gezien).** Frontaal op 319949052875273 en de RCE-foto's, geschaald op de BAG-breedte van 7,56 m.

  | Onderdeel | Hoogte |
  |---|---|
  | Lijf | tot 7,25 m |
  | Treden | 9,0 / 9,85 / 10,6 m |
  | Bekroning | tot ~11,4 m |
  | Benedenvensters | 0,75–3,32 m |
  | Vensters eerste verdieping | 4,1–6,75 m |
  | Topvenster | 7,17–8,55 m |
  | Witte banden | 7,3–7,68 en 8,36–8,46 m |
  | Gele portiek | 3,25–7,6 m |
  | Hoofdgestel portiek | 3,8–4,22 m |

  De schil achter de trapgevel staat vast op 7,2 m met helling 0,3 (`schil` in de deellijst). Anders steekt het
  BAG-dak boven de schouders uit.
- **16 (gezien).** Teruggeprojecteerd met de bijgestelde pose van standpunt 2 (rms 17 px).
  - Pui tot 3,4 m.
  - Vensters 3,8–5,8 en 6,7–9,0 m.
  - Kroonlijst 9,4–9,75 m, nok ~12,6 m.
  - Assen op 0,21 / 0,46 / 0,72 van de breedte.
  - **Open:** op de foto's lijkt de voorgevel ~4,6 m breed, met een diepere noordwand. BAG zegt 6,13 m. Ik heb de
    BAG-breedte gehouden, omdat de pose van standpunt 3 er wel op past.
- **19 (gezien).** Van 930349914428670 en de Commons-foto's van de hoek. De hoogtes zijn uit de verhoudingen geschat.
- **22, 14 en 12 (geschat).** Alleen schuin of deels gezien; vorm en kleur zijn een beste gok.

## Standpunten

- Standpunt 2 is de Commons-foto (1920 breed), met een grijze rand aangevuld tot 4:3. De fov is daarvoor gecorrigeerd.
- Standpunt 3 is zwak bepaald (rms 19 px, camerahoogte tegen de ondergrens) en met de hand bijgesteld.

```standpunten
1 foto:panden/oude-kijk-in-t-jatstraat-4/ref/319949052875273.jpg campos=-262.11,2.11,56.72 look=-271.66,2.59,59.64 up=0.051,0.999,0.003 fov=48.1
2 foto:panden/oude-kijk-in-t-jatstraat-4/ref/c24122706-43.jpg campos=-260.51,2.21,49.32 look=-266.35,3.47,57.33 up=0.079,0.992,-0.098 fov=41.5
3 foto:panden/oude-kijk-in-t-jatstraat-4/ref/930349914428670.jpg campos=-277.3,1.45,63.0 look=-272.62,2.14,71.82 up=0.002,0.997,-0.080 fov=57.5
```

## Rondes

- **Ronde 1** (`ronde1/`): de BAG-indeling is bevestigd. Wat nog niet klopte:
  - de trapgevel had een dicht geel topvenster;
  - het BAG-dak stak boven de schouders uit;
  - 16 was te laag en de assen stonden te ver naar links.
- **Ronde 2** (`ronde2/`):
  - 18: het topvenster is nu alleen een kader, de baksteen is donkerder en de schil staat vast.
  - Standpunt 2: de pose is opnieuw opgelost met de hoeken van 16 erbij (fov 41,5).
  - 16: de maten zijn teruggeprojecteerd. De gevel is hoger, de assen schuiven naar rechts en de pui is anders verdeeld.
- **Ronde 3** (`ronde3/`):
  - de deur op de noordwand van 16 is donker glas in plaats van hout;
  - dak en dakkapel van 16 staan dichter op de gevel;
  - de glazen balkonhekjes zijn vervangen door twee stijlen;
  - de camera van standpunt 3 is bijgesteld.

Wat nog verschilt:
- de etalages (shader) zijn lichter dan op de foto's;
- 14 en 12 zijn geschat;
- de bomen en het weer.

## Spawn-URL's

- Standpunt 1, vanuit de Broerstraat: `?campos=-262.11,2.11,56.72&look=-271.66,2.59,59.64&fov=48.1&date=2020-07-08&kerstmarkt=0`
- Standpunt 3, hoek Kleine Kromme Elleboog: `?campos=-277.3,1.45,63.0&look=-272.62,2.14,71.82&fov=57.5&date=2020-05-29&kerstmarkt=0`
- Lopen: `?x=-263&z=57&date=2020-07-08&kerstmarkt=0`
