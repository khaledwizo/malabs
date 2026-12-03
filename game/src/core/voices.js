// تشغيل الجمل المسجّلة بأصوات عراقية (تُولَّد مسبقاً وتُشحن داخل التطبيق في مجلد voice/)
// الملفات تُشغَّل بعنصر صوت عادي (يعمل من ملفات التطبيق بلا قيود)، والحجم يتبع المسافة
import { voiceId } from './voicekey.js';
import { Audio } from './audio.js';
export { voiceId };

export const Voices = {
  map: null, base: 'voice/',
  load() {
    if (this.loading) return; this.loading = true;
    const s = document.createElement('script'); s.src = this.base + 'manifest.js';
    s.onload = () => { this.map = window.RAFIDAIN_VOICES || {}; };
    s.onerror = () => { this.map = {}; };
    document.head.appendChild(s);
  },
  get ready() { return !!this.map; },
  get count() { return this.map ? Object.keys(this.map).length : 0; },
  has(id) { return !!(this.map && this.map[id]); },
  dur(id) { return (this.map && this.map[id]) || 0; },
  // يعيد عنصر الصوت؛ onEnd عند الانتهاء أو الفشل
  // امتداد الملفات: ogg (أندرويد) أو m4a (آيفون — يضعه غلاف iOS)
  get ext() { return window.RAFIDAIN_VOICE_EXT || 'ogg'; },
  play(id, vol, onEnd) {
    if (window.RAFIDAIN_IOS && Audio.ctx) return this.playWA(id, vol, onEnd);
    const a = Audio.track(new window.Audio(this.base + id + '.' + this.ext)); let done = false;
    const fin = () => { if (done) return; done = true; onEnd && onEnd(); };
    a.volume = Math.max(0, Math.min(1, vol)); a.onended = fin; a.onerror = fin;
    const p = a.play(); if (p && p.catch) p.catch(fin);
    return a;
  },
  // أصوات الناس بالشارع: صوت واحد واضح بالمرّة والباقي خافت بالخلفية، وكلها أهدأ من حوارات المهام (حتى لا تتداخل وتعلى)
  ambActive: new Set(), ambQuiet: false,
  // pos (اختياري): [x,z] أو دالّة ترجعها — الصوت يخفت كلّما ابتعدت عن المتكلّم (ويرجع إذا قربت) مثل الألعاب المحترفة
  amb(id, vol, onEnd, pos) {
    for (const h of this.ambActive) if (h.done) this.ambActive.delete(h);
    if (performance.now() < (this.mainUntil || 0)) vol *= 0.2; // حوار مهمة شغّال
    const busy = this.ambActive.size > 0, base = vol * 0.7 * (busy ? 0.22 : 1), f0 = pos ? this.fade(pos) : 1, v = base * f0;
    if (v < 0.02) { setTimeout(() => onEnd && onEnd(), Math.max(800, this.dur(id) * 1000)); return null; }
    const h = { done: false, base, pos, el: null }; this.ambActive.add(h);
    h.el = this.play(id, v, () => { h.done = true; this.ambActive.delete(h); onEnd && onEnd(); });
    setTimeout(() => { h.done = true; this.ambActive.delete(h); }, (this.dur(id) || 4) * 1000 + 500);
    return h.el;
  },
  lp: null, HEAR: 30,
  fade(pos) { const p = typeof pos === 'function' ? pos() : pos, L = this.lp; if (!p || !L) return 1; const d = Math.hypot(p[0] - L[0], p[1] - L[2]); const k = Math.max(0, Math.min(1, 1 - (d - 3) / (this.HEAR - 3))); return Math.pow(k, 1.5); },
  // كل إطار: موقع السامع، وتحديث حجم الأصوات الشغّالة حسب البعد
  tick(listener) { this.lp = listener; for (const h of this.ambActive) if (!h.done && h.pos && h.el) { const v = h.base * this.fade(h.pos); try { h.el.volume = Math.max(0, Math.min(1, v)); } catch (e) { } } },
  // آيفون: حجم عنصر الصوت ثابت (لا يُغيَّر)، فنشغّل عبر Web Audio مع عقدة حجم كي يخفت الصوت بالابتعاد
  playWA(id, vol, onEnd) {
    const ctx = Audio.ctx; let done = false;
    const fin = () => { if (done) return; done = true; onEnd && onEnd(); };
    const g = ctx.createGain(); g.gain.value = Math.max(0, Math.min(1, vol)); g.connect(ctx.destination);
    const h = { src: null, stopped: false, set volume(v) { g.gain.value = Math.max(0, Math.min(1, v)); }, get volume() { return g.gain.value; }, pause() { this.stopped = true; try { this.src && this.src.stop(); } catch (e) { } } };
    const start = buf => { if (h.stopped) return; const s = h.src = ctx.createBufferSource(); s.buffer = buf; s.connect(g); s.onended = fin; s.start(); };
    const x = new XMLHttpRequest(); x.open('GET', this.base + id + '.' + this.ext); x.responseType = 'arraybuffer';
    x.onload = () => { if (!x.response || !x.response.byteLength) return fin(); ctx.decodeAudioData(x.response, start, fin); }; // بلا تخزين: الجمل ما تتكرّر والذاكرة محدودة
    x.onerror = fin; x.send();
    return h;
  },
};
