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
import { BRAWLS, BRAWL_PER } from './brawls.js';
import { VT } from './vehicles.js';
import { Economy, fmtIQD } from './economy.js';
import { Audio } from '../core/audio.js';
import { Sfx } from '../core/sfx.js';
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
  mkPath((seg, arc, hw) => { seg(108, 25.5, 250, 25.5); hw(252, 762, 4.5); const [cx, cz] = roadPt(770, 0); arc(cx, cz, 6.5, Math.PI / 2, -Math.PI / 2); hw(766, 252, -4.5); seg(250, 16.5, 108, 16.5); arc(102, 21, 6.5, -Math.PI / 2, -Math.PI * 1.5); }),
  // المدينة: شارع أبي نؤاس ذهاباً وإياباً مع الدوّار
  mkPath((seg, arc, hw) => { seg(108, 25.5, 240, 25.5); arc(246, 21, 6.5, Math.PI / 2, -Math.PI / 2); seg(240, 16.5, 108, 16.5); arc(102, 21, 6.5, -Math.PI / 2, -Math.PI * 1.5); }),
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
    if (Voices.has(id)) Voices.amb(id, Settings.volume * (Settings.talk ?? 0.9), () => { }, pos ? [pos[0], pos[2]] : null);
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
    this.startPolice(); this.evT = 70 + Math.random() * 60; this.hud();
  }
  stop() {
    const g = this.g; this.on = false;
    for (const c of this.cars) this.VH.remove(c.V); this.cars = [];
    this.clearUnits(); this.stopPolice(); for (const p of this.peds) p.w.remove(); this.peds = []; for (const b of this.beg) b.remove(); this.beg = [];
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
    this.hits(dt, me); this.police(dt, me); this.events(dt, me); this.sideRep(); this.takeAbandoned();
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
    const want = Math.atan2(-(T[0] - V.x), -(T[1] - V.z)), err0 = angTo(V.yaw, want);
    let vt = c.broken ? 0 : P.lim[c.i] * (c.wanted ? 1.45 : 1); // المشتبه الهارب أسرع
    // زمّرت عليه كثير أو صدمته: يلتفّ على العائق من جنب ويمشي مسرع (يتجاوز الإشارة)
    const dodge = (c.dodge = Math.max(0, (c.dodge || 0) - dt)) > 0, off = dodge ? c.dside * 3.2 : 0, rush = (c.rush = Math.max(0, (c.rush || 0) - dt)) > 0;
    if (dodge || rush) vt = Math.max(vt, P.lim[c.i] * 1.5);
    if ((c.angry = Math.max(0, (c.angry || 0) - dt)) > 0) { vt = 0; if ((c.angT = (c.angT || 0) - dt) <= 0) { c.angT = 1.3; Audio.play('horn', [V.x, V.y + 1, V.z], { f: V.D.truck ? 210 : 400, dur: 0.7 }); } }
    // الإشارات أمامه
    if (!dodge && !rush) for (let k = 0; k < 14; k++) { const j = (c.i + k) % N, s = P.stop[j]; if (s < 0) continue; const st = this.lightState(s); if (st === 'g') break; const d = k * 2; if (st === 'y' && d < 6 && V.speed > 6) break; vt = Math.min(vt, Math.max(0, (d - 1.5) * 0.7)); break; }
    // عوائق: اللاعب، سياراته، السيارات الثانية، المارّة
    const obs = [], drv = VH.drive; if (drv) obs.push([drv.x, drv.z, drv.D.W / 2 + 0.2, drv.D.L / 2, 'me']); else if (me.alive) obs.push([me.pos[0], me.pos[2], 0.4, 0.4, 'me']);
    for (const O of VH.list) if (O !== V && O !== drv && Math.abs(O.x - V.x) < 30 && Math.abs(O.z - V.z) < 30) obs.push([O.x, O.z, O.D.W / 2, O.D.L / 2]);
    const A = g => g && g.walkers; if (A(this.g.ambient)) for (const w of this.g.ambient.walkers) if (!w.hidden && !w.dead && Math.abs(w.n.x - V.x) < 25 && Math.abs(w.n.z - V.z) < 25) obs.push([w.n.x, w.n.z, 0.35, 0.35]);
    for (const p of this.peds) obs.push([p.w.n.x, p.w.n.z, 0.35, 0.35]);
    let blockedBy = null;
    for (const [ox, oz, ow, ol, tag] of obs) { const dx = ox - V.x, dz = oz - V.z, a = dx * fx + dz * fz, b = -dx * fz + dz * fx - off, gap = a - V.D.L / 2 - ol; if (a <= 0 || Math.abs(b) > V.D.W / 2 + ow + 0.5) continue; const need = 3 + Math.max(0, V.speed) * 1.1; if (gap < need) { vt = Math.min(vt, Math.max(0, (gap - 2.2) * 0.9)); if (gap < 4.5 && tag === 'me') blockedBy = 'me'; } }
    // الالتفاف: نوجّهه نحو جنب العائق
    const err = dodge ? angTo(V.yaw, Math.atan2(-(T[0] + (-fz) * off - V.x), -(T[1] + fx * off - V.z))) : err0;
    // تزمير وغضب إذا اللاعب سادّ الطريق
    if (blockedBy && V.speed < 0.5) { c.block += dt; if (c.block > 2.5 && (c.honkT -= dt) <= 0) { c.honkT = 4 + Math.random() * 3; Audio.play('horn', [V.x, V.y + 1, V.z], { f: V.D.truck ? 210 : 400, dur: 0.6 }); if (Math.random() < 0.4) this.say('honk', [V.x, 0, V.z]); } } else c.block = 0;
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
    if (O.police) { if (imp > 4) this.crime(1, 'صدمتَ سيارة الشرطة!', -4, 'cop'); return; }
    const c = this.cars.find(c => c.V === O); if (!c) return;
    if (imp > 6) this.crashFx(O.x, O.z, imp, O);
    if (imp > 6 && (this.cd.hit || 0) < this.t) { this.cd.hit = this.t + 6; this.say(this.hitGroup(imp), [O.x, 0, O.z]); this.rep(-1); this.crime(1, 'صدمتَ سيارة', -1); }
  }
  // زمّرت: السيّارات الواقفة أمامك تتضايق، وإذا كرّرت تلتفّ على العائق وتمشي مسرعة
  onHorn(D) {
    if (!this.on) return; const fx = -Math.sin(D.yaw), fz = -Math.cos(D.yaw);
    for (const c of this.cars) { const V = c.V; if (V.dead || c.broken || c.wanted) continue; const dx = V.x - D.x, dz = V.z - D.z, d = Math.hypot(dx, dz); if (d > 24 || (dx * fx + dz * fz) < 0 || Math.abs(V.speed) > 2.5) continue;
      if (this.t - (c.honkLast || -99) > 8) c.honks = 0; c.honks = (c.honks || 0) + 1; c.honkLast = this.t;
      if (c.honks >= 2 && !(c.dodge > 0)) { const sx = Math.cos(V.yaw), sz = -Math.sin(V.yaw); const free = s => !this.VH.blocked(V, V.x + sx * s * 3.2 - Math.sin(V.yaw) * 3, V.z + sz * s * 3.2 - Math.cos(V.yaw) * 3, V.yaw); c.dside = free(-1) ? -1 : free(1) ? 1 : -1; c.dodge = 5; c.honks = 0;
        if ((this.cd.hk || 0) < this.t) { this.cd.hk = this.t + 6; this.say('honked', [V.x, 0, V.z]); } setTimeout(() => Audio.play('horn', [V.x, V.y + 1, V.z], { f: V.D.truck ? 210 : 400, dur: 0.25 }), 400); } }
  }
  // صدمة قويّة: الناس يلتفتون ويصيحون، وبعضهم يهرب؛ السائق المصدوم إمّا يزمّر ويهرب مسرعاً أو يوقف غاضب
  crashFx(x, z, imp, O) {
    const A = this.g.ambient; if (A) for (const w of A.walkers) { if (w.dead || w.hidden || w.enemy || !w.c.alive) continue; const d = Math.hypot(w.n.x - x, w.n.z - z); if (d > 22) continue; w.face(x, z); w.c.say && w.c.say(1); if (imp > 12 && d < 12 && w.stroll) { const a = Math.atan2(w.n.z - z, w.n.x - x); w.sp = 3.4; w.goTo(w.n.x + Math.cos(a) * 14, w.n.z + Math.sin(a) * 14); } }
    if ((this.cd.cs || 0) < this.t && imp > 9) { this.cd.cs = this.t + 10; setTimeout(() => this.say('crashSeen', [x + 3, 0, z + 3]), 900); }
    const c = O && this.cars.find(c => c.V === O); if (c && !O.dead) { if (Math.random() < 0.5 || imp > 14) { c.rush = 7; setTimeout(() => Audio.play('horn', [O.x, O.y + 1, O.z], { f: 400, dur: 0.9 }), 600); } else { c.angry = 4; } }
  }
  // سيّارة تركتها بالشارع (غير محفوظة) أكثر من دقيقة: يجي واحد من الناس، يركبها ويمشي بيها
  takeAbandoned() {
    if ((this.cd.ab = (this.cd.ab || 0) - 1) > 0) return; this.cd.ab = 60; const VH = this.VH, me = this.g.mp, g = this.g;
    for (const V of VH.list) {
      if (!V.used || V.npc || V.owned || V.temp || V.keep || V.dead || V === VH.drive || V.D.kind === 'boat' || V.taker || !V.leftT || VH.t - V.leftT < 60) continue;
      const d = Math.hypot(V.x - me.pos[0], V.z - me.pos[2]); if (d < 8 || d > 120) continue;
      let li = -1, i = 0, bd = 26; LOOPS.forEach((P, k) => P.forEach(([x, z], j) => { const e = Math.hypot(x - V.x, z - V.z); if (e < bd) { bd = e; li = k; i = j; } })); if (li < 0) continue;
      const sx = Math.cos(V.yaw), sz = -Math.sin(V.yaw), a = Math.random() * Math.PI * 2, w = new Walker(g, pick(['citizen', 'youth', 'elder2']), V.x + Math.cos(a) * 14, V.z + Math.sin(a) * 14, { seed: 6900 + Math.floor(Math.random() * 300), sp: 1.5 });
      w.ghost = true; V.taker = w; this.peds.push({ w, t: -100 });
      w.goTo(V.x - sx * (V.D.W / 2 + 0.7), V.z - sz * (V.D.W / 2 + 0.7), () => {
        if (V === VH.drive || V.dead || !V.taker) { V.taker = null; w.done = true; return; }
        w.done = true; w.hidden = true; w.c.root.visible = false; V.taker = null; V.used = false; V.npc = true; V.locked = true; V.stolen = false;
        if (Sfx) Sfx.play('snd_door_close', [V.x, V.y + 1, V.z], 0.8); if (Math.hypot(V.x - me.pos[0], V.z - me.pos[2]) < 40) this.say('takeCar', [V.x, 0, V.z]);
        const c = { V, li, i: (i + 1) % LOOPS[li].length, block: 0, stuck: 0, rev: 0, honkT: 0, broken: false, taken: true }; this.cars.push(c); });
      break;
    }
    for (const V of VH.list) if (V.taker && (V === VH.drive || V.taker.dead)) { V.taker.done = true; V.taker = null; }
  }
  onExplode(V) { if (!this.on) return; if (V === this.VH.drive || (V.hitByMe && this.t - V.hitByMe < 8)) this.crime(V.police ? 3 : 2, 'فجّرتَ سيارة!', -6, V.police ? 'cop' : true, [V.x, V.y, V.z]); }
  // ===== الشرطة (مثل سان أندرياس): ما تجي إلا إذا شافتك =====
  // دوريتان تمشيان ويّا المرور، حرّاس بمركز الشرطة وبالسيطرة، وسيارتان واقفتان بالمركز (تنسرقان)
  // ★ يعتقلونك (ما يرمون إلا إذا كنت مسلّحاً) · ★★ يرمون · ★★★ طيّارة الشرطة · ★★★★ القوات الخاصة · ★★★★★ مكافحة الإرهاب · ★★★★★★ الجيش
  cops() { const L = []; for (const o of this.guards || []) L.push(o); for (const u of this.units) for (const o of u.off) L.push(o); return L; }
  mkCop(x, z, kind = 'cop') {
    const m = new CharModel(Math.random() < 0.5 ? 'mohammed' : 'ibrahim', 1); m.setWeapon(kind === 'cop' ? 'nisr' : kind === 'army' ? 'rafid' : 'battar'); this.g.scene.add(m.root);
    if (kind !== 'cop') m.root.traverse(o => { if (o.isMesh && o.material && o.material.color && !o.userData.skin) { o.material = o.material.clone(); o.material.color.multiplyScalar(kind === 'army' ? 0.55 : 0.3); if (kind === 'army') o.material.color.lerp(new THREE.Color(0x4a5a2a), 0.5); } });
    return { m, p: { x, y: 0, z, id: 0 }, shT: Math.random() * 4, kind, yaw: 0 };
  }
  // هل يشوف أحد من الشرطة النقطة P؟ (شرطي على قدميه 45م، سيارة شرطة 75م، الطيّارة 95م — وبخط نظر)
  witness(P, cap = 999) {
    const W = this.g.world, y = (P[1] || 0) + 1.2, los = (x, yy, z) => W.los(x, yy, z, P[0], y, P[2]);
    for (const o of this.cops()) { if (o.dead) continue; const d = Math.hypot(o.p.x - P[0], o.p.z - P[2]); if (d < Math.min(cap, 45) && los(o.p.x, (o.p.y || 0) + 1.6, o.p.z)) return true; }
    const cars = [...this.units.map(u => u.V), ...this.cars.filter(c => c.patrol).map(c => c.V)];
    for (const V of cars) { if (!V || V.dead) continue; const d = Math.hypot(V.x - P[0], V.z - P[2]); if (d < Math.min(cap, 75) && los(V.x, V.y + 1.5, V.z)) return true; }
    const H = this.heli; if (H && !H.dead && Math.hypot(H.x - P[0], H.z - P[2]) < Math.min(cap, 95) && los(H.x, H.y - 1.5, H.z)) return true;
    return false;
  }
  copNear(r) { const me = this.g.mp; return !!me && this.witness(me.pos, r); }
  mayShoot() { return this.stars >= 2 || (this.stars === 1 && this.g.mp && this.g.mp.armed); }
  // جريمة: إذا ما شافك شرطي ما تاخذ نجوم (بس تنزل سمعتك) — والاعتداء على الشرطة نفسها يُحسب دائماً
  crime(n, why, dRep, witnessed, at) {
    if (!this.on) return; if (dRep) this.rep(dRep); if (!n) { this.toast('⚠ ' + why); return; }
    const me = this.g.mp, P = at || me.pos, seen = witnessed === 'cop' || (this.stars > 0 && this.seen) || this.witness(P) || (at && this.witness(me.pos));
    if (!seen) { if ((this.cd.nw || 0) < this.t) { this.cd.nw = this.t + 6; this.toast('⚠ ' + why + ' — لم يرَك أحد من الشرطة'); } return; }
    if (this.stars === 0 && n === 1 && this.S.rep >= 40 && (this.cd.pardon || 0) < this.t) { this.cd.pardon = this.t + 90; this.toast('⚠ ' + why + ' — سمعتك الطيّبة شفعت لك هذه المرّة'); return; }
    const was = this.stars; this.stars = Math.min(6, this.stars + n); this.lostT = 0; this.seen = true; this.wantT = this.t; this.lastSeen = [...me.pos];
    if (this.stars > was) { this.toast('🚨 ' + why + ' — ' + '★'.repeat(this.stars)); Audio.play('alarm', null); if (this.stars >= 3 && was < 3) setTimeout(() => this.on && this.stars >= 3 && this.toast('🚁 طيّارة الشرطة في الجوّ!'), 2500); }
    this.hud();
  }
  // سرقة سيارة واقفة (كسر القفل): جريمة إذا شافك أحد
  onTheft(V) { if (V.police || (this.parked || []).includes(V)) this.crime(2, 'سرقتَ سيارة شرطة!', -6); else this.crime(1, 'سرقتَ سيارة', -2); }
  clearUnits() { for (const u of this.units) { if (u.V.m && u.V !== this.VH.drive) this.VH.remove(u.V); for (const o of u.off) this.g.scene.remove(o.m.root); } this.units = []; }
  // نجوم ← نوع القوّة
  force() { const s = this.stars; return s >= 6 ? { type: 'pickup', color: 0x4a5a2a, kind: 'army', n: 3 } : s >= 5 ? { type: 'suv', color: 0x0c0d10, kind: 'fbi', n: 3 } : s >= 4 ? { type: 'suv', color: 0x15171c, kind: 'swat', n: 3 } : { type: 'police', kind: 'cop', n: 2 }; }
  spawnUnit(me) {
    // النجدة تجي من بعيد (80-170م) على شوارع المرور، مو تطلع قدّامك
    let best = null; for (const P of LOOPS) for (let i = 0; i < P.length; i += 3) { const d = Math.hypot(P[i][0] - me.pos[0], P[i][1] - me.pos[2]); if (d > 80 && d < 170 && (!best || Math.abs(d - 110) < Math.abs(best.d - 110))) best = { P, i, d }; }
    let x, z, yaw; if (best) { [x, z] = best.P[best.i]; const n = best.P[(best.i + 1) % best.P.length]; yaw = Math.atan2(-(n[0] - x), -(n[1] - z)); } else { x = HW.police[0]; z = 9; yaw = -Math.PI / 2; }
    const F = this.force(), V = this.VH.spawn(F.type, x, z, yaw, { fuel: 1, color: F.color }); V.npc = true; V.police = true; V.locked = true; V.siren = true; if (F.kind !== 'cop') V.maxHp = V.hp = V.hp * 1.6;
    this.units.push({ V, off: [], st: 'chase', stuck: 0, rev: 0, nearT: 0, sirenT: 0, kind: F.kind, n: F.n });
  }
  // ===== البداية: الحرّاس والدوريات والسيارتان الواقفتان =====
  startPolice() {
    const g = this.g; this.guards = []; this.parked = [];
    const [px, pz] = HW.police, G = [[px - 2, pz + 7, 0], [px + 2.5, pz + 7, 0], [...roadPt(279, -9.5), Math.PI / 2], [...roadPt(318, 9.5), -Math.PI / 2]];
    for (const [x0, z0, yaw] of G) { const [x, z] = freeSpot(g.world, x0, z0); const o = this.mkCop(x, z); o.home = [x, z]; o.yaw = yaw; o.guard = true; this.guards.push(o); }
    for (const [dx, dz] of [[-7, 3], [7, 3]]) { for (let k = 0; k < 6; k++) { const x = px + dx + k * 1.5 * Math.sign(dx), z = pz + dz, D0 = { D: VT.police, y: 0 }; if (!this.VH.blocked({ ...D0, x, z, yaw: 0 }, x, z, 0)) { const V = this.VH.spawn('police', x, z, 0, { fuel: 1 }); V.police = true; V.locked = true; this.parked.push(V); break; } } }
    this.patrols();
  }
  patrols() { const n = this.cars.filter(c => c.patrol).length, me = this.g.mp; for (let k = n; k < 2; k++) { const li = k % 2, P = LOOPS[li]; for (let t = 0; t < 30; t++) { const i = Math.floor(Math.random() * P.length), [x, z] = P[i]; if (me && Math.hypot(me.pos[0] - x, me.pos[2] - z) < 70) continue; if (this.cars.some(c => Math.hypot(c.V.x - x, c.V.z - z) < 14)) continue; const c = this.addCar('police', li, i); c.patrol = true; c.V.police = true; break; } } }
  stopPolice() { for (const o of this.guards || []) this.g.scene.remove(o.m.root); this.guards = []; for (const V of this.parked || []) if (V !== this.VH.drive) this.VH.remove(V); this.parked = []; this.heliOff(); }
  police(dt, me) {
    const VH = this.VH, drv = VH.drive;
    if (!me.alive && this.stars) { this.stars = 0; this.hud(); }
    for (const o of this.cops()) if (o.dead && (o.dT = (o.dT || 0) + dt) < 3) o.m.update({ alive: false, yaw: o.dieYaw || 0 }, dt); // الشرطي يطيح
    if ((this.cd.pat = (this.cd.pat || 0) - dt) <= 0) { this.cd.pat = 45; if (!this.stars) this.patrols(); }
    if (this.stars > 0) {
      const want = [0, 1, 2, 3, 4, 4, 5][this.stars]; if (this.units.length < want && (this.cd.spawn || 0) < this.t) { this.cd.spawn = this.t + 6;
        // دورية قريبة تتحوّل لمطاردة قبل ما نجيب نجدة من بعيد
        const c = this.cars.find(c => c.patrol && !c.V.dead && Math.hypot(c.V.x - me.pos[0], c.V.z - me.pos[2]) < 160);
        if (c) { this.cars.splice(this.cars.indexOf(c), 1); c.V.siren = true; this.units.push({ V: c.V, off: [], st: 'chase', stuck: 0, rev: 0, nearT: 0, sirenT: 0, kind: 'cop', n: 2 }); } else this.spawnUnit(me); }
      if (this.stars >= 3 && !this.heli && (this.cd.heli || 0) < this.t) this.heliOn(me);
      // هل تراك الشرطة الآن؟
      const P = drv ? [drv.x, drv.y, drv.z] : me.pos, seen = this.witness(P);
      if (seen) { this.lostT = 0; this.lastSeen = [P[0], P[1], P[2]]; } else { this.lostT = (this.lostT || 0) + dt; if (this.lostT > 8 + this.stars * 5) { this.stars = 0; this.toast('😮‍💨 أفلتَّ من الشرطة'); } }
      if (seen !== this.seen) { this.seen = seen; this.hud(); }
    }
    this.updHeli(dt, me);
    const chase = this.stars > 0;
    // الحرّاس: يحرسون مكانهم، ويطاردونك إذا عليك نجوم وأنت قريب
    for (const o of this.guards || []) { if (o.dead) { if (!chase && (o.deadT = (o.deadT || 0) + dt) > 90 && Math.hypot(o.home[0] - me.pos[0], o.home[1] - me.pos[2]) > 90) { this.g.scene.remove(o.m.root); Object.assign(o, this.mkCop(o.home[0], o.home[1]), { dead: false, deadT: 0, home: o.home, guard: true }); } continue; }
      const far = Math.hypot(o.p.x - me.pos[0], o.p.z - me.pos[2]); if (far > 130) { o.m.root.visible = false; continue; } o.m.root.visible = true;
      if (this.stepCop(o, dt, me, drv, chase && far < 70)) return this.bust(); }
    if (!chase && this.units.length) { for (const u of this.units.slice()) { const d = Math.hypot(u.V.x - me.pos[0], u.V.z - me.pos[2]); u.V.siren = false; for (const o of u.off) this.g.scene.remove(o.m.root); u.off = []; if (!u.V.m || d > 60 || (u.leaveT = (u.leaveT || 0) + dt) > 20) { if (u.V.m && u.V !== drv) VH.remove(u.V); this.units.splice(this.units.indexOf(u), 1); } else if (u.V !== drv) VH.physics(u.V, dt, { thr: 0.5, steer: 0.3, brake: false }); } return; }
    if (!chase) return;
    const tgt = this.lastSeen || [me.pos[0], 0, me.pos[2]];
    for (const u of this.units.slice()) {
      const V = u.V; if (V.dead || V === drv) { if (V === drv || (u.deadT = (u.deadT || 0) + dt) > 15) { if (V !== drv && V.m) VH.remove(V); this.units.splice(this.units.indexOf(u), 1); } for (const o of u.off) if (this.stepCop(o, dt, me, drv, true)) return this.bust(); continue; }
      // صفّارة
      if ((u.sirenT -= dt) <= 0 && Audio.ctx) { u.sirenT = 1.0; const o = Audio.out([V.x, V.y + 1.5, V.z], 0.5, 8, 170), t = Audio.ctx.currentTime; Audio.osc(o, t, 0.5, 640, 1180, 'sawtooth', 0.09); Audio.osc(o, t + 0.5, 0.5, 1180, 640, 'sawtooth', 0.09); }
      const D0 = Math.hypot(tgt[0] - V.x, tgt[2] - V.z); let gx = tgt[0], gz = tgt[2];
      // بعيد: يمشي على شوارع المرور (بالاتجاه الأقصر، حتى لو بعكس السير) لحد ما يقترب
      if (D0 > 35) { const P = LOOPS[u.li ?? (u.li = this.nearLoop(V.x, V.z))], N = P.length; const ni = (x, z, h) => { let b = h ?? 0, bd = 1e9; for (let k = 0; k < N; k++) { const j = h == null ? k : (h + k - 20 + N) % N; if (h != null && k > 40) break; const d = Math.hypot(P[j][0] - x, P[j][1] - z); if (d < bd) { bd = d; b = j; } } return [b, bd]; };
        const [ci] = ni(V.x, V.z, u.ci); u.ci = ci; if ((u.pT = (u.pT || 0) - dt) <= 0) { u.pT = 1; u.pi = ni(tgt[0], tgt[2])[0]; } const fwd = (u.pi - ci + N) % N, dir = fwd <= N / 2 ? 1 : -1, ahead = P[(ci + dir * 4 + N) % N]; gx = ahead[0]; gz = ahead[1];
        if (Math.min(fwd, N - fwd) < 4 && !u.off.length && !drv) this.deploy(u); }
      const dx = gx - V.x, dz = gz - V.z, d = D0, want = Math.atan2(-dx, -dz), err = angTo(V.yaw, want);
      if (u.rev > 0) { u.rev -= dt; VH.physics(V, dt, { thr: -0.8, steer: -Math.sign(err) || 1 }); }
      else {
        const onFoot = !drv, close = d < (onFoot ? 12 : 6);
        let thr = close && onFoot ? -0.6 : drv && this.stars >= 3 ? 1 : clamp(d / 15, 0.35, 1) * (Math.abs(err) > 1.2 ? 0.45 : 1); // من 3 نجوم يصدمونك بسيارتهم if (onFoot && d < 14 && V.speed < 1) thr = 0;
        if (thr > 0.3 && Math.abs(V.speed) < 0.4) { u.stuck += dt; if (u.stuck > 1.8) { u.stuck = 0; u.rev = 1.2; u.revN = (u.revN || 0) + 1; } } else { u.stuck = 0; if (V.speed > 4) u.revN = 0; }
        if (u.revN >= 2 && Math.hypot(V.x - me.pos[0], V.z - me.pos[2]) > 30 && u.ci != null) { u.revN = 0; this.snap(V, LOOPS[u.li], u.ci); }
        VH.physics(V, dt, { thr, steer: clamp(-err * 2.6, -1, 1), brake: onFoot && d < 10, boost: d > 60 && V.x > 256 });
        if (onFoot && (d < 16 || (d < 45 && u.stuckT > 2.5)) && Math.abs(V.speed) < 1.5 && !u.off.length) this.deploy(u);
        u.stuckT = Math.abs(V.speed) < 0.6 ? (u.stuckT || 0) + dt : 0;
      }
      // الاعتقال وانت بالسيارة: إذا وقفت والشرطة لاصقة بيك
      if (drv && Math.hypot(V.x - drv.x, V.z - drv.z) < 7 && Math.abs(drv.speed) < 1.5) { u.nearT += dt; if (u.nearT > 2.5) return this.bust(); } else u.nearT = Math.max(0, u.nearT - dt);
      for (const o of u.off) if (!o.dead && this.stepCop(o, dt, me, drv, true)) return this.bust();
    }
  }
  // شرطي على قدميه: يطارد (أو يرجع لمكانه)، يصيح، ويعتقلك إذا لزمك ثانية
  stepCop(o, dt, me, drv, chase) {
    if (o.dead) return false; const P = o.p; let tx, tz;
    if (chase) { tx = drv ? drv.x : me.pos[0]; tz = drv ? drv.z : me.pos[2]; } else if (o.home) { tx = o.home[0]; tz = o.home[1]; } else return false;
    const dd = Math.hypot(tx - P.x, tz - P.z), stopAt = chase ? (this.mayShoot() && dd < 14 && this.g.world.los(P.x, 1.5, P.z, tx, 1.2, tz) ? 99 : 1.4) : 0.5;
    if ((o.rT = (o.rT || 0) - dt) <= 0) { o.rT = 1.5; o.path = dd > 6 ? findPath(this.g.world, [P.x, 0, P.z], [tx, 0, tz], true) : null; o.pi = 1; }
    let wx = tx, wz = tz; if (o.path && o.pi < o.path.length) { const q = o.path[o.pi]; if (Math.hypot(q[0] - P.x, q[1] - P.z) < 0.8) o.pi++; if (o.pi < o.path.length) { wx = o.path[o.pi][0]; wz = o.path[o.pi][1]; } }
    const ddx = wx - P.x, ddz = wz - P.z, dw = Math.hypot(ddx, ddz) || 1, sp = dd > stopAt && dd > 0.5 ? (chase ? 5.3 : 2.2) : 0;
    if (sp) walkStep(this.g.world, P, ddx / dw, ddz / dw, sp * dt, true);
    const yaw = sp ? Math.atan2(-ddx, -ddz) : chase ? Math.atan2(-(tx - P.x), -(tz - P.z)) : o.yaw; o.m.root.position.set(P.x, P.y || 0, P.z);
    o.m.update({ alive: true, yaw, pitch: -0.05, speed: sp, vx: ddx / dw * sp, vz: ddz / dw * sp, crouch: 0, onGround: true, lean: 0, hurt: 9, ads: chase && dd < 14 ? 1 : 0, reloading: false, fireT: 0 }, dt);
    if (!chase) return false;
    if ((o.shT -= dt) <= 0 && dd < 20) { o.shT = 6 + Math.random() * 4; this.say('policeShout', [P.x, 0, P.z]); }
    if (!drv && dd < 1.5) { o.nT = (o.nT || 0) + dt; if (o.nT > 1.0) return true; } else o.nT = 0;
    return false;
  }
  snap(V, P, i) { const [x, z] = P[i], [nx, nz] = P[(i + 1) % P.length]; V.x = x; V.z = z; V.y = 0; V.yaw = Math.atan2(-(nx - x), -(nz - z)); V.speed = 0; V.side = 0; V.pitch = V.roll = 0; this.VH.place(V); }
  nearLoop(x, z) { let b = 0, bd = 1e9; LOOPS.forEach((P, k) => { for (const q of P) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; b = k; } } }); return b; }
  deploy(u) {
    const V = u.V, sx = Math.cos(V.yaw), sz = -Math.sin(V.yaw), fx = -Math.sin(V.yaw), fz = -Math.cos(V.yaw), n = u.n || 2;
    for (let k = 0; k < n; k++) { const s = k % 2 ? 1 : -1, b = k < 2 ? 0 : -1.6, o = this.mkCop(V.x + sx * s * (V.D.W / 2 + 0.7) + fx * b, V.z + sz * s * (V.D.W / 2 + 0.7) + fz * b, u.kind || 'cop'); o.p.y = V.y; o.shT = k * 2; u.off.push(o); }
    this.say('policeShout', [V.x, 0, V.z]);
  }
  // ===== طيّارة الشرطة (من 3 نجوم): تحوم فوگك وتكشفك، ومن 5 نجوم ترمي — وتنضرب وتطيح =====
  heliOn(me) {
    const G = new THREE.Group(), M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.3 }), blue = M(0x1a3a8a), white = M(0xf0f0f0), dark = M(0x15171a), glass = new THREE.MeshStandardMaterial({ color: 0x1a232c, roughness: 0.1, metalness: 0.6 });
    const add = (g, m, x, y, z, p = G) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
    add(new THREE.SphereGeometry(1.25, 14, 10), blue, 0, 0, 0).scale.set(1, 0.95, 1.6); add(new THREE.SphereGeometry(1.05, 12, 8), glass, 0, 0.15, -1.1).scale.set(0.95, 0.8, 0.9);
    add(new THREE.BoxGeometry(2.55, 0.2, 2.4), white, 0, -0.35, 0.1); add(new THREE.CylinderGeometry(0.22, 0.12, 4.6, 8), blue, 0, 0.25, 3.4).rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.08, 1.2, 0.7), blue, 0, 0.8, 5.5); const tr = add(new THREE.BoxGeometry(0.06, 1.5, 0.12), dark, 0.18, 0.75, 5.6);
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.08, 0.08, 3.2), dark, s * 0.95, -1.35, 0); for (const z of [-0.7, 0.7]) add(new THREE.BoxGeometry(0.06, 0.5, 0.06), dark, s * 0.85, -1.1, z); }
    add(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 8), dark, 0, 1.3, 0); const rot = new THREE.Group(); rot.position.y = 1.55; G.add(rot);
    for (const a of [0, Math.PI / 2]) add(new THREE.BoxGeometry(0.28, 0.04, 10.5), dark, 0, 0, 0, rot).rotation.y = a;
    const lightM = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4, 30, 20, 1, true), lightM); cone.geometry.translate(0, -15, 0); G.add(cone);
    G.userData.noProbe = true; this.g.scene.add(G);
    const a = Math.random() * 6.28; this.heli = { G, rot, tr, cone, x: me.pos[0] + Math.cos(a) * 140, z: me.pos[2] + Math.sin(a) * 140, y: 40, vy: 0, yaw: 0, hp: 320, dead: false, fT: 3, a, sT: 0 };
  }
  heliOff() { if (this.heli) { this.g.scene.remove(this.heli.G); this.heli = null; } }
  heliHit(dmg, by) { const H = this.heli; if (!H || H.dead) return; H.hp -= dmg; if (this.g.fx) this.g.fx.impact([H.x, H.y, H.z], [0, -1, 0], 3); Audio.play('impact', [H.x, H.y, H.z], { mat: 3 }); if (by && by.id === this.g.me) this.crime(1, 'أطلقتَ النار على طيّارة الشرطة!', -4, 'cop');
    if (H.hp <= 0) { H.dead = true; H.vy = 0; this.toast('🚁💥 أسقطتَ طيّارة الشرطة!'); this.crime(2, 'أسقطتَ طيّارة الشرطة!', -10, 'cop'); if (this.g.fx) this.g.fx.explosion([H.x, H.y, H.z], 'frag'); Audio.play('boom', [H.x, H.y, H.z]); } }
  updHeli(dt, me) {
    const H = this.heli; if (!H) return; const G = H.G;
    if (H.dead) { H.vy -= 12 * dt; H.y += H.vy * dt; H.yaw += dt * 4; H.rot.rotation.y += dt * 8; const gy = 0.5; if (H.y <= gy + 1.3) { if (!H.crashed) { H.crashed = true; if (this.g.fx) this.g.fx.explosion([H.x, gy + 1, H.z], 'frag'); Audio.play('boom', [H.x, gy + 1, H.z]); const d = Math.hypot(me.pos[0] - H.x, me.pos[2] - H.z); if (d < 8 && me.alive) this.g.sim.damage(me, null, (8 - d) * 25, 'frag', false); G.traverse(o => { if (o.isMesh && o !== H.cone) o.material = new THREE.MeshStandardMaterial({ color: 0x1a1612, roughness: 1 }); }); H.cone.visible = false; this.cd.heli = this.t + 40; setTimeout(() => { if (this.heli === H) this.heliOff(); }, 20000); } H.y = gy + 1.3; } G.position.set(H.x, H.y, H.z); G.rotation.set(0.2, H.yaw, 0.3); return; }
    const leave = this.stars < 3, tg = this.lastSeen || me.pos; H.a += dt * 0.25;
    const tx = leave ? H.x + Math.cos(H.a) * 300 : tg[0] + Math.cos(H.a) * 16, tz = leave ? H.z + Math.sin(H.a) * 300 : tg[2] + Math.sin(H.a) * 16, ty = leave ? 60 : 22;
    const dx = tx - H.x, dz = tz - H.z, d = Math.hypot(dx, dz), sp = Math.min(leave ? 30 : 24, d * 0.8);
    if (d > 0.1) { H.x += dx / d * sp * dt; H.z += dz / d * sp * dt; } H.y += (ty - H.y) * Math.min(1, dt * 0.8);
    const want = Math.atan2(-(me.pos[0] - H.x), -(me.pos[2] - H.z)); H.yaw += angTo(H.yaw, want) * Math.min(1, dt * 1.5);
    G.position.set(H.x, H.y, H.z); G.rotation.set(Math.min(0.25, sp / 100), H.yaw, 0); H.rot.rotation.y += dt * 38; H.tr.rotation.x += dt * 50;
    // الكشّاف على اللاعب
    const lx = me.pos[0] - H.x, ly = me.pos[1] - H.y, lz = me.pos[2] - H.z; H.cone.visible = !leave; H.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(lx, ly, lz).normalize()); H.cone.quaternion.premultiply(G.quaternion.clone().invert());
    // صوت المراوح
    if ((H.sT -= dt) <= 0 && Audio.ctx) { H.sT = 0.14; const o = Audio.out([H.x, H.y, H.z], 0.35, 10, 220), t = Audio.ctx.currentTime; Audio.osc(o, t, 0.09, 70, 45, 'sawtooth', 0.12); }
    if (leave) { if (Math.hypot(H.x - me.pos[0], H.z - me.pos[2]) > 260) this.heliOff(); return; }
    // ترمي من 5 نجوم
    if (this.stars >= 5 && me.alive && (H.fT -= dt) <= 0) { H.fT = 1.1 + Math.random(); const from = [H.x, H.y - 1.2, H.z], to = [me.pos[0], me.pos[1] + 1, me.pos[2]]; if (this.g.world.los(from[0], from[1], from[2], to[0], to[1], to[2])) { const hit = Math.random() < 0.28; Audio.play('rifle', from); if (this.g.fx) this.g.fx.tracer(from, hit ? to : [to[0] + (Math.random() - 0.5) * 3, to[1], to[2] + (Math.random() - 0.5) * 3], 500); if (hit) { if (this.VH.drive) this.VH.drive.hp -= 5; else this.g.sim.damage(me, null, 7 + Math.random() * 6, 'rafid', false); } } }
  }
  // صبغ سريع بكراج أبو جاسم يمحو المطاردة (مثل Pay 'n' Spray) — بشرط ما تكون الشرطة شايفتك
  respray(V) { if (!this.stars) return 'لا أحد يطاردك'; if (this.seen) return 'الشرطة تراك الآن — اهرب منها أوّلاً'; const p = 50000 * this.stars; if (!Economy.spend(p)) return 'تحتاج ' + fmtIQD(p); this.stars = 0; this.lostT = 0; this.hud(); Audio.play('ui'); return '🎨 صُبِغت السيارة — الشرطة فقدت أثرك'; }
  bust() {
    const g = this.g, me = g.mp, fine = Math.min(Economy.money, Math.max(25000, Math.round(Economy.money * 0.05 * Math.max(1, this.stars) / 250) * 250));
    this.say('policeBust', [me.pos[0], 0, me.pos[2]]);
    if (this.VH.drive) this.VH.exit(true);
    let f = $('fadeFx'); if (!f) { f = document.createElement('div'); f.id = 'fadeFx'; document.body.appendChild(f); }
    f.textContent = '🚓 اعتُقِلتَ… غرامة ' + fmtIQD(fine); f.classList.add('on'); this.stars = 0; this.lostT = 0; this.hud();
    setTimeout(() => { this.clearUnits(); this.heliOff(); Economy.spend(fine); me.pos[0] = HW.police[0]; me.pos[2] = HW.police[1] + 4; me.pos[1] = 0.32; me.vel[0] = me.vel[1] = me.vel[2] = 0; g.yaw = Math.PI; }, 900);
    setTimeout(() => { f.classList.remove('on'); this.S.busted++; this.save(); this.rep(-5, 'اعتُقِلتَ وأُفرِج عنك من مركز الشرطة'); }, 2400);
  }
  hud() {
    let el = $('wanted'); if (!el) { el = document.createElement('div'); el.id = 'wanted'; document.body.appendChild(el); }
    el.classList.toggle('on', this.on && this.stars > 0); el.classList.toggle('lost', !this.seen);
    el.innerHTML = [1, 2, 3, 4, 5, 6].map(i => `<i class="${i <= this.stars ? 'f' : ''}">★</i>`).join('');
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
    const g0 = this.g;
    // المتسوّل ينادي إذا مرّيت
    // الشحّاذ: يتابعك بنظره ويمدّ إيده، يخاف إذا شهرت سلاحاً قربه، ويرفع إيده بالدعاء إذا تصدّقت
    for (const b of this.beg) { if (!b.c.alive || b.dead) continue; const d = Math.hypot(b.n.x - me.pos[0], b.n.z - me.pos[2]); if (d < 10) { b.c.focus(me.pos[0], me.pos[2], 0.4); if (me.armed && d < 6 && !g0.drive) { if (!(b.c.cower > 0)) b.c.scare(2.5); } else if (d < 4.5 && !((b.gaveT || 0) > this.t)) b.c.talkT = Math.max(b.c.talkT || 0, 0.3); else if ((b.gaveT || 0) > this.t && (b.gaveT - this.t) > 110) b.c.wave = Math.max(b.c.wave || 0, 0.5); } }
    for (const b of this.beg) if (b.c.alive && Math.hypot(b.n.x - me.pos[0], b.n.z - me.pos[2]) < 6 && (b.callT || 0) < this.t && !(b.c.cower > 0)) { b.callT = this.t + 70; this.say('beggarAsk', [b.n.x, 0, b.n.z]); b.c.say(2.5); }
    if (this.ev) { this.ev.update(dt, me); return; }
    const g = this.g; if (this.stars || g.drive && Math.abs(g.drive.speed) > 12 || g.trip.race || g.trip.fish || (g.quests && g.quests.act) || (g.dark && g.dark.act) || g.cine) return;
    if ((this.evT -= dt) > 0) return; this.evT = 150 + Math.random() * 140;
    const kinds = ['thief', 'child', 'breakdown']; if (BRAWLS.some(b => !(this.S.brawls || {})[b.id])) kinds.push('fight', 'fight'); const k = pick(kinds); try { this.ev = this['ev_' + k](me); } catch (e) { console.warn('event', e); this.ev = null; }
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
  // 3) شجار بين رجلين — القسم 14 (أ): كل شجار قصّة وحدة بكاتسين، ومن تفضّه ما يتكرّر (BRAWLS)
  ev_fight(me) {
    const done = this.S.brawls || {}, B0 = BRAWLS.find(b => !done[b.id]); if (!B0) return null;
    const a = this.node(me, 12, 40); if (!a) return null; const g = this.g, PA = BRAWL_PER['brA' + B0.id], PB = BRAWL_PER['brB' + B0.id];
    const A = new Walker(g, PA.look || 'citizen', a[0] - 0.7, a[2], { seed: 6100 + B0.id * 7, name: PA.name }), B = new Walker(g, PB.look || 'youth', a[0] + 0.7, a[2], { seed: 6200 + B0.id * 7, name: PB.name }); A.face(B.n.x, B.n.z); B.face(A.n.x, A.n.z);
    A.c.per = PA; B.c.per = PB;
    const E = { walkers: [A, B], T: 0, lt: 0, turn: 0,
      cleanup: () => { const D = g.dark; if (D) { if (D.actors['brA' + B0.id] === A) delete D.actors['brA' + B0.id]; if (D.actors['brB' + B0.id] === B) delete D.actors['brB' + B0.id]; } },
      update: (dt, me) => { E.T += dt; A.update(dt, g.camera.position); B.update(dt, g.camera.position); if (E.cine) return; if (!E.calm) { this.flag(a[0], a[2], 2.5); A.face(B.n.x, B.n.z); B.face(A.n.x, A.n.z); if ((E.lt -= dt) <= 0) { E.lt = 3.2; const w = E.turn++ % 2 ? B : A; w.c.say(2.6); if (Math.hypot(a[0] - me.pos[0], a[2] - me.pos[2]) < 25) this.say(w === A ? 'fightA' : 'fightB', [a[0], 0, a[2]]); } if (E.T > 120) this.endEvent(); } else if (E.T > E.calm + 12) this.endEvent(); },
      use: me => !E.calm && !E.cine && Math.hypot(a[0] - me.pos[0], a[2] - me.pos[2]) < 3 ? { label: `🤝 فُضَّ الشجار — «${B0.title}»`, fn: () => {
        const D = g.dark; if (this.mark) this.mark.visible = false; E.cine = true; A.stop && A.stop(); B.stop && B.stop();
        const fin = () => { E.cine = false; E.calm = E.T; this.S.brawls = Object.assign(this.S.brawls || {}, { [B0.id]: 1 }); this.rep(8, 'فضضتَ شجار «' + B0.title + '»'); this.S.helped++; this.save(); Economy.earn(25000); g.ui.toast('🤝 انتهى الشجار — «' + B0.title + '» (لن يتكرّر)'); if (g.dark && g.dark.gwChanged) setTimeout(() => g.dark.gwChanged(), 3000); for (const w of [A, B]) { const n = this.node({ pos: [w.n.x, 0, w.n.z] }, 15, 35); if (n) w.goTo(n[0], n[2]); } };
        if (D && g.quests) { D.actors['brA' + B0.id] = A; D.actors['brB' + B0.id] = B; D.playLines(B0.lines, { q: { giver: '@brA' + B0.id, steps: [], title: B0.title }, done: () => { g.quests.endCine && g.quests.endCine(); fin(); } }); }
        else fin(); } } : null };
    this.toast('😠 شجار قريباً منك — «' + B0.title + '»'); return E;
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
  // كلام السائق المصدوم حسب الموقف: سيّارة شرطة، مطر، ليل، قوّة الصدمة
  hitGroup(imp) { const g = this.g, W = g.weather && g.weather.cur, V = g.drive; if (V && (V.police || V.type === 'police')) return 'angryCop'; const r = Math.random(); if (W && W.rain > 0.3 && r < 0.4) return 'angryRain'; if (W && W.night > 0.5 && r < 0.3) return 'angryNight'; return imp > 12 ? 'angryHard' : r < 0.25 ? 'angry' : 'angryLight'; }
  // سرقة سيارة من سائقها (مثل GTA): السائق ينسحب ويطيح ويقوم يهرب أو يعصّب
  carjack(V) {
    const g = this.g, me = g.mp, c = this.cars.find(c => c.V === V), u = this.units.find(u => u.V === V), sx = Math.cos(V.yaw), sz = -Math.sin(V.yaw);
    const w = new Walker(g, u || (c && c.patrol) ? 'youth' : pick(['citizen', 'youth', 'elder2']), V.x - sx * (V.D.W / 2 + 0.8), V.z - sz * (V.D.W / 2 + 0.8), { seed: 6600 + Math.floor(Math.random() * 300), sp: 3.6 });
    w.ghost = true; w.c.die([-sx, 0, -sz]); this.peds.push({ w, t: -10 }); Audio.play('bodyFall', [w.n.x, 0.3, w.n.z]); Audio.play('flesh', [V.x, 1.2, V.z]);
    setTimeout(() => { if (!w.dead) { w.c.revive(); const n = this.node(me, 30, 60); if (n) w.goTo(n[0], n[2], () => { w.done = true; }); this.say('jackVictim', [w.n.x, 0, w.n.z]); } }, 2200);
    if (c) this.cars.splice(this.cars.indexOf(c), 1); if (u) { this.units.splice(this.units.indexOf(u), 1); if (u.off.length) this.units.push({ V: { dead: true, x: V.x, z: V.z, y: V.y, D: V.D }, off: u.off, deadT: -60, kind: u.kind }); }
    V.npc = false; V.locked = false; V.siren = false; V.stolen = true; V.speed = 0; this.VH.enter(V);
    this.S.thefts = (this.S.thefts || 0) + 1; this.save();
    if (V.police) this.crime(2, 'سرقتَ سيارة شرطة!', -6, 'cop'); else this.crime(1, 'سرقتَ سيارة من سائقها', -3);
  }
  repLine() { const r = this.S.rep, k = repRank(r); return { r, name: k[1], col: k[2] }; }
}
