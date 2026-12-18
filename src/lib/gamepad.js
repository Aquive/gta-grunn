export const DEADZONE = 0.15;

/** Deadzone met herschaling: |v| < dz -> 0, daarboven lineair naar 1. */
export function applyDeadzone(v, dz = DEADZONE) {
  const a = Math.abs(Number(v) || 0);
  if (a <= dz) return 0;
  return Math.sign(v) * Math.min(1, (a - dz) / (1 - dz));
}

const btnValue = (b) => (b == null ? 0 : typeof b === 'number' ? b : b.value ?? (b.pressed ? 1 : 0));
const btnDown = (b) => (b == null ? false : typeof b === 'number' ? b > 0.5 : !!b.pressed || (b.value ?? 0) > 0.5);

/** Standaard-mapping: stick-x stuurt, RT gas, LT rem/achteruit, X handrem (Spatie), Y respawn, Start pauze. */
export function mapGamepad(axes = [], buttons = []) {
  const rt = btnValue(buttons[7]), lt = btnValue(buttons[6]);
  return {
    steer: applyDeadzone(axes[0] ?? 0),
    throttle: Math.max(-1, Math.min(1, rt - lt)),
    handbrake: btnDown(buttons[2]), // X = Spatie (handrem/springen/stijgen); A = E (lib/gamepadEdges.js)
    respawn: btnDown(buttons[3]),
    pause: btnDown(buttons[9]),
  };
}

/** Combineer twee invoerwaarden: de grootste absolute waarde wint. */
export const strongest = (a, b) => (Math.abs(b) > Math.abs(a) ? b : a);
