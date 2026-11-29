// المدينة الحيّة والشرطة (القسم 6، طور القصة):
// - مرور: سيارات بسائقيها تمشي بمساراتها (شارع أبي نؤاس والدوّار والطريق السريع)، تلتزم بالإشارات، توقف لللاعب والمارّة، وتزمّر إذا سكّرت طريقها
// - إشارات مرور بممرّات مشاة يعبرون بالأحمر
// - نجوم مطلوب للشرطة: دهس المارّة، صدم سيارة الشرطة، قطع الإشارة قدّام الشرطة، تفجير سيارة — وسيارات شرطة تطاردك، وشرطة على الأقدام تعتقلك
// - السمعة: ترتفع بمساعدة الناس والصدقة والمهام، وتنزل بالجرائم والاعتقال
// - متسوّلون وأحداث شارع عشوائية: حرامي حقيبة، طفل تائه، سيارة عاطلة، شجار
// سيارات المرور فيها سوّاقها ولا تُركب (لا توزيع سيارات بالخريطة لحد ما تتوسّع)
import * as THREE from 'three';
import { HW, roadPt } from '../world/maps/highway.js';
import { CharModel } from './chars.js';
import { Walker, walkStep, freeSpot } from './ambient.js';
import { Economy, fmtIQD } from './economy.js';
import { Audio } from '../core/audio.js';
import { Voices, voiceId } from '../core/voices.js';
import { lite } from '../core/voicekey.js';
import { Settings, qualityId } from '../core/settings.js';
import { findPath } from './route.js';
import { Progress } from './progress.js';
import { CITY_PER, CITY_LINES, LINE_WHO, repRank, BEGGARS } from './citydata.js';

const KEY = 'rafidain.city.v1';
const $ = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];
const angTo = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// بذرة تعطي امرأة بعباءة لنموذج المدني (أوّل رقم عشوائي < 0.45)
function womanSeed(s) { for (; ; s++) { const a = (s * 1103515245 + 12345) & 0x7fffffff; if (a / 0x7fffffff < 0.45) return s; } }

// ===== مسارات المرور =====
function mkPath(build) { const P = []; const add = (x, z) => { const L = P[P.length - 1]; if (!L || Math.hypot(L[0] - x, L[1] - z) > 0.5) P.push([x, z]); };
  const seg = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2)); for (let i = 0; i <= n; i++) add(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); };
  const arc = (cx, cz, r, a0, a1) => { const n = Math.max(2, Math.round(Math.abs(a1 - a0) * r / 2)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; add(cx + Math.cos(a) * r, cz + Math.sin(a) * r); } };
  // عند السيطرة: تعرّج بين الحواجز (شرقاً جنوب الوسطية، غرباً شمالها)
  const ck = (x, o) => { const sm = (a, b) => Math.max(0, Math.min(1, (x - a) / (b - a))), e = t => t * t * (3 - 2 * t);
    if (o > 0) return o + (2.4 - o) * e(sm(279, 284)) * (1 - e(sm(294.5, 297.5))) + (6.2 - o) * e(sm(294.5, 297.5)) * (1 - e(sm(306, 311)));
    return o + (-2.6 - o) * e(sm(312, 308)) * (1 - e(sm(299.5, 296.5))) + (-6.4 - o) * e(sm(299.5, 296.5)) * (1 - e(sm(286, 281))); };
  const hw = (xa, xb, o) => { const s = xb > xa ? 2 : -2; for (let x = xa; s > 0 ? x <= xb : x >= xb; x += s) { const [px, pz] = roadPt(x, x > 270 && x < 325 ? ck(x, o) : o); add(px, pz); } };
  build(seg, arc, hw); return P; }
const RB = [160, 21, 7.2]; // الدوّار
const LOOPS = [
  // الطريق السريع: من الدوّار شرقاً حتى نهاية الطريق، التفافة، والرجوع، ولفّة حول الدوّار
  mkPath((seg, arc, hw) => { seg(172, 25.5, 250, 25.5); hw(252, 762, 4.5); const [cx, cz] = roadPt(770, 0); arc(cx, cz, 6.5, Math.PI / 2, -Math.PI / 2); hw(766, 252, -4.5); seg(250, 16.5, 168, 16.5); arc(RB[0], RB[1], RB[2], -0.95, -Math.PI * 2 + 0.95); }),
  // المدينة: شارع أبي نؤاس ذهاباً وإياباً مع الدوّار
  mkPath((seg, arc, hw) => { seg(108, 25.5, 152, 25.5); arc(RB[0], RB[1], RB[2], Math.PI - 0.95, 0.95); seg(170, 25.5, 240, 25.5); arc(246, 21, 6.5, Math.PI / 2, -Math.PI / 2); seg(240, 16.5, 170, 16.5); arc(RB[0], RB[1], RB[2], -0.95, -Math.PI + 0.95); seg(150, 16.5, 108, 16.5); arc(102, 21, 6.5, -Math.PI / 2, -Math.PI * 1.5); }),
];
// إشارات المرور: x الممرّ، ونقطتا الوقوف (شرقاً جنوب الوسطية، غرباً شمالها)
const LIGHTS = [{ x: 140, ph: 0 }, { x: 212, ph: 9 }];
const CYC = { g: 15, y: 3, r: 14 }, CT = CYC.g + CYC.y + CYC.r;
for (const P of LOOPS) {
  P.stop = new Int16Array(P.length).fill(-1); P.lim = new Float32Array(P.length);
  for (let i = 0; i < P.length; i++) {
    const [x, z] = P[i], a = P[(i - 2 + P.length) % P.length], b = P[(i + 2) % P.length];
    const t1 = Math.atan2(x - a[0], z - a[1]), t2 = Math.atan2(b[0] - x, b[1] - z), bend = Math.abs(angTo(t1, t2));
    P.lim[i] = bend > 0.12 ? clamp(2.2 / bend, 2.8, 11) : x > 252 ? 21 : 11.5; if (x > 276 && x < 322) P.lim[i] = Math.min(P.lim[i], 4.5);
    LIGHTS.forEach((L, k) => { const east = z > 21; if (Math.abs(z - (east ? 25.5 : 16.5)) < 2.2 && Math.abs(x - (east ? L.x - 4.2 : L.x + 4.2)) < 1.1) P.stop[i] = k; });
  }
  // انعم السرعة قبل المنعطفات
  for (let k = 0; k < 4; k++) for (let i = P.length - 1; i >= 0; i--) { const n = P.lim[(i + 1) % P.length]; if (P.lim[i] > n + 2.5) P.lim[i] = n + 2.5; }
}
const TYPES = ['sedan', 'sedan', 'taxi', 'taxi', 'classic', 'suv', 'pickup', 'minibus', 'van', 'truck', 'sedan', 'taxi'];

export class CityLife {
  constructor(g) { this.g = g; this.S = this.load(); this.on = false; this.cars = []; this.units = []; this.peds = []; this.beg = []; this.ev = null; this.t = 0; this.cd = {}; this.stars = 0; }
  load() { try { return Object.assign({ rep: 0, side: -1, given: 0, busted: 0, helped: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { rep: 0, side: -1, given: 0, busted: 0, helped: 0 }; } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } }
  get VH() { return this.g.vehicles; }
  toast(t) { this.g.ui.toast(t); }
  say(group, pos, who) {
    const t = pick(CITY_LINES[group]), P = CITY_PER[who || LINE_WHO[group]], id = voiceId(P, t, false), me = this.g.mp;
    const d = pos && me ? Math.hypot(pos[0] - me.pos[0], pos[2] - me.pos[2]) : 2; if (d > 40) return;
    if (Voices.has(id)) Voices.amb(id, Math.max(0.15, Math.min(1, 1.25 - d / 30)) * Settings.volume * (Settings.talk ?? 0.9), () => { });
    this.g.ui.toast(`${P.name}: ${lite(t)}`);
  }
  rep(n, why) { const a = this.S.rep; this.S.rep = clamp(a + n, -100, 100); this.save(); if (why) this.toast(`${n > 0 ? '⬆' : '⬇'} السمعة ${n > 0 ? '+' : ''}${n} — ${why}`); const r0 = repRank(a)[1], r1 = repRank(this.S.rep)[1]; if (r0 !== r1) setTimeout(() => this.toast('صرتَ: ' + r1), 1500); }
  // ===== البداية =====
  start() {
    this.stop(); this.on = true; this.t = 0; const g = this.g;
    if (this.S.side < 0) this.S.side = Progress.count('side');
    // المرور
    const n = { low: 6, medium: 10, high: 14 }[qualityId()] || 10; let k = 0;
    for (let tries = 0; this.cars.length < n && tries < 200; tries++) {
      const li = k++ % 2 === 0 ? 0 : 1, P = LOOPS[li], i = Math.floor(Math.random() * P.length), [x, z] = P[i];
      if (this.cars.some(c => Math.hypot(c.V.x - x, c.V.z - z) < 16)) continue; const me = g.mp; if (me && Math.hypot(me.pos[0] - x, me.pos[2] - z) < 30) continue;
      this.addCar(pick(TYPES), li, i);
    }
    // إشارات المرور (رسم + أضوية تتحكّم)
    this.buildLights();
    // المتسوّلون
    for (const [x0, z0, yaw] of BEGGARS) { const [x, z] = freeSpot(g.world, x0, z0); const w = new Walker(g, 'elder2', x, z, { yaw, pose: 'sit', stool: false, name: 'شيخ فقير', seed: 4100 + this.beg.length * 7 }); w.home = [x, z]; this.beg.push(w); }
    this.evT = 70 + Math.random() * 60; this.hud();
  }
  stop() {
    const g = this.g; this.on = false;
    for (const c of this.cars) this.VH.remove(c.V); this.cars = [];
    this.clearUnits(); for (const p of this.peds) p.w.remove(); this.peds = []; for (const b of this.beg) b.remove(); this.beg = [];
    if (this.ev) this.endEvent(true); if (this.lightG) { g.scene.remove(this.lightG); this.lightG = null; }
    this.stars = 0; this.hud();
  }
  addCar(type, li, i, o = {}) {
    const P = LOOPS[li], [x, z] = P[i], [nx, nz] = P[(i + 1) % P.length], yaw = Math.atan2(-(nx - x), -(nz - z));
    const V = this.VH.spawn(type, x, z, yaw, { fuel: 1, ...o }); V.npc = true; V.locked = true;
    const c = { V, li, i, block: 0, stuck: 0, rev: 0, honkT: 0, broken: false }; this.cars.push(c); return c;
  }
  // ===== الإشارات =====
  lightState(k, t = this.t) { const p = ((t + LIGHTS[k].ph) % CT + CT) % CT; return p < CYC.g ? 'g' : p < CYC.g + CYC.y ? 'y' : 'r'; }
  buildLights() {
    const G = this.lightG = new THREE.Group(); this.g.scene.add(G); this.heads = [];
    const iron = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.6, metalness: 0.6 }), boxM = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.5 });
    const lamp = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.05, roughness: 0.3 });
    LIGHTS.forEach((L, k) => {
      for (const [x, z, ry] of [[L.x - 2.85, 29.75, -Math.PI / 2], [L.x + 2.85, 12.25, Math.PI / 2]]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.4, 8), iron); pole.position.set(x, 2.2, z); G.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.2), iron); arm.position.set(x, 4.3, z + (z > 21 ? -1.6 : 1.6)); G.add(arm);
        const head = new THREE.Group(); head.position.set(x, 3.6, z + (z > 21 ? -3.1 : 3.1)); head.rotation.y = ry; G.add(head);
        head.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.0, 0.3), boxM), {}));
        const L3 = ['r', 'y', 'g'].map((s, j) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), lamp(s === 'r' ? 0xff2a1a : s === 'y' ? 0xffb21a : 0x2aff5a)); m.position.set(0, 0.3 - j * 0.3, 0.155); head.add(m); return m; });
        // إشارة المشاة على العمود
        const pm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.4, 0.18), boxM); pm.position.set(x, 2.3, z); G.add(pm);
        const pr = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), lamp(0xff2a1a)), pg = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), lamp(0x2aff5a));
        for (const [m, dy] of [[pr, 0.09], [pg, -0.09]]) { m.position.set(x + (x < L.x ? 0.12 : -0.12), 2.3 + dy, z); m.rotation.y = x < L.x ? Math.PI / 2 : -Math.PI / 2; G.add(m); }
        this.heads.push({ k, L3, pr, pg });
      }
    });
  }
  updLights() {
    for (const h of this.heads) { const s = this.lightState(h.k), on = { r: 0, y: 1, g: 2 }[s]; h.L3.forEach((m, j) => { m.material.emissiveIntensity = j === on ? 3.2 : 0.04; }); h.pr.material.emissiveIntensity = s === 'r' ? 0.05 : 2.5; h.pg.material.emissiveIntensity = s === 'r' ? 2.5 : 0.05; }
  }
  // ===== المارّة يعبرون بالأحمر =====
  crossPeds() {
    const me = this.g.mp; LIGHTS.forEach((L, k) => {
      const s = this.lightState(k), key = 'x' + k; if (s !== 'r') { this.cd[key] = 0; return; } if (this.cd[key]) return; this.cd[key] = 1;
      if (Math.hypot(me.pos[0] - L.x, me.pos[2] - 21) > 70) return;
      for (let i = 0; i < 1 + Math.floor(Math.random() * 3); i++) { const north = Math.random() < 0.5, x = L.x - 1 + Math.random() * 2, z0 = north ? 10.2 : 30.2, z1 = north ? 30.4 : 10;
        const w = new Walker(this.g, pick(['citizen', 'youth', 'elder2', 'pilgrim', 'tourist']), x, z0 - (north ? 0.6 * i : -0.6 * i), { sp: 1.6 + Math.random() * 0.4, seed: 5000 + Math.floor(Math.random() * 900) }); w.ghost = true; w.path = [[w.n.x, w.n.z], [x, z1]]; w.pi = 1; w.onArrive = () => { w.done = true; };
        this.peds.push({ w, t: 0 }); }
    });
  }
  // ===== كل إطار =====
  update(dt) {
    if (!this.on) return; const g = this.g, me = g.mp; if (!me) return; this.t += dt; const cam = g.camera.position;
    this.updLights(); this.crossPeds();
    for (const p of this.peds.slice()) { p.t += dt; p.w.update(dt, cam); if (p.w.done || p.t > 40) { p.w.remove(); this.peds.splice(this.peds.indexOf(p), 1); } }
    for (const b of this.beg) b.update(dt, cam);
    // ركب السيارات القريبة (الليل: أقل)
    const night = g.weather && g.weather.cur ? g.weather.cur.night || 0 : 0;
    this.cars.forEach((c, j) => this.drive(c, dt, me, night > 0.5 && j % 3 === 2));
    for (const c of this.cars.slice()) if (c.V.dead && (c.deadT = (c.deadT || 0) + dt) > 25) { this.VH.remove(c.V); this.cars.splice(this.cars.indexOf(c), 1); }
    this.hits(dt, me); this.police(dt, me); this.events(dt, me); this.sideRep();
  }
  sideRep() { if ((this.cd.sr = (this.cd.sr || 0) - 1) > 0) return; this.cd.sr = 120; const n = Progress.count('side'); if (n > this.S.side) { const d = n - this.S.side; this.S.side = n; this.rep(4 * d, 'أنجزتَ مهمّة لأهل المدينة'); } }
  // سائق المرور
  drive(c, dt, me, parked) {
    const V = c.V, P = LOOPS[c.li], N = P.length, VH = this.VH; if (V.dead) return;
    if (parked && Math.hypot(V.x - me.pos[0], V.z - me.pos[2]) > 90) { V.m.root.visible = false; return; }
    const far = Math.hypot(V.x - me.pos[0], V.z - me.pos[2]) > 170;
    if (far) { // بعيد: نمشّيه على المسار بلا فيزياء
      c.adv = (c.adv || 0) + P.lim[c.i] * 0.8 * dt; while (c.adv > 2) { c.adv -= 2; c.i = (c.i + 1) % N; }
      const [x, z] = P[c.i], [nx, nz] = P[(c.i + 1) % N]; V.x = x; V.z = z; V.y = 0; V.yaw = Math.atan2(-(nx - x), -(nz - z)); V.speed = P.lim[c.i] * 0.8; V.pitch = V.roll = 0; VH.place(V); return;
    }
    // التقدّم على المسار
    for (let k = 0; k < 6 && Math.hypot(P[c.i][0] - V.x, P[c.i][1] - V.z) < 4.5; k++) c.i = (c.i + 1) % N;
    if (Math.hypot(P[c.i][0] - V.x, P[c.i][1] - V.z) > 10) { let best = c.i, bd = 1e9; for (let k = -15; k < 25; k++) { const j = (c.i + k + N) % N, d = Math.hypot(P[j][0] - V.x, P[j][1] - V.z); if (d < bd) { bd = d; best = j; } } c.i = (best + 1) % N; }
    const look = Math.min(6, 2 + Math.floor(Math.abs(V.speed) / 4)), T = P[(c.i + look - 2 + N) % N], fx = -Math.sin(V.yaw), fz = -Math.cos(V.yaw);
    const want = Math.atan2(-(T[0] - V.x), -(T[1] - V.z)), err = angTo(V.yaw, want);
    let vt = c.broken ? 0 : P.lim[c.i] * (c.wanted ? 1.45 : 1); // المشتبه الهارب أسرع
    // الإشارات أمامه
    for (let k = 0; k < 14; k++) { const j = (c.i + k) % N, s = P.stop[j]; if (s < 0) continue; const st = this.lightState(s); if (st === 'g') break; const d = k * 2; if (st === 'y' && d < 6 && V.speed > 6) break; vt = Math.min(vt, Math.max(0, (d - 1.5) * 0.7)); break; }
    // عوائق: اللاعب، سياراته، السيارات الثانية، المارّة
    const obs = [], drv = VH.drive; if (drv) obs.push([drv.x, drv.z, drv.D.W / 2 + 0.2, drv.D.L / 2, 'me']); else if (me.alive) obs.push([me.pos[0], me.pos[2], 0.4, 0.4, 'me']);
    for (const O of VH.list) if (O !== V && O !== drv && Math.abs(O.x - V.x) < 30 && Math.abs(O.z - V.z) < 30) obs.push([O.x, O.z, O.D.W / 2, O.D.L / 2]);
    const A = g => g && g.walkers; if (A(this.g.ambient)) for (const w of this.g.ambient.walkers) if (!w.hidden && !w.dead && Math.abs(w.n.x - V.x) < 25 && Math.abs(w.n.z - V.z) < 25) obs.push([w.n.x, w.n.z, 0.35, 0.35]);
    for (const p of this.peds) obs.push([p.w.n.x, p.w.n.z, 0.35, 0.35]);
    let blockedBy = null;
    for (const [ox, oz, ow, ol, tag] of obs) { const dx = ox - V.x, dz = oz - V.z, a = dx * fx + dz * fz, b = -dx * fz + dz * fx, gap = a - V.D.L / 2 - ol; if (a <= 0 || Math.abs(b) > V.D.W / 2 + ow + 0.5) continue; const need = 3 + Math.max(0, V.speed) * 1.1; if (gap < need) { vt = Math.min(vt, Math.max(0, (gap - 2.2) * 0.9)); if (gap < 4.5 && tag === 'me') blockedBy = 'me'; } }
    // تزمير وغضب إذا اللاعب سادّ الطريق
    if (blockedBy && V.speed < 0.5) { c.block += dt; if (c.block > 2.5 && (c.honkT -= dt) <= 0) { c.honkT = 4 + Math.random() * 3; Audio.play('horn', [V.x, V.y + 1, V.z], { f: V.D.truck ? 210 : 400, dur: 0.6 }); if (Math.random() < 0.4) this.say('angry', [V.x, 0, V.z]); } } else c.block = 0;
    // علگان: يرجع شوية
    if (c.rev > 0) { c.rev -= dt; VH.physics(V, dt, { thr: -0.7, steer: -Math.sign(err) || 1, brake: false }); return; }
    if (vt > 2 && Math.abs(V.speed) < 0.3) { c.stuck += dt; if (c.stuck > 3) { c.stuck = 0; c.rev = 1.4; c.revN = (c.revN || 0) + 1; } } else { c.stuck = Math.max(0, c.stuck - dt); if (V.speed > 3) c.revN = 0; }
    if (c.revN >= 2 && Math.hypot(V.x - me.pos[0], V.z - me.pos[2]) > 25) { c.revN = 0; c.rev = 0; this.snap(V, P, c.i); return; }
    const thr = clamp((vt - V.speed) * 0.45, -1, 1), hold = vt < 0.3 && V.speed < 1.2;
    VH.physics(V, dt, { thr: hold ? 0 : thr, steer: clamp(-err * 2.4, -1, 1), brake: hold });
  }
  // ===== اللاعب يدهس أو يصدم =====
  hits(dt, me) {
    const V = this.VH.drive; if (!V || Math.abs(V.speed) < 4 || V.D.kind === 'boat') return; const fx = -Math.sin(V.yaw), fz = -Math.cos(V.yaw), sp = Math.abs(V.speed);
    const test = (n, w, onHit) => { const dx = n.x - V.x, dz = n.z - V.z, a = dx * fx + dz * fz, b = -dx * fz + dz * fx; if (Math.abs(a) < V.D.L / 2 + 0.3 && Math.abs(b) < V.D.W / 2 + 0.3) onHit(); };
    const all = [...(this.g.ambient ? this.g.ambient.walkers : []), ...this.peds.map(p => p.w), ...(this.ev && this.ev.walkers || [])];
    for (const w of all) { if (w.hidden || w.dead || w.knock || !w.c.alive) continue; test(w.n, w, () => {
      w.knock = this.t; w.path = null; w.c.die([fx, 0, fz]); const kill = sp > 13; w.killed = kill; Audio.play('bodyFall', [w.n.x, 0.3, w.n.z]); Audio.play('flesh', [w.n.x, 1, w.n.z]);
      if (this.g.fx && kill) this.g.fx.blood([w.n.x, 0.9, w.n.z], [fx, 0, fz], 18, false, this.g.world);
      V.speed *= 0.8; this.crime(kill ? 2 : 1, kill ? 'قتلتَ أحد المارّة بالسيارة!' : 'دهستَ أحد المارّة!', kill ? -8 : -3, true);
      if (!kill) setTimeout(() => { if (!w.dead) { w.c.revive(); w.knock = 0; this.say('pedHit', [w.n.x, 0, w.n.z]); } }, 3500);
    }); }
    for (const w of all) if (w.knock && w.killed && this.t - w.knock > 30 && !w.dead) { w.hidden = true; w.c.root.visible = false; }
  }
  // تُستدعى من vehicles عند صدم مركبة ثانية
  onCarHit(O, imp) {
    if (!this.on || !O || !O.npc) return; O.hitByMe = this.t;
    if (O.police) { if (imp > 4) this.crime(1, 'صدمتَ سيارة الشرطة!', -4, true); return; }
    const c = this.cars.find(c => c.V === O); if (!c) return;
    if (imp > 6 && (this.cd.hit || 0) < this.t) { this.cd.hit = this.t + 6; this.say('angry', [O.x, 0, O.z]); this.rep(-1); if (this.copNear(70)) this.crime(1, 'صدمتَ سيارة أمام الشرطة', -2); }
  }
  onExplode(V) { if (!this.on) return; if (V === this.VH.drive || (V.hitByMe && this.t - V.hitByMe < 8)) this.crime(V.police ? 3 : 2, 'فجّرتَ سيارة!', -6, true); }
  copNear(r) { const me = this.g.mp; if (!me) return false; if (Math.hypot(me.pos[0] - HW.police[0], me.pos[2] - HW.police[1]) < r) return true; if (me.pos[0] > HW.check.x0 - 30 && me.pos[0] < HW.check.x1 + 30 && Math.abs(me.pos[2] - 21) < 25) return true; return this.units.some(u => Math.hypot(u.V.x - me.pos[0], u.V.z - me.pos[2]) < r); }
  // جريمة: نجوم + سمعة (السمعة العالية تشفع بالمخالفة الصغيرة الأولى)
  crime(n, why, dRep, witnessed) {
    if (!this.on) return; if (dRep) this.rep(dRep); if (!n) { this.toast('⚠ ' + why); return; }
    if (this.stars === 0 && n === 1 && this.S.rep >= 40 && (this.cd.pardon || 0) < this.t) { this.cd.pardon = this.t + 90; this.toast('⚠ ' + why + ' — سمعتك الطيّبة شفعت لك هذه المرّة'); return; }
    const was = this.stars; this.stars = Math.min(5, this.stars + n); this.lostT = 0; this.wantT = this.t; this.lastSeen = [...this.g.mp.pos];
    if (this.stars > was) { this.toast('🚨 ' + why + ' — ' + '★'.repeat(this.stars)); Audio.play('alarm', null); }
    this.hud();
  }
  // ===== الشرطة =====
  clearUnits() { for (const u of this.units) { this.VH.remove(u.V); for (const o of u.off) this.g.scene.remove(o.m.root); } this.units = []; }
  spawnUnit(me) {
    // نختار نقطة على مسارات المرور بعيدة 90-160م عن اللاعب، وإلا قرب المركز
    let best = null; for (const P of LOOPS) for (let i = 0; i < P.length; i += 3) { const d = Math.hypot(P[i][0] - me.pos[0], P[i][1] - me.pos[2]); if (d > 80 && d < 170 && (!best || Math.abs(d - 110) < Math.abs(best.d - 110))) best = { P, i, d }; }
    let x, z, yaw; if (best) { [x, z] = best.P[best.i]; const n = best.P[(best.i + 1) % best.P.length]; yaw = Math.atan2(-(n[0] - x), -(n[1] - z)); } else { x = HW.police[0]; z = 9; yaw = -Math.PI / 2; }
    const V = this.VH.spawn('police', x, z, yaw, { fuel: 1 }); V.npc = true; V.police = true; V.locked = true; V.siren = true;
    this.units.push({ V, off: [], st: 'chase', stuck: 0, rev: 0, nearT: 0, sirenT: 0 });
  }
  police(dt, me) {
    const VH = this.VH, drv = VH.drive;
    if (this.stars > 0) {
      const want = Math.min(4, this.stars); if (this.units.length < want && (this.cd.spawn || 0) < this.t) { this.cd.spawn = this.t + 6; this.spawnUnit(me); }
      // هل تراك الشرطة؟
      const P = drv ? [drv.x, drv.y + 1, drv.z] : [me.pos[0], me.pos[1] + 1.5, me.pos[2]]; let seen = false;
      for (const u of this.units) { const s = [u.V.x, u.V.y + 1.6, u.V.z]; if (Math.hypot(s[0] - P[0], s[2] - P[2]) < 80 && this.g.world.los(s[0], s[1], s[2], P[0], P[1], P[2])) seen = true; for (const o of u.off) if (!o.dead && Math.hypot(o.p.x - P[0], o.p.z - P[2]) < 45) seen = true; }
      if (this.copNear(25)) seen = true;
      if (seen) { this.lostT = 0; this.lastSeen = [...P]; } else { this.lostT = (this.lostT || 0) + dt; if (this.lostT > 9 + this.stars * 4) { this.stars = 0; this.toast('😮‍💨 أفلتَّ من الشرطة'); this.hud(); } }
      this.seen = seen;
    }
    if (this.stars === 0 && this.units.length) { for (const u of this.units.slice()) { const d = Math.hypot(u.V.x - me.pos[0], u.V.z - me.pos[2]); u.V.siren = false; for (const o of u.off) this.g.scene.remove(o.m.root); u.off = []; if (d > 60 || (u.leaveT = (u.leaveT || 0) + dt) > 20) { VH.remove(u.V); this.units.splice(this.units.indexOf(u), 1); } else VH.physics(u.V, dt, { thr: 0.5, steer: 0.3, brake: false }); } return; }
    if (!this.stars) return;
    const tgt = this.lastSeen || [me.pos[0], 0, me.pos[2]];
    for (const u of this.units.slice()) {
      const V = u.V; if (V.dead) { if ((u.deadT = (u.deadT || 0) + dt) > 15) { VH.remove(V); this.units.splice(this.units.indexOf(u), 1); } continue; }
      // صفّارة
      if ((u.sirenT -= dt) <= 0 && Audio.ctx) { u.sirenT = 1.0; const o = Audio.out([V.x, V.y + 1.5, V.z], 0.5, 8, 170), t = Audio.ctx.currentTime; Audio.osc(o, t, 0.5, 640, 1180, 'sawtooth', 0.09); Audio.osc(o, t + 0.5, 0.5, 1180, 640, 'sawtooth', 0.09); }
      const D0 = Math.hypot(tgt[0] - V.x, tgt[2] - V.z); let gx = tgt[0], gz = tgt[2];
      // بعيد: يمشي على شوارع المرور (بالاتجاه الأقصر، حتى لو بعكس السير) لحد ما يقترب
      if (D0 > 35) { const P = LOOPS[u.li ?? (u.li = this.nearLoop(V.x, V.z))], N = P.length; const ni = (x, z, h) => { let b = h ?? 0, bd = 1e9; for (let k = 0; k < N; k += (h == null ? 1 : 1)) { const j = h == null ? k : (h + k - 20 + N) % N; if (h != null && k > 40) break; const d = Math.hypot(P[j][0] - x, P[j][1] - z); if (d < bd) { bd = d; b = j; } } return [b, bd]; };
        const [ci] = ni(V.x, V.z, u.ci); u.ci = ci; if ((u.pT = (u.pT || 0) - dt) <= 0) { u.pT = 1; u.pi = ni(tgt[0], tgt[2])[0]; } const fwd = (u.pi - ci + N) % N, dir = fwd <= N / 2 ? 1 : -1, ahead = P[(ci + dir * 4 + N) % N]; gx = ahead[0]; gz = ahead[1];
        if (Math.min(fwd, N - fwd) < 4 && !u.off.length && !drv) this.deploy(u); }
      const dx = gx - V.x, dz = gz - V.z, d = D0, want = Math.atan2(-dx, -dz), err = angTo(V.yaw, want);
      if (u.rev > 0) { u.rev -= dt; VH.physics(V, dt, { thr: -0.8, steer: -Math.sign(err) || 1 }); }
      else {
        const onFoot = !drv, close = d < (onFoot ? 12 : 6);
        let thr = close && onFoot ? -0.6 : clamp(d / 15, 0.35, 1) * (Math.abs(err) > 1.2 ? 0.45 : 1); if (onFoot && d < 14 && V.speed < 1) thr = 0;
        if (thr > 0.3 && Math.abs(V.speed) < 0.4) { u.stuck += dt; if (u.stuck > 1.8) { u.stuck = 0; u.rev = 1.2; u.revN = (u.revN || 0) + 1; } } else { u.stuck = 0; if (V.speed > 4) u.revN = 0; }
        if (u.revN >= 2 && Math.hypot(V.x - me.pos[0], V.z - me.pos[2]) > 30 && u.ci != null) { u.revN = 0; this.snap(V, LOOPS[u.li], u.ci); }
        VH.physics(V, dt, { thr, steer: clamp(-err * 2.6, -1, 1), brake: onFoot && d < 10, boost: d > 60 && V.x > 256 });
        // ينزلون على الأقدام
        if (onFoot && (d < 16 || (d < 45 && u.stuckT > 2.5)) && Math.abs(V.speed) < 1.5 && !u.off.length) this.deploy(u);
        u.stuckT = Math.abs(V.speed) < 0.6 ? (u.stuckT || 0) + dt : 0;
      }
      // الاعتقال وانت بالسيارة: إذا وقفت والشرطة لاصقة بيك
      if (drv && Math.hypot(V.x - drv.x, V.z - drv.z) < 7 && Math.abs(drv.speed) < 1.5) { u.nearT += dt; if (u.nearT > 2.5) return this.bust(); } else u.nearT = Math.max(0, u.nearT - dt);
      // الشرطة على الأقدام
      for (const o of u.off) {
        if (o.dead) continue;
        const P = o.p, tx = drv ? drv.x : me.pos[0], tz = drv ? drv.z : me.pos[2], dd = Math.hypot(tx - P.x, tz - P.z);
        // يمشي على شبكة الطرق (الأزقّة) ويعيد الحساب كل ثانية ونص
        if ((o.rT = (o.rT || 0) - dt) <= 0) { o.rT = 1.5; o.path = dd > 6 ? findPath(this.g.world, [P.x, 0, P.z], [tx, 0, tz], true) : null; o.pi = 1; }
        let wx = tx, wz = tz; if (o.path && o.pi < o.path.length) { const q = o.path[o.pi]; if (Math.hypot(q[0] - P.x, q[1] - P.z) < 0.8) o.pi++; if (o.pi < o.path.length) { wx = o.path[o.pi][0]; wz = o.path[o.pi][1]; } }
        const ddx = wx - P.x, ddz = wz - P.z, dw = Math.hypot(ddx, ddz) || 1, sp = dd > 1.4 ? 5.3 : 0;
        if (sp) walkStep(this.g.world, P, ddx / dw, ddz / dw, sp * dt, true);
        const yaw = Math.atan2(-ddx, -ddz); o.m.root.position.set(P.x, P.y || 0, P.z);
        o.m.update({ alive: true, yaw, pitch: -0.05, speed: sp, vx: ddx / dw * sp, vz: ddz / dw * sp, crouch: 0, onGround: true, lean: 0, hurt: 9, ads: dd < 10 ? 1 : 0, reloading: false, fireT: 0 }, dt);
        if ((o.shT -= dt) <= 0 && dd < 20) { o.shT = 6 + Math.random() * 4; this.say('policeShout', [P.x, 0, P.z]); }
        if (!drv && dd < 1.5) { o.nT = (o.nT || 0) + dt; if (o.nT > 1.0) return this.bust(); } else o.nT = 0;
      }
    }
  }
  snap(V, P, i) { const [x, z] = P[i], [nx, nz] = P[(i + 1) % P.length]; V.x = x; V.z = z; V.y = 0; V.yaw = Math.atan2(-(nx - x), -(nz - z)); V.speed = 0; V.side = 0; V.pitch = V.roll = 0; this.VH.place(V); }
  nearLoop(x, z) { let b = 0, bd = 1e9; LOOPS.forEach((P, k) => { for (const q of P) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; b = k; } } }); return b; }
  deploy(u) {
    const V = u.V, sx = Math.cos(V.yaw), sz = -Math.sin(V.yaw);
    for (const s of [-1, 1]) { const m = new CharModel(s < 0 ? 'mohammed' : 'ibrahim', 1); m.setWeapon('nisr'); this.g.scene.add(m.root); const p = { x: V.x + sx * s * 1.6, y: V.y, z: V.z + sz * s * 1.6, id: 0 }; u.off.push({ m, p, shT: s < 0 ? 0 : 3 }); }
    this.say('policeShout', [V.x, 0, V.z]);
  }
  bust() {
    const g = this.g, me = g.mp, fine = Math.min(Economy.money, Math.max(25000, Math.round(Economy.money * 0.05 / 250) * 250));
    this.say('policeBust', [me.pos[0], 0, me.pos[2]]);
    if (this.VH.drive) this.VH.exit(true);
    let f = $('fadeFx'); if (!f) { f = document.createElement('div'); f.id = 'fadeFx'; document.body.appendChild(f); }
    f.textContent = '🚓 اعتُقِلتَ… غرامة ' + fmtIQD(fine); f.classList.add('on'); this.stars = 0; this.lostT = 0; this.hud();
    setTimeout(() => { this.clearUnits(); Economy.spend(fine); me.pos[0] = HW.police[0]; me.pos[2] = HW.police[1] + 4; me.pos[1] = 0.32; me.vel[0] = me.vel[1] = me.vel[2] = 0; g.yaw = Math.PI; }, 900);
    setTimeout(() => { f.classList.remove('on'); this.S.busted++; this.save(); this.rep(-5, 'اعتُقِلتَ وأُفرِج عنك من مركز الشرطة'); }, 2400);
  }
  hud() {
    let el = $('wanted'); if (!el) { el = document.createElement('div'); el.id = 'wanted'; document.body.appendChild(el); }
    el.classList.toggle('on', this.on && this.stars > 0); el.classList.toggle('lost', !this.seen);
    el.innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="${i <= this.stars ? 'f' : ''}">★</i>`).join('');
  }
  // ===== زر الاستعمال: المتسوّلون والأحداث =====
  interact(me) {
    if (!this.on || this.g.drive) return null;
    if (this.ev && this.ev.use) { const u = this.ev.use(me); if (u) return u; }
    for (const b of this.beg) if (Math.hypot(b.n.x - me.pos[0], b.n.z - me.pos[2]) < 2.3) return { label: '🤲 تصدّق على الفقير', fn: () => this.give(b) };
    return null;
  }
  give(b) {
    if ((b.gaveT || 0) > this.t) return this.toast('شكرك على صدقتك قبل قليل');
    this.g.trip.menu('صدقة', 'الصدقة ترفع سمعتك بين الناس', [1000, 5000, 25000].map(v => ({ icon: '🤲', label: 'أعطه ' + fmtIQD(v), price: v, fn: () => { if (!Economy.spend(v)) return this.toast('ليس معك ' + fmtIQD(v)); b.gaveT = this.t + 120; this.S.given += v; this.say('beggarThanks', [b.n.x, 0, b.n.z]); this.rep(v >= 25000 ? 5 : v >= 5000 ? 3 : 1, 'تصدّقتَ على فقير'); if (this.S.given >= 100000) Progress.mark('coll', 'charity'); } })));
    this.say('beggarAsk', [b.n.x, 0, b.n.z]);
  }
  // ===== أحداث الشارع العشوائية =====
  events(dt, me) {
    // المتسوّل ينادي إذا مرّيت
    for (const b of this.beg) if (Math.hypot(b.n.x - me.pos[0], b.n.z - me.pos[2]) < 6 && (b.callT || 0) < this.t) { b.callT = this.t + 70; this.say('beggarAsk', [b.n.x, 0, b.n.z]); b.c.say(2.5); }
    if (this.ev) { this.ev.update(dt, me); return; }
    const g = this.g; if (this.stars || g.drive && Math.abs(g.drive.speed) > 12 || g.trip.race || g.trip.fish || (g.quests && g.quests.act) || g.cine) return;
    if ((this.evT -= dt) > 0) return; this.evT = 150 + Math.random() * 140;
    const kinds = ['thief', 'child', 'fight', 'breakdown']; const k = pick(kinds); try { this.ev = this['ev_' + k](me); } catch (e) { console.warn('event', e); this.ev = null; }
    if (!this.ev) this.evT = 20;
  }
  endEvent(silent) { const E = this.ev; if (!E) return; this.ev = null; for (const w of E.walkers || []) w.remove(); if (E.cleanup) E.cleanup(); if (this.mark) { this.g.scene.remove(this.mark); this.mark = null; } if (E.wp) this.g.wps.clearMine(); }
  node(me, r0, r1, away) { const N = (this.g.world.nav && this.g.world.nav.nodes) || [], L = N.filter(n => { const d = Math.hypot(n[0] - me.pos[0], n[2] - me.pos[2]); return d > r0 && d < r1 && Math.abs(n[1]) < 0.5 && (!away || Math.hypot(n[0] - away[0], n[2] - away[1]) > 30); }); return L.length ? pick(L) : null; }
  flag(x, z, h = 2.4) { if (!this.mark) { const m = this.mark = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 4), new THREE.MeshBasicMaterial({ color: 0xffd21e })); m.rotation.x = Math.PI; this.g.scene.add(m); } this.mark.position.set(x, h + Math.sin(this.t * 3) * 0.12, z); this.mark.rotation.y += 0.05; }
  // 1) حرامي سرق حقيبة امرأة
  ev_thief(me) {
    const a = this.node(me, 18, 45); if (!a) return null; const b = this.node({ pos: [a[0], 0, a[2]] }, 55, 95); if (!b) return null; const g = this.g;
    const vic = new Walker(g, 'pilgrim', a[0], a[2], { seed: womanSeed(7000 + Math.floor(Math.random() * 500)), name: 'امرأة' }), th = new Walker(g, 'youth', a[0] + 1.2, a[2] + 0.6, { sp: 4.4, seed: 8100 });
    th.goTo(b[0], b[2], () => { E.lost = true; }); this.say('victimHelp', [a[0], 0, a[2]]); vic.c.scare && vic.c.say(3);
    const E = { walkers: [vic, th], st: 'run', T: 0,
      update: (dt, me) => { E.T += dt; vic.update(dt, g.camera.position); th.update(dt, g.camera.position);
        if (E.st === 'run') { this.flag(th.n.x, th.n.z, 2.3); if (Math.hypot(th.n.x - me.pos[0], th.n.z - me.pos[2]) < 1.7) { E.st = 'back'; th.path = null; th.c.die([0, 0, 1]); setTimeout(() => { th.c.revive(); th.sp = 3; const n = this.node(me, 40, 80); if (n) th.goTo(n[0], n[2]); }, 2500); this.toast('👜 أمسكتَ الحرامي واسترجعتَ الحقيبة — أعِدها للمرأة'); }
          else if (E.lost || E.T > 70) { this.toast('هرب الحرامي…'); this.endEvent(); } }
        else { this.flag(vic.n.x, vic.n.z, 2.3); if (E.T > 160) this.endEvent(); } },
      use: me => E.st === 'back' && Math.hypot(vic.n.x - me.pos[0], vic.n.z - me.pos[2]) < 2.6 ? { label: '👜 أعِد الحقيبة', fn: () => { this.say('victimThanks', [vic.n.x, 0, vic.n.z]); Economy.earn(20000); this.rep(6, 'أعدتَ حقيبة مسروقة'); this.S.helped++; this.save(); this.endEvent(); } } : null };
    this.toast('🚨 حرامي يركض بحقيبة! الحقه وأمسِكه'); return E;
  }
  // 2) طفل تائه — رجّعه لأمّه
  ev_child(me) {
    const a = this.node(me, 10, 30); if (!a) return null; const b = this.node({ pos: [a[0], 0, a[2]] }, 45, 85); if (!b) return null; const g = this.g;
    const kid = new Walker(g, 'youth', a[0], a[2], { sp: 2.6, seed: 9100, name: 'طفل' }); kid.c.root.scale.setScalar(0.66);
    const mom = new Walker(g, 'pilgrim', b[0], b[2], { seed: womanSeed(9300), name: 'الأم' }); this.say('childLost', [a[0], 0, a[2]]);
    const E = { walkers: [kid, mom], st: 'lost', T: 0, followT: 0,
      update: (dt, me) => { E.T += dt; kid.update(dt, g.camera.position); mom.update(dt, g.camera.position);
        if (E.st === 'lost') { this.flag(kid.n.x, kid.n.z, 1.7); if ((E.cT = (E.cT || 0) - dt) <= 0) { E.cT = 12; kid.c.say(2); } if (E.T > 120) this.endEvent(); }
        else if (E.st === 'follow') { this.flag(mom.n.x, mom.n.z, 2.4); if ((E.followT -= dt) <= 0) { E.followT = 0.8; const d = Math.hypot(me.pos[0] - kid.n.x, me.pos[2] - kid.n.z); if (d > 2.2) { kid.sp = d > 6 ? 4 : 2.2; kid.goTo(me.pos[0], me.pos[2]); } else kid.stop(); }
          if (Math.hypot(kid.n.x - mom.n.x, kid.n.z - mom.n.z) < 3.2) { this.say('motherThanks', [mom.n.x, 0, mom.n.z]); Economy.earn(15000); this.rep(8, 'أعدتَ طفلاً تائهاً لأمّه'); this.S.helped++; this.save(); kid.stop(); E.st = 'done'; g.wps.clearMine(); E.wp = false; if (this.mark) this.mark.visible = false; setTimeout(() => { if (this.ev === E) this.endEvent(); }, 6000); } if (E.T > 300) this.endEvent(); } },
      use: me => E.st === 'lost' && Math.hypot(kid.n.x - me.pos[0], kid.n.z - me.pos[2]) < 2.4 ? { label: '🧒 خُذه إلى أمّه', fn: () => { E.st = 'follow'; E.wp = true; g.wps.setMine(mom.n.x, mom.n.z, true, 'أمّ الطفل'); this.toast('الطفل يتبعك — أمّه معلَّمة على الخريطة'); } } : null };
    this.toast('🧒 طفل تائه يبكي قريباً منك'); return E;
  }
  // 3) شجار بين رجلين
  ev_fight(me) {
    const a = this.node(me, 12, 40); if (!a) return null; const g = this.g;
    const A = new Walker(g, 'citizen', a[0] - 0.7, a[2], { seed: 6100 }), B = new Walker(g, 'youth', a[0] + 0.7, a[2], { seed: 6200 }); A.face(B.n.x, B.n.z); B.face(A.n.x, A.n.z);
    const E = { walkers: [A, B], T: 0, lt: 0, turn: 0,
      update: (dt, me) => { E.T += dt; A.update(dt, g.camera.position); B.update(dt, g.camera.position); if (!E.calm) { this.flag(a[0], a[2], 2.5); A.face(B.n.x, B.n.z); B.face(A.n.x, A.n.z); if ((E.lt -= dt) <= 0) { E.lt = 3.2; const w = E.turn++ % 2 ? B : A; w.c.say(2.6); if (Math.hypot(a[0] - me.pos[0], a[2] - me.pos[2]) < 25) this.say(w === A ? 'fightA' : 'fightB', [a[0], 0, a[2]]); } if (E.T > 90) this.endEvent(); } else if (E.T > E.calm + 12) this.endEvent(); },
      use: me => !E.calm && Math.hypot(a[0] - me.pos[0], a[2] - me.pos[2]) < 3 ? { label: '🤝 فُضَّ الشجار', fn: () => { E.calm = E.T; this.say('fightCalm', [a[0], 0, a[2]]); this.rep(4, 'فضضتَ شجاراً'); this.S.helped++; this.save(); if (this.mark) this.mark.visible = false; for (const w of [A, B]) { const n = this.node({ pos: [w.n.x, 0, w.n.z] }, 15, 35); if (n) w.goTo(n[0], n[2]); } } } : null };
    this.toast('😠 شجار بين رجلين قريباً منك'); return E;
  }
  // 4) سيارة عاطلة على الطريق
  ev_breakdown(me) {
    const c = this.cars.find(c => !c.V.dead && !c.broken && Math.hypot(c.V.x - me.pos[0], c.V.z - me.pos[2]) > 25 && Math.hypot(c.V.x - me.pos[0], c.V.z - me.pos[2]) < 90); if (!c) return null; const g = this.g, V = c.V;
    c.broken = true; V.hp = V.maxHp * 0.35; const fx = -Math.sin(V.yaw), fz = -Math.cos(V.yaw), sx = Math.cos(V.yaw), sz = -Math.sin(V.yaw);
    let drvW = null; const E = { walkers: [], T: 0, fix: 0,
      update: (dt, me) => { E.T += dt; if (Math.abs(V.speed) < 0.3 && !drvW) { drvW = new Walker(g, 'citizen', V.x + fx * (V.D.L / 2 + 0.6) + sx * 0.6, V.z + fz * (V.D.L / 2 + 0.6) + sz * 0.6, { seed: 6400, name: 'سائق' }); drvW.ghost = true; drvW.face(V.x, V.z); E.walkers.push(drvW); }
        this.flag(V.x, V.z, V.D.H + 1.2); if (drvW) { drvW.update(dt, g.camera.position); if ((E.cT = (E.cT || 0) - dt) <= 0 && Math.hypot(drvW.n.x - me.pos[0], drvW.n.z - me.pos[2]) < 12) { E.cT = 25; this.say('driverHelp', [drvW.n.x, 0, drvW.n.z]); drvW.c.say(2.5); } }
        if (E.fixing) { E.fix += dt; if (Math.hypot(V.x - me.pos[0], V.z - me.pos[2]) > 5) { E.fixing = false; E.fix = 0; this.toast('ابتعدت — لم يكتمل الإصلاح'); } else if (E.fix > 3.5) { V.hp = V.maxHp; c.broken = false; this.say('driverThanks', [V.x, 0, V.z]); Economy.earn(10000); this.rep(4, 'أصلحتَ سيارة عاطلة'); this.S.helped++; this.save(); this.endEvent(); } }
        if (E.T > 150) { c.broken = false; V.hp = V.maxHp; this.endEvent(); } },
      use: me => drvW && !E.fixing && Math.hypot(V.x - me.pos[0], V.z - me.pos[2]) < V.D.L / 2 + 2 ? { label: '🔧 ساعده بإصلاح السيارة', fn: () => { E.fixing = true; E.fix = 0; Audio.play('dig', [V.x, 0.5, V.z]); this.toast('🔧 تصلح المحرّك… انتظر لحظات'); } } : E.fixing ? { label: `🔧 تُصلح… ${Math.round(E.fix / 3.5 * 100)}%`, fn: () => { } } : null,
      cleanup: () => { c.broken = false; } };
    this.toast('🚗 سيارة عاطلة على الطريق — سائقها يطلب المساعدة'); return E;
  }
  // سرقة سيارة من سائقها (مثل GTA): السائق ينسحب ويطيح ويقوم يهرب أو يعصّب
  carjack(V) {
    const g = this.g, me = g.mp, c = this.cars.find(c => c.V === V), u = this.units.find(u => u.V === V), sx = Math.cos(V.yaw), sz = -Math.sin(V.yaw);
    const w = new Walker(g, u ? 'youth' : pick(['citizen', 'youth', 'elder2']), V.x - sx * (V.D.W / 2 + 0.8), V.z - sz * (V.D.W / 2 + 0.8), { seed: 6600 + Math.floor(Math.random() * 300), sp: 3.6 });
    w.ghost = true; w.c.die([-sx, 0, -sz]); this.peds.push({ w, t: -10 }); Audio.play('bodyFall', [w.n.x, 0.3, w.n.z]); Audio.play('flesh', [V.x, 1.2, V.z]);
    setTimeout(() => { if (!w.dead) { w.c.revive(); const n = this.node(me, 30, 60); if (n) w.goTo(n[0], n[2], () => { w.done = true; }); this.say('angry', [w.n.x, 0, w.n.z]); } }, 2200);
    if (c) this.cars.splice(this.cars.indexOf(c), 1); if (u) { for (const o of u.off) g.scene.remove(o.m.root); this.units.splice(this.units.indexOf(u), 1); }
    V.npc = false; V.locked = false; V.siren = false; V.stolen = true; V.speed = 0; this.VH.enter(V);
    this.S.thefts = (this.S.thefts || 0) + 1; this.save();
    if (V.police) this.crime(2, 'سرقتَ سيارة شرطة!', -6); else this.crime(this.copNear(70) || Math.random() < 0.35 ? 1 : 0, 'سرقتَ سيارة من سائقها', -3);
  }
  repLine() { const r = this.S.rep, k = repRank(r); return { r, name: k[1], col: k[2] }; }
}
