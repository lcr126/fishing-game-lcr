// Keyboard and pointer input. Held Space or a held mouse button reels the line in;
// one-shot presses (cast, strike, pause, shop, spots) are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost or counted twice.

export const ACTION_CAST = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SHOP = 4;
export const ACTION_CONFIRM = 8;

const CAST_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const SHOP_KEYS = new Set(['KeyB']);
const SPOT_KEYS = new Set(['Digit1', 'Digit2', 'Digit3']);
const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);

export function createInput(target) {
  let actions = 0;
  let mouseReel = false;
  let spaceReel = false;
  let left = false;
  let right = false;
  let spotKey = -1;
  const pointer = { x: 0, y: 0, inside: false };

  function toLogical(event) {
    const rect = target.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (CAST_KEYS.has(event.code)) {
      if (event.code === 'Space') spaceReel = true;
      if (!event.repeat) actions |= ACTION_CAST;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (SHOP_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SHOP;
    } else if (SPOT_KEYS.has(event.code)) {
      if (!event.repeat) spotKey = Number(event.code.slice(-1)) - 1;
    } else if (LEFT_KEYS.has(event.code)) left = true;
    else if (RIGHT_KEYS.has(event.code)) right = true;
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') spaceReel = false;
    else if (LEFT_KEYS.has(event.code)) left = false;
    else if (RIGHT_KEYS.has(event.code)) right = false;
  });
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    mouseReel = false;
    spaceReel = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = true;
    mouseReel = true;
    actions |= ACTION_CAST;
  });
  target.addEventListener('pointermove', (event) => {
    const point = toLogical(event);
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.inside = true;
  });
  window.addEventListener('pointerup', () => {
    mouseReel = false;
  });
  target.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });

  return {
    /** The pointer's logical position and whether it is over the canvas. */
    pointer,
    /** True while Space is held or the mouse button is held: reel the line in. */
    isReeling() {
      return mouseReel || spaceReel;
    },
    /** -1 for left, 1 for right, 0 for neither or both: nudge the cast aim. */
    aimDirection() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A spot key pressed since the last call, or -1. */
    takeSpotKey() {
      const taken = spotKey;
      spotKey = -1;
      return taken;
    },
  };
}
