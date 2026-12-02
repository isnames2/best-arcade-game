// Starlight Salvage — keyboard and pointer state. The ship thrusts toward
// the pointer; WASD or the arrow keys add thrust the same way. All
// coordinates are converted into the game's logical field by the caller.
export function makeInput(canvas) {
  const keys = new Set();
  const pointer = { x: 0, y: 0, down: false, seen: false };
  // A click latch: a fast click's down and up can both land between two
  // frames, so the frame loop must not poll `down` — it consumes the latch.
  let clicked = false;

  function keyName(event) {
    const k = event.key.toLowerCase();
    if (k === ' ') return 'space';
    return k;
  }

  window.addEventListener('keydown', (event) => {
    keys.add(keyName(event));
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(event.key.toLowerCase())) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => keys.clear());

  function trackPointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.seen = true;
  }
  canvas.addEventListener('pointermove', trackPointer);
  canvas.addEventListener('pointerdown', (event) => {
    trackPointer(event);
    pointer.down = true;
    clicked = true;
  });
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  return {
    pointer,
    pressed(name) {
      return keys.has(name);
    },
    /** True once per click, even a click shorter than one frame. */
    consumeClick() {
      if (!clicked) return false;
      clicked = false;
      return true;
    },
    consume(name) {
      if (!keys.has(name)) return false;
      keys.delete(name);
      return true;
    },
    /** Thrust direction from the keys: {x, y} unit-ish, or null. */
    keyVector() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (x === 0 && y === 0) return null;
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
  };
}
