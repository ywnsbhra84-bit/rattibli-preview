/* رتّبلي — كاتب التقارير: the app (state, storage, screens). */
{
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = RT.esc;
  const app = $('#app');

  const S = window.__rbS = { db: null, assets: null, dl: null, uid: null, ai: false, reports: [], rep: null, tab: 'info', busy: null, local: false, previewScale: 0.4 };
  const ctl = { abort: null };

  /* ================= storage ================= */
  const LS = 'rattibli-reports-v1';
  const lsGet = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } };
  const lsSet = (o) => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { /* full */ } };

  const coll = () => S.db.collection('data/users/' + S.uid);
  const partRef = (rid, part) => S.db.doc(`data/users/${S.uid}/${rid}/parts/${part}`);

  const queues = {};
  let saveFail = false;
  function writeDoc(key, fn) { // one write at a time per document, last one wins
    const q = queues[key] || (queues[key] = { running: false, next: null });
    q.next = fn;
    showSave();
    if (q.running) return;
    q.running = true;
    (async () => {
      while (q.next) { const f = q.next; q.next = null; try { await f(); saveFail = false; } catch (e) { saveFail = true; saveError(e); } }
      q.running = false;
      showSave();
    })();
  }
  const pendingSaves = () => Object.keys(timers).length + Object.values(queues).filter((q) => q.running).length;
  function showSave() {
    const el = $('#savest'); if (!el) return;
    const n = pendingSaves();
    el.textContent = n ? 'يحفظ…' : saveFail ? 'ما انحفظ' : (S.local ? 'محفوظ على هالجهاز' : 'محفوظ ✓');
    el.className = 'savest ' + (n ? 'run' : saveFail ? 'bad' : 'ok');
  }
  async function flushSaves() {
    Object.entries(timers).forEach(([k, t]) => { clearTimeout(t.id); delete timers[k]; doSave(t.r, t.parts); });
    for (let i = 0; i < 50 && Object.values(queues).some((q) => q.running); i++) await new Promise((r) => setTimeout(r, 100));
  }
  function saveError(e) {
    const code = e && e.code;
    toast(code === 'quota_exceeded' ? 'المساحة امتلأت، احذف تقارير قديمة حتى يحفظ.' : 'ما انحفظ آخر تعديل. راح أحاول بالتعديل الجاي.');
  }

  function mainDoc(r) {
    const o = Object.assign({}, r);
    delete o.sections; delete o.materialText;
    return JSON.parse(JSON.stringify(o));
  }

  const timers = {};
  function save(r, what) {
    r = r || S.rep; if (!r) return;
    r.updated = Date.now();
    const parts = what || ['main'];
    const k = r.id + parts.join();
    if (timers[k]) clearTimeout(timers[k].id);
    timers[k] = { r, parts, id: setTimeout(() => { delete timers[k]; doSave(r, parts); showSave(); }, 600) };
    showSave();
  }
  function doSave(r, parts) {
    if (S.local || !S.db) {
      const all = lsGet(); all[r.id] = JSON.parse(JSON.stringify(r)); lsSet(all); return;
    }
    parts.forEach((p) => {
      if (p === 'main') writeDoc(r.id, () => coll().doc(r.id).set(mainDoc(r)));
      else if (p === 'material') writeDoc(r.id + '/m', () => partRef(r.id, 'material').set({ text: String(r.materialText || '').slice(0, 100000) }));
      else if (p.startsWith('sec:')) {
        const sid = p.slice(4);
        const body = r.sections[sid];
        writeDoc(r.id + '/' + sid, () => (body ? partRef(r.id, 'sec-' + sid).set(JSON.parse(JSON.stringify(body))) : partRef(r.id, 'sec-' + sid).delete()));
      }
    });
  }
  const saveSec = (sid) => save(S.rep, ['main', 'sec:' + sid]);

  async function loadList() {
    if (S.local || !S.db) { S.reports = Object.values(lsGet()).map(mainDoc); return; }
    const snap = await withTimeout(coll().get(), 12000);
    S.reports = snap.docs.filter((d) => !String(d.id).startsWith('_')).map((d) => Object.assign({ id: d.id }, d.data()));
  }
  async function openReport(id) {
    if (S.local || !S.db) {
      const r = lsGet()[id]; if (!r) return;
      S.rep = r; S.rep.sections = S.rep.sections || {}; S.tab = r.outline && r.outline.length ? (Object.keys(r.sections).length ? 'write' : 'outline') : 'info'; render(); return;
    }
    setBusy('أفتح التقرير…');
    try {
      const snap = await withTimeout(coll().doc(id).get(), 12000);
      if (!snap.exists) { toast('ما لكيت التقرير.'); return; }
      const r = JSON.parse(JSON.stringify(snap.data()));
      r.id = id; r.sections = {};
      const mat = await partRef(id, 'material').get();
      r.materialText = mat.exists ? (mat.data().text || '') : '';
      await Promise.all((r.outline || []).filter((s) => s.kind !== 'refs').map(async (s) => {
        const d = await partRef(id, 'sec-' + s.id).get();
        if (d.exists) r.sections[s.id] = JSON.parse(JSON.stringify(d.data()));
      }));
      S.rep = r;
      S.tab = r.outline && r.outline.length ? (Object.keys(r.sections).length ? 'write' : 'outline') : 'info';
    } catch (e) { toast('ما كدرت أفتح التقرير. جرّب مرة ثانية.'); }
    finally { setBusy(null); }
    render();
  }
  async function deleteReport(id) {
    if (S.local || !S.db) { const all = lsGet(); delete all[id]; lsSet(all); }
    else {
      try {
        const r = S.reports.find((x) => x.id === id) || {};
        await Promise.all([
          coll().doc(id).delete(), partRef(id, 'material').delete(),
          ...(r.outline || []).map((s) => partRef(id, 'sec-' + s.id).delete()),
        ]);
      } catch (e) { toast('ما انحذف كامل. جرّب مرة ثانية.'); }
    }
    S.reports = S.reports.filter((x) => x.id !== id);
    render();
  }
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]);

  /* ================= assets ================= */
  const urls = {}; // assetId → url
  const aUrl = (id) => (id ? (urls[id] || (window.RB && RB.assetUrl ? RB.assetUrl(id) : '/_blob/' + id)) : '');
  async function putImage(file, maxSide, png) {
    const url = URL.createObjectURL(file);
    try {
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const s = Math.min(1, maxSide / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      const g = c.getContext('2d'); if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
      g.drawImage(im, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, png ? 'image/png' : 'image/jpeg', 0.88));
      return await putBlob(blob);
    } finally { URL.revokeObjectURL(url); }
  }
  async function putBlob(blob) {
    if (S.assets) {
      const a = await S.assets.upload(blob);
      urls[a.id] = a.url;
      return a.id;
    }
    // local fallback (preview only): object URL, lost on reload
    const id = 'local-' + Math.random().toString(36).slice(2);
    urls[id] = URL.createObjectURL(blob);
    return id;
  }
  async function assetBlob(id) {
    const u = aUrl(id);
    try { const r = await fetch(u); if (r.ok) return await r.blob(); } catch (e) { /* fall back */ }
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0);
    return await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
  }

  /* ================= diagrams (SVG) ================= */
  let tajawalCSS = null;
  async function fontCSS() {
    if (tajawalCSS != null) return tajawalCSS;
    try {
      const b = await (await fetch('fonts/Tajawal-Bold.ttf')).arrayBuffer();
      let bin = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      tajawalCSS = `@font-face{font-family:Tajawal;src:url(data:font/ttf;base64,${btoa(bin)})}`;
    } catch (e) { tajawalCSS = ''; }
    return tajawalCSS;
  }
  function cleanSVG(svg) {
    if (!window.DOMPurify) return '';
    const out = DOMPurify.sanitize(String(svg || ''), { USE_PROFILES: { svg: true, svgFilters: false }, FORBID_TAGS: ['style', 'image', 'foreignObject', 'a', 'use'], FORBID_ATTR: ['href', 'xlink:href'] });
    if (!/^<svg[\s>]/i.test(out.trim())) return '';
    // give the root a real size so <img> and canvases draw the whole picture
    const d = new DOMParser().parseFromString(out, 'image/svg+xml');
    const root = d.documentElement;
    if (!root || root.nodeName.toLowerCase() !== 'svg') return '';
    const vb = (root.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    const w = vb.length === 4 && vb[2] > 0 ? vb[2] : 800, h = vb.length === 4 && vb[3] > 0 ? vb[3] : 480;
    if (vb.length !== 4) root.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const sc = 1200 / w;
    root.setAttribute('width', String(Math.round(w * sc))); root.setAttribute('height', String(Math.round(h * sc)));
    return new XMLSerializer().serializeToString(root);
  }
  const svgURLs = new Map();
  function svgURL(svg) {
    if (!svg) return '';
    if (svgURLs.has(svg)) return svgURLs.get(svg);
    let s = svg;
    if (!/xmlns=/.test(s)) s = s.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    // a drawing with only a viewBox has no size of its own, and the PDF painter then skips it
    const head = (s.match(/^<svg[^>]*>/i) || [''])[0], vb = head.match(/viewBox="\s*[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    if (vb && !/\swidth=/.test(head)) s = s.replace(/^<svg/i, `<svg width="${vb[1]}" height="${vb[2]}"`);
    if (tajawalCSS) s = s.replace(/^(<svg[^>]*>)/i, `$1<style>${tajawalCSS}</style>`);
    const u = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
    svgURLs.set(svg, u);
    return u;
  }

  /* ================= helpers ================= */
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function loadUserProfile() {
    try { return JSON.parse(localStorage.getItem('rb_profile') || '{}') || {}; } catch (e) { return {}; }
  }
  function newReport() {
    const y = new Date().getFullYear(), mo = new Date().getMonth();
    const year = mo >= 8 ? `${y} - ${y + 1}` : `${y - 1} - ${y}`;
    const prof = loadUserProfile();
    let lastDes = '';
    try { lastDes = localStorage.getItem('rb_last_design') || ''; } catch (e) {}
    const des = pickDesign(lastDes);
    try { localStorage.setItem('rb_last_design', des); } catch (e) {}
    return {
      id: uid(), created: Date.now(), updated: Date.now(), status: 'draft', lang: 'ar', title: '', pages: 8, structure: '', notes: '', studentRefs: '',
      meta: {
        kind: 'تقرير',
        university: prof.university || '',
        college: prof.college || '',
        department: prof.department || '',
        course: '',
        student: prof.student || '',
        stage: prof.stage || '',
        instructor: prof.supervisor || '',
        year: prof.year || year,
      },
      logos: {}, photos: [], sources: [], outline: [], sections: {}, materialText: '', files: [], design: des, style: null, tocSubs: true, chapterBreak: false, checks: null,
      output: null, slides: { count: 10, motion: 'calm', dark: true }, print: {}, cite: null, extra: {}, lists: null,
    };
  }
  function pickDesign(not) {
    const ids = RT.PRESETS.map((t) => t.id).filter((x) => x !== not);
    return ids[Math.floor(Math.random() * ids.length)];
  }
  const any = (arr, not) => { const a = arr.filter((x) => x.id !== not); return a[Math.floor(Math.random() * a.length)].id; };
  function shuffleStyle(r) {
    const th = RT.themeOf(r);
    r.style = { palette: any(RT.PALETTES, th.palette), cover: any(RT.COVERS, th.cover), head: any(RT.HEADS, th.h), frame: any(RT.FRAMES.filter((f) => f.id !== 'none'), th.frame), num: any(RT.NUMS), font: th.font };
  }
  function curStyle(r) { const th = RT.themeOf(r); return { palette: th.palette, cover: th.cover, head: th.h, frame: th.frame, num: th.num, font: th.font }; }
  const words = (s) => String(s || '').replace(/\[\[[^\]]+\]\]/g, '').split(/\s+/).filter(Boolean).length;
  const secWords = (b) => (b.blocks || []).reduce((n, x) => n + (x.t === 'p' || x.t === 'h' ? words(x.text) : x.items ? x.items.reduce((m, i) => m + words(i), 0) : x.rows ? x.rows.flat().reduce((m, i) => m + words(i), 0) : 0), 0);
  const fmtDate = (t) => { const d = new Date(t); return d.toLocaleDateString('ar-IQ', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const nextSourceId = (r) => 'S' + (Math.max(0, ...r.sources.map((s) => +String(s.id).slice(1) || 0)) + 1);
  const normURL = (u) => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname.replace(/\/+$/, '')).toLowerCase(); } catch (e) { return ''; } };
  const safeLink = (u) => (/^https:\/\//i.test(String(u || '')) ? String(u) : '');

  function verifyAgainst(s, found) {
    const set = new Set(found.map((f) => normURL(f.url)).filter(Boolean));
    if (s.url && set.has(normURL(s.url))) { const f = found.find((x) => normURL(x.url) === normURL(s.url)); return !(f && f.title && window.RB && RB.titleOk) || RB.titleOk(s, f.title); }
    const doi = String(s.doi || '').toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
    if (doi && found.some((f) => String(f.url || '').toLowerCase().includes(doi))) return true;
    return false;
  }

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 4200);
  }
  function setBusy(msg, sub) {
    S.busy = msg ? { msg, sub: sub || '' } : null;
    const b = $('#busy');
    if (!S.busy) { b.hidden = true; return; }
    b.hidden = false; $('#busyMsg').textContent = msg; $('#busySub').textContent = sub || '';
    const st = $('#busyStop'); st.hidden = !ctl.abort; st.onclick = () => { if (ctl.abort) ctl.abort.abort(); };
  }
  function confirmBox(text, yes) {
    const d = $('#dlg'); $('#dlgText').textContent = text; d.hidden = false;
    $('#dlgYes').onclick = () => { d.hidden = true; yes(); };
    $('#dlgNo').onclick = () => { d.hidden = true; };
  }
  function aiNeeded() {
    if (S.ai) return true;
    toast('الكتابة تحتاج تدخل بحسابك.');
    return false;
  }

  /* ================= booklets (ملازم) for teachers ================= */
  const isBkR = (r) => !!(r && r.doc === 'booklet');
  const BK_TICKS = [['explain', 'الشرح'], ['figs', 'رسوم ومخططات'], ['examples', 'أمثلة محلولة'], ['bookQ', 'أسئلة الكتاب وأجوبتها'], ['extraQ', 'أسئلة إضافية'], ['past', 'أسئلة وزارية سابقة'], ['summary', 'ملخص الفصل'], ['test', 'اختبار بآخر الفصل (وأجوبته للمدرس بملف لوحده)']];
  const BK_EXTRAS = [
    ['exam', 'ورقة امتحان لوحدها', 'شهري أو نصف السنة بشكل الامتحان العراقي، ويا ورقة أجوبة للمدرس.'],
    ['worksheet', 'ورقة عمل أو واجب', 'صفحة أو صفحتين بأسئلة وفراغات وسطور يكتب بيها الطالب.'],
    ['qr', 'رمز QR بكل درس', 'تكتب رابط فيديوك عن الدرس، ويطلع رمز يمسحه الطالب ويفتح الفيديو.'],
    ['sci', 'فحص المادة العلمية', 'المعادلات الكيميائية تنفحص إذا موزونة، والمسائل تنحل مرتين وتنفحص بالحاسبة.'],
    ['levels', 'مستويين للأسئلة', 'أسئلة لكل الطلاب، وأسئلة أصعب عليها علامة «للمتميزين».'],
    ['advert', 'صفحة أخيرة إعلانية', 'اسمك وصفحتك ورقمك ومواعيد دروسك الخصوصية.'],
  ];
  const BK_SUBJECTS = ['الكيمياء', 'الفيزياء', 'الأحياء', 'العلوم', 'الرياضيات', 'اللغة العربية', 'اللغة الإنكليزية', 'التربية الإسلامية', 'الاجتماعيات'];
  function newBooklet() {
    const r = newReport();
    Object.assign(r, { doc: 'booklet', output: 'report', title: '', pages: 10, design: 'band', size: 'a4', bw: false, poses: [], ticks: {}, bx: {}, videos: {}, ad: {}, pastText: '', exam: { title: 'امتحان الشهر الأول', marks: 100, time: 'ساعة واحدة', count: 5 } });
    Object.assign(r.meta, { kind: 'ملزمة', subject: '', stage: '', chapter: '', teacher: '', phone: '', page: '', school: '' });
    return r;
  }
  function paneInfoBk(pane) {
    const r = S.rep, m = r.meta;
    const t = AI.bkTicks(r), bx = r.bx || {};
    const f = (id, label, val, ph, extra) => `<label class="fld"><span>${label}</span><input id="${id}" value="${esc(val || '')}" placeholder="${esc(ph || '')}" ${extra || ''}></label>`;
    pane.innerHTML = `
      <div class="card">
        <h3 class="card-t">معلومات الملزمة</h3>
        <div class="seg" role="radiogroup" aria-label="لغة الملزمة"><button data-lang="ar" class="${r.lang !== 'en' ? 'on' : ''}">عربي</button><button data-lang="en" class="${r.lang === 'en' ? 'on' : ''}">English</button></div>
        ${f('bSubject', 'المادة *', m.subject, 'مثلاً: الكيمياء')}
        <div class="chips">${BK_SUBJECTS.map((x) => `<button class="chipbtn small ${m.subject === x ? 'on' : ''}" data-bsub="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <div class="fld"><span>المرحلة *</span></div>
        <div class="chips stages">${AI.STAGES.map((x) => `<button class="chipbtn small ${m.stage === x ? 'on' : ''}" data-bstage="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        ${f('bChapter', 'الفصل أو الدرس', m.chapter, 'مثلاً: الفصل الأول: المادة وخواصها')}
        ${f('bTitle', 'عنوان الملزمة (اختياري، ينكتب لحاله من الفصل)', r.title, '')}
      </div>
      <div class="card">
        <h3 class="card-t">المدرس</h3>
        ${f('bTeacher', 'اسم المدرس *', m.teacher, 'مثلاً: يونس بحر الدليمي')}
        <div class="grid2">${f('bPhone', 'الرقم (اختياري)', m.phone, '07xx xxx xxxx', 'inputmode="tel" dir="ltr"')}${f('bPageS', 'الصفحة (اختياري)', m.page, 'مثلاً: الأستاذ يونس للكيمياء')}</div>
        <div class="fld"><span>منصاته (تطلع بالغلاف، اختياري)</span></div>
        <div class="chips">${[['fb', 'فيسبوك'], ['ig', 'انستغرام'], ['tt', 'تيك توك'], ['yt', 'يوتيوب'], ['tg', 'تلغرام']].map(([k, l]) => `<button class="chipbtn small ${(m.social || []).includes(k) ? 'on' : ''}" data-social="${k}">${l}</button>`).join('')}</div>
        <div class="grid2">${f('bYear', 'العام الدراسي', m.year, '')}${f('bSchool', 'المدرسة (للامتحان)', m.school, '')}</div>
        <p class="muted small">اسم المدرس يطلع بالغلاف وبأعلى كل صفحة، حتى الملزمة تنعرف باسمه إذا انتشرت.</p>
      </div>
      ${bookCard(r)}
      <div class="card">
        <h3 class="card-t">المحتوى</h3>
        ${BK_TICKS.map(([k, l]) => `<label class="chk"><input type="checkbox" data-tick="${k}" ${t[k] ? 'checked' : ''}> ${l}</label>`).join('')}
        ${t.past ? `<div class="exbox"><p class="muted small">ارفع أسئلة الوزاري السابقة (صور أو PDF)، والأداة تاخذ منها أسئلة هذا الفصل بس.</p><label class="btn small"><input type="file" id="pastFile" accept="image/*,.pdf,application/pdf" multiple hidden>ارفع أسئلة الوزاري</label>${r.pastText ? '<span class="ok-t small"> انقرت ✓</span>' : ''}</div>` : ''}
      </div>
      <div class="card">
        <h3 class="card-t">التصميم (${RT.arNum(RT.BK_DESIGNS.length)} تصميم احترافي)</h3>
        <div class="stprev" id="bkPrev">${bkPreview(r)}</div>
        <div class="fld"><span>الألوان</span></div>
        <div class="seg"><button data-bw="0" class="${!r.bw ? 'on' : ''}">ملونة</button><button data-bw="1" class="${r.bw ? 'on' : ''}">أسود وأبيض</button></div>
        <div class="fld"><span>شكل الملزمة</span></div>
        <p class="muted small">كل التصاميم بنفس الترتيب: سؤال وجواب لكل تعريف، بطاقات مقارنة، قوانين بمربعات، ورسوم صغيرة جنب الشرح. اختار الشكل الي يعجب المدرس.</p>
        <div class="bkds">${RT.BK_DESIGNS.map((d) => `<button class="bkd ${d.id === (r.bkd || 'tidy') ? 'on' : ''}" data-bkd="${d.id}" aria-label="${esc(d.name)}">${RT.bkThumb(r.bw ? Object.assign({}, d, RT.bkDesign({ bw: true, bkd: d.id })) : d)}<b>${esc(d.name)}</b><span>${esc(d.note)}</span></button>`).join('')}</div>
        <div class="fld"><span>حجم الورق</span></div>
        <div class="seg"><button data-bsize="a4" class="${r.size !== 'a5' ? 'on' : ''}">A4</button><button data-bsize="a5" class="${r.size === 'a5' ? 'on' : ''}">A5 (نص A4)</button></div>
        <div class="fld"><span>صور المدرس أو شخصيته الكارتونية (اختياري)</span></div>
        <p class="muted small">تنحط بالأماكن الفارغة المناسبة بس، فالملزمة ما تطول بسببها. إذا ما رفعت صور، تنحط رسوم أصلية حسب المادة.</p>
        <div class="photos">${(r.poses || []).map((id, k) => `<figure class="ph"><img src="${esc(aUrl(id))}" alt=""><button class="x" data-posedel="${k}" aria-label="احذف الصورة">×</button><button class="btn small fixb" data-posefix="${k}">رتّب</button></figure>`).join('')}</div>
        <label class="btn"><input type="file" id="poseFile" accept="image/*" multiple hidden>أضف صور</label>
      </div>
      <div class="card">
        <h3 class="card-t">إضافات اختيارية</h3>
        <p class="muted small">كلهن مطفيات، شغّل الي تحتاجه.</p>
        ${BK_EXTRAS.map(([k, l, d]) => `<label class="chk"><input type="checkbox" data-bx="${k}" ${bx[k] ? 'checked' : ''}> <span><b>${l}</b><br><span class="muted small">${d}</span></span></label>`).join('')}
        ${bx.advert ? `<div class="exbox">${f('adTimes', 'مواعيد الدروس الخصوصية', (r.ad || {}).times, 'مثلاً: السبت والثلاثاء ٤ العصر')}${f('adPlace', 'المكان', (r.ad || {}).place, '')}${f('adNote', 'سطر إضافي', (r.ad || {}).note, 'مثلاً: الحجز مفتوح للسنة الجديدة')}</div>` : ''}
        ${bx.qr ? '<p class="muted small">روابط الفيديوات تنكتب لكل درس بتبويب «المخطط».</p>' : ''}
      </div>
      <div class="card"><label class="fld"><span>ملاحظات للأداة (اختياري)</span><textarea id="bNotes" rows="3" placeholder="مثلاً: ركّز على أسئلة التعليل، وخلي الأمثلة من الحياة اليومية">${esc(r.notes || '')}</textarea></label></div>
      ${presetCard(r)}
      <div class="bar"><button class="btn big acc" id="toOutline">التالي: الدروس ‹</button></div>`;
    const bind = (id, fn, part) => { const e = $('#' + id); if (e) e.addEventListener('input', () => { fn(e.value); save(r, part || ['main']); }); };
    bind('bSubject', (v) => { m.subject = v; }); bind('bChapter', (v) => { m.chapter = v; }); bind('bTitle', (v) => { r.title = v; $('.ed-title').textContent = v || 'ملزمة جديدة'; });
    bind('bTeacher', (v) => { m.teacher = v; }); bind('bPhone', (v) => { m.phone = v; }); bind('bPageS', (v) => { m.page = v; }); bind('bYear', (v) => { m.year = v; }); bind('bSchool', (v) => { m.school = v; });
    bind('bNotes', (v) => { r.notes = v; }); bind('bookText', (v) => { r.materialText = v; }, ['main', 'material']);
    r.ad = r.ad || {};
    bind('adTimes', (v) => { r.ad.times = v; }); bind('adPlace', (v) => { r.ad.place = v; }); bind('adNote', (v) => { r.ad.note = v; });
    $$('[data-bsub]').forEach((b) => (b.onclick = () => { m.subject = b.dataset.bsub; save(r); render(); }));
    $$('[data-bstage]').forEach((b) => (b.onclick = () => { m.stage = b.dataset.bstage; save(r); render(); }));
    $$('[data-lang]').forEach((b) => (b.onclick = () => { r.lang = b.dataset.lang; save(r); render(); }));
    $$('[data-tick]').forEach((c) => (c.onchange = () => { r.ticks = Object.assign(AI.bkTicks(r), { [c.dataset.tick]: c.checked }); save(r); if (c.dataset.tick === 'past') render(); }));
    $$('[data-bx]').forEach((c) => (c.onchange = () => { r.bx = Object.assign({}, r.bx, { [c.dataset.bx]: c.checked }); save(r); render(); }));
    $$('[data-bw]').forEach((b) => (b.onclick = () => { r.bw = b.dataset.bw === '1'; save(r); render(); }));
    $$('[data-bsize]').forEach((b) => (b.onclick = () => { r.size = b.dataset.bsize; save(r); render(); }));
    $$('[data-bkd]').forEach((b) => (b.onclick = () => {
      r.bkd = b.dataset.bkd; save(r);
      $$('[data-bkd]').forEach((x) => x.classList.toggle('on', x === b));
      const pv = $('#bkPrev'); if (pv) pv.innerHTML = bkPreview(r);
    }));
    $$('[data-social]').forEach((b) => (b.onclick = () => { const k = b.dataset.social; const a = Array.isArray(m.social) ? m.social : []; m.social = a.includes(k) ? a.filter((x) => x !== k) : [...a, k]; save(r); render(); }));
    const bfi = $('#bookFile'); if (bfi) bfi.onchange = (e) => readBookFiles([...e.target.files], 'book');
    bindBookCard(r);
    const pf = $('#pastFile'); if (pf) pf.onchange = (e) => readBookFiles([...e.target.files], 'past');
    $('#poseFile').onchange = async (e) => {
      const files = [...e.target.files]; if (!files.length) return;
      setBusy('أرفع الصور…');
      for (const file of files) { try { r.poses.push(await putImage(file, 1400, true)); } catch (err) { toast('صورة ما انرفعت: ' + file.name); } }
      save(r); setBusy(null); render();
    };
    $$('[data-posedel]').forEach((b) => (b.onclick = () => { r.poses.splice(+b.dataset.posedel, 1); save(r); render(); }));
    $$('[data-posefix]').forEach((b) => (b.onclick = () => { const k = +b.dataset.posefix; openFixer(r.poses[k], 'logo', (nid) => { r.poses[k] = nid; save(r); render(); }); }));
    bindPresets(r);
    $('#toOutline').onclick = () => {
      if (!String(m.subject || '').trim()) { toast('اكتب المادة أول.'); $('#bSubject').focus(); return; }
      if (!m.stage) { toast('اختار المرحلة.'); return; }
      if (!String(m.teacher || '').trim()) { toast('اكتب اسم المدرس.'); $('#bTeacher').focus(); return; }
      S.tab = 'outline'; render(); window.scrollTo(0, 0);
    };
  }
  // small previews of the cover and an inside page with this teacher's look
  function bkPreview(r) {
    const th = RT.themeOf(r);
    const demo = Object.assign({}, r, { title: r.title || r.meta.chapter || (r.lang === 'en' ? 'Chapter title' : 'عنوان الفصل'), meta: Object.assign({}, r.meta, { teacher: r.meta.teacher || (r.lang === 'en' ? 'Teacher name' : 'اسم المدرس'), subject: r.meta.subject || (r.lang === 'en' ? 'Subject' : 'المادة') }) });
    RT.setSize(r);
    const urls = { pose: (r.poses || [])[0] ? aUrl(r.poses[0]) : '' };
    const en = r.lang === 'en';
    const hf = RT.bkHeadFoot(demo, th.bkd);
    const inner = `<div class="pg bkp">${hf.hd.replace('<span class="pnum"></span>', '')}<div class="ct">
      <div class="h1 bk-ban"><span class="bd">${en ? 'Lesson 1' : 'الدرس الأول'}</span><span class="bt">${en ? 'States of matter' : 'حالات المادة'}</span></div>
      <div class="bk-q"><div class="qh"><span class="qn">${en ? 'Q /' : 'س /'}</span><span class="qt">${en ? 'What is matter?' : 'ما المقصود بـ المادة ؟'}</span></div><div class="qa"><b class="ja">${en ? 'A /' : 'ج /'}</b> ${en ? 'Anything that <b>has mass</b> and <b>takes up space</b>.' : 'كل شيء في الكون <b>له كتلة ويشغل حيّزاً</b>.'}</div></div>
      <div class="bk-tree"><div class="tr-root"><span>${en ? 'States of matter' : 'حالات المادة'}</span></div><div class="tr-stem"></div><div class="tr-kids con" style="--n:3">${(en ? [['Solid', 'fixed shape'], ['Liquid', 'shape of its container'], ['Gas', 'no fixed shape']] : [['صلبة', 'شكل ثابت وحجم ثابت'], ['سائلة', 'حجم ثابت وشكل متغير'], ['غازية', 'شكل وحجم متغيران']]).map((x, i) => `<div class="kc"><div class="card c${i + 1}"><div class="ch">${x[0]}</div><div class="cb">${x[1]}</div></div></div>`).join('')}</div></div>
      <div class="bk-note k-note"><span class="nt">${en ? 'Note' : 'ملاحظة'}</span><span class="nb">${en ? 'Plasma is a fourth state.' : 'البلازما حالة رابعة للمادة.'}</span></div>
    </div>${hf.ft.replace('<span class="pnum"></span>', '<span class="pnum">2</span>')}</div>`;
    const html = `${mini(demo, th, `<div class="pg cover">${RT.coverHTML(demo, th, urls)}</div>`, 150)}<figcaption>الغلاف</figcaption>`;
    const out = `<figure>${html}</figure><figure>${mini(demo, th, inner, 150)}<figcaption>صفحة من الداخل</figcaption></figure>`;
    RT.setSize({});
    return out;
  }
  async function readBookFiles(files, target) {
    const r = S.rep;
    if (!files.length) return;
    const imgs = files.filter((f) => /^image\//.test(f.type));
    const pdfs = files.filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf');
    let added = '';
    try {
      for (const f of pdfs) { setBusy('أقرأ ' + f.name + '…'); const txt = await readPdf(f); if (txt.trim()) { added += '\n' + txt.trim(); r.files.push({ name: f.name }); } }
      if (imgs.length) {
        if (!aiNeeded() || !AI.canImages()) { if (S.ai) toast('قراءة الصور مو متاحة بهالعرض.'); }
        else {
          const per = Math.max(1, Math.min(AI.maxImages() || 5, 6));
          for (let i = 0; i < imgs.length; i += per) {
            setBusy(target === 'past' ? 'أقرأ أسئلة الوزاري…' : 'أقرأ صفحات الكتاب…', `${RT.arNum(Math.min(i + per, imgs.length))} من ${RT.arNum(imgs.length)}`);
            const blobs = await Promise.all(imgs.slice(i, i + per).map((f) => shrink(f, 1900)));
            const txt = await AI.readBook(blobs);
            if (txt.trim()) added += '\n' + txt.trim();
          }
          r.files.push({ name: `${imgs.length} صورة` });
        }
      }
    } catch (e) { toast(AI.errText(e)); }
    setBusy(null);
    if (added) {
      if (target === 'past') { r.pastText = ((r.pastText || '') + added).trim(); save(r); }
      else { r.materialText = ((r.materialText || '') + added).trim(); save(r, ['main', 'material']); }
      toast(target === 'past' ? 'انقرت أسئلة الوزاري.' : 'انقرت صفحات الكتاب.');
    }
    render();
  }

  /* ---------- textbook library: official ministry books, picked by grade, subject and lesson ---------- */
  const LIB = { idx: null, books: {}, err: '' };
  const LIB_GRADES = ['الأول المتوسط', 'الثاني المتوسط', 'الثالث المتوسط', 'الرابع الإعدادي', 'الخامس الإعدادي', 'السادس الإعدادي'];
  const CUSTOM_BOOKS_LS = 'rattibli-custom-books-v1';
  function getCustomBooks() { try { return JSON.parse(localStorage.getItem(CUSTOM_BOOKS_LS) || '[]'); } catch (e) { return []; } }
  function saveCustomBooks(arr) { try { localStorage.setItem(CUSTOM_BOOKS_LS, JSON.stringify(arr)); } catch (e) { /* full */ } }
  async function libIndex() {
    if (LIB.idx) return LIB.idx;
    try { const x = await fetch('books/index.json', { cache: 'no-cache' }); if (!x.ok) throw new Error(String(x.status)); LIB.idx = await x.json(); }
    catch (e) { LIB.err = 'ما انفتحت مكتبة الكتب'; LIB.idx = { books: [] }; }
    const custom = getCustomBooks();
    custom.forEach((cb) => {
      if (!LIB.idx.books.some((x) => x.id === cb.meta.id)) LIB.idx.books.push(cb.meta);
      LIB.books[cb.meta.id] = cb.data;
    });
    return LIB.idx;
  }
  async function libBook(id) {
    if (!LIB.books[id]) { const x = await fetch('books/' + encodeURIComponent(id) + '.json'); if (!x.ok) throw new Error('book ' + x.status); LIB.books[id] = await x.json(); }
    return LIB.books[id];
  }
  async function importTextbookPDF(file, grade, subject) {
    if (!file) return;
    setBusy('أقرأ كتاب الوزارة وأقسّمه إلى فصول…', 'قد تاخذ العملية نصف دقيقة للكتب الكبيرة');
    try {
      await EXP.load('lib/pdf.min.js');
      const pdfjs = window.pdfjsLib;
      pdfjs.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const pages = {};
      const chStarts = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        if (i % 10 === 0) setBusy('أقرأ كتاب الوزارة…', `صفحة ${RT.arNum(i)} من ${RT.arNum(pdf.numPages)}`);
        const pg = await pdf.getPage(i);
        const tc = await pg.getTextContent();
        const txt = tc.items.map((x) => x.str).join(' ').replace(/\s+/g, ' ').trim();
        pages[String(i)] = txt;
        const m = txt.match(/(الفصل\s+(?:الأول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|\d+)[^\n،.]{0,45})/);
        if (m && (!chStarts.length || i - chStarts[chStarts.length - 1].from >= 4)) {
          chStarts.push({ t: m[1].trim(), from: i });
        }
      }
      const chapters = [];
      if (chStarts.length >= 2) {
        chStarts.forEach((c, idx) => {
          const to = idx + 1 < chStarts.length ? chStarts[idx + 1].from - 1 : pdf.numPages;
          const lessons = [];
          const span = Math.max(1, to - c.from + 1);
          const step = Math.max(3, Math.ceil(span / Math.min(4, Math.max(1, Math.round(span / 5)))));
          let n = 1;
          for (let p = c.from; p <= to; p += step) {
            lessons.push({ t: `الجزء ${RT.arNum(n++)} (ص ${p}–${Math.min(to, p + step - 1)})`, from: p, to: Math.min(to, p + step - 1) });
          }
          chapters.push({ t: c.t, from: c.from, to, lessons });
        });
      } else {
        const chunk = 18; let n = 1;
        for (let p = 1; p <= pdf.numPages; p += chunk) {
          const to = Math.min(pdf.numPages, p + chunk - 1);
          chapters.push({ t: `القسم ${RT.arNum(n++)} (ص ${p}–${to})`, from: p, to, lessons: [{ t: `صفحات ${p}–${to}`, from: p, to }] });
        }
      }
      const id = 'custom-' + Date.now().toString(36);
      const title = `${subject} للصف ${grade}`;
      const meta = { id, grade, subject, title, edition: 'مضاف من PDF', year: String(new Date().getFullYear()), chapters, custom: true };
      const data = { id, title, pages };
      const all = getCustomBooks();
      all.push({ meta, data });
      saveCustomBooks(all);
      LIB.idx = null;
      await libIndex();
      toast(`✓ انضاف كتاب «${title}» (${RT.arNum(pdf.numPages)} صفحة) لمكتبة الملازم!`);
      render();
    } catch (e) {
      toast('ما كدرت أقرأ ملف الـ PDF. تأكد إنه ملف نصي غير محمي أو ارفع صفحات الفصل من «أرفع صفحات».');
    } finally { setBusy(null); }
  }
  const libFind = (id) => ((LIB.idx || {}).books || []).find((b) => b.id === id);
  // default ticks: lessons and chapter review on, «تطبيقات في الحياة» pages off (his booklet rule)
  const libDefSel = (b, ci) => b.chapters[ci].lessons.map((l, li) => (l.k === 'apps' ? -1 : li)).filter((x) => x >= 0);
  const libCur = (r) => (r.book && libFind(r.book.id)) || ((LIB.idx || {}).books || []).find((x) => x.grade === r.meta.stage && x.subject === r.meta.subject) || null;
  function bookCard(r) {
    const src = r.bookSrc || 'lib';
    const m = r.meta;
    let body = '';
    if (src === 'upload') {
      body = `<p class="muted small">صوّر صفحات الفصل من كتاب الوزارة أو ارفعها PDF. الأداة تمشي على تسلسل الكتاب ومصطلحاته وأسئلته، وتكتب الشرح بأسلوبها المبسط بدون ما تنسخ الكتاب.</p>
        <label class="btn"><input type="file" id="bookFile" accept="image/*,.pdf,application/pdf" multiple hidden>ارفع صفحات الكتاب</label>`;
    } else if (!LIB.idx) {
      body = '<p class="muted small">أفتح مكتبة الكتب…</p>';
    } else {
      const books = LIB.idx.books || [];
      const grade = LIB_GRADES.includes(m.stage) ? m.stage : '';
      const ofG = books.filter((b) => b.grade === grade);
      const cur = grade ? libCur(r) : null;
      body = `${LIB.err ? `<p class="warn small">${esc(LIB.err)}، ارفع الصفحات بدالها.</p>` : ''}
        <p class="muted small">كتب الوزارة جاهزة بالأداة: تختار الصف والمادة والدروس، أو تضيف أي كتاب وزارة PDF مباشرة لمكتبتك (مثل كيمياء الثاني/الثالث/السادس).</p>
        <div class="fld"><span>الصف</span></div>
        <div class="chips">${LIB_GRADES.map((g) => `<button class="chipbtn small ${grade === g ? 'on' : ''}" data-lgrade="${esc(g)}">${esc(g)}</button>`).join('')}</div>
        ${!grade ? '<p class="muted small">اختار الصف أولاً، أو ارفع كتاب الوزارة PDF بالزر أدناه.</p>' : `
        <div class="fld"><span>المادة</span></div>
        ${ofG.length ? `<div class="chips">${ofG.map((b) => `<button class="chipbtn small ${cur && cur.id === b.id ? 'on' : ''}" data-lbook="${esc(b.id)}">${esc(b.subject)}${b.part ? ' · ' + esc(b.part) : ''}${b.custom ? ' ★' : ''}</button>`).join('')}</div>` : ''}
        <p class="muted small">${ofG.length ? 'كتاب مادتك مو موجود؟ ' : 'كتب هذا الصف بعدها ما انضافت. '}تكدر تضيفه مباشرة كـ PDF لمكتبتك أو ترفع صفحاته.</p>
        ${cur ? libLessonsHTML(r, cur) : ''}`}
        <div class="row wrap-row" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)">
          <label class="btn small acc"><input type="file" id="libImportPdf" accept=".pdf,application/pdf" hidden>➕ أضف كتاب وزارة (PDF) للمكتبة</label>
        </div>`;
    }
    return `<div class="card">
        <h3 class="card-t">كتاب الوزارة</h3>
        <div class="seg"><button data-bsrc="lib" class="${src !== 'upload' ? 'on' : ''}">من مكتبة الكتب</button><button data-bsrc="upload" class="${src === 'upload' ? 'on' : ''}">أرفع صفحات</button></div>
        ${body}
        ${(r.materialText || '').trim() ? `<p class="ok-t small">${r.book && r.book.label ? esc(r.book.label) : `انقرت ${esc(RT.arNum((r.materialText.match(/\[صفحة/g) || []).length || (r.files || []).length))} صفحة.`}</p><details><summary class="small">شوف النص الي انقرا</summary><textarea id="bookText" rows="8">${esc(r.materialText)}</textarea></details>` : ''}
      </div>`;
  }
  function libLessonsHTML(r, b) {
    const sel = (r.bookSel && r.bookSel.id === b.id) ? r.bookSel.ch : {};
    const pr = (l) => `ص ${l.from}${l.to !== l.from ? ' إلى ' + l.to : ''}`;
    return `<p class="small"><b>${esc(b.title)}${b.part ? ' (' + esc(b.part) + ')' : ''}</b> · ${esc(b.edition)} ${esc(b.year)}</p>
      <div class="fld"><span>اختار الفصل أو الدروس</span></div>
      ${b.chapters.map((c, ci) => { const on = sel[ci] || []; return `<div style="border:1px solid var(--line);border-radius:12px;padding:4px 10px;margin:6px 0">
        <label class="chk"><input type="checkbox" data-lch="${ci}" ${on.length ? 'checked' : ''}> <span style="flex:1"><b>${esc(c.t)}</b> <span class="muted small" style="white-space:nowrap">${esc(pr(c))}</span></span></label>
        ${on.length ? c.lessons.map((l, li) => `<label class="chk" style="margin-inline-start:22px"><input type="checkbox" data-lles="${ci}:${li}" ${on.includes(li) ? 'checked' : ''}> <span style="flex:1">${esc(l.t)} <span class="muted small" style="white-space:nowrap">${esc(pr(l))}</span></span></label>`).join('') : ''}
      </div>`; }).join('')}
      <button class="btn acc" id="libTake" ${Object.values(sel).some((a) => a && a.length) ? '' : 'disabled'}>خذ هالدروس من الكتاب</button>`;
  }
  async function libTake(r) {
    const b = libFind(r.bookSel && r.bookSel.id); if (!b) return;
    setBusy('أجيب الدروس من الكتاب…');
    try {
      const data = await libBook(b.id);
      const chs = Object.keys(r.bookSel.ch).map(Number).filter((ci) => (r.bookSel.ch[ci] || []).length).sort((x, y) => x - y);
      const parts = []; const titles = [];
      for (const ci of chs) {
        const c = b.chapters[ci];
        const ls = r.bookSel.ch[ci].slice().sort((x, y) => x - y);
        const all = ls.length >= c.lessons.filter((l) => l.k !== 'apps').length;
        const named = ls.filter((li) => !c.lessons[li].k); titles.push(all || !named.length ? c.t : c.t + ' (' + named.map((li) => c.lessons[li].t.replace(/^الدرس [^:]+:\s*/, '')).join('، ') + ')');
        for (const li of ls) {
          const l = c.lessons[li];
          for (let n = l.from; n <= l.to; n++) { const t = data.pages[String(n)]; if (t && !parts.some((p) => p.n === n)) parts.push({ n, t }); }
        }
      }
      parts.sort((x, y) => x.n - y.n);
      r.materialText = parts.map((p) => `[صفحة ${p.n}]\n${p.t}`).join('\n\n');
      const m = r.meta; m.stage = b.grade; m.subject = b.subject; m.chapter = titles.join(' + ');
      const pg = parts.length ? `ص ${parts[0].n} إلى ${parts[parts.length - 1].n}` : '';
      r.book = { id: b.id, edition: b.edition, year: b.year, sel: JSON.parse(JSON.stringify(r.bookSel.ch)), label: `من كتاب الوزارة: ${b.title}، ${b.edition} ${b.year} · ${titles.join(' + ')} · ${pg}` };
      r.files = [{ name: b.title }];
      save(r, ['main', 'material']);
      toast('انأخذت الدروس من الكتاب.');
    } catch (e) { toast('ما انفتح الكتاب، جرّب مرة ثانية أو ارفع الصفحات.'); }
    setBusy(null); render();
  }
  function bindBookCard(r) {
    $$('[data-bsrc]').forEach((b) => (b.onclick = () => { r.bookSrc = b.dataset.bsrc; save(r); render(); }));
    if ((r.bookSrc || 'lib') === 'lib' && !LIB.idx) { libIndex().then(() => { if (S.rep === r && S.tab === 'info') render(); }); return; }
    $$('[data-lgrade]').forEach((b) => (b.onclick = () => { r.meta.stage = b.dataset.lgrade; save(r); render(); }));
    $$('[data-lbook]').forEach((b) => (b.onclick = () => { const bk = libFind(b.dataset.lbook); if (!bk) return; r.meta.subject = bk.subject; r.meta.stage = bk.grade; if (!r.bookSel || r.bookSel.id !== bk.id) r.bookSel = { id: bk.id, ch: {} }; if (r.book && r.book.id !== bk.id) r.book = null; save(r); render(); }));
    const ensure = () => { const bk = libCur(r); if (!bk) return null; if (!r.bookSel || r.bookSel.id !== bk.id) r.bookSel = { id: bk.id, ch: {} }; return bk; };
    $$('[data-lch]').forEach((c) => (c.onchange = () => { const bk = ensure(); if (!bk) return; const ci = +c.dataset.lch; r.bookSel.ch[ci] = c.checked ? libDefSel(bk, ci) : []; save(r); render(); }));
    $$('[data-lles]').forEach((c) => (c.onchange = () => { const bk = ensure(); if (!bk) return; const [ci, li] = c.dataset.lles.split(':').map(Number); const a = new Set(r.bookSel.ch[ci] || []); if (c.checked) a.add(li); else a.delete(li); r.bookSel.ch[ci] = [...a]; save(r); render(); }));
    const tk = $('#libTake'); if (tk) tk.onclick = () => libTake(r);
    const imp = $('#libImportPdf');
    if (imp) imp.onchange = () => {
      const f = imp.files && imp.files[0];
      if (!f) return;
      const grade = LIB_GRADES.includes(r.meta.stage) ? r.meta.stage : 'الأول المتوسط';
      const subj = (r.meta.subject || '').trim() || 'الكيمياء';
      importTextbookPDF(f, grade, subj);
    };
  }

  function paneOutlineBk(pane) {
    const r = S.rep;
    const has = r.outline.length > 0;
    const KN = { lesson: 'درس', summary: 'ملخص الفصل', past: 'أسئلة وزارية', test: 'اختبار' };
    pane.innerHTML = `
      ${!has ? `<div class="card intro"><h3 class="card-t">الدروس</h3>
        <p>الأداة تقرا صفحات الكتاب وترتّب الدروس بنفس تسلسله، وتاخذ أسئلة الكتاب مالت كل درس. تراجعها وتعدّل قبل الكتابة.</p>
        ${!(r.materialText || '').trim() ? '<p class="warn small">ما رفعت صفحات الكتاب. تكدر تكمل، بس الملزمة راح تمشي على عنوان الفصل بس.</p>' : ''}
        <button class="btn big acc" id="mkBk">رتّب الدروس</button></div>` : `
      <div class="card"><div class="row between"><h3 class="card-t">الدروس</h3><button class="btn ghost small" id="mkBk">رتّبها من جديد</button></div>
        <ol class="ol">${r.outline.map((s, i) => `<li class="orow">
          <div class="row between"><span class="chip">${esc(KN[s.kind] || '')}</span><div class="row"><button class="ib" data-mv="-1" data-id="${esc(s.id)}" aria-label="لفوك">▲</button><button class="ib" data-mv="1" data-id="${esc(s.id)}" aria-label="لجوه">▼</button><button class="ib danger" data-odel="${esc(s.id)}" aria-label="احذف">×</button></div></div>
          <label class="fld"><span>العنوان</span><input data-o="title" data-id="${esc(s.id)}" value="${esc(s.title)}"></label>
          ${s.kind === 'lesson' ? `<label class="fld"><span>شنو يغطي</span><textarea data-o="brief" data-id="${esc(s.id)}" rows="2">${esc(s.brief || '')}</textarea></label>
          <p class="muted small">${(s.bookQ || []).length ? `أسئلة الكتاب: ${esc(RT.arNum(s.bookQ.length))}` : 'ماكو أسئلة كتاب بهالدرس'}${s.figure ? ' · رسم: ' + esc(s.figure) : ''}</p>
          ${r.bx && r.bx.qr ? `<label class="fld"><span>رابط فيديوك عن الدرس (يوتيوب أو تيك توك)</span><input data-video="${esc(s.id)}" value="${esc((r.videos || {})[s.id] || '')}" placeholder="https://..." dir="ltr" inputmode="url"></label>` : ''}` : ''}
        </li>`).join('')}</ol></div>`}
      ${has ? '<div class="bar"><button class="btn big acc" id="toWrite">التالي: الكتابة ‹</button></div>' : ''}`;
    $('#mkBk').onclick = () => (has ? confirmBox('ترتّب الدروس من جديد؟ الكتابة الحالية للدروس تبقى بس ممكن ما تطابق.', makeBookletPlan) : makeBookletPlan());
    $$('[data-o]').forEach((inp) => inp.addEventListener('input', () => { const s = r.outline.find((x) => x.id === inp.dataset.id); if (s) { s[inp.dataset.o] = inp.value; save(r); } }));
    $$('[data-video]').forEach((inp) => inp.addEventListener('input', () => { r.videos = r.videos || {}; r.videos[inp.dataset.video] = inp.value.trim(); save(r); }));
    $$('[data-mv]').forEach((b) => (b.onclick = () => { const i = r.outline.findIndex((x) => x.id === b.dataset.id); const j = i + +b.dataset.mv; if (j < 0 || j >= r.outline.length) return; [r.outline[i], r.outline[j]] = [r.outline[j], r.outline[i]]; save(r); render(); }));
    $$('[data-odel]').forEach((b) => (b.onclick = () => { r.outline = r.outline.filter((x) => x.id !== b.dataset.odel); save(r); render(); }));
    const tw = $('#toWrite'); if (tw) tw.onclick = () => { S.tab = 'write'; render(); window.scrollTo(0, 0); };
  }
  async function makeBookletPlan() {
    const r = S.rep;
    if (!aiNeeded()) return;
    setBusy('أقرأ الكتاب وأرتّب الدروس…', 'دقيقة تقريباً');
    try {
      const v = await AI.bookletPlan(r);
      // the book's activities are not lessons, and their questions are not book questions
      const lessons = (v.lessons || []).filter((x) => x && x.title && !RT.isActTitle(x.title)).map((x) => Object.assign({}, x, { subs: (x.subs || []).filter((t) => !RT.isActTitle(t)), bookQ: (x.bookQ || []).filter((q) => q && !/(ال)?نشاط(?!\s*(ال)?(إشعاع|اشعاع))/.test(String(q.q || ''))) }));
      if (!lessons.length) throw { code: 'invalid_json' };
      if (!String(r.title || '').trim()) r.title = String(v.title || r.meta.chapter || '');
      const old = r.outline || [];
      const t = AI.bkTicks(r);
      r.outline = lessons.map((x, i) => ({ id: (old[i] && old[i].kind === 'lesson' ? old[i].id : 's' + uid()), kind: 'lesson', title: String(x.title), brief: String(x.brief || ''), subs: (x.subs || []).map(String).slice(0, 8), figure: t.figs ? String(x.figure || '') : '', bookQ: (x.bookQ || []).filter((q) => q && q.q).map((q) => ({ q: String(q.q), page: String(q.page || '') })).slice(0, 30), words: Math.max(200, Math.min(900, parseInt(x.words, 10) || 400)), newPage: i > 0 }));
      if (t.summary) r.outline.push({ id: 'sum' + uid(), kind: 'summary', title: r.lang === 'en' ? 'Chapter summary' : 'ملخص الفصل', newPage: true });
      if (t.past && (r.pastText || '').trim()) r.outline.push({ id: 'past' + uid(), kind: 'past', title: r.lang === 'en' ? 'Past ministerial questions' : 'أسئلة وزارية سابقة', newPage: true });
      if (t.test) r.outline.push({ id: 'test' + uid(), kind: 'test', title: r.lang === 'en' ? 'Chapter test' : 'اختبر نفسك', newPage: true });
      r.status = 'outline'; save(r);
      toast('الدروس جاهزة. راجعها قبل الكتابة.');
    } catch (e) { toast(AI.errText(e)); }
    setBusy(null); render();
  }
  // chemical equations: checked by the program, fixed once, else left yellow
  async function checkChem(sec, o) {
    const body = S.rep.sections[sec.id]; if (!body || !window.CHEM) return;
    for (const b of body.blocks) {
      if (b.t !== 'chem') continue;
      let c = CHEM.balanced(b.lhs, b.rhs);
      if (!c.ok && S.ai) {
        try { const v = await AI.fixChem(S.rep, b, c.why, o); if (v.lhs && v.rhs) { const c2 = CHEM.balanced(v.lhs, v.rhs); if (c2.ok) { b.lhs = String(v.lhs); b.rhs = String(v.rhs); if (v.cond !== undefined) b.cond = String(v.cond || ''); c = c2; } } } catch (e) { if (e && e.code === 'cancelled') throw e; }
      }
      b.check = { ok: !!c.ok, why: c.why || '' };
    }
  }

  // exam paper, worksheet and answer keys: their own pages, same look
  function bkDocPages(r, chunks, cls) {
    RT.setSize(r);
    const th = RT.themeOf(r);
    const host = document.createElement('div');
    const scope = RT.newScope();
    host.className = `rp ${scope} h-${th.h}`; host.dir = r.lang === 'en' ? 'ltr' : 'rtl';
    const S0 = `.rp.${scope}`;
    host.innerHTML = `<style>${RT.scopedCSS(th, r.lang, scope)}
      ${S0} .exh{border:2px solid var(--pri);border-radius:10px;padding:8px 12px;margin-bottom:12px;display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:center;font-family:'Cairo',sans-serif;font-size:.85em;font-weight:700}
      ${S0} .exh .c{text-align:center}${S0} .exh .c b{display:block;font-size:1.25em;color:var(--pri)}${S0} .exh .e{text-align:end}
      ${S0} .exname{display:flex;gap:20px;font-family:'Cairo',sans-serif;font-weight:700;margin:0 0 10px;font-size:.9em}${S0} .exname span{flex:1;border-bottom:1px dotted #777;padding-bottom:4px}
      ${S0} .exq-h{font-family:'Cairo',sans-serif;font-weight:800;color:var(--pri);margin:12px 0 6px;display:flex;justify-content:space-between;gap:10px}${S0} .exq-h small{color:var(--muted)}
      ${S0} .exend{text-align:center;font-family:'Cairo',sans-serif;font-weight:700;margin-top:18px;color:var(--pri)}
      ${S0} .ktitle{font-family:'Cairo',sans-serif;font-weight:800;color:var(--pri);font-size:1.4em;text-align:center;margin-bottom:4px}${S0} .ksub{text-align:center;color:var(--muted);font-family:'Cairo',sans-serif;margin-bottom:12px}</style>`;
    const mount = $('#stage'); mount.innerHTML = ''; mount.appendChild(host);
    const pages = [];
    const hd = [RT.teacherLine(r), [r.meta.subject, r.meta.stage].filter(Boolean).join(' · ')];
    const mk = () => { const p = document.createElement('div'); p.className = `pg fr-${th.frame} ${cls || ''}`; p.innerHTML = `<div class="hd"><span>${esc(hd[0])}</span><span>${esc(hd[1])}</span><span class="pnum"></span></div><div class="ct"></div><div class="ft"><span class="pnum"></span></div>`; host.appendChild(p); pages.push(p); return p.querySelector('.ct'); };
    let ct = mk();
    chunks.forEach((h) => {
      if (h === '\f') { ct = mk(); return; }
      const d = document.createElement('div'); d.innerHTML = h; const node = d.firstElementChild || d;
      ct.appendChild(node);
      if (ct.scrollHeight > ct.clientHeight + 0.5 && ct.childElementCount > 1) {
        // a question heading never stays alone at the bottom of a page
        const prev = node.previousElementSibling;
        node.remove(); const nc = mk();
        if (prev && prev.classList.contains('exq-h') && ct.childElementCount > 1) nc.appendChild(prev);
        ct = nc; ct.appendChild(node);
      }
    });
    pages.forEach((p, i) => p.querySelectorAll('.pnum').forEach((n) => { n.textContent = pages.length > 1 ? RT.pn(r, i + 1) : ''; }));
    return pages;
  }
  const QKEY = (k, en) => (RT.QK[k] || RT.QK.q)[en ? 1 : 0];
  function groupChunks(r, groups, o) {
    const en = r.lang === 'en';
    const out = [];
    let qn = 0;
    groups.forEach((g, gi) => {
      out.push(`<div class="exq-h"><span>${RT.rich(g.title || QKEY(g.k, en))}</span>${g.marks && o.marks ? `<small>(${RT.pn(r, g.marks)} ${en ? 'marks' : 'درجة'})</small>` : ''}</div>`);
      g.items.forEach((x, n) => { qn++; out.push(RT.qHTML(r, Object.assign({}, x, { marks: 0 }), n + 1, { answers: o.answers, lines: o.answers ? 0 : (['mcq', 'tf', 'fill'].includes(g.k) ? 0 : (g.k === 'calc' ? 4 : 2)) })); });
    });
    return out;
  }
  function examHeader(r, cfg, kind) {
    const m = r.meta, en = r.lang === 'en';
    if (kind === 'worksheet') return `<div><div class="ktitle">${en ? 'Worksheet' : 'ورقة عمل'}: ${esc(r.title || m.chapter || '')}</div><div class="exname"><span>${en ? 'Name' : 'الاسم'}:</span><span>${en ? 'Class' : 'الصف والشعبة'}:</span><span>${en ? 'Date' : 'التاريخ'}:</span></div></div>`;
    return `<div><div class="exh"><div>${en ? 'Subject' : 'المادة'}: ${esc(m.subject || '')}<br>${en ? 'Class' : 'الصف'}: ${esc(m.stage || '')}<br>${en ? 'Time' : 'الوقت'}: ${esc(cfg.time || '')}</div>
      <div class="c">${esc(m.school || '')}<b>${esc(cfg.title || '')}</b>${esc(m.year || '')}</div>
      <div class="e">${en ? 'Date' : 'التاريخ'}: &nbsp;/ &nbsp;/<br>${en ? 'Total' : 'الدرجة الكلية'}: ${RT.pn(r, cfg.marks || 100)}<br>${esc(RT.teacherLine(r))}</div></div>
      <div class="exname"><span>${en ? 'Student name' : 'اسم الطالب'}:</span><span>${en ? 'Section' : 'الشعبة'}:</span></div>
      <p class="small" style="margin:0 0 6px;font-family:'Cairo',sans-serif;font-weight:700">${en ? 'Answer all the questions.' : 'ملاحظة: أجب عن جميع الأسئلة.'}</p></div>`;
  }
  async function bkExtraPDF(kind) {
    const r = S.rep;
    const en = r.lang === 'en';
    await fontCSS(); await document.fonts.ready;
    let pages;
    if (kind === 'key') {
      const test = r.outline.find((s) => s.kind === 'test');
      const groups = test ? (((r.sections[test.id] || {}).blocks) || []).filter((b) => b.t === 'qs') : [];
      if (!groups.length) { toast('اكتب الاختبار أول.'); return null; }
      pages = bkDocPages(r, [`<div><div class="ktitle">${en ? 'Answer key' : 'أجوبة الاختبار'}</div><div class="ksub">${en ? 'For the teacher' : 'للمدرس'} · ${esc(r.title || '')}</div></div>`, ...groupChunks(r, groups, { answers: true })]);
    } else {
      const cfg = kind === 'exam' ? Object.assign({ title: 'امتحان الشهر الأول', marks: 100, time: 'ساعة واحدة', count: 5 }, r.exam || {}) : {};
      const store = kind === 'exam' ? 'examPaper' : 'worksheetPaper';
      if (!r[store] || r[store].stale) {
        if (!aiNeeded()) return null;
        setBusy(kind === 'exam' ? 'أكتب ورقة الامتحان…' : 'أكتب ورقة العمل…');
        const groups = await AI.examPaper(r, kind, cfg);
        if (!groups.length) throw { code: 'invalid_json' };
        r[store] = { at: Date.now(), groups };
        save(r);
      }
      const groups = r[store].groups;
      const withKey = kind.endsWith('key');
      // the paper first, then its answer key for the teacher on its own pages
      pages = bkDocPages(r, [examHeader(r, cfg, kind), ...groupChunks(r, groups, { answers: false, marks: kind === 'exam' }), `<div class="exend">${kind === 'exam' ? (en ? 'Good luck' : 'انتهت الأسئلة مع التمنيات بالنجاح') : ''}</div>`,
        '\f', `<div><div class="ktitle">${kind === 'exam' ? (en ? 'Exam answer key' : 'أجوبة الامتحان') : (en ? 'Worksheet answers' : 'أجوبة ورقة العمل')}</div><div class="ksub">${en ? 'For the teacher' : 'للمدرس'}</div></div>`, ...groupChunks(r, groups, { answers: true, marks: kind === 'exam' })]);
      void withKey;
    }
    setBusy('أجهّز الملف…');
    const blob = await PX.pdf(pages, null, { title: r.title, author: r.meta.teacher, lang: en ? 'en' : 'ar' });
    RT.setSize({});
    return blob;
  }
  function bkOutCard(r) {
    const bx = r.bx || {};
    const hasTest = r.outline.some((s) => s.kind === 'test' && r.sections[s.id] && (r.sections[s.id].blocks || []).length);
    const ex = r.exam || {};
    return `<div class="card"><h3 class="card-t">أوراق المدرس</h3>
      ${hasTest ? '<div class="row wrap-row"><button class="btn" data-dl="bk-key">أجوبة الاختبار (للمدرس)</button></div>' : '<p class="muted small">أجوبة الاختبار تطلع هنا بعد ما ينكتب الاختبار.</p>'}
      ${bx.exam ? `<div class="exbox"><b class="small">ورقة امتحان</b>
        <div class="grid2"><label class="fld"><span>نوع الامتحان</span><input id="exTitle" value="${esc(ex.title || 'امتحان الشهر الأول')}"></label><label class="fld"><span>الوقت</span><input id="exTime" value="${esc(ex.time || 'ساعة واحدة')}"></label></div>
        <div class="grid2"><label class="fld"><span>الدرجة الكلية</span><input id="exMarks" inputmode="numeric" value="${esc(String(ex.marks || 100))}"></label><label class="fld"><span>عدد الأسئلة</span><input id="exCount" inputmode="numeric" value="${esc(String(ex.count || 5))}"></label></div>
        <div class="row wrap-row"><button class="btn" data-dl="bk-exam">${r.examPaper ? 'نزّل الامتحان وأجوبته' : 'اكتب الامتحان ونزّله'}</button>${r.examPaper ? '<button class="btn ghost small" id="exRedo">اكتب امتحان ثاني</button>' : ''}</div></div>` : ''}
      ${bx.worksheet ? `<div class="exbox"><b class="small">ورقة عمل</b><div class="row wrap-row"><button class="btn" data-dl="bk-worksheet">${r.worksheetPaper ? 'نزّل ورقة العمل وأجوبتها' : 'اكتب ورقة العمل ونزّلها'}</button>${r.worksheetPaper ? '<button class="btn ghost small" id="wsRedo">اكتب ورقة ثانية</button>' : ''}</div></div>` : ''}
    </div>`;
  }
  function bindBkOut(r) {
    r.exam = r.exam || {};
    const num = (v) => +String(v || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, '') || 0;
    [['exTitle', 'title', 0], ['exTime', 'time', 0], ['exMarks', 'marks', 1], ['exCount', 'count', 1]].forEach(([id, k, n]) => { const e = $('#' + id); if (e) e.addEventListener('input', () => { r.exam[k] = n ? num(e.value) : e.value; if (r.examPaper) r.examPaper.stale = true; save(r); }); });
    const a = $('#exRedo'); if (a) a.onclick = () => { if (r.examPaper) r.examPaper.stale = true; download('bk-exam'); };
    const b = $('#wsRedo'); if (b) b.onclick = () => { if (r.worksheetPaper) r.worksheetPaper.stale = true; download('bk-worksheet'); };
  }
  // the editor's preview of booklet blocks
  function bkProse(b) {
    const r = S.rep;
    if (b.t === 'box') return `<div class="phbox" style="border-style:solid"><b>${esc({ remember: 'تذكّر', know: 'معلومة إضافية', note: 'ملاحظة', warn: 'انتبه' }[b.k] || '')}:</b> ${RT.rich(b.text)}</div>`;
    if (b.t === 'chem') return `<p dir="ltr" style="text-align:center">${window.CHEM ? CHEM.html(b) : esc(b.lhs + ' → ' + b.rhs)}${b.check && !b.check.ok ? ' <span class="chip bad">غير موزونة</span>' : b.check ? ' <span class="chip ok">موزونة ✓</span>' : ''}</p>`;
    if (b.t === 'terms') return `<div class="tscroll"><table><tbody>${b.rows.map((x) => `<tr><td>${esc(x[0])}</td><td dir="ltr">${esc(x[1])}</td></tr>`).join('')}</tbody></table></div>`;
    if (b.t === 'def') return `<p><b>${b.k === 'ex' ? 'مثال' : 'س'} /</b> ${RT.rich(b.q)}<br><b>${b.k === 'ex' ? 'الحل' : 'ج'} /</b> ${RT.rich(b.a)}</p>`;
    if (b.t === 'cards') return `<p>${b.title ? `<b>${esc(b.title)}</b>: ` : ''}${b.items.map((x) => `<b>${esc(x.h)}</b> (${RT.rich(String(x.text).replace(/<br>/g, '، '))})`).join(' · ')}</p>`;
    if (b.t === 'law') return `<p style="text-align:center">${b.items.map((x) => `${x.h ? esc(x.h) + ': ' : ''}<b dir="auto">${RT.rich(x.f)}</b>${x.d ? ' (' + RT.rich(x.d) + ')' : ''}`).join('<br>')}</p>`;
    if (b.t === 'dl') return `<div class="tscroll"><table><tbody>${b.items.map((x) => `<tr><td><b>${esc(x[0])}</b></td><td>${RT.rich(x[1])}</td></tr>`).join('')}</tbody></table></div>`;
    if (b.t === 'map') return `<p><b>${esc(b.root)}</b>: ${b.branches.map((x) => esc(x.t) + ' (' + x.items.map(esc).join('، ') + ')').join(' · ')}</p>`;
    if (b.t === 'qa' || b.t === 'qs') return `<h4>${esc(b.t === 'qa' ? 'أسئلة الكتاب وأجوبتها' : b.title || QKEY(b.k, r.lang === 'en'))}</h4><ol>${b.items.map((x) => `<li>${RT.rich(x.q)}${x.lvl === 2 && r.bx && r.bx.levels ? ' ★' : ''}${(x.opts || []).length ? '<br><small>' + x.opts.map(esc).join(' · ') + '</small>' : ''}<br><small class="muted">الجواب: ${RT.rich(x.a || '')}</small></li>`).join('')}</ol>`;
    return null;
  }

  /* ================= screens ================= */
  function render() {
    RT.setSize(S.rep || {});
    if (!S.rep) return renderHome();
    renderEditor();
  }

  function renderHome() {
    const all = [...S.reports].sort((a, b) => (b.updated || 0) - (a.updated || 0));
    const fl = S.ofilter || 'all';
    const q = (S.hsearch || '').trim().toLowerCase();
    const list = all.filter((r) => {
      const okF = fl === 'all'
        ? true
        : fl === 'rep' ? !isBkR(r)
        : fl === 'bk' ? isBkR(r)
        : fl === 'done' ? r.status === 'done'
        : fl === 'owe' ? (r.order && (+r.order.price || 0) > (+r.order.paid || 0))
        : (r.order && (r.order.customer || r.order.price) && !['done', 'paid'].includes(r.order.status));
      if (!okF) return false;
      if (!q) return true;
      const m = r.meta || {};
      const hay = [r.title, m.student, m.course, m.subject, m.teacher, m.department, r.order && r.order.customer].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(q);
    });
    const OST = Object.fromEntries(ORDER_ST);
    const st = { draft: 'مسودة', outline: 'المخطط جاهز', writing: 'قيد الكتابة', done: 'مكتمل' };
    const pctOf = (r) => r.status === 'done' ? 100 : r.status === 'writing' ? 70 : r.status === 'outline' ? 45 : 20;
    const acc = (window.RB && window.RB.me && window.RB.me.account) || {};
    const rawName = (acc.name || '').trim();
    const parts = rawName.split(/\s+/).filter(Boolean);
    const shortName = parts.length >= 2 && /^(الأستاذ|الاستاذ|أستاذ|استاذ|د\.|أ\.|م\.|ست)$/i.test(parts[0]) ? parts.slice(0, 2).join(' ') : (parts[0] || '');
    const helloName = shortName ? ('أهلاً ' + shortName) : 'أهلاً بك في رتّبلي';
    const smpFiles = (window.RBSamples && window.RBSamples.FILES) || [];

    app.innerHTML = `
      <div class="v3-home">
        <div class="v3-greet">
          <div>
            <h1>${esc(helloName)}</h1>
            <p>تقارير جامعية، ملازم مدرّسين، عروض مناقشة وخدمات تخرج</p>
          </div>
        </div>

        <!-- Smart Quick-Start Topic Bar -->
        <form class="v3-ask" id="v3AskForm">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--teal)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>
          <input id="v3QuickTopic" type="text" placeholder="اكتب موضوع تقريرك أو بحثك وابدأ فوراً…">
          <button type="submit">ابدأ ‹</button>
        </form>

        <!-- Asymmetric Navy Bento Hero -->
        <section class="v3-bento">
          <button class="v3-hero-cta" id="newBtn" type="button">
            <div class="v3-hero-ico">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            </div>
            <div class="v3-hero-txt">
              <b>تقرير أو بحث وعرض مناقشة</b>
              <span>مصادر حقيقية · صور · PDF نصي · Word · بوربوينت داكن</span>
            </div>
            <span class="v3-hero-badge">42 تصميم</span>
          </button>

          <div class="v3-feat2">
            <button class="v3-feat-card exam" id="heroExamBtn" type="button">
              <span class="v3-feat-badge">مجاني 100%</span>
              <div class="v3-feat-ico">📝</div>
              <b>ورقة امتحان وسعيات</b>
              <small>للمدرّس · كيبورد معادلات · PDF و Word</small>
            </button>
            <button class="v3-feat-card study" id="heroStudyBtn" type="button">
              <span class="v3-feat-badge">مجاني 100%</span>
              <div class="v3-feat-ico">🧠</div>
              <b>موقع دراسة تفاعلي</b>
              <small>للطالب · بطاقات وكويز ومشاركة</small>
            </button>
          </div>

          <div class="v3-b3" style="grid-template-columns:repeat(4,1fr)">
            <button class="v3-tile" id="newBk" type="button">
              <div class="v3-tile-ico" style="background:rgba(16,138,120,.24);color:#5EEAD4">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
              </div>
              <b>ملزمة</b>
              <small>12 تصميم</small>
            </button>
            <button class="v3-tile" id="toolsBtn" type="button">
              <div class="v3-tile-ico" style="background:rgba(99,102,241,.24);color:#C7D2FE">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>
              </div>
              <b>الأدوات</b>
              <small>12 أداة ذكية</small>
            </button>
            <button class="v3-tile" id="gradBtn" type="button">
              <div class="v3-tile-ico" style="background:rgba(217,120,155,.24);color:#FBCFE8">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
              </div>
              <b>التخرج</b>
              <small>CV · كارت</small>
            </button>
            <button class="v3-tile" id="logoBtn" type="button">
              <div class="v3-tile-ico" style="background:rgba(240,180,41,.24);color:#FDE68A">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"/><circle cx="12" cy="12" r="3"/></svg>
              </div>
              <b>لوكو</b>
              <small>شعار عالمي</small>
            </button>
          </div>
          ${S.local ? '<p class="warn" style="margin:10px 0 0;font-size:13px">الحفظ هنا مؤقت على هذا المتصفح فقط، لأن الحساب مو مربوط.</p>' : ''}
          ${!S.ai ? '<p class="warn" style="margin:10px 0 0;font-size:13px">حتى تكتب الأداة، ادخل بحسابك حتى تكتب الأداة.</p>' : ''}
        </section>

        <!-- Dismissible Updates Channels Invite Card (WhatsApp + Telegram) -->
        ${(() => { try { return localStorage.getItem('rb_hide_ch_v23') === '1'; } catch (e) { return false; } })() ? '' : `
        <div id="v3ChCard" style="background:var(--card,#fff);border:1.5px solid var(--line);border-radius:20px;padding:15px 16px;margin:0 0 14px;box-shadow:var(--sh-sm)">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
            <span style="font-family:'Cairo',sans-serif;font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:999px;background:var(--teal-s,#E6F6F3);color:var(--teal,#0E7060)">دعوة · تحديثات التطبيق</span>
            <button type="button" id="v3ChClose" aria-label="إغلاق" style="border:0;background:none;color:var(--mut);font-size:18px;cursor:pointer;line-height:1;padding:2px 6px">✕</button>
          </div>
          <div style="font-family:'Cairo',sans-serif;font-weight:900;font-size:15.5px;color:var(--ink);margin-bottom:4px">أهلاً بيك في رتّبلي — تابع تحديثات البرنامج أول بأول</div>
          <p style="margin:0 0 11px;font-size:13px;color:var(--mut);line-height:1.65">ننزل بقنواتنا آخر التحديثات والميزات المجانية للطلاب والمدرّسين. تابع قناتنا بالواتساب أو التليغرام حتى ما يفوتك شي جديد:</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <a href="https://chat.whatsapp.com/CIgicWRfJDU1MOkK2PzKMM?s=cl&p=a&iam=2" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;border-radius:12px;border:1.5px solid #128C7E;background:rgba(18,140,126,.08);color:#0F766E;font-family:'Cairo',sans-serif;font-weight:800;font-size:13px;text-decoration:none">💬 تابع قناة الواتساب</a>
            <a href="https://t.me/ratt_bli" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;border-radius:12px;border:1.5px solid #229ED9;background:rgba(34,158,217,.08);color:#0369A1;font-family:'Cairo',sans-serif;font-weight:800;font-size:13px;text-decoration:none">📢 تابع قناة التليغرام</a>
          </div>
        </div>`}

        <!-- 3 Quick Stat & Tutorial Cards -->
        <div class="v3-stats">
          <div class="v3-st">
            <b>${esc(RT.arNum(all.length))}</b>
            <small>ملفات محفوظة</small>
          </div>
          <div class="v3-st">
            <b style="color:var(--teal)">42</b>
            <small>تصميم جاهز</small>
          </div>
          <a class="v3-st" href="tutorial.html">
            <b style="color:#D4930D;font-size:17px">▶ شرح</b>
            <small>فيديو الاستخدام</small>
          </a>
        </div>

        <!-- Real Work Samples Shelf (Opens Full-Screen Multi-Page Reader) -->
        ${smpFiles.length ? `
        <div class="v3-sech">
          <h2>نماذج حقيقية من شغلنا (اضغط وتصفّح)</h2>
          <button type="button" id="v3AllSmp">تصفّح المعرض ‹</button>
        </div>
        <div class="v3-shelf">
          ${smpFiles.map((f) => `
            <button class="v3-smp" type="button" data-smp="${esc(f.id)}">
              <div class="v3-smp-art" style="background:${f.artBg}">
                ${f.artSvg}
                <span class="v3-smp-pg">${esc(f.pages.length + ' صفحات')}</span>
              </div>
              <b>${esc(f.shortTitle)}</b>
              <small>${esc(f.shortSub)}</small>
            </button>
          `).join('')}
        </div>` : ''}

        <!-- Quick Tools Rail -->
        <div class="v3-sech">
          <h2>أدوات مجانية وسريعة بضغطة</h2>
          <button type="button" id="v3AllTools">الكل (12) ‹</button>
        </div>
        <div class="v3-rail">
          <button class="v3-pill" type="button" id="v3RailExam" style="border-color:#108A78"><i style="background:#108A78"></i>📝 ورقة امتحان للأستاذ (مجاني)</button>
          <button class="v3-pill" type="button" data-qtool="study" style="border-color:#6366F1"><i style="background:#6366F1"></i>🧠 ملزمة ← موقع دراسة تفاعلي</button>
          <button class="v3-pill" type="button" data-qtool="quickdoc" style="border-color:var(--yel)"><i style="background:#F0B429"></i>✨ لصق نص ← PDF/Word/PPT</button>
          <button class="v3-pill" type="button" id="v3RailLogo"><i style="background:#C99D52"></i>🎨 تصميم لوكو</button>
          <button class="v3-pill" type="button" data-qtool="img2pdf"><i style="background:#108A78"></i>صور ← PDF</button>
          <button class="v3-pill" type="button" data-qtool="pdfops"><i style="background:#6366F1"></i>دمج وتقسيم PDF</button>
          <button class="v3-pill" type="button" data-qtool="docx2pdf"><i style="background:#16223F"></i>Word ← PDF</button>
          <button class="v3-pill" type="button" data-qtool="translate"><i style="background:#D9789B"></i>ترجمة محاضرة</button>
          <button class="v3-pill" type="button" data-qtool="gpa"><i style="background:#108A78"></i>السعي والمعدل</button>
          <button class="v3-pill" type="button" data-qtool="receipt"><i style="background:#D99B1C"></i>وصل استلام</button>
        </div>

        ${ordersSummary(all)}

        <!-- Saved Works -->
        <div class="v3-sech" style="margin-top:18px">
          <h2>ملفاتك المحفوظة ${all.length ? `<span style="color:var(--mut);font-size:13.5px">(${esc(RT.arNum(all.length))})</span>` : ''}</h2>
          <button type="button" id="backup">نسخة احتياطية</button>
        </div>

        ${all.length ? `
        <div class="v3-search">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input id="homeSearch" type="search" value="${esc(S.hsearch || '')}" placeholder="ابحث بالعنوان أو اسم الطالب أو المادة…">
        </div>
        <div class="v3-frow">
          <button class="v3-fbtn ${fl === 'all' ? 'on' : ''}" type="button" data-ofilter="all">الكل</button>
          <button class="v3-fbtn ${fl === 'rep' ? 'on' : ''}" type="button" data-ofilter="rep">تقارير وبحوث</button>
          <button class="v3-fbtn ${fl === 'bk' ? 'on' : ''}" type="button" data-ofilter="bk">ملازم</button>
          <button class="v3-fbtn ${fl === 'done' ? 'on' : ''}" type="button" data-ofilter="done">مكتملة</button>
        </div>` : ''}

        ${list.length || !all.length ? '' : '<p class="empty">ماكو نتائج مطابقة للبحث أو الفلتر.</p>'}
        ${list.length ? `<div class="v3-wlist">${list.map((r) => {
          const bk = isBkR(r);
          const pct = pctOf(r);
          const cTop = bk ? '#0F4C45' : '#16223F';
          return `<article class="v3-wcard" data-id="${esc(r.id)}">
            <div class="v3-wtop">
              <div class="v3-wthumb" style="background:${bk ? '#F4FAF8' : '#F8FAFC'}">
                <div style="height:22px;background:${cTop};border-bottom:2.5px solid #F0B429"></div>
                <div style="padding:5px 4px;display:grid;gap:3px">
                  <div style="height:4px;background:#CBD5E1;border-radius:2px;width:82%"></div>
                  <div style="height:3px;background:#E2E8F0;border-radius:2px;width:62%"></div>
                  <div style="height:3px;background:#E2E8F0;border-radius:2px;width:72%"></div>
                </div>
              </div>
              <div class="v3-winfo">
                <div class="v3-wmeta">
                  <span class="chip ${r.status === 'done' ? 'ok' : ''}">${esc(st[r.status] || 'مسودة')}</span>
                  <span class="muted small">${esc(fmtDate(r.updated || r.created))}</span>
                </div>
                <h3 class="v3-wtitle">${esc(r.title || 'بدون عنوان')}</h3>
                <p class="v3-wsub">${bk ? `ملزمة · ${esc([r.meta && r.meta.subject, r.meta && r.meta.stage, r.meta && r.meta.teacher].filter(Boolean).join(' · ') || '—')}` : `${esc([r.meta && r.meta.student, r.meta && r.meta.course].filter(Boolean).join(' · ') || '—')} · ${esc(String(r.pages || ''))} صفحة`} · ${r.lang === 'en' ? 'English' : 'عربي'}</p>
                ${r.order && (r.order.customer || r.order.price) ? `<p class="small ordl" style="margin:4px 0 0">${esc(r.order.customer || 'زبون')} · <span class="chip">${esc(OST[r.order.status || 'new'])}</span>${(+r.order.price || 0) > (+r.order.paid || 0) ? ` · باقي عليه <b>${money((+r.order.price || 0) - (+r.order.paid || 0))}</b>` : r.order.price ? ' · دافع كامل' : ''}</p>` : ''}
              </div>
            </div>
            <div class="v3-wprog"><i style="width:${pct}%"></i></div>
            <div class="v3-wact">
              <button class="w-open" type="button" data-open="${esc(r.id)}">افتح الملف</button>
              <button type="button" data-dup="${esc(r.id)}">نسخة بنفس الغلاف</button>
              <button class="w-del" type="button" data-del="${esc(r.id)}">حذف</button>
            </div>
          </article>`;
        }).join('')}</div>` : '<p class="empty">ما عندك تقارير بعد. ابدأ من البطاقة الذهبية فوك أو اكتب عنوان موضوعك مباشرة.</p>'}

        <!-- Backup / Restore -->
        <div class="row wrap-row" style="margin-top:14px">
          <label class="btn ghost small"><input type="file" id="restore" accept=".json,application/json" hidden>استرجع نسخة احتياطية</label>
          <span class="muted small">كل ملف ينحفظ بحسابك تلقائياً.</span>
        </div>

        <!-- Customer Support & Guarantee Banner -->
        <div class="v3-sup-card">
          <div>
            <b>🛡️ ضمان رتّبلي — واجهت مشكلة أو ما عجبك شي؟</b>
            <span>تعديل مجاني للتنسيق أو تواصل مباشر ويانا بأي وقت.</span>
          </div>
          <button class="btn acc small" type="button" id="v3SupOpen">تواصل ويانا / اطلب تعديل</button>
        </div>
      </div>

      <!-- Floating Glass Dock + Center Gold + FAB -->
      <div class="v3-dock-wrap">
        <nav class="v3-dock" aria-label="التنقل الرئيسي">
          <button class="v3-dk on" type="button" id="dkHome">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>
            <span>الرئيسية</span>
          </button>
          <button class="v3-dk" type="button" id="dkTools">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>
            <span>الأدوات</span>
          </button>
          <button class="v3-fab" type="button" id="dkFab" aria-label="إنشاء عمل جديد">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
          <button class="v3-dk" type="button" id="dkGrad">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
            <span>التخرج</span>
          </button>
          <button class="v3-dk" type="button" id="dkAcc">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.6-4 5-6 8-6s6.4 2 8 6"/></svg>
            <span>حسابي</span>
          </button>
        </nav>
      </div>

      <!-- Quick Create Bottom Sheet -->
      <div class="v3-sheet-ovl" id="v3SheetOvl">
        <div class="v3-sheet">
          <div style="width:40px;height:4px;border-radius:999px;background:var(--line);margin:0 auto 14px"></div>
          <div class="row between" style="margin-bottom:12px"><h3 class="card-t" style="margin:0">إنشاء عمل جديد</h3><button class="btn ghost small" type="button" id="v3ShClose">إغلاق</button></div>
          <button class="v3-sh-item" type="button" id="shNewRep"><span style="font-size:22px">📄</span><div><b>تقرير أو بحث جامعي + بوربوينت</b><small>42 تصميماً + مصادر حقيقية + PDF نصي وWord</small></div></button>
          <button class="v3-sh-item" type="button" id="shExam"><span style="font-size:22px">📝</span><div><b>صانع ورقة الامتحان العراقية (مجاني)</b><small>ترويسة عراقية + كيبورد كيمياء ومعادلات + نموذج ب + PDF/Word</small></div></button>
          <button class="v3-sh-item" type="button" id="shStudySite"><span style="font-size:22px">🧠</span><div><b>حوّل ملزمتك لموقع دراسة تفاعلي (مجاني)</b><small>بطاقات مراجعة + مفاهيم + أمثلة + كويز تشاركه لكروب الشعبة</small></div></button>
          <button class="v3-sh-item" type="button" id="shQuickDoc"><span style="font-size:22px">✨</span><div><b>لصق نص جاهز ← PDF / Word / PPT</b><small>انسخ تقريرك المكتوب ونرتّبه فوراً بغلاف وفهرس</small></div></button>
          <button class="v3-sh-item" type="button" id="shNewBk"><span style="font-size:22px">📘</span><div><b>ملزمة مدرّس جديدة</b><small>من كتاب الوزارة بدون نشاطات · A4 أو A5</small></div></button>
          <button class="v3-sh-item" type="button" id="shLogo"><span style="font-size:22px">🎨</span><div><b>استوديو تصميم اللوكوات (الشعارات)</b><small>شعارات متجهية SVG + PNG شفاف 2048×2048</small></div></button>
          <button class="v3-sh-item" type="button" id="shGrad"><span style="font-size:22px">🎓</span><div><b>خدمات التخرج والـ CV</b><small>كارت ظرف مستطيل، سيرة ذاتية CV، بوستر A0</small></div></button>
        </div>
      </div>`;

    const makeDl = () => S.dl || { save: ({ filename, data }) => { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); const a = document.createElement('a'); a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); } };
    const startReport = (prefillTitle) => {
      S.rep = newReport();
      if (prefillTitle) S.rep.title = prefillTitle;
      S.tab = 'info'; S.reports.push(mainDoc(S.rep)); save(S.rep, ['main']); render();
    };
    const startBooklet = () => { S.rep = newBooklet(); S.tab = 'info'; S.reports.push(mainDoc(S.rep)); save(S.rep, ['main']); render(); };
    const openToolsHub = (tabId) => {
      if (!window.TOOLS) { toast('قسم أدوات الطالب غير محمّل.'); return; }
      window.TOOLS.open({ S, dl: makeDl(), toast, setBusy, onClose: () => { S.rep = null; render(); } }, tabId);
    };
    const openGradHub = () => {
      if (!window.GRAD) { toast('قسم خدمات التخرج غير محمّل.'); return; }
      window.GRAD.open({ S, dl: makeDl(), toast, setBusy, onClose: () => { S.rep = null; render(); } });
    };
    const openLogoHub = () => {
      if (!window.LOGO) { toast('استوديو تصميم اللوكوات غير محمّل.'); return; }
      window.LOGO.open({ S, dl: makeDl(), toast, setBusy, onClose: () => { S.rep = null; render(); } });
    };
    const openExamHub = () => {
      if (!window.EXAM) { toast('صانع ورقة الامتحان غير محمّل.'); return; }
      window.EXAM.open({ S, dl: makeDl(), toast, setBusy, onClose: () => { S.rep = null; render(); } });
    };

    const askForm = $('#v3AskForm');
    if (askForm) askForm.onsubmit = (e) => { e.preventDefault(); const v = ($('#v3QuickTopic').value || '').trim(); startReport(v); };

    const chClose = $('#v3ChClose');
    if (chClose) chClose.onclick = () => { try { localStorage.setItem('rb_hide_ch_v23', '1'); } catch (e) {} const c = $('#v3ChCard'); if (c) c.remove(); };

    $('#newBtn').onclick = () => startReport('');
    const hEx = $('#heroExamBtn'); if (hEx) hEx.onclick = openExamHub;
    const hSt = $('#heroStudyBtn'); if (hSt) hSt.onclick = () => openToolsHub('study');
    $('#newBk').onclick = startBooklet;
    $('#toolsBtn').onclick = () => openToolsHub();
    $('#gradBtn').onclick = openGradHub;
    const lgBtn = $('#logoBtn'); if (lgBtn) lgBtn.onclick = openLogoHub;
    const railLg = $('#v3RailLogo'); if (railLg) railLg.onclick = openLogoHub;
    const railEx = $('#v3RailExam'); if (railEx) railEx.onclick = openExamHub;
    const allT = $('#v3AllTools'); if (allT) allT.onclick = () => openToolsHub();
    $$('[data-qtool]').forEach((b) => (b.onclick = () => openToolsHub(b.dataset.qtool)));

    const openSmp = (id) => {
      if (!window.RBSamples) return;
      window.RBSamples.open(id, {
        onCta: (f) => {
          if (f && f.ctaAction === 'new_booklet') startBooklet();
          else if (f && f.ctaAction === 'open_grad') openGradHub();
          else if (f && f.ctaAction === 'open_logo') openLogoHub();
          else startReport('');
        },
      });
    };
    const allSmp = $('#v3AllSmp'); if (allSmp) allSmp.onclick = () => openSmp('rep_ar');
    $$('[data-smp]').forEach((b) => (b.onclick = () => openSmp(b.dataset.smp)));

    const supOpen = $('#v3SupOpen');
    if (supOpen) supOpen.onclick = () => { if (window.RBSupport) window.RBSupport.open(); };

    // Floating Dock & Bottom Sheet
    $('#dkHome').onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    $('#dkTools').onclick = () => openToolsHub();
    $('#dkGrad').onclick = openGradHub;
    $('#dkAcc').onclick = () => { if (window.RB && window.RB.openWallet) window.RB.openWallet(); };
    const shOvl = $('#v3SheetOvl');
    $('#dkFab').onclick = () => shOvl.classList.add('open');
    $('#v3ShClose').onclick = () => shOvl.classList.remove('open');
    shOvl.onclick = (e) => { if (e.target === shOvl) shOvl.classList.remove('open'); };
    $('#shNewRep').onclick = () => { shOvl.classList.remove('open'); startReport(''); };
    $('#shExam').onclick = () => { shOvl.classList.remove('open'); openExamHub(); };
    $('#shStudySite').onclick = () => { shOvl.classList.remove('open'); openToolsHub('study'); };
    $('#shQuickDoc').onclick = () => { shOvl.classList.remove('open'); openToolsHub('quickdoc'); };
    $('#shNewBk').onclick = () => { shOvl.classList.remove('open'); startBooklet(); };
    $('#shLogo').onclick = () => { shOvl.classList.remove('open'); openLogoHub(); };
    $('#shGrad').onclick = () => { shOvl.classList.remove('open'); openGradHub(); };

    const hs = $('#homeSearch');
    if (hs) hs.oninput = () => { const pos = hs.selectionStart; S.hsearch = hs.value; renderHome(); const n = $('#homeSearch'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
    $$('[data-open]').forEach((b) => (b.onclick = () => openReport(b.dataset.open)));
    $$('[data-dup]').forEach((b) => (b.onclick = async () => {
      const src = S.reports.find((x) => x.id === b.dataset.dup); if (!src) return;
      const r = isBkR(src) ? newBooklet() : newReport();
      Object.assign(r.meta, JSON.parse(JSON.stringify(src.meta || {})));
      if (isBkR(src)) { ['bw', 'size', 'poses', 'bx', 'ticks', 'ad', 'exam'].forEach((k) => { if (src[k] !== undefined) r[k] = JSON.parse(JSON.stringify(src[k])); }); r.meta.chapter = ''; }
      r.logos = Object.assign({}, src.logos || {}); r.lang = src.lang || 'ar'; r.pages = src.pages || 8;
      ['print', 'cite', 'design', 'style', 'mode', 'thesisField'].forEach((k) => { if (src[k] !== undefined) r[k] = JSON.parse(JSON.stringify(src[k])); });
      S.rep = r; S.tab = 'info'; S.reports.push(mainDoc(r)); save(r, ['main']); render();
      toast('نسخت معلومات الغلاف. اكتب العنوان الجديد.');
    }));
    $('#backup').onclick = backupAll;
    $$('[data-ofilter]').forEach((b) => (b.onclick = () => { S.ofilter = b.dataset.ofilter; renderHome(); }));
    $('#restore').onchange = (e) => restoreAll(e.target.files[0]);
    $$('[data-del]').forEach((b) => (b.onclick = () => {
      const r = S.reports.find((x) => x.id === b.dataset.del);
      confirmBox(`تحذف تقرير «${(r && r.title) || 'بدون عنوان'}» نهائياً؟`, () => deleteReport(b.dataset.del));
    }));
  }

  function heroArt() {
    return `<svg viewBox="0 0 320 260" role="img"><rect x="70" y="26" width="170" height="216" rx="14" fill="#FAF6EE"/><rect x="92" y="16" width="170" height="216" rx="14" fill="#fff" stroke="#E3DCCB"/>
      <rect x="112" y="40" width="110" height="12" rx="6" fill="#1E2A4A"/><rect x="112" y="64" width="130" height="7" rx="3.5" fill="#C9CFDC"/><rect x="112" y="80" width="120" height="7" rx="3.5" fill="#C9CFDC"/>
      <rect x="112" y="96" width="126" height="7" rx="3.5" fill="#C9CFDC"/><rect x="112" y="118" width="80" height="9" rx="4.5" fill="#14937F"/>
      <rect x="112" y="138" width="130" height="7" rx="3.5" fill="#C9CFDC"/><rect x="112" y="154" width="100" height="7" rx="3.5" fill="#F6B93B"/><rect x="112" y="170" width="124" height="7" rx="3.5" fill="#C9CFDC"/>
      <circle cx="248" cy="206" r="30" fill="#F6B93B"/><path d="M234 206l10 10 18-20" stroke="#1E2A4A" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  const TABS = [['info', 'المعلومات'], ['outline', 'المخطط'], ['write', 'الكتابة'], ['out', 'الإخراج']];

  function renderEditor() {
    const r = S.rep;
    app.innerHTML = `
      <div class="ed-top">
        <button class="btn ghost" id="back">› التقارير</button>
        <div class="ed-title">${esc(r.title || (isBkR(r) ? 'ملزمة جديدة' : 'تقرير جديد'))}</div>
        <span id="savest" class="savest ok"></span>
      </div>
      <nav class="tabs" role="tablist">${TABS.map(([k, t0], i) => [k, isBkR(r) && k === 'outline' ? 'الدروس' : t0]).map(([k, t], i) => `<button role="tab" class="tab ${S.tab === k ? 'on' : ''}" data-tab="${k}"><span class="tn">${RT.arNum(i + 1)}</span>${t}</button>`).join('')}</nav>
      <div id="pane" class="wrap"></div>`;
    $('#back').onclick = async () => { setBusy('أحفظ…'); await flushSaves(); setBusy(null); S.rep = null; loadList().catch(() => {}).finally(render); };
    showSave();
    $$('[data-tab]').forEach((b) => (b.onclick = () => { flushSaves(); S.tab = b.dataset.tab; render(); window.scrollTo(0, 0); }));
    const pane = $('#pane');
    ({ info: isBkR(r) ? paneInfoBk : paneInfo, outline: isBkR(r) ? paneOutlineBk : paneOutline, write: paneWrite, out: paneOut })[S.tab](pane);
    if (hasMath(r) && !MX.ready()) MX.load().then((ok) => { if (ok && S.rep === r && S.tab === 'write') render(); });
  }
  // title written in the other language than the report
  function titleLangOff(r) {
    const t = String(r.title || '');
    const ar = (t.match(/[\u0600-\u06FF]/g) || []).length, la = (t.match(/[A-Za-z]/g) || []).length;
    if (!t.trim()) return false;
    return r.lang === 'en' ? ar > la : la > ar * 2 && la > 6;
  }
  // does the report need the equation drawer?
  function hasMath(r) {
    if (AI.isTech(r)) return true;
    return Object.values(r.sections || {}).some((b) => (b.blocks || []).some((x) => x.t === 'eq' || x.t === 'prob' || /\$[^$\n]+\$/.test(x.text || '') || (x.items || []).some((i) => /\$[^$\n]+\$/.test(i))));
  }

  async function fullReport(id) {
    if (S.local || !S.db) return lsGet()[id];
    const snap = await coll().doc(id).get();
    if (!snap.exists) return null;
    const r = JSON.parse(JSON.stringify(snap.data())); r.id = id; r.sections = {};
    const mat = await partRef(id, 'material').get();
    r.materialText = mat.exists ? (mat.data().text || '') : '';
    for (const s of (r.outline || []).filter((x) => x.kind !== 'refs')) {
      const d = await partRef(id, 'sec-' + s.id).get();
      if (d.exists) r.sections[s.id] = JSON.parse(JSON.stringify(d.data()));
    }
    return r;
  }
  async function backupAll() {
    if (!S.dl) { toast('التنزيل مو متاح بهالعرض. جرّب مرة ثانية أو افتحها من Chrome.'); return; }
    setBusy('أجمع التقارير…');
    try {
      const all = [];
      for (const r of S.reports) { const f = await fullReport(r.id); if (f) all.push(f); }
      setBusy(null);
      const d = new Date();
      await S.dl.save({ filename: `رتبلي-نسخة-احتياطية-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}.json`, data: JSON.stringify({ app: 'rattibli-reports', v: 1, at: Date.now(), reports: all }) });
    } catch (e) { setBusy(null); if (!e || e.code !== 'declined') toast('ما كدرت أطلع النسخة. جرّب مرة ثانية.'); }
  }
  async function restoreAll(file) {
    if (!file) return;
    try {
      const o = JSON.parse(await file.text());
      if (!o || o.app !== 'rattibli-reports' || !Array.isArray(o.reports)) { toast('هذا الملف مو نسخة احتياطية من رتّبلي.'); return; }
      setBusy('أسترجع التقارير…');
      let n = 0;
      for (const r of o.reports) {
        if (!r || !r.id || typeof r.title !== 'string') continue;
        r.sections = r.sections || {};
        const parts = ['main', 'material', ...Object.keys(r.sections).map((k) => 'sec:' + k)];
        doSave(r, parts); n++;
        if (!S.reports.some((x) => x.id === r.id)) S.reports.push(mainDoc(r));
      }
      await flushSaves();
      setBusy(null); toast(`رجّعت ${RT.arNum(n)} تقرير.`); render();
    } catch (e) { setBusy(null); toast('ما كدرت أقرأ الملف.'); }
  }

  /* ---------- report look: presets, colours, cover, headings ---------- */
  function mini(r, th, inner, w, cls) {
    const base = cls === 'frag' ? 440 : RT.W;
    const sc = w / base, scope = RT.newScope();
    const css = RT.scopedCSS(th, r.lang, scope);
    const h = cls === 'frag' ? Math.round(190 * sc) : Math.round(RT.H * sc);
    return `<span class="mini" style="width:${w}px;height:${h}px"><span class="rp ${scope} h-${th.h}" dir="${r.lang === 'en' ? 'ltr' : 'rtl'}" style="position:absolute;top:0;left:0;width:${base}px;transform:scale(${sc});transform-origin:top left"><style>${css}</style>${inner}</span></span>`;
  }
  const SAMPLE = {
    ar: { h1: 'المقدمة', h2: 'أهمية الموضوع', p: 'يتناول هذا التقرير الموضوع من جوانبه الأساسية، ويعرض أهم المفاهيم والأمثلة بأسلوب علمي واضح ومرتب [١]. ', li: ['النقطة الأولى المهمة', 'النقطة الثانية'] },
    en: { h1: 'Introduction', h2: 'Why it matters', p: 'This report covers the main aspects of the topic and explains the key ideas and examples in a clear academic style [1]. ', li: ['The first key point', 'The second point'] },
  };
  function samplePage(r, th) {
    const t = SAMPLE[r.lang === 'en' ? 'en' : 'ar'];
    const no = RT.secLabel({ lang: r.lang, outline: [{}] }, th, 0);
    return `<div class="pg fr-${th.frame}"><div class="hd"><span>${esc(r.meta.course || (r.lang === 'en' ? 'Course' : 'المادة'))}</span><span>${esc(r.title || (r.lang === 'en' ? 'Report title' : 'عنوان التقرير'))}</span></div><div class="ct">
      <div class="h1"><span class="no">${esc(no)}</span> ${esc(t.h1)}</div><p>${esc(t.p.repeat(3))}</p><div class="h2">${esc(t.h2)}</div><p>${esc(t.p.repeat(2))}</p>
      <ul>${t.li.map((x) => `<li><span class="mk">●</span><span class="lt">${esc(x)}</span></li>`).join('')}</ul><p>${esc(t.p.repeat(3))}</p></div><div class="ft"><span class="pnum">${RT.pn(r, 3)}</span></div></div>`;
  }
  function headSample(r, th) {
    const t = SAMPLE[r.lang === 'en' ? 'en' : 'ar'];
    const no = RT.secLabel({ lang: r.lang, outline: [{}, {}] }, th, 1);
    return `<div class="pg" style="width:440px;height:190px"><div class="ct" style="top:22px;bottom:6px;left:22px;right:22px"><div class="h1"><span class="no">${esc(no)}</span> ${esc(t.h1)}</div><div class="h2">${esc(t.h2)}</div><p>${esc(t.p)}</p></div></div>`;
  }
  let presetCat = 'all';
  function styleCard(r) {
    const th = RT.themeOf(r), cur = curStyle(r);
    const urls = { uni: r.logos.uni ? aUrl(r.logos.uni) : '', dept: r.logos.dept ? aUrl(r.logos.dept) : '' };
    const demo = Object.assign({}, r, { title: r.title || (r.lang === 'en' ? 'Report title' : 'عنوان التقرير'), meta: Object.assign({}, r.meta) });
    const chip = (k, list, val) => list.map((x) => `<button class="chipbtn ${x.id === val ? 'on' : ''}" data-st="${k}" data-v="${x.id}">${esc(x.name)}</button>`).join('');
    const opt = (k, v) => RT.themeOf(Object.assign({}, r, { style: Object.assign({}, cur, { [k]: v }) }));
    const shownPresets = presetCat === 'all' ? RT.PRESETS : RT.PRESETS.filter((p) => p.cat === presetCat);
    return `<div class="card style" id="styleCard">
      <div class="row between"><h3 class="card-t">شكل التقرير والعرض</h3><button class="btn acc" id="shuffle">غيّر التصميم</button></div>
      <p class="muted small">اختار تصميم حسب التخصص أو الذوق (بناتي، طبي، علوم، هندسة، برمجة، قانون، أدبي…) — ينطبق تلقائياً على الـPDF والـWord والـPowerPoint سوية.</p>
      <div class="stprev">
        <figure>${mini(demo, th, `<div class="pg cover">${RT.coverHTML(demo, th, urls)}</div>`, 150)}<figcaption>الغلاف</figcaption></figure>
        <figure>${mini(demo, th, samplePage(demo, th), 150)}<figcaption>صفحة من الداخل</figcaption></figure>
      </div>
      <h4 class="st-t">تصاميم جاهزة (${RT.arNum(RT.PRESETS.length)})</h4>
      <div class="chips pcat">${(RT.PRESET_CATS || []).map((c) => `<button class="chipbtn small ${c.id === presetCat ? 'on' : ''}" data-pcat="${c.id}">${esc(c.name)}</button>`).join('')}</div>
      <div class="presets">${shownPresets.map((p) => { const t = RT.themeOf({ design: p.id }); return `<button class="dz ${!r.style && r.design === p.id ? 'on' : ''}" data-preset="${p.id}" style="--p:${t.pri};--a:${t.acc};--s:${t.sec}">${RT.rpThumb ? RT.rpThumb(p) : '<i></i>'}<span>${esc(p.name)}</span></button>`; }).join('')}</div>
      <h4 class="st-t">الألوان (${RT.arNum(RT.PALETTES.length)})</h4>
      <div class="pals">${RT.PALETTES.map((p) => `<button class="pal ${p.id === cur.palette ? 'on' : ''}" data-st="palette" data-v="${p.id}" aria-label="${esc(p.name)}" style="--p:${p.pri};--a:${p.acc};--s:${p.sec}"><i></i><span>${esc(p.name)}</span></button>`).join('')}</div>
      <h4 class="st-t">الغلاف (${RT.arNum(RT.COVERS.length)})</h4>
      <div class="thumbs">${RT.COVERS.map((c) => { const t = opt('cover', c.id); return `<button class="thumb ${c.id === cur.cover ? 'on' : ''}" data-st="cover" data-v="${c.id}">${mini(demo, t, `<div class="pg cover">${RT.coverHTML(demo, t, urls)}</div>`, 92)}<span>${esc(c.name)}</span></button>`; }).join('')}</div>
      <h4 class="st-t">العناوين الرئيسية والفرعية (${RT.arNum(RT.HEADS.length)})</h4>
      <div class="thumbs heads">${RT.HEADS.map((h) => { const t = opt('head', h.id); return `<button class="thumb ${h.id === cur.head ? 'on' : ''}" data-st="head" data-v="${h.id}">${mini(demo, t, headSample(demo, t), 170, 'frag')}<span>${esc(h.name)}</span></button>`; }).join('')}</div>
      <h4 class="st-t">ترقيم الفصول</h4><div class="chips">${chip('num', RT.NUMS, cur.num)}</div>
      <h4 class="st-t">إطار الصفحات (${RT.arNum(RT.FRAMES.length)})</h4><div class="chips">${chip('frame', RT.FRAMES, cur.frame)}</div>
      ${r.lang === 'en' ? '' : `<h4 class="st-t">خط الكتابة</h4><div class="chips">${chip('font', RT.FONTS, cur.font)}</div>`}
    </div>`;
  }
  function bindStyle(r) {
    const redraw = () => {
      save(r);
      const card = $('#styleCard'); if (!card) return;
      const y = window.scrollY;
      const tmp = document.createElement('div'); tmp.innerHTML = styleCard(r);
      card.replaceWith(tmp.firstElementChild);
      bindStyle(r);
      window.scrollTo(0, y);
      laid = null;
      if (S.tab === 'out') buildPreview();
    };
    const sh = $('#shuffle'); if (sh) sh.onclick = () => { shuffleStyle(r); redraw(); };
    $$('[data-pcat]').forEach((b) => (b.onclick = () => { presetCat = b.dataset.pcat; redraw(); }));
    $$('[data-preset]').forEach((b) => (b.onclick = () => { r.design = b.dataset.preset; r.style = null; redraw(); }));
    $$('[data-st]').forEach((b) => (b.onclick = () => { r.style = Object.assign(curStyle(r), { [b.dataset.st]: b.dataset.v }); redraw(); }));
  }

  /* ---------- 1. info ---------- */
  function paneInfo(pane) {
    const r = S.rep, m = r.meta;
    const f = (id, label, val, ph, type) => `<label class="fld"><span>${label}</span><input id="${id}" type="${type || 'text'}" value="${esc(val || '')}" placeholder="${esc(ph || '')}" ${type === 'number' ? 'inputmode="numeric" min="2" max="80"' : ''}></label>`;
    pane.innerHTML = `
      ${outputCard(r)}
      ${modeCard(r)}
      ${presetCard(r)}
      <div class="card">
        <div class="seg" role="radiogroup" aria-label="لغة التقرير"><button data-lang="ar" class="${r.lang !== 'en' ? 'on' : ''}">عربي</button><button data-lang="en" class="${r.lang === 'en' ? 'on' : ''}">English</button></div>
        <label class="fld"><span>عنوان التقرير *</span><textarea id="title" rows="2" placeholder="مثلاً: الطاقة الشمسية في العراق">${esc(r.title)}</textarea></label>
        <p class="warn small" id="langNote" ${titleLangOff(r) ? '' : 'hidden'}>${r.lang === 'en' ? 'التقرير إنكليزي والعنوان عربي، فالغلاف وأعلى الصفحات يطلعن بالعربي. اكتب العنوان بالإنكليزي.' : 'التقرير عربي والعنوان إنكليزي. اكتب العنوان بالعربي.'}</p>
        <div class="grid2">
          ${f('kind', 'نوع العمل', m.kind, 'تقرير')}
          ${f('pages', 'عدد صفحات المحتوى', r.pages, '8', 'number')}
        </div>
        <p class="muted small">صفحات الكتابة بس. الغلاف والفهرس والمصادر تنضاف فوكها.</p>
        <div class="fld"><span>نوع التقرير</span></div>
        <div class="chips" aria-label="نوع التقرير">${[['auto', 'تلقائي'], ['off', 'عام'], ['on', 'هندسي أو علمي']].map(([k, t]) => `<button class="chipbtn ${(r.tech || 'auto') === k ? 'on' : ''}" data-tech="${k}">${t}</button>`).join('')}</div>
        <p class="muted small" id="techNote">${AI.isTech(r) ? 'هندسي أو علمي: يكتب المعادلات بشكلها الصحيح ويرقّمها، ويحل أمثلة عددية تنفحص أرقامها ووحداتها بالحاسبة، وبحل ثاني مستقل.' : 'عام: بدون معادلات ومسائل إلا إذا احتاجها الموضوع.'}</p>
      </div>
      <div class="card">
        <h3 class="card-t">الغلاف</h3>
        <div class="grid2">
          ${f('university', 'الجامعة', m.university, 'جامعة بغداد')}
          ${f('college', 'الكلية', m.college, 'كلية العلوم')}
          ${f('course', 'المادة', m.course, '')}
          ${f('student', 'إعداد الطالب أو الطلبة', m.student, 'للمجموعة افصل الأسماء بفارزة ،')}
          ${f('department', 'القسم', m.department, 'قسم الفيزياء')}
          ${f('stage', 'المرحلة', m.stage, 'مثلاً: الثالثة')}
        </div>
        <div class="chips" aria-label="اختيار المرحلة">${(r.lang === 'en' ? ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'] : ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة']).map((x) => `<button class="chipbtn ${m.stage === x ? 'on' : ''}" data-stage="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <div class="grid2">
          ${f('year', 'العام الدراسي', m.year, '')}
          ${f('instructor', 'الإشراف (اسم الأستاذ)', m.instructor, 'د. ...')}
        </div>
        <div class="logos">
          ${logoSlot('uni', 'شعار الجامعة')}
          ${logoSlot('dept', 'شعار القسم')}
        </div>
      </div>
      <div class="card">
        <h3 class="card-t">المحتوى</h3>
        <label class="fld"><span>الترتيب المطلوب (اختياري)</span><textarea id="structure" rows="4" placeholder="كل فقرة بسطر، مثلاً:\nالمقدمة\nتعريف الطاقة الشمسية\n...\nالخاتمة">${esc(r.structure)}</textarea></label>
        <label class="fld"><span>مادة الطالب (اختياري)</span><textarea id="material" rows="6" placeholder="الصق هنا ملاحظات الطالب أو المحاضرة…">${esc(r.materialText)}</textarea></label>
        <div class="row wrap-row">
          <label class="btn"><input type="file" id="matFile" accept=".txt,.md,.docx,.pdf,image/*" multiple hidden>أضف ملف أو صور ملاحظات</label>
          <span class="muted small">${esc(String(words(r.materialText)))} كلمة${(r.files || []).length ? ' · من: ' + esc(r.files.map((x) => x.name).join('، ')) : ''}</span>
        </div>
        <label class="fld"><span>مصادر يريدها الطالب (اختياري)</span><textarea id="studentRefs" rows="3" placeholder="الصق المصادر، كل مصدر بسطر">${esc(r.studentRefs)}</textarea></label>
        <label class="fld"><span>ملاحظات للكتابة (اختياري)</span><textarea id="notes" rows="2" placeholder="مثلاً: ركّز على العراق، أسلوب بسيط للمرحلة الأولى">${esc(r.notes)}</textarea></label>
      </div>
      <div class="card">
        <h3 class="card-t">صور للتقرير (اختياري)</h3>
        <p class="muted small">الأداة تحط الصور بالفقرات المناسبة. تكدر ترفع صورك، أو تخلّي الأداة تجيب صور علمية حقيقية تلقائياً من ويكيميديا.</p>
        <div class="photos">${(r.photos || []).map((p) => `<figure class="ph"><span class="pid">${esc(p.id)}</span><img src="${esc(aUrl(p.asset))}" alt=""><input data-pnote="${esc(p.id)}" value="${esc(p.note || '')}" placeholder="شنو تبين الصورة؟"><button class="x" data-pdel="${esc(p.id)}" aria-label="احذف الصورة">×</button><button class="btn small fixb" data-pfix="${esc(p.id)}">رتّب</button></figure>`).join('')}</div>
        <div class="row wrap-row">
          <label class="btn"><input type="file" id="phFile" accept="image/*" multiple hidden>أضف صور من جهازك</label>
          <button class="btn acc" type="button" id="phSearchBtn">🔍 جيب صور حقيقية للموضوع</button>
        </div>
        <label class="chk" style="margin-top:6px"><input type="checkbox" id="autoPhotos" ${r.autoPhotos === false ? '' : 'checked'}> جيب صور علمية حقيقية تلقائياً إذا ما رفعت صور</label>
      </div>
      <div class="card">
        <label class="chk"><input type="checkbox" id="chapterBreak" ${r.chapterBreak ? 'checked' : ''}> كل فصل يبدي بصفحة جديدة (إذا ما مختار، الفصل يكمل بنفس الصفحة)</label>
        <label class="chk"><input type="checkbox" id="tocSubs" ${r.tocSubs ? 'checked' : ''}> العناوين الفرعية تطلع بالفهرس</label>
      </div>
      ${tplCard(r)}
      ${wantsReport(r) ? printCard(r) + extraCard(r) : ''}
      ${citeCard(r)}
      ${styleCard(r)}
      <div class="bar"><button class="btn big acc" id="toOutline">التالي: المخطط ‹</button></div>`;
    const bind = (id, fn) => { const e = $('#' + id); e.addEventListener('input', () => { fn(e.value); save(r, id === 'material' ? ['main', 'material'] : ['main']); }); };
    bind('title', (v) => { r.title = v; $('.ed-title').textContent = v || 'تقرير جديد'; $('#langNote').hidden = !titleLangOff(r); });
    ['kind', 'university', 'college', 'department', 'course', 'student', 'stage', 'instructor', 'year'].forEach((k) => bind(k, (v) => { m[k] = v; }));
    bind('pages', (v) => { const n = Math.max(2, Math.min(80, parseInt(v, 10) || 0)); if (n) r.pages = n; });
    bind('structure', (v) => { r.structure = v; });
    bind('material', (v) => { r.materialText = v; });
    bind('studentRefs', (v) => { r.studentRefs = v; });
    bind('notes', (v) => { r.notes = v; });
    $('#chapterBreak').onchange = (e) => { r.chapterBreak = e.target.checked; save(r); };
    $$('[data-tech]').forEach((b) => (b.onclick = () => { r.tech = b.dataset.tech; save(r); $$('[data-tech]').forEach((x) => x.classList.toggle('on', x === b)); $('#techNote').textContent = AI.isTech(r) ? 'هندسي أو علمي: يكتب المعادلات بشكلها الصحيح ويرقّمها، ويحل أمثلة عددية تنفحص أرقامها ووحداتها بالحاسبة، وبحل ثاني مستقل.' : 'عام: بدون معادلات ومسائل إلا إذا احتاجها الموضوع.'; }));
    $$('[data-stage]').forEach((b) => (b.onclick = () => { m.stage = b.dataset.stage; $('#stage').value = m.stage; $$('[data-stage]').forEach((x) => x.classList.toggle('on', x === b)); save(r); }));
    bindStyle(r);
    $('#tocSubs').onchange = (e) => { r.tocSubs = e.target.checked; save(r); };
    $$('[data-lang]').forEach((b) => (b.onclick = () => {
      r.lang = b.dataset.lang;
      if (r.lang === 'en' && (m.kind === 'تقرير' || !m.kind)) m.kind = 'Report';
      if (r.lang === 'ar' && (m.kind === 'Report' || !m.kind)) m.kind = 'تقرير';
      save(r); render();
    }));
    $$('[data-logo]').forEach((inp) => inp.onchange = async () => {
      const file = inp.files[0]; if (!file) return;
      setBusy('أرفع الشعار…');
      const k = inp.dataset.logo;
      try { const id = await putImage(file, 1400, true); r.logos[k] = id; r.logosOrig = r.logosOrig || {}; r.logosOrig[k] = id; save(r); } catch (e) { toast('ما انرفع الشعار.'); setBusy(null); return; }
      setBusy(null); render();
      openFixer(r.logos[k], 'logo', (nid) => { r.logos[k] = nid; save(r); render(); }, k);
    });
    $$('[data-logofix]').forEach((b) => b.onclick = () => { const k = b.dataset.logofix; openFixer((r.logosOrig || {})[k] || r.logos[k], 'logo', (nid) => { r.logos[k] = nid; save(r); render(); }, k); });
    $$('[data-logofind]').forEach((b) => b.onclick = () => {
      if (b.dataset.logofind === 'uni' && window.UNILOGOS) {
        window.UNILOGOS.openPicker({
          S, rep: r, aUrl, putImage, toast, setBusy,
          onSelect: (uni, assetId) => {
            r.meta.university = r.lang === 'en' ? uni.en : uni.ar;
            if (assetId) { r.logos.uni = assetId; r.logosOrig = r.logosOrig || {}; r.logosOrig.uni = assetId; }
            save(r); render();
          },
        });
        return;
      }
      findLogo(b.dataset.logofind);
    });
    $$('[data-pfix]').forEach((b) => b.onclick = () => { const ph = r.photos.find((x) => x.id === b.dataset.pfix); if (!ph) return; openFixer(ph.orig || ph.asset, 'photo', (nid) => { ph.orig = ph.orig || ph.asset; ph.asset = nid; save(r); render(); }); });
    $$('[data-logodel]').forEach((b) => b.onclick = () => { delete r.logos[b.dataset.logodel]; save(r); render(); });
    $('#phFile').onchange = async (e) => {
      const files = [...e.target.files]; if (!files.length) return;
      setBusy('أرفع الصور…');
      for (const file of files) {
        try {
          const asset = await putImage(file, 1600, false);
          const n = Math.max(0, ...r.photos.map((p) => +p.id.slice(1) || 0)) + 1;
          r.photos.push({ id: 'U' + n, asset, name: file.name, note: '' });
        } catch (err) { toast('صورة ما انرفعت: ' + file.name); }
      }
      save(r); setBusy(null); render();
    };
    $$('[data-pnote]').forEach((i) => i.addEventListener('input', () => { const p = r.photos.find((x) => x.id === i.dataset.pnote); if (p) { p.note = i.value; save(r); } }));
    $$('[data-pdel]').forEach((b) => b.onclick = () => { r.photos = r.photos.filter((x) => x.id !== b.dataset.pdel); save(r); render(); });
    const ap = $('#autoPhotos'); if (ap) ap.onchange = (e) => { r.autoPhotos = e.target.checked; save(r); };
    const psb = $('#phSearchBtn'); if (psb) psb.onclick = () => openPhotoPicker(r.title || '', async (item) => {
      setBusy('أنزّل الصورة وأحفظها…');
      try {
        const asset = await fetchRemotePhoto(item.url);
        const n = Math.max(0, ...(r.photos || []).map((p) => +p.id.slice(1) || 0)) + 1;
        r.photos = r.photos || [];
        r.photos.push({ id: 'U' + n, asset, name: item.title || 'photo.jpg', note: item.title || r.title || '', credit: item.credit || 'Wikimedia Commons' });
        save(r); toast('انضافت الصورة الحقيقية للتقرير.');
      } catch (e) { toast('ما كدرت أنزّل هاي الصورة، جرّب غيرها.'); }
      setBusy(null); render();
    });
    $('#matFile').onchange = (e) => readMaterialFiles([...e.target.files]);
    bindOutput(r); bindPrint(r); bindExtra(r); bindCite(r); bindMode(r); bindTpl(r); bindPresets(r);
    $('#toOutline').onclick = () => {
      if (!r.output) { toast('اختار بأول خانة: تقرير، لو عرض، لو الاثنين.'); $('#outCard').scrollIntoView({ behavior: 'smooth' }); return; }
      if (!r.title.trim()) { toast('اكتب عنوان التقرير أول.'); $('#title').focus(); return; }
      S.tab = 'outline'; render(); window.scrollTo(0, 0);
    };
  }
  function logoSlot(k, label) {
    const id = S.rep.logos[k];
    const findLabel = k === 'uni' ? '🏛️ مكتبة شعارات الجامعات العراقية' : 'دوّر الشعار الرسمي';
    return `<div class="logo-slot"><span>${label}</span>${id ? `<img src="${esc(aUrl(id))}" alt=""><div class="row wrap-row"><button class="btn small" data-logofix="${k}">رتّبه</button><button class="btn ghost small" data-logodel="${k}">شيله</button></div>` : `<label class="btn small"><input type="file" accept="image/*" data-logo="${k}" hidden>ارفع</label>`}<button class="linkbtn small" data-logofind="${k}">${findLabel}</button></div>`;
  }

  /* ---------- real scientific photos (Wikipedia + Wikimedia Commons, free & CORS-enabled) ---------- */
  const BAD_IMG_RX = /\.(svg|tif|tiff|pdf|djvu|ogv|webm|gif)(\?|$)/i;
  const BAD_NAME_RX = /(^|[\s_\-/])(icon|logo|flag_of|coat_of_arms|map_of|location_map|blank_map|locator|symbol|emblem|commons-logo|ambox|stub|disambig|wikipedia-logo|statue|portrait|painting|bust|signature|stamp|banknote|somoni|coin|gravestone|tomb|edelfelt|leeuwenhoek)/i;
  const BIO_DESC_RX = /(سياسي|عالمة|عالم\s|باحثة|باحث\s|طبيب|طبيبة|ممثل|ممثلة|لاعب|وزير|رئيس|شاعر|كاتب|مؤلف|سياسية|politician|scientist|actor|actress|footballer|minister|president|biography|born\s+\d{4})/i;
  function cleanPhotoTitle(t) {
    return String(t || '').replace(/^File:/i, '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').trim();
  }
  async function wikiJSON(url) {
    try { const r = await fetch(url, { mode: 'cors' }); if (!r.ok) return null; return await r.json(); } catch (e) { return null; }
  }
  async function searchRealPhotos(query) {
    const q = String(query || '').trim()
      .replace(/^(?:تقرير|بحث|موضوع|دراسة|مقال|عرض)\s+(?:علمي\s+)?(?:عن|حول|في|بعنوان)\s+/i, '')
      .replace(/^(?:report|research|study|essay)\s+(?:on|about|of)\s+/i, '')
      .trim();
    if (!q) return [];
    const out = [], seen = new Set();
    const push = (url, thumb, title, credit) => {
      const filePart = String(url || '').split('?')[0].split('/').pop() || '';
      if (!url || seen.has(url) || BAD_IMG_RX.test(filePart) || BAD_NAME_RX.test(filePart) || BAD_NAME_RX.test(title || '')) return;
      seen.add(url);
      out.push({ url, thumb: thumb || url, title: cleanPhotoTitle(title) || q, credit: credit || 'Wikimedia Commons' });
    };
    const isAr = /[\u0600-\u06FF]/.test(q);
    let enTitle = isAr ? '' : q, arTitle = isAr ? q : '';
    // 1. Find the exact matching Wikipedia article (skipping unrelated biography hits)
    const wpHost = isAr ? 'ar.wikipedia.org' : 'en.wikipedia.org';
    const wpProps = isAr ? 'pageimages|langlinks|description&lllang=en' : 'pageimages|description';
    const wpData = await wikiJSON(`https://${wpHost}/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=6&prop=${wpProps}&piprop=thumbnail&pithumbsize=900&format=json&origin=*`);
    const pages = Object.values((wpData && wpData.query && wpData.query.pages) || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
    const nonBio = pages.filter((p) => !BIO_DESC_RX.test(p.description || ''));
    const top = nonBio[0] || pages[0];
    if (top) {
      if (isAr) arTitle = top.title || arTitle;
      else enTitle = top.title || enTitle;
      const enL = isAr && top.langlinks && top.langlinks[0] && top.langlinks[0]['*'];
      if (enL) enTitle = enL;
      const src = top.thumbnail && top.thumbnail.source;
      if (src && (top.thumbnail.width || 900) >= 240) push(src, src, top.title, 'Wikipedia / Wikimedia Commons');
    }
    // 2. Pull curated scientific photographs directly from the matched English Wikipedia article (fast, never Cirrus-throttled)
    const fetchArticleImgs = async (host, title) => {
      if (!title) return;
      const d = await wikiJSON(`https://${host}/w/api.php?action=query&titles=${encodeURIComponent(title)}&generator=images&gimlimit=20&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=900&format=json&origin=*`);
      const ps = Object.values((d && d.query && d.query.pages) || {});
      ps.forEach((p) => {
        const ii = p.imageinfo && p.imageinfo[0];
        if (!ii || !/^image\/(jpeg|png|webp)$/i.test(ii.mime || '')) return;
        if ((ii.width || 0) < 350 || (ii.height || 0) < 220) return;
        const lic = ii.extmetadata && ii.extmetadata.LicenseShortName && ii.extmetadata.LicenseShortName.value;
        const url = ii.thumburl || ii.url;
        push(url, url, cleanPhotoTitle(p.title), lic ? `Wikimedia Commons (${lic})` : 'Wikimedia Commons');
      });
    };
    if (enTitle) await fetchArticleImgs('en.wikipedia.org', enTitle);
    if (out.length < 4 && isAr && arTitle) await fetchArticleImgs('ar.wikipedia.org', arTitle);
    // 3. Secondary non-bio article thumbnails (if still fewer than 3 photos)
    if (out.length < 3) {
      nonBio.slice(1, 4).forEach((p) => {
        const src = p.thumbnail && p.thumbnail.source;
        if (src && (p.thumbnail.width || 900) >= 280) push(src, src, p.title, 'Wikipedia / Wikimedia Commons');
      });
    }
    // 4. Fallback to Wikimedia Commons search only if article images yielded < 2
    if (out.length < 2) {
      const cq = enTitle || q;
      const cmData = await wikiJSON(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(cq)}&gsrlimit=10&prop=imageinfo&iiprop=url|mime|size|extmetadata&iiurlwidth=900&format=json&origin=*`);
      const cpages = Object.values((cmData && cmData.query && cmData.query.pages) || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
      cpages.forEach((p) => {
        const ii = p.imageinfo && p.imageinfo[0];
        if (!ii || !/^image\/(jpeg|png|webp)$/i.test(ii.mime || '')) return;
        if ((ii.width || 0) < 350 || (ii.height || 0) < 220) return;
        const lic = ii.extmetadata && ii.extmetadata.LicenseShortName && ii.extmetadata.LicenseShortName.value;
        const url = ii.thumburl || ii.url;
        push(url, url, cleanPhotoTitle(p.title), lic ? `Wikimedia Commons (${lic})` : 'Wikimedia Commons');
      });
    }
    return out.slice(0, 14);
  }
  async function fetchRemotePhoto(url) {
    const r = await fetch(url, { mode: 'cors' });
    if (!r.ok) throw new Error('fetch ' + r.status);
    const blob = await r.blob();
    if (!/^image\//.test(blob.type || '')) throw new Error('not image');
    return await putImage(blob, 1600, false);
  }
  async function autoFetchReportPhotos(r) {
    const items = await searchRealPhotos(r.title);
    if (!items.length) return 0;
    const want = Math.min(3, Math.max(1, Math.round((r.pages || 8) / 4)));
    let added = 0;
    r.photos = r.photos || [];
    for (const item of items) {
      if (added >= want) break;
      try {
        const asset = await fetchRemotePhoto(item.url);
        const n = Math.max(0, ...r.photos.map((p) => +p.id.slice(1) || 0)) + 1;
        r.photos.push({ id: 'U' + n, asset, name: item.title || 'photo.jpg', note: item.title || r.title || '', credit: item.credit || 'Wikimedia Commons' });
        added++;
      } catch (e) { /* try next photo */ }
    }
    if (added) save(r);
    return added;
  }
  function openPhotoPicker(defaultQ, onPick) {
    const host = $('#fixer');
    host.innerHTML = `<div class="fx">
      <div class="row between"><h3 class="card-t">🔍 صور علمية حقيقية (ويكيميديا)</h3><button class="btn ghost small" id="ppClose">سكّر</button></div>
      <form id="ppForm" class="row"><input id="ppQ" class="in" style="flex:1;border:1.5px solid var(--line);border-radius:10px;padding:8px 10px" value="${esc(defaultQ || '')}" placeholder="اكتب الموضوع بالعربي أو الإنكليزي…"><button class="btn acc small" type="submit">ابحث</button></form>
      <div id="ppStatus" class="muted small">جاري البحث عن صور حقيقية…</div>
      <div id="ppGrid" class="pgrid"></div>
    </div>`;
    host.hidden = false;
    const close = () => { host.hidden = true; host.innerHTML = ''; };
    $('#ppClose').onclick = close;
    host.onclick = (e) => { if (e.target === host) close(); };
    async function run(q) {
      const st = $('#ppStatus'), grid = $('#ppGrid');
      if (!q.trim()) { st.textContent = 'اكتب اسم الموضوع واضغط ابحث.'; grid.innerHTML = ''; return; }
      st.textContent = 'جاري البحث عن صور حقيقية…'; grid.innerHTML = '';
      const items = await searchRealPhotos(q);
      if (!items.length) { st.textContent = 'ما لكيت صور بهالعنوان. جرّب كلمة أقصر أو بالإنكليزي.'; return; }
      st.textContent = `لكيت ${RT.arNum(items.length)} صورة حقيقية — اضغط على أي صورة لإضافتها:`;
      grid.innerHTML = items.map((it, idx) => `<button type="button" class="pcard" data-pp="${idx}"><img src="${esc(it.thumb)}" alt="" loading="lazy"><span>${esc(it.title)}</span></button>`).join('');
      grid.querySelectorAll('[data-pp]').forEach((b) => {
        b.onclick = async () => {
          const item = items[+b.dataset.pp];
          close();
          await onPick(item);
        };
      });
    }
    $('#ppForm').onsubmit = (e) => { e.preventDefault(); run($('#ppQ').value); };
    run(defaultQ || '');
  }

  async function readMaterialFiles(files) {
    const r = S.rep;
    const imgs = files.filter((f) => /^image\//.test(f.type));
    const others = files.filter((f) => !/^image\//.test(f.type));
    let added = '';
    for (const f of others) {
      setBusy('أقرأ ' + f.name + '…');
      try {
        let txt = '';
        if (/\.docx$/i.test(f.name)) txt = await readDocx(f);
        else if (/\.pdf$/i.test(f.name)) txt = await readPdf(f);
        else txt = await f.text();
        if (txt.trim()) { added += `\n\n— من ملف: ${f.name} —\n${txt.trim()}`; r.files.push({ name: f.name }); }
        else toast('ما لكيت نص بـ ' + f.name);
      } catch (e) { toast(AI.errText(e) || ('ما كدرت أقرأ ' + f.name)); }
    }
    if (imgs.length) {
      if (!aiNeeded() || !AI.canImages()) { if (S.ai) toast('قراءة الصور مو متاحة بهالعرض.'); }
      else {
        const per = Math.max(1, Math.min(AI.maxImages() || 5, 8));
        for (let i = 0; i < imgs.length; i += per) {
          setBusy('أقرأ صور الملاحظات…', `${RT.arNum(Math.min(i + per, imgs.length))} من ${RT.arNum(imgs.length)}`);
          try {
            const blobs = await Promise.all(imgs.slice(i, i + per).map((f) => shrink(f, 1800)));
            const txt = await AI.readImages(blobs);
            if (txt.trim()) added += `\n\n— من صور الملاحظات —\n${txt.trim()}`;
          } catch (e) { toast(AI.errText(e)); break; }
        }
        r.files.push({ name: `${imgs.length} صورة ملاحظات` });
      }
    }
    setBusy(null);
    if (added) { r.materialText = (r.materialText || '') + added; save(r, ['main', 'material']); }
    render();
  }
  async function shrink(file, side) {
    const url = URL.createObjectURL(file);
    try {
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const s = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      return await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    } finally { URL.revokeObjectURL(url); }
  }
  async function readDocx(file) {
    await EXP.load('lib/pptxgen.bundle.js'); // carries JSZip
    const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
    const xml = await zip.file('word/document.xml').async('string');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    return [...doc.getElementsByTagNameNS(W, 'p')].map((p) => [...p.getElementsByTagNameNS(W, 't')].map((t) => t.textContent).join('')).filter((t) => t.trim()).join('\n');
  }
  async function readPdf(file) {
    await EXP.load('lib/pdf.min.js');
    const pdfjs = window.pdfjsLib;
    pdfjs.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const n = Math.min(pdf.numPages, 40);
    let text = '';
    for (let i = 1; i <= n; i++) {
      const pg = await pdf.getPage(i);
      const tc = await pg.getTextContent();
      text += tc.items.map((x) => x.str + (x.hasEOL ? '\n' : ' ')).join('') + '\n';
    }
    const clean = text.normalize('NFKC');
    const arabic = (clean.match(/[\u0600-\u06FF]/g) || []).length;
    const looksBroken = arabic > 50 && /[\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text) && !/ال/.test(clean.slice(0, 2000));
    if ((clean.trim().length < 80 * n || looksBroken) && S.ai && AI.canImages()) {
      // scanned or garbled: read page images instead
      const blobs = [];
      for (let i = 1; i <= Math.min(n, 12); i++) {
        const pg = await pdf.getPage(i);
        const vp = pg.getViewport({ scale: 1.6 });
        const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        blobs.push(await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85)));
      }
      const per = Math.max(1, Math.min(AI.maxImages() || 5, 6));
      let out = '';
      for (let i = 0; i < blobs.length; i += per) { setBusy('أقرأ صفحات الـ PDF…', `${RT.arNum(Math.min(i + per, blobs.length))} من ${RT.arNum(blobs.length)}`); out += (await AI.readImages(blobs.slice(i, i + per))) + '\n'; }
      return out;
    }
    return clean;
  }

  /* ---------- 2. outline ---------- */
  function paneOutline(pane) {
    const r = S.rep;
    const has = r.outline.length > 0;
    const isFmt = r.mode === 'format';
    const budget = AI.wordsBudget(r);
    const total = r.outline.reduce((n, s) => n + (+s.words || 0), 0);
    pane.innerHTML = `
      ${!has ? `<div class="card intro">
        <h3 class="card-t">${isFmt ? 'تنسيق تقرير جاهز (بدون إعادة كتابة)' : 'الخطوة الأولى: المصادر والمخطط'}</h3>
        <p>${isFmt ? 'الأداة راح ترتّب النص الي رفعته بخانة (مادة الطالب) إلى فصول وعناوين ومصادر مرقّمة بغلاف رتّبلي جاهز للتصدير فوراً.' : `الأداة تبحث بالإنترنت عن مصادر حقيقية للموضوع، وبعدين ترتّب مخطط التقرير على ${esc(RT.arNum(r.pages))} صفحة${r.structure.trim() ? ' وبالترتيب اللي كتبته' : ''}. تراجعه وتعدّل عليه قبل الكتابة.`}</p>
        ${!isFmt && !AI.canSearch() && S.ai ? '<p class="warn">البحث بالإنترنت مو متاح بهالعرض، فالمصادر راح تطلع مؤشرة بالأصفر حتى تتحقق منها.</p>' : ''}
        <button class="btn big acc" id="mkOutline">${isFmt ? 'رتّب ونسّق التقرير الجاهز فوراً' : 'ابحث عن المصادر وسوّي المخطط'}</button>
      </div>` : ''}
      ${has ? `
      <div class="card">
        <div class="row between"><h3 class="card-t">المخطط</h3><span class="muted small">${esc(RT.arNum(total))} كلمة من ${esc(RT.arNum(budget))} تقريباً</span></div>
        <ol class="ol">${r.outline.filter((s) => s.kind !== 'refs').map((s, i) => outlineRow(s, i)).join('')}</ol>
        <div class="row wrap-row"><button class="btn" id="addSec">أضف فقرة</button><button class="btn ghost" id="redoOutline">سوّي المخطط من جديد</button></div>
      </div>` : ''}
      ${(has || (r.photos || []).length) ? `
      <div class="card">
        <div class="row between"><h3 class="card-t">صور التقرير الحقيقية (${esc(RT.arNum((r.photos || []).length))})</h3><button type="button" class="btn acc small" id="olAddPhoto">🔍 أضف صورة حقيقية</button></div>
        <p class="muted small">راجع الصور قبل الكتابة؛ تكدر تحذف أي صورة ما تعجبك أو تضيف غيرها.</p>
        ${(r.photos || []).length ? `<div class="photos">${r.photos.map((p) => `<figure class="ph"><span class="pid">${esc(p.id)}</span><img src="${esc(aUrl(p.asset))}" alt=""><input data-olpnote="${esc(p.id)}" value="${esc(p.note || '')}" placeholder="وصف الصورة"><button class="x" data-olpdel="${esc(p.id)}" aria-label="احذف الصورة">×</button></figure>`).join('')}</div>` : '<p class="muted small">ماكو صور بعد. اضغط «أضف صورة حقيقية» إذا تريد.</p>'}
      </div>` : ''}
      <div class="card">
        <div class="row between"><h3 class="card-t">المصادر</h3><span class="muted small">${esc(RT.arNum(r.sources.filter((s) => s.verified).length))} موثّق من ${esc(RT.arNum(r.sources.length))}</span></div>
        <p class="muted small">الأخضر لكيته الأداة بالبحث فعلاً. الأصفر مو موثّق: افتحه وتأكد، أو اضغط «تحقّق»، وإلا احذفه. الأصفر يطلع مؤشر بالملف حتى تراجعه.</p>
        <div class="srcs">${r.sources.map(srcRow).join('') || '<p class="empty small">المصادر تطلع هنا بعد البحث.</p>'}</div>
        <details class="add-src"><summary>أضف مصدر بنفسك</summary>
          <label class="fld"><span>المصدر بصيغة APA</span><textarea id="newApa" rows="2"></textarea></label>
          <label class="fld"><span>الرابط (اختياري)</span><input id="newUrl" dir="ltr" inputmode="url"></label>
          <button class="btn" id="addSrc">أضف</button>
        </details>
      </div>
      ${has ? '<div class="bar"><button class="btn big acc" id="writeAll">اكتب التقرير كامل ‹</button></div>' : ''}`;
    const mk = $('#mkOutline'); if (mk) mk.onclick = runOutline;
    const olp = $('#olAddPhoto');
    if (olp) olp.onclick = () => openPhotoPicker(r.title || '', async (item) => {
      setBusy('أنزّل الصورة وأحفظها…');
      try {
        const asset = await fetchRemotePhoto(item.url);
        const n = Math.max(0, ...(r.photos || []).map((p) => +p.id.slice(1) || 0)) + 1;
        r.photos = r.photos || [];
        r.photos.push({ id: 'U' + n, asset, name: item.title || 'photo.jpg', note: item.title || r.title || '', credit: item.credit || 'Wikimedia Commons' });
        save(r); toast('انضافت الصورة. تكدر تكتب رمزها (مثل U' + n + ') بالفقرة الي تريدها.');
      } catch (e) { toast('ما كدرت أنزّل هاي الصورة.'); }
      setBusy(null); render();
    });
    $$('[data-olpnote]').forEach((i) => i.addEventListener('input', () => { const p = (r.photos || []).find((x) => x.id === i.dataset.olpnote); if (p) { p.note = i.value; save(r); } }));
    $$('[data-olpdel]').forEach((b) => (b.onclick = () => { r.photos = (r.photos || []).filter((x) => x.id !== b.dataset.olpdel); (r.outline || []).forEach((s) => { if (s.photos) s.photos = s.photos.filter((x) => x !== b.dataset.olpdel); }); save(r); render(); }));
    const redo = $('#redoOutline'); if (redo) redo.onclick = () => confirmBox('تسوّي المخطط من جديد؟ الكتابة الحالية تبقى بس ممكن ما تطابق المخطط الجديد.', runOutline);
    const add = $('#addSec'); if (add) add.onclick = () => {
      const id = 's' + uid();
      r.outline.splice(r.outline.filter((s) => s.kind !== 'refs').length, 0, { id, title: 'فقرة جديدة', brief: '', subs: [], words: 250, sources: [], photos: [], figure: '' });
      save(r); render();
    };
    $$('[data-o]').forEach((e) => e.addEventListener('input', () => {
      const s = r.outline.find((x) => x.id === e.dataset.id); if (!s) return;
      const k = e.dataset.o;
      if (k === 'words') s.words = Math.max(50, parseInt(e.value, 10) || 0);
      else if (k === 'subs') s.subs = e.value.split('\n').map((x) => x.trim()).filter(Boolean);
      else if (k === 'photosTxt') s.photos = e.value.split(/[\s,،]+/).map((x) => x.trim().toUpperCase()).filter((x) => (r.photos || []).some((p) => p.id === x));
      else s[k] = e.value;
      save(r);
    }));
    $$('[data-mv]').forEach((b) => b.onclick = () => {
      const i = r.outline.findIndex((x) => x.id === b.dataset.id), j = i + (+b.dataset.mv);
      if (j < 0 || j >= r.outline.filter((s) => s.kind !== 'refs').length) return;
      [r.outline[i], r.outline[j]] = [r.outline[j], r.outline[i]]; save(r); render();
    });
    $$('[data-odel]').forEach((b) => b.onclick = () => confirmBox('تحذف هاي الفقرة من المخطط؟', () => {
      r.outline = r.outline.filter((x) => x.id !== b.dataset.odel); delete r.sections[b.dataset.odel]; save(r, ['main', 'sec:' + b.dataset.odel]); render();
    }));
    $$('[data-sv]').forEach((b) => b.onclick = () => { const s = r.sources.find((x) => x.id === b.dataset.sv); s.verified = !s.verified; s.how = s.verified ? 'manual' : s.how; save(r); render(); });
    $$('[data-sdel]').forEach((b) => b.onclick = () => { r.sources = r.sources.filter((x) => x.id !== b.dataset.sdel); save(r); render(); });
    $$('[data-schk]').forEach((b) => b.onclick = () => checkOne(b.dataset.schk));
    const as = $('#addSrc'); if (as) as.onclick = () => {
      const apa = $('#newApa').value.trim(); if (!apa) return;
      r.sources.push({ id: nextSourceId(r), apa, url: safeLink($('#newUrl').value.trim()), verified: false, how: 'hand', keep: true });
      save(r); render();
    };
    const wa = $('#writeAll'); if (wa) wa.onclick = () => { S.tab = 'write'; render(); writeAll(); };
  }
  function outlineRow(s, i) {
    const r = S.rep;
    const photos = (r.photos || []).length ? `<label class="fld"><span>صور الطالب لهالفقرة</span><input data-o="photosTxt" data-id="${esc(s.id)}" value="${esc((s.photos || []).join(', '))}" placeholder="مثلاً U1" dir="ltr"></label>` : '';
    return `<li class="orow">
      <div class="row between"><span class="onum">${esc(RT.arNum(i + 1))}</span><div class="row"><button class="ib" data-mv="-1" data-id="${esc(s.id)}" aria-label="لفوك">▲</button><button class="ib" data-mv="1" data-id="${esc(s.id)}" aria-label="لجوه">▼</button><button class="ib danger" data-odel="${esc(s.id)}" aria-label="احذف">×</button></div></div>
      <label class="fld"><span>العنوان</span><input data-o="title" data-id="${esc(s.id)}" value="${esc(s.title)}"></label>
      <label class="fld"><span>شنو تغطي</span><textarea data-o="brief" data-id="${esc(s.id)}" rows="2">${esc(s.brief || '')}</textarea></label>
      <details><summary>تفاصيل: عناوين فرعية، طول، مخطط توضيحي</summary>
        <label class="fld"><span>العناوين الفرعية (كل واحد بسطر)</span><textarea data-o="subs" data-id="${esc(s.id)}" rows="3">${esc((s.subs || []).join('\n'))}</textarea></label>
        <div class="grid2"><label class="fld"><span>عدد الكلمات</span><input data-o="words" data-id="${esc(s.id)}" type="number" inputmode="numeric" value="${esc(String(s.words || 250))}"></label>
        <label class="fld"><span>مخطط توضيحي (فارغ = بدون)</span><input data-o="figure" data-id="${esc(s.id)}" value="${esc(s.figure || '')}" placeholder="مثلاً: أجزاء آلة الشحن"></label></div>
        ${photos}
      </details></li>`;
  }
  function srcRow(s) {
    const link = safeLink(s.url);
    return `<div class="src ${s.verified ? 'ok' : 'unv'}">
      <div class="src-h"><span class="chip ${s.verified ? 'ok' : 'yl'}">${s.verified ? (s.how === 'manual' ? 'تأكدت منه' : 'موثّق بالبحث') : 'غير موثّق'}</span><span class="muted small">${esc(s.id)}${s.fromStudent ? ' · من الطالب' : ''}</span></div>
      <p class="apa" dir="auto">${esc(s.apa)}</p>
      ${s.use ? `<p class="muted small">${esc(s.use)}</p>` : ''}
      ${s.note ? `<p class="muted small">${esc(s.note)}</p>` : ''}
      <div class="row wrap-row">${link ? `<a class="btn ghost small" href="${esc(link)}" target="_blank" rel="noopener">افتح المصدر</a>` : ''}
        ${!s.verified ? `<button class="btn ghost small" data-schk="${esc(s.id)}">تحقّق</button>` : ''}
        <button class="btn ghost small" data-sv="${esc(s.id)}">${s.verified ? 'رجّعه غير موثّق' : 'تأكدت منه بنفسي'}</button>
        <button class="btn ghost small danger" data-sdel="${esc(s.id)}">احذف</button></div>
    </div>`;
  }

  async function runOutline() {
    const r = S.rep;
    if (!aiNeeded()) return;
    if (!r.title.trim()) { toast('اكتب عنوان التقرير أول.'); S.tab = 'info'; render(); return; }
    if (r.mode === 'format') {
      if (!String(r.materialText || '').trim()) { toast('ارفع ملف التقرير أو الصق النص الجاهز بخانة «مادة الطالب» أولاً.'); S.tab = 'info'; render(); return; }
      const c = new AbortController(); ctl.abort = c;
      setBusy('أرتّب وأنسّق التقرير الجاهز…', 'نحافظ على نص الطالب ونضبط الفصول والمصادر');
      try {
        const res = await AI.formatReport(r, { signal: c.signal });
        if (!res.sections.length) throw { code: 'invalid_json' };
        if (!r.title.trim() && res.title) r.title = res.title;
        r.sources = (res.sources || []).map((s, i) => ({
          id: 'S' + (i + 1), apa: String(s.apa || s.ieee || s.foot || ''), ieee: String(s.ieee || ''), foot: String(s.foot || ''),
          intext: String(s.intext || ''), url: safeLink(s.url), doi: String(s.doi || ''), year: String(s.year || ''),
          type: String(s.type || ''), lang: s.lang === 'en' ? 'en' : 'ar', verified: true, how: 'manual', fromStudent: true,
        }));
        r.outline = []; r.sections = {};
        const saveParts = ['main'];
        res.sections.forEach((sec, idx) => {
          const id = 's' + uid();
          const phIds = idx === 1 && (r.photos || []).length ? r.photos.map((p) => p.id) : [];
          r.outline.push({ id, title: sec.title, brief: sec.brief, subs: [], words: secWords(sec.body), sources: r.sources.map((x) => x.id), photos: phIds, figure: '', equations: 0, examples: 0, newPage: false, kind: 'chapter' });
          r.sections[id] = Object.assign({ at: Date.now() }, sec.body);
          saveParts.push('sec:' + id);
        });
        r.outline.push({ id: 'refs', title: r.lang === 'en' ? 'References' : 'المصادر', kind: 'refs' });
        r.status = 'done';
        save(r, saveParts);
        S.tab = 'out';
        toast('✓ ترتّب التقرير الجاهز وصار جاهز للتنزيل Word وPDF!');
      } catch (e) {
        if (e.code !== 'cancelled') toast(AI.errText(e));
      } finally { setBusy(null); ctl.abort = null; render(); }
      return;
    }
    const c = new AbortController(); ctl.abort = c;
    try {
      // 1. sources
      setBusy('أدوّر مصادر حقيقية بالإنترنت…', 'هاي الخطوة تاخذ دقيقة أو دقيقتين');
      let got = { list: [], found: [] };
      try { got = await AI.findSources(r, { signal: c.signal }); }
      catch (e) { if (e.code === 'cancelled') throw e; toast('البحث عن المصادر ما نجح: ' + AI.errText(e)); }
      const keep = r.sources.filter((s) => s.how === 'hand' || (s.verified && s.how === 'manual'));
      const fresh = (got.list || []).filter((s) => s && s.apa).map((s) => ({
        apa: String(s.apa), ieee: String(s.ieee || ''), foot: String(s.foot || ''), intext: String(s.intext || ''), url: safeLink(s.url), doi: String(s.doi || ''), year: String(s.year || ''), type: String(s.type || ''), lang: s.lang === 'en' ? 'en' : 'ar', use: String(s.use || ''), fromStudent: !!s.student,
      }));
      r.sources = keep;
      fresh.forEach((s) => {
        if (r.sources.some((x) => normURL(x.url) && normURL(x.url) === normURL(s.url))) return;
        s.id = nextSourceId(r); s.verified = verifyAgainst(s, got.found || []); s.how = s.verified ? 'search' : 'model';
        r.sources.push(s);
      });
      save(r);
      // 1.5 auto real photos if none were uploaded
      if (r.autoPhotos !== false && (!r.photos || !r.photos.length) && r.title && r.title.trim()) {
        setBusy('أدوّر صور علمية حقيقية للموضوع…', 'من ويكيبيديا وويكيميديا كومنز');
        try { await autoFetchReportPhotos(r); } catch (e) { /* optional */ }
      }
      // 2. outline
      setBusy('أرتّب المخطط…', 'أوزّع الكلمات على الفقرات حسب عدد الصفحات');
      const photos = r.photos || [];
      const secs = await AI.outline(r, photos, { signal: c.signal });
      if (!secs.length) throw { code: 'invalid_json' };
      const old = r.outline;
      r.outline = secs.map((s, i) => ({
        id: (old[i] && old[i].kind !== 'refs' ? old[i].id : 's' + uid()), title: String(s.title || ''), brief: String(s.brief || ''), subs: (s.subs || []).map(String).slice(0, 6),
        words: Math.max(150, parseInt(s.words, 10) || 250), sources: (s.sources || []).map(String), photos: (s.photos || []).map(String).filter((p) => photos.some((x) => x.id === p)), figure: String(s.figure || ''),
        equations: Math.max(0, Math.min(6, parseInt(s.equations, 10) || 0)), examples: Math.max(0, Math.min(3, parseInt(s.examples, 10) || 0)),
        newPage: false, kind: 'chapter',
      }));
      // guarantee real scientific photos are placed into body sections even if outline omitted them
      if (photos.length && !r.outline.some((s) => (s.photos || []).length)) {
        const bodyIdx = r.outline.length > 2 ? r.outline.slice(1, -1).map((_, k) => k + 1) : r.outline.map((_, k) => k);
        photos.slice(0, Math.min(3, bodyIdx.length)).forEach((ph, k) => {
          const target = r.outline[bodyIdx[Math.floor((k * bodyIdx.length) / Math.min(photos.length, bodyIdx.length))]];
          if (target) target.photos = [...(target.photos || []), ph.id];
        });
      }
      r.outline.push({ id: 'refs', title: r.lang === 'en' ? 'References' : 'المصادر', kind: 'refs' });
      r.status = 'outline';
      save(r);
      toast('المخطط جاهز. راجعه وعدّل اللي تريده.');
    } catch (e) {
      if (e.code !== 'cancelled') toast(AI.errText(e));
    } finally { setBusy(null); ctl.abort = null; render(); }
  }

  async function checkOne(id) {
    const r = S.rep; const s = r.sources.find((x) => x.id === id); if (!s || !aiNeeded()) return;
    setBusy('أتحقق من المصدر بالإنترنت…');
    try {
      const { v, found } = await AI.checkSource(r, s);
      if (v.found) {
        const cand = { url: safeLink(v.url), doi: v.doi || '' };
        if (verifyAgainst(cand, found)) {
          s.apa = String(v.apa || s.apa); if (v.ieee) s.ieee = String(v.ieee); s.intext = String(v.intext || s.intext); s.url = cand.url || s.url; s.doi = cand.doi || s.doi; s.verified = true; s.how = 'search'; s.note = v.note ? String(v.note) : '';
          toast('لكيته، وصار موثّق.');
        } else { s.note = 'لكى نتيجة بس ما كدرت أطابق الرابط، فخليته غير موثّق. افتحه وتأكد.'; toast('ما تأكدت منه. خليته أصفر.'); }
      } else { s.note = 'ما لكيت هذا المصدر بالبحث. الأفضل تحذفه أو تتأكد منه بنفسك.'; toast('ما لكيته بالبحث.'); }
      save(r);
    } catch (e) { toast(AI.errText(e)); }
    setBusy(null); render();
  }

  /* ---------- 3. write ---------- */
  const job = { running: false, state: {} };
  function paneWrite(pane) {
    const r = S.rep;
    const secs = r.outline.filter((s) => s.kind !== 'refs');
    if (!secs.length) { pane.innerHTML = '<div class="card"><p>سوّي المخطط أول من تبويب «المخطط».</p></div>'; return; }
    const done = secs.filter((s) => r.sections[s.id] && (r.sections[s.id].blocks || []).length).length;
    pane.innerHTML = `
      <div class="card">
        <div class="row between"><h3 class="card-t">الكتابة</h3><span class="muted small">${esc(RT.arNum(done))} من ${esc(RT.arNum(secs.length))} ${isBkR(r) ? 'أجزاء' : 'فقرات'} مكتوبة</span></div>
        <div class="prog"><i style="width:${Math.round(100 * done / secs.length)}%"></i></div>
        <div class="row wrap-row">${job.running ? '<button class="btn danger" id="stopAll">وقّف الكتابة</button>' : `<button class="btn acc" id="writeMissing">${done ? (isBkR(r) ? 'اكتب الأجزاء الناقصة' : 'اكتب الفقرات الناقصة') : (isBkR(r) ? 'اكتب الملزمة كاملة' : 'اكتب التقرير كامل')}</button>`}
          ${done && !job.running ? '<button class="btn ghost" id="rewriteAll">أعد كتابة الكل</button>' : ''}</div>
      </div>
      ${secs.map((s, i) => secCard(s, i)).join('')}
      ${done === secs.length ? '<div class="bar"><button class="btn big acc" id="toOut">التالي: الإخراج ‹</button></div>' : ''}`;
    const wm = $('#writeMissing'); if (wm) wm.onclick = () => writeAll(false);
    const ra = $('#rewriteAll'); if (ra) ra.onclick = () => confirmBox('تعيد كتابة كل الفقرات؟ الكتابة الحالية تنمسح.', () => writeAll(true));
    const sa = $('#stopAll'); if (sa) sa.onclick = () => { job.stop = true; if (ctl.abort) ctl.abort.abort(); Object.values(job.ctrls || {}).forEach((x) => x.abort()); };
    const to = $('#toOut'); if (to) to.onclick = () => { S.tab = 'out'; render(); window.scrollTo(0, 0); };
    $$('[data-rw]').forEach((b) => b.onclick = () => writeOne(+b.dataset.rw));
    $$('[data-ed]').forEach((b) => b.onclick = () => {
      const i = +b.dataset.ed; const ta = $(`[data-edtxt="${i}"]`);
      if (!ta.value.trim()) { toast('اكتب شنو تريد يتعدل.'); return; }
      editOne(i, ta.value.trim());
    });
    $$('[data-quick]').forEach((b) => b.onclick = () => { const [i, k] = b.dataset.quick.split('|'); editOne(+i, k); });
    $$('[data-figup]').forEach((inp) => inp.onchange = () => figUpload(inp));
    $$('[data-figdraw]').forEach((b) => b.onclick = () => figDraw(b.dataset.figdraw));
    $$('[data-figreal]').forEach((b) => b.onclick = () => {
      const [sid, k] = b.dataset.figreal.split('|');
      const blk = r.sections[sid] && r.sections[sid].blocks[+k];
      const sec = r.outline.find((x) => x.id === sid);
      const q = (blk && blk.caption) || (sec && sec.title) || r.title || '';
      openPhotoPicker(q, async (item) => {
        setBusy('أنزّل الصورة وأبدّل الشكل…');
        try {
          blk.asset = await fetchRemotePhoto(item.url);
          delete blk.svg;
          if (!blk.caption) blk.caption = item.title;
          blk.credit = item.credit || 'Wikimedia Commons';
          saveSec(sid); toast('تبدّل الشكل بصورة حقيقية.');
        } catch (e) { toast('ما كدرت أنزّل هاي الصورة، جرّب غيرها.'); }
        setBusy(null); render();
      });
    });
    $$('[data-figdel]').forEach((b) => b.onclick = () => figDel(b.dataset.figdel));
    $$('[data-figcap]').forEach((inp) => inp.addEventListener('input', () => { const [sid, k] = inp.dataset.figcap.split('|'); const b = r.sections[sid].blocks[+k]; b.caption = inp.value; saveSec(sid); }));
    $$('[data-figcredit]').forEach((inp) => inp.addEventListener('input', () => { const [sid, k] = inp.dataset.figcredit.split('|'); const b = r.sections[sid].blocks[+k]; b.credit = inp.value; saveSec(sid); }));
    $$('[data-addfig]').forEach((inp) => inp.onchange = () => figAdd(inp));
    $$('[data-addrealfig]').forEach((b) => b.onclick = () => {
      const sid = b.dataset.addrealfig;
      const sec = r.outline.find((x) => x.id === sid);
      const q = (r.title ? r.title + ' ' : '') + ((sec && sec.title) || '');
      openPhotoPicker(r.title || (sec && sec.title) || '', async (item) => {
        setBusy('أنزّل الصورة وأضيفها للفقرة…');
        try {
          const asset = await fetchRemotePhoto(item.url);
          const blocks = r.sections[sid].blocks;
          const at = Math.min(blocks.length, Math.max(1, blocks.findIndex((x) => x.t === 'p') + 1));
          blocks.splice(at, 0, { t: 'fig', ref: 'X', asset, caption: item.title || r.title || '', credit: item.credit || 'Wikimedia Commons' });
          saveSec(sid); toast('انضافت الصورة الحقيقية للفقرة.');
        } catch (e) { toast('ما كدرت أنزّل هاي الصورة، جرّب غيرها.'); }
        setBusy(null); render();
      });
    });
    $$('[data-pcheck]').forEach((b) => b.onclick = () => mathJob(b.dataset.pcheck, 'check'));
    $$('[data-pfix]').forEach((b) => b.onclick = () => mathJob(b.dataset.pfix, 'fix'));
    $$('[data-efix]').forEach((b) => b.onclick = () => mathJob(b.dataset.efix, 'efix'));
  }
  function secCard(s, i) {
    const r = S.rep;
    const body = r.sections[s.id];
    const st = job.state[s.id];
    const has = body && (body.blocks || []).length;
    const wc = has ? secWords(body) : 0;
    const status = st && st.status === 'run' ? `<span class="chip run">${st.note ? esc(st.note) : st.chars ? 'يكتب… ' + RT.arNum(st.chars) + ' حرف' : 'يفكر…'}</span>`
      : st && st.status === 'wait' ? '<span class="chip">بالانتظار</span>'
        : st && st.status === 'err' ? `<span class="chip bad">${esc(st.msg || 'خطأ')}</span>`
          : has ? `<span class="chip ok">${esc(RT.arNum(wc))} كلمة</span>` : '<span class="chip">ما انكتبت</span>';
    const figs = has ? body.blocks.map((b, k) => (b.t === 'fig' ? figEditor(s, b, k) : b.t === 'prob' ? probEditor(s, b, k) : b.t === 'eq' ? eqEditor(s, b, k) : '')).join('') : '';
    const busy = st && (st.status === 'run' || st.status === 'wait');
    return `<article class="card sec" id="sec-${esc(s.id)}">
      <div class="row between"><h3 class="card-t">${esc(RT.arNum(i + 1))}. ${esc(s.title)}</h3>${status}</div>
      ${has ? `<details class="prev"><summary>${isBkR(r) ? 'اقرأ الدرس' : 'اقرأ الفقرة'}</summary><div class="prose" dir="${r.lang === 'en' ? 'ltr' : 'rtl'}">${proseHTML(body, s.id)}</div></details>` : ''}
      ${figs}
      ${has && !busy ? `
        <div class="quick">${['طوّلها', 'قصّرها', 'بسّط الأسلوب', 'أضف أمثلة'].map((k) => `<button class="btn ghost small" data-quick="${i}|${esc(k)}">${esc(k)}</button>`).join('')}</div>
        <label class="fld"><span>تعديل بكلامك</span><textarea data-edtxt="${i}" rows="2" placeholder="${isBkR(r) ? 'مثلاً: أضف سؤالين تعليل وخلي الشرح أبسط' : 'مثلاً: أضف فقرة عن تجارب الدول المجاورة'}"></textarea></label>
        <div class="row wrap-row"><button class="btn" data-ed="${i}">عدّل</button><button class="btn ghost" data-rw="${i}">أعد كتابتها</button>
          <label class="btn ghost"><input type="file" accept="image/*" data-addfig="${esc(s.id)}" hidden>أضف صورة</label>
          <button class="btn acc small" type="button" data-addrealfig="${esc(s.id)}">🔍 جيب صورة حقيقية</button></div>` : ''}
      ${!has && !busy ? `<button class="btn" data-rw="${i}">اكتب هاي الفقرة</button>` : ''}
    </article>`;
  }
  function probEditor(s, b, k) {
    const ix = RT.eqIndex(S.rep);
    const key = `${s.id}|${k}`;
    const ok = RT.probOK(b);
    const c = b.check || {};
    const stale = b.check && !RT.checkFresh(b);
    const msg = ok ? 'الحل متحقق منه: الحاسبة أعادت كل خطوة بوحداتها، وحل ثاني مستقل طلع نفس الجواب.'
      : !b.check || stale ? 'ما انفحص بعد.' : 'ما تأكدت من الحل، ويطلع بالأصفر بالملفات.';
    const list = [...(c.errs || []), ...(c.warns || [])].slice(0, 6);
    return `<div class="chk-box ${ok ? 'ok' : 'warn'}">
      <div class="row between"><b>مثال (${esc(RT.arNum(ix.prob.get(b) || 0))}) ${esc(RT.plain(b.title || ''))}</b><span class="chip ${ok ? 'ok' : 'bad'}">${ok ? '✓ مضبوط' : '! يحتاج نظرة'}</span></div>
      <p class="small">${esc(msg)}</p>
      ${!ok && list.length ? `<ul class="small">${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div class="row wrap-row"><button class="btn ghost small" data-pcheck="${esc(key)}">افحص الحل</button>${!ok ? `<button class="btn ghost small" data-pfix="${esc(key)}">صلّح المسألة</button>` : ''}</div>
    </div>`;
  }
  function eqEditor(s, b, k) {
    const bad = (b.check && b.check.state === 'bad') || (MX.ready() && MX.hasError(b.tex, true));
    if (!bad) return '';
    const key = `${s.id}|${k}`;
    return `<div class="chk-box warn"><div class="row between"><b>معادلة (${esc(RT.arNum(RT.eqIndex(S.rep).eqb.get(b) || 0))})</b><span class="chip bad">! يحتاج نظرة</span></div>
      <p class="small">${esc((b.check && b.check.issue) || 'المعادلة ما انرسمت صح.')}</p>
      <div class="row wrap-row"><button class="btn ghost small" data-efix="${esc(key)}">صلّح المعادلة</button></div></div>`;
  }
  function figEditor(s, b, k) {
    const url = figURL(s.id, b);
    const key = `${s.id}|${k}`;
    return `<div class="figed">
      ${url ? `<img src="${esc(url)}" alt="">` : `<div class="figph">${b.ref === 'D' ? 'مخطط توضيحي ما انرسم بعد' : 'صورة ناقصة'}</div>`}
      ${b.svg && b.dcheck ? (b.dcheck.ok ? '<p class="small ok-t">✓ راجعت الرسم: الأجزاء والتسميات والأرقام تطابق الوصف.</p>' : `<p class="small warn">! بالرسم ملاحظات: ${esc((b.dcheck.errors || []).slice(0, 3).join('، '))}. اضغط «ارسم مخطط ثاني».</p>`) : ''}
      <label class="fld"><span>عنوان الشكل</span><input data-figcap="${esc(key)}" value="${esc(b.caption || '')}"></label>
      <label class="fld"><span>المصدر أو الترخيص (اختياري)</span><input data-figcredit="${esc(key)}" value="${esc(b.credit || '')}" placeholder="مثلاً: Wikimedia Commons, CC BY-SA"></label>
      <div class="row wrap-row"><label class="btn ghost small"><input type="file" accept="image/*" data-figup="${esc(key)}" hidden>بدّلها بصورة</label>
        <button class="btn acc small" type="button" data-figreal="${esc(key)}">🔍 صورة حقيقية</button>
        <button class="btn ghost small" data-figdraw="${esc(key)}">${b.svg ? 'ارسم مخطط ثاني' : 'ارسم مخطط'}</button>
        <button class="btn ghost small danger" data-figdel="${esc(key)}">شيل الشكل</button></div>
    </div>`;
  }
  function proseHTML(body, sid) {
    const r = S.rep;
    const ix = RT.eqIndex(r);
    return RT.expandBlocks(body.blocks || []).map((b) => {
      const bp = isBkR(r) && bkProse(b); if (bp) return bp;
      if (b.t === 'h') return `<h4>${RT.rich(b.text)}</h4>`;
      if (b.t === 'p') return `<p>${RT.textHTML(r, b.text, sid)}</p>`;
      if (b.t === 'ul' || b.t === 'ol') return `<${b.t}>${b.items.map((x) => `<li>${RT.textHTML(r, x, sid)}</li>`).join('')}</${b.t}>`;
      if (b.t === 'ph') return `<div class="phbox"><b>يكتبها الطالب:</b> ${RT.rich(b.text)}</div>`;
      if (b.t === 'eq') return RT.eqHTML(r, b, ix.eqb.get(b));
      if (b.t === 'prob') return `<div class="pbwrap">${RT.probParts(r, b, ix.prob.get(b), sid).map((x) => x.html).join('')}</div>`;
      if (b.t === 'table') return `<div class="tscroll"><table><thead><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((rw) => `<tr>${rw.map((c) => `<td>${RT.textHTML(r, c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="muted small">${esc(b.caption)}</p>`;
      return '';
    }).join('');
  }
  // black-and-white booklets: diagram colours become greys of the same lightness
  function graySVG(svg) {
    const g = (r, gg, b) => { const y = Math.round(0.299 * r + 0.587 * gg + 0.114 * b); const h = y.toString(16).padStart(2, '0'); return '#' + h + h + h; };
    return String(svg).replace(/#([0-9a-f]{6})\b/gi, (m, x) => g(parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16)))
      .replace(/#([0-9a-f]{3})\b/gi, (m, x) => g(parseInt(x[0] + x[0], 16), parseInt(x[1] + x[1], 16), parseInt(x[2] + x[2], 16)));
  }
  function figURL(sid, b) {
    if (b.asset) return aUrl(b.asset);
    if (b.svg) return svgURL(isBkR(S.rep) && S.rep.bw ? graySVG(b.svg) : b.svg);
    if (/^U\d+$/.test(b.ref || '')) { const p = (S.rep.photos || []).find((x) => x.id === b.ref); return p ? aUrl(p.asset) : ''; }
    return '';
  }

  async function figUpload(inp) {
    const [sid, k] = inp.dataset.figup.split('|'); const file = inp.files[0]; if (!file) return;
    setBusy('أرفع الصورة…');
    try { const b = S.rep.sections[sid].blocks[+k]; b.asset = await putImage(file, 1600, false); delete b.svg; saveSec(sid); } catch (e) { toast('ما انرفعت الصورة.'); }
    setBusy(null); render();
  }
  async function figAdd(inp) {
    const sid = inp.dataset.addfig; const file = inp.files[0]; if (!file) return;
    setBusy('أرفع الصورة…');
    try {
      const asset = await putImage(file, 1600, false);
      const blocks = S.rep.sections[sid].blocks;
      const at = Math.min(blocks.length, Math.max(1, blocks.findIndex((b) => b.t === 'p') + 1));
      blocks.splice(at, 0, { t: 'fig', ref: 'X', asset, caption: '' });
      saveSec(sid);
      toast('انضافت الصورة. اكتب عنوانها تحتها.');
    } catch (e) { toast('ما انرفعت الصورة.'); }
    setBusy(null); render();
  }
  async function figDraw(key) {
    const [sid, k] = key.split('|'); const r = S.rep; const b = r.sections[sid].blocks[+k];
    const sec = r.outline.find((x) => x.id === sid);
    if (!aiNeeded()) return;
    setBusy('أرسم المخطط…', 'دقيقة تقريباً');
    try { await drawFor(sec, b); saveSec(sid); } catch (e) { toast(AI.errText(e)); }
    setBusy(null); render();
  }
  // detect overlapping boxes/labels or clipped text inside generated SVGs
  function svgOverlapCheck(svgStr) {
    const errs = [];
    try {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'position:fixed;left:-10000px;top:0;width:840px;height:480px;visibility:hidden;pointer-events:none';
      wrap.innerHTML = svgStr;
      document.body.appendChild(wrap);
      const svg = wrap.querySelector('svg');
      if (svg) {
        const vb = (svg.getAttribute('viewBox') || '0 0 840 480').trim().split(/[\s,]+/).map(Number);
        const vw = vb[2] || 840, vh = vb[3] || 480;
        const rects = [...svg.querySelectorAll('rect')].map((r) => {
          const b = r.getBBox();
          return (b.width > 12 && b.height > 12 && b.width < vw * 0.85 && b.height < vh * 0.85) ? b : null;
        }).filter(Boolean);
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i], b = rects[j];
            const ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
            const oy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
            if (ox > 3 && oy > 3 && !(a.x <= b.x && a.y <= b.y && a.x + a.width >= b.x + b.width && a.y + a.height >= b.y + b.height) && !(b.x <= a.x && b.y <= a.y && b.x + b.width >= a.x + a.width && b.y + b.height >= a.y + a.height)) {
              errs.push('Two boxes overlap or touch — add at least 26px gap between all boxes');
              break;
            }
          }
          if (errs.length) break;
        }
        const texts = [...svg.querySelectorAll('text')].map((t) => ({ t: (t.textContent || '').trim(), b: t.getBBox() })).filter((x) => x.t && x.b.width > 0);
        for (let i = 0; i < texts.length; i++) {
          const x = texts[i];
          if (x.b.x < 4 || x.b.x + x.b.width > vw - 4 || x.b.y < 4 || x.b.y + x.b.height > vh - 4) {
            errs.push(`Label "${x.t.slice(0, 18)}" is clipped near canvas edge — reduce font-size or widen margin`);
            break;
          }
          for (let j = i + 1; j < texts.length; j++) {
            const y = texts[j];
            const ox = Math.min(x.b.x + x.b.width, y.b.x + y.b.width) - Math.max(x.b.x, y.b.x);
            const oy = Math.min(x.b.y + x.b.height, y.b.y + y.b.height) - Math.max(x.b.y, y.b.y);
            if (ox > 4 && oy > 4) { errs.push(`Labels "${x.t.slice(0, 14)}" and "${y.t.slice(0, 14)}" overlap — space boxes wider and shorten labels`); break; }
          }
        }
      }
      wrap.remove();
    } catch (e) { /* skip if DOM unavailable */ }
    return errs;
  }
  async function drawFor(sec, b, o) {
    await fontCSS();
    const idea = b.idea || sec.figure || b.caption || sec.title;
    let svg = cleanSVG(await AI.diagram(S.rep, idea, b.caption, o));
    if (!svg) throw { code: 'invalid_json' };
    // geometric overlap/clipping check for ALL diagrams (redraw once if boxes or Arabic labels collide)
    if (!(o && o.fix)) {
      const geoErrs = svgOverlapCheck(svg);
      if (geoErrs.length) {
        const svg2 = cleanSVG(await AI.diagram(S.rep, idea, b.caption, { fix: geoErrs.join('; ') }));
        if (svg2 && svgOverlapCheck(svg2).length <= geoErrs.length) svg = svg2;
      }
    }
    b.svg = svg; delete b.asset; if (!/^U\d+$/.test(b.ref)) b.ref = 'D';
    delete b.dcheck;
    // engineering/science: look at the picture and redraw once if it is wrong
    if (AI.isTech(S.rep) && AI.canImages()) {
      try {
        let res = await diagramCheck(b, idea);
        if (!res.ok && !(o && o.fix)) {
          const svg2 = cleanSVG(await AI.diagram(S.rep, idea, b.caption, { fix: res.errors.join('; ') }));
          if (svg2) { b.svg = svg2; res = await diagramCheck(b, idea); }
        }
        b.dcheck = { ok: res.ok, errors: res.errors, at: Date.now() };
      } catch (e) { /* the drawing stays; no check result */ }
    }
  }
  async function diagramCheck(b, idea) {
    const im = await EXP.rasterize(svgURL(b.svg), 1200, 'png');
    const blob = new Blob([im.bytes], { type: 'image/png' });
    return await AI.checkDiagram(S.rep, idea, blob);
  }
  function figDel(key) {
    const [sid, k] = key.split('|');
    S.rep.sections[sid].blocks.splice(+k, 1); saveSec(sid); render();
  }

  /* ---------- equations and worked examples: calculator + independent solution ---------- */
  // {{E1}} references inside a section's texts → another id
  function renameRefs(blocks, from, to) {
    const rx = new RegExp('\\{\\{\\s*' + from.replace(/[^\w-]/g, '') + '\\s*\\}\\}', 'g');
    const f = (t) => String(t || '').replace(rx, '{{' + to + '}}');
    blocks.forEach((b) => {
      if (b.text != null) b.text = f(b.text);
      if (b.items) b.items = b.items.map(f);
      if (b.rows) b.rows = b.rows.map((rw) => rw.map(f));
      if (b.t === 'prob') { (b.steps || []).forEach((st) => { st.text = f(st.text); }); b.note = f(b.note); }
    });
  }
  // equation ids unique in the whole report, so a later section can point to an earlier equation
  function uniqEqIds(r, sid, blocks) {
    const taken = new Set();
    r.outline.forEach((o) => { if (o.id === sid) return; ((r.sections[o.id] || {}).blocks || []).forEach((b) => { if (b.t === 'eq' && b.id) taken.add(b.id); }); });
    let n = Math.max(0, ...[...taken].map((x) => +String(x).replace(/\D/g, '') || 0));
    const mine = new Set();
    blocks.filter((b) => b.t === 'eq').forEach((b) => {
      if (!b.id || taken.has(b.id) || mine.has(b.id)) { const old = b.id; b.id = 'E' + (++n); if (old) renameRefs(blocks, old, b.id); }
      mine.add(b.id); n = Math.max(n, +String(b.id).replace(/\D/g, '') || 0);
    });
  }
  function localCheck(b) {
    if (window.RB && RB.mathFix) RB.mathFix(b);
    const res = CK.checkProblem(b);
    return { state: res.ok ? 'calc' : 'bad', errs: res.errs, warns: res.warns };
  }
  // check every equation and worked example of section i; fix wrong ones once
  async function verifyMath(i, o) {
    const r = S.rep; const sec = r.outline[i];
    if (hasMath(r)) await MX.load();
    const blocks = (r.sections[sec.id] || {}).blocks || [];
    if (blocks.some((b) => b.t === 'eq')) uniqEqIds(r, sec.id, blocks);
    const probs = blocks.filter((b) => b.t === 'prob');
    let eqs = blocks.filter((b) => b.t === 'eq');
    for (let round = 0; round < 2; round++) {
      // 1. calculator
      probs.forEach((b) => { b.check = Object.assign(localCheck(b), { sig: RT.sigOf(b), at: Date.now() }); });
      eqs.forEach((b) => { if (MX.ready() && MX.hasError(b.tex, true)) b.check = { state: 'bad', issue: 'المعادلة مكتوبة بصيغة ما تنرسم.' }; });
      // 2. independent solution and equation review
      let v = { eqs: [], probs: [] }, vErr = null;
      try { v = await AI.verifySection(r, i, o); } catch (e) { if (e.code === 'cancelled') throw e; vErr = e; }
      // an equation that repeats an earlier one is dropped; the text points to the earlier one
      const earlierIds = new Set();
      r.outline.slice(0, i).forEach((o) => ((r.sections[o.id] || {}).blocks || []).forEach((b) => { if (b.t === 'eq' && b.id) earlierIds.add(b.id); }));
      (v.eqs || []).forEach((x) => {
        if (!x || !x.same_as || !earlierIds.has(String(x.same_as))) return;
        const k = blocks.findIndex((b) => b.t === 'eq' && b.id === x.id);
        if (k < 0) return;
        blocks.splice(k, 1);
        renameRefs(blocks, x.id, String(x.same_as));
      });
      eqs = blocks.filter((b) => b.t === 'eq');
      eqs.forEach((b) => {
        const x = (v.eqs || []).find((y) => y.id === b.id);
        if (b.check && b.check.state === 'bad' && b.check.issue && /تنرسم/.test(b.check.issue)) return;
        b.check = x ? (x.ok ? { state: 'ok', at: Date.now() } : { state: 'bad', issue: String(x.issue || 'فيها خطأ'), at: Date.now() }) : null;
      });
      probs.forEach((b) => {
        const x = (v.probs || []).find((y) => y.id === b.id);
        const ours = CK.answers(b);
        const notes = [];
        if (vErr) notes.push('الحل الثاني ما اشتغل: ' + AI.errText(vErr));
        else if (!x) notes.push('الحل الثاني ما رجع جواب لهالمسألة');
        else {
          (b.find || []).forEach((f) => {
            const a = ours.find((q) => q.n === f.n);
            const t = (x.answers || []).find((q) => String(q.n) === f.n);
            if (!a) return;
            if (!t) notes.push(`الحل الثاني ما حسب ${f.n}`);
            else if (!CK.sameAnswer(a, t)) notes.push(`الحل الثاني طلّع ${f.n} = ${t.v} ${t.u || ''} بدل ${CK.fmt(a.v)} ${a.u}`);
          });
          if (x.issue) notes.push('ملاحظة الحل الثاني: ' + String(x.issue));
        }
        const calcOK = b.check.state === 'calc';
        b.check.state = calcOK && !notes.length ? 'ok' : 'bad';
        b.check.errs = [...(b.check.errs || []), ...notes];
        b.check.sig = RT.sigOf(b);
      });
      const badP = probs.filter((b) => b.check.state !== 'ok');
      const badE = eqs.filter((b) => b.check && b.check.state === 'bad');
      if (round === 1 || vErr || (!badP.length && !badE.length) || (o && o.noFix)) break;
      // 3. one repair round
      for (const b of badP) {
        try {
          const nb = await AI.fixProblem(r, i, b, b.check.errs || [], o);
          if (nb) { const k = blocks.indexOf(b); Object.keys(b).forEach((kk) => delete b[kk]); Object.assign(b, nb); if (k < 0) blocks.push(b); }
        } catch (e) { if (e.code === 'cancelled') throw e; }
      }
      for (const b of badE) {
        try { const ne = await AI.fixEquation(r, b, b.check.issue, o); if (ne) { b.tex = ne.tex; b.where = ne.where; b.check = null; } } catch (e) { if (e.code === 'cancelled') throw e; }
      }
    }
  }
  async function mathJob(key, kind) {
    const [sid, k] = key.split('|'); const r = S.rep; const b = r.sections[sid].blocks[+k];
    const i = r.outline.findIndex((x) => x.id === sid);
    if (!aiNeeded() || job.running) return;
    const c = new AbortController(); ctl.abort = c;
    setBusy(kind === 'check' ? 'أتحقق من الحل…' : kind === 'fix' ? 'أصلّح المسألة وأتحقق منها…' : 'أصلّح المعادلة…', 'بالحاسبة وبحل ثاني مستقل');
    try {
      if (kind === 'efix') {
        const ne = await AI.fixEquation(r, b, (b.check && b.check.issue) || 'المعادلة ما انرسمت صح', { signal: c.signal });
        if (ne) { b.tex = ne.tex; b.where = ne.where; b.check = null; }
        await verifyMath(i, { signal: c.signal, noFix: true });
      } else if (kind === 'fix') {
        const nb = await AI.fixProblem(r, i, b, (b.check && b.check.errs) || [], { signal: c.signal });
        if (nb) { Object.keys(b).forEach((kk) => delete b[kk]); Object.assign(b, nb); }
        await verifyMath(i, { signal: c.signal, noFix: true });
      } else await verifyMath(i, { signal: c.signal, noFix: true });
      saveSec(sid);
      toast(b.t === 'prob' ? (RT.probOK(b) ? 'الحل مضبوط ✓' : 'لساته بيه ملاحظات. جرّب «صلّح المسألة».') : 'تمت.');
    } catch (e) { if (e.code !== 'cancelled') toast(AI.errText(e)); }
    setBusy(null); ctl.abort = null; render();
  }

  function setJob(sid, st) { job.state[sid] = st; if (S.tab === 'write' && S.rep) { const card = $('#sec-' + CSS.escape(sid)); if (card) { const i = S.rep.outline.findIndex((x) => x.id === sid); const tmp = document.createElement('div'); tmp.innerHTML = secCard(S.rep.outline[i], i); card.replaceWith(tmp.firstElementChild); paneWriteRebind(); } } }
  let rebindT = 0;
  function paneWriteRebind() { clearTimeout(rebindT); rebindT = setTimeout(() => { if (S.tab === 'write' && !job.running) render(); }, 50); }

  async function writeAll(all) {
    const r = S.rep;
    if (!aiNeeded() || job.running) return;
    const secs = r.outline.filter((s) => s.kind !== 'refs');
    const todo = secs.map((s, i) => i).filter((i) => all || !(r.sections[secs[i].id] && (r.sections[secs[i].id].blocks || []).length));
    if (!todo.length) { toast('كل الفقرات مكتوبة.'); return; }
    job.running = true; job.stop = false; job.ctrls = {};
    todo.forEach((i) => { job.state[secs[i].id] = { status: 'wait' }; });
    r.status = 'writing'; save(r);
    render();
    const queue = [...todo];
    let failed = 0;
    const worker = async () => {
      while (queue.length && !job.stop) {
        const i = queue.shift();
        const ok = await writeIdx(i);
        if (!ok) failed++;
      }
    };
    await Promise.all([worker(), worker()]);
    job.running = false;
    secs.forEach((s) => { if (job.state[s.id] && job.state[s.id].status === 'wait') delete job.state[s.id]; });
    const doneAll = secs.every((s) => r.sections[s.id] && (r.sections[s.id].blocks || []).length);
    if (doneAll && r.extra && r.extra.abstract && r.extra.abstract.on && !String(r.extra.abstract.text || '').trim()) { toast('أكتب الملخص من التقرير…'); await writeFront('abstract', true); }
    if (doneAll && r.extra && r.extra.abstractEn && r.extra.abstractEn.on && !String(r.extra.abstractEn.text || '').trim()) { toast('أكتب الملخص الإنكليزي…'); await writeFront('abstractEn', true); }
    if (doneAll) { r.status = 'done'; save(r); toast((isBkR(S.rep) ? 'الملزمة انكتبت كاملة. روح للإخراج.' : 'التقرير انكتب كامل. روح للإخراج.')); }
    else if (failed) toast('بعض الفقرات ما انكتبت. اضغط «اكتب الفقرات الناقصة».');
    render();
  }
  async function writeIdx(i, instruction) {
    const r = S.rep; const sec = r.outline[i];
    const c = new AbortController(); job.ctrls = job.ctrls || {}; job.ctrls[sec.id] = c;
    setJob(sec.id, { status: 'run', chars: 0 });
    let last = 0;
    const onText = ({ text }) => { if (text.length - last > 300) { last = text.length; setJob(sec.id, { status: 'run', chars: text.length }); } };
    try {
      const out = isBkR(r) ? (instruction ? await AI.editLesson(r, i, instruction, { signal: c.signal, onText }) : await AI.writeLesson(r, i, { signal: c.signal, onText }))
        : instruction ? await AI.editSection(r, i, instruction, { signal: c.signal, onText }) : await AI.writeSection(r, i, { signal: c.signal, onText });
      if (!out.blocks.length) throw { code: 'empty_completion' };
      // keep figure images from the previous version when the model keeps the block
      const prev = (r.sections[sec.id] || {}).blocks || [];
      const prevFigs = prev.filter((b) => b.t === 'fig');
      out.blocks.filter((b) => b.t === 'fig').forEach((b, k) => { const p = prevFigs.find((x) => x.ref === b.ref) || prevFigs[k]; if (p && (p.svg || p.asset)) { b.svg = p.svg; b.asset = p.asset; b.credit = p.credit; } });
      // drop figure blocks that point to nothing usable
      out.blocks = out.blocks.filter((b) => b.t !== 'fig' || b.ref === 'D' || b.asset || b.svg || (r.photos || []).some((p) => p.id === b.ref));
      // ensure assigned real photos for this section always appear even if the model omitted them
      (sec.photos || []).forEach((pid) => {
        const ph = (r.photos || []).find((p) => p.id === pid);
        if (!ph || out.blocks.some((b) => b.t === 'fig' && b.ref === pid)) return;
        const at = Math.min(out.blocks.length, Math.max(1, out.blocks.findIndex((b) => b.t === 'p') + 1));
        out.blocks.splice(at, 0, { t: 'fig', ref: pid, caption: ph.note || sec.title || r.title || '' });
      });
      if (out.blocks.some((b) => b.t === 'eq')) uniqEqIds(r, sec.id, out.blocks);
      r.sections[sec.id] = { blocks: out.blocks, slide: out.slide, at: Date.now() };
      if (r.mode === 'thesis') r.sections[sec.id].blocks.forEach((b) => { if (b.t === 'ph') b.text = String(b.text || '').slice(0, 600); });
      saveSec(sec.id);
      // draw diagrams that are still empty
      for (const b of out.blocks) {
        if (b.t === 'fig' && b.ref === 'D' && !b.svg && !b.asset) {
          setJob(sec.id, { status: 'run', chars: 0 });
          try { await drawFor(sec, b); saveSec(sec.id); } catch (e) { /* leaves an empty slot he can fill */ }
        }
      }
      if (out.blocks.some((b) => b.t === 'chem')) {
        job.state[sec.id] = { status: 'run', chars: 0, note: 'أفحص المعادلات الكيميائية إذا موزونة…' }; setJob(sec.id, job.state[sec.id]);
        await checkChem(sec, { signal: c.signal });
        saveSec(sec.id);
      }
      if (quotesIn(out.blocks).length && AI.canSearch()) {
        job.state[sec.id] = { status: 'run', chars: 0, note: 'أطابق الآيات والأحاديث مع نصها الأصلي…' }; setJob(sec.id, job.state[sec.id]);
        await checkQuotes(sec, { signal: c.signal });
        saveSec(sec.id);
      }
      if (out.blocks.some((b) => b.t === 'prob' || b.t === 'eq')) {
        job.state[sec.id] = { status: 'run', chars: 0, note: 'أتحقق من المعادلات والمسائل…' }; setJob(sec.id, job.state[sec.id]);
        try { await verifyMath(i, { signal: c.signal }); } catch (e) { if (e.code === 'cancelled') throw e; }
        saveSec(sec.id);
      }
      delete job.state[sec.id];
      return true;
    } catch (e) {
      if (e.code === 'cancelled') { delete job.state[sec.id]; return false; }
      job.state[sec.id] = { status: 'err', msg: AI.errText(e) };
      return false;
    } finally { delete job.ctrls[sec.id]; if (!job.running) render(); else setJob(sec.id, job.state[sec.id]); }
  }
  async function writeOne(i) {
    if (!aiNeeded() || job.running) return;
    job.running = true; render();
    await writeIdx(i);
    job.running = false; render();
  }
  async function editOne(i, instruction) {
    if (!aiNeeded() || job.running) return;
    job.running = true; render();
    const ok = await writeIdx(i, instruction);
    job.running = false;
    if (ok) toast('انعدلت الفقرة.');
    render();
  }

  /* ---------- 4. output ---------- */
  let laid = null;
  function paneOut(pane) {
    const r = S.rep;
    const secs = r.outline.filter((s) => s.kind !== 'refs');
    const missing = secs.filter((s) => !(r.sections[s.id] && (r.sections[s.id].blocks || []).length)).length;
    const unv = RT.referencesList(r).filter((s) => !s.verified).length;
    pane.innerHTML = `
      ${missing ? `<div class="card warnbox">باقي ${esc(RT.arNum(missing))} ${isBkR(r) ? 'أجزاء' : 'فقرات'} ما انكتبت. تكدر تطلع الملف هسه، بس راح تطلع فارغة.</div>` : ''}
      ${isBkR(r) ? '' : styleCard(r)}
      <div class="card">
        <div class="row between"><h3 class="card-t">فحص الجودة</h3><button class="btn" id="qc">افحص التقرير</button></div>
        <div id="qcOut">${checksHTML(r.checks)}</div>
      </div>
      <div class="card">
        <h3 class="card-t">نزّل الملفات</h3>
        ${unv ? `<p class="warn small">${unv === 1 ? 'مصدر واحد غير موثّق' : `${esc(RT.arNum(unv))} مصادر غير موثّقة`}، ويطلع مؤشر بالأصفر بالملفات. راجعه بتبويب «المخطط».</p>` : ''}
        <div class="dls">${wantsReport(r) ? '<button class="btn big" data-dl="docx">Word</button><button class="btn big" data-dl="pdf">PDF</button>' : ''}${wantsSlides(r) ? '<button class="btn big" data-dl="pptx">بوربوينت</button>' : ''}</div>
        <p class="muted small">ملف PDF نصه حقيقي: ينحدد وينسخ وينبحث بيه، ويطبع واضح.</p>
        ${wantsReport(r) ? `<div class="row wrap-row"><button class="btn" data-dl="preview">نسخة «نموذج» للزبون</button><span class="muted small">PDF عليه علامة رتّبلي ونصه ما ينسخ، ترسله قبل ما يدفع الباقي.</span></div>` : ''}
        ${wantsReport(r) && RT.studentNames(r).length > 1 ? `<div class="row wrap-row"><button class="btn" data-dl="pdf-each">PDF لكل طالب</button><button class="btn" data-dl="docx-each">Word لكل طالب</button><span class="muted small">${esc(RT.arNum(RT.studentNames(r).length))} نسخ، كل وحدة اسم صاحبها بالأول.</span></div>` : ''}
        <p class="muted small" id="pcount"></p>
        <div class="v3-sup-card" style="margin-top:12px;padding:12px 14px">
          <div>
            <b>🛡️ ما عجبك شي أو واجهت مشكلة بالملف؟</b>
            <span>ضمان رتّبلي: عدّل التصميم والفقرات مجاناً أو اطلب مساعدة مباشرة من الإدارة.</span>
          </div>
          <button class="btn acc small" type="button" id="outSupBtn">اطلب تعديل / تواصل ويانا</button>
        </div>
      </div>
      ${wantsSlides(r) ? `<div class="card">
        <div class="row between wrap-row"><h3 class="card-t">العرض</h3><div class="row wrap-row">${r.deck ? '<button class="btn acc small" type="button" id="deckPrevBtn">👁️ معاينة الشرائح</button>' : ''}<button class="btn" id="deckBtn">${r.deck ? 'أعد كتابة العرض' : 'اكتب العرض'}</button></div></div>
        ${r.deck ? `<p class="small">${esc(RT.arNum(r.deck.list.length))} شريحة مكتوبة كعرض، وتحت كل وحدة كلام المتكلم.${deckStale(r) ? ' <b class="warn">الفقرات تغيرت بعد ما انكتب العرض، فأعد كتابته.</b>' : ''}</p>
          <ol class="decklist">${r.deck.list.map((d) => `<li><b>${esc(d.title)}</b>${d.show ? ' <span class="muted small">· ' + (d.show.startsWith('prob:') ? 'مثال محلول' : d.show.startsWith('eq:') ? 'معادلة' : /#t/.test(d.show) ? 'جدول' : 'صورة') + '</span>' : ''}</li>`).join('')}</ol>` : '<p class="muted small">إذا ما كتبته هنا، ينكتب لحاله أول ما تنزّل البوربوينت.</p>'}
      </div>` : ''}
      ${orderCard(r)}
      ${isBkR(r) ? bkOutCard(r) : ''}
      ${wantsReport(r) && !isBkR(r) ? `<div class="card"><h3 class="card-t">للمناقشة</h3>
        <div class="row wrap-row"><button class="btn" data-dl="handout">ورقة ملخص للجنة</button><button class="btn" data-dl="slides3">الشرائح ٣ بكل صفحة</button></div>
        <p class="muted small">ورقة وحدة فيها المشكلة والأهداف والطريقة والنتائج والخلاصة، والشرائح مطبوعة ٣ بالصفحة ويمها سطور للملاحظات.</p>
      </div>` : ''}
      <div class="card"><div class="row between"><h3 class="card-t">معاينة الصفحات</h3><span class="muted small" id="pinfo"></span></div><div id="preview" class="preview"></div></div>`;
    bindStyle(r);
    $('#qc').onclick = runChecks;
    bindOrder(r);
    if (isBkR(r)) bindBkOut(r);
    const outSup = $('#outSupBtn');
    if (outSup) outSup.onclick = () => {
      if (window.RBSupport) {
        window.RBSupport.open({
          title: r.title || (isBkR(r) ? 'ملزمة' : 'تقرير'),
          canSelfEdit: true,
          onSelfEdit: () => { S.tab = 'write'; render(); },
        });
      }
    };
    const db = $('#deckBtn'); if (db) db.onclick = async () => { if (await writeDeck()) render(); };
    const dp = $('#deckPrevBtn'); if (dp) dp.onclick = () => openSlidePreview(r);
    $$('[data-dl]').forEach((b) => b.onclick = () => download(b.dataset.dl));
    buildPreview();
  }
  function openSlidePreview(r) {
    if (!r.deck || !(r.deck.list || []).length) return;
    const th = RT.themeOf(r), en = r.lang === 'en';
    const host = $('#fixer');
    const draw = () => {
      const dark = r.slides && r.slides.dark != null ? !!r.slides.dark : !!th.darkSlide;
      const bodyBg = dark ? '#0F172A' : th.soft, bodyInk = dark ? '#F1F5F9' : '#1F2430', noteBg = dark ? '#1E293B' : '#fff', noteInk = dark ? '#CBD5E1' : 'var(--mut)';
      const slidesHTML = r.deck.list.map((sl, idx) => `
        <div style="border:1.5px solid ${dark ? '#334155' : 'var(--line)'};border-radius:14px;overflow:hidden;background:${bodyBg};box-shadow:0 4px 14px rgba(0,0,0,.1)">
          <div style="background:${th.pri};color:#fff;padding:10px 14px;border-bottom:4px solid ${th.acc};display:flex;justify-content:space-between;align-items:center;gap:8px">
            <b style="font-family:'Cairo';font-size:15px">${esc(sl.title)}</b>
            <span style="background:${th.acc};color:${th.pri};font-family:'Cairo';font-weight:800;font-size:12px;border-radius:20px;padding:2px 9px">${esc(RT.pn(r, idx + 1))}</span>
          </div>
          <div style="padding:12px 16px;background:${bodyBg};color:${bodyInk};min-height:110px" dir="${en ? 'ltr' : 'rtl'}">
            <ul style="margin:0;padding-inline-start:18px;font-size:14px;line-height:1.75">${(sl.points || []).map((pt) => `<li>${esc(pt)}</li>`).join('')}</ul>
            ${sl.show ? `<p class="small" style="margin:8px 0 0;color:${dark ? th.acc : th.pri};font-weight:700">📎 يتضمن عنصر بصري: ${esc(sl.show.startsWith('prob:') ? 'مثال محلول' : sl.show.startsWith('eq:') ? 'معادلة' : /#t/.test(sl.show) ? 'جدول' : 'صورة/مخطط')}</p>` : ''}
          </div>
          ${sl.notes ? `<div style="padding:8px 14px;background:${noteBg};border-top:1px solid ${dark ? '#334155' : 'var(--line)'};font-size:12.5px;color:${noteInk}"><b>كلام المتكلم:</b> ${esc(sl.notes)}</div>` : ''}
        </div>`).join('');
      host.innerHTML = `<div class="fx" style="max-width:660px">
        <div class="row between"><h3 class="card-t">👁️ معاينة الشرائح (${esc(RT.arNum(r.deck.list.length))})</h3><div class="row"><button class="btn small" id="spDark">${dark ? '☀️ فاتح' : '🌙 داكن'}</button><button class="btn ghost small" id="spClose">سكّر</button></div></div>
        <div style="display:grid;gap:12px;max-height:72vh;overflow:auto;padding:2px">${slidesHTML}</div>
      </div>`;
      $('#spClose').onclick = () => { host.hidden = true; host.innerHTML = ''; };
      $('#spDark').onclick = () => { r.slides = r.slides || { count: 12, motion: 'calm' }; r.slides.dark = !dark; save(r); draw(); };
    };
    host.hidden = false;
    draw();
    host.onclick = (e) => { if (e.target === host) { host.hidden = true; host.innerHTML = ''; } };
  }


  /* ---------- quotations: Quran verses and hadith checked against the original texts ---------- */
  function quotesIn(blocks) {
    const out = [];
    const scan = (t) => {
      String(t || '').replace(/﴿([^﴾]{2,1200})﴾\s*[\[(]([^\])]{2,60})[\])]/g, (m0, q, ref) => { out.push({ kind: 'quran', text: '﴿' + q + '﴾', ref: '[' + ref + ']', inner: q }); return m0; });
      String(t || '').replace(/«([^»]{4,900})»\s*\((روا[هه][^)]{2,80})\)/g, (m0, q, ref) => { out.push({ kind: 'hadith', text: '«' + q + '»', ref: '(' + ref + ')', inner: q }); return m0; });
    };
    blocks.forEach((b) => { if (b.text) scan(b.text); (b.items || []).forEach(scan); });
    return out;
  }
  async function checkQuotes(sec, o) {
    const r = S.rep;
    const body = r.sections[sec.id]; if (!body) return;
    const items = quotesIn(body.blocks || []);
    if (!items.length) { delete body.qcheck; return; }
    let res = [];
    try { res = await AI.verifyQuotes(items, o); } catch (e) { if (e && e.code === 'cancelled') throw e; res = []; }
    const bad = [];
    items.forEach((x, k) => {
      const v = res.find((y) => +y.i === k + 1) || {};
      const exact = String(v.exact || '').trim().replace(/^[﴿«]|[﴾»]$/g, '');
      if (v.ok && exact) {
        // put the exact original wording in place of what was written
        if (exact !== x.inner) body.blocks.forEach((b) => { if (b.text) b.text = b.text.split(x.inner).join(exact); if (b.items) b.items = b.items.map((t) => t.split(x.inner).join(exact)); });
      } else bad.push(exact || x.inner);
    });
    body.qcheck = { at: Date.now(), n: items.length, bad };
  }

  /* ---------- graduation research, templates, university presets, orders ---------- */
  function modeCard(r) {
    const th = r.mode === 'thesis', fmt = r.mode === 'format';
    return `<div class="card"><h3 class="card-t">نوع العمل</h3>
      <div class="chips">${[['report', 'تقرير عادي'], ['format', 'تنسيق تقرير جاهز (3 آلاف)'], ['thesis', 'بحث تخرج']].map(([k, t]) => `<button class="chipbtn ${(r.mode || 'report') === k ? 'on' : ''}" data-mode="${k}">${t}</button>`).join('')}</div>
      ${fmt ? '<p class="warn small">ارفع ملف التقرير الجاهز (Word/PDF) أو الصقه بخانة «مادة الطالب» أدناه. الأداة تحافظ على نص الطالب وترتّب الغلاف والفصول والفهرس والمصادر المرقّمة بسعر التنسيق فقط (3,000 د.ع).</p>' : ''}
      ${th ? `<p class="muted small">بحث التخرج يمشي على الفصول المعتادة: الإطار العام، الإطار النظري والدراسات السابقة، المنهجية، النتائج، الاستنتاجات والتوصيات. وتنضاف صفحة إقرار المشرف وملخص عربي وإنكليزي.</p>
        <label class="fld"><span>اختصاص الشهادة</span><input id="thesisField" value="${esc(r.thesisField || '')}" placeholder="مثلاً: الهندسة المدنية"></label>
        <label class="fld"><span>بيانات البحث الي سواها الطالب (اختياري)</span><textarea id="thesisData" rows="5" placeholder="العينة، أداة البحث، نتائج الاستبيان أو التجربة، الجداول…">${esc(r.thesisData || '')}</textarea></label>
        <p class="warn small">الأداة ما تخترع أرقام أو نتائج أو استبيانات. الي ما موجود هنا يطلع بمربع أصفر «يكتبها الطالب» حتى يملاه.</p>` : ''}
    </div>`;
  }
  function bindMode(r) {
    $$('[data-mode]').forEach((b) => (b.onclick = () => {
      r.mode = b.dataset.mode;
      if (r.mode === 'thesis') {
        r.extra = r.extra || {};
        r.extra.abstract = Object.assign({ on: true }, r.extra.abstract || {}, { on: true });
        if (r.lang !== 'en') r.extra.abstractEn = Object.assign({}, r.extra.abstractEn || {}, { on: true });
        if (r.output === null || r.output === undefined) r.output = 'both';
      }
      save(r); render();
    }));
    const f = $('#thesisField'); if (f) f.addEventListener('input', () => { r.thesisField = f.value; save(r); });
    const d = $('#thesisData'); if (d) d.addEventListener('input', () => { r.thesisData = d.value; save(r); });
  }

  // a professor's sample file: what can be measured is read from the file, the rest by AI
  function tplCard(r) {
    const t = r.tpl;
    return `<div class="card"><h3 class="card-t">نموذج الأستاذ (اختياري)</h3>
      <p class="muted small">إذا الأستاذ عنده نموذج لازم يمشون عليه، ارفعه Word أو PDF. الأداة تقرا ترتيبه وغلافه وخطه وهوامشه، وتعرضها عليك قبل ما تطبقها.</p>
      <label class="btn"><input type="file" id="tplFile" accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>ارفع النموذج</label>
      ${t ? `<div class="tplres">
        <p class="small"><b>${esc(t.name || 'النموذج')}</b></p>
        <ul class="small">
          ${t.font ? `<li>الخط: ${esc(t.font)}${t.pt ? '، حجم ' + esc(RT.arNum(t.pt)) : ''}</li>` : t.pt ? `<li>حجم الخط: ${esc(RT.arNum(t.pt))}</li>` : ''}
          ${t.lh ? `<li>التباعد: ${esc(RT.arNum(t.lh))}</li>` : ''}
          ${t.margin ? `<li>الهوامش: ${esc(RT.arNum(t.margin))} سم</li>` : ''}
          ${t.cite && t.cite !== 'unknown' ? `<li>المصادر: ${t.cite === 'foot' ? 'حواشي سفلية' : t.cite.toUpperCase()}</li>` : ''}
          ${(t.cover || []).length ? `<li>الغلاف: ${esc(t.cover.map(coverLabel).join(' ← '))}</li>` : ''}
          ${(t.structure || []).length ? `<li>الترتيب: ${esc(t.structure.join(' ← '))}</li>` : ''}
          ${t.extras ? `<li>صفحات: ${esc([t.extras.dedication && 'الإهداء', t.extras.thanks && 'الشكر', t.extras.abstract && 'الملخص', t.extras.lists && 'قائمة الأشكال'].filter(Boolean).join('، ') || 'ماكو إضافية')}</li>` : ''}
          ${t.notes ? `<li>ملاحظات: ${esc(t.notes)}</li>` : ''}
        </ul>
        <label class="fld"><span>الترتيب (عدّله إذا تريد، كل فصل بسطر)</span><textarea id="tplStruct" rows="4">${esc((t.structure || []).join('\n'))}</textarea></label>
        <div class="row wrap-row"><button class="btn acc" id="tplApply">${t.applied ? 'طبّقه مرة ثانية' : 'طبّقه على التقرير'}</button><button class="btn ghost" id="tplDrop">شيل النموذج</button></div>
        ${t.applied ? '<p class="ok-t small">النموذج مطبّق على التقرير.</p>' : ''}
      </div>` : ''}
    </div>`;
  }
  const COVER_LABELS = { university: 'الجامعة', college: 'الكلية', department: 'القسم', kind: 'نوع العمل', title: 'العنوان', course: 'المادة', student: 'الطالب', stage: 'المرحلة', year: 'العام الدراسي', instructor: 'المشرف' };
  const coverLabel = (x) => COVER_LABELS[x] || x;
  function bindTpl(r) {
    const f = $('#tplFile'); if (f) f.onchange = (e) => readTemplateFile(e.target.files[0]);
    const ap = $('#tplApply'); if (ap) ap.onclick = () => applyTemplate(r);
    const dr = $('#tplDrop'); if (dr) dr.onclick = () => { delete r.tpl; delete r.tplCover; save(r); render(); };
    const ts = $('#tplStruct'); if (ts) ts.addEventListener('input', () => { r.tpl.structure = ts.value.split('\n').map((x) => x.trim()).filter(Boolean); save(r); });
  }
  const nearest = (v, arr) => arr.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a), arr[0]);
  async function readTemplateFile(file) {
    const r = S.rep;
    if (!file) return;
    setBusy('أقرأ النموذج…');
    const t = { name: file.name };
    let text = '';
    try {
      if (/\.docx$/i.test(file.name)) {
        await EXP.load('lib/pptxgen.bundle.js');
        const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
        const doc = new DOMParser().parseFromString(await zip.file('word/document.xml').async('string'), 'application/xml');
        const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
        const at = (el, n) => el && (el.getAttributeNS(W, n) || el.getAttribute('w:' + n));
        const pg = doc.getElementsByTagNameNS(W, 'pgMar')[0];
        if (pg) { const ms = ['top', 'bottom', 'left', 'right'].map((k) => +at(pg, k) || 0).filter(Boolean); if (ms.length) t.margin = nearest(ms.reduce((a, b) => a + b, 0) / ms.length / 567, [2, 2.5, 3]); }
        // the size and font most of the text uses
        const sizes = {}, fonts = {}, lines = {};
        const paras = [...doc.getElementsByTagNameNS(W, 'p')];
        const out = [];
        paras.forEach((p) => {
          let txt = '';
          [...p.getElementsByTagNameNS(W, 'r')].forEach((rn) => {
            const tt = [...rn.getElementsByTagNameNS(W, 't')].map((x) => x.textContent).join('');
            if (rn.getElementsByTagNameNS(W, 'br').length && [...rn.getElementsByTagNameNS(W, 'br')].some((b) => at(b, 'type') === 'page')) txt += '\n[[PAGE]]\n';
            txt += tt;
            const rp = rn.getElementsByTagNameNS(W, 'rPr')[0];
            if (tt.trim() && rp) {
              const sz = rp.getElementsByTagNameNS(W, 'szCs')[0] || rp.getElementsByTagNameNS(W, 'sz')[0];
              if (sz) sizes[at(sz, 'val')] = (sizes[at(sz, 'val')] || 0) + tt.length;
              const rf = rp.getElementsByTagNameNS(W, 'rFonts')[0];
              const fn = rf && (at(rf, 'cs') || at(rf, 'ascii'));
              if (fn) fonts[fn] = (fonts[fn] || 0) + tt.length;
            }
          });
          const sp = p.getElementsByTagNameNS(W, 'spacing')[0];
          if (sp && at(sp, 'line') && txt.trim()) lines[at(sp, 'line')] = (lines[at(sp, 'line')] || 0) + txt.length;
          out.push(txt);
        });
        try {
          const st = new DOMParser().parseFromString(await zip.file('word/styles.xml').async('string'), 'application/xml');
          const dd = st.getElementsByTagNameNS(W, 'docDefaults')[0];
          if (dd) {
            const sz = dd.getElementsByTagNameNS(W, 'szCs')[0] || dd.getElementsByTagNameNS(W, 'sz')[0];
            if (sz && !Object.keys(sizes).length) sizes[at(sz, 'val')] = 1;
            const rf = dd.getElementsByTagNameNS(W, 'rFonts')[0];
            const fn = rf && (at(rf, 'cs') || at(rf, 'ascii'));
            if (fn && !Object.keys(fonts).length) fonts[fn] = 1;
          }
        } catch (e) { /* no styles */ }
        const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
        if (top(sizes)) t.pt = Math.round(+top(sizes)[0] / 2);
        if (top(fonts)) t.font = top(fonts)[0];
        if (top(lines)) t.lh = nearest(+top(lines)[0] / 240, [1, 1.15, 1.5, 2]);
        text = out.join('\n');
      } else {
        await EXP.load('lib/pdf.min.js');
        const pdfjs = window.pdfjsLib; pdfjs.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
        const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
        const hs = {}; let minX = 1e9, maxX = 0, pw = 595;
        for (let i = 1; i <= Math.min(pdf.numPages, 12); i++) {
          const p = await pdf.getPage(i);
          const vp = p.getViewport({ scale: 1 }); pw = vp.width;
          const tc = await p.getTextContent();
          tc.items.forEach((x) => {
            const h = Math.round(Math.abs(x.transform[3]) * 2) / 2;
            if (x.str.trim()) hs[h] = (hs[h] || 0) + x.str.length;
            if (i > 1 && x.str.trim().length > 3) { minX = Math.min(minX, x.transform[4]); maxX = Math.max(maxX, x.transform[4] + (x.width || 0)); }
          });
          text += (i > 1 ? '\n[[PAGE]]\n' : '') + tc.items.map((x) => x.str + (x.hasEOL ? '\n' : ' ')).join('');
        }
        text = text.normalize('NFKC');
        const top = Object.entries(hs).sort((a, b) => b[1] - a[1])[0];
        if (top) t.pt = Math.round(+top[0]);
        if (maxX > minX) t.margin = nearest(((minX + (pw - maxX)) / 2) / 28.35, [2, 2.5, 3]);
      }
      if (S.ai && text.trim()) {
        setBusy('أفهم ترتيب النموذج…');
        const v = await AI.readTemplate(r, text);
        t.structure = (v.structure || []).map(String).filter(Boolean).slice(0, 20);
        t.cover = (v.cover || []).map(String).filter(Boolean).slice(0, 16);
        t.extras = v.extras || null;
        t.cite = ['apa', 'ieee', 'foot'].includes(v.cite) ? v.cite : 'unknown';
        t.notes = String(v.notes || '').slice(0, 300);
      }
      if (t.pt && (t.pt < 9 || t.pt > 24)) delete t.pt;
      r.tpl = t; save(r);
    } catch (e) { toast('ما كدرت أقرا النموذج. جرّب ملف Word.'); console.error(e); }
    setBusy(null); render();
  }
  function applyTemplate(r) {
    const t = r.tpl; if (!t) return;
    const p = (r.print = r.print || {});
    if (t.pt) p.pt = t.pt;
    if (t.lh) p.lh = t.lh;
    if (t.margin) p.margin = t.margin;
    if (t.font) {
      p.wordFont = t.font;
      const f = t.font.toLowerCase();
      if (r.lang === 'en') p.fontEn = /times/.test(f) ? 'times' : p.fontEn;
      else p.font = /traditional|amiri|lotus/.test(f) ? 'amiri' : /tajawal|arial|tahoma|calibri|segoe|cairo/.test(f) ? 'tajawal' : 'naskh';
      if (r.lang !== 'en') r.style = Object.assign({}, curStyle(r), { font: p.font });
    }
    if (t.cite && t.cite !== 'unknown') r.cite = t.cite;
    if ((t.structure || []).length) r.structure = t.structure.join('\n');
    if ((t.cover || []).length) r.tplCover = t.cover;
    if (t.extras) {
      r.extra = r.extra || {};
      ['dedication', 'thanks', 'abstract'].forEach((k) => { if (t.extras[k]) r.extra[k] = Object.assign(r.extra[k] || {}, { on: true }); });
      if (t.extras.lists) r.lists = true;
    }
    if (t.notes && !String(r.notes || '').includes(t.notes)) r.notes = [r.notes, 'من نموذج الأستاذ: ' + t.notes].filter(Boolean).join('\n');
    t.applied = Date.now();
    save(r); render();
    toast('طبّقت النموذج. راجع الترتيب بتبويب «المخطط».');
  }

  // university presets: cover fields, logos, design and print settings, one tap for a new report
  const PRESET_KEYS0 = ['university', 'college', 'department'];
  const PRESET_KEYS_BK = ['teacher', 'phone', 'page', 'school', 'subject', 'year', 'social'];
  let PRESET_KEYS = PRESET_KEYS0;
  async function loadPresets() {
    if (S.presets) return S.presets;
    try {
      if (S.local || !S.db) S.presets = JSON.parse(localStorage.getItem(LS + '_presets') || '[]');
      else { const d = await withTimeout(coll().doc('_presets').get(), 12000); S.presets = (d.exists && d.data().list) || []; }
    } catch (e) { S.presets = []; }
    return S.presets;
  }
  function savePresets() {
    if (S.local || !S.db) { localStorage.setItem(LS + '_presets', JSON.stringify(S.presets || [])); return; }
    writeDoc('_presets', () => coll().doc('_presets').set({ list: JSON.parse(JSON.stringify(S.presets || [])) }));
  }
  function presetCard(r) {
    const bk = isBkR(r);
    const list = (S.presets || []).filter((p) => !!p.bk === bk);
    if (bk) return `<div class="card"><h3 class="card-t">قالب المدرس</h3>
      ${list.length ? `<div class="chips">${list.map((p) => { const k = S.presets.indexOf(p); return `<span class="pchip"><button class="chipbtn" data-upreset="${k}">${esc(p.name)}</button><button class="x small" data-pdelp="${k}" aria-label="احذف القالب">×</button></span>`; }).join('')}</div>
        <p class="muted small">اضغط القالب حتى ينطبق على هالملزمة: اسم المدرس ورقمه وصفحته والمادة والصور والتصميم والإضافات.</p>` : '<p class="muted small">احفظ معلومات المدرس وتصميمه مرة وحدة، وبعدين تختارها لأي ملزمة بضغطة.</p>'}
      <div class="row wrap-row"><input id="presetName" style="flex:1;min-width:0" placeholder="اسم القالب" value="${esc([r.meta.teacher, r.meta.subject].filter(Boolean).join('، '))}"><button class="btn" id="presetSave">احفظ كقالب</button></div>
    </div>`;
    return `<div class="card"><h3 class="card-t">قالب جامعة</h3>
      ${list.length ? `<div class="chips">${list.map((p) => { const k = S.presets.indexOf(p); return `<span class="pchip"><button class="chipbtn" data-upreset="${k}">${esc(p.name)}</button><button class="x small" data-pdelp="${k}" aria-label="احذف القالب">×</button></span>`; }).join('')}</div>
        <p class="muted small">اضغط القالب حتى ينطبق على هذا التقرير: الجامعة والكلية والقسم والشعارات والتصميم والطباعة وأسلوب المصادر.</p>` : '<p class="muted small">احفظ إعدادات جامعة مرة وحدة، وبعدين تختارها لأي تقرير بضغطة.</p>'}
      <div class="row wrap-row"><input id="presetName" style="flex:1;min-width:0" placeholder="اسم القالب، مثلاً: جامعة بغداد، هندسة مدنية" value="${esc([r.meta.university, r.meta.department].filter(Boolean).join('، '))}"><button class="btn" id="presetSave">احفظ كقالب</button></div>
    </div>`;
  }
  function bindPresets(r) {
    PRESET_KEYS = isBkR(r) ? PRESET_KEYS_BK : PRESET_KEYS0;
    $$('[data-upreset]').forEach((b) => (b.onclick = () => {
      const p = S.presets[+b.dataset.upreset]; if (!p) return;
      if (p.bk) ['poses', 'bw', 'size', 'bx', 'ticks', 'ad', 'bkd'].forEach((k) => { if (p[k] !== undefined) r[k] = JSON.parse(JSON.stringify(p[k])); });
      PRESET_KEYS.forEach((k) => { if (p.meta && p.meta[k] != null) r.meta[k] = p.meta[k]; });
      ['print', 'cite', 'design', 'style', 'lists', 'tplCover'].forEach((k) => { if (p[k] !== undefined) r[k] = JSON.parse(JSON.stringify(p[k])); });
      if (p.logos) r.logos = Object.assign({}, p.logos);
      if (p.extraOn) { r.extra = r.extra || {}; Object.keys(p.extraOn).forEach((k) => { if (p.extraOn[k]) r.extra[k] = Object.assign(r.extra[k] || {}, { on: true }); }); }
      if (p.lang && !Object.keys(r.sections || {}).length) r.lang = p.lang;
      save(r); render(); toast('طبّقت قالب ' + p.name + '.');
    }));
    $$('[data-pdelp]').forEach((b) => (b.onclick = () => { const k = +b.dataset.pdelp; const p = S.presets[k]; confirmBox(`تحذف قالب «${p.name}»؟`, () => { S.presets.splice(k, 1); savePresets(); render(); }); }));
    const sv = $('#presetSave'); if (sv) sv.onclick = () => {
      const name = ($('#presetName').value || '').trim(); if (!name) { toast('اكتب اسم للقالب.'); return; }
      const p = { name, at: Date.now(), lang: r.lang, meta: {}, logos: Object.assign({}, r.logos || {}), print: r.print || {}, cite: r.cite || null, design: r.design, style: r.style || null, lists: r.lists === undefined ? null : r.lists, tplCover: r.tplCover || undefined, extraOn: {} };
      PRESET_KEYS.forEach((k) => { p.meta[k] = r.meta[k] || ''; });
      if (isBkR(r)) { p.bk = true; ['poses', 'bw', 'size', 'bx', 'ticks', 'ad', 'bkd'].forEach((k) => { if (r[k] !== undefined) p[k] = r[k]; }); }
      Object.keys(r.extra || {}).forEach((k) => { p.extraOn[k] = !!(r.extra[k] && r.extra[k].on); });
      S.presets = (S.presets || []).filter((x) => !(x.name === name && !!x.bk === isBkR(r))); S.presets.push(JSON.parse(JSON.stringify(p)));
      savePresets(); render(); toast('انحفظ القالب.');
    };
  }

  // the order behind each report: customer, price, paid, what's left, where it stands
  const ORDER_ST = [['new', 'جديد'], ['work', 'قيد العمل'], ['done', 'مسلّم'], ['paid', 'مدفوع']];
  const money = (n) => RT.arNum(Math.round(+n || 0).toLocaleString('en-US'));
  function orderCard(r) {
    const o = r.order || {};
    const left = Math.max(0, (+o.price || 0) - (+o.paid || 0));
    return `<div class="card"><h3 class="card-t">الطلب</h3>
      <div class="grid2">
        <label class="fld"><span>اسم الزبون</span><input id="oName" value="${esc(o.customer || '')}"></label>
        <label class="fld"><span>الهاتف (اختياري)</span><input id="oPhone" inputmode="tel" value="${esc(o.phone || '')}"></label>
        <label class="fld"><span>السعر (دينار)</span><input id="oPrice" inputmode="numeric" value="${esc(o.price || '')}"></label>
        <label class="fld"><span>المدفوع</span><input id="oPaid" inputmode="numeric" value="${esc(o.paid || '')}"></label>
      </div>
      <p class="small" id="oLeft">${left ? `باقي عليه <b>${money(left)}</b> دينار` : o.price ? 'دافع كامل' : ''}</p>
      <div class="chips">${ORDER_ST.map(([k, t]) => `<button class="chipbtn ${(o.status || 'new') === k ? 'on' : ''}" data-ost="${k}">${t}</button>`).join('')}</div>
    </div>`;
  }
  function bindOrder(r) {
    const o = (r.order = r.order || {});
    const num = (v) => +String(v || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d.]/g, '') || 0;
    const upd = () => { const left = Math.max(0, (+o.price || 0) - (+o.paid || 0)); const el = $('#oLeft'); if (el) el.innerHTML = left ? `باقي عليه <b>${money(left)}</b> دينار` : o.price ? 'دافع كامل' : ''; };
    [['oName', 'customer', 0], ['oPhone', 'phone', 0], ['oPrice', 'price', 1], ['oPaid', 'paid', 1]].forEach(([id, k, n]) => { const e = $('#' + id); if (e) e.addEventListener('input', () => { o[k] = n ? num(e.value) : e.value; upd(); save(r); }); });
    $$('[data-ost]').forEach((b) => (b.onclick = () => { o.status = b.dataset.ost; if (o.status === 'paid' && o.price) o.paid = o.price; save(r); render(); }));
  }
  function ordersSummary(list) {
    const ords = list.filter((r) => r.order && (r.order.customer || r.order.price));
    if (!ords.length) return '';
    const tot = ords.reduce((a, r) => a + (+r.order.price || 0), 0), paid = ords.reduce((a, r) => a + (+r.order.paid || 0), 0);
    const owing = ords.filter((r) => (+r.order.price || 0) > (+r.order.paid || 0));
    return `<div class="card osum"><h3 class="card-t">الطلبات</h3>
      <div class="ogrid"><div><b>${RT.arNum(ords.length)}</b><span>طلب</span></div><div><b>${money(tot)}</b><span>المجموع</span></div><div><b>${money(paid)}</b><span>المستلم</span></div><div class="${tot - paid ? 'warn' : ''}"><b>${money(tot - paid)}</b><span>الباقي</span></div></div>
      <div class="chips">${[['all', 'الكل'], ['owe', `باقي عليه فلوس (${RT.arNum(owing.length)})`], ['open', 'مو مسلّم']].map(([k, t]) => `<button class="chipbtn ${(S.ofilter || 'all') === k ? 'on' : ''}" data-ofilter="${k}">${t}</button>`).join('')}</div>
    </div>`;
  }

  /* ---------- defence pack: one-page summary for the committee, slides 3 to a page ---------- */
  async function handoutPDF() {
    const r = S.rep;
    if (!aiNeeded()) return null;
    setBusy('أكتب ورقة الملخص للجنة…');
    const v = await AI.frontText(r, 'handout');
    if (!v.text) throw { code: 'empty_completion' };
    const th = RT.themeOf(r);
    const host = document.createElement('div');
    const scope = RT.newScope();
    host.className = `rp ${scope}`; host.dir = r.lang === 'en' ? 'ltr' : 'rtl';
    host.innerHTML = `<style>${RT.scopedCSS(th, r.lang, scope)}
      .rp.${scope} .hand{position:absolute;inset:56px 64px;display:flex;flex-direction:column}
      .rp.${scope} .hand h1{font-family:'Cairo',sans-serif;color:var(--pri);font-size:24px;margin:0 0 4px;line-height:1.35}
      .rp.${scope} .hand .who{font-family:'Cairo',sans-serif;font-size:13px;color:var(--muted);border-bottom:3px solid var(--acc);padding-bottom:8px;margin-bottom:12px}
      .rp.${scope} .hand .prt{margin:0 0 8px;text-align:justify}.rp.${scope} .hand .prt b{font-family:'Cairo',sans-serif;color:var(--pri)}
      .rp.${scope} .hand ul{margin:0 0 8px;padding-inline-start:22px}.rp.${scope} .hand li{margin-bottom:3px}</style>`;
    const pg = document.createElement('div'); pg.className = 'pg';
    const lines = v.text.split(/\n+/).map((x) => x.trim()).filter(Boolean);
    let html = '', inList = false;
    lines.forEach((ln) => {
      if (/^[-•]\s*/.test(ln)) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${RT.esc(ln.replace(/^[-•]\s*/, ''))}</li>`; return; }
      if (inList) { html += '</ul>'; inList = false; }
      const m = ln.match(/^([^:：]{2,40})[:：]\s*(.*)$/);
      html += m ? `<p class="prt"><b>${RT.esc(m[1])}:</b> ${RT.esc(m[2])}</p>` : `<p class="prt">${RT.esc(ln)}</p>`;
    });
    if (inList) html += '</ul>';
    const m0 = r.meta || {};
    pg.innerHTML = `<div class="hand"><h1>${RT.esc(r.title)}</h1><div class="who">${RT.esc([RT.studentNames(r).join('، '), m0.instructor ? (r.lang === 'en' ? 'Supervisor: ' : 'إشراف: ') + m0.instructor : '', [m0.department, m0.college, m0.university].filter(Boolean).join(' / ')].filter(Boolean).join(' · '))}</div><div class="hb">${html}</div></div>`;
    host.appendChild(pg);
    const st = $('#stage'); st.innerHTML = ''; st.appendChild(host);
    await document.fonts.ready;
    // shrink the text until it fits on one page
    const hb = pg.querySelector('.hand');
    let fs = 17;
    hb.style.fontSize = fs + 'px';
    while (hb.scrollHeight <= hb.clientHeight + 1 && fs < 21) { fs += 0.5; hb.style.fontSize = fs + 'px'; }
    while (hb.scrollHeight > hb.clientHeight + 1 && fs > 11) { fs -= 0.5; hb.style.fontSize = fs + 'px'; }
    setBusy('أجهّز ورقة الملخص…');
    return await PX.pdf([pg], null, { title: r.title, author: m0.student, lang: r.lang === 'en' ? 'en' : 'ar' });
  }
  async function slides3PDF() {
    const r = S.rep;
    if ((!r.deck || deckStale(r)) && S.ai) await writeDeck();
    if (!r.deck) { toast('اكتب العرض أول من خانة «العرض».'); return null; }
    setBusy('أجهّز الشرائح ٣ بكل صفحة…');
    const th = RT.themeOf(r);
    const host = document.createElement('div');
    const scope = RT.newScope();
    host.className = `rp ${scope}`; host.dir = r.lang === 'en' ? 'ltr' : 'rtl';
    const S3 = `.rp.${scope}`;
    host.innerHTML = `<style>${RT.scopedCSS(th, r.lang, scope)}
      ${S3} .h3p{position:absolute;inset:40px 46px;display:grid;grid-template-rows:repeat(3,1fr);gap:22px}
      ${S3} .h3r{display:grid;grid-template-columns:440px 1fr;gap:18px;align-items:stretch}
      ${S3} .sl{width:440px;height:248px;border:1.5px solid #CBD2DE;border-radius:6px;overflow:hidden;position:relative;background:#fff;font-family:'Cairo','Tajawal',sans-serif}
      ${S3} .sl .bar{background:var(--pri);color:#fff;font-weight:700;font-size:16px;padding:8px 12px;border-bottom:3px solid var(--acc);line-height:1.35}
      ${S3} .sl ul{margin:10px 16px 0;padding-inline-start:18px;font-size:13.5px;line-height:1.6}
      ${S3} .sl .no{position:absolute;bottom:4px;inset-inline-end:8px;font-size:10px;color:var(--muted)}
      ${S3} .sl .im{position:absolute;bottom:18px;inset-inline-start:12px;max-width:44%;max-height:120px}
      ${S3} .nl{display:flex;flex-direction:column;justify-content:space-around;padding-top:8px}
      ${S3} .nl i{display:block;border-bottom:1px solid #C9CFDC;height:1px}</style>`;
    const figURLs = new Map();
    r.outline.forEach((s) => (((r.sections[s.id] || {}).blocks) || []).filter((b) => b.t === 'fig').forEach((b, k) => { const u = figURL(s.id, b); if (u) figURLs.set(`${s.id}#f${k}`, u); }));
    const list = r.deck.list;
    const pages = [];
    for (let k = 0; k < list.length; k += 3) {
      const pg = document.createElement('div'); pg.className = 'pg';
      pg.innerHTML = `<div class="h3p">${list.slice(k, k + 3).map((d, j) => `<div class="h3r"><div class="sl"><div class="bar">${RT.esc(d.title)}</div><ul>${d.points.slice(0, 5).map((p) => `<li>${RT.rich(p)}</li>`).join('')}</ul>${figURLs.get(d.show) ? `<img class="im" src="${RT.esc(figURLs.get(d.show))}" alt="">` : ''}<span class="no">${RT.pn(r, k + j + 1)}</span></div><div class="nl">${'<i></i>'.repeat(7)}</div></div>`).join('')}</div>`;
      host.appendChild(pg); pages.push(pg);
    }
    const st = $('#stage'); st.innerHTML = ''; st.appendChild(host);
    await document.fonts.ready;
    await Promise.all([...host.querySelectorAll('img')].map((im) => (im.complete ? 0 : new Promise((ok) => { im.onload = im.onerror = ok; }))));
    return await PX.pdf(pages, (i, n) => setBusy('أجهّز الشرائح ٣ بكل صفحة…', `صفحة ${RT.arNum(i)} من ${RT.arNum(n)}`), { title: r.title, lang: r.lang === 'en' ? 'en' : 'ar' });
  }

  /* ---------- what the student wants, print settings, references, extra pages ---------- */
  const wantsReport = (r) => r.output !== 'slides';
  const wantsSlides = (r) => r.output === 'slides' || r.output === 'both' || !r.output;
  const MOTIONS = [
    ['calm', 'هادئ', 'تلاشي ناعم بين الشرائح، والنقاط تظهر وحدة وحدة.', 'يناسب المناقشات الرسمية والأساتذة'],
    ['pro', 'احترافي', 'الشرائح تنزلق وتندفع، والنقاط تنكشف من تحت.', 'يناسب الهندسة والإدارة والعلوم'],
    ['lively', 'حيوي', 'تكبير وتغطية بين الأقسام، والنقاط تدور بخفة.', 'يناسب العروض الخفيفة والمراحل الأولى'],
    ['none', 'ثابت بدون حركة', 'بدون أي حركة أو انتقال.', 'يناسب الطباعة أو العرض على جهاز قديم'],
  ];
  function motionDemo(k) {
    if (k === 'none') return '<div class="mvd mvd-none"><div class="mvs s1"><b></b><i></i><i></i></div></div>';
    return `<div class="mvd mvd-${k}"><div class="mvs s1"><b></b><i></i><i></i><i></i></div><div class="mvs s2"><b></b><u></u><i></i></div><div class="mvs s3"><b></b><i></i><i></i></div></div>`;
  }
  function outputCard(r) {
    const o = r.output, sl = r.slides || {};
    return `<div class="card ${o ? '' : 'needs'}" id="outCard">
      <h3 class="card-t">شنو تريد؟</h3>
      <div class="chips">${[['report', 'تقرير <bdi dir="ltr">Word / PDF</bdi>'], ['slides', 'عرض بوربوينت'], ['both', 'الاثنين']].map(([k, t]) => `<button class="chipbtn ${o === k ? 'on' : ''}" data-out="${k}">${t}</button>`).join('')}</div>
      <p class="muted small">${o === 'slides' ? 'الأداة تجمع المحتوى أول، وبعدين تكتب العرض كشرائح: نقاط قصيرة ورسوم كبيرة، مو فقرات مقصوصة من تقرير.' : o === 'both' ? 'يطلع تقرير كامل، والعرض ينكتب لحاله كشرائح من نفس المحتوى.' : o === 'report' ? 'يطلع تقرير Word وPDF.' : 'اختار حتى تكتب الأداة المحتوى على هذا الأساس.'}</p>
      ${o === 'slides' || o === 'both' ? `
        <div class="grid2"><label class="fld"><span>عدد الشرائح</span><input id="slideCount" type="number" inputmode="numeric" min="6" max="40" value="${esc(sl.count || 12)}"></label></div>
        <p class="muted small">بدون الغلاف والفهرس والمصادر وشريحة الشكر.</p>
        <div class="fld"><span>خلفية شرائح البوربوينت</span></div>
        <div class="chips">
          <button class="chipbtn small ${sl.dark === false || (sl.dark == null && !RT.themeOf(r).darkSlide) ? 'on' : ''}" data-sdark="0">☀️ فاتح (كلاسيكي)</button>
          <button class="chipbtn small ${sl.dark === true || (sl.dark == null && RT.themeOf(r).darkSlide) ? 'on' : ''}" data-sdark="1">🌙 داكن لقاعات المناقشة</button>
        </div>
        <div class="fld"><span>الحركة بالعرض</span></div>
        <div class="motions">${MOTIONS.map(([k, t, d, w]) => `<button class="mcard ${(sl.motion || 'calm') === k ? 'on' : ''}" data-motion="${k}" aria-pressed="${(sl.motion || 'calm') === k}">${motionDemo(k)}<b class="mt">${t}</b><span class="mdsc">${d}</span><span class="mfor">${w}</span></button>`).join('')}</div>` : ''}
    </div>`;
  }
  function bindOutput(r) {
    $$('[data-out]').forEach((b) => (b.onclick = () => { r.output = b.dataset.out; r.slides = r.slides || { count: 12, motion: 'calm' }; save(r); render(); }));
    const c = $('#slideCount');
    if (c) c.addEventListener('input', () => { const n = Math.max(6, Math.min(40, parseInt(c.value, 10) || 0)); if (n) { r.slides.count = n; save(r); } });
    $$('[data-sdark]').forEach((b) => (b.onclick = () => { r.slides = r.slides || { count: 12, motion: 'calm' }; r.slides.dark = b.dataset.sdark === '1'; save(r); $$('[data-sdark]').forEach((x) => x.classList.toggle('on', x === b)); }));
    $$('[data-motion]').forEach((b) => (b.onclick = () => { r.slides.motion = b.dataset.motion; save(r); $$('[data-motion]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); }));
  }
  function printCard(r) {
    const en = r.lang === 'en', p = r.print || {}, th = RT.themeOf(r), pr = th.pr;
    const fonts = RT.PRINT_FONTS[en ? 'en' : 'ar'];
    const cur = en ? pr.font : th.font;
    const chip = (attr, val, label, on) => `<button class="chipbtn ${on ? 'on' : ''}" data-${attr}="${val}">${label}</button>`;
    return `<div class="card"><h3 class="card-t">إعدادات الطباعة</h3>
      <div class="fld"><span>نوع الخط</span></div>
      <div class="chips">${fonts.map(([k, t, w]) => chip('pfont', k, `${t}<small> · بالوورد ${w}</small>`, cur === k)).join('')}</div>
      <div class="fld"><span>حجم الخط</span></div>
      <div class="chips">${chip('psize', '', 'حسب التصميم', !p.pt)}${RT.PRINT_SIZES.map((n) => chip('psize', n, RT.pn(r, n), p.pt === n)).join('')}</div>
      <div class="fld"><span>تباعد الأسطر</span></div>
      <div class="chips">${chip('plh', '', 'حسب التصميم', !p.lh)}${RT.PRINT_LH.map((n) => chip('plh', n, n === 1 ? 'مفرد' : n === 2 ? 'مزدوج' : RT.pn(r, n), p.lh === n)).join('')}</div>
      <div class="fld"><span>الهوامش</span></div>
      <div class="chips">${chip('pmg', '', 'حسب التصميم', !p.margin)}${RT.PRINT_MARGINS.map((n) => chip('pmg', n, `${RT.pn(r, n)} سم`, p.margin === n)).join('')}</div>
      <div class="fld"><span>مكان رقم الصفحة</span></div>
      <div class="chips">${RT.PRINT_PNUM.map(([k, t]) => chip('ppn', k, t, (p.pnum || 'bc') === k)).join('')}</div>
      <p class="muted small">أغلب الأساتذة يطلبون خط ١٤ وتباعد ١٫٥ وهوامش ٢٫٥ سم. اسأل الطالب إذا عنده شروط.</p>
      <div class="fld"><span>للمكتبة (جاهز للطباعة)</span></div>
      <label class="chk"><input type="checkbox" id="pDuplex" ${p.duplex ? 'checked' : ''}> طباعة وجهين (الصفحات الزوجية معكوسة الهوامش)</label>
      <div class="chips">${[[0, 'بدون هامش تجليد'], [0.5, 'تجليد ٠٫٥ سم'], [1, 'تجليد ١ سم'], [1.5, 'تجليد ١٫٥ سم']].map(([n, t]) => chip('pbind', n, t, (+p.bind || 0) === n)).join('')}</div>
      <label class="chk"><input type="checkbox" id="pRight" ${p.chapterRight ? 'checked' : ''}> كل فصل يبدي بصفحة يمين (تنضاف صفحة فارغة إذا احتاج)</label>
    </div>`;
  }
  function bindPrint(r) {
    const p = (r.print = r.print || {});
    const set = (attr, key, num) => $$(`[data-${attr}]`).forEach((b) => (b.onclick = () => { const v = b.dataset[attr]; if (v === '') delete p[key]; else p[key] = num ? +v : v; save(r); render(); }));
    $$('[data-pfont]').forEach((b) => (b.onclick = () => { if (r.lang === 'en') p.fontEn = b.dataset.pfont; else { p.font = b.dataset.pfont; r.style = Object.assign({}, curStyle(r), { font: b.dataset.pfont }); } save(r); render(); }));
    set('psize', 'pt', true); set('plh', 'lh', true); set('pmg', 'margin', true); set('ppn', 'pnum', false);
    $$('[data-pbind]').forEach((b) => (b.onclick = () => { p.bind = +b.dataset.pbind; save(r); render(); }));
    const du = $('#pDuplex'); if (du) du.onchange = () => { p.duplex = du.checked; save(r); };
    const ri = $('#pRight'); if (ri) ri.onchange = () => { p.chapterRight = ri.checked; save(r); };
  }
  function citeCard(r) {
    const cur = RT.citeStyle(r);
    return `<div class="card"><h3 class="card-t">أسلوب المصادر</h3>
      <div class="chips">${[['apa', 'APA'], ['ieee', 'IEEE'], ['foot', 'حواشي سفلية']].map(([k, t]) => `<button class="chipbtn ${cur === k ? 'on' : ''}" data-cite="${k}">${t}</button>`).join('')}</div>
      <p class="muted small">${cur === 'ieee' ? 'IEEE: المصادر مرقمة بترتيب ظهورها بالنص، والشائع بالهندسة.' : cur === 'foot' ? 'حواشي سفلية: رقم صغير بالنص والمصدر كامل بأسفل نفس الصفحة، والشائع بالشريعة والقانون والآداب. وقائمة المصادر تبقى بالنهاية.' : 'APA: الشائع بالعلوم الإنسانية والإدارة والطب.'}${!r.cite ? ' اختارته الأداة حسب نوع التقرير.' : ''}</p>
    </div>`;
  }
  function bindCite(r) { $$('[data-cite]').forEach((b) => (b.onclick = () => { r.cite = b.dataset.cite; save(r); render(); })); }
  function extraCard(r) {
    const ex = r.extra || {};
    const written = r.outline.filter((s) => s.kind !== 'refs').some((s) => r.sections[s.id] && (r.sections[s.id].blocks || []).length);
    const row = (k, t, ph) => {
      const x = ex[k] || {};
      return `<label class="chk"><input type="checkbox" data-ex="${k}" ${x.on ? 'checked' : ''}> ${t}</label>
        ${x.on ? `<div class="exbox"><textarea data-extext="${k}" ${k === 'abstractEn' ? 'dir="ltr"' : ''} rows="${/^abstract/.test(k) ? 6 : 3}" placeholder="${esc(ph)}">${esc(x.text || '')}</textarea>
        ${/^abstract/.test(k) ? `<input data-exkw="${k}" value="${esc(x.keywords || '')}" placeholder="${k === 'abstractEn' ? 'Keywords' : 'الكلمات المفتاحية'}" ${k === 'abstractEn' ? 'dir="ltr"' : ''}>` : ''}
        <div class="row"><button class="btn small" data-exwrite="${k}" ${/^abstract/.test(k) && !written ? 'disabled' : ''}>${x.text ? 'أعد كتابتها' : 'اكتبها لي'}</button>${/^abstract/.test(k) && !written ? '<span class="muted small">تنكتب لحالها بعد ما تخلص الفقرات.</span>' : ''}</div></div>` : ''}`;
    };
    const lists = r.lists === true || (r.lists !== false && AI.isTech(r));
    return `<div class="card"><h3 class="card-t">صفحات إضافية</h3>
      ${row('dedication', 'الإهداء', 'مثلاً: إلى أمي وأبي…')}
      ${row('thanks', 'الشكر والتقدير', 'مثلاً: أشكر أستاذي المشرف…')}
      ${row('abstract', 'الملخص (الخلاصة) بأول التقرير', 'ينكتب من التقرير نفسه')}
      ${r.lang !== 'en' ? row('abstractEn', 'ملخص إنكليزي (Abstract) بآخر التقرير', 'Written from the report itself') : ''}
      ${r.mode === 'thesis' ? `<label class="chk"><input type="checkbox" id="supPage" ${r.extra && r.extra.supervisor === false ? '' : 'checked'}> صفحة إقرار المشرف (يوقعها المشرف بخط يده)</label>` : ''}
      <label class="chk"><input type="checkbox" id="lists" ${lists ? 'checked' : ''}> قائمة الأشكال والجداول بعد الفهرس</label>
    </div>`;
  }
  function bindExtra(r) {
    const ex = (r.extra = r.extra || {});
    $$('[data-ex]').forEach((c) => (c.onchange = () => { const k = c.dataset.ex; ex[k] = Object.assign(ex[k] || {}, { on: c.checked }); save(r); render(); }));
    $$('[data-extext]').forEach((t) => t.addEventListener('input', () => { ex[t.dataset.extext].text = t.value; save(r); }));
    $$('[data-exkw]').forEach((t) => t.addEventListener('input', () => { ex[t.dataset.exkw].keywords = t.value; save(r); }));
    const sp = $('#supPage'); if (sp) sp.onchange = () => { ex.supervisor = sp.checked; save(r); };
    $$('[data-exwrite]').forEach((b) => (b.onclick = () => writeFront(b.dataset.exwrite)));
    const l = $('#lists'); if (l) l.onchange = () => { r.lists = l.checked; save(r); };
  }
  async function writeFront(kind, quiet) {
    const r = S.rep;
    if (!aiNeeded()) return;
    const ex = (r.extra = r.extra || {});
    if (!quiet) setBusy(kind === 'abstract' ? 'أكتب الملخص من التقرير…' : kind === 'abstractEn' ? 'أكتب الملخص الإنكليزي…' : 'أكتبها…');
    try {
      const v = await AI.frontText(r, kind, { note: (ex[kind] || {}).text });
      if (v.text) { ex[kind] = Object.assign(ex[kind] || { on: true }, { text: v.text }); if (/^abstract/.test(kind) && v.keywords) ex[kind].keywords = v.keywords; save(r); }
    } catch (e) { if (!quiet) toast(AI.errText(e)); }
    if (!quiet) { setBusy(null); render(); }
  }
  // footnotes need each reference in full footnote form: missing ones are converted once
  async function ensureFoot(r) {
    if (RT.citeStyle(r) !== 'foot') return;
    const need = (r.sources || []).filter((s) => !s.foot && s.apa);
    if (!need.length || !aiNeeded()) return;
    try {
      const out = await AI.toFoot(need);
      out.forEach((x) => { const s = r.sources.find((y) => y.id === x.id); if (s && x.foot) s.foot = String(x.foot); });
      save(r);
    } catch (e) { /* keep APA text */ }
  }
  const needsRefForm = (r) => (RT.citeStyle(r) === 'ieee' && (r.sources || []).some((x) => !x.ieee)) || (RT.citeStyle(r) === 'foot' && (r.sources || []).some((x) => !x.foot));
  async function ensureRefForm(r) { await ensureIEEE(r); await ensureFoot(r); }
  // IEEE needs each reference in that form: missing ones are converted once
  async function ensureIEEE(r) {
    if (RT.citeStyle(r) !== 'ieee') return;
    const need = (r.sources || []).filter((s) => !s.ieee && s.apa);
    if (!need.length || !aiNeeded()) return;
    try {
      const out = await AI.toIEEE(need);
      out.forEach((x) => { const s = r.sources.find((y) => y.id === x.id); if (s && x.ieee) s.ieee = String(x.ieee); });
      save(r);
    } catch (e) { /* keep APA text */ }
  }
  // the presentation, written as slides
  const deckStale = (r) => !!(r.deck && r.outline.some((s) => r.sections[s.id] && (r.sections[s.id].at || 0) > r.deck.at));
  async function writeDeck() {
    const r = S.rep;
    if (!aiNeeded()) return false;
    setBusy('أكتب العرض شريحة شريحة…', 'نقاط قصيرة، ورسوم، وكلام المتكلم تحت كل شريحة');
    try {
      const list = await AI.deck(r, (r.slides && r.slides.count) || 12);
      if (!list.length) throw { code: 'invalid_json' };
      r.deck = { at: Date.now(), list };
      save(r);
      return true;
    } catch (e) { toast(AI.errText(e)); return false; }
    finally { setBusy(null); }
  }

  /* ---------- tidy a logo or photo: before and after, the student picks ---------- */
  let fixT = 0;
  async function openFixer(assetId, kind, done, key) {
    const box = $('#fixer');
    const src = aUrl(assetId);
    let info = { plain: false, transparent: false, small: false };
    try { info = await IMF.inspect(src); } catch (e) { toast('ما كدرت أفتح الصورة.'); return; }
    const o = { bg: kind === 'logo' && info.plain && !info.transparent, crop: true, enhance: true, rotate: 0 };
    let res = null;
    const draw = () => {
      box.innerHTML = `<div class="fx">
        <h3 class="card-t">${kind === 'logo' ? 'رتّب الشعار' : 'رتّب الصورة'}</h3>
        <div class="fxcmp"><figure><figcaption>قبل</figcaption><div class="chk"><img src="${esc(src)}" alt=""></div></figure><figure><figcaption>بعد</figcaption><div class="chk" id="fxAfter">${res ? `<img src="${esc(res.url)}" alt="">` : '<span class="muted small">أرتّب…</span>'}</div></figure></div>
        <div class="chips">
          <button class="chipbtn ${o.bg ? 'on' : ''}" data-fx="bg">شيل الخلفية</button>
          <button class="chipbtn ${o.crop ? 'on' : ''}" data-fx="crop">قص الأطراف الفارغة</button>
          <button class="chipbtn ${o.enhance ? 'on' : ''}" data-fx="enhance">وضوح وألوان</button>
        </div>
        <div class="row wrap-row"><span class="small">تعديل الميلان:</span><button class="btn small" data-rot="-1">↺ ١°</button><button class="btn small" data-rot="1">↻ ١°</button><button class="btn small" data-rot="-90">↺ ٩٠°</button><span class="small muted">${o.rotate ? RT.arNum(Math.abs(o.rotate)) + '°' : ''}</span></div>
        <p class="muted small">${!info.plain && !info.transparent ? 'الخلفية مو لون واحد، فتفريغها هنا ما يطلع نظيف. ' : ''}${info.small || kind === 'logo' ? 'إذا الشعار ضبابي، التحسين يساعد شوية بس. الأحسن «دوّر الشعار الرسمي».' : ''}</p>
        <div class="row wrap-row"><button class="btn acc" id="fxUse" ${res ? '' : 'disabled'}>استخدم المرتّب</button><button class="btn ghost" id="fxKeep">خلّي الأصلي</button>${kind === 'logo' && key ? `<button class="linkbtn" id="fxFind">دوّر الشعار الرسمي</button>` : ''}</div>
      </div>`;
      box.hidden = false;
      $$('[data-fx]', box).forEach((b) => (b.onclick = () => { o[b.dataset.fx] = !o[b.dataset.fx]; run(); }));
      $$('[data-rot]', box).forEach((b) => (b.onclick = () => { o.rotate = (o.rotate + +b.dataset.rot) % 360; run(); }));
      $('#fxKeep').onclick = () => { box.hidden = true; box.innerHTML = ''; };
      const ff = $('#fxFind'); if (ff) ff.onclick = () => { box.hidden = true; findLogo(key); };
      $('#fxUse').onclick = async () => {
        if (!res) return;
        setBusy('أحفظ الصورة…');
        try { const id = await putBlob(res.blob); box.hidden = true; box.innerHTML = ''; done(id); } catch (e) { toast('ما انحفظت الصورة.'); }
        setBusy(null);
      };
    };
    const run = () => {
      res = null; draw();
      const my = ++fixT;
      setTimeout(async () => {
        try { const r2 = await IMF.process(src, Object.assign({ keepPng: kind === 'logo' }, o)); if (my === fixT) { res = r2; draw(); } } catch (e) { if (my === fixT) toast('ما كدرت أرتّب الصورة.'); }
      }, 30);
    };
    run();
  }
  async function findLogo(k) {
    const r = S.rep;
    if (!aiNeeded()) return;
    const m = r.meta;
    if (!(k === 'dept' ? m.department || m.college : m.university)) { toast(k === 'dept' ? 'اكتب اسم القسم أو الكلية أول.' : 'اكتب اسم الجامعة أول.'); return; }
    setBusy('أدوّر الشعار الرسمي…');
    let list = [];
    try { list = await AI.findLogo(r, k); } catch (e) { setBusy(null); toast(AI.errText(e)); return; }
    setBusy(null);
    const box = $('#fixer');
    box.innerHTML = `<div class="fx"><h3 class="card-t">الشعار الرسمي</h3>
      ${list.length ? `<p class="small">هذني صفحات رسمية بيها الشعار. الأداة ما تكدر تجيب صورة من موقع ثاني، فافتح الصفحة، احفظ الشعار بجهازك، وارفعه هنا.</p>
      <ul class="lnk">${list.map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title || x.url)}</a> <span class="muted small">${esc(x.where === 'own site' ? 'موقعهم' : x.where === 'facebook' ? 'فيسبوك' : x.where === 'wikimedia' ? 'ويكيميديا' : '')}</span></li>`).join('')}</ul>` : '<p class="small">ما لكيت صفحة رسمية بيها الشعار. جرّب تكتب اسم الجامعة كامل.</p>'}
      <div class="row"><label class="btn acc"><input type="file" accept="image/*" data-logo="${k}" hidden id="fxUp">ارفع الشعار</label><button class="btn ghost" id="fxClose">سدّ</button></div></div>`;
    box.hidden = false;
    $('#fxClose').onclick = () => { box.hidden = true; box.innerHTML = ''; };
    $('#fxUp').onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      box.hidden = true; box.innerHTML = '';
      setBusy('أرفع الشعار…');
      try { const id = await putImage(file, 1400, true); r.logos[k] = id; r.logosOrig = r.logosOrig || {}; r.logosOrig[k] = id; save(r); } catch (err) { toast('ما انرفع الشعار.'); setBusy(null); return; }
      setBusy(null); render();
      openFixer(r.logos[k], 'logo', (nid) => { r.logos[k] = nid; save(r); render(); }, k);
    };
  }
  async function layout(mount) {
    const r = S.rep;
    await fontCSS();
    if (hasMath(r)) await MX.load();
    await document.fonts.ready;
    const logos = { uni: r.logos.uni ? aUrl(r.logos.uni) : '', dept: r.logos.dept ? aUrl(r.logos.dept) : '' };
    // chapters on new pages only for longer reports
    if (isBkR(r)) {
      // lessons follow on (a booklet should not grow); summary, past questions and the test start a page
      r.outline.forEach((s, i) => { s.newPage = i > 0 && s.kind === 'test'; }); // the summary and past questions follow on, a test starts its own page
      logos.pose = (r.poses || [])[0] ? aUrl(r.poses[0]) : '';
    } else r.outline.forEach((s, i) => { if (s.kind !== 'refs') s.newPage = (!!r.chapterBreak || !!(r.print && r.print.chapterRight) || r.mode === 'thesis') && i > 0; });
    const poses = isBkR(r) ? (r.poses || []).slice(1).concat((r.poses || []).slice(0, 1)).map(aUrl) : [];
    const res = RT.paginate(r, { mount, imgURL: figURL, logos, poses, tocSubs: isBkR(r) ? false : r.tocSubs, refsNewPage: r.pages >= 6 });
    await Promise.all($$('img', res.host).map((im) => (im.complete ? 0 : new Promise((ok) => { im.onload = im.onerror = ok; }))));
    return res;
  }
  async function buildPreview() {
    const box = $('#preview'); if (!box) return;
    box.innerHTML = '<p class="muted">أرتّب الصفحات…</p>';
    const stage = $('#stage'); stage.innerHTML = '';
    try {
      if (needsRefForm(S.rep)) { box.innerHTML = '<p class="muted">أرتّب المصادر بالأسلوب الي اخترته…</p>'; await ensureRefForm(S.rep); }
      laid = await layout(stage);
      // images may change heights after load: lay out again once loaded
      stage.innerHTML = ''; laid = await layout(stage);
      const n = laid.bodyPages;
      $('#pinfo').textContent = `${RT.arNum(laid.pages.length)} صفحة، منها ${RT.arNum(n)} كتابة (طلبت ${RT.arNum(S.rep.pages)})`;
      $('#pcount').textContent = Math.abs(n - S.rep.pages) > 1 ? (n > S.rep.pages ? 'التقرير طالع أطول من المطلوب. استخدم «قصّرها» على بعض الفقرات.' : 'التقرير طالع أقصر من المطلوب. استخدم «طوّلها» على بعض الفقرات.') : '';
      box.innerHTML = '';
      const sc = Math.min(1, (box.clientWidth - 8) / RT.W);
      laid.pages.forEach((p) => {
        const w = document.createElement('div'); w.className = 'pv'; w.style.width = RT.W * sc + 'px'; w.style.height = RT.H * sc + 'px';
        const clone = laid.host.cloneNode(false);
        clone.appendChild(laid.host.querySelector('style').cloneNode(true));
        clone.appendChild(p.el.cloneNode(true));
        clone.style.transform = `scale(${sc})`; clone.style.transformOrigin = 'top left';
        clone.style.position = 'absolute'; clone.style.left = '0'; clone.style.top = '0';
        w.appendChild(clone);
        box.appendChild(w);
      });
    } catch (e) { box.innerHTML = '<p class="warn">ما كدرت أرتّب الصفحات.</p>'; console.error(e); }
  }

  async function download(kind) {
    const r = S.rep;
    if (kind === 'pdf-each' || kind === 'docx-each') return downloadEach(kind.split('-')[0]);
    if (kind.startsWith('bk-')) {
      if (!S.dl) { toast('تنزيل الملفات مو متاح بهالعرض. جرّب مرة ثانية أو افتحها من Chrome.'); return; }
      const clean1 = (x) => String(x || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
      const k = kind.slice(3);
      try {
        const blob = await bkExtraPDF(k);
        setBusy(null); laid = null;
        if (!blob) { render(); return; }
        const nm = { key: r.lang === 'en' ? 'answer key' : 'أجوبة الاختبار', exam: (r.exam && r.exam.title) || 'امتحان', worksheet: r.lang === 'en' ? 'worksheet' : 'ورقة عمل' }[k];
        await S.dl.save({ filename: `${clean1(RT.teacherLine(r))} - ${clean1(r.title || r.meta.chapter) || 'ملزمة'} - ${nm}.pdf`.slice(0, 140), data: blob });
        render();
      } catch (e) { setBusy(null); RT.setSize({}); if (!(e && e.code === 'declined')) { toast(AI.errText(e) || 'ما كدرت أطلع الملف.'); console.error(e); } }
      return;
    }
    if (kind === 'handout' || kind === 'slides3') {
      if (!S.dl) { toast('تنزيل الملفات مو متاح بهالعرض. جرّب مرة ثانية أو افتحها من Chrome.'); return; }
      const clean0 = (x) => String(x || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
      try {
        const blob = kind === 'handout' ? await handoutPDF() : await slides3PDF();
        setBusy(null); laid = null;
        if (!blob) return;
        await S.dl.save({ filename: `${clean0(r.title) || 'تقرير'} - ${kind === 'handout' ? (r.lang === 'en' ? 'summary' : 'ملخص للجنة') : (r.lang === 'en' ? 'slides handout' : 'الشرائح للطباعة')}.pdf`.slice(0, 140), data: blob });
      } catch (e) { setBusy(null); if (!(e && e.code === 'declined')) { toast(AI.errText(e) || 'ما كدرت أطلع الملف.'); console.error(e); } }
      return;
    }
    if (!S.dl) { toast('تنزيل الملفات مو متاح بهالعرض. جرّب مرة ثانية أو افتحها من Chrome.'); return; }
    const clean = (x) => String(x || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
    const nm0 = RT.studentNames(r);
    const who = nm0.length > 1 ? `${nm0[0]} ${r.lang === 'en' ? 'et al' : 'وزملاؤه'}` : nm0[0] || '';
    const base = isBkR(r) ? [clean(RT.teacherLine(r)), clean(r.title || r.meta.chapter) || 'ملزمة'].filter(Boolean).join(' - ').slice(0, 120) : [clean(who), clean(r.title) || 'تقرير'].filter(Boolean).join(' - ').slice(0, 120);
    try {
      if (needsRefForm(r)) { setBusy('أرتّب المصادر بالأسلوب الي اخترته…'); await ensureRefForm(r); laid = null; }
      if (kind === 'pptx' && (!r.deck || deckStale(r)) && S.ai) { await writeDeck(); }
      if (!laid) { const st = $('#stage'); st.innerHTML = ''; laid = await layout(st); }
      // nothing half-made goes out: «undefined», {{E1}}, raw tags
      if (kind !== 'pptx') { const bad = RT.lintPages(r, laid.pages); if (bad) { setBusy(null); toast(`بصفحة ${RT.pn(r, bad.page)} في شي ما انكتب صح («${bad.text}»). أعد كتابة هذا الجزء من تبويب الكتابة قبل التحميل.`); return; } }
      let blob;
      if (kind === 'preview') {
        setBusy('أجهّز نسخة النموذج…');
        blob = await PX.pdf(laid.pages.map((p) => p.el), (i, n) => setBusy('أجهّز نسخة النموذج…', `صفحة ${RT.arNum(i)} من ${RT.arNum(n)}`), { watermark: r.lang === 'en' ? 'Rattibli · PREVIEW' : 'رتّبلي · نموذج' });
        setBusy(null);
        await S.dl.save({ filename: `${base} - ${r.lang === 'en' ? 'preview' : 'نموذج'}.pdf`, data: blob });
        return;
      }
      if (kind === 'pdf') {
        setBusy('أجهّز ملف PDF…');
        const prog = (i, n) => setBusy('أجهّز ملف PDF…', `صفحة ${RT.arNum(i)} من ${RT.arNum(n)}`);
        try { blob = await PX.pdf(laid.pages.map((p) => p.el), prog, { title: r.title, author: r.meta.student, lang: r.lang === 'en' ? 'en' : 'ar' }); } catch (e) {
          console.error(e);
          // the text PDF failed on this phone: fall back to page pictures so the student still gets a file
          blob = await EXP.pdf(laid.pages.map((p) => p.el), prog);
          toast('طلع الـPDF كصور هالمرة لأن النص ما اشتغل على هالجهاز.');
        }
      } else {
        setBusy(kind === 'docx' ? 'أجهّز ملف Word…' : 'أجهّز البوربوينت…');
        const ctx = await exportCtx(laid);
        blob = kind === 'docx' ? await EXP.word(r, ctx) : await EXP.slides(r, ctx);
      }
      setBusy(null);
      await S.dl.save({ filename: `${base}.${kind}`, data: blob });
    } catch (e) {
      setBusy(null);
      const code = e && e.code;
      if (code === 'declined') return;
      toast(code === 'host_unavailable' ? 'هذا التطبيق ما يحفظ ملفات. افتح الصفحة من متصفح Chrome ونزّل من هناك.' : 'ما كدرت أطلع الملف. جرّب مرة ثانية.');
      console.error(e);
    }
  }
  // one copy per student, each with their own name first on the cover
  async function downloadEach(kind) {
    const r = S.rep;
    if (!S.dl) { toast('تنزيل الملفات مو متاح بهالعرض. جرّب مرة ثانية أو افتحها من Chrome.'); return; }
    const names = RT.studentNames(r);
    const clean = (x) => String(x || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
    try {
      if (needsRefForm(r)) { setBusy('أرتّب المصادر بالأسلوب الي اخترته…'); await ensureRefForm(r); }
      for (let k = 0; k < names.length; k++) {
        r._first = names[k];
        setBusy(`أجهّز نسخة ${names[k]}…`, `${RT.arNum(k + 1)} من ${RT.arNum(names.length)}`);
        const st = $('#stage'); st.innerHTML = '';
        const l = await layout(st);
        let blob;
        if (kind === 'pdf') {
          try { blob = await PX.pdf(l.pages.map((p) => p.el), null, { title: r.title, author: names[k], lang: r.lang === 'en' ? 'en' : 'ar' }); } catch (e) { blob = await EXP.pdf(l.pages.map((p) => p.el)); }
        } else blob = await EXP.word(r, await exportCtx(l));
        setBusy(null);
        await S.dl.save({ filename: `${clean(names[k])} - ${clean(r.title) || 'تقرير'}.${kind}`.slice(0, 140), data: blob });
      }
    } catch (e) {
      if (!(e && e.code === 'declined')) { toast('ما كدرت أطلع كل النسخ. جرّب مرة ثانية.'); console.error(e); }
    } finally {
      delete r._first; setBusy(null); laid = null;
    }
  }
  async function exportCtx(l) {
    const r = S.rep;
    const figImgs = new Map();
    for (const s of r.outline) {
      for (const b of ((r.sections[s.id] || {}).blocks || [])) {
        if (b.t !== 'fig') continue;
        const u = figURL(s.id, b); if (!u) continue;
        try { figImgs.set(b, await EXP.rasterize(u, 1400, b.svg ? 'png' : 'jpg')); } catch (e) { /* skip */ }
      }
    }
    // equations as pictures: for slides, and for Word where a Word equation can't be made
    const eqPics = new Map();
    if (hasMath(r) && await MX.load()) {
      for (const s of r.outline) for (const b of ((r.sections[s.id] || {}).blocks || [])) {
        const texs = b.t === 'eq' ? [b.tex] : b.t === 'prob' ? (b.steps || []).map((x) => x.tex).filter(Boolean) : [];
        for (const t of texs) if (!eqPics.has(t)) { try { const im = await MX.png(t, true, 26); if (im) eqPics.set(t, im); } catch (e) { /* skip */ } }
      }
    }
    const logoImgs = {};
    for (const k of ['uni', 'dept']) if (r.logos[k]) { try { logoImgs[k] = await EXP.rasterize(aUrl(r.logos[k]), 900, 'png'); } catch (e) { /* skip */ } }
    let coverImg = null; const qrImgs = {};
    if (isBkR(r)) {
      try { coverImg = await EXP.rasterize((r.poses || [])[0] ? aUrl(r.poses[0]) : RT.svgData(RT.artSVG(RT.subjKind(r), l.theme)), 1000, 'png'); } catch (e) { /* skip */ }
      if (r.bx && r.bx.qr) for (const s of r.outline) { const u = (r.videos || {})[s.id]; if (u && /^https?:\/\//i.test(u)) { const q = RT.qrSVG(u); if (q) { try { qrImgs[s.id] = await EXP.rasterize(q, 300, 'png'); } catch (e) { /* skip */ } } } }
    }
    return { coverImg, qrImgs, theme: l.theme, tocEntries: l.tocEntries, lofRows: l.lofRows || [], figImgs, logoImgs, eqPics, deck: r.deck && !deckStale(r) ? r.deck.list : (r.deck ? r.deck.list : null) };
  }

  /* ---------- quality check ---------- */
  function checksHTML(c) {
    if (!c) return '<p class="muted small">يراجع الإملاء والقواعد ويصلحها، ويتأكد من ترتيب الفقرات، والاستشهادات، والمصادر، وعدد الصفحات.</p>';
    const icon = { ok: '✓', warn: '!', bad: '×' };
    return `<p class="muted small">آخر فحص: ${esc(new Date(c.at).toLocaleString('ar-IQ'))}</p><ul class="qc">${c.items.map((x) => `<li class="${x.lvl}"><b>${icon[x.lvl]}</b><span>${esc(x.text)}</span></li>`).join('')}</ul>`;
  }
  async function runChecks() {
    const r = S.rep;
    const items = [];
    const secs = r.outline.filter((s) => s.kind !== 'refs');
    const empty = secs.filter((s) => !(r.sections[s.id] && (r.sections[s.id].blocks || []).length));
    if (titleLangOff(r)) items.push({ lvl: 'warn', text: r.lang === 'en' ? 'التقرير إنكليزي والعنوان عربي. غيّر العنوان بتبويب «المعلومات» حتى يطلع الغلاف كله إنكليزي.' : 'التقرير عربي والعنوان إنكليزي. غيّر العنوان بتبويب «المعلومات».' });
    items.push(empty.length ? { lvl: 'bad', text: `فقرات فارغة: ${empty.map((s) => s.title).join('، ')}` } : { lvl: 'ok', text: 'كل فقرات المخطط مكتوبة وبنفس الترتيب.' });
    // order vs requested structure
    if (r.structure.trim()) {
      const want = r.structure.split('\n').map((x) => x.replace(/^[\s\d٠-٩.\-–•)(]+/, '').trim()).filter(Boolean);
      const got = secs.map((s) => s.title);
      const miss = want.filter((w) => !got.some((g) => g.includes(w.slice(0, 12)) || w.includes(g.slice(0, 12))));
      items.push(miss.length ? { lvl: 'warn', text: `هالعناوين من الترتيب المطلوب ما لكيتها بنفس الاسم: ${miss.join('، ')}` } : { lvl: 'ok', text: 'الترتيب يطابق الترتيب المطلوب.' });
    }
    // lengths
    const off = secs.filter((s) => r.sections[s.id] && Math.abs(secWords(r.sections[s.id]) - s.words) / s.words > 0.35);
    if (off.length) items.push({ lvl: 'warn', text: `طول هالفقرات بعيد عن المخطط: ${off.map((s) => `${s.title} (${RT.arNum(secWords(r.sections[s.id]))} من ${RT.arNum(s.words)})`).join('، ')}` });
    // citations
    const ids = new Set(r.sources.map((s) => s.id));
    const bad = new Set(); let cites = 0;
    secs.forEach((s) => (JSON.stringify((r.sections[s.id] || {}).blocks || []).match(/\[\[[^\]]+\]\]/g) || []).forEach((t) => t.slice(2, -2).split(/\s*,\s*/).forEach((id) => { cites++; if (!ids.has(id)) bad.add(id); })));
    if (bad.size) {
      secs.forEach((s) => { const b = r.sections[s.id]; if (!b) return; b.blocks.forEach((x) => { const fix = (t) => t.replace(/\[\[([^\]]+)\]\]/g, (m, g) => { const k = g.split(/\s*,\s*/).filter((id) => ids.has(id)); return k.length ? `[[${k.join(',')}]]` : ''; }); if (x.text) x.text = fix(x.text); if (x.items) x.items = x.items.map(fix); }); saveSec(s.id); });
      items.push({ lvl: 'warn', text: `شلت ${RT.arNum(bad.size)} استشهاد يأشر على مصدر مو موجود.` });
    }
    items.push(cites ? { lvl: 'ok', text: `${RT.arNum(cites)} استشهاد داخل النص، وكلها من قائمة المصادر.` } : { lvl: 'warn', text: 'ما بالتقرير استشهادات داخل النص.' });
    const used = RT.referencesList(r);
    const unv = used.filter((s) => !s.verified);
    items.push(unv.length ? { lvl: 'warn', text: `${RT.arNum(unv.length)} مصدر مستخدم غير موثّق (أصفر): رقم ${unv.map((s) => RT.arNum(s.n)).join('، ')}` } : { lvl: 'ok', text: `كل المصادر المستخدمة (${RT.arNum(used.length)}) موثّقة.` });
    // equations and worked examples (calculator check is free, so it runs every time)
    if (hasMath(r)) {
      await MX.load();
      let nP = 0, okP = 0, nE = 0; const badP = [], badE = [], badD = [];
      secs.forEach((s) => ((r.sections[s.id] || {}).blocks || []).forEach((b) => {
        if (b.t === 'prob') {
          nP++;
          const lc = localCheck(b);
          if (b.check && !RT.checkFresh(b)) b.check = null;
          if (lc.state === 'bad' && b.check) { b.check.state = 'bad'; b.check.errs = lc.errs; }
          if (RT.probOK(b)) okP++; else badP.push(`${s.title}: مثال (${RT.arNum(RT.eqIndex(r).prob.get(b))})`);
        }
        if (b.t === 'eq') { nE++; if ((b.check && b.check.state === 'bad') || MX.hasError(b.tex, true)) badE.push(`${s.title}: معادلة (${RT.arNum(RT.eqIndex(r).eqb.get(b))})`); }
        if (b.t === 'fig' && b.svg && b.dcheck && !b.dcheck.ok) badD.push(s.title);
      }));
      if (nE) items.push(badE.length ? { lvl: 'warn', text: `معادلات تحتاج نظرة: ${badE.join('، ')}` } : { lvl: 'ok', text: `${RT.arNum(nE)} معادلة مرقّمة، وكلها انرسمت وانراجعت.` });
      if (nP) items.push(badP.length ? { lvl: 'warn', text: `أمثلة ما تأكدت من حلها (تطلع بالأصفر): ${badP.join('، ')}. افتح تبويب «الكتابة» واضغط «صلّح المسألة».` } : { lvl: 'ok', text: `${RT.arNum(okP)} مثال محلول: كل خطوة انحسبت بالحاسبة بوحداتها، وحل ثاني مستقل طلع نفس الجواب.` });
      if (badD.length) items.push({ lvl: 'warn', text: `رسوم بيها ملاحظات: ${badD.join('، ')}` });
    }
    // figures
    const noCap = []; const noImg = [];
    secs.forEach((s) => ((r.sections[s.id] || {}).blocks || []).forEach((b) => { if (b.t === 'fig') { if (!b.caption) noCap.push(s.title); if (!figURL(s.id, b)) noImg.push(s.title); } }));
    if (noImg.length) items.push({ lvl: 'warn', text: `أشكال بدون صورة (ما تطلع بالملف): ${noImg.join('، ')}` });
    if (noCap.length) items.push({ lvl: 'warn', text: `أشكال بدون عنوان: ${noCap.join('، ')}` });
    // duplicates
    const seen = new Map(); let dup = 0;
    secs.forEach((s) => ((r.sections[s.id] || {}).blocks || []).forEach((b) => { if (b.t === 'p' && b.text.length > 80) { const k = b.text.slice(0, 80); if (seen.has(k)) dup++; else seen.set(k, 1); } }));
    if (dup) items.push({ lvl: 'warn', text: `${RT.arNum(dup)} فقرة مكررة تقريباً.` });
    // AI proofreading
    let fixed = 0;
    const notes = [];
    if (S.ai) {
      const todo = secs.map((s, i) => i).filter((i) => r.sections[r.outline[i].id]);
      for (let k = 0; k < todo.length; k++) {
        const i = todo[k];
        setBusy('أراجع الإملاء والترتيب…', `${RT.arNum(k + 1)} من ${RT.arNum(todo.length)}: ${r.outline[i].title}`);
        try {
          const res = await AI.proofread(r, i);
          const blocks = r.sections[r.outline[i].id].blocks;
          (res.fixes || []).forEach((f) => {
            const b = blocks[+f.b]; if (!b || !f.find || f.find === f.replace || /\[\[/.test(f.find)) return;
            if (b.text && b.text.split(f.find).length === 2) { b.text = b.text.replace(f.find, f.replace); fixed++; }
            else if (b.items) { const j = b.items.findIndex((x) => x.split(f.find).length === 2); if (j >= 0) { b.items[j] = b.items[j].replace(f.find, f.replace); fixed++; } }
          });
          (res.notes || []).forEach((n) => notes.push(`${r.outline[i].title}: ${n}`));
          saveSec(r.outline[i].id);
        } catch (e) { notes.push(`${r.outline[i].title}: ما انفحصت (${AI.errText(e)})`); if (e.code === 'rate_limited' || e.code === 'not_granted') break; }
      }
      items.push({ lvl: 'ok', text: fixed ? `صلّحت ${RT.arNum(fixed)} خطأ إملائي أو لغوي.` : 'ما لكيت أخطاء إملائية.' });
      notes.forEach((n) => items.push({ lvl: 'warn', text: n }));
    }
    // page count
    setBusy('أعد الصفحات…');
    const st = $('#stage'); st.innerHTML = '';
    laid = await layout(st);
    const n = laid.bodyPages;
    items.push(Math.abs(n - r.pages) <= 1 ? { lvl: 'ok', text: `صفحات الكتابة ${RT.arNum(n)}، قريبة من المطلوب.` } : { lvl: 'warn', text: `صفحات الكتابة ${RT.arNum(n)} والمطلوب ${RT.arNum(r.pages)}. استخدم «طوّلها» أو «قصّرها» على الفقرات.` });
    if (laid.tocOverflow) items.push({ lvl: 'warn', text: 'الفهرس طويل. شيل علامة «العناوين الفرعية تطلع بالفهرس».' });
    r.checks = { at: Date.now(), items };
    save(r);
    setBusy(null);
    render();
  }

  /* ================= boot ================= */
  async function boot() {
    renderHome();
    const c = window.claude;
    if (!c || !c.use) { S.local = true; S.reports = Object.values(lsGet()).map(mainDoc); render(); return; }
    const [db, user, assets, dl] = await Promise.all([c.use('db'), c.use('user'), c.use('assets'), c.use('downloads')].map((p) => p.catch(() => null)));
    S.ai = await AI.init();
    S.assets = assets; S.dl = dl;
    try { S.uid = user ? await user.id() : null; } catch (e) { S.uid = null; }
    if (db && S.uid) S.db = db; else S.local = true;
    try { await loadList(); } catch (e) { toast('ما كدرت أجيب التقارير المحفوظة. حدّث الصفحة.'); }
    // reopen the report that was open before a reload
    const hot = c.hot;
    if (hot && hot.ready) {
      hot.snapshot(() => ({ rid: S.rep && S.rep.id, tab: S.tab }));
      hot.ready(async (d) => { if (d && d.rid && !S.rep) { await openReport(d.rid); if (d.tab) { S.tab = d.tab; render(); } } });
    }
    loadPresets().then(() => { if (S.rep && S.tab === 'info') render(); });
    if (!S.rep) render();
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSaves(); });
  window.addEventListener('pagehide', () => { flushSaves(); });
  boot();
}
