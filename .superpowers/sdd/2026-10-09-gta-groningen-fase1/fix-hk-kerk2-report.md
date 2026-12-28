# fix-hk-kerk2: Kerkstraat Hoogkerk, plak 2 + fixes plak 1

**Gebakken** (`hk-kerk-2`, 9 gevelknopen + `db-dak`, 4,1k driehoeken, 108 kB): Hervormde kerk (…911095: west met dakruiter, zuid oostdeel, noord ×2), café De Brug (…915864), huizen van 1915 (…922885/929238/936951), Hoendiep 206 (…938232). Niet gebakken: oostgevel kerk, noordgevel schip links van x −4363,8 (geen foto). Street View overgeslagen (geen GOOGLE_MAPS_KEY).
**Fix plak 1:** Welgelegen- en Schokker-dak nu één doorlopend schilddak als eigen knoop (`wg-dak`, `sk-dak` via `dakKnoop` in `hkKit.mjs`); glb-coplanar 5,00 → 1,85 m² (raam-omlijsting 1 cm van de gatrand). Controleshots 3 en 4 plak 1 bekeken: 3 (gemeentehuis rechts) assen/aanbouw kloppen globaal, 4 (Reijer) had een kruisend westdak → opgelost.
**Gemeten:** kerk-west baksteen #875736 en dakruiter #212a27 (`--zon`, avondzon: baksteen mogelijk te oranje). **Geschat:** topgevel-stucco (overbelicht), kerk zuid/noord/dak (bewolkt), Hoendiep 206 (#ab6d59 bewolkt, oogt in het spel roze), De Brug en huizen (dashcam onderbelicht: vakken gaven #303534/#48595f, dus op het oog gekozen), alle kozijnen/lei.
**Maten:** kerk-west 39 px/m + BAG-nok 13,7 m; zuidgevel 87 px/m; dakruiter-positie = BAG-schacht; BAG-schacht platgedrukt met `schil {13.7, 0}`.
**Overlap/driehoeken:** glb-coplanar 2,1 m² (kerk-2), 1,85 m² (kerk-1); vitest volledig groen (4082).
**Spawn (poort 5173, + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`):**
- Kerk west + dakruiter: `?campos=-4391,2.5,331&look=-4372,6,331&fov=50`
- Kerk van boven: `?campos=-4385,12,305&look=-4362,8,331&fov=55`
- Kerk zuidgevel (steegje): `?campos=-4349,1.7,342&look=-4349,5,330&fov=60`
- Huizen 1915: `?campos=-4388,2.2,335&look=-4400,4,322&fov=65`; De Brug: `?campos=-4393,2,350&look=-4398,3.5,357&fov=60`
- Hoendiep 206: `?campos=-4335,2,372&look=-4335,5,352&fov=60`
**Open punten:** dakruiter oogt slanker/hoger in de foto (positie en proporties geschat); kerkbaksteen west te oranje; zuidgevel staat 1 m voor de muur (gecapte uitsteek); De Brug-gevel en huizen alleen grazend gezien; De Brug-dakkapel en huizenhoogtes ontbreken; `dakKleur` is één waarde (#7a6a61) voor alle schilddaken in `hk-kerk-2`; hoekpand-/BAG-schil van de kerk is generiek (grijs stenen noordwand van de schil naast mijn noordknopen).
