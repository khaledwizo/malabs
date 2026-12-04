// القسم 13 (أ): خطوات مهامّ «جبهة الشمال» لمحرّك المهامّ (dark.js):
// fly (طيران للشمال) · guards (حرّاس ودوريّات للتسلّل) · officerCar (سيّارة الضابط) · detonate (تفجير عن بُعد)
// convoy (قافلة مدرّعات تمرّ على لغم) · sniper (قنّاص بعيد بلمعة منظار قبل الطلقة) · drone (درون انتحاري على الجسر) · fires (حرائق)
// وصورة من بعيد: photo بنقطة وقوف «at» (التصوير بالمنظار من التلّة)
import { N, SOUTH_AIR, inNorth } from '../world/maps/northdata.js';
import { Audio } from '../core/audio.js';

const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
import { NORTH_BARKS } from './darkdata3.js';

export function installDarkN(D) {
  const P = D.prototype;
  // صاحب مهمّة تحتاجه خطوة (مثل العقيد حازم بمهمّة الطيار) يظهر حتى لو ما عنده مهمّة متاحة بعد
  const want0 = P.wanted; P.wanted = function (id) { const m = this.act && this.act.m; if (m && m.wantAlso && m.wantAlso.includes(id)) return true; return want0.call(this, id); };
  const host0 = P.hostile; P.hostile = function (C) { if (C.sniper) return; return host0.call(this, C); };

  P.enterN = function (st) {
    const g = this.g, A = this.act, NO = g.north;
    if (st.guards) A.guards = st.guards.map(G => this.addCrow(G.x, G.z, { route: G.route, yaw: G.yaw, mission: true, who: G.who || 'inv', guard: !G.route })).filter(Boolean);
    if (st.officerCar) { const c = st.officerCar; g.vehicles.removeTemp('dprop'); const V = g.vehicles.spawnTemp(c.type || 'suv', c.x, c.z, c.yaw || 0, 'dprop', { color: 0x111214 }); V.keep = true; V.locked = true; A.ocar = V; }
    if (st.convoy && NO) { A.cv = NO.startConvoy(st.convoy); A.cvSeen = false; g.ui.toast('🚚 القافلة تقترب على طريق الإمداد...'); }
    if (st.drone && NO) { A.dr = { left: st.drone.tries || 3 }; A.cv = NO.startConvoy(st.drone.convoy); A.drHit = false; g.ui.toast('🚚 قافلة مدرّعات في الطريق إلى الجسر!'); }
    if (st.sniper) { const [x, z] = st.sniper.at, C = this.addCrow(x, z, { who: 'sniper', hp: st.sniper.hp || 60, mission: true, yaw: 0 }); if (C) { C.sniper = true; C.w.stop(); C.gun = C.w.c.arm(true); C.ammo = 7; C.fT = 1; C.burst = 0; C.pistol = true; C.see = false; A.sn = C; A.snT = 3.5; A.snPh = 'wait'; } }
    if (st.fires) for (const [x, z, r] of st.fires) this.burn(x, z, r || 2.4, 220);
    if (st.detonate) A.det = false;
    if (st.fly) A.flyMsg = 0;
  };
  // يرجع true إذا الخطوة من خطوات الشمال (وتكفّل بيها)
  P.tickN = function (st, dt, me) {
    const g = this.g, A = this.act, W = g.wps, set = (x, z, l) => W.setQuest(x, z, l || st.label);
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
      if (C.state === 'boom') { A.chasePos = C.boomAt; const lines = NORTH_BARKS.ambush; this.sub('جندي أجنبي', lines[0]); return this.stepDone(), true; }
      if (C.state === 'gone') return this.fail('عبرت القافلة سالمة'), true;
      return true;
    }
    if (st.sniper) { this.tickSniper(st, dt, me); return true; }
    if (st.drone) { this.tickDrone(st, dt, me); return true; }
    if (st.detonate) { const [x, z] = st.detonate.at, d = Math.hypot(x - me.pos[0], z - me.pos[2]); if (d < st.detonate.minD) set(x, z, `ابتعد عن السيّارة (${Math.round(d)}/${st.detonate.minD} م)`); else { W.clearQuest(); if (!A.detMsg) { A.detMsg = 1; g.ui.toast('📡 أنت بعيد بما يكفي — اضغط «فجِّر»'); } } return true; }
    return false;
  };
  P.interactN = function (st, me) {
    const g = this.g, A = this.act;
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
      if (V && !V.dead) g.vehicles.explode(V); else if (g.fx) g.fx.explosion([x, 1, z], 'frag'); Audio.play('boom', [x, 1, z]); this.burn(x, z, 2.8, 160);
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
    if ((A.losT = (A.losT || 0) - dt) <= 0) { A.losT = 0.25; A.snSee = d < 175 && g.world.los(eye[0], eye[1], eye[2], T[0], T[1], T[2]); }
    if (A.snPh === 'wait') { if (A.snSee) { if ((A.snT -= dt) <= 0) { A.snPh = 'aim'; A.snT = 1.25; if (NO) NO.glint([eye[0], eye[1] + 0.05, eye[2]]); Audio.play('glint'); if (!A.snCall) { A.snCall = 1; this.bark(C.w, C.per, NORTH_BARKS.call[0]); } } } else A.snT = Math.max(A.snT, 1.0); return; }
    if ((A.snT -= dt) > 0) return;
    if (NO) NO.glint(null); A.snPh = 'wait'; A.snT = 2.4 + Math.random() * 1.6;
    const moving = Math.hypot(me.vel[0], me.vel[2]) > 2.5, crouch = (me.crouch || 0) > 0.5, see = g.world.los(eye[0], eye[1], eye[2], T[0], T[1], T[2]);
    const p = see ? Math.max(0.15, 0.82 - (moving ? 0.32 : 0) - (crouch ? 0.18 : 0) - d / 700) : 0, hit = Math.random() < p;
    const to = hit ? T : [T[0] + (Math.random() - 0.5) * 3, T[1] + (Math.random() - 0.3) * 1.6, T[2] + (Math.random() - 0.5) * 3];
    Audio.play('sniper', eye); if (g.fx) { g.fx.tracer(eye, to, 1100); g.fx.muzzle(eye, [-Math.sin(w.n.yaw), 0, -Math.cos(w.n.yaw)], 1); }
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
  P.cleanN = function (A) {
    const g = this.g; g.vehicles.removeTemp('dprop');
    if (A && A.guards) { for (const C of A.guards) if (C && !C.w.killed) C.w.remove(); this.crows = this.crows.filter(C => !A.guards.includes(C) || C.w.killed); }
    if (A && A.sn) { if (!A.sn.w.killed) A.sn.w.remove(); this.crows = this.crows.filter(C => C !== A.sn); }
    if (A && A.cv && g.north) { const C = A.cv; setTimeout(() => g.north && g.north.dropConvoy(C), A.drHit || C.state === 'boom' ? 120000 : 0); }
    if (g.north) g.north.glint(null); if (g.drone && g.drone.kami) { g.drone.kami.onEnd = null; g.drone.endKami('abort'); }
  };
}
