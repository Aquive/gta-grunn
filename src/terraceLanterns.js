// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/cafeLanterns.ts, aangepast voor GTA Grunn
// Gekleurde lantaarntjes rond de parasols van de terrassen: één samengevoegde mesh met vertexkleur + attribuut `glow`
// (zelfde glowingMaterial als de terrasheaters, intensiteit volgt de dagcyclus) = +1 draw call. Leuven licht de
// omgeving bij met een shader (lanternSpill); dat doen we hier niet, de lantaarns zelf gloeien 's avonds.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { terraceLanternPlan, LANTERN_TONES } from './lib/terraceLanterns.js';
import { piece } from './terraceFurniture.js';

export function terraceLanternGeometry(terraces, yAt) {
  const plan = terraceLanternPlan(terraces);
  if (!plan.length) return null;
  const parts = [];
  for (const l of plan) {
    const y = yAt(l.x, l.z);
    parts.push(piece(new THREE.IcosahedronGeometry(0.075, 0).scale(1, 1.3, 1).translate(l.x, y + l.y, l.z), LANTERN_TONES[l.tone], { glow: 1 }));
    parts.push(piece(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 3).translate(l.x, y + l.y + 0.17, l.z), '#222222'));
  }
  return mergeGeometries(parts);
}
