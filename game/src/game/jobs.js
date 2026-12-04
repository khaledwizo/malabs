// القسم 8 — الوظائف: تكسي، شرطي (دوريّة)، توصيل طلبيّات، وبيع السمك بالمدينة
// تكسي: سوق سيارة تكسي (مسروقة أو مشتراة) واضغط «🚕 عمل» — راكب يؤشّر لك، توصله، والأجرة حسب المسافة والسرعة وسلامة السيارة
// شرطي: بسيارة شرطة — مشتبه هارب على الخريطة، اصدمه أو أطلق على سيارته حتى تتعطّل
// توصيل: من مطعم الكورنيش أو الخبّاز — طلبيّات لبيوت بعيدة قبل ما يبرد الأكل (بأي وسيلة)
// السمك: أبو حيدر بالسوق يشتري صيد البحيرة بسعر أعلى
import * as THREE from 'three';
import { Walker } from './ambient.js';
import { Economy, fmtIQD, r250 } from './economy.js';
import { Audio } from '../core/audio.js';
import { Voices, voiceId } from '../core/voices.js';
import { lite } from '../core/voicekey.js';
import { Settings } from '../core/settings.js';
import { Input } from '../core/input.js';
import { FISH } from './tripdata.js';
import { FISHER } from './questdata.js';
import { JOB_PER, JOB_LINES, JOB_WHO } from './jobdata.js';

const KEY = 'rafidain.jobs.v1';
const pick = a => a[Math.floor(Math.random() * a.length)];
const $ = id => document.getElementById(id);

export class Jobs {
  constructor(g) { this.g = g; this.S = this.load(); this.on = false; this.job = null; this.walkers = []; }
  load() { try { return Object.assign({ taxi: 0, police: 0, deliv: 0, fish: 0, earned: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { taxi: 0, police: 0, deliv: 0, fish: 0, earned: 0 }; } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } }
  start() { this.on = true; this.ui(); }
  stop() { if (this.job) this.end(true); this.on = false; this.ui(); }
  say(group, pos) {
    const t = pick(JOB_LINES[group]), P = JOB_PER[JOB_WHO[group]], id = voiceId(P, t, false), me = this.g.mp;
    const d = pos && me ? Math.hypot(pos[0] - me.pos[0], pos[2] - me.pos[2]) : 2;
    if (Voices.has(id)) Voices.amb(id, Settings.volume * (Settings.talk ?? 0.9), () => { }, pos && d > 4 ? [pos[0], pos[2]] : null);
    this.g.ui.toast(`${P.name}: ${lite(t)}`);
  }
  pay(n, why) { const a = Economy.earn(n * 6); /* القسم 9: أجور الوظائف ×6 مع غلاء الأسعار */ this.S.earned += a; this.save(); Audio.play('buy'); this.g.ui.toast(`💰 +${fmtIQD(a)} — ${why}`); return a; }
  node(from, r0, r1) { const C = this.g.city; return C && C.node ? C.node({ pos: from }, r0, r1) : null; }
  // ===== زرّ العمل (يظهر بسيارة التكسي/الشرطة) =====
  canStart() {
    const V = this.g.drive; if (!V || V.dead) return null;
    if (V.type === 'taxi') return 'taxi'; if (V.police || V.type === 'police') return 'police'; return null;
  }
  toggle() { if (this.job) { this.end(false, 'أنهيتَ العمل'); return; } const k = this.canStart(); if (k === 'taxi') this.startTaxi(); else if (k === 'police') this.startPolice(); }
  ui() {
    let b = $('jobBtn'); if (!b) { b = document.createElement('div'); b.id = 'jobBtn'; document.body.appendChild(b); const go = e => { e.stopPropagation(); e.preventDefault(); this.toggle(); }; b.addEventListener('click', e => { if (Input.isTouch) return; go(e); }); b.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; Input.isTouch = true; go(e); }); /* الزر فوگ طبقة اللمس فاللمسة توصله هو مباشرة */ }
    let h = $('jobHud'); if (!h) { h = document.createElement('div'); h.id = 'jobHud'; document.body.appendChild(h); }
    const k = this.on && (this.job ? this.job.kind : this.canStart());
    // زرّ دائري على الجانب: ✓ تبدأ العمل (مع أيقونة نوعه) و ✗ تنهيه — بلا لوحات بنص الشاشة
    const lab = this.job ? 'x' : k === 'taxi' ? 't' : k === 'police' ? 'p' : '';
    if (b._l !== lab) { b._l = lab; b.innerHTML = lab === 'x' ? '<i>✕</i><small>إنهاء</small>' : lab ? `<i>✓</i><small>${lab === 't' ? '🚕 عمل' : '🚓 دوريّة'}</small>` : ''; b.classList.toggle('on', !!lab); b.classList.toggle('end', lab === 'x'); }
    const J = this.job; let txt = '';
    if (J && J.msg) { const k2 = J.msg.replace(/[0-9]+/g, ''); if (J.mk !== k2) { J.mk = k2; this.g.ui.toast('🧭 ' + J.msg); } }
    if (J && J.left != null) txt = `⏱ ${Math.max(0, Math.ceil(J.left))}`;
    if (h._t !== txt) { h._t = txt; h.textContent = txt; h.classList.toggle('on', !!txt); }
  }
  end(silent, why) {
    const J = this.job; if (!J) return; this.job = null;
    if (J.w && !J.w.dead) { const w = J.w; w.c.root.visible = true; if (J.inCar) { const V = this.g.drive || J.V; if (V) { w.n.x = V.x + 2; w.n.z = V.z; } } const n = this.node([w.n.x, 0, w.n.z], 15, 40); if (n) w.goTo(n[0], n[2]); setTimeout(() => w.remove(), 15000); this.walkers.push(w); }
    if (J.mark) this.g.scene.remove(J.mark);
    if (J.sus) { J.sus.wanted = false; }
    this.g.wps.clearQuest && this.g.wps.clearQuest();
    if (!silent) this.g.ui.toast(`${J.title}: ${why || 'انتهى'} — ربحتَ ${fmtIQD(J.earned || 0)}`);
    this.ui();
  }
  flag(J, x, y, z) {
    if (!J.mark) { const m = J.mark = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 4), new THREE.MeshBasicMaterial({ color: J.kind === 'police' ? 0xff3030 : 0xffd21e })); m.rotation.x = Math.PI; this.g.scene.add(m); }
    J.mark.position.set(x, y + Math.sin(performance.now() / 250) * 0.15, z); J.mark.rotation.y += 0.05;
  }
  // ===== التكسي =====
  startTaxi() { const V = this.g.drive; this.job = { kind: 'taxi', title: '🚕 تكسي', V, earned: 0, fares: 0, st: 'find', t: 0 }; this.nextFare(); this.g.ui.toast('🚕 بدأتَ عمل التكسي — اتبع العلامة الصفراء إلى الراكب'); }
  nextFare() {
    const J = this.job, me = this.g.mp, n = this.node(me.pos, 45, 160); if (!n) { this.end(false, 'لا يوجد ركّاب قريبون'); return; }
    const w = new Walker(this.g, pick(['citizen', 'youth', 'elder2', 'vendor']), n[0], n[2], { seed: 9000 + Math.floor(Math.random() * 900) });
    J.w = w; J.st = 'pick'; J.at = n; J.msg = 'اذهب إلى الراكب وتوقّف قربه'; J.left = 90; J.inCar = false;
  }
  updTaxi(dt) {
    const J = this.job, g = this.g, V = g.drive, me = g.mp;
    if (!V || V.dead || V !== J.V) { if (J.inCar) this.say('taxiCrash', me.pos); this.end(false, 'تركتَ سيارة التكسي'); return; }
    if (J.w && !J.inCar) J.w.update(dt, g.camera);
    if (J.st === 'pick') {
      const w = J.w, d = Math.hypot(V.x - w.n.x, V.z - w.n.z); this.flag(J, w.n.x, 2.6, w.n.z); g.wps.setQuest(w.n.x, w.n.z, 'الراكب');
      if (d < 25 && !J.hailed) { J.hailed = true; w.face(V.x, V.z); this.say('taxiHail', [w.n.x, 0, w.n.z]); }
      if (d < 7 && Math.abs(V.speed) < 2) {
        J.inCar = true; w.c.root.visible = false; J.hp0 = V.hp; Audio.play('lock', [V.x, 1, V.z]);
        const dst = this.node([V.x, 0, V.z], 140, 420) || this.node([V.x, 0, V.z], 80, 260); if (!dst) { this.end(false, 'تعذّر إيجاد وجهة'); return; }
        J.dst = dst; J.dist = Math.hypot(dst[0] - V.x, dst[2] - V.z); J.left = Math.round(J.dist / 7 + 25); J.st = 'drive'; J.msg = `أوصل الراكب — ${Math.round(J.dist)} م`; this.say('taxiIn', [V.x, 0, V.z]);
      }
    } else if (J.st === 'drive') {
      const [x, , z] = J.dst, d = Math.hypot(V.x - x, V.z - z); this.flag(J, x, 2.6, z); g.wps.setQuest(x, z, 'وجهة الراكب'); J.msg = `أوصل الراكب — ${Math.round(d)} م`;
      if (J.hp0 - V.hp > 35) { this.say('taxiCrash', [V.x, 0, V.z]); J.st = 'find'; J.inCar = false; const w = J.w; w.c.root.visible = true; w.n.x = V.x + 2.2; w.n.z = V.z; const n = this.node([w.n.x, 0, w.n.z], 15, 40); if (n) w.goTo(n[0], n[2]); setTimeout(() => w.remove(), 15000); J.w = null; J.left = null; setTimeout(() => this.job === J && this.nextFare(), 2500); return; }
      if (d < 9 && Math.abs(V.speed) < 2.5) {
        const base = 6000 + J.dist * 55, fast = J.left > 15, dmg = Math.max(0, J.hp0 - V.hp), tip = fast ? base * 0.35 : 0, fare = r250(Math.max(2500, base + tip - dmg * 120));
        this.say(fast ? 'taxiFast' : 'taxiSlow', [x, 0, z]); J.earned += this.pay(fare, 'أجرة التكسي'); J.fares++; this.S.taxi++; this.save(); g.body && g.body.gain && g.body.gain('stamina', 0);
        const w = J.w; J.inCar = false; w.c.root.visible = true; w.n.x = V.x + 2.2; w.n.z = V.z; const n = this.node([w.n.x, 0, w.n.z], 10, 35); if (n) w.goTo(n[0], n[2]); setTimeout(() => w.remove(), 20000); this.walkers.push(w); J.w = null;
        if (J.fares % 5 === 0) J.earned += this.pay(25000, `مكافأة ${J.fares} رحلات متتالية`);
        J.st = 'wait'; J.left = null; J.msg = 'تنتظر راكباً جديداً…'; setTimeout(() => this.job === J && this.nextFare(), 3000);
      }
    }
    if (J.left != null) { J.left -= dt; if (J.left <= 0) { if (J.inCar) this.say('taxiSlow', [V.x, 0, V.z]); this.end(false, J.inCar ? 'غضب الراكب من التأخير ونزل' : 'ذهب الراكب'); } }
  }
  // ===== الشرطي =====
  startPolice() {
    const C = this.g.city; if (!C || C.stars > 0) { this.g.ui.toast('لا يمكنكَ العمل والشرطة تطاردك!'); return; }
    this.job = { kind: 'police', title: '🚓 دوريّة', V: this.g.drive, earned: 0, n: 0 }; this.nextSuspect();
  }
  nextSuspect() {
    const J = this.job, C = this.g.city, V = this.g.drive; let best = null, bd = 1e9;
    for (const c of C.cars) { const d = Math.hypot(c.V.x - V.x, c.V.z - V.z); if (!c.V.dead && !c.V.police && d > 40 && d < bd) { bd = d; best = c; } }
    if (!best) { this.end(false, 'لا يوجد مشتبهون الآن'); return; }
    J.sus = best; best.wanted = true; J.hp0 = best.V.hp; J.left = 150; J.msg = 'المشتبه هارب — اصدمه أو عطّل سيارته'; this.say('radioCall', null);
  }
  updPolice(dt) {
    const J = this.job, g = this.g, V = g.drive, C = g.city;
    if (!V || V.dead || V !== J.V) { this.end(false, 'تركتَ سيارة الشرطة'); return; }
    V.siren = true; const s = J.sus; if (!s) return; const S = s.V;
    if (S.dead || S.hp < S.maxHp * 0.45 || (S.npc === false && S !== V)) {
      const r = r250(20000 + J.n * 5000); J.n++; this.S.police++; this.save(); J.earned += this.pay(r, 'القبض على المشتبه'); this.say('radioDone', null); if (C.rep) C.rep(3, 'خدمتَ الأمن');
      s.wanted = false; S.speed = 0; if (!S.dead) { S.locked = true; setTimeout(() => { const i = C.cars.indexOf(s); if (i >= 0 && !S.dead) { C.cars.splice(i, 1); g.vehicles.remove(S); } }, 6000); }
      J.sus = null; J.msg = 'ابحث عن مشتبه جديد…'; J.left = null; setTimeout(() => this.job === J && this.nextSuspect(), 4000); return;
    }
    this.flag(J, S.x, S.y + 3.2, S.z); g.wps.setQuest(S.x, S.z, 'المشتبه');
    const d = Math.hypot(S.x - V.x, S.z - V.z); J.msg = `المشتبه على بُعد ${Math.round(d)} م — اصدمه أو عطّل سيارته`;
    J.left -= dt; if (J.left <= 0 || d > 400) { s.wanted = false; this.end(false, 'هرب المشتبه'); }
  }
  // ===== التوصيل =====
  deliverStart(p) {
    const me = this.g.mp, n = 1 + Math.floor(Math.random() * 3), L = [];
    for (let i = 0; i < n; i++) { const a = this.node(i ? L[i - 1] : me.pos, 50, 220); if (a) L.push(a); }
    if (!L.length) return this.g.ui.toast('لا توجد طلبيّات الآن');
    this.job = { kind: 'deliv', title: '📦 توصيل', orders: L, i: 0, earned: 0, left: 60 + L.length * 45, msg: '' }; this.say('deliverGive', me.pos); this.ui();
  }
  updDeliv(dt) {
    const J = this.job, g = this.g, me = g.mp, o = J.orders[J.i], V = g.drive; if (!o) return;
    this.flag(J, o[0], 2.6, o[2]); g.wps.setQuest(o[0], o[2], 'الطلبيّة ' + (J.i + 1));
    const d = Math.hypot(me.pos[0] - o[0], me.pos[2] - o[2]); J.msg = `الطلبيّة ${J.i + 1}/${J.orders.length} — ${Math.round(d)} م`;
    if (d < (V ? 7 : 3) && (!V || Math.abs(V.speed) < 2)) {
      const pr = r250(5000 + Math.min(40, J.left) * 300); J.earned += this.pay(pr, 'توصيل الطلبيّة'); this.say('deliverThanks', [o[0], 0, o[2]]); J.i++; this.S.deliv++; this.save();
      if (J.i >= J.orders.length) { if (J.orders.length > 1) J.earned += this.pay(5000 * J.orders.length, 'أوصلتَ كلّ الطلبيّات'); this.end(false, 'أكملتَ التوصيل'); return; }
    }
    J.left -= dt; if (J.left <= 0) this.end(false, 'برد الأكل! تأخّرتَ');
  }
  // ===== التفاعل (أبو حيدر والمطاعم) =====
  interact(me) {
    if (!this.on) return null; const g = this.g;
    const c = g.civs && g.civs[FISHER], fish = g.trip && g.trip.S.fish;
    if (c && c.here && fish && fish.length && Math.hypot(c.n.x - me.pos[0], c.n.z - me.pos[2]) < 2.8) return { label: `🐟 بِع صيدك لأبي حيدر (${fish.length})`, fn: () => this.sellFish() };
    return null;
  }
  // يُضاف بقائمة المطعم: «خذ طلبيّات للتوصيل»
  deliverItem(p) { return this.job ? null : { icon: '📦', label: 'اعمل موصّلاً: خُذ طلبيّات', price: 'أجر', fn: () => { this.deliverStart(p); return false; } }; }
  sellFish() {
    const T = this.g.trip, L = T.S.fish; let sum = 0; for (const f of L) { const F = FISH.find(x => x.id === f.id); sum += F ? F.kg * f.w * 1.5 : 0; } sum = r250(sum);
    this.say('fishSell', this.g.mp.pos);
    T.menu('أبو حيدر الصيّاد', `يشتري بسعر أعلى من سوق البحيرة (×1.5) — معك ${L.length}`, [{ icon: '💰', label: 'بِع كلَّ الصيد', price: sum, fn: () => { T.S.fish = []; T.save(); this.S.fish++; this.save(); this.pay(sum, 'بيع السمك لأبي حيدر'); } }]);
  }
  update(dt) {
    if (!this.on) return; this.walkers = (this.walkers || []).filter(w => !w.dead); for (const w of this.walkers) w.update(dt, this.g.camera);
    if (Input.take && Input.take('job')) this.toggle();
    const J = this.job; if (J) { if (J.kind === 'taxi') this.updTaxi(dt); else if (J.kind === 'police') this.updPolice(dt); else if (J.kind === 'deliv') this.updDeliv(dt); }
    if ((this.uiT = (this.uiT || 0) - dt) <= 0) { this.uiT = 0.25; this.ui(); }
  }
}
