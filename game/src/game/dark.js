// القسم 11: تشغيل «المدينة المطفأة» — العتمة والضباب، سكّان الحيّ، دوريّات الغربان بعدّاد الشكّ (التنكّر يبطّئه)،
// ومحرّك مهامّ القصة (الفصل الأوّل 1–5) والمهامّ الجانبية الثماني بخطوات: ذهاب، كلام، لحاق، تصوير، تسلّل، اختيار،
// مطاردة سيّارة، قتال، فتح زنازين، مرافقة، بحث، ونقاط تفاعل. الحوارات تمرّ بمشهد المهامّ السينمائي (quests.play) وبأصوات مسجّلة.
import * as THREE from 'three';
import { DC, DC_STREETS } from '../world/maps/darkcity.js';
import { DPER, DSPOT, DSTORY, CROW_LINES, DC_FOLK, DC_FOLK_PER } from './darkdata.js';
import { Economy, fmtIQD } from './economy.js';
import { Audio } from '../core/audio.js';
import { Voices, voiceId } from '../core/voices.js';
import { Progress } from './progress.js';

const KEY = 'rafidain.dark.v1';
const load = () => { try { return Object.assign({ done: {}, flags: {}, cells: false, power: false }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { done: {}, flags: {} }; } };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const $ = id => document.getElementById(id);
const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const pick = a => a[Math.floor(Math.random() * a.length)];
// دوريّات الغربان (مسارات) وحرّاس ثابتون
const PATROLS = [
  { route: [[-150, -27], [-200, -27], [-200, -25]], look: 'crow' },
  { route: [[-233, -27], [-300, -27], [-300, -25]], look: 'crow2' },
  { route: [[-203, 0], [-203, 25.5], [-263, 25.5], [-263, 0]], look: 'crow' },
  { route: [[-323, -27], [-389, -27], [-389, 0], [-357, -24]], look: 'crow2' },
  { route: [[-178, -14], [-178, 12], [-166, 12], [-166, -14]], look: 'crow' }, // سوق العتمة
];
const GUARDS = [[-133.5, 22.8, -Math.PI / 2], [-133.5, 28.2, -Math.PI / 2], [-292, -32.4, 0], [-296, -32.4, 0], [-361.5, -22.6, Math.PI], [-352.5, -22.6, Math.PI], [-357, -33.6, 0]];
const STREET_PTS = (() => { const L = []; for (let x = -150; x > -390; x -= 15) { L.push([x, -27], [x, 25.5]); } for (const x of DC_STREETS.ns) for (let z = -68; z < 25; z += 12) L.push([x, z]); return L; })();

export class Dark {
  constructor(game) { this.g = game; this.S = load(); this.on = false; this.t = 0; this.act = null; this.offer = null; this.actors = {}; this.crows = []; this.folk = []; this.foes = []; this.dim = 0; this.eye = 0; }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } }
  inDC(x, z, m = 0) { const r = DC.rect; return x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m; }
  start() {
    this.on = true; this.t = 0; this.act = null; this.offer = null; this.popT = 0;
    this.mark = this.mkMark(); this.mkCells();
  }
  stop() {
    this.endMission(); for (const k of Object.keys(this.actors)) this.dropActor(k); this.clearPop(); this.dropFoes(true);
    if (this.mark) { this.g.scene.remove(this.mark); this.mark = null; } for (const c of this.cellMesh || []) this.g.scene.remove(c.m); this.cellMesh = null; this.unCells(); this.powerOff();
    if (this.g.weather) this.g.weather.dim = 0; this.on = false; this.eyeHud(0);
  }
  // ====================== الشخصيات (ممثّلون) ======================
  per(id) { return DPER[id] || DC_FOLK_PER; }
  actor(id) { return this.actors[id] || null; }
  civOf(who) { const a = this.actors[who.slice(1)]; return a ? a.c : null; }
  personaOf(who) { return DPER[who.slice(1)] || DC_FOLK_PER; }
  spawnActor(id, x, z, o = {}) {
    if (this.actors[id]) return this.actors[id];
    const A = this.g.ambient; if (!A || !A.on) return null; const P = DPER[id] || {};
    const w = A.spawn(P.look || 'citizen', x, z, { name: P.name, sp: o.sp || 1.15, keep: true, pose: o.sit ? 'sit' : 'stand', stool: false, yaw: o.yaw || 0, seed: 900 + id.length * 37 });
    w.c.per = P; w.c.name = P.name; w.stroll = false; w.dc = id; if (o.yaw !== undefined) { w.n.yaw = o.yaw; w.c.root.rotation.y = o.yaw; }
    if (o.lie) w.lie = true; this.actors[id] = w; return w;
  }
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
    return DSTORY.filter(m => !this.S.done[m.id] && (!m.req || this.S.done[m.req]) && !((this.cd || {})[m.id] > this.t));
  }
  giverSpot(m) { const id = m.giver.slice(1); const s = DSPOT[id]; return s ? [s[0], s[1]] : null; }
  // للخريطة: نجوم ذهبيّة لكل مهمّة متاحة (القصة بحرف «ح» حمزة)
  marks() { const L = []; if (!this.on) return L; for (const m of this.available()) { const p = this.giverSpot(m); if (p) L.push({ x: p[0], z: p[1], col: m.main ? '#e8c040' : '#f2b51c', glyph: m.main ? 'ح' : '!', dot: true }); } return L; }
  // ====================== كل إطار ======================
  update(dt) {
    if (!this.on) return; this.t += dt; const g = this.g, me = g.mp; if (!me) return;
    const P = g.drive ? [g.drive.x, 0, g.drive.z] : me.pos, inside = this.inDC(P[0], P[2]);
    // العتمة: الحيّ بلا كهرباء — ضوء أخفت وضباب رمادي
    this.dim += ((inside ? 1 : 0) - this.dim) * Math.min(1, dt * 0.6); if (g.weather) g.weather.dim = this.dim;
    // السكّان والغربان يظهرون لمّا تقرب من الحيّ
    if ((this.popT -= dt) <= 0) { this.popT = 1.5; const near = this.inDC(P[0], P[2], 40); if (near && !this.popd) this.populate(); else if (!this.inDC(P[0], P[2], 110) && this.popd) this.clearPop(); }
    // الشخصيات الثابتة (أصحاب المهامّ) لمّا تكون قريب
    if ((this.spT = (this.spT || 0) - dt) <= 0) { this.spT = 1; for (const [id, s] of Object.entries(DSPOT)) { const d = Math.hypot(s[0] - P[0], s[1] - P[2]), busy = this.act && this.act.own && this.act.own[id]; if (d < 75 && !this.actors[id] && this.wanted(id)) { const w = this.spawnActor(id, s[0], s[1], { yaw: s[2] }); if (w) w.home = s; } else if (this.actors[id] && !busy && (d > 95 || !this.wanted(id))) this.dropActor(id); } }
    for (const w of Object.values(this.actors)) { if (w.lie) { w.c.root.rotation.x = -1.45; w.c.root.position.y = 0.28; } else if (w.home && !w.path && !(this.act && this.act.own && this.act.own[w.dc])) { const d = Math.hypot(w.n.x - w.home[0], w.n.z - w.home[1]); if (d > 1.5) w.goTo(w.home[0], w.home[1]); else if ((w.fT = (w.fT || 0) - dt) <= 0) { w.fT = 2; if (Math.hypot(me.pos[0] - w.n.x, me.pos[2] - w.n.z) < 6) w.c.focus(me.pos[0], me.pos[2], 2.5); } } }
    // العرض: أقرب مهمّة متاحة
    const av = this.available(); let best = null, bd = 1e9; for (const m of av) { const p = this.giverSpot(m); if (!p || !this.actors[m.giver.slice(1)]) continue; const d = Math.hypot(p[0] - P[0], p[1] - P[2]); if (d < bd) { bd = d; best = m; } }
    this.offer = best && bd < 40 ? best : null;
    const gp = this.offer && !g.cine ? this.actors[this.offer.giver.slice(1)] : null; this.mark.visible = !!gp; if (gp) this.mark.position.set(gp.n.x, 2.35 + Math.sin(this.t * 3) * 0.08, gp.n.z);
    this.updCrows(dt, me); this.updFolk(dt, me); this.updFoes(dt, me); this.updPower();
    if (this.act) this.tickMission(dt, me);
  }
  // أصحاب المهامّ يظهرون: إذا عنده مهمّة متاحة، أو مهمّة جارية تحتاجه، أو خلص مهمّته (يبقى بمكانه يسلّم)
  wanted(id) { if (id === 'umm' || id === 'teaman') return true; const m = DSTORY.find(q => q.giver === '@' + id); if (!m) return true; return !m.req || this.S.done[m.req]; }
  // ====================== السكّان والغربان ======================
  populate() {
    this.popd = true; const A = this.g.ambient; if (!A || !A.on) return;
    const LK = ['citizen', 'elder', 'woman', 'youth', 'citizen', 'pilgrim', 'elder2', 'woman'];
    for (let i = 0; i < 9; i++) { const p = pick(STREET_PTS), w = A.spawn(LK[i % LK.length], p[0] + (Math.random() - 0.5) * 2, p[1] + (Math.random() - 0.5) * 2, { name: 'من أهل المطفأة', sp: 0.95 + Math.random() * 0.3, seed: 1200 + i * 13 }); w.stroll = false; w.wait = Math.random() * 6; this.folk.push(w); }
    const dead = this.S.crowDead || 0;
    for (const P0 of PATROLS) { const [x, z] = P0.route[0]; this.addCrow(x, z, { route: P0.route, look: P0.look }); }
    for (const [x, z, yaw] of GUARDS) this.addCrow(x, z, { yaw, guard: true });
    void dead;
  }
  addCrow(x, z, o = {}) {
    const A = this.g.ambient; if (!A || !A.on) return null; const per = DPER[o.look || 'crow'];
    const w = A.spawn('masked', x, z, { name: 'غراب', sp: o.sp || 1.05, keep: !!o.keep, pose: o.sit ? 'sit' : 'stand', stool: false, seed: 1500 + this.crows.length * 29 });
    w.c.per = per; w.c.name = 'غراب'; w.stroll = false; if (o.yaw !== undefined) { w.n.yaw = o.yaw; w.c.root.rotation.y = o.yaw; }
    const C = { w, route: o.route || null, ri: 0, meter: 0, home: [x, z], yaw: o.yaw ?? 0, guard: !!o.guard, sleep: !!o.sleep, mission: !!o.mission, sus: false, lineT: 0 };
    if (o.sleep) { w.lie = true; } this.crows.push(C); return C;
  }
  clearPop() { const A = this.g.ambient; for (const w of this.folk) w.remove(); for (const c of this.crows) c.w.remove(); if (A) A.walkers = A.walkers.filter(w => !w.dead); this.folk = []; this.crows = []; this.popd = false; this.eyeHud(0); }
  updFolk(dt, me) {
    for (const w of this.folk) { if (w.dead || !w.c.alive) continue; if (!w.path && (w.wait -= dt) <= 0) { const p = pick(STREET_PTS); w.goTo(p[0], p[1]); w.wait = 3 + Math.random() * 8; }
      if (Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]) < 2.6 && (w.talkCd || 0) < this.t) { w.talkCd = this.t + 40; this.bark(w, DC_FOLK_PER, pick(DC_FOLK)); w.c.focus(me.pos[0], me.pos[2], 3); } }
  }
  bark(w, per, text) { const id = voiceId(per, text, false); w.c.say(2.5); if (Voices.has(id)) Voices.amb(id, 0.8); else Audio.babble([w.n.x, 1.6, w.n.z], 1.6, 1 + (per.p || 0) / 100, 0.7); const h = $('talk'); this.g.ui && this.g.ui.toast && this.g.ui.toast('💬 ' + per.name + ': ' + text); void h; }
  // متنكّر؟ (ثياب أهل المطفأة) — تبطّئ الشكّ كثيراً
  disguised() { const sv = this.g.services, me = this.g.mp; const L = sv && sv.S && sv.S.looks && sv.S.looks[me.char]; return !!(L && L.outfit === 'dc'); }
  // عدّاد الشكّ: الغراب يشوفك (نظر 60° و24م وخط نظر) أو يسمعك (ركض قريب). نائم = سمع بس
  updCrows(dt, me) {
    const g = this.g, W = g.world, night = g.weather && g.weather.cur ? g.weather.cur.night || 0 : 0, dis = this.disguised(), sp = Math.hypot(me.vel[0], me.vel[2]), crouch = (me.crouch || 0) > 0.5, armed = !!me.armed, drv = g.drive;
    let top = 0;
    for (const C of this.crows) {
      const w = C.w; if (w.dead) continue;
      if (!w.c.alive) { if (!C.deadSeen) { C.deadSeen = true; this.alarm(w.n.x, w.n.z, 28); } continue; }
      if (w.lie) { w.c.root.rotation.x = -1.45; w.c.root.position.y = 0.28; }
      // الحركة
      if (!C.alert && C.route && !w.path && (w.wait = (w.wait || 0) - dt) <= 0) { C.ri = (C.ri + 1) % C.route.length; const p = C.route[C.ri]; w.goTo(p[0], p[1]); w.wait = 2 + Math.random() * 3; }
      if (!C.route && !C.sleep && !w.path) { const d0 = Math.hypot(w.n.x - C.home[0], w.n.z - C.home[1]); if (d0 > 1.2) w.goTo(C.home[0], C.home[1]); else if (!C.sus) { w.n.yaw += angTo(w.n.yaw, C.yaw + Math.sin(this.t * 0.4 + C.home[0]) * 0.7) * Math.min(1, dt * 2); } }
      if (!me.alive) { C.meter = 0; continue; }
      const dx = me.pos[0] - w.n.x, dz = me.pos[2] - w.n.z, d = Math.hypot(dx, dz); if (d > 40) { C.meter = Math.max(0, C.meter - dt * 0.2); continue; }
      let rate = 0;
      if (C.sleep) { const noise = drv ? (d < 14 ? 0.9 : 0) : sp > 3.8 ? (d < 9 ? 0.55 : 0) : sp > 0.5 && !crouch ? (d < 4.2 ? 0.28 : 0) : sp > 0.2 ? (d < 1.8 ? 0.08 : 0) : 0; rate = noise + (armed && d < 3 ? 0.05 : 0); }
      else {
        const fwd = Math.atan2(-dx, -dz), ang = Math.abs(angTo(w.n.yaw, fwd)), range = (night > 0.5 ? 15 : 24) * (crouch ? 0.75 : 1);
        const see = d < 3.5 || (ang < 1.05 && d < range && W.los(w.n.x, 1.6, w.n.z, me.pos[0], me.pos[1] + 1.3, me.pos[2]));
        // المتنكّر ما يلفت النظر إلا إذا: شهر سلاحه، ركض قربهم، أو دخل مكاناً ممنوعاً (الوكر، بيت الغراب، السجن، المقرّ)
        const odd = !dis || armed || (sp > 3.8 && d < 10) || this.restricted(me.pos[0], me.pos[2]) || C.mission;
        if (see && odd) rate = (d < 8 ? 0.45 : 0.22) * (dis ? 0.6 : 1) * (armed ? 2.4 : 1) * (sp > 3.8 ? 1.4 : 1) * (crouch ? 0.7 : 1) * (this.calm ? 0.5 : 1) * (C.mission ? 1.3 : 1) * (drv ? 0.6 : 1);
      }
      C.meter = Math.max(0, Math.min(1.2, C.meter + (rate > 0 ? rate * dt : -dt * 0.12)));
      if (!C.sleep && C.meter > 0.4 && !C.sus) { C.sus = true; w.stop(); if (C.lineT < this.t) { C.lineT = this.t + 12; this.bark(w, w.c.per || DPER.crow, pick(CROW_LINES.sus)); } }
      if (C.sus) { w.n.yaw += angTo(w.n.yaw, Math.atan2(-dx, -dz)) * Math.min(1, dt * 4); w.c.root.rotation.y = w.n.yaw; if (C.meter < 0.15) { C.sus = false; if (C.lineT < this.t + 6) this.bark(w, w.c.per || DPER.crow, pick(CROW_LINES.calm)); } }
      if (C.meter >= 1) { this.bark(w, w.c.per || DPER.crow, pick(C.sleep ? CROW_LINES.wake : CROW_LINES.alert)); this.alarm(w.n.x, w.n.z, 30); }
      top = Math.max(top, Math.min(1, C.meter));
    }
    this.eyeHud(top);
  }
  restricted(x, z) { const r = (a, b, c, d) => x > a && x < c && z > b && z < d; const C = DC.crow, P = DC.prison, D = DC.den, Q = DC.hq; return r(C.x0, C.z0, C.x1, C.z1) || r(P.x0, P.z0, P.x1, P.z1) || r(D.x0, D.z0, D.x1, D.z1) || r(Q.x0, Q.z0, Q.x1, Q.z1); }
  // انكشفت: الغربان القريبين يتحوّلون لمسلّحين يقاتلونك
  alarm(x, z, r) {
    const hot = this.crows.filter(C => !C.w.dead && C.w.c.alive && Math.hypot(C.w.n.x - x, C.w.n.z - z) < r);
    if (!hot.length) return; this.g.ui.toast('⚠️ انكشفت! الغربان يطلقون النار'); Audio.play('alarm', null); if (this.act) this.act.clean = false;
    for (const C of hot) { const w = C.w; const p = this.mkFoe({ x: w.n.x, z: w.n.z, pistol: Math.random() < 0.5 ? 'dijla' : 'zaeem', gun: Math.random() < 0.3 ? 'zawba' : null, name: 'غراب', hp: 85 }); p.crow = true; this.foes.push(p); w.remove(); C.w.dead = true; }
    this.crows = this.crows.filter(C => !C.w.dead); const A = this.g.ambient; if (A) A.walkers = A.walkers.filter(w => !w.dead);
    this.hotT = this.t;
  }
  eyeHud(k) {
    let el = $('dcEye'); if (!el) { el = document.createElement('div'); el.id = 'dcEye'; el.innerHTML = '<i>👁</i><b><em></em></b><span></span>'; document.body.appendChild(el); }
    const on = k > 0.04; el.classList.toggle('on', on); if (!on) return; el.querySelector('em').style.width = Math.round(k * 100) + '%'; el.classList.toggle('hot', k > 0.7);
    el.querySelector('span').textContent = k > 0.95 ? 'انكشفت!' : k > 0.4 ? 'يشكّون بك' : (this.disguised() ? 'متنكّر' : 'غريب عن الحيّ');
  }
  // ====================== خصوم مسلّحون (بوتات المحاكاة) ======================
  mkFoe(f) {
    const g = this.g, sim = g.sim, me = g.mp;
    const p = sim.addPlayer({ name: f.name || 'غراب', team: 1 - (me.team || 0), bot: true, char: Math.random() < 0.5 ? 'saif' : 'mohammed', diff: 'easy', loadout: { primary: f.gun || null, secondary: f.pistol || 'dijla', nades: [] } });
    sim.spawn(p, false); if (f.gun) { p.loadout.primary = f.gun; sim.equip(p); p.slot = 1; } p.pos = [f.x, f.y || 0.05, f.z]; p.holdPos = [f.x, f.y || 0, f.z]; p.armed = true; p.noRespawn = true; p.spawnProt = 0; p.dmgOut = f.dmg || 0.4; p.hp = p.maxHp = f.hp || 90; p.armor = 30; return p;
  }
  updFoes(dt, me) {
    const free = this.foes.filter(p => p.crow); if (!free.length) return;
    const far = free.every(p => !p.alive || Math.hypot(p.pos[0] - me.pos[0], p.pos[2] - me.pos[2]) > 90);
    if (free.every(p => !p.alive) || far || !me.alive) { if ((this.fT = (this.fT || 0) + dt) > (far || !me.alive ? 6 : 10)) { this.fT = 0; this.dropFoes(false, true); } } else this.fT = 0;
  }
  dropFoes(all, crowsOnly) { const sim = this.g.sim; const D = this.foes.filter(p => all || (crowsOnly ? p.crow : !p.crow)); this.foes = this.foes.filter(p => !D.includes(p)); if (sim) setTimeout(() => { for (const p of D) sim.players.delete(p.id); }, all ? 0 : 6000); }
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
    if (st.photo) { const ev = st.photo.find((e, k) => !A.shot[k] && near(e.x, e.z, 4.5)); if (ev) { const k = st.photo.indexOf(ev), yaw = this.g.yaw, want = Math.atan2(-(ev.x - me.pos[0]), -(ev.z - me.pos[2])); const aim = Math.abs(angTo(yaw, want)) < 0.6; return { label: aim ? '📷 صوِّر: ' + ev.label : '📷 وجِّه نظرك نحو ' + ev.label, fn: () => aim ? this.photo(k) : null }; } }
    if (st.stealth && !A.took && near(st.stealth.item.x, st.stealth.item.z, 1.7)) return { label: '🎒 خُذ ' + st.stealth.label, fn: () => { A.took = true; if (this.crystal) { this.g.scene.remove(this.crystal); this.crystal = null; } Audio.play('ui'); this.g.ui.toast('🎒 أخذتَ ' + st.stealth.label + ' — اخرج بهدوء'); this.stepDone(); } };
    if (st.free) { const k = st.free.findIndex((c, i) => !this.cellMesh[i].open && near(c.x, c.z - 0.8, 1.9)); if (k >= 0) return { label: '🔓 اكسر قفل الزنزانة', fn: () => this.playLines([['me', '(أكسرُ القفل...)']], { act: { label: 'كسر القفل', t: 1.6, me: true }, done: () => this.freeCell(k) }) }; }
    if (st.points) { const k = st.points.list.findIndex((p, i) => !A.pts[i] && near(p.x, p.z, 2.2)); if (k >= 0) return { label: (st.points.icon || '✋') + ' ' + (st.points.act || 'تفاعل') + ' — ' + st.points.list[k].label, fn: () => this.playLines([['me', '(بسرعة... قبلَ أن يمرَّ أحد)']], { act: { label: st.points.act || 'تفاعل', t: st.points.hold || 2, me: true }, done: () => { A.pts[k] = 1; Audio.play('ui'); this.g.ui.toast('🌴 ' + st.points.list[k].label + ' (' + A.pts.filter(Boolean).length + '/' + st.points.list.length + ')'); if (A.pts.filter(Boolean).length >= st.points.list.length) this.runStep(); } }) }; }
    return null;
  }
  // ====================== عرض المهمّة وقبولها ======================
  q(m) { return { giver: m.giver, steps: [], title: m.title }; }
  playLines(lines, opt = {}) { const Q = this.g.quests; Q.play(lines, { q: opt.q || (this.act ? this.q(this.act.m) : { giver: '@umm', steps: [] }), act: opt.act, choices: opt.choices, prompt: opt.prompt, done: opt.done }); }
  openOffer(m) {
    this.playLines(m.intro, { q: this.q(m), prompt: `${m.main ? '★ القصة — المهمّة ' + m.n + ': ' : ''}${m.title} · المكافأة ${fmtIQD(m.reward)}`, choices: [
      { label: 'أقبل المهمّة ✔', fn: () => { this.g.quests.endCine(); this.accept(m); } },
      { label: 'ليس الآن', fn: () => { this.g.quests.endCine(); this.cd = this.cd || {}; this.cd[m.id] = this.t + 60; } },
    ] });
  }
  accept(m) {
    const g = this.g; this.offer = null; this.mark.visible = false;
    this.act = { m, steps: m.steps.slice(), i: -1, left: m.time || 0, item: null, clean: true, shot: {}, pts: [], own: {}, flags: {} };
    if (m.night) g.weather.set('night');
    Audio.play('questNew'); g.ui.toast2 && g.ui.toast2((m.main ? '★ القصة: ' : 'بدأت المهمّة: ') + m.title);
    this.next();
  }
  next() { const A = this.act; A.i++; A.cur = null; this.g.wps.clearQuest(); if (A.i >= A.steps.length) return this.finish(); this.enter(A.steps[A.i]); }
  // ====================== الخطوات ======================
  posOf(t) { if (!t) return null; if (t.civ !== undefined) { const c = this.g.civs[t.civ]; return c ? [c.n.x, c.n.z] : null; } return [t.x, t.z]; }
  enter(st) {
    const g = this.g, A = this.act, me = g.mp; A.stepLeft = st.time || 0; A.stT = 0;
    if (st.night) g.weather.set('night');
    if (st.spawn) { const s = st.spawn; this.dropActor(s.who); const w = this.spawnActor(s.who, s.at[0], s.at[1], { sit: s.sit, lie: s.lie }); A.own[s.who] = 1; if (w) w.home = null; }
    if (st.spawnAt) { const s = DSPOT[st.spawnAt]; if (s && !this.actors[st.spawnAt]) { const w = this.spawnActor(st.spawnAt, s[0], s[1], { yaw: s[2] }); if (w) w.home = s; } }
    if (st.car) { const c = st.car; g.vehicles.removeTemp('dquest'); const V = g.vehicles.spawnTemp(c.type, c.x, c.z, c.yaw || 0, 'dquest'); V.keep = true; if (c.cargo) V.cargo = true; g.ui.toast('🚗 سيّارة المهمّة جاهزة — ' + (c.hint || 'اركبها')); }
    if (st.carryWho) { this.dropActor(st.carryWho); g.ui.toast('🚑 حمزة في السيّارة — أسرِع!'); }
    if (st.give === 'outfit') { g.services && g.services.wearDC && g.services.wearDC(); }
    if (st.give || st.wait === 0) return this.runStep();
    if (st.follow) { const F = st.follow; this.dropActor(F.who); const w = this.spawnActor(F.who, F.from[0], F.from[1], {}); A.own[F.who] = 1; A.fi = 0; A.fT = 0; A.lookT = 6; if (w) { w.home = null; w.sp = 1.35; } }
    if (st.photo && st.guard) { const G = st.guard, C = this.addCrow(G.x, G.z, { route: G.route, mission: true, keep: true }); if (C) A.guard = C; }
    if (st.stealth) { A.took = false; }
    if (st.choice) { const c = st.choice; this.playLines([['me', '(لا وقتَ للتفكير...)']], { prompt: c.prompt, choices: c.opts.map(o => ({ label: o.label, fn: () => { this.g.quests.endCine(); if (this.act !== A || A.steps[A.i] !== st) return; A.flags.hamza = o.flag; this.S.flags.hamza = o.flag; this.save(); A.steps.splice(A.i + 1, 0, ...o.steps); A.after = o.after; this.next(); } })) }); }
    if (st.chase) { const C = st.chase, V = g.vehicles.spawnTemp(C.type, C.at[0], C.at[1], C.at[2], 'dchase'); V.keep = true; V.npc = true; V.locked = true; A.chaseV = V; A.ci = 0; A.lost = 0; A.stuckT = 0; g.ui.toast('🚗 ' + C.name + ' تهرب!'); }
    if (st.fight) { A.foes = null; }
    if (st.free) { A.freed = 0; this.hostages(st.free); }
    if (st.escort && st.escort.who) { A.esc = [this.actors[st.escort.who]].filter(Boolean); A.own[st.escort.who] = 1; } else if (st.escort) A.esc = (this.hostL || []).filter(w => !w.dead);
    if (st.search) { const S = st.search, p = S.spots[Math.floor(Math.random() * S.spots.length)]; A.kid = p; this.dropActor(S.who); this.spawnActor(S.who, p[0], p[1], {}); A.own[S.who] = 1; const a = Math.random() * 6.28; A.hint = [p[0] + Math.cos(a) * 9, p[1] + Math.sin(a) * 9]; }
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
    if (st.go) { const p = this.posOf(st.go); if (p) set(p[0], p[1]); if (st.drive && !drv && p && Math.hypot(p[0] - me.pos[0], p[1] - me.pos[2]) < 8 && (A.dmsg = (A.dmsg || 0) - dt) <= 0) { A.dmsg = 4; g.ui.toast('يجب أن تصلَ بالسيّارة'); } if (arrive(p, st.r || 3)) { if (drv) g.vehicles.exit(true); this.runStep(); } return; }
    if (st.talk) { const w = this.actors[st.talk.slice(1)]; if (!w) { const s = DSPOT[st.talk.slice(1)]; if (s) set(s[0], s[1]); return; } set(w.n.x, w.n.z); if (arrive([w.n.x, w.n.z], 2.6)) this.runStep(); return; }
    if (st.follow) return this.tickFollow(st, dt, me);
    if (st.photo) { const k = st.photo.findIndex((e, i) => !A.shot[i]); if (k >= 0) set(st.photo[k].x, st.photo[k].z); return; }
    if (st.stealth) return this.tickStealth(st, dt, me);
    if (st.chase) return this.tickChase(st, dt, me);
    if (st.fight) return this.tickFight(st, dt, me);
    if (st.free) { const k = st.free.findIndex((c, i) => !this.cellMesh[i].open); if (k >= 0) set(st.free[k].x, st.free[k].z - 1); return; }
    if (st.escort) return this.tickEscort(st, dt, me);
    if (st.search) { const w = this.actors[st.search.who]; set(A.hint[0], A.hint[1]); if (w && Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]) < 4.5) { W.clearQuest(); this.runStep(); } return; }
    if (st.points) { const k = st.points.list.findIndex((p, i) => !A.pts[i]); if (k >= 0) set(st.points.list[k].x, st.points.list[k].z); return; }
  }
  // لحاق: يمشي بالمسار ويلتفت أحياناً — قريب أكثر من اللازم أو ضاع = فشل
  tickFollow(st, dt, me) {
    const A = this.act, F = st.follow, w = this.actors[F.who], g = this.g; if (!w) return this.fail('ضاعَ حمزة');
    if (!w.path && !(A.looking > 0)) { if (A.fi >= F.path.length) { this.dropActor(F.who); g.wps.clearQuest(); return this.stepDone(); } const p = F.path[A.fi++]; w.goTo(p[0], p[1]); }
    const d = Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]); g.wps.setQuest(w.n.x, w.n.z, d < F.near + 3 ? 'ابتعد قليلاً!' : d > F.far - 6 ? 'لا تُضيِّعه!' : st.label);
    if ((A.lookT -= dt) <= 0) { A.lookT = 7 + Math.random() * 5; A.looking = 1.6; w.stop(); w.face(me.pos[0], me.pos[2]); g.ui.toast('👀 حمزة يلتفت! اختبئ أو ابقَ بعيداً'); }
    if (A.looking > 0) { A.looking -= dt; if (A.looking <= 0) { A.fi = Math.max(0, A.fi - 1); } else if (d < 16 && !((me.crouch || 0) > 0.5 && d > 9) && g.world.los(w.n.x, 1.6, w.n.z, me.pos[0], me.pos[1] + 1.2, me.pos[2])) { A.seenT = (A.seenT || 0) + dt; if (A.seenT > 0.8) return this.fail('رآكَ حمزة وهرب'); } }
    if (d < F.near) { A.closeT = (A.closeT || 0) + dt; if (A.closeT > 2.5) return this.fail('اقتربتَ كثيراً... انتبهَ لك'); } else A.closeT = 0;
    if (d > F.far) { A.farT = (A.farT || 0) + dt; if (A.farT > 8) return this.fail('أضعتَ أثرَه'); } else A.farT = 0;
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
    const A = this.act, V = A.chaseV, g = this.g, VH = g.vehicles; if (!V || V.removed) return this.fail('هربَ أبو ناب');
    g.wps.setQuest(V.x, V.z, st.label); const P = st.chase.path, tgt = P[A.ci % P.length];
    const dx = tgt[0] - V.x, dz = tgt[1] - V.z, d = Math.hypot(dx, dz); if (d < 9) A.ci++;
    const want = Math.atan2(-dx, -dz), err = angTo(V.yaw, want); let thr = Math.abs(err) > 1.2 ? 0.45 : 0.9;
    if (A.rev > 0) { A.rev -= dt; VH.physics(V, dt, { thr: -0.8, steer: -Math.sign(err) || 1 }); } else { if (Math.abs(V.speed) < 0.6) A.stuckT += dt; else A.stuckT = 0; if (A.stuckT > 1.6 && Math.hypot(me.pos[0] - V.x, me.pos[2] - V.z) > 12) { A.stuckT = 0; A.rev = 1.1; } VH.physics(V, dt, { thr, steer: Math.max(-1, Math.min(1, -err * 2.4)) }); }
    const dm = Math.hypot(V.x - (g.drive ? g.drive.x : me.pos[0]), V.z - (g.drive ? g.drive.z : me.pos[2]));
    if (dm > 170) { A.lost += dt; if (A.lost > 6) return this.fail('هربَ أبو ناب'); } else A.lost = 0;
    if ((V.stage || 0) >= 6 || V.dead || (A.stuckT > 3 && dm < 14)) { A.chasePos = [V.x, V.z]; V.npc = false; V.locked = false; g.ui.toast('💥 تعطّلت سيّارة أبي ناب — نزلوا يقاتلون!'); this.stepDone(); }
  }
  tickFight(st, dt, me) {
    const A = this.act, g = this.g, F = st.fight;
    if (!A.foes) { const base = A.chasePos; const f0 = F.foes[0], x0 = f0.off ? base[0] : f0.x, z0 = f0.off ? base[1] : f0.z; g.wps.setQuest(x0, z0, st.label); if (Math.hypot(x0 - me.pos[0], z0 - me.pos[2]) > 85) return;
      this.alarm(x0, z0, 28); A.foes = F.foes.map(f => this.mkFoe(f.off ? { ...f, x: base[0] + f.off[0], z: base[1] + f.off[1] } : f)); this.foes.push(...A.foes); g.ui.toast('⚠️ ' + (F.msg || 'مسلّحون أمامك — احذر!')); }
    const alive = A.foes.filter(p => p.alive); if (alive.length) { const p = alive[0]; g.wps.setQuest(p.pos[0], p.pos[2], st.label + ` (${alive.length})`); return; }
    this.foes = this.foes.filter(p => !A.foes.includes(p)); const sim = g.sim, D = A.foes; A.foes = null; setTimeout(() => { for (const p of D) sim.players.delete(p.id); }, 8000); this.runStep();
  }
  hostages(cells) { const A = this.g.ambient; this.hostL = []; if (!A || !A.on) return; cells.forEach((c, i) => { const w = A.spawn(i % 2 ? 'citizen' : 'youth', c.x + 1.5, c.z + 4.5, { name: 'مخطوف', sp: 1.5, keep: true, pose: 'stand', seed: 2000 + i * 7 }); w.stroll = false; w.c.per = DPER.hostage; w.c.name = 'مخطوف'; w.face(c.x, c.z); this.hostL.push(w); }); }
  freeCell(k) { const A = this.act, st = A.steps[A.i]; this.openCell(k); A.freed++; const w = this.hostL && this.hostL[k], c = st.free[k]; if (w) { w.path = [[w.n.x, w.n.z], [c.x, 11.5], [c.x, 8], [c.x, 5.2]]; w.pi = 1; w.onArrive = null; w.sp = 1.4; w.exitT = this.t + 7; } /* يطلع من فتحة الباب مستقيم */ if (A.freed >= st.free.length) { this.S.cells = true; this.save(); this.runStep(); } else this.g.ui.toast(`🔓 فُتحت زنزانة (${A.freed}/${st.free.length})`); }
  tickEscort(st, dt, me) {
    const A = this.act, E = st.escort, g = this.g, to = E.to; g.wps.setQuest(to.x, to.z, st.label);
    const L = (A.esc || []).filter(w => !w.dead && w.c.alive); if (!L.length) return this.fail('لم ينجُ أحد');
    L.forEach((w, i) => { if (w.exitT > this.t && w.path) return; const d = Math.hypot(w.n.x - me.pos[0], w.n.z - me.pos[2]); if (d > 2.6 + i * 0.6 && (!w.path || (w.reT = (w.reT || 0) - dt) <= 0)) { w.reT = 0.8; const a = i / L.length * Math.PI * 2; w.sp = d > 8 ? 3.2 : 1.6; w.goTo(me.pos[0] + Math.cos(a) * 1.5, me.pos[2] + Math.sin(a) * 1.5); } });
    if (Math.hypot(to.x - me.pos[0], to.z - me.pos[2]) < 6 && L.every(w => Math.hypot(w.n.x - to.x, w.n.z - to.z) < 11)) { this.runStep(() => { for (const w of L) { if (this.hostL && this.hostL.includes(w)) w.remove(); } if (st.escort.who) this.dropActor(st.escort.who); }); }
  }
  // حوار الخطوة ← فعل باليد (إن وُجد) ← الخطوة الجاية
  runStep(after) {
    const A = this.act, st = A.steps[A.i]; if (!st || A.running) return; A.running = true;
    const lines = (st.say || []).slice();
    if (st.pay) { if (Economy.spend(st.pay)) lines.push(['me', `(دفعتُ ${fmtIQD(st.pay)})`]); else { A.running = false; this.g.ui.toast('ليسَ معكَ ' + fmtIQD(st.pay)); this.cd = this.cd || {}; return; } }
    if (!lines.length) lines.push(['me', '(...)']);
    this.playLines(lines, { act: st.act, done: () => { A.running = false; after && after(); this.stepDone(); } });
  }
  stepDone() {
    const A = this.act; if (!A) return; const st = A.steps[A.i];
    if (st.item) A.item = st.item; if (st.power) { this.S.power = true; this.save(); }
    if (st.follow) this.dropActor(st.follow.who);
    A.ran = false; this.calm = false; Audio.play('ui'); this.next();
  }
  finish() {
    const A = this.act, m = A.m, g = this.g; const lines = [...(A.after || []), ...(m.outro || [])];
    const bonus = m.id === 'dc3' && A.clean ? Math.round(m.reward * 0.25 / 250) * 250 : 0;
    this.playLines(lines, { q: this.q(m), done: () => {
      const got = Economy.earn(m.reward + bonus); this.S.done[m.id] = 1; this.save(); Progress.mark(m.main ? 'story' : 'side', m.id);
      this.cleanup(); this.act = null; Audio.play('questDone');
      g.ui.toast2 && g.ui.toast2(`✔ ${m.title} — استلمتَ ${fmtIQD(got)}${bonus ? ' (تسلّل نظيف +25%)' : ''}`);
      setTimeout(() => g.monet && g.monet.questDone && g.monet.questDone(got), 2500);
      if (m.id === 'dc4') setTimeout(() => g.ui.toast2 && g.ui.toast2(this.S.flags.hamza === 'saved' ? '💚 أنقذتَ حمزة — سيتذكّر ذلك' : '🖤 لحقتَ المورِّد... وحمزة؟'), 4000);
    } });
  }
  fail(why) { const m = this.act && this.act.m; this.cleanup(); this.act = null; this.cd = this.cd || {}; if (m) this.cd[m.id] = this.t + 20; Audio.play('questFail'); this.g.ui.toast2 && this.g.ui.toast2(`فشلت المهمّة «${m ? m.title : ''}» — ${why} ارجع إلى صاحبها لتعيدها.`); }
  endMission() { if (this.act) { this.cleanup(); this.act = null; } }
  cleanup() {
    const g = this.g, A = this.act; g.wps.clearQuest(); g.vehicles.removeTemp('dquest'); g.vehicles.removeTemp('dchase'); this.calm = false;
    if (A) { for (const id of Object.keys(A.own || {})) this.dropActor(id); if (A.foes) { const sim = g.sim, D = A.foes; this.foes = this.foes.filter(p => !D.includes(p)); setTimeout(() => { for (const p of D) sim.players.delete(p.id); }, 4000); }
      if (A.sleepers) { for (const C of A.sleepers) if (C && !C.w.dead) C.w.remove(); this.crows = this.crows.filter(C => !A.sleepers.includes(C)); } if (A.guard) { if (!A.guard.w.dead) A.guard.w.remove(); this.crows = this.crows.filter(C => C !== A.guard); } }
    if (this.crystal) { g.scene.remove(this.crystal); this.crystal = null; } if (this.hostL) { for (const w of this.hostL) w.remove(); this.hostL = null; }
    const Am = g.ambient; if (Am) Am.walkers = Am.walkers.filter(w => !w.dead);
  }
  hud() {
    const A = this.act; if (!A) return ''; const st = A.steps[A.i]; const t = A.stepLeft > 0 ? A.stepLeft : A.left > 0 ? A.left : 0;
    const tm = t > 0 ? `<span class="qt ${t < 30 ? 'low' : ''}">${Math.floor(t / 60)}:${String(Math.ceil(t % 60) % 60).padStart(2, '0')}</span>` : '';
    const d = this.g.wps && this.g.wps.dist ? Math.round(this.g.wps.dist) : null;
    return `<b class="${A.m.main ? '' : 'g'}">${A.m.main ? '★ ' : ''}${esc(A.m.title)}</b>${tm}<div class="qs">● ${esc(st ? st.label : '')}${d ? ` <small>${d} م</small>` : ''}</div>${A.item ? `<div class="qi">معك: ${esc(A.item)}</div>` : ''}`;
  }
}
