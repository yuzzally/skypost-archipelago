// Keyboard and mouse state. The game reads held keys each frame and
// drains one-shot presses (enter skiff, map, pause) from a queue.
export function createInput(canvas, onWaypoint) {
  const held = new Set();
  const pressed = new Set();
  const input = {
    held,
    axis() {
      let x = 0;
      let y = 0;
      if (held.has('arrowleft') || held.has('a')) x -= 1;
      if (held.has('arrowright') || held.has('d')) x += 1;
      if (held.has('arrowup') || held.has('w')) y -= 1;
      if (held.has('arrowdown') || held.has('s')) y += 1;
      const len = Math.hypot(x, y);
      return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    sprinting: () => held.has('shift'),
    boosting: () => held.has(' '),
    takePress(key) {
      if (!pressed.has(key)) return false;
      pressed.delete(key);
      return true;
    },
    press(key) {
      pressed.add(key);
    },
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (!held.has(key)) pressed.add(key);
    held.add(key);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const sx = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const sy = ((event.clientY - rect.top) / rect.height) * canvas.height;
    onWaypoint(sx, sy);
    pressed.add('click');
  });

  return input;
}
