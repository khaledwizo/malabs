// القسم 12: إضافات محرّك «محلة الجهاد» — رفاق القتال (الأربعة)، ديكورات المهامّ (عرس، معمل، سيطرة وهمية، صهريج)،
// النار والرماد، الطائرة بكشّافها، و«حرب الأحياء» (أحياء نحرّرها والمرتزقة يهاجمونها أحياناً حتى فجر المدينة)
import * as THREE from 'three';
import { Audio } from '../core/audio.js';
import { Economy, fmtIQD } from './economy.js';
import { DPER, ZONES, RAID_LINES, DC_FOLK_PER } from './darkdata.js';
import { freeSpot } from './ambient.js';

const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const M = {}; const mat = (k, o) => M[k] || (M[k] = new THREE.MeshStandardMaterial(o));
const box = (G, w, h, d, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = true; o.receiveShadow = true; G.add(o); return o; };
const cyl = (G, r, h, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), m); o.position.set(x, y, z); o.castShadow = true; G.add(o); return o; };
const bulbTex = (() => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); t = new THREE.CanvasTexture(c); return t; }; })();
const bulb = (G, x, y, z, col, s = 0.5) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bulbTex(), color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.set(x, y, z); sp.scale.setScalar(s); G.add(sp); return sp; };

export function installDarkX(D) {
  const P = D.prototype;

  // ============ ديكورات المهامّ ============
  P.mkProps = function (kind, st) {
    const g = this.g, G = new THREE.Group(); G.name = 'dprops:' + kind; g.scene.add(G);
    const wood = mat('dpw', { color: 0x6a4a2c, roughness: 0.85 }), metal = mat('dpm', { color: 0x3c4046, roughness: 0.6, metalness: 0.4 }), rust = mat('dpr', { color: 0x7a4a2a, roughness: 0.9 }), white = mat('dpwh', { color: 0xe8e4da, roughness: 0.8 }), cloth = mat('dpc', { color: 0xb02838, roughness: 0.9 }), green = mat('dpg', { color: 0x2a6a3a, roughness: 0.8 });
    const W = g.world, add = []; const col = (x0, z0, x1, z1, h) => { if (W && W.dyn) { const d = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, fx: 0, fz: 1, hl: (z1 - z0) / 2, hw: (x1 - x0) / 2, y0: 0, y1: h, br: 0, ref: 'dprop' }; W.dyn.push(d); add.push(d); } };
    if (kind === 'wedding') { // خيمة عرس: أعمدة، قماش أحمر، كراسي بيضاء، حبال مصابيح ملوّنة
      const x0 = -244, x1 = -220, z = 25.5;
      for (let x = x0; x <= x1; x += 6) { cyl(G, 0.07, 3.2, metal, x, 1.6, z - 2.6); cyl(G, 0.07, 3.2, metal, x, 1.6, z + 2.6); }
      const roof = box(G, x1 - x0 + 0.4, 0.06, 5.6, cloth, (x0 + x1) / 2, 3.2, z); roof.castShadow = false;
      const cols = [0xffd040, 0xff4060, 0x40c0ff, 0x60ff80, 0xff80ff];
      for (let x = x0; x < x1; x += 0.9) for (const s of [-2.6, 2.6]) this.wedBulbs = (this.wedBulbs || []).concat(bulb(G, x, 3.05 - Math.abs(Math.sin((x - x0) / 6 * Math.PI)) * 0.35, z + s, cols[Math.floor(x * 7) % cols.length], 0.42));
      for (let i = 0; i < 14; i++) { const x = x0 + 1.5 + (i % 7) * 3.2, zz = z + (i < 7 ? -1.4 : 1.4); box(G, 0.45, 0.06, 0.45, white, x, 0.46, zz); box(G, 0.45, 0.5, 0.06, white, x, 0.72, zz + (i < 7 ? -0.22 : 0.22)); for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) box(G, 0.04, 0.44, 0.04, white, x + a, 0.22, zz + b); }
      box(G, 2.4, 0.9, 1.0, cloth, x1 + 1.5, 0.45, z); // كوشة العروسين
    } else if (kind === 'lab') { // المعمل: سقيفة صفيح، براميل، طاولات وأكياس
      const { x, z } = { x: -280, z: -80 };
      for (const [a, b] of [[-5, -3.5], [5, -3.5], [-5, 3.5], [5, 3.5]]) cyl(G, 0.08, 3, metal, x + a, 1.5, z + b);
      box(G, 10.6, 0.08, 7.4, rust, x, 3.05, z); col(x - 5.3, z - 3.7, x + 5.3, z - 3.5, 3); col(x - 5.3, z + 3.5, x - 2, z + 3.7, 3);
      box(G, 10.6, 3, 0.1, rust, x, 1.5, z - 3.6); box(G, 3.2, 3, 0.1, rust, x - 3.7, 1.5, z + 3.6);
      for (let i = 0; i < 7; i++) { const a = x - 3.5 + (i % 4) * 0.7, b = z - 1 + Math.floor(i / 4) * 0.8; cyl(G, 0.3, 0.9, i % 3 ? metal : mat('dpb', { color: 0x2a4a8a, roughness: 0.6 }), a, 0.45, b); }
      for (const [a, b] of [[2.5, -1.2], [2.5, 0.8]]) { box(G, 2.2, 0.08, 0.9, wood, x + a, 0.9, z + b); for (const s of [-1, 1]) for (const t of [-1, 1]) box(G, 0.06, 0.88, 0.06, wood, x + a + s * 1, 0.44, z + b + t * 0.38); box(G, 0.3, 0.25, 0.3, white, x + a - 0.5, 1.07, z + b); box(G, 0.22, 0.32, 0.22, green, x + a + 0.5, 1.1, z + b); }
      for (let i = 0; i < 6; i++) box(G, 0.6, 0.35, 0.4, white, x + 0.5 + (i % 3) * 0.65, 0.18 + Math.floor(i / 3) * 0.36, z + 2.6);
    } else if (kind === 'fakecheck') { // سيطرة وهميّة: حواجز مخطّطة وبراميل وكرفان
      const x = 452, zc = st && st.go ? st.go.z - 7 : 14;
      const red = mat('dpred', { color: 0xc8241c, roughness: 0.7 });
      for (const [a, b] of [[-6, -2.5], [6, 2.5]]) { const s = box(G, 3.6, 0.5, 0.25, white, x + a, 0.9, zc + b); box(G, 0.6, 0.5, 0.27, red, x + a - 1, 0.9, zc + b); box(G, 0.6, 0.5, 0.27, red, x + a + 1, 0.9, zc + b); cyl(G, 0.08, 0.9, metal, x + a - 1.6, 0.45, zc + b); cyl(G, 0.08, 0.9, metal, x + a + 1.6, 0.45, zc + b); void s; }
      for (const a of [-9, -8.3, 9, 8.3]) cyl(G, 0.3, 0.9, a < 0 ? red : white, x + a, 0.45, zc + (a < 0 ? -2.5 : 2.5));
      box(G, 4.5, 2.4, 2.2, mat('dpcar', { color: 0xd8d2c4, roughness: 0.8 }), x + 8, 1.4, zc + 7); col(x + 5.75, zc + 5.9, x + 10.25, zc + 8.1, 2.6);
    } else if (kind === 'tanker') { // خلف المحطّة: خراطيم وبراميل ماء وأوراق
      const blue = mat('dpb2', { color: 0x2a5aa8, roughness: 0.6 });
      for (let i = 0; i < 5; i++) cyl(G, 0.3, 0.9, blue, 376 + (i % 3) * 0.7, 0.45, -9.5 + Math.floor(i / 3) * 0.7);
      const hose = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 16), mat('dph', { color: 0x151515, roughness: 0.7 })); hose.position.set(380, 0.1, -18); hose.rotation.x = Math.PI / 2; G.add(hose);
      box(G, 1, 0.8, 0.6, wood, 384, 0.4, -12); box(G, 0.4, 0.02, 0.3, white, 384, 0.82, -12);
    }
    G.updateMatrixWorld(true); (this.act.props = this.act.props || []).push({ G, dyn: add });
  };
  P.dropProps = function (A) { for (const p of (A && A.props) || []) { this.g.scene.remove(p.G); const W = this.g.world; if (W && W.dyn) W.dyn = W.dyn.filter(d => !p.dyn.includes(d)); } if (A) A.props = []; };

  // ضيوف العرس (يهربون للبيوت عند الكمين)
  P.mkGuests = function (n, at) {
    const A = this.g.ambient; if (!A || !A.on) return; const L = (this.act.guests = []), LK = ['citizen', 'elder2', 'woman', 'youth', 'woman', 'elder', 'citizen', 'youth'];
    for (let i = 0; i < n; i++) { const x = at[0] - 9 + (i % 4) * 5 + Math.random(), z = at[1] + (i < 4 ? -1.4 : 1.4); const w = A.spawn(LK[i % LK.length], x, z, { name: 'ضيف بالعرس', sp: 1.1, keep: true, pose: i % 3 ? 'sit' : 'stand', stool: false, seed: 4100 + i * 11 }); w.stroll = false; w.c.per = DC_FOLK_PER; w.face(at[0], at[1]); L.push(w); }
  };
  P.scatterGuests = function () {
    const L = (this.act && this.act.guests) || [], HD = this.g.houseDoors;
    for (const w of L) { if (w.dead) continue; w.sp = 3.4; const d = HD && HD.pick ? HD.pick(w.n.x, w.n.z) : null; if (d) HD.enter(w, d); else { w.goTo(w.n.x + (Math.random() - 0.5) * 30, w.n.z - 12, () => { w.hidden = true; w.c.root.visible = false; }); } }
  };

  // ============ النار والرماد ============
  P.burn = function (x, z, r = 1.8, life = 90) { (this.fires = this.fires || []).push({ x, y: 0, z, r, t: this.t, until: this.t + life }); Audio.play('fireStart', [x, 1, z]); this.ash(x, z, r * 2.2); };
  P.ash = function (x, z, r) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), mat('ash', { color: 0x1a1612, roughness: 1, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); this.g.scene.add(m); (this.ashes = this.ashes || []).push(m); };
  P.updFires = function (dt) {
    const F = this.fires; if (!F || !F.length || !this.g.fx) return; this.fires = F.filter(f => f.until > this.t); const me = this.g.mp;
    const near = this.fires.filter(f => !me || Math.hypot(f.x - me.pos[0], f.z - me.pos[2]) < 90); if (near.length) this.g.fx.syncFires(near.slice(0, 6), dt, this.t);
    if (me && me.alive) for (const f of this.fires) if (Math.hypot(f.x - me.pos[0], f.z - me.pos[2]) < f.r * 0.8 && Math.abs((f.y || 0) - me.pos[1]) < 3 && (this.burnT = (this.burnT || 0) - dt) <= 0) { this.burnT = 0.5; this.g.sim.damage(me, null, 4, 'molotov', false); }
  };

  // ============ الطائرة بكشّافها ============
  P.mkHeli = function (path) {
    const G = new THREE.Group(), dark = mat('heli', { color: 0x2a2e2a, roughness: 0.6, metalness: 0.3 });
    box(G, 1.6, 1.3, 4, dark, 0, 0, 0); box(G, 0.3, 0.3, 3.4, dark, 0, 0.25, 3.2); box(G, 0.08, 0.9, 0.6, dark, 0, 0.6, 4.8);
    const rotor = box(G, 9, 0.04, 0.3, mat('rotor', { color: 0x111111 }), 0, 0.85, 0); const r2 = box(G, 0.3, 0.04, 9, mat('rotor'), 0, 0.85, 0); rotor.add(r2); r2.position.set(0, 0, 0);
    bulb(G, 0.6, -0.4, -1.8, 0xff2a2a, 0.35);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 22, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6d0, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); cone.position.y = -11.4; G.add(cone);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(4.4, 28), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false })); disc.rotation.x = -Math.PI / 2; this.g.scene.add(disc);
    G.position.set(path[0][0], 23, path[0][1]); this.g.scene.add(G);
    this.heli = { G, rotor, disc, path, i: 1, seen: 0, sp: 4.2 }; Audio.play('heli', [G.position.x, 20, G.position.z]);
  };
  P.dropHeli = function () { const H = this.heli; if (!H) return; this.g.scene.remove(H.G); this.g.scene.remove(H.disc); this.heli = null; };
  P.updHeli = function (dt, me) {
    const H = this.heli; if (!H) return; const p = H.path[H.i % H.path.length], G = H.G, dx = p[0] - G.position.x, dz = p[1] - G.position.z, d = Math.hypot(dx, dz);
    if (d < 2) H.i++; else { G.position.x += dx / d * H.sp * dt; G.position.z += dz / d * H.sp * dt; G.rotation.y += angTo(G.rotation.y, Math.atan2(-dx, -dz)) * Math.min(1, dt * 1.5); }
    H.rotor.rotation.y += dt * 28; G.position.y = 23 + Math.sin(this.t * 0.8) * 0.4;
    // الكشّاف يتأرجح حول نقطة تحت الطائرة
    const sx = G.position.x + Math.sin(this.t * 0.7) * 6, sz = G.position.z + Math.cos(this.t * 0.53) * 5; H.disc.position.set(sx, 0.08, sz);
    if ((H.sfx = (H.sfx || 0) - dt) <= 0) { H.sfx = 2.2; Audio.play('heli', [G.position.x, 20, G.position.z]); }
    if (!me || !me.alive) return; const dm = Math.hypot(me.pos[0] - sx, me.pos[2] - sz);
    const lit = dm < 4.4 && !(this.g.world && !this.g.world.los(sx, 20, sz, me.pos[0], me.pos[1] + 1, me.pos[2]));
    H.seen = lit ? H.seen + dt : Math.max(0, H.seen - dt * 0.5); this.eyeHud && lit && this.eyeHud(Math.min(1, H.seen / 1.2));
    if (H.seen > 1.2 && !H.alerted) { H.alerted = true; this.g.ui.toast('🚁 كشفَك الكشّاف! الحرّاس قادمون'); { const bw = this.anyCrow(); if (bw) this.bark(bw, DPER.inv, 'Search the fields! He is out there!'); }
      const base = [me.pos[0], me.pos[2]]; (this.act.heliFoes = []).push(...[[8, 6], [-8, 7], [2, 10]].map(([a, b]) => this.addCrow(base[0] + a, base[1] + b, { who: a > 0 ? 'inv' : 'merc', mission: true })).filter(Boolean)); for (const C of this.act.heliFoes) this.hostile(C); setTimeout(() => { if (this.heli) this.heli.alerted = false; this.heli && (this.heli.seen = 0); }, 40000); }
  };
  P.anyCrow = function () { const C = this.crows.find(C => !C.w.dead); return C ? C.w : null; };

  // ============ رفاق القتال: الأربعة ============
  P.spawnAllies = function (list) {
    const g = this.g, A = g.ambient, me = g.mp; if (!A || !A.on || (this.allies && this.allies.length)) return; const mine = (g.sim && me && me.char) || 'khaled';
    this.allies = (list || ['ibrahim', 'mohammed', 'saif'].filter(id => id !== mine)).concat(mine !== 'khaled' ? [] : []).slice(0, 3).map((id, i) => {
      this.dropActor(id); const [x, z] = freeSpot(g.world, me.pos[0] + Math.cos(i * 2.1) * 2.5, me.pos[2] + Math.sin(i * 2.1) * 2.5);
      const per = DPER[id], w = A.spawn(per.look, x, z, { name: per.name, sp: 2.2, keep: true, pose: 'stand', seed: 7100 + i * 31 }); w.stroll = false; w.ally = true; w.c.per = per; w.c.name = per.name; w.c.arm(true);
      return { w, id, fT: 1 + i * 0.4, losT: 0, tgt: null, burst: 0 };
    });
    if (this.allies.length) g.ui.toast('🤝 ' + this.allies.map(a => a.w.c.name).join(' و') + ' معك');
  };
  P.dropAllies = function () { for (const a of this.allies || []) a.w.remove(); this.allies = []; const Am = this.g.ambient; if (Am) Am.walkers = Am.walkers.filter(w => !w.dead); };
  P.updAllies = function (dt, me) {
    const L = this.allies; if (!L || !L.length || !me) return; const g = this.g, W = g.world;
    L.forEach((a, i) => {
      const w = a.w; if (w.dead) return; const dme = Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]);
      if ((a.losT -= dt) <= 0) { a.losT = 0.45; a.tgt = null; let bd = 34; for (const C of this.crows) { if (!C.hostile || C.w.dead || !C.w.c.alive) continue; const d = Math.hypot(C.w.n.x - w.n.x, C.w.n.z - w.n.z); if (d < bd && W.los(w.n.x, 1.55, w.n.z, C.w.n.x, 1.3, C.w.n.z)) { bd = d; a.tgt = C; } } }
      const T = a.tgt && !a.tgt.w.dead ? a.tgt : null;
      if (T) {
        const want = Math.atan2(-(T.w.n.x - w.n.x), -(T.w.n.z - w.n.z)); w.n.yaw += angTo(w.n.yaw, want) * Math.min(1, dt * 6); w.c.root.rotation.y = w.n.yaw;
        if (!w.path && dme > 14) w.goTo(me.pos[0] + Math.cos(i * 2.1) * 3, me.pos[2] + Math.sin(i * 2.1) * 3); else if (w.path && dme < 9) w.stop();
        if ((a.fT -= dt) <= 0) { a.burst++; if (a.burst >= 3) { a.burst = 0; a.fT = 1.1 + Math.random() * 0.8; } else a.fT = 0.15;
          const fx = -Math.sin(w.n.yaw), fz = -Math.cos(w.n.yaw), from = [w.n.x + fx * 0.55, 1.42, w.n.z + fz * 0.55], d = Math.hypot(T.w.n.x - w.n.x, T.w.n.z - w.n.z), hit = Math.random() < (d < 14 ? 0.42 : 0.28), to = hit ? [T.w.n.x, 1.3, T.w.n.z] : [T.w.n.x + (Math.random() - 0.5) * 2, 1.2 + Math.random(), T.w.n.z + (Math.random() - 0.5) * 2];
          Audio.play('rifle', from); if (g.fx) { g.fx.tracer(from, to, 450); g.fx.muzzle(from, [fx, 0, fz], 1); }
          if (hit && g.combat && g.combat.hurtVillain) g.combat.hurtVillain({ n: T.w.n, w: T.w }, 12 + Math.random() * 8, to, [fx, 0, fz], 'chest', false); }
      } else if (dme > 4 + i && (!w.path || (a.reT = (a.reT || 0) - dt) <= 0)) { a.reT = 0.9; w.sp = dme > 10 ? 3.4 : 1.8; w.goTo(me.pos[0] + Math.cos(i * 2.1 + 1) * 2.4, me.pos[2] + Math.sin(i * 2.1 + 1) * 2.4); }
      if (dme > 45 && !g.drive) { if ((a.tpT = (a.tpT || 0) + dt) > 5) { a.tpT = 0; const [x, z] = freeSpot(W, me.pos[0] + Math.sin(g.yaw) * 3, me.pos[2] + Math.cos(g.yaw) * 3); w.n.x = x; w.n.z = z; w.path = null; } } else a.tpT = 0;
    });
  };

  // ============ حرب الأحياء ============
  P.zoneOf = function (x, z) { return ZONES.find(Z => x > Z.x0 && x < Z.x1 && z > Z.z0 && z < Z.z1) || null; };
  P.ours = function (id) { return !!(this.S.zones && this.S.zones[id] === 'us') || !!this.S.dawn; };
  P.free = function (id) { this.S.zones = this.S.zones || {}; this.S.zones[id] = 'us'; this.save(); const Z = ZONES.find(z => z.id === id); if (Z) this.g.ui.toast('🟢 تحرّر «' + Z.name + '» — صار من أحيائنا'); for (const C of this.crows) if (!C.mission && !C.hostile && this.zoneOf(C.w.n.x, C.w.n.z) === Z) C.w.remove(); this.crows = this.crows.filter(C => !C.w.dead || C.w.killed); };
  P.zoneMarks = function () { return ZONES.map(Z => ({ ...Z, own: this.ours(Z.id) ? 'us' : 'them', raid: this.raid && this.raid.Z === Z })); };
  // بعد «حرب الأزقّة» وقبل «فجر المدينة»: كل 5–8 دقائق (وأنت قريب) يهجم المرتزقة على حيّ من أحيائنا — دافِع خلال 3 دقائق وإلا يرجع لهم
  P.updRaid = function (dt, me) {
    const S = this.S; if (S.dawn || !S.done.dc12 || !me) return; const R = this.raid, g = this.g;
    if (!R) { if (this.act || !this.inDC(me.pos[0], me.pos[2], 30)) return; if ((this.raidT = (this.raidT ?? 300 + Math.random() * 180) - dt) > 0) return; this.raidT = 300 + Math.random() * 180;
      const pool = ZONES.filter(Z => Z.id !== 'hq' || S.done.dc13); if (!pool.length) return; const lost = pool.filter(Z => !(S.zones && S.zones[Z.id] === 'us')); const Z = lost.length ? lost[0] : pool[Math.floor(Math.random() * pool.length)], retake = !!lost.length;
      const foes = [[0, 0], [5, 3], [-4, 4], [2, -5]].map(([a, b], i) => this.addCrow(Z.c[0] + a, Z.c[1] + b, { who: i === 3 ? 'inv' : i % 2 ? 'merc2' : 'merc', pistol: i === 2, mission: true })).filter(Boolean);
      this.raid = { Z, foes, left: retake ? 1e9 : 180, armed: false, retake }; g.ui.toast2 && g.ui.toast2(retake ? '⚔ فرصة لاسترجاع «' + Z.name + '» — المرتزقة فيه قليلون الآن' : '⚔ المرتزقة يهاجمون «' + Z.name + '»! دافِع عنه خلال 3 دقائق'); Audio.play('alarm', [Z.c[0], 1, Z.c[1]]); { const bw = this.folk.find(w => !w.dead) || this.anyCrow(); if (bw) this.bark(bw, DC_FOLK_PER, RAID_LINES.start[Math.floor(Math.random() * 2)]); } return; }
    R.left -= dt; const alive = R.foes.filter(C => !C.w.dead && C.w.c.alive); const C0 = alive[0];
    if (!this.act && C0) g.wps.setQuest(C0.w.n.x, C0.w.n.z, `دافِع عن ${R.Z.name} (${alive.length}) · ${Math.ceil(R.left)}ث`);
    if (!R.armed && C0 && Math.hypot(C0.w.n.x - me.pos[0], C0.w.n.z - me.pos[2]) < 40) { R.armed = true; for (const C of alive) this.hostile(C); }
    if (!alive.length) { this.raid = null; if (!this.act) g.wps.clearQuest(); S.zones = S.zones || {}; S.zones[R.Z.id] = 'us'; this.save(); const got = Economy.earn(250000); g.ui.toast2 && g.ui.toast2(`🟢 ${R.retake ? 'استرجعتَ' : 'صمدَ'} «${R.Z.name}» — ${fmtIQD(got)} من أهل الحيّ`); { const bw = this.folk.find(w => !w.dead); if (bw) this.bark(bw, DC_FOLK_PER, RAID_LINES.won[Math.floor(Math.random() * 2)]); } Audio.play('questDone'); return; }
    if (R.left <= 0) { this.raid = null; if (!this.act) g.wps.clearQuest(); S.zones[R.Z.id] = 'them'; this.save(); for (const C of alive) { C.mission = false; } g.ui.toast2 && g.ui.toast2(`🔴 سقطَ «${R.Z.name}» بيد المرتزقة — ستأتيك فرصة لاسترجاعه`); }
  };
}
