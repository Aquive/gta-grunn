// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/game/gamepad.ts, aangepast voor GTA Grunn
// Standard Gamepad API order, independent of the controller's button artwork.
function stick(x = 0, y = 0) {
  const length = Math.hypot(x, y);
  if (!Number.isFinite(length) || length < 0.18) return [0, 0];
  const gain = (Math.min(1, length) - 0.18) / (0.82 * length);
  return [x * gain, y * gain];
}

function devices() {
  try {
    return navigator.getGamepads?.() ?? [];
  } catch {
    // Embedded pages may disable the Gamepad API.
    return [];
  }
}

/**
 * Eén standaard-controller met stickherschaling en knop-randen (één keer per druk). Toewijzing in GTA Grunn (input.js):
 * A = E (interact), B = F (board), X = Spatie (springen/stijgen/handrem), Y = R (respawn), LB = Shift,
 * Select = K (kaart), Start = Esc, R3 = Q (fiets first person).
 */
export function gamepad(read = devices) {
  let index = -1;
  let previous = 0;
  let neutral = false;
  function reset() {
    previous = 0;
    neutral = false;
  }
  function poll() {
    const pads = read();
    const pad =
      pads.find((p) => p?.connected && p.mapping === 'standard' && p.index === index) ??
      pads.find((p) => p?.connected && p.mapping === 'standard');
    if (!pad) {
      index = -1;
      reset();
      return;
    }
    if (pad.index !== index) {
      index = pad.index;
      reset();
    }
    const [strafe, down] = stick(pad.axes[0], pad.axes[1]);
    const [x, y] = stick(pad.axes[2], pad.axes[3]);
    let mask = 0;
    for (let i = 0; i < Math.min(pad.buttons.length, 16); i++) if (pad.buttons[i]?.pressed) mask |= 1 << i;
    // A held button on reconnect, tab focus or a dialog change must
    // be released before it can activate a different target.
    if (!neutral) {
      neutral = !(mask || strafe || down || x || y);
      return;
    }
    const edges = mask & ~previous;
    previous = mask;
    const pressed = (button) => !!(edges & (1 << button));
    return {
      strafe,
      forward: -down,
      x,
      y,
      interact: pressed(0),
      secondary: pressed(1),
      jump: pressed(2),
      lift: !!(mask & 4),
      camera: pressed(3),
      sprint: !!(mask & 16),
      map: pressed(8),
      menu: pressed(9),
      next: pressed(13) || pressed(15),
      view: pressed(11), // rechterstick indrukken = fiets first person (Q)
      previous: pressed(12) || pressed(14),
    };
  }
  return {
    poll,
    reset,
    get connected() {
      return index >= 0;
    },
  };
}
