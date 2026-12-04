// القتال في طور القصة (القسم 7): عجلة الأسلحة مثل GTA5، الإطلاق الحرّ خارج الأماكن المحرّمة،
// إصابة المارّة والشرطة والسيارات، الانفجارات على المركبات، الشرطة تردّ النار من نجمتين، ومحلّ السلاح
import { WEAPONS, NADES, withAtt, CLASS_NAME } from '../sim/weapons.js';
import { Economy, ammoOf } from './economy.js';
import { Audio } from '../core/audio.js';
import { Input } from '../core/input.js';
import { raySphere, rayBox } from '../world/collide.js';

const CATS = [
  { k: 'hand', name: 'اليدان', ic: '✋' },
  { k: 'pistol', name: 'المسدسات', ic: '🔫' },
  { k: 'auto', name: 'الرشاشات', ic: '🪖' },
  { k: 'shot', name: 'بنادق الصيد', ic: '💥' },
  { k: 'long', name: 'القنص', ic: '🎯' },
  { k: 'heavy', name: 'القاذف', ic: '🚀' },
  { k: 'throw', name: 'القنابل', ic: '💣' },
  { k: 'expl', name: 'المتفجّرات', ic: '🧨' },
];
const CAT_OF = { pistol: 'pistol', rifle: 'auto', smg: 'auto', lmg: 'auto', shotgun: 'shot', dmr: 'long', sniper: 'long', launcher: 'heavy' };
const HAND = { none: 'يدان فارغتان', qabda: 'القبضة', khanjar: 'خنجر' };
// محلّ السلاح في السوق (طاولة السلاح القديمة) — يفتح المتجر نفسه
const SHOP_R = 3.2;

export class Combat {
  constructor(g) { this.g = g; this.on = false; this.sel = {}; this.cur = 'none'; this.syncT = 0; this.wheelOn = false; this.hp = new WeakMap(); this.crimed = new WeakSet(); }
  start() {
    const g = this.g, me = g.mp, sim = g.sim; if (!me || !sim) return;
    this.on = true; me.sup = null; me.armed = false;
    const pis = ['dijla', 'furat', 'zaeem', 'nisr'].filter(id => Economy.owns(id));
    me.inv = { 1: null, 2: pis.length ? this.mk(pis[0]) : null, 3: this.mk('khanjar'), 4: [] }; me.slot = 3; me.prevSlot = 3;
    this.cur = 'none';
    sim.extHit = (p, ox, oy, oz, d, maxT) => this.extHit(p, ox, oy, oz, d, maxT);
    sim.onBlast = (x, y, z, r, dmg, o, kind) => this.blast(x, y, z, r, dmg, o, kind);
    sim.extNear = (x, y, z, r) => this.near(x, y, z, r);
    sim.extAttach = pos => this.attach(pos);
    this.shopAt = this.findShop();
    this.buildWheel(); this.cls();
  }
  stop() { if (!this.on) return; this.sync(); this.on = false; const s = this.g.sim; if (s) { s.extHit = s.onBlast = s.extNear = s.extAttach = null; } this.closeWheel(true); document.body.classList.remove('armed', 'hasSticky'); }
  mk(id) {
    const W0 = WEAPONS[id]; if (!W0) return null; const wd = W0.recoil ? withAtt(id, {}) : W0;
    if (!wd.mag) return { id, att: null, wd, mag: 0, reserve: 0 };
    const t = ammoOf(id), have = Math.max(0, Economy.W.ammo[t] || 0), m = Math.min(wd.mag, have);
    return { id, att: null, wd, mag: m, reserve: have - m, at: t };
  }
  // ===== حفظ العتاد في المحفظة =====
  sync() {
    const me = this.g.mp; if (!me || !me.inv) return; let ch = false;
    for (const k of [1, 2]) { const w = me.inv[k]; if (w && w.at) { const v = w.mag + w.reserve; if (Economy.W.ammo[w.at] !== v) { Economy.W.ammo[w.at] = v; ch = true; } } }
    if (ch) Economy.save();
  }
  // ===== التجهيز =====
  items(cat) {
    const own = id => Economy.owns(id);
    if (cat === 'hand') return ['none', 'qabda', 'khanjar'];
    if (cat === 'throw') return ['frag', 'molotov', 'smoke', 'flash'].filter(k => (Economy.W.items[k] || 0) > 0);
    if (cat === 'expl') return ['sticky', 'mine'].filter(k => (Economy.W.items[k] || 0) > 0);
    return Object.keys(WEAPONS).filter(id => CAT_OF[WEAPONS[id].cls] === cat && own(id) && id !== 'makhlab');
  }
  label(id) { return HAND[id] || (NADES[id] ? NADES[id].name : WEAPONS[id] ? WEAPONS[id].name : id); }
  sub(id) {
    if (HAND[id]) return id === 'qabda' ? 'قتال بالأيدي' : id === 'khanjar' ? 'سلاح أبيض' : 'السلاح في الجراب';
    if (NADES[id]) return '×' + (Economy.W.items[id] || 0);
    const t = ammoOf(id); return (CLASS_NAME[WEAPONS[id].cls] || '') + (t ? ' · ' + (Economy.W.ammo[t] || 0) : '');
  }
  equip(id) {
    const g = this.g, me = g.mp, sim = g.sim; if (!me || !sim || !me.alive) return;
    if (g.dark && g.dark.S && g.dark.S.jail && id !== 'none' && id !== 'qabda') { g.ui.toast('🔒 سلاحُكَ مصادَر — أنتَ في السجن'); return; }
    this.sync(); this.cur = id; const q = g.queued;
    if (id === 'none') { me.armed = false; me.inv[3] = this.mk('khanjar'); q.slot = 3; }
    else if (HAND[id]) { me.armed = true; me.inv[3] = this.mk(id); q.slot = 3; me.slot = 3; }
    else if (NADES[id]) { const n = Math.min(30, Economy.W.items[id] || 0); if (!n) return; me.armed = true; me.inv[4] = Array(n).fill(id); q.slot = 4; }
    else { const wd = WEAPONS[id]; if (!wd || !Economy.owns(id)) return; me.armed = true; const k = wd.slot === 2 ? 2 : 1; me.inv[k] = this.mk(id); q.slot = k; if (me.slot === k) { me.switchT = 0.5; sim.events.push({ t: 'draw', id: me.id, w: id }); } }
    me.prevSlot = 3; this.cls();
  }
  cls() { const me = this.g.mp; document.body.classList.toggle('armed', !!(me && me.armed)); }
  onFire() {
    const C = this.g.city; if (!C || !C.on) return; const t = C.t || 0; if ((this.fireCd || 0) > t) return; this.fireCd = t + 6;
    if (C.copNear(55)) C.crime(1, 'أطلقتَ النار أمام الشرطة!', -2, true); else C.crime(0, 'إطلاق نار في الشارع أخاف الناس', -1);
  }
  onThrow(kind) { if (Economy.W.items[kind] > 0) { Economy.W.items[kind]--; Economy.save(); } }
  // ===== أهداف خارج المحاكاة =====
  people() {
    const g = this.g, C = g.city, out = [];
    const add = w => { if (w && !w.hidden && !w.dead && !w.ghost && !w.ally && w.c && w.c.alive !== false && !w.knock) out.push({ n: w.n, w, kind: 'ped' }); };
    if (g.ambient) for (const w of g.ambient.walkers) add(w);
    if (C && C.on) { for (const p of C.peds) add(p.w); if (C.ev && C.ev.walkers) for (const w of C.ev.walkers) add(w); for (const w of C.beg) add(w); for (const o of C.cops()) if (!o.dead) out.push({ n: o.p, o, kind: 'cop' }); }
    // أهل السوق الثابتون (الچايچي، البقّال، صاحب المطعم...): يُقتلون مثل غيرهم، ويرجع مكانهم شخص بعد مدّة
    for (const c of g.civs || []) if (c.alive && !c.away && c.root.visible && !c.fl && !c.tour) out.push({ n: c.n, c, kind: 'civ' });
    if (g.animals) for (const a of g.animals.list || []) if (!a.dead && a.n && a.size) out.push({ n: a.n, a, kind: 'animal' });
    return out;
  }
  hitPerson(T, ox, oy, oz, d, maxT) {
    const n = T.n, y = n.y || 0;
    if (T.kind === 'animal') { const r = T.a.size || 0.4, t = raySphere(ox, oy, oz, d[0], d[1], d[2], n.x, y + r, n.z, r); return t >= 0 && t < maxT ? { t, part: 'chest' } : null; }
    const sit = n.pose === 'sit', top = sit ? 1.12 : 1.5, hy = sit ? 1.27 : 1.64;
    if (raySphere(ox, oy, oz, d[0], d[1], d[2], n.x, y + 0.9, n.z, 1.2) < 0 && Math.hypot(ox - n.x, oy - y - 0.9, oz - n.z) > 1.2) return null;
    let best = null; const test = (t, part) => { if (t >= 0 && t < maxT && (!best || t < best.t)) best = { t, part }; };
    test(raySphere(ox, oy, oz, d[0], d[1], d[2], n.x, y + hy, n.z, 0.14), 'head');
    test(rayBox(ox, oy, oz, d[0], d[1], d[2], n.x - 0.25, y + (sit ? 0.35 : 0), n.z - 0.25, n.x + 0.25, y + top, n.z + 0.25), 'chest');
    return best;
  }
  hitCar(V, ox, oy, oz, d, maxT) {
    const D = V.D, c = Math.cos(V.yaw), s = Math.sin(V.yaw), dx = ox - V.x, dz = oz - V.z;
    // محاور السيارة: يمين (c, -s) وأمام (-s, -c)
    const lx = dx * c - dz * s, lz = -dx * s - dz * c, ldx = d[0] * c - d[2] * s, ldz = -d[0] * s - d[2] * c;
    const t = rayBox(lx, oy - V.y, lz, ldx, d[1], ldz, -D.W / 2, 0.15, -D.L / 2, D.W / 2, (D.H || 1.4), D.L / 2);
    return t >= 0 && t < maxT ? t : -1;
  }
  extHit(p, ox, oy, oz, d, maxT) {
    if (!this.on) return null; const g = this.g; let best = null;
    for (const T of this.people()) { if (Math.abs(T.n.x - ox) > maxT + 2 && Math.abs(T.n.z - oz) > maxT + 2) continue; const h = this.hitPerson(T, ox, oy, oz, d, best ? best.t : maxT); if (h) best = { ...h, T }; }
    for (const V of g.vehicles.list) { if (V === g.vehicles.drive || V.dead && V.D.kind === 'boat') continue; if (Math.hypot(V.x - ox, V.z - oz) > maxT + 6) continue; const t = this.hitCar(V, ox, oy, oz, d, best ? best.t : maxT); if (t >= 0) best = { t, part: 'car', V }; }
    // القسم 14 (أ): أهداف عامّة (درونات الاستطلاع…): { x, y, z, r, hit(dmg, by) }
    for (const Tg of this.targets || []) { if (Tg.dead) continue; const t = raySphere(ox, oy, oz, d[0], d[1], d[2], Tg.x, Tg.y, Tg.z, Tg.r); if (t >= 0 && t < (best ? best.t : maxT)) return { t, part: 'car', kind: 'wall', mat: 2, n: [-d[0], -d[1], -d[2]], fn: (dmg, dir, at, by) => Tg.hit(dmg, by) }; }
    const C = g.city, H = C && C.heli; if (H && !H.dead) { const t = raySphere(ox, oy, oz, d[0], d[1], d[2], H.x, H.y, H.z, 2.1); if (t >= 0 && t < (best ? best.t : maxT)) return { t, part: 'car', kind: 'wall', mat: 3, n: [-d[0], -d[1], -d[2]], fn: (dmg, dir, at, by) => C.heliHit(dmg * 0.5, by) }; }
    if (!best) return null;
    if (best.V) { const V = best.V; return { t: best.t, part: 'car', kind: 'wall', mat: 2, n: [-d[0], -d[1], -d[2]], fn: (dmg, dir, at, by) => this.hurtCar(V, dmg, at, by) }; }
    const T = best.T; return { t: best.t, part: best.part, fn: (dmg, dir, at, by, melee) => this.hurtPerson(T, dmg, dir, at, by, best.part, melee) };
  }
  hurtCar(V, dmg, at, by) {
    if (V.dead) return; const g = this.g, VH = g.vehicles;
    V.hp -= dmg * 0.22; if (VH.dent && Math.random() < 0.35) VH.dent(V, at[0], at[2], 4 + dmg * 0.05);
    Audio.play('impact', at, { mat: 2 }); if (g.fx) g.fx.impact(at, [0, 1, 0], 2);
    if (by && by.id === g.me) { V.hitByMe = g.city ? g.city.t : 0; if (V.npc && g.city && Math.random() < 0.3) g.city.crime(V.police ? 1 : 0, V.police ? 'أطلقتَ النار على سيارة الشرطة!' : 'أطلقتَ النار على سيارة', -1, V.police ? 'cop' : true); }
    if (V.hp <= 0) VH.explode(V);
  }
  // أعداء محلة الجهاد (غزاة ومرتزقة): لا جريمة ولا شرطة — ضربهم يكشفك، وقتلهم يُحسب للمهمّة
  hurtVillain(T, dmg, at, dir, part, melee) {
    const g = this.g, w = T.w; if (melee && w.crow && !w.crow.hostile && !w.crow.sniper && !w.enemy) { dmg = 999; w.silent = true; } // تصفية صامتة: ضربة سلاح أبيض لعدوّ ما منتبه
    w.ehp = (w.ehp ?? 60) - dmg * (part === 'head' ? 1.6 : 1);
    if (g.fx) g.fx.blood(at, dir, Math.min(40, dmg), part === 'head', g.world); Audio.play(melee ? 'punch' : 'flesh', at);
    if (w.ehp > 0) { if (g.dark) g.dark.hitVillain(w); return; }
    w.killed = true; w.path = null; w.dead = true; w.enemy = false; w.c.die(dir); this.corpse(w.c); setTimeout(() => { g.scene.remove(w.c.root); }, 45000);
    if (g.fx && g.fx.bloodPool) setTimeout(() => g.fx.bloodPool([T.n.x, T.n.y || 0, T.n.z], g.world, 0.6), 600);
    Audio.play('bodyFall', [T.n.x, 0.3, T.n.z]); if (g.dark) g.dark.killVillain(w);
  }
  // الجثّة تكمل حركة السقوط حتى تستقرّ على الأرض (الماشي الميّت ينشال من قائمة التحديث، فنحدّثه هنا)
  corpse(c) { (this.corpses = this.corpses || []).push({ c, t: 0 }); }
  updCorpses(dt) { const L = this.corpses; if (!L || !L.length) return; const cam = this.g.camera.position; for (const o of L) { o.t += dt; try { o.c.update(dt, cam); } catch (e) { o.t = 99; } } this.corpses = L.filter(o => o.t < 2.5); }
  hurtCiv(T, dmg, dir, at, mine, part, melee) {
    const g = this.g, C = g.city, c = T.c, hp = (this.hp.get(c) ?? 110) - dmg * (part === 'head' ? 1.8 : 1); this.hp.set(c, hp);
    if (g.fx) g.fx.blood(at, dir, Math.min(40, dmg), part === 'head', g.world); Audio.play(melee ? 'punch' : 'flesh', at);
    if (g.ambient) g.ambient.flee(at);
    if (hp > 0) { c.scare && c.scare(4); if (mine && C && C.on && !this.crimed.has(c)) { this.crimed.add(c); C.crime(1, 'اعتديتَ على أحد أهل السوق!', -4, true, [c.n.x, c.n.y || 0, c.n.z]); } return; }
    c.die(dir); this.corpse(c); Audio.play('bodyFall', [c.n.x, 0.3, c.n.z]); if (g.fx && g.fx.bloodPool) setTimeout(() => g.fx.bloodPool([c.n.x, c.n.y || 0, c.n.z], g.world, 0.6), 600);
    if (mine && C && C.on) C.crime(this.crimed.has(c) ? 1 : 2, 'قتلتَ أحد أهل السوق!', -10, true, [c.n.x, c.n.y || 0, c.n.z]);
    // بعد 3 دقائق ولمّا تكون بعيد: يرجع (مثل شخص جديد بمكانه)
    const back = () => { const me = g.mp; if (me && Math.hypot(me.pos[0] - c.n.x, me.pos[2] - c.n.z) < 45) return setTimeout(back, 15000); this.hp.delete(c); this.crimed.delete(c); c.revive(); };
    setTimeout(back, 180000);
  }
  hurtPerson(T, dmg, dir, at, by, part, melee) {
    if (T.w && T.w.villain) return this.hurtVillain(T, dmg, at, dir, part, melee);
    const g = this.g, C = g.city, mine = by && by.id === g.me, key = T.w || T.o || T.a || T.c;
    // القسم 14 (أ): أهل المهمّة الحالية ما ينقتلون لحد ما تخلص (الرصاص يخوّفهم بس) — وخارج المهمّة يُقتلون ويرجعون بعد مدّة مثل سان أندرياس
    const prot = (T.kind === 'ped' && T.w && g.dark && g.dark.protects(T.w)) || (T.kind === 'civ' && g.quests && g.quests.act);
    if (prot) { const w = T.w; if (w && w.c && w.c.scare) w.c.scare(2); else if (T.c && T.c.scare) T.c.scare(2); Audio.play(melee ? 'punch' : 'whizz', at); if (mine && (this.protMsgT || 0) < (g.t || 0)) { this.protMsgT = (g.t || 0) + 6; g.ui.toast('🛡 لا يمكنك إيذاؤه الآن — المهمّة معه'); } return; }
    if (T.kind === 'civ') return this.hurtCiv(T, dmg, dir, at, mine, part, melee);
    const hp = (this.hp.get(key) ?? (T.kind === 'cop' ? 110 : T.kind === 'animal' ? 30 : 110)) - dmg * (part === 'head' ? 1.8 : 1); this.hp.set(key, hp);
    if (g.fx && T.kind !== 'animal') g.fx.blood(at, dir, Math.min(40, dmg), part === 'head', g.world);
    Audio.play(melee ? 'punch' : 'flesh', at);
    if (hp > 0) {
      if (T.kind === 'ped') { if (g.ambient) g.ambient.flee(at); if (mine && C && !this.crimed.has(key)) { this.crimed.add(key); C.crime(1, melee ? 'اعتديتَ على أحد المارّة!' : 'أطلقتَ النار على أحد المارّة!', -3, true, [T.n.x, T.n.y || 0, T.n.z]); C.say && C.say('angry', at); } if (melee && T.w.c.die) { T.w.knock = C ? C.t : 1; T.w.path = null; T.w.c.die(dir); setTimeout(() => { if (!T.w.dead) { T.w.c.revive(); T.w.knock = 0; } }, 2200); } }
      else if (T.kind === 'cop' && mine && C && !this.crimed.has(key)) { this.crimed.add(key); C.crime(2, 'هاجمتَ شرطياً!', -6, 'cop'); }
      return;
    }
    // قتل
    if (T.kind === 'ped') { const w = T.w; w.knock = C ? C.t : 1; w.killed = true; w.path = null; w.dead = true; w.c.die(dir); this.corpse(w.c); setTimeout(() => { g.scene.remove(w.c.root); }, 45000); if (g.ambient) g.ambient.flee(at); if (mine && C) C.crime(this.crimed.has(key) ? 1 : 2, 'قتلتَ أحد المارّة!', -10, true, [T.n.x, T.n.y || 0, T.n.z]); }
    else if (T.kind === 'cop') { T.o.dead = true; T.o.dT = 0; T.o.m.deadT = -1; T.o.dieYaw = Math.atan2(dir[0], dir[2]); setTimeout(() => g.scene.remove(T.o.m.root), 40000); if (mine && C) C.crime(this.crimed.has(key) ? 1 : 3, 'قتلتَ شرطياً!', -15, 'cop'); }
    else if (T.kind === 'animal') { T.a.dead = true; if (T.a.m) T.a.m.rotation.z = Math.PI / 2; if (mine && C) C.crime(0, 'قتلتَ حيواناً بريئاً', -2); }
    if (g.fx && g.fx.bloodPool && T.kind !== 'animal') setTimeout(() => g.fx.bloodPool([T.n.x, T.n.y || 0, T.n.z], g.world, 0.6), 600);
    Audio.play('bodyFall', [T.n.x, 0.3, T.n.z]);
  }
  // انفجار: السيارات تتضرّر وتندفع، والناس يسقطون
  blast(x, y, z, r, dmg, o, kind) {
    if (!this.on) return; const g = this.g, VH = g.vehicles, mine = o && o.id === g.me;
    for (const V of VH.list) {
      const d = Math.hypot(V.x - x, (V.y + 0.7) - y, V.z - z); if (d > r + V.D.L / 2) continue;
      const k = Math.max(0, 1 - Math.max(0, d - V.D.L / 3) / r); if (k <= 0) continue;
      if (V.D.kind !== 'boat') { V.vy = (V.vy || 0) + 6 * k; const a = Math.atan2(V.x - x, V.z - z); V.vx = (V.vx || 0) + Math.sin(a) * 6 * k; V.vz = (V.vz || 0) + Math.cos(a) * 6 * k; V.side = (V.side || 0) + (Math.random() - 0.5) * 6 * k; }
      if (VH.dent) VH.dent(V, x, z, 8 + 14 * k);
      V.hp -= dmg * 0.9 * k; if (mine) V.hitByMe = g.city ? g.city.t : 0;
      if (V === VH.drive) { const me = g.mp; if (me && V.hp <= 0) { VH.exit(true); } }
      if (V.hp <= 0) VH.explode(V);
    }
    { const H = g.city && g.city.heli; if (H && !H.dead) { const d = Math.hypot(H.x - x, H.y - y, H.z - z); if (d < r + 2) g.city.heliHit(dmg * (1 - Math.min(1, Math.max(0, d - 2) / r)) * 1.5, o); } }
    for (const T of this.people()) { const d = Math.hypot(T.n.x - x, (T.n.y || 0) + 1 - y, T.n.z - z); if (d > r) continue; if (!g.world.los(x, y + 0.2, z, T.n.x, (T.n.y || 0) + 1, T.n.z)) continue; const dd = d || 1; this.hurtPerson(T, dmg * Math.pow(1 - d / r, 1.2), [(T.n.x - x) / dd, 0.5, (T.n.z - z) / dd], [T.n.x, (T.n.y || 0) + 1, T.n.z], o, 'chest'); }
    if (mine && g.city && g.city.on) { if (g.city.copNear(60)) g.city.crime(1, 'فجّرتَ أمام الشرطة!', -4, true); else g.city.crime(0, 'انفجار في المدينة', -2); }
  }
  near(x, y, z, r) {
    if (!this.on) return false; const g = this.g;
    for (const V of g.vehicles.list) if (!V.dead && Math.hypot(V.x - x, V.z - z) < r + V.D.W / 2 && Math.abs(V.y - y) < 2) return true;
    for (const T of this.people()) if (T.kind !== 'animal' && Math.hypot(T.n.x - x, T.n.z - z) < r) return true;
    return false;
  }
  // عبوة لاصقة على سيارة: تتحرّك معها
  attach(pos) {
    if (!this.on) return null; const g = this.g;
    for (const V of g.vehicles.list) {
      if (V.dead) continue; const c = Math.cos(V.yaw), s = Math.sin(V.yaw), dx = pos[0] - V.x, dz = pos[2] - V.z;
      const lx = dx * c - dz * s, lz = -dx * s - dz * c, ly = pos[1] - V.y;
      if (Math.abs(lx) < V.D.W / 2 + 0.3 && Math.abs(lz) < V.D.L / 2 + 0.3 && ly > -0.3 && ly < (V.D.H || 1.4) + 0.4) {
        return () => { if (V.removed) return null; const c2 = Math.cos(V.yaw), s2 = Math.sin(V.yaw); return [V.x + lx * c2 - lz * s2, V.y + ly, V.z - lx * s2 - lz * c2]; };
      }
    }
    return null;
  }
  // أهداف الإيم التلقائي في طور القصة: الشرطة حين تطاردك
  assistList() {
    const C = this.g.city; if (!this.on || !C || !C.on || !C.stars) return [];
    const out = []; for (const o of C.cops()) if (!o.dead) out.push({ alive: true, team: -1, crouch: 0, pos: [o.p.x, o.p.y || 0, o.p.z], vel: [0, 0, 0] }); return out;
  }
  // ===== محلّ السلاح =====
  findShop() { return ((this.g.info && this.g.info.pois) || []).filter(p => ['gun', 'ammo', 'armor', 'blade'].includes(p.kind)); }
  interact(me) {
    if (!this.on || !this.shopAt || this.g.drive) return null;
    const s = this.shopAt.find(p => Math.hypot(me.pos[0] - p.x, me.pos[2] - p.z) < SHOP_R && Math.abs(me.pos[1]) < 2.5); if (!s) return null;
    return { label: `🔫 ${s.name}: اشترِ أسلحة وعتاداً`, fn: () => this.openShop(s.kind) };
  }
  openShop(kind) { const ui = this.g.ui; this.sync(); this.g.pause(); ui.shopTab = kind === 'ammo' ? 'ammo' : kind === 'armor' ? 'gear' : 'wpn'; ui.open('shop'); }
  // ===== تحديث كل إطار =====
  update(dt) {
    if (!this.on) return; const g = this.g, me = g.mp; if (!me) return; this.updCorpses(dt);
    if ((this.syncT -= dt) <= 0) { this.syncT = 2; this.sync(); }
    if (Input.take('score')) this.wheelOn ? this.closeWheel() : this.openWheel();
    const st = g.sim.nades.some(n => n.owner === me.id && n.kind === 'sticky'); document.body.classList.toggle('hasSticky', st);
    // المكان المحرّم (المرقد): السلاح يرجع للجراب
    if (me.armed && g.sim.inNoFire(me) && !this.nfT) { this.nfT = 1; g.ui.toast('السلاح ممنوع هنا — أعدتَه إلى جرابه'); }
    if (!g.sim.inNoFire(me)) this.nfT = 0;
    // الشرطة تردّ النار من نجمتين
    this.copFire(dt);
    // وميض العبوات والألغام
    this.blinkT = (this.blinkT || 0) + dt; if (this.blinkT > 1) { this.blinkT = 0; for (const n of g.sim.nades) if ((n.kind === 'sticky' && n.stuck) || (n.kind === 'mine' && n.t > NADES.mine.arm)) { const m = g.nadeMeshes.get(n.id); if (m && Math.hypot(n.pos[0] - me.pos[0], n.pos[2] - me.pos[2]) < 12) Audio.play('beep', n.pos); } }
  }
  copFire(dt) {
    const g = this.g, C = g.city, me = g.mp; if (!C || !C.on || !C.mayShoot() || !me.alive) return;
    const tx = me.pos[0], ty = me.pos[1] + 1.2, tz = me.pos[2], pw = { cop: 1, swat: 1.25, fbi: 1.35, army: 1.6 };
    for (const o of C.cops()) {
      if (o.dead) continue; const P = o.p, d = Math.hypot(P.x - tx, P.z - tz); if (d > 32) continue;
      if ((o.fT = (o.fT ?? 1 + Math.random()) - dt) > 0) continue; o.fT = 0.55 + Math.random() * 0.9;
      const from = [P.x, (P.y || 0) + 1.45, P.z]; if (!g.world.los(from[0], from[1], from[2], tx, ty, tz)) continue;
      const hit = Math.random() < 0.42 * (1 - d / 40) * (g.drive ? 0.5 : 1), to = hit ? [tx, ty, tz] : [tx + (Math.random() - 0.5) * 2.5, ty + (Math.random() - 0.3) * 1.5, tz + (Math.random() - 0.5) * 2.5];
      Audio.play(o.kind && o.kind !== 'cop' ? 'rifle' : 'pistolHeavy', from); if (g.fx) { g.fx.tracer(from, to, 450); g.fx.muzzle(from, [(to[0] - from[0]) / d, 0, (to[2] - from[2]) / d], 1); }
      if (hit) { if (g.drive) { g.drive.hp -= 3; } else g.sim.damage(me, null, (8 + Math.random() * 7) * (pw[o.kind] || 1), o.kind && o.kind !== 'cop' ? 'rafid' : 'nisr', false, false, false, 0.3, 'chest', [(tx - P.x) / d, 0, (tz - P.z) / d]); }
    }
  }
  // ===== عجلة الأسلحة =====
  buildWheel() {
    if (this.el) return;
    const el = this.el = document.createElement('div'); el.id = 'wheel';
    el.innerHTML = `<div class="wring">${CATS.map((c, i) => { const a = i / CATS.length * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * 38, y = Math.sin(a) * 38; return `<button class="wseg" data-i="${i}" style="left:${50 + x}%;top:${50 + y}%"><i>${c.ic}</i><b></b><small></small><em></em></button>`; }).join('')}<div class="wmid"><b id="wName"></b><small id="wSub"></small><button id="wOk">تجهيز</button></div></div><p class="whint">اضغط القسم لاختياره، واضغط مرّة ثانية للتنقّل بين أسلحته</p>`;
    document.body.appendChild(el);
    el.addEventListener('pointerdown', e => {
      e.stopPropagation(); const b = e.target.closest('.wseg');
      if (e.target.id === 'wOk' || (!b && e.target === el)) { this.closeWheel(); return; }
      if (!b) return; const i = +b.dataset.i, c = CATS[i], L = this.items(c.k); if (!L.length) { Audio.play('dry'); return; }
      if (this.wCat === i) this.sel[c.k] = ((this.sel[c.k] || 0) + 1) % L.length; this.wCat = i; Audio.play('ui'); this.drawWheel();
    });
    el.addEventListener('wheel', e => { if (this.wCat == null) return; const c = CATS[this.wCat], L = this.items(c.k); if (L.length) { this.sel[c.k] = ((this.sel[c.k] || 0) + Math.sign(e.deltaY) + L.length) % L.length; this.drawWheel(); } }, { passive: true });
  }
  openWheel() {
    const g = this.g; if (!this.on || g.drive || g.paused || !g.mp || !g.mp.alive) return;
    this.wheelOn = true; Input.exitLock(); Input.reset(); g.slowMo = 0.25;
    const cur = this.cur; this.wCat = CATS.findIndex(c => this.items(c.k).includes(cur)); if (this.wCat < 0) this.wCat = 0;
    const L = this.items(CATS[this.wCat].k), ix = L.indexOf(cur); if (ix >= 0) this.sel[CATS[this.wCat].k] = ix;
    this.drawWheel(); this.el.classList.add('on'); Audio.play('ui');
  }
  closeWheel(silent) {
    if (!this.wheelOn) return; this.wheelOn = false; this.el && this.el.classList.remove('on'); this.g.slowMo = 0;
    if (!silent) { const c = CATS[this.wCat], L = this.items(c.k), id = L[(this.sel[c.k] || 0) % Math.max(1, L.length)]; if (id && id !== this.cur) this.equip(id); else if (id === this.cur && id !== 'none' && !this.g.mp.armed) this.equip(id); if (!Input.isTouch) Input.requestLock(); }
  }
  drawWheel() {
    const segs = this.el.querySelectorAll('.wseg');
    CATS.forEach((c, i) => {
      const L = this.items(c.k), b = segs[i], id = L[(this.sel[c.k] || 0) % Math.max(1, L.length)];
      b.classList.toggle('on', this.wCat === i); b.classList.toggle('empty', !L.length);
      b.querySelector('b').textContent = L.length ? this.label(id) : c.name; b.querySelector('small').textContent = L.length ? this.sub(id) : 'لا تملك شيئاً';
      b.querySelector('em').textContent = L.length > 1 ? `${(this.sel[c.k] || 0) % L.length + 1}/${L.length}` : '';
    });
    const c = CATS[this.wCat], L = this.items(c.k), id = L[(this.sel[c.k] || 0) % Math.max(1, L.length)];
    this.el.querySelector('#wName').textContent = id ? this.label(id) : c.name;
    this.el.querySelector('#wSub').textContent = id ? (NADES[id] ? NADES[id].desc : WEAPONS[id] && WEAPONS[id].desc ? WEAPONS[id].desc.slice(0, 70) : c.name) : 'اشترِ من محلّ السلاح أو المتجر';
  }
}
