// القسم 9 — الأملاك: 8 مصالح (بسطة ← محل ← توسعة، عمّال، أرباح تتجمّع بالصندوق، مصاريف) و4 بيوت (فارغ/مؤثّث/فاخر، إيجار أو سكن)
// لكل ملك لوحة «للبيع» جنب بابه — تفاعل معها للشراء والإدارة. الأغلى ينفتح بالتقدّم بالقصة (نسبة التختيم)
import * as THREE from 'three';
import { Economy, fmtIQD, r250 } from './economy.js';
import { Progress } from './progress.js';
import { Audio } from '../core/audio.js';

const KEY = 'rafidain.props.v1';
const MIN = 60000;
// المصالح: [المعرّف، الاسم، نوع POI أو إحداثيات، السعر، الدخل بالدقيقة، نسبة التختيم المطلوبة]
const BIZ = [
  { id: 'teaStall', name: 'بسطة شاي بالسوق', poi: 'tea', price: 50e6, inc: 400000, need: 0 },
  { id: 'bakery', name: 'مخبز أبي رسول', poi: 'bread', price: 90e6, inc: 700000, need: 0 },
  { id: 'cornRest', name: 'مطعم الكورنيش', at: [100, 8], price: 160e6, inc: 1200000, need: 0 },
  { id: 'clothes', name: 'محل أزياء الرافدين', at: [176, 8], price: 140e6, inc: 1000000, need: 5 },
  { id: 'garage', name: 'كراج أبي جاسم', at: [129, 8], price: 220e6, inc: 1600000, need: 8 },
  { id: 'fuel', name: 'محطة الوقود', at: [359, -13], price: 380e6, inc: 2800000, need: 15 },
  { id: 'roadRest', name: 'مطعم الطريق', at: [409, 32], price: 300e6, inc: 2200000, need: 12 },
  { id: 'fishMkt', name: 'سوق السمك بالبحيرة', at: [682, 32], price: 500e6, inc: 3600000, need: 20 },
];
// البيوت: سعر فارغ، والتأثيث بمستويين
const HOUSE = [
  { id: 'h1', name: 'بيت قديم بالمحلّة', door: 2, price: 150e6, rent: 600000, need: 0 },
  { id: 'h2', name: 'بيت الشناشيل', door: 9, price: 260e6, rent: 1000000, need: 6 },
  { id: 'h3', name: 'بيت الحوش الكبير', door: 16, price: 420e6, rent: 1500000, need: 14 },
  { id: 'suite', name: 'جناح بفندق دجلة', at: [113, 8.5], price: 900e6, rent: 3200000, need: 25 },
  // هديّة القصة: بعد «فجر المدينة» (القسم 12) يصير بيت الوكيل المحرَّر بيتك مجّاناً
  { id: 'hdc', name: 'بيت الوكيل المحرَّر', at: [-296.2, -32.4], price: 0, rent: 900000, need: 0, story: 'dc14' },
];
const FURN = [['فارغ', 0], ['مؤثّث', 0.35], ['فاخر', 0.9]];
const LVL = ['بسطة', 'محل', 'محل موسّع'];

export class Properties {
  constructor(g) { this.g = g; this.S = this.load(); this.on = false; this.list = []; }
  load() { try { return Object.assign({ own: {}, t: Date.now() }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { own: {}, t: Date.now() }; } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } }
  get count() { return Object.keys(this.S.own).length; }
  start() {
    const g = this.g, P = (g.info && g.info.pois) || []; this.on = true; this.list = [];
    for (const b of BIZ) { let at = b.at; if (!at) { const p = P.find(p => p.kind === b.poi); if (p) at = [p.x, p.z]; } if (at) this.list.push({ ...b, biz: true, x: at[0] + 2.2, z: at[1] + 1.4 }); }
    if (g.houseDoors && !g.houseDoors.list) g.houseDoors.build(); const D = g.houseDoors && g.houseDoors.list;
    const dk = (() => { try { return JSON.parse(localStorage.getItem('rafidain.dark.v1') || '{}').done || {}; } catch (e) { return {}; } })();
    for (const h of HOUSE) { if (h.story && !dk[h.story] && !this.S.own[h.id]) continue; let x, z; if (h.at) [x, z] = [h.at[0] + 2.2, h.at[1] + 1.4]; else if (D && D[h.door % D.length]) { const d = D[h.door % D.length]; x = d.x + d.nx * 1.2 - d.nz * 1.3; z = d.z + d.nz * 1.2 + d.nx * 1.3; } else continue; this.list.push({ ...h, house: true, x, z }); }
    this.build(); this.accrue(); this.pois();
  }
  stop() { this.on = false; if (this.grp) { this.g.scene.remove(this.grp); this.grp = null; } }
  // لوحة «للبيع» أو «ملكك»
  build() {
    if (this.grp) this.g.scene.remove(this.grp); const grp = this.grp = new THREE.Group(); this.g.scene.add(grp);
    const pole = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.6, metalness: 0.4 });
    for (const p of this.list) {
      const g = new THREE.Group(); g.position.set(p.x, 0, p.z); grp.add(g);
      const m1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), pole); m1.position.y = 0.75; g.add(m1);
      const c = document.createElement('canvas'); c.width = 256; c.height = 128; p.cv = c; p.tex = new THREE.CanvasTexture(c); p.tex.colorSpace = THREE.SRGBColorSpace;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.03), [pole, pole, pole, pole, new THREE.MeshStandardMaterial({ map: p.tex, roughness: 0.7 }), new THREE.MeshStandardMaterial({ map: p.tex, roughness: 0.7 })]);
      b.position.y = 1.55; g.add(b); p.board = b; this.paint(p);
    }
  }
  paint(p) {
    const own = this.S.own[p.id], x = p.cv.getContext('2d');
    x.fillStyle = own ? '#1f5a2c' : '#a01c1c'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(6, 6, 244, 116);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = "800 44px 'Cairo', sans-serif"; x.fillText(own ? 'ملكك' : 'للبيع', 128, 58);
    x.font = "700 22px 'Cairo', sans-serif"; x.fillText(own ? p.name.slice(0, 18) : fmtIQD(p.price).replace(' د.ع', ''), 128, 98); p.tex.needsUpdate = true;
  }
  pois() {
    const P = this.g.info && this.g.info.pois; if (!P) return;
    for (let i = P.length - 1; i >= 0; i--) if (P[i].kind === 'prop' || P[i].kind === 'propOwn') P.splice(i, 1);
    for (const p of this.list) P.push({ kind: this.S.own[p.id] ? 'propOwn' : 'prop', name: p.name, x: p.x, z: p.z });
  }
  // الأرباح تتجمّع بالصندوق (حتى ساعة واحدة كحدّ أقصى) — المصاريف 12% تُخصم تلقائياً
  income(p, o) { if (p.biz) return p.inc * [1, 1.8, 2.8][o.lvl || 0] * (1 + 0.35 * (o.workers || 0)) * 0.88; return o.rent ? p.rent * [0.4, 1, 1.8][o.furn || 0] * 0.9 : 0; }
  accrue() {
    const now = Date.now(), dt = Math.min(now - (this.S.t || now), 6 * 3600e3) / MIN; this.S.t = now;
    for (const p of this.list) { const o = this.S.own[p.id]; if (!o) continue; o.till = Math.min((o.till || 0) + this.income(p, o) * dt, this.income(p, o) * 60); }
    this.save();
  }
  near(me) { return this.list.find(p => Math.hypot(me.pos[0] - p.x, me.pos[2] - p.z) < 1.9 && Math.abs(me.pos[1]) < 3); }
  interact(me) {
    if (!this.on || this.g.drive) return null; const p = this.near(me); if (!p) return null; const o = this.S.own[p.id];
    return { label: o ? `🏠 ${p.name}: إدارة الملك` : `🏷️ ${p.name} للبيع — ${fmtIQD(p.price)}`, fn: () => this.open(p) };
  }
  menu(t, s, items) { this.g.trip.menu(t, s, items); }
  grantFree(id) { if (this.S.own[id]) return; const h = HOUSE.find(h => h.id === id); if (!h) return; this.S.own[id] = { lvl: 0, workers: 0, furn: 1, rent: false, till: 0 }; this.save(); if (this.on) { this.stop(); this.start(); } Progress.mark('props', id); this.g.ui.toast('🏠 صار «' + h.name + '» ملكك — مؤثّث ومجّاني'); }
  pay(n) { if (!Economy.spend(n)) { this.g.ui.toast('ليسَ معكَ مالٌ يكفي'); Audio.play('dry'); return false; } Audio.play('buy'); return true; }
  open(p) {
    this.accrue(); const o = this.S.own[p.id], pct = Progress.pct();
    if (!o) {
      if (pct < p.need) return this.menu(p.name, `مقفل: يحتاج ${p.need}% من نسبة التختيم (أنتَ ${pct}%) — أغلى الأملاك تنفتح بالتقدّم بالقصة`, [{ icon: '🔒', label: 'حسناً', fn: () => false }]);
      return this.menu(p.name, p.biz ? `مصلحة تدرّ ${fmtIQD(r250(p.inc))} بالدقيقة تقريباً قبل المصاريف، تتجمّع بالصندوق حتى ساعة` : `بيت فارغ — أثّثه لتسكنه أو تؤجّره بـ${fmtIQD(r250(p.rent))} بالدقيقة`,
        [{ icon: '🖊️', label: 'اشترِ الملك', price: p.price, fn: () => { if (!this.pay(p.price)) return true; this.S.own[p.id] = { lvl: 0, workers: 0, furn: 0, rent: false, till: 0 }; this.save(); this.paint(p); this.pois(); Progress.mark('props', p.id); this.g.ui.toast(`🎉 صار «${p.name}» ملكك!`); this.g.ach && this.g.ach.check(); return false; } }]);
    }
    const inc = r250(this.income(p, o)), till = r250(o.till || 0), items = [];
    items.push({ icon: '💰', label: `اجمع الأرباح`, price: till, fn: () => { if (!till) return true; Economy.earn(till); o.till = 0; this.save(); Audio.play('buy'); this.g.ui.toast(`💰 جمعتَ ${fmtIQD(till)} من «${p.name}»`); this.open(p); return true; } });
    if (p.biz) {
      if ((o.lvl || 0) < 2) { const c = r250(p.price * (o.lvl ? 0.8 : 0.5)); items.push({ icon: '🏗️', label: `طوّر إلى ${LVL[(o.lvl || 0) + 1]}`, price: c, fn: () => { if (!this.pay(c)) return true; o.lvl = (o.lvl || 0) + 1; this.save(); this.open(p); return true; } }); }
      if ((o.workers || 0) < 3) { const c = r250(p.price * 0.08); items.push({ icon: '👷', label: `وظّف عاملاً (${o.workers || 0}/3)`, price: c, fn: () => { if (!this.pay(c)) return true; o.workers = (o.workers || 0) + 1; this.save(); this.open(p); return true; } }); }
    } else {
      if ((o.furn || 0) < 2) { const c = r250(p.price * FURN[(o.furn || 0) + 1][1]); items.push({ icon: '🛋️', label: `أثّث: ${FURN[(o.furn || 0) + 1][0]}`, price: c, fn: () => { if (!this.pay(c)) return true; o.furn = (o.furn || 0) + 1; this.save(); this.open(p); return true; } }); }
      if (o.furn) items.push({ icon: o.rent ? '🔑' : '📄', label: o.rent ? 'أوقِف الإيجار وعُد للسكن' : 'أجّره للسكّان', price: o.rent ? 0 : 'دخل', fn: () => { o.rent = !o.rent; this.save(); this.open(p); return true; } });
      if (o.furn && !o.rent) items.push({ icon: '🛏️', label: 'استرح في بيتك (صحة وتحمّل كاملان)', price: 0, fn: () => { const me = this.g.mp, B = this.g.body; if (me) me.hp = me.maxHp; if (B) { B.S.stamina = 100; B.save(); } this.g.ui.toast('😴 ارتحتَ في بيتك'); return false; } });
    }
    const sell = r250(p.price * 0.6); items.push({ icon: '🏷️', label: 'بِع الملك (60% من سعره)', price: sell, fn: () => { delete this.S.own[p.id]; this.save(); Economy.earn(sell + till); this.paint(p); this.pois(); this.g.ui.toast(`بعتَ «${p.name}»`); return false; } });
    this.menu(p.name, `${p.biz ? LVL[o.lvl || 0] + ' · عمّال ' + (o.workers || 0) : 'بيت ' + FURN[o.furn || 0][0] + (o.rent ? ' · مؤجَّر' : '')} · الدخل ${fmtIQD(inc)}/دقيقة بعد المصاريف`, items);
  }
  update(dt) { if (!this.on) return; if ((this.aT = (this.aT || 0) - dt) <= 0) { this.aT = 20; this.accrue(); } }
}
