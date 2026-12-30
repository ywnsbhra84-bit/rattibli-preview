/* رتّبلي — shell: sign in / sign up, the account strip and wallet sheet, then it starts the report tool. */
(function () {
  'use strict';
  const RB = window.RB, sb = RB.sb, C = window.RB_CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => Number(n || 0).toLocaleString('ar-IQ');
  const ADMIN = /admin\.html$/.test(location.pathname);
  let ME = null, started = false;

  const LOGO = '<img src="img/rattibli-logo.svg" alt="رتّبلي" class="rb-logo">';

  function bar() {
    let el = $('#rbbar');
    if (!el) { el = document.createElement('div'); el.id = 'rbbar'; document.body.insertBefore(el, document.body.firstChild); }
    return el;
  }
  function toast(msg) {
    let t = $('#rbtoast');
    if (!t) { t = document.createElement('div'); t.id = 'rbtoast'; document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 4500);
  }
  RB.toast = toast;

  /* ---------------- sign in / sign up ---------------- */
  function normUser(s) {
    return String(s || '').trim().toLowerCase().replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[\s+-]/g, '');
  }
  function authScreen(mode) {
    mode = mode || 'in';
    const root = ADMIN ? $('#adm') : $('#app');
    bar().innerHTML = '';
    root.innerHTML = `
      <section class="rb-auth">
        <div class="rb-auth-card">
          ${LOGO}
          ${ADMIN ? '<h1>لوحة إدارة رتّبلي</h1>' : ''}
          <p class="muted">${ADMIN ? 'ادخل بحساب المدير.' : 'تقارير جامعية وملازم مرتبة، بمصادر حقيقية، وتطلع Word وPDF وبوربوينت.'}</p>
          ${ADMIN ? '' : `<div class="rb-tabs" role="tablist"><button class="rb-tab ${mode === 'in' ? 'on' : ''}" data-m="in">دخول</button><button class="rb-tab ${mode === 'up' ? 'on' : ''}" data-m="up">حساب جديد</button></div>`}
          <form id="rbForm" autocomplete="on">
            ${mode === 'up' ? `
              <div class="rb-kind"><label><input type="radio" name="kind" value="student" checked> طالب</label><label><input type="radio" name="kind" value="office"> مكتب</label></div>
              <label class="fld"><span>الاسم</span><input name="name" required maxlength="80" autocomplete="name"></label>
              <label class="fld rb-office" hidden><span>اسم المكتب</span><input name="office_name" maxlength="80"></label>
              <label class="fld"><span>رقم الموبايل <small class="muted">(حتى نتواصل وياك)</small></span><input name="phone" inputmode="tel" maxlength="20" autocomplete="tel"></label>` : ''}
            <label class="fld"><span>اسم المستخدم</span><input name="username" required maxlength="24" autocomplete="username" dir="ltr" placeholder="${mode === 'up' ? 'حروف إنكليزية أو أرقام، مثلاً ali.hassan' : ''}"></label>
            <label class="fld"><span>كلمة السر</span><input name="password" type="password" required minlength="8" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" dir="ltr"></label>
            ${mode === 'up' ? '<label class="fld"><span>أعد كلمة السر</span><input name="password2" type="password" required minlength="8" autocomplete="new-password" dir="ltr"></label><p class="muted small">كلمة السر 8 أحرف أو أكثر. لا تعطيها لأحد.</p>' : ''}
            <p class="rb-err" id="rbErr" hidden></p>
            <button class="btn big acc rb-wide" type="submit">${mode === 'up' ? 'سوّي الحساب' : 'ادخل'}</button>
          </form>
          ${mode === 'in' && !ADMIN ? '<p class="muted small">نسيت كلمة السر؟ راسل الإدارة حتى نغيرها إلك.</p>' : ''}
          ${!ADMIN ? '<p class="small" style="margin-top:10px;text-align:center"><a href="welcome.html" style="color:var(--teal);font-weight:700;text-decoration:none">← رجوع لجولة مدينة رتّبلي والأسعار</a></p>' : ''}
        </div>
      </section>`;
    root.querySelectorAll('.rb-tab').forEach((b) => (b.onclick = () => authScreen(b.dataset.m)));
    root.querySelectorAll('input[name=kind]').forEach((r) => (r.onchange = () => { const o = root.querySelector('.rb-office'); if (o) o.hidden = r.value !== 'office' || !r.checked; }));
    $('#rbForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const f = Object.fromEntries(new FormData(ev.target).entries());
      const err = $('#rbErr'); err.hidden = true;
      const show = (m) => { err.textContent = m; err.hidden = false; };
      const btn = ev.target.querySelector('button[type=submit]'); btn.disabled = true;
      try {
        const username = normUser(f.username);
        if (mode === 'up') {
          if (f.password !== f.password2) { show('كلمتين السر مو متطابقات.'); return; }
          const d = await RB.api('signup', { username, password: f.password, name: f.name, phone: f.phone, kind: f.kind, office_name: f.office_name });
          if (!d.ok) { show(d.message || 'ما انسوى الحساب.'); return; }
        }
        const { error } = await sb.auth.signInWithPassword({ email: `${username}@${C.emailDomain}`, password: f.password });
        if (error) { show(/invalid/i.test(error.message) ? 'اسم المستخدم أو كلمة السر غلط.' : 'ما كدرت أدخل. تأكد من النت وجرّب.'); return; }
        await afterLogin();
      } catch (e) { show((e && e.message) || 'صار خطأ. جرّب مرة ثانية.'); }
      finally { btn.disabled = false; }
    };
  }

  /* ---------------- account ---------------- */
  function planText(a) {
    if (a.kind === 'admin') return 'مدير';
    if (a.kind === 'office') {
      if (!a.plan_until) return 'الاشتراك مو مفعّل';
      const d = new Date(a.plan_until);
      return d.getTime() > Date.now() ? `الاشتراك لحد ${d.toLocaleDateString('ar-IQ')}` : 'الاشتراك منتهي';
    }
    return `الرصيد ${num(a.balance_iqd)} د.ع`;
  }
  async function refresh() {
    const d = await RB.api('me');
    if (!d.ok) {
      if (d.code === 'session_expired' || d.code === 'no_account') { await sb.auth.signOut(); authScreen('in'); return null; }
      throw d;
    }
    ME = d; RB.me = d;
    drawBar();
    return d;
  }
  function drawBar() {
    if (!ME) return;
    const a = ME.account;
    const warn = (a.kind === 'student' && a.balance_iqd <= 0) || (a.kind === 'office' && (!a.plan_until || new Date(a.plan_until).getTime() < Date.now()));
    bar().innerHTML = `<div class="rb-bar-in">${LOGO}<span class="rb-who">${esc(a.office_name || a.name || a.username)}</span>
      <button class="rb-pill ${warn ? 'warn' : ''}" id="rbWallet">${esc(planText(a))}</button>
      ${a.kind === 'admin' && !ADMIN ? '<a class="rb-pill" href="admin.html">الإدارة</a>' : ''}
      ${a.kind === 'admin' ? '<button class="rb-pill" id="rbClaude">افتح بأداة Claude</button>' : ''}
      ${ADMIN ? '<a class="rb-pill" href="index.html">التطبيق</a>' : ''}
      <button class="rb-pill ghost" id="rbAcc">حسابي</button></div>`;
    // admin only: the same tool on claude.ai, which writes with his own Claude subscription.
    // In the Android app a link to another site opens outside the app (Chrome or the Claude app).
    const cl = $('#rbClaude');
    if (cl) cl.onclick = () => {
      const url = 'https://claude.ai/artifact/T15nwLS6PgjU8QpJUbiP5A';
      if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) location.href = url;
      else window.open(url, '_blank', 'noopener');
    };
    $('#rbWallet').onclick = () => sheet();
    $('#rbAcc').onclick = () => sheet();
  }

  function sheet(note) {
    if (!ME) return;
    const a = ME.account, p = ME.prices || {}, pay = ME.payment || {};
    let ov = $('#rbSheet');
    if (!ov) { ov = document.createElement('div'); ov.id = 'rbSheet'; ov.className = 'ovl'; document.body.appendChild(ov); }
    const tiers = (p.report_tiers || []).slice().sort((x, y) => x.max_pages - y.max_pages);
    let prev = 0;
    const tierRows = tiers.map((t) => { const from = prev + 1; prev = t.max_pages; return `<tr><td>${t.max_pages >= 999 ? `أكثر من ${num(from - 1)} صفحة` : `${num(from)} إلى ${num(t.max_pages)} صفحة`}</td><td>${num(t.iqd)} د.ع</td></tr>`; }).join('');
    const extraRows = [
      p.format_only_iqd ? `<tr><td>تنسيق تقرير جاهز</td><td>${num(p.format_only_iqd)} د.ع</td></tr>` : '',
      p.deck_iqd ? `<tr><td>عرض بوربوينت فقط</td><td>${num(p.deck_iqd)} د.ع</td></tr>` : '',
    ].join('');
    const methods = (pay.methods || []).filter((m) => m.name).map((m) => `<li><b>${esc(m.name)}</b>${m.detail ? `: <span dir="ltr">${esc(m.detail)}</span>` : ''}</li>`).join('');
    const reqs = (ME.requests || []).map((r) => `<li>${new Date(r.at).toLocaleDateString('ar-IQ')} · ${r.amount_iqd ? num(r.amount_iqd) + ' د.ع' : ''} ${esc(r.method || '')} · <b>${{ open: 'قيد المراجعة', done: 'تم', rejected: 'مرفوض' }[r.status] || r.status}</b></li>`).join('');
    const unl = (ME.unlocks || []).slice(0, 8).map((u) => `<li>${esc(u.title || 'تقرير')} · ${num(u.pages)} صفحة · ${num(u.paid_iqd)} د.ع</li>`).join('');
    const wa = pay.contact_whatsapp ? String(pay.contact_whatsapp).replace(/\D/g, '') : '';
    const tg = pay.contact_telegram ? String(pay.contact_telegram).replace(/^@/, '').replace(/[^\w]/g, '') : '';
    ov.innerHTML = `<div class="card rb-sheet" role="dialog" aria-label="حسابي">
      <div class="row between"><h3 class="card-t">حسابي</h3><button class="x" id="rbClose" aria-label="سكّر">×</button></div>
      ${note ? `<p class="warn">${esc(note)}</p>` : ''}
      <p><b>${esc(a.name || '')}</b> ${a.office_name ? '· ' + esc(a.office_name) : ''}<br><span class="muted small" dir="ltr">${esc(a.username)}</span></p>
      <p class="rb-big">${esc(planText(a))}</p>
      ${a.kind === 'student' ? `<h4>الأسعار</h4><p class="muted small">تدفع مرة وحدة لكل تقرير، أول ما تبدي الكتابة، حسب عدد الصفحات. بعدها تعدّل وتنزّل بقدر ما تريد.</p><table class="rb-tbl">${tierRows}${extraRows}</table>` : ''}
      ${a.kind === 'office' ? `<p class="muted small">اشتراك المكتب شهري: تكتب تقارير وملازم بقدر ما تحتاج خلال الشهر.${p.office_month_iqd ? ` السعر ${num(p.office_month_iqd)} د.ع بالشهر.` : ''}</p>` : ''}
      ${a.kind !== 'admin' ? `
      <h4>${a.kind === 'office' ? 'تجديد الاشتراك' : 'شحن الرصيد'}</h4>
      ${methods ? `<ul class="rb-list">${methods}</ul>` : ''}
      ${pay.note ? `<p class="muted small">${esc(pay.note)}</p>` : ''}
      <form id="rbReq" class="rb-req">
        <label class="fld"><span>المبلغ الي دفعته (دينار)</span><input name="amount_iqd" inputmode="numeric" required></label>
        <label class="fld"><span>طريقة الدفع</span><input name="method" list="rbMethods" required><datalist id="rbMethods">${(pay.methods || []).map((m) => `<option value="${esc(m.name)}">`).join('')}</datalist></label>
        <label class="fld"><span>آخر أرقام الحوالة أو اسم المرسل</span><input name="ref" maxlength="60"></label>
        <label class="fld"><span>صورة إيصال التحويل <small class="muted">(اختياري)</small></span><input name="receipt" type="file" accept="image/*"></label>
        <label class="fld"><span>ملاحظة <small class="muted">(اختياري)</small></span><input name="note" maxlength="300"></label>
        <button class="btn acc" type="submit">دفعت، ثبّت طلبي</button>
      </form>
      ${wa || tg ? `<p class="row wrap-row">${wa ? `<a class="btn small" href="https://wa.me/${wa}" target="_blank" rel="noopener">راسلنا واتساب</a>` : ''}${tg ? `<a class="btn small" href="https://t.me/${tg}" target="_blank" rel="noopener">راسلنا تلگرام</a>` : ''}</p>` : ''}
      ${reqs ? `<h4>طلباتك</h4><ul class="rb-list">${reqs}</ul>` : ''}
      ${unl ? `<h4>تقاريرك المدفوعة</h4><ul class="rb-list">${unl}</ul>` : ''}
      <details class="rb-code"><summary>عندك رمز إداري؟</summary><form id="rbClaim" class="row"><input name="code" dir="ltr" style="flex:1" placeholder="الرمز"><button class="btn small" type="submit">فعّل</button></form></details>` : '<p><a class="btn" href="admin.html">افتح لوحة الإدارة</a></p>'}
      <p><button class="btn ghost" id="rbOut">سجّل خروج</button></p>
    </div>`;
    ov.hidden = false;
    $('#rbClose').onclick = () => (ov.hidden = true);
    ov.onclick = (e) => { if (e.target === ov) ov.hidden = true; };
    $('#rbOut').onclick = async () => { await sb.auth.signOut(); location.reload(); };
    const rq = $('#rbReq');
    if (rq) rq.onsubmit = async (ev) => {
      ev.preventDefault();
      const btn = rq.querySelector('button[type=submit]');
      btn.disabled = true;
      try {
        const fd = new FormData(rq);
        const file = fd.get('receipt');
        let receipt_path = '';
        if (file && file instanceof File && file.size > 0 && RB.uploadReceipt) {
          toast('جاري رفع صورة الإيصال…');
          const up = await RB.uploadReceipt(file);
          receipt_path = up.id;
        }
        const f = {
          kind: a.kind === 'office' ? 'plan' : 'balance',
          amount_iqd: String(fd.get('amount_iqd') || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''),
          method: String(fd.get('method') || ''),
          ref: String(fd.get('ref') || ''),
          note: String(fd.get('note') || ''),
          receipt_path,
        };
        const d = await RB.api('request', f);
        if (!d.ok) { toast(d.message || 'ما انرسل الطلب.'); return; }
        toast('وصلنا طلبك. راح نراجعه ونضيف رصيدك بأقرب وقت.');
        await refresh(); sheet();
      } catch (e) {
        toast((e && e.message) || 'ما انرسل الطلب. جرّب مرة ثانية.');
      } finally {
        btn.disabled = false;
      }
    };
    const cl = $('#rbClaim');
    if (cl) cl.onsubmit = async (ev) => {
      ev.preventDefault();
      const d = await RB.api('claim_admin', { code: new FormData(cl).get('code') });
      if (!d.ok) { toast(d.message || 'الرمز غلط.'); return; }
      toast('صرت مدير.'); await refresh(); sheet();
    };
  }
  RB.openWallet = sheet;

  /* ---------------- start ---------------- */
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.body.appendChild(s); });
  }
  async function afterLogin() {
    const d = await refresh();
    if (!d) return;
    if (ADMIN) { if (window.RBAdmin) window.RBAdmin.start(d); return; }
    if (started) return;
    started = true;
    $('#app').innerHTML = '<section class="hero"><div class="hero-in"><h1>رتّبلي</h1><p>لحظة، أجهّز الأداة…</p></div></section>';
    await loadScript('js/app.js?v=' + encodeURIComponent(C.version));
  }

  window.addEventListener('rb:wallet', (e) => { refresh().then(() => sheet(e.detail && e.detail.message)); });
  window.addEventListener('rb:used', () => { clearTimeout(refresh.t); refresh.t = setTimeout(() => refresh().catch(() => {}), 1500); });
  window.addEventListener('rb:login', () => { toast('انتهت الجلسة. ادخل من جديد.'); });

  (async function boot() {
    try {
      if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
        const P = window.Capacitor.Plugins || {};
        if (P.StatusBar) {
          P.StatusBar.setBackgroundColor({ color: '#1E2A4A' }).catch(() => {});
          P.StatusBar.setStyle({ style: 'DARK' }).catch(() => {});
        }
        if (P.App && P.App.addListener) {
          P.App.addListener('backButton', ({ canGoBack }) => {
            const backBtn = document.querySelector('#gBack, #tBack, #backBtn');
            if (backBtn) { backBtn.click(); return; }
            if (canGoBack) history.back();
            else P.App.minimizeApp ? P.App.minimizeApp() : P.App.exitApp();
          });
        }
      }
    } catch (e) { /* ignore */ }
    const { data } = await sb.auth.getSession();
    if (data && data.session) {
      try { await afterLogin(); } catch (e) { toast('ما وصلت للسيرفر. تأكد من النت وحدّث الصفحة.'); }
    } else {
      const qs = new URLSearchParams(location.search);
      if (!ADMIN && !qs.has('login') && !qs.has('signup')) {
        location.replace('welcome.html');
        return;
      }
      authScreen(qs.has('signup') ? 'up' : 'in');
    }
  })();
})();
