// Landmarks voor het Verken-menu (toets V) en de kaartpictogrammen. Eén item per herkenbare plek.
// at = doelpunt [x, z] (meestal Wikidata-coördinaat, public/wikidata.json), walk = loopspawn [x, z, h] (h in rad, 0 = noord),
// view = camerastandpunt {pos: [x, h, z], look: [x, h, z], fov} met h boven de grond (zoals ?campos=&look=&fov=).
// Standpunten met (doc) komen uit docs/panden/*.md (fotovergelijking); de rest is gekozen met een zichtlijntoets op de
// BAG-hoogtes (scratch-script) en gecontroleerd met `npm run verify:spawnlinks -- --filter verken.md`.
// Beschrijvingen: feitelijk en neutraal, aangevuld vanuit Wikidata (CC0) waar die een omschrijving had.
// Nieuw landmark: item toevoegen, `npx vitest run tests/verken.test.js` (spawn binnen het speelgebied) en de URL in docs/verken.md.

export const LANDMARKS = [
  {
    id: 'martinitoren', name: 'Martinitoren', cat: 'kerk', qid: 'Q1897266', at: [103.6, 25.9],
    text: "De 'Olle Grieze': met bijna 97 meter de hoogste toren van de stad, voltooid in 1482 naast de Martinikerk.",
    walk: [70, 70, 0.65], view: { pos: [36.65, 30.62, 52.79], look: [120.56, 42.1, -0.38], fov: 59 }, // (doc)
  },
  {
    // Loopspawn voorlopig aan de voet van de toren; agent `torenuitzicht` maakt de toren beklimbaar (deur + E) en levert de deurspawn.
    id: 'martinitoren-uitzicht', name: 'Uitzicht vanaf de Martinitoren', cat: 'kerk', at: [103.6, 25.9],
    text: 'Bezoekers kunnen de Martinitoren beklimmen tot de omloop. Van daaraf kijk je over de Grote Markt, de binnenstad en het Groninger land.',
    walk: [88, 42, 0.77], view: { pos: [99.4, 52, 31.5], look: [40, 30, 110], fov: 70 },
  },
  {
    id: 'martinikerk', name: 'Martinikerk', cat: 'kerk', qid: 'Q1905634', at: [153.1, -12.1],
    text: 'Gotische hoofdkerk van de stad aan het Martinikerkhof; de oudste delen zijn uit de 13e eeuw. Bekend om het grote orgel en de muurschilderingen.',
    walk: [173.5, -42.6, -2.55], view: { pos: [202.6, 18, 37.4], look: [153.1, 15, -12.1], fov: 60 },
  },
  {
    id: 'aakerk', name: 'Der Aa-kerk', cat: 'kerk', qid: 'Q2255378', at: [-281.5, 322.2],
    text: 'Kerk aan het Akerkhof, vroeger de kerk van de schippers en kooplieden aan de A. De barokke torenspits is uit het begin van de 18e eeuw.',
    walk: [-235, 330, -1.4], view: { pos: [-253.92, 1.86, 359.38], look: [-332.71, 42.53, 313.15], fov: 66 }, // (doc)
  },
  {
    id: 'forum', name: 'Forum Groningen', cat: 'cultuur', qid: 'Q3076424', at: [255.2, 53.7],
    text: 'Cultureel centrum aan de Nieuwe Markt, geopend in 2019, met bibliotheek, bioscoop, expositiezalen en een dakterras met uitzicht over de stad.',
    walk: [215, 62, 1.37], view: { pos: [150, 1.6, 88], look: [230, 22, 62], fov: 50 }, // (doc)
  },
  {
    id: 'stadhuis', name: 'Stadhuis', cat: 'plein', qid: 'Q4442092', at: [11.3, 119],
    text: 'Neoclassicistisch stadhuis aan de Grote Markt, voltooid in 1810 naar een ontwerp van Jacob Otten Husly.',
    walk: [60, 85, -2.18], view: { pos: [100.43, 11.8, 70.51], look: [44.65, 11.8, 92.6], fov: 29 }, // (doc)
  },
  {
    id: 'goudkantoor', name: 'Goudkantoor', cat: 'plein', qid: 'Q5588164', at: [-44.4, 118.6],
    text: 'Renaissancegebouw uit 1635 aan het Waagplein, gebouwd als provinciaal ontvangkantoor. De naam komt van het goud- en zilverkantoor dat er later zat.',
    walk: [5, 98, -1.97], view: { pos: [-44.4, 4, 142.6], look: [-44.4, 6, 118.6], fov: 60 },
  },
  {
    id: 'grotemarkt', name: 'Grote Markt', cat: 'plein', qid: 'Q2513251', at: [51, 86],
    text: 'Het centrale plein van Groningen, met het Stadhuis, de Martinitoren en markt op dinsdag, vrijdag en zaterdag.',
    walk: [47, 113.5, 0.14], view: { pos: [51, 25, 14], look: [51, 5, 86], fov: 60 },
  },
  {
    id: 'waagplein', name: 'Waagplein', cat: 'plein', at: [3, 102],
    text: 'Plein tussen de Grote Markt en de Vismarkt, genoemd naar de vroegere stadswaag. Hier staat het Goudkantoor.',
    walk: [-5, 120, 0.42], view: { pos: [13.3, 10, 126.9], look: [3, 4, 102], fov: 60 },
  },
  {
    id: 'vismarkt', name: 'Vismarkt', cat: 'markt', qid: 'Q2061419', at: [-100, 240],
    text: 'Langgerekt marktplein tussen het Waagplein en de A-kerk, met de Korenbeurs en een warenmarkt op dinsdag, vrijdag en zaterdag.',
    walk: [-122, 236, 1.75], market: true, view: { pos: [-100, 18, 330], look: [-100, 4, 240], fov: 60 },
  },
  {
    id: 'korenbeurs', name: 'Korenbeurs', cat: 'markt', qid: 'Q2455191', at: [-210.9, 303.9],
    text: 'Neoclassicistische graanbeurs uit 1865 aan de Vismarkt, met zuilen en beelden van Mercurius, Neptunus en Ceres. Nu een supermarkt.',
    walk: [-153.9, 273.4, -2.06], view: { pos: [-140.25, 6.3, 267.19], look: [-181.2, 6.3, 285.85], fov: 31 }, // (doc)
  },
  {
    id: 'prinsenhof', name: 'Prinsenhof', cat: 'kerk', qid: 'Q2187340', at: [140.5, -128.5],
    text: 'Gebouwencomplex bij de Martinikerk, ooit klooster, bisschoppelijk hof en verblijf van de stadhouder. Nu een hotel.',
    walk: [175, -110, -1.08], view: { pos: [190.5, 6, -128.5], look: [140.5, 8, -128.5], fov: 60 },
  },
  {
    id: 'prinsentuin', name: 'Prinsenhoftuin', cat: 'park', qid: 'Q2367360', at: [140.5, -190.3],
    text: 'Renaissancetuin uit 1625 achter het Prinsenhof, met hagen, rozen en een kruidentuin. De zonnewijzer staat op de Gardepoort.',
    walk: [133.1, -179, 0.58], view: { pos: [177.5, 8, -175], look: [140.5, 2, -190.3], fov: 60 },
  },
  {
    id: 'academiegebouw', name: 'Academiegebouw', cat: 'universiteit', qid: 'Q2336891', at: [-242.3, 30],
    text: 'Hoofdgebouw van de Rijksuniversiteit Groningen (gesticht in 1614), in neorenaissancestijl geopend in 1909 aan het Broerplein.',
    walk: [-205, 35, -1.44], view: { pos: [-217.2, 6, 41.0], look: [-228.2, 14, 17.5], fov: 62 }, // frontaal vanaf het Academieplein (docs/panden/academiegebouw.md)
  },
  {
    id: 'ub', name: 'Universiteitsbibliotheek', cat: 'universiteit', qid: 'Q200899', at: [-241.9, 55.7],
    text: 'De Universiteitsbibliotheek aan de Broerstraat, tegenover het Academiegebouw.',
    walk: [-187, 52.5, -1.63], view: { pos: [-241.9, 5, 28], look: [-241.9, 13, 55.7], fov: 68 }, // vanaf het Academieplein (oude standpunt stond tegen de gevel)
  },
  {
    id: 'harmonie', name: 'Harmoniecomplex', cat: 'universiteit', qid: 'Q2526574', at: [-358.8, 25.9],
    text: 'Universiteitscomplex aan het Harmonieplein, gebouwd achter de gevel van concertgebouw De Harmonie uit 1856.',
    walk: [-326, 30, -1.45], view: { pos: [-308.8, 6, 25.9], look: [-358.8, 10, 25.9], fov: 60 },
  },
  {
    id: 'oudeboteringestraat', name: 'Oude Boteringestraat', cat: 'universiteit', at: [-150, -50],
    text: 'Statige straat van de binnenstad naar de Boteringebrug, met grachtenpanden en universiteitsgebouwen.',
    walk: [-145.7, -24.3, -0.17], view: { pos: [-118, 4, 35], look: [-175, 5, -70], fov: 60 },
  },
  {
    id: 'museum', name: 'Groninger Museum', cat: 'museum', qid: 'Q1542668', at: [-62.8, 829.1],
    text: 'Museum voor kunst en geschiedenis op een eiland in het Verbindingskanaal tegenover het station, geopend in 1994 en ontworpen onder leiding van Alessandro Mendini.',
    walk: [-100, 860, 0.88], view: { pos: [-164.4, 15, 787], look: [-62.8, 15, 829.1], fov: 60 },
  },
  {
    id: 'station', name: 'Hoofdstation', cat: 'station', qid: 'Q17937', at: [-173.8, 983.4],
    text: 'Station Groningen uit 1896, ontworpen door Isaac Gosschalk, met een rijk versierde stationshal.',
    walk: [-183, 922, 2.99], view: { pos: [-256.9, 8, 949], look: [-173.8, 12, 983.4], fov: 60 },
  },
  {
    id: 'peerd', name: 'Peerd van Ome Loeks', cat: 'station', qid: 'Q2676704', at: [-177.6, 915.5],
    text: 'Beeld uit 1959 van Jan de Baat op het Stationsplein: voerman Ome Loeks met zijn paard.',
    walk: [-170, 905, -2.52], view: { pos: [-164.9, 3, 902.8], look: [-177.6, 2.5, 915.5], fov: 60 },
  },
  {
    id: 'emmaviaduct', name: 'Emmaviaduct', cat: 'water', at: [-339, 897],
    text: 'Verkeersviaduct over het spoor ten westen van het station, tussen het Emmaplein en de wijken aan de zuidkant.',
    walk: [-320, 880, -2.3], view: { pos: [-312.2, 10, 832.3], look: [-339, 5, 897], fov: 60 },
  },
  {
    id: 'paviljoen', name: 'Noorderplantsoen: Paviljoen', cat: 'park', at: [-726, -569],
    text: 'Het Noorderplantsoen is een stadspark in Engelse landschapsstijl op de plek van de oude vestingwerken. Elke zomer is hier festival Noorderzon.',
    walk: [-735, -552, 0.49], view: { pos: [-741, 2, -549], look: [-726, 3.2, -569], fov: 60 }, // (doc)
  },
  {
    id: 'muziekkoepel', name: 'Noorderplantsoen: Muziekkoepel', cat: 'park', at: [-718, -650],
    text: 'Muziekkoepel in het Noorderplantsoen, tussen de vijvers en de gazons van het park.',
    walk: [-707, -641, -0.89], view: { pos: [-707, 2, -641], look: [-718, 3, -650], fov: 60 }, // (doc)
  },
  {
    id: 'ossenmarkt', name: 'Ossenmarkt', cat: 'plein', qid: 'Q2489908', at: [-251, -270],
    text: 'Plein in het noorden van de binnenstad, vroeger de veemarkt, met statige panden uit de 17e en 18e eeuw.',
    walk: [-240, -262, -0.94], view: { pos: [-208.6, 10, -227.6], look: [-251, 6, -270], fov: 60 },
  },
  {
    id: 'nieuwekerk', name: 'Nieuwe Kerk', cat: 'kerk', qid: 'Q2171982', at: [-340.2, -407],
    text: 'Kerk uit 1660 aan het Nieuwe Kerkhof, gebouwd in de noordelijke stadsuitbreiding van de 17e eeuw.',
    walk: [-322, -380, -0.59], view: { pos: [-306.3, 10, -373.1], look: [-340.2, 20, -407], fov: 60 },
  },
  {
    id: 'ebbingekwartier', name: 'Ebbingekwartier', cat: 'cultuur', at: [-180, -480],
    text: 'Wijk aan de Nieuwe Ebbingestraat en het Boterdiep op het terrein van de voormalige gasfabriek, met nieuwe woningen en ateliers.',
    walk: [-205, -480, 1.57], view: { pos: [-250, 15, -480], look: [-180, 4, -480], fov: 60 },
  },
  {
    id: 'noorderhaven', name: 'Noorderhaven', cat: 'water', at: [-520, -80],
    text: 'Haven aan de noordwestkant van de binnenstad, met woonschepen en oude pakhuizen langs de kades.',
    walk: [-462.8, -77.8, -1.53], view: { pos: [-450.5, 10, -109.5], look: [-520, 3, -80], fov: 60 },
  },
  {
    id: 'hogedera', name: 'Hoge en Lage der A', cat: 'water', at: [-540, 110],
    text: 'Kades aan weerszijden van de A met pakhuizen, woonboten en de Visserbrug: een van de bekendste stadsgezichten.',
    walk: [-524.5, 147.8, -0.39], view: { pos: [-517, 8, 165.4], look: [-540, 6, 110], fov: 60 },
  },
  {
    id: 'pepergasthuis', name: 'Pepergasthuis', cat: 'kerk', qid: 'Q2179815', at: [319.6, 233.5],
    text: 'Middeleeuws gasthuis aan de Peperstraat met een stille binnenhof en de Pepergasthuiskerk.',
    walk: [303, 220, 2.25], view: { pos: [302.6, 4, 216.5], look: [319.6, 5, 233.5], fov: 60 },
  },
  {
    id: 'jozefkathedraal', name: 'Sint-Jozefkathedraal', cat: 'kerk', qid: 'Q1848887', at: [418, 520.2],
    text: 'Neogotische kathedraal van Pierre Cuypers uit de jaren 1880, de kerk van het bisdom Groningen-Leeuwarden.',
    walk: [400, 480, 2.72], view: { pos: [354.4, 12, 456.6], look: [418, 25, 520.2], fov: 60 },
  },
  {
    id: 'herestraat', name: 'Herestraat', cat: 'markt', at: [110, 350],
    text: 'De drukste winkelstraat van Groningen, van de Grote Markt naar het Hereplein.',
    walk: [80, 300, 2.6], view: { pos: [70, 4, 280], look: [130, 4, 420], fov: 60 },
  },
  {
    id: 'folkingestraat', name: 'Folkingestraat', cat: 'markt', at: [-115, 440],
    text: 'Winkelstraat met veel kleine zaken van de Vismarkt naar het Zuiderdiep, met de voormalige synagoge.',
    walk: [-125, 400, 2.9], view: { pos: [-140, 3.5, 360], look: [-95, 4, 480], fov: 60 },
  },
  {
    id: 'zuiderdiep', name: 'Gedempte Zuiderdiep', cat: 'markt', at: [-100, 525],
    text: 'Brede straat aan de zuidkant van de binnenstad, ooit een gracht die in de 19e eeuw werd gedempt.',
    walk: [-61, 519.7, -1.71], view: { pos: [-26.1, 8, 555.6], look: [-100, 5, 525], fov: 60 },
  },
  {
    id: 'poelestraat', name: 'Poelestraat en Peperstraat', cat: 'uitgaan', at: [300, 115],
    text: 'Het uitgaanshart van Groningen, met kroegen en terrassen die tot laat open zijn.',
    walk: [240, 117, 1.54], view: { pos: [235, 4, 117], look: [330, 4, 110], fov: 60 },
  },
  {
    id: 'stadsschouwburg', name: 'Stadsschouwburg', cat: 'cultuur', qid: 'Q4356153', at: [362.2, -129],
    text: 'Negentiende-eeuws theater aan de Turfsingel, een rijksmonument.',
    walk: [397, -172, -2.46], view: { pos: [406.5, 5, -147.4], look: [362.2, 10, -129], fov: 60 },
  },
  {
    id: 'provinciehuis', name: 'Provinciehuis', cat: 'cultuur', qid: 'Q2525818', at: [253, -122.3],
    text: 'Zetel van de provincie Groningen aan het Martinikerkhof.',
    walk: [215, -100, 1.04], view: { pos: [220, 5, -122.3], look: [253, 10, -122.3], fov: 60 },
  },
  {
    id: 'pelstergasthuis', name: 'Pelstergasthuis', cat: 'kerk', qid: 'Q1832871', at: [-11.7, 407.4],
    text: 'Een van de oudste gasthuizen van Groningen, aan de Pelsterstraat, met een hofje en de Pelstergasthuiskerk.',
    walk: [0, 395, -2.39], view: { pos: [16, 4, 395.9], look: [-11.7, 5, 407.4], fov: 60 },
  },
  {
    id: 'oosterpoort', name: 'De Oosterpoort', cat: 'cultuur', qid: 'Q2317981', at: [654.5, 616.8],
    text: 'Concert- en congresgebouw uit 1973 in de Oosterpoortwijk.',
    walk: [604.3, 621.3, 1.48], view: { pos: [560, 14, 640], look: [654.5, 6, 616.8], fov: 60 },
  },
  {
    id: 'paterswoldseweg', name: 'Paterswoldseweg', cat: 'water', at: [-665, 950],
    text: 'Uitvalsweg naar het zuiden vanaf het Emmaplein; bij het station gaat het spoor er over een viaduct overheen.',
    walk: [-660, 930, -2.9], view: { pos: [-660, 4, 928], look: [-664, 3, 1010], fov: 60 },
  },
];
