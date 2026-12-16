/* SAM MATH · «رنگ میز مطالعه» — هم‌گام‌کنندهٔ پوسته و پنجرهٔ انتخاب پالت در همهٔ صفحه‌ها
   پالت پیش‌فرض: تخته‌سبز (green) · پالت‌ها: green / blue / pink / purple / gold / paper
   کلید اصلی: sam-theme-palette ; کلیدهای قبلی (sam-ai-theme، sam-math-light،
   SAM MATH_GEOMETRY_THEME) هم هم‌گام می‌مانند تا هیچ صفحه یا تب قدیمی عقب نماند. */
(function () {
  'use strict';

  var KEY = 'sam-ai-theme';
  var LEGACY_LIGHT = 'sam-math-light';
  var GEO_KEY = 'SAM MATH_GEOMETRY_THEME';
  var PALETTE_KEY = 'sam-theme-palette';
  var body = document.body;

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3a9 9 0 1 0 0 18h1.7a2.15 2.15 0 0 0 0-4.3h-.7a1.7 1.7 0 0 1 0-3.4H17a4 4 0 0 0 4-4c0-3.3-3.7-6.3-9-6.3Z"/><circle cx="7.7" cy="11.6" r="1" fill="currentColor" stroke="none"/><circle cx="10.2" cy="7.8" r="1" fill="currentColor" stroke="none"/><circle cx="14.6" cy="7.5" r="1" fill="currentColor" stroke="none"/><circle cx="17.2" cy="10.4" r="1" fill="currentColor" stroke="none"/></svg>';

  var ORDER = ['green', 'blue', 'pink', 'purple', 'gold', 'paper'];
  var PALETTES = {
    green: {
      name: 'تخته‌سبز', sub: 'تخته‌سبز کلاس با گچ زرد', mode: 'dark', modeLabel: 'تیره',
      themeColor: '#0f2f27', glyph: 'π',
      preview: { bg: '#0f2f27', panel: '#0d2b23', accent: '#ffe08a', ink: '#13261f', text: '#f5f1e3', line: 'rgba(245,241,227,.18)', ok: '#8de5b8', danger: '#ff9db0' }
    },
    blue: {
      name: 'تخته‌آبی', sub: 'شب سرمه‌ای با گچ آبی یخی', mode: 'dark', modeLabel: 'تیره',
      themeColor: '#0f2238', glyph: '∑',
      preview: { bg: '#0f2238', panel: '#0c2036', accent: '#8fe1ff', ink: '#05202e', text: '#eef6ff', line: 'rgba(226,240,255,.18)', ok: '#85e0c2', danger: '#ff9db0' }
    },
    pink: {
      name: 'تخته‌صورتی', sub: 'شب بوته‌ای با گچ صورتی روشن', mode: 'dark', modeLabel: 'تیره',
      themeColor: '#2e1421', glyph: '∞',
      preview: { bg: '#2e1421', panel: '#30142a', accent: '#ff99be', ink: '#37061b', text: '#fff2f8', line: 'rgba(255,238,246,.18)', ok: '#8ee1ba', danger: '#ff8fa3' }
    },
    purple: {
      name: 'تخته‌بنفش', sub: 'شب بنفش با گچ یاسی', mode: 'dark', modeLabel: 'تیره',
      themeColor: '#1f152d', glyph: '∫',
      preview: { bg: '#1f152d', panel: '#221732', accent: '#d49efa', ink: '#220836', text: '#f6f1ff', line: 'rgba(242,234,255,.18)', ok: '#8ee1ba', danger: '#ff9db0' }
    },
    gold: {
      name: 'تخته‌کهربایی', sub: 'شب قهوه‌ای گرم با گچ کهربایی', mode: 'dark', modeLabel: 'تیره',
      themeColor: '#2b2012', glyph: '√x',
      preview: { bg: '#2b2012', panel: '#2a2011', accent: '#fbcf56', ink: '#2f1e04', text: '#fff7e3', line: 'rgba(255,246,224,.18)', ok: '#9ad78e', danger: '#ff9d9d' }
    },
    paper: {
      name: 'دفتر مشقی', sub: 'کاغذ سفید، خط آبی و حاشیهٔ قرمز', mode: 'light', modeLabel: 'روشن',
      themeColor: '#fbf6e9', glyph: '½',
      preview: { bg: '#fbf6e9', panel: '#fffdf6', accent: '#2f5fd0', ink: '#ffffff', text: '#1f2a44', line: 'rgba(47,95,208,.17)', ok: '#23896a', danger: '#c43d58' }
    }
  };

  var overlay = null;
  var lastTrigger = null;
  var liveTimer = null;

  function readLegacyTheme() {
    try {
      var v = localStorage.getItem(KEY);
      if (v === 'light' || v === 'dark') return v;
      if (localStorage.getItem(LEGACY_LIGHT) === '1') return 'light';
      if (localStorage.getItem(GEO_KEY) === 'day') return 'light';
    } catch (_) {}
    return 'dark';
  }

  function readStoredPalette() {
    try {
      var p = localStorage.getItem(PALETTE_KEY);
      if (p && PALETTES[p]) return p;
    } catch (_) {}
    return readLegacyTheme() === 'light' ? 'paper' : 'green';
  }

  function persist(key) {
    var pal = PALETTES[key];
    var theme = pal.mode === 'light' ? 'light' : 'dark';
    try {
      localStorage.setItem(PALETTE_KEY, key);
      localStorage.setItem(KEY, theme);
      localStorage.setItem(LEGACY_LIGHT, theme === 'light' ? '1' : '0');
      localStorage.setItem(GEO_KEY, theme === 'light' ? 'day' : 'night');
    } catch (_) {}
  }

  function labelButton(btn, key) {
    if (!btn) return;
    var pal = PALETTES[key] || PALETTES.green;
    var title = 'انتخاب رنگ میز مطالعه (الان: ' + pal.name + ')';
    if (btn.id === 'aiThemeBtn') {
      btn.innerHTML = ICON + '<span>رنگ میز</span>';
    } else {
      btn.innerHTML = ICON;
    }
    btn.title = title;
    btn.setAttribute('aria-label', title);
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', overlay && !overlay.hidden ? 'true' : 'false');
  }

  function setExpanded(open) {
    var btns = document.querySelectorAll('#themeBtn, #themeToggle, #aiThemeBtn, .sam-theme-toggle');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function apply(key, save) {
    if (!PALETTES[key]) key = 'green';
    var pal = PALETTES[key];
    var light = pal.mode === 'light';
    body.classList.toggle('light', light);
    body.classList.toggle('light-theme', light);
    body.classList.toggle('day', light);
    body.setAttribute('data-palette', key);
    document.documentElement.setAttribute('data-sam-theme', light ? 'light' : 'dark');
    document.documentElement.setAttribute('data-sam-palette', key);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', pal.themeColor);
    if (save) persist(key);
    labelButton(document.getElementById('aiThemeBtn'), key);
    labelButton(document.getElementById('themeBtn'), key);
    labelButton(document.getElementById('themeToggle'), key);
    var extra = document.querySelectorAll('.sam-theme-toggle');
    for (var i = 0; i < extra.length; i++) labelButton(extra[i], key);
    syncPickerState(key);
    try {
      window.dispatchEvent(new CustomEvent('samthemechange', {
        detail: { light: light, theme: light ? 'light' : 'dark', palette: key, mode: pal.mode }
      }));
    } catch (_) {
      try { window.dispatchEvent(new Event('samthemechange')); } catch (__) {}
    }
  }

  function toggle() {
    var next = body.classList.contains('light-theme') ? 'green' : 'paper';
    apply(next, true);
    return next === 'paper' ? 'light' : 'dark';
  }

  /* ---------------- پنچرهٔ انتخاب رنگ ---------------- */
  function previewStyle(p) {
    return '--p-bg:' + p.bg + ';--p-panel:' + p.panel + ';--p-accent:' + p.accent +
      ';--p-ink:' + p.ink + ';--p-text:' + p.text + ';--p-line:' + p.line +
      ';--p-ok:' + p.ok + ';--p-danger:' + p.danger + ';';
  }

  function buildPicker() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.className = 'sam-theme-overlay';
    overlay.id = 'samThemePicker';
    overlay.hidden = true;

    var options = ORDER.map(function (key) {
      var pal = PALETTES[key];
      return '<button type="button" class="sam-theme-option" role="radio" aria-checked="false" tabindex="-1" data-palette="' + key + '" style="' + previewStyle(pal.preview) + '">' +
        '<span class="sam-theme-preview" aria-hidden="true">' +
          '<span class="stp-bar"><i></i><i></i><i></i><b></b></span>' +
          '<span class="stp-board"><span class="stp-formula">' + pal.glyph + '</span><span class="stp-lines"><i></i><i></i><i></i></span></span>' +
          '<span class="stp-chip">+۲۰ XP</span>' +
        '</span>' +
        '<span class="sam-theme-option-text">' +
          '<span class="sam-theme-option-title"><strong>' + pal.name + '</strong><span class="sam-theme-mode' + (pal.mode === 'light' ? ' light' : '') + '">' + pal.modeLabel + '</span></span>' +
          '<small>' + pal.sub + '</small>' +
        '</span>' +
        '<span class="sam-theme-check" aria-hidden="true">✓</span>' +
      '</button>';
    }).join('');

    overlay.innerHTML =
      '<div class="sam-theme-card" role="dialog" aria-modal="true" aria-labelledby="samThemeTitle" aria-describedby="samThemeSub" tabindex="-1">' +
        '<div class="sam-theme-head">' +
          '<div class="sam-theme-head-text">' +
            '<span class="sam-theme-kicker">' + ICON + ' رنگ میز مطالعه</span>' +
            '<h2 id="samThemeTitle">رنگ میزت رو انتخاب کن</h2>' +
            '<p class="sam-theme-sub" id="samThemeSub">یک پالت انتخاب کن؛ از تختهٔ ریاضی و دفتر مشق تا SAM AI، همه‌جا هماهنگ عوض می‌شه.</p>' +
          '</div>' +
          '<button type="button" class="sam-theme-close" aria-label="بستن پنجرهٔ انتخاب رنگ">✕</button>' +
        '</div>' +
        '<div class="sam-theme-grid" role="radiogroup" aria-label="پالت‌های رنگ میز مطالعه">' + options + '</div>' +
        '<div class="sam-theme-foot">' +
          '<p class="sam-theme-note"><span class="sam-theme-note-dot" aria-hidden="true"></span><span>انتخابت خودکار <b>روی همهٔ صفحه‌ها ذخیره</b> می‌شه و بین تب‌های باز هم همگام می‌مونه.</span></p>' +
          '<button type="button" class="sam-theme-done">عالیه، همین می‌مونه</button>' +
        '</div>' +
        '<span class="sam-theme-live" aria-live="polite"></span>' +
      '</div>';
    document.body.appendChild(overlay);

    overlay.addEventListener('click', function (e) {
      var t = e.target;
      if (t === overlay) { closePicker(); return; }
      if (t && t.closest) {
        if (t.closest('.sam-theme-close, .sam-theme-done')) {
          e.preventDefault();
          closePicker();
          return;
        }
        var opt = t.closest('.sam-theme-option');
        if (opt) {
          e.preventDefault();
          var key = opt.getAttribute('data-palette');
          if (key && PALETTES[key]) {
            apply(key, true);
            announce(PALETTES[key].name + ' انتخاب شد');
          }
        }
      }
    });
    document.addEventListener('keydown', onPickerKeydown, true);
    return overlay;
  }

  function announce(text) {
    if (!overlay) return;
    var live = overlay.querySelector('.sam-theme-live');
    if (!live) return;
    live.textContent = '';
    clearTimeout(liveTimer);
    liveTimer = setTimeout(function () { live.textContent = text; }, 30);
  }

  function pickerFocusable() {
    if (!overlay) return [];
    return Array.prototype.slice.call(overlay.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'));
  }

  function onPickerKeydown(e) {
    if (!overlay || overlay.hidden) return;
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      e.stopPropagation();
      closePicker();
      return;
    }
    if (e.key === 'Tab') {
      var f = pickerFocusable();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      var card = overlay.querySelector('.sam-theme-card');
      if (e.shiftKey && (document.activeElement === first || document.activeElement === card)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      var active = document.activeElement;
      if (!active || !active.classList || !active.classList.contains('sam-theme-option')) return;
      var opts = Array.prototype.slice.call(overlay.querySelectorAll('.sam-theme-option'));
      var idx = opts.indexOf(active);
      if (idx < 0) return;
      e.preventDefault();
      var rtl = true;
      try { rtl = getComputedStyle(overlay).direction === 'rtl'; } catch (_) {}
      var dir = 0;
      if (e.key === 'ArrowDown') dir = 1;
      else if (e.key === 'ArrowUp') dir = -1;
      else if (e.key === 'ArrowRight') dir = rtl ? -1 : 1;
      else if (e.key === 'ArrowLeft') dir = rtl ? 1 : -1;
      var next = opts[(idx + dir + opts.length) % opts.length];
      if (next) {
        next.focus();
        var key = next.getAttribute('data-palette');
        if (key && PALETTES[key]) {
          apply(key, true);
          announce(PALETTES[key].name + ' انتخاب شد');
        }
      }
    }
  }

  function syncPickerState(key) {
    if (!overlay) return;
    key = key || getPalette();
    var opts = overlay.querySelectorAll('.sam-theme-option');
    for (var i = 0; i < opts.length; i++) {
      var on = opts[i].getAttribute('data-palette') === key;
      opts[i].setAttribute('aria-checked', on ? 'true' : 'false');
      opts[i].tabIndex = on ? 0 : -1;
    }
  }

  function openPicker(trigger) {
    buildPicker();
    syncPickerState(getPalette());
    lastTrigger = trigger || (document.activeElement && document.activeElement.closest ? document.activeElement : null);
    overlay.hidden = false;
    void overlay.offsetWidth;
    overlay.classList.add('open');
    body.classList.add('sam-theme-open');
    setExpanded(true);
    setTimeout(function () {
      if (!overlay || overlay.hidden) return;
      var target = overlay.querySelector('.sam-theme-option[aria-checked="true"]') || overlay.querySelector('.sam-theme-close');
      if (target) {
        try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); }
      }
    }, 70);
  }

  function closePicker() {
    if (!overlay || overlay.hidden) return;
    overlay.classList.remove('open');
    body.classList.remove('sam-theme-open');
    setExpanded(false);
    var reduce = false;
    try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
    var finish = function () {
      if (overlay && !overlay.classList.contains('open')) overlay.hidden = true;
    };
    if (reduce) finish(); else setTimeout(finish, 230);
    if (lastTrigger && lastTrigger.focus) {
      try { lastTrigger.focus({ preventScroll: true }); } catch (_) { try { lastTrigger.focus(); } catch (__) {} }
    }
  }

  function getPalette() {
    var p = body.getAttribute('data-palette');
    return p && PALETTES[p] ? p : readStoredPalette();
  }

  window.SamTheme = {
    key: KEY,
    paletteKey: PALETTE_KEY,
    palettes: PALETTES,
    order: ORDER.slice(),
    get: function () { return body.classList.contains('light-theme') && body.classList.contains('light') ? 'light' : 'dark'; },
    isLight: function () { return body.classList.contains('light-theme') && body.classList.contains('light'); },
    getPalette: getPalette,
    apply: function (theme) { apply(theme === 'light' ? 'paper' : 'green', true); },
    setPalette: function (key) { apply(key, true); return getPalette(); },
    toggle: toggle,
    openPicker: function (trigger) { openPicker(trigger); },
    closePicker: closePicker
  };

  var initial = readStoredPalette();
  apply(initial, true);

  // کلیک روی هر دکمهٔ پوسته در هر صفحه، پنجرهٔ انتخاب رنگ را باز می‌کند
  // (در فاز کپچر تا هندلرهای قدیمیِ تغییر روز/شب اصلاً اجرا نشوند).
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var btn = t.closest('#themeBtn, #themeToggle, #aiThemeBtn, .sam-theme-toggle');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    openPicker(btn);
  }, true);

  // هم‌گامی بین تب‌ها و صفحه‌ها
  window.addEventListener('storage', function (e) {
    if (!e) return;
    if (e.key === PALETTE_KEY) {
      if (e.newValue && PALETTES[e.newValue]) apply(e.newValue, false);
      return;
    }
    if (e.key === KEY || e.key === LEGACY_LIGHT || e.key === GEO_KEY) {
      var stored = null;
      try { stored = localStorage.getItem(PALETTE_KEY); } catch (_) {}
      if (stored && PALETTES[stored]) {
        if (getPalette() !== stored) apply(stored, false);
      } else {
        var theme = readLegacyTheme();
        apply(theme === 'light' ? 'paper' : 'green', false);
      }
    }
  });
})();
