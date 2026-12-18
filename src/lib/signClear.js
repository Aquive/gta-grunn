/**
 * Bordvrije zone (puur, geen THREE/DOM): geen lijst, luifel of ander uitsteeksel mag door of voor een gevelbord of
 * uithangbord staan ("balk door het logo"). Eén gedeeld model voor de plaatsing (signs.js) én de test:
 *  - een obstakel is een doos in een gevelframe: u langs de gevel, z loodrecht (naar buiten), y = hoogte;
 *  - een plat bord (vlak op afstand zs van de gevel) botst als een obstakel dat bereik (u, y) dekt tot voorbij zs - TOL reikt:
 *    dan snijdt het door het bord of staat ervoor;
 *  - een uithangbord (haaks op de gevel, dikte 4 cm, loopt van BLADE_GAP tot BLADE_GAP + breedte) botst als het obstakel
 *    het bord in u, y én z doorsnijdt.
 */
export const AWNING_TOP = 3.62; // m: hoogste punt van welke luifel dan ook (spec-luifel: hangstang tot 2,9 + 0,7 m)
export const FLAT_BOTTOM = AWNING_TOP + 0.03; // onderkant plat bord: boven pui, luifel en hangstangen
export const BLADE_GAP = 0.3; // afstand gevel → uithangbord
export const BLADE_THICK = 0.02; // halve dikte uithangbord langs de gevel
export const FRONT_TOL = 0.06; // = tol van frontAt (lib/signFront.js): muurstukken ≤ 6 cm voor de lijn tellen niet
export const MIN_RELIEF_DEPTH = 0.1; // lijsten dieper dan dit tellen mee (ramen/penanten van 7-9 cm liggen onder het bord)
export const TOL = 0.002;

/** Obstakelframe van een 3D-gevelvlak (b.g3d.plane: dx,dz = langs het vlak, nx,nz = naar buiten, d, u0). */
export function planeFrame(pl) {
  return { ux: pl.dx, uz: pl.dz, nx: pl.nx, nz: pl.nz, uOff: pl.u0, zOff: pl.d };
}

/**
 * Doosjes {u0,u1,y0,y1,z1} (lokaal: u langs het vlak, z naar buiten) van de reliëfdriehoeken (Mesh3 uit lib/facade3dKit.js)
 * die dieper uitsteken dan `minDepth`. Per driehoek een omhullende, samengevoegd op 2 cm.
 */
export function reliefBoxes(M, minDepth = MIN_RELIEF_DEPTH) {
  const seen = new Map();
  const p = M.p;
  for (let i = 0; i + 8 < p.length; i += 9) {
    const z1 = Math.max(p[i + 2], p[i + 5], p[i + 8]);
    if (z1 < minDepth) continue;
    const u0 = Math.min(p[i], p[i + 3], p[i + 6]), u1 = Math.max(p[i], p[i + 3], p[i + 6]);
    const y0 = Math.min(p[i + 1], p[i + 4], p[i + 7]), y1 = Math.max(p[i + 1], p[i + 4], p[i + 7]);
    const k = [u0, u1, y0, y1, z1].map((v) => Math.round(v * 50)).join(',');
    if (!seen.has(k)) seen.set(k, { u0, u1, y0, y1, z1 });
  }
  return [...seen.values()];
}

/** Doosjes → obstakels {frame…, u0,u1,y0,y1,z0,z1} voor signHits. */
export function frameObstacles(frame, boxes) {
  return boxes.map((b) => ({ ...frame, u0: b.u0, u1: b.u1, y0: b.y0, y1: b.y1, z0: b.z0 ?? 0, z1: b.z1 }));
}

/**
 * Reliëfdoosjes als muurstukken voor liftSign (lib/signFront.js). Dat tilt een bord ("lift") over de afstand die een
 * muurstuk voor de footprintlijn staat, mits > FRONT_TOL. Het vlak van elk doosje staat daarom `reliefShift(signOffset)`
 * dichter bij de gevel: elk uitsteeksel dat het bordvlak (signOffset) raakt tilt het bord, en het bord komt dan
 * FRONT_TOL + TOL (6,2 cm) voor het uitsteeksel.
 */
export const reliefShift = (signOffset) => signOffset - FRONT_TOL - TOL;
export function reliefSegments(pl, boxes, shift) {
  return boxes.map((b) => {
    const z = pl.d + Math.min(b.z1, 1.8) - shift; // dieper dan REACH_FRONT (2 m) zou frontAt als overkant van de straat negeren
    const x = (u) => pl.dx * (u + pl.u0) + pl.nx * z;
    const zz = (u) => pl.dz * (u + pl.u0) + pl.nz * z;
    return { ax: x(b.u0), az: zz(b.u0), bx: x(b.u1), bz: zz(b.u1), y0: b.y0, y1: b.y1 };
  });
}

const overlap = (a0, a1, b0, b1, eps = 1e-4) => a0 < b1 - eps && b0 < a1 - eps;

/**
 * Obstakels die dit bord raken. `c` = {cx,cz (voorvlak bord/muurplaat), nx,nz, tx,tz, along, w, y0, y1, blade}.
 * @returns {object[]} de obstakels
 */
export function signHits(c, obstacles) {
  const px = c.cx + c.tx * (c.along ?? 0), pz = c.cz + c.tz * (c.along ?? 0);
  const out = [];
  for (const o of obstacles) {
    if (c.nx * o.nx + c.nz * o.nz < 0.9) continue; // andere gevelrichting
    const zp = px * o.nx + pz * o.nz - o.zOff;
    if (zp < -0.5 || zp > 2.5) continue; // ander vlak (overkant van de straat, binnen)
    if (!overlap(c.y0, c.y1, o.y0, o.y1)) continue;
    const uc = px * o.ux + pz * o.uz - o.uOff;
    if (c.blade) {
      if (!overlap(uc - BLADE_THICK, uc + BLADE_THICK, o.u0, o.u1)) continue;
      if (!overlap(zp + BLADE_GAP, zp + BLADE_GAP + c.w, o.z0, o.z1)) continue;
    } else {
      if (!overlap(uc - c.w / 2, uc + c.w / 2, o.u0, o.u1, 0.02)) continue;
      if (!(o.z1 > zp - TOL)) continue; // ligt helemaal achter het bord
    }
    out.push(o);
  }
  return out;
}
