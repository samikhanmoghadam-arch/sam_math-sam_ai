/* SAM MATH — اسکن هوشمند سؤال (math-scanner.js) */
'use strict';
(() => {
  // آدرس Worker همان آدرس sam-ai.js است. اگر Worker خودت آدرس دیگری دارد، همین خط را عوض کن.
  const SAM_AI_URL = 'https://sam-ai-backend.sami-math-lab.workers.dev';
  const DEVICE_KEY = 'sam_device_v1';
  const THEME_KEY = 'sam-math-light';
  const MAX_FILE_BYTES = 12 * 1024 * 1024;
  const MAX_DATAURL_CHARS = 6_800_000;
  const REQUEST_TIMEOUT_MS = 120000;

  const $ = id => document.getElementById(id);
  const faNum = n => {
    if (window.SAMXP && window.SAMXP.faNum) return window.SAMXP.faNum(n);
    return String(n).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  };
  const readJSON = (key, fallback) => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; } };
  const writeJSON = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ } };
  function getDeviceId() {
    let id = readJSON(DEVICE_KEY, '');
    if (typeof id !== 'string' || id.length < 8) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
      writeJSON(DEVICE_KEY, id);
    }
    return id;
  }

  // ===== پوسته (مثل صفحهٔ اصلی؛ هم‌گام با کل سایت) =====
  const themeBtn = $('themeBtn');
  function applyTheme(light) {
    // وقتی sam-desk-theme.js فعال است، خودش کلاس‌ها و آیکن دکمه را مدیریت می‌کند.
    if (window.SamTheme) return;
    document.body.classList.toggle('light', light);
    if (themeBtn) themeBtn.textContent = light ? '🌙' : '☀️';
  }
  if (window.SamTheme) {
    if (themeBtn) themeBtn.addEventListener('click', () => window.SamTheme.openPicker(themeBtn));
  } else {
    applyTheme(localStorage.getItem(THEME_KEY) === '1');
    if (themeBtn) themeBtn.addEventListener('click', () => {
      const next = !document.body.classList.contains('light');
      try { localStorage.setItem(THEME_KEY, next ? '1' : '0'); } catch { /* ignore */ }
      applyTheme(next);
    });
  }

  // ===== عناصر =====
  const drop = $('msDrop'), dropEmpty = $('msDropEmpty'), previewWrap = $('msPreviewWrap'), preview = $('msPreview');
  const previewMeta = $('msPreviewMeta'), removeBtn = $('msRemove'), dropBusy = $('msDropBusy');
  const fileInput = $('msFile'), cameraInput = $('msCamera'), pickBtn = $('msPick'), camBtn = $('msCamBtn');
  const uploadErrorEl = $('msUploadError'), noteEl = $('msNote'), solveBtn = $('msSolve');
  const idleEl = $('msIdle'), loadingEl = $('msLoading'), errorEl = $('msError'), resultEl = $('msResult');
  const stageTitle = $('msStageTitle'), stageList = $('msStages');
  const errorText = $('msErrorText'), errorHint = $('msErrorHint'), retryBtn = $('msRetry');
  const transcriptEl = $('msTranscript'), answerEl = $('msAnswer'), rewardEl = $('msReward');
  const copyTranscriptBtn = $('msCopyTranscript'), copyAnswerBtn = $('msCopyAnswer');
  const againBtn = $('msAgain');

  let selectedImage = null; // { dataUrl, width, height }
  let busy = false;
  let currentView = 'idle';
  let lastScan = null; // { transcript, answer }
  let lastObjectUrl = null;

  function setView(view) {
    currentView = view;
    [idleEl, loadingEl, errorEl, resultEl].forEach(el => { if (el) el.hidden = true; });
    const map = { idle: idleEl, loading: loadingEl, error: errorEl, result: resultEl };
    if (map[view]) map[view].hidden = false;
  }
  function setUploadError(message) {
    if (!uploadErrorEl) return;
    uploadErrorEl.textContent = message || '';
    uploadErrorEl.hidden = !message;
  }
  function refreshButtons() {
    if (solveBtn) solveBtn.disabled = !selectedImage || busy;
    if (pickBtn) pickBtn.disabled = busy;
    if (camBtn) camBtn.disabled = busy;
    if (removeBtn) removeBtn.disabled = busy;
    if (noteEl) noteEl.disabled = busy;
    if (drop) drop.classList.toggle('has-image', Boolean(selectedImage));
  }
  function setStage(stage) {
    const order = ['upload', 'read', 'solve'];
    const idx = order.indexOf(stage);
    if (stageList) {
      Array.from(stageList.children).forEach((li, i) => {
        li.classList.toggle('done', i < idx || stage === 'done');
        li.classList.toggle('active', i === idx);
      });
    }
    const titles = {
      upload: 'در حال ارسال عکس به SAM AI…',
      read: 'در حال خواندن و رونویسی سؤال از عکس…',
      solve: 'در حال حل مرحله‌به‌مرحله سؤال…',
      done: 'پاسخ آماده شد!'
    };
    if (stageTitle) stageTitle.textContent = titles[stage] || titles.upload;
  }

  // ===== آماده‌سازی و فشرده‌سازی عکس =====
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('decode'));
      img.src = src;
    });
  }
  async function prepareImage(file) {
    if (lastObjectUrl) { try { URL.revokeObjectURL(lastObjectUrl); } catch { /* ignore */ } }
    const url = URL.createObjectURL(file);
    lastObjectUrl = url;
    let img;
    try {
      img = await loadImage(url);
    } catch {
      throw new Error('این عکس قابل خواندن نیست؛ ممکن است فایل خراب باشد یا این مرورگر از آن پشتیبانی نکند. عکس JPG یا PNG امتحان کن.');
    } finally {
      try { URL.revokeObjectURL(url); } catch { /* ignore */ }
      lastObjectUrl = null;
    }
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    if (!w0 || !h0) throw new Error('ابعاد عکس نامعتبر است.');
    // چند مرحله فشرده‌سازی: اول کیفیت بالا با حداکثر بُعد ۱۶۰۰ پیکسل، بعد کوچک‌تر تا زیر سقف حجم سرور
    const attempts = [[1600, 0.86], [1500, 0.8], [1300, 0.76], [1100, 0.72], [900, 0.68]];
    for (const [limit, quality] of attempts) {
      const scale = Math.min(1, limit / Math.max(w0, h0));
      const w = Math.max(1, Math.round(w0 * scale)), h = Math.max(1, Math.round(h0 * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('مرورگر تو از پردازش عکس پشتیبانی نمی‌کند.');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      let dataUrl = '';
      try { dataUrl = canvas.toDataURL('image/jpeg', quality); } catch { throw new Error('تبدیل عکس ممکن نشد؛ عکس دیگری امتحان کن.'); }
      if (dataUrl && dataUrl.length <= MAX_DATAURL_CHARS) {
        return { dataUrl, width: w, height: h, originalWidth: w0, originalHeight: h0 };
      }
    }
    throw new Error('حجم عکس حتی بعد از فشرده‌سازی زیاد است؛ لطفاً عکس ساده‌تر یا کم‌حجم‌تری بگیر.');
  }

  function clearSelectedImage() {
    selectedImage = null;
    if (preview) preview.removeAttribute('src');
    if (previewWrap) previewWrap.hidden = true;
    if (dropEmpty) dropEmpty.hidden = false;
    if (fileInput) fileInput.value = '';
    if (cameraInput) cameraInput.value = '';
    refreshButtons();
  }

  async function handleFile(file) {
    if (!file || busy) return;
    setUploadError('');
    const type = String(file.type || '').toLowerCase();
    const name = String(file.name || '').toLowerCase();
    const looksImage = type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(name);
    if (!looksImage) {
      setUploadError('فایل انتخاب‌شده عکس نیست. لطفاً عکس سؤال را با فرمت JPG، PNG یا WEBP انتخاب کن.');
      return;
    }
    if (/heic|heif/.test(type) || /\.(heic|heif)$/i.test(name)) {
      setUploadError('عکس‌های HEIC (مثل عکس‌های مستقیم آیفون) در برخی مرورگرها خوانده نمی‌شوند؛ لطفاً در تنظیمات دوربین «سازگارترین فرمت» را روشن کن یا عکس را اسکرین‌شات بگیر.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setUploadError(`حجم عکس (${faNum((file.size / (1024 * 1024)).toFixed(1))} مگابایت) بیشتر از ۱۲ مگابایت است؛ عکس کوچک‌تری انتخاب کن یا اسکرین‌شات بگیر.`);
      return;
    }
    dropBusy.hidden = false;
    try {
      const prepared = await prepareImage(file);
      selectedImage = prepared;
      if (preview) preview.src = prepared.dataUrl;
      if (previewWrap) previewWrap.hidden = false;
      if (dropEmpty) dropEmpty.hidden = true;
      if (previewMeta) {
        previewMeta.textContent = `ابعاد ارسالی: ${faNum(prepared.width)}×${faNum(prepared.height)} · حجم تقریبی: ${faNum(Math.max(1, Math.round(prepared.dataUrl.length * 0.75 / 1024)))} کیلوبایت`;
      }
      dropBusy.hidden = true;
      refreshButtons();
      if (window.SAMXP && window.SAMXP.showToast) window.SAMXP.showToast('عکس آماده شد؛ حالا «حل کن» را بزن.');
    } catch (error) {
      dropBusy.hidden = true;
      clearSelectedImage();
      setUploadError(error.message || 'آماده‌سازی عکس ناموفق بود؛ عکس دیگری امتحان کن.');
    }
  }

  // انتخاب فایل، دوربین، کشیدن و رها کردن و Paste
  if (pickBtn) pickBtn.addEventListener('click', () => { if (!busy && fileInput) fileInput.click(); });
  if (camBtn) camBtn.addEventListener('click', () => { if (!busy && cameraInput) cameraInput.click(); });
  [fileInput, cameraInput].forEach(input => {
    if (!input) return;
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (file) handleFile(file);
    });
  });
  if (drop) {
    drop.addEventListener('click', event => {
      if (busy || event.target.closest('#msRemove')) return;
      if (selectedImage) return; // اگر عکس هست، برای عوض‌کردن از دکمهٔ «انتخاب عکس» استفاده شود
      if (fileInput) fileInput.click();
    });
    drop.addEventListener('keydown', event => {
      if ((event.key === 'Enter' || event.key === ' ') && !selectedImage && !busy) {
        event.preventDefault();
        if (fileInput) fileInput.click();
      }
    });
    ['dragenter', 'dragover'].forEach(evt => drop.addEventListener(evt, event => {
      event.preventDefault();
      event.stopPropagation();
      if (!busy) drop.classList.add('dragover');
    }));
    ['dragleave', 'dragend'].forEach(evt => drop.addEventListener(evt, event => {
      event.preventDefault();
      event.stopPropagation();
      drop.classList.remove('dragover');
    }));
    drop.addEventListener('drop', event => {
      event.preventDefault();
      event.stopPropagation();
      drop.classList.remove('dragover');
      const files = event.dataTransfer && event.dataTransfer.files;
      if (files && files.length) handleFile(files[0]);
    });
  }
  document.addEventListener('paste', event => {
    if (busy) return;
    const target = event.target;
    if (target && /^(INPUT|TEXTAREA)$/.test(target.tagName) && target !== noteEl) return;
    const items = event.clipboardData && event.clipboardData.items;
    if (!items) return;
    for (const item of items) {
      if (item.kind === 'file' && String(item.type || '').startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          event.preventDefault();
          handleFile(file);
          break;
        }
      }
    }
  });
  if (removeBtn) removeBtn.addEventListener('click', event => {
    event.stopPropagation();
    if (busy) return;
    setUploadError('');
    clearSelectedImage();
  });

  // ===== نمایش پاسخ =====
  function renderAnswer(text) {
    if (!answerEl) return;
    answerEl.replaceChildren();
    const clean = (window.samPlain ? window.samPlain(text) : String(text || '')).replace(/\r\n?/g, '\n').trim();
    const lines = clean.split('\n');
    const isFinal = t => /^(?:#{1,4}\s*)?(?:\*\*)?(?:جواب|پاسخ|نتیجه(?:ٔ)?|نتیجهٔ)\s*(?:نهایی|آخر|قطعی)/.test(t) || /^(?:final\s+answer)/i.test(t);
    const isHead = t => !isFinal(t) && (/^#{1,4}\s+/.test(t) || (t.length <= 64 && /[:：]$/.test(t) && !/^[0-9۰-۹]+[\-\.\)]/.test(t)));
    const isStep = t => /^(?:مرحلهٔ?|گام|قدم)\s*[0-9۰-۹]+/.test(t) || /^[\(\[]?[0-9۰-۹]+[\)\].\-–—]/.test(t) || /^[•●▪\-–—*]\s+/.test(t);
    let count = 0;
    for (const raw of lines) {
      const t = raw.replace(/^#{1,4}\s+/, '').replace(/\*\*/g, '').trim();
      if (!t) continue;
      const el = document.createElement('div');
      if (isFinal(t)) el.className = 'ms-p ms-final';
      else if (isHead(t)) el.className = 'ms-head';
      else if (isStep(t)) el.className = 'ms-p ms-step';
      else el.className = 'ms-p';
      if (/[0-9۰-۹]/.test(t)) el.classList.add('ms-numline');
      el.textContent = t;
      answerEl.appendChild(el);
      count++;
    }
    if (!count) {
      const p = document.createElement('div');
      p.className = 'ms-p';
      p.textContent = clean || 'پاسخی دریافت نشد.';
      answerEl.appendChild(p);
    }
  }

  function copyText(text, btn, okLabel) {
    const done = ok => {
      if (!btn) return;
      const old = btn.dataset.label || btn.textContent;
      btn.dataset.label = old;
      btn.textContent = ok ? '✓ کپی شد' : 'کپی نشد';
      setTimeout(() => { btn.textContent = old; }, 1600);
    };
    if (window.SAMXP && window.SAMXP.copyText) {
      window.SAMXP.copyText(text, ok => done(Boolean(ok)));
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => done(true)).catch(() => done(false));
    } else {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy');
        ta.remove(); done(ok);
      } catch { done(false); }
    }
  }

  function classifyFailure(status, data) {
    const raw = data && typeof data.error === 'string' ? data.error.trim() : '';
    const notDeployed = status === 404 || status === 405 || (status === 400 && /پیام کاربر دریافت نشد|درخواست JSON معتبر نیست|Invalid|Unexpected|action/i.test(raw) && !/عکس|تصویر/.test(raw));
    if (notDeployed) {
      return {
        message: 'این قابلیت روی سرور SAM AI هنوز فعال نشده است؛ نسخهٔ فعلی Worker اکشن «اسکن» را نمی‌شناسد.',
        hint: 'راه‌حل: پوشهٔ cloudflare-sam-ai را باز کن و دستور «npx wrangler deploy» را اجرا کن تا Worker جدید منتشر شود. راهنمای کامل در فایل cloudflare-sam-ai/README-NEW-SETUP-FA.txt آمده است.'
      };
    }
    if (status === 413) {
      return { message: raw || 'حجم عکس برای سرور زیاد است؛ عکس کوچک‌تری بگیر یا اسکرین‌شات بگیر.', hint: '' };
    }
    if (status === 429) {
      return { message: raw || 'سهمیهٔ امروز تمام شده؛ فردا دوباره امتحان کن.', hint: '' };
    }
    if (status >= 500) {
      return {
        message: raw || `سرور SAM AI خطا داد (HTTP ${status}).`,
        hint: 'اگر خطا مربوط به مدل بینایی است، چند لحظه بعد دوباره تلاش کن یا عکس واضح‌تر و کم‌حجم‌تری بفرست.'
      };
    }
    return { message: raw || `درخواست ناموفق بود (HTTP ${status}).`, hint: '' };
  }

  function showError(message, hint) {
    if (errorText) errorText.textContent = message || 'خطای ناشناخته‌ای رخ داد.';
    if (errorHint) {
      errorHint.textContent = hint || '';
      errorHint.hidden = !hint;
    }
    setView('error');
  }

  // ===== ارسال به Worker و دریافت پاسخ =====
  async function solve() {
    if (busy || !selectedImage) return;
    busy = true;
    refreshButtons();
    setUploadError('');
    if (rewardEl) { rewardEl.hidden = true; rewardEl.textContent = ''; }
    setView('loading');
    setStage('upload');
    const stageTimers = [
      setTimeout(() => { if (busy && currentView === 'loading') setStage('read'); }, 900),
      setTimeout(() => { if (busy && currentView === 'loading') setStage('solve'); }, 14000)
    ];
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const name = (window.SAMXP && window.SAMXP.getProfile) ? (window.SAMXP.getProfile().name || '') : '';
    const note = noteEl ? noteEl.value.trim().slice(0, 500) : '';
    try {
      const response = await fetch(SAM_AI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'scan',
          image: selectedImage.dataUrl,
          note,
          user: name,
          deviceId: getDeviceId()
        }),
        signal: controller.signal
      });
      let data = null;
      try { data = await response.json(); } catch { data = null; }
      if (!response.ok) {
        const info = classifyFailure(response.status, data);
        showError(info.message, info.hint);
        return;
      }
      if (!data || typeof data.answer !== 'string' || !data.answer.trim()) {
        showError((data && data.error) || 'پاسخ خالی از سرور دریافت شد؛ دوباره تلاش کن.', '');
        return;
      }
      const transcript = typeof data.transcript === 'string' && data.transcript.trim() ? data.transcript.trim() : '—';
      lastScan = { transcript, answer: data.answer.trim() };
      if (transcriptEl) transcriptEl.textContent = transcript;
      renderAnswer(lastScan.answer);
      setStage('done');
      setView('result');
      if (window.SAMXP && window.SAMXP.reward) {
        try {
          const res = window.SAMXP.reward('scanner-solve');
          if (rewardEl) {
            let msg = '';
            if (res && res.awarded > 0) {
              msg = `🎁 آفرین! +${faNum(res.awarded)} XP برای حل موفق گرفتی.`;
              if (res.leveledUp) msg += ' سطحت هم بالا رفت! 🎉';
            } else if (res && res.capped) {
              msg = 'سهم XP امروز بخش اسکن پر شده؛ فردا دوباره با اسکن سؤال XP بگیر.';
            }
            rewardEl.textContent = msg;
            rewardEl.hidden = !msg;
          }
        } catch { /* XP نباید نمایش پاسخ را خراب کند */ }
      }
      if (resultEl && resultEl.scrollIntoView) {
        try { resultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch { /* ignore */ }
      }
    } catch (error) {
      if (error && error.name === 'AbortError') {
        showError('زمان پاسخ‌گویی تمام شد (بیش از ۲ دقیقه). ممکن است سرور شلوغ باشد یا اینترنت قطع شده باشد.', 'چند لحظه بعد دوباره روی «دوباره تلاش کن» بزن.');
      } else {
        showError('ارتباط با سرور SAM AI برقرار نشد. اینترنت خود را بررسی کن.', 'اگر اینترنت وصل است، ممکن است سرور موقتاً در دسترس نباشد یا Worker جدید هنوز deploy نشده باشد. راهنما: cloudflare-sam-ai/README-NEW-SETUP-FA.txt');
      }
    } finally {
      clearTimeout(timeout);
      stageTimers.forEach(clearTimeout);
      busy = false;
      refreshButtons();
    }
  }

  if (solveBtn) solveBtn.addEventListener('click', solve);
  if (retryBtn) retryBtn.addEventListener('click', () => {
    if (busy) return;
    if (!selectedImage) { setView('idle'); return; }
    solve();
  });
  if (againBtn) againBtn.addEventListener('click', () => {
    if (busy) return;
    clearSelectedImage();
    setUploadError('');
    if (noteEl) noteEl.value = '';
    lastScan = null;
    setView('idle');
    if (rewardEl) { rewardEl.hidden = true; rewardEl.textContent = ''; }
    if (pickBtn) pickBtn.focus();
    try { document.querySelector('.ms-upload-card').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { /* ignore */ }
  });
  if (copyTranscriptBtn) copyTranscriptBtn.addEventListener('click', () => {
    if (lastScan) copyText(lastScan.transcript, copyTranscriptBtn);
  });
  if (copyAnswerBtn) copyAnswerBtn.addEventListener('click', () => {
    if (lastScan) copyText(lastScan.answer, copyAnswerBtn);
  });

  refreshButtons();
  setView('idle');

})();
