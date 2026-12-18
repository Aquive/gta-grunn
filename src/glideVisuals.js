// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors): landingRing uit
// web/src/game/gliderLanding.ts en thermalCue uit web/src/game/thermalCue.ts, aangepast voor GTA Grunn
// (TS → JS; de pluimen staan boven de eerste thermiekbel, de Grote Markt; geen instellingenvinkje: altijd aan).
import * as T from 'three';
import { thermalRise, thermals } from './lib/gliderLift.js';

// Thin dark rims keep the green landing circle visible on pale paving.
export function landingRing(scene, floor) {
  const shape = new T.RingGeometry(0.7, 1.04, 48, 3).rotateX(-Math.PI / 2);
  const position = shape.getAttribute('position');
  const colours = [];
  for (let i = 0; i < position.count; i++) {
    const r = Math.hypot(position.getX(i), position.getZ(i));
    if (r > 0.76 && r < 0.98) colours.push(0.26, 1, 0.64);
    else colours.push(0.015, 0.065, 0.043);
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  const paint = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const ring = new T.Mesh(shape, paint);
  ring.visible = false;
  ring.name = 'Glider touchdown';
  scene.add(ring);
  let previous;
  return {
    get position() {
      return ring.visible ? ring.position : undefined;
    },
    show(target) {
      ring.visible = !!target;
      if (!target || target === previous) return;
      previous = target;
      const { x, z } = target;
      const y = floor(x, z);
      ring.position.set(x, y + 0.12, z);
      const slopeX = T.MathUtils.clamp((floor(x + 1, z) - floor(x - 1, z)) / 2, -0.3, 0.3);
      const slopeZ = T.MathUtils.clamp((floor(x, z + 1) - floor(x, z - 1)) / 2, -0.3, 0.3);
      for (let i = 0; i < position.count; i++) {
        position.setY(i, slopeX * position.getX(i) + slopeZ * position.getZ(i));
      }
      position.needsUpdate = true;
    },
    dispose() {
      ring.removeFromParent();
      paint.dispose();
      shape.dispose();
    },
  };
}

const column = thermals[0];
const pieces = 14;
const height = 60;

// A few wisps circulate over the Grote Markt. The air actually carries each one
// at the speed sampled on its own orbit. Only the player has canopy drag.
export const wisps = Array.from({ length: 21 }, (_, i) => {
  const radius = column.r * [0.24, 0.48, 0.74][i % 3];
  return { radius, speed: thermalRise(radius, column.r), angle: i * 2.4, offset: (i * 43) % height };
});

export function thermalCue(scene, floor) {
  const count = wisps.length * 2 * (pieces + 1);
  const position = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  const colour = new T.BufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage);
  const indices = [];
  for (let i = 0; i < count; i += 2) {
    if ((i / 2) % (pieces + 1) !== pieces) indices.push(i, i + 1, i + 3, i, i + 3, i + 2);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', colour);
  geometry.setIndex(indices);
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 0.5 * height, 0), height);
  const material = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    side: T.DoubleSide,
    forceSinglePass: true,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Grote Markt rising air';
  mesh.visible = false;
  scene.add(mesh);
  let time = 0;
  function paint() {
    let v = 0;
    for (const { radius, angle, speed, offset } of wisps) {
      const t = (time * speed + offset) % height;
      const fade = T.MathUtils.smoothstep(Math.min(t, height - t), 0, 9);
      for (let i = 0; i <= pieces; i++) {
        const f = i / pieces;
        const theta = angle + (t * 0.65 + f * 10) / radius;
        const x = Math.cos(theta) * radius,
          z = Math.sin(theta) * radius;
        const y = t + f * f * speed;
        const width = Math.sin(Math.PI * f) * 0.47;
        position.setXYZ(v, x, y - width, z);
        position.setXYZ(v + 1, x, y + width, z);
        const alpha = fade * Math.sin(Math.PI * f) * (0.25 + speed * 0.074);
        for (let j = 0; j < 2; j++) colour.setXYZW(v++, 0.38, 1, 0.92, alpha);
      }
    }
    position.needsUpdate = colour.needsUpdate = true;
  }
  return {
    mesh,
    update(dt, reduced, thermal) {
      const wasVisible = mesh.visible;
      mesh.visible = thermal?.centre === column && thermal.distance < 180;
      if (!mesh.visible || !thermal) return;
      mesh.position.set(column.x, floor(column.x, column.z) + 18, column.z);
      material.opacity = 1 - T.MathUtils.smoothstep(thermal.distance, 110, 180);
      if (reduced && wasVisible) return;
      if (!reduced) time += dt;
      paint();
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
