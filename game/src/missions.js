// Cinder Peak Courier — missions.js
// One clear job: the three sorties — their goals, progress, scoring, fuel and
// damage rules, and what counts as a landing.

const Missions = {
  current: null,   // mission def from CPC.MISSIONS
  state: null,     // live run state, see start()

  // Is (x, z) on any runway strip (with a small margin)?
  onRunway(x, z) {
    for (const rw of CPC.RUNWAYS) {
      const dx = x - rw.x, dz = z - rw.z;
      const hd = rw.heading * Math.PI / 180;
      const along = dx * Math.sin(hd) + dz * Math.cos(hd);
      const across = dx * Math.cos(hd) - dz * Math.sin(hd);
      if (Math.abs(along) < rw.length / 2 && Math.abs(across) < rw.width / 2 + 2) return rw;
    }
    return null;
  },

  formatTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  },

  // Fresh run state for a mission id. Returns the spawn {x, y, z, heading}.
  start(missionId) {
    this.current = CPC.MISSIONS.find((m) => m.id === missionId) || CPC.MISSIONS[0];
    World.resetRings();
    World.setRingsVisible(this.current.id === 'rings');
    const s = {
      fuel: CPC.FUEL_MAX,
      damage: 0,
      score: 0,
      elapsed: 0,
      over: false,
      outcome: '',
      objective: this.current.goal,
      missionName: this.current.name,
      target: null,
      ringsPassed: 0,
      landings: [],   // runway ids landed on, in order
      delivered: false,
      gust: 0, gustV: 0, gustT: 0,
    };
    this.state = s;
    if (this.current.id === 'rings') {
      s.target = { x: CPC.RINGS[0].x, y: CPC.RINGS[0].y, z: CPC.RINGS[0].z };
      s.objective = 'Ring 1 of 8 — follow the amber rings';
      return { x: 430, y: 6, z: 560, heading: 90 };
    }
    if (this.current.id === 'hop') {
      s.target = { x: CPC.RUNWAYS[0].x, y: 40, z: CPC.RUNWAYS[0].z };
      s.objective = 'Land at Ember Bay (1 of 3)';
      return { x: 430, y: 6, z: 560, heading: 90 };
    }
    // storm: half a tank, cargo for Palm South.
    s.fuel = 55;
    s.target = { x: CPC.RUNWAYS[2].x, y: 40, z: CPC.RUNWAYS[2].z };
    s.objective = 'Deliver the cargo to Palm South — fuel 55%';
    return { x: 430, y: 6, z: 560, heading: 90 };
  },

  // One frame of mission logic while flying. May set state.over.
  update(dt) {
    const s = this.state;
    if (!s || s.over) return;
    s.elapsed += dt;
    const a = Aircraft;
    // Fuel burns with throttle; empty tank means gliding home.
    const burn = CPC.FUEL_DRAIN_IDLE + (CPC.FUEL_DRAIN - CPC.FUEL_DRAIN_IDLE) * a.throttle;
    s.fuel = Math.max(0, s.fuel - burn * dt);
    // Storm Cargo: gusts shove the plane and rattle the airframe.
    if (this.current.id === 'storm') {
      s.gustT -= dt;
      if (s.gustT <= 0) {
        s.gustT = 1.6 + Math.random() * 2.2;
        s.gust = (Math.random() - 0.5) * 0.9;
        s.gustV = (Math.random() - 0.5) * 14;
      }
      const rattle = Math.abs(s.gustV) > 5.5 ? dt * 1.4 : 0;
      s.damage = Math.min(CPC.DAMAGE_MAX, s.damage + rattle);
    } else {
      s.gust = 0; s.gustV = 0;
    }
    if (s.damage >= CPC.DAMAGE_MAX) return this._end('airframe', 'The airframe gave up — too much damage. The courier swims home.');

    if (this.current.id === 'rings') this._updateRings(s);
    if (this.current.id === 'hop') this._updateHop(s);
    if (this.current.id === 'storm') this._updateStorm(s);
  },

  _updateRings(s) {
    const next = CPC.RINGS[s.ringsPassed];
    if (!next) return;
    const d = Math.hypot(
      Aircraft.pos.x - next.x,
      Aircraft.pos.y - next.y,
      Aircraft.pos.z - next.z
    );
    if (d < CPC.RING_RADIUS + 4) {
      World.rings[s.ringsPassed].passed = true;
      s.ringsPassed++;
      s.score += CPC.SCORE_RING;
      AudioBus.chime();
      if (s.ringsPassed >= CPC.RINGS.length) {
        const par = 240;
        const bonus = Math.max(0, Math.round((par - s.elapsed) * CPC.TIME_BONUS_RATE));
        s.score += bonus;
        return this._end('complete',
          `All 8 rings threaded in ${Missions.formatTime(s.elapsed)}.` +
          (bonus > 0 ? ` Time bonus +${bonus}.` : ' Beat 4:00 next time for a time bonus.'));
      }
      const n = CPC.RINGS[s.ringsPassed];
      s.target = { x: n.x, y: n.y, z: n.z };
      s.objective = `Ring ${s.ringsPassed + 1} of 8 — +${CPC.SCORE_RING} pts`;
      Hud.message(`RING ${s.ringsPassed} / 8  •  +${CPC.SCORE_RING}`, 2);
    }
  },

  _updateHop(s) {
    const order = ['main', 'north', 'south'];
    const nextId = order[s.landings.length];
    if (!nextId) return;
    const rw = CPC.RUNWAYS.find((r) => r.id === nextId);
    s.target = { x: rw.x, y: 40, z: rw.z };
    s.objective = `Land at ${rw.name} (${s.landings.length + 1} of 3)`;
  },

  _updateStorm(s) {
    const rw = CPC.RUNWAYS[2];
    s.target = { x: rw.x, y: 40, z: rw.z };
    if (s.fuel <= 0 && Aircraft.pos.y < 60) {
      s.objective = 'Fuel empty — glide her down to Palm South!';
    }
  },

  // Called by the loop when the wheels touch (or don't).
  onTouchdown(kind, runway) {
    const s = this.state;
    if (!s || s.over) return;
    const a = Aircraft;
    if (kind === 'crashed') {
      s.damage = Math.min(CPC.DAMAGE_MAX, s.damage + CPC.DAMAGE_HARD_HIT);
      AudioBus.thud();
      if (s.damage >= CPC.DAMAGE_MAX) {
        return this._end('crashed', 'She hit the ground hard and broke apart. The mail is soaked — the courier walks home.');
      }
      Hud.message(`HARD HIT — damage ${Math.round(s.damage)}%`, 3);
      return;
    }
    // Landed: gentle touchdown on a strip.
    AudioBus.thud(true);
    const rwName = runway ? runway.name : 'open ground';
    if (this.current.id === 'hop') {
      const order = ['main', 'north', 'south'];
      const expect = order[s.landings.length];
      if (runway && runway.id === expect) {
        s.landings.push(runway.id);
        s.score += CPC.SCORE_LANDING;
        Hud.message(`TOUCHDOWN AT ${rwName.toUpperCase()}  •  +${CPC.SCORE_LANDING}`, 3);
        if (s.landings.length >= 3) {
          const bonus = Math.max(0, Math.round((600 - s.elapsed) * 2));
          s.score += bonus;
          return this._end('complete',
            `All three airstrips visited in ${Missions.formatTime(s.elapsed)}. The island's mail is delivered.` +
            (bonus > 0 ? ` Time bonus +${bonus}.` : ''));
        }
        // Next leg: take off again toward the next strip.
        const next = CPC.RUNWAYS.find((r) => r.id === order[s.landings.length]);
        s.target = { x: next.x, y: 40, z: next.z };
        s.objective = `Land at ${next.name} (${s.landings.length + 1} of 3)`;
        // Rolling start: keep the plane on the strip, lined up for takeoff.
        Aircraft.reset(next ? runway.x : a.pos.x, World.heightAt(runway.x, runway.z) + 2.2, runway.z, runway.heading);
        Aircraft.speed = 0;
        Hud.message(`Next leg: ${next.name} — throttle up and go!`, 3.5);
      } else {
        Hud.message(`Wrong strip — the mail goes to ${CPC.RUNWAYS.find((r) => r.id === expect).name} next`, 3);
      }
      return;
    }
    if (this.current.id === 'storm') {
      if (runway && runway.id === 'south') {
        s.delivered = true;
        s.score += CPC.SCORE_DELIVERY + Math.round(s.fuel) * 5;
        return this._end('complete',
          `Cargo delivered to Palm South with ${Math.round(s.fuel)}% fuel left. The clinic's medicine arrives before dark.`);
      }
      Hud.message(`Wrong strip — Palm South is the delivery point`, 3);
      return;
    }
    // Ring Run landing: a breather, not the goal.
    Hud.message(`Down at ${rwName} — throttle up to keep racing`, 2.5);
  },

  // Called by the loop when the plane hits the ground hard (not a landing).
  onCrash() {
    const s = this.state;
    if (!s || s.over) return;
    s.damage = Math.min(CPC.DAMAGE_MAX, s.damage + CPC.DAMAGE_HARD_HIT);
    AudioBus.thud();
    if (s.damage >= CPC.DAMAGE_MAX) {
      this._end('crashed', 'She hit the ground hard and broke apart. The mail is soaked — the courier walks home.');
    } else {
      Hud.message(`CRASH — damage ${Math.round(s.damage)}% — she still flies, barely`, 3);
      // Bounce back into the air, battered, so a crash reads as what happened.
      Aircraft.pos.y = World.heightAt(Aircraft.pos.x, Aircraft.pos.z) + 26;
      Aircraft.speed = Math.max(20, Aircraft.speed * 0.4);
      Aircraft.pitch = 0.12;
    }
  },

  _end(outcome, text) {
    const s = this.state;
    s.over = true;
    s.outcome = outcome;
    const titles = {
      complete: 'SORTIE COMPLETE',
      crashed: 'AIRCRAFT LOST',
      airframe: 'AIRFRAME FAILED',
    };
    const bonusLine = outcome === 'complete'
      ? `<p class="end-line">Time ${Missions.formatTime(s.elapsed)} &nbsp;•&nbsp; Fuel ${Math.round(Math.max(0, s.fuel))}% &nbsp;•&nbsp; Damage ${Math.round(s.damage)}%</p>`
      : `<p class="end-line">Time ${Missions.formatTime(s.elapsed)} &nbsp;•&nbsp; Damage ${Math.round(s.damage)}%</p>`;
    GameLoop.endSortie(titles[outcome] || 'SORTIE OVER',
      `<p class="end-line">${text}</p>` + bonusLine, s.score);
  },
};
