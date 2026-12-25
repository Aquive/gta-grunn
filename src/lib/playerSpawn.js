// Spawnplek van de speler (PlayerController, src/playerController.js): pure logica, zoals main.js hem vóór de
// refactor opbouwde. Volgorde: ?x=&z=(&h=) → dev-hervatten → terugkeerpunt → city.spawn. In het Forum (of met
// &fy=<m>) staat de auto buiten de westingang en de speler te voet op de plek; ?toren=omloop: te voet op de eerste
// trans van de Martinitoren, auto op de Grote Markt.
import { insideRing } from './playArea.js';
import { usableReturn } from './returnPoint.js';

/**
 * @param {{ q: URLSearchParams, city: object, resume: object|null, returnSaved: object|null,
 *   forumB?: object|null, toren?: object|null }} o
 * @returns {{ spawn: {x,z,heading}, returnSpawn: object|null, forumSpawn: object|null, startOnFoot: boolean }}
 *   `spawn` = plek van de auto (en van de speler als die niet te voet begint); `forumSpawn` = plek te voet
 *   (Forum/toren, met `y`), wordt in de framelus toegepast; `startOnFoot` = meteen uitstappen.
 */
export function resolveSpawn({ q, city, resume, returnSaved, forumB = null, toren = null }) {
  const returnSpawn = returnSaved && usableReturn(returnSaved, (x, z) => !city.playArea || insideRing(city.playArea, x, z)) ? { x: returnSaved.x, z: returnSaved.z, heading: returnSaved.yaw } : null;
  const spawn = q.has('x') && q.has('z') && Number.isFinite(Number(q.get('x'))) && Number.isFinite(Number(q.get('z')))
    ? { x: Number(q.get('x')), z: Number(q.get('z')), heading: Number(q.get('h')) || 0 }
    : resume ? { x: resume.x, z: resume.z, heading: resume.h } : (returnSpawn ?? city.spawn);
  // spawn in het Forum (of &fy=<m boven de begane grond>, bv. 44 = dakterras): auto buiten de westingang, speler te voet op de plek
  let forumSpawn = forumB && (forumB.inside(spawn.x, spawn.z) || q.has('fy'))
    ? { x: spawn.x, z: spawn.z, heading: spawn.heading, y: forumB.y0 + (Number(q.get('fy')) || 0) } : null;
  if (forumSpawn) Object.assign(spawn, forumB.outsideSpot());
  if (toren && q.get('toren') === 'omloop') { // ?toren=omloop: te voet op de eerste trans, auto voor het portaal
    forumSpawn = { ...toren.gallerySpot(), heading: q.has('h') ? spawn.heading : Math.atan2(-toren.U[0], toren.U[1]) };
    const [ex, ez] = toren.toWorld(-16, -5); Object.assign(spawn, { x: ex, z: ez }); // auto op de Grote Markt, niet vóór het portaal
  }
  const startOnFoot = !!(resume?.foot || forumSpawn || (returnSpawn && returnSaved.foot));
  return { spawn, returnSpawn, forumSpawn, startOnFoot };
}
