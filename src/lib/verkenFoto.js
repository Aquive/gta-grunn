// Verkenfoto's: één foto per plek in het Verken-menu (toets V), gerenderd in het spel zelf vanaf het standpunt van de plek.
// Werkwijze naar leuven.site (MIT, Copyright (c) 2026 Living Boston contributors): cities/leuven/bake/explore.mjs pakt
// eigen spelshots in één atlas (static/game/explore.webp), web/src/game/guide.ts toont een uitsnede per kaart via
// background-position. Hier: scripts/verken-fotos.mjs → public/verken/fotos.webp + fotos.json. Pure logica, geen DOM.

/** Sleutel van de foto van een Verken-item (landmark → `lm:<id>`, verbetering/pand → zijn eigen id, bv. `hand:x`, `pand:y`). */
export function photoKey(item) {
  if (!item?.id) return null;
  return item.cat ? `lm:${item.id}` : item.id;
}

const r2 = (v) => Math.round(v * 100) / 100;

/**
 * Camerastandpunt voor de foto: het standpunt (`view`) als dat er is, anders de loopcamera achter de loopspawn
 * (5,5 m terug, 2,65 m hoog, zoals de loopcamera in main.js) die 25 m vooruit kijkt. Geeft `?campos=&look=&fov=`-delen.
 */
export function photoPose(item) {
  const v = item?.view;
  if (v?.pos && v?.look) return { campos: v.pos.map(r2).join(','), look: v.look.map(r2).join(','), fov: r2(v.fov ?? 60) };
  const w = item?.walk;
  if (!w) return null;
  const h = w[2] ?? 0, dx = Math.sin(h), dz = -Math.cos(h); // h = 0 is noord (-z), met de klok mee
  return {
    campos: [r2(w[0] - dx * 5.5), 2.65, r2(w[1] - dz * 5.5)].join(','),
    look: [r2(w[0] + dx * 25), 2.2, r2(w[1] + dz * 25)].join(','),
    fov: 60,
  };
}

/** Plek (x, z) van een item: loopspawn, anders standpunt, anders doelpunt. */
export function itemAt(item) {
  if (item?.walk) return [item.walk[0], item.walk[1]];
  if (item?.view) return [item.view.pos[0], item.view.pos[2]];
  if (item?.at) return [item.at[0], item.at[1]];
  return null;
}

/**
 * Atlasplan: unieke standpunten (twee items met hetzelfde standpunt delen één foto). Geeft
 * { shots: [{pose, at}], keys: {sleutel: index} }.
 */
export function planShots(items) {
  const shots = [], keys = {}, byPose = new Map();
  for (const it of items) {
    const key = photoKey(it), pose = photoPose(it);
    if (!key || !pose || key in keys) continue;
    const id = `${pose.campos}|${pose.look}|${pose.fov}`;
    let i = byPose.get(id);
    if (i == null) { i = shots.length; byPose.set(id, i); shots.push({ pose, at: itemAt(it) }); }
    keys[key] = i;
  }
  return { shots, keys };
}

/**
 * Foto-index voor een item uit het manifest (public/verken/fotos.json): eigen sleutel, anders de dichtstbijzijnde
 * foto binnen `maxDist` m (nieuwe verbeteringen en changelog-regels hebben nog geen eigen foto). -1 = geen.
 */
export function photoIndex(manifest, item, maxDist = 40) {
  if (!manifest?.keys) return -1;
  const own = manifest.keys[photoKey(item)];
  if (own != null) return own;
  const p = itemAt(item);
  if (!p || !manifest.at) return -1;
  let best = -1, bd = maxDist * maxDist;
  manifest.at.forEach((a, i) => {
    if (!a) return;
    const d = (a[0] - p[0]) ** 2 + (a[1] - p[1]) ** 2;
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}

/** CSS-uitsnede van foto `i` in een atlas met `cols` × `rows` cellen: {size, pos} voor background-size/-position. */
export function atlasCrop(i, cols, rows) {
  const c = i % cols, r = Math.floor(i / cols);
  const px = cols > 1 ? (c / (cols - 1)) * 100 : 0, py = rows > 1 ? (r / (rows - 1)) * 100 : 0;
  return { size: `${cols * 100}% ${rows * 100}%`, pos: `${r2(px)}% ${r2(py)}%` };
}
