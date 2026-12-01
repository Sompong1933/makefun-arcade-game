// Keyboard + mouse for EMBERLINE. The world never touches the DOM: each
// frame main.js asks this for a controls object { moveX, moveY, aimX, aimY,
// firing } in field coordinates, and the world steps on that alone.
//
// Keys are tracked by code (KeyW, ArrowUp, Space, ...). `pressed` records
// keys that went down since the last frame so the screen machine can react
// to a single tap (Enter to start, P to pause, R to restart) without repeats.

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();     // keys currently held
    this.pressed = new Set();  // keys pressed since last takePressed()
    // Mouse in canvas CSS pixels; main.js converts to field coordinates.
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this._onKeyDown = (event) => {
      if (event.code === 'Space' || event.code.startsWith('Arrow')) {
        event.preventDefault(); // Space / arrows must not scroll the page
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.down.add(event.code);
    };
    this._onKeyUp = (event) => this.down.delete(event.code);
    this._onMouseMove = (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = event.clientX - rect.left;
      this.mouseY = event.clientY - rect.top;
    };
    this._onMouseDown = (event) => {
      this._onMouseMove(event);
      if (event.button === 0) this.mouseDown = true;
      if (!event.repeat) this.pressed.add('Mouse0');
    };
    this._onMouseUp = (event) => {
      if (event.button === 0) this.mouseDown = false;
    };
    this._onBlur = () => {
      this.down.clear();
      this.mouseDown = false;
    };
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('mousemove', this._onMouseMove);
    this.canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('blur', this._onBlur);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('mousemove', this._onMouseMove);
    this.canvas.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('blur', this._onBlur);
  }

  isDown(code) {
    return this.down.has(code);
  }

  // Keys pressed since the last call, then cleared.
  takePressed() {
    const out = this.pressed;
    this.pressed = new Set();
    return out;
  }

  // The movement vector from the held keys, normalised.
  moveVector() {
    let x = 0;
    let y = 0;
    for (const code of this.down) {
      const v = MOVE_KEYS[code];
      if (v) { x += v[0]; y += v[1]; }
    }
    const len = Math.hypot(x, y);
    if (len > 0) { x /= len; y /= len; }
    return { x, y };
  }

  get firing() {
    return this.mouseDown || this.down.has('Space');
  }
}
