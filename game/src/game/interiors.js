// الدخول إلى المحلات (بعد القسم 9): باب كل محل → انتقال للداخل، عمّال تكلّمهم باختيارات، خدمات المحل من الداخل،
// وإدارة الملك من الداخل إذا كان لك (الصندوق، التطوير، العمّال)، والفندق: استقبال وغرفة وحمّام ومدير
import { INTERIORS, interiorBox, IY } from '../world/maps/interiors.js';
import { INT_NPC, OWNER_LINES } from './interiordata.js';
import { Walker } from './ambient.js';
import { Economy, ITEMS, fmtIQD } from './economy.js';
import { Audio } from '../core/audio.js';
import { Voices, voiceId } from '../core/voices.js';
import { lite } from '../core/voicekey.js';
import { Settings } from '../core/settings.js';

export const IN_LIST = INTERIORS.map((I, i) => ({ ...I, b: interiorBox(I, i) }));
if (typeof window !== 'undefined') window.__IN_LIST = IN_LIST;
const OWNER_PER = { name: 'العامل', v: 'b', p: 0, r: 2 };

export class Interiors {
  constructor(g) { this.g = g; this.on = false; this.cur = null; this.npcs = []; }
  start() { this.on = true; }
  stop() { if (this.cur) this.leave(true); this.on = false; }
  near(x, z, r) { const me = this.g.mp; return me && Math.hypot(me.pos[0] - x, me.pos[2] - z) < r; }
  // هل هذا المكان داخل محل له باب (حتى نخفي خدمة الخارج القديمة)
  hasDoor(x, z) { return IN_LIST.some(I => Math.hypot(I.out[0] - x, I.out[1] - z) < 5); }
  interact(me) {
    if (!this.on || this.g.drive) return null;
    if (!this.cur) {
      const I = IN_LIST.find(I => Math.hypot(me.pos[0] - I.out[0], me.pos[2] - I.out[1]) < 2.4 && Math.abs(me.pos[1]) < 2.5);
      return I ? { label: `🚪 ادخل ${I.name}`, fn: () => this.enter(I) } : null;
    }
    const I = this.cur, b = I.b;
    if (this.near(b.door[0], b.door[1], 1.6)) return { label: '🚪 اخرج إلى الشارع', fn: () => this.leave() };
    const n = this.npcs.find(n => this.near(n.w.n.x, n.w.n.z, 2.0));
    if (n) return { label: `💬 كلّم ${n.d.name}`, fn: () => this.talk(n) };
    return null;
  }
  fade(fn) {
    let f = document.getElementById('fadeX'); if (!f) { f = document.createElement('div'); f.id = 'fadeX'; f.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .25s;z-index:70'; document.body.appendChild(f); }
    f.style.opacity = 1; setTimeout(() => { fn(); setTimeout(() => { f.style.opacity = 0; }, 120); }, 260);
  }
  place(x, y, z, yaw) { const g = this.g, me = g.mp; me.pos = [x, y, z]; me.vel = [0, 0, 0]; me.onGround = true; g.yaw = yaw; g.pitch = -0.05; }
  enter(I) {
    Audio.play('door'); this.fade(() => {
      this.cur = I; const b = I.b; this.g.mp.inside = true; this.place(b.spawn[0], IY + 0.05, b.spawn[1], 0); document.body.classList.add('inside');
      for (const d of INT_NPC[I.kind] || []) { const w = new Walker(this.g, d.look, b.X + d.at[0], b.Z + d.at[1], { name: d.name }); w.n.y = IY; w.c.root.position.y = IY; w.face(b.X + d.face[0], b.Z + d.face[1]); this.npcs.push({ w, d }); }
      this.g.ui.toast(`🏬 ${I.name}${this.owned(I) ? ' — ملكك' : ''}`);
    });
  }
  leave(now) {
    const I = this.cur; if (!I) return; const go = () => { for (const n of this.npcs) n.w.remove(); this.npcs = []; this.cur = null; this.g.mp.inside = false; document.body.classList.remove('inside'); this.place(I.out[0], 0.1, I.out[1], I.outYaw ?? Math.PI); };
    if (now) go(); else { Audio.play('door'); this.fade(go); }
  }
  owned(I) { const P = this.g.props; return !!(I.prop && P && P.S.own[I.prop]); }
  say(per, text) {
    const id = voiceId(per, text, false);
    if (Voices.has(id)) { Voices.mainUntil = performance.now() + Voices.dur(id) * 1000 + 300; Voices.play(id, Settings.volume * (Settings.talk ?? 0.9), () => { }); }
    this.g.ui.toast2 ? this.g.ui.toast2(`${per.name}: ${lite(text)}`) : this.g.ui.toast(`${per.name}: ${lite(text)}`);
  }
  menu(t, s, items) { this.g.trip.menu(t, s, items); }
  talk(n) {
    const { d, w } = n, g = this.g, me = g.mp, I = this.cur, own = this.owned(I); w.face(me.pos[0], me.pos[2]);
    this.say(own ? OWNER_PER : d.per, own ? OWNER_LINES.hello : d.greet);
    const items = d.talk.map(t => ({ icon: '❓', label: t.q, fn: () => { this.say(d.per, t.a); setTimeout(() => this.talk(n), 50); return true; } }));
    const act = this.action(d.act, I); if (act) items.unshift(act);
    if (own) {
      const P = g.props, p = P.list.find(x => x.id === I.prop), o = P.S.own[I.prop];
      items.push({ icon: '📈', label: 'كيف الشغل اليوم؟', fn: () => { P.accrue(); this.say(OWNER_PER, (o.till || 0) > P.income(p, o) * 10 ? OWNER_LINES.good : OWNER_LINES.slow); return false; } });
      items.push({ icon: '🎁', label: 'أعطِ العمّال مكافأة (+سمعة)', price: 250000, fn: () => { if (!Economy.spend(250000)) { g.ui.toast('ليسَ معكَ مالٌ يكفي'); return true; } this.say(OWNER_PER, OWNER_LINES.raise); if (g.city && g.city.rep) g.city.rep(2, 'كرمُك مع عمّالك'); return false; } });
      items.push({ icon: '💼', label: 'الصندوق والإدارة', fn: () => { P.open(p); return true; } });
    } else if (I.prop && d.act === 'manage') items.push({ icon: '🏷️', label: 'أريدُ أن أشتري الجناح', fn: () => { const P = g.props, p = P.list.find(x => x.id === I.prop); if (p) P.open(p); return true; } });
    items.push({ icon: '👋', label: 'مع السلامة', fn: () => false });
    this.menu(d.name, '', items);
  }
  action(a, I) {
    const g = this.g, S = g.services;
    if (a === 'food') return { icon: '🍽️', label: 'اطلب أكلاً', fn: () => { S.foodMenu({ kind: 'food2', name: I.name }); return true; } };
    if (a === 'sweets') return { icon: '🍯', label: 'اشترِ حلويات', fn: () => { S.foodMenu({ kind: 'sweets', name: I.name }); return true; } };
    if (a === 'market') return { icon: '🛒', label: 'اشترِ للطريق', fn: () => { S.foodMenu({ kind: 'market', name: I.name }); return true; } };
    if (a === 'clothes') return { icon: '👕', label: 'تسوّق الملابس', fn: () => { S.clothes(); return true; } };
    if (a === 'barber') return { icon: '💈', label: 'احلق عنده', fn: () => { S.barber(); return true; } };
    if (a === 'gym') return { icon: '🏋️', label: 'تمرّن', fn: () => { S.gym(); return true; } };
    if (a === 'pharm') return { icon: '💊', label: 'اشترِ دواءً', fn: () => { this.pharmacy(); return true; } };
    if (a === 'room') return { icon: '🛏️', label: 'احجز غرفة لليلة (راحة كاملة)', price: 250000, fn: () => { if (!Economy.spend(250000)) { g.ui.toast('ليسَ معكَ مالٌ يكفي'); return true; } const me = g.mp, B = g.body; me.hp = me.maxHp; if (B) { B.S.stamina = 100; B.S.hunger = Math.max(B.S.hunger, 60); B.save(); } this.fade(() => g.ui.toast('😴 نمتَ ليلةً هانئة في فندق دجلة، والفطور مجّاني')); return false; } };
    return null;
  }
  pharmacy() {
    const g = this.g, me = g.mp;
    this.menu('صيدلية الكورنيش', 'الضماد والإبر تُحفظ بحقيبتك وتُستعمل بالمعارك', [
      { icon: '🩹', label: 'ضماد', price: ITEMS.bandage.price, fn: () => { if (!Economy.spend(ITEMS.bandage.price)) return true; Economy.W.items.bandage = (Economy.W.items.bandage || 0) + 1; Economy.save(); Audio.play('buy'); return true; } },
      { icon: '💉', label: 'إبرة علاج', price: ITEMS.syringe.price, fn: () => { if (!Economy.spend(ITEMS.syringe.price)) return true; Economy.W.items.syringe = (Economy.W.items.syringe || 0) + 1; Economy.save(); Audio.play('buy'); return true; } },
      { icon: '❤️', label: 'عالج جروحك الآن', price: 50000, fn: () => { if (!Economy.spend(50000)) return true; me.hp = me.maxHp; g.ui.toast('❤️ عولجتَ بالكامل'); return false; } },
    ]);
  }
  update(dt) {
    const F = this.g.scene.fog;
    if (!this.cur) { if (this.fog0 != null && F) { if (Math.abs(F.density - 0.003) < 1e-6) F.density = this.fog0; this.fog0 = null; } return; }
    if (F) { if (this.fog0 == null) this.fog0 = F.density; if (F.density > 0.003) { this.fog0 = Math.max(this.fog0, F.density); F.density = 0.003; } } // داخل المحل: هواء صافٍ بلا غبار الطقس
    const cam = this.g.camera, me = this.g.mp;
    for (const n of this.npcs) { n.w.update(dt, cam); n.w.n.y = IY; n.w.c.root.position.y = IY; }
    // سقط خارج الغرفة لأي سبب: يرجع للباب
    if (me && me.pos[1] < IY - 5) { const b = this.cur.b; this.place(b.spawn[0], IY + 0.05, b.spawn[1], 0); }
  }
}
