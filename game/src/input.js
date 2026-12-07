// Keyboard and mouse input for Comet Cup. The game reads movement from WASD or
// the arrow keys, pass from Space or X, shoot from Z or a mouse click, sprint
// from Shift, and start / restart from Enter, R or a click.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    passPressed: false,
    shootPressed: false,
    anyPressed: false,
    mouseX: 0,
    mouseY: 0,
    mouseClicked: false,
    clickX: 0,
    clickY: 0,
  };

  function updateMove() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const up = keys.has('ArrowUp') || keys.has('KeyW');
    const down = keys.has('ArrowDown') || keys.has('KeyS');
    input.moveX = (right ? 1 : 0) - (left ? 1 : 0);
    input.moveY = (down ? 1 : 0) - (up ? 1 : 0);
    const length = Math.hypot(input.moveX, input.moveY);
    if (length > 0) {
      input.moveX /= length;
      input.moveY /= length;
    }
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.code === 'Space' || event.code === 'KeyX') input.passPressed = true;
    if (event.code === 'KeyZ' || event.code === 'Enter') input.shootPressed = true;
    if (event.code === 'Enter' || event.code === 'KeyR') input.anyPressed = true;
    updateMove();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    updateMove();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    updateMove();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseClicked = true;
    input.anyPressed = true;
  });

  // The match loop calls this after each step so one press fires once.
  input.consumeActions = () => {
    const actions = {
      pass: input.passPressed,
      shoot: input.shootPressed,
      any: input.anyPressed,
      click: input.mouseClicked,
      clickX: input.clickX,
      clickY: input.clickY,
    };
    input.passPressed = false;
    input.shootPressed = false;
    input.anyPressed = false;
    input.mouseClicked = false;
    return actions;
  };

  return input;
}
