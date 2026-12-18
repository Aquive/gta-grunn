export const SIGNAL_CYCLE = 24;

/** Oost-west en noord-zuid krijgen tegengestelde fasen. */
export function trafficSignalState(timeSeconds, heading = 0) {
  const eastWest = Math.abs(Math.sin(heading)) > Math.abs(Math.cos(heading));
  const phase = eastWest ? 0 : SIGNAL_CYCLE / 2;
  const t = ((timeSeconds + phase) % SIGNAL_CYCLE + SIGNAL_CYCLE) % SIGNAL_CYCLE;
  if (t < 10) return 'green'; // 10 s groen, 1,5 s geel, 0,5 s allemaal rood
  if (t < 11.5) return 'amber';
  return 'red';
}

/** Resterende roodtijd als fractie (1 = net rood, → 0 vlak voor groen); 0 buiten rood. Voor de wachttijdvoorspeller. */
export function signalRedLeft(timeSeconds, heading = 0) {
  const eastWest = Math.abs(Math.sin(heading)) > Math.abs(Math.cos(heading));
  const phase = eastWest ? 0 : SIGNAL_CYCLE / 2;
  const t = ((timeSeconds + phase) % SIGNAL_CYCLE + SIGNAL_CYCLE) % SIGNAL_CYCLE;
  return t < 11.5 ? 0 : (SIGNAL_CYCLE - t) / (SIGNAL_CYCLE - 11.5);
}

export const mustStopForSignal = (timeSeconds, heading) => trafficSignalState(timeSeconds, heading) !== 'green';

export function turnIndicator(currentHeading, nextHeading, distanceToJunction, range = 24) {
  if (!(distanceToJunction >= 0 && distanceToJunction <= range)) return 0;
  const delta = Math.atan2(Math.sin(nextHeading - currentHeading), Math.cos(nextHeading - currentHeading));
  return Math.abs(delta) < 0.32 ? 0 : delta > 0 ? 1 : -1;
}

/** Of een andere weggebruiker vanuit de rechterzijstraat naar hetzelfde kruispunt komt. */
export function approachesFromRight(heading, nodeX, nodeZ, otherX, otherZ, margin = 1) {
  const rightX = Math.cos(heading), rightZ = Math.sin(heading);
  return (otherX - nodeX) * rightX + (otherZ - nodeZ) * rightZ > margin;
}
