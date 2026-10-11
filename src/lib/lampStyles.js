// Maten en kleuren van de drie lantaarnmodellen (puur; props.js bouwt er de instanced meshes van).
//   classic  gietijzeren paal met lantaarnkop op de top (binnenstad, gewone straten)
//   modern   slanke galvaniseerde mast met arm en platte armatuurkop over de weg
//   highway  hoge mast met lange arm langs hoofdwegen
// h = masthoogte (m), r = straal (m), arm = armlengte langs lokale +x (0 = geen arm), head = halve afmetingen [x, y, z] van de kop.
export const LAMP_STYLES = Object.freeze({
  classic: Object.freeze({ h: 4.5, r: 0.075, arm: 0, head: [0.26, 0.34, 0.26], headY: 0.3, colour: '#27302b' }),
  modern: Object.freeze({ h: 6, r: 0.055, arm: 1.2, head: [0.42, 0.07, 0.17], headY: -0.1, colour: '#8d9296' }),
  highway: Object.freeze({ h: 9, r: 0.075, arm: 2.2, head: [0.6, 0.08, 0.22], headY: -0.12, colour: '#7b8185' }),
});

export const DEFAULT_LAMP_STYLE = 'modern';

/** Model voor een lantaarn-prop (OSM-lantaarns zonder stijl krijgen het moderne model). */
export const lampStyleOf = (lamp) => LAMP_STYLES[lamp?.style] ?? LAMP_STYLES[DEFAULT_LAMP_STYLE];

/** Plaats van de kop in de lokale mastframe (+x = armrichting): [x, y, z]. */
export const lampHeadOffset = (st) => [st.arm, st.h + st.headY, 0];

/** Kleur per afvalfractie van de ondergrondse containers. */
export const CONTAINER_COLOURS = Object.freeze({ rest: '#4b5049', glas: '#3a7a46', papier: '#2f61a8', textiel: '#d68a2c' });
