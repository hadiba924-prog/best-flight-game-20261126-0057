// Cinder Peak Courier — input.js
// One clear job: read keyboard and mouse into one plain state object.

const Input = {
  keys: {},
  pitch: 0,      // -1 (nose down) .. +1 (nose up), from ArrowUp/Down
  roll: 0,       // -1 .. +1, from ArrowLeft/Right
  yaw: 0,        // -1 .. +1, from A/D
  throttleKey: 0, // -1 / 0 / +1, from S/W
  brake: false,  // Space
  dragX: 0,      // mouse drag offset, eases back to 0 (camera orbit nudge)
  dragY: 0,
  dragging: false,
  _lastX: 0,
  _lastY: 0,

  init(canvas) {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      this.keys[e.code] = true;
      if (e.code === 'KeyM') AudioBus.toggleMute();
      if (e.code === 'KeyC') RenderCamera.toggleView();
      if (e.code === 'KeyP') GameLoop.togglePause();
      if (e.code === 'KeyR') GameLoop.restartSortie();
    });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    window.addEventListener('blur', () => { this.keys = {}; });

    canvas.addEventListener('mousedown', (e) => {
      this.dragging = true; this._lastX = e.clientX; this._lastY = e.clientY;
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.dragging) return;
      this.dragX += (e.clientX - this._lastX) * 0.004;
      this.dragY += (e.clientY - this._lastY) * 0.003;
      this.dragX = Math.max(-0.6, Math.min(0.6, this.dragX));
      this.dragY = Math.max(-0.35, Math.min(0.35, this.dragY));
      this._lastX = e.clientX; this._lastY = e.clientY;
    });
    window.addEventListener('mouseup', () => { this.dragging = false; });
  },

  // Call once per frame: fold raw keys into smoothed stick values.
  poll(dt) {
    const k = this.keys;
    const targetPitch = (k.ArrowUp ? -1 : 0) + (k.ArrowDown ? 1 : 0);
    const targetRoll = (k.ArrowLeft ? -1 : 0) + (k.ArrowRight ? 1 : 0);
    const targetYaw = (k.KeyA ? -1 : 0) + (k.KeyD ? 1 : 0);
    const targetThr = (k.KeyW ? 1 : 0) + (k.KeyS ? -1 : 0);
    const ease = (cur, tgt) => cur + (tgt - cur) * Math.min(1, dt * 7);
    this.pitch = ease(this.pitch, targetPitch);
    this.roll = ease(this.roll, targetRoll);
    this.yaw = ease(this.yaw, targetYaw);
    this.throttleKey = targetThr;
    this.brake = !!k.Space;
    if (k.ShiftLeft || k.ShiftRight) this.throttleKey = 1;
    if (k.ControlLeft || k.ControlRight) this.throttleKey = -1;
    // Drag offset relaxes back to centre when the mouse is released.
    if (!this.dragging) {
      this.dragX += (0 - this.dragX) * Math.min(1, dt * 2.5);
      this.dragY += (0 - this.dragY) * Math.min(1, dt * 2.5);
    }
  },

  reset() {
    this.pitch = 0; this.roll = 0; this.yaw = 0;
    this.throttleKey = 0; this.brake = false;
    this.dragX = 0; this.dragY = 0;
  },
};
