// Cinder Peak Courier — render.js
// One clear job: the renderer, the sunset lighting, and the camera — a chase
// camera that never fights the pilot, plus a cockpit view on C.

const RenderCamera = {
  renderer: null,
  scene: null,
  camera: null,
  view: 'chase', // 'chase' | 'cockpit'
  _camPos: null,
  _lookAt: null,

  init(container) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 9000);
    this._camPos = new THREE.Vector3();
    this._lookAt = new THREE.Vector3();

    // Low western sun: warm directional light + soft purple ambient.
    const sun = new THREE.DirectionalLight(0xffb36b, 2.1);
    sun.position.set(-1400, 320, -700);
    this.scene.add(sun);
    // Warm bounce from the eastern sky so the plane never reads black when
    // the camera looks away from the sun.
    const bounce = new THREE.DirectionalLight(0xff9a6a, 0.85);
    bounce.position.set(1300, 500, 900);
    this.scene.add(bounce);
    const amb = new THREE.AmbientLight(0x7a5a8a, 1.05);
    this.scene.add(amb);
    const hemi = new THREE.HemisphereLight(0x9a6a9a, 0x4a352a, 0.75);
    this.scene.add(hemi);

    window.addEventListener('resize', () => this.resize());
  },

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  },

  toggleView() {
    this.view = this.view === 'chase' ? 'cockpit' : 'chase';
    Hud.message(this.view === 'chase' ? 'Chase camera' : 'Cockpit camera', 1.5);
  },

  // Chase: behind and above the tail, eased so it never snaps. Cockpit: just
  // over the nose, looking where the plane looks.
  update(dt) {
    const a = Aircraft;
    const hx = Math.sin(a.heading), hz = -Math.cos(a.heading);
    if (this.view === 'cockpit') {
      this._camPos.set(
        a.pos.x + hx * 2.5,
        a.pos.y + 1.6,
        a.pos.z + hz * 2.5
      );
      this._lookAt.set(
        a.pos.x + hx * 60 - Math.sin(a.roll) * 8,
        a.pos.y + Math.sin(a.pitch) * 60 - 1,
        a.pos.z + hz * 60
      );
      this.camera.position.lerp(this._camPos, Math.min(1, dt * 14));
      this.camera.lookAt(this._lookAt);
      this.camera.rotation.z += -a.roll * 0.35;
      return;
    }
    const dist = 15 + a.speed * 0.06;
    const height = 4.5 + a.speed * 0.02;
    const drag = Input.dragX, lift = Input.dragY;
    // Drag orbits the camera a little around the plane; it never takes over.
    const sideX = Math.cos(a.heading), sideZ = Math.sin(a.heading);
    this._camPos.set(
      a.pos.x - hx * dist + sideX * drag * 14,
      a.pos.y + height + lift * 8,
      a.pos.z - hz * dist + sideZ * drag * 14
    );
    // Keep the camera out of the terrain on low passes.
    const ground = World.heightAt(this._camPos.x, this._camPos.z);
    if (this._camPos.y < ground + 3) this._camPos.y = ground + 3;
    this.camera.position.lerp(this._camPos, Math.min(1, dt * 5));
    this._lookAt.set(
      a.pos.x + hx * 26,
      a.pos.y + 1 + Math.sin(a.pitch) * 14,
      a.pos.z + hz * 26
    );
    this.camera.lookAt(this._lookAt);
  },

  render() {
    this.renderer.render(this.scene, this.camera);
  },
};
