// الجسم والمهارات (القسم 3) — بطور القصة بس (المعارك متوازنة للكل):
// - الجوع: ينزل بالوقت، والأكل يرفعه. إذا خلص: تنحرق الدهون، بعدها العضلات، بعدها الصحة
// - الوزن (دهون) والعضلات: يغيّرون شكل الجسم والسرعة والتحمّل
// - التحمّل: الركض يستهلكه، وإذا خلص تمشي ببطء لحد ما يرجع
// - المهارات (مثل سان أندرياس): التصويب، التحمّل، السباحة، التسلّق، القوّة — تكبر بالاستعمال
// - المستشفى: إذا متت تصحى بمستوصف الشفاء وتدفع أجور العلاج
import { Economy, fmtIQD } from './economy.js';
import { nearestNode } from './route.js';
const KEY = 'rafidain.body.v1';
export const SKILLS = {
  shoot: { label: 'التصويب', icon: '🎯', tip: 'يقلّ تشتّت الرصاص' },
  stamina: { label: 'التحمّل', icon: '🏃', tip: 'تركض أطول قبل ما تتعب' },
  swim: { label: 'السباحة', icon: '🏊', tip: 'تسبح أسرع وتحبس نَفَسك أطول' },
  climb: { label: 'التسلّق', icon: '🧗', tip: 'تتسلّق أسرع' },
  strength: { label: 'القوّة', icon: '💪', tip: 'صحة أكثر وضربة سكين أقوى' },
};
export const HOSPITAL_FEE = 25000;
const lvl = xp => Math.min(10, Math.floor(Math.sqrt(xp / 30)));
function load() {
  const d = { hunger: 80, fat: 0.15, muscle: 0.2, stamina: 100, xp: {}, deaths: 0 };
  try { return Object.assign(d, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return d; }
}
export class Body {
  constructor(game) { this.g = game; this.S = load(); this.saveT = 0; this.tired = false; this.warnT = 0; this.deadT = 0; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } }
  level(k) { return lvl(this.S.xp[k] || 0); }
  gain(k, n) { const a = this.level(k); this.S.xp[k] = (this.S.xp[k] || 0) + n; const b = this.level(k); if (b > a) this.g.ui.toast(`${SKILLS[k].icon} ارتفعت مهارة ${SKILLS[k].label} إلى المستوى ${b}`); }
  weightKg() { return Math.round(64 + this.S.fat * 38 + this.S.muscle * 14); }
  // أكل: lablabi / tea / bread …
  eat(kind) {
    const S = this.S, F = { eat: [35, 0.025], lablabi: [35, 0.025], tea: [8, 0.004], bread: [25, 0.02], kahi: [30, 0.03] }[kind] || [15, 0.01];
    S.hunger = Math.min(100, S.hunger + F[0]); S.fat = Math.min(1, S.fat + F[1] * (S.hunger > 95 ? 2 : 1)); if (kind === 'tea') S.stamina = Math.min(100, S.stamina + 25); this.save();
  }
  onEvent(e, me) {
    if (!me || e.id !== me.id) return;
    if (e.t === 'climb') { this.gain('climb', 4 + e.h * 3); this.gain('strength', 2); this.S.muscle = Math.min(1, this.S.muscle + 0.0015); }
    if (e.t === 'healed' && (e.k === 'eat' || e.k === 'tea')) this.eat(e.k);
  }
  onShot() { this.gain('shoot', 1); }
  update(dt, me) {
    const g = this.g, S = this.S; if (!me) return;
    // ===== المستشفى =====
    if (!me.alive) {
      if ((this.deadT += dt) > 2.6) { this.deadT = 0; this.hospital(me); }
      return;
    }
    const sp = Math.hypot(me.vel[0], me.vel[2]), running = me.onGround && sp > 4.3, st = this.level('stamina'), sw = this.level('swim');
    // الجوع: 100 ← 0 بحوالي 50 دقيقة لعب
    S.hunger = Math.max(0, S.hunger - dt * (running || me.swim ? 0.055 : 0.033));
    if (S.hunger <= 0) {
      if (S.fat > 0.02) S.fat = Math.max(0, S.fat - dt * 0.002); else if (S.muscle > 0.02) S.muscle = Math.max(0, S.muscle - dt * 0.0015); else me.hp = Math.max(1, me.hp - dt * 1.2);
      if ((this.warnT -= dt) <= 0) { this.warnT = 45; g.ui.toast('🍽 أنت جائع — كُل شيئاً (لبلبي، خبز، كاهي)'); }
    } else if (S.hunger < 15 && (this.warnT -= dt) <= 0) { this.warnT = 90; g.ui.toast('🍽 بدأت تجوع'); }
    // التحمّل
    const drain = (4.2 - st * 0.22) * (1 + S.fat * 0.6); // التعب أبطأ: ~25 ثانية ركض متواصل بالبداية
    if (running) { S.stamina = Math.max(0, S.stamina - drain * dt); this.gain('stamina', dt * 0.6); S.fat = Math.max(0, S.fat - dt * 0.0004); }
    else S.stamina = Math.min(100, S.stamina + dt * (me.swim ? 5 : 16));
    if (me.swim) { this.gain('swim', dt * 0.8); this.gain('strength', dt * 0.15); S.muscle = Math.min(1, S.muscle + dt * 0.0002); S.stamina = Math.max(0, S.stamina - dt * 0.8); }
    if (S.stamina <= 0 && !this.tired) { this.tired = true; g.ui.toast('😮‍💨 تعبت — امشِ قليلاً حتى يرجع نَفَسك'); }
    if (this.tired && S.stamina > 35) this.tired = false;
    // تأثيرها على الحركة واللاعب (طور القصة بس)
    me.bodyMul = (this.tired ? 0.55 : 1) * (1 - Math.max(0, S.fat - 0.5) * 0.25) * (1 + S.muscle * 0.03);
    me.swimMul = 1 + sw * 0.05; me.maxAir = 20 + sw * 3; me.spreadMul = 1 - this.level('shoot') * 0.035; me.fallMul = 1 - this.level('strength') * 0.03;
    if ((this.saveT += dt) > 10) { this.saveT = 0; this.save(); }
  }
  // تصحى بالمستوصف وتدفع أجور العلاج (من الموجود إذا ما يكفي)
  hospital(me) {
    const g = this.g, sim = g.sim, P = (g.info.pois || []).find(p => /صيدلية/.test(p.name));
    sim.spawn(me, false);
    if (P) { const N = g.world.nav.nodes, n = N[nearestNode(g.world, P.x, 0, P.z)]; if (n) { me.pos[0] = n[0]; me.pos[1] = n[1] + 0.02; me.pos[2] = n[2]; } }
    // أجور العلاج: 5% من فلوسك (أقلّها 150 ألف وأكثرها 10 مليون) — والإعلان يرجّعها كلها
    const fee = Math.min(Math.floor(Economy.money / 250) * 250, Math.max(150000, Math.min(10000000, Math.round(Economy.money * 0.05 / 250) * 250))); if (fee > 0) Economy.spend(fee);
    const S = this.S; S.deaths++; S.hunger = Math.max(S.hunger, 40); S.stamina = 100; S.fat = Math.max(0, S.fat - 0.02); this.save();
    g.ui.toast(`🏥 صحوتَ في مستوصف الشفاء — أجور العلاج ${fmtIQD(fee)}`); setTimeout(() => g.monet && g.monet.hospital(fee), 2000);
  }
}
