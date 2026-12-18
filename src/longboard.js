// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/longboard.ts, aangepast voor GTA Grunn
// (TS → JS; model Longboard.glb uit cities/leuven/static/game/ (bake/longboard.py, Blender); U.uLamps → `lamps()`
// (avondlicht van de dagcyclus); receiveStreetSun → schaduw aan).
import * as T from 'three';
import { modelFile, receiveStreetSun } from './paraglider.js';
import { boardMotion } from './lib/boardStance.js';

// Dimensions match bake/longboard.py. The independent trucks keep the four
// wheels on the road while the deck and rider bank together.
export const wheelRadius = 0.055,
  halfWheelbase = 0.3875,
  deckHeight = 0.116;

export function electricBoard(floor, lamps = () => 0) {
  const balance = boardMotion();
  const root = new T.Group(),
    deck = new T.Group();
  root.name = 'Groningen · electric longboard';
  root.visible = false;
  const finish = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.57, metalness: 0.2 });
  const headlight = new T.MeshStandardMaterial({ vertexColors: true, emissive: new T.Color(4.5, 4.8, 5) });
  const tail = new T.MeshStandardMaterial({ vertexColors: true, emissive: new T.Color(4, 0.045, 0.01) });
  const trucks = [new T.Group(), new T.Group()];
  const wheels = [];
  let loading = false,
    failed = false,
    disposed = false,
    angle = 0;
  async function load() {
    loading = true;
    const { scene } = await modelFile('Longboard');
    if (disposed) return;
    function part(name, parent, material = finish) {
      const source = scene.getObjectByName(name);
      if (!(source instanceof T.Mesh)) throw Error('Missing longboard part ' + name);
      const mesh = new T.Mesh(source.geometry, material);
      mesh.name = name;
      parent.add(mesh);
      return mesh;
    }
    part('Deck', deck);
    part('Tail', deck, tail);
    part('Headlight', deck, headlight);
    for (const [i, truck] of trucks.entries()) {
      truck.position.set(0, wheelRadius, i ? halfWheelbase : -halfWheelbase);
      part('Truck', truck).rotation.y = i ? Math.PI : 0;
      if (!i) part('Motors', truck);
      for (const x of [-0.133, 0.133]) {
        const wheel = part('Wheel', truck);
        wheel.position.x = x;
        wheels.push(wheel);
      }
    }
    root.add(deck, ...trucks);
    receiveStreetSun(root);
  }

  return {
    root,
    deck,
    update(rider, x, z, yaw, lift, dt, travel, speed = travel / Math.max(dt, 0.001), still = false, phase) {
      if (!loading)
        void load().catch((e) => {
          failed = true;
          console.warn('Electric longboard unavailable', e);
        });
      const dx = halfWheelbase * Math.sin(yaw),
        dz = halfWheelbase * Math.cos(yaw);
      const front = floor(x + dx, z + dz),
        back = floor(x - dx, z - dz);
      const slope = T.MathUtils.clamp(Math.atan2(front - back, 2 * halfWheelbase), -0.32, 0.32);
      const lean = balance.update(dt, speed, yaw, slope, still, phase);
      root.position.set(x, (front + back) / 2 + lift + 0.003, z);
      root.rotation.set(-slope, yaw, 0, 'YXZ');
      root.visible = true;
      angle = (angle + travel / wheelRadius) % (2 * Math.PI);
      for (const wheel of wheels) wheel.rotation.x = angle;
      trucks[0].rotation.y = -0.43 * lean;
      trucks[1].rotation.y = 0.43 * lean;
      deck.rotation.z = -lean;
      headlight.emissiveIntensity = tail.emissiveIntensity = lamps();
      rider.position
        .set(0, deckHeight, 0)
        .applyQuaternion(deck.quaternion)
        .applyQuaternion(root.quaternion)
        .add(root.position);
      rider.quaternion.copy(root.quaternion).multiply(deck.quaternion);
      return balance.weights;
    },
    dismount() {
      balance.reset();
      if (failed) failed = loading = false;
      root.visible = false;
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      finish.dispose();
      headlight.dispose();
      tail.dispose();
    },
  };
}
