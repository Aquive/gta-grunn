# fix-mansarde — BAG-schil steekt boven de kroonlijst bij mansardedaken

Branch `wt/mansarde` (worktree `../gta-grun-wt-mansarde`), fase1 t/m 975cd101 erin gemerged. Niet gemerged/gepusht.

## Oorzaak
`modelProfile` (src/lib/panden.js) nam als `voor` het hoogste hoekpunt in de gevelstrook z ≥ −0,5 en als `achter`
het hoogste hoekpunt daarachter. Bij Stationsstraat 6 en 7 staat het voorvlak van de **kajuit** op z ≈ −0,2…−0,5,
dus telde de kajuittop als gevelbovenkant: ss6 `voor` 12,90 (kroonlijst ≈ 9,5), ss7 `voor` 17,0 (kroonlijst ≈ 13,6).
Omdat `achter` (12,26 / 16,25) lager lag dan `voor`, viel de helling terug op de standaard (0,25) en kreeg de schil één
vlak vanaf de kajuittop: over de hele breedte een baksteenblok tot 12,9 / 17,0 m op de gevellijn. Hetzelfde geldt voor
elk model met een oplopend dakvlak en iets smals dat erboven uitsteekt (dakkapel, schoorsteen, topgevel vóór een dak).

## Fix (klein, alleen verlagen)
- `modelProfile` geeft bij een naar achteren oplopend dakvlak (driehoeken van materiaal `dak` met helling ≥ 0,1,
  windingsonafhankelijk) dat in de gevelstrook ≥ 60 % van de modelbreedte beslaat óók `dak: { voet, top }`:
  laagste dakhoogte in de gevelstrook en top van het dakvlak, elk het 10 %-kwantiel over stroken van 10 cm
  (smalle kajuiten/dakkapellen tellen niet mee). Alleen als dat lager ligt dan voor/achter. `voor/achter/helling`
  zelf zijn ongewijzigd.
- `shellPlanes` legt daar twee extra vlakken bij: voet → top over de modeldiepte, daarachter 0,25 vanaf de top.
  Omdat het laagste vlak telt, komt geen schil ergens hoger dan voorheen (gemeten: 0 panden hoger).
- `panden-index.json` (lib/pandenIndex.js) neemt `prof.dak` mee; `?mansarde=0` = zonder de extra vlakken (A/B).
- Testfixture `gevel` in tests/pandschil.test.js: dak was één driehoek (punt achteraan), nu een vlak over de hele
  breedte (wat de omschrijving al zei); anders gold het nieuwe dakvlak daar ook en klopten de oude verwachtingen niet.

## Effect (alle 1198 delen in placements.json)
- 597 delen krijgen een `dak`-veld; 485 van de 1022 BAG-panden worden ergens lager gedrukt, 0 ergens hoger.
- Op 0–8 m achter de gevel lager bij 439 panden: < 0,3 m 167 (kroonlijst iets boven de dakvoet, onzichtbaar),
  0,3–1 m 60, 1–3 m 147, > 3 m 65 (o.a. brugstraat-2 bs11/bs13, oude-boteringestraat-2 ob19, Stadhuis, noorderhaven-4
  nh19, peperstraat-2 pe8, visserstraat-3 v50, herestraat-4 h72, ossenmarkt-1, goudkantoor).
- Stationsstraat 6: dak voet 9,38 / top 11,55; ss7 voet 13,67 / top 16,20.

## Controle
- Unit: tests/pandschil.test.js (+5: mansarde met kajuit naar ss6, geen dak-veld zonder dakvlak, index-rondgang,
  `mansarde: false`). Volledige suite: 364 bestanden, 4042 tests groen.
- Shots vóór/na (`?mansarde=0` vs standaard, GPU): Stationsstraat 6: baksteenblok weg, kajuit + leien dak zichtbaar.
  Oude Boteringestraat (ob19-gezicht): trapgevel ongewijzigd; bij de buren rechts/links komt nu het modeldak zelf
  in beeld waar eerder het getextureerde schildak erdoorheen stak.

## Spawn
- `http://localhost:5173/?campos=-261.6,7.8,569.2&look=-248.35,7.8,572.2&fov=60&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog` (A/B: `&mansarde=0`)
- Grootste verschuivingen: `?campos=-146.2,6,5.7&look=-131.3,13,-4.4&fov=60&date=2026-06-21&time=12:00&clock=0&wolken=0&sneeuw=0&kerstmarkt=0&weer=droog` (Oude Boteringestraat 19 + buren)

## Zorgpunten / open
- De modeldaken (`dak`) zijn effen grijs; waar de schil nu onder het modeldak zakt zie je dat effen vlak i.p.v. het
  getextureerde schildak (bv. buren van ob19). Geen fout van deze fix, wel zichtbaarder.
- Bij topgevels met een oplopend dak erachter zakt de schil onder het dak; van achteren staat de gevelplaat nu vrij
  boven het dak (zoals in het model). De 65 panden met > 3 m verschil zijn niet één voor één bekeken.
- Bakkers hoeven `schil: {hoogte}` niet meer handmatig te zetten voor kajuiten op een mansarde; de oude waarschuwing
  "niet vóór z = −0,5" in bakscripts geldt nog voor modellen zonder oplopend dakvlak (docs/panden.md niet aangeraakt:
  daar werken bakagents).
