// Eén bron van waarheid voor alle besturing: gebruikt door de H-overlay en het Esc-menu.
// `code` = KeyboardEvent.code dat in de bron echt gebonden is (tests/controls.test.js controleert dat),
// `text` = vertaalsleutel in strings.js. `dev` = alleen in dev-modus tonen.
export const CONTROL_GROUPS = [
  { id: 'walk', items: [
    { keys: 'W A S D / pijltjes', text: 'ctl.walk.move', code: 'KeyW' },
    { keys: 'Shift', text: 'ctl.walk.run', code: 'ShiftLeft' },
    { keys: 'Spatie', text: 'ctl.walk.jump' }, // src/bewegen.js (leuven.site jump.ts); zelfde KeyCode als handrem/stijgen, dus zonder eigen code
    { keys: 'E', text: 'ctl.zip' }, // tokkelbaan Noorderplantsoen (src/zipline.js)
  ] },
  { id: 'drive', items: [
    { keys: 'W / S / pijltjes', text: 'ctl.drive', code: 'KeyS' },
    { keys: 'A / D', text: 'ctl.steer', code: 'KeyA' },
    { keys: 'Spatie', text: 'ctl.handbrake', code: 'Space' },
    { keys: 'N', text: 'ctl.mission', code: 'KeyN' },
    { keys: 'G', text: 'ctl.race', code: 'KeyG' },
    { keys: 'W A S D · Shift', text: 'ctl.boat.drive' }, // zelfde toetsen als lopen/rijden (geen eigen code: test op dubbele codes)
  ] },
  { id: 'camera', items: [
    { keys: 'Klik + sleep', text: 'ctl.drag' },
    { keys: 'P', text: 'ctl.photo', code: 'KeyP' },
    { keys: 'W A S D · Q / E · Shift', text: 'ctl.freecam', code: 'KeyQ' },
  ] },
  { id: 'interact', items: [
    { keys: 'E', text: 'ctl.enter', code: 'KeyE' },
    { keys: 'E', text: 'ctl.bike.take' }, // fiets pakken/afstappen: ook KeyE (src/rideBike.js, via main.js)
    { keys: 'X', text: 'ctl.bike.bell', code: 'KeyX' },
    { keys: 'E', text: 'ctl.boat' }, // idem: bij een steiger bootje nemen, aan boord aanleggen
    { keys: 'E', text: 'ctl.ov.ride' }, // bus: instappen bij een stilstaande bus, uitstappen bij een halte (src/ov.js; zelfde KeyE)
    { keys: 'E', text: 'ctl.inspect' }, // zelfde toets als in-/uitstappen (KeyE, src/input.js): bewust zonder eigen code (test: geen dubbele codes),
    { keys: 'R', text: 'ctl.respawn', code: 'KeyR' },
    { keys: 'U', text: 'ctl.unstuck', code: 'KeyU' },
  ] },
  { id: 'glide', items: [ // src/glijden.js (zoals leuven.site)
    { keys: 'E', text: 'ctl.glide.launch' }, // zelfde KeyE als in-/uitstappen
    { keys: 'Spatie / Shift', text: 'ctl.glide.lift' },
    { keys: 'A / D · W', text: 'ctl.glide.steer' },
    { keys: 'F', text: 'ctl.board', code: 'KeyF' },
    { keys: 'W / S · A / D · Shift', text: 'ctl.board.ride' },
  ] },
  { id: 'pad', items: [ // src/input.js + lib/gamepadEdges.js (leuven.site gamepad.ts)
    { keys: 'Linkerstick · RT / LT', text: 'ctl.pad.move' },
    { keys: 'A · B · X · Y', text: 'ctl.pad.buttons' },
    { keys: 'LB · Start · Select', text: 'ctl.pad.system' },
  ] },
  { id: 'map', items: [
    { keys: 'V', text: 'ctl.verken', code: 'KeyV' },
    { keys: 'K', text: 'ctl.map', code: 'KeyK' },
    { keys: 'O', text: 'ctl.route', code: 'KeyO' },
    { keys: '+ / −', text: 'ctl.zoom', code: 'NumpadAdd' },
    { keys: '0', text: 'ctl.zoomReset', code: 'Digit0' },
  ] },
  { id: 'world', items: [
    { keys: 'T', text: 'ctl.time', code: 'KeyT' },
    { keys: 'J', text: 'ctl.rain', code: 'KeyJ' },
    { keys: 'M', text: 'ctl.sound', code: 'KeyM' },
    { keys: 'B', text: 'ctl.highscores', code: 'KeyB' },
    { keys: 'L', text: 'ctl.link', code: 'KeyL' },
    { keys: 'C', text: 'ctl.changelog', code: 'KeyC' },
  ] },
  { id: 'system', items: [
    { keys: 'H / ?', text: 'ctl.help', code: 'KeyH' },
    { keys: 'Esc', text: 'ctl.menu', code: 'Escape' },
    { keys: 'F3 / `', text: 'ctl.fps', code: 'F3' },
    { keys: 'F8', text: 'ctl.note', code: 'F8', dev: true },
  ] },
];

export const URL_PARAMS = [
  ['?x=&z=&h=', 'ctl.url.spawn'], ['?time=night|evening|21:30', 'ctl.url.time'], ['?weer=regen|buien|droog', 'ctl.url.rain'],
  ['?stats=1', 'ctl.url.stats'], ['?fietsen=0', 'ctl.url.fietsen'], ['?fps=1', 'ctl.url.fps'], ['?fresh=1', 'ctl.url.fresh'], ['?lang=gn', 'ctl.url.lang'], ['?boten=0', 'ctl.url.boten'], ['?boat=1', 'ctl.url.boat'], ['?ov=0', 'ctl.url.ov'], ['?navigatie=0', 'ctl.url.navigatie'], ['?bewegen=0', 'ctl.url.bewegen'], ['?toetsen=azerty', 'ctl.url.toetsen'],
];

/** Groepen met de dev-only regels eruit (tenzij dev). */
export function visibleGroups(dev = false) {
  return CONTROL_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => dev || !i.dev) })).filter((g) => g.items.length);
}
