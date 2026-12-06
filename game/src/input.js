// Keyboard and pointer input. Held controls describe a flight vector; edge-triggered actions
// (launch, dock, restart) are latched so a quick key press is never lost between frames.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const TURN_LEFT = new Set(['KeyA', 'ArrowLeft']);
const TURN_RIGHT = new Set(['KeyD', 'ArrowRight']);
const THRUST = new Set(['KeyW', 'ArrowUp']);
const BRAKE = new Set(['KeyS', 'ArrowDown']);
const BOOST = new Set(['ShiftLeft', 'ShiftRight']);
const CONFIRM = new Set(['Enter', 'Space']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let scanHeld = false;
  const pointer = { x: 640, y: 400, inside: false, down: false, moved: false };

  function onKeyDown(event) {
    if (THRUST.has(event.code) || TURN_LEFT.has(event.code) || TURN_RIGHT.has(event.code) || BRAKE.has(event.code) || BOOST.has(event.code)) {
      held.add(event.code);
      event.preventDefault();
      return;
    }
    if (CONFIRM.has(event.code)) {
      if (event.code === 'Space') scanHeld = true;
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    if (event.code === 'Space') scanHeld = false;
  });
  window.addEventListener('blur', () => {
    held.clear();
    scanHeld = false;
    pointer.down = false;
  });

  function updatePointer(event) {
    const bounds = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - bounds.left) / bounds.width) * 1280;
    pointer.y = ((event.clientY - bounds.top) / bounds.height) * 800;
    pointer.inside = pointer.x >= 0 && pointer.x <= 1280 && pointer.y >= 0 && pointer.y <= 800;
    pointer.moved = true;
  }

  canvas.addEventListener('pointermove', updatePointer);
  canvas.addEventListener('pointerdown', (event) => {
    updatePointer(event);
    pointer.down = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
    pointer.down = false;
  });

  return {
    /** The controls held this frame, ready for ship.update. */
    read() {
      return {
        turn: (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0),
        thrust: held.has('KeyW') || held.has('ArrowUp'),
        brake: held.has('KeyS') || held.has('ArrowDown'),
        boost: held.has('ShiftLeft') || held.has('ShiftRight'),
        scan: scanHeld,
      };
    },
    pointer,
    /** Bit flags pressed since the previous call. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
