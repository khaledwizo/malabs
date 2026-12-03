// القسم 10 — الأرباح بدون إزعاج:
// • هدية يومية بسلسلة 7 أيّام (تُضاعف بإعلان اختياري)
// • عروض «📺 شاهد إعلاناً» بعد الإنجاز فقط: ضعف مكافأة المهمّة، ضعف أرباح المعركة، استرجاع أجور المستشفى، الرجوع للمعركة بطور الزومبي
// • إعلان بيني بمكافأة: بنهاية المعركة فقط، بشاشة تمهيد 5 ثوانٍ وزرّ تخطٍّ، وبفاصل ≥ 6 دقائق وما يطلع إذا شاهد إعلاناً قبل قليل
// • إعلان مدمج: بقائمة الاستراحة وشاشة نهاية المعركة فقط (أبداً أثناء اللعب)
// • سقف يومي لإعلانات المكافأة
import { Ads } from '../core/ads.js';
import { Economy, fmtIQD, r250 } from './economy.js';
import { Audio } from '../core/audio.js';

const KEY = 'rafidain.daily.v1';
const DAYS = [1e6, 2e6, 3e6, 5e6, 7e6, 10e6, 25e6];
const dayN = d => Math.floor((d - new Date(d).getTimezoneOffset() * 60000) / 86400000);
const $ = id => document.getElementById(id);

export class Monet {
  constructor(g) { this.g = g; try { this.D = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { this.D = {}; } }
  saveD() { try { localStorage.setItem(KEY, JSON.stringify(this.D)); } catch (e) { } }
  // ===== الهدية اليومية =====
  dailyState() {
    const n = dayN(Date.now()), last = this.D.last ?? -9; if (last === n) return null;
    const streak = last === n - 1 ? (this.D.streak || 0) % 7 : 0; return { n, streak, amt: DAYS[streak] };
  }
  daily() {
    const s = this.dailyState(); if (!s) return;
    const box = this.pop(`<h3>🎁 هديّتك اليوميّة</h3><div class="dgrid">${DAYS.map((a, i) => `<div class="dd ${i < s.streak ? 'got' : i === s.streak ? 'now' : ''}"><small>اليوم ${i + 1}</small><b>${a >= 1e6 ? a / 1e6 + ' م' : a}</b></div>`).join('')}</div>
      <p>ادخل كلّ يوم لتكبر الهديّة — اليوم السابع ${fmtIQD(DAYS[6])}</p>`,
      [{ t: `استلم ${fmtIQD(s.amt)}`, fn: () => this.claim(s, 1) }, ...(Ads.ready('rw') ? [{ t: `📺 استلم ضعفها ${fmtIQD(s.amt * 2)}`, cls: 'ad', fn: () => Ads.show('rw', 'daily', got => this.claim(s, got ? 2 : 1)) }] : [])], { noClose: true });
    return box;
  }
  claim(s, mul) { if (this.D.last === s.n) return; this.D.last = s.n; this.D.streak = s.streak + 1; this.saveD(); const a = Economy.earn(s.amt * mul); Audio.play('questDone'); this.g.ui.toast(`🎁 +${fmtIQD(a)}${mul > 1 ? ' (مضاعفة)' : ''}`); }
  // ===== نافذة صغيرة عامّة =====
  pop(html, btns, opt = {}) {
    let el = $('monetPop'); if (!el) { el = document.createElement('div'); el.id = 'monetPop'; document.body.appendChild(el); }
    el.innerHTML = `<div class="mp">${html}<div class="mpb">${btns.map((b, i) => `<button data-i="${i}" class="${b.cls || ''}">${b.t}</button>`).join('')}${opt.noClose ? '' : '<button data-i="x" class="x">لا، شكراً</button>'}</div></div>`;
    el.classList.add('on'); this.g.menuPause = true;
    const close = () => { el.classList.remove('on'); this.g.menuPause = false; clearTimeout(this.popT); };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); close(); const k = b.dataset.i; if (k !== 'x' && btns[+k]) btns[+k].fn(); };
    if (opt.timeout) this.popT = setTimeout(close, opt.timeout);
    return el;
  }
  // عرض مكافأة اختيارية بشريط صغير (لا يوقف اللعب ويختفي وحده)
  offer(text, fn, ms = 12000) {
    if (!Ads.ready('rw') || Ads.busy || (this.offNo || 0) > Date.now()) return;
    let el = $('adOffer'); if (!el) { el = document.createElement('div'); el.id = 'adOffer'; document.body.appendChild(el); }
    el.innerHTML = `<span>📺 ${text}</span><button class="w">شاهد</button><b class="x">✕</b>`; el.classList.add('on');
    clearTimeout(this.ofT); this.ofT = setTimeout(() => el.classList.remove('on'), ms);
    // ✕ يسدّ (ويوقف العروض دقيقة)، «شاهد» أو النص يفتح الإعلان
    const tap = e => { e.stopPropagation(); e.preventDefault(); if (!el.classList.contains('on')) return; el.classList.remove('on'); clearTimeout(this.ofT); const x = e.target.closest && e.target.closest('.x'); if (x) { this.offNo = Date.now() + 60000; return; } Ads.show('rw', 'offer', got => { if (got) fn(); }); };
    el.onpointerdown = tap; el.onclick = e => { e.stopPropagation(); e.preventDefault(); };
  }
  questDone(amt) { if (amt > 0) this.offer(`ضاعف مكافأة المهمّة: +${fmtIQD(r250(amt))}`, () => { const a = Economy.earn(r250(amt)); this.g.ui.toast(`💰 +${fmtIQD(a)} — مكافأة مضاعفة`); }); }
  hospital(fee) { if (fee > 0) this.offer(`استرجع أجور المستشفى: +${fmtIQD(fee)}`, () => { Economy.earn(fee); this.g.ui.toast('🏥 استرجعتَ أجور العلاج'); }); }
  zombieRevive() {
    const g = this.g, sim = g.sim, me = g.mp; if (!sim || !sim.zw || sim.online || this.revWave === sim.zw.wave) return;
    if (![...sim.players.values()].some(q => !q.zombie && q.alive)) return; // لا رجوع بعد سقوط الجميع
    this.offer('ارجع للمعركة الآن بدل انتظار نهاية الموجة', () => { if (!me.alive && sim.phase === 'live') { sim.spawn(me); me.spawnProt = 2; this.revWave = sim.zw.wave; g.ui.toast('💪 رجعتَ للمعركة!'); } }, 9000);
  }
  // ===== نهاية المعركة: زرّ مضاعفة + بيني بمكافأة بتمهيد (بشروط لطيفة) =====
  matchEnd(sim, me) {
    if (!sim || sim.online) return; const win = me && (sim.winner === me.team); const base = r250(800000 + (me ? me.kills : 0) * 120000 + (win ? 1500000 : 0));
    const body = $('endBody'); if (body && Ads.ready('rw')) {
      const b = document.createElement('button'); b.className = 'btn adbtn'; b.textContent = `📺 شاهد إعلاناً واحصل على ${fmtIQD(base)}`; body.prepend(b);
      b.onclick = () => Ads.show('rw', 'match', got => { if (got) { const a = Economy.earn(base); this.g.ui.toast(`💰 +${fmtIQD(a)}`); b.remove(); } });
    }
    const S = Ads.day(), now = Date.now();
    if (Ads.ready('ri') && now - (S.lastRi || 0) > 6 * 60000 && now - (S.last || 0) > 3 * 60000) {
      const bonus = r250(base * 0.6); let n = 5;
      const el = this.pop(`<h3>🎬 إعلان بمكافأة</h3><p>يبدأ إعلان قصير بعد <b id="riN">5</b> ثوانٍ وتحصل على ${fmtIQD(bonus)}</p>`, [{ t: 'شاهده الآن', cls: 'ad', fn: () => go() }], { noClose: true });
      const skip = document.createElement('button'); skip.className = 'x'; skip.textContent = 'تخطَّ'; el.querySelector('.mpb').appendChild(skip);
      skip.onclick = e => { e.stopPropagation(); clearInterval(this.riT); el.classList.remove('on'); this.g.menuPause = false; };
      const go = () => { clearInterval(this.riT); el.classList.remove('on'); this.g.menuPause = false; Ads.show('ri', 'ri', got => { if (got) { const a = Economy.earn(bonus); this.g.ui.toast(`🎬 +${fmtIQD(a)}`); } }); };
      this.riT = setInterval(() => { n--; const s = $('riN'); if (s) s.textContent = n; if (n <= 0) go(); if (!el.classList.contains('on')) clearInterval(this.riT); }, 1000);
    }
  }
}
