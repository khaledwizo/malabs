// فيزياء حركة اللاعب (مشتركة بين السيرفر والتنبؤ عند العميل)
export const PH = {
  r: 0.33, hStand: 1.8, hCrouch: 1.28, eyeStand: 1.64, eyeCrouch: 1.16, step: 0.43,
  run: 5.6, walk: 2.7, crouch: 1.9, accel: 9, airAccel: 1.6, friction: 5.5, gravity: 16, jump: 5.7, stopSpeed: 1.6,
  // القسم 3: التسلّق والسباحة
  climbMin: 0.6, climbMax: 2.3, swim: 2.1, swimFast: 3.2, floatDepth: 1.42, dive: 1.6,
};
// سطح الماي تحت هذي النقطة (أو null)
export function waterAt(world, x, z) { const W = world.waters; if (!W) return null; for (const o of W) if (x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) return o.y; return null; }
// يدوّر على حافة قدّام اللاعب يگدر يتسلّقها: ترجع { top, x, z } أو null
function findLedge(p, world, fx, fz, fromY, maxUp) {
  const r = PH.r, y0 = p.pos[1];
  // لازم جدار قريب بمستوى الصدر
  const h = world.ray(p.pos[0], y0 + (p.swim ? 1.25 : 0.5), p.pos[2], fx, 0, fz, r + 0.55, 70); // 70 = 6 + المركبات (نتسلّق فوگ السيارة)
  if (!h) return null;
  const d = h.t + r + 0.12, tx = p.pos[0] + fx * d, tz = p.pos[2] + fz * d;
  const top0 = fromY + maxUp + 0.25, down = world.ray(tx, top0, tz, 0, -1, 0, maxUp + 0.6, 70);
  if (!down) return null;
  const top = top0 - down.t, dh = top - fromY;
  if (dh < PH.climbMin - 0.25 || dh > maxUp) return null;
  if (world.overlap(tx, top + 0.03, tz, r * 0.9, PH.hCrouch)) return null; // ما بيه مكان فوگ
  if (world.overlap(p.pos[0], top + 0.03, p.pos[2], r * 0.9, Math.max(0.3, PH.hCrouch - 0.3))) return null; // سقف فوگ راسي
  return { top, x: tx, z: tz };
}

// cmd: { mx, mz (-1..1), yaw, jump, crouch, walk }
export function stepMove(p, cmd, dt, world, speedMul = 1) {
  // ===== التسلّق: نطلع للحافة على مرحلتين (فوگ ثم قدّام) =====
  if (p.climb) {
    const C = p.climb; C.t += dt; const k = Math.min(1, C.t / C.dur), up = Math.min(1, k / 0.62), e = up * up * (3 - 2 * up), f = Math.max(0, (k - 0.5) / 0.5);
    p.pos[0] = C.a[0] + (C.b[0] - C.a[0]) * f; p.pos[2] = C.a[2] + (C.b[2] - C.a[2]) * f; p.pos[1] = C.a[1] + (C.b[1] - C.a[1]) * e;
    p.vel[0] = p.vel[1] = p.vel[2] = 0; p.onGround = false; p.swim = false; p.landed = 0; p.height = PH.hStand; p.crouch = Math.max(0, p.crouch - dt * 4);
    if (k >= 1) { p.climb = null; p.onGround = true; p.jumpReady = false; p.pos[1] = C.b[1]; }
    return { ground: p.onGround, stepped: 0 };
  }
  const sy0 = Math.sin(cmd.yaw), cy0 = Math.cos(cmd.yaw);
  const wy = waterAt(world, p.pos[0], p.pos[2]);
  // نبدي نسبح إذا الماي أعمق من صدرنا
  if (wy !== null && p.pos[1] < wy - 1.05) p.swim = true;
  else if (p.swim && (wy === null || p.pos[1] > wy - 0.9)) p.swim = false;
  // زر القفز قدّام حافة: تسلّق (من الأرض أو من الماي)
  // بالسباحة: إذا تدفع على حافة واطئة نص ثانية يطلع تلقائياً (مثل GTA)
  const autoOut = (p.swim || wy !== null) && cmd.mz > 0.5 && (p.edgeT || 0) > 0.45 && !p.under;
  if ((cmd.jump && p.jumpReady || autoOut) && (p.onGround || p.swim) && (cmd.mz > 0.3 || p.swim)) {
    p.edgeT = 0;
    const from = p.swim ? wy : p.pos[1], L = findLedge(p, world, -sy0, -cy0, from, p.swim ? 1.75 : PH.climbMax);
    if (L && (p.swim || L.top - p.pos[1] > 0.75)) {
      const dh = L.top - p.pos[1];
      p.climb = { t: 0, dur: 0.35 + Math.min(2.6, dh) * 0.26, a: p.pos.slice(), b: [L.x, L.top + 0.02, L.z], dh };
      p.jumpReady = false; p.swim = false; p.vel[0] = p.vel[1] = p.vel[2] = 0; p.justClimbed = dh;
      return { ground: false, stepped: 0 };
    }
  }
  if (!cmd.jump) p.jumpReady = true;
  // ===== السباحة: نطفو قرب السطح، والانحناء يغطس =====
  if (p.swim) {
    let wx = -sy0 * cmd.mz + cy0 * cmd.mx, wz = -cy0 * cmd.mz - sy0 * cmd.mx; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
    const sp = (cmd.walk ? PH.swim * 0.6 : PH.swim) * (p.swimMul || 1) * Math.min(1, speedMul + 0.3), v = p.vel, a = Math.min(1, dt * 3);
    v[0] += (wx * sp - v[0]) * a; v[2] += (wz * sp - v[2]) * a;
    // القفز يصعد والانحناء ينزل؛ تحت الماي تسبح باتجاه نظرك (مثل GTA)، وإذا تركت كل شي تطفو ببطء للسطح
    const floatY = wy - PH.floatDepth, deep = p.pos[1] < floatY - 0.4;
    let wantY = cmd.jump ? 1.5 : cmd.crouch ? -PH.dive : deep ? 0.3 : (floatY - p.pos[1]) * 3;
    if (deep && cmd.mz > 0.2 && !cmd.jump && !cmd.crouch) wantY += Math.sin(cmd.pitch || 0) * sp * cmd.mz;
    if (p.pos[1] > floatY - 0.05 && wantY > 0) wantY = Math.min(wantY, (floatY - p.pos[1]) * 3);
    v[1] += (Math.max(-PH.dive * 1.3, Math.min(1.6, wantY)) - v[1]) * Math.min(1, dt * 4);
    p.crouch = Math.max(0, p.crouch - dt * 6);
    const res = world.move(p.pos, v, dt, PH.r, PH.hStand, 1.2, true);
    p.edgeT = cmd.mz > 0.5 ? Math.max(0, (p.edgeT || 0) + ((res.hitX || res.hitZ) ? dt : -dt * 0.5)) : 0; // خطوة أعلى بالسباحة حتى يطلع من الشاطئ المنحدر
    p.onGround = false; p.landed = 0; p.height = PH.hStand; p.airDucked = false; p.fallTop = p.pos[1];
    p.under = p.pos[1] + 1.64 < wy; // الراس تحت الماي
    return res;
  }
  p.under = false;
  const wantCrouch = !!cmd.crouch;
  // الانحناء التدريجي (مع منع الوقوف تحت سقف منخفض)
  if (wantCrouch) p.crouch = Math.min(1, p.crouch + dt * 8);
  else if (p.crouch > 0) {
    const h = PH.hStand;
    if (!world.overlap(p.pos[0], p.pos[1], p.pos[2], PH.r, h)) p.crouch = Math.max(0, p.crouch - dt * 7);
  }
  const height = PH.hStand + (PH.hCrouch - PH.hStand) * p.crouch;
  // رفع القدمين عند الانحناء في الهواء (قفزة منحنية)
  if (!p.onGround && wantCrouch && !p.airDucked) { if (!world.overlap(p.pos[0], p.pos[1] + 0.45, p.pos[2], PH.r, height)) p.pos[1] += 0.45; p.airDucked = true; }
  if (p.onGround) p.airDucked = false;

  const sy = Math.sin(cmd.yaw), cy = Math.cos(cmd.yaw);
  // الأمام = (-sin, -cos) · اليمين = (cos, -sin)
  let wx = -sy * cmd.mz + cy * cmd.mx, wz = -cy * cmd.mz - sy * cmd.mx;
  const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
  const amt = Math.min(1, Math.hypot(cmd.mx, cmd.mz));
  let maxS = (p.crouch > 0.5 ? PH.crouch : cmd.walk ? PH.walk : PH.run) * speedMul;
  const v = p.vel;
  if (p.onGround) {
    // احتكاك
    const sp = Math.hypot(v[0], v[2]);
    if (sp > 0.001) { const drop = Math.max(sp, PH.stopSpeed) * PH.friction * dt; const ns = Math.max(0, sp - drop) / sp; v[0] *= ns; v[2] *= ns; }
    // تسارع نحو السرعة المطلوبة
    const wish = maxS * amt;
    if (wish > 0) { const cur = v[0] * wx / (wl || 1) + v[2] * wz / (wl || 1); const add = Math.min(Math.max(0, wish - cur), PH.accel * wish * dt); v[0] += add * wx / (wl || 1); v[2] += add * wz / (wl || 1); }
    if (cmd.jump && p.jumpReady) { v[1] = PH.jump; p.onGround = false; p.jumpReady = false; p.justJumped = true; }
  } else {
    const wish = Math.min(maxS * amt, 0.9);
    if (wish > 0 && wl > 0) { const dx = wx / wl, dz = wz / wl, cur = v[0] * dx + v[2] * dz, add = Math.min(Math.max(0, wish - cur), PH.airAccel * maxS * dt * 4); v[0] += add * dx; v[2] += add * dz; }
    v[1] -= PH.gravity * dt;
  }
  const fallV = v[1];
  const res = world.move(p.pos, v, dt, PH.r, height, wy !== null ? 0.65 : PH.step, p.onGround);
  p.edgeT = wy !== null && cmd.mz > 0.5 ? Math.max(0, (p.edgeT || 0) + ((res.hitX || res.hitZ) ? dt : -dt * 0.5)) : 0; // بالماي الضحل: يطلع تلقائياً على الحافة
  const wasAir = !p.onGround;
  p.onGround = res.ground; p.standOn = res.ground ? res.dyn || null : null;
  p.landed = wasAir && res.ground ? -fallV : 0;
  // أعلى نقطة بالسقوط (للحركة والضرر)
  if (res.ground) p.fallTop = p.pos[1]; else p.fallTop = Math.max(p.fallTop ?? p.pos[1], p.pos[1]);
  // الوقوع بالماي ما يضر
  if (p.landed && waterAt(world, p.pos[0], p.pos[2]) !== null) p.landed = 0;
  if (res.ground && v[1] < 0) v[1] = 0;
  p.height = height;
  return res;
}
export function eyeHeight(p) { return PH.eyeStand + (PH.eyeCrouch - PH.eyeStand) * p.crouch; }
