// Cinder Peak Courier — shots.js
// One clear job: canned camera/flight setups for the maker's screenshots.
// ?shot=1..4 starts a mission, places the plane, and flies it hands-off
// (gentle autopilot) so a headless browser captures a stable, readable frame.
// The game itself never depends on this file's presets to play.

const Shots = {
  active: false,
  preset: 0,
  target: null, // {x, y, z} the autopilot steers toward

  // Read ?shot=N from the URL. Returns the preset number, or 0 for normal play.
  readParam() {
    const m = /[?&]shot=([1-4])/.exec(window.location.search);
    return m ? parseInt(m[1], 10) : 0;
  },

  // Presets, in the order the screenshots are named:
  // 1 takeoff — chase view, runway ahead, HUD lit.
  // 2 rings — mid-flight over the coast, next ring ahead.
  // 3 volcano — low sun, crater glow, cockpit-ish chase near the peak.
  // 4 landing — final approach, gear down, strip lights ahead.
  apply(n) {
    this.active = true;
    this.preset = n;
    if (n === 1) {
      GameLoop.pickMission('rings');
      GameLoop.startSortie({ silent: true });
      Aircraft.reset(430, 10, 560, 90);
      Aircraft.throttle = 0.85; Aircraft.speed = 55;
      this.target = { x: 640, y: 90, z: -80 };
    } else if (n === 2) {
      GameLoop.pickMission('rings');
      GameLoop.startSortie({ silent: true });
      Aircraft.reset(560, 95, 60, 155);
      Aircraft.throttle = 0.7; Aircraft.speed = 68;
      this.target = { x: 640, y: 90, z: -80 };
    } else if (n === 3) {
      GameLoop.pickMission('rings');
      GameLoop.startSortie({ silent: true });
      // Fly past the volcano at a safe offset: peak ahead-left, crater glow
      // and low sun in frame, no mountain in the flight path.
      Aircraft.reset(320, 270, 260, 300);
      Aircraft.throttle = 0.62; Aircraft.speed = 62;
      RenderCamera.view = 'chase';
      this.target = { x: 60, y: 240, z: -450 };
    } else if (n === 4) {
      GameLoop.pickMission('hop');
      GameLoop.startSortie({ silent: true });
      // Short final: Palm South's lit strip straight ahead, gear down.
      Aircraft.reset(112, 52, 430, 170);
      Aircraft.throttle = 0.45; Aircraft.speed = 44;
      this.target = { x: 120, y: 8, z: 640 };
    }
    if (this.target) {
      const dx = this.target.x - Aircraft.pos.x, dz = this.target.z - Aircraft.pos.z;
      Aircraft.heading = Math.atan2(dx, -dz);
    }
    window.__gameReady = true;
  },

  // Hands-off flying for screenshots: level the wings, hold speed, steer
  // gently at the preset target. Runs instead of the player's stick.
  autopilot(dt) {
    if (!this.active || !this.target) return;
    const a = Aircraft;
    const dx = this.target.x - a.pos.x, dz = this.target.z - a.pos.z;
    const want = Math.atan2(dx, -dz);
    let diff = want - a.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const wantRoll = Math.max(-0.5, Math.min(0.5, diff * 1.4));
    a.roll += (wantRoll - a.roll) * Math.min(1, dt * 2.5);
    const dy = this.target.y - a.pos.y;
    const wantPitch = Math.max(-0.22, Math.min(0.28, dy * 0.004));
    a.pitch += (wantPitch - a.pitch) * Math.min(1, dt * 2.5);
    a.throttle = 0.62;
  },
};
