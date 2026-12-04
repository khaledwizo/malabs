// درون استطلاع: تطيّره 30 ثانية بسرعة وتحكّم، صوت مراوح، وكل عدو يدخل كاميرته ينكشف لك على الخريطة
// (مرئي عندك بس — ما يدخل المحاكاة). مرّة وحدة بكل قيم، وتشيل رمانة وحدة تنرمي على اللي تحتها.
import * as THREE from 'three';
import { Audio } from '../core/audio.js';

export const DRONE_TIME = 30, DRONE_CD = 60, DRONE_RANGE = 85;

export class Drone {
  constructor(game) { this.g = game; this.on = false; this.cdUntil = -1; this.seen = new Map(); this.marks = []; }
  get ready() { return !this.on && !this.used; }
  get cdLeft() { return Math.max(0, this.cdUntil - this.g.t); }
  start() {
    const g = this.g, me = g.mp; if (!me || !me.alive || !this.ready) return false;
    this.on = true; this.used = true; this.bomb = true; this.t = 0; this.home = me.pos.slice();
    const b = document.getElementById('dBomb'); if (b) b.classList.remove('off');
    this.pos = new THREE.Vector3(me.pos[0], me.pos[1] + 3.2, me.pos[2]); this.vel = new THREE.Vector3();
    this.yaw = g.yaw; this.pitch = -0.35; this.tilt = 0;
    Audio.droneStart && Audio.droneStart(); document.body.classList.add('drone');
    return true;
  }
  // القسم 13: درون انتحاري (مهمّة «نسف الجسر») — يطير للأمام دائماً، تلفّه بالسحب أو العصا، القفز يسرّعه والانحناء يبطّئه،
  // وينفجر بأوّل شي يصطدم بيه. o: { from:[x,y,z], yaw, time, onImpact(p), onEnd(reason) }
  startKami(o) {
    const g = this.g, me = g.mp; if (!me || !me.alive || this.on) return false;
    this.on = true; this.kami = o; this.t = 0; this.home = me.pos.slice(); this.bomb = false; this.sp = 24;
    this.pos = new THREE.Vector3(o.from[0], o.from[1], o.from[2]); this.vel = new THREE.Vector3(); this.yaw = o.yaw || 0; this.pitch = -0.15; this.tilt = 0;
    const b = document.getElementById('dBomb'); if (b) b.classList.add('off'); const r = document.querySelector('#droneHud .rec'); if (r) r.textContent = '● REC · درون انتحاري — وجِّهه إلى الهدف';
    Audio.droneStart && Audio.droneStart(); document.body.classList.add('drone', 'kami'); return true;
  }
  endKami(reason, p) {
    const K = this.kami; if (!K) return; this.kami = null; this.on = false;
    Audio.droneStop && Audio.droneStop(); document.body.classList.remove('drone', 'kami'); for (const m of this.marks) m.visible = false;
    const r = document.querySelector('#droneHud .rec'); if (r) r.textContent = '● REC · درون استطلاع';
    if (reason === 'impact' && K.onImpact) K.onImpact(p); else if (K.onEnd) K.onEnd(reason);
  }
  kamiControl(dt, mx, mz, up, down, lx, ly) {
    this.yaw -= lx + mx * 1.4 * dt; this.pitch = Math.max(-1.3, Math.min(0.35, this.pitch - ly - mz * 0.9 * dt));
    this.sp += ((up ? 36 : down ? 15 : 25) - this.sp) * Math.min(1, dt * 2);
    const f = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    this.vel.copy(f).multiplyScalar(this.sp); this.tilt += ((-mx * 0.35 - lx * 6) - this.tilt) * Math.min(1, dt * 4);
    const W = this.g.world, p = this.pos, n = p.clone().addScaledVector(this.vel, dt); n.y = Math.min(140, n.y);
    // اصطدام: جدار/أرض/سطح الجسر — أو نزل تحت قاع الوادي
    const hit = W.ray(p.x, p.y, p.z, f.x, f.y, f.z, this.sp * dt + 0.4, 6);
    if (hit || W.overlap(n.x, n.y - 0.25, n.z, 0.3, 0.5) || n.y < -60) { const q = hit ? p.clone().addScaledVector(f, hit.t) : n; this.endKami('impact', [q.x, q.y, q.z]); return; }
    p.copy(n); Audio.droneSet && Audio.droneSet(Math.min(1, this.sp / 30), p);
  }
  stop() {
    if (this.kami) { this.endKami('abort'); return; }
    if (!this.on) return; this.on = false; this.cdUntil = this.g.t + DRONE_CD;
    Audio.droneStop && Audio.droneStop(); document.body.classList.remove('drone');
    for (const m of this.marks) m.visible = false;
  }
  // تحكّم: الجويستك يحرّك، السحب يلفّ الكاميرا، القفز يصعد والانحناء ينزل
  control(dt, mx, mz, up, down, lx, ly) {
    if (this.kami) return this.kamiControl(dt, mx, mz, up, down, lx, ly);
    this.yaw -= lx; this.pitch = Math.max(-1.45, Math.min(0.5, this.pitch - ly));
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), SP = 15;
    const want = new THREE.Vector3((fx * mz + rx * mx) * SP, ((up ? 1 : 0) - (down ? 1 : 0)) * 7, (fz * mz + rz * mx) * SP);
    this.vel.lerp(want, Math.min(1, dt * 3));
    this.tilt += ((-mx * 0.25) - this.tilt) * Math.min(1, dt * 4);
    const W = this.g.world, p = this.pos, n = p.clone().addScaledVector(this.vel, dt);
    // ما يدخل بالجدران، ويبقى ضمن مدى الإشارة والارتفاع
    if (W.overlap(n.x, n.y - 0.25, p.z, 0.3, 0.5)) { n.x = p.x; this.vel.x = 0; }
    if (W.overlap(n.x, n.y - 0.25, n.z, 0.3, 0.5)) { n.z = p.z; this.vel.z = 0; }
    if (W.overlap(n.x, n.y - 0.25, n.z, 0.3, 0.5)) { n.y = p.y; this.vel.y = 0; }
    n.y = Math.max(1.2, Math.min(42, n.y));
    const hx = n.x - this.home[0], hz = n.z - this.home[2], hd = Math.hypot(hx, hz);
    if (hd > DRONE_RANGE) { n.x = this.home[0] + hx / hd * DRONE_RANGE; n.z = this.home[2] + hz / hd * DRONE_RANGE; }
    p.copy(n);
    Audio.droneSet && Audio.droneSet(this.vel.length() / SP, p);
  }
  update(dt) {
    const g = this.g, me = g.mp;
    if (this.on) {
      this.t += dt;
      if (this.kami) { if (this.t >= this.kami.time || !me || !me.alive) this.endKami('time'); return; }
      if (this.t >= DRONE_TIME || !me || !me.alive) { this.stop(); g.ui && g.ui.toast('عاد الدرون'); return; }
      this.scan();
    }
    // علامات الأعداء المكشوفين (حمراء فوق رؤوسهم) — بالدرون بس
    let i = 0; const now = g.t;
    if (this.on && g.sim) for (const [id, t] of this.seen) { if (now - t > 8) continue; const q = g.sim.players.get(id); if (!q || !q.alive) continue; const m = this.mark(i++); m.position.set(q.pos[0], q.pos[1] + 2.4, q.pos[2]); m.visible = true; }
    for (; i < this.marks.length; i++) this.marks[i].visible = false;
  }
  mark(i) {
    if (!this.marks[i]) {
      if (!this.tex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#ff3a2a'; x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(32, 58); x.lineTo(8, 22); x.lineTo(56, 22); x.closePath(); x.fill(); x.stroke(); this.tex = new THREE.CanvasTexture(c); }
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, depthTest: false, transparent: true, fog: false })); s.scale.set(0.9, 0.9, 1); s.renderOrder = 10; this.g.scene.add(s); this.marks[i] = s;
    }
    return this.marks[i];
  }
  // كشف: عدو بمجال الكاميرا (حوالي 70°) وعلى بعد أقل من 55م وبلا جدار بالنص
  scan() {
    const g = this.g, me = g.mp, sim = g.sim; if (!sim || !me) return;
    const f = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    for (const q of sim.players.values()) {
      if (!q.alive || q.team === me.team) continue;
      const dx = q.pos[0] - this.pos.x, dy = q.pos[1] + 1.2 - this.pos.y, dz = q.pos[2] - this.pos.z, d = Math.hypot(dx, dy, dz);
      if (d > 55 || (dx * f.x + dy * f.y + dz * f.z) / d < 0.82) continue;
      if (!g.world.los(this.pos.x, this.pos.y, this.pos.z, q.pos[0], q.pos[1] + 1.2, q.pos[2])) continue;
      if (!this.seen.has(q.id) || g.t - this.seen.get(q.id) > 8) Audio.play('hitmark');
      this.seen.set(q.id, g.t);
    }
  }
  // رمي الرمانة من الدرون: تسقط عمودياً وتنفجر على اللي تحتها
  drop() {
    const g = this.g; if (!this.on || !this.bomb || !g.sim || !g.sim.dropNade) return false;
    this.bomb = false; g.sim.dropNade(g.me, [this.pos.x, this.pos.y - 0.45, this.pos.z]);
    const b = document.getElementById('dBomb'); if (b) b.classList.add('off');
    Audio.play('pin'); return true;
  }
  applyCamera(cam) { cam.position.copy(this.pos); cam.rotation.set(this.pitch, this.yaw, this.tilt, 'YXZ'); }
}
