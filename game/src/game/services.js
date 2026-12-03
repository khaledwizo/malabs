// القسم 8 — المحلات: الأكل من المطاعم والبسطات، محل الأزياء (ومعه التنكّر)، الحلاق، ونادي الحديد
// كل شي بالفلوس (مضاعفات 250)، والشكل ينحفظ ويطلع على شخصيتك بطور القصة
import { Economy, fmtIQD } from './economy.js';
import { Audio } from '../core/audio.js';
import { dressModel } from './chars.js';
import { CHARS } from './chardefs.js';

const KEY = 'rafidain.look.v1';
const R = 3.4;
// قوائم الأكل حسب نوع المكان: [الاسم، السعر، الشبع، الدهون، الأيقونة]
const FOOD = {
  food2: [['كباب بالصمّون', 6000, 45, 0.03, '🍢'], ['تكّة دجاج', 7000, 40, 0.02, '🍗'], ['سمك مسگوف (حصّة)', 12000, 55, 0.025, '🐟'], ['بقلاوة', 3000, 12, 0.03, '🍯']],
  food: [['صحن لبلبي', 1500, 30, 0.02, '🥣'], ['باقلاء بالدهن', 2500, 38, 0.03, '🫘']],
  bread: [['صمّونة حارّة', 500, 12, 0.01, '🥖'], ['كاهي وقيمر', 3000, 35, 0.04, '🥐'], ['كعك بالسمسم', 1000, 10, 0.01, '🍪']],
  sweets: [['بقلاوة (ربع كيلو)', 5000, 15, 0.04, '🍯'], ['زلابية', 3000, 12, 0.03, '🍩'], ['منّ وسلوى', 8000, 10, 0.02, '🍬'], ['كنافة', 6000, 20, 0.04, '🧁']],
  market: [['ماء بارد', 500, 3, 0, '💧'], ['معجّنات', 2000, 18, 0.02, '🥐'], ['شيبس وعصير', 2500, 12, 0.03, '🥤']],
  tea: [['استكان شاي', 500, 6, 0.002, '☕'], ['قهوة عربية', 1000, 4, 0, '☕'], ['عصير رمّان', 2000, 10, 0.004, '🧃']],
};
const COLORS = [['أسود', '#1b1c20'], ['رمادي فحمي', '#3c3f46'], ['كحلي', '#1f2c4a'], ['زيتوني', '#4f5a36'], ['بنّي', '#5a3e28'], ['بيج', '#b8a17c'], ['عنّابي', '#6a1c26'], ['أبيض', '#e8e6e0'], ['أزرق جينز', '#33476a'], ['خاكي', '#8a7a52']];
const HAIR = [['أسود', '#120c09'], ['بنّي غامق', '#3a2414'], ['شيب خفيف', '#6a625a'], ['أشقر محروق', '#8a6a3a']];
const FACE = [['كما هو', 'keep', 0], ['حلاقة ناعمة', 'clean', 3000], ['لحية خفيفة', 'stubble', 3000], ['لحية كاملة', 'beard', 5000], ['شارب فقط', 'mustache', 3000]];

export class Services {
  constructor(g) { this.g = g; this.S = this.load(); this.on = false; }
  load() { try { return Object.assign({ looks: {}, gymXp: 0, outfits: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { looks: {}, gymXp: 0, outfits: 0 }; } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } }
  start() { this.on = true; const IN = this.g.interiors; this.pois = ((this.g.info && this.g.info.pois) || []).filter(p => ['food', 'food2', 'bread', 'tea', 'clothes', 'barber', 'gym'].includes(p.kind) && !(IN && IN.hasDoor(p.x, p.z))); } // اللي إلها باب: الخدمة من الداخل
  stop() { this.on = false; }
  look(charId) { return this.S.looks[charId] || null; }
  // تُستدعى من game.js لمّا ينبني نموذج اللاعب
  dress(model, charId) { const L = this.look(charId); if (L) dressModel(model, charId, L); }
  redress() { const g = this.g, m = g.models && g.models.get(g.me), me = g.mp; if (m && me) dressModel(m, me.char, this.look(me.char) || {}); }
  interact(me) {
    if (!this.on || this.g.drive) return null;
    const p = this.pois.find(p => Math.hypot(me.pos[0] - p.x, me.pos[2] - p.z) < R && Math.abs(me.pos[1] - (p.y || 0)) < 4); if (!p) return null;
    const lab = { clothes: '👕 ادخل محل الأزياء', barber: '💈 اجلس عند الحلاق', gym: '🏋️ تمرّن في النادي' }[p.kind] || `🍽️ ${p.name}: اطلب أكلاً`;
    return { label: lab, fn: () => this.open(p) };
  }
  menu(t, s, items) { this.g.trip.menu(t, s, items); }
  open(p) {
    if (FOOD[p.kind]) return this.foodMenu(p);
    if (p.kind === 'clothes') return this.clothes(p);
    if (p.kind === 'barber') return this.barber(p);
    if (p.kind === 'gym') return this.gym(p);
  }
  pay(n) { if (!Economy.spend(n)) { this.g.ui.toast('ليسَ معكَ مالٌ يكفي'); Audio.play('dry'); return false; } Audio.play('buy'); return true; }
  // ===== الأكل =====
  foodMenu(p) {
    const B = this.g.body, h = B ? Math.round(B.S.hunger) : 0;
    this.menu(p.name, `الشبع: ${h}% — كُل لتبقى قويّاً، والإكثار يزيد الوزن`, FOOD[p.kind].map(([n, pr, f, fat, ic]) => ({ icon: ic, label: n, price: pr, fn: () => {
      if (!this.pay(pr)) return true; if (B) { B.S.hunger = Math.min(100, B.S.hunger + f); B.S.fat = Math.min(1, B.S.fat + fat * (B.S.hunger > 95 ? 2 : 1)); B.S.stamina = Math.min(100, B.S.stamina + f * 0.6); B.save(); }
      Audio.play('eat'); this.g.ui.toast(`${ic} ${n} — بالعافية!`); return false;
    } })).concat((p.kind === 'food2' || p.kind === 'bread') && this.g.jobs ? [this.g.jobs.deliverItem(p)].filter(Boolean) : []));
  }
  // ===== الأزياء + التنكّر =====
  cur(me) { const d = CHARS[me.char] || {}, L = this.look(me.char) || {}; return { jacket: L.jacket || (d.jacket && d.jacket.base ? '#' + d.jacket.base.map(v => v.toString(16).padStart(2, '0')).join('') : '#444444'), pants: L.pants || d.pants, shirt: L.shirt || d.shirt, hair: L.hair || d.hair, face: L.face || 'keep' }; }
  setLook(me, part, val) { const L = this.S.looks[me.char] = Object.assign({}, this.S.looks[me.char] || {}); L[part] = val; if (['jacket', 'shirt', 'pants'].includes(part)) delete L.outfit; this.save(); this.redress(); }
  // ثياب أهل محلة الجهاد (القسم 11): سترة صوف باهتة وقميص ترابي وبنطلون غامق — التنكّر يبطّئ شكّ الغزاة كثيراً
  wearDC() { const me = this.g.mp; if (!me) return; const L = this.S.looks[me.char] = Object.assign({}, this.S.looks[me.char] || {}); L.jacket = '#5a5048'; L.shirt = '#8a7f6c'; L.pants = '#34302c'; L.outfit = 'dc'; this.save(); this.redress(); }
  clothes(p) {
    const me = this.g.mp, parts = [['jacket', 'السترة', 45000], ['shirt', 'القميص', 15000], ['pants', 'البنطلون', 25000]];
    const top = sel => this.menu('أزياء الرافدين', sel ? `اختر لون ${sel[1]} — ${fmtIQD(sel[2])}` : 'غيّر هيأتك: كل قطعة تُشترى مرّة وتلبسها فوراً. ولو كانت الشرطة تبحث عنك وغيّرت لبسك بعيداً عن أعينهم تضيع أثرك.',
      sel ? [...COLORS.map(([n, c]) => ({ icon: '🎨', label: n, price: sel[2], fn: () => { if (!this.pay(sel[2])) return true; this.setLook(me, sel[0], c); this.disguise(); this.g.ui.toast(`👕 لبستَ ${sel[1]} بلون ${n}`); top(sel); return true; } })), { icon: '↩', label: 'رجوع', fn: () => { top(null); return true; } }]
        : [...parts.map(s => ({ icon: s[0] === 'jacket' ? '🧥' : s[0] === 'shirt' ? '👔' : '👖', label: s[1], price: 'يبدأ من ' + fmtIQD(s[2]), fn: () => { top(s); return true; } })),
          { icon: '🧣', label: 'ثياب أهل محلة الجهاد (تنكّر)', price: 90000, fn: () => { if (!this.pay(90000)) return true; this.wearDC(); this.disguise(); this.g.ui.toast('🧣 لبستَ ثياب أهل محلة الجهاد — الغزاة ومرتزقتهم لن يشكّوا بك بسرعة'); return false; } },
          { icon: '🔄', label: 'لبسي الأصلي', price: 0, fn: () => { const L = this.S.looks[me.char] || {}; delete L.jacket; delete L.shirt; delete L.pants; delete L.outfit; this.S.looks[me.char] = L; this.save(); this.redress(); this.disguise(); return false; } }]);
    top(null);
  }
  disguise() {
    const C = this.g.city; if (!C || !C.on || !C.stars) return; this.S.outfits++; this.save();
    if (C.copNear(40)) { this.g.ui.toast('🚨 الشرطة رأتك وأنتَ تغيّر لبسك!'); return; }
    C.stars = 0; C.lostT = 0; C.clearUnits && C.clearUnits(); C.hud && C.hud(); this.g.ui.toast('🕶️ غيّرتَ هيأتك — أضاعت الشرطة أثرك');
  }
  // ===== الحلاق =====
  barber(p) {
    const me = this.g.mp;
    const top = mode => this.menu('حلاق أبو كرار', mode === 'hair' ? 'صبغ الشعر — 8,000 د.ع' : 'تفضّل يا أخي، شنو تحب؟', mode === 'hair'
      ? [...HAIR.map(([n, c]) => ({ icon: '🎨', label: n, price: 8000, fn: () => { if (!this.pay(8000)) return true; this.setLook(me, 'hair', c); Audio.play('scissors'); this.g.ui.toast(`💈 صار شعرك ${n}`); return false; } })), { icon: '↩', label: 'رجوع', fn: () => { top(null); return true; } }]
      : [...FACE.map(([n, k, pr]) => ({ icon: '🪒', label: n, price: pr, fn: () => { if (pr && !this.pay(pr)) return true; this.setLook(me, 'face', k); this.g.ui.toast(`💈 ${n} — نعيماً!`); return false; } })), { icon: '🎨', label: 'صبغ الشعر', price: 8000, fn: () => { top('hair'); return true; } }]);
    top(null);
  }
  // ===== النادي: تمرين بإيقاع (اضغط حين يكون المؤشّر بالأخضر) =====
  gym(p) {
    const B = this.g.body; if (!B) return;
    this.menu('نادي الرافدين للحديد', `العضلات ${Math.round(B.S.muscle * 100)}% · الدهون ${Math.round(B.S.fat * 100)}% · القوّة مستوى ${B.level('strength')}`, [
      { icon: '🏋️', label: 'بنج برس (حديد)', price: 2000, fn: () => { if (!this.pay(2000)) return true; this.workout('bench'); return false; } },
      { icon: '🏃', label: 'جهاز الركض', price: 1500, fn: () => { if (!this.pay(1500)) return true; this.workout('run'); return false; } },
      { icon: '🥊', label: 'كيس الملاكمة', price: 1500, fn: () => { if (!this.pay(1500)) return true; this.workout('box'); return false; } },
    ]);
  }
  workout(kind) {
    const g = this.g, B = g.body; let el = document.getElementById('gymUI');
    if (!el) { el = document.createElement('div'); el.id = 'gymUI'; document.body.appendChild(el); }
    const W = { bench: ['بنج برس', 'strength'], run: ['جهاز الركض', 'stamina'], box: ['كيس الملاكمة', 'strength'] }[kind];
    let t = 0, hits = 0, miss = 0, zone = 0.5, live = true; const N = 10;
    el.innerHTML = `<b>${W[0]}</b><div class="gbar"><i class="gz"></i><i class="gm"></i></div><p>اضغط «ارفع» حين يكون المؤشّر داخل المنطقة الخضراء — <span class="gc">0/${N}</span></p><button class="gbtn">ارفع 💪</button><button class="gx">✕</button>`;
    el.classList.add('on'); g.menuPause = true;
    const gz = el.querySelector('.gz'), gm = el.querySelector('.gm'), gc = el.querySelector('.gc');
    const end = () => {
      live = false; el.classList.remove('on'); g.menuPause = false; if (!hits) return;
      const k = hits / N; if (W[1] === 'strength') { B.S.muscle = Math.min(1, B.S.muscle + 0.012 * k); B.gain('strength', 6 * hits); } else { B.gain('stamina', 6 * hits); }
      B.S.fat = Math.max(0, B.S.fat - 0.01 * k); B.S.hunger = Math.max(0, B.S.hunger - 6); B.save(); this.S.gymXp += hits; this.save();
      g.ui.toast(`💪 تمرين ممتاز: ${hits}/${N} — ${W[1] === 'strength' ? 'زادت عضلاتك' : 'زاد تحمّلك'} ونقصت الدهون`);
    };
    el.querySelector('.gx').onclick = e => { e.stopPropagation(); end(); };
    el.querySelector('.gbtn').onclick = e => {
      e.stopPropagation(); const m = 0.5 + 0.5 * Math.sin(t * (2.2 + hits * 0.25));
      if (Math.abs(m - zone) < 0.12) { hits++; Audio.play(kind === 'box' ? 'punch' : 'ui'); zone = 0.2 + Math.random() * 0.6; } else { miss++; Audio.play('dry'); }
      gc.textContent = `${hits}/${N}`; if (hits >= N || miss >= 5) end();
    };
    const loop = () => { if (!live) return; t += 1 / 60; const m = 0.5 + 0.5 * Math.sin(t * (2.2 + hits * 0.25)); gm.style.left = (m * 100) + '%'; gz.style.left = ((zone - 0.12) * 100) + '%'; requestAnimationFrame(loop); };
    loop();
  }
}
