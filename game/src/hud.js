// Cinder Peak Courier — hud.js
// One clear job: everything the pilot reads — HUD gauges, attitude ball,
// messages, mission cards, start screen and end screen.

const Hud = {
  els: {},
  _msgTimer: 0,
  _lastTargetBearing: 0,

  init() {
    const ids = ['hud', 'alt', 'spd', 'hdg', 'thrBar', 'thrVal', 'fuelBar', 'fuelVal',
      'dmgBar', 'dmgVal', 'objText', 'timer', 'score', 'missionName', 'msg',
      'attitude', 'targetArrow', 'menu', 'end', 'endTitle', 'endBody', 'endScore',
      'warn', 'fpsTag'];
    for (const id of ids) this.els[id] = document.getElementById(id);
    // Mission cards on the start screen.
    const cards = document.querySelectorAll('.mission-card');
    cards.forEach((card) => {
      card.addEventListener('click', () => {
        cards.forEach((c) => c.classList.remove('picked'));
        card.classList.add('picked');
        GameLoop.pickMission(card.dataset.mission);
      });
    });
    document.getElementById('flyBtn').addEventListener('click', () => GameLoop.startSortie());
    document.getElementById('againBtn').addEventListener('click', () => GameLoop.backToMenu());
    document.getElementById('muteBtn').addEventListener('click', () => AudioBus.toggleMute());
    document.getElementById('camBtn').addEventListener('click', () => RenderCamera.toggleView());
    document.getElementById('restartBtn').addEventListener('click', () => GameLoop.restartSortie());
  },

  showMenu() {
    this.els.menu.classList.remove('hidden');
    this.els.end.classList.add('hidden');
    this.els.hud.classList.add('hidden');
  },

  showFlight() {
    this.els.menu.classList.add('hidden');
    this.els.end.classList.add('hidden');
    this.els.hud.classList.remove('hidden');
  },

  showEnd(title, bodyHtml, score) {
    this.els.endTitle.textContent = title;
    this.els.endBody.innerHTML = bodyHtml;
    this.els.endScore.textContent = 'SCORE  ' + Math.round(score);
    this.els.end.classList.remove('hidden');
  },

  hideEnd() { this.els.end.classList.add('hidden'); },

  message(text, seconds) {
    this.els.msg.textContent = text;
    this.els.msg.classList.remove('hidden');
    this._msgTimer = seconds || 3;
  },

  warn(text) {
    this.els.warn.textContent = text;
    this.els.warn.classList.toggle('hidden', !text);
  },

  // Called every frame while flying.
  update(dt, state) {
    const a = Aircraft;
    // Altitude in feet, speed in knots, heading in degrees + cardinal.
    this.els.alt.textContent = Math.max(0, Math.round(a.pos.y * 3.28)).toLocaleString('en-US');
    this.els.spd.textContent = Math.round(a.speed * 1.94);
    let hdg = ((-a.heading * 180 / Math.PI) % 360 + 360) % 360;
    // Heading 0 = north; display 360-based compass.
    const deg = Math.round(((a.heading * 180 / Math.PI) % 360 + 360) % 360);
    const cardinals = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    this.els.hdg.textContent = String(deg).padStart(3, '0') + '° ' + cardinals[Math.round(deg / 22.5) % 16];
    void hdg;
    // Throttle, fuel, damage bars.
    const thr = Math.round(a.throttle * 100);
    this.els.thrBar.style.width = thr + '%';
    this.els.thrVal.textContent = thr + '%';
    const fuel = Math.max(0, state.fuel);
    this.els.fuelBar.style.width = fuel + '%';
    this.els.fuelVal.textContent = Math.round(fuel) + '%';
    this.els.fuelBar.classList.toggle('low', fuel < 25);
    const dmg = Math.max(0, state.damage);
    this.els.dmgBar.style.width = dmg + '%';
    this.els.dmgVal.textContent = Math.round(dmg) + '%';
    this.els.dmgBar.classList.toggle('bad', dmg > 60);
    // Mission line, timer, score.
    this.els.objText.textContent = state.objective;
    this.els.timer.textContent = Missions.formatTime(state.elapsed);
    this.els.score.textContent = Math.round(state.score).toLocaleString('en-US');
    this.els.missionName.textContent = state.missionName;
    // Warnings: stall, low fuel, damage, off-course.
    let w = '';
    if (a.speed < CPC.MIN_FLY_SPEED && a.pos.y > World.heightAt(a.pos.x, a.pos.z) + 30) w = '⚠ STALL — ADD THROTTLE';
    else if (fuel < 20 && fuel > 0) w = '⚠ LOW FUEL';
    else if (fuel <= 0) w = '⚠ FUEL EMPTY — GLIDING';
    else if (dmg > 70) w = '⚠ AIRFRAME CRITICAL';
    this.warn(w);
    // Message expiry.
    if (this._msgTimer > 0) {
      this._msgTimer -= dt;
      if (this._msgTimer <= 0) this.els.msg.classList.add('hidden');
    }
    this._drawAttitude();
    this._drawTargetArrow(state.target);
  },

  _drawAttitude() {
    const cv = this.els.attitude;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height, cx = W / 2, cy = H / 2, R = 46;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    // Horizon: sky above, ground below, rolled with the wings.
    ctx.translate(cx, cy);
    ctx.rotate(-Aircraft.roll);
    const horizonY = -Aircraft.pitch * 90;
    ctx.fillStyle = '#e8863a'; ctx.fillRect(-R - 4, horizonY - R - 4, R * 2 + 8, R + 4);
    ctx.fillStyle = '#3a5a7a'; ctx.fillRect(-R - 4, horizonY, R * 2 + 8, R + 4);
    ctx.strokeStyle = '#f5f2e8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-R, horizonY); ctx.lineTo(R, horizonY); ctx.stroke();
    ctx.restore();
    // Fixed aircraft symbol and rim, lit like a real gauge.
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 8, cy); ctx.moveTo(cx + 8, cy); ctx.lineTo(cx + 26, cy);
    ctx.moveTo(cx, cy - 4); ctx.lineTo(cx, cy + 4);
    ctx.stroke();
  },

  _drawTargetArrow(target) {
    const el = this.els.targetArrow;
    if (!target) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    const dx = target.x - Aircraft.pos.x, dz = target.z - Aircraft.pos.z;
    const bearing = Math.atan2(dx, -dz); // world bearing, same convention as heading
    let rel = bearing - Aircraft.heading;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    const dist = Math.hypot(dx, dz);
    const px = Math.sin(rel) * 110, py = -Math.cos(rel) * 110;
    // The whole chip orbits the centre; only the triangle rotates, so the
    // distance text stays readable.
    el.style.transform = `translate(${px.toFixed(0)}px, ${py.toFixed(0)}px)`;
    document.getElementById('targetTri').style.transform = `rotate(${(-rel * 180 / Math.PI + 180).toFixed(0)}deg)`;
    document.getElementById('targetTri').style.display = 'inline-block';
    document.getElementById('targetDist').textContent = Math.round(dist) + 'm';
    el.style.opacity = dist < 60 ? '0.35' : '1';
  },
};
