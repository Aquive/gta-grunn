// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/paraglider.ts, aangepast voor GTA Grunn
// (TS → JS; model Parapente.glb uit cities/leuven/static/game/ via modelFile hieronder (pedestrian.ts in Leuven);
// receiveStreetSun → schaduw aan; de piloot is het spelerfiguur (survivor of Kenney), zijn houding zet src/riderPose.js).
import * as T from 'three';
import { brakeTarget } from './lib/wingMotion.js';

const cache = new Map();
/** Leuven-modellen (public/models/leuven/<naam>.glb, MIT). Laadt three's GLTFLoader pas als het nodig is. */
export function modelFile(name) {
  let file = cache.get(name);
  if (!file) {
    file = import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) =>
      new GLTFLoader().loadAsync(new URL(`./models/leuven/${name}.glb`, document.baseURI).href));
    file.catch(() => cache.delete(name));
    cache.set(name, file);
  }
  return file;
}
export function receiveStreetSun(root) {
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
}

const reverse = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI);
const up = new T.Vector3(0, 1, 0);
const points = (data) => Array.from({ length: data.length / 3 }, (_, i) => new T.Vector3().fromArray(data, 3 * i));

// The forked fans above the junctions are part of the wing. Each
// individual lower line joins a moving knot to the seat or a brake.
export function rigging(source) {
  const sail = source.getObjectByName('Canopy').clone();
  const seat = source.getObjectByName('Suspension').clone();
  const knots = points(sail.userData.junctions),
    brakes = points(sail.userData.brakes);
  const riser = new T.Vector3().fromArray(seat.userData.riser);
  const pivot = new T.Vector3(0, riser.y, 0);
  const lines = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 6),
    new T.MeshStandardMaterial({ roughness: 0.72 }),
    knots.length + 4,
  );
  lines.instanceMatrix.setUsage(T.DynamicDrawUsage);
  lines.frustumCulled = false;
  lines.name = 'Risers and brakes';
  for (let i = 0; i < lines.count; i++)
    lines.setColorAt(i, new T.Color(i < knots.length ? 0x202838 : i < knots.length + 2 ? 0xf05435 : 0xffc329));
  const transform = new T.Object3D(),
    delta = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3();
  function line(i, start, end, r) {
    delta.subVectors(end, start);
    transform.position.lerpVectors(start, end, 0.5);
    transform.scale.set(r, delta.length(), r);
    transform.quaternion.setFromUnitVectors(up, delta.normalize());
    transform.updateMatrix();
    lines.setMatrixAt(i, transform.matrix);
  }
  const group = new T.Group();
  group.add(sail, seat, lines);
  receiveStreetSun(group);
  return {
    group,
    sail,
    seat,
    lines,
    update(wing) {
      sail.rotation.set(wing[1], 0, wing[0], 'ZXY');
      seat.rotation.set(wing[3], 0, wing[2], 'ZXY');
      for (const obj of [seat, sail]) {
        obj.position.copy(pivot).applyQuaternion(obj.quaternion).negate().add(pivot);
        obj.updateMatrix();
      }
      for (const [i, knot] of knots.entries()) {
        a.set(Math.sign(knot.x) * riser.x, riser.y, riser.z).applyMatrix4(seat.matrix);
        line(i, a, b.copy(knot).applyMatrix4(sail.matrix), 0.012);
      }
      for (const [i, knot] of brakes.entries()) {
        const side = -Math.sign(knot.x);
        const point = brakeTarget(wing, side).applyQuaternion(reverse);
        a.copy(point).applyMatrix4(seat.matrix);
        line(knots.length + i, a, b.copy(knot).applyMatrix4(sail.matrix), 0.009);
        a.copy(point);
        a.x -= 0.081;
        b.copy(point);
        b.x += 0.081;
        line(knots.length + 2 + i, a.applyMatrix4(seat.matrix), b.applyMatrix4(seat.matrix), 0.022);
      }
      lines.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      group.removeFromParent();
      lines.dispose();
      lines.geometry.dispose();
      lines.material.dispose();
    },
  };
}

export function paraglider(scene) {
  const root = new T.Group();
  root.name = 'Paraglider';
  root.visible = false;
  scene.add(root);
  let rig,
    loading = false,
    retryAt = 0,
    disposed = false;
  const offset = new T.Vector3();
  return {
    root,
    get rig() { return rig; },
    /** Laad het model alvast (bij een startplek), zodat de vleugel er bij het opstijgen meteen is. */
    prepare() {
      if (rig || loading || performance.now() < retryAt) return;
      loading = true;
      void modelFile('Parapente')
        .then(({ scene: model }) => {
          if (disposed) return;
          rig = rigging(model);
          root.add(rig.group);
        })
        .catch((e) => {
          retryAt = performance.now() + 5000;
          loading = false;
          console.warn('Paraglider unavailable', e);
        });
    },
    /**
     * pilot: het object dat de piloot draagt (onFoot.group). Leuven draait de piloot met `reverse` omdat hun personage
     * naar +Z kijkt; het spelerfiguur in onFoot.group kijkt al naar −Z, dus hier zonder die halve slag.
     */
    update(pilot, x, y, z, yaw, wing) {
      this.prepare();
      root.visible = true;
      root.position.set(x, y, z);
      root.rotation.y = yaw;
      rig?.update(wing);
      pilot.position.copy(root.position);
      pilot.quaternion.copy(root.quaternion);
      if (rig) {
        pilot.position.add(offset.copy(rig.seat.position).applyQuaternion(root.quaternion));
        pilot.quaternion.copy(root.quaternion).multiply(rig.seat.quaternion);
      }
    },
    hide() { root.visible = false; },
    dispose() {
      disposed = true;
      rig?.dispose();
      root.removeFromParent();
    },
  };
}
