// القسم 11: تشغيل «محلة الجهاد» — العتمة والضباب، سكّان المحلّة، دوريّات الغزاة والمرتزقة بعدّاد الشكّ (التنكّر يبطّئه)،
// ولمّا تنكشف: نفس الأشخاص يشهرون سلاحهم ويقاتلونك (ذكاء بسيط: يحتمون، يبدّلون المخزن، يلاحقونك) — الغزاة يتكلّمون إنگليزي مع ترجمة بالشريط.
// ومحرّك مهامّ القصة (الفصل الأوّل 1–5) والمهامّ الجانبية الثماني بخطوات: ذهاب، كلام، لحاق، تصوير، تسلّل، اختيار،
// مطاردة سيّارة، قتال، فتح زنازين، مرافقة، بحث، ونقاط تفاعل. الحوارات تمرّ بمشهد المهامّ السينمائي (quests.play) وبأصوات مسجّلة.
import * as THREE from 'three';
import { DC, DC_STREETS } from '../world/maps/darkcity.js';
import { DPER, DSPOT, DSTORY, INV_LINES, MERC_LINES, EN, HAMZA_SEAT, DC_FOLK, DC_FOLK_PER } from './darkdata.js';
import { freeSpot } from './ambient.js';
import { missionPassed } from '../ui/passed.js';
import { Economy, fmtIQD, ammoOf } from './economy.js';
import { Audio } from '../core/audio.js';
import { Voices, voiceId } from '../core/voices.js';
import { Progress } from './progress.js';
import { installDarkX } from './darkx.js';
import { installDarkN } from './darkn.js';
import { installFinale } from './finale.js';
import { Settings } from '../core/settings.js';

const KEY = 'rafidain.dark.v1';
const load = () => { try { return Object.assign({ done: {}, flags: {}, cells: false, power: false }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { done: {}, flags: {} }; } };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const $ = id => document.getElementById(id);
const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const pick = a => a[Math.floor(Math.random() * a.length)];
// دوريّات الغزاة والمرتزقة (مسارات) وحرّاس ثابتون
const PATROLS = [
  { route: [[-150, -27], [-200, -27], [-200, -25]], who: 'inv' },
  { route: [[-233, -27], [-300, -27], [-300, -25]], who: 'merc' },
  { route: [[-203, 0], [-203, 25.5], [-263, 25.5], [-263, 0]], who: 'merc2' },
  { route: [[-323, -27], [-389, -27], [-389, 0], [-357, -24]], who: 'inv2' },
  { route: [[-178, -14], [-178, 12], [-166, 12], [-166, -14]], who: 'merc' }, // السوق السوداء
];
// حرّاس ثابتون: سيطرة البوابة (غازٍ + مرتزق يترجم)، بيت الوكيل (مرتزقة)، المعتقل ومقرّ الغزاة (غزاة)
const GUARDS = [[-133.5, 22.8, -Math.PI / 2, 'inv'], [-133.5, 28.2, -Math.PI / 2, 'merc'], [-292, -32.4, 0, 'merc2'], [-296, -32.4, 0, 'merc'], [-361.5, -22.6, Math.PI, 'inv'], [-352.5, -22.6, Math.PI, 'inv2'], [-357, -33.6, 0, 'officer']];
const HP = { inv: 70, inv2: 70, officer: 85, merc: 55, merc2: 55, jaber: 110 };
const STREET_PTS = (() => { const L = []; for (let x = -150; x > -390; x -= 15) { L.push([x, -27], [x, 25.5]); } for (const x of DC_STREETS.ns) for (let z = -68; z < 25; z += 12) L.push([x, z]); return L; })();

export class Dark {
  constructor(game) { this.g = game; this.S = load(); this.on = false; this.t = 0; this.act = null; this.offer = null; this.actors = {}; this.crows = []; this.folk = []; this.dim = 0; this.eye = 0; this.hide = {}; this.subT = 0; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } }
  inDC(x, z, m = 0) { const r = DC.rect; return x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m; }
  start() {
    this.on = true; this.t = 0; this.act = null; this.offer = null; this.popT = 0;
    this.mark = this.mkMark(); this.mkCells();
  }
  stop() {
    this.endMission(); for (const k of Object.keys(this.actors)) this.dropActor(k); this.clearPop();
    if (this.mark) { this.g.scene.remove(this.mark); this.mark = null; } for (const c of this.cellMesh || []) this.g.scene.remove(c.m); this.cellMesh = null; this.unCells(); this.powerOff();
    if (this.g.weather) this.g.weather.dim = 0; this.on = false; this.eyeHud(0); this.sub(null);
  }
  // ====================== الشخصيات (ممثّلون) ======================
  per(id) { return DPER[id] || DC_FOLK_PER; }
  actor(id) { return this.actors[id] || null; }
  // '@inv' و'@merc'...: إذا ما عنده ممثّل ثابت، ناخذ أقرب واحد من نفس النوع (حارس السيطرة مثلاً) حتى يظهر باللقطة
  civOf(who) { const id = who.slice(1), a = this.actors[id]; if (a) return a.c; const me = this.g.mp; let best = null, bd = 60; for (const C of this.crows) { if (C.who !== id || C.w.dead || !C.w.c.alive) continue; const d = me ? Math.hypot(C.w.n.x - me.pos[0], C.w.n.z - me.pos[2]) : 0; if (d < bd) { bd = d; best = C; } } return best ? best.w.c : null; }
  personaOf(who) { return DPER[who.slice(1)] || DC_FOLK_PER; }
  spawnActor(id, x, z, o = {}) {
    if (this.actors[id]) return this.actors[id];
    const A = this.g.ambient; if (!A || !A.on) return null; const P = DPER[id] || {};
    if (o.free) [x, z] = freeSpot(this.g.world, x, z);
    const w = A.spawn(P.look || 'citizen', x, z, { name: P.name, sp: o.sp || 1.15, keep: true, pose: o.sit ? 'sit' : 'stand', stool: false, yaw: o.yaw || 0, seed: 900 + id.length * 37 });
    w.c.per = P; w.c.name = P.name; w.stroll = false; w.dc = id; if (o.yaw !== undefined) { w.n.yaw = o.yaw; w.c.root.rotation.y = o.yaw; }
    if (P.kid) { w.c.root.scale.setScalar(0.64); w.sp = 1.5; }
    if (o.lie) w.lie = true; this.actors[id] = w; return w;
  }
  protects(w) { if (!this.act) return false; for (const v of Object.values(this.actors)) if (v === w) return true; return !!(this.act.esc && this.act.esc.includes(w)); }
  dropActor(id) { const w = this.actors[id]; if (!w) return; w.remove(); const A = this.g.ambient; if (A) A.walkers = A.walkers.filter(o => o !== w); delete this.actors[id]; }
  // ====================== العلامة الذهبيّة فوق صاحب المهمّة ======================
  mkMark() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#e8c040'; x.strokeStyle = '#3a2a06'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#2a1a02'; x.font = "900 70px 'Cairo', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★', 64, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); s.scale.set(0.6, 0.6, 1); s.renderOrder = 9; s.visible = false; this.g.scene.add(s); return s;
  }
  available() {
    if (this.act) return []; const Q = this.g.quests; if (Q && Q.act) return [];
    // القسم 14 (أ): مهامّ القصة بالتتابع — تظهر وحدة بس (أوّل مهمّة قصة ما انتهت وشرطها متحقّق)، والجانبية كلّها متاحة
    const ok = m => !this.S.done[m.id] && (!m.req || this.S.done[m.req]) && !((this.cd || {})[m.id] > this.t), nx = DSTORY.find(m => m.main && ok(m));
    return DSTORY.filter(m => ok(m) && (!m.main || m === nx));
  }
  giverSpot(m) { const id = m.giver.slice(1); const s = DSPOT[id]; return s ? [s[0], s[1]] : null; }
  // للخريطة: نجوم ذهبيّة لكل مهمّة متاحة (القصة بحرف «ح» حمزة)
  marks() { const L = []; if (!this.on) return L; for (const m of this.available()) { const p = this.giverSpot(m); if (p) L.push({ x: p[0], z: p[1], col: m.main ? '#ffd23a' : 'rgba(200,170,90,.55)', glyph: m.main ? 'ح' : '!', dot: true, faint: !m.main, big: !!m.main }); } return L; }
  // ====================== كل إطار ======================
  update(dt) {
    if (!this.on) return; this.t += dt; const g = this.g, me = g.mp; if (!me) return;
    const P = g.drive ? [g.drive.x, 0, g.drive.z] : me.pos, inside = this.inDC(P[0], P[2]);
    // العتمة: الحيّ بلا كهرباء — ضوء أخفت وضباب رمادي
    this.dim += ((inside && !this.S.dawn ? 1 : 0) - this.dim) * Math.min(1, dt * 0.6); if (g.weather) g.weather.dim = this.dim;
    // السكّان والأعداء يظهرون لمّا تقرب من الحيّ
    if ((this.popT -= dt) <= 0) { this.popT = 1.5; const near = this.inDC(P[0], P[2], 40); if (near && !this.popd) this.populate(); else if (!this.inDC(P[0], P[2], 110) && this.popd) this.clearPop(); }
    // الشخصيات الثابتة (أصحاب المهامّ) لمّا تكون قريب
    if ((this.spT = (this.spT || 0) - dt) <= 0) { this.spT = 1; for (const [id, s] of this.spots()) { const d = Math.hypot(s[0] - P[0], s[1] - P[2]), busy = this.act && this.act.own && this.act.own[id], want = this.want(id); if (d < 75 && !this.actors[id] && want && !busy) { const w = this.spawnActor(id, s[0], s[1], { yaw: s[2], sit: s[3] === 'sit' }); if (w) w.home = s[3] === 'sit' ? null : s; } else if (this.actors[id] && !busy && (d > 95 || !want)) this.dropActor(id); } }
    // أهل القصّة: يلتفتون لك لمّا تقرب (ويرجعون لوقفتهم)، وإذا قُتل أحدهم يغيب فترة — وإذا كانت المهمّة تحتاجه تفشل
    for (const [id, w] of Object.entries(this.actors)) {
      if (w.killed) { delete this.actors[id]; this.hide[id] = this.t + 150; if (this.act && this.act.own[id]) { this.fail('قُتِلَ ' + (w.c.name || '') + '... فشلت المهمّة'); return; } continue; }
      if (w.path || w.lie || w.hidden || w.n.pose === 'sit' || g.cine || (this.act && this.act.own[id] && (this.act.steps[this.act.i] || {}).follow)) continue;
      const d = Math.hypot(w.n.x - P[0], w.n.z - P[2]), tgt = d < 5.5 ? Math.atan2(-(P[0] - w.n.x), -(P[2] - w.n.z)) : (w.home && w.home[2] !== undefined ? w.home[2] : null);
      if (tgt !== null) { const a = angTo(w.n.yaw, tgt); if (Math.abs(a) > 0.02) { w.n.yaw += a * Math.min(1, dt * 2.6); w.c.root.rotation.y = w.n.yaw; } }
    }
    for (const w of Object.values(this.actors)) { if (w.lie) { w.c.root.rotation.x = -1.45; w.c.root.position.y = 0.28; } else if (w.home && !w.path && !(this.act && this.act.own && this.act.own[w.dc])) { const d = Math.hypot(w.n.x - w.home[0], w.n.z - w.home[1]); if (d > 1.5) w.goTo(w.home[0], w.home[1]); else if ((w.fT = (w.fT || 0) - dt) <= 0) { w.fT = 2; if (Math.hypot(me.pos[0] - w.n.x, me.pos[2] - w.n.z) < 6) w.c.focus(me.pos[0], me.pos[2], 2.5); } } }
    // العرض: أقرب مهمّة متاحة
    const av = this.available(); let best = null, bd = 1e9; for (const m of av) { const p = this.giverSpot(m); if (!p || !this.actors[m.giver.slice(1)]) continue; const d = Math.hypot(p[0] - P[0], p[1] - P[2]) - (m.main ? 0.5 : 0); if (d < bd) { bd = d; best = m; } } // نفس صاحب المهمّة: القصة أوّلاً
    this.offer = best && bd < 40 ? best : null;
    const gp = this.offer && !g.cine ? this.actors[this.offer.giver.slice(1)] : null; this.mark.visible = !!gp; if (gp) this.mark.position.set(gp.n.x, 2.35 + Math.sin(this.t * 3) * 0.08, gp.n.z);
    this.updCrows(dt, me); this.updEnemies(dt, me); this.updFolk(dt, me); this.updPower(); this.updFires(dt); this.updHeli(dt, me); this.updAllies(dt, me); this.updRaid(dt, me);
    if (this.act) this.tickMission(dt, me);
  }
  // أصحاب المهامّ يظهرون: إذا عنده مهمّة متاحة، أو مهمّة جارية تحتاجه، أو خلص مهمّته (يبقى بمكانه يسلّم)
  spots() { return [...Object.entries(DSPOT), ['hamza', [HAMZA_SEAT[0], HAMZA_SEAT[1], Math.PI, 'sit']]]; }
  want(id) { if ((this.hide[id] || 0) > this.t) return false; return id === 'hamza' ? this.hamzaHere() : this.wanted(id); }
  // حمزة گاعد بزاوية قهوة أبي علي: من بداية المهمّة الأولى، إلا لمّا يكون بالوكر (المهمّة 3–4) أو مات/ضاع بالاختيار
  hamzaHere() { const S = this.S, id = this.act && this.act.m.id; if (id === 'dc1' || id === 'dc2') return true; if (id === 'dc3' || id === 'dc4') return false; return !!S.done.dc1 && (!S.done.dc4 || S.flags.hamza === 'saved'); }
  wanted(id) { if (id === 'umm' || id === 'teaman') return true; const L = DSTORY.filter(q => q.giver === '@' + id); if (!L.length) return true; return L.some(m => !m.req || this.S.done[m.req]); }
  // ====================== السكّان والأعداء ======================
  populate() {
    this.popd = true; const A = this.g.ambient; if (!A || !A.on) return;
    const LK = ['citizen', 'elder', 'woman', 'youth', 'citizen', 'pilgrim', 'elder2', 'woman'];
    for (let i = 0; i < 9; i++) { const p = pick(STREET_PTS), w = A.spawn(LK[i % LK.length], p[0] + (Math.random() - 0.5) * 2, p[1] + (Math.random() - 0.5) * 2, { name: 'من أهل المحلّة', sp: 0.95 + Math.random() * 0.3, seed: 1200 + i * 13 }); w.stroll = false; w.wait = Math.random() * 6; this.folk.push(w); }
    // بعد «فجر المدينة»: لا غزاة ولا مرتزقة — وأهل المحلّة أكثر. وبالأحياء المحرّرة ما تمشي دوريّاتهم
    if (this.S.dawn) { for (let i = 0; i < 8; i++) { const p = pick(STREET_PTS), w = A.spawn(LK[(i + 3) % LK.length], p[0], p[1], { name: 'من أهل المحلّة', sp: 1, seed: 1400 + i * 17 }); w.stroll = false; w.wait = Math.random() * 6; this.folk.push(w); } return; }
    const ok = (x, z) => { const Z = this.zoneOf(x, z); return !Z || !this.ours(Z.id); };
    for (const P0 of PATROLS) { const [x, z] = P0.route[0]; if (ok(x, z)) this.addCrow(x, z, { route: P0.route, who: P0.who }); }
    for (const [x, z, yaw, who] of GUARDS) if (ok(x, z)) this.addCrow(x, z, { yaw, guard: true, who });
  }
  // عدوّ واحد (غازٍ أجنبي أو مرتزق): نفس الشخص يمشي دوريّة، يشكّ، ولمّا ينكشف أمرك يشهر سلاحه ويقاتل
  addCrow(x, z, o = {}) {
    const A = this.g.ambient; if (!A || !A.on) return null; const who = o.who || 'merc', per = DPER[who] || DPER.merc;
    if (!o.sleep && !o.sit) [x, z] = freeSpot(this.g.world, x, z);
    const w = A.spawn(per.look || 'masked', x, z, { name: per.name, sp: o.sp || 1.05, keep: true, pose: o.sit ? 'sit' : 'stand', stool: false, seed: 1500 + this.crows.length * 29 });
    w.c.per = per; w.c.name = per.name; w.stroll = false; w.villain = true; w.ehp = o.hp || HP[who] || 60; if (o.yaw !== undefined) { w.n.yaw = o.yaw; w.c.root.rotation.y = o.yaw; }
    const C = { w, who, per, en: !!per.en, pistol: !!o.pistol, route: o.route || null, ri: 0, meter: 0, home: [x, z], yaw: o.yaw ?? 0, guard: !!o.guard, sleep: !!o.sleep, mission: !!o.mission, sus: false, lineT: 0 };
    w.crow = C; if (o.sleep) { w.lie = true; } this.crows.push(C); return C;
  }
  lines(C, k) { const L = (C.en ? INV_LINES : MERC_LINES)[k]; return L && L.length ? pick(L) : null; }
  say(C, k, cd = 8) { if (!C || C.w.dead || (C.lineT || 0) > this.t) return; const t = this.lines(C, k); if (!t) return; C.lineT = this.t + cd; this.bark(C.w, C.per, t); }
  clearPop() { const A = this.g.ambient; for (const w of this.folk) w.remove(); for (const c of this.crows) if (!c.w.killed) c.w.remove(); if (A) A.walkers = A.walkers.filter(w => !w.dead); this.folk = []; this.crows = []; this.popd = false; this.eyeHud(0); }
  updFolk(dt, me) {
    for (const w of this.folk) { if (w.dead || !w.c.alive) continue; if (w.scared > this.t) continue; if (!w.path && (w.wait -= dt) <= 0) { const p = pick(STREET_PTS); w.goTo(p[0], p[1]); w.wait = 3 + Math.random() * 8; }
      if (Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]) < 2.6 && (w.talkCd || 0) < this.t) { w.talkCd = this.t + 40; this.bark(w, DC_FOLK_PER, pick(DC_FOLK)); w.c.focus(me.pos[0], me.pos[2], 3); } }
  }
  // كلام بالشارع: صوت يخفت بالبعد + سطر بشريط الكلام السفلي (الإنگليزي يطلع مترجماً)
  bark(w, per, text) {
    const id = voiceId(per, text, false); w.c.say(2.5);
    if (Voices.has(id)) Voices.amb(id, 0.9, null, () => [w.n.x, w.n.z]); else Audio.babble([w.n.x, 1.6, w.n.z], 1.6, 1 + (per.p || 0) / 100, 0.7);
    const me = this.g.mp; if (me && Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]) < 26) this.sub(per.name, text);
  }
  sub(name, text) {
    let el = $('dcSub'); if (!el) { el = document.createElement('div'); el.id = 'dcSub'; document.body.appendChild(el); }
    clearTimeout(this.subTO); if (!name) { el.classList.remove('on'); return; }
    const tr = Settings.subs === 'off' ? null : EN[text]; el.innerHTML = `<b>${esc(name)}:</b> ${esc(tr || text)}${tr ? `<small dir="ltr">${esc(text)}</small>` : ''}`; el.classList.add('on');
    this.subTO = setTimeout(() => el.classList.remove('on'), 1800 + (tr || text).length * 70);
  }
  // تلميح إرشادي مرّة وحدة لكل تلميح
  tip(t) {
    this.S.hints = this.S.hints || {}; const k = t.slice(0, 30); if (this.S.hints[k]) return; this.S.hints[k] = 1; this.save();
    setTimeout(() => { let el = $('dcTip'); if (!el) { el = document.createElement('div'); el.id = 'dcTip'; document.body.appendChild(el); el.onclick = () => el.classList.remove('on'); } el.innerHTML = '<i>💡</i>' + esc(t); el.classList.add('on'); clearTimeout(this.tipTO); this.tipTO = setTimeout(() => el.classList.remove('on'), 8000); }, 1800);
  }
  // متنكّر؟ (ثياب أهل المحلّة) — تبطّئ الشكّ كثيراً
  disguised() { const sv = this.g.services, me = this.g.mp; const L = sv && sv.S && sv.S.looks && sv.S.looks[me.char]; return !!(L && L.outfit === 'dc'); }
  // عدّاد الشكّ: العدوّ يشوفك (نظر 60° و24م وخط نظر) أو يسمعك (ركض قريب). نائم = سمع بس
  updCrows(dt, me) {
    const g = this.g, W = g.world, night = g.weather && g.weather.cur ? g.weather.cur.night || 0 : 0, dis = this.disguised(), sp = Math.hypot(me.vel[0], me.vel[2]), crouch = (me.crouch || 0) > 0.5, armed = !!me.armed, drv = g.drive;
    let top = 0;
    for (const C of this.crows) {
      const w = C.w; if (w.dead && !w.killed) continue;
      if (!w.c.alive || w.killed) { if (!C.deadSeen) { C.deadSeen = true; this.alarm(w.n.x, w.n.z, 24, true); } continue; }
      if (C.hostile || C.sniper) continue;
      if (w.lie) { w.c.root.rotation.x = -1.45; w.c.root.position.y = 0.28; }
      // الحركة
      if (!C.alert && C.route && !w.path && (w.wait = (w.wait || 0) - dt) <= 0) { C.ri = (C.ri + 1) % C.route.length; const p = C.route[C.ri]; w.goTo(p[0], p[1]); w.wait = 2 + Math.random() * 3; }
      if (!C.route && !C.sleep && !w.path) { const d0 = Math.hypot(w.n.x - C.home[0], w.n.z - C.home[1]); if (d0 > 1.2) w.goTo(C.home[0], C.home[1]); else if (!C.sus) { w.n.yaw += angTo(w.n.yaw, C.yaw + Math.sin(this.t * 0.4 + C.home[0]) * 0.7) * Math.min(1, dt * 2); w.c.root.rotation.y = w.n.yaw; } }
      if (!me.alive) { C.meter = 0; continue; }
      const dx = me.pos[0] - w.n.x, dz = me.pos[2] - w.n.z, d = Math.hypot(dx, dz); if (d > 40) { C.meter = Math.max(0, C.meter - dt * 0.2); continue; }
      let rate = 0;
      if (C.sleep) { const noise = drv ? (d < 14 ? 0.9 : 0) : sp > 3.8 ? (d < 9 ? 0.55 : 0) : sp > 0.5 && !crouch ? (d < 4.2 ? 0.28 : 0) : sp > 0.2 ? (d < 1.8 ? 0.08 : 0) : 0; rate = noise + (armed && d < 3 ? 0.05 : 0); }
      else {
        const fwd = Math.atan2(-dx, -dz), ang = Math.abs(angTo(w.n.yaw, fwd)), range = (night > 0.5 ? 15 : 24) * (crouch ? 0.75 : 1);
        const see = d < 3.5 || (ang < 1.05 && d < range && W.los(w.n.x, 1.6, w.n.z, me.pos[0], me.pos[1] + 1.3, me.pos[2]));
        // المتنكّر ما يلفت النظر إلا إذا: شهر سلاحه، ركض قربهم، أو دخل مكاناً ممنوعاً (الوكر، بيت الوكيل، المعتقل، المقرّ)
        const odd = !dis || armed || (sp > 3.8 && d < 10) || this.restricted(me.pos[0], me.pos[2]) || C.mission;
        if (see && odd) rate = (d < 8 ? 0.45 : 0.22) * (dis ? 0.6 : 1) * (armed ? 2.4 : 1) * (sp > 3.8 ? 1.4 : 1) * (crouch ? 0.7 : 1) * (this.calm ? 0.5 : 1) * (C.mission ? 1.3 : 1) * (drv ? 0.6 : 1);
      }
      C.meter = Math.max(0, Math.min(1.2, C.meter + (rate > 0 ? rate * dt : -dt * 0.12)));
      if (!C.sleep && C.meter > 0.4 && !C.sus) { C.sus = true; w.stop(); this.say(C, 'sus', 12); }
      if (C.sus) { w.n.yaw += angTo(w.n.yaw, Math.atan2(-dx, -dz)) * Math.min(1, dt * 4); w.c.root.rotation.y = w.n.yaw; if (C.meter < 0.15) { C.sus = false; C.lineT = 0; this.say(C, 'calm', 10); } }
      if (C.meter >= 1) { C.lineT = 0; this.say(C, C.sleep ? 'wake' : 'alert', 4); this.alarm(w.n.x, w.n.z, 30); }
      top = Math.max(top, Math.min(1, C.meter));
    }
    this.eyeHud(this.inDC(me.pos[0], me.pos[2], 6) && !g.cine && !this.hot() ? top : 0);
  }
  restricted(x, z) { const r = (a, b, c, d) => x > a && x < c && z > b && z < d; const C = DC.crow, P = DC.prison, D = DC.den, Q = DC.hq; return r(C.x0, C.z0, C.x1, C.z1) || r(P.x0, P.z0, P.x1, P.z1) || r(D.x0, D.z0, D.x1, D.z1) || r(Q.x0, Q.z0, Q.x1, Q.z1); }
  hot() { return this.crows.some(C => C.hostile && !C.w.dead); }
  // انكشفت: القريبون (نفس الأشخاص) يشهرون سلاحهم ويقاتلونك — أضعف من قبل وبإيقاع يخلّيك تلحق تحتمي
  alarm(x, z, r, quiet) {
    const hot = this.crows.filter(C => !C.hostile && !C.w.dead && C.w.c.alive && Math.hypot(C.w.n.x - x, C.w.n.z - z) < r);
    if (!hot.length) return; if (this.act) this.act.clean = false;
    if (!this.hot()) { this.g.ui.toast('⚠️ انكشف أمرك! احتمِ وقاتل... أو اهرب بعيداً'); Audio.play('alarm', [x, 1, z]); this.tip('الأعداء يطلقون رشقاتٍ ثمّ يبدّلون المخزن — احتمِ خلف الجدران وأطلِق بين رشقاتهم. وإن ابتعدتَ كثيراً أضاعوا أثرك'); }
    for (const C of hot) this.hostile(C);
    this.say(hot[0], 'alert', 3);
    // أهل المحلّة يهربون من الرصاص
    for (const w of this.folk) if (!w.dead && Math.hypot(w.n.x - x, w.n.z - z) < 40) { const a = Math.atan2(w.n.z - z, w.n.x - x); w.sp = 3.6; w.scared = this.t + 25; w.goTo(w.n.x + Math.cos(a) * 25, w.n.z + Math.sin(a) * 25); }
    this.hotT = this.t; void quiet;
  }
  hostile(C) {
    if (C.hostile) return; const w = C.w; C.hostile = true; C.sus = false; C.meter = 0; w.lie = false; w.c.root.rotation.x = 0; w.c.root.position.y = 0; C.sleep = false;
    w.enemy = true; w.stop(); if (!C.gun) C.gun = w.c.arm(!C.pistol); C.ammo = C.pistol ? 7 : 14; C.fT = 0.9 + Math.random() * 1.2; C.burst = 0; C.moveT = 0; C.lastSeen = null; C.lostT = 0; w.sp = 2.4;
  }
  // كل إطار: الأعداء المكشوفون — يلتفتون ويرمون رشقات (دقّة منخفضة)، يتحرّكون جانباً، يلاحقون إذا ما يشوفونك، ويبدّلون المخزن
  updEnemies(dt, me) {
    const g = this.g, W = g.world, drv = g.drive; if (g.cine) return;
    const T = drv ? [drv.x, 1.1, drv.z] : [me.pos[0], me.pos[1] + 1.2, me.pos[2]];
    const L = this.crows.filter(C => C.hostile && !C.w.dead && C.w.c.alive); if (!L.length) return;
    // ما يرمي أكثر من 3 بنفس الوقت (الأقرب) — حتى تبقى المعركة ممتعة مو إعدام
    L.forEach(C => C.d = Math.hypot(C.w.n.x - T[0], C.w.n.z - T[2])); L.sort((a, b) => a.d - b.d);
    // ما يتداخلون ببعض: كل اثنين أقرب من 0.75م يتباعدون
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i].w.n, b = L[j].w.n, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 0.001 && d < 0.75) { const k = (0.75 - d) / 2 / d; if (!W.overlap(a.x - dx * k, 1, a.z - dz * k, 0.25, 1)) { a.x -= dx * k; a.z -= dz * k; } if (!W.overlap(b.x + dx * k, 1, b.z + dz * k, 0.25, 1)) { b.x += dx * k; b.z += dz * k; } } }
    let far = true;
    L.forEach((C, k) => {
      const w = C.w, d = C.d; if (d < 85) far = false;
      if ((C.losT = (C.losT || 0) - dt) <= 0) { C.losT = 0.3; C.see = me.alive && d < 34 && W.los(w.n.x, 1.55, w.n.z, T[0], T[1], T[2]); if (C.see) { C.lastSeen = [T[0], T[2]]; C.lostT = 0; } }
      if (C.see) {
        // يواجهك ويتحرّك جانباً أحياناً
        const want = Math.atan2(-(T[0] - w.n.x), -(T[2] - w.n.z)); w.n.yaw += angTo(w.n.yaw, want) * Math.min(1, dt * 6); w.c.root.rotation.y = w.n.yaw;
        if ((C.moveT -= dt) <= 0) { C.moveT = 2.5 + Math.random() * 3; if (d < 6) { const a = Math.atan2(w.n.z - T[2], w.n.x - T[0]); w.goTo(w.n.x + Math.cos(a) * 4, w.n.z + Math.sin(a) * 4); } else if (Math.random() < 0.55) { const s = Math.random() < 0.5 ? 1 : -1; w.goTo(w.n.x + Math.cos(want) * 3 * s, w.n.z - Math.sin(want) * 3 * s); } else w.stop(); }
        if (k < 3 && me.alive) this.shoot(C, dt, T, d, me);
      } else {
        C.lostT += dt; C.burst = 0;
        if (C.lastSeen && (C.chT = (C.chT || 0) - dt) <= 0) { C.chT = 1.6; w.goTo(C.lastSeen[0] + (Math.random() - 0.5) * 4, C.lastSeen[1] + (Math.random() - 0.5) * 4); }
        if (C.lostT > 25 && d > 40) { C.lastSeen = null; }
      }
    });
    // ابتعدتَ كثيراً (أو متّ): يهدؤون ويرجعون لأماكنهم
    if (far || !me.alive) { if ((this.coolT = (this.coolT || 0) + dt) > (me.alive ? 12 : 5)) { this.coolT = 0; for (const C of L) { C.hostile = false; C.w.enemy = false; C.w.c.aim = false; C.meter = 0; C.w.sp = 1.05; C.w.stop(); } if (me.alive) this.g.ui.toast('أضاعوا أثرك... الشارع هدأ'); } } else this.coolT = 0;
  }
  shoot(C, dt, T, d, me) {
    const g = this.g, w = C.w; if ((C.fT -= dt) > 0) return;
    if (C.ammo <= 0) { C.ammo = C.pistol ? 7 : 14; C.fT = 2.4 + Math.random(); this.say(C, 'reload', 7); return; }
    C.ammo--; C.burst++;
    const rb = C.pistol ? 1 : 3; if (C.burst >= rb) { C.burst = 0; C.fT = (C.pistol ? 1.1 : 1.5) + Math.random() * 1.0; } else C.fT = 0.14;
    const fx = -Math.sin(w.n.yaw), fz = -Math.cos(w.n.yaw), from = [w.n.x + fx * 0.55, (w.n.y || 0) + 1.42, w.n.z + fz * 0.55];
    const still = Math.hypot(me.vel[0], me.vel[2]) < 0.4, crouch = (me.crouch || 0) > 0.5;
    const acc = Math.max(0.05, (0.2 + (d < 10 ? 0.12 : 0) + (still ? 0.08 : 0) - (crouch ? 0.07 : 0)) * (1 - d / 42) * (g.drive ? 0.6 : 1) * (C.pistol ? 0.9 : 1));
    const hit = Math.random() < acc, to = hit ? T : [T[0] + (Math.random() - 0.5) * 2.6, T[1] + (Math.random() - 0.4) * 1.4, T[2] + (Math.random() - 0.5) * 2.6];
    Audio.play(C.pistol ? 'pistolHeavy' : 'rifle', from); if (g.fx) { g.fx.tracer(from, to, 450); g.fx.muzzle(from, [fx, 0, fz], 1); }
    if (hit) { if (g.drive) g.drive.hp -= 2; else g.sim.damage(me, null, (C.pistol ? 4 : 5) + Math.random() * 3, C.pistol ? 'nisr' : 'rafid', false, false, false, 0.3, 'chest', [(T[0] - w.n.x) / (d || 1), 0, (T[2] - w.n.z) / (d || 1)]); }
  }
  // من combat.js: ضربتَ عدوّاً (حيّاً) — ينكشف أمرك عند القريبين
  hitVillain(w) { const C = w.crow; if (C && !C.hostile) this.alarm(w.n.x, w.n.z, 30); }
  killVillain(w) { const C = w.crow; if (!C) return; C.deadSeen = true; const ally = this.crows.find(o => o !== C && o.hostile && !o.w.dead && o.en === C.en && Math.hypot(o.w.n.x - w.n.x, o.w.n.z - w.n.z) < 25); if (ally) { ally.lineT = 0; this.say(ally, 'down', 6); } if (w.silent && !C.hostile) { const W = this.g.world, seen = this.crows.some(o => o !== C && !o.w.dead && o.w.c.alive && !o.sleep && Math.hypot(o.w.n.x - w.n.x, o.w.n.z - w.n.z) < 7 && W.los(o.w.n.x, 1.6, o.w.n.z, w.n.x, 0.8, w.n.z)); if (seen) this.alarm(w.n.x, w.n.z, 24); else this.g.ui.toast('🔪 تصفية صامتة'); return; } if (!C.hostile) this.alarm(w.n.x, w.n.z, 24); }
  eyeHud(k) {
    let el = $('dcEye'); if (!el) { el = document.createElement('div'); el.id = 'dcEye'; el.innerHTML = '<i>👁</i><b><em></em></b><span></span>'; document.body.appendChild(el); }
    const on = k > 0.04; el.classList.toggle('on', on); if (!on) return; el.querySelector('em').style.width = Math.round(k * 100) + '%'; el.classList.toggle('hot', k > 0.7);
    el.querySelector('span').textContent = k > 0.95 ? 'انكشفت!' : k > 0.4 ? 'يشكّون بك' : (this.disguised() ? 'متنكّر' : 'غريب عن المحلّة');
  }
  // ====================== الزنازين (أبواب قضبان صلبة تنفتح) ======================
  mkCells() {
    const W = this.g.world; this.cellMesh = []; const M = new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.6, metalness: 0.6 });
    for (const [i, c] of DC.prison.cells.entries()) { const G = new THREE.Group(); for (let x = -0.6; x <= 0.61; x += 0.15) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.9, 5), M); b.position.set(x, 1.45, 0); G.add(b); } for (const y of [0.4, 1.6, 2.8]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.05), M); b.position.y = y; G.add(b); }
      G.position.set(c.x, 0, c.z); this.g.scene.add(G); const D = { x: c.x, z: c.z, fx: 1, fz: 0, hl: 0.66, hw: 0.09, y0: 0, y1: 3, br: 0.7, ref: 'cell' + i }; this.cellMesh.push({ m: G, D, open: false }); }
    if (this.S.cells) this.cellMesh.forEach((c, i) => this.openCell(i, true)); else if (W.dyn) for (const c of this.cellMesh) W.dyn.push(c.D);
  }
  openCell(i, quiet) { const C = this.cellMesh && this.cellMesh[i]; if (!C || C.open) return; C.open = true; C.m.rotation.y = -1.9; C.m.position.x -= 0.62; C.m.position.z -= 0.5; const W = this.g.world; if (W.dyn) W.dyn = W.dyn.filter(d => d !== C.D); if (!quiet) Audio.play('door', [C.D.x, 1, C.D.z]); }
  unCells() { const W = this.g.world; if (W && W.dyn) W.dyn = W.dyn.filter(d => !(typeof d.ref === 'string' && d.ref.startsWith('cell'))); }
  // ====================== كهرباء المولّدة (بعد مهمّة الحاجّ عبّاس) ======================
  updPower() {
    const on = this.S.power && this.dim > 0.2; if (on && !this.pw) { this.pw = []; for (const x of [-290, -308, -278]) { const L = new THREE.PointLight(0xffd59a, 1.6, 13, 1.6); L.position.set(x, 5.6, -23.4); const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0c0 })); b.position.copy(L.position); this.g.scene.add(L, b); this.pw.push(L, b); } }
    else if (!on && this.pw) this.powerOff();
  }
  powerOff() { if (this.pw) { for (const o of this.pw) this.g.scene.remove(o); this.pw = null; } }
  // ====================== زر الاستعمال ======================
  interact(me) {
    if (!this.on || this.g.cine) return null; const near = (x, z, r) => Math.hypot(x - me.pos[0], z - me.pos[2]) < r;
    const A = this.act;
    if (!A && this.offer) { const w = this.actors[this.offer.giver.slice(1)]; if (w && near(w.n.x, w.n.z, 3)) return { label: this.offer.main ? '★ تحدَّث — ' + this.offer.title : 'تحدَّث', fn: () => this.openOffer(this.offer) }; }
    if (!A) return null; const st = A.steps[A.i]; if (!st) return null;
    const nn = this.interactN && this.interactN(st, me); if (nn) return nn;
    if (st.photo) { const ev = st.photo.find((e, k) => !A.shot[k] && (e.at ? near(e.at[0], e.at[1], 8) : near(e.x, e.z, 4.5))); if (ev) { const k = st.photo.indexOf(ev), yaw = this.g.yaw, want = Math.atan2(-(ev.x - me.pos[0]), -(ev.z - me.pos[2])); const aim = Math.abs(angTo(yaw, want)) < 0.6; return { label: aim ? '📷 صوِّر: ' + ev.label : '📷 وجِّه نظرك نحو ' + ev.label, fn: () => aim ? this.photo(k) : null }; } }
    if (st.stealth && !A.took && near(st.stealth.item.x, st.stealth.item.z, 1.7)) return { label: '🎒 خُذ ' + st.stealth.label, fn: () => { A.took = true; if (this.crystal) { this.g.scene.remove(this.crystal); this.crystal = null; } Audio.play('ui'); this.g.ui.toast('🎒 أخذتَ ' + st.stealth.label + ' — اخرج بهدوء'); this.stepDone(); } };
    if (st.free) { const k = st.free.findIndex((c, i) => !this.cellMesh[i].open && near(c.x, c.z - 0.8, 1.9)); if (k >= 0) return { label: '🔓 اكسر قفل الزنزانة', fn: () => this.playLines([['me', '(أكسرُ القفل...)']], { act: { label: 'كسر القفل', t: 1.6, me: true }, done: () => this.freeCell(k) }) }; }
    if (st.points) { const nx = A.pts.findIndex(v => !v), k = st.points.list.findIndex((p, i) => !A.pts[i] && (!st.points.seq || i === nx) && near(p.x, p.z, 2.2)); if (k >= 0) return { label: (st.points.icon || '✋') + ' ' + (st.points.act || 'تفاعل') + ' — ' + st.points.list[k].label, fn: () => this.playLines([['me', '(بسرعة... قبلَ أن يمرَّ أحد)']], { act: { label: st.points.act || 'تفاعل', t: st.points.hold || 2, me: true }, done: () => { A.pts[k] = 1; Audio.play('ui'); if (st.points.fire) this.burn(st.points.list[k].x, st.points.list[k].z, 2.4, 150); this.g.ui.toast((st.points.fire ? '🔥 ' : st.points.icon === '🎨' ? '🌴 ' : '✔ ') + st.points.list[k].label + ' (' + A.pts.filter(Boolean).length + '/' + st.points.list.length + ')'); if (A.pts.filter(Boolean).length >= st.points.list.length) this.runStep(); } }) }; }
    return null;
  }
  // ====================== عرض المهمّة وقبولها ======================
  q(m) { return { giver: m.giver, steps: [], title: m.title }; }
  playLines(lines, opt = {}) { const Q = this.g.quests; Q.play(lines, { q: opt.q || (this.act ? this.q(this.act.m) : { giver: '@umm', steps: [] }), act: opt.act, choices: opt.choices, prompt: opt.prompt, done: opt.done }); }
  openOffer(m) {
    this.playLines(m.intro, { q: this.q(m), prompt: `${m.main ? (m.ch === 5 ? '★ الخاتمة — المهمّة ' : m.ch === 4 ? '★ الفصل الرابع (الخونة الستّة) — الخائن ' : m.ch === 3 ? '★ الفصل الثالث (جبهة الشمال) — المهمّة ' : m.ch === 2 ? '★ الفصل الثاني (الطريق والبحيرة) — المهمّة ' : '★ القصة — المهمّة ') + m.n + ': ' : ''}${m.title}${m.quiet ? '' : ' · المكافأة ' + fmtIQD(m.reward)}`, choices: [
      { label: 'أقبل المهمّة ✔', fn: () => { this.g.quests.endCine(); this.accept(m); } },
      { label: 'ليس الآن', fn: () => { this.g.quests.endCine(); this.cd = this.cd || {}; this.cd[m.id] = this.t + 60; } },
    ] });
  }
  accept(m) {
    const g = this.g; this.offer = null; this.mark.visible = false;
    this.act = { m, steps: m.steps.slice(), i: -1, left: m.time || 0, item: null, clean: true, shot: {}, pts: [], own: {}, flags: {} };
    if (m.night) g.weather.set('night');
    if (m.storm) { g.weather.set('blizzard'); this.act.storm = true; }
    Audio.play('questNew'); g.ui.toast2 && g.ui.toast2((m.main ? (m.ch === 5 ? '★ الخاتمة: ' : m.ch === 4 ? '★ الخونة: ' : m.ch === 3 ? '★ جبهة الشمال: ' : m.ch === 2 ? '★ الطريق والبحيرة: ' : '★ القصة: ') : 'بدأت المهمّة: ') + m.title);
    this.next();
  }
  next() { const A = this.act; A.i++; A.cur = null; this.g.wps.clearQuest(); if (A.i >= A.steps.length) return this.finish(); this.enter(A.steps[A.i]); }
  // ====================== الخطوات ======================
  posOf(t) { if (!t) return null; if (t.civ !== undefined) { const c = this.g.civs[t.civ]; return c ? [c.n.x, c.n.z] : null; } return [t.x, t.z]; }
  enter(st) {
    const g = this.g, A = this.act, me = g.mp; A.stepLeft = st.time || 0; A.stT = 0;
    if (st.night) g.weather.set('night');
    if (st.storm) { g.weather.set('blizzard'); A.storm = true; }
    if (st.clearSky && A.storm) { g.weather.set('day'); A.storm = false; }
    if (st.spawn) { const s = st.spawn; this.dropActor(s.who); const w = this.spawnActor(s.who, s.at[0], s.at[1], { sit: s.sit, lie: s.lie }); A.own[s.who] = 1; if (w) w.home = null; }
    if (st.spawnAt) { const s = DSPOT[st.spawnAt]; if (s && !this.actors[st.spawnAt]) { const w = this.spawnActor(st.spawnAt, s[0], s[1], { yaw: s[2] }); if (w) w.home = s; } }
    if (st.car) { const c = st.car, ex = g.vehicles.list.find(v => v.temp === 'dquest' && v.type === c.type && !v.dead && !v.removed); if (!ex) { g.vehicles.removeTemp('dquest'); const V = g.vehicles.spawnTemp(c.type, c.x, c.z, c.yaw || 0, 'dquest'); V.keep = true; if (c.cargo) V.cargo = true; g.ui.toast('🚗 سيّارة المهمّة جاهزة — ' + (c.hint || 'اركبها')); } }
    if (st.carryWho) { this.dropActor(st.carryWho); g.ui.toast('🚑 حمزة في السيّارة — أسرِع!'); }
    if (st.give === 'outfit') { g.services && g.services.wearDC && g.services.wearDC(); }
    if (this.enterN) this.enterN(st);
    if (st.give || st.wait === 0) return this.runStep();
    if (st.follow) { const F = st.follow; A.own[F.who] = 1; this.dropActor(F.who); const w = this.spawnActor(F.who, F.from[0], F.from[1], { sit: true, yaw: Math.PI }); A.fs = 0; A.fi = 0; A.lookT = 11; A.closeT = 0; A.farT = 0; A.seenT = 0; A.fd = 0; if (w) w.home = null; }
    if (st.photo && st.guard) { const G = st.guard, C = this.addCrow(G.x, G.z, { route: G.route, mission: true, who: G.who || 'merc2' }); if (C) A.guard = C; }
    if (st.stealth) { A.took = false; }
    if (st.choice) { const c = st.choice; this.playLines([['me', '(لا وقتَ للتفكير...)']], { prompt: c.prompt, choices: c.opts.map(o => ({ label: o.label, fn: () => { this.g.quests.endCine(); if (this.act !== A || A.steps[A.i] !== st) return; A.flags.hamza = o.flag; this.S.flags.hamza = o.flag; this.save(); A.steps.splice(A.i + 1, 0, ...o.steps); A.after = o.after; this.next(); } })) }); }
    if (st.chase) { const C = st.chase, V = g.vehicles.spawnTemp(C.type, C.at[0], C.at[1], C.at[2], 'dchase'); V.keep = true; V.npc = true; V.locked = true; A.chaseV = V; A.ci = 0; A.lost = 0; A.stuckT = 0; g.ui.toast('🚗 ' + C.name + ' تهرب!'); }
    if (st.fight) { A.foes = null; }
    if (st.home) { A.hs = 0; A.hT = 0; A.own[st.home.mom] = 1; A.own[st.home.kid] = 1; }
    if (st.hint) this.tip(st.hint);
    if (st.extras) for (const e of st.extras) { if (DPER[e.id] && DPER[e.id].ally && g.mp && g.mp.char === e.id) continue; this.dropActor(e.id); const w = this.spawnActor(e.id, e.at[0], e.at[1], { yaw: e.yaw }); if (w) { w.home = null; A.own[e.id] = 1; } }
    if (st.props) this.mkProps(st.props, st);
    if (st.guests) this.mkGuests(st.guests, [st.go.x, st.go.z]);
    if (st.allies) this.spawnAllies(Array.isArray(st.allies) ? st.allies : null);
    if (st.heli && !this.heli) this.mkHeli(st.heli);
    if (st.spawnAtChase && A.chasePos) { const id = st.spawnAtChase; this.dropActor(id); const w = this.spawnActor(id, A.chasePos[0] + 1.5, A.chasePos[1] + 1.5, { free: true }); if (w) { w.home = null; A.own[id] = 1; } }
    if (st.fight) { A.wave = 0; }
    if (st.free) { A.freed = 0; this.hostages(st.free); }
    if (st.escort && st.escort.who) { A.esc = [this.actors[st.escort.who]].filter(Boolean); A.own[st.escort.who] = 1; } else if (st.escort && st.escort.whos) { A.esc = st.escort.whos.map(id => this.actors[id]).filter(Boolean); for (const id of st.escort.whos) A.own[id] = 1; } else if (st.escort) A.esc = (this.hostL || []).filter(w => !w.dead);
    if (st.search) { const S = st.search, p = S.spots[Math.floor(Math.random() * S.spots.length)]; A.kid = p; this.dropActor(S.who); const kw = this.spawnActor(S.who, p[0], p[1], { free: true }); if (kw) kw.home = null; A.own[S.who] = 1; const a = Math.random() * 6.28; A.hint = [p[0] + Math.cos(a) * 9, p[1] + Math.sin(a) * 9]; }
    if (st.points) A.pts = st.points.list.map(() => 0);
    this.calm = !!st.calm;
  }
  tickMission(dt, me) {
    const g = this.g, A = this.act, st = A.steps[A.i]; if (!st || g.cine || A.running) return;
    if (A.left > 0 && (A.left -= dt) <= 0) return this.fail('انتهى الوقت!');
    if (A.stepLeft > 0 && (A.stepLeft -= dt) <= 0) return this.fail(st.carryWho || st.spawn ? 'ماتَ حمزة... تأخّرتَ كثيراً' : 'انتهى الوقت!');
    A.stT += dt; if (!me.alive) return this.fail('سقطتَ في الطريق');
    const W = g.wps, set = (x, z) => W.setQuest(x, z, st.label), drv = g.drive;
    const arrive = (p, r) => { if (!p) return false; const P = drv ? [drv.x, drv.z] : [me.pos[0], me.pos[2]]; return Math.hypot(p[0] - P[0], p[1] - P[1]) < r && (!st.drive || drv) && (!drv || Math.abs(drv.speed) < 3); };
    if (st.wait) { if (A.stT > st.wait && !A.ran) { A.ran = true; this.runStep(); } return; }
    if (this.tickN && this.tickN(st, dt, me)) return;
    if (st.go) { const p = this.posOf(st.go); if (p) set(p[0], p[1]); if (st.drive && !drv && p && Math.hypot(p[0] - me.pos[0], p[1] - me.pos[2]) < 8 && (A.dmsg = (A.dmsg || 0) - dt) <= 0) { A.dmsg = 4; g.ui.toast('يجب أن تصلَ بالسيّارة'); } if (arrive(p, st.r || 3)) { if (drv) g.vehicles.exit(true); this.runStep(); } return; }
    if (st.talk) { const w = this.actors[st.talk.slice(1)]; if (!w) { const s = DSPOT[st.talk.slice(1)]; if (s) set(s[0], s[1]); return; } set(w.n.x, w.n.z); if (arrive([w.n.x, w.n.z], 2.6)) this.runStep(); return; }
    if (st.follow) return this.tickFollow(st, dt, me);
    if (st.photo) { const k = st.photo.findIndex((e, i) => !A.shot[i]); if (k >= 0) { const e = st.photo[k]; set(e.at ? e.at[0] : e.x, e.at ? e.at[1] : e.z); } return; }
    if (st.stealth) return this.tickStealth(st, dt, me);
    if (st.chase) return this.tickChase(st, dt, me);
    if (st.fight) return this.tickFight(st, dt, me);
    if (st.free) { const k = st.free.findIndex((c, i) => !this.cellMesh[i].open); if (k >= 0) set(st.free[k].x, st.free[k].z - 1); return; }
    if (st.escort) return this.tickEscort(st, dt, me);
    if (st.home) return this.tickHome(st, dt, me);
    if (st.search) { const w = this.actors[st.search.who]; set(A.hint[0], A.hint[1]); if (w && Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]) < 4.5) { W.clearQuest(); this.runStep(); } return; }
    if (st.points) { const k = st.points.list.findIndex((p, i) => !A.pts[i]); if (k >= 0) set(st.points.list[k].x, st.points.list[k].z); return; }
  }
  // لحاق: حمزة گاعد ← يقوم لمّا تبتعد عنه ← يمشي بالمسار ويلتفت كل شوي. قريب جدّاً، أو شافك وهو ملتفت، أو ضاع = فشل
  tickFollow(st, dt, me) {
    const A = this.act, F = st.follow, g = this.g, nm = (DPER[F.who] || {}).name || 'حمزة'; let w = this.actors[F.who]; if (!w) return this.fail('ضاعَ ' + nm);
    const near = F.near || 12, tooNear = near * 0.5, far = (F.far || 42) + 3;
    let d = Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]); A.fd = d;
    if (A.fs === 0) { // جالس: ما يقوم إلا لمّا تبتعد (أو يمرّ وقت)
      g.wps.setQuest(w.n.x, w.n.z, d < 10 ? 'ابتعد عنه قليلاً... وانتظر أن يقوم' : 'انتظر... سيقوم الآن');
      if ((d >= 10 && A.stT > 2.5) || A.stT > 16) { A.fs = 1; this.dropActor(F.who); w = this.spawnActor(F.who, F.from[0], F.from[1] + 0.9, {}); if (!w) return this.fail('ضاعَ ' + nm); w.home = null; w.sp = 1.1; A.grace = 6; A.wait0 = 1.2; g.ui.toast('🚶 قامَ ' + nm + '... الحَقْهُ من بعيد'); }
      return;
    }
    if ((A.wait0 -= dt) > 0) return;
    if (!w.path && !(A.looking > 0)) { if (A.fi >= F.path.length) { g.wps.clearQuest(); return this.stepDone(); } const p = F.path[A.fi++]; w.goTo(p[0], p[1]); }
    A.grace -= dt;
    g.wps.setQuest(w.n.x, w.n.z, d < near ? 'قريبٌ جدّاً — ابتعد!' : d > far - 8 ? 'لا تُضيِّعه!' : st.label);
    if ((A.lookT -= dt) <= 0) { A.lookT = 9 + Math.random() * 5; A.looking = 1.8; A.seenT = 0; w.stop(); w.face(me.pos[0], me.pos[2]); g.ui.toast('👀 ' + nm + ' يلتفت! انحنِ أو اختبئ'); }
    if (A.looking > 0) { A.looking -= dt; if (A.looking <= 0) { A.fi = Math.max(0, A.fi - 1); } else if (d < 18 && !((me.crouch || 0) > 0.5 && d > 8) && g.world.los(w.n.x, 1.6, w.n.z, me.pos[0], me.pos[1] + 1.2, me.pos[2])) { A.seenT += dt; if (A.seenT > 1.2) return this.fail('رآكَ ' + nm + '... وهرب'); } }
    if (A.grace <= 0 && d < tooNear) { A.closeT += dt; if (A.closeT > 3) return this.fail('اقتربتَ كثيراً... انتبهَ لك'); } else A.closeT = 0;
    if (d > far) { A.farT += dt; if (A.farT > 10) return this.fail('أضعتَ أثرَه'); } else A.farT = 0;
  }
  // ابن الأرملة: الأمّ تركض لابنها ← حضن وعتاب (مشهد) ← يمشون للبيت وهي توبّخه ← يدخلون ويتسكّر الباب ← المكافأة
  tickHome(st, dt, me) {
    const A = this.act, H = st.home, g = this.g; A.hT += dt;
    let mom = this.actors[H.mom], kid = this.actors[H.kid];
    if (!mom) { const s = DSPOT[H.mom]; mom = s && this.spawnActor(H.mom, s[0], s[1], { yaw: s[2] }); if (mom) mom.home = null; }
    if (!kid) { kid = this.spawnActor(H.kid, me.pos[0] + 1, me.pos[2] + 1, { free: true }); if (kid) kid.home = null; }
    if (!mom || !kid) return; const dk = Math.hypot(mom.n.x - kid.n.x, mom.n.z - kid.n.z);
    if (A.hs === 0) { g.wps.setQuest(mom.n.x, mom.n.z, st.label); if (Math.hypot(mom.n.x - me.pos[0], mom.n.z - me.pos[2]) < 8) { A.hs = 1; A.hT = 0; mom.home = null; mom.sp = 3.2; mom.goTo(kid.n.x, kid.n.z); kid.stop(); kid.face(mom.n.x, mom.n.z); g.wps.clearQuest(); } return; }
    if (A.hs === 1) { if (dk < 1.3 || A.hT > 5) { A.hs = 2; mom.stop(); mom.face(kid.n.x, kid.n.z); kid.face(mom.n.x, mom.n.z); A.running = true; this.playLines(st.say || [], { done: () => { A.running = false; A.hs = 3; A.hT = 0; A.si = 0; A.sT = 1.5; this.goHome(mom, kid, H); } }); } return; }
    if (A.hs === 3) {
      if (!kid.inT && (kid.fT = (kid.fT || 0) - dt) <= 0) { kid.fT = 0.6; if (Math.hypot(kid.n.x - mom.n.x, kid.n.z - mom.n.z) > 1.4) kid.goTo(mom.n.x + Math.sin(mom.n.yaw) * 0.9, mom.n.z + Math.cos(mom.n.yaw) * 0.9); }
      const sc = H.scold || []; if (A.si < sc.length && (A.sT -= dt) <= 0) { const [who, t] = sc[A.si++]; A.sT = 3.2; const w = who === H.kid ? kid : mom; this.bark(w, DPER[who], t); }
      if ((mom.hidden && (kid.hidden || A.hT > 14)) || A.hT > 30) { A.hs = 4; A.hT = 0; this.dropActor(H.mom); this.dropActor(H.kid); this.hide[H.mom] = this.t + 150; }
      return;
    }
    if (A.hs === 4 && A.hT > 1.2) { A.hs = 5; this.stepDone(); }
  }
  goHome(mom, kid, H) {
    const HD = this.g.houseDoors, L = (HD && HD.list) || []; let best = null, bd = 9;
    bd = 1e9; for (const d of L) { const m = Math.hypot(d.fx - mom.n.x, d.fz - mom.n.z); if (d.busy || m < 11 || m > 26 || Math.abs(d.fz - mom.n.z) > 9) continue; const k = Math.abs(m - 16); if (k < bd) { bd = k; best = d; } } // باب على بعد ~16م: وقت كافي للعتاب بالطريق
    mom.sp = 1.25; kid.sp = 1.5;
    if (best) { HD.enter(mom, best, () => { kid.inT = 1; HD.enter(kid, best); }); return; }
    mom.goTo(H.door[0], H.door[1], () => { mom.hidden = true; mom.c.root.visible = false; Audio.play('door', [H.door[0], 1, H.door[1]]); kid.inT = 1; kid.goTo(H.door[0], H.door[1], () => { kid.hidden = true; kid.c.root.visible = false; }); });
  }
  photo(k) {
    const A = this.act, st = A.steps[A.i]; A.shot[k] = 1; Audio.play('ui');
    let f = $('camFlash'); if (!f) { f = document.createElement('div'); f.id = 'camFlash'; document.body.appendChild(f); } f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
    const n = Object.keys(A.shot).length; this.g.ui.toast(`📷 ${st.photo[k].label} (${n}/${st.photo.length})`);
    if (n >= st.photo.length) { if (A.guard) { A.guard.mission = false; } this.stepDone(); }
  }
  tickStealth(st, dt, me) {
    const A = this.act, S = st.stealth, g = this.g; g.wps.setQuest(S.item.x, S.item.z, st.label);
    if (!A.sleepers && Math.hypot(S.item.x - me.pos[0], S.item.z - me.pos[2]) < 60) {
      A.sleepers = S.sleepers.map(([x, z, yaw], i) => this.addCrow(x, z, { yaw, sleep: i < 3, sit: i === 3, keep: true, mission: true })).filter(Boolean);
      const m = this.crystal = new THREE.Group(); const gm = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, emissive: 0x4a90c8, emissiveIntensity: 0.6, roughness: 0.1 }); for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.06 + Math.random() * 0.04), gm); o.position.set((Math.random() - 0.5) * 0.3, 0.06, (Math.random() - 0.5) * 0.2); m.add(o); } const bag = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.24), new THREE.MeshStandardMaterial({ color: 0xe8e8e0, roughness: 0.6, transparent: true, opacity: 0.7 })); bag.position.y = 0.07; m.add(bag); m.position.set(S.item.x, S.item.y, S.item.z); g.scene.add(m);
    }
    // الحارس على الكرسي يغفو ويصحى: نصّ الوقت عينه مفتوحة
    const ch = A.sleepers && A.sleepers[3]; if (ch && !ch.w.dead) ch.sleep = Math.sin(this.t * 0.45) < 0.35;
  }
  tickChase(st, dt, me) {
    const A = this.act, V = A.chaseV, g = this.g, VH = g.vehicles; const nm = st.chase.name || 'الهدف'; if (!V || V.removed) return this.fail('هربت ' + nm);
    g.wps.setQuest(V.x, V.z, st.label); const P = st.chase.path, tgt = P[A.ci % P.length];
    const dx = tgt[0] - V.x, dz = tgt[1] - V.z, d = Math.hypot(dx, dz); if (d < 9) A.ci++;
    const want = Math.atan2(-dx, -dz), err = angTo(V.yaw, want); let thr = Math.abs(err) > 1.2 ? 0.45 : 0.9;
    if (A.rev > 0) { A.rev -= dt; VH.physics(V, dt, { thr: -0.8, steer: -Math.sign(err) || 1 }); } else { if (Math.abs(V.speed) < 0.6) A.stuckT += dt; else A.stuckT = 0; if (A.stuckT > 1.6 && Math.hypot(me.pos[0] - V.x, me.pos[2] - V.z) > 12) { A.stuckT = 0; A.rev = 1.1; } VH.physics(V, dt, { thr, steer: Math.max(-1, Math.min(1, -err * 2.4)) }); }
    const dm = Math.hypot(V.x - (g.drive ? g.drive.x : me.pos[0]), V.z - (g.drive ? g.drive.z : me.pos[2]));
    if (dm > 170) { A.lost += dt; if (A.lost > 6) return this.fail('هربت ' + nm); } else A.lost = 0;
    if ((V.stage || 0) >= 6 || V.dead || (A.stuckT > 3 && dm < 14)) { A.chasePos = [V.x, V.z]; V.npc = false; V.locked = false; g.ui.toast('💥 تعطّلت ' + nm + ' — نزلوا يقاتلون!'); this.stepDone(); }
  }
  tickFight(st, dt, me) {
    const A = this.act, g = this.g, F = st.fight; if ((A.waveWait || 0) > this.t) return;
    if (!A.foes) { const base = A.chasePos || [0, 0]; const f0 = (F.waves ? F.waves[A.wave] : F.foes)[0], x0 = f0.off ? base[0] : f0.x, z0 = f0.off ? base[1] : f0.z; g.wps.setQuest(x0, z0, st.label); if (Math.hypot(x0 - me.pos[0], z0 - me.pos[2]) > 80) return;
      const list = F.waves ? F.waves[A.wave] : F.foes;
      A.foes = list.map(f => this.addCrow(f.off ? base[0] + f.off[0] : f.x, f.off ? base[1] + f.off[1] : f.z, { who: f.who || 'merc', pistol: f.rifle === false, hp: f.hp, mission: true })).filter(Boolean);
      g.ui.toast('⚠️ ' + (F.msg || 'مسلّحون أمامك — احذر!') + (F.waves ? ` — الموجة ${A.wave + 1}/${F.waves.length}` : '')); this.alarm(x0, z0, 34); for (const C of A.foes) this.hostile(C);
      if (F.scatter && A.wave === 0) this.scatterGuests();
      const L0 = A.foes.find(C => C.en) || A.foes[0]; if (L0) { L0.lineT = 0; this.say(L0, 'alert', 3); } }
    const alive = A.foes.filter(C => !C.w.dead && C.w.c.alive); if (alive.length) { const C = alive[0]; g.wps.setQuest(C.w.n.x, C.w.n.z, st.label + ` (${alive.length})`); return; }
    A.foesDone = (A.foesDone || []).concat(A.foes); A.foes = null;
    if (F.waves && A.wave < F.waves.length - 1) { A.wave++; g.ui.toast('⏳ الموجة التالية قادمة...'); A.waveWait = this.t + 4; return; }
    if (F.zone) this.free(F.zone);
    this.runStep();
  }
  hostages(cells) { const A = this.g.ambient; this.hostL = []; if (!A || !A.on) return; cells.forEach((c, i) => { const w = A.spawn(i % 2 ? 'citizen' : 'youth', c.x + 1.5, c.z + 4.5, { name: 'مخطوف', sp: 1.5, keep: true, pose: 'stand', seed: 2000 + i * 7 }); w.stroll = false; w.c.per = DPER.hostage; w.c.name = 'مخطوف'; w.face(c.x, c.z); this.hostL.push(w); }); }
  freeCell(k) { const A = this.act, st = A.steps[A.i]; this.openCell(k); A.freed++; const w = this.hostL && this.hostL[k], c = st.free[k]; if (w) { w.path = [[w.n.x, w.n.z], [c.x, 11.5], [c.x, 8], [c.x, 5.2]]; w.pi = 1; w.onArrive = null; w.sp = 1.4; w.exitT = this.t + 7; } /* يطلع من فتحة الباب مستقيم */ if (A.freed >= st.free.length) { this.S.cells = true; this.save(); this.runStep(); } else this.g.ui.toast(`🔓 فُتحت زنزانة (${A.freed}/${st.free.length})`); }
  tickEscort(st, dt, me) {
    const A = this.act, E = st.escort, g = this.g, to = E.to; g.wps.setQuest(to.x, to.z, st.label);
    const L = (A.esc || []).filter(w => !w.dead && w.c.alive); if (!L.length) return this.fail('لم ينجُ أحد');
    L.forEach((w, i) => { if (w.exitT > this.t && w.path) return; const d = Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]); if (d > 2.6 + i * 0.6 && (!w.path || (w.reT = (w.reT || 0) - dt) <= 0)) { w.reT = 0.8; const a = i / L.length * Math.PI * 2, tx = me.pos[0] + Math.cos(a) * 1.5, tz = me.pos[2] + Math.sin(a) * 1.5; w.sp = d > 8 ? 3.2 : 1.6; w.goTo(tx, tz); if (!w.path) { w.path = [[w.n.x, w.n.z], [tx, tz]]; w.pi = 1; } }
      if (d > 16) { if ((w.tpT = (w.tpT || 0) + dt) > 4) { w.tpT = 0; const [x, z] = freeSpot(g.world, me.pos[0] + Math.sin(g.yaw || 0) * 2.2, me.pos[2] + Math.cos(g.yaw || 0) * 2.2); w.n.x = x; w.n.z = z; w.path = null; } } else w.tpT = 0; });
    if (!A.escMsg && L.some(w => Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]) > 14)) { A.escMsg = 1; g.ui.toast('امشِ على مهلك — هم يلحقونك'); }
    if (Math.hypot(to.x - me.pos[0], to.z - me.pos[2]) < 6 && L.every(w => Math.hypot(w.n.x - to.x, w.n.z - to.z) < 11)) { this.runStep(() => { for (const w of L) { if (this.hostL && this.hostL.includes(w)) w.remove(); } if (st.escort.who && !(A.steps[A.i + 1] || {}).home) this.dropActor(st.escort.who); }); }
  }
  // حوار الخطوة ← فعل باليد (إن وُجد) ← الخطوة الجاية
  runStep(after) {
    const A = this.act, st = A.steps[A.i]; if (!st || A.running) return; A.running = true;
    const lines = (st.say || []).slice(); if (st.sayIf) lines.push(...(st.sayIf[this.S.flags.hamza] || st.sayIf.chased || []));
    if (st.pay) { if (Economy.spend(st.pay)) lines.push(['me', `(دفعتُ ${fmtIQD(st.pay)})`]); else { A.running = false; this.g.ui.toast('ليسَ معكَ ' + fmtIQD(st.pay)); this.cd = this.cd || {}; return; } }
    if (!lines.length && !st.act) { A.running = false; after && after(); return this.stepDone(); }
    this.playLines(lines, { act: st.act, done: () => { A.running = false; after && after(); this.stepDone(); } });
  }
  stepDone() {
    const A = this.act; if (!A) return; const st = A.steps[A.i];
    if (st.item) A.item = st.item; if (st.power) { this.S.power = true; this.save(); }
    if (st.follow) this.dropActor(st.follow.who);
    if (st.gun) this.giveGun(st.gun);
    if (st.heli) this.dropHeli();
    if (st.boom) this.boom(st.boom);
    if (st.dawn) { this.S.dawn = true; this.save(); }
    A.ran = false; this.calm = false; Audio.play('ui'); this.next();
  }
  // سلاح من المهمّة (السوق السوداء): يصير ملكك مع ذخيرته، ويُشهَر مباشرة
  giveGun(id) { Economy.W.owned[id] = 1; const t = ammoOf(id); if (t) Economy.W.ammo[t] = (Economy.W.ammo[t] || 0) + 60; Economy.save(); const C = this.g.combat; if (C && C.equip) try { C.equip(id); } catch (e) { } this.g.ui.toast('🔫 صار معك سلاح — اختره من عجلة الأسلحة'); }
  // فجر المدينة: كل الأحياء لنا، الكهرباء ترجع، والأعداء يختفون، وبيت الوكيل صار بيتك
  dawnDone() { const S = this.S; S.dawn = true; S.power = true; S.zones = {}; for (const z of ['east', 'mid', 'west', 'hq']) S.zones[z] = 'us'; this.save(); this.clearPop(); this.popd = false; this.raid = null;
    const P = this.g.props || this.g.properties; if (P && P.grantFree) P.grantFree('hdc'); }
  boom(at) { const g = this.g, p = [at[0], 0.6, at[1]]; if (g.fx) { g.fx.explosion(p, 'frag'); setTimeout(() => g.fx.explosion([at[0] + 2, 0.8, at[1] - 1], 'frag'), 250); } Audio.play('boom', p); this.burn(at[0], at[1], 3.2, 140); this.burn(at[0] + 3, at[1] - 1, 2.4, 120); const me = g.mp; if (me && me.alive && Math.hypot(me.pos[0] - at[0], me.pos[2] - at[1]) < 14) g.sim.damage(me, null, 60, 'qadhif', false); }
  finish() {
    const A = this.act, m = A.m, g = this.g; const lines = [...(A.after || []), ...(m.outro || [])];
    const bonus = m.id === 'dc3' && A.clean ? Math.round(m.reward * 0.25 / 250) * 250 : 0;
    this.playLines(lines, { q: this.q(m), done: () => {
      if (m.quiet) { this.S.done[m.id] = 1; this.save(); Progress.mark('story', m.id); this.cleanup(); this.act = null; if (this.onFinish) this.onFinish(m); return; }
      const got = Economy.earn(m.reward + bonus); this.S.done[m.id] = 1; this.save(); Progress.mark(m.main ? 'story' : 'side', m.id); if (this.onFinish) setTimeout(() => this.onFinish(m), 10);
      this.cleanup(); this.act = null; if (m.id === 'dc14') this.dawnDone();
      missionPassed(g, m.title, got, bonus ? 'تسلّلٌ نظيف +25%' : m.id === 'dc4' ? (this.S.flags.hamza === 'saved' ? '💚 أنقذتَ حمزة — سيتذكّر ذلك' : '🖤 لحقتَ المورِّد... وحمزة؟') : '', !!m.big);
      setTimeout(() => g.monet && g.monet.questDone && g.monet.questDone(got), 5000);
    } });
  }
  fail(why) { const st0 = this.act && this.act.steps[this.act.i]; if (st0 && st0.boom) this.boom(st0.boom); const m = this.act && this.act.m; this.cleanup(); this.act = null; this.cd = this.cd || {}; if (m) this.cd[m.id] = this.t + 20; Audio.play('questFail'); this.g.ui.toast2 && this.g.ui.toast2(`فشلت المهمّة «${m ? m.title : ''}» — ${why} ارجع إلى صاحبها لتعيدها.`); }
  endMission() { if (this.act) { this.cleanup(); this.act = null; } }
  cleanup() {
    if (this.act && this.act.storm && this.g.weather) { this.g.weather.set('day'); this.act.storm = false; }
    const g = this.g, A = this.act; g.wps.clearQuest(); g.vehicles.removeTemp('dquest'); g.vehicles.removeTemp('dchase'); this.calm = false;
    if (A) { for (const id of Object.keys(A.own || {})) this.dropActor(id); for (const D of [A.foes, A.foesDone]) if (D) { for (const C of D) if (!C.w.killed) C.w.remove(); this.crows = this.crows.filter(C => !D.includes(C) || C.w.killed); }
      if (A.sleepers) { for (const C of A.sleepers) if (C && !C.w.dead) C.w.remove(); this.crows = this.crows.filter(C => !A.sleepers.includes(C)); } if (A.guard) { if (!A.guard.w.dead) A.guard.w.remove(); this.crows = this.crows.filter(C => C !== A.guard); } }
    if (A) { this.dropProps(A); for (const w of A.guests || []) w.remove(); for (const C of A.heliFoes || []) if (!C.w.killed) C.w.remove(); if (A.heliFoes) this.crows = this.crows.filter(C => !A.heliFoes.includes(C) || C.w.killed); }
    this.dropHeli(); this.dropAllies(); if (this.cleanN) this.cleanN(A);
    if (this.crystal) { g.scene.remove(this.crystal); this.crystal = null; } if (this.hostL) { for (const w of this.hostL) w.remove(); this.hostL = null; }
    const Am = g.ambient; if (Am) Am.walkers = Am.walkers.filter(w => !w.dead);
  }
  hud() {
    const A = this.act; if (!A) return ''; const st = A.steps[A.i]; const t = A.stepLeft > 0 ? A.stepLeft : A.left > 0 ? A.left : 0;
    const tm = t > 0 ? `<span class="qt ${t < 30 ? 'low' : ''}">${Math.floor(t / 60)}:${String(Math.ceil(t % 60) % 60).padStart(2, '0')}</span>` : '';
    const d = this.g.wps && this.g.wps.dist ? Math.round(this.g.wps.dist) : null;
    return `<b class="${A.m.main ? '' : 'g'}">${A.m.main ? (A.m.ch === 5 ? '★ الخاتمة: ' : A.m.ch === 4 ? '★ الخونة: ' : A.m.ch === 3 ? '★ الشمال: ' : A.m.ch === 2 ? '★ الطريق: ' : '★ ') : ''}${esc(A.m.title)}</b>${tm}<div class="qs">● ${esc(st ? st.label : '')}${d ? ` <small>${d} م</small>` : ''}</div>${A.item ? `<div class="qi">معك: ${esc(A.item)}</div>` : ''}${st && st.follow && A.fs ? this.fHud(st.follow, A.fd) : ''}`;
  }
  fHud(F, d) { const near = F.near || 12, far = (F.far || 42) + 3, c = d < near * 0.5 || d > far ? 'r' : d < near || d > far - 8 ? 'y' : 'g'; return `<div class="qf ${c}">👣 المسافة عن ${esc(F.name || (DPER[F.who] || {}).name || 'حمزة')}: ${Math.round(d)} م <small>(${near}–${far - 3})</small></div>`;
  }
}
installDarkX(Dark);
installDarkN(Dark);
installFinale(Dark);
