// حياة النهر (القسم 3): أسراب سمك، سلاحف، أخشاب وحطام طافي، قصب ونباتات، وفقاعات من السبّاح
// كلها مرئيات (بلا تصادم) وتتحدّث بس لمّا الكاميرا قريبة من النهر
import * as THREE from 'three';
export class RiverLife {
  constructor(scene, river, Q) {
    this.ok = !!river; if (!this.ok) return;
    this.R = river; this.g = new THREE.Group(); scene.add(this.g); this.t = 0; this.dummy = new THREE.Object3D();
    const y = river.y, bed = -3.2, X0 = -88, X1 = 88, Z0 = 35, Z1 = 48.5;
    const rnd = (a, b) => a + Math.random() * (b - a);
    // ===== السمك: 4 أسراب، كل سرب يدور حول مركز يتحرّك ببطء =====
    const fg = new THREE.SphereGeometry(0.5, 10, 6); fg.scale(0.36, 0.42, 1); const tail = new THREE.ConeGeometry(0.22, 0.42, 4); tail.rotateX(-Math.PI / 2); tail.translate(0, 0, 0.62);
    const fishGeo = mergeGeos([fg, tail]);
    this.schools = []; const cols = [0x8a8f6a, 0xb7b3a0, 0x6f7a5c, 0xc9a65a];
    for (let s = 0; s < 4; s++) {
      const n = 9 + (s % 2) * 4, m = new THREE.MeshStandardMaterial({ color: cols[s], roughness: 0.35, metalness: 0.4 });
      const im = new THREE.InstancedMesh(fishGeo, m, n); im.frustumCulled = false; this.g.add(im);
      const F = []; for (let i = 0; i < n; i++) F.push({ o: rnd(0, 6.28), r: rnd(0.4, 1.6), h: rnd(-0.5, 0.5), sc: rnd(0.16, 0.3) * (s === 3 ? 2.2 : 1), sp: rnd(0.8, 1.2) });
      this.schools.push({ im, F, c: [rnd(X0 + 20, X1 - 20), rnd(bed + 0.8, y - 0.9), rnd(Z0 + 2, Z1 - 2)], a: rnd(0, 6.28), sp: s === 3 ? 0.5 : rnd(0.9, 1.6), R: s === 3 ? 4 : rnd(1.5, 3) });
    }
    // ===== سلاحف =====
    this.turtles = [];
    const shellM = new THREE.MeshStandardMaterial({ color: 0x4e5a34, roughness: 0.7 }), skinM = new THREE.MeshStandardMaterial({ color: 0x7c8758, roughness: 0.8 });
    for (let i = 0; i < 3; i++) {
      const T = new THREE.Group(), sh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), shellM); sh.scale.set(1, 0.55, 1.25); T.add(sh);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), skinM); hd.position.set(0, 0.05, -0.45); T.add(hd);
      const fl = []; for (const [x, z] of [[-0.3, -0.2], [0.3, -0.2], [-0.25, 0.3], [0.25, 0.3]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.1), skinM); f.position.set(x, 0.02, z); T.add(f); fl.push(f); }
      T.userData = { fl, p: [rnd(X0 + 10, X1 - 10), bed + 0.25, rnd(Z0 + 2, Z1 - 3)], a: rnd(0, 6.28), sp: 0.35 }; this.g.add(T); this.turtles.push(T);
    }
    // ===== أخشاب وحطام طافي يمشي ويّا التيّار =====
    this.float = [];
    const woodM = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.85 }), dark = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.9 });
    for (let i = 0; i < 9; i++) {
      const kind = i % 3, o = kind === 0 ? new THREE.Mesh(new THREE.BoxGeometry(rnd(1.2, 2.4), 0.12, rnd(0.2, 0.32)), woodM) : kind === 1 ? new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, rnd(1.5, 3), 8), dark) : new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.7), woodM);
      if (kind === 1) o.rotation.z = Math.PI / 2; o.castShadow = Q.shadow > 0;
      o.userData = { x: rnd(X0, X1), z: rnd(Z0 + 1, Z1 + 20), ry: rnd(0, 6.28), ph: rnd(0, 6.28), v: rnd(0.25, 0.45), k: kind }; this.g.add(o); this.float.push(o);
    }
    // ===== قصب ونباتات عند الضفاف (ثابتة، تتمايل بالشيدر بسيطة — نحركها نادراً) =====
    const reedGeo = new THREE.CylinderGeometry(0.015, 0.02, 1, 4); reedGeo.translate(0, 0.5, 0);
    const reedM = new THREE.MeshStandardMaterial({ color: 0x5f7a3a, roughness: 0.9 }), N = 260, reeds = new THREE.InstancedMesh(reedGeo, reedM, N);
    this.reedBase = [];
    for (let i = 0; i < N; i++) { const far = Math.random() < 0.6, x = rnd(X0, X1), z = far ? rnd(47.5, 49.5) : rnd(34.1, 35), h = far ? rnd(1.8, 3.4) : rnd(1.2, 2.6); this.reedBase.push([x, bed, z, h, rnd(0, 6.28)]); }
    this.reeds = reeds; this.g.add(reeds); this.reedT = 0;
    const weedM = new THREE.MeshStandardMaterial({ color: 0x2f5a3a, roughness: 0.9, side: THREE.DoubleSide }), wg = new THREE.PlaneGeometry(0.25, 0.9); wg.translate(0, 0.45, 0);
    this.weeds = new THREE.InstancedMesh(wg, weedM, 160); this.weedBase = []; for (let i = 0; i < 160; i++) this.weedBase.push([rnd(X0, X1), bed, rnd(Z0, Z1), rnd(0.6, 1.6), rnd(0, 6.28)]); this.g.add(this.weeds); this.updReeds(0);
    // ===== فقاعات =====
    this.bub = []; const bm = new THREE.MeshBasicMaterial({ color: 0xcfefff, transparent: true, opacity: 0.6 }), bg = new THREE.SphereGeometry(0.035, 6, 4);
    for (let i = 0; i < 16; i++) { const b = new THREE.Mesh(bg, bm); b.visible = false; b.userData = { life: 0 }; this.g.add(b); this.bub.push(b); }
  }
  updReeds(t) {
    const D = this.dummy;
    this.reedBase.forEach(([x, y, z, h, p], i) => { D.position.set(x, y, z); D.rotation.set(Math.sin(t * 1.3 + p) * 0.06, p, Math.cos(t * 1.1 + p) * 0.06); D.scale.set(1, h + 3.2 + this.R.y * 0, 1); D.scale.y = h + (this.R.y - y) * 0.6; D.updateMatrix(); this.reeds.setMatrixAt(i, D.matrix); });
    this.reeds.instanceMatrix.needsUpdate = true;
    this.weedBase.forEach(([x, y, z, h, p], i) => { D.position.set(x, y, z); D.rotation.set(Math.sin(t * 0.9 + p) * 0.35, p, 0); D.scale.set(1, h, 1); D.updateMatrix(); this.weeds.setMatrixAt(i, D.matrix); });
    this.weeds.instanceMatrix.needsUpdate = true;
  }
  update(dt, cam, me) {
    if (!this.ok) return; const R = this.R;
    const near = cam.position.z > 15 && cam.position.z < 70; this.g.visible = near; if (!near) return;
    this.t += dt; const t = this.t, D = this.dummy, y = R.y, bed = -3.2;
    for (const S of this.schools) {
      S.a += dt * S.sp * 0.08; const cx = S.c[0] + Math.sin(S.a) * 18, cz = Math.max(36, Math.min(47.5, S.c[2] + Math.cos(S.a * 1.7) * 4)), cy = Math.max(bed + 0.5, Math.min(y - 0.6, S.c[1] + Math.sin(S.a * 2.3) * 0.5));
      // يهربون من السبّاح
      let fx = 0, fz = 0; if (me && me.swim) { const dx = cx - me.pos[0], dz = cz - me.pos[2], d = Math.hypot(dx, dz); if (d < 4) { fx = dx / d * (4 - d); fz = dz / d * (4 - d); } }
      S.F.forEach((f, i) => { const a = t * f.sp * 1.4 + f.o, px = cx + fx + Math.cos(a) * S.R * f.r, pz = cz + fz + Math.sin(a) * S.R * f.r * 0.6, py = cy + f.h + Math.sin(t * 2 + f.o) * 0.08;
        D.position.set(px, py, pz); D.rotation.set(0, -a + Math.PI, Math.sin(t * 9 + f.o) * 0.15); D.scale.setScalar(f.sc); D.updateMatrix(); S.im.setMatrixAt(i, D.matrix); });
      S.im.instanceMatrix.needsUpdate = true;
    }
    for (const T of this.turtles) { const u = T.userData; u.a += (Math.sin(t * 0.3 + u.p[0]) * 0.3) * dt; u.p[0] += Math.sin(u.a) * u.sp * dt; u.p[2] = Math.max(35.5, Math.min(48, u.p[2] + Math.cos(u.a) * u.sp * dt)); if (Math.abs(u.p[0]) > 86) u.a += Math.PI;
      T.position.set(u.p[0], u.p[1] + Math.sin(t * 0.8 + u.a) * 0.1, u.p[2]); T.rotation.y = -u.a + Math.PI; u.fl.forEach((f, i) => f.rotation.y = Math.sin(t * 2.5 + i * 1.6) * 0.5); }
    for (const o of this.float) { const u = o.userData; u.x += u.v * dt; if (u.x > 95) u.x = -95; u.ry += dt * 0.05;
      o.position.set(u.x, y + 0.02 + Math.sin(t * 1.4 + u.ph) * 0.04, u.z); o.rotation.y = u.ry; if (u.k !== 1) o.rotation.x = Math.sin(t * 1.1 + u.ph) * 0.06; }
    if ((this.reedT += dt) > 0.12) { this.reedT = 0; this.updReeds(t); }
    // فقاعات من فم السبّاح تحت الماي
    if (me && me.under) { this.bT = (this.bT || 0) - dt; if (this.bT <= 0) { this.bT = 0.15 + Math.random() * 0.25; const b = this.bub.find(b => !b.visible); if (b) { b.visible = true; b.userData.life = 0; b.position.set(me.pos[0] + (Math.random() - 0.5) * 0.2, me.pos[1] + 1.55, me.pos[2] + (Math.random() - 0.5) * 0.2); } } }
    for (const b of this.bub) if (b.visible) { b.userData.life += dt; b.position.y += dt * 0.9; b.position.x += Math.sin(t * 7 + b.id) * 0.004; if (b.position.y > y - 0.02 || b.userData.life > 4) b.visible = false; }
  }
}
function mergeGeos(list) {
  const P = [], N = [], I = []; let o = 0;
  for (const g0 of list) { const g = g0.index ? g0 : g0; const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); } const idx = g.index.array; for (const v of idx) I.push(v + o); o += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
