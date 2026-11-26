// Cinder Peak Courier — aircraft.js
// One clear job: build the courier plane mesh and step its arcade flight model.

const Aircraft = {
  group: null,
  prop: null,
  // Flight state (shared with missions, HUD and camera).
  pos: null,        // THREE.Vector3
  heading: 0,       // radians, 0 = north (-z)
  pitch: 0,         // radians, + = nose up
  roll: 0,          // radians, + = bank right
  speed: 0,         // units / s
  throttle: 0,      // 0..1
  verticalSpeed: 0, // units / s, + = climbing
  gearDown: true,
  _spin: 0,

  build(scene) {
    const g = new THREE.Group();
    const cream = new THREE.MeshLambertMaterial({ color: CPC.PALETTE.planeCream });
    const teal = new THREE.MeshLambertMaterial({ color: CPC.PALETTE.planeTeal });
    const orange = new THREE.MeshLambertMaterial({ color: CPC.PALETTE.planeOrange });
    const dark = new THREE.MeshLambertMaterial({ color: 0x2e2a28 });
    const glass = new THREE.MeshLambertMaterial({ color: 0x9fd8e8, emissive: 0x2a4a55 });

    // Fuselage: a tapered cylinder with a rounded nose and a teal belly stripe.
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.9, 7.4, 12), cream);
    fus.rotation.x = Math.PI / 2; g.add(fus);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 10), cream);
    nose.position.z = -3.7; nose.scale.z = 0.8; g.add(nose);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 0.92, 4.4, 12, 1, true), teal);
    stripe.rotation.x = Math.PI / 2; stripe.position.set(0, -0.55, -0.6); g.add(stripe);
    // Cabin with lit windows.
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 3.0), cream);
    cabin.position.set(0, 0.9, 0.4); g.add(cabin);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 0.25), glass);
    windshield.position.set(0, 1.0, -1.15); windshield.rotation.x = -0.35; g.add(windshield);
    for (const s of [-1, 1]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.6), new THREE.MeshBasicMaterial({ color: 0xffd98a }));
      win.position.set(s * 1.12, 1.0, 0.4); win.rotation.y = s * Math.PI / 2; g.add(win);
    }
    // Main wings, low and wide, with orange tips.
    const wing = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.28, 2.6), cream);
    wing.position.set(0, -0.1, -0.4); g.add(wing);
    for (const s of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 2.6), orange);
      tip.position.set(s * 7.2, -0.1, -0.4); g.add(tip);
    }
    // Tail: horizontal stabiliser and vertical fin with the courier's orange flash.
    const stab = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.22, 1.6), cream);
    stab.position.set(0, 0.35, 3.6); g.add(stab);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.6, 1.9), teal);
    fin.position.set(0, 1.3, 3.5); g.add(fin);
    const flash = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.0, 1.2), orange);
    flash.position.set(0, 2.1, 3.5); g.add(flash);
    // Propeller: hub plus two blades that spin with throttle.
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.7, 10), dark);
    hub.rotation.x = Math.PI / 2; hub.position.z = -4.5; g.add(hub);
    const prop = new THREE.Group();
    for (const a of [0, Math.PI]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.6, 0.12), dark);
      blade.rotation.z = a; prop.add(blade);
    }
    const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.14), orange);
    tipL.position.y = 1.7; prop.add(tipL);
    const tipR = tipL.clone(); tipR.position.y = -1.7; prop.add(tipR);
    prop.position.z = -4.85;
    g.add(prop);
    this.prop = prop;
    // Navigation lights: red port, green starboard, white tail — always lit.
    const mkLight = (color, x, y, z) => {
      const l = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 8, 8),
        new THREE.MeshBasicMaterial({ color })
      );
      l.position.set(x, y, z); g.add(l);
    };
    mkLight(0xff2a2a, -7.7, -0.1, -0.4);
    mkLight(0x2aff66, 7.7, -0.1, -0.4);
    mkLight(0xffffff, 0, 0.4, 4.4);
    // Fixed landing gear, down for every sortie.
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 6), dark);
      leg.position.set(s * 1.1, -1.3, -1.2); g.add(leg);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), dark);
      wheel.rotation.z = Math.PI / 2; wheel.position.set(s * 1.1, -2.1, -1.2); g.add(wheel);
    }
    // A small warm lamp riding with the plane, so the airframe always reads
    // lit even when the camera looks away from the setting sun.
    const lamp = new THREE.PointLight(0xffc98a, 26, 55, 1.6);
    lamp.position.set(0, 7, -6);
    g.add(lamp);
    g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    scene.add(g);
    this.group = g;
    this.pos = new THREE.Vector3(430, 8, 560);
    this.heading = Math.PI / 2; // east, down Ember Bay's strip (runway 090)
    this.pitch = 0; this.roll = 0; this.speed = 0; this.throttle = 0;
    this.applyTransform();
  },

  // Place the plane for a fresh sortie.
  reset(x, y, z, headingDeg) {
    this.pos.set(x, y, z);
    this.heading = headingDeg * Math.PI / 180;
    this.pitch = 0; this.roll = 0; this.speed = 0;
    this.throttle = 0; this.verticalSpeed = 0;
    this.applyTransform();
  },

  // One physics step. Returns an event string: 'landed' | 'crashed' | null.
  step(dt, opts) {
    opts = opts || {};
    // Throttle follows the stick (W/S, Shift/Ctrl), unless the tank is dry.
    const fuelEmpty = opts.fuel !== undefined && opts.fuel <= 0;
    if (!fuelEmpty) {
      this.throttle = Math.max(0, Math.min(1, this.throttle + Input.throttleKey * dt * 0.55));
    } else {
      this.throttle = Math.max(0, this.throttle - dt * 0.8);
    }
    // Speed chases the throttle's target; the brake drags it down fast.
    let target = this.throttle * CPC.MAX_SPEED;
    if (Input.brake) target = Math.min(target, this.speed * 0.4);
    this.speed += (target - this.speed) * Math.min(1, dt * (this.speed < target ? 0.55 : 0.9));
    if (Input.brake) this.speed = Math.max(0, this.speed - CPC.BRAKE_RATE * dt);

    // Stick: pitch eases toward the commanded angle, roll banks the wings.
    // In autopilot (screenshot) mode the stick is ignored — Shots sets
    // pitch and roll directly and the bank still turns the nose.
    if (opts.autopilot) {
      this.heading += (-this.roll * CPC.TURN_FROM_BANK) * dt;
    } else {
      const targetPitch = -Input.pitch * 0.42;
      const targetRoll = Input.roll * 0.85;
      this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 3.2);
      this.roll += (targetRoll - this.roll) * Math.min(1, dt * 4.0);
      // A banked wing turns the nose; the rudder adds a little direct yaw.
      this.heading += (-this.roll * CPC.TURN_FROM_BANK + Input.yaw * CPC.YAW_RATE) * dt;
      if (opts.gust) this.heading += opts.gust * dt; // storm shove
    }

    // Vertical: pitch trades speed for climb; below flying speed she sinks.
    const flying = this.speed > CPC.MIN_FLY_SPEED;
    let vs = Math.sin(this.pitch) * this.speed * CPC.CLIMB_FROM_PITCH;
    if (!flying) vs -= CPC.SINK_RATE * (1 - this.speed / CPC.MIN_FLY_SPEED);
    if (opts.gustV) vs += opts.gustV;
    this.verticalSpeed = vs;

    // Move along the heading.
    const hx = Math.sin(this.heading), hz = -Math.cos(this.heading);
    this.pos.x += hx * this.speed * Math.cos(this.pitch) * dt;
    this.pos.z += hz * this.speed * Math.cos(this.pitch) * dt;
    this.pos.y += vs * dt;
    // Soft world edge: the sea fog turns the plane back toward the island.
    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r > 1500) {
      const back = Math.atan2(-this.pos.x, -this.pos.z);
      let diff = back - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += diff * Math.min(1, dt * 1.2);
    }
    // Propeller spins with throttle.
    this._spin += dt * (4 + this.throttle * 46);
    if (this.prop) this.prop.rotation.z = this._spin;
    this.applyTransform();

    // Ground contact.
    const ground = World.heightAt(this.pos.x, this.pos.z);
    if (this.pos.y <= ground + 2.2) {
      this.pos.y = ground + 2.2;
      const onStrip = Missions.onRunway(this.pos.x, this.pos.z);
      const gentle = Math.abs(this.verticalSpeed) < 7 && this.speed < 62 && Math.abs(this.roll) < 0.35;
      if (onStrip && gentle && this.speed > 8) return 'landed';
      if (this.speed > 12 || Math.abs(this.verticalSpeed) > 7) return 'crashed';
      // Slow taxi on the strip: roll to a stop, stay on the ground.
      this.speed = Math.max(0, this.speed - 30 * dt);
      if (onStrip && this.speed <= 8 && this.speed > 0.5) return 'landed';
      return null;
    }
    return null;
  },

  applyTransform() {
    if (!this.group) return;
    this.group.position.copy(this.pos);
    this.group.rotation.set(0, 0, 0);
    this.group.rotateY(this.heading);
    this.group.rotateX(this.pitch);
    this.group.rotateZ(-this.roll);
  },
};
