// Cinder Peak Courier — main.js
// One clear job: wire everything together — the state machine (menu, flying,
// paused, ended), the frame loop, landings and crashes, and the menu backdrop.

const GameLoop = {
  state: 'menu', // 'menu' | 'flying' | 'paused' | 'ended'
  pickedMission: 'rings',
  _clock: null,
  _wasAirborne: true,
  _menuAngle: 0,

  init() {
    RenderCamera.init(document.getElementById('game'));
    World.build(RenderCamera.scene);
    Aircraft.build(RenderCamera.scene);
    Hud.init();
    Input.init(RenderCamera.renderer.domElement);
    this._clock = new THREE.Clock();
    // Park the plane on Ember Bay for the menu backdrop.
    Aircraft.reset(430, World.heightAt(430, 560) + 2.2, 560, 90);
    Aircraft.throttle = 0;
    Hud.showMenu();
    // Screenshot mode: skip the menu and fly a canned setup.
    const shot = Shots.readParam();
    if (shot > 0) {
      Shots.apply(shot);
    }
    this._loop();
  },

  pickMission(id) {
    this.pickedMission = id;
  },

  startSortie(opts) {
    opts = opts || {};
    AudioBus.ensure();
    const spawn = Missions.start(this.pickedMission);
    Aircraft.reset(spawn.x, spawn.y, spawn.z, spawn.heading);
    Aircraft.throttle = 0.35;
    Input.reset();
    this._wasAirborne = false; // parked on the strip; the latch arms on takeoff
    this.state = 'flying';
    Hud.showFlight();
    Hud.message(Missions.current.goal, 4);
    window.__gameReady = true;
  },

  endSortie(title, bodyHtml, score) {
    this.state = 'ended';
    Hud.showEnd(title, bodyHtml, score);
  },

  backToMenu() {
    this.state = 'menu';
    Aircraft.reset(430, World.heightAt(430, 560) + 2.2, 560, 90);
    Aircraft.throttle = 0;
    Hud.showMenu();
  },

  restartSortie() {
    if (this.state === 'flying' || this.state === 'paused' || this.state === 'ended') {
      this.startSortie();
    }
  },

  togglePause() {
    if (this.state === 'flying') {
      this.state = 'paused';
      Hud.message('PAUSED — press P to keep flying', 60);
    } else if (this.state === 'paused') {
      this.state = 'flying';
      Hud.message('Back in the air', 1.5);
    }
  },

  _loop() {
    requestAnimationFrame(() => this._loop());
    const dt = Math.min(this._clock.getDelta(), 0.05);
    const t = this._clock.elapsedTime;
    World.animate(t);
    if (this.state === 'menu') {
      // Slow orbit around the parked plane behind the start screen.
      this._menuAngle += dt * 0.12;
      const a = Aircraft;
      const cx = a.pos.x + Math.sin(this._menuAngle) * 26;
      const cz = a.pos.z + Math.cos(this._menuAngle) * 26;
      RenderCamera.camera.position.set(cx, a.pos.y + 9, cz);
      RenderCamera.camera.lookAt(a.pos.x, a.pos.y + 1.5, a.pos.z);
      RenderCamera.render();
      return;
    }
    if (this.state === 'paused') {
      RenderCamera.render();
      return;
    }
    if (this.state === 'ended') {
      RenderCamera.update(dt);
      RenderCamera.render();
      return;
    }
    // Flying.
    Input.poll(dt);
    if (Shots.active) Shots.autopilot(dt);
    const s = Missions.state;
    // Landings and crashes fire once per touchdown, not every frame on the ground.
    // The latch arms once the plane is clear of the contact line (ground + 2.2)
    // and clears only when a touchdown is handled — so a slow descent can
    // never disarm it before impact, and taxiing on the strip never arms it.
    const groundBefore = World.heightAt(Aircraft.pos.x, Aircraft.pos.z);
    if (Aircraft.pos.y > groundBefore + 3) this._wasAirborne = true;
    const event = Aircraft.step(dt, {
      fuel: s ? s.fuel : 100,
      gust: s ? s.gust : 0,
      gustV: s ? s.gustV : 0,
      autopilot: Shots.active,
    });
    if (event === 'landed' && this._wasAirborne) {
      this._wasAirborne = false;
      Missions.onTouchdown('landed', Missions.onRunway(Aircraft.pos.x, Aircraft.pos.z));
    } else if (event === 'crashed' && this._wasAirborne) {
      this._wasAirborne = false;
      Missions.onCrash();
    }
    if (Missions.state && !Missions.state.over) Missions.update(dt);
    AudioBus.update();
    RenderCamera.update(dt);
    Hud.update(dt, Missions.state || { fuel: 100, damage: 0, score: 0, elapsed: 0, objective: '', missionName: '', target: null });
    RenderCamera.render();
  },
};

window.addEventListener('DOMContentLoaded', () => GameLoop.init());
