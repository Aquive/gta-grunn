# fix-herkleur-3 — compensatie oude steenshader teruggedraaid, ronde 3 (branch wt/herkleur-3, niet gemerged/gepusht)

Methode als ronde 1/2: baksteen-hex ×1,4 lineair (sRGB→lineair→sRGB), hex = kleur overdag. Factor geschat. Hulpscript: scratchpad/herkleur-3/hx.mjs. Per pand: herbak, `glb-coplanar` (totaal m² identiek voor/na), docs-sectie Herkleur, eigen commit. placements.json bleef ongewijzigd.

| pand | commit | hex voor → na | spawn (+`&time=12:00&kerstmarkt=0&sneeuw=0`) |
|---|---|---|---|
| 1e-drift-ged-zuiderdiep-1 | 2298d98 | brick 6c2c20→7e3527, brickHi 7a3426→8e3e2e, nr.3 78402c→8c4c35, nr.88 6e3626→81402e | `?campos=196,1.7,455&look=199.5,6,474&fov=55` |
| gedempte-zuiderdiep-12 | 9214e56 | zd73 3c2a22→473229, zd83 BR 4e2a20→5c3227, BR2 42221a→4e2920 | `?campos=-62.5,7.0,550.7&look=-62.5,7.0,531&fov=41` |
| oude-ebbingestraat-1 | f8e0621 | brick 4c2a1f→5a3226, brickD 3c2018→47271e | `?campos=-62,1.7,-262&look=-51,5.5,-254&fov=55` |
| westerbinnensingel-1 | f02caf9 | schoolBrick 4f3329→5d3d31, schoolRed 7d3524→923f2c, b83 3f3029→4b3931, brick21 85402b→9b4c34, aBrick 6e3626→81402e, nBrick 77402e→8b4c37 | `?campos=-612,1.7,135&look=-624,6,135&fov=60` (geschat uit de gevelanker s48-oost) |

Niet aangeraakt: stuc/crème/beton/steen/graniet/hout/kozijnen/dak/doek/geel (gele banden), beige baksteen zd79/81, nRed (pui). In 1e-drift is stone/stoneDk (natuursteen) niet ×1,6 gedaan: het commentaar sprak alleen over kleuren in het algemeen, geen steen-specifiek; mogelijk te donker.

## Overgeslagen (geen compensatie in het script)
- hoge-der-a-3, kerkplein-1: geen shader-/donkerder-opmerking, geen compensatie.
- herestraat-11: "baksteen donkerder/bruiner" was een artistieke keuze (ronde 2), geen shader-compensatie.

## Overige kandidaten (grep in scripts/bake/*.mjs, niet gedaan)
- westerkade-1: "pleister iets donkerder dan het lijkt (shader maakt lichter)" — stuc, dus bewust niet in deze reeks; kandidaat voor een aparte stuc-ronde.
- Alle overige scripts met de opmerking zitten al in ronde 1–3 (aakerk, martinitoren, boterdiep-1, turfsingel-2/6, gedempte-zuiderdiep-4, poststraat-1, zoutstraat-1, waagstraat-1, oosterstraat-4, jacobijnerstraat-1, kwinkenplein-1, blekerstraat-1, brugstraat-3). aakerk/martinitoren zijn al herkleurd in ronde 1; vismarkt-34-40 en kleine-leliestraat-1 matchten alleen op "donkerder" in ander verband.

## Controles
Controleshots (1 per pand) bekeken: warme baksteen met textuur, geen overlap-artefacten. Ebbingestraat en Westerbinnensingel ogen goed; Nieuwsblad (1e-drift) is vrij verzadigd rood maar plausibel; gzd83 (rode art-deco) goed.

Volledige vitest: 355 bestanden, 3959 tests groen.
