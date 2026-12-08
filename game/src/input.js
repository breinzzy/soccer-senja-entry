// Keyboard and mouse, nothing else: WASD or arrows to move, Space to shoot,
// C for the bending special shot, V to chip over the keeper, B for the flat
// driven rocket, X to pass, Shift to sprint, P to pause, R for a rematch.
// A mouse click on the pitch passes towards the click, or shoots when the
// click is inside the opponents' box. The world reads this snapshot once
// per fixed step.
export const ACTION_SHOOT = 1;
export const ACTION_PASS = 2;
export const ACTION_SPRINT = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_REMATCH = 32;
export const ACTION_CURVE = 64;
export const ACTION_CHIP = 128;
export const ACTION_DRIVEN = 256;

const KEYS = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'shoot',
  KeyC: 'curve',
  KeyV: 'chip',
  KeyB: 'driven',
  KeyX: 'pass',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  KeyP: 'pause', Escape: 'pause',
  Enter: 'confirm',
  KeyR: 'rematch',
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let click = null;
  let lastClickAt = 0;

  function onKeyDown(event) {
    const action = KEYS[event.code];
    if (!action) return;
    if (action === 'shoot' || action === 'curve' || action === 'chip' || action === 'driven' || action === 'confirm' || action === 'pause' || action === 'rematch') {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(action);
    held.add(action);
  }
  function onKeyUp(event) {
    const action = KEYS[event.code];
    if (action) held.delete(action);
  }
  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top, w: rect.width, h: rect.height };
    lastClickAt = performance.now();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  function direction() {
    let x = 0;
    let z = 0;
    if (held.has('left')) x -= 1;
    if (held.has('right')) x += 1;
    if (held.has('up')) z -= 1;
    if (held.has('down')) z += 1;
    if (x !== 0 && z !== 0) { x *= Math.SQRT1_2; z *= Math.SQRT1_2; }
    return { x, z };
  }

  function takeActions() {
    let actions = 0;
    if (pressed.has('shoot')) actions |= ACTION_SHOOT;
    if (pressed.has('curve')) actions |= ACTION_CURVE;
    if (pressed.has('chip')) actions |= ACTION_CHIP;
    if (pressed.has('driven')) actions |= ACTION_DRIVEN;
    if (pressed.has('pass')) actions |= ACTION_PASS;
    if (pressed.has('confirm')) actions |= ACTION_CONFIRM;
    if (pressed.has('pause')) actions |= ACTION_PAUSE;
    if (pressed.has('rematch')) actions |= ACTION_REMATCH;
    if (held.has('sprint')) actions |= ACTION_SPRINT;
    pressed.clear();
    return actions;
  }

  // A click less than 400 ms old, consumed once by the caller.
  function takeClick() {
    if (!click || performance.now() - lastClickAt > 400) { click = null; return null; }
    const taken = click;
    click = null;
    return taken;
  }

  return { direction, takeActions, takeClick };
}
