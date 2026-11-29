// Ember Clash — keyboard + mouse input. Two players share one keyboard;
// every attack is buffered for a few frames so an input pressed a hair
// early still comes out when the fighter is ready.
const BUFFER_FRAMES = 8;

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', heavy: 'KeyH', special: 'KeyJ',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', kick: 'Period', heavy: 'Slash', special: 'Quote',
};

export class Input {
  constructor(canvas) {
    this.keys = new Set(); // currently held, by event.code
    this.pressed = new Set(); // pressed since last frame was consumed
    this.buffers = [new Map(), new Map()]; // per player: move -> frames left
    this.mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
    this.lastTap = [new Map(), new Map()]; // per player: dir -> frame of last tap
    this.frame = 0;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Slash', 'Quote'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      this.pressed.add(e.code);
      for (let p = 0; p < 2; p++) {
        const map = p === 0 ? P1_KEYS : P2_KEYS;
        for (const move of ['jab', 'kick', 'heavy', 'special']) {
          if (e.code === map[move]) this.buffers[p].set(move, BUFFER_FRAMES);
        }
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      const sx = canvas.width / r.width;
      const sy = canvas.height / r.height;
      this.mouse.x = (e.clientX - r.left) * sx;
      this.mouse.y = (e.clientY - r.top) * sy;
      this.mouse.clicked = true;
      this.mouse.clickX = this.mouse.x;
      this.mouse.clickY = this.mouse.y;
    });
  }

  // Call once per frame, after the game has read the input.
  endFrame() {
    this.frame++;
    this.pressed.clear();
    this.mouse.clicked = false;
    for (const buf of this.buffers) {
      for (const [move, left] of buf) {
        if (left <= 1) buf.delete(move);
        else buf.set(move, left - 1);
      }
    }
  }

  held(player, action) {
    const map = player === 0 ? P1_KEYS : P2_KEYS;
    return this.keys.has(map[action]);
  }

  justPressed(code) {
    return this.pressed.has(code);
  }

  // Oldest buffered attack for a player, or null. Consumes it.
  takeBufferedAttack(player) {
    const buf = this.buffers[player];
    for (const move of ['jab', 'kick', 'heavy', 'special']) {
      if (buf.has(move)) {
        buf.delete(move);
        return move;
      }
    }
    return null;
  }

  // Double-tap a direction to dash. Returns 'left' | 'right' | null.
  takeDash(player) {
    const map = player === 0 ? P1_KEYS : P2_KEYS;
    const taps = this.lastTap[player];
    for (const dir of ['left', 'right']) {
      if (this.pressed.has(map[dir])) {
        const prev = taps.get(dir) ?? -999;
        taps.set(dir, this.frame);
        if (this.frame - prev <= 14) {
          taps.set(dir, -999);
          return dir;
        }
      }
    }
    return null;
  }

  // A click inside a rectangle (canvas coordinates). Consumes the click.
  clickedIn(x, y, w, h) {
    if (!this.mouse.clicked) return false;
    const hit = this.mouse.clickX >= x && this.mouse.clickX <= x + w
      && this.mouse.clickY >= y && this.mouse.clickY <= y + h;
    if (hit) this.mouse.clicked = false;
    return hit;
  }
}
