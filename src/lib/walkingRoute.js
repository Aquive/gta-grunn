// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/walkingRoute.ts, aangepast voor GTA Grunn
// Aangepast: TS → JS; WalkGrid = lib/walkGrid.js (onze botsraster); NL-richtingen (Rechts/Links/Keer om); zoekgrens (`limit`) instelbaar.
import { clearPath } from './walkGrid.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

class Frontier {
  steps = [];

  add(step) {
    let i = this.steps.length;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.steps[parent].score <= step.score) break;
      this.steps[i] = this.steps[parent];
      i = parent;
    }
    this.steps[i] = step;
  }

  take() {
    const first = this.steps[0];
    const last = this.steps.pop();
    if (this.steps.length) {
      let i = 0;
      while (i * 2 + 1 < this.steps.length) {
        let child = i * 2 + 1;
        if (this.steps[child + 1]?.score < this.steps[child].score) child++;
        if (this.steps[child].score >= last.score) break;
        this.steps[i] = this.steps[child];
        i = child;
      }
      this.steps[i] = last;
    }
    return first;
  }
}

// Leave a little room to steer when taking a diagonal shortcut. Centre-line
// samples alone can just miss the corner of a wall between two clear cells.
function shortcut(nav, from, to) {
  if (!clearPath(nav, from, to)) return false;
  const scale = 0.22 / (distance(from, to) || 1);
  const x = (to.z - from.z) * scale, z = (from.x - to.x) * scale;
  return clearPath(nav, { x: from.x + x, z: from.z + z }, { x: to.x + x, z: to.z + z }) &&
    clearPath(nav, { x: from.x - x, z: from.z - z }, { x: to.x - x, z: to.z - z });
}

function simplify(nav, last, target) {
  const cells = [target];
  for (let step = last; step; step = step.previous) cells.push(step.point);
  const path = [cells.pop()];
  while (cells.length) {
    const from = path[path.length - 1];
    let i = Math.max(0, cells.length - 20);
    while (i < cells.length - 1 && !shortcut(nav, from, cells[i])) i++;
    path.push(cells[i]);
    cells.length = i;
  }
  return path;
}

// Weighted A* on the live collision grid. Keep the frontier sparse (a city
// has millions of cells), yield between batches and bound disconnected searches.
export function* walkingRoute(nav, start, target, limit = 60000) {
  if (!nav.positionOpen(start) || !nav.positionOpen(target)) return;
  const { step, width, height } = nav.grid;
  const queue = new Frontier();
  const best = new Map();
  const closed = new Set();
  const origin = { cell: nav.index(start), point: start, cost: 0, score: 0 };
  queue.add(origin);
  while (queue.steps.length && closed.size < limit) {
    const current = queue.take();
    if (closed.has(current.cell)) continue;
    closed.add(current.cell);
    if (closed.size % 128 === 0) yield;
    // The marker can lie between the railings of a narrow bridge, even
    // when the centre of its grid cell is occupied by a railing.
    if (distance(current.point, target) < step * 4 && shortcut(nav, current.point, target))
      return simplify(nav, current, target);
    const x = current.cell % width, z = Math.floor(current.cell / width);
    const reach = current === origin ? 2 : 1;
    for (let j = Math.max(0, z - reach); j <= Math.min(height - 1, z + reach); j++) {
      for (let i = Math.max(0, x - reach); i <= Math.min(width - 1, x + reach); i++) {
        const cell = j * width + i;
        if (closed.has(cell)) continue;
        const diagonal = i !== x && j !== z;
        const point = nav.point(cell);
        const cost = current.cost + distance(current.point, point);
        if (cost >= (best.get(cell) ?? Infinity) || !nav.positionOpen(point)) continue;
        if (diagonal || current === origin) {
          if (!shortcut(nav, current.point, point)) continue;
        } else {
          // Surveyed paths can recover part of a blocked cell. Sample those
          // joins finely enough to catch small gaps at the bank of the Dijle.
          const pavement = !nav.groundOpen(cell) || !nav.groundOpen(current.cell);
          if (!clearPath(nav, current.point, point, pavement ? 0.04 : undefined)) continue;
        }
        best.set(cell, cost);
        queue.add({ cell, point, cost, score: cost + 1.4 * distance(point, target), previous: current });
      }
    }
  }
}

// A turn belongs to the path, independent of where the camera points.
// Measure from the player, but keep the incoming bearing stable as they
// steer around the corner. Positive angles turn right on the north-up map.
export function nextBend(player, { path, next }) {
  let metres = 0;
  let previous = player;
  for (let i = next; i + 1 < path.length; i++) {
    const corner = path[i], after = path[i + 1], before = path[i - 1] ?? player;
    metres += distance(previous, corner);
    if (metres > 100) return;
    previous = corner;
    const dx = corner.x - before.x, dz = corner.z - before.z;
    const x = after.x - corner.x, z = after.z - corner.z;
    if ((!dx && !dz) || (!x && !z)) continue;
    const angle = Math.atan2(dx * z - dz * x, dx * x + dz * z);
    if (Math.abs(angle) < Math.PI / 6) continue;
    const direction = Math.abs(angle) > Math.PI * 0.75 ? 'Keer om' : angle > 0 ? 'Rechts' : 'Links';
    return { direction, metres: Math.round(metres) };
  }
}

// Check the actual move on close approaches. There may be no spare shoulder
// between walls, but the centre of the passage can still be walked.
function walkable(nav, from, to) {
  if (!clearPath(nav, from, to)) return false;
  const end = { x: from.x, z: from.z };
  nav.move(end, to.x - from.x, to.z - from.z);
  return distance(end, to) < 0.001;
}

export function walkingDirections(limit) {
  let grid, marker;
  let search;
  let path;
  let origin;
  let next = 1;

  return (nav, player, target) => {
    if (grid !== nav || marker !== target) {
      grid = nav;
      marker = target;
      origin = path = search = undefined;
    }
    if (!target) return;
    if (!path && !search && (!origin || distance(origin, player) > 10)) {
      origin = { x: player.x, z: player.z };
      search = walkingRoute(nav, origin, target, limit);
    }
    if (search) {
      const until = performance.now() + 2;
      do {
        const result = search.next();
        if (result.done) {
          search = undefined;
          path = result.value;
          next = 1;
          break;
        }
      } while (performance.now() < until);
    }
    if (!path) return;
    while (next + 1 < path.length && distance(player, path[next]) < 3 && walkable(nav, player, path[next + 1])) next++;
    let metres = distance(player, path[next]);
    const from = path[next - 1];
    if (distance(from, player) + metres > distance(from, path[next]) + 10 || !walkable(nav, player, path[next])) {
      origin = path = undefined;
      return;
    }
    for (let i = next + 1; i < path.length; i++) metres += distance(path[i - 1], path[i]);
    return { metres, path, next };
  };
}
