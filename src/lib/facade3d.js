/**
 * Spec → 3D-voorgevel (puur). Per straatref-pand (docs/straatref.md) een reliëf op de bestaande shadergevel: lijst per
 * verdieping en kroonlijst, ramen als 3D-kozijnen met roedes volgens de stijl, stijl-afhankelijke pilasters,
 * blokhoeken en sierwerk, en een 3D-topgevel volgens `top`. Het muurvlak zelf blijft van facadegen (shader).
 *
 * De ramen liggen precies op de indeling van de shader (layoutPlane van facadegen: raamassen, verdiepingen, cel-maat
 * per stijl), zodat ze samenvallen met het shaderraam dat `ramen` op deze vlakken wegmaskeert (aMod.z bit 32, zie
 * GEVEL3D_FLAG). Bouwstenen: lib/facade3dKit.js. three-kant: src/facade3d.js.
 */
import {
  createMesh3, box, ledge, profileAt, pane, sill, lintel, surround, pilaster, quoins, consoleAt, festoon, cartouche,
  oculus, gable, rods, archPoints, shade, lum, hexInt,
} from './facade3dKit.js';
import { bayTarget, floorHeight, hash01 } from './facadeClass.js';
import { CORNICE_HEIGHT } from './facadeLayout.js';
import { frameOf } from './streetRef.js';

/** Bit in aMod.z (facadegen-vlakvlaggen) op muurvlakken waar facade3d echte ramen tekent: de shader laat daar binnen
 *  GEVEL3D_FAR zijn eigen verdiepings- en zolderramen weg (begane grond blijft van de shader). */
export const GEVEL3D_FLAG = 32;
/** Voorbij deze afstand (m, camera ↔ pandmidden, xz) valt het reliëf weg en neemt de shader het weer over. */
export const GEVEL3D_FAR = 120;

/**
 * Handgemaakte panden (eigen model, leuven.site-proces: script per pand → GLB): geen generieke 3D-gevel.
 * De Drie Gezusters-complex (Grote Markt 36–39, incl. Hoppe op 38) wordt door `gezusters` nagebouwd.
 */
export const HERO_PANDEN = new Set([
  '0014100010913437', '0014100010923213', '0014100010909158', '0014100010948880', '0014100010907264', '0014100010928373', '0014100010914254', // Turfsingel 39, 41, 47, 49, 66, 68, 70 (turfsingel-6)
  '0014100010932064', '0014100010954934', '0014100010934583', '0014100010920479', '0014100010927589', '0014100010932125', '0014100010955893', // Turfsingel 14, 16-aa, 15, 13, 11, 9, 7 (turfsingel-2)
  '0014100010953933', '0014100010939634', '0014100010946900', '0014100010960038', // Boterdiep 2-4, 6, 8, Nieuwe Ebbingestraat 5 (boterdiep-1)
  '0014100010923202', '0014100010934600', '0014100010916148', // Oude Boteringestraat 10 / Poststraat 5, Oude Boteringestraat 8, Rölinggebouw (poststraat-1)
  '0014100010927639', '0014100010946347', '0014100010920527', '0014100010955933', '0014100010906536', // Praediniussingel 53, 51, 49, 47, 45 (praediniussingel-1)
  '0014100010934580', '0014100010944429', '0014100010934579', // Hardewikerstraat 31, 29, Tweede Drift Spilsluizen 2 (tweede-drift-spilsluizen-1)
  '0014100010937328', '0014100010955995', // Gelkingestraat 21 (hoek), Gelkingestraat 15-17 (hoogstraatje-1)
  '0014100010920866', // Astraat 3 (astraat-1)
  '0014100010909649', // Westersingel 22, oostgevel (blekerstraat-1)
  '0014100010908685', '0014100010956370', '0014100010928050', '0014100010920969', '0014100010929764', '0014100010942151', '0014100010942043', '0014100010949237', // Westerbinnensingel 48, 83-99, 23, 21, 19, 11, Astraat 13, Westerbinnensingel 1 / Astraat 9-11 (westerbinnensingel-1)
  '0014100010920865', // Astraat 5 (astraat-1)
  '0014100010949245', // Astraat 4 (astraat-1)
  '0014100010927952', // Astraat 6 (astraat-1)
  '0014100010918025', // Astraat 8 (astraat-1)
  '0014100010905473', // Sint Walburgstraat 6 (sint-walburgstraat-1)
  '0014100010941674', // Sint Walburgstraat 8 (sint-walburgstraat-1)
  '0014100010934611', // Sint Walburgstraat 1-3 (sint-walburgstraat-1)
  '0014100010903958', // Sint Walburgstraat 2 (sint-walburgstraat-1)
  '0014100010934717', // Munnekeholm 12 (munnekeholm-1)
  '0014100010920612', // Munnekeholm 14 (munnekeholm-1)
  '0014100010958787', // Munnekeholm 16 (munnekeholm-1)
  '0014100010941711', // Munnekeholm 18 (munnekeholm-1)
  '0014100010955952', // Munnekeholm 20 (munnekeholm-1)
  '0014100010925011', // Munnekeholm 3b/3c (munnekeholm-1)
  '0014100010948917', // Munnekeholm 5 (munnekeholm-1)
  '0014100010913507', // Schoolholm 42 (schoolholm-1)
  '0014100010920555', // Schoolholm 40 (schoolholm-1)
  '0014100010918491', // Gedempte Zuiderdiep 113-1 (schoolholm-1)
  '0014100010916193', // Gedempte Zuiderdiep 115 (schoolholm-1)
  '0014100010913536', // Grote Markt 36
  '0014100010906600', // Grote Markt 37
  '0014100010913535', // Grote Markt 38 (Hoppe)
  '0014100010923283', // Grote Markt 39 (De Drie Gezusters)
  '0014100010920588', // Grote Markt 40 (gm-oost1)
  '0014100010937334', // Grote Markt 45 (gm-oost1)
  '0014100010930335', // Grote Markt 46a (gm-oost1)
  '0014100010941759', // Grote Markt 35 (Grand Theatre)
  '0014100010916217', // Grote Markt 34a (hoek, HOEK-snackbar)
  '0014100010934654', // Grote Markt 48
  '0014100010913494', // Grote Markt 49
  '0014100010955938', // Grote Markt 50a
  '0014100010913458', // ABN AMRO (gm-zuid)
  '0014100010941669', // bakstenen pand met rond balkon (gm-zuid)
  '0014100010924962', // blok met Smoke/Fujiyama (gm-smoke)
  '0014100010906543', // Grote Markt 47 (rode halsgevel 1669)
  '0014100010923282', // Grote Markt 42 (Café Hooghoudt)
  '0014100022188032', // Mutua Fides / Hooghoudt (gm-oostwand)
  '0014100022192356', // blok 2020 naast Mutua Fides (gm-oostwand)
  '0014100022191743', // Merckt (gm-oostwand)
  '0014100010938867', // Goudkantoor, Waagplein 1 (scripts/bake/goudkantoor.mjs)
  '0014100010960215', // Academiegebouw, Broerstraat 5 (scripts/bake/academiegebouw.mjs)
  '0014100010930356', // Vismarkt 52 (scripts/bake/vismarkt-52-56.mjs)
  '0014100010941699', '0014100010903933', '0014100010934675', '0014100010927682', // Vismarkt 42/44, 46, 48, 50 (scripts/bake/vismarkt-42-50.mjs)
  '0014100010958786', // Vismarkt 54, bank (vismarkt-52-56)
  '0014100010941664', '0014100010913452', '0014100010955911', '0014100010934601', '0014100010906511', // Guldenstraat 9, 7, 5, 3, 1 (scripts/bake/guldenstraat-1.mjs)
  '0014100010941686', '0014100010934629', // Guldenstraat 2 (Cappuvino), 8 (ICI PARIS XL) (guldenstraat-1)
  '0014100010955971', // Vismarkt 56, Pronk (vismarkt-52-56)
  '0014100010930357', // De Beurs, Akerkhof 4 (vismarkt-52-56)
  '0014100010923287', '0014100010946352', '0014100010948905', '0014100010941698', // Vismarkt 34, 36, 38, 40 (scripts/bake/vismarkt-34-40.mjs)
  '0014100010944528', '0014100010923296', '0014100010923295', '0014100010930355', // Vismarkt 26, 28, 30, 32 (scripts/bake/vismarkt-26-32.mjs)
  '0014100010953142', '0014100010924785', '0014100010923297', // Vismarkt 12, 14, 16 (scripts/bake/vismarkt-12-24.mjs)
  '0014100010933687', '0014100010938882', '0014100010906532', // Vismarkt 20, 22/24, Tussen beide Markten 6 (vismarkt-12-24)
  '0014100010924700', '0014100010927631', // Vismarkt 1 (Cappuvino), 3/5 (Het Rousenhuis) (scripts/bake/vismarkt-1-17.mjs)
  '0014100010925049', '0014100010918329', '0014100010927633', '0014100010930248', // Vismarkt 21, 27, 29, 31 (scripts/bake/vismarkt-21-31.mjs)
  '0014100010911010', '0014100010934630', '0014100010930247', '0014100010946114', '0014100010913481', // Vismarkt 33, 35, 37, 39, 41 (vismarkt-33-41)
  '0014100010927607', '0014100010919561', // Vismarkt 19, 18 (scripts/bake/vismarkt-33-41.mjs)
  '0014100010909237', // Vismarkt 6 (scripts/bake/koude-gat-1.mjs)
  '0014100010934707', '0014100010934708', '0014100010932094', // Poelestraat 3, 5, 7 (scripts/bake/poelestraat-1.mjs)
  '0014100010958687', '0014100010927634', '0014100010920518', // Poelestraat 8, 10, 14 (scripts/bake/poelestraat-1.mjs)
  '0014100010906615', '0014100010941760', '0014100010941761', // Poelestraat 9, 11, 13 (scripts/bake/poelestraat-2.mjs)
  '0014100010923268', '0014100010948888', '0014100010948883', // Poelestraat 15, 16/18, 20 (scripts/bake/poelestraat-2.mjs)
  '0014100010923269', '0014100010930327', '0014100010956012', // Poelestraat 17, 19, 21 (scripts/bake/poelestraat-3.mjs)
  '0014100010930264', '0014100010920519', // Poelestraat 22, 24 (scripts/bake/poelestraat-3.mjs)
  '0014100010938855', '0014100010933685', '0014100010958701', // Poelestraat 26a, 40, 44 (scripts/bake/poelestraat-4.mjs)
  '0014100010958768', '0014100010941775', '0014100010958769', // Poelestraat 39, 41, 43 (scripts/bake/poelestraat-4.mjs)
  '0014100010923270', '0014100010917974', '0014100010913564', // Poelestraat 45, 47, 49/51 (scripts/bake/poelestraat-5.mjs)
  '0014100010934620', '0014100010944425', '0014100010934619', // Poelestraat 48, 50/52, 54 (scripts/bake/poelestraat-5.mjs)
  '0014100010944630', '0014100010942192', '0014100010907030', '0014100010914009', // Oude Kijk in 't Jatstraat 64, 62, 56, 54 (scripts/bake/oude-kijk-in-t-jatstraat-1.mjs)
  '0014100010920522', '0014100010923198', // Oude Kijk in 't Jatstraat 59, 57
  '0014100010913482', '0014100010934634', '0014100010955900', // Oude Kijk in 't Jatstraat 913482 (geen adres), 53, 37 (scripts/bake/oude-kijk-in-t-jatstraat-2.mjs)
  '0014100010944408', '0014100010927598', '0014100010956499', // Oude Kijk in 't Jatstraat 35, 33, 32
  '0014100010944409', '0014100010958693', '0014100010909150', // Oude Kijk in 't Jatstraat 29, 27, 25 (scripts/bake/oude-kijk-in-t-jatstraat-3.mjs)
  '0014100010955901', '0014100010949420', // Oude Kijk in 't Jatstraat 23, 22 (22 sinds plak 4 in oude-kijk-in-t-jatstraat-4.mjs)
  '0014100010935137', '0014100010907059', '0014100010916331', // Oude Kijk in 't Jatstraat 20, 18, 16 (scripts/bake/oude-kijk-in-t-jatstraat-4.mjs)
  '0014100010949399', '0014100010958865', '0014100010960308', // Oude Kijk in 't Jatstraat 14, 12, 19
  '0014100010910758', '0014100010935122', '0014100010930446', // Oude Kijk in 't Jatstraat 10, 8, 6 (scripts/bake/oude-kijk-in-t-jatstraat-5.mjs)
  '0014100010947908', '0014100010920491', '0014100010930255', // Oude Kijk in 't Jatstraat 4, 5, 3
  '0014100010949483', '0014100010956561', '0014100010949484', // Nieuwe Kijk in 't Jatstraat 50, 48, 44 (scripts/bake/nieuwe-kijk-in-t-jatstra-1.mjs)
  '0014100010935198', '0014100010935166', '0014100010907094', // Nieuwe Kijk in 't Jatstraat 42, 33 (Borgmanschool), 31
  '0014100010930265', '0014100010927593', '0014100010934588', // Oude Ebbingestraat 84, 87, 85 (scripts/bake/oude-ebbingestraat-1.mjs)
  '0014100010951581', '0014100022186507', '0014100010927666', // Herestraat 111, 103, 101 (scripts/bake/herestraat-1.mjs)
  '0014100010951582', '0014100010958759', '0014100010927745', // Herestraat 96, 98, 102
  '0014100010937310', '0014100010923260', '0014100010944487', // Herestraat 99, 97, 95 (scripts/bake/herestraat-2.mjs)
  '0014100010941723', '0014100010937311', '0014100010958760', // Herestraat 90, 92, 94
  '0014100010927663', '0014100010948919', '0014100010941736', // Herestraat 93, 91, 89 (scripts/bake/herestraat-3.mjs)
  '0014100010916347', '0014100010927693', '0014100010920574', // Herestraat 86, 84, 82
  '0014100010941747', '0014100010903931', '0014100010937336', // Herestraat 65, 67, 77 (scripts/bake/herestraat-4.mjs)
  '0014100010906610', '0014100010934680', // Herestraat 70, 72
  '0014100010946982', '0014100010918581', '0014100010918582', // Herestraat 56, 58, 60 (scripts/bake/herestraat-5.mjs)
  '0014100010948960', '0014100010955990', '0014100010906596', // Herestraat 59, 61, 63
  '0014100010946981', '0014100010939702', '0014100010918580', // Herestraat 50, 52 (Hotel Willems), 54
  '0014100010937335', '0014100010953355', // Herestraat 40a, 42 (scripts/bake/herestraat-7.mjs)
  '0014100010917798', '0014100010953159', '0014100010960313', '0014100010927746', // Herestraat 39, 41, 43, 36 (scripts/bake/herestraat-8.mjs)
  '0014100010924804', '0014100010931893', '0014100010917797', '0014100010955946', '0014100010934652', '0014100010906552', // Herestraat 37, 35, 33, 26, 32, 34 (scripts/bake/herestraat-9.mjs)
  '0014100010920544', '0014100010958774', '0014100010948916', '0014100010920545', // Herestraat 18, 20, 22, 24 (scripts/bake/herestraat-10.mjs)
  '0014100010941703', '0014100010906544', '0014100010927653', '0014100010906535', '0014100010934651', // Herestraat 15, 13, 11, 12, 14 (scripts/bake/herestraat-11.mjs)
  '0014100010931342', '0014100010959768', '0014100010906570', '0014100010944534', '0014100010955956', '0014100010906566', // Gedempte Zuiderdiep 68, 66, 98, 100, 102, 104 (scripts/bake/gedempte-zuiderdiep-1.mjs)
  '0014100010916228', '0014100010916230', '0014100010958780', '0014100010944511', '0014100010927651', '0014100010913493', '0014100010948908', // Herestraat 1, 3, 5, 7, 6, 8, 10 (scripts/bake/herestraat-12.mjs)
  '0014100010925594', '0014100010930263', '0014100010916153', // Poelestraat 28, 34, 38 (scripts/bake/poeleplein-1.mjs)
  '0014100010906523', '0014100010941774', // Schoolstraat 1 / Poelestraat 38-1, Poelestraat 37 (scripts/bake/poeleplein-1.mjs)
  '0014100010928127', '0014100010951696', '0014100010923373', '0014100010909322', '0014100010930443', '0014100010930444', // Hoge der A 34, 33, 32, 31, 30, 29 (scripts/bake/hoge-der-a-1.mjs)
  '0014100010906505', '0014100010934597', '0014100010958696', '0014100010955906', '0014100010934598', '0014100010934624', '0014100010920521', // Zwanestraat 45-47, 43a, 41, 39, 37, 32-38, 30 (scripts/bake/zwanestraat-1.mjs)
  '0014100010909217', '0014100010913559', '0014100010956005', '0014100010937319', // Poelestraat 33, 31, 29, 27 (scripts/bake/poeleplein-2.mjs)
  '0014100010923208', '0014100010941676', '0014100010913469', '0014100010955922', '0014100010920508', // Martinikerkhof 21, 19, 18, 17, 15 (scripts/bake/martinikerkhof-1.mjs)
  '0014100010909149', '0014100010958700', '0014100010927623', '0014100010906520', '0014100010909157', '0014100010913470', '0014100010913471', '0014100010941677', // Provinciehuis, Sint Jansstraat 2, Martinikerkhof 14/20, Singelstraat 2-6 (scripts/bake/singelstraat-1.mjs)
  '0014100010947906', '0014100010912479', '0014100010919550', '0014100010926629', '0014100010949407', '0014100010910782', // Hoge der A 28, 27, 26, 25, 24, 22/23 (scripts/bake/hoge-der-a-2.mjs)
  '0014100010953817', '0014100010932589', '0014100010904368', '0014100010946665', '0014100010910978', '0014100010930328', '0014100022189679', // Oosterstraat 39, 37, 35, 38, 30, 28, 26 (scripts/bake/oosterstraat-4.mjs)
  '0014100010941758', '0014100010951591', '0014100010934692', '0014100010927710', '0014100010923335', '0014100010923274', // Oosterstraat 57, 59, 61, 65, 56, 58-110 (scripts/bake/oosterstraat-1.mjs)
  '0014100010927698', '0014100010910974', '0014100010906587', '0014100010955978', '0014100010944521', '0014100010905388', // Folkingestraat 3, 5, 7, 9, Vismarkt 56 (oostwand), Folkingestraat 2-aa (scripts/bake/folkingestraat-1.mjs)
  '0014100010948948', '0014100010919534', '0014100010932255', '0014100010937338', '0014100010927658', // Haddingestraat 38, (40-42), 44, 41, 45 (scripts/bake/haddingestraat-1.mjs)
  '0014100010948878', '0014100010934615', '0014100010925048', '0014100010948875', '0014100010955921', // Turfstraat 1, 3, 5, 4, 6 (scripts/bake/turfstraat-1.mjs)
  '0014100010941661', '0014100010955904', '0014100010903957', '0014100010913447', '0014100010955905', '0014100010939581', '0014100010920495', // Oude Ebbingestraat 20, Rodeweeshuisstraat 1-5, 7, 101-105, 113/119, 121-125, 12 (scripts/bake/rodeweeshuisstraat-1.mjs)
  '0014100010906569', '0014100010925012', // Nieuwstad 30 (Rabbinaatshuis), 51-53 (scripts/bake/nieuwstad-1.mjs)
  '0014100010913454', '0014100010934603', '0014100010955915', '0014100010948870', '0014100010941666', // Waagstraatcomplex (scripts/bake/waagstraat-1.mjs)
  '0014100010934594', '0014100010941656', '0014100010913443', '0014100010938868', // Oude Boteringestraat 17, 19, 21, 23 (scripts/bake/oude-boteringestraat-2.mjs)
  '0014100010955910', '0014100010906514', // Oude Boteringestraat 14, 11 (scripts/bake/oude-boteringestraat-2.mjs)
  '0014100010941646', '0014100010909151', '0014100010917770', '0014100010948860', '0014100010923201', // Oude Boteringestraat 61, 59, 57, 55, 53 (scripts/bake/oude-boteringestraat-6.mjs)
  '0014100010942194', '0014100010930454', '0014100010910134', '0014100010909329', '0014100010937296', '0014100010920609', '0014100010944470', // Brugstraat 3, 5, 7, 9, 2, 6, 8 (scripts/bake/brugstraat-1.mjs)
  '0014100010910518', '0014100010910765', '0014100010913435', '0014100010955892', '0014100010924525', '0014100010944916', // Turfsingel plak 1: Nieuwe Ebbingestraat 1, Oude Ebbingestraat 91, Turfsingel 3, 5, 8, 10 (scripts/bake/turfsingel-1.mjs)
  '0014100010921078', '0014100010949455', '0014100010907035', '0014100010928101', '0014100010956475', // Noorderhaven 3, 5, 6, 4 en Oude Kijk in 't Jatstraat 66 (scripts/bake/noorderhaven-1.mjs)
  '0014100010955891', '0014100010920478', '0014100010913434', '0014100010923187', '0014100010906487', '0014100010934589', // Hardewikerstraat 1 (+ Oude Ebbingestraat 76-78), 3, 7/9, 11, Oude Ebbingestraat 72 (scripts/bake/hardewikerstraat-1.mjs)
  '0014100010958877', // Pelsterstraat 2, 4 (scripts/bake/pelsterstraat-1.mjs)
  '0014100010917806', '0014100010924806', '0014100010946128', '0014100010932121', '0014100010921045', '0014100010907052', // Hoge der A 21, 20, 19, 18, 17, 16 (scripts/bake/hoge-der-a-3.mjs)
  '0014100010937697', '0014100010952017', '0014100022186255', '0014100010909588', '0014100010952018', // Nieuwe Ebbingestraat 20, 22, Marktstraat 1a-1d, 3, 5 (scripts/bake/marktstraat-1.mjs)
  '0014100010955989', '0014100010933649', '0014100010916219', '0014100010941751', '0014100010941750', '0014100010916220', // Grote Markt 39 (zijgevel), Gelkingestraat 1, 10 en de oostwand (scripts/bake/gelkingestraat-1.mjs)
  '0014100010942222', '0014100010944631', '0014100010949418', '0014100010910783', '0014100010956498', '0014100010921050', // Oude Kijk in 't Jatstraat 48, Visserstraat 1, 2, 4, 10, 12 (scripts/bake/visserstraat-1.mjs)
  '0014100010925281', '0014100010925015', // Oosterstraat 67 (O'Malley's), 69 (Café Knarie) (scripts/bake/burchtstraat-1.mjs)
  '0014100010959146', '0014100010937699', '0014100010927587', '0014100010927586', // Spilsluizen 1, 3, Oude Ebbingestraat 86, Spilsluizen 2 (scripts/bake/spilsluizen-1.mjs)
  '0014100010918478', '0014100010925583', '0014100010909222', '0014100010939084', // Donkersgang 3-3b, 5, Gelkingestraat 46 (voor- en noordgevel), 42 (scripts/bake/donkersgang-1.mjs)
  '0014100010913576', '0014100010948923', '0014100010941730', '0014100010917975', '0014100010951569', // Coehoornsingel 117, Stationsstraat 14, 11, 12a-d (Zuiderkerk), 9 (scripts/bake/stationsstraat-1.mjs)
  '0014100010918000', // De Uurwerker, Uurwerkersplein: noordwand, westwand en erker aan het plein (scripts/bake/uurwerkersplein-1.mjs)
  '0014100010909147', '0014100010916143', '0014100010913459', // Oude Ebbingestraat 77, Hofstraat 2, Oude Ebbingestraat 75 (scripts/bake/hofstraat-1.mjs)
  '0014100010941678', '0014100010948881', '0014100010954918', '0014100010931880', '0014100010953391', // Sint Jansstraat 13, Schoolstraat 31, 13, 11, 9 (scripts/bake/schoolstraat-1.mjs)
  '0014100010932668', '0014100010941655', '0014100010927601', // Oude Boteringestraat 33 (Doopsgezinde Kerk), 35, 31 (kerkplein-1)
  '0014100010927595', '0014100010923189', '0014100010937240', // Oude Ebbingestraat 52 (trapgevel + zijgevel), Butjesstraat 2-4 en 4a-4g, fabriekspand Insulinde (scripts/bake/butjesstraat-1.mjs)
  '0014100010911255', '0014100010939337', // Westerkade 1/1-1 (Lamberink), 1a-c (scripts/bake/westerkade-1.mjs)
  '0014100010911008', '0014100010918001', '0014100010953152', '0014100010960306', '0014100010941639', // Kattenhage 2, 4, 8, 10, 12 (scripts/bake/kattenhage-1.mjs)
  '0014100010916241', '0014100010951612', '0014100010960312', '0014100010906557', // Gedempte Zuiderdiep 24, 26, 1e Drift 3, Herestraat 88 (1e-drift-ged-zuiderdiep-1)
  '0014100010921086', // Kleine Leliestraat 5 (scripts/bake/kleine-leliestraat-1.mjs)
  '0014100010904126', '0014100010951641', '0014100010944565', // Oosterstraat 7, 9, 11 (helmsgang-1)
  '0014100010937450', '0014100010951711', '0014100010951710', '0014100010937451', '0014100010919599', // Museumstraat 2, 3, 1, 4 e.o., Praediniussingel 59 (scripts/bake/museumstraat-1.mjs)
  '0014100010937257', '0014100010920496', // Kwinkenplein 1-73 (Bommen Berend, woonblok 1963), Kwinkenplein 4 (Pasfoto Shop) (scripts/bake/kwinkenplein-1.mjs)
  '0014100010921081', '0014100010916579', '0014100010907091', // Havenstraat 3, Noorderhaven 35, Noorderhaven 31 (scripts/bake/havenstraat-1.mjs)
  '0014100010954504', '0014100010923256', '0014100010948891', // Gedempte Zuiderdiep 90 (Subway), 78 (Pathé), Coehoornsingel 51 (scripts/bake/ubbo-emmiusstraat-1.mjs)
  '0014100010927614', '0014100010953390', '0014100010913465', // Oude Ebbingestraat 39/Jacobijnerstraat 2-4b, Jacobijnerstraat 3-5, 12 (scripts/bake/jacobijnerstraat-1.mjs)
  '0014100010916574', '0014100010916575', // Zoutstraat 1 / Noorderhaven 41 (west), Noorderhaven 41/41a/41b (scripts/bake/zoutstraat-1.mjs)
  '0014100010934658', '0014100010955998', '0014100010920590', '0014100010958781', '0014100010906609', '0014100010916231', '0014100010934659', '0014100010909274', // Kleine Pelsterstraat 7, 5, 1a, Herestraat 69, 73, Kleine Pelsterstraat 2, 4, 6 (scripts/bake/kleine-pelsterstraat-1.mjs),
  '0014100010928117', '0014100010909327', '0014100010949377', '0014100010942189', '0014100010956471', '0014100010927732', '0014100010927733', // Akerkhof 39-45, 43-1..7, hoek Brugstraat 2/Akerkhof 40, 36-40c (akerkhof-3)
  '0014100010956477', '0014100010928110', '0014100010935114', '0014100010913987', '0014100010923251', // Brugstraat 21, 19, 17, 15, 22 (scripts/bake/brugstraat-3.mjs)
  '0014100010905469', '0014100010938860', '0014100010910221', '0014100010931339', '0014100010945559', '0014100010917262', '0014100010945561', // Gedempte Zuiderdiep 86, 88, 62, 54, 56, 50, 48 (scripts/bake/gedempte-zuiderdiep-4.mjs)
  '0014100010944535', '0014100010937387', '0014100010913508', '0014100010934670', '0014100010937347', '0014100010948934', '0014100010955964', // Gedempte Zuiderdiep 73, 75, 77, 79, 81, 83, 85 (scripts/bake/gedempte-zuiderdiep-12.mjs)
]);

/**
 * Kleine override-tabel voor panden met een rijk RCE-/beeldverhaal (alleen Grote Markt): extra sierwerk bovenop wat
 * stijl en details al geven. Sleutels: pilasters, lisenen, quoins, festoons, cartouche, consoles, pointed, bands
 * (kleur speklagen), oculus.
 */
export const OVERRIDES = {
  '0014100010941759': { lisenen: true, bands: null }, // GM35 Grand Theatre: gele baksteen, lisenen (Amsterdamse School)
  '0014100010934654': { cartouche: true, oculus: true }, // GM48: halsgevel 1669, oeil-de-boeuf, jaartal
  '0014100010913494': { pointed: true, festoons: true }, // GM49: neogotische spitsboogvensters, stucornament
  '0014100010955938': { bands: '#a2412f', cartouche: true }, // GM50a: gele baksteen met rode speklagen (1903)
  '0014100010920588': { quoins: true, festoons: true, consoles: true }, // GM40: roomkleurig gepleisterd, kroonlijsten
  '0014100010930335': { consoles: true, festoons: true }, // GM46a: geprofileerde lijsten
  '0014100010916217': { consoles: true }, // GM34a: consoles onder de kroonlijst
  '0014100010937334': { consoles: true }, // GM45: kroonlijst
};

/**
 * Doet dit pand mee? (spec, geen landmark, niet handgemaakt). Handgemaakt = in HERO_PANDEN of gemarkeerd met
 * `b.pand3d` (lib/panden.js markPanden: elk BAG-pand uit placements.json, vóór buildWorld): dan staat er een gebakken
 * model vóór de BAG-schil en zou het 3D-reliëf (lijsten, kozijnen, consoles tot ~0,3 m uit de schil) door de ruiten
 * van dat model heen steken. Geldt zo ook voor nieuwe panden die (nog) niet in HERO_PANDEN staan.
 */
export function wants3d(b) {
  return !!(b?.sr && !b.landmark && !b.pand3d && !HERO_PANDEN.has(String(b.id)));
}

/**
 * Venster per stijl in de nominale cel (breedte bayTarget, hoogte floorHeight), zelfde maten als STYLE_WINDOW in
 * facadegen.js (houd die twee gelijk). w/h/y in meters; `fill` = raam vult de cel op marge m (S07/S08).
 */
export const STYLE_WINDOW = {
  S01: { w: 1.05, h: 1.7, y: 0.85, fw: 0.09, cols: 2, rows: 2, bar: 0.06, tallF: 1.1 },
  S02: { w: 1.2, h: 2.05, y: 0.7, fw: 0.09, cols: 3, rows: 4, bar: 0.035, tallF: 1.08 },
  S03: { w: 1.45, h: 2.45, y: 0.55, fw: 0.12, cols: 2, rows: 3, bar: 0.045, tallF: 1.08 },
  S04: { w: 1.25, h: 2.3, y: 0.65, fw: 0.1, cols: 2, rows: 1, bar: 0.05, rise: 0.22, transom: 0.55, tCols: 2, tallF: 1.08 },
  S05: { w: 1.45, h: 1.95, y: 0.6, fw: 0.1, cols: 2, rows: 1, bar: 0.04, rise: 0.35, transom: 0.5, tCols: 5, tallF: 1.08 },
  S06: { w: 1.9, h: 1.7, y: 0.85, fw: 0.08, cols: 2, rows: 1, bar: 0.04, transom: 0.45, tCols: 4, tallF: 1 },
  S07: { fill: 0.3, h: 1.5, y: 0.95, fw: 0.06, cols: 2, rows: 1, bar: 0.05, transom: 0.35, tCols: 2, tallF: 1 },
  S08: { fill: 0.2, hFromTop: 0.55, y: 0.35, fw: 0.06, cols: 2, rows: 1, bar: 0.05, tallF: 1 },
};
/** Variant (bel-etage) per stijl zoals facadegen SPEC: 1 = hogere ramen op de eerste verdieping, 2 = erker (S06). */
const VARIANT = { S03: 1, S04: 1, S06: 2 };
const FRAME_DEFAULT = { S01: '#ece4d0', S02: '#ece4d0', S03: '#efe7d2', S04: '#f4f1ea', S05: '#f1ece0', S06: '#f4f1ea', S07: '#a8acaf', S08: '#3a3e43' };
const STONE = '#d8cfba';

/** Trefwoorden uit `details` (+ override) → extra sierwerk. */
export function detailFlags(sr, id = '') {
  const t = (sr?.details ?? []).join(' ').toLowerCase();
  const has = (...w) => w.some((x) => t.includes(x));
  const f = {
    consoles: has('console', 'klossen'), pilasters: has('pilaster'), lisenen: has('lisene'),
    festoons: has('festoen', 'guirlande', 'slinger', 'stucornament'), cartouche: has('jaartal', 'cartouche', 'gevelsteen', 'wapen'),
    oculus: has('oeil', 'ovaal venster', 'rond venster'), quoins: has('hoekblok', 'geblokt', 'blokken'),
    bands: has('speklag') ? '#a2412f' : null, pointed: has('spitsboog', 'neogot'), krullen: has('klauwstuk', 'krul', 'voluut'),
  };
  const o = OVERRIDES[String(id)];
  if (o) for (const [k, v] of Object.entries(o)) f[k] = v;
  return f;
}

/** Geveltop uit de spec → facades.js-vorm ('trap'|'klok'|'hals'|'punt'|'orn'|'lijst'|null). */
export function topKind(sr, fallback = null) {
  if (!sr?.top) return fallback;
  return sr.top === 'plat' ? null : sr.top;
}

/**
 * Plaats en maat van de topgevel (zelfde regels als facades.js buildFacadeDetails/stepGable/bellGable/…):
 * null = geen top. { kind, y0 (voet), H, w, pointed }.
 */
export function gablePlacement(kind, len, eave, top, fromSpec = true) {
  if (!kind || len < 3 || (len > 14 && kind !== 'lijst')) return null;
  const lim = Math.max(2, len * 1.1);
  let t = top;
  if (fromSpec && t - eave > lim) t = eave; // hoger bouwdeel boven de zijde: top op de goot
  if (t - eave > lim) return null;
  const pointed = t - eave >= 2, rise = t - eave;
  const y0 = pointed ? eave : t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const H = kind === 'trap' ? (pointed ? rise + 0.6 : clamp(len * 0.45, 2, 4))
    : kind === 'klok' || kind === 'hals' ? (pointed ? rise + 0.8 : clamp(len * 0.6, 2.5, 5))
      : kind === 'punt' ? (pointed ? rise + 0.8 : clamp(len * 0.5, 2, 4)) : kind === 'orn' ? 2.2 : 0;
  return { kind, y0, H, w: len, pointed };
}

/**
 * Facadegen-aanhaakpunt (addFacadeAttributes): vastleggen van het straatvlak van een spec-pand, zodat facade3d precies
 * op de shaderindeling tekent en facades.js weet of facade3d de topgevel overneemt.
 * @param {object} b  pand; @param {object} pl  wallPlanes-vlak; @param {object} L  layoutPlane-uitvoer
 * @returns {object} b.g3d = { plane, L, style, load, gable: bool }
 */
export function recordFront(b, pl, L, style, load) {
  const prev = b.g3d;
  if (prev && prev.plane.len >= pl.len) return prev; // langste straatvlak wint
  const plane = { dx: pl.dx, dz: pl.dz, nx: pl.nx, nz: pl.nz, d: pl.d, u0: pl.u0, len: pl.len, eave: pl.eave, top: pl.top, mid: [...pl.mid] };
  const gable = !!gablePlacement(topKind(b.sr), pl.len, pl.eave, pl.top, !!b.sr?.top);
  b.g3d = { plane, L: { nBays: L.nBays, bayW: L.bayW, gH: L.gH, fH: L.fH, floors: L.floors, cornH: L.cornH, doorBay: L.doorBay, shift: L.shift }, style, load: !!load, gable };
  return b.g3d;
}

/**
 * Raamrechthoeken op het straatvlak volgens de shaderindeling. L = layoutPlane-uitvoer {nBays, bayW, gH, fH, floors,
 * doorBay, shift}. Geeft [{bay, fl, cx, y0, w, h, win}] (cx langs het vlak vanaf u0).
 */
export function windowRects(style, L) {
  const S = STYLE_WINDOW[style] ?? STYLE_WINDOW.S03;
  const W = bayTarget(style), Hn = floorHeight(style), out = [];
  if (!(L?.nBays > 0) || !(L.floors > 0)) return out;
  const sx = L.bayW / W, cellH = Math.min(L.fH, Hn), off = Math.max(L.fH - Hn, 0) * 0.5, sy = cellH / Hn;
  const variant = VARIANT[style] ?? 0;
  for (let fl = 1; fl <= L.floors; fl++) {
    const base = L.gH + (fl - 1) * L.fH + off;
    for (let bay = 0; bay < L.nBays; bay++) {
      const cx = (bay + 0.5 + L.shift) * L.bayW;
      if (cx < 0.3 || cx > L.nBays * L.bayW - 0.3) continue;
      let win = S, w, h, y;
      if (variant === 2 && bay === L.doorBay && fl <= 2 && L.nBays > 2) { // S06-erker (shadercel): breed raam met bovenlicht
        win = { ...S, cols: 3, transom: 0.45, tCols: 6, fw: 0.07 };
        w = W - 0.74; h = 1.75; y = 0.85;
      } else if (S.fill != null) {
        w = W - 2 * S.fill; y = S.y; h = S.h ?? Hn - S.hFromTop - S.y;
      } else {
        const tall = variant === 1 && fl === 1 ? S.tallF : 1;
        w = S.w; h = S.h * tall; y = S.y;
      }
      out.push({ bay, fl, cx, y0: base + y * sy, w: w * sx, h: h * sy, win });
    }
  }
  return out;
}

/**
 * De 3D-voorgevel van één pand in het lokale vlak (x = 0..len langs het vlak, y = wereldhoogte, z naar buiten).
 * @param {object} f  { sr, id, style, len, eave, top, L (layoutPlane), load, wallHex, gable (facades.js-vorm of null),
 *   blocked: [{x0, x1, fl}] (erker/toren: geen raam vanaf verdieping fl in dat x-bereik) }
 * @returns {{relief, glass, windows: number, gable: string|null}}  Mesh3's (lib/facade3dKit.js)
 */
export function buildFacade3d(f) {
  const { sr = {}, id = '', style = 'S03', len, eave, L } = f;
  const relief = createMesh3(), glass = createMesh3();
  const res = { relief, glass, windows: 0, gable: null };
  if (!(len > 1.5) || !(eave > 2.5) || !L) return res;
  const fl = detailFlags(sr, id);
  const plaster = sr.materiaal === 'pleister';
  const wall = sr.kleur ?? f.wallHex ?? '#a8604a';
  const frame = frameOf(sr.kozijn) ?? FRAME_DEFAULT[style] ?? '#ece8de';
  const n = Number(style.slice(1)) || 3;
  // natuursteen/stuc voor lijsten en dorpels; pleister = lichtere tint van de muur, Amsterdamse School = donkere baksteen
  const stone = sr.accent ?? (plaster ? hexInt(shade(wall, lum(wall) > 0.75 ? -0.06 : 0.18)) : n <= 5 ? STONE : n === 6 ? shade(wall, -0.22) : n === 7 ? '#cfcac0' : '#5a5d61');
  const brickDark = shade(wall, -0.25);
  const cornH = CORNICE_HEIGHT[style] ?? 0.5;
  const cornBot = eave - cornH;
  const h = (s) => hash01(id, s);
  const ornate = n === 2 || n === 4 ? h('g3d-orn') < 0.55 || fl.festoons : fl.festoons;

  // --- topgevel / kroonlijst --------------------------------------------------------------------------------------
  const kind = f.gable === undefined ? topKind(sr) : f.gable;
  const gp = gablePlacement(kind, len, eave, f.top ?? eave, !!sr.top);
  const cornice = (y, hgt, d, withConsoles) => {
    ledge(relief, -0.08, len + 0.08, profileAt('kroon', y, hgt, d), stone);
    if (withConsoles && L.nBays > 0) for (let k = 0; k <= L.nBays; k++) {
      const x = Math.min(len - 0.12, Math.max(0.12, (k + L.shift) * L.bayW));
      consoleAt(relief, x, y + hgt * 0.12, Math.min(0.55, hgt * 1.1), d * 0.75, stone);
    }
  };
  const corniceD = { S01: 0.2, S02: 0.35, S03: 0.48, S04: 0.45, S05: 0.32, S06: 0.18, S07: 0.08, S08: 0.06 }[style] ?? 0.3;
  if (gp && kind !== 'lijst') {
    res.gable = kind;
    if (gp.pointed || n <= 5) ledge(relief, -0.06, len + 0.06, profileAt('cordon', gp.y0 - 0.16, 0.2, 0.16), stone); // voetlijst
    const H0 = gable(relief, kind, len / 2, gp.y0, kind === 'orn' ? Math.min(5, Math.max(2.4, len * 0.45)) : len, gp.H, wall, plaster ? stone : sr.accent ?? STONE,
      { steps: Math.max(3, Math.min(6, Math.round(len / 1.5))), krullen: true });
    const zf = 0.06, shift = (M, i0) => { for (let k = i0 + 2; k < M.p.length; k += 3) M.p[k] += zf; };
    const r0 = relief.p.length, g0 = glass.p.length;
    if (fl.oculus || (kind === 'hals' && gp.H < 3.4)) oculus(relief, glass, len / 2, gp.y0 + gp.H * 0.42, Math.min(0.42, gp.H * 0.14), frame, stone);
    else if (gp.H > 2.2) {
      const aw = Math.min(0.95, len * 0.16), ah = Math.min(1.25, gp.H * 0.36);
      glass.seed = h('zolder');
      pane(relief, glass, len / 2, gp.y0 + 0.55, aw, ah, { frame, fw: 0.07, fd: 0.07, cols: 2, rows: n <= 2 ? 2 : 1, bar: 0.04, rise: n === 4 || n === 5 ? 0.2 : 0 });
      sill(relief, len / 2, gp.y0 + 0.55, aw, stone);
    }
    if (fl.cartouche && gp.H > 2.6) cartouche(relief, len / 2, Math.min(H0 - 0.6, gp.y0 + gp.H * 0.75), 0.36, 0.26, stone, wall);
    shift(relief, r0); shift(glass, g0);
  } else if (gp && kind === 'lijst') {
    res.gable = 'lijst';
    cornice(gp.pointed ? eave - 0.05 : Math.max(cornBot, (f.top ?? eave) - cornH), Math.max(0.45, cornH + 0.1), Math.max(corniceD, 0.3), fl.consoles || n === 3 || n === 4);
  } else if (n >= 7) {
    box(relief, -0.05, len + 0.05, eave - 0.28, eave + 0.04, 0, corniceD + 0.04, stone); // daktrim
  } else {
    cornice(cornBot, Math.max(0.35, cornH), corniceD, fl.consoles);
  }

  // --- puilijst en verdiepingslijsten ------------------------------------------------------------------------------
  if (L.gH > 2 && L.gH < eave - 1) {
    if (n >= 7) box(relief, -0.02, len + 0.02, L.gH - 0.05, L.gH + 0.22, 0, 0.1, stone);
    else ledge(relief, -0.04, len + 0.04, profileAt('cordon', L.gH - 0.08, 0.26, 0.17), stone);
  }
  for (let k = 1; k < L.floors; k++) {
    const y = L.gH + k * L.fH;
    if (n === 2 || n === 4 || n === 5) ledge(relief, 0, len, profileAt('cordon', y - 0.1, 0.18, 0.1), stone);
    else if (n === 7) box(relief, 0, len, y - 0.18, y + 0.14, 0, 0.07, stone);
    else if (n === 8) box(relief, 0, len, y - 0.06, y + 0.06, 0, 0.04, stone);
    else if (n === 3 && plaster) ledge(relief, 0, len, profileAt('band', y - 0.06, 0.12, 0.05), stone);
    else ledge(relief, 0, len, profileAt('band', y - 0.07, 0.14, 0.05), n === 6 ? brickDark : n === 1 ? brickDark : stone); // S01/S03/S06: rollaag/band
  }
  // pui: penanten aan beide kanten (schaduwrand op ooghoogte), tenzij de spec al een puikader of puivorm heeft
  if (L.gH > 2.2 && !sr.puibekleding && !sr.puivorm && ['etalage', 'horeca', 'modern', 'kantoor'].includes(sr.pui)) {
    const pc = plaster ? shade(wall, -0.06) : n >= 7 ? stone : shade(wall, -0.08), pw = Math.min(0.42, len * 0.07);
    for (const x of [0.04, len - 0.04 - pw]) {
      box(relief, x, x + pw, 0, L.gH - 0.08, 0, 0.1, pc, 'FLRT');
      box(relief, x - 0.03, x + pw + 0.03, 0, 0.4, 0, 0.14, shade(pc, -0.12)); // neut
    }
  }
  // laag 1 (afgeleide spec, lib/laag1.js): hardstenen plint onder de gevel; lees als voet en scheidt gevel en stoep
  if (sr.auto && n <= 6) box(relief, -0.02, len + 0.02, 0, n === 6 ? 0.42 : 0.55, 0, 0.05, n === 6 ? shade(wall, -0.35) : '#57544f', 'FLRT');
  if (fl.bands) for (let y = L.gH + 0.9; y < cornBot - 0.3; y += 0.9) box(relief, 0, len, y, y + 0.16, 0, 0.012, fl.bands); // speklagen

  // --- hoeken: pilasters, lisenen, blokhoeken -----------------------------------------------------------------------
  const yTop = gp && kind !== 'lijst' ? eave - 0.2 : cornBot;
  const y0Corner = L.gH > 2 ? L.gH + 0.12 : 0.3;
  if (fl.quoins || (n === 4 && plaster && h('g3d-q') < 0.5)) {
    quoins(relief, 0.02, 1, y0Corner, yTop, shade(stone, 0.06));
    quoins(relief, len - 0.02, -1, y0Corner, yTop, shade(stone, 0.06));
  } else if (fl.pilasters || ((n === 2 || n === 4) && len >= 4.5)) {
    const pw = Math.min(0.45, len * 0.06);
    pilaster(relief, pw / 2 + 0.03, pw, y0Corner, yTop, stone, 0.09);
    pilaster(relief, len - pw / 2 - 0.03, pw, y0Corner, yTop, stone, 0.09);
  }
  if ((fl.lisenen || (n === 6 && len > 7 && h('g3d-lis') < 0.6)) && L.nBays > 1) {
    for (let k = 0; k <= L.nBays; k++) {
      const x = Math.min(len - 0.15, Math.max(0.15, (k + L.shift) * L.bayW));
      box(relief, x - 0.13, x + 0.13, y0Corner, yTop, 0, 0.09, n === 6 ? shade(wall, -0.12) : stone, 'FLRT');
    }
  }
  if (n === 7 && L.nBays > 0) { // betonraster: stijlen op de asgrenzen (shader: 0,18 m)
    for (let k = 0; k <= L.nBays; k++) {
      const x = Math.min(len - 0.1, Math.max(0.1, (k + L.shift) * L.bayW));
      box(relief, x - 0.1, x + 0.1, L.gH, cornBot, 0, 0.12, stone, 'FLR');
    }
  }

  // --- ramen ------------------------------------------------------------------------------------------------------
  const rise0 = sr.raam === 'rond' ? 'half' : sr.raam === 'segment' ? 0.25 : null;
  if (!f.load) {
    for (const r of windowRects(style, L)) {
      if ((f.blocked ?? []).some((b) => r.fl >= b.fl && r.cx + r.w / 2 > b.x0 && r.cx - r.w / 2 < b.x1)) continue;
      const S = r.win;
      const rise = fl.pointed ? r.w * 0.75 : rise0 === 'half' ? r.w / 2 : rise0 != null ? r.w * rise0 : S.rise ? S.rise * (r.w / (S.w ?? r.w)) : 0;
      glass.seed = h(`raam:${r.bay}:${r.fl}`);
      const sx = r.w / (S.w ?? r.w);
      if (n === 2 || (n === 4 && plaster) || n === 5 && plaster) surround(relief, r.cx, r.y0, r.w, r.h, stone, 0.12, 0.05);
      // negge: donkere schaduwrand rond het kozijn (leest als diepte, het muurvlak is plat)
      if (!rise) box(relief, r.cx - r.w / 2 - 0.07, r.cx + r.w / 2 + 0.07, r.y0 - 0.02, r.y0 + r.h + 0.05, 0, 0.01, shade(wall, -0.55), 'F');
      pane(relief, glass, r.cx, r.y0, r.w, r.h, {
        frame, fw: S.fw * Math.min(1.2, Math.max(0.8, sx)), fd: n >= 8 ? 0.05 : 0.08, cols: S.cols, rows: S.rows, bar: S.bar,
        transom: S.transom ?? 0, tCols: S.tCols ?? 0, rise, pointed: !!fl.pointed,
      });
      // dorpel
      if (n === 6) sill(relief, r.cx, r.y0, r.w, '#6b6660', 0.16, 0.1);
      else if (n !== 1 && n !== 8) sill(relief, r.cx, r.y0, r.w, stone);
      // latei/boog
      const top = r.y0 + r.h;
      if (n === 1) rods(relief, archPoints(r.cx, top + 0.02, r.w / 2 + 0.15, 0.22, false, 6), 0.18, 0, 0.03, brickDark);
      else if (n === 2) lintel(relief, r.cx, top + 0.02, r.w, stone, 'kuif');
      else if (n === 3) lintel(relief, r.cx, top + 0.01, r.w, plaster ? stone : brickDark, plaster ? 'kuif' : 'strek');
      else if ((n === 4 || n === 5) && rise > 0.05 && !fl.pointed) lintel(relief, r.cx, top + 0.08, r.w, stone, 'boog', rise);
      else if (n === 4) lintel(relief, r.cx, top + 0.02, r.w, stone, 'steen');
      else if (n === 6) ledge(relief, r.cx - r.w / 2 - 0.12, r.cx + r.w / 2 + 0.12, profileAt('band', top + 0.02, 0.22, 0.04), brickDark);
      // sierwerk: festoen onder de ramen van de eerste verdieping (classicistisch/eclectisch)
      if (ornate && r.fl === 1 && (n === 2 || n === 4 || fl.festoons) && r.y0 - L.gH > 0.75) festoon(relief, r.cx - r.w * 0.38, r.cx + r.w * 0.38, r.y0 - 0.22, stone, 0.18);
      res.windows++;
    }
  }
  // cartouche boven het middelste raam als er geen topgevel is om hem in te zetten
  if (fl.cartouche && !(gp && kind !== 'lijst') && L.floors > 0) cartouche(relief, len / 2, cornBot - 0.45, 0.34, 0.24, stone, wall);
  return res;
}

