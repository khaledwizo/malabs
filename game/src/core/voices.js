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
    // القسم 14 (أ): صوت واحد بالمرّة — إذا يحچي أحد (أو حوار مهمّة شغّال) الجملة الثانية ما تنسمع (تبقى بالشريط بس)
    const skip = () => { setTimeout(() => onEnd && onEnd(), Math.max(800, this.dur(id) * 1000)); return null; };
    if (performance.now() < (this.mainUntil || 0) || this.ambActive.size > 0) return skip();
    const base = vol * 0.8, f0 = pos ? this.fade(pos) : 1, v = base * f0;
    if (v < 0.02) return skip();
    const h = { done: false, base, pos, el: null }; this.ambActive.add(h);
    h.el = this.play(id, v, () => { h.done = true; this.ambActive.delete(h); onEnd && onEnd(); });
    setTimeout(() => { h.done = true; this.ambActive.delete(h); }, (this.dur(id) || 4) * 1000 + 500);
    return h.el;
  },
  lp: null, HEAR: 34,
  // منحنى طبيعي: واضح لحد 2.5م، ثم يخفت تدريجياً (عكس المسافة) ويختفي عند 34م
  fade(pos) { const p = typeof pos === 'function' ? pos() : pos, L = this.lp; if (!p || !L) return 1; const d = Math.hypot(p[0] - L[0], p[1] - L[2]); if (d <= 2.5) return 1; if (d >= this.HEAR) return 0; const inv = 2.5 / d, edge = 1 - (d - 2.5) / (this.HEAR - 2.5); return Math.min(1, inv * 0.55 + edge * 0.45) * edge; },
  // كل إطار: موقع السامع، وتحديث حجم الأصوات الشغّالة حسب البعد
  tick(listener) { this.lp = listener; Audio.mixTick(performance.now() < (this.mainUntil || 0), [...this.ambActive].some(h => !h.done && (!h.pos || this.fade(h.pos) > 0.25))); for (const h of this.ambActive) if (!h.done && h.pos && h.el) { const v = h.base * this.fade(h.pos); try { h.el.volume = Math.max(0, Math.min(1, v)); } catch (e) { } } },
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
