/* SAM MATH · ۲۰ ابزار واقعی و قابل استفاده برای امکانات بازشدهٔ سطح‌ها
   این فایل بعد از sam-xp.js بارگذاری می‌شود و هر ابزار را با SAMXP.registerTool ثبت می‌کند. */
'use strict';
(() => {
  const X = window.SAMXP;
  if (!X) return;
  const { fa, faNum, toEn, normalizeDigits, parseNum, escapeHtml, copyText } = X;
  const $ = (root, sel) => root.querySelector(sel);
  const $$ = (root, sel) => Array.from(root.querySelectorAll(sel));

  /* ---------- ابزارهای کمکی مشترک ---------- */
  const fmt = (n, digits = 4) => {
    const v = Number(n);
    if (!Number.isFinite(v)) return '—';
    const rounded = Number(v.toPrecision(10));
    return faNum(rounded, digits);
  };
  const fmtInt = n => Number.isFinite(Number(n)) ? faNum(Math.round(Number(n)), 0) : '—';
  const ltr = s => `<span class="xt-ltr">${escapeHtml(String(s))}</span>`;
  function showError(el, msg) { if (!el) return; el.className = 'xt-out bad'; el.innerHTML = '<h4>⚠️ خطا</h4>' + escapeHtml(msg); }
  function showGood(el, html) { if (!el) return; el.className = 'xt-out good'; el.innerHTML = html; }
  function showOut(el, html) { if (!el) return; el.className = 'xt-out'; el.innerHTML = html; }
  const kv = (label, value) => `<div><small>${escapeHtml(label)}</small><b>${value}</b></div>`;

  function gcd(a, b) { a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b)); while (b) { const t = a % b; a = b; b = t; } return a || 1; }
  function lcm(a, b) { return Math.abs(a * b) / gcd(a, b); }
  function fracFromDecimal(x) {
    if (!Number.isFinite(x)) return null;
    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x);
    if (Number.isInteger(x)) return { n: sign * x, d: 1 };
    let d = 1;
    while (Math.abs(x * d - Math.round(x * d)) > 1e-9 && d < 1e7) d *= 10;
    return normFrac(sign * Math.round(x * d), d);
  }
  function normFrac(n, d) {
    if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
    n = Math.round(n); d = Math.round(d);
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  function parseFraction(raw) {
    const s = toEn(raw).replace(/\s+/g, '');
    if (!s) return null;
    const m = s.match(/^([+-]?\d+)\/([+-]?\d+)$/);
    if (m) {
      const d = Number(m[2]);
      if (!d) return null;
      return normFrac(Number(m[1]), d);
    }
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) return fracFromDecimal(Number(s));
    return null;
  }
  const fracText = f => f.d === 1 ? fa(f.n) : `${fa(f.n)}/${fa(f.d)}`;
  const toMixed = f => {
    if (f.d === 1 || Math.abs(f.n) < f.d) return fracText(f);
    const sign = f.n < 0 ? '−' : '';
    const a = Math.floor(Math.abs(f.n) / f.d), b = Math.abs(f.n) % f.d;
    return `${sign}${fa(a)} و ${fa(b)}/${fa(f.d)}`;
  };

  /* ---------- مبدل تاریخ جلالی / میلادی (الگوریتم استاندارد جلالی) ---------- */
  const div = (a, b) => Math.trunc(a / b);
  const mod = (a, b) => a - Math.trunc(a / b) * b;
  function jalCal(jy) {
    const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
    const bl = breaks.length;
    const gy = jy + 621;
    let leapJ = -14, jp = breaks[0], jm, jump = 0, leap, n, i;
    if (jy < breaks[0] || jy >= breaks[bl - 1]) throw new Error('سال جلالی خارج از بازهٔ پشتیبانی‌شده (۱ تا ۳۱۷۷) است.');
    for (i = 1; i < bl; i++) {
      jm = breaks[i]; jump = jm - jp;
      if (jy < jm) break;
      leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
      jp = jm;
    }
    n = jy - jp;
    leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    const march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
    return { leap, gy, march };
  }
  function g2d(gy, gm, gd) {
    let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
    d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
    return d;
  }
  function d2g(jdn) {
    let j = 4 * jdn + 139361631;
    j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    const i = div(mod(j, 1461), 4) * 5 + 308;
    const gd = div(mod(i, 153), 5) + 1;
    const gm = mod(div(i, 153), 12) + 1;
    const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
    return { gy, gm, gd };
  }
  function j2d(jy, jm, jd) {
    const r = jalCal(jy);
    return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  }
  function d2j(jdn) {
    const gy = d2g(jdn).gy;
    let jy = gy - 621;
    const r = jalCal(jy);
    const jdn1f = g2d(gy, 3, r.march);
    let k = jdn - jdn1f, jm, jd;
    if (k >= 0) {
      if (k <= 185) { jm = 1 + div(k, 31); jd = mod(k, 31) + 1; return { jy, jm, jd }; }
      k -= 186;
    } else {
      jy -= 1; k += 179;
      if (r.leap === 1) k += 1;
    }
    jm = 7 + div(k, 30); jd = mod(k, 30) + 1;
    return { jy, jm, jd };
  }
  const isGLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const gMonthLen = (y, m) => [31, isGLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  const isJLeap = jy => jalCal(jy).leap === 0;
  const jMonthLen = (jy, jm) => jm <= 6 ? 31 : jm <= 11 ? 30 : (isJLeap(jy) ? 30 : 29);
  const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
  const weekdayOfJdn = jdn => WEEKDAYS[mod(jdn + 2, 7)];
  const J_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const G_MONTHS = ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'];
  function gregorianToJalali(gy, gm, gd) {
    if (gy < 622 || gy > 3177 || gm < 1 || gm > 12 || gd < 1 || gd > gMonthLen(gy, gm)) throw new Error('تاریخ میلادی معتبر نیست (سال بین ۶۲۲ تا ۳۱۷۷ میلادی).');
    return d2j(g2d(gy, gm, gd));
  }
  function jalaliToGregorian(jy, jm, jd) {
    if (jy < 1 || jy > 3177 || jm < 1 || jm > 12 || jd < 1 || jd > jMonthLen(jy, jm)) throw new Error('تاریخ جلالی معتبر نیست (روز یا ماه در این سال وجود ندارد).');
    return d2g(j2d(jy, jm, jd));
  }
  function todayGregorian() { const t = X.tehranParts(); return { gy: t.y, gm: t.m, gd: t.d }; }
  function jalaliOfToday() { const g = todayGregorian(); return gregorianToJalali(g.gy, g.gm, g.gd); }
  const pad2 = n => String(n).padStart(2, '0');

  /* ---------- تحلیل‌گر امن عبارت ریاضی (بدون eval) ---------- */
  function tokenizeExpr(src) {
    const s = toEn(String(src || '')).replace(/×/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/√/g, 'sqrt');
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let j = i, dots = 0;
        while (j < s.length && /[0-9.]/.test(s[j])) { if (s[j] === '.') dots++; j++; }
        const raw = s.slice(i, j);
        if (dots > 1 || raw === '.') throw new Error('عدد نامعتبر در عبارت.');
        tokens.push({ t: 'num', v: parseFloat(raw) });
        i = j; continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        let j = i;
        while (j < s.length && /[a-zA-Z_0-9]/.test(s[j])) j++;
        tokens.push({ t: 'id', v: s.slice(i, j).toLowerCase() });
        i = j; continue;
      }
      if ('+-*/^%(),'.includes(ch)) { tokens.push({ t: ch }); i++; continue; }
      throw new Error('نویسهٔ ناشناخته در عبارت: «' + ch + '»');
    }
    return tokens;
  }
  function compileExpr(src, varName) {
    const tokens = tokenizeExpr(src);
    if (!tokens.length) throw new Error('عبارت را وارد کن.');
    let pos = 0;
    const peek = () => tokens[pos];
    const next = () => tokens[pos++];
    const expect = type => { const tk = next(); if (!tk || tk.t !== type) throw new Error('پرانتز یا ساختار عبارت درست نیست.'); return tk; };
    const FUNCS = {
      sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
      sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
      ln: Math.log, log: Math.log10, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign,
      fact: n => {
        if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error('fact(n) فقط برای عدد صحیح ۰ تا ۱۷۰ تعریف شده است.');
        let r = 1; for (let k = 2; k <= n; k++) r *= k; return r;
      }
    };
    const CONSTS = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI };
    function parseAdd() {
      let left = parseMul();
      while (peek() && (peek().t === '+' || peek().t === '-')) {
        const op = next().t, right = parseMul(), l = left, r = right;
        left = op === '+' ? x => l(x) + r(x) : x => l(x) - r(x);
      }
      return left;
    }
    function parseMul() {
      let left = parseUnary();
      for (;;) {
        const tk = peek(); if (!tk) break;
        if (tk.t === '*' || tk.t === '/' || tk.t === '%') {
          next();
          const right = parseUnary(), l = left, r = right;
          left = tk.t === '*' ? x => l(x) * r(x) : tk.t === '/' ? x => l(x) / r(x) : x => l(x) % r(x);
        } else if (tk.t === 'num' || tk.t === 'id' || tk.t === '(') {
          const right = parseUnary(), l = left, r = right;
          left = x => l(x) * r(x);
        } else break;
      }
      return left;
    }
    function parseUnary() {
      const tk = peek();
      if (tk && (tk.t === '-' || tk.t === '+')) {
        next(); const arg = parseUnary();
        return tk.t === '-' ? x => -arg(x) : arg;
      }
      return parsePower();
    }
    function parsePower() {
      const base = parsePrimary();
      if (peek() && peek().t === '^') { next(); const exp = parseUnary(); return x => Math.pow(base(x), exp(x)); }
      return base;
    }
    function parsePrimary() {
      const tk = next();
      if (!tk) throw new Error('عبارت ناقص است.');
      if (tk.t === 'num') { const v = tk.v; return () => v; }
      if (tk.t === '(') { const inner = parseAdd(); expect(')'); return inner; }
      if (tk.t === 'id') {
        const name = tk.v;
        if (Object.prototype.hasOwnProperty.call(FUNCS, name)) {
          let arg;
          if (peek() && peek().t === '(') { next(); arg = parseAdd(); expect(')'); }
          else arg = parseUnary();
          const fn = FUNCS[name];
          return x => fn(arg(x));
        }
        if (Object.prototype.hasOwnProperty.call(CONSTS, name)) { const v = CONSTS[name]; return () => v; }
        if (varName && name === String(varName).toLowerCase()) return x => x;
        throw new Error('نام ناشناخته در عبارت: «' + name + '»');
      }
      throw new Error('ساختار عبارت نامعتبر است.');
    }
    const fn = parseAdd();
    if (pos < tokens.length) throw new Error('عبارت کامل نیست یا پرانتزی بسته نشده است.');
    return (x = 0) => fn(x);
  }

  /* ---------- سطح ۱: کارت شناسایی ریاضی ---------- */
  X.registerTool('idcard', (root, ctx) => {
    function renderCard() {
      const p = X.getProfile();
      const info = X.levelInfo(p.xp);
      const opened = X.UNLOCKS.filter(u => u.level <= info.level).length;
      let joined = '';
      try { joined = new Date(p.joinedAt).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }); } catch { joined = '—'; }
      let cert = null;
      try { cert = JSON.parse(localStorage.getItem('sam_xp_master_cert_v1') || 'null'); } catch { cert = null; }
      root.innerHTML = '<div class="xt-cardnum"><div>'
        + '<small style="letter-spacing:.1em">SAM MATH · کارت شناسایی ریاضی</small>'
        + `<div class="xt-cardname">${escapeHtml(p.name || 'مهمان')}</div>`
        + `<div class="xt-cardrank">سطح ${fa(info.level)} از ${fa(X.MAX_LEVEL)} · ${escapeHtml(info.rank)}</div>`
        + `<div class="xt-cardxp">${faNum(p.xp)} XP</div>`
        + `<small>امکانات بازشده: ${fa(opened)} از ${fa(X.UNLOCKS.length)}${info.isMax ? ' · 🏆 استاد SAM' : ''}${cert ? ' · 🎓 دارای گواهی استاد SAM' : ''}</small><br>`
        + `<small>عضو از ${escapeHtml(joined)}</small>`
        + '</div></div>'
        + '<div class="xt-actions"><button type="button" class="sam-btn primary xt-mini" id="xtIdCopy">📋 کپی کارت متنی</button>'
        + '<span class="xt-note" id="xtIdMsg" style="margin:0"></span></div>'
        + '<div class="sam-field" style="margin-top:12px"><label for="xtIdName">تغییر نام نمایشی (روی همین مرورگر)</label>'
        + '<div class="xt-row" style="margin:0"><input id="xtIdName" type="text" maxlength="24" placeholder="نام تو" value="' + escapeHtml(p.name) + '" '
        + 'style="flex:1;min-width:130px;border-radius:10px;border:1px solid rgba(148,163,184,.3);background:#080e20;color:#f3f6ff;padding:8px 10px;font-family:inherit">'
        + '<button type="button" class="sam-btn xt-mini" id="xtIdSave">ذخیره نام</button></div></div>'
        + '<p class="xt-note">این کارت فقط اطلاعات ذخیره‌شده در همین مرورگر را نشان می‌دهد؛ هر زمان می‌توانی از «پیشرفت من» دوباره بازش کنی.</p>';
      root.querySelector('#xtIdCopy').addEventListener('click', () => {
        const txt = '🪪 کارت شناسایی ریاضی SAM MATH\n'
          + `👤 ${p.name || 'مهمان'}\n`
          + `⭐ سطح ${fa(info.level)} از ${fa(X.MAX_LEVEL)} · ${info.rank}\n`
          + `✨ ${fa(p.xp)} XP\n`
          + `🎁 امکانات بازشده: ${fa(opened)} از ${fa(X.UNLOCKS.length)}`
          + (cert ? `\n🎓 گواهی استاد SAM (نمرهٔ ${fa(cert.score)} از ۱۰)` : '')
          + `\n📅 عضو از: ${joined}`;
        copyText(txt, ok => {
          const msg = root.querySelector('#xtIdMsg');
          if (msg) msg.textContent = ok ? 'کپی شد ✓' : 'کپی نشد؛ متن را دستی بردار.';
          if (ok) { ctx.use(); ctx.toast('کارت کپی شد 📋', 'کارت شناسایی ریاضی'); }
        });
      });
      root.querySelector('#xtIdSave').addEventListener('click', () => {
        const val = root.querySelector('#xtIdName').value.trim();
        if (!val) { ctx.toast('نام خالی است', 'یک نام بنویس'); return; }
        if (X.setName(val)) { renderCard(); ctx.toast('نامت ذخیره شد ✦', val); }
      });
    }
    renderCard();
  });

  /* ---------- سطح ۲: دفترچهٔ محاسبهٔ سریع ---------- */
  X.registerTool('scratchpad', (root, ctx) => {
    const HKEY = 'sam_xp_scratch_history_v1';
    let history = [];
    try { history = JSON.parse(localStorage.getItem(HKEY) || '[]'); } catch { history = []; }
    if (!Array.isArray(history)) history = [];
    const saveHist = () => { try { localStorage.setItem(HKEY, JSON.stringify(history.slice(0, 20))); } catch { /* ignore */ } };
    root.innerHTML = '<div class="sam-field"><label for="xtScratchExpr">عبارت ریاضی را بنویس</label>'
      + '<input id="xtScratchExpr" type="text" inputmode="text" autocomplete="off" placeholder="مثلاً: sqrt(144) + 3^2" value="sqrt(144) + 3^2" dir="ltr" style="text-align:left"></div>'
      + '<div class="xt-actions"><button type="button" class="sam-btn primary" id="xtScratchCalc">محاسبه کن ⚡</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-expr="sqrt(144) + 3^2">√۱۴۴ + ۳²</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-expr="sin(pi/6)">sin(π/۶)</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-expr="pi * 5^2">π×۵²</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-expr="(2.5 + 1.5) * 4 / 2">(۲٫۵+۱٫۵)×۴÷۲</button></div>'
      + '<div class="xt-out" id="xtScratchOut" aria-live="polite"></div>'
      + '<div class="xt-actions" style="justify-content:space-between"><strong style="font-size:.85rem;color:#fff">تاریخچهٔ محاسبه‌ها</strong>'
      + '<button type="button" class="sam-btn ghost xt-mini" id="xtScratchClear">پاک کردن تاریخچه</button></div>'
      + '<div class="xt-list" id="xtScratchHist"></div>'
      + '<p class="xt-note">پشتیبانی از: + − × ÷ ^ % پرانتز، توابع sqrt، cbrt، sin، cos، tan، asin، acos، atan، ln، log، abs، exp، floor، ceil، round، fact و ثابت‌های pi و e. توابع مثلثاتی بر حسب رادیان‌اند. حاصل‌ضرب ضمنی مثل 2x یا 3(4+1) هم پذیرفته می‌شود.</p>';
    const input = root.querySelector('#xtScratchExpr');
    const out = root.querySelector('#xtScratchOut');
    const histEl = root.querySelector('#xtScratchHist');
    function renderHistory() {
      if (!history.length) { histEl.innerHTML = '<div class="xt-empty">هنوز محاسبه‌ای انجام نداده‌ای.</div>'; return; }
      histEl.innerHTML = history.map((h, i) => `<div class="xt-row"><span class="grow xt-ltr">${escapeHtml(h.expr)} = <b>${escapeHtml(h.value)}</b></span>`
        + `<button type="button" class="sam-btn ghost xt-mini" data-hist="${i}" title="کپی نتیجه">📋 کپی</button>`
        + `<button type="button" class="sam-btn ghost xt-mini" data-reuse="${i}" title="گذاشتن دوباره در کادر">↺</button></div>`).join('');
    }
    function calculate() {
      const expr = input.value.trim();
      if (!expr) { showError(out, 'اول یک عبارت بنویس.'); return; }
      try {
        const fn = compileExpr(expr, null);
        const result = fn(0);
        if (typeof result !== 'number' || !Number.isFinite(result)) throw new Error('نتیجه عدد حقیقی نیست (مثلاً تقسیم بر صفر یا دامنهٔ نامعتبر).');
        const value = Math.abs(result) >= 1e12 || (Math.abs(result) > 0 && Math.abs(result) < 1e-6)
          ? result.toExponential(6)
          : String(Number(result.toPrecision(12)));
        showGood(out, `<h4>نتیجه</h4><span class="xt-big xt-ltr">${escapeHtml(expr)} = ${escapeHtml(value)}</span>`);
        history = [{ expr, value, at: Date.now() }, ...history.filter(h => !(h.expr === expr && h.value === value))].slice(0, 20);
        saveHist(); renderHistory(); ctx.use();
      } catch (err) {
        showError(out, err && err.message ? err.message : 'عبارت قابل محاسبه نیست.');
      }
    }
    root.querySelector('#xtScratchCalc').addEventListener('click', calculate);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); calculate(); } });
    $$(root, '[data-expr]').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.expr; calculate(); input.focus(); }));
    root.querySelector('#xtScratchClear').addEventListener('click', () => { history = []; saveHist(); renderHistory(); showOut(out, ''); });
    histEl.addEventListener('click', e => {
      const cp = e.target.closest('[data-hist]');
      if (cp) {
        const item = history[Number(cp.dataset.hist)];
        if (item) copyText(item.value, ok => { if (ok) ctx.toast('نتیجه کپی شد 📋', item.expr); });
        return;
      }
      const reuse = e.target.closest('[data-reuse]');
      if (reuse) { const item = history[Number(reuse.dataset.reuse)]; if (item) { input.value = item.expr; input.focus(); } }
    });
    renderHistory();
  });

  /* ---------- سطح ۳: جعبهٔ فرمول‌های ریاضی ---------- */
  X.registerTool('formulas', (root, ctx) => {
    const FORMULAS = [
      { cat: 'جبر', name: 'اتحاد مربع دوجمله‌ای', f: '(a + b)^2 = a^2 + 2ab + b^2', note: 'بسط مربع مجموع دو عدد' },
      { cat: 'جبر', name: 'اتحاد مربع تفاضل', f: '(a - b)^2 = a^2 - 2ab + b^2', note: 'بسط مربع تفاضل دو عدد' },
      { cat: 'جبر', name: 'تفاضل مربعات', f: 'a^2 - b^2 = (a - b)(a + b)', note: 'تجزیهٔ تفاضل دو مربع' },
      { cat: 'جبر', name: 'مکعب دوجمله‌ای', f: '(a + b)^3 = a^3 + 3a^2b + 3ab^2 + b^3', note: 'بسط مکعب مجموع' },
      { cat: 'جبر', name: 'مجموع مکعبات', f: 'a^3 + b^3 = (a + b)(a^2 - ab + b^2)', note: 'تجزیهٔ مجموع دو مکعب' },
      { cat: 'جبر', name: 'تفاضل مکعبات', f: 'a^3 - b^3 = (a - b)(a^2 + ab + b^2)', note: 'تجزیهٔ تفاضل دو مکعب' },
      { cat: 'جبر', name: 'فرمول حل معادلهٔ درجه دوم', f: 'x = (-b ± sqrt(b^2 - 4ac)) / (2a)', note: 'برای ax^2 + bx + c = 0 و a ≠ 0' },
      { cat: 'جبر', name: 'مبیّن (دلتا)', f: 'Δ = b^2 - 4ac', note: 'Δ>۰ دو ریشه، Δ=۰ یک ریشه، Δ<۰ بدون ریشهٔ حقیقی' },
      { cat: 'جبر', name: 'مجموع و حاصل‌ضرب ریشه‌ها', f: 'x1 + x2 = -b/a  ,  x1·x2 = c/a', note: 'روابط ویت برای معادلهٔ درجه دوم' },
      { cat: 'جبر', name: 'ضرب توان‌ها با پایهٔ یکسان', f: 'a^m · a^n = a^(m + n)', note: 'توان‌ها را جمع می‌کنیم' },
      { cat: 'جبر', name: 'توانِ توان', f: '(a^m)^n = a^(m·n)', note: 'توان‌ها را ضرب می‌کنیم' },
      { cat: 'جبر', name: 'لگاریتم حاصل‌ضرب', f: 'log(x·y) = log(x) + log(y)', note: 'در پایهٔ دلخواه (مثلاً ۱۰ یا e)' },
      { cat: 'جبر', name: 'تغییر مبنای لگاریتم', f: 'log_b(x) = ln(x) / ln(b)', note: 'تبدیل لگاریتم به پایهٔ e' },
      { cat: 'هندسه', name: 'مساحت مثلث', f: 'S = (قاعده × ارتفاع) / 2', note: 'قاعده و ارتفاع عمود بر آن' },
      { cat: 'هندسه', name: 'فرمول هرون (مساحت مثلث)', f: 'S = sqrt(s(s - a)(s - b)(s - c))  ,  s = (a + b + c)/2', note: 'وقتی هر سه ضلع را داری' },
      { cat: 'هندسه', name: 'مساحت دایره', f: 'S = π r^2', note: 'r شعاع دایره است' },
      { cat: 'هندسه', name: 'محیط دایره', f: 'C = 2 π r', note: 'π ≈ ۳٫۱۴۱۵۹' },
      { cat: 'هندسه', name: 'مساحت ذوزنقه', f: 'S = ((a + b) / 2) × h', note: 'a و b قاعده‌های موازی و h ارتفاع' },
      { cat: 'هندسه', name: 'مساحت لوزی', f: 'S = (d1 × d2) / 2', note: 'd1 و d2 قطرهای لوزی' },
      { cat: 'هندسه', name: 'مساحت متوازی‌الاضلاع', f: 'S = b × h', note: 'b قاعده و h ارتفاع نظیر آن' },
      { cat: 'هندسه', name: 'حجم مکعب', f: 'V = a^3', note: 'a طول یال مکعب' },
      { cat: 'هندسه', name: 'مساحت کل مکعب', f: 'S = 6a^2', note: 'شش وجه مربعی هم‌اندازه' },
      { cat: 'هندسه', name: 'حجم استوانه', f: 'V = π r^2 h', note: 'r شعاع قاعده و h ارتفاع' },
      { cat: 'هندسه', name: 'حجم مخروط', f: 'V = (1/3) π r^2 h', note: 'یک‌سوم حجم استوانهٔ هم‌قاعده و هم‌ارتفاع' },
      { cat: 'هندسه', name: 'حجم کره', f: 'V = (4/3) π r^3', note: 'r شعاع کره' },
      { cat: 'هندسه', name: 'مساحت سطح کره', f: 'S = 4 π r^2', note: 'r شعاع کره' },
      { cat: 'هندسه', name: 'قضیهٔ فیثاغورس', f: 'a^2 + b^2 = c^2', note: 'در مثلث قائم‌الزاویه؛ c وتر است' },
      { cat: 'هندسه', name: 'فاصلهٔ دو نقطه', f: 'd = sqrt((x2 - x1)^2 + (y2 - y1)^2)', note: 'فاصلهٔ نقاط (x1,y1) و (x2,y2)' },
      { cat: 'هندسه', name: 'مختصات وسط پاره‌خط', f: 'M = ((x1 + x2)/2 , (y1 + y2)/2)', note: 'نقطهٔ وسط دو سر پاره‌خط' },
      { cat: 'مثلثات', name: 'اتحاد فیثاغورسی', f: 'sin^2(x) + cos^2(x) = 1', note: 'برای هر زاویهٔ x برقرار است' },
      { cat: 'مثلثات', name: 'تعریف تانژانت', f: 'tan(x) = sin(x) / cos(x)', note: 'در جاهایی که cos(x) ≠ 0' },
      { cat: 'مثلثات', name: 'زاویه‌های متمم', f: 'sin(π/2 - x) = cos(x)', note: 'π/2 رادیان برابر ۹۰ درجه است' },
      { cat: 'مثلثات', name: 'قانون سینوس‌ها', f: 'a / sin(A) = b / sin(B) = c / sin(C)', note: 'در هر مثلث دلخواه' },
      { cat: 'مثلثات', name: 'قانون کسینوس‌ها', f: 'c^2 = a^2 + b^2 - 2ab·cos(C)', note: 'ضلع مقابل زاویهٔ C' },
      { cat: 'مثلثات', name: 'مساحت مثلث با دو ضلع و زاویه', f: 'S = (1/2) a b sin(C)', note: 'C زاویهٔ بین ضلع‌های a و b' },
      { cat: 'مثلثات', name: 'سینوس زاویهٔ دوبرابر', f: 'sin(2x) = 2 sin(x) cos(x)', note: 'اتحاد زاویهٔ دوبرابر' },
      { cat: 'مثلثات', name: 'کسینوس زاویهٔ دوبرابر', f: 'cos(2x) = cos^2(x) - sin^2(x)', note: '= 2cos^2(x) - 1 = 1 - 2sin^2(x)' },
      { cat: 'حساب دیفرانسیل', name: 'مشتق توان', f: 'd/dx (x^n) = n·x^(n-1)', note: 'قاعدهٔ توان' },
      { cat: 'حساب دیفرانسیل', name: 'مشتق سینوس', f: "d/dx sin(x) = cos(x)", note: 'x بر حسب رادیان' },
      { cat: 'حساب دیفرانسیل', name: 'مشتق کسینوس', f: "d/dx cos(x) = -sin(x)", note: 'x بر حسب رادیان' },
      { cat: 'حساب دیفرانسیل', name: 'مشتق تانژانت', f: "d/dx tan(x) = 1 / cos^2(x)", note: '= 1 + tan^2(x)' },
      { cat: 'حساب دیفرانسیل', name: 'مشتق نمایی', f: "d/dx e^x = e^x", note: 'مشتق تابع نمایی طبیعی' },
      { cat: 'حساب دیفرانسیل', name: 'مشتق لگاریتم طبیعی', f: "d/dx ln(x) = 1/x", note: 'برای x > 0' },
      { cat: 'حساب دیفرانسیل', name: 'قاعدهٔ ضرب مشتق', f: "(u·v)' = u'v + uv'", note: 'مشتق حاصل‌ضرب دو تابع' },
      { cat: 'حساب دیفرانسیل', name: 'قاعدهٔ زنجیره‌ای', f: "(f(g(x)))' = f'(g(x)) · g'(x)", note: 'مشتق تابع مرکب' },
      { cat: 'حساب دیفرانسیل', name: 'انتگرال توان', f: '∫ x^n dx = x^(n+1)/(n+1) + C', note: 'برای n ≠ -1' },
      { cat: 'حساب دیفرانسیل', name: 'انتگرال نمایی', f: '∫ e^x dx = e^x + C', note: 'C ثابت انتگرال‌گیری' },
      { cat: 'حساب دیفرانسیل', name: 'انتگرال یک‌دوم x', f: '∫ (1/x) dx = ln|x| + C', note: 'برای x ≠ 0' },
      { cat: 'حساب دیفرانسیل', name: 'انتگرال کسینوس', f: '∫ cos(x) dx = sin(x) + C', note: 'x بر حسب رادیان' },
      { cat: 'حساب دیفرانسیل', name: 'انتگرال سینوس', f: '∫ sin(x) dx = -cos(x) + C', note: 'x بر حسب رادیان' },
      { cat: 'آمار و احتمال', name: 'میانگین', f: 'میانگین = (مجموع داده‌ها) / تعداد داده‌ها', note: 'نماد: x̄ = Σx / n' },
      { cat: 'آمار و احتمال', name: 'واریانس جامعه', f: 'σ^2 = Σ(x - μ)^2 / N', note: 'μ میانگین و N تعداد داده‌ها' },
      { cat: 'آمار و احتمال', name: 'انحراف معیار', f: 'σ = sqrt(واریانس)', note: 'جذر واریانس' },
      { cat: 'آمار و احتمال', name: 'احتمال پیشامد', f: 'P(A) = تعداد حالت‌های مطلوب / تعداد کل حالت‌ها', note: 'وقتی همهٔ حالت‌ها هم‌احتمال‌اند' },
      { cat: 'آمار و احتمال', name: 'ترکیب', f: 'C(n,r) = n! / (r!(n-r)!)', note: 'انتخاب r چیز از n چیز بدون ترتیب' },
      { cat: 'آمار و احتمال', name: 'جایگشت', f: 'P(n,r) = n! / (n-r)!', note: 'انتخاب و چیدن r چیز از n چیز با ترتیب' },
      { cat: 'آمار و احتمال', name: 'احتمال شرطی', f: 'P(A|B) = P(A ∩ B) / P(B)', note: 'احتمال A به شرط رخ دادن B' },
      { cat: 'مالی', name: 'سود ساده', f: 'I = P × r × t', note: 'P اصل پول، r نرخ، t زمان' },
      { cat: 'مالی', name: 'سود مرکب', f: 'A = P(1 + r/n)^(n·t)', note: 'n تعداد دفعات محاسبهٔ سود در سال' },
      { cat: 'مالی', name: 'مبلغ تخفیف', f: 'تخفیف = قیمت × درصد تخفیف / 100', note: 'قیمت نهایی = قیمت − تخفیف' },
      { cat: 'مالی', name: 'قسط ماهانهٔ وام', f: 'M = P·r·(1+r)^n / ((1+r)^n - 1)', note: 'r نرخ ماهانه (نرخ سالانه ÷ ۱۲) و n تعداد ماه‌ها' }
    ];
    const cats = ['همه', ...Array.from(new Set(FORMULAS.map(f => f.cat)))];
    root.innerHTML = '<div class="xt-grid two xt-search">'
      + '<div class="sam-field" style="margin:0"><label for="xtFormulaSearch">جست‌وجوی فرمول</label><input id="xtFormulaSearch" type="search" placeholder="مثلاً: مساحت، مشتق، فیثاغورس..." autocomplete="off"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtFormulaCat">دسته‌بندی</label><select id="xtFormulaCat">'
      + cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('') + '</select></div></div>'
      + '<p class="xt-note" id="xtFormulaCount" style="margin:8px 0 4px"></p>'
      + '<div class="xt-list" id="xtFormulaList"></div>';
    const search = root.querySelector('#xtFormulaSearch');
    const catSel = root.querySelector('#xtFormulaCat');
    const list = root.querySelector('#xtFormulaList');
    const count = root.querySelector('#xtFormulaCount');
    function norm(s) { return String(s || '').toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); }
    function render() {
      const q = norm(search.value.trim()), cat = catSel.value;
      const items = FORMULAS.map((f, i) => ({ ...f, i })).filter(f => (cat === 'همه' || f.cat === cat) && (!q || norm(f.name + ' ' + f.f + ' ' + f.note + ' ' + f.cat).includes(q)));
      count.textContent = `${fa(items.length)} فرمول از ${fa(FORMULAS.length)} فرمول نمایش داده می‌شود. روی «کپی» بزن تا فرمول در کلیپ‌بورد ذخیره شود.`;
      if (!items.length) { list.innerHTML = '<div class="xt-empty">فرمولی با این عبارت پیدا نشد؛ کلمهٔ دیگری را امتحان کن.</div>'; return; }
      list.innerHTML = items.map(f => '<div class="xt-formula"><div style="flex:1;min-width:170px">'
        + `<strong>${escapeHtml(f.name)} <span class="xt-badge" style="font-size:.62rem">${escapeHtml(f.cat)}</span></strong>`
        + `<code>${escapeHtml(f.f)}</code><small>${escapeHtml(f.note)}</small></div>`
        + `<button type="button" class="sam-btn ghost xt-mini" data-copy="${f.i}">📋 کپی</button></div>`).join('');
    }
    list.addEventListener('click', e => {
      const btn = e.target.closest('[data-copy]');
      if (!btn) return;
      const f = FORMULAS[Number(btn.dataset.copy)];
      if (!f) return;
      copyText(`${f.name} (${f.cat}): ${f.f} — ${f.note}`, ok => {
        if (!ok) { ctx.toast('کپی نشد', 'دوباره تلاش کن'); return; }
        btn.textContent = 'کپی شد ✓';
        setTimeout(() => { if (btn.isConnected) btn.textContent = '📋 کپی'; }, 1300);
        ctx.use(); ctx.toast('فرمول کپی شد 📋', f.name);
      });
    });
    search.addEventListener('input', render);
    catSel.addEventListener('change', render);
    render();
  });

  /* ---------- سطح ۴: ماشین‌حساب تخفیف و درصد ---------- */
  X.registerTool('discount', (root, ctx) => {
    root.innerHTML = '<div class="xt-grid">'
      + '<div class="sam-field" style="margin:0"><label for="xtDiscPrice">قیمت اولیه</label><input id="xtDiscPrice" type="text" inputmode="decimal" value="500000"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtDiscPct">درصد تخفیف (٪)</label><input id="xtDiscPct" type="text" inputmode="decimal" value="20"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtDiscTax">مالیات یا هزینهٔ اضافه (٪)</label><input id="xtDiscTax" type="text" inputmode="decimal" value="9"></div></div>'
      + '<div class="xt-actions"><button type="button" class="sam-btn primary" id="xtDiscGo">حساب کن 🏷️</button>'
      + '<span class="xt-note" style="margin:0">درصدها را می‌توانی با ارقام فارسی هم وارد کنی.</span></div>'
      + '<div class="xt-out" id="xtDiscOut" aria-live="polite"></div>'
      + '<p class="xt-note">مالیات روی قیمت بعد از تخفیف محاسبه می‌شود؛ اگر مالیات نداری آن را صفر بگذار.</p>';
    const out = root.querySelector('#xtDiscOut');
    function calc() {
      const price = parseNum(root.querySelector('#xtDiscPrice').value);
      const pct = parseNum(root.querySelector('#xtDiscPct').value);
      const tax = parseNum(root.querySelector('#xtDiscTax').value || '0');
      if (!Number.isFinite(price) || price < 0) { showError(out, 'قیمت اولیه را به صورت عدد نامنفی وارد کن.'); return; }
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) { showError(out, 'درصد تخفیف باید بین ۰ تا ۱۰۰ باشد.'); return; }
      if (!Number.isFinite(tax) || tax < 0 || tax > 100) { showError(out, 'درصد مالیات باید بین ۰ تا ۱۰۰ باشد.'); return; }
      const discount = price * pct / 100;
      const afterDiscount = price - discount;
      const taxAmount = afterDiscount * tax / 100;
      const finalPrice = afterDiscount + taxAmount;
      showGood(out, '<h4>نتیجهٔ محاسبه</h4>'
        + '<div class="xt-kv">'
        + kv('قیمت اولیه', fmt(price, 2))
        + kv(`تخفیف (${fa(pct)}٪)`, fmt(discount, 2))
        + kv('قیمت بعد از تخفیف', fmt(afterDiscount, 2))
        + kv(`مالیات (${fa(tax)}٪)`, fmt(taxAmount, 2))
        + kv('قیمت نهایی', '<span style="color:#ffe58a;font-size:1.15rem">' + fmt(finalPrice, 2) + '</span>')
        + '</div>'
        + '<div class="xt-steps" style="margin-top:10px">'
        + `<div class="xt-step">۱) مبلغ تخفیف: ${fmt(price, 2)} × ${fa(pct)} ÷ ۱۰۰ = <b>${fmt(discount, 2)}</b></div>`
        + `<div class="xt-step">۲) قیمت پس از تخفیف: ${fmt(price, 2)} − ${fmt(discount, 2)} = <b>${fmt(afterDiscount, 2)}</b></div>`
        + `<div class="xt-step">۳) مالیات: ${fmt(afterDiscount, 2)} × ${fa(tax)} ÷ ۱۰۰ = <b>${fmt(taxAmount, 2)}</b></div>`
        + `<div class="xt-step">۴) قیمت نهایی: ${fmt(afterDiscount, 2)} + ${fmt(taxAmount, 2)} = <b>${fmt(finalPrice, 2)}</b></div>`
        + '</div>');
      ctx.use();
    }
    root.querySelector('#xtDiscGo').addEventListener('click', calc);
    root.querySelectorAll('input').forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); calc(); } }));
    calc();
  });

  /* ---------- سطح ۵: مقایسه‌گر و ساده‌ساز کسرها ---------- */
  X.registerTool('fractions', (root, ctx) => {
    root.innerHTML = '<div class="xt-grid two">'
      + '<div class="sam-field" style="margin:0"><label for="xtFracA">کسر اول</label><input id="xtFracA" type="text" dir="ltr" style="text-align:left" value="3/4" placeholder="مثلاً 3/4 یا 0.75"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtFracB">کسر دوم</label><input id="xtFracB" type="text" dir="ltr" style="text-align:left" value="5/7" placeholder="مثلاً 5/7 یا 0.7"></div></div>'
      + '<div class="xt-actions"><button type="button" class="sam-btn primary" id="xtFracGo">مقایسه و ساده‌سازی ½</button></div>'
      + '<div class="xt-out" id="xtFracOut" aria-live="polite"></div>'
      + '<p class="xt-note">ورودی‌ها می‌توانند کسر (مثل ۳/۴) یا عدد اعشاری (مثل ۰٫۷۵) باشند. کسرها خودکار ساده می‌شوند.</p>';
    const out = root.querySelector('#xtFracOut');
    function decimals(f) { const v = f.n / f.d; return String(Number(v.toPrecision(8))); }
    function calc() {
      const a = parseFraction(root.querySelector('#xtFracA').value);
      const b = parseFraction(root.querySelector('#xtFracB').value);
      if (!a || !b) { showError(out, 'هر دو ورودی باید کسر معتبر (مثل 3/4) یا عدد باشند؛ مخرج نمی‌تواند صفر باشد.'); return; }
      const left = a.n * b.d, right = b.n * a.d;
      const cmp = left > right ? '>' : left < right ? '<' : '=';
      const common = lcm(a.d, b.d);
      const aEq = a.n * (common / a.d), bEq = b.n * (common / b.d);
      const diff = Math.abs(a.n / a.d - b.n / b.d);
      showGood(out, '<h4>نتیجهٔ مقایسه</h4>'
        + `<span class="xt-big xt-ltr" style="text-align:center">${escapeHtml(fracText(a))} ${cmp} ${escapeHtml(fracText(b))}</span>`
        + '<div class="xt-kv">'
        + kv('کسر اول (ساده‌شده)', `<span class="xt-ltr">${escapeHtml(fracText(a))}</span> = ${escapeHtml(toMixed(a))}`)
        + kv('اعشاری اول', `<span class="xt-ltr">${escapeHtml(decimals(a))}</span>`)
        + kv('کسر دوم (ساده‌شده)', `<span class="xt-ltr">${escapeHtml(fracText(b))}</span> = ${escapeHtml(toMixed(b))}`)
        + kv('اعشاری دوم', `<span class="xt-ltr">${escapeHtml(decimals(b))}</span>`)
        + kv('اختلاف دو کسر', fmt(diff, 6))
        + '</div>'
        + '<div class="xt-steps" style="margin-top:10px">'
        + `<div class="xt-step">۱) مقایسه با ضرب ضربدری: ${fa(a.n)}×${fa(b.d)} = <b>${fa(left)}</b> و ${fa(b.n)}×${fa(a.d)} = <b>${fa(right)}</b> ← پس کسر ${cmp === '>' ? 'اول بزرگ‌تر' : cmp === '<' ? 'دوم بزرگ‌تر' : 'دو کسر برابرند'}.</div>`
        + `<div class="xt-step">۲) مخرج مشترک (کمترین): ${fa(common)} ← کسرها می‌شوند <span class="xt-ltr">${fa(aEq)}/${fa(common)}</span> و <span class="xt-ltr">${fa(bEq)}/${fa(common)}</span>.</div>`
        + `<div class="xt-step">۳) ساده‌شده: کسر اول <span class="xt-ltr">${escapeHtml(fracText(a))}</span> و کسر دوم <span class="xt-ltr">${escapeHtml(fracText(b))}</span>.</div>`
        + '</div>');
      ctx.use();
    }
    root.querySelector('#xtFracGo').addEventListener('click', calc);
    root.querySelectorAll('input').forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); calc(); } }));
    calc();
  });

  /* ---------- سطح ۶: حل‌کنندهٔ مثلث قائم‌الزاویه ---------- */
  X.registerTool('triangle', (root, ctx) => {
    root.innerHTML = '<p class="xt-note" style="margin-top:0">دو ضلع را وارد کن و ضلع سوم را خالی بگذار (یا هر سه را وارد کن تا بررسی شوند). ضلع c وتر (مقابل زاویهٔ ۹۰ درجه) است.</p>'
      + '<div class="xt-grid">'
      + '<div class="sam-field" style="margin:0"><label for="xtTriA">ضلع a (مقابل زاویهٔ A)</label><input id="xtTriA" type="text" inputmode="decimal" value="3" placeholder="خالی = مجهول"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtTriB">ضلع b (مقابل زاویهٔ B)</label><input id="xtTriB" type="text" inputmode="decimal" value="4" placeholder="خالی = مجهول"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtTriC">وتر c</label><input id="xtTriC" type="text" inputmode="decimal" value="" placeholder="خالی = مجهول"></div></div>'
      + '<div class="xt-actions"><button type="button" class="sam-btn primary" id="xtTriGo">حل مثلث 📐</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-tri="3,4,">۳ و ۴ ← وتر</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-tri="5,12,">۵ و ۱۲ ← وتر</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-tri="6,,10">ضلع و وتر ۶ و ۱۰</button></div>'
      + '<div class="xt-out" id="xtTriOut" aria-live="polite"></div>';
    const out = root.querySelector('#xtTriOut');
    const A = root.querySelector('#xtTriA'), B = root.querySelector('#xtTriB'), C = root.querySelector('#xtTriC');
    const read = inp => { const s = inp.value.trim(); if (!s) return null; const v = parseNum(s); return Number.isFinite(v) ? v : NaN; };
    function calc() {
      let a = read(A), b = read(B), c = read(C);
      if ([a, b, c].some(v => v !== null && (!(v > 0)))) { showError(out, 'ضلع‌ها باید عددهای مثبت باشند؛ کادر مجهول را خالی بگذار.'); return; }
      const filled = [a, b, c].filter(v => v !== null).length;
      if (filled < 2) { showError(out, 'حداقل دو ضلع را وارد کن تا ضلع سوم پیدا شود.'); return; }
      let used = '';
      if (filled === 2) {
        if (a === null) { if (c <= b) { showError(out, 'وتر باید از هر ضلع دیگر بزرگ‌تر باشد.'); return; } a = Math.sqrt(c * c - b * b); used = 'a = sqrt(c² − b²)'; }
        else if (b === null) { if (c <= a) { showError(out, 'وتر باید از هر ضلع دیگر بزرگ‌تر باشد.'); return; } b = Math.sqrt(c * c - a * a); used = 'b = sqrt(c² − a²)'; }
        else { c = Math.sqrt(a * a + b * b); used = 'c = sqrt(a² + b²)'; }
      } else {
        if (Math.abs(c * c - (a * a + b * b)) > 1e-6 * Math.max(1, c * c)) { showError(out, 'این سه عدد با قضیهٔ فیثاغورس (a² + b² = c²) سازگار نیستند؛ c باید وتر باشد.'); return; }
        used = 'c² = a² + b² (بررسی شد ✓)';
      }
      const area = a * b / 2;
      const perimeter = a + b + c;
      const angleA = Math.atan2(a, b) * 180 / Math.PI;
      const angleB = 90 - angleA;
      const heightC = a * b / c;
      showGood(out, '<h4>مثلث قائم‌الزاویه حل شد</h4>'
        + '<div class="xt-kv">'
        + kv('ضلع a', fmt(a, 4)) + kv('ضلع b', fmt(b, 4)) + kv('وتر c', fmt(c, 4))
        + kv('مساحت', fmt(area, 4)) + kv('محیط', fmt(perimeter, 4))
        + kv('زاویهٔ A', fmt(angleA, 2) + '°') + kv('زاویهٔ B', fmt(angleB, 2) + '°')
        + kv('ارتفاع وارد بر وتر', fmt(heightC, 4))
        + '</div>'
        + '<div class="xt-steps" style="margin-top:10px">'
        + `<div class="xt-step">۱) رابطهٔ فیثاغورس: ${escapeHtml(used)} ← <span class="xt-ltr">a=${fmt(a, 4)} , b=${fmt(b, 4)} , c=${fmt(c, 4)}</span></div>`
        + `<div class="xt-step">۲) مساحت = (a × b) ÷ ۲ = (${fmt(a, 4)} × ${fmt(b, 4)}) ÷ ۲ = <b>${fmt(area, 4)}</b></div>`
        + `<div class="xt-step">۳) محیط = a + b + c = <b>${fmt(perimeter, 4)}</b></div>`
        + `<div class="xt-step">۴) زاویه‌ها: tan(A) = a ÷ b ← A ≈ <b>${fmt(angleA, 2)}°</b> و B = ۹۰° − A ≈ <b>${fmt(angleB, 2)}°</b></div>`
        + '</div>');
      ctx.use();
    }
    root.querySelector('#xtTriGo').addEventListener('click', calc);
    [A, B, C].forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); calc(); } }));
    $$(root, '[data-tri]').forEach(btn => btn.addEventListener('click', () => {
      const [x, y, z] = btn.dataset.tri.split(',');
      A.value = x; B.value = y; C.value = z; calc();
    }));
    calc();
  });

  /* ---------- سطح ۷: آمارگان ---------- */
  X.registerTool('stats', (root, ctx) => {
    root.innerHTML = '<div class=\"sam-field\"><label for=\"xtStatsNums\">داده‌ها را با فاصله یا ویرگول جدا کن</label>'
      + '<textarea id=\"xtStatsNums\" rows=\"3\" dir=\"ltr\" style=\"text-align:left\" placeholder=\"مثلاً: 12, 15, 15, 18, 20\">12, 15, 15, 18, 20</textarea></div>'
      + '<div class=\"xt-actions\"><button type=\"button\" class=\"sam-btn primary\" id=\"xtStatsGo\">تحلیل آماری 📊</button>'
      + '<button type=\"button\" class=\"sam-btn ghost xt-mini\" data-nums=\"2, 4, 4, 4, 5, 5, 7, 9\">نمونهٔ کلاس</button>'
      + '<button type=\"button\" class=\"sam-btn ghost xt-mini\" data-nums=\"10, 12, 12, 13, 14, 16, 18, 20, 25, 30\">نمونهٔ نمرات</button></div>'
      + '<div class=\"xt-out\" id=\"xtStatsOut\" aria-live=\"polite\"></div>'
      + '<p class=\"xt-note\">میانگین، میانه، مُد (نما)، دامنه، واریانس و انحراف معیار (هم برای جامعه و هم برای نمونه) محاسبه می‌شود. اعداد منفی و اعشاری هم پذیرفته می‌شوند.</p>';
    const input = root.querySelector('#xtStatsNums');
    const out = root.querySelector('#xtStatsOut');
    function calc() {
      const parts = toEn(input.value).split(/[\s,،;؛]+/).filter(Boolean);
      const nums = parts.map(p => Number(p.replace(/٫/g, '.')));
      if (!parts.length || nums.some(v => !Number.isFinite(v))) { showError(out, 'فقط عدد وارد کن؛ داده‌ها را با فاصله یا ویرگول از هم جدا کن.'); return; }
      if (nums.length > 5000) { showError(out, 'برای نمایش بهتر حداکثر ۵۰۰۰ داده وارد کن.'); return; }
      const n = nums.length;
      const sorted = [...nums].sort((x, y) => x - y);
      const sum = nums.reduce((s, v) => s + v, 0);
      const mean = sum / n;
      const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
      const freq = new Map();
      nums.forEach(v => freq.set(v, (freq.get(v) || 0) + 1));
      const maxFreq = Math.max(...freq.values());
      const modes = maxFreq > 1 ? [...freq.entries()].filter(([, c]) => c === maxFreq).map(([v]) => v) : [];
      const sq = nums.reduce((s, v) => s + (v - mean) * (v - mean), 0);
      const varPop = sq / n;
      const varSample = n > 1 ? sq / (n - 1) : null;
      const q = p => { const idx = (n - 1) * p, lo = Math.floor(idx), hi = Math.ceil(idx); return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo); };
      const range = sorted[n - 1] - sorted[0];
      showGood(out, '<h4>خلاصهٔ آماری ' + ltr(`(${n} داده)`) + '</h4>'
        + '<div class=\"xt-kv\">'
        + kv('تعداد داده‌ها (n)', fa(n))
        + kv('مجموع (Σx)', fmt(sum, 4))
        + kv('میانگین (x̄)', fmt(mean, 4))
        + kv('میانه (Median)', fmt(median, 4))
        + kv('مُد / نما (Mode)', modes.length ? (modes.length > 6 ? fmt(modes[0], 4) + ' و ' + fa(modes.length) + ' مقدار دیگر' : modes.map(v => fmt(v, 4)).join('، ')) : 'ندارد (همه یک‌بار تکرار شده‌اند)')
        + kv('کمینه / بیشینه', fmt(sorted[0], 4) + ' / ' + fmt(sorted[n - 1], 4))
        + kv('دامنه (Range)', fmt(range, 4))
        + kv('چارک اول (Q1)', fmt(q(0.25), 4))
        + kv('چارک سوم (Q3)', fmt(q(0.75), 4))
        + kv('واریانس جامعه (σ²)', fmt(varPop, 4))
        + kv('انحراف معیار جامعه (σ)', fmt(Math.sqrt(varPop), 4))
        + kv('واریانس نمونه (s²)', varSample === null ? 'حداقل ۲ داده لازم است' : fmt(varSample, 4))
        + kv('انحراف معیار نمونه (s)', varSample === null ? '—' : fmt(Math.sqrt(varSample), 4))
        + '</div>'
        + '<div class=\"xt-steps\" style=\"margin-top:10px\">'
        + `<div class=\"xt-step\">۱) میانگین = مجموع ÷ تعداد = ${fmt(sum, 4)} ÷ ${fa(n)} = <b>${fmt(mean, 4)}</b></div>`
        + `<div class=\"xt-step\">۲) مُد مقداری است که بیشترین تکرار را دارد؛ بیشترین تکرار در این داده‌ها ${fa(maxFreq)} بار است.</div>`
        + `<div class=\"xt-step\">۳) واریانس جامعه = Σ(x − x̄)² ÷ n = ${fmt(sq, 4)} ÷ ${fa(n)} = <b>${fmt(varPop, 4)}</b> ← σ = <b>${fmt(Math.sqrt(varPop), 4)}</b></div>`
        + '</div>');
      ctx.use();
    }
    root.querySelector('#xtStatsGo').addEventListener('click', calc);
    $$(root, '[data-nums]').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.nums; calc(); }));
    calc();
  });

  /* ---------- سطح ۸: ترکیبیات ---------- */
  X.registerTool('combinatorics', (root, ctx) => {
    const factBig = n => { let r = 1n; for (let k = 2n; k <= BigInt(n); k++) r *= k; return r; };
    const permBig = (n, r) => { let res = 1n; for (let k = 0; k < r; k++) res *= BigInt(n - k); return res; };
    const combBig = (n, r) => {
      r = Math.min(r, n - r);
      let res = 1n;
      for (let k = 1; k <= r; k++) res = res * BigInt(n - r + k) / BigInt(k);
      return res;
    };
    const bigFa = b => fa(b.toString());
    root.innerHTML = '<div class="sam-field"><label for="xtCombMode">نوع محاسبه</label><select id="xtCombMode">'
      + '<option value="comb">ترکیب C(n,r) — بدون ترتیب</option><option value="perm">جایگشت P(n,r) — با ترتیب</option>'
      + '<option value="fact">فاکتوریل n!</option><option value="comb-rep">ترکیب با تکرار C(n+r−1, r)</option><option value="perm-rep">جایگشت با تکرار n^r</option></select></div>'
      + '<div class="xt-grid two"><div class="sam-field" style="margin:0"><label for="xtCombN">n (تعداد کل)</label><input id="xtCombN" type="text" inputmode="numeric" value="10"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtCombR">r (تعداد انتخابی)</label><input id="xtCombR" type="text" inputmode="numeric" value="3"></div></div>'
      + '<div class="xt-actions"><button type="button" class="sam-btn primary" id="xtCombGo">محاسبه 🎲</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-cb="comb,10,3">C(۱۰,۳)</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-cb="perm,5,3">P(۵,۳)</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-cb="fact,6,0">۶!</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-cb="comb-rep,5,3">انتخاب با تکرار</button></div>'
      + '<div class="xt-out" id="xtCombOut" aria-live="polite"></div>'
      + '<p class="xt-note">محاسبه با دقت کامل (BigInt) انجام می‌شود؛ حتی ترکیب‌های بزرگ هم بدون خطای گرد کردن نمایش داده می‌شوند.</p>';
    const modeSel = root.querySelector('#xtCombMode'), nInp = root.querySelector('#xtCombN'), rInp = root.querySelector('#xtCombR'), out = root.querySelector('#xtCombOut');
    const rField = rInp.closest('.sam-field');
    function syncR() { const m = modeSel.value; rField.style.opacity = (m === 'fact') ? '.45' : '1'; rInp.disabled = m === 'fact'; }
    function calc() {
      const mode = modeSel.value;
      const n = parseNum(nInp.value), r = parseNum(rInp.value);
      if (!Number.isInteger(n) || n < 0 || n > 5000) { showError(out, 'n باید عدد صحیح بین ۰ تا 5000 باشد.'); return; }
      if (mode !== 'fact' && (!Number.isInteger(r) || r < 0)) { showError(out, 'r باید عدد صحیح نامنفی باشد.'); return; }
      try {
        let rows = '', steps = '', title = '';
        if (mode === 'fact') {
          if (n > 2000) { showError(out, 'فاکتوریل تا ۲۰۰۰ پشتیبانی می‌شود.'); return; }
          const v = factBig(n);
          rows = kv(`n! برای n = ${fa(n)}`, ltr(v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')));
          steps = `<div class="xt-step">۱) n! یعنی حاصل‌ضرب همهٔ عددهای صحیح از ۱ تا n: ${fa(n)}! = 1×2×...×${fa(n)}.</div>`
            + (n <= 10 ? `<div class="xt-step">۲) محاسبهٔ گام‌به‌گام: ${Array.from({ length: n }, (_, i) => fa(i + 1)).join(' × ') || '۱'} = <b>${bigFa(v)}</b></div>` : '');
          title = 'فاکتوریل';
        } else if (mode === 'comb') {
          if (r > n) { showError(out, 'در ترکیب باید r ≤ n باشد.'); return; }
          const v = combBig(n, r);
          rows = kv(`C(${fa(n)}, ${fa(r)})`, bigFa(v));
          steps = `<div class="xt-step">۱) فرمول ترکیب: C(n,r) = n! ÷ (r! × (n−r)!)</div>`
            + `<div class="xt-step">۲) C(${fa(n)},${fa(r)}) = ${fa(n)}! ÷ (${fa(r)}! × ${fa(n - r)}!) = <b>${bigFa(v)}</b></div>`
            + `<div class="xt-step">۳) تفسیر: تعداد راه‌های انتخاب ${fa(r)} چیز از ${fa(n)} چیز، بدون توجه به ترتیب.</div>`;
          title = 'ترکیب';
        } else if (mode === 'perm') {
          if (r > n) { showError(out, 'در جایگشت باید r ≤ n باشد.'); return; }
          const v = permBig(n, r);
          rows = kv(`P(${fa(n)}, ${fa(r)})`, bigFa(v));
          steps = `<div class="xt-step">۱) فرمول جایگشت: P(n,r) = n! ÷ (n−r)!</div>`
            + `<div class="xt-step">۲) P(${fa(n)},${fa(r)}) = ${fa(n)} × ${fa(n - 1)} × ... (${fa(r)} عامل) = <b>${bigFa(v)}</b></div>`
            + `<div class="xt-step">۳) تفسیر: تعداد راه‌های انتخاب و چیدن ${fa(r)} چیز از ${fa(n)} چیز، با در نظر گرفتن ترتیب.</div>`;
          title = 'جایگشت';
        } else if (mode === 'comb-rep') {
          if (n === 0 && r > 0) { showError(out, 'برای ترکیب با تکرار، n باید حداقل ۱ باشد.'); return; }
          const v = combBig(n + r - 1, r);
          rows = kv(`C(${fa(n)} + ${fa(r)} − ۱, ${fa(r)})`, bigFa(v));
          steps = `<div class="xt-step">۱) انتخاب ${fa(r)} چیز از ${fa(n)} نوع با اجازهٔ تکرار و بدون ترتیب: C(n+r−1, r) = C(${fa(n + r - 1)}, ${fa(r)}).</div>`
            + `<div class="xt-step">۲) نتیجه: <b>${bigFa(v)}</b></div>`;
          title = 'ترکیب با تکرار';
        } else {
          const v = BigInt(n) ** BigInt(r);
          rows = kv(`${fa(n)}^${fa(r)}`, bigFa(v));
          steps = `<div class="xt-step">۱) هر جایگاه ${fa(r)} گزینه انتخاب از میان ${fa(n)} حالت دارد؛ پس تعداد کل حالت‌ها ${fa(n)}^${fa(r)} است.</div>`
            + `<div class="xt-step">۲) نتیجه: <b>${bigFa(v)}</b></div>`;
          title = 'جایگشت با تکرار';
        }
        showGood(out, `<h4>${title}</h4><div class="xt-kv">${rows}</div><div class="xt-steps" style="margin-top:10px">${steps}</div>`);
        ctx.use();
      } catch (err) { showError(out, err.message || 'محاسبه ممکن نشد.'); }
    }
    modeSel.addEventListener('change', syncR);
    root.querySelector('#xtCombGo').addEventListener('click', calc);
    [nInp, rInp].forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); calc(); } }));
    $$(root, '[data-cb]').forEach(b => b.addEventListener('click', () => { const [m, n, r] = b.dataset.cb.split(','); modeSel.value = m; nInp.value = n; rInp.value = r || 0; syncR(); calc(); }));
    syncR(); calc();
  });

  /* ---------- سطح ۹: مبدل تاریخ جلالی / میلادی ---------- */
  X.registerTool('dateconv', (root, ctx) => {
    const monthOpts = (names) => names.map((n, i) => `<option value="${i + 1}">${escapeHtml(n)}</option>`).join('');
    root.innerHTML = '<div class="xt-out good" id="xtDateToday" style="margin-top:0"></div>'
      + '<div class="xt-grid two" style="margin-top:10px">'
      + '<div class="xt-box"><strong style="display:block;margin-bottom:8px;color:#fff">☀️ جلالی ← میلادی</strong>'
      + '<div class="xt-grid three" style="margin:0 0 8px"><div class="sam-field" style="margin:0"><label for="xtJY">سال</label><input id="xtJY" type="text" inputmode="numeric"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtJM">ماه</label><select id="xtJM">' + monthOpts(J_MONTHS) + '</select></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtJD">روز</label><input id="xtJD" type="text" inputmode="numeric"></div></div>'
      + '<button type="button" class="sam-btn primary xt-mini" id="xtJ2G">تبدیل به میلادی</button>'
      + '<div class="xt-out" id="xtJOut" style="margin-top:8px" aria-live="polite"></div></div>'
      + '<div class="xt-box"><strong style="display:block;margin-bottom:8px;color:#fff">🌍 میلادی ← جلالی</strong>'
      + '<div class="xt-grid three" style="margin:0 0 8px"><div class="sam-field" style="margin:0"><label for="xtGY">سال</label><input id="xtGY" type="text" inputmode="numeric"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtGM">ماه</label><select id="xtGM">' + monthOpts(G_MONTHS) + '</select></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtGD">روز</label><input id="xtGD" type="text" inputmode="numeric"></div></div>'
      + '<button type="button" class="sam-btn primary xt-mini" id="xtG2J">تبدیل به جلالی</button>'
      + '<div class="xt-out" id="xtGOut" style="margin-top:8px" aria-live="polite"></div></div></div>'
      + '<p class="xt-note">تبدیل بر اساس الگوریتم استاندارد تقویم جلالی (بازهٔ سال‌های ۱ تا ۳۱۷۷ جلالی / ۶۲۲ تا ۳۱۷۷ میلادی) است؛ سال کبیسه و طول ماه‌ها خودکار بررسی می‌شوند.</p>';
    const tj = jalaliOfToday(), tg = todayGregorian();
    root.querySelector('#xtDateToday').innerHTML = `<h4>امروز به وقت تهران</h4><div class="xt-kv">`
      + kv('تاریخ جلالی', `${weekdayOfJdn(j2d(tj.jy, tj.jm, tj.jd))} ${fa(tj.jd)} ${escapeHtml(J_MONTHS[tj.jm - 1])} ${fa(tj.jy)}`)
      + kv('تاریخ میلادی', `${fa(tg.gy)}-${pad2(tg.gm)}-${pad2(tg.gd)}`)
      + kv('کد یکپارچه (JDN)', fa(j2d(tj.jy, tj.jm, tj.jd)))
      + '</div>';
    const jy = root.querySelector('#xtJY'), jm = root.querySelector('#xtJM'), jd = root.querySelector('#xtJD'), jOut = root.querySelector('#xtJOut');
    const gy = root.querySelector('#xtGY'), gm = root.querySelector('#xtGM'), gd = root.querySelector('#xtGD'), gOut = root.querySelector('#xtGOut');
    jy.value = tj.jy; jm.value = tj.jm; jd.value = tj.jd;
    gy.value = tg.gy; gm.value = tg.gm; gd.value = tg.gd;
    root.querySelector('#xtJ2G').addEventListener('click', () => {
      try {
        const y = parseNum(jy.value), m = Number(jm.value), d = parseNum(jd.value);
        if (!Number.isInteger(y) || !Number.isInteger(d)) throw new Error('سال و روز باید عدد صحیح باشند.');
        const g = jalaliToGregorian(y, m, d);
        const wd = weekdayOfJdn(j2d(y, m, d));
        showGood(jOut, `<h4>نتیجه</h4><div class="xt-kv">`
          + kv('جلالی', `${fa(d)} ${escapeHtml(J_MONTHS[m - 1])} ${fa(y)} (${wd})`)
          + kv('میلادی', `<span class="xt-ltr">${g.gy}-${pad2(g.gm)}-${pad2(g.gd)}</span>`)
          + kv('میلادی (نام ماه)', `${fa(g.gd)} ${escapeHtml(G_MONTHS[g.gm - 1])} ${fa(g.gy)}`)
          + '</div>');
        ctx.use();
      } catch (err) { showError(jOut, err.message || 'تاریخ معتبر نیست.'); }
    });
    root.querySelector('#xtG2J').addEventListener('click', () => {
      try {
        const y = parseNum(gy.value), m = Number(gm.value), d = parseNum(gd.value);
        if (!Number.isInteger(y) || !Number.isInteger(d)) throw new Error('سال و روز باید عدد صحیح باشند.');
        const j = gregorianToJalali(y, m, d);
        const wd = weekdayOfJdn(g2d(y, m, d));
        showGood(gOut, `<h4>نتیجه</h4><div class="xt-kv">`
          + kv('میلادی', `<span class="xt-ltr">${y}-${pad2(m)}-${pad2(d)}</span>`)
          + kv('جلالی', `${fa(j.jd)} ${escapeHtml(J_MONTHS[j.jm - 1])} ${fa(j.jy)} (${wd})`)
          + kv('سال کبیسهٔ جلالی؟', isJLeap(j.jy) ? 'بله' : 'خیر')
          + '</div>');
        ctx.use();
      } catch (err) { showError(gOut, err.message || 'تاریخ معتبر نیست.'); }
    });
  });

  /* ---------- سطح ۱۰: سن و فاصلهٔ تاریخ ---------- */
  X.registerTool('agecalc', (root, ctx) => {
    const monthOpts = J_MONTHS.map((n, i) => `<option value="${i + 1}">${escapeHtml(n)}</option>`).join('');
    root.innerHTML = '<div class="xt-grid two">'
      + '<div class="xt-box"><strong style="display:block;margin-bottom:8px;color:#fff">🎂 تاریخ تولد (جلالی)</strong>'
      + '<div class="xt-grid three" style="margin:0"><div class="sam-field" style="margin:0"><label for="xtAgeBY">سال</label><input id="xtAgeBY" type="text" inputmode="numeric" value="1385"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtAgeBM">ماه</label><select id="xtAgeBM">' + monthOpts + '</select></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtAgeBD">روز</label><input id="xtAgeBD" type="text" inputmode="numeric" value="15"></div></div></div>'
      + '<div class="xt-box"><strong style="display:block;margin-bottom:8px;color:#fff">📅 تاریخ مرجع (جلالی)</strong>'
      + '<div class="xt-grid three" style="margin:0"><div class="sam-field" style="margin:0"><label for="xtAgeRY">سال</label><input id="xtAgeRY" type="text" inputmode="numeric"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtAgeRM">ماه</label><select id="xtAgeRM">' + monthOpts + '</select></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtAgeRD">روز</label><input id="xtAgeRD" type="text" inputmode="numeric"></div></div></div></div>'
      + '<div class="xt-actions"><button type="button" class="sam-btn primary" id="xtAgeGo">محاسبهٔ سن ⏳</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" id="xtAgeToday">مرجع = امروز</button></div>'
      + '<div class="xt-out" id="xtAgeOut" aria-live="polite"></div>'
      + '<p class="xt-note">تاریخ مرجع به‌صورت پیش‌فرض امروزِ تهران است. می‌توانی تاریخ دیگری را هم وارد کنی (مثلاً برای محاسبهٔ فاصلهٔ دو رویداد).</p>';
    const bY = root.querySelector('#xtAgeBY'), bM = root.querySelector('#xtAgeBM'), bD = root.querySelector('#xtAgeBD');
    const rY = root.querySelector('#xtAgeRY'), rM = root.querySelector('#xtAgeRM'), rD = root.querySelector('#xtAgeRD');
    const out = root.querySelector('#xtAgeOut');
    function setRefToday() { const t = jalaliOfToday(); rY.value = t.jy; rM.value = t.jm; rD.value = t.jd; }
    function readDate(yEl, mEl, dEl, label) {
      const y = parseNum(yEl.value), m = Number(mEl.value), d = parseNum(dEl.value);
      if (!Number.isInteger(y) || !Number.isInteger(d)) throw new Error(`${label}: سال و روز باید عدد صحیح باشند.`);
      if (y < 1 || y > 3177 || m < 1 || m > 12 || d < 1 || d > jMonthLen(y, m)) throw new Error(`${label}: چنین تاریخی در تقویم جلالی وجود ندارد.`);
      return { y, m, d, jdn: j2d(y, m, d) };
    }
    function calc(award) {
      try {
        const birth = readDate(bY, bM, bD, 'تاریخ تولد');
        const ref = readDate(rY, rM, rD, 'تاریخ مرجع');
        if (birth.jdn > ref.jdn) throw new Error('تاریخ تولد بعد از تاریخ مرجع است؛ لطفاً تاریخ‌ها را جابه‌جا کن.');
        const days = ref.jdn - birth.jdn;
        let years = ref.y - birth.y, months = ref.m - birth.m, ddays = ref.d - birth.d;
        if (ddays < 0) {
          months -= 1;
          const pm = ref.m === 1 ? 12 : ref.m - 1;
          const py = ref.m === 1 ? ref.y - 1 : ref.y;
          ddays += jMonthLen(py, pm);
        }
        if (months < 0) { years -= 1; months += 12; }
        // تولد بعدی
        let nbY = ref.y, nbM = birth.m, nbD = birth.d;
        const maxD = jMonthLen(nbY, nbM);
        const clampedD = Math.min(nbD, maxD);
        let nextJdn = j2d(nbY, nbM, clampedD);
        let note = '';
        if (nbM === 12 && nbD === 30 && maxD === 29) note = ' (زادروز ۳۰ اسفند در سال غیرکبیسه روی ۲۹ اسفند تنظیم شد.)';
        if (nextJdn < ref.jdn) {
          nbY += 1;
          const md2 = jMonthLen(nbY, nbM);
          nextJdn = j2d(nbY, nbM, Math.min(nbD, md2));
          if (nbM === 12 && nbD === 30 && md2 === 29) note = ' (زادروز ۳۰ اسفند در سال غیرکبیسه روی ۲۹ اسفند تنظیم شد.)';
        }
        const untilNext = nextJdn - ref.jdn;
        const totalWeeks = Math.floor(days / 7), remDays = days % 7;
        const fmtDate = x => `${weekdayOfJdn(x.jdn)} ${fa(x.d)} ${escapeHtml(J_MONTHS[x.m - 1])} ${fa(x.y)}`;
        showGood(out, '<h4>نتیجه</h4><div class="xt-kv">'
          + kv('تاریخ تولد', fmtDate(birth))
          + kv('تاریخ مرجع', fmtDate(ref))
          + kv('سن دقیق', `<span style="color:#ffe58a">${fa(years)} سال و ${fa(months)} ماه و ${fa(ddays)} روز</span>`)
          + kv('بر حسب ماه', `${fa(years * 12 + months)} ماه و ${fa(ddays)} روز`)
          + kv('کل روزها', fa(days) + ' روز')
          + kv('معادل هفته', `${fa(totalWeeks)} هفته و ${fa(remDays)} روز`)
          + kv('معادل ساعت', fa(days * 24) + ' ساعت')
          + kv('تا تولد بعدی', untilNext === 0 ? '🎉 امروز تولد است! تولدت مبارک!' : `${fa(untilNext)} روز دیگر (${fa(nbY)}/${pad2(nbM)}/${pad2(Math.min(birth.d, jMonthLen(nbY, nbM)))})${note}`)
          + '</div>'
          + '<div class="xt-steps" style="margin-top:10px"><div class="xt-step">۱) فاصلهٔ کل روزها از شمارهٔ روز مطلق: ' + ltr(`${ref.jdn} − ${birth.jdn} = ${days}`) + ' روز.</div>'
          + `<div class="xt-step">۲) تبدیل به سال و ماه شمسی: ${fa(years)} سال، ${fa(months)} ماه و ${fa(ddays)} روز.</div></div>`);
        if (award) ctx.use();
      } catch (err) { showError(out, err.message || 'محاسبه ممکن نشد.'); }
    }
    root.querySelector('#xtAgeGo').addEventListener('click', () => calc(true));
    root.querySelector('#xtAgeToday').addEventListener('click', () => { setRefToday(); calc(true); });
    setRefToday();
    calc(false);
  });

  /* ---------- سطح ۱۱: قسط و سود وام ---------- */
  X.registerTool('loan', (root, ctx) => {
    root.innerHTML = '<div class="xt-grid">'
      + '<div class="sam-field" style="margin:0"><label for="xtLoanP">مبلغ وام</label><input id="xtLoanP" type="text" inputmode="decimal" value="100000000"></div>'
      + '<div class="xt-grid two" style="margin:0"><div class="sam-field" style="margin:0"><label for="xtLoanR">نرخ سود سالانه (٪)</label><input id="xtLoanR" type="text" inputmode="decimal" value="23"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtLoanN">مدت بازپرداخت (ماه)</label><input id="xtLoanN" type="text" inputmode="numeric" value="36"></div></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtLoanMethod">روش محاسبه</label><select id="xtLoanMethod">'
      + '<option value="annuity">اقساط مساوی ماهانه (فرمول رایج بانکی / وام استهلاکی)</option>'
      + '<option value="simple">سود سادهٔ کل + تقسیم مساوی بر تعداد ماه‌ها</option></select></div></div>'
      + '<div class="xt-actions"><button type="button" class="sam-btn primary" id="xtLoanGo">محاسبهٔ قسط 💳</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-loan="50000000,18,24">۵۰ میلیون، ۱۸٪، ۲۴ ماه</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-loan="200000000,23,60">۲۰۰ میلیون، ۲۳٪، ۶۰ ماه</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-loan="12000000,0,12">قرض بدون سود</button></div>'
      + '<div class="xt-out" id="xtLoanOut" aria-live="polite"></div>'
      + '<p class="xt-note">اعداد به تومان محاسبه می‌شوند. فرمول وام استهلاکی فرض می‌کند سود در هر ماه روی ماندهٔ بدهی حساب می‌شود؛ ممکن است ارقام دقیق بانک‌ها کمی متفاوت باشد.</p>';
    const out = root.querySelector('#xtLoanOut');
    function calc(award) {
      const P = parseNum(root.querySelector('#xtLoanP').value);
      const annual = parseNum(root.querySelector('#xtLoanR').value);
      const n = parseNum(root.querySelector('#xtLoanN').value);
      const method = root.querySelector('#xtLoanMethod').value;
      if (!Number.isFinite(P) || P <= 0) { showError(out, 'مبلغ وام باید عددی مثبت باشد.'); return; }
      if (!Number.isFinite(annual) || annual < 0 || annual > 200) { showError(out, 'نرخ سود سالانه باید بین ۰ تا ۲۰۰ درصد باشد.'); return; }
      if (!Number.isInteger(n) || n < 1 || n > 600) { showError(out, 'مدت بازپرداخت باید عدد صحیح بین ۱ تا ۶۰۰ ماه باشد.'); return; }
      const i = annual / 100 / 12;
      let payment, total, interest, steps = '', table = '';
      if (method === 'simple') {
        interest = P * (annual / 100) * (n / 12);
        total = P + interest;
        payment = total / n;
        steps = `<div class="xt-step">۱) سود ساده = مبلغ × نرخ سالانه × مدت (سال) = ${fmt(P)} × ${fa(annual)}٪ × (${fa(n)}÷۱۲) = <b>${fmt(interest)}</b></div>`
          + `<div class="xt-step">۲) مبلغ کل بازپرداخت = ${fmt(P)} + ${fmt(interest)} = <b>${fmt(total)}</b></div>`
          + `<div class="xt-step">۳) قسط ماهانه = ${fmt(total)} ÷ ${fa(n)} = <b>${fmt(payment)}</b></div>`;
      } else {
        if (i === 0) {
          payment = P / n; total = P; interest = 0;
          steps = `<div class="xt-step">۱) نرخ سود صفر است؛ پس قسط ماهانه = ${fmt(P)} ÷ ${fa(n)} = <b>${fmt(payment)}</b></div>`;
        } else {
          const pow = Math.pow(1 + i, n);
          payment = P * i * pow / (pow - 1);
          total = payment * n;
          interest = total - P;
          steps = `<div class="xt-step">۱) نرخ سود ماهانه: i = ${fa(annual)}٪ ÷ ۱۲ = ${fmt(i * 100, 4)}٪ در ماه.</div>`
            + `<div class="xt-step">۲) فرمول قسط ثابت: قسط = P × i × (۱+i)^n ÷ ((۱+i)^n − ۱)</div>`
            + `<div class="xt-step">۳) (۱+i)^n = (۱ + ${fmt(i, 6)})^${fa(n)} = <b>${fmt(pow, 6)}</b></div>`
            + `<div class="xt-step">۴) قسط ماهانه = ${fmt(P)} × ${fmt(i, 6)} × ${fmt(pow, 4)} ÷ (${fmt(pow, 4)} − ۱) = <b>${fmt(payment)}</b></div>`;
          // جدول ۳ قسط اول
          let bal = P, rows = '';
          for (let m = 1; m <= Math.min(3, n); m++) {
            const intPart = bal * i, prinPart = payment - intPart;
            bal = Math.max(0, bal - prinPart);
            rows += `<tr><td>${fa(m)}</td><td>${fmt(payment)}</td><td>${fmt(intPart)}</td><td>${fmt(prinPart)}</td><td>${fmt(bal)}</td></tr>`;
          }
          table = '<div style="overflow-x:auto;margin-top:10px"><table class="xt-table"><thead><tr><th>ماه</th><th>قسط</th><th>بخش سود</th><th>بخش اصل</th><th>مانده بدهی</th></tr></thead><tbody>'
            + rows + '</tbody></table></div>';
        }
      }
      showGood(out, '<h4>نتیجهٔ محاسبهٔ وام</h4><div class="xt-kv">'
        + kv('مبلغ وام', fmt(P, 0) + ' تومان')
        + kv('نرخ سود سالانه', fa(annual) + '٪')
        + kv('تعداد اقساط', fa(n) + ' ماه')
        + kv('قسط ماهانه', '<span style="color:#ffe58a;font-size:1.15rem">' + fmt(payment, 0) + ' تومان</span>')
        + kv('کل سود پرداختی', fmt(interest, 0) + ' تومان')
        + kv('کل مبلغ بازپرداخت', fmt(total, 0) + ' تومان')
        + kv('درصد کل سود به اصل وام', fmt(P > 0 ? (interest / P) * 100 : 0, 2) + '٪')
        + '</div><div class="xt-steps" style="margin-top:10px">' + steps + '</div>' + table);
      if (award) ctx.use();
    }
    root.querySelector('#xtLoanGo').addEventListener('click', () => calc(true));
    $$(root, '[data-loan]').forEach(b => b.addEventListener('click', () => {
      const [p, r, n] = b.dataset.loan.split(',');
      root.querySelector('#xtLoanP').value = p; root.querySelector('#xtLoanR').value = r; root.querySelector('#xtLoanN').value = n;
      calc(true);
    }));
    root.querySelectorAll('input').forEach(inp => inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); calc(true); } }));
    calc(false);
  });

  /* ---------- سطح ۱۲: مساحت و محیط اشکال ---------- */
  X.registerTool('areaperim', (root, ctx) => {
    const SHAPES = {
      rect: { name: 'مستطیل', fields: [['a', 'طول'], ['b', 'عرض']], unit: 'واحد طول' },
      square: { name: 'مربع', fields: [['a', 'ضلع']] },
      circle: { name: 'دایره', fields: [['r', 'شعاع r']] },
      triangle: { name: 'مثلث (سه ضلع)', fields: [['a', 'ضلع a'], ['b', 'ضلع b'], ['c', 'ضلع c']] },
      righttri: { name: 'مثلث قائم‌الزاویه (دو ضلع قائم)', fields: [['a', 'ضلع قائم a'], ['b', 'ضلع قائم b']] },
      trapezoid: { name: 'ذوزنقه', fields: [['a', 'قاعدهٔ بالا a'], ['b', 'قاعدهٔ پایین b'], ['c', 'ساق چپ c'], ['d', 'ساق راست d'], ['h', 'ارتفاع h']] },
      para: { name: 'متوازی‌الاضلاع', fields: [['a', 'قاعده a'], ['b', 'ضلع مجاور b'], ['h', 'ارتفاع h']] },
      rhombus: { name: 'لوزی', fields: [['p', 'قطر اول d₁'], ['q', 'قطر دوم d₂']] },
      pentagon: { name: 'پنج‌ضلعی منتظم', fields: [['a', 'ضلع a']] },
      sector: { name: 'قطاع دایره', fields: [['r', 'شعاع r'], ['deg', 'زاویه (درجه)']] }
    };
    const defaults = { rect: ['6', '4'], square: ['5'], circle: ['7'], triangle: ['3', '4', '5'], righttri: ['3', '4'], trapezoid: ['4', '8', '3', '3', '3'], para: ['6', '4', '3'], rhombus: ['6', '8'], pentagon: ['5'], sector: ['5', '60'] };
    root.innerHTML = '<div class="sam-field"><label for="xtShapeSel">شکل را انتخاب کن</label><select id="xtShapeSel">'
      + Object.keys(SHAPES).map(k => `<option value="${k}">${escapeHtml(SHAPES[k].name)}</option>`).join('') + '</select></div>'
      + '<div class="xt-grid three" id="xtShapeFields"></div>'
      + '<div class="xt-actions"><button type="button" class="sam-btn primary" id="xtShapeGo">محاسبهٔ مساحت و محیط 📐</button>'
      + '<span class="xt-note" style="margin:0">واحدها دلخواه‌اند؛ اگر طول‌ها سانتی‌متر باشند، مساحت سانتی‌متر مربع است.</span></div>'
      + '<div class="xt-out" id="xtShapeOut" aria-live="polite"></div>';
    const sel = root.querySelector('#xtShapeSel'), fieldsEl = root.querySelector('#xtShapeFields'), out = root.querySelector('#xtShapeOut');
    function buildFields() {
      const key = sel.value, def = SHAPES[key], vals = defaults[key] || [];
      fieldsEl.innerHTML = def.fields.map(([id, label], i) => `<div class="sam-field" style="margin:0"><label for="xtSh_${id}">${escapeHtml(label)}</label>`
        + `<input id="xtSh_${id}" data-sh="${id}" type="text" inputmode="decimal" value="${vals[i] ?? ''}"></div>`).join('');
    }
    function calc(award) {
      const key = sel.value, def = SHAPES[key];
      const v = {};
      for (const [id, label] of def.fields) {
        const raw = root.querySelector(`#xtSh_${id}`).value;
        const num = parseNum(raw);
        if (!Number.isFinite(num) || num <= 0) { showError(out, `«${label}» باید عددی مثبت باشد.`); return; }
        v[id] = num;
      }
      let area = 0, perim = null, extra = [], steps = '';
      if (key === 'rect') {
        area = v.a * v.b; perim = 2 * (v.a + v.b);
        steps = `مساحت = طول × عرض = ${fmt(v.a)} × ${fmt(v.b)} = <b>${fmt(area)}</b> | محیط = ۲×(طول+عرض) = <b>${fmt(perim)}</b>`;
        extra.push(['قطر', fmt(Math.hypot(v.a, v.b))]);
      } else if (key === 'square') {
        area = v.a * v.a; perim = 4 * v.a;
        steps = `مساحت = ضلع² = ${fmt(v.a)}² = <b>${fmt(area)}</b> | محیط = ۴×ضلع = <b>${fmt(perim)}</b>`;
        extra.push(['قطر', fmt(v.a * Math.SQRT2)]);
      } else if (key === 'circle') {
        area = Math.PI * v.r * v.r; perim = 2 * Math.PI * v.r;
        steps = `مساحت = πr² = π×${fmt(v.r)}² = <b>${fmt(area)}</b> | محیط (طول دایره) = ۲πr = <b>${fmt(perim)}</b>`;
        extra.push(['قطر', fmt(2 * v.r)]);
      } else if (key === 'triangle') {
        const { a, b, c } = v;
        if (a + b <= c || a + c <= b || b + c <= a) { showError(out, 'این سه طول مثلث نمی‌سازند: در هر مثلث جمع هر دو ضلع باید از ضلع سوم بیشتر باشد.'); return; }
        const s = (a + b + c) / 2;
        area = Math.sqrt(s * (s - a) * (s - b) * (s - c)); perim = a + b + c;
        steps = `نیم‌محیط s = (a+b+c)÷۲ = ${fmt(s)} | فرمول هرون: مساحت = √(s(s−a)(s−b)(s−c)) = <b>${fmt(area)}</b> | محیط = a+b+c = <b>${fmt(perim)}</b>`;
        extra.push(['نیم‌محیط', fmt(s)]);
      } else if (key === 'righttri') {
        const c = Math.hypot(v.a, v.b);
        area = v.a * v.b / 2; perim = v.a + v.b + c;
        steps = `وتر c = √(a²+b²) = √(${fmt(v.a)}²+${fmt(v.b)}²) = <b>${fmt(c)}</b> | مساحت = (a×b)÷۲ = <b>${fmt(area)}</b> | محیط = a+b+c = <b>${fmt(perim)}</b>`;
        extra.push(['وتر c', fmt(c)], ['زاویهٔ مقابل a', fmt(Math.atan2(v.a, v.b) * 180 / Math.PI) + '°']);
      } else if (key === 'trapezoid') {
        area = (v.a + v.b) / 2 * v.h; perim = v.a + v.b + v.c + v.d;
        steps = `مساحت = ((a+b)÷۲)×h = ((${fmt(v.a)}+${fmt(v.b)})÷۲)×${fmt(v.h)} = <b>${fmt(area)}</b> | محیط = a+b+c+d = <b>${fmt(perim)}</b>`;
        extra.push(['خط وسط', fmt((v.a + v.b) / 2)]);
      } else if (key === 'para') {
        area = v.a * v.h; perim = 2 * (v.a + v.b);
        steps = `مساحت = قاعده × ارتفاع = ${fmt(v.a)} × ${fmt(v.h)} = <b>${fmt(area)}</b> | محیط = ۲×(a+b) = <b>${fmt(perim)}</b>`;
      } else if (key === 'rhombus') {
        area = v.p * v.q / 2; const side = Math.hypot(v.p / 2, v.q / 2); perim = 4 * side;
        steps = `مساحت = (d₁×d₂)÷۲ = (${fmt(v.p)}×${fmt(v.q)})÷۲ = <b>${fmt(area)}</b> | ضلع = √((d₁/۲)²+(d₂/۲)²) = ${fmt(side)} ← محیط = ۴×ضلع = <b>${fmt(perim)}</b>`;
        extra.push(['ضلع لوزی', fmt(side)]);
      } else if (key === 'pentagon') {
        area = (5 * v.a * v.a) / (4 * Math.tan(Math.PI / 5)); perim = 5 * v.a;
        steps = `مساحت پنج‌ضلعی منتظم = (۵a²) ÷ (۴ tan(π/۵)) = <b>${fmt(area)}</b> | محیط = ۵a = <b>${fmt(perim)}</b>`;
        extra.push(['شعاع دایرهٔ محیطی', fmt(v.a / (2 * Math.sin(Math.PI / 5)))], ['آپوتم', fmt(v.a / (2 * Math.tan(Math.PI / 5)))]);
      } else if (key === 'sector') {
        if (v.deg > 360) { showError(out, 'زاویهٔ قطاع باید حداکثر ۳۶۰ درجه باشد.'); return; }
        area = Math.PI * v.r * v.r * v.deg / 360;
        const arc = 2 * Math.PI * v.r * v.deg / 360;
        perim = arc + 2 * v.r;
        steps = `مساحت قطاع = πr² × (زاویه÷۳۶۰) = <b>${fmt(area)}</b> | طول کمان = ${fmt(arc)} و محیط قطاع (کمان + دو شعاع) = <b>${fmt(perim)}</b>`;
        extra.push(['طول کمان', fmt(arc)], ['وتر قطاع', fmt(2 * v.r * Math.sin(v.deg * Math.PI / 360))]);
      }
      const rows = extra.map(([k, val]) => kv(k, val)).join('');
      showGood(out, `<h4>${escapeHtml(def.name)}</h4><div class="xt-kv">`
        + kv('مساحت', '<span style="color:#ffe58a;font-size:1.1rem">' + fmt(area) + '</span>')
        + (perim !== null ? kv(key === 'circle' ? 'محیط (طول دایره)' : 'محیط', fmt(perim)) : '')
        + rows + '</div><div class="xt-steps" style="margin-top:10px"><div class="xt-step">' + steps + '</div></div>');
      if (award) ctx.use();
    }
    sel.addEventListener('change', () => { buildFields(); calc(false); });
    root.querySelector('#xtShapeGo').addEventListener('click', () => calc(true));
    fieldsEl.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); calc(true); } });
    buildFields(); calc(false);
  });

  /* ---------- سطح ۱۳: عدد به حروف فارسی ---------- */
  X.registerTool('numwords', (root, ctx) => {
    const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
    const TEENS = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
    const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
    const HUND = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
    const SCALES = ['', ' هزار', ' میلیون', ' میلیارد', ' هزار میلیارد'];
    function three(n) {
      const parts = [];
      const h = Math.floor(n / 100), r = n % 100;
      if (h) parts.push(HUND[h]);
      if (r >= 10 && r < 20) parts.push(TEENS[r - 10]);
      else { if (r >= 20) parts.push(TENS[Math.floor(r / 10)]); if (r % 10) parts.push(ONES[r % 10]); }
      return parts.join(' و ');
    }
    function toWords(intStr) {
      intStr = intStr.replace(/^0+(?=\d)/, '');
      if (intStr === '0') return 'صفر';
      if (intStr.length > 15) return null;
      const groups = [];
      for (let i = intStr.length; i > 0; i -= 3) groups.push(intStr.slice(Math.max(0, i - 3), i));
      const parts = [];
      for (let g = groups.length - 1; g >= 0; g--) {
        const val = Number(groups[g]);
        if (val) parts.push(three(val) + SCALES[g]);
      }
      return parts.join(' و ');
    }
    root.innerHTML = '<div class="sam-field"><label for="xtNwInput">عدد را وارد کن (تا ۱۵ رقم)</label>'
      + '<input id="xtNwInput" type="text" inputmode="decimal" dir="ltr" style="text-align:left;font-size:1.15rem" value="1,234,567" placeholder="مثلاً 2450000 یا 12.75"></div>'
      + '<div class="xt-actions"><button type="button" class="sam-btn primary" id="xtNwGo">تبدیل به حروف 🔢</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-nw="1404">۱۴۰۴</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-nw="2500000">۲٬۵۰۰٬۰۰۰</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-nw="1000000000">۱ میلیارد</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-nw="-12.05">−۱۲٫۰۵</button></div>'
      + '<div class="xt-out" id="xtNwOut" aria-live="polite"></div>'
      + '<p class="xt-note">عددهای اعشاری با «ممیز» خوانده می‌شوند و ارقام اعشار یکی‌یکی نام برده می‌شوند؛ علامت منفی هم پشتیبانی می‌شود.</p>';
    const input = root.querySelector('#xtNwInput'), out = root.querySelector('#xtNwOut');
    function calc(award) {
      let raw = toEn(input.value).trim().replace(/[,٬\s_]/g, '').replace(/٫/g, '.');
      if (!raw) { showError(out, 'اول یک عدد بنویس.'); return; }
      let neg = false;
      if (raw[0] === '-') { neg = true; raw = raw.slice(1); } else if (raw[0] === '+') raw = raw.slice(1);
      if (!/^\d+(\.\d+)?$/.test(raw)) { showError(out, 'فقط یک عدد معتبر وارد کن (مثلاً ۱۲۳۴ یا ۱۲٫۵).'); return; }
      let [intPart, decPart = ''] = raw.split('.');
      if (intPart.replace(/^0+/, '').length > 15) { showError(out, 'عدد حداکثر ۱۵ رقم صحیح می‌تواند داشته باشد.'); return; }
      intPart = intPart.replace(/^0+(?=\d)/, '') || '0';
      if (intPart === '0' && !/[1-9]/.test(decPart)) neg = false;
      const words = toWords(intPart);
      if (words === null) { showError(out, 'عدد برای تبدیل خیلی بزرگ است.'); return; }
      let text = (neg ? 'منفی ' : '') + words;
      if (decPart) {
        decPart = decPart.replace(/0+$/, '');
        if (decPart) {
          const digitNames = ['صفر', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
          text += ' ممیز ' + [...decPart].map(d => digitNames[Number(d)]).join(' و ');
        }
      }
      showGood(out, '<h4>عدد به حروف فارسی</h4>'
        + `<span class="xt-big" style="display:block;text-align:center;font-size:1.15rem;line-height:1.9">${escapeHtml(text)}</span>`
        + `<div class="xt-kv" style="margin-top:10px">${kv('عدد با جداکنندهٔ هزارگان', ltr(Number(raw).toLocaleString('en-US', { maximumFractionDigits: 10 })))}${kv('تعداد ارقام صحیح', fa(intPart.length))}</div>`
        + `<div class="xt-actions" style="margin-top:8px"><button type="button" class="sam-btn ghost xt-mini" id="xtNwCopy">📋 کپی حروف</button><span class="xt-note" id="xtNwMsg" style="margin:0"></span></div>`);
      out.querySelector('#xtNwCopy').addEventListener('click', () => {
        copyText(text, ok => { const m = out.querySelector('#xtNwMsg'); if (m) m.textContent = ok ? 'کپی شد ✓' : 'کپی نشد'; if (ok) ctx.toast('متن کپی شد 📋', 'عدد به حروف'); });
      });
      if (award) ctx.use();
    }
    root.querySelector('#xtNwGo').addEventListener('click', () => calc(true));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); calc(true); } });
    $$(root, '[data-nw]').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.nw; calc(true); }));
    calc(false);
  });

  /* ---------- سطح ۱۴: تایمر پومودورو ---------- */
  X.registerTool('pomodoro', (root, ctx) => {
    const PRESETS = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
    const LABELS = { focus: 'تمرکز', short: 'استراحت کوتاه', long: 'استراحت بلند' };
    let mode = 'focus', remaining = PRESETS.focus, total = PRESETS.focus, timer = null, running = false, done = 0;
    let customFocus = 25;
    try { customFocus = Math.min(120, Math.max(1, Number(localStorage.getItem('sam_xp_pomo_focus_v1')) || 25)); } catch { customFocus = 25; }
    PRESETS.focus = customFocus * 60;
    const fmtClock = s => `${fa(Math.floor(s / 60))}:${fa(s % 60 < 10 ? '0' + (s % 60) : s % 60)}`;
    root.innerHTML = '<div class="sam-field" style="max-width:240px;margin:0 auto 10px"><label for="xtPomoMin">مدت تمرکز (دقیقه)</label>'
      + `<input id="xtPomoMin" type="text" inputmode="numeric" value="${customFocus}" style="text-align:center"></div>`
      + '<div class="xt-pomo" id="xtPomoBox"><div class="xt-pomo-ring" id="xtPomoRing"><div class="xt-pomo-time" id="xtPomoTime">' + fmtClock(remaining) + '</div><small id="xtPomoMode">تمرکز</small></div>'
      + '<div class="xt-actions" style="justify-content:center"><button type="button" class="sam-btn primary" id="xtPomoStart">شروع ▶</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" id="xtPomoReset">از نو ↺</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" id="xtPomoSkip">رد کردن مرحله ⏭</button></div>'
      + '<div class="xt-grid three" style="max-width:520px;margin:8px auto 0">'
      + '<button type="button" class="sam-btn ghost xt-mini" data-pomo="focus">🎯 تمرکز</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-pomo="short">☕ استراحت کوتاه</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-pomo="long">🌿 استراحت بلند</button></div>'
      + `<p class="xt-note" style="text-align:center">جلسه‌های تمرکز کامل‌شده در این نوبت: <b id="xtPomoDone">${fa(0)}</b> · با اتمام هر جلسهٔ تمرکز +۳ XP (در سقف روزانهٔ ابزارها) می‌گیری.</p></div>`;
    const ring = root.querySelector('#xtPomoRing'), timeEl = root.querySelector('#xtPomoTime'), modeEl = root.querySelector('#xtPomoMode');
    const startBtn = root.querySelector('#xtPomoStart'), doneEl = root.querySelector('#xtPomoDone'), minInp = root.querySelector('#xtPomoMin');
    function paint() {
      const frac = total > 0 ? remaining / total : 0;
      ring.style.setProperty('--p', ((1 - frac) * 100).toFixed(2) + '%');
      ring.classList.toggle('break', mode !== 'focus');
      timeEl.textContent = fmtClock(remaining);
      modeEl.textContent = LABELS[mode];
      startBtn.textContent = running ? 'توقف ⏸' : (remaining < total ? 'ادامه ▶' : 'شروع ▶');
      minInp.disabled = running || mode !== 'focus';
      if (doneEl) doneEl.textContent = fa(done);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } running = false; }
    function beep() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        const ac = new AC(), o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(ac.destination); o.start();
        o.frequency.setValueAtTime(660, ac.currentTime + 0.18); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.55); o.stop(ac.currentTime + 0.6);
        setTimeout(() => { try { ac.close(); } catch { /* ignore */ } }, 1200);
      } catch { /* ignore */ }
    }
    function complete() {
      const ended = mode;
      stop();
      if (ended === 'focus') {
        done += 1;
        ctx.use(); ctx.toast('جلسهٔ تمرکز تمام شد! 🎉', 'وقتشه کمی استراحت کنی');
        beep();
        setMode(done % 4 === 0 ? 'long' : 'short');
      } else {
        ctx.toast('استراحت تمام شد ☕', 'بریم سراغ تمرکز بعدی');
        beep();
        setMode('focus');
      }
    }
    function tick() {
      if (remaining > 0) remaining -= 1;
      if (remaining <= 0) { remaining = 0; paint(); complete(); return; }
      paint();
    }
    function setMode(m) {
      stop(); mode = m;
      if (m === 'focus') {
        const mins = Math.min(120, Math.max(1, Math.round(parseNum(minInp.value) || customFocus)));
        customFocus = mins; try { localStorage.setItem('sam_xp_pomo_focus_v1', String(mins)); } catch { /* ignore */ }
        PRESETS.focus = mins * 60; minInp.value = String(mins);
      }
      total = PRESETS[m]; remaining = total; paint();
    }
    startBtn.addEventListener('click', () => {
      if (running) { stop(); paint(); return; }
      if (remaining <= 0) remaining = total;
      running = true; timer = setInterval(tick, 1000); paint();
    });
    root.querySelector('#xtPomoReset').addEventListener('click', () => { stop(); remaining = total; paint(); });
    root.querySelector('#xtPomoSkip').addEventListener('click', () => { stop(); setMode(mode === 'focus' ? 'short' : 'focus'); });
    $$(root, '[data-pomo]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.pomo)));
    minInp.addEventListener('change', () => { if (mode === 'focus' && !running) setMode('focus'); });
    paint();
    return () => stop();
  });

  /* ---------- سطح ۱۵: مقایسهٔ قیمت واحد ---------- */
  X.registerTool('unitprice', (root, ctx) => {
    const rows = [
      { name: 'بستهٔ ۱', price: '45000', qty: '1.5', unit: 'کیلوگرم' },
      { name: 'بستهٔ ۲', price: '72000', qty: '2.5', unit: 'کیلوگرم' },
      { name: 'بستهٔ ۳', price: '', qty: '', unit: 'کیلوگرم' }
    ];
    root.innerHTML = '<div class="xt-list" id="xtUpRows"></div>'
      + '<div class="xt-actions"><button type="button" class="sam-btn primary" id="xtUpGo">مقایسهٔ قیمت واحد ⚖️</button></div>'
      + '<div class="xt-out" id="xtUpOut" aria-live="polite"></div>'
      + '<p class="xt-note">قیمت هر بسته و مقدار آن (وزن، حجم، تعداد و...) را وارد کن تا قیمت هر واحد را مقایسه کنیم. ردیف سوم را می‌توانی خالی بگذاری. مثال: ۴۵۰۰۰ تومان برای ۱٫۵ کیلوگرم ← ۳۰٬۰۰۰ تومان برای هر کیلوگرم.</p>';
    const rowsEl = root.querySelector('#xtUpRows'), out = root.querySelector('#xtUpOut');
    rowsEl.innerHTML = rows.map((r, i) => '<div class="xt-row" data-up-row="' + i + '">'
      + `<span class="xt-badge">${fa(i + 1)}</span>`
      + `<input data-f="name" type="text" value="${escapeHtml(r.name)}" placeholder="نام کالا" aria-label="نام کالای ${fa(i + 1)}" style="flex:1;min-width:90px">`
      + `<input data-f="price" type="text" inputmode="decimal" value="${r.price}" placeholder="قیمت" aria-label="قیمت کالای ${fa(i + 1)}" style="width:96px">`
      + `<input data-f="qty" type="text" inputmode="decimal" value="${r.qty}" placeholder="مقدار" aria-label="مقدار کالای ${fa(i + 1)}" style="width:70px">`
      + `<input data-f="unit" type="text" value="${escapeHtml(r.unit)}" placeholder="واحد" aria-label="واحد کالای ${fa(i + 1)}" style="width:78px"></div>`).join('');
    const styleInp = inp => { inp.style.borderRadius = '9px'; inp.style.border = '1px solid rgba(148,163,184,.3)'; inp.style.background = '#080e20'; inp.style.color = '#f3f6ff'; inp.style.padding = '7px 8px'; inp.style.fontFamily = 'inherit'; inp.style.fontSize = '.82rem'; };
    rowsEl.querySelectorAll('input').forEach(styleInp);
    function calc(award) {
      const items = [];
      $$(root, '[data-up-row]').forEach((rowEl, i) => {
        const get = f => rowEl.querySelector(`[data-f="${f}"]`).value.trim();
        const name = get('name') || `کالای ${fa(i + 1)}`;
        const priceRaw = get('price'), qtyRaw = get('qty'), unit = get('unit') || 'واحد';
        if (!priceRaw && !qtyRaw) return;
        if (!priceRaw || !qtyRaw) { showError(out, `ردیف ${fa(i + 1)}: هم قیمت و هم مقدار را کامل کن (یا کل ردیف را خالی بگذار).`); return; }
        const price = parseNum(priceRaw), qty = parseNum(qtyRaw);
        if (!Number.isFinite(price) || price < 0) { showError(out, `ردیف ${fa(i + 1)}: قیمت باید عدد نامنفی باشد.`); return; }
        if (!Number.isFinite(qty) || qty <= 0) { showError(out, `ردیف ${fa(i + 1)}: مقدار باید عددی مثبت باشد.`); return; }
        items.push({ name, price, qty, unit, unitPrice: price / qty, idx: i });
      });
      if (!items.length) { showError(out, 'حداقل اطلاعات دو کالا را وارد کن.'); return; }
      const ok = items.every(it => it.idx === items[0].idx || true);
      if (items.length < 2) {
        showGood(out, '<h4>قیمت واحد</h4><div class="xt-kv">' + kv(items[0].name + ' (هر ' + items[0].unit + ')', fmt(items[0].unitPrice, 2) + ' تومان') + '</div>'
          + '<p class="xt-note" style="margin-top:8px">برای مقایسه، اطلاعات کالای دوم را هم وارد کن.</p>');
        if (award) ctx.use();
        return;
      }
      const sorted = [...items].sort((a, b) => a.unitPrice - b.unitPrice);
      const best = sorted[0], worst = sorted[sorted.length - 1];
      const diff = worst.unitPrice - best.unitPrice;
      const diffPct = worst.unitPrice > 0 ? (diff / worst.unitPrice) * 100 : 0;
      const cards = sorted.map(it => {
        const isBest = it === best;
        return `<div class="xt-kv" style="margin:0"><div style="${isBest ? 'border-color:rgba(52,211,153,.6);background:rgba(52,211,153,.12)' : ''}">`
          + `<small>${escapeHtml(it.name)}${isBest ? ' · 🏆 کم‌هزینه‌ترین' : ''}</small>`
          + `<b>${fmt(it.unitPrice, 2)} تومان / ${escapeHtml(it.unit)}</b>`
          + `<small style="margin-top:4px">قیمت ${fmt(it.price, 0)} برای ${fmt(it.qty, 3)} ${escapeHtml(it.unit)}</small></div></div>`;
      }).join('');
      let html = '<h4>نتیجهٔ مقایسه</h4><div class="xt-kv">' + cards + '</div>'
        + `<p class="xt-note" style="margin-top:10px">🏆 <b>${escapeHtml(best.name)}</b> با قیمت هر ${escapeHtml(best.unit)} برابر <b>${fmt(best.unitPrice, 2)} تومان</b> کم‌هزینه‌ترین است.`
        + (worst !== best ? ` نسبت به گران‌ترین گزینه (${escapeHtml(worst.name)}) هر ${escapeHtml(best.unit)} حدود <b>${fmt(diff, 2)} تومان</b> (${fmt(diffPct, 1)}٪) ارزان‌تر است.` : '') + '</p>'
        + '<div class="xt-steps" style="margin-top:8px">';
      items.forEach(it => { html += `<div class="xt-step">${escapeHtml(it.name)}: قیمت واحد = ${fmt(it.price, 0)} ÷ ${fmt(it.qty, 3)} = <b>${fmt(it.unitPrice, 2)} تومان برای هر ${escapeHtml(it.unit)}</b></div>`; });
      html += '</div>';
      showGood(out, html);
      if (award) ctx.use();
    }
    root.querySelector('#xtUpGo').addEventListener('click', () => calc(true));
    rowsEl.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); calc(true); } });
    calc(false);
  });

  /* ---------- سطح ۱۶: فلش‌کارت فرمول‌ها ---------- */
  X.registerTool('flashcards', (root, ctx) => {
    const CARDS = [
      { cat: 'جبر', title: 'اتحاد مربع دوجمله‌ای', f: '(a + b)^2 = a^2 + 2ab + b^2', note: 'مربع مجموع دو عدد' },
      { cat: 'جبر', title: 'تفاضل مربعات', f: 'a^2 - b^2 = (a - b)(a + b)', note: 'تجزیهٔ تفاضل دو مربع' },
      { cat: 'جبر', title: 'فرمول معادلهٔ درجه دوم', f: 'x = (-b ± sqrt(b^2 - 4ac)) / (2a)', note: 'برای ax^2 + bx + c = 0' },
      { cat: 'جبر', title: 'مبیّن (دلتا)', f: 'Δ = b^2 - 4ac', note: 'Δ>۰ دو ریشه، Δ=۰ یک ریشه، Δ<۰ بدون ریشهٔ حقیقی' },
      { cat: 'جبر', title: 'روابط ویت', f: 'x1 + x2 = -b/a  ,  x1·x2 = c/a', note: 'مجموع و حاصل‌ضرب ریشه‌های معادلهٔ درجه دوم' },
      { cat: 'هندسه', title: 'مساحت مثلث', f: 'S = (قاعده × ارتفاع) / 2', note: 'ارتفاع عمود بر قاعده' },
      { cat: 'هندسه', title: 'فرمول هرون', f: 'S = sqrt(s(s-a)(s-b)(s-c)) , s = (a+b+c)/2', note: 'مساحت مثلث با سه ضلع' },
      { cat: 'هندسه', title: 'مساحت و محیط دایره', f: 'S = πr^2  ,  C = 2πr', note: 'r شعاع دایره' },
      { cat: 'هندسه', title: 'حجم استوانه', f: 'V = πr^2 h', note: 'r شعاع قاعده، h ارتفاع' },
      { cat: 'هندسه', title: 'حجم کره', f: 'V = (4/3)πr^3', note: 'r شعاع کره' },
      { cat: 'هندسه', title: 'قضیهٔ فیثاغورس', f: 'a^2 + b^2 = c^2', note: 'c وتر مثلث قائم‌الزاویه' },
      { cat: 'مثلثات', title: 'اتحاد فیثاغورسی', f: 'sin^2(x) + cos^2(x) = 1', note: 'برای هر زاویهٔ x' },
      { cat: 'مثلثات', title: 'قانون سینوس‌ها', f: 'a/sin(A) = b/sin(B) = c/sin(C)', note: 'در هر مثلث دلخواه' },
      { cat: 'مثلثات', title: 'قانون کسینوس‌ها', f: 'c^2 = a^2 + b^2 - 2ab·cos(C)', note: 'C زاویهٔ مقابل ضلع c' },
      { cat: 'مثلثات', title: 'سینوس زاویهٔ دوبرابر', f: 'sin(2x) = 2 sin(x) cos(x)', note: 'اتحاد زاویهٔ دوبرابر' },
      { cat: 'حساب دیفرانسیل', title: 'مشتق توان', f: 'd/dx (x^n) = n·x^(n-1)', note: 'قاعدهٔ توان' },
      { cat: 'حساب دیفرانسیل', title: 'مشتق سینوس و کسینوس', f: 'd/dx sin(x) = cos(x)  ,  d/dx cos(x) = -sin(x)', note: 'x بر حسب رادیان' },
      { cat: 'حساب دیفرانسیل', title: 'قاعدهٔ ضرب مشتق', f: '(u·v)\' = u\'v + uv\'', note: 'مشتق حاصل‌ضرب دو تابع' },
      { cat: 'حساب دیفرانسیل', title: 'قاعدهٔ زنجیره‌ای', f: '(f(g(x)))\' = f\'(g(x)) · g\'(x)', note: 'مشتق تابع مرکب' },
      { cat: 'حساب دیفرانسیل', title: 'انتگرال توان', f: '∫ x^n dx = x^(n+1)/(n+1) + C', note: 'برای n ≠ −۱' },
      { cat: 'آمار و احتمال', title: 'احتمال پیشامد', f: 'P(A) = تعداد حالت‌های مطلوب / تعداد کل حالت‌ها', note: 'وقتی حالت‌ها هم‌احتمال‌اند' },
      { cat: 'آمار و احتمال', title: 'ترکیب', f: 'C(n,r) = n! / (r!(n-r)!)', note: 'انتخاب بدون ترتیب' },
      { cat: 'آمار و احتمال', title: 'جایگشت', f: 'P(n,r) = n! / (n-r)!', note: 'انتخاب با ترتیب' },
      { cat: 'مالی', title: 'مبلغ تخفیف', f: 'تخفیف = قیمت × درصد تخفیف / 100', note: 'قیمت نهایی = قیمت − تخفیف' }
    ];
    let deck = [], known = 0, total = CARDS.length, flipped = false, started = false;
    function shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    function start(shuf) { deck = shuf ? shuffle(CARDS.map((_, i) => i)) : CARDS.map((_, i) => i); known = 0; flipped = false; started = true; total = CARDS.length; render(); }
    function render() {
      const idx = deck[0];
      const c = idx !== undefined ? CARDS[idx] : null;
      const pct = total ? (known / total) * 100 : 0;
      if (!c) {
        root.innerHTML = `<div class="xt-flash" style="cursor:default"><div><div style="font-size:2rem">🎉</div><strong>همهٔ ${fa(total)} فلش‌کارت را مرور کردی!</strong><small>${fa(known)} فرمول را «بلدم» زدی. می‌توانی دوباره تمرین کنی.</small></div></div>`
          + '<div class="xt-actions" style="justify-content:center;margin-top:12px"><button type="button" class="sam-btn primary" id="xtFcRestart">شروع دوباره ↺</button>'
          + '<button type="button" class="sam-btn ghost xt-mini" id="xtFcShuffle2">مرور بُر‌خورده 🔀</button></div>';
        root.querySelector('#xtFcRestart').addEventListener('click', () => start(false));
        root.querySelector('#xtFcShuffle2').addEventListener('click', () => start(true));
        return;
      }
      const cat = c.cat;
      root.innerHTML = '<div class="xt-row" style="justify-content:space-between;background:transparent;border:0;padding:0">'
        + `<span class="xt-badge">${escapeHtml(cat)}</span><span class="xt-note" style="margin:0">${fa(known)} از ${fa(total)} بلد · ${fa(deck.length)} کارت مانده</span></div>`
        + '<div class="xt-progress" aria-hidden="true"><span style="width:' + pct.toFixed(1) + '%"></span></div>'
        + `<div class="xt-flash" id="xtFcCard" role="button" tabindex="0" aria-label="فلش‌کارت؛ برای دیدن پاسخ کلیک کن"><div>`
        + (flipped
          ? `<small style="margin:0 0 6px">${escapeHtml(c.title)}</small><strong class="xt-ltr" style="display:block;font-size:1.12rem;color:#8ef0ff;direction:ltr">${escapeHtml(c.f)}</strong><small>${escapeHtml(c.note)}</small>`
          : `<small style="margin:0 0 4px">${escapeHtml(cat)}</small><strong style="font-size:1.15rem">${escapeHtml(c.title)}</strong><small>🤔 فرمول را به یاد بیاور، بعد برای دیدن پاسخ کلیک کن</small>`)
        + '</div></div>'
        + '<div class="xt-actions" style="justify-content:center">'
        + `<button type="button" class="sam-btn primary" id="xtFcShow">${flipped ? 'پنهان کردن پاسخ' : 'نمایش پاسخ 👁️'}</button>`
        + (flipped ? '<button type="button" class="sam-btn" id="xtFcAgain" style="background:rgba(248,113,113,.16);border-color:rgba(248,113,113,.4);color:#fecaca">دوباره تمرین 🔁</button>'
          + '<button type="button" class="sam-btn" id="xtFcKnow" style="background:rgba(52,211,153,.16);border-color:rgba(52,211,153,.45);color:#bbf7d0">بلدم ✓</button>' : '')
        + '</div>'
        + '<div class="xt-actions" style="justify-content:center"><button type="button" class="sam-btn ghost xt-mini" id="xtFcRestart">شروع دوباره ↺</button>'
        + '<button type="button" class="sam-btn ghost xt-mini" id="xtFcShuffle">بُر زدن 🔀</button></div>';
      const flip = () => { flipped = !flipped; render(); };
      const card = root.querySelector('#xtFcCard');
      card.addEventListener('click', flip);
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
      root.querySelector('#xtFcShow').addEventListener('click', e => { e.stopPropagation(); flip(); });
      root.querySelector('#xtFcRestart').addEventListener('click', () => start(false));
      root.querySelector('#xtFcShuffle').addEventListener('click', () => start(true));
      const again = root.querySelector('#xtFcAgain');
      if (again) again.addEventListener('click', () => { deck.push(deck.shift()); flipped = false; render(); });
      const know = root.querySelector('#xtFcKnow');
      if (know) know.addEventListener('click', () => { const wasKnown = deck.shift(); known += 1; flipped = false; ctx.use(); if (wasKnown !== undefined) ctx.toast('آفرین! +XP', 'فرمول را بلد بودی'); render(); });
    }
    start(false);
  });

  /* ---------- سطح ۱۷: تمرین‌ساز هوشمند ---------- */
  X.registerTool('practice', (root, ctx) => {
    const TOPICS = [
      ['all', '🎲 ترکیبی (همهٔ موضوع‌ها)'], ['add', '➕ جمع و تفریق'], ['muldiv', '✖️ ضرب و تقسیم'], ['fraction', '½ کسرها'],
      ['percent', '٪ درصد'], ['equation', '🧮 معادله'], ['geometry', '📐 هندسه'], ['power', '√ توان و ریشه'], ['integer', '➖ اعداد صحیح']
    ];
    const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const nf = v => String(Number(Number(v).toPrecision(10)));
    function genAdd(d) {
      if (d === 0) { const a = rnd(12, 89), b = rnd(11, 79); return { q: `${fa(a)} + ${fa(b)} = ?`, ans: a + b, steps: `جمع یکان‌ها و دهگان‌ها: ${a} + ${b} = ${a + b}.` }; }
      if (d === 1) { const a = rnd(120, 890), b = rnd(110, 790); const isSub = Math.random() < 0.5; return isSub ? { q: `${fa(Math.max(a, b))} − ${fa(Math.min(a, b))} = ?`, ans: Math.abs(a - b), steps: `تفریق: ${Math.max(a, b)} − ${Math.min(a, b)} = ${Math.abs(a - b)}.` } : { q: `${fa(a)} + ${fa(b)} = ?`, ans: a + b, steps: `جمع: ${a} + ${b} = ${a + b}.` }; }
      if (d === 2) { const a = rnd(15, 89) / 10, b = rnd(11, 79) / 10; return { q: `${fa(nf(a))} + ${fa(nf(b))} = ?`, ans: Number((a + b).toFixed(2)), steps: `اعشار را هم‌تراز می‌گذاریم: ${nf(a)} + ${nf(b)} = ${nf(Number((a + b).toFixed(2)))}.` }; }
      const a = rnd(20, 90), b = rnd(11, 60), c = rnd(5, 40); const res = a - b + c;
      return { q: `${fa(a)} − ${fa(b)} + ${fa(c)} = ?`, ans: res, steps: `از چپ به راست: ${a} − ${b} = ${a - b} و سپس ${a - b} + ${c} = ${res}.` };
    }
    function genMulDiv(d) {
      if (d <= 1) {
        if (Math.random() < 0.5) { const a = rnd(2, d === 0 ? 9 : 12), b = rnd(2, d === 0 ? 9 : 9); return { q: `${fa(a)} × ${fa(b)} = ?`, ans: a * b, steps: `جدول ضرب: ${a} × ${b} = ${a * b}.` }; }
        const b = rnd(2, 9), q = rnd(2, d === 0 ? 9 : 12), a = b * q;
        return { q: `${fa(a)} ÷ ${fa(b)} = ?`, ans: q, steps: `می‌پرسیم ${b} ضربدر چند برابر ${a} می‌شود؟ ${b} × ${q} = ${a}؛ پس جواب ${q} است.` };
      }
      if (d === 2) { const a = rnd(12, 29), b = rnd(11, 19); return { q: `${fa(a)} × ${fa(b)} = ?`, ans: a * b, steps: `${a} × ${b} = ${a} × (${Math.floor(b / 10) * 10} + ${b % 10}) = ${a * Math.floor(b / 10) * 10} + ${a * (b % 10)} = ${a * b}.` }; }
      const b = rnd(3, 9), q = rnd(12, 30), a = b * q;
      return { q: `${fa(a)} ÷ ${fa(b)} = ?`, ans: q, steps: `تقسیم: ${b} × ${q} = ${a}؛ پس ${a} ÷ ${b} = ${q}.` };
    }
    function genFraction(d) {
      const dens = d === 0 ? [2, 3, 4] : d === 1 ? [3, 4, 5, 6] : [4, 5, 6, 8, 10, 12];
      let b = pick(dens), dd = pick(dens); while (b === dd) dd = pick(dens);
      let a = rnd(1, b - 1), c = rnd(1, dd - 1);
      const num = a * dd + c * b, den = b * dd, g = gcd(num, den), sn = num / g, sd = den / g;
      const value = sn / sd;
      return { q: `${fa(a)}/${fa(b)} + ${fa(c)}/${fa(dd)} = ?  (به صورت کسر ساده‌شده بنویس، مثل 5/6)`, ans: value, ansText: sd === 1 ? fa(sn) : `${fa(sn)}/${fa(sd)}`, steps: `مخرج مشترک: ${fa(den)} ← ${fa(a * dd)}/${fa(den)} + ${fa(c * b)}/${fa(den)} = ${fa(num)}/${fa(den)}. با ساده کردن (تقسیم صورت و مخرج بر ${fa(g)}): ${sn}/${sd}.` };
    }
    function genPercent(d) {
      if (d === 0) { const p = pick([10, 50, 25]), base = p === 25 ? rnd(2, 12) * 4 * 10 : rnd(2, 20) * 10; return { q: `${fa(p)}٪ از ${fa(base)} چند است؟`, ans: base * p / 100, steps: `${p}٪ یعنی ${p}÷۱۰۰؛ پس ${fa(base)} × ${p} ÷ ۱۰۰ = ${fa(base * p / 100)}.` }; }
      if (d === 1) { const p = pick([15, 20, 30, 40]), base = rnd(2, 15) * 20; return { q: `${fa(p)}٪ از ${fa(base)} چند است؟`, ans: base * p / 100, steps: `${fa(base)} × ${p} ÷ ۱۰۰ = ${fa(base * p / 100)}.` }; }
      const price = rnd(3, 20) * 10000, off = pick([15, 20, 25, 30]); const final = price * (100 - off) / 100;
      return { q: `قیمت کالایی ${fa(price)} تومان است و ${fa(off)}٪ تخفیف می‌خورد. قیمت نهایی چند تومان است؟`, ans: final, steps: `تخفیف = ${fa(price)} × ${fa(off)} ÷ ۱۰۰ = ${fa(price * off / 100)} تومان. قیمت نهایی = ${fa(price)} − ${fa(price * off / 100)} = ${fa(final)} تومان.` };
    }
    function genEquation(d) {
      if (d === 0) { const x = rnd(2, 20), b = rnd(3, 30); return { q: `اگر x + ${fa(b)} = ${fa(x + b)} باشد، x چند است؟`, ans: x, steps: `از دو طرف ${fa(b)} کم می‌کنیم: x = ${fa(x + b)} − ${fa(b)} = ${fa(x)}.` }; }
      if (d === 1) { const a = rnd(2, 9), x = rnd(2, 12), b = rnd(1, 20); return { q: `اگر ${fa(a)}x + ${fa(b)} = ${fa(a * x + b)} باشد، x چند است؟`, ans: x, steps: `${fa(a)}x = ${fa(a * x + b)} − ${fa(b)} = ${fa(a * x)} ← x = ${fa(a * x)} ÷ ${fa(a)} = ${fa(x)}.` }; }
      const a = rnd(2, 7), b = rnd(1, 9), x = rnd(2, 10), c = a * (x + b);
      return { q: `اگر ${fa(a)}(x + ${fa(b)}) = ${fa(c)} باشد، x چند است؟`, ans: x, steps: `دو طرف را بر ${fa(a)} تقسیم می‌کنیم: x + ${fa(b)} = ${fa(c / a)} ← x = ${fa(c / a)} − ${fa(b)} = ${fa(x)}.` };
    }
    function genGeometry(d) {
      if (d === 0) { const a = rnd(4, 15), b = rnd(3, 12); const area = Math.random() < 0.5; return area ? { q: `مساحت مستطیلی با طول ${fa(a)} و عرض ${fa(b)} چقدر است؟`, ans: a * b, steps: `مساحت مستطیل = طول × عرض = ${fa(a)} × ${fa(b)} = ${fa(a * b)}.` } : { q: `محیط مستطیلی با طول ${fa(a)} و عرض ${fa(b)} چقدر است؟`, ans: 2 * (a + b), steps: `محیط مستطیل = ۲ × (طول + عرض) = ۲ × (${fa(a)} + ${fa(b)}) = ${fa(2 * (a + b))}.` }; }
      if (d === 1) { const b = rnd(4, 16), h = rnd(3, 12); const even = Math.random() < 0.5; return even ? { q: `مساحت مثلثی با قاعدهٔ ${fa(b * 2)} و ارتفاع ${fa(h)} چقدر است؟`, ans: b * h, steps: `مساحت مثلث = (قاعده × ارتفاع) ÷ ۲ = (${fa(b * 2)} × ${fa(h)}) ÷ ۲ = ${fa(b * h)}.` } : { q: `مساحت مثلثی با قاعدهٔ ${fa(b)} و ارتفاع ${fa(2 * h)} چقدر است؟`, ans: b * h, steps: `مساحت مثلث = (قاعده × ارتفاع) ÷ ۲ = (${fa(b)} × ${fa(2 * h)}) ÷ ۲ = ${fa(b * h)}.` }; }
      if (Math.random() < 0.5) { const a = rnd(4, 14), b = rnd(4, 14), h = rnd(2, 10); if ((a + b) * h % 2) { return genGeometry(2); } return { q: `مساحت ذوزنقه‌ای با قاعده‌های ${fa(a)} و ${fa(b)} و ارتفاع ${fa(h)} چقدر است؟`, ans: (a + b) * h / 2, steps: `مساحت ذوزنقه = ((a + b) ÷ ۲) × h = ((${fa(a)} + ${fa(b)}) ÷ ۲) × ${fa(h)} = ${fa((a + b) * h / 2)}.` }; }
      const r = rnd(2, 10); return { q: `محیط دایره‌ای با شعاع ${fa(r)} چقدر است؟ (π را ۳٫۱۴ بگیر)`, ans: Number((2 * 3.14 * r).toFixed(2)), steps: `محیط دایره = ۲πr = ۲ × ۳٫۱۴ × ${fa(r)} = ${fa(nf(Number((2 * 3.14 * r).toFixed(2))))}.` };
    }
    function genPower(d) {
      if (d === 0) { const a = rnd(3, 15); return { q: `${fa(a)}² = ?`, ans: a * a, steps: `${fa(a)}² یعنی ${fa(a)} × ${fa(a)} = ${fa(a * a)}.` }; }
      if (d === 1) { if (Math.random() < 0.5) { const a = rnd(4, 16); return { q: `√${fa(a * a)} = ?`, ans: a, steps: `به دنبال عددی می‌گردیم که مربعش ${fa(a * a)} شود: ${fa(a)} × ${fa(a)} = ${fa(a * a)}؛ پس جواب ${fa(a)} است.` }; } const n = rnd(2, 6), b = rnd(2, 5); return { q: `${fa(b)}^${fa(n)} = ?`, ans: Math.pow(b, n), steps: `${fa(b)} را ${fa(n)} بار در خودش ضرب می‌کنیم: ${fa(b)}^${fa(n)} = ${fa(Math.pow(b, n))}.` }; }
      if (Math.random() < 0.5) { const n = rnd(2, 7), b = rnd(2, 6); return { q: `${fa(b)}^${fa(n)} = ?`, ans: Math.pow(b, n), steps: `${fa(b)}^${fa(n)} = ${fa(Math.pow(b, n))}.` }; }
      const a = rnd(2, 9), b = rnd(2, 9); return { q: `اگر a = ${fa(a)} و b = ${fa(b)} باشد، a² + b² = ?`, ans: a * a + b * b, steps: `a² = ${fa(a * a)} و b² = ${fa(b * b)}؛ مجموع = ${fa(a * a + b * b)}.` };
    }
    function genInteger(d) {
      if (d === 0) { const a = rnd(3, 25), b = rnd(3, 25); return { q: `${fa(a)} + (−${fa(b)}) = ?`, ans: a - b, steps: `جمع عدد مثبت و منفی: ${a} − ${b} = ${a - b}.` }; }
      if (d === 1) { const a = rnd(2, 9), b = rnd(2, 9); return { q: `(−${fa(a)}) × ${fa(b)} = ?`, ans: -a * b, steps: `ضرب عدد منفی در مثبت، منفی می‌شود: −(${a} × ${b}) = −${a * b}.` }; }
      const a = rnd(2, 9), b = rnd(2, 9), c = rnd(3, 12); return { q: `(−${fa(a)}) × (−${fa(b)}) + (−${fa(c)}) = ?`, ans: a * b - c, steps: `(−${a}) × (−${b}) = +${a * b} (منفی در منفی مثبت می‌شود). سپس ${a * b} + (−${c}) = ${a * b - c}.` };
    }
    const GENS = { add: genAdd, muldiv: genMulDiv, fraction: genFraction, percent: genPercent, equation: genEquation, geometry: genGeometry, power: genPower, integer: genInteger };
    const DIFF_LABELS = ['آسان', 'متوسط', 'سخت', 'چالشی'];
    let topic = 'all', current = null, answered = false, correctCount = 0, totalCount = 0, streak = 0;
    const diffForLevel = () => { const lv = X.levelFor(X.getProfile().xp); return lv <= 5 ? 0 : lv <= 10 ? 1 : lv <= 15 ? 2 : 3; };
    root.innerHTML = '<div class="xt-grid two" style="margin-bottom:4px"><div class="sam-field" style="margin:0"><label for="xtPracTopic">موضوع تمرین</label><select id="xtPracTopic">'
      + TOPICS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('') + '</select></div>'
      + '<div class="xt-out good" id="xtPracInfo" style="margin:0;display:flex;align-items:center;justify-content:center;text-align:center"></div></div>'
      + '<div class="xt-box" style="margin-top:10px"><div id="xtPracQ" style="font-size:1.15rem;font-weight:800;line-height:2;color:#fff;min-height:44px"></div>'
      + '<div class="xt-row" style="margin-top:10px;background:transparent;border:0;padding:0"><input id="xtPracAns" type="text" inputmode="decimal" dir="ltr" placeholder="پاسخ تو..." aria-label="پاسخ تو" style="flex:1;min-width:130px;border-radius:12px;border:1px solid rgba(148,163,184,.3);background:#080e20;color:#f3f6ff;padding:10px 12px;font-family:inherit;font-size:1rem;text-align:left">'
      + '<button type="button" class="sam-btn primary" id="xtPracCheck">بررسی پاسخ ✓</button></div>'
      + '<div class="xt-actions"><button type="button" class="sam-btn ghost xt-mini" id="xtPracHint">راه حل 💡</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" id="xtPracNext">سؤال بعدی ⏭</button>'
      + '<span class="xt-note" id="xtPracScore" style="margin:0"></span></div>'
      + '<div class="xt-out" id="xtPracOut" aria-live="polite"></div></div>'
      + '<p class="xt-note">سطح سؤال‌ها خودکار بر اساس سطح فعلی تو تنظیم می‌شود. با هر پاسخ درست +۳ XP می‌گیری (تا سقف روزانهٔ ابزارها). پاسخ کسرها را می‌توانی مثل 5/6 یا 0.833 وارد کنی؛ اعداد فارسی هم پذیرفته می‌شوند.</p>';
    const topicSel = root.querySelector('#xtPracTopic'), qEl = root.querySelector('#xtPracQ'), ansInp = root.querySelector('#xtPracAns'), out = root.querySelector('#xtPracOut');
    const infoEl = root.querySelector('#xtPracInfo'), scoreEl = root.querySelector('#xtPracScore');
    function updateScore() {
      const d = diffForLevel();
      infoEl.innerHTML = `<span>سطح تو: <b>${fa(X.levelFor(X.getProfile().xp))}</b> · درجهٔ سختی سؤال‌ها: <b>${DIFF_LABELS[d]}</b></span>`;
      scoreEl.textContent = `درست: ${fa(correctCount)} از ${fa(totalCount)}${streak >= 2 ? ' · زنجیره: ' + fa(streak) + ' 🔥' : ''}`;
    }
    function newQuestion() {
      const d = diffForLevel();
      const key = topic === 'all' ? pick(Object.keys(GENS)) : topic;
      current = GENS[key](d);
      current.topic = key;
      answered = false; out.innerHTML = ''; out.className = 'xt-out'; ansInp.value = ''; qEl.textContent = current.q;
      updateScore();
      setTimeout(() => { try { ansInp.focus({ preventScroll: true }); } catch { /* ignore */ } }, 40);
    }
    function parseAnswer(raw) {
      const s = toEn(String(raw || '')).trim().replace(/[,٬\s]/g, '').replace(/٫/g, '.').replace(/−/g, '-');
      if (!s) return NaN;
      const m = s.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);
      if (m) { const den = Number(m[2]); return den === 0 ? NaN : Number(m[1]) / den; }
      if (!/^-?\d+(?:\.\d+)?$/.test(s)) return NaN;
      return Number(s);
    }
    function check() {
      if (!current) return;
      if (answered) { out.className = 'xt-out'; out.innerHTML = '<span class="xt-note">این سؤال را已回答ی؛ روی «سؤال بعدی» بزن.</span>'; return; }
      const val = parseAnswer(ansInp.value);
      if (!Number.isFinite(val)) { showError(out, 'یک عدد معتبر وارد کن (مثلاً 42 یا 5/6).'); return; }
      const ok = Math.abs(val - current.ans) < 1e-6;
      totalCount += 1;
      if (ok) {
        correctCount += 1; streak += 1; answered = true;
        const bonus = ctx.use();
        showGood(out, `<h4>✅ آفرین، درست است!</h4><div class="xt-step">پاسخ درست: <b>${escapeHtml(current.ansText || fa(nf(current.ans)))}</b></div>`
          + `<div class="xt-step">💡 ${escapeHtml(current.steps)}</div>` + (bonus > 0 ? '<div class="xt-note">+۳ XP به ابزارهای امروزت اضافه شد.</div>' : '<div class="xt-note">سقف XP روزانهٔ ابزارها پر شده؛ ولی تمرینت عالیه!</div>'));
        streak = streak; // حفظ زنجیره
      } else {
        streak = 0;
        showError(out, `پاسخ درست ${escapeHtml(current.ansText || fa(nf(current.ans)))} بود، نه ${escapeHtml(fa(val))}. دوباره امتحان کن یا راه حل را ببین.`);
      }
      updateScore();
    }
    root.querySelector('#xtPracCheck').addEventListener('click', check);
    root.querySelector('#xtPracHint').addEventListener('click', () => { if (!current) return; out.className = 'xt-out'; out.innerHTML = `<h4>💡 راه حل</h4><div class="xt-step">${escapeHtml(current.steps)}</div>`; });
    root.querySelector('#xtPracNext').addEventListener('click', newQuestion);
    ansInp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (answered) newQuestion(); else check(); } });
    topicSel.addEventListener('change', () => { topic = topicSel.value; newQuestion(); });
    newQuestion();
  });

  /* ---------- سطح ۱۸: مقیاس‌دهندهٔ دستور و واحد ---------- */
  X.registerTool('recipescale', (root, ctx) => {
    const SAMPLE = '2 فنجان آرد\n1.5 قاشق چای‌خوری بیکینگ پودر\n3 عدد تخم‌مرغ\n1 فنجان شکر\n0.5 فنجان روغن\n1 پیمانه شیر\n200 گرم شکلات';
    // جدول تبدیل واحدها به واحد پایه (میلی‌لیتر برای حجم، گرم برای وزن)
    const UNITS = {
      'قاشق چای‌خوری': { base: 'ml', f: 5, label: 'میلی‌لیتر' }, 'قاشق غذاخوری': { base: 'ml', f: 15, label: 'میلی‌لیتر' },
      'فنجان': { base: 'ml', f: 240, label: 'میلی‌لیتر' }, 'پیمانه': { base: 'ml', f: 240, label: 'میلی‌لیتر' }, 'لیوان': { base: 'ml', f: 250, label: 'میلی‌لیتر' },
      'میلی‌لیتر': { base: 'ml', f: 1, label: 'میلی‌لیتر' }, 'لیتر': { base: 'ml', f: 1000, label: 'میلی‌لیتر' },
      'گرم': { base: 'g', f: 1, label: 'گرم' }, 'کیلوگرم': { base: 'g', f: 1000, label: 'گرم' }, 'پوند': { base: 'g', f: 453.6, label: 'گرم' }
    };
    const UNICODE_FRAC = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
    const trimNum = v => { const r = Math.round(v * 100) / 100; return String(r); };
    const nice = v => { const s = Number(v.toPrecision(6)); if (Number.isInteger(s)) return fa(s); return fa(String(s)); };
    function parseQty(token) {
      let s = toEn(token).replace(/٫/g, '.').trim();
      if (UNICODE_FRAC[s] !== undefined) return UNICODE_FRAC[s];
      let total = 0, m;
      // شکل‌های ترکیبی مثل 1 1/2 یا 1½ یا 1/2
      const mixed = s.match(/^(\d+)\s*(\d+)\/(\d+)$/);
      if (mixed) { const den = Number(mixed[3]); return den ? Number(mixed[1]) + Number(mixed[2]) / den : NaN; }
      s = s.replace(/[½¼¾⅓⅔⅛]/g, ch => ' ' + UNICODE_FRAC[ch]).trim();
      let sum = 0, any = false;
      for (const part of s.split(/\s+/)) {
        if (/^\d+\/\d+$/.test(part)) { const [a, b] = part.split('/').map(Number); if (!b) return NaN; sum += a / b; any = true; }
        else if (/^\d+(?:\.\d+)?$/.test(part)) { sum += Number(part); any = true; }
        else return NaN;
      }
      return any ? sum : NaN;
    }
    root.innerHTML = '<div class="xt-grid three">'
      + '<div class="sam-field" style="margin:0"><label for="xtRsFrom">دستور اصلی برای چند نفر؟</label><input id="xtRsFrom" type="text" inputmode="numeric" value="4"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtRsTo">می‌خواهی برای چند نفر باشد؟</label><input id="xtRsTo" type="text" inputmode="numeric" value="6"></div>'
      + '<div class="sam-field" style="margin:0"><label>ضریب سریع</label><div class="xt-actions" style="margin:0">'
      + '<button type="button" class="sam-btn ghost xt-mini" data-scale="0.5">نصف</button><button type="button" class="sam-btn ghost xt-mini" data-scale="1">اصلی</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-scale="2">دو برابر</button><button type="button" class="sam-btn ghost xt-mini" data-scale="3">سه برابر</button></div></div></div>'
      + '<div class="sam-field"><label for="xtRsLines">مواد لازم (هر خط: مقدار + واحد + نام ماده)</label>'
      + `<textarea id="xtRsLines" rows="6" class="xt-textarea" style="font-family:inherit">${escapeHtml(SAMPLE)}</textarea></div>`
      + '<div class="xt-actions"><button type="button" class="sam-btn primary" id="xtRsGo">مقیاس کن 🥣</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" id="xtRsCopy">📋 کپی دستور جدید</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" id="xtRsReset">متن نمونه ↺</button><span class="xt-note" id="xtRsMsg" style="margin:0"></span></div>'
      + '<div class="xt-out" id="xtRsOut" aria-live="polite"></div>'
      + '<p class="xt-note">مقدارها می‌توانند عدد صحیح، اعشاری یا کسری باشند (مثل 1.5، 1/2، 1 1/2 یا ½). برای واحدهای استاندارد (فنجان، پیمانه، قاشق چای‌خوری/غذاخوری، لیوان، میلی‌لیتر، لیتر، گرم، کیلوگرم، پوند) معادل دقیق هم نمایش داده می‌شود.</p>';
    const fromInp = root.querySelector('#xtRsFrom'), toInp = root.querySelector('#xtRsTo'), linesEl = root.querySelector('#xtRsLines'), out = root.querySelector('#xtRsOut'), msg = root.querySelector('#xtRsMsg');
    const UNIT_WORDS = Object.keys(UNITS).sort((a, b) => b.length - a.length);
    let lastResult = '';
    function fmtConverted(qty, unitName) {
      const u = UNITS[unitName]; if (!u) return '';
      const baseQty = qty * u.f;
      if (u.base === 'ml') {
        if (baseQty >= 1000) return `${nice(baseQty / 1000)} لیتر (${nice(baseQty)} میلی‌لیتر)`;
        return `${nice(baseQty)} میلی‌لیتر`;
      }
      if (baseQty >= 1000) return `${nice(baseQty / 1000)} کیلوگرم (${nice(baseQty)} گرم)`;
      return `${nice(baseQty)} گرم`;
    }
    function calc(award) {
      const from = parseNum(fromInp.value), to = parseNum(toInp.value);
      if (!Number.isFinite(from) || from <= 0 || !Number.isFinite(to) || to <= 0) { showError(out, 'تعداد نفرات باید عددی مثبت باشد.'); return; }
      const factor = to / from;
      const lines = linesEl.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (!lines.length) { showError(out, 'حداقل یک خط مادهٔ لازم بنویس.'); return; }
      const results = [], skipped = [];
      for (const line of lines) {
        const m = line.match(/^([0-9۰-۹.,٬٫\/\s½¼¾⅓⅔⅛]+?)\s*(.*)$/);
        if (!m) { skipped.push(line); continue; }
        const qty = parseQty(m[1]);
        const rest = m[2].trim();
        if (!Number.isFinite(qty) || qty <= 0 || !rest) { skipped.push(line); continue; }
        const scaled = qty * factor;
        let unitName = '', name = rest;
        for (const uw of UNIT_WORDS) { if (rest === uw || rest.startsWith(uw + ' ')) { unitName = uw; name = rest.slice(uw.length).trim(); break; } }
        let conv = '';
        if (unitName) conv = fmtConverted(scaled, unitName);
        results.push({ qty, scaled, unitName, name, conv, line });
      }
      if (!results.length) { showError(out, 'هیچ خطی با قالب «مقدار + نام ماده» پیدا نشد. مثال درست: 2 فنجان آرد'); return; }
      const factorText = trimNum(factor);
      let rows = '', skippedHtml = '';
      results.forEach(r => {
        const qText = nice(r.scaled);
        rows += `<div class="xt-step">${r.unitName ? `<b>${qText} ${escapeHtml(r.unitName)}</b> ${escapeHtml(r.name)}` : `<b>${qText}</b> ${escapeHtml(r.name)}`}`
          + (r.conv ? ` <span class="xt-badge" style="font-weight:700">معادل: ${escapeHtml(r.conv)}</span>` : '')
          + `<span style="display:block;color:#9fb0d0;font-size:.74rem">مقدار اصلی: ${nice(r.qty)} × ضریب ${nice(factor)}</span></div>`;
      });
      if (skipped.length) skippedHtml = `<div class="xt-note" style="color:#fca5a5">این خط‌ها خوانده نشدند (مقدار عددی در ابتدای خط نبود): ${skipped.map(escapeHtml).join(' | ')}</div>`;
      lastResult = `دستور برای ${fa(trimNum(to))} نفر (ضریب ${nice(factor)} برابر دستور ${fa(trimNum(from))} نفره):\n` + results.map(r => `• ${r.unitName ? nice(r.scaled) + ' ' + r.unitName + ' ' : nice(r.scaled) + ' '}${r.name}` + (r.conv ? ` (${r.conv})` : '')).join('\n');
      showGood(out, '<h4>دستور مقیاس‌شده برای ' + fa(trimNum(to)) + ' نفر</h4>'
        + `<p class="xt-note" style="margin:0 0 6px">ضریب تبدیل = ${fa(trimNum(to))} ÷ ${fa(trimNum(from))} = <b>${nice(factor)}</b> برابر · ${fa(results.length)} ماده</p>`
        + '<div class="xt-steps">' + rows + '</div>' + skippedHtml
        + `<div class="xt-note">اگر مواد را برای ${fa(trimNum(to))} نفر کم یا زیاد کردی، زمان پخت معمولاً تغییر چندانی نمی‌کند؛ اما اندازهٔ قالب و ظرف را متناسب انتخاب کن.</div>`);
      msg.textContent = '';
      if (award) ctx.use();
    }
    root.querySelector('#xtRsGo').addEventListener('click', () => calc(true));
    $$(root, '[data-scale]').forEach(b => b.addEventListener('click', () => { toInp.value = trimNum(parseNum(fromInp.value) * Number(b.dataset.scale)); if (!Number.isFinite(parseNum(toInp.value))) toInp.value = '1'; calc(true); }));
    root.querySelector('#xtRsReset').addEventListener('click', () => { linesEl.value = SAMPLE; fromInp.value = '4'; toInp.value = '6'; calc(false); });
    root.querySelector('#xtRsCopy').addEventListener('click', () => { if (!lastResult) calc(false); copyText(lastResult, ok => { msg.textContent = ok ? 'کپی شد ✓' : 'کپی نشد'; if (ok) ctx.toast('دستور جدید کپی شد 📋', 'مقیاس‌دهندهٔ دستور'); }); });
    calc(false);
  });

  /* ---------- سطح ۱۹: نمودارساز تابع ---------- */
  X.registerTool('plotter', (root, ctx) => {
    root.innerHTML = '<div class="sam-field"><label for="xtPlotFn">تابع f(x) را بنویس</label>'
      + '<input id="xtPlotFn" type="text" dir="ltr" style="text-align:left;font-family:ui-monospace,Consolas,monospace" autocomplete="off" spellcheck="false" value="sin(x) + x/3" placeholder="مثلاً x^2 - 4 یا sin(x) یا 1/x">'
      + '<div class="xt-actions" style="margin-top:6px">'
      + '<button type="button" class="sam-btn ghost xt-mini" data-fn="x^2 - 4">x² − ۴</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-fn="sin(x)">sin(x)</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-fn="cos(x) * x / 2">x·cos(x)/۲</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-fn="1/x">۱/x</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-fn="sqrt(x)">√x</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-fn="2^x">۲^x</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" data-fn="abs(x) - 2">|x| − ۲</button></div></div>'
      + '<div class="xt-grid four" style="margin-top:4px">'
      + '<div class="sam-field" style="margin:0"><label for="xtPlotXmin">xmin</label><input id="xtPlotXmin" type="text" dir="ltr" style="text-align:left" value="-10"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtPlotXmax">xmax</label><input id="xtPlotXmax" type="text" dir="ltr" style="text-align:left" value="10"></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtPlotYmin">ymin</label><input id="xtPlotYmin" type="text" dir="ltr" style="text-align:left" value="-6" disabled></div>'
      + '<div class="sam-field" style="margin:0"><label for="xtPlotYmax">ymax</label><input id="xtPlotYmax" type="text" dir="ltr" style="text-align:left" value="6" disabled></div></div>'
      + '<div class="xt-actions"><label class="xt-check"><input type="checkbox" id="xtPlotAuto" checked> تنظیم خودکار محور y</label>'
      + '<button type="button" class="sam-btn primary" id="xtPlotDraw">رسم نمودار 📈</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" id="xtPlotZoomIn">بزرگ‌نمایی +</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" id="xtPlotZoomOut">کوچک‌نمایی −</button>'
      + '<button type="button" class="sam-btn ghost xt-mini" id="xtPlotReset">بازنشانی ↺</button></div>'
      + '<div class="xt-out" id="xtPlotMsg" aria-live="polite"></div>'
      + '<div class="xt-canvas-wrap" id="xtPlotWrap"><canvas id="xtPlotCanvas" aria-label="نمودار تابع" role="img"></canvas></div>'
      + '<p class="xt-note">پشتیبانی از: + − × ÷ ^ پرانتز، ضرب ضمنی (مثل 2x یا 3sin(x))، توابع sin، cos، tan، asin، acos، atan، sinh، cosh، tanh، sqrt، cbrt، abs، ln، log (پایهٔ ۱۰)، exp، floor، ceil، round، fact و ثابت‌های pi و e. توابع مثلثاتی بر حسب رادیان‌اند. محورها و برچسب‌ها با ارقام فارسی رسم می‌شوند.</p>';
    const fnInp = root.querySelector('#xtPlotFn'), xminInp = root.querySelector('#xtPlotXmin'), xmaxInp = root.querySelector('#xtPlotXmax'), yminInp = root.querySelector('#xtPlotYmin'), ymaxInp = root.querySelector('#xtPlotYmax'), autoCb = root.querySelector('#xtPlotAuto'), msgEl = root.querySelector('#xtPlotMsg'), wrap = root.querySelector('#xtPlotWrap'), canvas = root.querySelector('#xtPlotCanvas');
    let fn = null, lastExpr = '', currentFn = null;
    let view = { xmin: -10, xmax: 10, ymin: -6, ymax: 6 };
    function niceStep(range, target) {
      const raw = range / Math.max(1, target);
      const mag = Math.pow(10, Math.floor(Math.log10(raw)));
      const norm = raw / mag;
      const step = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
      return step * mag;
    }
    function fmtTick(v, step) {
      const decimals = step < 1 ? Math.min(6, Math.max(0, Math.ceil(-Math.log10(step)))) : 0;
      const r = Number(v.toFixed(decimals));
      return faNum(r, decimals);
    }
    function syncAuto() {
      const auto = autoCb.checked;
      yminInp.disabled = auto; ymaxInp.disabled = auto;
      if (auto) { yminInp.style.opacity = '.55'; ymaxInp.style.opacity = '.55'; } else { yminInp.style.opacity = '1'; ymaxInp.style.opacity = '1'; }
    }
    function setMsg(html, cls = 'xt-out') { msgEl.className = cls; msgEl.innerHTML = html; }
    function draw(award) {
      const expr = fnInp.value.trim();
      if (!expr) { setMsg('<h4>⚠️ خطا</h4>تابع را وارد کن.', 'xt-out bad'); return; }
      let compiled;
      try { compiled = compileExpr(expr, 'x'); } catch (err) { setMsg('<h4>⚠️ خطا در تابع</h4>' + escapeHtml(err.message || 'عبارت نامعتبر است.'), 'xt-out bad'); return; }
      const xmin = parseNum(xminInp.value), xmax = parseNum(xmaxInp.value);
      if (!Number.isFinite(xmin) || !Number.isFinite(xmax) || xmax <= xmin) { setMsg('<h4>⚠️ خطا</h4>بازهٔ x نامعتبر است؛ باید xmax بزرگ‌تر از xmin باشد.', 'xt-out bad'); return; }
      if (xmax - xmin > 1e7) { setMsg('<h4>⚠️ خطا</h4>بازهٔ x خیلی بزرگ است.', 'xt-out bad'); return; }
      // نمونه‌گیری برای تعیین محدودهٔ y خودکار یا بررسی بازهٔ دستی
      const samples = 600, ys = [];
      for (let i = 0; i <= samples; i++) { const x = xmin + (xmax - xmin) * i / samples; let y; try { y = compiled(x); } catch { y = NaN; } if (typeof y === 'number' && Number.isFinite(y)) ys.push(y); }
      if (!ys.length) { setMsg('<h4>⚠️ خطا</h4>تابع در این بازه هیچ مقدار حقیقی ندارد (مثلاً sqrt(x) برای x منفی). بازهٔ x را عوض کن.', 'xt-out bad'); return; }
      if (autoCb.checked) {
        const sorted = [...ys].sort((a, b) => a - b);
        const lo = sorted[Math.floor(sorted.length * 0.02)], hi = sorted[Math.floor(sorted.length * 0.98)];
        let a = lo, b = hi;
        if (b - a < 1e-9) { a -= 1; b += 1; }
        const pad = (b - a) * 0.12; a -= pad; b += pad;
        const mag = Math.pow(10, Math.floor(Math.log10(b - a)));
        a = Math.floor(a / mag) * mag; b = Math.ceil(b / mag) * mag;
        view = { xmin, xmax, ymin: Number(a.toPrecision(12)), ymax: Number(b.toPrecision(12)) };
        yminInp.value = String(Number(view.ymin.toPrecision(6))); ymaxInp.value = String(Number(view.ymax.toPrecision(6)));
      } else {
        const ymin = parseNum(yminInp.value), ymax = parseNum(ymaxInp.value);
        if (!Number.isFinite(ymin) || !Number.isFinite(ymax) || ymax <= ymin) { setMsg('<h4>⚠️ خطا</h4>بازهٔ y نامعتبر است؛ ymax باید بزرگ‌تر از ymin باشد.', 'xt-out bad'); return; }
        view = { xmin, xmax, ymin, ymax };
      }
      renderCanvas(compiled);
      fn = compiled; lastExpr = expr;
      const fmtFx = v => { if (!Number.isFinite(v)) return 'تعریف‌نشده'; const r = Number(v.toPrecision(5)); return faNum(r, 4); };
      const x1 = view.xmin + (view.xmax - view.xmin) * 0.25, x2 = view.xmin + (view.xmax - view.xmin) * 0.5, x3 = view.xmin + (view.xmax - view.xmin) * 0.75;
      let vals = '';
      [x1, x2, x3].forEach(x => { let y; try { y = compiled(x); } catch { y = NaN; } vals += kv(`f(${fmtFx(x)})`, fmtFx(y)); });
      setMsg(`<h4>✅ نمودار رسم شد</h4><div class="xt-note" style="margin:0 0 6px">تابع: <span class="xt-ltr">f(x) = ${escapeHtml(expr)}</span> · بازهٔ x: [${fmtFx(view.xmin)}, ${fmtFx(view.xmax)}] · بازهٔ y: [${fmtFx(view.ymin)}, ${fmtFx(view.ymax)}]</div><div class="xt-kv">${vals}</div>`, 'xt-out good');
      if (award) ctx.use();
    }
    function renderCanvas(compiled) {
      const rect = wrap.getBoundingClientRect();
      const cssW = Math.max(260, Math.round(rect.width || 560)), cssH = Math.round(Math.min(430, Math.max(240, cssW * 0.58)));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
      canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
      const g = canvas.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, cssW, cssH);
      const { xmin, xmax, ymin, ymax } = view;
      const X = x => ((x - xmin) / (xmax - xmin)) * cssW;
      const Y = y => cssH - ((y - ymin) / (ymax - ymin)) * cssH;
      // پس‌زمینه
      const bg = g.createLinearGradient(0, 0, 0, cssH);
      bg.addColorStop(0, '#081126'); bg.addColorStop(1, '#0b1024');
      g.fillStyle = bg; g.fillRect(0, 0, cssW, cssH);
      const stepX = niceStep(xmax - xmin, Math.max(4, Math.floor(cssW / 85)));
      const stepY = niceStep(ymax - ymin, Math.max(3, Math.floor(cssH / 60)));
      // خطوط شبکه
      g.lineWidth = 1;
      for (let x = Math.ceil(xmin / stepX) * stepX; x <= xmax + stepX * 1e-9; x += stepX) {
        g.strokeStyle = Math.abs(x) < stepX * 1e-9 ? 'rgba(148,163,184,.55)' : 'rgba(148,163,184,.16)';
        const px = Math.round(X(x)) + 0.5;
        g.beginPath(); g.moveTo(px, 0); g.lineTo(px, cssH); g.stroke();
      }
      for (let y = Math.ceil(ymin / stepY) * stepY; y <= ymax + stepY * 1e-9; y += stepY) {
        g.strokeStyle = Math.abs(y) < stepY * 1e-9 ? 'rgba(148,163,184,.55)' : 'rgba(148,163,184,.16)';
        const py = Math.round(Y(y)) + 0.5;
        g.beginPath(); g.moveTo(0, py); g.lineTo(cssW, py); g.stroke();
      }
      // محورها
      const axisY = Math.min(cssH - 1, Math.max(1, Y(0))), axisX = Math.min(cssW - 1, Math.max(1, X(0)));
      g.strokeStyle = 'rgba(226,232,240,.8)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(0, axisY); g.lineTo(cssW, axisY); g.stroke();
      g.beginPath(); g.moveTo(axisX, 0); g.lineTo(axisX, cssH); g.stroke();
      // برچسب‌ها
      g.font = '600 11px Vazirmatn, Tahoma, sans-serif'; g.fillStyle = '#9fb0d0';
      g.textAlign = 'center'; g.textBaseline = 'top';
      const labelY = axisY > cssH - 22 ? axisY - 17 : Math.min(cssH - 15, axisY + 5);
      for (let x = Math.ceil(xmin / stepX) * stepX; x <= xmax + stepX * 1e-9; x += stepX) {
        if (Math.abs(x) < stepX * 1e-9) continue;
        const px = X(x);
        if (px < 22 || px > cssW - 22) continue;
        g.fillText(fmtTick(x, stepX), px, labelY);
      }
      g.textAlign = 'right'; g.textBaseline = 'middle';
      const labelX = axisX < 46 ? axisX + 6 : axisX - 6;
      g.textAlign = axisX < 46 ? 'left' : 'right';
      for (let y = Math.ceil(ymin / stepY) * stepY; y <= ymax + stepY * 1e-9; y += stepY) {
        if (Math.abs(y) < stepY * 1e-9) continue;
        const py = Y(y);
        if (py < 12 || py > cssH - 12) continue;
        g.fillText(fmtTick(y, stepY), labelX, py);
      }
      g.fillStyle = '#67e8f9'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('y', axisX + 7, 6);
      g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText('x', cssW - 6, axisY - 5);
      // منحنی
      const span = ymax - ymin;
      g.save();
      g.beginPath(); g.rect(0, 0, cssW, cssH); g.clip();
      g.strokeStyle = '#22d3ee'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.lineCap = 'round';
      g.shadowColor = 'rgba(34,211,238,.55)'; g.shadowBlur = 8;
      g.beginPath();
      let pen = false, prevY = null;
      const n = Math.round(cssW * 2);
      for (let i = 0; i <= n; i++) {
        const x = xmin + (xmax - xmin) * i / n;
        let y;
        try { y = compiled(x); } catch { y = NaN; }
        if (typeof y !== 'number' || !Number.isFinite(y)) { pen = false; prevY = null; continue; }
        const px = X(x), py = Y(y);
        // شکست در نزدیکی مجانب (پرش بزرگ)
        const off = y < ymin - span * 2 || y > ymax + span * 2;
        if (pen && prevY !== null && Math.abs(y - prevY) > span * 1.4) { pen = false; }
        if (off) { pen = false; prevY = y; continue; }
        if (!pen) { g.moveTo(px, py); pen = true; } else g.lineTo(px, py);
        prevY = y;
      }
      g.stroke();
      g.restore();
    }
    root.querySelector('#xtPlotDraw').addEventListener('click', () => draw(true));
    fnInp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); draw(true); } });
    autoCb.addEventListener('change', () => { syncAuto(); if (lastExpr) draw(false); });
    $$(root, '[data-fn]').forEach(b => b.addEventListener('click', () => { fnInp.value = b.dataset.fn; draw(true); }));
    function zoom(factor) {
      const cx = (view.xmin + view.xmax) / 2, cy = (view.ymin + view.ymax) / 2, hw = (view.xmax - view.xmin) / 2 * factor, hh = (view.ymax - view.ymin) / 2 * factor;
      xminInp.value = String(Number((cx - hw).toPrecision(8))); xmaxInp.value = String(Number((cx + hw).toPrecision(8)));
      if (!autoCb.checked) { yminInp.value = String(Number((cy - hh).toPrecision(8))); ymaxInp.value = String(Number((cy + hh).toPrecision(8))); }
      if (lastExpr) { fnInp.value = lastExpr; draw(false); }
    }
    root.querySelector('#xtPlotZoomIn').addEventListener('click', () => zoom(0.75));
    root.querySelector('#xtPlotZoomOut').addEventListener('click', () => zoom(1.33));
    root.querySelector('#xtPlotReset').addEventListener('click', () => { xminInp.value = '-10'; xmaxInp.value = '10'; autoCb.checked = true; syncAuto(); draw(false); });
    let resizeTimer = null;
    const onResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (canvas.isConnected && fn && lastExpr) { try { renderCanvas(compileExpr(lastExpr, 'x')); } catch { /* ignore */ } } }, 150); };
    window.addEventListener('resize', onResize);
    syncAuto();
    // اولین رسم بدون XP تا کاربر با دکمه یا Enter خودش XP بگیرد
    setTimeout(() => { try { draw(false); } catch { /* ignore */ } }, 60);
    return () => { window.removeEventListener('resize', onResize); clearTimeout(resizeTimer); };
  });

  /* ---------- سطح ۲۰: آزمون نهایی استاد SAM ---------- */
  X.registerTool('master', (root, ctx) => {
    const CERT_KEY = 'sam_xp_master_cert_v1';
    const POOL = [
      { topic: 'جبر', q: 'اگر 2x + 5 = 17 باشد، x چند است؟', options: ['۵', '۶', '۷', '۱۱'], answer: 1, why: '۲x = ۱۷ − ۵ = ۱۲ ← x = ۶.' },
      { topic: 'جبر', q: 'حاصل بسط (x + 3)² کدام است؟', options: ['x² + 9', 'x² + 6x + 9', 'x² + 3x + 9', 'x² + 6x + 3'], answer: 1, why: '(a+b)² = a² + 2ab + b² ← x² + 6x + 9.' },
      { topic: 'جبر', q: 'ریشه‌های معادلهٔ x² − 5x + 6 = 0 کدام‌اند؟', options: ['۲ و ۳', '−۲ و −۳', '۱ و ۶', '−۱ و −۶'], answer: 0, why: 'دو عدد که جمعشان ۵ و ضربشان ۶ باشد: ۲ و ۳.' },
      { topic: 'هندسه', q: 'مساحت مثلثی با اضلاع ۶، ۸ و ۱۰ چقدر است؟', options: ['۲۴', '۴۸', '۳۰', '۴۰'], answer: 0, why: '۶² + ۸² = ۱۰² پس مثلث قائم‌الزاویه است: مساحت = (۶×۸)÷۲ = ۲۴.' },
      { topic: 'هندسه', q: 'محیط دایره‌ای به شعاع ۵ چقدر است؟ (π ≈ ۳٫۱۴)', options: ['۱۵٫۷', '۳۱٫۴', '۷۸٫۵', '۶۲٫۸'], answer: 1, why: 'محیط = ۲πr = ۲ × ۳٫۱۴ × ۵ = ۳۱٫۴.' },
      { topic: 'هندسه', q: 'حجم مکعبی به یال ۳ چقدر است؟', options: ['۹', '۲۷', '۵۴', '۸۱'], answer: 1, why: 'حجم مکعب = a³ = ۳³ = ۲۷.' },
      { topic: 'هندسه', q: 'قطر مربعی به ضلع ۶ چقدر است؟', options: ['۱۲', '۶√۲', '۶√۳', '۳۶'], answer: 1, why: 'با فیثاغورس: d = √(۶² + ۶²) = ۶√۲.' },
      { topic: 'مثلثات', q: 'مقدار sin(۳۰°) چند است؟', options: ['۱/۲', '√۳/۲', '۱', '√۲/۲'], answer: 0, why: 'در مثلث ۳۰-۶۰-۹۰ ضلع مقابل زاویهٔ ۳۰ نصف وتر است: sin ۳۰° = ۱/۲.' },
      { topic: 'مثلثات', q: 'مقدار cos(۰) + sin(۰) چند است؟', options: ['۰', '۱', '۲', '−۱'], answer: 1, why: 'cos ۰ = ۱ و sin ۰ = ۰؛ پس مجموع ۱ است.' },
      { topic: 'آمار', q: 'میانگین داده‌های ۴، ۸، ۱۰ و ۱۴ چقدر است؟', options: ['۸', '۹', '۱۰', '۱۲'], answer: 1, why: 'مجموع = ۳۶ و تعداد = ۴ ← میانگین = ۹.' },
      { topic: 'آمار', q: 'میانهٔ داده‌های ۳، ۷، ۹، ۱۲ و ۱۵ کدام است؟', options: ['۷', '۹', '۱۲', '۱۰٫۵'], answer: 1, why: 'داده‌ها مرتب‌اند و تعداد فرد است؛ عدد وسط ۹ است.' },
      { topic: 'احتمال', q: 'احتمال آمدن عدد زوج در پرتاب یک تاس سالم چقدر است؟', options: ['۱/۳', '۱/۲', '۲/۳', '۱/۶'], answer: 1, why: 'سه عدد زوج از شش حالت (۲، ۴، ۶): ۳/۶ = ۱/۲.' },
      { topic: 'ترکیبیات', q: 'مقدار C(۵, ۲) چند است؟', options: ['۱۰', '۲۰', '۵', '۱۵'], answer: 0, why: 'C(۵,۲) = ۵! ÷ (۲!×۳!) = ۱۲۰ ÷ ۱۲ = ۱۰.' },
      { topic: 'ترکیبیات', q: 'سه کتاب متفاوت به چند طریق می‌توانند کنار هم چیده شوند؟', options: ['۳', '۶', '۹', '۱۲'], answer: 1, why: '۳! = ۳×۲×۱ = ۶.' },
      { topic: 'درصد', q: '۱۵٪ از ۴۰۰ چند است؟', options: ['۴۵', '۶۰', '۷۵', '۵۰'], answer: 1, why: '۴۰۰ × ۱۵ ÷ ۱۰۰ = ۶۰.' },
      { topic: 'درصد', q: 'قیمت کالایی ۸۰٬۰۰۰ تومان است و ۲۵٪ تخفیف می‌خورد. قیمت نهایی چقدر است؟', options: ['۵۵٬۰۰۰', '۶۰٬۰۰۰', '۶۵٬۰۰۰', '۷۰٬۰۰۰'], answer: 1, why: 'تخفیف = ۲۰٬۰۰۰ تومان؛ قیمت نهایی = ۸۰٬۰۰۰ − ۲۰٬۰۰۰ = ۶۰٬۰۰۰.' },
      { topic: 'حساب دیفرانسیل', q: 'مشتق تابع x³ کدام است؟', options: ['x²', '3x²', '3x', 'x³/3'], answer: 1, why: 'با قاعدهٔ توان: d/dx (x^n) = n·x^(n−1) ← ۳x².' },
      { topic: 'حساب دیفرانسیل', q: 'مشتق تابع sin(x) کدام است؟', options: ['cos(x)', '−cos(x)', 'sin(x)', '−sin(x)'], answer: 0, why: 'مشتق سینوس، کسینوس است.' },
      { topic: 'عدد', q: 'حاصل ۲^۵ + ۳² چند است؟', options: ['۳۲', '۴۱', '۴۵', '۴۹'], answer: 1, why: '۲^۵ = ۳۲ و ۳² = ۹ ← ۳۲ + ۹ = ۴۱.' },
      { topic: 'جبر', q: 'اگر 3x − 7 = 2x + 5 باشد، x چند است؟', options: ['−۱۲', '۲', '۱۲', '۵'], answer: 2, why: '۳x − ۲x = ۵ + ۷ ← x = ۱۲.' }
    ];
    const PASS = 7, COUNT = 10;
    function shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    const loadCert = () => { try { const c = JSON.parse(localStorage.getItem(CERT_KEY) || 'null'); return c && typeof c.score === 'number' ? c : null; } catch { return null; } };
    const persistCert = c => { try { localStorage.setItem(CERT_KEY, JSON.stringify(c)); } catch { /* ignore */ } };
    let state = null, cert = loadCert();
    const faDateNow = () => { try { return new Date().toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }); } catch { return X.today(); } };
    function renderIntro() {
      cert = loadCert();
      const hasCert = !!cert;
      root.innerHTML = '<div class="xt-cardnum" style="min-height:150px">'
        + '<div><div style="font-size:2.3rem">🎓</div><strong style="font-size:1.25rem">آزمون نهایی استاد SAM</strong>'
        + `<div class="xt-cardrank">${fa(COUNT)} سؤال چندگزینه‌ای از جبر، هندسه، مثلثات، آمار، احتمال، ترکیبیات، درصد و مشتق</div>`
        + `<small style="display:block;max-width:460px;margin:0 auto">نمرهٔ قبولی: ${fa(PASS)} از ${fa(COUNT)} · با قبولی، گواهی «استاد SAM» به نام تو صادر و در همین مرورگر ذخیره می‌شود.</small></div></div>`
        + (hasCert ? `<div class="xt-out good" style="margin-top:12px"><h4>🎓 گواهی فعلی تو</h4><div class="xt-kv">`
          + kv('نام', escapeHtml(cert.name || X.getProfile().name || 'استاد SAM')) + kv('نمره', `${fa(cert.score)} از ${fa(cert.total || COUNT)}`) + kv('تاریخ', escapeHtml(cert.date || '—')) + kv('شمارهٔ گواهی', ltr(cert.serial || '—')) + '</div></div>' : '')
        + '<div class="xt-actions" style="justify-content:center;margin-top:14px"><button type="button" class="sam-btn primary" id="xtMasterStart">' + (hasCert ? 'آزمون دوباره (بهبود نمره) 🔁' : 'شروع آزمون 🚀') + '</button></div>'
        + '<p class="xt-note">سؤال‌ها و گزینه‌ها در هر نوبت بُر‌خورده می‌شوند. تا آخر آزمون نمی‌توانی پاسخ‌ها را عوض کنی؛ پس با دقت انتخاب کن. بعد از پایان، پاسخ درست همهٔ سؤال‌ها را می‌بینی.</p>';
      root.querySelector('#xtMasterStart').addEventListener('click', startExam);
    }
    function startExam() {
      const chosen = shuffle(POOL).slice(0, COUNT).map(p => {
        const correctText = p.options[p.answer];
        const opts = shuffle(p.options);
        return { topic: p.topic, q: p.q, why: p.why, options: opts, answer: opts.indexOf(correctText), correctText };
      });
      state = { questions: chosen, index: 0, answers: new Array(COUNT).fill(null), selected: null };
      renderQuestion();
    }
    function renderQuestion() {
      const q = state.questions[state.index], i = state.index;
      const letters = ['الف', 'ب', 'پ', 'ت'];
      root.innerHTML = '<div class="xt-row" style="justify-content:space-between;background:transparent;border:0;padding:0">'
        + `<span class="xt-badge">${escapeHtml(q.topic)}</span><span class="xt-note" style="margin:0">سؤال ${fa(i + 1)} از ${fa(COUNT)}</span></div>`
        + `<div class="xt-progress" aria-hidden="true"><span style="width:${((i) / COUNT * 100).toFixed(1)}%"></span></div>`
        + `<div class="xt-box" style="margin-top:10px"><div style="font-size:1.08rem;font-weight:800;line-height:2;color:#fff;margin-bottom:10px">${fa(i + 1)}) ${escapeHtml(q.q)}</div>`
        + '<div class="xt-list" id="xtMasterOpts">' + q.options.map((opt, oi) => `<button type="button" class="xt-opt" data-mo="${oi}"><b>${letters[oi]})</b> <span>${escapeHtml(opt)}</span></button>`).join('') + '</div></div>'
        + `<div class="xt-actions" style="justify-content:space-between"><button type="button" class="sam-btn ghost xt-mini" id="xtMasterQuit" style="margin-inline-end:auto">انصراف از آزمون</button>`
        + `<button type="button" class="sam-btn primary" id="xtMasterNext" ${state.selected === null ? 'disabled' : ''}>${i === COUNT - 1 ? 'پایان آزمون و دیدن نتیجه 🏁' : 'سؤال بعدی ⏭'}</button></div>`;
      root.querySelectorAll('#xtMasterOpts [data-mo]').forEach(btn => {
        if (state.selected === Number(btn.dataset.mo)) btn.classList.add('selected');
        btn.addEventListener('click', () => {
          state.selected = Number(btn.dataset.mo);
          root.querySelectorAll('#xtMasterOpts [data-mo]').forEach(b => b.classList.toggle('selected', b === btn));
          root.querySelector('#xtMasterNext').disabled = false;
        });
      });
      root.querySelector('#xtMasterQuit').addEventListener('click', () => { state = null; renderIntro(); });
      root.querySelector('#xtMasterNext').addEventListener('click', () => {
        if (state.selected === null) return;
        state.answers[state.index] = state.selected;
        if (state.index === COUNT - 1) finishExam();
        else { state.index += 1; state.selected = null; renderQuestion(); }
      });
    }
    function finishExam() {
      const score = state.questions.reduce((s, q, i) => s + (state.answers[i] === q.answer ? 1 : 0), 0);
      const passed = score >= PASS;
      let newCert = null;
      if (passed) {
        const prev = loadCert();
        const name = X.getProfile().name || 'استاد SAM';
        if (!prev || score >= prev.score) {
          newCert = { name, score, total: COUNT, date: faDateNow(), at: Date.now(), serial: 'SAM-M-' + Math.random().toString(36).slice(2, 7).toUpperCase() + '-' + String(Date.now()).slice(-4) };
          persistCert(newCert);
        }
        ctx.use();
      }
      const html = '<div class="xt-out ' + (passed ? 'good' : 'bad') + '" style="margin-top:0">'
        + `<h4 style="font-size:1.1rem;text-align:center">${passed ? '🎉 تبریک! تو در آزمون استاد SAM قبول شدی' : 'هنوز آماده نیستی؛ اما می‌توانی دوباره تلاش کنی'}</h4>`
        + `<div style="text-align:center;font-size:2.2rem;font-weight:900;color:${passed ? '#ffe58a' : '#fca5a5'};line-height:1.4">${fa(score)} از ${fa(COUNT)}</div>`
        + `<p class="xt-note" style="text-align:center">${passed ? 'نمرهٔ قبولی ' + fa(PASS) + ' از ' + fa(COUNT) + ' بود. گواهی تو در بخش «پیشرفت من» و کارت شناسایی هم دیده می‌شود.' : 'برای قبولی به ' + fa(PASS) + ' پاسخ درست نیاز داری؛ پاسخ درست سؤال‌ها را مرور کن و دوباره امتحان بده.'}</p>`;
      let certHtml = '';
      if (passed) {
        const shown = newCert || loadCert();
        if (shown) certHtml = '<div class="xt-cardnum" style="min-height:170px;margin-top:12px;border-color:rgba(255,210,63,.65)"><div>'
          + '<div style="font-size:1.8rem">🎓</div><small style="letter-spacing:.08em;color:#ffe58a">گواهی رسمی SAM MATH</small>'
          + `<div class="xt-cardname" style="font-size:1.4rem">${escapeHtml(shown.name || 'استاد SAM')}</div>`
          + '<div class="xt-cardrank">به عنوان «استاد SAM» — سطح ۲۰ · بالاترین سطح</div>'
          + `<div class="xt-cardxp" style="font-size:1.5rem">نمرهٔ ${fa(shown.score)} از ${fa(shown.total || COUNT)}</div>`
          + `<small>تاریخ صدور: ${escapeHtml(shown.date || '—')} · شمارهٔ گواهی: <span class="xt-ltr">${escapeHtml(shown.serial || '—')}</span></small></div></div>`
          + '<div class="xt-actions" style="justify-content:center;margin-top:8px"><button type="button" class="sam-btn ghost xt-mini" id="xtMasterCopy">📋 کپی متن گواهی</button><span class="xt-note" id="xtMasterCopyMsg" style="margin:0"></span></div>';
      }
      let review = '<div class="xt-steps" style="margin-top:12px;text-align:right">';
      state.questions.forEach((q, i) => {
        const ok = state.answers[i] === q.answer;
        const picked = state.answers[i] === null ? 'بی‌پاسخ' : q.options[state.answers[i]];
        const letters = ['الف', 'ب', 'پ', 'ت'];
        review += `<div class="xt-step" style="border-color:${ok ? 'rgba(52,211,153,.35)' : 'rgba(248,113,113,.35)'}"><b>${ok ? '✅' : '❌'} سؤال ${fa(i + 1)} (${escapeHtml(q.topic)}):</b> ${escapeHtml(q.q)}<br>`
          + `<span style="color:#9fb0d0">پاسخ تو: ${escapeHtml(picked)}${ok ? '' : ' · پاسخ درست: ' + escapeHtml(letters[q.answer]) + ') ' + escapeHtml(q.correctText)}</span><br>💡 ${escapeHtml(q.why)}</div>`;
      });
      review += '</div>';
      root.innerHTML = html + certHtml + review
        + '<div class="xt-actions" style="justify-content:center;margin-top:12px"><button type="button" class="sam-btn primary" id="xtMasterAgain">' + (passed ? 'آزمون دوباره 🔁' : 'تلاش دوباره 🚀') + '</button>'
        + '<button type="button" class="sam-btn ghost xt-mini" id="xtMasterHome">صفحهٔ اصلی آزمون</button></div>';
      const copyBtn = root.querySelector('#xtMasterCopy');
      if (copyBtn) copyBtn.addEventListener('click', () => {
        const shown = loadCert();
        if (!shown) return;
        const txt = `🎓 گواهی استاد SAM — SAM MATH\n👤 ${shown.name || 'استاد SAM'}\n⭐ سطح ۲۰ از ۲۰ · بالاترین سطح\n📝 نمرهٔ آزمون نهایی: ${fa(shown.score)} از ${fa(shown.total || COUNT)}\n📅 تاریخ صدور: ${shown.date || '—'}\n🔖 شمارهٔ گواهی: ${shown.serial || '—'}`;
        copyText(txt, ok => { const m = root.querySelector('#xtMasterCopyMsg'); if (m) m.textContent = ok ? 'کپی شد ✓' : 'کپی نشد'; if (ok) ctx.toast('متن گواهی کپی شد 📋', 'گواهی استاد SAM'); });
      });
      root.querySelector('#xtMasterAgain').addEventListener('click', startExam);
      root.querySelector('#xtMasterHome').addEventListener('click', () => { state = null; renderIntro(); });
    }
    renderIntro();
  });

})();
