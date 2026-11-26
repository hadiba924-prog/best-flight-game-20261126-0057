// Cinder Peak Courier — world.js
// One clear job: build the island, sky, sea, town, volcano, runways and rings,
// and answer "how high is the ground here?" for flight and collisions.

const World = {
  scene: null,
  rings: [],        // { mesh, pos, passed }
  runwayMeshes: [], // { def, mesh }
  _noiseGrid: null,

  // --- deterministic value noise (same island every load) ---
  _rand(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  },
  _makeNoise() {
    const rnd = this._rand(20261126);
    const g = [];
    for (let i = 0; i < 33; i++) { g.push([]); for (let j = 0; j < 33; j++) g[i].push(rnd()); }
    this._noiseGrid = g;
  },
  _noise(x, z) {
    const g = this._noiseGrid;
    const fx = (x / 240 + 16), fz = (z / 240 + 16);
    const x0 = Math.max(0, Math.min(31, Math.floor(fx))), z0 = Math.max(0, Math.min(31, Math.floor(fz)));
    const tx = fx - Math.floor(fx), tz = fz - Math.floor(fz);
    const sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
    const a = g[x0][z0], b = g[x0 + 1][z0], c = g[x0][z0 + 1], d = g[x0 + 1][z0 + 1];
    return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sz;
  },

  // Ground height at any point — the one truth for terrain mesh and collisions.
  heightAt(x, z) {
    const r = Math.hypot(x, z);
    const mask = Math.max(0, 1 - Math.pow(r / CPC.ISLAND_RADIUS, 2.2));
    let h = (this._noise(x, z) - 0.42) * 95 * mask;
    h += (this._noise(x * 2.7 + 40, z * 2.7 - 17) - 0.5) * 22 * mask;
    // Volcano cone rising out of the north-centre of the island.
    const dv = Math.hypot(x - CPC.VOLCANO.x, z - CPC.VOLCANO.z);
    const cone = Math.max(0, 1 - dv / 330);
    h += cone * cone * CPC.VOLCANO.height;
    // Flatten the ground under each runway so strips sit level.
    for (const rw of CPC.RUNWAYS) {
      const dx = x - rw.x, dz = z - rw.z;
      const hd = rw.heading * Math.PI / 180;
      const along = dx * Math.sin(hd) + dz * Math.cos(hd);
      const across = dx * Math.cos(hd) - dz * Math.sin(hd);
      if (Math.abs(along) < rw.length / 2 + 30 && Math.abs(across) < rw.width / 2 + 26) {
        const t = Math.max(Math.abs(along) / (rw.length / 2 + 30), Math.abs(across) / (rw.width / 2 + 26));
        h = h * t + 2.5 * (1 - t);
      }
    }
    return Math.max(-6, h);
  },

  build(scene) {
    this.scene = scene;
    this._makeNoise();
    this._buildSky(scene);
    this._buildSea(scene);
    this._buildTerrain(scene);
    this._buildVolcano(scene);
    this._buildTown(scene);
    this._buildRunways(scene);
    this._buildRings(scene);
    this._buildClouds(scene);
  },

  _buildSky(scene) {
    // Vertical gradient sky dome, painted at runtime (no image files).
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#241a52');
    grad.addColorStop(0.45, '#7a3468');
    grad.addColorStop(0.72, '#d65f5e');
    grad.addColorStop(0.88, '#ff9a52');
    grad.addColorStop(1.0, '#ffc46b');
    g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(4200, 24, 16),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
    scene.add(sky);
    // Low sun disc on the western horizon, and its glow.
    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(150, 40),
      new THREE.MeshBasicMaterial({ color: CPC.PALETTE.sun, fog: false })
    );
    sun.position.set(-2600, 260, -1400); sun.lookAt(0, 260, 0);
    scene.add(sun);
    const glow = new THREE.Mesh(
      new THREE.CircleGeometry(320, 40),
      new THREE.MeshBasicMaterial({ color: 0xff8a4a, transparent: true, opacity: 0.28, fog: false })
    );
    glow.position.set(-2610, 260, -1410); glow.lookAt(0, 260, 0);
    scene.add(glow);
    scene.fog = new THREE.Fog(0xe08a5e, 700, 3400);
  },

  _buildSea(scene) {
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(9000, 9000, 1, 1),
      new THREE.MeshLambertMaterial({ color: CPC.PALETTE.sea })
    );
    sea.rotation.x = -Math.PI / 2; sea.position.y = -1.5;
    scene.add(sea);
    // Sun glitter: a warm streak on the water toward the sunset.
    const glitter = new THREE.Mesh(
      new THREE.PlaneGeometry(700, 2600),
      new THREE.MeshBasicMaterial({ color: CPC.PALETTE.seaSun, transparent: true, opacity: 0.35 })
    );
    glitter.rotation.x = -Math.PI / 2;
    glitter.position.set(-1300, -1.2, -700);
    glitter.rotation.z = 0.5;
    scene.add(glitter);
  },

  _buildTerrain(scene) {
    const size = CPC.ISLAND_RADIUS * 2 + 160;
    const seg = 120;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const sand = new THREE.Color(CPC.PALETTE.sand);
    const grass = new THREE.Color(CPC.PALETTE.grass);
    const rock = new THREE.Color(CPC.PALETTE.rock);
    const ash = new THREE.Color(CPC.PALETTE.ash);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = this.heightAt(x, z);
      pos.setY(i, h);
      // Colour by height and slope: beach, green hills, rock, black ash near the peak.
      const slope = Math.abs(this.heightAt(x + 8, z) - h) + Math.abs(this.heightAt(x, z + 8) - h);
      if (h < 4) tmp.copy(sand);
      else if (h < 55) tmp.copy(grass).lerp(sand, Math.max(0, 1 - h / 14) * 0.5);
      else if (h < 120) tmp.copy(grass).lerp(rock, (h - 55) / 65);
      else tmp.copy(rock).lerp(ash, Math.min(1, (h - 120) / 70) * 0.7);
      if (slope > 9) tmp.lerp(rock, 0.3);
      // Warm sunset tint on west-facing slopes.
      tmp.offsetHSL(0.01, 0.05, 0.0);
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    terrain.receiveShadow = false;
    scene.add(terrain);
  },

  _buildVolcano(scene) {
    const v = CPC.VOLCANO;
    const peak = this.heightAt(v.x, v.z);
    // Crater glow: a hot disc deep in the crater, plus a slow smoke plume.
    const crater = new THREE.Mesh(
      new THREE.CircleGeometry(v.crater * 0.55, 24),
      new THREE.MeshBasicMaterial({ color: 0xff5a1e })
    );
    crater.rotation.x = -Math.PI / 2;
    crater.position.set(v.x, peak - 4, v.z);
    scene.add(crater);
    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(34, 110, 10),
      new THREE.MeshLambertMaterial({ color: 0xd89a92, transparent: true, opacity: 0.5 })
    );
    plume.position.set(v.x + 12, peak + 48, v.z - 8);
    plume.name = 'smokePlume';
    scene.add(plume);
    this._plume = plume;
  },

  _buildTown(scene) {
    const rnd = this._rand(777);
    const roofMat = new THREE.MeshLambertMaterial({ color: CPC.PALETTE.townRoof });
    const wallMat = new THREE.MeshLambertMaterial({ color: 0xf0e0c0 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffd98a });
    for (let i = 0; i < CPC.TOWN.count; i++) {
      const x = CPC.TOWN.x + (rnd() - 0.5) * 300;
      const z = CPC.TOWN.z + (rnd() - 0.5) * 260;
      const w = 10 + rnd() * 14, d = 10 + rnd() * 12, h = 8 + rnd() * 16;
      const y = this.heightAt(x, z);
      const house = new THREE.Group();
      const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      walls.position.y = h / 2; house.add(walls);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 5, 4), roofMat);
      roof.position.y = h + 2.5; roof.rotation.y = Math.PI / 4; house.add(roof);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), winMat);
      win.position.set(0, h * 0.55, d / 2 + 0.1); house.add(win);
      house.position.set(x, y, z);
      house.rotation.y = rnd() * Math.PI;
      scene.add(house);
    }
    // Harbour lighthouse at the town's edge, light already on.
    const lh = new THREE.Group();
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(4, 6, 34, 10),
      new THREE.MeshLambertMaterial({ color: 0xf5f0e0 })
    );
    tower.position.y = 17; lh.add(tower);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(4.4, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffe9a8 })
    );
    lamp.position.y = 36; lh.add(lamp);
    const ly = this.heightAt(600, 330);
    lh.position.set(600, ly, 330);
    scene.add(lh);
  },

  _buildRunways(scene) {
    for (const rw of CPC.RUNWAYS) {
      const group = new THREE.Group();
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(rw.width, rw.length),
        new THREE.MeshLambertMaterial({ color: 0x3c3a40 })
      );
      strip.rotation.x = -Math.PI / 2; strip.position.y = 0.25;
      group.add(strip);
      // Centreline dashes and threshold bars.
      const dashMat = new THREE.MeshBasicMaterial({ color: 0xf5f2e8 });
      for (let d = -rw.length / 2 + 18; d < rw.length / 2 - 10; d += 26) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 12), dashMat);
        dash.rotation.x = -Math.PI / 2; dash.position.set(0, 0.35, d);
        group.add(dash);
      }
      // Edge lights: warm dots along both sides so the strip reads at dusk.
      const lightMat = new THREE.MeshBasicMaterial({ color: 0xffc46b });
      for (let d = -rw.length / 2 + 8; d <= rw.length / 2 - 8; d += 24) {
        for (const s of [-1, 1]) {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.9, 6, 6), lightMat);
          dot.position.set(s * (rw.width / 2 + 1.5), 0.8, d);
          group.add(dot);
        }
      }
      // Windsock at the strip's side.
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.35, 12, 6),
        new THREE.MeshLambertMaterial({ color: 0xd8d2c0 })
      );
      pole.position.set(rw.width / 2 + 9, 6, -rw.length / 2 + 14);
      group.add(pole);
      const sock = new THREE.Mesh(
        new THREE.ConeGeometry(1.6, 6, 8),
        new THREE.MeshLambertMaterial({ color: 0xe8703a })
      );
      sock.rotation.z = Math.PI / 2.4; sock.position.set(rw.width / 2 + 12, 11.4, -rw.length / 2 + 14);
      group.add(sock);
      group.position.set(rw.x, 2.6, rw.z);
      group.rotation.y = rw.heading * Math.PI / 180;
      scene.add(group);
      this.runwayMeshes.push({ def: rw, mesh: group });
    }
  },

  _buildRings(scene) {
    for (const r of CPC.RINGS) {
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(CPC.RING_RADIUS, 2.2, 10, 36),
        new THREE.MeshBasicMaterial({ color: 0xffb03a })
      );
      torus.position.set(r.x, r.y, r.z);
      scene.add(torus);
      const inner = new THREE.Mesh(
        new THREE.TorusGeometry(CPC.RING_RADIUS, 0.9, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0xffe9a8 })
      );
      inner.position.copy(torus.position);
      scene.add(inner);
      this.rings.push({ mesh: torus, glow: inner, pos: new THREE.Vector3(r.x, r.y, r.z), passed: false });
    }
  },

  _buildClouds(scene) {
    const rnd = this._rand(4242);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffc9a8, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 14; i++) {
      const cl = new THREE.Group();
      const puffs = 3 + Math.floor(rnd() * 3);
      for (let p = 0; p < puffs; p++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(18 + rnd() * 26, 10, 8), mat);
        s.position.set((rnd() - 0.5) * 70, (rnd() - 0.5) * 10, (rnd() - 0.5) * 36);
        s.scale.y = 0.45;
        cl.add(s);
      }
      const ang = rnd() * Math.PI * 2;
      const rad = 700 + rnd() * 900;
      cl.position.set(Math.cos(ang) * rad, 240 + rnd() * 130, Math.sin(ang) * rad);
      scene.add(cl);
    }
  },

  // Slow animation: ring pulse, crater flicker, smoke drift.
  animate(t) {
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (r.passed) { r.mesh.visible = false; r.glow.visible = false; continue; }
      const s = 1 + Math.sin(t * 2.4 + i) * 0.03;
      r.mesh.scale.set(s, s, s);
      r.mesh.rotation.y = Math.sin(t * 0.5 + i) * 0.15;
    }
    if (this._plume) {
      this._plume.position.x = CPC.VOLCANO.x + 12 + Math.sin(t * 0.4) * 10;
      this._plume.material.opacity = 0.45 + Math.sin(t * 0.9) * 0.12;
    }
  },

  // Rings only belong to the Ring Run; other sorties fly a clean sky.
  setRingsVisible(show) {
    for (const r of this.rings) {
      r.mesh.visible = show && !r.passed;
      r.glow.visible = show && !r.passed;
    }
  },

  resetRings() {
    for (const r of this.rings) { r.passed = false; r.mesh.visible = true; r.glow.visible = true; }
  },
};
