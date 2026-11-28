// أنشطة القسم 5 (طور القصة): الوقود، المتجر، المطعم والكشك، الصيد وبيع السمك، تأجير الزوارق، السفر بين المدن،
// السباقات (الطريق، المقلع، الزوارق)، حرّاس السيطرة، السبّاحون وحياة البحيرة، وشراء السيارات من المعرض
import * as THREE from 'three';
import { HW, roadPt, roadZ, lakeY } from '../world/maps/highway.js';
import { VT, PRICE, RENT, PAINTS } from './vehicles.js';
import { Economy, fmtIQD, r250 } from './economy.js';
import { Progress } from './progress.js';
import { Audio } from '../core/audio.js';
import { Voices, voiceId } from '../core/voices.js';
import { lite } from '../core/voicekey.js';
import { Settings } from '../core/settings.js';
import { CharModel } from './chars.js';
import { waterAt } from '../sim/move.js';
import { TRIP_PER, TRIP_LINES, LINE_PER, FISH, MENU, KIOSK, RACES } from './tripdata.js';

const KEY = 'rafidain.trip.v1';
const $ = id => document.getElementById(id);
const near = (me, x, z, r) => Math.hypot(me.pos[0] - x, me.pos[2] - z) < r;
const pick = a => a[Math.floor(Math.random() * a.length)];

export class RoadTrip {
  constructor(g) { this.g = g; this.S = this.load(); this.on = false; this.cd = {}; this.models = []; this.race = null; this.fish = null; }
  load() { try { return Object.assign({ fish: [], best: {}, caught: {}, fines: 0 }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { fish: [], best: {}, caught: {}, fines: 0 }; } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } }
  get V() { return this.g.vehicles; }
  toast(t) { this.g.ui.toast(t); }
  // ===== الكلام: صوت مسجّل إن وُجد وإلا سطر مكتوب =====
  say(group, pos) {
    const t = pick(TRIP_LINES[group]), P = TRIP_PER[LINE_PER[group]], id = voiceId(P, t, false);
    if ((this.cd['say'] || 0) > this.t) return; this.cd['say'] = this.t + 1.2;
    if (Voices.has(id)) { const me = this.g.mp, d = pos && me ? Math.hypot(pos[0] - me.pos[0], pos[2] - me.pos[2]) : 2; Voices.play(id, Math.max(0.15, Math.min(1, 1.2 - d / 25)) * Settings.volume * (Settings.talk ?? 0.9), () => { }); }
    this.g.ui.toast(`${P.name}: ${lite(t)}`);
  }
  // ===== لوحة خيارات عامة =====
  menu(title, sub, items) {
    let el = $('tripMenu'); if (!el) { el = document.createElement('div'); el.id = 'tripMenu'; document.body.appendChild(el); }
    el.innerHTML = `<div class="tm"><h4>${title}</h4>${sub ? `<p>${sub}</p>` : ''}${items.map((o, i) => `<button class="tmb" data-i="${i}" ${o.dis ? 'disabled' : ''}><i>${o.icon || '•'}</i><span>${o.label}</span>${o.price != null ? `<small>${typeof o.price === 'number' ? fmtIQD(o.price) : o.price}</small>` : ''}</button>`).join('')}<button class="tmx">إغلاق</button></div>`;
    el.classList.add('on'); this.menuOn = true; this.g.paused !== undefined && (this.g.menuPause = true);
    const close = () => { el.classList.remove('on'); this.menuOn = false; this.g.menuPause = false; };
    el.querySelector('.tmx').onclick = e => { e.stopPropagation(); Audio.play('ui'); close(); };
    el.querySelectorAll('.tmb').forEach(b => b.onclick = e => { e.stopPropagation(); Audio.play('ui'); const o = items[+b.dataset.i]; if (o.dis) return; const keep = o.fn && o.fn(); if (!keep) close(); });
    el.onclick = e => { if (e.target === el) close(); };
  }
  closeMenu() { const el = $('tripMenu'); if (el) el.classList.remove('on'); this.menuOn = false; this.g.menuPause = false; }
  // ===== البداية والنهاية مع اللوبي =====
  start() {
    this.stop(); this.on = true; this.t = 0; const g = this.g;
    // حرّاس السيطرة بأسلحتهم
    for (const [id, x, z, yaw, w] of [['saif', 293.4, 20.4, Math.PI / 2, 'rafid'], ['ibrahim', 300.8, 21.8, -Math.PI / 2, 'rafid'], ['mohammed', 284, 6.2, Math.PI * 0.85, 'nisr']]) {
      const m = new CharModel(id, 1); m.setWeapon(w); m.root.position.set(x, z > 19 && z < 23 ? 0.22 : 0, z); g.scene.add(m.root); this.models.push({ m, yaw, kind: 'guard', x, z });
    }
    // سبّاحون بالبحيرة يدورون قرب الشاطئ
    for (let i = 0; i < 3; i++) { const m = new CharModel(['khaled', 'ibrahim', 'mohammed'][i], 0); m.setWeapon(null); g.scene.add(m.root); this.models.push({ m, kind: 'swim', c: [676 + i * 34, 50 + i * 3], r: 4 + i * 1.5, a: i * 2, sp: 0.18 + i * 0.03 }); }
    this.buildLake();
    this.buildRing();
  }
  stop() {
    const g = this.g; this.on = false; this.endRace(true); this.endFish(true); this.closeMenu();
    for (const o of this.models) g.scene.remove(o.m.root); this.models = [];
    if (this.lake) { g.scene.remove(this.lake.g); this.lake = null; }
    if (this.ringG) { g.scene.remove(this.ringG); this.ringG = null; }
  }
  // ===== زر الاستعمال =====
  interact(me) {
    if (!this.on || !me) return null; const g = this.g, VH = this.V, drv = VH.drive;
    if (this.fish) return this.fishUse();
    if (this.race) return this.race.st === 'run' ? { label: '🏳 انسحب من السباق', fn: () => this.endRace(false, 'انسحبتَ من السباق') } : null;
    // الوقود: سوق للمضخّة
    if (drv && drv.D.kind !== 'boat') for (const [x, z] of HW.gas.pumps) if (Math.abs(drv.x - x) < 3.6 && Math.abs(drv.z - z) < 5) {
      const c = VH.refuelCost(drv); return { label: drv.fuel > 0.97 ? '⛽ الخزّان ممتلئ' : `⛽ املأ الخزّان · ${fmtIQD(c)}`, fn: () => { if (drv.fuel > 0.97) return; const r = VH.refuel(drv); this.toast(r); if (r[0] === '⛽') { this.say('gasDone', [x, 0, z]); Audio.play('pour'); } } };
    }
    // سباق: من نقطة البداية
    for (const [k, R] of Object.entries(RACES)) { const s = R.start; if (near(me, s[0], s[1], R.kind === 'boat' ? 9 : 6) && (R.kind === 'boat' ? drv && drv.D.kind === 'boat' : !drv || drv.D.kind !== 'boat')) return { label: `🏁 ${R.name}`, fn: () => this.raceMenu(k) }; }
    // الصيد من الزورق (واقف بالبحيرة أو النهر)
    if (drv && drv.D.kind === 'boat' && Math.abs(drv.speed) < 0.6 && (drv.type === 'balam' || drv.type === 'fishboat')) return { label: '🎣 اصطد من الزورق', fn: () => this.startFish('من الزورق', true) };
    if (drv) return null;
    // المعرض
    if (near(me, HW.showroom[0], HW.showroom[1], 4.5)) return { label: '🚗 معرض سيارات الرافدين — اشترِ سيارة', fn: () => this.showroom() };
    // متجر المحطة
    if (near(me, 366.5, -20.5, 2.8)) return { label: '🛒 اشترِ ماءً وكعكاً · ' + fmtIQD(1500), fn: () => { if (!Economy.spend(1500)) return this.toast('ليس معك ' + fmtIQD(1500)); g.body && g.body.eat('bread'); g.body && (g.body.S.stamina = Math.min(100, g.body.S.stamina + 30)); this.say('shopHi', [366, 0, -21]); } };
    // المطعم
    { const R0 = HW.rest; if (me.pos[0] > R0.x0 && me.pos[0] < R0.x1 && me.pos[2] > R0.z0 + 1 && me.pos[2] < R0.z1) return { label: '🍽 قائمة مطعم الطريق', fn: () => this.restaurant() }; }
    if (near(me, HW.kiosk[0], HW.kiosk[1] + 1.4, 3)) return { label: '🍹 مرطّبات البحيرة', fn: () => this.kiosk() };
    if (near(me, HW.fishMarket[0], HW.fishMarket[1], 7)) return { label: this.S.fish.length ? `🐟 بِع سمكك (${this.S.fish.length})` : '🐟 سوق السمك', fn: () => this.sellFish() };
    if (near(me, HW.boatRent[0], HW.boatRent[1], 4)) return { label: '⛵ استأجر زورقاً', fn: () => this.rentMenu() };
    for (const s of HW.stops) if (near(me, s.x, s.z, 3.6)) return { label: '🚌 سافر من ' + s.name, fn: () => this.travelMenu(s) };
    for (const [x, z, name] of HW.fishing) if (near(me, x, z, 2.6) && !me.swim) return { label: '🎣 اصطد هنا', fn: () => this.startFish(name) };
    return null;
  }
  // ===== المعرض =====
  showroom() {
    const VH = this.V, n = VH.S.cars.length;
    this.menu('معرض سيارات الرافدين', `تُحفظ السيارة في كراج أبو جاسم (${n}/3) — رصيدك ${fmtIQD(Economy.money)}`, Object.entries(PRICE).map(([t, p]) => ({ icon: VT[t].kind === 'bike' ? '🏍' : VT[t].kind === 'tuk' ? '🛺' : t === 'truck' ? '🚚' : t === 'sport' ? '🏎' : '🚗', label: VT[t].name + ` — ${Math.round(VT[t].max * 3.6)} كم/س`, price: p, dis: n >= 3, fn: () => this.paintPick(t) })));
  }
  paintPick(t) { this.menu('اختر اللون — ' + VT[t].name, null, PAINTS.map(([n, c]) => ({ icon: `<b style="display:inline-block;width:18px;height:18px;border-radius:50%;background:#${c.toString(16).padStart(6, '0')};border:1px solid #fff"></b>`, label: n, fn: () => { this.toast(this.V.buy(t, c)); } }))); return true; }
  // ===== المطعم والكشك =====
  restaurant() {
    this.say('cookHi', [397, 0, 53]);
    const items = MENU.map(o => ({ icon: o.icon, label: o.name, price: o.price, fn: () => this.eat(o) }));
    const f = this.S.fish.filter(x => x.id !== 'junk'); if (f.length) items.unshift({ icon: '🔥', label: `اشوِ سمكتك (${FISH.find(x => x.id === f[0].id).name} ${f[0].w} كغم) مسقوفاً`, price: 3000, fn: () => { if (!Economy.spend(3000)) return this.toast('تحتاج ' + fmtIQD(3000)); this.S.fish.splice(this.S.fish.indexOf(f[0]), 1); this.save(); this.eat({ name: 'سمكتك المسقوفة', eat: 'eat', h: 2.2, price: 0 }, true); } });
    this.menu('مطعم الطريق', 'سمك مسقوف على الحطب، كباب، وشاي — الأكل يملأ الشبع ويرفع الطاقة', items);
  }
  eat(o, paid) {
    if (!paid && !Economy.spend(o.price)) { this.toast('ليس معك ' + fmtIQD(o.price)); return; }
    const B = this.g.body; if (B) { for (let i = 0; i < Math.round(o.h || 1); i++) B.eat(o.eat); B.S.stamina = Math.min(100, B.S.stamina + 20 * (o.h || 1)); }
    this.say('cookServe', [397, 0, 53]); this.toast(`🍽 ${o.name} — بالعافية`); Audio.play('healed');
  }
  kiosk() { this.menu('مرطّبات البحيرة', null, KIOSK.map(o => ({ icon: o.icon, label: o.name, price: o.price, fn: () => { if (!Economy.spend(o.price)) return this.toast('ليس معك ' + fmtIQD(o.price)); this.g.body && this.g.body.eat(o.eat); this.toast(o.icon + ' ' + o.name); } }))); }
  // ===== السمك =====
  sellFish() {
    const L = this.S.fish; if (!L.length) { this.say('fishNone', [HW.fishMarket[0], 0, HW.fishMarket[1]]); return; }
    let sum = 0; for (const f of L) { const F = FISH.find(x => x.id === f.id); sum += F ? F.kg * f.w : 0; } sum = r250(sum);
    this.menu('سوق السمك', `معك ${L.length} من الصيد`, [...L.map(f => { const F = FISH.find(x => x.id === f.id); return { icon: f.id === 'junk' ? '👞' : '🐟', label: `${F.name} — ${f.w} كغم`, price: r250(F.kg * f.w) }; }), { icon: '💰', label: 'بِع الكل', price: sum, fn: () => { Economy.earn(sum); this.S.fish = []; this.save(); this.say('fishBuy', [HW.fishMarket[0], 0, HW.fishMarket[1]]); this.toast('بعتَ صيدك بـ ' + fmtIQD(sum)); } }]);
  }
  startFish(spot, boat) {
    if (this.S.fish.length >= 12) return this.toast('سلّتك ممتلئة (12) — بِع صيدك في سوق السمك');
    const me = this.g.mp; this.fish = { st: 'wait', t: 0, wait: 2.5 + Math.random() * 5, spot, boat, hits: 0, miss: 0 };
    this.fish.yaw = me.yaw; Audio.play('splash', [me.pos[0] - Math.sin(me.yaw) * 6, -0.9, me.pos[2] - Math.cos(me.yaw) * 6], { k: 0.3 });
    this.fishUI(); this.toast('🎣 رميتَ الصنّارة… انتظر السحبة');
  }
  fishUse() {
    const F = this.fish;
    if (F.st === 'wait') return { label: '🎣 انتظر… (اضغط للسحب مبكّراً)', fn: () => this.endFish(false, 'سحبتَ الخيط مبكّراً — لا شيء') };
    if (F.st === 'bite') return { label: '❗ اسحب الآن!', fn: () => { F.st = 'reel'; F.t = 0; F.fish = this.rollFish(F); F.zone = F.fish.zone; F.zc = 0.2 + Math.random() * 0.6; this.fishUI(); } };
    if (F.st === 'reel') return { label: '🎯 اضغط عندما يكون المؤشّر في الأخضر', fn: () => { const m = this.fishMark(); if (Math.abs(m - F.zc) < F.zone / 2) { F.hits++; Audio.play('ui'); F.zc = 0.15 + Math.random() * 0.7; F.zone *= 0.9; if (F.hits >= 3) this.catchFish(); } else { F.miss++; Audio.play('lock'); if (F.miss >= 2) this.endFish(false, 'أفلتت السمكة! حاول مرّة أخرى'); } this.fishUI(); } };
    return null;
  }
  rollFish(F) { const deep = F.boat || /الجزيرة|الصخور/.test(F.spot) ? 1 : 0, L = FISH.map(f => ({ f, p: f.p * (deep && (f.id === 'shabbout' || f.id === 'gold' || f.id === 'qattan') ? 2 : 1) })); let r = Math.random() * L.reduce((s, o) => s + o.p, 0); for (const o of L) { r -= o.p; if (r <= 0) return o.f; } return FISH[0]; }
  fishMark() { const F = this.fish; return 0.5 + 0.5 * Math.sin(F.t * (2.6 + F.hits * 0.8)); }
  catchFish() {
    const F = this.fish, f = F.fish, w = Math.round((f.w[0] + Math.random() * (f.w[1] - f.w[0])) * 10) / 10;
    this.S.fish.push({ id: f.id, w }); this.S.caught[f.id] = (this.S.caught[f.id] || 0) + 1; this.save();
    if (f.id !== 'junk') { Progress.mark('coll', 'fish_' + f.id); this.g.body && this.g.body.gain && this.g.body.gain('swim', 1); }
    this.endFish(false, f.id === 'junk' ? '👞 اصطدتَ… حذاءً قديماً!' : `🐟 اصطدتَ ${f.name} وزنه ${w} كغم!`); Audio.play('splash', null, { k: 0.4 });
  }
  endFish(silent, msg) { if (!this.fish) return; this.fish = null; this.fishUI(); if (this.rod) { this.rod.visible = false; this.rod.userData.line.visible = false; this.rod.userData.bob.visible = false; } if (!silent && msg) this.toast(msg); }
  fishUI() {
    let el = $('fishUI'); if (!el) { el = document.createElement('div'); el.id = 'fishUI'; document.body.appendChild(el); }
    const F = this.fish; if (!F) { el.classList.remove('on'); return; } el.classList.add('on');
    if (F.st === 'reel') el.innerHTML = `<b>اسحب ${F.fish.id === 'gold' ? '— سمكة ثقيلة!' : ''}</b><div class="fb"><i class="fz" style="left:${(F.zc - F.zone / 2) * 100}%;width:${F.zone * 100}%"></i><i class="fm" id="fishM"></i></div><span class="fdots">${'●'.repeat(F.hits)}${'○'.repeat(3 - F.hits)} · أخطاء ${F.miss}/2</span>`;
    else el.innerHTML = `<b>${F.st === 'bite' ? '❗ السمكة تسحب!' : '🎣 انتظر السحبة…'}</b>`;
  }
  // ===== تأجير الزوارق =====
  rentMenu() {
    this.say('boatHi', [HW.boatRent[0], 0, HW.boatRent[1]]);
    this.menu('تأجير الزوارق', 'يظهر الزورق عند رصيف الزوارق وتركبه مباشرة — يعود للمؤجّر حين تتركه', Object.entries(RENT).map(([t, p]) => ({ icon: t === 'speedboat' ? '🚤' : '⛵', label: VT[t].name, price: p, fn: () => {
      if (!Economy.spend(p)) return this.toast('تحتاج ' + fmtIQD(p)); const VH = this.V; VH.removeTemp('rent');
      const [x, z, yaw] = pick(HW.boatSpawn), V = VH.spawnTemp(t, x, z, yaw, 'rent'); VH.enter(V); this.toast('⛵ استأجرتَ ' + VT[t].name);
    } })));
  }
  // ===== السفر بين المدن =====
  travelMenu(from) {
    const fare = 2500, me = this.g.mp;
    if (from.id === 'bus' || from.id === 'city') this.say('driverCall', [from.x, 0, from.z]);
    const items = HW.stops.filter(s => s.id !== from.id).map(s => ({ icon: '🚌', label: s.name, price: fare, fn: () => this.travel(s, fare) }));
    for (const c of ['تكريت', 'سامرّاء', 'البصرة', 'الموصل']) items.push({ icon: '🔒', label: c + ' — قريباً مع توسعة الخريطة', price: '—', dis: true });
    this.menu('السفر بين المدن', 'الطريق يستغرق لحظات — اجلس وارتح', items);
  }
  travel(s, fare) {
    if (!Economy.spend(fare)) return this.toast('الأجرة ' + fmtIQD(fare)); const g = this.g, me = g.mp; if (!me) return;
    this.say('driverGo', [me.pos[0], 0, me.pos[2]]);
    let f = $('fadeFx'); if (!f) { f = document.createElement('div'); f.id = 'fadeFx'; document.body.appendChild(f); }
    f.textContent = '🚌 في الطريق إلى ' + s.name + '…'; f.classList.add('on');
    setTimeout(() => { const toRoad = s.z < roadZ(s.x) ? -1 : 1; me.pos[0] = s.x + 2.5; me.pos[2] = s.z + toRoad * 1.6; me.pos[1] = 0.1; me.vel[0] = me.vel[1] = me.vel[2] = 0; this.g.yaw = Math.atan2(-(s.x - me.pos[0]), -(roadZ(s.x) - me.pos[2])); }, 700);
    setTimeout(() => { f.classList.remove('on'); this.toast('وصلتَ: ' + s.name); Progress.mark('coll', 'stop_' + s.id); }, 1700);
  }
  // ===== السباقات =====
  raceMenu(k) {
    const R = RACES[k], b = this.S.best[k];
    this.say('raceGo', [R.start[0], 0, R.start[1]]);
    this.menu(R.name, R.sub + (b ? ` — أفضل وقت لك ${b.toFixed(2)} ث` : ''), [
      { icon: '🥇', label: `ذهبية: أقل من ${R.medals[0]} ث`, price: R.prize[0] }, { icon: '🥈', label: `فضية: أقل من ${R.medals[1]} ث`, price: R.prize[1] }, { icon: '🥉', label: `برونزية: أقل من ${R.medals[2]} ث`, price: R.prize[2] },
      { icon: '🏁', label: this.V.drive ? 'ابدأ السباق بمركبتك' : 'ابدأ — المنظّم يعيرك سيارة سباق', fn: () => this.startRace(k) },
    ]);
  }
  racePts(k) {
    if (k === 'highway') { const E = [440, 520, 590, 650].map(x => [...roadPt(x, 4.3)]), W = [640, 560, 480, 400, 341].map(x => [...roadPt(x, -4.3)]); return [...E, [707, roadZ(707)], ...W]; }
    if (k === 'quarry') return [[525, -12], [525, -26], [515, -31.5], [480, -31.5], [462, -36.5], [500, -36.5], [510, -47], [488, -48]];
    return [[652, 92], [690, 86], [724, 96], [724, 116], [700, 126], [676, 112], [646, 78]];
  }
  startRace(k) {
    const R = RACES[k], VH = this.V, g = this.g; let V = VH.drive;
    if (R.kind === 'car' && (!V || V.D.kind === 'boat')) { VH.removeTemp('race'); V = VH.spawnTemp('sport', R.start[0], R.start[1], R.start[2], 'race', { color: 0xffd21e }); VH.enter(V); }
    if (!V) return; V.x = R.start[0]; V.z = R.start[1]; V.yaw = R.start[2]; V.speed = 0; V.side = 0; V.y = VH.ground(V, V.x, V.z); VH.place(V); g.yaw = V.yaw; if (V.fuel < 0.4) V.fuel = 0.4;
    const pts = this.racePts(k).map(([x, z]) => ({ x, z, y: R.kind === 'boat' ? HW.lake.y : this.groundAt(x, z) }));
    this.race = { k, R, pts, i: 0, t: 0, st: 'count', c: 3.5 }; VH.freeze = true; this.showRings(); this.raceHud();
  }
  groundAt(x, z) { const h = this.g.world.ray(x, 10, z, 0, -1, 0, 30, 6); return h ? 10 - h.t : 0; }
  endRace(silent, msg) {
    if (!this.race) return; this.race = null; this.V.freeze = false; if (this.ringG) this.ringG.visible = false; this.raceHud(); this.g.wps && this.g.wps.clearMine && this.g.wps.clearMine(); if (!silent && msg) this.toast(msg);
  }
  finishRace() {
    Audio.play('roundWin');
    const r = this.race, R = r.R, t = r.t, m = R.medals.findIndex(v => t <= v), b = this.S.best[r.k];
    if (!b || t < b) { this.S.best[r.k] = t; this.save(); }
    if (m >= 0) { const prize = R.prize[m]; Economy.earn(prize); if (m === 0) Progress.mark('coll', 'race_' + r.k); this.say('raceWin', [this.g.mp.pos[0], 0, this.g.mp.pos[2]]); this.endRace(false, `${['🥇 ذهبية', '🥈 فضية', '🥉 برونزية'][m]}! وقتك ${t.toFixed(2)} ث — الجائزة ${fmtIQD(prize)}`); }
    else { this.say('raceLose', [this.g.mp.pos[0], 0, this.g.mp.pos[2]]); this.endRace(false, `وقتك ${t.toFixed(2)} ث — لم تحقّق ميدالية`); }
    Audio.play('ui');
  }
  raceHud() {
    let el = $('raceHud'); if (!el) { el = document.createElement('div'); el.id = 'raceHud'; document.body.appendChild(el); }
    const r = this.race; if (!r) { el.classList.remove('on'); return; } el.classList.add('on');
    el.innerHTML = r.st === 'count' ? `${r.R.name}<b>${Math.max(1, Math.ceil(r.c - 0.5))}</b>` : `${r.R.name} · ${r.i}/${r.pts.length}<b>${r.t.toFixed(1)}</b>`;
  }
  buildRing() {
    const g = this.g; this.ringG = new THREE.Group(); this.ringG.visible = false; g.scene.add(this.ringG);
    const mk = (c, o) => { const m = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.2, 10, 40), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); this.ringG.add(m); return m; };
    this.ringA = mk(0xffd21e, 0.95); this.ringB = mk(0xffffff, 0.35);
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 30, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd21e, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending })); fl.position.y = 15; this.ringA.add(fl); this.beam = fl;
  }
  showRings() {
    const r = this.race; if (!r || !this.ringG) return; this.ringG.visible = true;
    const set = (m, i) => { const p = r.pts[i]; m.visible = !!p; if (!p) return; const n = r.pts[i + 1] || r.pts[i - 1] || p, a = Math.atan2(n.x - p.x, n.z - p.z); m.position.set(p.x, p.y + 2.4, p.z); m.rotation.set(0, a, 0); };
    set(this.ringA, r.i); set(this.ringB, r.i + 1); this.beam.rotation.set(0, 0, 0);
    const p = r.pts[r.i]; if (p && this.g.wps && this.g.wps.setMine) this.g.wps.setMine(p.x, p.z, false, r.i === r.pts.length - 1 ? 'خط النهاية' : 'النقطة ' + (r.i + 1));
  }
  // ===== حياة البحيرة: بط، أسماك، أوراق زنبق، قصب، نوارس =====
  buildLake() {
    const g = this.g, L = HW.lake, G = new THREE.Group(); g.scene.add(G); const Lk = this.lake = { g: G, ducks: [], gulls: [], t: 0 };
    const D = new THREE.Object3D(), rnd = (a, b) => a + Math.random() * (b - a);
    // بط: جسم وراس ومنقار
    const body = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.8 }), head = new THREE.MeshStandardMaterial({ color: 0x1f5a34, roughness: 0.5 }), bill = new THREE.MeshStandardMaterial({ color: 0xe0a020 });
    for (let k = 0; k < 3; k++) { const c = [rnd(L.x0 + 30, L.x1 - 30), rnd(60, 130)]; for (let i = 0; i < 4; i++) { const d = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), body); b.scale.set(0.8, 0.6, 1.3); d.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), head); h.position.set(0, 0.16, -0.2); d.add(h); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), bill); bk.rotation.x = -Math.PI / 2; bk.position.set(0, 0.15, -0.31); d.add(bk); G.add(d); Lk.ducks.push({ o: d, c, a: i * 0.7 + k, r: 1.4 + i * 0.5, sp: rnd(0.1, 0.16) }); } }
    // نوارس تحوم
    const gm = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) { const b = new THREE.Group(); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.22), gm); w.position.x = s * 0.35; b.add(w); b.userData['w' + s] = w; } const bd = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), gm); bd.scale.set(0.8, 0.8, 2.2); b.add(bd); G.add(b); Lk.gulls.push({ o: b, c: [rnd(640, 760), rnd(60, 120)], r: rnd(12, 30), h: rnd(9, 18), a: rnd(0, 6), sp: rnd(0.15, 0.3) }); }
    // أسماك تحت الماي
    const fg = new THREE.SphereGeometry(0.5, 8, 6); fg.scale(0.3, 0.38, 1); const fm = new THREE.MeshStandardMaterial({ color: 0x9a9a7a, roughness: 0.4, metalness: 0.4 });
    Lk.fish = new THREE.InstancedMesh(fg, fm, 60); Lk.fishD = []; for (let i = 0; i < 60; i++) Lk.fishD.push({ c: [rnd(L.x0 + 20, L.x1 - 20), rnd(55, 140)], r: rnd(1, 4), a: rnd(0, 6), sp: rnd(0.4, 0.9), s: rnd(0.25, 0.6) }); G.add(Lk.fish); Lk.fish.frustumCulled = false;
    // أوراق زنبق وقصب على الأطراف
    const lp = new THREE.CircleGeometry(0.45, 10, 0.3, Math.PI * 1.85); lp.rotateX(-Math.PI / 2); const lpi = new THREE.InstancedMesh(lp, new THREE.MeshStandardMaterial({ color: 0x3f7a34, roughness: 0.6 }), 80);
    for (let i = 0; i < 80; i++) { const side = i % 3, x = side === 0 ? rnd(L.x0 + 4, L.x0 + 14) : side === 1 ? rnd(L.x1 - 14, L.x1 - 4) : rnd(L.x0 + 20, L.x1 - 20), z = side === 2 ? rnd(L.z1 - 14, L.z1 - 6) : rnd(60, 140); D.position.set(x, L.y + 0.02, z); D.rotation.set(0, rnd(0, 6), 0); D.scale.setScalar(rnd(0.6, 1.4)); D.updateMatrix(); lpi.setMatrixAt(i, D.matrix); } G.add(lpi);
    const rg = new THREE.ConeGeometry(0.03, 1, 4, 1, true); rg.translate(0, 0.5, 0); const ri = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0x7a8a3a, roughness: 0.9, side: THREE.DoubleSide }), 260);
    for (let i = 0; i < 260; i++) { const side = i % 4, x = side === 0 ? rnd(L.x0 + 2, L.x0 + 9) : side === 1 ? rnd(L.x1 - 9, L.x1 - 2) : side === 2 ? rnd(L.x0 + 8, L.x1 - 8) : rnd(770, 790), z = side === 2 ? rnd(L.z1 - 10, L.z1 - 3) : side === 3 ? rnd(36, 44) : rnd(48, 146), y = Math.max(-1.6, lakeY(x, z)); D.position.set(x, y, z); D.rotation.set(rnd(-0.15, 0.15), rnd(0, 6), rnd(-0.15, 0.15)); D.scale.set(1, rnd(1.4, 2.8), 1); D.updateMatrix(); ri.setMatrixAt(i, D.matrix); } G.add(ri);
  }
  // ===== كل إطار =====
  update(dt) {
    if (!this.on) return; const g = this.g, me = g.mp; if (!me) return; this.t = (this.t || 0) + dt; const VH = this.V, drv = VH.drive;
    const cam = g.camera.position, nearLake = cam.x > 560 && cam.z > 0;
    // الحرّاس والسبّاحون (نحدّثهم بس إذا قريبين)
    for (const o of this.models) {
      const m = o.m;
      if (o.kind === 'guard') { const d = Math.hypot(cam.x - o.x, cam.z - o.z); m.root.visible = d < 90; if (!m.root.visible) continue; const look = d < 14 ? Math.atan2(-(me.pos[0] - o.x), -(me.pos[2] - o.z)) : o.yaw; m.update({ alive: true, yaw: look, pitch: -0.05, speed: 0, vx: 0, vz: 0, crouch: 0, onGround: true, lean: 0, hurt: 9, ads: 0, reloading: false, fireT: 0 }, dt); }
      else { m.root.visible = nearLake; if (!nearLake) continue; o.a += dt * o.sp; const x = o.c[0] + Math.cos(o.a) * o.r, z = o.c[1] + Math.sin(o.a) * o.r * 0.6, vx = -Math.sin(o.a) * o.r * o.sp, vz = Math.cos(o.a) * o.r * 0.6 * o.sp; m.root.position.set(x, HW.lake.y - 1.35, z); m.update({ alive: true, swim: true, under: false, yaw: Math.atan2(-vx, -vz), pitch: 0, speed: 1.4, vx, vz, crouch: 0, onGround: false, lean: 0, hurt: 9, ads: 0 }, dt); }
    }
    // السيطرة: تخفيف السرعة
    const inCk = me.pos[0] > HW.check.x0 && me.pos[0] < HW.check.x1 && me.pos[2] > 11 && me.pos[2] < 31;
    if (inCk && !this.ckIn) { this.ckIn = true; this.ckWarned = false; }
    if (inCk && drv) { const kmh = Math.abs(drv.speed) * 3.6; if (kmh > 45 && !this.ckWarned) { this.ckWarned = true; this.S.fines = (this.S.fines || 0) + 1; this.save(); if (this.S.fines % 3 === 0) { const f = 25000; Economy.spend(Math.min(f, Economy.money)); this.say('guardFine', [298, 0, 21]); this.toast('🚨 غرامة سرعة عند السيطرة: ' + fmtIQD(f)); } else this.say('guardFast', [298, 0, 21]); } else if (kmh < 22 && !this.ckWarned && (this.cd.ck || 0) < this.t) { this.cd.ck = this.t + 25; this.ckWarned = true; this.say('guardOk', [298, 0, 21]); } }
    if (!inCk) this.ckIn = false;
    // نداءات قريبة (بائع السمك، السائق، المنقذ، الطبّاخ)
    for (const [grp, x, z] of [['fishCall', HW.fishMarket[0], HW.fishMarket[1]], ['driverCall', 740, -6], ['lifeCall', 724, 35.5], ['cookHi', 397, 53], ['gasHi', 344.5, 1.5]]) { const d = Math.hypot(me.pos[0] - x, me.pos[2] - z); if (d < 9 && (this.cd[grp] || 0) < this.t && !this.menuOn) { this.cd[grp] = this.t + 45 + Math.random() * 30; this.say(grp, [x, 0, z]); } }
    // الصيد: الصنّارة والخيط والطافية
    if (this.fish) {
      const F = this.fish; F.t += dt;
      if (Math.hypot(me.vel[0], me.vel[2]) > 1.5 && !F.boat || (F.boat && !drv) || me.swim) { this.endFish(false, 'ابتعدتَ — ضاعت الرمية'); }
      else { if (F.st === 'wait' && F.t > F.wait) { F.st = 'bite'; F.t = 0; Audio.play('splash', null, { k: 0.25 }); this.fishUI(); if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) { } }
        else if (F.st === 'bite' && F.t > 1.3) { F.st = 'wait'; F.t = 0; F.wait = 2 + Math.random() * 4; this.toast('فاتتك السحبة… انتظر الثانية'); this.fishUI(); }
        else if (F.st === 'reel') { F.t += 0; const mk = document.getElementById('fishM'); if (mk) mk.style.left = (this.fishMark() * 100) + '%'; }
        this.drawRod(me, F); }
    }
    // السباق
    const r = this.race;
    if (r) {
      const V = drv; if (!V) { this.endRace(false, 'نزلتَ من المركبة — انتهى السباق'); }
      else if (r.st === 'count') { V.speed = 0; const c0 = Math.ceil(r.c); r.c -= dt; if (Math.ceil(r.c) !== c0 && r.c > 0) Audio.play('ui'); if (r.c <= 0) { r.st = 'run'; this.V.freeze = false; Audio.play('go'); this.toast('انطلق!'); } this.raceHud(); }
      else { r.t += dt; const p = r.pts[r.i]; if (Math.hypot(V.x - p.x, V.z - p.z) < (r.R.kind === 'boat' ? 6 : 5.2)) { r.i++; Audio.play('ui'); if (r.i >= r.pts.length) { this.finishRace(); } else this.showRings(); } if (this.race) { this.raceHud(); if (r.t > r.R.medals[2] * 2.5) this.endRace(false, 'انتهى الوقت'); } }
      if (this.ringA) this.ringA.rotation.z += dt * 0.8;
    }
    // حياة البحيرة
    const Lk = this.lake; if (Lk) { Lk.g.visible = nearLake; if (nearLake) {
      Lk.t += dt; const t = Lk.t, D = new THREE.Object3D();
      for (const d of Lk.ducks) { d.a += dt * d.sp; const x = d.c[0] + Math.cos(d.a) * d.r * 3, z = d.c[1] + Math.sin(d.a) * d.r * 2; d.o.position.set(x, HW.lake.y + 0.06 + Math.sin(t * 2 + d.a) * 0.02, z); d.o.rotation.y = -d.a + Math.PI; }
      for (const b of Lk.gulls) { b.a += dt * b.sp; const x = b.c[0] + Math.cos(b.a) * b.r, z = b.c[1] + Math.sin(b.a) * b.r; b.o.position.set(x, b.h + Math.sin(t + b.a) * 1.2, z); b.o.rotation.set(0, -b.a, 0.3); const f = Math.sin(t * 7 + b.r) * 0.5; b.o.userData['w-1'].rotation.z = f; b.o.userData.w1.rotation.z = -f; }
      Lk.fishD.forEach((f, i) => { f.a += dt * f.sp * 0.3; const x = f.c[0] + Math.cos(f.a) * f.r * 3, z = f.c[1] + Math.sin(f.a) * f.r * 2; let fx = 0, fz = 0; if (me.swim) { const dx = x - me.pos[0], dz = z - me.pos[2], dd = Math.hypot(dx, dz); if (dd < 4) { fx = dx / dd * (4 - dd); fz = dz / dd * (4 - dd); } } D.position.set(x + fx, Math.max(lakeY(x, z) + 0.4, HW.lake.y - 1.6 - (i % 3) * 0.5), z + fz); D.rotation.set(0, -f.a + Math.PI, Math.sin(t * 8 + i) * 0.15); D.scale.setScalar(f.s); D.updateMatrix(); Lk.fish.setMatrixAt(i, D.matrix); });
      Lk.fish.instanceMatrix.needsUpdate = true;
    } }
  }
  drawRod(me, F) {
    if (!this.rod) { const G = this.rod = new THREE.Group(); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 2.4, 6), new THREE.MeshStandardMaterial({ color: 0x3a2a1a })); rod.position.y = 1.2; rod.rotation.x = 0; G.add(rod); G.userData.rod = rod;
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -5)]), new THREE.LineBasicMaterial({ color: 0xe8e8e8, transparent: true, opacity: 0.7 })); G.userData.line = line; this.g.scene.add(line);
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0x501008 })); G.userData.bob = bob; this.g.scene.add(bob); this.g.scene.add(G); }
    const G = this.rod; G.visible = true; G.userData.line.visible = true; G.userData.bob.visible = true;
    const yaw = F.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), hx = me.pos[0] + fx * 0.35 - fz * 0.25, hz = me.pos[2] + fz * 0.35 + fx * 0.25, hy = me.pos[1] + 1.05;
    G.position.set(hx, hy - 0.3, hz); G.rotation.set(-0.9, yaw, 0, 'YXZ');
    const tip = new THREE.Vector3(0, 2.4, 0).applyEuler(G.rotation).add(G.position), wy = waterAt(this.g.world, me.pos[0] + fx * 7, me.pos[2] + fz * 7) ?? HW.lake.y;
    const by = wy + (F.st === 'bite' ? -0.12 + Math.sin(this.t * 25) * 0.06 : Math.sin(this.t * 2) * 0.02), bx = me.pos[0] + fx * 7, bz = me.pos[2] + fz * 7;
    G.userData.bob.position.set(bx, by, bz); G.userData.line.geometry.setFromPoints([tip, new THREE.Vector3(bx, by + 0.05, bz)]);
  }
}
