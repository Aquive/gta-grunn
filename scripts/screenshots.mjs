import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { GPU_ARGS } from './lib/browserArgs.mjs';

const PORT = process.env.PORT ?? '5179';
const URL = `http://localhost:${PORT}/`;
// Vaste speldatum (zomer, middag 21 juni), zodat zon, seizoen en bladkleur niet per dag van het jaar wisselen.
const DATE = '2026-06-23';
const withDate = (q) => (/[?&]date=/.test(q) ? q : `${q}${q.includes('?') ? '&' : '?'}date=${DATE}`);
const spots = [
  { name: 'titel', query: '', noKey: true },
  { name: 'spawn', query: '' },
  { name: 'nacht', query: '?time=night' },
  { name: 'avond', query: '?time=evening' },
  { name: 'water', query: '?cam=-92,-273&from=s&d=40&y=25' },
  { name: 'martinitoren', query: '?x=70&z=120&h=0.42' },
  { name: 'academiegebouw', query: '?x=-267.9&z=5.6&h=0.49' },
  { name: 'straat', query: '?x=-71&z=31&h=1.19' },
  { name: 'auto', query: '?x=0&z=30&h=2.3' },
  { name: 'auto-front', query: '?cam=car&x=0&z=30&h=2.3' },
  { name: 'missie', query: '', press: 'w' },
  { name: 'aakerk', query: '?x=-246.2&z=373.1&h=-0.55' },
  ...['martinitoren', 'aakerk', 'academiegebouw', 'forum', 'stadhuis', 'korenbeurs', 'nieuwekerk', 'martinikerk']
    .map((id) => ({ name: `cam-${id}`, query: `?cam=${id}` })),
  { name: 'changelog', query: '', click: '#whatsnew-panel .wn-all' },
  // Grachten (taak 25): Herebrug ligt in OSM als knoop (geen weg), 40 m ervoor; Diepenring bij de Kijk in 't Jatbrug
  { name: 'herebrug', query: '?x=260&z=789&h=-0.41' },
  { name: 'diepenring', query: '?x=-362&z=-121&h=-0.4' },
  { name: 'changelog', query: '', click: '#whatsnew' },
  { name: 'kaart', query: '', key: 'k' },
  { name: 'menu', query: '', key: 'Escape' },
  { name: 'cam-academiegebouw-s', query: '?cam=academiegebouw&from=s' },
  { name: 'cam-korenbeurs-se', query: '?cam=korenbeurs&from=se' },
  { name: 'cam-korenbeurs-ne', query: '?cam=korenbeurs&from=ne' },
  // Grote Markt (taak 17)
  { name: 'grotemarkt-west', query: '?x=40&z=30&h=-1.57' },
  // Straatobjecten (taak 18): halte Zuiderdiep met bus, 30 m ervoor
  { name: 'props', query: '?x=276.3&z=409.8&h=0.92' },
  { name: 'props-halte', query: '?cam=300.2,391.7&from=n&d=14&y=4' },
  { name: 'herestraat', query: '?x=-20&z=150&h=0' },
  { name: 'winkelborden', query: '?x=-39.2&z=147.8&h=0.93' },
  { name: 'cam-stadhuis-e', query: '?cam=stadhuis&from=e' },
  { name: 'cam-goudkantoor', query: '?cam=-15,101&from=ne&d=35&y=16' },
  { name: 'cam-grotemarkt-noordwand', query: '?cam=60,20&from=s' },
  { name: 'vismarkt', query: '?x=-124.5&z=240.5&h=1.03' },
  { name: 'terras', query: '?x=85&z=100&h=3.14' },
  // Taak 34: Prinsenhof, Harmonie/UB, Herestraat-puien, Waagstraat-erkers
  { name: 'cam-prinsenhof', query: '?cam=prinsenhof&from=n&d=90&y=45' },
  { name: 'cam-prinsenhof-poort', query: '?cam=150.6,-255.9&from=s&d=22&y=5' },
  { name: 'cam-harmonie', query: '?cam=harmonie&from=se&d=80&y=30' },
  { name: 'cam-ub', query: '?cam=ub&from=se&d=60&y=25' },
  { name: 'herestraat-puien', query: '?cam=8,166&from=nw&d=16&y=4' },
  { name: 'cam-waagstraat', query: '?cam=-47,108&from=sw&d=20&y=6' },
  { name: 'cam-grotemarkt-zuidwand', query: '?cam=100,140&from=n' },
  // Gevelverfijning (taak 28): rij panden van vóór 1700 met trapgevels, deuren en schoorstenen
  { name: 'cam-geveltoppen', query: '?cam=31,226&from=n&d=34&y=12' },
  // Verkeer (taak 40)
  { name: 'verkeer', query: '', press: 'w', hold: 6000 },
  { name: 'herestraat', query: '?x=160&z=530&h=-0.18', wait: 8000 },
  // Sfeer (taak 37): regen, muurreclame
  { name: 'regen', query: '?weather=rain' },
  { name: 'muurreclame', query: '?cam=114,-146&from=sw&d=16&y=5' },
  { name: 'bus', query: '?car=bus' },
  { name: 'race', query: '', key: 'g' },
  // Rechtsverkeer: tegenliggers op een brede tweerichtingsweg (8 m) ten oosten van het centrum
  { name: 'verkeer-tegenliggers', query: '?cars=400&x=353&z=-21&h=2.8&cam=353,-21&from=s&d=30&y=22', wait: 6000 },
  // Marktkramen: dichtbij tussen de kramen op de Vismarkt
  { name: 'markt-close', query: '?cam=-124.5,240.5&from=n&d=7&y=2.0' },
  { name: 'markt-grotemarkt-oost', query: '?cam=122,85&from=w&d=32&y=11' },
  // Arriva-bus dichtbij (T-bus): camera op de busroute, wacht tot er een bus langskomt
  { name: 'bus-close', query: '?cam=339,-121&from=ne&d=11&y=1.8', wait: 6000 },
  { name: 'bus-close-voor', query: '?cam=339,-121&from=n&d=9&y=1.6', wait: 6000 },
  // Zuidstrook (taak 35): Hoofdstation, Groninger Museum, Oosterpoort
  { name: 'cam-station', query: '?cam=station&from=n' },
  { name: 'cam-museum', query: '?cam=museum&from=n' },
  { name: 'cam-oosterpoort', query: '?cam=oosterpoort' },
  { name: 'cam-oosterpoort-pui', query: '?cam=oosterpoort&from=nw&d=90&y=20' },
  // Verdiepte grachten: lage camera langs het Zuiderdiep, kademuur en water 1,3 m onder straat
  { name: 'gracht-kade', query: '?cam=183,-260&from=se&d=25&y=3' },
  // Voetgangers en politie (taak 41)
  { name: 'voetgangers', query: '?x=14&z=168&h=2.68', wait: 6000 },
  { name: 'politie', query: '?cam=car&x=160&z=530&h=-0.18&wanted=3&copd=12', wait: 2000 },
  // Gevelborden: merkstijlen, maten en uithangborden in de Herestraat
  { name: 'herestraat', query: '?x=44&z=228&h=2.67' },
  { name: 'gevelborden', query: '?cam=50,222&from=sw&d=12&y=3' },
  { name: 'uithangborden', query: '?cam=46,148&from=ne&d=9&y=4' },
  // Wegdetails (taak 26): Grote Markt-noord met kinderkopjes, zebrapad close-up, geparkeerde auto's aan de Noorderhaven
  { name: 'grotemarkt-noord', query: '?x=60&z=40&h=0' },
  { name: 'zebrapad', query: '?cam=78.6,-48.2&from=s&d=9&y=5' },
  { name: 'geparkeerd', query: '?cam=-420,-105&from=e&d=16&y=5' },
  // Straatmeubilair (taak 32)
  { name: 'grotemarkt-noord', query: '?cam=0,-45&from=s&d=30&y=6' },
  { name: 'verkeerslicht', query: '?cam=-74.8,-283.9&from=s&d=9&y=3' },
  { name: 'straatnaambordje', query: '?cam=-70,32.6&from=n&d=3&y=2.6' },
  // Gevelkleuren: luchtfoto-achtig overzicht van de binnenstad
  { name: 'cam-overzicht', query: '?cam=0,100&from=s&d=300&y=180' },
  { name: 'monument', query: '?x=108&z=120&h=3.14', wait: 4000 },
  // Bomen (variatie en locaties)
  { name: 'bomen-plantsoen', query: '?cam=-500,-360&from=s&d=60&y=22' },
  { name: 'bomen-ossenmarkt', query: '?cam=125,-8&from=w&d=40&y=10' },
  { name: 'bomen-martinikerkhof', query: '?cam=163,-57&from=n&d=45&y=14' },
  { name: 'bomen-straat', query: '?cam=-150,549&from=w&d=35&y=7' },
  { name: 'bomen-grotemarkt-oost', query: '?cam=100,70&from=w&d=45&y=14' },
  { name: 'monument-gevel', query: '?cam=230,-201&from=s&d=28&y=9' },
  // Gevelclassificatie (taak 45): herenhuizen Oude Boteringestraat, pakhuizen Hoge der A
  { name: 'oude-boteringestraat', query: '?cam=-190,-76&from=e&d=15&y=8' },
  { name: 'hoge-der-a', query: '?cam=-474,156&from=w&d=14&y=7' },
  // dubbele gevelborden (fix signs): plekken waar twee borden op dezelfde gevel overlapten
  { name: 'borden-werkman', query: '?cam=77.8,134.1&from=n&d=14&y=4' },
  { name: 'borden-abn', query: '?cam=64.1,25.5&from=s&d=14&y=4' },
  { name: 'borden-kou', query: '?cam=-14.4,86.1&from=s&d=14&y=4' },
  // Kruidvat Herestraat: bord stond 5 cm voor de gevel (dieptebuffer) -> nu SIGN_OFFSET 15 cm
  { name: 'kruidvat-s8', query: '?cam=-78.6,196.3&from=s&d=8&y=4' },
  { name: 'kruidvat-sw12', query: '?cam=-78.6,196.3&from=sw&d=12&y=4' },
  // Z-fighting: Stationsweg 300 m ver (laagovergangen voetpad/fietspad/klinkers), Grote Markt, kruising met zebra's
  { name: 'zfight-straat-ver', query: '?cam=-260,866&from=e&d=300&y=20' },
  { name: 'zfight-plein', query: '?cam=0,0&from=se&d=120&y=20' },
  { name: 'zfight-kruising', query: '?cam=-23,869&from=se&d=40&y=12' },
  // Toegangsregels + taxi's: vastgezette taxi (?taxi=x,z) met blauw kenteken; Grote Markt van boven zonder auto's
  // (click op de paneeltitel klapt het changelog-paneel in)
  { name: 'taxi', query: '?taxi=353,-21&cam=353,-21&from=se&d=6&y=1.6', wait: 1500, click: '#whatsnew-panel .wn-title' },
  { name: 'grotemarkt-autovrij', query: '?cars=400&cam=30,50&from=s&d=120&y=75', wait: 6000, click: '#whatsnew-panel .wn-title' },
  // Graffiti in steegjes en bouwschutting naast het Forum (OSM way 1268354458)
  { name: 'graffiti-steeg', query: '?cam=-1.1,289.1&from=n&d=6&y=1.8' },
  { name: 'graffiti-steeg2', query: '?cam=284.4,70&from=n&d=7&y=1.8' },
  { name: 'schutting-forum', query: '?cam=250,10&from=se&d=40&y=12' },
  { name: 'schutting-forum-dicht', query: '?cam=262,-9&from=n&d=10&y=2' },
  { name: 'vcp-knip-herestraat', query: '?cars=80&cam=160,520&from=s&d=45&y=22', wait: 6000 },
  { name: 'kruidvat-se15', query: '?cam=-78.6,196.3&from=se&d=15&y=4' },
  { name: 'borden-abn-sw', query: '?cam=64.1,25.5&from=sw&d=18&y=3' },
  // Rijgrens en contextring: auto 12 m voor de noordrand (Nieuwe Ebbingestraat), hoog overzicht op de zuidoostring
  { name: 'rand-dichtbij', query: '?x=-215&z=-501&h=-0.58' },
  { name: 'rand-overzicht', query: '?cam=700,1000&from=se&d=500&y=250&clouds=0', wait: 9000 },
  // Brug in de contextring (Oosterhaven-oost): brugdek boven het verdiepte ringwater
  { name: 'rand-brug', query: '?cam=900,260&from=sw&d=70&y=35', wait: 9000 },
  // Straatnaambordjes: max. 1 per hoek
  { name: 'straatnaam-hoek1', query: '?cam=-230.4,135.3&from=w&d=5&y=2.4', wait: 1500 },
  { name: 'straatnaam-hoek2', query: '?cam=-298.9,123.1&from=sw&d=5&y=2.4', wait: 1500 },
  // Mensfiguren (VAT-voetgangers en -fietsers): Herestraat, fietser op het Vismarkt-fietspad, Grote Markt, variaties (?lineup)
  { name: 'mensen-herestraat', query: '?x=14&z=190&cam=14,190&from=n&d=14&y=3', wait: 3000, click: '#whatsnew-panel .wn-title' },
  { name: 'mensen-fietspad', query: '?x=-173&z=281&cam=-173,285&from=s&d=16&y=4', wait: 10000, click: '#whatsnew-panel .wn-title' },
  { name: 'mensen-overzicht', query: '?x=20&z=20&cam=20,20&from=se&d=45&y=18', wait: 4000, click: '#whatsnew-panel .wn-title' },
  { name: 'mensen-variaties', query: '?lineup=20,20&cam=20,18&from=nw&d=7&y=1.8', click: '#whatsnew-panel .wn-title' },
  // Uitbreiding Hoogkerk: Hoendiep-corridor (weg + kanaal), Kerkstraat en kerk in Hoogkerk, hele kaart (K)
  { name: 'hoendiep-corridor', query: '?x=-2426&z=533&h=-1.47&cam=-2300,560&from=e&d=160&y=60', wait: 6000 },
  { name: 'hoendiep-weg', query: '?x=-2950&z=488&h=-1.5&cam=-2990,487&from=e&d=50&y=7', wait: 6000 },
  { name: 'kerkstraat-hoogkerk', query: '?x=-4392&z=360&h=0&cam=-4392,240&from=s&d=70&y=9', wait: 6000 },
  { name: 'hoogkerk-overzicht', query: '?cam=-4380,300&from=s&d=260&y=120', wait: 6000 },
  { name: 'kaart-hoogkerk', query: '?kaart=heel', key: 'k', wait: 1000 },
  { name: 'rand-corridor', query: '?cam=-2950,395&from=s&d=60&y=25', wait: 6000 },
  { name: 'aweg-aansluiting', query: '?cam=-800,430&from=e&d=110&y=45', wait: 6000 },
  // Studentenverenigingen: Vindicat (Grote Markt) en Dizkartes (Peperstraat), overdag en 's nachts
  { name: 'studenten-vindicat-dag', query: '?cam=118,50&from=w&d=8&y=3.2' },
  { name: 'studenten-vindicat-nacht', query: '?time=night&cam=118,50&from=w&d=8&y=3.2' },
  { name: 'studenten-dizkartes-dag', query: '?cam=297,197&from=e&d=10&y=3.5' },
  { name: 'studenten-dizkartes-nacht', query: '?time=night&cam=297,197&from=e&d=10&y=3.5' },
  // Wagenpark NL: verkeer en parkeerrij met de nieuwe carrosserieën
  { name: 'verkeer-straat', query: '?cars=400&x=-430&z=-100&cam=-420,-105&from=e&d=22&y=4', wait: 8000 },
  { name: 'parkeerrij', query: '?cam=-420,-105&from=se&d=14&y=2.6' },
  // Martinitoren + Martinikerk + Stadhuis (handgemaakt, landmarks-grotemarkt.js); &ly = kijkhoogte
  { name: 'martinitoren-dichtbij', query: '?cam=martinitoren&from=sw&d=75&y=4&ly=40', click: '#whatsnew-panel .wn-title' },
  { name: 'martinitoren-ver', query: '?cam=122,23&from=sw&d=300&y=3&ly=40', click: '#whatsnew-panel .wn-title' }, // vanaf de Vismarkt
  { name: 'martinitoren-nacht', query: '?cam=martinitoren&from=sw&d=75&y=4&ly=40&time=night', click: '#whatsnew-panel .wn-title' },
  { name: 'martinikerk-noord', query: '?cam=martinikerk&from=n&d=85&y=6&ly=15', click: '#whatsnew-panel .wn-title' },
  { name: 'stadhuis-front', query: '?cam=45,93&from=ne&d=45&y=3&ly=9', click: '#whatsnew-panel .wn-title' },
  { name: 'stadhuis-front-nacht', query: '?cam=45,93&from=ne&d=45&y=3&ly=9&time=night', click: '#whatsnew-panel .wn-title' },
  // Haflinger met amazone (debug ?horse=; in het spel alleen in de Kerkstraat van Hoogkerk)
  { name: 'paard-zij', query: '?horse=-71,31&horsestill=0.1&horseh=0&cam=-71,31&from=e&d=4.5&y=2.2', wait: 12000, click: '#whatsnew-panel .wn-title' },
  { name: 'paard-achter', query: '?horse=-71,31&horsestill=0.3&horseh=0&cam=-71,31&from=s&d=4.5&y=2.4', wait: 12000, click: '#whatsnew-panel .wn-title' },
  { name: 'paard-straat', query: '?horse=34,-306&cam=34,-306&from=n&d=16&y=6', wait: 12000, click: '#whatsnew-panel .wn-title' },
  // Echte gevelfoto's uit Mapillary (taak 47): telkens met (na) en zonder (voor, ?photos=0); data lokaal, niet in git
  ...[['grotemarkt', '?cam=166,136&from=e&d=13&y=4'], ['vismarkt', '?cam=-30,212&from=nw&d=26&y=7'], ['oude-ebbinge', '?cam=-5,-227&from=sw&d=7&y=2.5'], ['herestraat', '?cam=160,492&from=w&d=11&y=3']]
    .flatMap(([n, q]) => [{ name: `foto-${n}`, query: q, wait: 2500 }, { name: `foto-${n}-voor`, query: `${q}&photos=0`, wait: 1000 }]),
  // Automatische Mapillary-reviewset: vaste voor/na-camera's voor de tien-gebouwenproef.
  ...[
    ['review-roling', '?cam=-128,26&from=ne&d=15&y=7&ly=8'],
    ['review-calmershuis', '?cam=-136.5,10.7&from=ne&d=14&y=6&ly=7'],
    ['review-dudok', '?cam=-34.4,-334.7&from=nw&d=13&y=4&ly=2.7'],
  ].flatMap(([n, q]) => [
    { name: `${n}-foto`, query: `${q}&photos=1&photoSet=gebouwen-test-10`, wait: 2500, click: '#whatsnew-panel .wn-title' },
    { name: `${n}-generator`, query: `${q}&photos=0`, wait: 1000, click: '#whatsnew-panel .wn-title' },
  ]),
  // Poeleplein: terrasblok in het midden, terrassen langs de gevels (lib/terrace.js); avond met gloeiende heaters
  { name: 'poeleplein-terras', query: '?cam=292,116&from=e&d=28&y=7&ly=1', click: '#whatsnew-panel .wn-title' },
  { name: 'poeleplein-terras-avond', query: '?cam=290,117&from=w&d=30&y=4&ly=1&time=evening', click: '#whatsnew-panel .wn-title' },
  { name: 'poeleplein-terras-nacht', query: '?cam=288,116&from=nw&d=9&y=2.2&ly=1&time=night', click: '#whatsnew-panel .wn-title' },
  // Bevolking: kinderen, vrouwen, ouderen (stok, rollator, pet), kinderwagen en hond aan de lijn; ?crowddemo=x,z[,lengte]
  // zet van elk groepstype één neer op de Grote Markt, de Herestraat-spots tonen de gewone mix (overdag/'s nachts)
  { name: 'mensen-demo', query: '?crowddemo=60,50,3&cam=61.5,48&from=n&d=4.5&y=1.4&ly=0.7', wait: 9000 },
  { name: 'mensen-demo-overzicht', query: '?crowddemo=60,50,4&cam=55,47&from=nw&d=6&y=1.5&ly=0.7', wait: 9000 },
  { name: 'mensen-kinderwagen', query: '?crowddemo=60,50,3&cam=52.5,48.5&from=sw&d=4&y=1.3&ly=0.6', wait: 9000 },
  { name: 'mensen-herestraat', query: '?x=108&z=375&h=0.38&cam=86,318&from=s&d=16&y=1.7&ly=1.1', wait: 20000 },
  { name: 'mensen-herestraat-nacht', query: '?time=night&x=108&z=375&h=0.38&cam=86,318&from=s&d=16&y=1.7&ly=1.1', wait: 20000 },
];
// ONLY=naam1,naam2 beperkt de run tot die spots
const only = process.env.ONLY ? new Set(process.env.ONLY.split(',')) : null;

async function waitForServer(timeoutMs = 15000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try { if ((await fetch(URL)).ok) return; } catch { /* nog niet klaar */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('dev-server startte niet binnen 15 s');
}

// Previewmodus gebruikt de reeds gebouwde dist/ zonder duizenden file-watchers (handig bij grote gegenereerde caches).
const serverArgs = process.env.SCREENSHOT_PREVIEW === '1'
  ? ['vite', 'preview', '--port', PORT, '--strictPort']
  : ['vite', '--port', PORT, '--strictPort'];
const server = spawn('npx', serverArgs, { stdio: 'ignore' });
let browser;
try {
  await waitForServer();
  await mkdir('docs/screenshots', { recursive: true });
  browser = await chromium.launch({ args: GPU_ARGS });
  for (const spot of spots.filter((s) => !only || only.has(s.name))) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(URL + withDate(spot.query));
    await page.waitForSelector('canvas');
    await page.waitForTimeout(1500);
    await page.waitForTimeout(500);
    // titelscherm weghalen (zonder gas te geven), behalve voor de titel-spot
    if (!spot.noKey && !spot.press) { await page.keyboard.press('Shift'); await page.waitForTimeout(200); }
    if (spot.press) { await page.keyboard.down(spot.press); await page.waitForTimeout(3500); await page.keyboard.up(spot.press); }
    // het titelscherm vangt toetsen af tot er geklikt is: eerst wegklikken (klik + korte w), dan pas de spottoets
    if (spot.key) { await page.mouse.click(640, 360); await page.keyboard.down('w'); await page.waitForTimeout(300); await page.keyboard.up('w'); await page.waitForTimeout(500); await page.keyboard.press(spot.key); await page.waitForTimeout(500); }
    await page.waitForTimeout(500 + (spot.wait ?? 0));
    if (spot.press) { await page.keyboard.down(spot.press); await page.waitForTimeout(spot.hold ?? 3500); await page.keyboard.up(spot.press); }
    if (spot.click) { await page.click(spot.click); await page.waitForTimeout(300); }
    await page.screenshot({ path: `docs/screenshots/${spot.name}.png`, timeout: 180000 });
    console.log(`screenshot: docs/screenshots/${spot.name}.png`);
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}
