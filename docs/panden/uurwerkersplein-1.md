# Uurwerkersplein, plak 1 (De Uurwerker)

Script `scripts/bake/uurwerkersplein-1.mjs` → `public/models/uurwerkersplein-1.glb`.

```standpunten
1 foto:panden/uurwerkersplein-1/ref/524676402042316-43.jpg campos=-321.5,1.8,83.2 look=-323.24,3.0,73.35 up=0,1,0 fov=70
2 mapillary:377863773537209 dx=-0.5 dz=3 yaw=-36 h=1.6
3 foto:panden/uurwerkersplein-1/ref/240097504583368-43.jpg campos=-316.0,1.8,75.8 look=-325.6,2.38,79.2 up=0.084,0.994,0.073 fov=48
```

Standpunt 1 = noordwand frontaal (UURWERKER-bord), 2 = onderdoorgang + eerste ruit, 3 = westwand + erker.

**Poses.** De Mapillary-poses op dit plein kloppen niet: de reeks van 2021 (ezinge) ligt ~8–9 m te ver naar het
zuiden (standpunt 524676 valt in 930448) en de reeks van 2018 (ankeric) heeft ~36° te veel yaw. Daarom:
- 1 en 3: dashcamfoto's (16:9, sterke tonvervorming k1 −0,26) met grijze banden op 4:3 gebracht; camera met de hand
  gezet (`foto:`), fov ruimer gekozen dan de pose zegt om de vervorming op te vangen. Hulpscript
  `fotolijn.mjs` (scratchpad) rekent een Mapillary-pose met dx/dz/yaw om naar zo'n regel.
- 2: GoPro-foto (4:3), Mapillary-pose met dx −0,5, dz +3, yaw −36.
De overlay klopt daardoor alleen op ~0,5 m en een paar graden; de randen van 1 en 3 wijken af door de vervorming.

## BAG ↔ gevel

De vorige ronde dacht dat de UURWERKER-pui op 949393 rand 4 stond. Dat klopt niet: de foto's van 2018 en 2021 laten
zien dat de wandeling uit de steeg ten oosten van 930448 het plein op komt en dan frontaal op de noordwand van 918000
kijkt; de onderdoorgang Uurwerkersgang zit in de hoek van die wand, met UURWERKERTJE op de westwand ernaast
(standpunt 2: de westwand in het spel valt precies op de deurwand van de foto).

| Knoop | BAG | Gevel | Gezien / geschat |
|---|---|---|---|
| `uw-noord` | 0014100010918000, zijde 23→24 (26,3 m) | witte pleisterbovenbouw, vier lagen, zes rode bakstenen penanten tot boven de goot, vier etalageruiten + entreetravee met zwart bord UURWERKER (W groen), wandlantaarns; links de onderdoorgang (3,1 m) | gezien: indeling, kleuren, bord, beletteringen (2021: UURWERKER 3× op ruit 1, klokhuisjes op ruit 4). Geschat: maten uit fotoverhoudingen (ruit 3,96 × 3,0, travee 4,5, verdieping 2,8, goot 12,9; 3D BAG nok 14,8); de onderdoorgang is door de BAG-schil dicht en als tunnelbeeld getekend |
| `uw-west` | idem, zijde 0→1 (8,3 m) | rode baksteen, witte kozijnen met blauw glas, begane grond met klimop, deur en bord UURWERKERTJE bij de hoek | gezien: materiaal, klimop, deur; geschat: raamassen, hoogtes (zelfde als de noordwand) |
| `uw-erker` | idem, zijden 1→2→3→4 (koorde 7,4 m) | gebogen erker, rode baksteen, doorlopende vensterbanden met witte stijlen, witte gebogen luifelrand boven donkere glazen begane grond | gezien: vorm en indeling; kromming (superellips) uit de BAG-hoeken, hoogtes geschat |

Schil: 918000 is een U; het standaardvlak (helling 0,25 ook naar voren) zou de oost- en westarm omlaagdrukken.
Daarom per deel `schil: { hoogte: 15, helling: 0 }` (geen verlaging; de schil wordt wel achter het model teruggeduwd).

**Niet gebakken (geen bruikbare foto):** 0014100010930448 (Kleine Kromme Elleboog 9a-11e, Harmoniegebouw: alleen de
witte hoek met huisnummerbord en de luifel van De Pintelier op 2018-foto's, te weinig voor een gevel),
0014100010926382 (Uurwerkersgang 9), 0014100040017055 (bijgebouw) en 0014100010949393 (Turftorenstraat 7: geen foto
van de pleinzijde). Overige gevels van 918000 (oostarm aan het plein, buitengevels) ook niet.

## Bronnen

Referenties lokaal in `.cache/panden/uurwerkersplein-1/ref/` en `.cache/mapillary/img/` (niet in git, niet in het spel).
Alle beelden Mapillary, CC BY-SA 4.0.

| Beeld | Datum | Gebruikt voor |
|---|---|---|
| 524676402042316 | 2021-04-20 | noordwand frontaal, bord, ruiten (standpunt 1) |
| 1840470762804918 | 2021-04-20 | noordwand door de steeg, verdiepingen |
| 240097504583368 | 2021-04-20 | westwand en erker (standpunt 3) |
| 925285538014678 | 2021-04-20 | begane grond westwand, UURWERKERTJE |
| 5498167476922181 | 2021-04-20 | muurschildering in de onderdoorgang |
| 377863773537209 | 2018-09-04 | onderdoorgang, deur UURWERKERTJE (standpunt 2) |
| 294607408787832 | 2018-09-04 | onderdoorgang, plafond, eerste ruit en penanten |
| 289922982594539, 835093727391078 | 2018-09-04 | oriëntatie (Kleine Kromme Elleboog 9A, oostarm) |

## Rondes

Zie het rapport `.superpowers/sdd/2026-10-09-gta-groningen-fase1/fix-uurwerkersplein-1-report.md`; kopieën per ronde
in `.cache/panden/uurwerkersplein-1/ronde<n>/` (ronde0 = nulmeting zonder model).
