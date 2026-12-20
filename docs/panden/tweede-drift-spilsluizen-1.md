# Tweede Drift Spilsluizen, plak 1

Script `scripts/bake/tweede-drift-spilsluizen-1.mjs` → `public/models/tweede-drift-spilsluizen-1.glb`: vijf gevelknopen op drie BAG-panden; **3147 driehoeken, 73 kB**, zelfde drie materiaalgroepen (geen extra draw calls).

## Wat wel en niet gebakken is

| BAG | Adres | Besluit |
|---|---|---|
| 0014100010934580 | Hardewikerstraat 31 (rm 18494, hoek TDS) | **gebakken** `h31-voor` (puntgevel, 3,85 m) en `h31-tds` (zijgevel 5,0 m, dak, schoorsteen) |
| 0014100010944429 | Hardewikerstraat 29 (rm 18493, hoek TDS; BAG noemt ook 27 en TDS 3) | **gebakken** `h29-voor` (5,0 m, houten pui) en `h29-tds` (6,5 m, schilddak met dakkapellen) |
| 0014100010934579 | Tweede Drift Spilsluizen 2, 2a | **gebakken** `t2-voor` (4,7 m): gezien op schuine foto's (rechterbuur op 1976/2010), details geschat |
| 0014100010906485 | TDS 4, 4a | niet gebakken: geen foto (achter nr. 31 verborgen op alle beelden) |
| 0014100010916141 | TDS 6 | niet gebakken: geen foto |
| 0014100010958685 | TDS 5 | niet gebakken: geen foto |
| 0014100010909142 | Spilsluizen 22 | niet gebakken: geen foto (Mapillary 2020 langs de Spilsluizen laat de overkant zien) |

BAG-controle: Hardewikerstraat 29 en 31 liggen op de BAG-lijnen (5,0 / 6,5 m en 3,85 / 5,0 m). De BAG-gevel van nr. 31 van 5,0 m is de zijgevel aan de TDS; de puntgevel (3,85 m) kijkt naar de Hardewikerstraat. Pand 944429 omvat ook nr. 27 (zwarte deur): niet apart gebakken.

## Bronnen

- Commons *Hardewikerstraat 29.jpg* (pageid 10415622) en *Hardewikerstraat 31.jpg* (10425652), ZanderZ, 2010-05-24/25, CC BY-SA 3.0.
- Commons RCE 20093882, -83, -84 (1976-08, Hardewikerstraat 29, 31), CC BY-SA 4.0.
- Mapillary 815461329079665 en 291295705936225 (2018-09-04, CC BY-SA 4.0): kijkrichting west vanaf de Hardewikerstraat, 29 rechts en 31 midden. Alleen in `.cache`.
- RCE 18493 en 18494 (31: 17e-eeuws hoekpand met puntgevel, vlechtingen, toppilaster op consoles, deur met bovenlicht ± 1800).

## Gezien vs geschat

- **31, gezien**: baksteen, paneeldeur met gesneden bovenlicht, hoog schuifraam met witte omlijsting, dichtgezet luik erboven, puntgevel met toppilaster, laag zijdeel met witte kroonlijst, venster, klein raam, deur, pannendak met schoorsteen (stalen kap), straatnaambord. **Geschat**: maten ± 0,3 m, raamverdeling, vlechtingen (niet gemodelleerd), ovaal raam van 1976 (weggelaten, in 2018 weg), dakdiepte.
- **29, gezien**: crème begane grond met zwarte plint en olijfgroen houtwerk, tripartiete pui met deur, baksteen verdieping (2018; in 2010 wit geverfd), kroonlijst met klossen, schilddak met twee dakkapellen. **Geschat**: kleur kroonlijst (2010 oker, 2018 niet zichtbaar), ruitverdeling, dakkapelmaten.
- **TDS 2/2a, gezien (schuin)**: crème stuc, deur + twee ramen, kroonlijst, dakkapel met plat dak. **Geschat**: maten, kozijnverdeling.
- Opschriften: geen (woonhuizen; OSM kent alleen adressen).

## Standpunten

```standpunten
1 mapillary:815461329079665 h=1.9
2 mapillary:291295705936225 h=1.9
3 foto:panden/tweede-drift-spilsluizen-1/ref/c10415622-43.jpg campos=-166.5,1.7,-189.0 look=-159.2,4.0,-198.5 fov=40
4 foto:panden/tweede-drift-spilsluizen-1/ref/c23554223-43.jpg campos=-156.5,1.7,-186.5 look=-166.8,4.5,-195.8 fov=40
```

Vite `--url http://localhost:5421/`. Standpunt 3/4: Commons-/RCE-foto op 4:3 opgevuld.

## Straatdek

`'Tweede Drift Spilsluizen': { rijbaan: 'keienBruin', stoep: 'tegel' }` in `src/lib/streetProfiles.js` (grijsbruine kinderkopjes, roodbruine klinkerstrook langs de stoep (BGT), donkergrijze betontegels met band, zoals de Hardewikerstraat). Test: `tests/groundSurface.test.js`. Vergelijking: standpunt 1 en 2 (Mapillary) tonen de straat laag.

## Rondes en kosten

Vier vergelijkingsrondes (`.cache/panden/tweede-drift-spilsluizen-1/ronde1…4`; r4 alleen standpunt 2 en 4). R1: eerste bouw; r2: puntgevel hoger (8,0 m, foto-verhouding), baksteen donkerder, schoorsteen kleiner, camera's verder terug; r3: kroonlijst en tussenband van nr. 29 slanker, bruinere oker, dakkapel op het zuidschild, schoorsteen naar links; r4: dakkleur 31 lichter. Resterend verschil: vlechtingen, ovaal raam, bewoning/fietsen, de deur van nr. 31 (puntgevel) rendert oranje (glas-/paneelkleur door de shader), ruiten van nr. 29 vereenvoudigd, TDS 2 geschat, rest van de straat niet gebakken.
