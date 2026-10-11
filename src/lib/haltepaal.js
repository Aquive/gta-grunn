// Haltepalen voor GTFS-haltes zonder bushokje (pure): waar komt een eenvoudige paal met bord te staan.

/**
 * Unieke GTFS-haltes van de busroutes (`route.gtfsStops` [{x, z, name}]) die niet binnen `near` m van een hokje liggen.
 * Bord haaks op de weg: `yaw` = hoek van de rijrichting van de route langs de paal (rad, atan2(dx, dz) in het xz-vlak).
 * @param {{points:number[][], gtfsStops?:{x:number,z:number,name?:string}[]}[]} routes
 * @param {{x:number,z:number}[]} shelters
 */
export function haltePalen(routes, shelters, near = 25) {
  const out = [];
  for (const r of routes ?? []) {
    for (const g of r.gtfsStops ?? []) {
      if (shelters.some((s) => Math.hypot(s.x - g.x, s.z - g.z) <= near)) continue;
      if (out.some((o) => Math.hypot(o.x - g.x, o.z - g.z) < 3)) continue;
      out.push({ x: g.x, z: g.z, name: g.name ?? '', yaw: routeYaw(r.points, g) });
    }
  }
  return out;
}

function routeYaw(points, p) {
  let best = Infinity, yaw = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    if (!l2) continue;
    const f = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / l2));
    const d = Math.hypot(ax + dx * f - p.x, az + dz * f - p.z);
    if (d < best) { best = d; yaw = Math.atan2(dx, dz); }
  }
  return yaw;
}
