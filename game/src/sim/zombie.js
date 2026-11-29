// عقل الزومبي (القسم 7): يطارد أقرب إنسان حيّ على شبكة الملاحة، ويهجم بمخالبه عن قرب
// الأنواع: ماشٍ بطيء، راكض سريع ضعيف، ضخم بطيء قويّ — والسرعة تأتي من p.bodyMul
import { Bot } from './bot.js';

const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
export const ZKINDS = {
  walker: { name: 'زومبي', hp: 1, spd: 0.6, dmg: 1 },
  rotten: { name: 'زومبي متعفّن', hp: 1.25, spd: 0.52, dmg: 1.1 },
  runner: { name: 'زومبي راكض', hp: 0.65, spd: 1.05, dmg: 0.75 },
  bomber: { name: 'زومبي متفجّر', hp: 0.6, spd: 0.8, dmg: 0.6 },
  brute: { name: 'زومبي ضخم', hp: 2.6, spd: 0.5, dmg: 1.6, scale: 1.2 },
  giant: { name: 'زومبي عملاق', hp: 9, spd: 0.4, dmg: 3, scale: 1.75 },
};

export class ZombieBrain extends Bot {
  constructor(sim, p) { super(sim, p, 'normal'); }
  reset() { super.reset(); this.tgT = 0; this.tgt = null; this.atkT = 0; this.wob = Math.random() * 9; }
  onHurt(att) { if (att && att.alive) { this.tgt = att; this.tgT = 1.5; } }
  onFlash(d) { this.flashed = Math.max(this.flashed || 0, d * 0.5); }
  think(dt) {
    const s = this.s, p = this.p;
    const cmd = { mx: 0, mz: 0, yaw: this.yaw, pitch: 0, jump: false, crouch: false, walk: false, fire: false, ads: false, reload: false, slot: 3, swap: false };
    if (s.phase !== 'live') return cmd;
    this.flashed = Math.max(0, (this.flashed || 0) - dt);
    // الهدف: أقرب إنسان حيّ (يُعاد كل نصف ثانية)
    if ((this.tgT -= dt) <= 0 || !this.tgt || !this.tgt.alive) {
      this.tgT = 0.5; let best = null, bd = 1e9;
      for (const q of s.players.values()) if (q.alive && q.team !== p.team) { const d = Math.hypot(q.pos[0] - p.pos[0], (q.pos[1] - p.pos[1]) * 2, q.pos[2] - p.pos[2]); if (d < bd) { bd = d; best = q; } }
      this.tgt = best;
    }
    const q = this.tgt; if (!q) return cmd;
    const dx = q.pos[0] - p.pos[0], dz = q.pos[2] - p.pos[2], dist = Math.hypot(dx, dz), dy = q.pos[1] - p.pos[1];
    const clear = dist < 16 && Math.abs(dy) < 1.6 && s.w.los(p.pos[0], p.pos[1] + 1, p.pos[2], q.pos[0], q.pos[1] + 1, q.pos[2]) && s.w.los(p.pos[0], p.pos[1] + 0.4, p.pos[2], q.pos[0], q.pos[1] + 0.4, q.pos[2]);
    let nx, nz;
    if (clear) { nx = q.pos[0]; nz = q.pos[2]; this.path = []; }
    else {
      if (!this.path.length || s.t > (this.rtT || 0)) { this.path = this.route(q.pos); this.rtT = s.t + 1.2 + Math.random() * 0.6; }
      let n = this.path[0]; while (n && Math.hypot(n[0] - p.pos[0], n[2] - p.pos[2]) < 1 && Math.abs(n[1] - p.pos[1]) < 1.3) { this.path.shift(); n = this.path[0]; }
      if (n) { nx = n[0]; nz = n[2]; } else { nx = q.pos[0]; nz = q.pos[2]; }
    }
    const mx = nx - p.pos[0], mz = nz - p.pos[2], md = Math.hypot(mx, mz) || 1;
    // ترنّح خفيف أثناء المشي
    const wantYaw = Math.atan2(-mx, -mz) + Math.sin(s.t * 1.7 + this.wob) * 0.12 * (dist > 4 ? 1 : 0);
    const turn = 7 * dt; this.yaw += Math.max(-turn, Math.min(turn, angTo(this.yaw, wantYaw)));
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const reach = 1.35 * (p.zs || 1);
    // المتفجّر: ينفجر بنفسه حين يلتصق بالإنسان
    if (p.zombie === 'bomber' && dist < 1.7 && Math.abs(dy) < 1.5 && p.alive) { s.damage(p, null, 9999, 'zboom', false); return cmd; }
    if (dist > reach * 0.8) { cmd.mz = (mx * fx + mz * fz) / md; cmd.mx = (mx * rx + mz * rz) / md; }
    // الهجوم: يواجه الهدف ويضرب
    if (dist < reach + 0.35 && Math.abs(dy) < 1.4) {
      const ay = Math.atan2(-dx, -dz); this.yaw += angTo(this.yaw, ay) * Math.min(1, dt * 10);
      this.pitch = Math.atan2(dy - 0.4, Math.max(0.6, dist)); cmd.fire = true;
    } else this.pitch *= 0.9;
    // التعلّق: قفزة وخطوة جانبية
    this.stuckT += dt;
    if (this.stuckT > 1.1) { const moved = Math.hypot(p.pos[0] - this.lastPos[0], p.pos[2] - this.lastPos[2]); if (moved < 0.4 && dist > 2) { cmd.jump = true; this.path = []; this.unstick = { t: 0.6, dir: Math.random() < 0.5 ? -1 : 1 }; } this.stuckT = 0; this.lastPos = p.pos.slice(); }
    if (this.unstick && this.unstick.t > 0) { this.unstick.t -= dt; cmd.mx = this.unstick.dir; cmd.mz = 0.2; }
    if (this.flashed > 0) { cmd.mz *= 0.2; cmd.mx = Math.sin(s.t * 3) * 0.6; cmd.fire = false; }
    cmd.yaw = this.yaw; cmd.pitch = this.pitch;
    return cmd;
  }
}
