// Centrale laaghoogtes (m) tegen z-fighting; near-plane is 1 m.
export const GROUND = 0;
export const WATER = -2.0; // grachtwater 2,0 m onder straatniveau (grond heeft daar een gat, zie world.js)
export const GREEN = 0.06;
export const PLAZA = 0.08;
export const CYCLE = 0.10;
export const PED = 0.11;
export const ROAD = 0.12;
export const MARKING = 0.14;
// renderOrder voor alles in het grachtgat (water, kademuren, bootjes): vóór de grond-uitsparing in world.js
export const RO_SUNKEN = -5;
