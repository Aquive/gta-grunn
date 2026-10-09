import * as THREE from 'three';

const WHEEL_R = 0.33;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Lowpoly hatchback als één Group. Lokaal: -z = voor, +z = achter, y omhoog.
// Gedeelde materialen en 17 meshes houden de draw calls laag.
export const CAR_KINDS = ['hatchback', 'bestelbus', 'bus'];

export function createCarMesh(kind = 'hatchback') {
  if (kind === 'bestelbus' || kind === 'bus') return createBigVehicle(kind);
  return createHatchback();
}

// Bestelbus (4,8 m lang, 2,0 m hoge bak, wit) en Qbuzz-stadsbus (12 x 2,5 x 3,2 m, geel).
function createBigVehicle(kind) {
  const bus = kind === 'bus';
  const L = bus ? 12 : 4.8, W = bus ? 2.5 : 1.9, H = bus ? 3.2 : 2.0, y0 = 0.45;
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const paint = new THREE.MeshStandardMaterial({ color: bus ? '#f2c200' : '#f4f4f2', metalness: 0.2, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: bus ? '#111111' : '#1b2a3a', metalness: 0.5, roughness: 0.25 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.9 });
  const rim = new THREE.MeshStandardMaterial({ color: '#c8ccd0', metalness: 0.5, roughness: 0.4 });
  const head = new THREE.MeshStandardMaterial({ color: '#fff4c8', emissive: '#fff4c8', emissiveIntensity: 0.8 });
  const tail = new THREE.MeshStandardMaterial({ color: '#b30000', emissive: '#ff1a1a', emissiveIntensity: 0.8 });
  const box = (w, h, d, m, x, y, z, shadow = false) => {
    const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    e.position.set(x, y, z); e.castShadow = shadow; body.add(e); return e;
  };
  box(W, H - y0, L, paint, 0, y0 + (H - y0) / 2, 0, true);
  if (bus) {
    box(W + 0.02, 0.9, L - 0.6, dark, 0, 2.2, 0); // zwarte raamband
    box(W - 0.2, 0.9, 0.05, dark, 0, 2.2, -L / 2 - 0.01); // voorruit
  } else {
    box(W - 0.1, 0.7, 0.05, dark, 0, 1.45, -L / 2 - 0.01); // voorruit
    box(W + 0.02, 0.5, 1.2, dark, 0, 1.45, -L / 2 + 0.9);  // zijruiten cabine
  }
  for (const sx of [-1, 1]) {
    box(0.3, 0.15, 0.05, head, sx * (W / 2 - 0.35), 0.75, -L / 2 - 0.02);
    box(0.3, 0.15, 0.05, tail, sx * (W / 2 - 0.35), 0.75, L / 2 + 0.02);
  }
  const wr = bus ? 0.5 : 0.36;
  const tireGeo = new THREE.CylinderGeometry(wr, wr, 0.3, 16), rimGeo = new THREE.CylinderGeometry(wr * 0.6, wr * 0.6, 0.31, 8);
  const wheels = [];
  const axles = bus ? [-L / 2 + 2.1, L / 2 - 2.4] : [-L / 2 + 1.0, L / 2 - 1.0];
  for (const sx of [-1, 1]) for (const az of axles) {
    const pivot = new THREE.Group(); pivot.position.set(sx * (W / 2 - 0.1), wr, az);
    const roll = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, rubber), r = new THREE.Mesh(rimGeo, rim);
    tire.rotation.z = r.rotation.z = Math.PI / 2; tire.castShadow = true;
    roll.add(tire, r); pivot.add(roll); body.add(pivot);
    wheels.push({ pivot, roll, front: az === axles[0], wr });
  }
  const spots = [];
  const setLights = (level) => {
    const l = Math.min(1, Math.max(0, Number(level) || 0));
    for (const s of spots) s.intensity = 400 * l;
  };
  for (const sx of [-1, 1]) {
    const spot = new THREE.SpotLight('#fff4d0', 0, 70, 0.5, 0.5, 1.2);
    spot.position.set(sx * (W / 2 - 0.35), 0.75, -L / 2);
    spot.target.position.set(sx * (W / 2 - 0.35), 0.2, -L / 2 - 20);
    body.add(spot, spot.target); spots.push(spot);
  }
  function update(car, dt) {
    if (!(dt > 0)) return;
    const k = 1 - Math.exp(-dt * 6);
    body.rotation.z += (car.steer * Math.min(Math.abs(car.speed) / 28, 1) * 0.03 - body.rotation.z) * k;
    for (const w of wheels) {
      if (w.front) w.pivot.rotation.y = -car.steer;
      w.roll.rotation.x -= (car.speed * dt) / w.wr;
    }
  }
  return { group, update, setLights, kind };
}

function createHatchback() {
  const group = new THREE.Group();
  const body = new THREE.Group(); // roteert voor rol/pitch; group krijgt positie + heading van main.js
  group.add(body);

  const mat = {
    paint: new THREE.MeshStandardMaterial({ color: '#d62828', metalness: 0.3, roughness: 0.45 }),
    glass: new THREE.MeshStandardMaterial({ color: '#1b2a3a', metalness: 0.6, roughness: 0.2 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.9 }),
    rim: new THREE.MeshStandardMaterial({ color: '#c8ccd0', metalness: 0.5, roughness: 0.4 }),
    bumper: new THREE.MeshStandardMaterial({ color: '#2e2e33', roughness: 0.7 }),
    head: new THREE.MeshStandardMaterial({ color: '#fff4c8', emissive: '#fff4c8', emissiveIntensity: 0.8 }),
    tail: new THREE.MeshStandardMaterial({ color: '#b30000', emissive: '#ff1a1a', emissiveIntensity: 0.8 }),
  };

  const box = (w, h, d, material, x, y, z, shadow = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    body.add(m);
    return m;
  };

  box(1.8, 0.5, 4.0, mat.paint, 0, 0.55, 0, true); // carrosserie
  const hood = box(1.7, 0.25, 1.3, mat.paint, 0, 0.92, -1.1, true);
  hood.rotation.x = -0.08; // voorkant lager: kap loopt af naar voren

  // Cabine: trapezium (onder 1,9 m, boven 1,3 m, hoogte 0,55) over 1,6 m breedte
  const shape = new THREE.Shape();
  shape.moveTo(-0.95, 0); shape.lineTo(0.95, 0); shape.lineTo(0.65, 0.55); shape.lineTo(-0.65, 0.55); shape.closePath();
  const cabinGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false });
  cabinGeo.translate(0, 0, -0.8);
  const cabin = new THREE.Mesh(cabinGeo, mat.glass);
  cabin.rotation.y = Math.PI / 2; // shape-x -> wereld-z, extrusie -> wereld-x
  cabin.position.set(0, 0.8, 0.1); // direct op de carrosserie (bovenkant y 0,8)
  cabin.castShadow = true;
  body.add(cabin);
  box(1.5, 0.05, 1.2, mat.paint, 0, 1.375, 0.1); // dakplaat

  // Bumpers, koplampen, achterlichten
  box(1.85, 0.2, 0.15, mat.bumper, 0, 0.35, -2.04);
  box(1.85, 0.2, 0.15, mat.bumper, 0, 0.35, 2.04);
  for (const sx of [-1, 1]) {
    box(0.3, 0.15, 0.05, mat.head, sx * 0.6, 0.7, -2.02);
    box(0.3, 0.15, 0.05, mat.tail, sx * 0.6, 0.7, 2.02);
  }

  // Koplampen: 2 SpotLights (intensiteit 0 = uit, zodat het aantal lichten gelijk blijft) + lichtkegel
  const coneGeo = new THREE.ConeGeometry(1.6, 10, 16, 1, true);
  coneGeo.translate(0, -5, 0); // punt in de oorsprong
  coneGeo.rotateX(Math.PI / 2); // opening naar -z (z -10..0)
  const coneMat = new THREE.MeshBasicMaterial({ color: '#fff4c8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const spots = [];
  for (const sx of [-1, 1]) {
    const spot = new THREE.SpotLight('#fff4d0', 0, 70, 0.5, 0.5, 1.2);
    spot.position.set(sx * 0.6, 0.7, -2.0);
    spot.target.position.set(sx * 0.6, 0.2, -20);
    body.add(spot, spot.target);
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(sx * 0.6, 0.7, -2.05);
    cone.visible = false;
    body.add(cone);
    spots.push({ spot, cone });
  }
  /** level 0..1 (of boolean): 's nachts aan. */
  function setLights(level) {
    const l = Math.min(1, Math.max(0, Number(level) || 0));
    for (const { spot, cone } of spots) { spot.intensity = 400 * l; cone.visible = l > 0.01; }
    coneMat.opacity = 0.09 * l;
  }

  // Wielen: pivot (sturen) -> roll (rollen) -> band + velg
  const tireGeo = new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.22, 16);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.23, 8);
  const wheels = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * 0.92, WHEEL_R, sz * 1.3);
      const roll = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, mat.rubber);
      const rim = new THREE.Mesh(rimGeo, mat.rim);
      tire.rotation.z = rim.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      roll.add(tire, rim);
      pivot.add(roll);
      body.add(pivot);
      wheels.push({ pivot, roll, front: sz < 0 });
    }
  }

  let prevSpeed = 0, accel = 0, sampleT = 0;
  function update(car, dt) {
    if (!(dt > 0)) return;
    const k = 1 - Math.exp(-dt * 8);
    sampleT += dt;
    if (sampleT >= 1 / 60) { // versnelling hoogstens eens per fysica-stap meten: stabiel bij frame-jitter
      accel = (car.speed - prevSpeed) / sampleT;
      prevSpeed = car.speed;
      sampleT = 0;
    }
    const pitchT = clamp(accel * 0.004, -0.05, 0.05);
    const rollT = car.steer * Math.min(Math.abs(car.speed) / 28, 1) * 0.06;
    body.rotation.x += (pitchT - body.rotation.x) * k;
    body.rotation.z += (rollT - body.rotation.z) * k;
    for (const w of wheels) {
      if (w.front) w.pivot.rotation.y = -car.steer // steer > 0 = rechtsaf; +rotation.y draait de voorkant naar links;
      w.roll.rotation.x -= (car.speed * dt) / WHEEL_R; // -z is voor: vooruit rolt de bovenkant naar voren
    }
  }

  return { group, update, setLights, kind: 'hatchback' };
}
