// input.js — keyboard and mouse state for Emberfall Vale. Tracks held keys,
// the mouse position in canvas pixels, and edge-triggered presses the game
// loop consumes once (interact, build, eat, pause, slot select).

export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    mouseX: 640, mouseY: 360, mouseDown: false,
    pressed: new Set(), // edge-triggered keys, consumed by the game loop
    clicked: false, // edge-triggered mouse click
    anyKey: false,
  };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    input.anyKey = true;
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = true;
    if (!e.repeat) input.pressed.add(e.code);
  }
  function onKeyUp(e) {
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = false;
  }
  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  }
  function onMouseDown(e) {
    onMouseMove(e);
    input.mouseDown = true;
    input.clicked = true;
    input.anyKey = true;
  }
  function onMouseUp() {
    input.mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.consumePress = (code) => {
    if (input.pressed.has(code)) { input.pressed.delete(code); return true; }
    return false;
  };
  input.consumeClick = () => {
    const c = input.clicked;
    input.clicked = false;
    return c;
  };
  input.endFrame = () => {
    input.pressed.clear();
    input.clicked = false;
  };
  return input;
}
