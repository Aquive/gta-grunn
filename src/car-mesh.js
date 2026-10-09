import * as THREE from 'three';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Lokaal: -z = voor, +z = achter, y omhoog.
export const PASSENGER_CAR_KINDS = ['hatchback', 'sedan', 'sport', 'taxi'];
export const CAR_KINDS = [...PASSENGER_CAR_KINDS, 'bestelbus', 'bus'];

const CAR_SPECS = {
  hatchback: { color: '#d62828', length: 4.2, width: 1.8, wheelR: 0.33, axle: 1.3, bodyY: 0.55, bodyH: 0.5, cabinH: 0.55, cabinL: 1.9, cabinW: 1.6, cabinZ: 0.1, hood: 1.3 },
  sedan: { color: '#244f8f', length: 4.7, width: 1.86, wheelR: 0.34, axle: 1.5, bodyY: 0.54, bodyH: 0.48, cabinH: 0.52, cabinL: 2.15, cabinW: 1.62, cabinZ: -0.05, hood: 1.45 },
  sport: { color: '#ef8b18', length: 4.35, width: 1.94, wheelR: 0.36, axle: 1.4, bodyY: 0.5, bodyH: 0.42, cabinH: 0.4, cabinL: 1.7, cabinW: 1.5, cabinZ: 0.12, hood: 1.55, sport: true },
  taxi: { color: '#f1c40f', length: 4.7, width: 1.86, wheelR: 0.34, axle: 1.5, bodyY: 0.54, bodyH: 0.48, cabinH: 0.52, cabinL: 2.15, cabinW: 1.62, cabinZ: -0.05, hood: 1.45, taxi: true },
};

export function createCarMesh(kind = 'hatchback') {
  if (kind === 'bestelbus' || kind === 'bus') return createBigVehicle(kind);
  return createPassengerCar(PASSENGER_CAR_KINDS.includes(kind) ? kind : 'hatchback');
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
  const doorPivots = new Map();
  const doorLength = bus ? 1.05 : 0.9, doorHeight = bus ? 1.8 : 1.25;
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * (W / 2 + 0.012), 0, -L / 2 + 0.72);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.055, doorHeight, doorLength), paint);
    panel.position.set(side * 0.018, y0 + doorHeight / 2, doorLength / 2);
    panel.castShadow = true;
    pivot.add(panel); body.add(pivot);
    doorPivots.set(side < 0 ? 'left' : 'right', pivot);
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
  // Geen koplampbundels of spotlights (gebruikerswens); setLights blijft voor de daycycle-API.
  const setLights = () => {};
  const setDoor = (side = 'left', amount = 0) => {
    const pivot = doorPivots.get(side);
    if (pivot) pivot.rotation.y = (side === 'left' ? -1 : 1) * clamp(amount, 0, 1) * 1.12;
  };
  function update(car, dt) {
    if (!(dt > 0)) return;
    const k = 1 - Math.exp(-dt * 6);
    body.rotation.z += (car.steer * Math.min(Math.abs(car.speed) / 28, 1) * 0.03 - body.rotation.z) * k;
    for (const w of wheels) {
      if (w.front) w.pivot.rotation.y = -car.steer;
      w.roll.rotation.x -= (car.speed * dt) / w.wr;
    }
  }
  return { group, update, setLights, setDoor, kind };
}

function createPassengerCar(kind) {
  const spec = CAR_SPECS[kind];
  const { length: L, width: W, wheelR } = spec;
  const group = new THREE.Group();
  const body = new THREE.Group(); // roteert voor rol/pitch; group krijgt positie + heading van main.js
  group.add(body);

  const mat = {
    paint: new THREE.MeshStandardMaterial({ color: spec.color, metalness: 0.3, roughness: 0.45 }),
    glass: new THREE.MeshStandardMaterial({ color: '#1b2a3a', metalness: 0.6, roughness: 0.2 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.9 }),
    rim: new THREE.MeshStandardMaterial({ color: '#c8ccd0', metalness: 0.5, roughness: 0.4 }),
    bumper: new THREE.MeshStandardMaterial({ color: '#2e2e33', roughness: 0.7 }),
    head: new THREE.MeshStandardMaterial({ color: '#fff4c8', emissive: '#fff4c8', emissiveIntensity: 0.8 }),
    tail: new THREE.MeshStandardMaterial({ color: '#b30000', emissive: '#ff1a1a', emissiveIntensity: 0.8 }),
    sign: new THREE.MeshStandardMaterial({ color: '#fff3b0', emissive: '#ffc928', emissiveIntensity: 0.35, roughness: 0.7 }),
  };

  const box = (w, h, d, material, x, y, z, shadow = false, part = 'detail') => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.userData.carPart = part;
    body.add(m);
    return m;
  };

  box(W, spec.bodyH, L - 0.2, mat.paint, 0, spec.bodyY, 0, true, 'paint');
  const hoodZ = -L / 2 + spec.hood / 2 + 0.08;
  const hood = box(W - 0.1, spec.sport ? 0.16 : 0.25, spec.hood, mat.paint, 0, spec.bodyY + spec.bodyH / 2 + 0.12, hoodZ, true, 'paint');
  hood.rotation.x = -0.08; // voorkant lager: kap loopt af naar voren

  // Cabine als trapezium; lengte/hoogte verschillen zichtbaar per carrosserietype.
  const shape = new THREE.Shape();
  shape.moveTo(-spec.cabinL / 2, 0); shape.lineTo(spec.cabinL / 2, 0);
  shape.lineTo(spec.cabinL * 0.34, spec.cabinH); shape.lineTo(-spec.cabinL * 0.34, spec.cabinH); shape.closePath();
  const cabinGeo = new THREE.ExtrudeGeometry(shape, { depth: spec.cabinW, bevelEnabled: false });
  cabinGeo.translate(0, 0, -spec.cabinW / 2);
  const cabin = new THREE.Mesh(cabinGeo, mat.glass);
  cabin.userData.carPart = 'detail';
  cabin.rotation.y = Math.PI / 2; // shape-x -> wereld-z, extrusie -> wereld-x
  const cabinBase = spec.bodyY + spec.bodyH / 2;
  cabin.position.set(0, cabinBase, spec.cabinZ);
  cabin.castShadow = true;
  body.add(cabin);
  const roofY = cabinBase + spec.cabinH + 0.025;
  box(spec.cabinW - 0.1, 0.05, spec.cabinL * 0.62, mat.paint, 0, roofY, spec.cabinZ, false, 'paint');
  if (spec.taxi) box(0.62, 0.2, 0.28, mat.sign, 0, roofY + 0.12, spec.cabinZ - 0.05);
  if (spec.sport) {
    box(W * 0.78, 0.08, 0.16, mat.bumper, 0, 1.03, L / 2 - 0.18);
    for (const x of [-0.55, 0.55]) box(0.07, 0.22, 0.07, mat.bumper, x, 0.92, L / 2 - 0.18);
  }

  // Afzonderlijke voordeuren. De carrosserie erachter blijft dicht zodat er nooit een gat
  // zichtbaar wordt; het deurblad en raam draaien rond de voorste stijl naar buiten.
  const doorPivots = new Map();
  const doorLength = Math.max(0.82, spec.cabinL * 0.48);
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * (W / 2 + 0.012), 0, spec.cabinZ - doorLength / 2);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, doorLength), mat.paint);
    panel.position.set(side * 0.018, cabinBase + 0.19, doorLength / 2);
    panel.castShadow = true;
    panel.userData.carPart = 'paint';
    const window = new THREE.Mesh(new THREE.BoxGeometry(0.035, Math.max(0.2, spec.cabinH * 0.5), doorLength * 0.72), mat.glass);
    window.position.set(side * 0.03, cabinBase + spec.cabinH * 0.68, doorLength * 0.48);
    window.userData.carPart = 'detail';
    pivot.add(panel, window);
    body.add(pivot);
    doorPivots.set(side < 0 ? 'left' : 'right', pivot);
  }

  function setDoor(side = 'left', amount = 0) {
    const pivot = doorPivots.get(side);
    if (!pivot) return;
    const direction = side === 'left' ? -1 : 1;
    pivot.rotation.y = direction * clamp(amount, 0, 1) * 1.18;
  }

  // Bumpers, koplampen, achterlichten
  box(W + 0.05, 0.2, 0.15, mat.bumper, 0, 0.34, -L / 2 - 0.02);
  box(W + 0.05, 0.2, 0.15, mat.bumper, 0, 0.34, L / 2 + 0.02);
  for (const sx of [-1, 1]) {
    box(0.3, 0.15, 0.05, mat.head, sx * (W / 2 - 0.3), 0.68, -L / 2 - 0.03);
    box(0.3, 0.15, 0.05, mat.tail, sx * (W / 2 - 0.3), 0.68, L / 2 + 0.03);
  }

  // Koplampen: geen lichtbundels of spotlights; alleen de lampjes zelf lichten 's nachts op (mat.head emissive).
  /** level 0..1 (of boolean): 's nachts aan. */
  function setLights(level) {
    const l = Math.min(1, Math.max(0, Number(level) || 0));
    if (mat.head.emissive) mat.head.emissiveIntensity = 0.2 + 1.8 * l;
  }

  // Wielen: pivot (sturen) -> roll (rollen) -> band + velg
  const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.22, 16);
  const rimGeo = new THREE.CylinderGeometry(wheelR * 0.61, wheelR * 0.61, 0.23, 8);
  const wheels = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sx * (W / 2 + 0.02), wheelR, sz * spec.axle);
      const roll = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, mat.rubber);
      const rim = new THREE.Mesh(rimGeo, mat.rim);
      tire.rotation.z = rim.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      tire.userData.carPart = rim.userData.carPart = 'wheel';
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
      w.roll.rotation.x -= (car.speed * dt) / wheelR; // -z is voor: vooruit rolt de bovenkant naar voren
    }
  }

  return { group, update, setLights, setDoor, kind };
}
