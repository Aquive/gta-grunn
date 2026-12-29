// Eén bron van waarheid voor alle besturing: gebruikt door de H-overlay, het Esc-menu en de contexthints in de HUD.
// `keys` = opschrift (tokens met spaties; ' / ' = of, ' · ' = daarna/ook, '+' = tegelijk), `text` = vertaalsleutel in strings.js.
// `code` = KeyboardEvent.code dat deze actie in het spel bedient (uniek: tests/controls.test.js bewaakt dubbele toetsen).
// `also` = extra codes die in een bepaalde context (paneel, kaart, vrije camera) dezelfde of een eigen betekenis hebben;
// die mogen dubbel voorkomen. Elke code die ergens in src/ aan een toets hangt, moet hier in `code` of `also` staan
// (tests/controls.test.js leest de bron). `dev` = alleen in dev-modus tonen.
export const CONTROL_GROUPS = [
  { id: 'walk', items: [
    { keys: 'W A S D / pijltjes', text: 'ctl.walk.move', code: 'KeyW', also: ['KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] },
    { keys: 'Shift', text: 'ctl.walk.run', code: 'ShiftLeft', also: ['ShiftRight'] },
    { keys: 'Spatie', text: 'ctl.walk.jump' }, // src/bewegen.js (leuven.site jump.ts); zelfde code als de handrem
    { keys: 'E', text: 'ctl.enter', code: 'KeyE' },
    { keys: 'E', text: 'ctl.inspect' }, // zelfde KeyE (src/interactions.js): bekijken bij poster/monument/bord
    { keys: 'E', text: 'ctl.zip' }, // tokkelbaan Noorderplantsoen (src/zipline.js)
    { keys: 'U', text: 'ctl.unstuck', code: 'KeyU' },
    { keys: 'R', text: 'ctl.respawn', code: 'KeyR' },
  ] },
  { id: 'drive', items: [
    { keys: 'W / S', text: 'ctl.drive' },
    { keys: 'A / D', text: 'ctl.steer' },
    { keys: 'Spatie', text: 'ctl.handbrake', code: 'Space' },
    { keys: 'E', text: 'ctl.exit' },
  ] },
  { id: 'ride', items: [ // fiets, boot, bus: allemaal KeyE om op/in te stappen
    { keys: 'E', text: 'ctl.bike.take' }, // src/rideBike.js
    { keys: 'X', text: 'ctl.bike.bell', code: 'KeyX' },
    { keys: 'Q', text: 'ctl.bike.view', also: ['KeyQ'] }, // src/rideBike.js first person; KeyQ is ook de vrije camera (Q/E omhoog/omlaag)
    { keys: 'E', text: 'ctl.boat' }, // src/boten.js
    { keys: 'W A S D · Shift', text: 'ctl.boat.drive' },
    { keys: 'E', text: 'ctl.ov.ride' }, // src/ov.js (DRIS-balk bovenin)
  ] },
  { id: 'vervoer', items: [ // src/vervoer.js + lib/vervoer.js: direct wisselen, waar je ook bent
    { keys: '1', text: 'ctl.vv.lopen', code: 'Digit1' },
    { keys: '2', text: 'ctl.vv.auto', code: 'Digit2' },
    { keys: '3', text: 'ctl.vv.fiets', code: 'Digit3' },
    { keys: '4', text: 'ctl.vv.board', code: 'Digit4' },
    { keys: 'Tab', text: 'ctl.vv.wheel', also: ['Tab'] }, // ingedrukt houden = keuzebalk (in panelen: volgende tab)
    { keys: 'V', text: 'ctl.vv.doen' }, // Verken-menu, tabblad Doen (lib/activiteiten.js)
  ] },
  { id: 'glide', items: [ // src/glijden.js (zoals leuven.site)
    { keys: 'E', text: 'ctl.glide.launch' },
    { keys: 'Spatie / Shift', text: 'ctl.glide.lift' },
    { keys: 'A / D · W', text: 'ctl.glide.steer' },
    { keys: 'F', text: 'ctl.board', code: 'KeyF' },
    { keys: 'W / S · A / D · Shift', text: 'ctl.board.ride' },
  ] },
  { id: 'camera', items: [
    { keys: 'Klik + sleep', text: 'ctl.drag' },
    { keys: 'P', text: 'ctl.photo', code: 'KeyP' },
    { keys: 'I', text: 'ctl.ansicht', code: 'KeyI' }, // src/ansicht.js
    { keys: 'Y', text: 'ctl.video', code: 'KeyY' }, // src/videoRec.js
    { keys: 'W A S D · Q / E · Shift', text: 'ctl.freecam', code: 'KeyQ' },
    { keys: 'Enter', text: 'ctl.shot', code: 'Enter' }, // src/freecam.js consumeShot
    { keys: 'Z / rechtermuis', text: 'ctl.binoculars', code: 'KeyZ' }, // src/torenUitzicht.js (alleen op de omloop)
  ] },
  { id: 'map', items: [
    { keys: 'K', text: 'ctl.map', code: 'KeyK' },
    { keys: 'Klik op minimap', text: 'ctl.minimapClick' },
    { keys: '+ / −', text: 'ctl.zoom', code: 'NumpadAdd', also: ['NumpadSubtract', 'Equal', 'Minus'] },
    { keys: '0', text: 'ctl.zoomReset', code: 'Digit0', also: ['Numpad0'] },
    { keys: 'W A S D / pijltjes', text: 'ctl.map.pan' }, // op de grote kaart (src/bigmap.js), zelfde codes als lopen
    { keys: 'Klik', text: 'ctl.map.waypoint' },
    { keys: '/', text: 'ctl.map.search', code: 'Slash' },
    { keys: 'V', text: 'ctl.verken', code: 'KeyV' },
    { keys: 'O', text: 'ctl.route', code: 'KeyO' },
    { keys: 'L', text: 'ctl.link', code: 'KeyL' },
  ] },
  { id: 'missions', items: [
    { keys: 'N', text: 'ctl.mission', code: 'KeyN' },
    { keys: 'G', text: 'ctl.race', code: 'KeyG' },
    { keys: 'B', text: 'ctl.highscores', code: 'KeyB' },
    { keys: 'E', text: 'ctl.minigame' }, // src/minigames.js: bij een snackbar of café
  ] },
  { id: 'panels', items: [ // toetsen binnen panelen (Verken, minigames, grote kaart): die vangen de toets zelf af
    { keys: '↑ / ↓ · ← / →', text: 'ctl.panel.pick', also: ['PageUp', 'PageDown'] },
    { keys: 'Enter · Shift+Enter · Ctrl+Enter', text: 'ctl.panel.go', also: ['NumpadEnter'] },
    { keys: 'Tab', text: 'ctl.panel.tab', code: 'Tab' },
    { keys: 'Spatie', text: 'ctl.panel.minigame' },
    { keys: 'Esc', text: 'ctl.panel.close' },
  ] },
  { id: 'world', items: [
    { keys: 'T', text: 'ctl.time', code: 'KeyT' },
    { keys: 'J', text: 'ctl.rain', code: 'KeyJ' },
    { keys: 'M', text: 'ctl.sound', code: 'KeyM', also: ['Semicolon'] }, // AZERTY: M zit op Semicolon
    { keys: 'C', text: 'ctl.changelog', code: 'KeyC' },
  ] },
  { id: 'system', items: [
    { keys: 'H / ?', text: 'ctl.help', code: 'KeyH' },
    { keys: 'Esc', text: 'ctl.menu', code: 'Escape' },
    { keys: 'F3 / `', text: 'ctl.fps', code: 'F3', also: ['Backquote'] },
    { keys: 'F9', text: 'ctl.grafisch', code: 'F9' },
  ] },
  { id: 'pad', items: [ // src/input.js + lib/gamepadEdges.js (leuven.site gamepad.ts), src/touch.js
    { keys: 'Linkerstick · RT / LT', text: 'ctl.pad.move' },
    { keys: 'A · B · X · Y', text: 'ctl.pad.buttons' },
    { keys: 'LB · Start · Select', text: 'ctl.pad.system' },
    { keys: 'Touch-stick', text: 'ctl.touch' },
  ] },
  { id: 'dev', items: [
    { keys: 'F8', text: 'ctl.note', code: 'F8', dev: true },
    { keys: 'Alt+klik', text: 'ctl.map.teleport', dev: true }, // grote kaart, alleen dev
  ] },
];

export const URL_PARAMS = [
  ['?x=&z=&h=', 'ctl.url.spawn'], ['?time=night|evening|21:30', 'ctl.url.time'], ['?weer=regen|buien|droog', 'ctl.url.rain'],
  ['?stats=1', 'ctl.url.stats'], ['?fietsen=0', 'ctl.url.fietsen'], ['?fietscam=fp', 'ctl.url.fietscam'], ['?vervoer=fiets|auto|lopen|board', 'ctl.url.vervoer'], ['?fps=1', 'ctl.url.fps'], ['?mooi=1', 'ctl.url.mooi'], ['?fresh=1', 'ctl.url.fresh'], ['?lang=gn', 'ctl.url.lang'], ['?boten=0', 'ctl.url.boten'], ['?boat=1', 'ctl.url.boat'], ['?ov=0', 'ctl.url.ov'], ['?navigatie=0', 'ctl.url.navigatie'], ['?bewegen=0', 'ctl.url.bewegen'], ['?toetsen=azerty', 'ctl.url.toetsen'],
];

/** Groepen met de dev-only regels eruit (tenzij dev). */
export function visibleGroups(dev = false) {
  return CONTROL_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => dev || !i.dev) })).filter((g) => g.items.length);
}

/** Alle codes die controls.js kent (code + also). */
export function knownCodes() {
  const s = new Set();
  for (const g of CONTROL_GROUPS) for (const i of g.items) { if (i.code) s.add(i.code); for (const c of i.also ?? []) s.add(c); }
  return s;
}

/**
 * Opschrift in losse stukken voor keycaps: [{kbd:'W'}, {sep:'/'}, ...]. Elk woord is een toets;
 * ' / ', ' · ' en '+' zijn scheidingstekens ('Shift+Enter' → Shift, +, Enter).
 */
export function keyTokens(keys) {
  const out = [], words = String(keys).split(/\s+/).filter(Boolean);
  for (const [i, w] of words.entries()) {
    // scheidingsteken alleen tussen twee toetsen; los '+' of '/' (zoomen, zoeken) is zelf een toets
    if ((w === '/' || w === '·' || w === '+') && out.at(-1)?.kbd && i < words.length - 1) { out.push({ sep: w }); continue; }
    const parts = w.length > 1 ? w.split(/(?<=\S)\+(?=\S)/) : [w];
    parts.forEach((p, i) => { if (i) out.push({ sep: '+' }); out.push({ kbd: p }); });
  }
  return out;
}

/**
 * Contexthints voor de HUD: welke toetsen doen nu iets? `s` = {mode: 'foot'|'car'|'bike'|'boat'|'glide'|'board'|'bus',
 * mission, route}. Geeft [[keys, textKey], ...] (hooguit 5; de E-actie bij iets in de buurt staat al in de prompt
 * van src/interactions.js).
 */
export function contextHints(s = {}) {
  const out = [];
  switch (s.mode) {
    case 'car': out.push(['Spatie', 'hint.handbrake'], ['E', 'hint.exit']); break;
    case 'bike': out.push(['Q', s.fp ? 'hint.bikeViewTp' : 'hint.bikeView'], ['E', 'hint.dismount']); break;
    case 'boat': out.push(['Shift', 'hint.faster'], ['E', 'hint.moor']); break;
    case 'glide': out.push(['Spatie', 'hint.climb'], ['Shift', 'hint.sink']); break;
    case 'board': out.push(['Spatie', 'hint.jump'], ['F', 'hint.boardOff']); break;
    case 'bus': out.push(['A / D', 'hint.look']); break;
    default: out.push(['Shift', 'hint.run'], ['Spatie', 'hint.jump']);
  }
  if (s.route) out.push(['O', 'hint.routeStop']);
  else if (s.mission) out.push(['N', 'hint.otherMission']);
  out.push(['1-4', 'hint.vervoer'], ['K', 'hint.map'], ['V', 'hint.verken']);
  return out.slice(0, 5);
}
