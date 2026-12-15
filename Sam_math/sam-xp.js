/* SAM MATH · موتور پیشرفت: XP، سطح (تا ۲۰)، امکانات بازشده، معمای روزانه و HUD
   همهٔ داده‌ها فقط در localStorage همین مرورگر ذخیره می‌شود و بین دستگاه‌ها/مرورگرها مشترک نیست. */
'use strict';
(() => {
  const PROFILE_KEY = 'sam_profile_v1';
  const DAILY_KEY = 'sam_xp_daily_v1';
  const PROMPTED_KEY = 'sam_name_prompted_v1';
  const MAX_LEVEL = 20;

  /* XP لازم برای شروع هر سطح (سطح ۱ تا ۲۰) */
  const LEVEL_XP = [0, 30, 80, 150, 240, 350, 485, 645, 830, 1040, 1280, 1550, 1850, 2180, 2545, 2945, 3385, 3865, 4390, 4960];
  const RANKS = [
    'تازه‌وارد', 'کاوشگر', 'نوآموز', 'حسابگر', 'نوجوان ریاضی',
    'حل‌المسائل', 'تحلیلگر', 'استاد کوچک', 'ریاضی‌دان جوان', 'ستارهٔ کلاس',
    'محاسب دقیق', 'هندسه‌پژوه', 'سخنور عدد', 'متمرکز کوشا', 'نکته‌سنج',
    'مسئله‌ساز', 'تبدیل‌گر', 'عددشناس', 'مختصات‌دان', 'استاد SAM'
  ];

  /* ۲۰ امکانه واقعی که با هر سطح باز می‌شود؛ رندر هر کدام در sam-xp-tools.js است */
  const UNLOCKS = [
    { level: 1,  id: 'idcard',        icon: '🪪', title: 'کارت شناسایی ریاضی',        desc: 'کارت هویت و پیشرفت تو با نام، سطح، لقب و XP؛ قابل کپی و اشتراک‌گذاری.' },
    { level: 2,  id: 'scratchpad',    icon: '📝', title: 'دفترچهٔ محاسبهٔ سریع',      desc: 'محاسبهٔ عبارت‌های ریاضی با پرانتز، توان، رادیکال و توابع، همراه با تاریخچه.' },
    { level: 3,  id: 'formulas',      icon: '📚', title: 'جعبهٔ فرمول‌های ریاضی',     desc: 'بیش از ۴۰ فرمول پرکاربرد با جست‌وجو و کپی سریع برای مرور و امتحان.' },
    { level: 4,  id: 'discount',      icon: '🏷️', title: 'ماشین‌حساب تخفیف و درصد',   desc: 'قیمت نهایی، سود، تخفیف و مالیات را قدم‌به‌قدم و دقیق حساب کن.' },
    { level: 5,  id: 'fractions',     icon: '½',  title: 'مقایسه‌گر و ساده‌ساز کسرها', desc: 'مقایسهٔ دقیق دو کسر، ساده‌سازی، نمایش اعشاری و مخرج مشترک.' },
    { level: 6,  id: 'triangle',      icon: '📐', title: 'حل‌کنندهٔ مثلث قائم‌الزاویه', desc: 'ضلع گمشده، مساحت، محیط و زاویه‌ها را با مراحل حل پیدا کن.' },
    { level: 7,  id: 'stats',         icon: '📊', title: 'آمارگان',                   desc: 'میانگین، میانه، مد، دامنه، واریانس و انحراف معیار یک فهرست عدد.' },
    { level: 8,  id: 'combinatorics', icon: '🎲', title: 'ماشین‌حساب ترکیبیات',       desc: 'فاکتوریل، جایگشت و ترکیب را حتی با عددهای بزرگ حساب کن.' },
    { level: 9,  id: 'dateconv',      icon: '📅', title: 'مبدل تاریخ جلالی و میلادی', desc: 'تبدیل دوطرفهٔ تاریخ شمسی و میلادی با نمایش روز هفته.' },
    { level: 10, id: 'agecalc',       icon: '🎂', title: 'ماشین‌حساب سن و فاصلهٔ تاریخ', desc: 'سن دقیق به سال، ماه و روز یا فاصلهٔ دو تاریخ را حساب کن.' },
    { level: 11, id: 'loan',          icon: '🏦', title: 'ماشین‌حساب قسط و سود وام',   desc: 'قسط ماهانه، سود کل و جدول خلاصهٔ بازپرداخت را ببین.' },
    { level: 12, id: 'areaperim',     icon: '⬛', title: 'مساحت و محیط اشکال',        desc: 'مساحت و محیط دایره، مستطیل، مثلث، ذوزنقه و لوزی را حساب کن.' },
    { level: 13, id: 'numwords',      icon: '🔤', title: 'عدد به حروف فارسی',         desc: 'عددهای بزرگ را به حروف فارسی و همچنین به رقم‌های جدا‌شده تبدیل کن.' },
    { level: 14, id: 'pomodoro',      icon: '🍅', title: 'تایمر تمرکز پومودورو',      desc: 'با تایمر ۲۵ دقیقه‌ای مطالعه کن و بین دورها ۵ دقیقه استراحت کن.' },
    { level: 15, id: 'unitprice',     icon: '⚖️', title: 'مقایسهٔ قیمت واحد',         desc: 'کدام بسته به‌صرفه‌تر است؟ قیمت هر واحد و درصد اختلاف را ببین.' },
    { level: 16, id: 'flashcards',    icon: '🃏', title: 'فلش‌کارت فرمول‌ها',         desc: 'فرمول‌ها را با فلش‌کارت ورق بزن، جواب را ببین و مرور کن.' },
    { level: 17, id: 'practice',      icon: '✏️', title: 'تمرین‌ساز هوشمند',          desc: 'با انتخاب پایه و موضوع، تمرین تازه بساز و پاسخ را با راه‌حل ببین.' },
    { level: 18, id: 'recipescale',   icon: '🥣', title: 'مقیاس‌دهندهٔ دستور و واحد', desc: 'مقدار مواد یک دستور را برای تعداد نفرات جدید مقیاس کن و واحدها را تبدیل کن.' },
    { level: 19, id: 'plotter',       icon: '📈', title: 'نمودارساز تابع',            desc: 'تابع را روی نمودار مختصات بکش، دامنه را عوض کن و مقدارها را بررسی کن.' },
    { level: 20, id: 'master',        icon: '🏆', title: 'آزمون نهایی استاد SAM',     desc: 'در آزمون ۱۰ سؤالی جامع شرکت کن و در صورت قبولی گواهی استاد SAM بگیری.' }
  ];

  /* منابع XP، سقف روزانه (به وقت تهران) و گام هر بار */
  const REWARDS = {
    visit:          { cap: 5,  step: 5,  label: 'بازدید روزانه',                 full: 'یک بار در روز' },
    riddle:         { cap: 30, step: 30, label: 'معمای روز',                     full: 'یک معما در روز' },
    calc:           { cap: 10, step: 2,  label: 'محاسبه در ماشین‌حساب',          full: 'هر محاسبه +۲' },
    tools:          { cap: 12, step: 3,  label: 'استفاده از ابزارها',            full: 'هر استفاده +۳' },
    'game-correct': { cap: 20, step: 1,  label: 'پاسخ درست در بازی',             full: 'هر پاسخ +۱' },
    'game-finish':  { cap: 10, step: 5,  label: 'تمام کردن بازی',                full: 'هر بازی +۵' },
    'ai-chat':      { cap: 16, step: 2,  label: 'پاسخ موفق SAM AI',              full: 'هر پاسخ +۲' },
    exam:           { cap: 20, step: 20, label: 'ساخت آزمون',                    full: 'بر اساس نمره، تا +۲۰' },
    'scanner-solve':{ cap: 30, step: 15, label: 'حل سؤال با اسکنر هوشمند',       full: 'هر اسکن موفق +۱۵' },
    'memory-save':  { cap: 12, step: 4,  label: 'ذخیره در حافظهٔ SAM AI',        full: 'هر موضوع جدید +۴' }
  };

  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const fa = v => String(v ?? '').replace(/\d/g, d => FA_DIGITS[+d]);
  function faNum(value, digits = 0) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    let s;
    try { s = n.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 }); }
    catch { s = String(Math.round(n * 10 ** digits) / 10 ** digits); }
    return s.replace(/,/g, '٬').replace(/\./g, '٫').replace(/-/g, '−').replace(/\d/g, d => FA_DIGITS[+d]);
  }
  const normalizeDigits = s => String(s ?? '')
    .replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)])
    .replace(/[٠-٩]/g, d => '0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)]);
  const toEn = s => normalizeDigits(s).replace(/[٫]/g, '.').replace(/[٬]/g, '').replace(/[−–—]/g, '-');
  const parseNum = v => {
    const s = toEn(v).replace(/[,،\s]/g, '').trim();
    if (!s) return NaN;
    const n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  };
  const cleanName = s => Array.from(String(s ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 24).join('');
  const clone = o => { try { return JSON.parse(JSON.stringify(o)); } catch { return o; } };

  /* ---------- ذخیره‌سازی با پشتیبان حافظه (اگر مرورگر localStorage را بست) ---------- */
  const memoryStore = {};
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null || raw === undefined ? fallback : JSON.parse(raw);
    } catch {
      return key in memoryStore ? clone(memoryStore[key]) : fallback;
    }
  }
  function writeJSON(key, value) {
    memoryStore[key] = clone(value);
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }
  function readFlag(key) {
    try { return localStorage.getItem(key) === '1'; } catch { return memoryStore[key] === true; }
  }
  function writeFlag(key) {
    memoryStore[key] = true;
    try { localStorage.setItem(key, '1'); } catch { /* ignore */ }
  }

  /* ---------- تاریخ به وقت تهران (UTC+3:30، بدون ساعت تابستانی) ---------- */
  function tehranParts(date = new Date()) {
    const t = new Date(date.getTime() + 3.5 * 3600000);
    const y = t.getUTCFullYear(), m = t.getUTCMonth() + 1, d = t.getUTCDate();
    return { y, m, d, hour: t.getUTCHours(), minute: t.getUTCMinutes(), dayNum: Math.floor(Date.UTC(y, m - 1, d) / 86400000) };
  }
  function today() {
    const p = tehranParts();
    return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  }
  function hoursToTehranMidnight() {
    const nowTehran = Date.now() + 3.5 * 3600000;
    const rem = 86400000 - (((nowTehran % 86400000) + 86400000) % 86400000);
    const h = Math.floor(rem / 3600000), m = Math.floor((rem % 3600000) / 60000);
    return `${fa(h)} ساعت و ${fa(m)} دقیقه`;
  }
  function faDate(dateLike) {
    try { return new Date(dateLike).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }); }
    catch { return ''; }
  }

  /* ---------- سطح و XP ---------- */
  function levelFor(xp) {
    const v = Math.max(0, Math.floor(Number(xp) || 0));
    let lv = 1;
    for (let i = 0; i < LEVEL_XP.length; i++) if (v >= LEVEL_XP[i]) lv = i + 1;
    return Math.min(MAX_LEVEL, lv);
  }
  function levelInfo(xp) {
    const v = Math.max(0, Math.floor(Number(xp) || 0));
    const level = levelFor(v);
    const floor = LEVEL_XP[level - 1];
    const isMax = level >= MAX_LEVEL;
    const nextFloor = isMax ? null : LEVEL_XP[level];
    const span = isMax ? 1 : (nextFloor - floor);
    const into = isMax ? 1 : Math.max(0, v - floor);
    const percent = isMax ? 100 : Math.max(0, Math.min(100, Math.round(into / span * 100)));
    return {
      xp: v, level, rank: RANKS[level - 1], floor, nextFloor, isMax, into, span, percent,
      remaining: isMax ? 0 : Math.max(0, nextFloor - v),
      nextUnlock: isMax ? null : UNLOCKS[level]
    };
  }

  function getProfile() {
    let p = readJSON(PROFILE_KEY, null);
    if (!p || typeof p !== 'object' || Array.isArray(p)) p = {};
    const out = { ...p };
    out.name = typeof out.name === 'string' ? cleanName(out.name) : '';
    out.joinedAt = Number.isFinite(+out.joinedAt) && +out.joinedAt > 0 ? +out.joinedAt : Date.now();
    out.xp = Math.max(0, Math.floor(Number(out.xp) || 0));
    out.level = Number.isFinite(+p.level) && +p.level >= 1
      ? Math.min(MAX_LEVEL, Math.max(1, Math.floor(+p.level)))
      : levelFor(out.xp);
    out.history = Array.isArray(p.history)
      ? p.history.filter(h => h && Number.isFinite(+h.amount)).slice(-20).map(h => ({ at: Number(h.at) || Date.now(), amount: Math.max(0, Math.floor(+h.amount)), label: String(h.label || 'جایزه'), source: String(h.source || '') }))
      : [];
    return out;
  }

  function persistProfile(profile) {
    const p = { ...getProfile(), ...profile };
    p.name = cleanName(p.name);
    p.xp = Math.max(0, Math.floor(Number(p.xp) || 0));
    p.level = levelFor(p.xp);
    p.joinedAt = p.joinedAt || Date.now();
    p.history = Array.isArray(p.history) ? p.history.slice(-20) : [];
    writeJSON(PROFILE_KEY, p);
    const daily = loadDaily();
    try { window.dispatchEvent(new CustomEvent('sam:xp-changed', { detail: { profile: clone(p), info: levelInfo(p.xp), daily: clone(daily) } })); } catch { /* ignore */ }
    try { window.dispatchEvent(new CustomEvent('sam:profile-changed', { detail: { name: p.name } })); } catch { /* ignore */ }
    refreshUI();
    return p;
  }

  function freshDaily() { return { date: today(), amounts: {}, riddle: null }; }
  function loadDaily() {
    const d = readJSON(DAILY_KEY, null);
    if (!d || typeof d !== 'object' || d.date !== today()) return freshDaily();
    return {
      date: d.date,
      amounts: d.amounts && typeof d.amounts === 'object' ? d.amounts : {},
      riddle: d.riddle && typeof d.riddle === 'object' ? d.riddle : null
    };
  }
  function saveDaily(d) { writeJSON(DAILY_KEY, d); }
  function dailyTotal(d) {
    return Object.values((d && d.amounts) || {}).reduce((s, v) => s + (Number(v) || 0), 0);
  }

  /* ---------- اعطای XP ---------- */
  function applyXP(amount, source, label, daily) {
    const profile = getProfile();
    const oldLevel = levelFor(profile.xp);
    const xp = profile.xp + amount;
    const newLevel = levelFor(xp);
    const entry = { at: Date.now(), amount, label, source };
    profile.xp = xp;
    profile.history = [...profile.history, entry].slice(-20);
    const d = daily || loadDaily();
    d.amounts[source] = (Number(d.amounts[source]) || 0) + amount;
    saveDaily(d);
    persistProfile(profile);
    showToast(`+${fa(amount)} XP`, label, amount >= 20);
    pulseHud();
    if (newLevel > oldLevel) queueLevelUp(oldLevel, newLevel);
    return { awarded: amount, total: xp, level: newLevel, leveledUp: newLevel > oldLevel, profile: getProfile(), daily: d };
  }

  function reward(source, amount) {
    const cfg = REWARDS[source];
    if (!cfg) return { awarded: 0, total: getProfile().xp, level: levelFor(getProfile().xp), leveledUp: false };
    const daily = loadDaily();
    const used = Math.max(0, Number(daily.amounts[source]) || 0);
    const remaining = Math.max(0, cfg.cap - used);
    let want = amount === undefined || amount === null ? cfg.step : Number(amount);
    if (!Number.isFinite(want) || want <= 0) want = cfg.step;
    want = Math.floor(want);
    const actual = Math.min(want, remaining);
    if (actual <= 0) {
      return { awarded: 0, capped: true, total: getProfile().xp, level: levelFor(getProfile().xp), leveledUp: false, daily };
    }
    return applyXP(actual, source, cfg.label, daily);
  }

  function awardExam(score, total) {
    const s = Math.max(0, Number(score) || 0);
    const t = Math.max(1, Number(total) || 1);
    const amt = Math.max(2, Math.round(Math.max(0, Math.min(1, s / t)) * 20));
    return reward('exam', amt);
  }

  function addXP(amount, label = 'جایزهٔ ویژه', source = 'bonus') {
    const amt = Math.floor(Number(amount) || 0);
    if (amt <= 0) return { awarded: 0, total: getProfile().xp, level: levelFor(getProfile().xp), leveledUp: false };
    return applyXP(amt, source, label, loadDaily());
  }

  function setName(raw) {
    const name = cleanName(raw);
    if (!name) return false;
    const profile = getProfile();
    profile.name = name;
    profile.joinedAt = profile.joinedAt || Date.now();
    writeFlag(PROMPTED_KEY);
    persistProfile(profile);
    closeNamePrompt();
    showToast('نامت ثبت شد ✦', name, false);
    return true;
  }

  /* ---------- کپی متن (با پشتیبان) ---------- */
  function copyText(text, done) {
    const finish = ok => { if (typeof done === 'function') done(ok); };
    const value = String(text ?? '');
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.append(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        finish(ok);
      } catch { finish(false); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(() => finish(true), fallback);
    } else fallback();
  }

  /* ---------- رجیستری ابزارها ---------- */
  const toolRenderers = new Map();
  function registerTool(id, renderer) {
    if (typeof renderer === 'function') toolRenderers.set(id, renderer);
  }

  /* ---------- توست‌ها ---------- */
  let toastLayer = null;
  function ensureToastLayer() {
    if (toastLayer && document.body && document.body.contains(toastLayer)) return toastLayer;
    toastLayer = document.getElementById('samXpToasts');
    if (!toastLayer) {
      toastLayer = document.createElement('div');
      toastLayer.id = 'samXpToasts';
      toastLayer.className = 'sam-xp-toasts';
      toastLayer.setAttribute('aria-live', 'polite');
      document.body.append(toastLayer);
    }
    return toastLayer;
  }
  function showToast(title, sub = '', big = false) {
    if (!document.body) return;
    const layer = ensureToastLayer();
    const el = document.createElement('div');
    el.className = 'sam-xp-toast' + (big ? ' big' : '');
    const strong = document.createElement('strong');
    strong.textContent = title;
    el.append(strong);
    if (sub) {
      const small = document.createElement('small');
      small.textContent = sub;
      el.append(small);
    }
    layer.append(el);
    while (layer.children.length > 4) layer.firstElementChild.remove();
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 360);
    }, big ? 3800 : 2500);
  }
  function pulseHud() {
    const btn = document.getElementById('samHud');
    if (!btn) return;
    btn.classList.remove('sam-hud-pulse');
    void btn.offsetWidth;
    btn.classList.add('sam-hud-pulse');
    setTimeout(() => btn.classList.remove('sam-hud-pulse'), 800);
  }

  /* ---------- HUD گوشهٔ بالا-چپ ---------- */
  function mountHud() {
    if (document.getElementById('samHud')) return;
    let host = document.querySelector('.topbar .top-actions')
      || document.querySelector('.ai-header-actions')
      || document.querySelector('.top-actions');
    if (!host) {
      host = document.createElement('div');
      host.className = 'sam-hud-floating';
      document.body.append(host);
    }
    const btn = document.createElement('button');
    btn.id = 'samHud';
    btn.type = 'button';
    btn.className = 'sam-hud';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.title = 'پیشرفت من | سطح و XP';
    btn.innerHTML = '<span class="sam-hud-ring" aria-hidden="true"><span id="samHudLevel">۱</span></span>'
      + '<span class="sam-hud-info">'
      + '<span class="sam-hud-name" id="samHudName">مهمان</span>'
      + '<span class="sam-hud-meta"><span class="sam-hud-rank" id="samHudRank">تازه‌وارد</span><span class="sam-hud-xp" id="samHudXp">۰ XP</span></span>'
      + '<span class="sam-hud-bar" aria-hidden="true"><span id="samHudBar"></span></span>'
      + '</span>';
    btn.addEventListener('click', e => { e.stopPropagation(); toggleHudPop(); });
    host.append(btn);
  }
  function updateHud() {
    const p = getProfile();
    const info = levelInfo(p.xp);
    const set = (id, text) => { const n = document.getElementById(id); if (n) n.textContent = text; };
    set('samHudLevel', fa(info.level));
    set('samHudName', p.name || 'مهمان');
    set('samHudRank', info.rank);
    set('samHudXp', info.isMax ? `${faNum(p.xp)} XP` : `${faNum(p.xp)} XP`);
    const ring = document.querySelector('#samHud .sam-hud-ring');
    if (ring) ring.style.setProperty('--hud-p', info.percent + '%');
    const bar = document.getElementById('samHudBar');
    if (bar) bar.style.width = info.percent + '%';
  }

  let hudPop = null;
  function ensureHudPop() {
    if (hudPop) return hudPop;
    hudPop = document.createElement('div');
    hudPop.id = 'samXpHudPop';
    hudPop.className = 'sam-hud-pop';
    hudPop.hidden = true;
    hudPop.setAttribute('role', 'dialog');
    hudPop.setAttribute('aria-label', 'خلاصهٔ پیشرفت من');
    hudPop.addEventListener('click', e => {
      e.stopPropagation();
      const act = e.target.closest('[data-hud-action]');
      if (!act) return;
      const action = act.dataset.hudAction;
      if (action === 'close') closeHudPop();
      else if (action === 'progress') { closeHudPop(); openProgress(); }
      else if (action === 'riddle') { closeHudPop(); openRiddle(); }
    });
    document.body.append(hudPop);
    return hudPop;
  }
  function updateHudPop() {
    if (!hudPop) return;
    const p = getProfile();
    const info = levelInfo(p.xp);
    const daily = loadDaily();
    const rs = riddleStatus();
    const riddleLabel = rs.answered ? (daily.riddle && daily.riddle.correct ? 'معمای امروز ✓' : 'نتیجهٔ معمای امروز') : 'معمای امروز +۳۰ XP';
    const nextLine = info.isMax
      ? `🏆 به بالاترین سطح رسیده‌ای! سطح ${fa(MAX_LEVEL)} و لقب «${info.rank}».`
      : `🎁 جایزهٔ سطح ${fa(info.level + 1)}: ${info.nextUnlock ? info.nextUnlock.icon + ' ' + info.nextUnlock.title : '—'}<br><span style="color:#ffe58a">${fa(info.remaining)} XP</span> دیگر تا سطح بعدی.`;
    hudPop.innerHTML = '<div class="sam-hud-pop-head">'
      + '<span class="sam-hud-pop-avatar" aria-hidden="true">✦</span>'
      + `<span><span class="sam-hud-pop-name">${escapeHtml(p.name || 'مهمان')}</span><span class="sam-hud-pop-rank">سطح ${fa(info.level)} · ${escapeHtml(info.rank)}</span></span>`
      + '<button type="button" class="sam-hud-pop-close" data-hud-action="close" aria-label="بستن">✕</button></div>'
      + `<div class="sam-hud-pop-xp"><span>XP کل</span><b>${faNum(p.xp)}${info.isMax ? '' : ' / ' + faNum(info.nextFloor)}</b></div>`
      + `<div class="sam-hud-pop-bar"><span style="width:${info.percent}%"></span></div>`
      + `<p class="sam-hud-pop-next">${nextLine}</p>`
      + '<div class="sam-hud-pop-actions"><button type="button" class="sam-pop-main" data-hud-action="progress">پیشرفت من</button>'
      + `<button type="button" data-hud-action="riddle">${riddleLabel}</button></div>`;
  }
  function positionHudPop() {
    if (!hudPop) return;
    const btn = document.getElementById('samHud');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const w = hudPop.offsetWidth || 310;
    const h = hudPop.offsetHeight || 230;
    let left = Math.min(r.left, window.innerWidth - w - 12);
    left = Math.max(12, left);
    let top = r.bottom + 8;
    if (top + h > window.innerHeight - 10) top = Math.max(10, r.top - h - 8);
    hudPop.style.left = left + 'px';
    hudPop.style.top = top + 'px';
  }
  function toggleHudPop() {
    const btn = document.getElementById('samHud');
    if (!btn) return;
    ensureHudPop();
    if (hudPop.hidden) {
      updateHudPop();
      hudPop.hidden = false;
      positionHudPop();
      btn.setAttribute('aria-expanded', 'true');
    } else closeHudPop();
  }
  function closeHudPop() {
    if (hudPop) hudPop.hidden = true;
    const btn = document.getElementById('samHud');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ---------- قفل اسکرول هنگام باز بودن مودال‌ها ---------- */
  function syncScrollLock() {
    if (!document.documentElement) return;
    const any = !!document.querySelector('.sam-overlay:not([hidden]), .sam-levelup:not([hidden])');
    document.documentElement.style.overflow = any ? 'hidden' : '';
  }

  /* ---------- پرسش نام در اولین بازدید ---------- */
  function ensureNamePrompt() {
    if (document.getElementById('samNameOverlay')) return;
    const ov = document.createElement('div');
    ov.id = 'samNameOverlay';
    ov.className = 'sam-overlay';
    ov.hidden = true;
    ov.innerHTML = '<div class="sam-modal sam-name-modal" role="dialog" aria-modal="true" aria-labelledby="samNameTitle">'
      + '<button type="button" class="sam-modal-x" id="samNameClose" aria-label="بستن">✕</button>'
      + '<div class="sam-name-emoji" aria-hidden="true">✦</div>'
      + '<h2 id="samNameTitle">به SAM MATH خوش آمدی!</h2>'
      + '<p>اسمت چیه تا SAM MATH و SAM AI با هم صدات کنن؟ نامت فقط در همین مرورگر ذخیره می‌شه و هر وقت خواستی می‌تونی از بخش «پیشرفت من» عوضش کنی.</p>'
      + '<div class="sam-field"><label for="samNamePromptInput">نام نمایشی تو</label>'
      + '<input id="samNamePromptInput" type="text" maxlength="24" placeholder="مثلاً: سارا" autocomplete="off" enterkeyhint="done"></div>'
      + '<p class="sam-hint">بدون ثبت‌نام و بدون ارسال به سرور؛ همه‌چیز روی همین دستگاه می‌مونه.</p>'
      + '<div class="sam-name-actions"><button type="button" class="sam-btn primary" id="samNameSaveBtn">ذخیره و شروع ✦</button>'
      + '<button type="button" class="sam-link-btn" id="samNameSkipBtn">فعلاً بی‌نام ادامه می‌دم</button></div>'
      + '</div>';
    document.body.append(ov);
    const input = ov.querySelector('#samNamePromptInput');
    const submit = () => {
      const value = input.value.trim();
      if (!value) {
        input.placeholder = 'لطفاً اول یک نام بنویس…';
        input.focus();
        return;
      }
      setName(value);
    };
    ov.querySelector('#samNameSaveBtn').addEventListener('click', submit);
    ov.querySelector('#samNameSkipBtn').addEventListener('click', skipNamePrompt);
    ov.querySelector('#samNameClose').addEventListener('click', skipNamePrompt);
    ov.addEventListener('click', e => { if (e.target === ov) skipNamePrompt(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
    });
  }
  function openNamePrompt() {
    ensureNamePrompt();
    const ov = document.getElementById('samNameOverlay');
    if (!ov) return;
    const input = ov.querySelector('#samNamePromptInput');
    if (input) {
      input.value = getProfile().name || '';
      input.placeholder = 'مثلاً: سارا';
    }
    ov.hidden = false;
    syncScrollLock();
    setTimeout(() => { if (input && !ov.hidden) input.focus(); }, 80);
  }
  function closeNamePrompt() {
    const ov = document.getElementById('samNameOverlay');
    if (ov) ov.hidden = true;
    syncScrollLock();
  }
  function skipNamePrompt() {
    writeFlag(PROMPTED_KEY);
    closeNamePrompt();
  }
  function maybePromptName() {
    if (getProfile().name || readFlag(PROMPTED_KEY)) return;
    const other = document.querySelector('.sam-overlay:not([hidden]), .sam-levelup:not([hidden]), .sam-tool-overlay:not([hidden])');
    if (other) return;
    openNamePrompt();
  }

  /* ---------- جشن ارتقای سطح ---------- */
  const levelQueue = [];
  let levelBusy = false;
  function ensureLevelUpOverlay() {
    let ov = document.getElementById('samLevelUp');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'samLevelUp';
    ov.className = 'sam-levelup';
    ov.hidden = true;
    ov.innerHTML = '<div class="sam-levelup-rays" aria-hidden="true"></div>'
      + '<div class="sam-confetti" aria-hidden="true"></div>'
      + '<div class="sam-levelup-card" role="dialog" aria-modal="true" aria-labelledby="samLevelUpTitle">'
      + '<p class="sam-levelup-kicker" id="samLuKicker">🎉 ارتقای سطح!</p>'
      + '<div class="sam-levelup-badge"><div><small>سطح</small><strong id="samLuLevel">۲</strong></div></div>'
      + '<h2 id="samLevelUpTitle">سطح جدید باز شد!</h2>'
      + '<p class="sam-levelup-rank" id="samLuRank"></p>'
      + '<div class="sam-levelup-unlocks" id="samLuUnlocks"></div>'
      + '<div class="sam-levelup-actions"><button class="sam-btn gold" id="samLuView" type="button">دیدن امکانات بازشده</button>'
      + '<button class="sam-btn ghost" id="samLuContinue" type="button">ادامه</button></div>'
      + '</div>';
    document.body.append(ov);
    ov.querySelector('#samLuContinue').addEventListener('click', closeLevelUp);
    ov.querySelector('#samLuView').addEventListener('click', () => { closeLevelUp(); openProgress(); });
    return ov;
  }
  function queueLevelUp(from, to) {
    if (to <= from) return;
    levelQueue.push({ from, to });
    if (!levelBusy) {
      levelBusy = true;
      setTimeout(showNextLevelUp, 420);
    }
  }
  function buildConfetti(host) {
    if (!host) return;
    host.replaceChildren();
    let reduced = false;
    try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { /* ignore */ }
    if (reduced) return;
    const colors = ['#ffd23f', '#22d3ee', '#8b5cf6', '#ff5fa2', '#34d399', '#ff9f43', '#ffffff'];
    for (let i = 0; i < 56; i++) {
      const p = document.createElement('i');
      const size = 6 + Math.round(Math.random() * 8);
      p.style.left = (Math.random() * 100).toFixed(2) + '%';
      p.style.width = size + 'px';
      p.style.height = (Math.random() < 0.35 ? size * 0.45 : size) + 'px';
      p.style.background = colors[i % colors.length];
      p.style.borderRadius = Math.random() < 0.3 ? '50%' : '2px';
      p.style.animationDelay = (Math.random() * 0.7).toFixed(2) + 's';
      p.style.animationDuration = (2.2 + Math.random() * 1.7).toFixed(2) + 's';
      p.style.setProperty('--dx', (Math.random() * 240 - 120).toFixed(0) + 'px');
      p.style.setProperty('--rot', Math.round(Math.random() * 1100 - 550) + 'deg');
      host.append(p);
    }
  }
  function showNextLevelUp() {
    if (!levelQueue.length) { levelBusy = false; return; }
    const item = levelQueue.shift();
    const ov = ensureLevelUpOverlay();
    const top = item.to;
    const info = levelInfo(LEVEL_XP[Math.min(MAX_LEVEL, top) - 1]);
    const unlocked = [];
    for (let l = item.from + 1; l <= item.to; l++) {
      const u = UNLOCKS.find(x => x.level === l);
      if (u) unlocked.push(u);
    }
    const levelsCount = item.to - item.from;
    ov.querySelector('#samLuKicker').textContent = levelsCount > 1
      ? `🎉 ${fa(levelsCount)} سطح ارتقا!`
      : '🎉 ارتقای سطح!';
    ov.querySelector('#samLuLevel').textContent = fa(top);
    ov.querySelector('#samLevelUpTitle').textContent = info.isMax ? 'به بالاترین سطح رسیدی، استاد SAM!' : `تبریک! به سطح ${fa(top)} رسیدی`;
    ov.querySelector('#samLuRank').textContent = `لقب جدید تو: «${info.rank}» · ${faNum(info.xp)} XP`;
    const list = ov.querySelector('#samLuUnlocks');
    list.replaceChildren();
    unlocked.forEach(u => {
      const row = document.createElement('div');
      row.className = 'sam-levelup-unlock';
      row.innerHTML = `<i aria-hidden="true">${u.icon}</i><div><b>${escapeHtml(u.title)}</b><span>${escapeHtml(u.desc)}</span></div><em>سطح ${fa(u.level)} · باز شد</em>`;
      list.append(row);
    });
    const conf = ov.querySelector('.sam-confetti');
    buildConfetti(conf);
    ov.hidden = false;
    syncScrollLock();
    setTimeout(() => { const b = ov.querySelector('#samLuView'); if (b && !ov.hidden) { try { b.focus({ preventScroll: true }); } catch { /* ignore */ } } }, 120);
  }
  function closeLevelUp() {
    const ov = document.getElementById('samLevelUp');
    if (ov) {
      ov.hidden = true;
      const c = ov.querySelector('.sam-confetti');
      if (c) c.replaceChildren();
    }
    syncScrollLock();
    if (levelQueue.length) setTimeout(showNextLevelUp, 260);
    else levelBusy = false;
  }

  /* ---------- معمای روزانه ---------- */
  function riddleBank() { return Array.isArray(window.SAM_RIDDLES) ? window.SAM_RIDDLES : []; }
  function todayRiddle() {
    const bank = riddleBank();
    if (!bank.length) return null;
    const p = tehranParts();
    const index = ((p.dayNum % bank.length) + bank.length) % bank.length;
    return { riddle: bank[index], index, date: today() };
  }
  function riddleStatus() {
    const tr = todayRiddle();
    if (!tr) return { available: false, answered: false, correct: false, choice: null };
    const daily = loadDaily();
    const r = daily.riddle;
    const same = !!(r && typeof r.index === 'number' && typeof r.choice === 'number' && r.index === tr.index);
    return {
      available: true, answered: same, correct: same ? !!r.correct : false,
      choice: same ? r.choice : null, riddle: tr.riddle, index: tr.index, date: tr.date
    };
  }
  function mountRiddleWidget() {
    if (!riddleBank().length || document.getElementById('samRiddleChip')) return;
    const wrap = document.createElement('div');
    wrap.className = 'sam-riddle-widget';
    const btn = document.createElement('button');
    btn.id = 'samRiddleChip';
    btn.type = 'button';
    btn.className = 'sam-riddle-chip';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.addEventListener('click', openRiddle);
    wrap.append(btn);
    document.body.append(wrap);
    updateRiddleChip();
  }
  function updateRiddleChip() {
    const btn = document.getElementById('samRiddleChip');
    if (!btn) return;
    const st = riddleStatus();
    if (!st.available) { btn.hidden = true; return; }
    btn.classList.toggle('done', st.answered);
    if (!st.answered) {
      btn.innerHTML = '<span class="sam-riddle-pulse" aria-hidden="true"></span>'
        + '<span class="sam-riddle-ico" aria-hidden="true">🧩</span>'
        + '<span class="sam-riddle-label">معمای روز<span class="sam-riddle-label-long"> · معمای امروز</span></span>'
        + '<span class="sam-riddle-xp">+۳۰ XP</span>';
      btn.setAttribute('aria-label', 'باز کردن معمای روزانه؛ با پاسخ درست ۳۰ XP بگیر');
      btn.title = 'معمای روزانه · پاسخ درست +۳۰ XP';
    } else {
      btn.innerHTML = '<span class="sam-riddle-ico" aria-hidden="true">🧩</span>'
        + '<span class="sam-riddle-label">معمای امروز</span>'
        + `<span class="sam-riddle-xp">${st.correct ? 'حل شد ✓' : 'امتحان شد'}</span>`;
      btn.setAttribute('aria-label', 'نتیجهٔ معمای امروز؛ معمای بعدی فردا');
      btn.title = 'معمای بعدی: فردا به وقت تهران (' + hoursToTehranMidnight() + ' دیگر)';
    }
  }
  let riddleSelected = null;
  function ensureRiddleOverlay() {
    let ov = document.getElementById('samRiddleOverlay');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'samRiddleOverlay';
    ov.className = 'sam-overlay sam-riddle-overlay';
    ov.hidden = true;
    document.body.append(ov);
    ov.addEventListener('click', e => { if (e.target === ov) closeRiddle(); });
    return ov;
  }
  function openRiddle() {
    if (!riddleBank().length) return;
    const ov = ensureRiddleOverlay();
    riddleSelected = null;
    closeHudPop();
    ov.hidden = false;
    syncScrollLock();
    renderRiddleModal();
  }
  function closeRiddle() {
    const ov = document.getElementById('samRiddleOverlay');
    if (ov) ov.hidden = true;
    syncScrollLock();
    refreshUI();
  }
  function renderRiddleModal() {
    const ov = ensureRiddleOverlay();
    const tr = todayRiddle();
    if (!tr) { ov.hidden = true; return; }
    const st = riddleStatus();
    const r = tr.riddle;
    const opts = Array.isArray(r.options) ? r.options : [];
    const answered = st.answered;
    let dayLabel = '';
    try { dayLabel = new Date().toLocaleDateString('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' }); } catch { dayLabel = today(); }
    let html = '<div class="sam-modal sam-riddle-modal" role="dialog" aria-modal="true" aria-labelledby="samRiddleTitle">'
      + '<button type="button" class="sam-modal-x" id="samRiddleClose" aria-label="بستن">✕</button>'
      + '<div class="sam-riddle-top"><span class="sam-riddle-tag">🧩 ' + escapeHtml(r.cat || 'معمای روز') + '</span>'
      + `<span class="sam-riddle-day">${escapeHtml(dayLabel)} · ${answered ? 'نتیجهٔ امروز' : 'معمای روزانه · +۳۰ XP'}</span></div>`
      + '<h2 id="samRiddleTitle">' + (answered ? (st.correct ? 'معمای امروز را درست حل کردی! 🎉' : 'نتیجهٔ معمای امروز') : 'معمای امروز را حل کن!') + '</h2>'
      + `<p class="sam-riddle-q">${escapeHtml(r.q || '')}</p>`
      + '<div class="sam-riddle-opts" role="group" aria-label="گزینه‌های پاسخ">';
    opts.forEach((opt, i) => {
      let cls = 'sam-riddle-opt';
      let disabled = answered ? ' disabled' : '';
      if (answered) {
        if (i === r.answer) cls += ' right';
        if (i === st.choice && i !== r.answer) cls += ' wrong';
      } else if (riddleSelected === i) cls += ' selected';
      html += `<button type="button" class="${cls}" data-opt="${i}"${disabled}><b>${fa(i + 1)}</b><span>${escapeHtml(opt)}</span></button>`;
    });
    html += '</div><div id="samRiddleResult"></div><div class="sam-riddle-actions" id="samRiddleActions"></div></div>';
    ov.innerHTML = html;
    const closeBtn = ov.querySelector('#samRiddleClose');
    if (closeBtn) closeBtn.addEventListener('click', closeRiddle);

    const result = ov.querySelector('#samRiddleResult');
    const actions = ov.querySelector('#samRiddleActions');
    if (answered) {
      const ok = st.correct;
      result.innerHTML = `<div class="sam-riddle-result ${ok ? 'good' : 'bad'}">`
        + `<strong>${ok ? '🎉 آفرین! پاسخ درست بود و ۳۰ XP گرفتی.' : 'این بار درست نبود؛ اشکالی ندارد!'}</strong>`
        + `<span>پاسخ درست: <b>${escapeHtml(opts[r.answer] ?? '')}</b></span>`
        + (r.why ? `<span class="sam-riddle-why">💡 ${escapeHtml(r.why)}</span>` : '')
        + `<span class="sam-riddle-next">معمای بعدی: فردا به وقت تهران (حدود ${hoursToTehranMidnight()} دیگر). هر روز فقط یک معما داری.</span></div>`;
      actions.innerHTML = '<button type="button" class="sam-btn ghost" data-riddle-act="close">بستن</button>';
      actions.querySelector('[data-riddle-act="close"]').addEventListener('click', closeRiddle);
    } else {
      const submit = document.createElement('button');
      submit.type = 'button';
      submit.className = 'sam-btn gold';
      submit.id = 'samRiddleSubmit';
      submit.textContent = 'ثبت پاسخ نهایی';
      submit.disabled = riddleSelected === null;
      submit.addEventListener('click', submitRiddle);
      const hint = document.createElement('span');
      hint.className = 'sam-hint';
      hint.textContent = 'فقط یک پاسخ در روز ثبت می‌شود؛ پاسخ درست +۳۰ XP دارد.';
      actions.append(submit, hint);
      ov.querySelectorAll('.sam-riddle-opt').forEach(btn => {
        btn.addEventListener('click', () => {
          if (riddleStatus().answered) return;
          riddleSelected = Number(btn.dataset.opt);
          renderRiddleModal();
        });
      });
    }
  }
  function submitRiddle() {
    const tr = todayRiddle();
    if (!tr || riddleSelected === null || riddleSelected === undefined) return;
    const st = riddleStatus();
    if (st.answered) return;
    const r = tr.riddle;
    const picked = riddleSelected;
    const correct = picked === r.answer;
    const daily = loadDaily();
    daily.riddle = { index: tr.index, choice: picked, correct, at: Date.now() };
    daily.date = today();
    saveDaily(daily);
    if (correct) reward('riddle', 30);
    refreshUI();
    renderRiddleModal();
  }

  /* ---------- مرکز پیشرفت: امکانات بازشده، راهنمای XP، فعالیت‌ها ---------- */
  function ensureHub() {
    const panel = document.getElementById('progressPanel');
    if (!panel) return null;
    let hub = panel.querySelector('#samXpHub');
    if (hub) return hub;
    hub = document.createElement('div');
    hub.id = 'samXpHub';
    hub.className = 'sam-xp-hub';
    const hero = panel.querySelector('.progress-hero');
    if (hero && hero.parentNode === panel) hero.insertAdjacentElement('afterend', hub);
    else panel.prepend(hub);
    hub.addEventListener('click', e => {
      const toolBtn = e.target.closest('[data-sam-tool]');
      if (toolBtn && !toolBtn.disabled) { openTool(toolBtn.dataset.samTool); return; }
      if (e.target.closest('[data-sam-riddle]')) { openRiddle(); return; }
    });
    return hub;
  }
  function renderHub() {
    const hub = document.getElementById('samXpHub');
    if (!hub) return;
    const p = getProfile();
    const info = levelInfo(p.xp);
    const daily = loadDaily();
    const rs = riddleStatus();
    const unlockedCount = UNLOCKS.filter(u => u.level <= info.level).length;
    const todayTotal = dailyTotal(daily);
    let chips = '';
    Object.keys(REWARDS).forEach(src => {
      const val = Number(daily.amounts[src]) || 0;
      if (!val) return;
      chips += `<span>${escapeHtml(REWARDS[src].label)}: <b>${fa(val)}</b>/${fa(REWARDS[src].cap)}</span>`;
    });
    let html = '<div class="sam-xp-hero">'
      + `<div class="sam-xp-ring" style="--p:${info.percent}%" role="img" aria-label="سطح ${fa(info.level)} از ${fa(MAX_LEVEL)}، ${fa(info.percent)} درصد تا سطح بعد"><div class="sam-xp-ring-in"><small>سطح</small><strong>${fa(info.level)}</strong><span>از ${fa(MAX_LEVEL)}</span></div></div>`
      + '<div class="sam-xp-hero-info">'
      + `<h3>${escapeHtml(p.name || 'مهمان')} · ${escapeHtml(info.rank)}</h3>`
      + `<p class="sam-xp-rank">${info.isMax ? '🏆 به حداکثر سطح رسیده‌ای؛ تو استاد SAM هستی!' : `${fa(info.remaining)} XP دیگر تا سطح ${fa(info.level + 1)} و لقب «${escapeHtml(RANKS[info.level])}»`}</p>`
      + `<div class="sam-xp-bigbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${info.percent}" aria-label="پیشرفت سطح"><span style="width:${info.percent}%"></span></div>`
      + '<div class="sam-xp-hero-meta">'
      + `<span class="sam-xp-pill">✨ XP کل: <b>${faNum(p.xp)}</b></span>`
      + `<span class="sam-xp-pill">🎁 امکانات بازشده: <b>${fa(unlockedCount)} از ${fa(UNLOCKS.length)}</b></span>`
      + `<span class="sam-xp-pill">📅 XP امروز: <b>${fa(todayTotal)}</b></span>`
      + (info.isMax ? '<span class="sam-xp-pill">🏁 حداکثر سطح</span>' : `<span class="sam-xp-pill">تا سطح بعد: <b>${fa(info.remaining)} XP</b></span>`)
      + (info.nextUnlock ? `<span class="sam-xp-pill">🎁 جایزهٔ سطح ${fa(info.level + 1)}: <b>${info.nextUnlock.icon} ${escapeHtml(info.nextUnlock.title)}</b></span>` : '')
      + '</div>'
      + (chips ? `<div class="sam-xp-today" aria-label="XPهای امروز">${chips}</div>` : '')
      + '<div class="sam-xp-hero-actions">'
      + `<button type="button" class="sam-btn gold" data-sam-riddle>${rs.answered ? '🧩 نتیجهٔ معمای امروز' : '🧩 حل معمای روز (+۳۰ XP)'}</button>`
      + '</div></div></div>';

    html += '<div><div class="sam-xp-section-title"><span>🎁 امکانات بازشده</span><small>هر سطح یک ابزار واقعی و قابل استفاده باز می‌کند</small></div><div class="sam-unlock-grid">';
    UNLOCKS.forEach(u => {
      const open = info.level >= u.level;
      const need = Math.max(0, LEVEL_XP[u.level - 1] - p.xp);
      html += `<div class="sam-unlock-card ${open ? 'open' : 'locked'}">`
        + `<span class="sam-unlock-icon" aria-hidden="true">${u.icon}</span>`
        + '<div class="sam-unlock-body">'
        + `<span class="sam-unlock-level">سطح ${fa(u.level)}${open ? ' · باز شد' : ' · قفل'}</span>`
        + `<span class="sam-unlock-title">${escapeHtml(u.title)}</span>`
        + `<span class="sam-unlock-desc">${escapeHtml(u.desc)}</span>`
        + (open
          ? `<button type="button" class="sam-unlock-use" data-sam-tool="${u.id}">استفاده از ابزار ←</button>`
          : `<button type="button" class="sam-unlock-use" disabled>🔒 ${fa(need)} XP دیگر تا باز شدن</button>`)
        + '</div></div>';
    });
    html += '</div></div>';

    html += '<div><div class="sam-xp-section-title"><span>⚡ راه‌های کسب XP</span><small>سقف‌ها هر روز به وقت تهران از صفر شروع می‌شوند</small></div><div class="sam-xp-guide">';
    Object.keys(REWARDS).forEach(src => {
      const cfg = REWARDS[src];
      const used = Number(daily.amounts[src]) || 0;
      html += `<div class="sam-xp-guide-row"><span>${escapeHtml(cfg.label)}<small>${escapeHtml(cfg.full)} · امروز: ${fa(used)} از ${fa(cfg.cap)}</small></span><b>+${fa(cfg.step)}</b></div>`;
    });
    html += '</div></div>';

    const hist = [...p.history].reverse().slice(0, 6);
    html += '<div><div class="sam-xp-section-title"><span>🕘 فعالیت‌های اخیر</span><small>آخرین XPهای گرفته‌شده روی همین مرورگر</small></div>';
    if (!hist.length) {
      html += '<div class="sam-xp-empty">هنوز XP نگرفته‌ای؛ با یک محاسبه، بازی یا معمای روز شروع کن!</div>';
    } else {
      html += '<div class="sam-xp-history">';
      hist.forEach(h => {
        let time = '';
        try { time = new Date(h.at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }); } catch { time = ''; }
        html += `<div class="sam-xp-history-row"><span>${escapeHtml(h.label)}<time>${escapeHtml(time)}</time></span><b>+${fa(h.amount)} XP</b></div>`;
      });
      html += '</div>';
    }
    html += '</div>';
    hub.innerHTML = html;
  }
  function openProgress() {
    closeHudPop();
    const panel = document.getElementById('progressPanel');
    if (panel) {
      if (typeof window.samShowMode === 'function') window.samShowMode('progress');
      document.querySelectorAll('.nav-item[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === 'progress'));
      panel.hidden = false;
      renderHub();
      setTimeout(() => { try { panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { panel.scrollIntoView(); } }, 30);
      return true;
    }
    location.href = 'index.html?mode=progress';
    return false;
  }

  /* ---------- مودال ابزارهای بازشده ---------- */
  let toolCleanup = null;
  let currentToolId = null;
  function ensureToolOverlay() {
    let ov = document.getElementById('samToolOverlay');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'samToolOverlay';
    ov.className = 'sam-overlay sam-tool-overlay';
    ov.hidden = true;
    ov.innerHTML = '<div class="sam-modal sam-tool-modal" role="dialog" aria-modal="true" aria-labelledby="samToolTitle">'
      + '<div class="sam-tool-head"><span class="sam-unlock-icon" id="samToolIcon" aria-hidden="true">🪪</span>'
      + '<div class="sam-tool-head-text"><h2 id="samToolTitle">ابزار</h2><p id="samToolDesc"></p></div>'
      + '<button type="button" class="sam-modal-x" id="samToolClose" aria-label="بستن">✕</button></div>'
      + '<div class="sam-tool-body" id="samToolBody"></div>'
      + '<div class="sam-tool-foot"><span>هر استفادهٔ موفق از ابزارهای سطحی <b>+۳ XP</b> دارد (روزانه تا ۱۲ XP).</span><span id="samToolFootXp"></span></div>'
      + '</div>';
    document.body.append(ov);
    ov.addEventListener('click', e => { if (e.target === ov) closeTool(); });
    ov.querySelector('#samToolClose').addEventListener('click', closeTool);
    return ov;
  }
  function openTool(id) {
    const u = UNLOCKS.find(x => x.id === id);
    if (!u) return false;
    const p = getProfile();
    const lvl = levelFor(p.xp);
    if (lvl < u.level) {
      showToast('🔒 این ابزار هنوز باز نشده', `در سطح ${fa(u.level)} باز می‌شود؛ ${fa(Math.max(0, LEVEL_XP[u.level - 1] - p.xp))} XP دیگر`);
      return false;
    }
    const ov = ensureToolOverlay();
    closeHudPop();
    if (typeof toolCleanup === 'function') { try { toolCleanup(); } catch { /* ignore */ } toolCleanup = null; }
    currentToolId = id;
    ov.querySelector('#samToolIcon').textContent = u.icon;
    ov.querySelector('#samToolTitle').textContent = u.title;
    ov.querySelector('#samToolDesc').textContent = u.desc;
    const daily = loadDaily();
    const foot = ov.querySelector('#samToolFootXp');
    if (foot) foot.textContent = `سهم امروز: ${fa(Number(daily.amounts.tools) || 0)} از ${fa(REWARDS.tools.cap)} XP`;
    const body = ov.querySelector('#samToolBody');
    body.replaceChildren();
    body.scrollTop = 0;
    const modal = ov.querySelector('.sam-tool-modal');
    if (modal) modal.scrollTop = 0;
    const renderer = toolRenderers.get(id);
    if (typeof renderer !== 'function') {
      body.innerHTML = '<div class="xt-empty">این ابزار در این صفحه بارگذاری نشده است. صفحه را یک بار تازه‌سازی کن.</div>';
    } else {
      const ctx = {
        root: body,
        use: () => reward('tools'),
        toast: (title, sub, big) => { refreshToolFoot(); showToast(title, sub, big); },
        close: closeTool,
        copy: copyText,
        fa, faNum, toEn, normalizeDigits, parseNum, escapeHtml,
        getProfile, levelInfo, reward, today, tehranParts,
        get level() { return levelFor(getProfile().xp); },
        get name() { return getProfile().name; }
      };
      try {
        const cleanup = renderer(body, ctx);
        toolCleanup = typeof cleanup === 'function' ? cleanup : null;
      } catch (err) {
        console.error('SAMXP tool render error:', err);
        body.innerHTML = '<div class="xt-empty">خطایی در باز کردن این ابزار پیش آمد. مودال را ببند و دوباره تلاش کن.</div>';
      }
    }
    ov.hidden = false;
    syncScrollLock();
    setTimeout(() => {
      const c = ov.querySelector('#samToolClose');
      if (c && !ov.hidden) { try { c.focus({ preventScroll: true }); } catch { /* ignore */ } }
    }, 60);
    return true;
  }
  function refreshToolFoot() {
    const ov = document.getElementById('samToolOverlay');
    if (!ov || ov.hidden) return;
    const foot = ov.querySelector('#samToolFootXp');
    const daily = loadDaily();
    if (foot) foot.textContent = `سهم امروز: ${fa(Number(daily.amounts.tools) || 0)} از ${fa(REWARDS.tools.cap)} XP`;
  }
  function closeTool() {
    const ov = document.getElementById('samToolOverlay');
    if (ov) ov.hidden = true;
    if (typeof toolCleanup === 'function') { try { toolCleanup(); } catch { /* ignore */ } }
    toolCleanup = null;
    currentToolId = null;
    syncScrollLock();
  }

  /* ---------- به‌روزرسانی کلی رابط ---------- */
  function refreshUI() {
    try {
      updateHud();
      if (hudPop && !hudPop.hidden) { updateHudPop(); positionHudPop(); }
      updateRiddleChip();
      renderHub();
      refreshToolFoot();
    } catch (err) { console.warn('SAMXP refresh error:', err); }
  }

  /* ---------- راه‌اندازی ---------- */
  let initialized = false;
  function init() {
    if (initialized) return;
    initialized = true;
    // اگر level ذخیره‌شده با XP نخواند، بی‌سروصدا همگام شود
    try {
      const raw = readJSON(PROFILE_KEY, null);
      const p = getProfile();
      if (raw && typeof raw === 'object' && raw.level !== undefined && +raw.level !== levelFor(p.xp)) {
        writeJSON(PROFILE_KEY, { ...p, level: levelFor(p.xp) });
      }
    } catch { /* ignore */ }
    ensureToastLayer();
    mountHud();
    mountRiddleWidget();
    ensureNamePrompt();
    ensureHub();
    refreshUI();

    document.addEventListener('click', e => {
      if (hudPop && !hudPop.hidden && !e.target.closest('#samXpHudPop') && !e.target.closest('#samHud')) closeHudPop();
    });
    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const lu = document.getElementById('samLevelUp');
      const tool = document.getElementById('samToolOverlay');
      const rid = document.getElementById('samRiddleOverlay');
      const name = document.getElementById('samNameOverlay');
      if (lu && !lu.hidden) closeLevelUp();
      else if (tool && !tool.hidden) closeTool();
      else if (rid && !rid.hidden) closeRiddle();
      else if (name && !name.hidden) skipNamePrompt();
      else if (hudPop && !hudPop.hidden) closeHudPop();
    });
    window.addEventListener('resize', () => { if (hudPop && !hudPop.hidden) positionHudPop(); });
    window.addEventListener('scroll', () => { if (hudPop && !hudPop.hidden) positionHudPop(); }, { passive: true });
    window.addEventListener('storage', e => {
      if (e.key === PROFILE_KEY || e.key === DAILY_KEY || e.key === null) refreshUI();
    });
    // پاداش XP برای استفاده از ماشین‌حساب و ابزارهای صفحهٔ اصلی
    window.addEventListener('sam:stats-bump', e => {
      const field = e && e.detail && e.detail.field;
      if (field === 'calcs') reward('calc');
      else if (field === 'tools') reward('tools');
    });

    // بازدید روزانه: +۵ XP، یک بار در روز به وقت تهران
    setTimeout(() => { try { reward('visit'); } catch (err) { console.warn(err); } }, 350);
    // پرسش نام در اولین بازدید (قابل رد کردن)
    setTimeout(() => { try { maybePromptName(); } catch (err) { console.warn(err); } }, 1200);
  }

  // صبر می‌کنیم تا فایل‌های بعدی (ابزارها و معمای روزانه) هم بارگذاری شوند
  if (document.readyState === 'complete') init();
  else {
    document.addEventListener('DOMContentLoaded', init, { once: true });
    window.addEventListener('load', init, { once: true });
  }

  /* ---------- API مشترک برای سایر بخش‌ها ---------- */
  window.SAMXP = {
    MAX_LEVEL, LEVEL_XP, RANKS, UNLOCKS, REWARDS,
    getProfile, levelFor, levelInfo, reward, awardExam, addXP, setName,
    openProgress, openTool, closeTool, openRiddle, closeRiddle, openNamePrompt, skipNamePrompt,
    registerTool, hasTool: id => toolRenderers.has(id), refresh: refreshUI,
    get name() { return getProfile().name; },
    get xp() { return getProfile().xp; },
    get level() { return levelFor(getProfile().xp); },
    copyText, fa, faNum, toEn, normalizeDigits, parseNum, today, tehranParts, hoursToTehranMidnight,
    dailyState: loadDaily, getTodayRiddle: todayRiddle, riddleStatus, showToast, escapeHtml
  };
})();
