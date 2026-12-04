// القسم 14 (ج): «الخاتمة» — يُركَّب على Dark (installFinale):
// · مودّة أهل المدينة: تُحسب من مهامّ سوق المجاهدين القديمة (الجايچي والمشتل والصيّاد وغيرهم) وفضّ الشجارات — لازم 100% قبل الخيانة
// · السجن: قضبان على البوّابة، الزنازين تنقفل، السلاح مصادَر، ومن يطلع يرجّعه الحرّاس
// · الجمهور (المظاهرة والاحتفال)، معسكر الجنرال بالمقلع، حمزة والجنرال، والنهاية بشاشة الشكر
import * as THREE from 'three';
import { DC } from '../world/maps/dcdata.js';
import { Audio } from '../core/audio.js';
import { QUESTS } from './questdata.js';
import { BRAWLS } from './brawls.js';
import { mkArmor } from './north.js';

const P_ = DC.prison, CELL = P_.cells[2], NEED = 70;
const W8 = q => q.city ? 5 : q.hit ? 4 : q.lost ? 2 : 3;
const inPrison = (x, z) => x > P_.x0 - 1 && x < P_.x1 + 1 && z > P_.z0 - 1 && z < P_.z1 + 1;


export function installFinale(D) {
  const P = D.prototype;
  // ===== المودّة =====
  P.gw = function () { const c = this.g.city; let b = 0; if (c && c.S && c.S.brawls) b = Object.keys(c.S.brawls).length; let Q = {}; const Qs = this.g.quests; if (Qs && Qs.S) Q = Qs.S.done || {}; let p = b * 2; for (const q of QUESTS) if (!q.repeat && Q[q.id]) p += W8(q); return Math.min(100, Math.round(p / NEED * 100)); };
  P.gwChanged = function () { if (!this.S.done.rc12 || this.S.done.fz1) return; const v = this.gw(), was = this.S.gwSeen || 0; if (v === was) return; this.S.gwSeen = v; this.save(); const g = this.g;
    if (v >= 100) { Audio.play('questNew'); g.ui.toast2 && g.ui.toast2('💚 مودّة أهل المدينة 100% — صرتَ ابنَ كلِّ بيت. أمُّ حمزة تنتظرُك في محلّة الجهاد.'); }
    else g.ui.toast('💚 مودّة أهل المدينة ' + v + '%'); };
  const av0 = P.available; P.available = function () { const L = av0.call(this); return L.filter(m => !m.gw || this.gw() >= m.gw); };
  // ===== من يظهر =====
  const want0 = P.want; P.want = function (id) {
    const S = this.S, a = this.act && this.act.m.id;
    if (id === 'hamza' && (S.done.fz1 || (a && /^fz/.test(a)))) return false;
    if (id === 'cellmate') return !!S.jail || a === 'fz3';
    if (id === 'sheikhA') return (!!S.done.fz3 && !S.done.fz4) || /^fz[346]/.test(a || '');
    return want0.call(this, id);
  };
  // ===== السجن =====
  P.closeCell = function (i) { const C = this.cellMesh && this.cellMesh[i], c = P_.cells[i]; if (!C || !C.open) return; C.open = false; C.m.rotation.y = 0; C.m.position.set(c.x, 0, c.z); const W = this.g.world; if (W.dyn && !W.dyn.includes(C.D)) W.dyn.push(C.D); Audio.play('door', [c.x, 1, c.z]); };
  P.jailBars = function (on) {
    const g = this.g, W = g.world; if (this.bars) { for (const b of this.bars) g.scene.remove(b.m); if (W.dyn) W.dyn = W.dyn.filter(d => !this.bars.some(b => b.D === d)); this.bars = null; } if (!on) return;
    const M = new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.6, metalness: 0.6 }); this.bars = [];
    for (const [x, z, w] of [[P_.gate[0], P_.z0 + 0.1, 5.2], [P_.back[0], P_.z1 - 0.1, 3.2]]) { const G = new THREE.Group(); for (let u = -w / 2; u <= w / 2 + 0.01; u += 0.18) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.4, 5), M); b.position.set(u, 1.7, 0); G.add(b); } for (const y of [0.3, 1.7, 3.2]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.06), M); b.position.y = y; G.add(b); }
      G.position.set(x, 0, z); g.scene.add(G); const Dd = { x, z, fx: 1, fz: 0, hl: w / 2 + 0.1, hw: 0.12, y0: 0, y1: 3.4, br: w / 2 + 0.3, ref: 'jailbar' }; if (W.dyn) W.dyn.push(Dd); this.bars.push({ m: G, D: Dd }); }
  };
  P.toCell = function () { const g = this.g, me = g.mp; if (!me) return; if (g.drive) try { g.vehicles.exit(true); } catch (e) { } me.pos[0] = CELL.x - 1.4; me.pos[2] = CELL.z + 4.5; me.pos[1] = 0.3; me.vel[0] = me.vel[2] = 0; g.yaw = 0; };
  P.jailStart = function (quiet) {
    const g = this.g, me = g.mp; this.S.jail = 1; this.save(); this.jailBars(true); for (let i = 0; i < 4; i++) this.closeCell(i);
    const C = g.combat; if (C && C.equip) try { C.equip('none'); } catch (e) { }
    if (quiet) { this.toCell(); return; }
    const f = document.getElementById('fadeFx') || (() => { const d = document.createElement('div'); d.id = 'fadeFx'; document.body.appendChild(d); return d; })();
    f.textContent = '...'; f.classList.add('on'); g.cine = true;
    setTimeout(() => { this.toCell(); if (me) me.hp = Math.min(me.hp, 45); try { g.weather.set('day'); } catch (e) { } f.textContent = 'بعدَ ساعات...'; }, 1400);
    setTimeout(() => { f.classList.remove('on'); g.cine = false; g.shake = 1.2; Audio.play('door', [CELL.x, 1, CELL.z]); g.ui.toast2 && g.ui.toast2('🔒 استيقظتَ في زنزانة... سلاحُكَ مصادَر. كلِّم رفيقَ الزنزانة'); }, 4200);
  };
  P.jailEnd = function () { this.S.jail = 0; this.save(); this.jailBars(false); if (this.cellMesh) this.cellMesh.forEach((c, i) => this.openCell(i)); this.g.ui.toast('🔓 البوّابة انفتحت — استعدتَ أغراضك وسلاحك'); };
  // ===== الجمهور =====
  P.mkCrowd = function (o) {
    const g = this.g, A = g.ambient; this.dropCrowd(); if (!A || !A.on) return; const LK = ['citizen', 'elder', 'woman', 'youth', 'pilgrim', 'elder2', 'woman', 'kid', 'citizen', 'youth', 'baker', 'vendor'];
    this.crowd = { L: [], o, t: 0, bT: 0 }; const [cx, cz] = o.at, n = o.n || 24;
    for (let i = 0; i < n; i++) { const x = cx + (Math.random() - 0.5) * (o.w || 24), z = cz + (Math.random() - 0.5) * (o.d || 8); const w = A.spawn(LK[i % LK.length], x, z, { name: 'من أهل المدينة', sp: 1, keep: true, pose: 'stand', seed: 8800 + i * 13 }); w.stroll = false; w.face(o.face[0] + (Math.random() - 0.5) * 6, o.face[1]); this.crowd.L.push(w); }
  };
  P.dropCrowd = function () { if (!this.crowd) return; for (const w of this.crowd.L) if (!w.dead) w.remove(); const A = this.g.ambient; if (A) A.walkers = A.walkers.filter(w => !w.dead); this.crowd = null; };
  P.tickCrowd = function (dt) {
    const C = this.crowd; if (!C) return; C.t += dt; for (const w of C.L) { if (w.dead) continue; if (Math.random() < dt * 0.35) w.c.wave = 2.2; if (Math.random() < dt * 0.5) w.c.talkT = Math.max(w.c.talkT || 0, 1.2); }
    if ((C.bT -= dt) <= 0) { C.bT = 0.35 + Math.random() * 0.4; const w = C.L[Math.floor(Math.random() * C.L.length)]; if (w && !w.dead && Audio.babble) Audio.babble([w.n.x, 1.6, w.n.z], 1.1 + Math.random(), 0.85 + Math.random() * 0.5, C.o.cheer ? 1.1 : 0.9); }
  };
  // ===== معسكر الجنرال في المقلع =====
  P.mkCamp = function () {
    const g = this.g, W = g.world; this.dropCamp(); const G = new THREE.Group(); g.scene.add(G); this.camp = { G, D: [] };
    const gy = (x, z) => { const h = W.ray(x, 4, z, 0, -1, 0, 20, 0, {}); return h ? 4 - h.t : 0; };
    for (const [k, x, z, yaw] of [['tank', 482, -52, 0.4], ['tank', 502, -54, -0.3], ['apc', 512, -42, 1.2], ['truck', 468, -40, -1.1]]) { const m = mkArmor(k), y = gy(x, z); m.position.set(x, y, z); m.rotation.y = yaw; G.add(m); const Dd = { x, z, fx: Math.sin(yaw), fz: Math.cos(yaw), hl: 3.5, hw: 1.6, y0: y, y1: y + 2.4, br: 4, ref: 'gcamp' }; if (W.dyn) W.dyn.push(Dd); this.camp.D.push(Dd); }
    const cl = new THREE.MeshStandardMaterial({ color: 0x5c5a40, roughness: 0.95 });
    for (const [x, z] of [[476, -60], [494, -62], [512, -58]]) { const t = new THREE.Mesh(new THREE.ConeGeometry(3, 3, 4), cl); t.position.set(x, gy(x, z) + 1.5, z); t.rotation.y = Math.PI / 4; t.castShadow = true; G.add(t); }
  };
  P.dropCamp = function () { if (!this.camp) return; this.g.scene.remove(this.camp.G); const W = this.g.world; if (W.dyn) W.dyn = W.dyn.filter(d => !this.camp.D.includes(d)); this.camp = null; };
  // ===== شاشة الشكر =====
  P.credits = function () {
    const el = document.createElement('div'); el.id = 'credits';
    el.style.cssText = 'position:fixed;inset:0;z-index:9999;background:radial-gradient(ellipse at center,#14100a 0%,#000 75%);color:#f0e6cc;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-family:inherit;direction:rtl;opacity:0;transition:opacity 2s;padding:20px;';
    el.innerHTML = `<div style="font-size:15px;letter-spacing:4px;color:#c8a24a">النهاية</div><div style="font-size:34px;font-weight:bold;margin:8px 0 14px">جبهة الرافدين</div>
      <div style="max-width:560px;line-height:1.9;font-size:15px;color:#d8ccb0">انتهتِ الحربُ، وبقيتِ المدنُ حرّة.<br>محلّةُ الجهاد، ومدينةُ الثلج، وسوقُ المجاهدين... كلُّها لأهلِها.<br>حمزةُ لم يعد. وأمُّهُ صارَ لها ابنٌ آخر.</div>
      <div style="margin-top:18px;font-size:13px;color:#a8987a;line-height:1.8">فكرة وإشراف: خالد التكريتي<br>شكراً لأنّك لعبت — العالم ما زال مفتوحاً: تجوّل، وتكلّم مع الناس، وعِش في مدينتك</div>
      <button style="margin-top:22px;padding:10px 26px;font-size:16px;border-radius:22px;border:1px solid #c8a24a;background:#2a2010;color:#f0e6cc">أكمِل اللعب</button>`;
    document.body.appendChild(el); requestAnimationFrame(() => el.style.opacity = '1'); this.g.cine = true;
    el.querySelector('button').onclick = () => { el.style.opacity = '0'; setTimeout(() => { el.remove(); this.g.cine = false; }, 1200); };
  };
  // ===== ربط الخطوات =====
  const en0 = P.enterN; P.enterN = function (st) {
    en0 && en0.call(this, st); const g = this.g, A = this.act, me = g.mp;
    if (st.jail) this.jailStart();
    if (st.cellOpen && this.cellMesh) this.cellMesh.forEach((c, i) => this.openCell(i));
    if (st.cellClose) { if (me && !(Math.abs(me.pos[0] - CELL.x) < 3.6 && me.pos[2] > CELL.z + 0.4)) this.toCell(); for (let i = 0; i < 4; i++) this.closeCell(i); }
    if (st.unjail) this.jailEnd();
    if (st.hurt && me && me.alive) { me.hp = Math.max(15, me.hp - st.hurt); g.shake = Math.min(3, (g.shake || 0) + 1.2); Audio.play('flesh', [me.pos[0], 1.4, me.pos[2]]); setTimeout(() => Audio.play('flesh', [me.pos[0], 1.4, me.pos[2]]), 900); }
    if (st.crowd) this.mkCrowd(st.crowd);
    if (st.sky) try { g.weather.set(st.sky); } catch (e) { }
    if (st.camp) this.mkCamp();
    if (st.atChase && A.chasePos) for (const e of st.atChase) { this.dropActor(e.id); const w = this.spawnActor(e.id, A.chasePos[0] + e.off[0], A.chasePos[1] + e.off[1], { free: true, lie: e.lie }); if (w) { w.home = null; A.own[e.id] = 1; if (me) w.face(me.pos[0], me.pos[2]); } }
    if (st.hamzaShot) { const w = this.actors.hamzaEnd; Audio.play('rifle', w ? [w.n.x, 1.4, w.n.z] : null); if (w) { w.lie = true; w.stop && w.stop(); } g.shake = Math.min(3, (g.shake || 0) + 0.8); }
    if (st.ending) { this.S.ended = true; this.save(); }
  };
  const cl0 = P.cleanN; P.cleanN = function (A) { cl0 && cl0.call(this, A); this.dropCrowd(); this.dropCamp(); };
  // بعد نهاية المهمّة
  P.onFinish = function (m) { if (m.id === 'fz6') setTimeout(() => this.credits(), 7000); };
  // كل إطار: السجن والجمهور
  const up0 = P.update; P.update = function (dt) {
    up0.call(this, dt); if (!this.on) return; const g = this.g, me = g.mp; this.tickCrowd(dt);
    if ((this.jT = (this.jT || 0) - dt) <= 0) { this.jT = 1;
      if (this.S.jail && me && me.alive && !g.cine) { if (!this.bars) { this.jailBars(true); for (let i = 0; i < 4; i++) if (!(this.act && this.act.steps[this.act.i] && this.act.steps[this.act.i].points)) this.closeCell(i); } if (!inPrison(me.pos[0], me.pos[2])) { this.toCell(); g.ui.toast('👮 أعادكَ الحرّاسُ إلى الزنزانة'); } }
      // تذكير بالمودّة
      if (this.S.done.rc12 && !this.S.done.fz1 && !this.act && (this.gwT = (this.gwT || 60) - 1) <= 0) { this.gwT = 240; const v = this.gw(); if (v < 100 && me && me.pos[2] > -200) g.ui.toast2 && g.ui.toast2('💚 مودّة أهل المدينة ' + v + '% — ساعِد أهلَ سوق المجاهدين (العلامات الصفراء) قبلَ المعركةِ الأخيرة'); }
    }
  };
  const st0 = P.start; P.start = function () { st0.call(this); if (this.S.jail) setTimeout(() => { if (this.on && this.S.jail) this.jailStart(true); }, 1500); };
}
