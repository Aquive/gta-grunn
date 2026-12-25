# Rapport gz67 (gedempte-zuiderdiep-6 + -7)

Branch `wt/gz67`, commits: plak 6, plak 7(+docs). Niet gemerged/gepusht.
Overgeslagen: BAG 0014100010941736 (Herestraat 89) stond al in herestraat-3. Overige 11 BAG-id's nieuw.

## gedempte-zuiderdiep-6 (docs/panden/gedempte-zuiderdiep-6.md)
7 knopen (zd28, zd30-2, zd30 hoekpand 1960, AH-toren, zd12a/b/c = AH Service Center), 5,4k driehoeken, 115 kB, glb-coplanar 3,97 m². 3 shots, geen verbeterronde.
Hex: 30 baksteen #ffffff geklipt → #f2f0ec (geschat), 30 delen #beb1a3, 30-2 #ffe3b8 (geklipt), 28 #c3b6a7, AH baksteen #887a6e (bewolkt, wb op zebrapad = geschat), AH steen #6f716f.
Spawn: `?campos=154.9,2.4,477.9&look=175,5,476&fov=60`, `?campos=231.7,1.8,439.8&look=248,5,438&fov=60` + `&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog`.

## gedempte-zuiderdiep-7 (docs/panden/gedempte-zuiderdiep-7.md)
6 knopen (Weeva 41,8 m, Oosterstraat 71, 3, 41745 (geen adres), 5, 9a), 9,5k driehoeken, 149 kB, glb-coplanar 1,13 m². 4 shots + 1 verbeterronde (luifelwinding, standpunt 3 verplaatst).
Hex: Weeva #6f5c53 (--zon --wb wit kozijn), pilaster #7b7c7a, Oost.71 #7d6160 (wb; zonder wb roze), 3 #705c56, 41745 #6a5c58, 5 #737461, 9a #856b62 (buur, geschat).
Spawn: `?campos=245.4,1.7,418.5&look=285,7,413&fov=40`, `?campos=287.4,1.3,383.9&look=262,5,392&fov=60`, `?campos=296,1.7,382&look=289.5,5,369&fov=45` + referentielicht.

## Open punten / zorgen
- Noordgevels meten op zonnige foto's klipt vaak (`--schaduw` geeft #fff…): 30, 30-2, 28-pui zijn geschat/geklipt; in het spel (schaduw) kan 30 te wit ogen.
- BAG 0014100010941745 en 0014100010917776 hebben geen adres; 9a heeft geen foto (volledig geschat).
- Weeva: assen, aantal lagen links/rechts en daken geschat; pilasterkleur buiten het hotel geschat; kroonlijst #a0998e donkerder dan het oog.
- Oosterstraat 71: baksteen met wb #7d6160 (zonder wb roze #a98074); pui 7 % overbelicht.
- AH-blok: overkraging van het bovenvolume niet gemaakt; zd12b staat 0,67 m naar buiten (twee niet-collineaire footprintzijden).
- Zijgevels (Herestraat 80, Oosterstraat-zijde, Prinsenstraat) niet gebakken.
- docs/straatref/gedempte-zuiderdiep.md bestond niet in mijn basis: add/add-conflict bij mergen mogelijk (beide secties houden).
- Mapillary-beelden in gedeelde .cache/mapillary/img gedownload (gitignored).
