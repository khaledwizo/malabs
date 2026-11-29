// الانعكاسات (القسم 2):
// 1) مراية الماي: دجلة يعكس البنايات والناس الحقيقيين (رندر مقلوب بدقة مخفّضة) — متوسطة: كل 3 فريمات، عالية: كل فريم
// 2) مسبار البيئة: خريطة انعكاس من المكان اللي أنت بيه (مو بس السماء) — الزجاج والمعدن والأرض المبلّلة تعكس الدكاكين حولك
//    ينحدّث لمّا تمشي 10 م أو كل كم ثانية، ويتوزّع على الفريمات حتى ما يصير تقطيع
import * as THREE from 'three';

export class Reflections {
  constructor(renderer, scene, Q, meshes, weather) {
    this.r = renderer; this.scene = scene; this.Q = Q; this.meshes = meshes; this.weather = weather;
    this.level = Q.refl || 0; // 0 بدون، 1 مراية الماي، 2 + مسبار البيئة
    this.frame = 0; this.hidden = [];
    const W = meshes.userData.waters || [], wm = meshes.userData.waterMat;
    if (this.level >= 1 && W.length && wm) {
      this.waters = W; this.wm = wm;
      this.rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 0 });
      this.mc = new THREE.PerspectiveCamera(); this.mc.layers.enableAll();
      this.tm = new THREE.Matrix4(); this.plane = new THREE.Plane(); this.clip = new THREE.Vector4(); this.q = new THREE.Vector4();
      wm.uniforms.mirror = { value: this.rt.texture }; wm.uniforms.mirrorM = { value: this.tm }; wm.uniforms.useMirror = { value: 0 };
      // المراية لأكبر ماي (دجلة) بس؛ النوافير والبرك الصغيرة على ارتفاع ثاني تبقى بانعكاس السماء
      let A = -1; for (const m of W) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox.clone().translate(m.position), a = (b.max.x - b.min.x) * (b.max.z - b.min.z); if (a > A) { A = a; this.box = b; this.h = m.position.y + 0.01; } }
      wm.uniforms.mirrorH = { value: this.h };
      this.frus = new THREE.Frustum(); this.pv = new THREE.Matrix4();
    }
    if (this.level >= 2 && Q.env) {
      this.cubeRT = new THREE.WebGLCubeRenderTarget(Q.env, { type: THREE.HalfFloatType, generateMipmaps: false });
      this.cube = new THREE.CubeCamera(0.3, 160, this.cubeRT);
      this.pmrem = new THREE.PMREMGenerator(renderer); this.envT = 0; this.last = new THREE.Vector3(1e9, 0, 0); this.face = -1;
    }
  }
  // يخفي الماي والمطر والأشياء الشفافة اللي ما لازم تبين بالانعكاس
  hide(on, probe) {
    if (on) { this.hidden.length = 0; const add = o => { if (o && o.visible) { o.visible = false; this.hidden.push(o); } }; (this.waters || []).forEach(add); const w = this.weather; if (w) { add(w.rain); add(w.splash); add(w.mist); }
      // المسبار ما يلتقط المركبات وشظاياها: هيكل منبعج (مثلّثات منطبقة) كان يطلّع بكسل NaN بالالتقاط، والـPMREM ينشره بكل البيئة فيسودّ العالم كلّه عدا الماي والسماء
      if (probe) for (const o of this.scene.children) if (o.userData.noProbe) add(o); }
    else { for (const o of this.hidden) o.visible = true; this.hidden.length = 0; }
  }
  resize(w, h) { if (this.rt) { const k = this.Q.reflRes || 0.3; this.rt.setSize(Math.max(64, Math.round(w * k)), Math.max(64, Math.round(h * k))); } }
  update(cam, dt) {
    this.frame++;
    if (this.rt) this.mirror(cam);
    if (this.cube) this.probe(cam, dt);
  }
  mirror(cam) {
    const U = this.wm.uniforms;
    // نرسم المراية بس إذا الماي قريب وبالشاشة والكاميرا فوگه
    this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.frus.setFromProjectionMatrix(this.pv);
    const near = this.box.distanceToPoint(cam.position) < 160, on = near && cam.position.y > this.h + 0.05 && this.frus.intersectsBox(this.box);
    U.useMirror.value = on ? 1 : 0; if (!on) return;
    if (this.frame % (this.Q.reflEvery || 1) !== 0) return;
    const mc = this.mc, h = this.h, N = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(0, h, 0);
    const view = new THREE.Vector3().subVectors(P, cam.position).reflect(N).negate().add(P); view.y = 2 * h - cam.position.y; view.x = cam.position.x; view.z = cam.position.z;
    const rot = new THREE.Matrix4().extractRotation(cam.matrixWorld), look = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(cam.position);
    const tgt = new THREE.Vector3(look.x, 2 * h - look.y, look.z);
    mc.position.copy(view); mc.up.set(0, 1, 0).applyMatrix4(rot).reflect(N); mc.lookAt(tgt);
    mc.near = cam.near; mc.far = cam.far; mc.updateMatrixWorld(); mc.projectionMatrix.copy(cam.projectionMatrix);
    this.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); this.tm.multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    // قصّ اللي تحت سطح الماي (إسقاط مائل)
    this.plane.setFromNormalAndCoplanarPoint(N, P).applyMatrix4(mc.matrixWorldInverse);
    const c = this.clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant), e = mc.projectionMatrix.elements, q = this.q;
    q.x = (Math.sign(c.x) + e[8]) / e[0]; q.y = (Math.sign(c.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14];
    c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1 - 0.003; e[14] = c.w;
    const r = this.r, prevRT = r.getRenderTarget(), sAuto = r.shadowMap.autoUpdate, xr = r.xr.enabled;
    r.shadowMap.autoUpdate = false; r.xr.enabled = false; this.hide(true);
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, mc);
    this.hide(false); r.setRenderTarget(prevRT); r.shadowMap.autoUpdate = sAuto; r.xr.enabled = xr;
  }
  // مسبار البيئة: 6 وجوه، وجه بكل فريم، وبعدها PMREM
  probe(cam, dt) {
    this.envT -= dt;
    if (this.face < 0) {
      const moved = this.last.distanceTo(cam.position) > 10;
      if (!(moved || this.envT <= 0 || this.dirty)) return;
      this.dirty = false; this.envT = 8; this.last.copy(cam.position); this.face = 0;
      this.cube.position.set(cam.position.x, Math.max(cam.position.y, 1.6), cam.position.z); this.cube.updateMatrixWorld();
    }
    const r = this.r, prevRT = r.getRenderTarget(), sAuto = r.shadowMap.autoUpdate, env = this.scene.environment;
    r.shadowMap.autoUpdate = false; this.scene.environment = (this.weather && this.weather.envRT && this.weather.envRT.texture) || null; this.hide(true, true); // بيئة الطقس الثابتة أثناء الالتقاط: الحلقة الراجعة (المسبار يلتقط نفسه) كانت تتضخّم لدقائق حتى تصير لا نهائية فيسودّ كل شي عدا الماي والسماء
    const cams = this.cube.children, f = this.face;
    r.setRenderTarget(this.cubeRT, f); r.clear(); r.render(this.scene, cams[f]);
    this.hide(false); r.setRenderTarget(prevRT); r.shadowMap.autoUpdate = sAuto; this.scene.environment = env;
    if (++this.face >= 6) {
      this.face = -1;
      const old = this.envOut; this.envOut = this.pmrem.fromCubemap(this.cubeRT.texture); this.envTex = this.envOut.texture;
      this.scene.environment = this.envTex; if (old) old.dispose();
    }
  }
  // الطقس تغيّر: نعيد المسبار حالاً
  invalidate() { this.dirty = true; }
}
