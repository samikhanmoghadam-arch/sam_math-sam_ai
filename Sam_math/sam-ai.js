/* SAM AI: persistent same-browser chat history and student-first tutoring. */
'use strict';
(() => {
  // ⚠️ بعد از deploy، آدرس https://....workers.dev خودت را داخل گیومه بگذار.
  // همین آدرس را در sam-voice.js هم بگذار.
  const SAM_AI_URL = "https://sam-ai-backend.sami-math-lab.workers.dev";
  const STORAGE_KEY = 'sam_ai_conversation_v1';
  const $ = (id) => document.getElementById(id);
  // 1) Appearance only: shared light/dark preference across the whole site (same key as SAM AI).
  const AI_THEME_KEY = 'sam-ai-theme';
  const themeButton = $('aiThemeBtn');
  const samTheme = window.SamTheme;
  function applyAITheme(theme) {
    // با وجود موتور پوستهٔ مشترک، کلاس‌ها و دکمهٔ «رنگ میز» را خودش اداره می‌کند.
    if (samTheme) return;
    document.body.classList.toggle('light-theme', theme === 'light');
    if (themeButton) {
      const light = theme === 'light';
      themeButton.textContent = light ? '🌙 تخته‌سیاه' : '☀️ دفتر مشق';
      themeButton.title = light ? 'تغییر به حالت تخته‌سیاه' : 'تغییر به حالت دفتر مشق';
      themeButton.setAttribute('aria-label', themeButton.title);
      themeButton.setAttribute('aria-pressed', light ? 'true' : 'false');
    }
  }
  if (samTheme) {
    applyAITheme(samTheme.get());
  } else {
    applyAITheme(localStorage.getItem(AI_THEME_KEY) === 'light' ? 'light' : 'dark');
  }
  if (themeButton) themeButton.addEventListener('click', () => {
    if (samTheme) { samTheme.openPicker(themeButton); return; }
    const next = document.body.classList.contains('light-theme') ? 'dark' : 'light';
    try { localStorage.setItem(AI_THEME_KEY, next); } catch { /* ignore */ }
    applyAITheme(next);
  });

  const form = $('questionForm');
  const input = $('questionInput');
  const messages = $('messages');
  const sendButton = $('sendButton');
  const status = $('statusMessage');
  const dot = $('connectionDot');
  const connectionText = $('connectionText');
  const count = $('charCount');
  const webToggle = $('webSearchToggle');
  const imageButton = $('imageButton');
  const attachmentInput = $('attachmentInput');
  const attachButton = $('attachButton');
  const attachmentPreview = $('attachmentPreview');
  const attachmentName = $('attachmentName');
  const attachmentHint = $('attachmentHint');
  const removeAttachmentButton = $('removeAttachment');
  const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
  const MAX_TEXT_FILE_BYTES = 200 * 1024;
  let selectedAttachment = null;
  const MAX_HISTORY_MESSAGES = 20; // 10 user/assistant turns
  const MAX_SAVED_CHARS = 30000;
  let busy = false;
  let history = loadHistory();

  // ===== شناسهٔ دستگاه و سهمیهٔ مهمان =====
  const DEVICE_KEY = 'sam_device_v1';
  const readJSON = (key, fallback) => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; } };
  const writeJSON = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* مرورگر اجازه نداد */ } };
  function profileData() {
    try {
      if (window.SAMXP && typeof window.SAMXP.getProfile === 'function') {
        const p = window.SAMXP.getProfile();
        if (p && typeof p === 'object') return p;
      }
    } catch { /* ignore */ }
    const p = readJSON('sam_profile_v1', {});
    return p && typeof p === 'object' ? p : {};
  }
  function displayName() {
    const n = profileData().name;
    return typeof n === 'string' ? n.trim() : '';
  }

  // ===== حافظهٔ بلندمدت SAM AI =====
  // فقط در localStorage همین مرورگر (sam_ai_memory_v1)؛ پاک کردن تاریخچهٔ گفت‌وگو به آن کاری ندارد.
  const MEMORY_KEY = 'sam_ai_memory_v1';
  const MAX_MEMORY_ITEMS = 40;
  const MAX_MEMORY_CHARS = 240;
  const normFa = s => String(s ?? '')
    .replace(/[\u200c\u200e\u200f]/g, ' ')
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[أإآ]/g, 'ا').replace(/[ۀة]/g, 'ه')
    .replace(/[ًٌٍَُِّْ]/g, '')
    .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .toLowerCase()
    .replace(/[.,،؛;:!?؟"'«»()\[\]{}\-–—_]/g, ' ')
    .replace(/\s+/g, ' ').trim();
  function cleanMemoryText(raw) {
    return String(raw ?? '')
      .replace(/^[\s:：،,.\-–—]+/, '')
      .replace(/[.!؟?؛;]+$/g, '')
      .replace(/\s+/g, ' ').trim().slice(0, MAX_MEMORY_CHARS).trim();
  }
  function loadMemory() {
    const raw = readJSON(MEMORY_KEY, []);
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    return raw.filter(m => m && typeof m.text === 'string' && m.text.trim()).map(m => {
      let id = typeof m.id === 'string' && m.id ? m.id : ('m' + Math.random().toString(36).slice(2, 10));
      while (seen.has(id)) id += 'x';
      seen.add(id);
      return { id, text: String(m.text).trim().slice(0, MAX_MEMORY_CHARS), createdAt: Number(m.createdAt) || Date.now() };
    }).slice(-MAX_MEMORY_ITEMS);
  }
  let memory = loadMemory();
  function saveMemory() { writeJSON(MEMORY_KEY, memory); }
  function addMemory(raw) {
    const text = cleanMemoryText(raw);
    const key = normFa(text);
    if (!text || !key) return { added: false, reason: 'empty' };
    if (memory.some(m => normFa(m.text) === key)) return { added: false, reason: 'duplicate', text };
    const item = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, createdAt: Date.now() };
    memory.push(item);
    let dropped = null;
    while (memory.length > MAX_MEMORY_ITEMS) dropped = memory.shift();
    saveMemory();
    renderMemory();
    if (window.SAMXP && window.SAMXP.reward) { try { window.SAMXP.reward('memory-save'); } catch { /* ignore */ } }
    return { added: true, item, dropped, count: memory.length };
  }
  function removeMemory(id) {
    const idx = memory.findIndex(m => m.id === id);
    if (idx < 0) return null;
    const removed = memory.splice(idx, 1)[0];
    saveMemory();
    renderMemory();
    return removed;
  }
  function clearMemory() {
    const n = memory.length;
    memory = [];
    saveMemory();
    renderMemory();
    return n;
  }
  function findMemoryMatches(target) {
    const t = normFa(target);
    if (!t) return [];
    const tTokens = t.split(' ').filter(Boolean);
    const scored = [];
    memory.forEach(m => {
      const mt = normFa(m.text);
      if (!mt) return;
      if (mt === t || mt.includes(t) || t.includes(mt)) { scored.push({ m, score: 3 }); return; }
      const mTokens = mt.split(' ').filter(Boolean);
      const overlap = tTokens.filter(w => mTokens.includes(w)).length;
      const ratio = overlap / Math.max(1, Math.min(tTokens.length, mTokens.length));
      if (overlap >= 1 && ratio >= 0.67) scored.push({ m, score: ratio });
    });
    return scored.sort((a, b) => b.score - a.score).map(x => x.m);
  }
  function parseMemoryCommand(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    const cleanEnd = s => String(s || '').replace(/[\s.!؟?؛;،,]+$/g, '').trim();
    const FORGET_VERBS = '(?:فراموشم کن|فراموش کن|از حافظه(?:‌ات|ت|ت)?\\s*(?:پاک کن|حذف کن)|(?:پاک کن|حذف کن)\\s*از حافظه(?:‌ات|ت|ت)?|از یاد ببر|forget(?: about)?)';
    const REMEMBER_VERBS = '(?:یادت باشه|یادت باشد|یادت بمونه|به یاد داشته باش|به خاطر بسپار|توی حافظه(?:‌ات|ت|ت)?\\s*(?:ذخیره کن|نگه دار|ثبت کن)|ثبت کن|حفظ کن|remember(?: that)?)';
    if (/(?:^|\s)(?:همه(?:\s*چیز(?:ها)?|ی)?(?:\s*رو|\s*را)?\s*(?:فراموش کن|پاک کن|حذف کن)|حافظه(?:‌ات|ت|ت)?\s*(?:رو|را)?\s*(?:کامل)?\s*(?:پاک کن|خالی کن)|forget\s+(?:everything|all)|clear\s+(?:your\s+)?memory)(?:\s|[.!؟?]|$)/i.test(raw)) {
      return { type: 'forget-all' };
    }
    let m = raw.match(new RegExp('^\\s*' + FORGET_VERBS + '\\s*[:：،,]?\\s*(.+)$', 'i'));
    if (m) return { type: 'forget', target: cleanEnd(m[1]) };
    m = raw.match(new RegExp('^\\s*(?:لطفاً?|میشه|می‌شه|می‌خوام|میخوام)?\\s*(.+?)\\s*(?:رو|را)?\\s*' + FORGET_VERBS + '\\s*[.!؟?]*$', 'i'));
    if (m) return { type: 'forget', target: cleanEnd(m[1]) };
    m = raw.match(new RegExp('^\\s*' + REMEMBER_VERBS + '\\s*[:：،,]?\\s*(.+)$', 'i'));
    if (m) return { type: 'remember', text: cleanEnd(m[1]) };
    m = raw.match(new RegExp('^\\s*(?:لطفاً?|میشه|می‌شه|می‌خوام|میخوام|یه چیزی رو|یه موضوع رو|این رو|اینو)?\\s*(.+?)\\s*(?:رو|را)?\\s*' + REMEMBER_VERBS + '\\s*[.!؟?]*$', 'i'));
    if (m) return { type: 'remember', text: cleanEnd(m[1]) };
    return null;
  }
  function runMemoryCommand(cmd) {
    if (cmd.type === 'remember') {
      const text = cleanMemoryText(cmd.text);
      if (!text) return 'چیزی برای یاد سپردن نگفتی؛ مثلاً بگو: «یادت باشه من کلاس نهم هستم».';
      const res = addMemory(text);
      if (res.added) {
        return `حتماً! این موضوع رو یادم می‌مونه:\n«${res.item.text}»\n\nفقط توی حافظهٔ همین مرورگر ذخیره شد (${faNumber(res.count)} مورد در حافظه) و توی همهٔ گفت‌وگوها، حتی بعد از «گفت‌وگوی تازه»، به خاطرش می‌مونم. هر وقت خواستی پاکش کنم بگو: «فراموش کن ${res.item.text}».`
          + (res.dropped ? '\n(چون حافظه پر شد، قدیمی‌ترین مورد پاک شد.)' : '');
      }
      if (res.reason === 'duplicate') return `این موضوع از قبل توی حافظه‌ام هست: «${text}» 😊`;
      return 'نتونستم این موضوع رو ذخیره کنم؛ دوباره با جملهٔ روشن‌تری امتحان کن.';
    }
    if (cmd.type === 'forget') {
      const target = cleanMemoryText(cmd.target || '').replace(/^(?:که|دربارهٔ|درباره|در مورد)\s+/, '').trim();
      if (!target) return 'چی رو فراموش کنم؟ مثلاً بگو: «فراموش کن من کلاس نهم هستم».';
      const matches = findMemoryMatches(target);
      if (!matches.length) {
        const list = memory.length ? '\n\nموضوع‌های فعلی حافظه:\n' + memory.map((m, i) => `${faNumber(i + 1)}. ${m.text}`).join('\n') : '\n\nالان حافظه‌ام خالیه.';
        return `چیزی دربارهٔ «${target}» توی حافظه‌ام پیدا نکردم.${list}`;
      }
      let chosen = matches[0];
      if (matches.length > 1) {
        const tt = normFa(target);
        const exact = matches.filter(m => { const mt = normFa(m.text); return mt === tt || mt.includes(tt) || tt.includes(mt); });
        if (exact.length === 1) chosen = exact[0];
        else {
          return `چند مورد به «${target}» مربوط‌اند؛ مشخص‌تر بگو کدوم رو فراموش کنم:\n`
            + matches.map((m, i) => `${faNumber(i + 1)}. ${m.text}`).join('\n')
            + `\nمثلاً: «فراموش کن ${matches[0].text}»`;
        }
      }
      const removed = removeMemory(chosen.id);
      return `انجام شد! «${removed ? removed.text : target}» رو از حافظه‌ام پاک کردم.`;
    }
    if (cmd.type === 'forget-all') {
      const n = clearMemory();
      return n ? `حافظه‌ام کامل پاک شد (${faNumber(n)} مورد). از این به بعد چیزی از قبل یادم نیست.` : 'حافظه‌ام از قبل خالی بود؛ چیزی برای پاک کردن نبود.';
    }
    return '';
  }
  function renderMemory() {
    const countEl = $('aiMemoryCount'), listEl = $('aiMemoryList'), emptyEl = $('aiMemoryEmpty'), clearBtn = $('aiMemoryClear');
    const n = memory.length;
    if (countEl) countEl.textContent = n ? `${faNumber(n)} مورد` : 'خالی';
    if (listEl) {
      listEl.replaceChildren();
      memory.forEach(m => {
        const li = document.createElement('li');
        const span = document.createElement('span');
        span.textContent = m.text;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.title = 'فراموشش کن';
        btn.setAttribute('aria-label', `حذف «${m.text}» از حافظه`);
        btn.textContent = '✕';
        btn.addEventListener('click', () => {
          const removed = removeMemory(m.id);
          if (removed) setStatus(`«${removed.text}» از حافظهٔ SAM AI پاک شد.`);
        });
        li.append(span, btn);
        listEl.appendChild(li);
      });
    }
    if (emptyEl) emptyEl.hidden = n > 0;
    if (clearBtn) clearBtn.hidden = n === 0;
  }
  const memoryToggle = $('aiMemoryToggle');
  const memoryBody = $('aiMemoryBody');
  if (memoryToggle && memoryBody) {
    memoryToggle.addEventListener('click', () => {
      const open = memoryToggle.getAttribute('aria-expanded') === 'true';
      memoryToggle.setAttribute('aria-expanded', open ? 'false' : 'true');
      memoryBody.hidden = open;
    });
  }
  const memoryAddBtn = $('aiMemoryAdd');
  const memoryInput = $('aiMemoryInput');
  function addMemoryFromUI() {
    if (!memoryInput) return;
    const raw = memoryInput.value.trim();
    if (!raw) { setStatus('اول یک موضوع برای به خاطر سپردن بنویس.', true); memoryInput.focus(); return; }
    const res = addMemory(raw);
    if (res.added) {
      memoryInput.value = '';
      setStatus(`«${res.item.text}» به حافظهٔ SAM AI اضافه شد؛ در همهٔ گفت‌وگوها به خاطرش می‌مانم.`);
    } else if (res.reason === 'duplicate') {
      setStatus('این موضوع از قبل در حافظه هست.', true);
    } else {
      setStatus('این متن برای ذخیره در حافظه مناسب نیست.', true);
    }
  }
  if (memoryAddBtn) memoryAddBtn.addEventListener('click', addMemoryFromUI);
  if (memoryInput) memoryInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); addMemoryFromUI(); }
  });
  const memoryClearBtn = $('aiMemoryClear');
  if (memoryClearBtn) memoryClearBtn.addEventListener('click', () => {
    if (!memory.length) return;
    if (!window.confirm('همهٔ موضوع‌های ذخیره‌شده در حافظهٔ SAM AI پاک شود؟')) return;
    const n = clearMemory();
    setStatus(`حافظهٔ SAM AI پاک شد (${faNumber(n)} مورد).`);
  });
  renderMemory();
  function deviceId() {
    let id = readJSON(DEVICE_KEY, '');
    if (typeof id !== 'string' || id.length < 8) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
      writeJSON(DEVICE_KEY, id);
    }
    return id;
  }
  const heroGreeting = $('heroGreeting');
  const quotaLine = $('quotaLine');
  let quota = null;

  function welcomeText() {
    const name = displayName();
    return name
      ? `سلام ${name}! 😊 من SAM AI هستم؛ می‌تونم در برنامه‌نویسی، علوم، ریاضی، نوشتن، یادگیری و ایده‌پردازی کمکت کنم. چی تو ذهنته؟`
      : 'سلام دوست من! 😊 من SAM AI هستم؛ می‌تونم در برنامه‌نویسی، علوم، ریاضی، نوشتن، یادگیری و ایده‌پردازی کمکت کنم. چی تو ذهنته؟';
  }

  function greetHero() {
    if (!heroGreeting) return;
    const name = displayName();
    heroGreeting.hidden = !name;
    if (name) heroGreeting.textContent = `سلام ${name} 👋 خوش اومدی! امروز چی یاد بگیریم؟`;
  }

  function renderQuota() {
    if (!quotaLine) return;
    if (!quota) { quotaLine.textContent = ''; return; }
    const who = displayName() || 'مهمان';
    const left = quota.enforced
      ? ` · امروز ${faNumber(quota.remaining)} از ${faNumber(quota.limit)} تصویر باقی مانده`
      : ` · سقف روزانه: ${faNumber(quota.limit)} تصویر`;
    quotaLine.textContent = `🖼 ${who}${left}`;
  }

  async function refreshQuota() {
    try {
      const res = await fetch(SAM_AI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'quota', deviceId: deviceId() })
      });
      const data = await res.json();
      if (res.ok && data && typeof data.limit === 'number') { quota = data; renderQuota(); }
    } catch { /* نمایش سهمیه اختیاری است؛ گفت‌وگو جدا کار می‌کند */ }
  }

  function setStatus(text, isError = false) {
    status.textContent = text;
    status.classList.toggle('error', isError);
  }
  function faNumber(n) { return String(n).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]); }
  function updateCount() { count.textContent = `${faNumber(input.value.length)} / ۲۰۰۰`; }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw || raw.length > MAX_SAVED_CHARS) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map(m => ({ role: m.role, content: m.content.slice(0, 4000) }))
        .filter(m => m.content.trim())
        .slice(-MAX_HISTORY_MESSAGES);
    } catch {
      return [];
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-MAX_HISTORY_MESSAGES)));
      return true;
    } catch (error) {
      console.warn('SAM AI could not save local chat history:', error);
      return false;
    }
  }

  // Remove common formatting wrappers without injecting model text as HTML.
  function cleanAnswer(value) {
    return String(value ?? '')
      .replace(/\r\n?/g, '\n')
      .replace(/```(?:[a-zA-Z0-9_-]+)?\s*([\s\S]*?)```/g, '$1')
      .replace(/^\s{0,3}#{1,6}\s+/gm, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/__(.*?)__/g, '$1')
      .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '$1')
      .replace(/(?<!_)_([^_\n]+)_(?!_)/g, '$1')
      .replace(/\$\$([\s\S]*?)\$\$/g, '$1')
      .replace(/\\\((.*?)\\\)/gs, '$1')
      .replace(/\\\[(.*?)\\\]/gs, '$1')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function addMessage(role, text, thinking = false) {
    const article = document.createElement('article');
    article.className = `message ${role}`;
    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = role === 'assistant' ? 'Σ' : '✎';
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    if (role === 'assistant') {
      const label = document.createElement('strong');
      label.textContent = 'SAM AI';
      bubble.appendChild(label);
    }
    const p = document.createElement('p');
    p.textContent = role === 'assistant' && window.samPlain ? window.samPlain(text) : text;
    p.style.whiteSpace = 'pre-wrap';
    p.style.overflowWrap = 'anywhere';
    if (thinking) p.className = 'thinking';
    bubble.appendChild(p);
    article.append(avatar, bubble);
    messages.appendChild(article);
    messages.scrollTop = messages.scrollHeight;
    return { article, p };
  }

  // Shows the web sources of an answer: small site icon + tiny link text.
  function renderSources(article, sources) {
    if (!Array.isArray(sources) || !sources.length) return;
    const box = document.createElement('div');
    box.className = 'sources';
    for (const source of sources) {
      let domain = '';
      try { domain = new URL(source.url).hostname.replace(/^www\./, ''); } catch { continue; }
      const link = document.createElement('a');
      link.className = 'source-link';
      link.href = source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = source.title || domain;
      const icon = document.createElement('img');
      icon.className = 'source-icon';
      icon.alt = '';
      icon.width = 14;
      icon.height = 14;
      icon.loading = 'lazy';
      icon.referrerPolicy = 'no-referrer';
      icon.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`;
      icon.onerror = () => icon.remove();
      const text = document.createElement('span');
      text.className = 'source-text';
      text.textContent = `${source.title || domain} · ${domain}`;
      link.append(icon, text);
      box.appendChild(link);
    }
    if (box.childNodes.length) article.querySelector('.bubble').appendChild(box);
  }

  function renderSavedHistory() {
    messages.replaceChildren();
    if (!history.length) {
      addMessage('assistant', welcomeText());
      return;
    }
    for (const item of history) addMessage(item.role, item.content);
    setStatus('گفت‌وگوی قبلی از حافظهٔ همین مرورگر بازیابی شد.');
  }

  function checkConfig() {
    const configured = /^https:\/\//.test(SAM_AI_URL);
    if (!configured) {
      dot.className = 'offline';
      connectionText.textContent = 'سرور هنوز تنظیم نشده است.';
      setStatus('آدرس سرور SAM AI تنظیم نشده است.', true);
    }
    return configured;
  }

  function resetAttachment() {
    selectedAttachment = null;
    if (attachmentInput) attachmentInput.value = '';
    if (attachmentPreview) attachmentPreview.hidden = true;
    if (attachmentName) attachmentName.textContent = '';
    if (attachButton) attachButton.disabled = false;
    if (attachmentHint) attachmentHint.textContent = 'عکس یا فایل متنی (حداکثر ۵ مگابایت)';
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('خواندن فایل ممکن نشد.'));
      reader.readAsDataURL(file);
    });
  }

  async function sendQuestion(question, mode = 'chat') {
    const clean = String(question || '').trim();
    const makeImage = mode === 'image';
    const attachment = selectedAttachment; // در حالت ساخت تصویر نیز عکس انتخاب‌شده برای ویرایش فرستاده می‌شود
    if ((!clean && !attachment) || busy) {
      if (!clean && !attachment) setStatus('اول یک پیام بنویس یا عکس/فایلی انتخاب کن.', true);
      return;
    }
    if (clean.length > 2000) {
      setStatus('سؤال بیش از ۲۰۰۰ نویسه است؛ کوتاه‌ترش کن.', true);
      return;
    }
    // دستورهای حافظه («یادت باشه ...»، «فراموش کن ...») محلی و بدون نیاز به سرور اجرا می‌شوند
    if (mode === 'chat' && !attachment) {
      const memCmd = parseMemoryCommand(clean);
      if (memCmd) {
        const reply = runMemoryCommand(memCmd);
        addMessage('user', clean);
        addMessage('assistant', reply);
        history = [...history, { role: 'user', content: clean }, { role: 'assistant', content: reply }].slice(-MAX_HISTORY_MESSAGES);
        const savedMem = saveHistory();
        input.value = '';
        updateCount();
        setStatus(savedMem
          ? 'حافظهٔ SAM AI در همین مرورگر به‌روز شد و برای همهٔ گفت‌وگوها می‌ماند.'
          : 'حافظهٔ SAM AI به‌روز شد، اما مرورگر اجازهٔ ذخیرهٔ تاریخچه را نداد.');
        input.focus();
        return;
      }
    }
    if (!checkConfig()) return;

    let prompt = clean;
    let imageData = null;
    let displayText = clean;
    if (attachment) {
      if (attachment.kind === 'image') {
        try { imageData = await readFileAsDataURL(attachment.file); }
        catch (error) { setStatus(error.message || 'خواندن عکس ناموفق بود.', true); return; }
        prompt = makeImage ? (clean || 'Improve this image while preserving the original subject and composition.') : (clean || 'لطفاً این تصویر را بررسی و توضیح بده.');
        displayText = `${clean ? clean + '\\n' : ''}📎 عکس: ${attachment.file.name}`;
      } else {
        prompt = `${clean ? clean + '\\n\\n' : 'لطفاً فایل زیر را بررسی کن.\\n\\n'}[محتوای فایل: ${attachment.file.name}]\\n${attachment.text}`;
        displayText = `${clean ? clean + '\\n' : ''}📎 فایل: ${attachment.file.name}`;
      }
    }
    if (!prompt.trim()) prompt = 'لطفاً این فایل را بررسی کن.';
    if (prompt.length > 20000) {
      setStatus('متن سؤال و فایل خیلی طولانی است؛ فایل کوچک‌تر یا متن کوتاه‌تری انتخاب کن.', true);
      return;
    }
    if (makeImage) displayText = `🖼 ${clean || 'ویرایش تصویر پیوست‌شده'}${attachment && attachment.kind === 'image' ? '\\n📎 عکس برای ویرایش: ' + attachment.file.name : ''}`;
    addMessage('user', displayText);
    input.value = '';
    updateCount();
    const pending = addMessage('assistant', 'دارم سؤال را بررسی می‌کنم…', true);
    busy = true;
    sendButton.disabled = true;
    input.disabled = true;
    if (attachButton) attachButton.disabled = true;
    setStatus(makeImage ? (attachment && attachment.kind === 'image' ? 'در حال ویرایش عکس آپلودشده…' : 'در حال ساخت تصویر… ممکن است چند ثانیه طول بکشد.')
      : (webToggle && webToggle.checked) ? 'در حال جست‌وجو در وب و ساخت پاسخ…'
      : 'در حال ارتباط با SAM AI…');

    const outgoing = [...history, { role: 'user', content: prompt.slice(0, 20000) }].slice(-MAX_HISTORY_MESSAGES);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const response = await fetch(SAM_AI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: outgoing,
          attachment: imageData ? { name: attachment.file.name, type: attachment.file.type || 'image/jpeg', data: imageData } : null,
          web: Boolean(webToggle && webToggle.checked),
          image: makeImage,
          user: displayName(),
          deviceId: deviceId(),
          memory: memory.map(m => m.text)
        }),
        signal: controller.signal
      });
      let data;
      try { data = await response.json(); }
      catch { throw new Error(`پاسخ سرور قابل خواندن نیست (HTTP ${response.status}).`); }
      if (!response.ok) throw new Error(data.error || `خطای سرور (HTTP ${response.status})`);
      if (typeof data.answer !== 'string' || !data.answer.trim()) {
        throw new Error(data.error || 'پاسخ خالی از مدل دریافت شد.');
      }

      const answer = cleanAnswer(data.answer);
      pending.p.textContent = window.samPlain ? window.samPlain(answer) : answer;
      pending.p.classList.remove('thinking');
      renderSources(pending.article, data.sources);
      if (typeof data.image === 'string' && data.image.startsWith('data:image/')) {
        // تصویر فقط در همین صفحه نمایش داده می‌شود و در تاریخچه ذخیره نمی‌شود (حجم localStorage محدود است)
        const img = document.createElement('img');
        img.src = data.image;
        img.alt = 'تصویر ساخته‌شده یا ویرایش‌شده توسط SAM AI';
        img.style.cssText = 'display:block;max-width:100%;border-radius:12px;margin-top:10px';
        pending.article.querySelector('.bubble').appendChild(img);
      }
      history = [...outgoing, { role: 'assistant', content: answer }].slice(-MAX_HISTORY_MESSAGES);
      const saved = saveHistory();
      resetAttachment();
      setStatus(saved
        ? 'پاسخ دریافت شد؛ گفت‌وگو روی همین مرورگر ذخیره شد.'
        : 'پاسخ دریافت شد، اما مرورگر اجازهٔ ذخیرهٔ تاریخچه را نداد.');
      dot.className = 'online';
      if (makeImage) refreshQuota();
      connectionText.textContent = 'اتصال موفق';
      if (window.SAMXP && window.SAMXP.reward) { try { window.SAMXP.reward('ai-chat'); } catch { /* ignore */ } }
    } catch (error) {
      const message = error.name === 'AbortError'
        ? 'زمان پاسخ‌گویی تمام شد. اینترنت، وضعیت سرور و سهمیهٔ AI را بررسی کن.'
        : (error.message || 'خطای ناشناختهٔ اتصال');
      pending.p.textContent = `پاسخ دریافت نشد: ${message}`;
      pending.p.classList.remove('thinking');
      setStatus('اتصال یا پاسخ مدل ناموفق بود. جزئیات خطا در پیام بالا آمده است.', true);
      dot.className = 'offline';
      connectionText.textContent = 'پاسخ دریافت نشد';
    } finally {
      clearTimeout(timer);
      busy = false;
      sendButton.disabled = false;
      input.disabled = false;
      if (attachButton) attachButton.disabled = false;
      input.focus();
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    sendQuestion(input.value);
  });
  input.addEventListener('input', updateCount);
  if (imageButton) imageButton.addEventListener('click', () => sendQuestion(input.value, 'image'));
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  document.querySelectorAll('[data-prompt]').forEach(button => {
    button.addEventListener('click', () => {
      input.value = button.dataset.prompt;
      updateCount();
      input.focus();
    });
  });
  $('clearChat').addEventListener('click', () => {
    if (busy) return;
    if (history.length && !window.confirm('گفت‌وگوی ذخیره‌شده در این مرورگر پاک شود؟ (حافظهٔ SAM AI پاک نمی‌شود)')) return;
    history = [];
    // فقط تاریخچهٔ گفت‌وگو پاک می‌شود؛ حافظهٔ بلندمدت (sam_ai_memory_v1) دست‌نخورده می‌ماند
    try { localStorage.removeItem(STORAGE_KEY); } catch (error) { console.warn('Could not clear local history:', error); }
    renderSavedHistory();
    setStatus(memory.length
      ? `گفت‌وگوی تازه شروع شد؛ تاریخچه پاک شد اما ${faNumber(memory.length)} موضوع در حافظهٔ SAM AI باقی ماند.`
      : 'گفت‌وگوی تازه شروع شد؛ تاریخچهٔ ذخیره‌شدهٔ این گفت‌وگو پاک شد.');
  });

  if (attachButton && attachmentInput) {
    attachButton.addEventListener('click', () => {
      if (!busy) attachmentInput.click();
    });
    attachmentInput.addEventListener('change', async () => {
      const file = attachmentInput.files && attachmentInput.files[0];
      if (!file) return;
      if (file.size > MAX_ATTACHMENT_BYTES) {
        resetAttachment();
        setStatus('حجم فایل بیشتر از ۵ مگابایت است. لطفاً فایل کوچک‌تری انتخاب کن.', true);
        return;
      }
      const isImage = file.type.startsWith('image/');
      if (isImage) {
        if (!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)) {
          resetAttachment();
          setStatus('این نوع عکس پشتیبانی نمی‌شود؛ JPG، PNG، WEBP یا GIF انتخاب کن.', true);
          return;
        }
        selectedAttachment = { file, kind: 'image' };
      } else {
        const ext = file.name.split('.').pop().toLowerCase();
        const allowed = ['txt','md','csv','json','js','py','html','css','xml','log'];
        if (!allowed.includes(ext) || file.size > MAX_TEXT_FILE_BYTES) {
          resetAttachment();
          setStatus('فقط فایل متنی TXT، MD، CSV، JSON، JS، PY، HTML، CSS، XML یا LOG تا ۲۰۰ کیلوبایت پشتیبانی می‌شود.', true);
          return;
        }
        try {
          const text = await file.text();
          selectedAttachment = { file, kind: 'text', text: text.slice(0, 20000) };
        } catch {
          resetAttachment();
          setStatus('خواندن فایل متنی ممکن نشد.', true);
          return;
        }
      }
      attachmentName.textContent = file.name;
      attachmentPreview.hidden = false;
      attachmentHint.textContent = isImage ? 'عکس آمادهٔ ارسال است' : 'فایل متنی آمادهٔ ارسال است';
      setStatus('فایل انتخاب شد؛ حالا روی «ارسال پیام» بزن.');
    });
    if (removeAttachmentButton) removeAttachmentButton.addEventListener('click', resetAttachment);
  }

  // ===== Voice input: press the mic, speak, and the recognized text is sent automatically =====
  const micButton = $('micButton');
  const voiceStatus = $('voiceStatus');
  const RecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let recognition = null;
  let listening = false;
  let heardText = '';

  function setVoiceStatus(text) { if (voiceStatus) voiceStatus.textContent = text; }

  function setListening(on) {
    listening = on;
    if (micButton) {
      micButton.classList.toggle('listening', on);
      micButton.textContent = on ? '⏹ توقف شنیدن' : '🎙 صحبت کن';
      micButton.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function startListening() {
    if (!RecognitionCtor || busy || listening) return;
    heardText = '';
    let failed = false;
    recognition = new RecognitionCtor();
    recognition.lang = 'fa-IR';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      setListening(true);
      setVoiceStatus('در حال شنیدن… بعد از کمی مکث، پیامت ارسال می‌شود.');
    };
    recognition.onresult = event => {
      heardText = Array.from(event.results).map(r => r[0].transcript).join(' ').trim();
      input.value = heardText;
      updateCount();
    };
    recognition.onerror = event => {
      if (event.error === 'aborted') return;
      failed = true;
      const messages = {
        'no-speech': 'صدایی شنیده نشد.',
        'audio-capture': 'میکروفون پیدا نشد.',
        'not-allowed': 'اجازهٔ استفاده از میکروفون داده نشده است.',
        'service-not-allowed': 'اجازهٔ تشخیص گفتار داده نشده است.',
        network: 'خطای شبکه در تشخیص گفتار.'
      };
      setVoiceStatus(messages[event.error] || 'تشخیص گفتار ناموفق بود.');
    };
    recognition.onend = () => {
      setListening(false);
      const text = heardText.trim();
      if (!text) {
        if (!failed) setVoiceStatus('صدایی شنیده نشد؛ دوباره روی «صحبت کن» بزن.');
        return;
      }
      setVoiceStatus('');
      sendQuestion(text);
    };
    try {
      recognition.start();
    } catch (error) {
      setListening(false);
      setVoiceStatus('شروع شنیدن ممکن نشد؛ کمی بعد دوباره امتحان کن.');
    }
  }

  if (micButton) {
    if (!RecognitionCtor) {
      micButton.disabled = true;
      micButton.title = 'این مرورگر تشخیص گفتار ندارد';
      setVoiceStatus('تشخیص گفتار در این مرورگر پشتیبانی نمی‌شود؛ Chrome یا Edge را امتحان کن.');
    }
    micButton.addEventListener('click', () => {
      if (listening) { if (recognition) recognition.stop(); return; }
      startListening();
    });
  }

  // با تغییر نام کاربر (HUD یا «پیشرفت من»)، خوش‌آمد و سهمیه هم تازه می‌شوند
  window.addEventListener('sam:profile-changed', () => {
    greetHero();
    renderQuota();
    if (!history.length) renderSavedHistory();
  });

  renderSavedHistory();
  updateCount();
  checkConfig();
  greetHero();
  refreshQuota();

})();
