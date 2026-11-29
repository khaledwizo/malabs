// القسم 9 — الإنجازات والمقتنيات
// 40 مسبحة ذهبية مخبّأة بأنحاء المدينة (السوق، أبو نؤاس، الطريق، البحيرة، القرية) — كل وحدة 250 ألف، ومكافآت عند 10/20/30/40
// 24 إنجازاً تُفحص من إحصاءات اللعب الموجودة (المال، المهام، الوظائف، السرقة، الزومبي، الأملاك…)
import * as THREE from 'three';
import { Economy, fmtIQD } from './economy.js';
import { Progress } from './progress.js';
import { Audio } from '../core/audio.js';

const KEY = 'rafidain.ach.v1';
const jget = k => { try { return JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) { return {}; } };
const COLL_N = 40, COLL_STEP = { 10: 2e6, 20: 5e6, 30: 10e6, 40: 25e6 };

// [المعرّف، الاسم، الوصف، المكافأة، دالة الفحص (A = مصادر الإحصاء)]
export const ACH = [
  ['m1', 'أوّل مليون', 'اجمع مليون دينار', 250000, A => A.money >= 1e6],
  ['m100', 'تاجر السوق', 'اجمع 100 مليون دينار', 2e6, A => A.money >= 1e8],
  ['m1b', 'مليارديرُ الرافدين', 'اجمع مليار دينار', 20e6, A => A.money >= 1e9],
  ['q1', 'ابنُ الحارة', 'أنجز أوّل مهمّة', 250000, A => A.quests >= 1],
  ['q10', 'يدُ العون', 'أنجز 10 مهام', 1e6, A => A.quests >= 10],
  ['q30', 'سندُ الناس', 'أنجز 30 مهمّة', 5e6, A => A.quests >= 30],
  ['city8', 'حامي المدينة', 'أنجز مهام المدينة الثماني', 8e6, A => A.cityQ >= 8],
  ['taxi10', 'سائقُ الأجرة', 'أوصل 10 ركّاب بالتكسي', 1e6, A => A.taxi >= 10],
  ['taxi50', 'أسطورةُ الشارع', 'أوصل 50 راكباً', 5e6, A => A.taxi >= 50],
  ['cop5', 'رجلُ الدوريّة', 'اقبض على 5 مشتبهين', 2e6, A => A.police >= 5],
  ['deliv10', 'الموصِّل السريع', 'أوصل 10 طلبيّات', 1e6, A => A.deliv >= 10],
  ['fish5', 'صديقُ الصيّادين', 'بِع صيدك لأبي حيدر 5 مرّات', 1e6, A => A.fish >= 5],
  ['steal1', 'سرقةُ أوّل سيّارة', 'اسحب سائقاً واسرق سيّارته', 250000, A => A.thefts >= 1],
  ['steal20', 'لصُّ السيّارات', 'اسرق 20 سيّارة', 2e6, A => A.thefts >= 20],
  ['stars5', 'المطلوبُ الأوّل', 'وصلتَ إلى 5 نجوم', 1e6, A => A.maxStars >= 5],
  ['repHi', 'محبوبُ المدينة', 'سمعة +50 أو أعلى', 3e6, A => A.rep >= 50],
  ['z5', 'صامدٌ في الليل', 'اصمد حتّى الموجة 5 بطور الزومبي', 2e6, A => A.zWave >= 5],
  ['z10', 'قاهرُ الموتى', 'انجُ من الموجات العشر', 10e6, A => A.zWave >= 10 && A.zWin],
  ['own1', 'صاحبُ ملك', 'اشترِ أوّل ملك', 1e6, A => A.props >= 1],
  ['own6', 'إمبراطوريّةٌ صغيرة', 'امتلك 6 أملاك', 10e6, A => A.props >= 6],
  ['coll10', 'جامعُ المسابح', 'اجمع 10 مسابح ذهبيّة', 0, A => A.coll >= 10],
  ['coll40', 'كنزُ الرافدين', 'اجمع المسابح الأربعين كلّها', 0, A => A.coll >= COLL_N],
  ['gym', 'ابنُ النادي', 'تمرّن 50 مرّة ناجحة بالنادي', 1e6, A => A.gym >= 50],
  ['look', 'وجهٌ جديد', 'غيّر لبسك أو حلاقتك', 250000, A => A.looks >= 1],
];

export class Achievements {
  constructor(g) { this.g = g; this.S = Object.assign({ got: {}, coll: {}, maxStars: 0 }, jget(KEY)); this.on = false; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } }
  get collN() { return Object.keys(this.S.coll).length; }
  stats() {
    const g = this.g, Q = jget('rafidain.quests.v1').done || {}, J = (g.jobs && g.jobs.S) || {}, C = (g.city && g.city.S) || {}, Z = jget('rafidain.zombie.v1');
    const cityIds = ['cAmbulance', 'cFish', 'cQuarry', 'cWedding', 'cParking', 'cGas', 'cPoachers', 'cBus'];
    if (g.city && g.city.stars > this.S.maxStars) { this.S.maxStars = g.city.stars; this.save(); }
    const L = g.services ? g.services.S.looks : {};
    return { money: Economy.W.money, quests: Object.keys(Q).length, cityQ: cityIds.filter(i => Q[i]).length, taxi: J.taxi || 0, police: J.police || 0, deliv: J.deliv || 0, fish: J.fish || 0,
      thefts: C.thefts || 0, rep: C.rep || 0, maxStars: this.S.maxStars, zWave: Z.best || 0, zWin: !!Z.win, props: g.props ? g.props.count : 0, coll: this.collN,
      gym: g.services ? g.services.S.gymXp : 0, looks: Object.values(L || {}).some(l => l && Object.keys(l).length) ? 1 : 0 };
  }
  check() {
    const A = this.stats(); let any = false;
    for (const [id, name, , reward, f] of ACH) if (!this.S.got[id] && f(A)) { this.S.got[id] = Date.now(); any = true; const got = reward ? Economy.earn(reward) : 0; this.g.ui.toast2 ? this.g.ui.toast2(`🏆 إنجاز: ${name}${got ? ' — +' + fmtIQD(got) : ''}`) : this.g.ui.toast(`🏆 ${name}`); Audio.play('questDone'); }
    // الوظائف بنسبة التختيم
    for (const k of ['taxi', 'police', 'deliv', 'fish']) if (A[k] > 0) Progress.mark('jobs', k);
    if (any) this.save();
  }
  // ===== المسابح الذهبية =====
  start() {
    this.on = true; const w = this.g.world, N = ((w.nav && w.nav.nodes) || []).filter(n => Math.abs(n[1]) < 6);
    if (!N.length) return;
    // اختيار حتمي متباعد (≥ 22م) — نفس الأماكن لكل اللاعبين
    let s = 1234567; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, pts = [];
    for (let tries = 0; tries < 6000 && pts.length < COLL_N; tries++) { const n = N[Math.floor(rnd() * N.length)]; if (pts.every(p => Math.hypot(p[0] - n[0], p[2] - n[2]) > 22)) pts.push(n); }
    this.pts = pts.map((n, i) => ({ id: 'b' + i, x: n[0], y: n[1], z: n[2] }));
    const grp = this.grp = new THREE.Group(); this.g.scene.add(grp);
    const bead = new THREE.SphereGeometry(0.035, 8, 6), mat = new THREE.MeshStandardMaterial({ color: 0xffc83a, emissive: 0x7a4a00, emissiveIntensity: 0.9, metalness: 0.8, roughness: 0.25 }), tas = new THREE.ConeGeometry(0.04, 0.12, 8);
    for (const p of this.pts) {
      if (this.S.coll[p.id]) continue; const g = new THREE.Group(); g.position.set(p.x, p.y + 0.9, p.z);
      for (let k = 0; k < 33; k++) { const a = k / 33 * Math.PI * 2, b = new THREE.Mesh(bead, mat); b.position.set(Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0); g.add(b); }
      const t = new THREE.Mesh(tas, mat); t.position.set(0, -0.26, 0); t.rotation.z = Math.PI; g.add(t);
      grp.add(g); p.m = g;
    }
  }
  stop() { this.on = false; if (this.grp) { this.g.scene.remove(this.grp); this.grp = null; } }
  update(dt) {
    if (!this.on) return; const me = this.g.mp;
    if ((this.cT = (this.cT || 0) - dt) <= 0) { this.cT = 3; this.check(); }
    if (!me || !this.pts) return; const t = performance.now() / 1000;
    for (const p of this.pts) {
      if (!p.m) continue; p.m.rotation.y = t * 1.6; p.m.position.y = p.y + 0.9 + Math.sin(t * 2 + p.x) * 0.08;
      if (Math.hypot(me.pos[0] - p.x, me.pos[2] - p.z) < 1.3 && Math.abs(me.pos[1] - p.y) < 2.2) {
        this.grp.remove(p.m); p.m = null; this.S.coll[p.id] = 1; this.save(); Progress.mark('coll', p.id);
        const n = this.collN, bonus = COLL_STEP[n] || 0, got = Economy.earn(250000 + bonus); Audio.play('questDone');
        this.g.ui.toast2 ? this.g.ui.toast2(`📿 مسبحة ذهبيّة ${n}/${COLL_N} — +${fmtIQD(got)}${bonus ? ' (مكافأة المجموعة)' : ''}`) : this.g.ui.toast(`📿 ${n}/${COLL_N}`);
      }
    }
  }
  rows() { const A = this.stats(); return ACH.map(([id, name, desc, reward]) => ({ id, name, desc, reward, got: !!this.S.got[id] })); }
}
