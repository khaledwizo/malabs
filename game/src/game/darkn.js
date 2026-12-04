// القسم 13 (أ): خطوات مهامّ «جبهة الشمال» لمحرّك المهامّ (dark.js):
// fly (طيران للشمال) · guards (حرّاس ودوريّات للتسلّل) · officerCar (سيّارة الضابط) · detonate (تفجير عن بُعد)
// convoy (قافلة مدرّعات تمرّ على لغم) · sniper (قنّاص بعيد بلمعة منظار قبل الطلقة) · drone (درون انتحاري على الجسر) · fires (حرائق)
// وصورة من بعيد: photo بنقطة وقوف «at» (التصوير بالمنظار من التلّة)
import { N, SOUTH_AIR, inNorth } from '../world/maps/northdata.js';
import { Audio } from '../core/audio.js';

const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
import { NORTH_BARKS } from './darkdata3.js';

// القنّاص يميل يمين/يسار حول عمود السقيفة: نجرّب ثلاث نقاط للعين
const losAny = (W, e, T) => { const dx = T[0] - e[0], dz = T[2] - e[2], l = Math.hypot(dx, dz) || 1, sx = -dz / l * 0.5, sz = dx / l * 0.5; for (const k of [0, 1, -1]) if (W.los(e[0] + sx * k, e[1], e[2] + sz * k, T[0], T[1], T[2])) return true; return false; };

export function installDarkN(D) {
  const P = D.prototype;
  // صاحب مهمّة تحتاجه خطوة (مثل العقيد حازم بمهمّة الطيار) يظهر حتى لو ما عنده مهمّة متاحة بعد
  const RESIDENTS = new Set(['elder', 'pilot', 'woodman', 'doctorN', 'fuelguy', 'driverN', 'ummali', 'ummsami', 'ummfarah', 'soldierN', 'medic']); // أهل الشمال: موجودون دائماً
  const want0 = P.wanted; P.wanted = function (id) { if (RESIDENTS.has(id)) return true; const m = this.act && this.act.m; if (m && m.wantAlso && m.wantAlso.includes(id)) return true; return want0.call(this, id); };
  const host0 = P.hostile; P.hostile = function (C) { if (C.sniper) return; return host0.call(this, C); };

  P.enterN = function (st) {
    const g = this.g, A = this.act, NO = g.north;
    if (st.guards) A.guards = st.guards.map(G => this.addCrow(G.x, G.z, { route: G.route, yaw: G.yaw, mission: true, who: G.who || 'inv', guard: !G.route })).filter(Boolean);
    if (st.officerCar) { const c = st.officerCar; g.vehicles.removeTemp('dprop'); const V = g.vehicles.spawnTemp(c.type || 'suv', c.x, c.z, c.yaw || 0, 'dprop', { color: 0x111214 }); V.keep = true; V.locked = true; A.ocar = V; }
    if (st.convoy && NO) { A.cv = NO.startConvoy(st.convoy); A.cvSeen = false; g.ui.toast('🚚 القافلة تقترب على ' + (st.convoy.road || 'طريق الإمداد') + '...'); }
    if (st.drone && NO) { A.dr = { left: st.drone.tries || 3 }; A.cv = NO.startConvoy(st.drone.convoy); A.drHit = false; g.ui.toast('🚚 قافلة مدرّعات في الطريق إلى الجسر!'); }
    if (st.sniper) { const [x, z] = st.sniper.at, C = this.addCrow(x, z, { who: 'sniper', hp: st.sniper.hp || 60, mission: true, yaw: 0 }); if (C) { C.sniper = true; C.w.stop(); C.gun = C.w.c.arm(true); C.ammo = 7; C.fT = 1; C.burst = 0; C.pistol = true; C.see = false; A.sn = C; A.snT = 3.5; A.snPh = 'wait'; } }
    if (st.fires) for (const [x, z, r] of st.fires) this.burn(x, z, r || 2.4, 220);
    if (st.detonate) A.det = false;
    if (st.drop) for (const id of st.drop) this.dropActor(id);
    if (st.roadblock && NO) NO.mkRoadblock(st.roadblock[0], st.roadblock[1]);
    if (st.clear) { A.cl = st.clear.foes.map(f => this.addCrow(f.x, f.z, { route: f.route, yaw: f.yaw, sleep: f.sleep, sit: f.sit, mission: true, who: f.who || 'inv', guard: !f.route })).filter(Boolean); }
    if (st.hold) { A.hold = { t: 0, foes: [], spT: 2.5, out: 0, k: 0 }; }
    // القسم 14 (أ)
    if (st.drones && NO) { NO.dropDrones(); A.drn = NO.spawnDrones(st.drones.n, st.drones.c, st.drones.rad || 60); g.ui.toast('🛸 درونات تجسّس فوق المدينة — أسقِطها!'); }
    if (st.mines && NO) { A.mn = NO.mkMines(st.mines.list); A.beepT = 0; }
    if (st.airdrop) A.drop = {};
    if (st.escortV) { const E = st.escortV, V = g.vehicles.spawnTemp(E.type || 'truck', E.at[0], E.at[1], E.at[2], 'dchase', { color: 0x4d5436 }); V.keep = true; V.npc = true; V.locked = true; V.friendly = true; A.ev = V; A.ci = 0; A.stuckT = 0; A.amb = 0; A.evFoes = []; }
    if (st.persuade) { A.pr = 0; A.prBusy = false; }
    if (st.escort && st.escort.whos) { A.esc = st.escort.whos.map(id => this.actors[id]).filter(Boolean); for (const id of st.escort.whos) A.own[id] = 1; }
    if (st.fly) A.flyMsg = 0;
    // القسم 14 (ب)
    if (st.beam) A.beamT = 0;
    if (st.fortFlag && NO) { NO.S.fort = 'ours'; NO.save(); NO.setFlag(true); }
  };
  // يرجع true إذا الخطوة من خطوات الشمال (وتكفّل بيها)
  P.tickN = function (st, dt, me) {
    const g = this.g, A = this.act, W = g.wps, set = (x, z, l) => W.setQuest(x, z, l || st.label);
    if (st.beam) this.tickBeam(dt, me);
    if (st.fly) {
      const V = g.drive, here = inNorth(me.pos[0], me.pos[2]);
      if (!here) { if (V && V.type === 'plane') set(200, -320, V.air ? 'طِر شمالاً — اخرج من حدود بغداد بالجوّ' : 'أقلِع: البنزين، ثمّ ارفع النظر للأعلى'); else { const p = SOUTH_AIR.park; set(p[0], p[1], 'اركب الطائرة في المطار الصغير'); } return true; }
      if (V && V.type === 'plane') { set(N.airport.kiosk[0], N.airport.kiosk[1], 'وصلت! أوقِف الطائرة وانزل منها'); return true; }
      W.clearQuest(); this.runStep(); return true;
    }
    if (st.convoy) {
      const C = A.cv; if (!C) return true; const lead = C.list.find(v => v.alive) || C.list[0];
      set(st.convoy.mine ? st.convoy.mine[0] : lead.x, st.convoy.mine ? st.convoy.mine[1] : lead.z, st.label);
      if (C.state === 'drive' && !A.cvSeen) for (const v of C.list) if (v.alive && v.m.visible && Math.hypot(v.x - me.pos[0], v.z - me.pos[2]) < 15) { A.cvSeen = true; C.state = 'boom'; C.boomAt = [v.x, v.z]; A.clean = false; g.ui.toast('⚠️ رصدتكَ القافلة! نزلوا يقاتلون'); break; }
      if (C.state === 'halt') { A.chasePos = C.boomAt; this.sub('ضابط أجنبي', NORTH_BARKS.ambush[0]); return this.stepDone(), true; }
      if (C.state === 'boom') { A.chasePos = C.boomAt; const lines = NORTH_BARKS.ambush; this.sub('جندي أجنبي', lines[0]); return this.stepDone(), true; }
      if (C.state === 'gone') return this.fail('عبرت القافلة سالمة'), true;
      return true;
    }
    if (st.sniper) { this.tickSniper(st, dt, me); return true; }
    if (st.clear) {
      const L = (A.cl || []).filter(C => !C.w.dead && C.w.c.alive); if (!L.length) { W.clearQuest(); this.runStep(); return true; }
      if (st.clear.silent && this.hot()) return this.fail('انكشفت الغارة... دقّ الإنذار في المخفر'), true;
      let b = L[0], bd = 1e9; for (const C of L) { const d = Math.hypot(C.w.n.x - me.pos[0], C.w.n.z - me.pos[2]); if (d < bd) { bd = d; b = C; } } set(b.w.n.x, b.w.n.z, st.label + ` (${L.length})`); return true;
    }
    if (st.hold) return this.tickHold(st, dt, me), true;
    if (st.heliTo) { const V = g.drive, [x, z] = st.heliTo.to, r = st.heliTo.r || 14; if (!V || V.type !== 'heli') { const p = N.heliPad; set(p[0], p[1], 'اركب الهليكوبتر من المهبط'); return true; } set(x, z, st.label); if (!V.air && Math.hypot(V.x - x, V.z - z) < r) { W.clearQuest(); this.runStep(); } return true; }
    if (st.drones) { const L = (A.drn || []).filter(D => !D.dead); if (!L.length) { W.clearQuest(); this.runStep(); return true; } let b = L[0], bd = 1e9; for (const D of L) { const d = Math.hypot(D.x - me.pos[0], D.z - me.pos[2]); if (d < bd) { bd = d; b = D; } } set(b.x, b.z, st.label + ` (${L.length})`); return true; }
    if (st.mines) return this.tickMines(st, dt, me), true;
    if (st.airdrop) { const V = g.drive, Z = st.airdrop.zones, left = Z.filter((z, i) => !A.drop[i]); if (!left.length) { W.clearQuest(); this.runStep(); return true; }
      if (!V || V.type !== 'plane') { const p = N.airport.park; set(p[0], p[1], 'اركب الطائرة في مطار الشمال'); return true; }
      const k = Z.findIndex((z, i) => !A.drop[i]); set(Z[k][0], Z[k][1], `حلّق فوق ${Z[k][2]} لإسقاط الصندوق (${left.length})`);
      if (V.air) Z.forEach((z, i) => { if (A.drop[i]) return; const d = Math.hypot(V.x - z[0], V.z - z[1]); if (d < (st.airdrop.r || 30) && V.y < 160) { A.drop[i] = 1; if (g.north) g.north.dropCrate(V.x, V.y - 2, V.z); g.ui.toast(`📦 سقط الصندوق فوق ${z[2]}!`); } });
      return true; }
    if (st.escortV) return this.tickEscortV(st, dt, me), true;
    if (st.persuade) { const P = st.persuade, a = this.actors[P.who]; if (a) set(a.n.x, a.n.z, st.label); else { const s0 = P.at; if (s0) set(s0[0], s0[1], st.label); } return true; }
    if (st.drone) { this.tickDrone(st, dt, me); return true; }
    if (st.detonate) { const [x, z] = st.detonate.at, d = Math.hypot(x - me.pos[0], z - me.pos[2]); if (d < st.detonate.minD) set(x, z, `ابتعد عن السيّارة (${Math.round(d)}/${st.detonate.minD} م)`); else { W.clearQuest(); if (!A.detMsg) { A.detMsg = 1; g.ui.toast('📡 أنت بعيد بما يكفي — اضغط «فجِّر»'); } } return true; }
    return false;
  };
  P.interactN = function (st, me) {
    const g = this.g, A = this.act;
    if (st.mines && A.mn) { const M = A.mn.find(M => !M.done && Math.hypot(M.x - me.pos[0], M.z - me.pos[2]) < 1.7); if (M) return { label: '🧰 فكّ اللغم (بهدوء)', fn: () => this.defuse(M) }; }
    if (st.persuade && !A.prBusy) { const a = this.actors[st.persuade.who]; if (a && Math.hypot(a.n.x - me.pos[0], a.n.z - me.pos[2]) < 2.8) return { label: '🗣️ تحدّث مع الأسير', fn: () => this.persuadeRound(st) }; }
    if (st.detonate) { const [x, z] = st.detonate.at, d = Math.hypot(x - me.pos[0], z - me.pos[2]); if (d < st.detonate.minD) return { label: `📡 ابتعد أكثر قبل التفجير (${Math.round(d)} م)`, fn: () => g.ui.toast('قريبٌ جدّاً — ستُصاب بالانفجار') }; return { label: '💥 فجِّر العبوة عن بُعد', fn: () => this.detonateN(st) }; }
    if (st.drone && !g.drone.on && !A.drHit) {
      const [rx, rz] = st.drone.at; if (Math.hypot(rx - me.pos[0], rz - me.pos[2]) > 14) return null; const C = A.cv, ready = C && (C.stopped || C.list.some(v => v.alive && v.z > -1570 && Math.abs(v.x - N.bridge.x) < 6));
      if (!ready) return { label: '🛩 انتظر... القافلة لم تصل إلى الجسر', fn: () => g.ui.toast('انتظر حتى تدخلَ القافلة الجسر') };
      return { label: `🛩 أطلِق الدرون الانتحاري (${A.dr.left})`, fn: () => this.launchKami(st) };
    }
    return null;
  };
  P.detonateN = function (st) {
    const g = this.g, A = this.act, [x, z] = st.detonate.at, V = A.ocar; Audio.play('pin');
    setTimeout(() => {
      if (st.detonate.prop === 'radar' && g.north) g.north.blowRadar(); else if (st.detonate.prop && g.north) g.north.blowProp(st.detonate.prop); else if (V && !V.dead) g.vehicles.explode(V); else if (g.fx) g.fx.explosion([x, 1, z], 'frag'); Audio.play('boom', [x, 1, z]); this.burn(x, z, 2.8, 160);
      for (const C of this.crows) { const w = C.w; if (w.dead || !w.c.alive) continue; const d = Math.hypot(w.n.x - x, w.n.z - z); if (d < 9 && g.combat) g.combat.hurtVillain({ w, n: w.n }, 140 - d * 10, [w.n.x, 1.2, w.n.z], [(w.n.x - x) / (d || 1), 0.4, (w.n.z - z) / (d || 1)], 'chest'); }
      this.alarm(x, z, 70); if (this.act === A) this.stepDone();
    }, 450);
  };
  // ============ القنّاص: يلمع منظاره ثانية وربع قبل الطلقة، والطلقة قويّة. قريب منه: يقاتل بالمسدّس ============
  P.tickSniper = function (st, dt, me) {
    const g = this.g, A = this.act, C = A.sn, NO = g.north;
    if (!C || C.w.dead || !C.w.c.alive) { if (NO) NO.glint(null); g.wps.clearQuest(); return this.runStep(); }
    const w = C.w, eye = [w.n.x, 1.5, w.n.z], T = [me.pos[0], me.pos[1] + 1.3, me.pos[2]], d = Math.hypot(T[0] - eye[0], T[2] - eye[2]);
    g.wps.setQuest(w.n.x, w.n.z, st.label);
    w.n.yaw += angTo(w.n.yaw, Math.atan2(-(T[0] - eye[0]), -(T[2] - eye[2]))) * Math.min(1, dt * 3); w.c.root.rotation.y = w.n.yaw; w.c.aim = true;
    if (!me.alive) { if (NO) NO.glint(null); return; }
    if (d < 11) { if (NO) NO.glint(null); this.shoot(C, dt, T, d, me); return; } // قريب: مسدّس
    if ((A.losT = (A.losT || 0) - dt) <= 0) { A.losT = 0.25; A.snSee = d < 175 && losAny(g.world, eye, T); }
    if (A.snPh === 'wait') { if (A.snSee) { if ((A.snT -= dt) <= 0) { A.snPh = 'aim'; A.snT = 1.25; if (NO) NO.glint([eye[0], eye[1] + 0.05, eye[2]]); Audio.play('glint'); if (!A.snCall) { A.snCall = 1; this.bark(C.w, C.per, NORTH_BARKS.call[0]); } } } else A.snT = Math.max(A.snT, 1.0); return; }
    if ((A.snT -= dt) > 0) return;
    if (NO) NO.glint(null); A.snPh = 'wait'; A.snT = 2.4 + Math.random() * 1.6;
    const moving = Math.hypot(me.vel[0], me.vel[2]) > 2.5, crouch = (me.crouch || 0) > 0.5, see = losAny(g.world, eye, T);
    const p = see ? Math.max(0.15, 0.82 - (moving ? 0.32 : 0) - (crouch ? 0.18 : 0) - d / 700) : 0, hit = Math.random() < p;
    const to = hit ? T : [T[0] + (Math.random() - 0.5) * 3, T[1] + (Math.random() - 0.3) * 1.6, T[2] + (Math.random() - 0.5) * 3];
    Audio.play('snipeFar', eye); if (g.fx) { g.fx.tracer(eye, to, 1100); g.fx.muzzle(eye, [-Math.sin(w.n.yaw), 0, -Math.cos(w.n.yaw)], 1); }
    if (hit) { if (g.drive) g.drive.hp -= 12; else g.sim.damage(me, null, 32 + Math.random() * 10, 'rafid', false, false, false, 0.5, 'chest', [(T[0] - eye[0]) / (d || 1), 0, (T[2] - eye[2]) / (d || 1)]); }
    if (Math.random() < 0.3) { const L = NORTH_BARKS.snipe; this.bark(C.w, C.per, L[Math.floor(Math.random() * L.length)]); }
  };
  // ============ الدرون الانتحاري على «جسر الصمود» ============
  P.launchKami = function (st) {
    const g = this.g, A = this.act, me = g.mp, [m0, m1] = N.bridge.mid, tz = (m0 + m1) / 2, yaw = Math.atan2(-(N.bridge.x - me.pos[0]), -(tz - me.pos[2]));
    const ok = g.drone.startKami({ from: [me.pos[0], me.pos[1] + 6, me.pos[2]], yaw, time: st.drone.time || 40,
      onImpact: p => this.kamiHit(st, p), onEnd: r => this.kamiMiss(st, r === 'abort' ? 'أعدتَ الدرون' : 'نفدت بطّارية الدرون') });
    if (ok) { Audio.play('pin'); g.ui.toast('🛩 الدرون في الجوّ — وجِّهه إلى منتصف الجسر!'); }
  };
  P.kamiHit = function (st, p) {
    const g = this.g, A = this.act; if (!A || A.steps[A.i] !== st) return; const [m0, m1] = N.bridge.mid;
    if (g.fx) g.fx.explosion(p, 'frag'); Audio.play('boom', p);
    const onMid = Math.abs(p[0] - N.bridge.x) < 9 && p[2] > m0 - 3 && p[2] < m1 + 3 && p[1] > -16 && p[1] < 5;
    if (onMid && g.north) { A.drHit = true; g.north.collapse(A.cv, p); return; }
    this.kamiMiss(st, 'أخطأ الدرون منتصفَ الجسر');
  };
  P.kamiMiss = function (st, why) {
    const g = this.g, A = this.act; if (!A || A.steps[A.i] !== st || A.drHit) return; A.dr.left--;
    if (A.dr.left <= 0) return this.fail(why + ' — ولم يبقَ درون.');
    g.ui.toast(`✖ ${why} — بقي ${A.dr.left} ${A.dr.left === 1 ? 'درون' : 'درونات'}`);
  };
  P.tickDrone = function (st, dt, me) {
    const g = this.g, A = this.act, NO = g.north, C = A.cv;
    if (A.drHit) { if (NO && !NO.cam && !NO.fall) { g.wps.clearQuest(); this.runStep(); } return; }
    if (!C || C.state === 'gone') return this.fail('عبرت القافلة الجسر... فات الأوان');
    const [rx, rz] = st.drone.at, far = Math.hypot(rx - me.pos[0], rz - me.pos[2]) > 14;
    g.wps.setQuest(far ? rx : N.bridge.x, far ? rz : -1530, far ? 'ارجع إلى التلّة' : g.drone.on ? 'اضرب منتصف الجسر!' : C.stopped ? 'القافلة على الجسر — أطلِق الدرون!' : 'القافلة قادمة... انتظر على التلّة');
    if (C.stopped && !A.haltMsg) { A.haltMsg = 1; this.sub('ضابط أجنبي', NORTH_BARKS.halt[0]); }
  };
  // ============ الصمود: ابقَ بالموقع حتى ينتهي الوقت، والغزاة يتقدّمون موجةً بعد موجة ============
  P.tickHold = function (st, dt, me) {
    const g = this.g, A = this.act, H = st.hold, S = A.hold, [x, z] = H.at, d = Math.hypot(x - me.pos[0], z - me.pos[2]);
    S.t += dt; const left = Math.max(0, Math.ceil(H.time - S.t)); g.wps.setQuest(x, z, `${st.label} — ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
    if (d > H.r) { S.out += dt; if (S.out > 3 && !S.outMsg) { S.outMsg = 1; g.ui.toast('⚠ ارجع إلى الموقع! إن تركتَه سقط'); } if (S.out > 14) return this.fail('تركتَ الموقع فسقط'); } else { S.out = 0; S.outMsg = 0; }
    S.foes = S.foes.filter(C => !C.w.dead && C.w.c.alive || (A.foesDone = (A.foesDone || []).concat([C]), false));
    if (S.t < H.time && (S.spT -= dt) <= 0 && S.foes.length < (H.max || 5)) { S.spT = H.every || 6; const p = H.spawn[S.k++ % H.spawn.length], who = (H.who || ['inv'])[S.k % (H.who || ['inv']).length], C = this.addCrow(p[0] + (Math.random() - 0.5) * 4, p[1] + (Math.random() - 0.5) * 4, { who, mission: true });
      if (C) { this.hostile(C); C.lastSeen = [x, z]; C.w.goTo(x + (Math.random() - 0.5) * 8, z + (Math.random() - 0.5) * 8); S.foes.push(C); if (S.k === 1) { C.lineT = 0; this.say(C, 'alert', 3); } } }
    if (S.t >= H.time) { for (const C of S.foes) if (!C.w.killed) { C.w.remove(); } this.crows = this.crows.filter(C => !S.foes.includes(C) || C.w.killed); S.foes = []; g.ui.toast('🏳 انسحب الغزاة! صمدتَ'); g.wps.clearQuest(); this.runStep(); }
  };
  // ============ حقل الألغام: كاشف يصفّر أسرع كلّما اقتربت، اللغم يبان من 4م، والدوس عليه انفجار ============
  P.tickMines = function (st, dt, me) {
    const g = this.g, A = this.act, L = (A.mn || []).filter(M => !M.done); if (!L.length) { g.wps.clearQuest(); return this.runStep(); }
    let b = L[0], bd = 1e9; for (const M of L) { const d = Math.hypot(M.x - me.pos[0], M.z - me.pos[2]); if (d < bd) { bd = d; b = M; } M.M.visible = d < 4.5; }
    const [x0, z0] = st.mines.area; g.wps.setQuest(x0, z0, st.label + ` (${L.length}) — الكاشف: ${bd < 3 ? '🔴' : bd < 8 ? '🟠' : bd < 16 ? '🟡' : '🟢'}`);
    if (bd < 20 && (A.beepT -= dt) <= 0) { A.beepT = Math.max(0.12, bd / 14); Audio.play('beep'); }
    if (bd < 0.55 && !g.drive) { b.done = true; g.scene.remove(b.M); if (g.fx) g.fx.explosion([b.x, 0.3, b.z], 'frag'); Audio.play('boom', [b.x, 0.3, b.z]); g.sim.damage(me, null, 60, 'qadhif', false); g.ui.toast('💥 دستَ على لغم! تحرّك ببطء واستمع للكاشف'); }
  };
  P.defuse = function (M) { const g = this.g; g.ui.toast('🧰 تفكّ اللغم... لا تتحرّك'); setTimeout(() => { if (M.done) return; M.done = true; this.g.scene.remove(M.M); Audio.play('pin'); g.ui.toast('✅ فُكَّ اللغم'); }, 2200); };
  // ============ الإقناع (بدون تعذيب): كل جولة سؤال بخيارات — الاحترام والمنطق يفتحان الكلام، والتهديد يغلقه ============
  P.persuadeRound = function (st) {
    const A = this.act, P = st.persuade, R0 = P.rounds[A.pr]; if (!R0) return; A.prBusy = true;
    this.playLines(R0.lines, { prompt: R0.prompt, choices: R0.opts.map(o => ({ label: o.label, fn: () => { this.g.quests.endCine(); A.prBusy = false;
      if (o.ok) { A.pr++; setTimeout(() => this.playLines(o.reply, { done: () => { if (A.pr >= P.rounds.length && this.act === A) this.runStep(); } }), 200); }
      else setTimeout(() => this.playLines(o.reply, { done: () => this.g.ui.toast('😶 سكت الأسير — جرّب طريقة أخرى') }), 200); } })) });
  };
  // ============ مرافقة شاحنة الإمداد: تمشي على مسار، وكمائن عند نقاط محدّدة، ولازم توصل سالمة ============
  P.tickEscortV = function (st, dt, me) {
    const g = this.g, A = this.act, V = A.ev, VH = g.vehicles, E = st.escortV; if (!V || V.removed || V.dead) return this.fail('دُمِّرت شاحنة الإمداد');
    const P = E.path; if (A.ci >= P.length) { V.npc = false; g.wps.clearQuest(); return this.runStep(); }
    g.wps.setQuest(V.x, V.z, st.label + ` — صحة الشاحنة ${Math.max(0, Math.round(V.hp / V.maxHp * 100))}%`);
    const live = A.evFoes.filter(C => !C.w.dead && C.w.c.alive), amb = (E.ambush || []).find(a => a.at === A.ci && !a.done);
    if (amb && Math.hypot(P[A.ci][0] - V.x, P[A.ci][1] - V.z) < 30) { amb.done = true; A.evFoes = A.evFoes.concat(amb.foes.map(f => this.addCrow(P[A.ci][0] + f.off[0], P[A.ci][1] + f.off[1], { who: f.who || 'inv', mission: true })).filter(Boolean)); for (const C of A.evFoes) this.hostile(C); g.ui.toast('⚠️ كمين! ' + (amb.msg || 'احمِ الشاحنة')); A.ambT = 0; }
    const stop = live.length > 0 || Math.hypot(me.pos[0] - V.x, me.pos[2] - V.z) > 60;
    if (live.length) { A.ambT = (A.ambT || 0) + dt; if ((A.hitT = (A.hitT || 0) - dt) <= 0) { A.hitT = 1.5; V.hp -= 3 * Math.min(4, live.length); } }
    if (stop) { VH.physics(V, dt, { thr: 0, steer: 0, brake: true }); return; }
    const tgt = P[A.ci], dx = tgt[0] - V.x, dz = tgt[1] - V.z, d = Math.hypot(dx, dz); if (d < 8) A.ci++;
    const want = Math.atan2(-dx, -dz), err = angTo(V.yaw, want), thr = Math.abs(err) > 1 ? 0.35 : 0.55;
    if (A.rev > 0) { A.rev -= dt; VH.physics(V, dt, { thr: -0.7, steer: -Math.sign(err) || 1 }); } else { if (Math.abs(V.speed) < 0.5) A.stuckT += dt; else A.stuckT = 0; if (A.stuckT > 2) { A.stuckT = 0; A.rev = 1.2; } VH.physics(V, dt, { thr, steer: Math.max(-1, Math.min(1, -err * 2.2)) }); }
  };
  P.cleanN = function (A) {
    if (this.g.north) { this.g.north.dropDrones(); this.g.north.dropMines(); }
    if (A && A.evFoes) { for (const C of A.evFoes) if (!C.w.killed) C.w.remove(); this.crows = this.crows.filter(C => !A.evFoes.includes(C) || C.w.killed); }
    if (A && A.hold) { for (const C of A.hold.foes) if (!C.w.killed) C.w.remove(); this.crows = this.crows.filter(C => !A.hold.foes.includes(C) || C.w.killed); }
    if (A && A.cl) { for (const C of A.cl) if (C && !C.w.killed) C.w.remove(); this.crows = this.crows.filter(C => !A.cl.includes(C) || C.w.killed); }
    if (this.g.north) this.g.north.dropRoadblock();
    const g = this.g; g.vehicles.removeTemp('dprop');
    if (A && A.guards) { for (const C of A.guards) if (C && !C.w.killed) C.w.remove(); this.crows = this.crows.filter(C => !A.guards.includes(C) || C.w.killed); }
    if (A && A.sn) { if (!A.sn.w.killed) A.sn.w.remove(); this.crows = this.crows.filter(C => C !== A.sn); }
    if (A && A.cv && g.north) { const C = A.cv; setTimeout(() => g.north && g.north.dropConvoy(C), A.drHit || C.state === 'boom' ? 120000 : 0); }
    if (g.north) g.north.glint(null); if (g.drone && g.drone.kami) { g.drone.kami.onEnd = null; g.drone.endKami('abort'); }
  };
  // كشّاف البرج: إذا لمسك ضوؤه وأنت واقف ومكشوف (ليلاً) يُنذِر الحرّاس
  P.tickBeam = function (dt, me) {
    const g = this.g, A = this.act, NO = g.north, Z = NO && NO.zc; if (!Z || !Z.tower || NO.S.tower === 'down' || A.beamHit) return;
    const [tx, tz] = N.C.tower, dx = me.pos[0] - tx, dz = me.pos[2] - tz, d = Math.hypot(dx, dz); if (d < 6 || d > 40) return;
    const yaw = Z.tower.L.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw), cosA = (dx * fx + dz * fz) / d; if (cosA < 0.965) { A.beamT = Math.max(0, (A.beamT || 0) - dt); return; }
    if ((me.crouch || 0) > 0.5 && d > 14) return; if (!g.world.los(tx, 17, tz, me.pos[0], 1.2, me.pos[2])) return;
    A.beamT = (A.beamT || 0) + dt; if (A.beamT > 0.45) { A.beamHit = true; g.ui.toast('🔦 ضوء الكشّاف كشفك! الحرّاس ينتبهون'); Audio.play('ui'); this.alarm(me.pos[0], me.pos[2], 40); }
  };
}
