// جسر الإعلانات (القسم 10) — أندرويد عبر RafidainAndroid (AdMob)، وبالمتصفح بوضع التجربة: إعلان محاكى للاختبار
// kind: 'rw' بمكافأة (يختاره اللاعب) | 'ri' بيني بمكافأة (بالفواصل الطبيعية فقط وبشاشة تمهيد)
import { Settings } from './settings.js';

const A = () => (typeof window !== 'undefined' && window.RafidainAndroid && window.RafidainAndroid.adHas) ? window.RafidainAndroid : null;
const KEY = 'rafidain.ads.v1';
const today = () => new Date().toISOString().slice(0, 10);
const waits = new Map();
if (typeof window !== 'undefined') {
  window.__adDone = (tag, got) => { const f = waits.get(tag); waits.delete(tag); if (f) f(!!got); };
  window.__adState = () => { };
}

export const Ads = {
  CAP: 25,
  OFF: true, // الإعلانات (التجريبية) موقوفة مؤقّتاً بطلب المستخدم — نرجّعها false لمّا نفعّل الإعلانات الحقيقية
  S: (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })(),
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.S)); } catch (e) { } },
  day() { if (this.S.d !== today()) { this.S.d = today(); this.S.n = 0; this.save(); } return this.S; },
  get left() { return Math.max(0, this.CAP - (this.day().n || 0)); },
  get native() { return !!A(); },
  sim() { return !A() && !!Settings.testMode; },
  ready(kind = 'rw') { if (this.OFF || !this.left) return false; const a = A(); if (a) { try { return a.adHas(kind); } catch (e) { return false; } } return this.sim(); },
  // يعرض الإعلان؛ cb(true) فقط إذا أكمله اللاعب واستحقّ المكافأة
  show(kind, tag, cb) {
    if (!this.ready(kind)) { cb && cb(false); return false; }
    const t = tag + '_' + Date.now(); this.busy = true;
    waits.set(t, got => { this.busy = false; if (got) { this.day(); this.S.n = (this.S.n || 0) + 1; this.S.total = (this.S.total || 0) + 1; this.S.last = Date.now(); if (kind === 'ri') this.S.lastRi = Date.now(); this.save(); } cb && cb(got); });
    const a = A(); if (a) { a.adShow(kind, t); return true; }
    // محاكاة للمتصفح (وضع التجربة)
    const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:90;background:#111;color:#fff;display:grid;place-items:center;font:800 20px sans-serif'; el.textContent = '📺 إعلان تجريبي (محاكاة)…'; document.body.appendChild(el);
    setTimeout(() => { el.remove(); window.__adDone(t, true); }, 1500); return true;
  },
  // الإعلان المدمج: بطاقة أندرويد فوق عنصر .natslot الظاهر
  syncNative() {
    const a = A(); if (!a || !a.nativeShow) return;
    if (this.OFF) { if (this.natOn) { a.nativeHide(); this.natOn = false; } return; }
    const el = [...document.querySelectorAll('.natslot')].find(e => e.offsetParent !== null && e.getBoundingClientRect().width > 100);
    if (!el) { if (this.natOn) { a.nativeHide(); this.natOn = false; } return; }
    const r = el.getBoundingClientRect(); if (!this.natOn) { try { a.nativeRefresh(); } catch (e) { } }
    a.nativeShow(r.left, r.top, r.width, r.height); this.natOn = true;
  },
};
if (typeof document !== 'undefined') { const f = () => { if (A()) document.body.classList.add('android'); if (Ads.OFF) document.body.classList.add('adsoff'); }; if (document.body) f(); else addEventListener('DOMContentLoaded', f); }
