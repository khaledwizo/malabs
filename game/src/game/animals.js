// حيوانات المدينة والقرية (القسم 6): كلاب سائبة تنبح وتلحقك شوية، قطط بالأزقّة، حمام يطير إذا قربت،
// دجاج بالقرية، وغنم ترعى قرب الحظيرة. كلها مرئية (بلا محاكاة) وتتحرّك بس لمّا تكون قريبة
import * as THREE from 'three';
import { walkStep, freeSpot } from './ambient.js';
import { Audio } from '../core/audio.js';

const M = {}; const mat = (k, c, o = {}) => M[k] || (M[k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...o }));
const rnd = (a, b) => a + Math.random() * (b - a);
// جسم رباعي الأرجل عام (كلب، قطّة، خروف)
function quad(o) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); const m = mat(o.k, o.c), d = mat('dark', 0x1c1714);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(o.w, o.l, 4, 10), m); body.rotation.x = Math.PI / 2; body.position.y = o.h; body.castShadow = true; b.add(body);
  const head = new THREE.Group(); head.position.set(0, o.h + o.w * 0.9, -o.l / 2 - o.w * 0.8); b.add(head);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(o.w * 0.95, 10, 8), m); head.add(hd);
  if (o.snout) { const sn = new THREE.Mesh(new THREE.BoxGeometry(o.w * 0.7, o.w * 0.6, o.snout), m); sn.position.set(0, -o.w * 0.25, -o.w * 0.8 - o.snout / 2 + 0.03); head.add(sn); const no = new THREE.Mesh(new THREE.SphereGeometry(o.w * 0.18, 6, 5), d); no.position.set(0, -o.w * 0.1, -o.w * 0.8 - o.snout + 0.03); head.add(no); }
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(o.w * 0.35, o.ear, 4), o.earDark ? d : m); e.position.set(s * o.w * 0.55, o.w * 0.75, 0); e.rotation.z = -s * 0.3; if (o.floppy) { e.rotation.z = -s * 2.4; e.position.y = o.w * 0.2; } head.add(e); }
  for (const s of [-1, 1]) { const ey = new THREE.Mesh(new THREE.SphereGeometry(o.w * 0.12, 6, 5), d); ey.position.set(s * o.w * 0.4, o.w * 0.25, -o.w * 0.82); head.add(ey); }
  const legs = []; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const L = new THREE.Group(); L.position.set(x * o.w * 0.6, o.h - o.w * 0.2, z * o.l * 0.42); const lm = new THREE.Mesh(new THREE.CylinderGeometry(o.w * 0.22, o.w * 0.18, o.h - o.w * 0.1, 6), o.legDark ? d : m); lm.position.y = -(o.h - o.w * 0.1) / 2; L.add(lm); b.add(L); legs.push(L); }
  const tail = new THREE.Group(); tail.position.set(0, o.h + o.w * 0.3, o.l / 2 + o.w * 0.6); const tm = new THREE.Mesh(new THREE.CylinderGeometry(o.w * 0.12, o.w * 0.06, o.tail, 5), m); tm.position.y = o.tail / 2; tail.add(tm); tail.rotation.x = o.tailUp ? 0.3 : 1.9; b.add(tail);
  return { g, head, legs, tail, body: b };
}
function bird(o) {
  const g = new THREE.Group(), m = mat(o.k, o.c), d = mat('dark', 0x1c1714);
  const b = new THREE.Mesh(new THREE.SphereGeometry(o.s, 10, 8), m); b.scale.set(0.8, 0.85, 1.3); b.position.y = o.h; b.castShadow = o.s > 0.12; g.add(b);
  const head = new THREE.Mesh(new THREE.SphereGeometry(o.s * 0.55, 8, 6), o.headM || m); head.position.set(0, o.h + o.s * 0.7, -o.s * 0.9); g.add(head);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(o.s * 0.16, o.s * 0.4, 5), mat('beak', 0xe0a020)); bk.rotation.x = -Math.PI / 2; bk.position.set(0, o.h + o.s * 0.62, -o.s * 1.4); g.add(bk);
  if (o.comb) { const c = new THREE.Mesh(new THREE.BoxGeometry(o.s * 0.1, o.s * 0.35, o.s * 0.5), mat('comb', 0xc81a1a)); c.position.set(0, o.h + o.s * 1.15, -o.s * 0.9); g.add(c); }
  const wings = []; for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(o.s * 2.2, o.s * 1.1), new THREE.MeshStandardMaterial({ color: o.wc || o.c, side: THREE.DoubleSide, roughness: 0.9 })); w.geometry.translate(s * o.s * 1.1, 0, 0); w.position.set(0, o.h + o.s * 0.3, 0); w.rotation.x = -Math.PI / 2; g.add(w); wings.push(w); }
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(o.s * 0.06, o.s * 0.06, o.h, 4), mat('beak', 0xe0a020)); l.position.set(s * o.s * 0.3, o.h / 2, 0); g.add(l); }
  return { g, wings };
}
// [نوع، مركز x، z، نصف قطر التجوال، عدد]
const HOMES = [
  ['dog', 205, -14, 18, 1], ['dog', 116, 30, 14, 1], ['dog', 598, -22, 22, 2], ['dog', 540, -36, 12, 1], ['dog', 742, -22, 14, 1],
  ['cat', -30, -22, 8, 1], ['cat', 30, -14, 6, 1], ['cat', -14, 22, 7, 1], ['cat', 62, 14, 8, 1], ['cat', -58, 8, 6, 1], ['cat', 128, 9.5, 6, 1], ['cat', 418, 52, 8, 1],
  ['pigeon', 66, -9, 6, 9], ['pigeon', 0, -29, 6, 8], ['pigeon', 160, 10.5, 5, 7], ['pigeon', 600, -40, 6, 7],
  ['hen', 566, -66, 4, 4], ['hen', 617, -42, 4, 4], ['hen', 584, -54, 5, 3],
  ['sheep', 676, -56, 8, 5],
];
export class Animals {
  constructor(game) { this.g = game; this.list = []; this.on = false; }
  start() {
    this.stop(); this.on = true; const S = this.g.scene;
    for (const [kind, cx, cz, R, n] of HOMES) for (let i = 0; i < n; i++) {
      let a;
      if (kind === 'dog') a = quad({ k: 'dog' + (i % 3), c: [0xc8a070, 0x3a2e24, 0x8a6a4a][(cx + i) % 3 | 0], w: 0.17, l: 0.48, h: 0.42, snout: 0.16, ear: 0.13, floppy: cx > 500, tail: 0.32, tailUp: true });
      else if (kind === 'cat') a = quad({ k: 'cat' + (Math.abs(cx | 0) % 3), c: [0xd8a060, 0x6a6a6a, 0x2a2420][Math.abs(cx | 0) % 3], w: 0.09, l: 0.26, h: 0.22, snout: 0.05, ear: 0.08, earDark: false, tail: 0.3, tailUp: true });
      else if (kind === 'sheep') a = quad({ k: 'wool', c: 0xe8e2d2, w: 0.26, l: 0.5, h: 0.5, snout: 0.12, ear: 0.1, floppy: true, tail: 0.12, legDark: true });
      else if (kind === 'pigeon') a = bird({ k: 'pig', c: 0x8a8f98, headM: mat('pigH', 0x4a6a6a), wc: 0x7a808a, s: 0.1, h: 0.14 });
      else a = bird({ k: 'hen' + (i % 2), c: i % 2 ? 0xf2ece0 : 0xa0602a, s: 0.17, h: 0.22, comb: true });
      const [x, z] = freeSpot(this.g.world, cx + rnd(-R, R) * 0.6, cz + rnd(-R, R) * 0.6); a.g.position.set(x, 0, z); S.add(a.g);
      this.list.push({ kind, a, home: [cx, cz, R], p: { x, y: 0, z }, yaw: rnd(0, 6.28), tgt: null, wait: rnd(0, 4), ph: rnd(0, 6), fly: 0, barkT: rnd(2, 8) });
    }
  }
  stop() { for (const o of this.list) this.g.scene.remove(o.a.g); this.list = []; this.on = false; }
  bark(p) { if (!Audio.ctx) return; const o = Audio.out([p.x, 0.5, p.z], 0.55, 3, 60), t = Audio.ctx.currentTime; for (let i = 0; i < 2; i++) { Audio.nz(o, t + i * 0.22, 0.12, 1100, 380, 1.6, 'bandpass', 0.9); Audio.osc(o, t + i * 0.22, 0.1, 480, 260, 'sawtooth', 0.08); } }
  coo(p) { if (!Audio.ctx) return; const o = Audio.out([p.x, 0.3, p.z], 0.3, 2, 25), t = Audio.ctx.currentTime; Audio.osc(o, t, 0.35, 420, 360, 'sine', 0.12, 0.05); Audio.osc(o, t + 0.4, 0.3, 400, 340, 'sine', 0.1, 0.05); }
  update(dt) {
    if (!this.on) return; const g = this.g, me = g.mp; if (!me) return; const cam = g.camera.position, W = g.world, drv = g.drive, t = g.t || 0;
    for (const o of this.list) {
      const p = o.p, A = o.a, dc = Math.hypot(p.x - cam.x, p.z - cam.z); A.g.visible = dc < 60 || o.fly > 0; if (!A.g.visible) continue;
      const dx = me.pos[0] - p.x, dz = me.pos[2] - p.z, dm = Math.hypot(dx, dz), carNear = drv && Math.hypot(drv.x - p.x, drv.z - p.z) < 9 && Math.abs(drv.speed) > 3;
      let sp = 0;
      if (o.kind === 'pigeon') {
        if (o.fly > 0) { // طيران: يصعد ويدور ثم ينزل بمكان ثاني
          o.fly -= dt; o.fa += dt * 1.6; const R = 5, h = Math.min(7, (4 - Math.abs(o.fly - 4)) * 2.2); p.x = o.fc[0] + Math.cos(o.fa) * R; p.z = o.fc[1] + Math.sin(o.fa) * R; A.g.position.set(p.x, Math.max(0, h), p.z); A.g.rotation.y = -o.fa; const f = Math.sin(t * 22 + o.ph) * 0.9; A.wings[0].rotation.y = f; A.wings[1].rotation.y = -f;
          if (o.fly <= 0) { A.g.position.y = 0; A.wings.forEach(w => w.rotation.y = 0); } continue;
        }
        if (dm < 3.5 && Math.hypot(me.vel[0], me.vel[2]) > 0.8 || carNear) { o.fly = 8; o.fa = rnd(0, 6.28); o.fc = [o.home[0] + rnd(-4, 4), o.home[1] + rnd(-4, 4)]; Audio.play('cloth', [p.x, 0.5, p.z]); continue; }
        if ((o.wait -= dt) <= 0) { o.wait = rnd(1, 4); o.tgt = [o.home[0] + rnd(-o.home[2], o.home[2]), o.home[1] + rnd(-o.home[2], o.home[2])]; if (Math.random() < 0.15 && dc < 15) this.coo(p); }
        if (o.tgt) { const tx = o.tgt[0] - p.x, tz = o.tgt[1] - p.z, d = Math.hypot(tx, tz); if (d < 0.2) o.tgt = null; else { sp = 0.5; p.x += tx / d * sp * dt; p.z += tz / d * sp * dt; o.yaw = Math.atan2(-tx, -tz); } }
        A.g.position.set(p.x, Math.abs(Math.sin(t * 9 + o.ph)) * (sp ? 0.02 : 0), p.z); A.g.rotation.set(sp ? 0 : Math.max(0, Math.sin(t * 3 + o.ph)) * 0.5, o.yaw, 0); continue;
      }
      // رباعيات ودجاج
      let tx = null, tz = null, run = false;
      if (carNear || (o.kind !== 'dog' && dm < 2.5)) { tx = p.x - dx * 3; tz = p.z - dz * 3; run = true; } // يهرب من السيارة واللاعب
      else if (o.kind === 'dog' && dm < 14 && dm > 2.6 && (o.chase = (o.chase || 0) + dt) < 10) { tx = me.pos[0]; tz = me.pos[2]; run = dm > 6; if ((o.barkT -= dt) <= 0) { o.barkT = rnd(1.2, 3); this.bark(p); } }
      else { if (dm > 20) o.chase = 0; if ((o.wait -= dt) <= 0) { o.wait = rnd(3, 9); o.tgt = Math.random() < 0.35 ? null : [o.home[0] + rnd(-o.home[2], o.home[2]), o.home[1] + rnd(-o.home[2], o.home[2])]; } if (o.tgt) { tx = o.tgt[0]; tz = o.tgt[1]; } }
      if (tx !== null) { const ux = tx - p.x, uz = tz - p.z, d = Math.hypot(ux, uz); if (d > 0.3) { const base = o.kind === 'dog' ? 1.3 : o.kind === 'cat' ? 0.9 : o.kind === 'sheep' ? 0.6 : 0.7; sp = base * (run ? 3.2 : 1); const ok = walkStep(W, p, ux / d, uz / d, sp * dt); if (!ok) o.tgt = null; o.yaw += angTo(o.yaw, Math.atan2(-ux, -uz)) * Math.min(1, dt * 6); } else o.tgt = null; }
      A.g.position.set(p.x, p.y || 0, p.z); A.g.rotation.y = o.yaw; o.ph += dt * (sp * 6 + 0.001);
      if (A.legs) { const s = Math.sin(o.ph) * Math.min(0.7, sp * 0.4); A.legs[0].rotation.x = s; A.legs[3].rotation.x = s; A.legs[1].rotation.x = -s; A.legs[2].rotation.x = -s; A.tail.rotation.z = Math.sin(t * (o.kind === 'dog' ? 9 : 2) + o.ph) * 0.4; A.head.rotation.x = sp ? 0 : Math.sin(t * 0.7 + o.ph) * 0.15 + (o.kind === 'sheep' ? 0.5 : 0); }
      else { A.g.rotation.x = sp ? 0 : Math.max(0, Math.sin(t * 2.4 + o.ph)) * 0.6; } // الدجاج ينقر
    }
  }
}
const angTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
