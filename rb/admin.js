/* رتّبلي — admin panel: accounts, payments, requests, prices and settings. */
(function () {
  'use strict';
  const RB = window.RB;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => Number(n || 0).toLocaleString('ar-IQ');
  const digits = (s) => String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d-]/g, '');
  const day = (t) => (t ? new Date(t).toLocaleDateString('ar-IQ') : '');
  const KIND = { student: 'طالب', office: 'مكتب', admin: 'مدير' };
  let D = null, SET = null, Q = '';

  async function load() {
    D = await RB.api('admin_overview', { q: Q });
    if (!D.ok) { $('#adm').innerHTML = `<div class="wrap"><p class="warn">${esc(D.message || 'ما عندك صلاحية.')}</p></div>`; return false; }
    const s = await RB.api('admin_settings', {});
    SET = s.ok ? s.settings : {};
    return true;
  }
  const name = (uid) => { const a = (D.accounts || []).find((x) => x.user_id === uid); return a ? (a.office_name || a.name || a.username) + ' (' + a.username + ')' : uid.slice(0, 8); };

  function draw() {
    const st = D.stats || {};
    const prov = Object.entries(st.providers || {}).map(([k, v]) => `${k}: ${num(v)}`).join('، ');
    $('#adm').innerHTML = `<div class="wrap">
      <h1>لوحة الإدارة</h1>
      <p class="muted small">كل شي هنا يخص رتّبلي بس. الدفع يدوي: تستلم الفلوس، وتضيف الرصيد أو الأيام من هنا.</p>
      <div class="stats" style="margin:12px 0">
        <div class="stat"><b>${num(D.total_accounts ?? (D.accounts || []).length)}</b>حساب</div>
        <div class="stat"><b>${num(st.paid_reports)}</b>تقرير مدفوع هالشهر</div>
        <div class="stat"><b>${num(st.income_iqd)}</b>دينار مسجلة هالشهر</div>
        <div class="stat"><b>${num(st.calls)}</b>طلب كتابة هالشهر${st.fails ? `<br><span class="small muted">${num(st.fails)} فشل</span>` : ''}</div>
      </div>
      ${prov ? `<p class="muted small">المزودين الي جاوبوا هالشهر: ${esc(prov)}</p>` : ''}

      <div class="card"><h3 class="card-t">الطلبات وبلاغات الدعم المفتوحة (${num((D.requests || []).length)})</h3>
        ${(D.requests || []).map((r) => `<div class="req" ${r.kind === 'help' ? 'style="border-right:4px solid #108A78;padding-right:10px"' : ''}>
          <div><b>${esc(name(r.user_id))}</b> · ${day(r.at)} · <span class="tag ${r.kind === 'help' ? 'office' : ''}">${{ balance: 'شحن رصيد', plan: 'اشتراك مكتب', help: '🛡️ بلاغ / طلب تعديل' }[r.kind] || r.kind}</span></div>
          <div>${r.amount_iqd ? `<b>${num(r.amount_iqd)} د.ع</b>` : ''} ${esc(r.method || '')} ${r.ref ? (r.kind === 'help' ? '· الملف: <b>' + esc(r.ref) + '</b>' : '· الحوالة: <span dir="ltr">' + esc(r.ref) + '</span>') : ''}</div>
          ${r.note ? `<div class="small" style="margin-top:4px">${esc(r.note)}</div>` : ''}
          ${r.receipt_path && RB.assetUrl ? `<div style="margin-top:4px"><a class="btn small ghost" href="${esc(RB.assetUrl(r.receipt_path))}" target="_blank" rel="noopener">📎 عرض صورة الإيصال</a></div>` : ''}
          <div class="row wrap-row" style="margin-top:6px">
            ${r.kind === 'help'
              ? `<button class="btn small acc" data-rq-done="${r.id}">تمت المعالجة ✓</button><button class="btn small ghost" data-rq-no="${r.id}">إغلاق</button>`
              : (r.kind === 'plan'
                ? `<input class="in" data-rq-days="${r.id}" inputmode="numeric" value="30" style="width:74px" aria-label="عدد الأيام" title="عدد الأيام"><button class="btn small acc" data-rq-plan="${r.id}" data-u="${r.user_id}" data-amt="${r.amount_iqd || 0}" data-m="${esc(r.method || '')}">استلمت، فعّل الاشتراك</button><button class="btn small danger" data-rq-no="${r.id}">ما وصلني، ارفض</button>`
                : `<button class="btn small acc" data-rq-add="${r.id}" data-u="${r.user_id}" data-amt="${r.amount_iqd || 0}" data-m="${esc(r.method || '')}">استلمت، أضف ${num(r.amount_iqd)} د.ع</button><button class="btn small danger" data-rq-no="${r.id}">ما وصلني، ارفض</button>`)}
          </div></div>`).join('') || '<p class="muted">ماكو طلبات أو بلاغات مفتوحة.</p>'}
      </div>

      <div class="card"><div class="row between wrap-row"><h3 class="card-t">الحسابات</h3>
        <form id="aq" class="row"><input class="in" name="q" value="${esc(Q)}" placeholder="دوّر بالاسم أو الموبايل" style="width:220px"><button class="btn small">دوّر</button></form></div>
        ${(D.accounts || []).map(accRow).join('') || '<p class="muted">ماكو حسابات.</p>'}
      </div>

      ${settingsCard()}
    </div>`;
    bind();
  }

  function accRow(a) {
    const plan = a.kind === 'office' ? (a.plan_until ? (new Date(a.plan_until) > new Date() ? 'لحد ' + day(a.plan_until) : 'منتهي') : 'مو مفعّل') : '';
    return `<details class="acc-row" data-u="${a.user_id}"><summary>
      <b>${esc(a.office_name || a.name || a.username)}</b><span class="muted small" dir="ltr">${esc(a.username)}</span>
      <span class="tag ${a.kind}">${KIND[a.kind] || a.kind}</span>${a.status === 'blocked' ? '<span class="tag blocked">موقوف</span>' : ''}
      <span class="small">${a.kind === 'student' ? 'رصيد ' + num(a.balance_iqd) : plan}</span>
      <span class="muted small">· ${num(a.month_calls)} طلب هالشهر</span></summary>
      <div style="margin-top:10px">
        <p class="small muted">${a.phone ? 'موبايل: <span dir="ltr">' + esc(a.phone) + '</span> · ' : ''}سجّل ${day(a.created_at)}${a.last_seen ? ' · آخر دخول ' + day(a.last_seen) : ''}</p>
        <div class="grid2">
          <label class="fld"><span>أضف رصيد (دينار، والسالب ينقص)</span><input data-f="add_iqd" inputmode="numeric"></label>
          <label class="fld"><span>المبلغ الي استلمته (للسجل)</span><input data-f="paid_iqd" inputmode="numeric"></label>
          <label class="fld"><span>طريقة الدفع</span><input data-f="method" list="admMethods"></label>
          <label class="fld"><span>أضف أيام اشتراك</span><input data-f="add_days" inputmode="numeric" placeholder="30"></label>
          <label class="fld"><span>نوع الحساب</span><select data-f="kind" ${a.kind === 'admin' ? 'disabled' : ''}><option value="student" ${a.kind === 'student' ? 'selected' : ''}>طالب</option><option value="office" ${a.kind === 'office' ? 'selected' : ''}>مكتب</option>${a.kind === 'admin' ? '<option selected>مدير</option>' : ''}</select></label>
          <label class="fld"><span>حد طلبات المكتب بالشهر</span><input data-f="monthly_cap" inputmode="numeric" value="${a.monthly_cap ?? ''}" placeholder="الافتراضي ${num((SET.limits || {}).office_month_calls || 3000)}"></label>
          <label class="fld"><span>كلمة سر جديدة <small>(إذا نساها)</small></span><input data-f="password" type="text" autocomplete="off" dir="ltr" minlength="8"></label>
          <label class="fld"><span>ملاحظة</span><input data-f="note" value="${esc(a.note || '')}"></label>
        </div>
        <div class="row wrap-row">
          <button class="btn acc small" data-save="${a.user_id}">احفظ</button>
          ${a.kind === 'office' && a.plan_until ? `<button class="btn small" data-endplan="${a.user_id}">أنهِ الاشتراك</button>` : ''}
          ${a.kind !== 'admin' ? `<button class="btn small ${a.status === 'blocked' ? '' : 'danger'}" data-block="${a.user_id}" data-to="${a.status === 'blocked' ? 'active' : 'blocked'}">${a.status === 'blocked' ? 'رجّع الحساب' : 'أوقف الحساب'}</button>` : ''}
          <button class="btn ghost small" data-hist="${a.user_id}">السجل</button>
        </div>
        <div class="hist" data-histbox="${a.user_id}"></div>
      </div></details>`;
  }

  function settingsCard() {
    const p = SET.prices || {}, pay = SET.payment || {}, l = SET.limits || {};
    const tiers = (p.report_tiers || []).slice().sort((a, b) => a.max_pages - b.max_pages);
    const m = pay.methods || [];
    return `<div class="card"><h3 class="card-t">الأسعار والدفع</h3>
      <datalist id="admMethods">${m.map((x) => `<option value="${esc(x.name)}">`).join('')}</datalist>
      <form id="setf">
        <h4>سعر التقرير حسب الصفحات</h4>
        ${[0, 1, 2].map((i) => `<div class="row"><label class="fld" style="flex:1"><span>لحد كم صفحة</span><input name="t${i}p" inputmode="numeric" value="${tiers[i] ? (tiers[i].max_pages >= 999 ? '' : tiers[i].max_pages) : ''}" placeholder="${i === 2 ? 'الباقي' : ''}"></label><label class="fld" style="flex:1"><span>السعر (دينار)</span><input name="t${i}i" inputmode="numeric" value="${tiers[i] ? tiers[i].iqd : ''}"></label></div>`).join('')}
        <div class="grid2">
          <label class="fld"><span>تنسيق تقرير جاهز (دينار)</span><input name="fmt" inputmode="numeric" value="${p.format_only_iqd ?? 3000}" placeholder="3000"></label>
          <label class="fld"><span>عرض بوربوينت فقط (دينار)</span><input name="deck" inputmode="numeric" value="${p.deck_iqd ?? ''}" placeholder="ما محدد بعد"></label>
          <label class="fld"><span>اشتراك المكتب الشهري (دينار)</span><input name="office" inputmode="numeric" value="${p.office_month_iqd ?? ''}" placeholder="ما محدد بعد"></label>
        </div>
        <h4>طرق الدفع الي تطلع للزبون</h4>
        ${[0, 1, 2].map((i) => `<div class="row"><label class="fld" style="flex:1"><span>الطريقة</span><input name="m${i}n" value="${esc((m[i] || {}).name || '')}"></label><label class="fld" style="flex:2"><span>الرقم أو التفاصيل</span><input name="m${i}d" dir="ltr" value="${esc((m[i] || {}).detail || '')}"></label></div>`).join('')}
        <label class="fld"><span>رقم واتساب للتواصل</span><input name="wa" dir="ltr" inputmode="tel" value="${esc(pay.contact_whatsapp || '9647890131000')}" placeholder="9647890131000"></label>
        <label class="fld"><span>يوزر تلگرام</span><input name="tg" dir="ltr" value="${esc(pay.contact_telegram || '@ratti_bli')}" placeholder="@ratti_bli"></label>
        <label class="fld"><span>ملاحظة تحت طرق الدفع</span><input name="note" value="${esc(pay.note || '')}"></label>
        <h4>حدود</h4>
        <div class="grid2">
          <label class="fld"><span>رصيد هدية للطالب الجديد</span><input name="trial" inputmode="numeric" value="${l.trial_iqd ?? 0}"></label>
          <label class="fld"><span>طلبات المكتب بالشهر</span><input name="ocalls" inputmode="numeric" value="${l.office_month_calls ?? 3000}"></label>
          <label class="fld"><span>طلبات التقرير الواحد</span><input name="rcalls" inputmode="numeric" value="${l.report_calls ?? 400}"></label>
          <label class="fld"><span>طلبات الطالب باليوم</span><input name="dcalls" inputmode="numeric" value="${l.student_day_calls ?? 600}"></label>
        </div>
        <button class="btn acc">احفظ الأسعار والدفع</button>
      </form></div>`;
  }

  async function update(uid, body, msg) {
    const d = await RB.api('admin_update', Object.assign({ user_id: uid }, body));
    if (!d.ok) { RB.toast(d.message || 'ما انحفظ.'); return false; }
    RB.toast(msg || 'انحفظ.');
    await load(); draw();
    return true;
  }

  function bind() {
    $('#aq').onsubmit = async (e) => { e.preventDefault(); Q = new FormData(e.target).get('q') || ''; await load(); draw(); };
    $$('[data-rq-add]').forEach((b) => (b.onclick = () => {
      const amt = parseInt(b.dataset.amt) || 0;
      if (!amt) { RB.toast('الطلب بدون مبلغ. أضف الرصيد من الحساب نفسه.'); return; }
      update(b.dataset.u, { add_iqd: amt, paid_iqd: amt, method: b.dataset.m || 'طلب', close_request: b.dataset.rqAdd }, 'انضاف الرصيد وتسكّر الطلب.');
    }));
    $$('[data-rq-plan]').forEach((b) => (b.onclick = () => {
      const dEl = $(`[data-rq-days="${b.dataset.rqPlan}"]`);
      const days = Math.max(1, parseInt(digits(dEl ? dEl.value : '30')) || 30);
      update(b.dataset.u, { add_days: days, paid_iqd: parseInt(b.dataset.amt) || 0, method: b.dataset.m || 'طلب', close_request: b.dataset.rqPlan, kind: 'office' }, `انفعّل الاشتراك ${num(days)} يوم.`);
    }));
    $$('[data-rq-done]').forEach((b) => (b.onclick = async () => { await RB.api('admin_request', { id: b.dataset.rqDone, status: 'done' }); RB.toast('تم إغلاق البلاغ كمعالج.'); await load(); draw(); }));
    $$('[data-rq-no]').forEach((b) => (b.onclick = async () => { await RB.api('admin_request', { id: b.dataset.rqNo, status: 'rejected' }); await load(); draw(); }));
    $$('[data-save]').forEach((b) => (b.onclick = () => {
      const box = b.closest('details');
      const v = (f) => { const el = box.querySelector(`[data-f="${f}"]`); return el ? el.value.trim() : ''; };
      const body = { add_iqd: digits(v('add_iqd')), paid_iqd: digits(v('paid_iqd')), add_days: digits(v('add_days')), method: v('method'), note: v('note') };
      const k = v('kind'); if (k === 'student' || k === 'office') body.kind = k;
      const cap = digits(v('monthly_cap')); body.monthly_cap = cap === '' ? null : cap;
      if (v('password')) body.password = v('password');
      update(b.dataset.save, body);
    }));
    $$('[data-endplan]').forEach((b) => (b.onclick = () => update(b.dataset.endplan, { end_plan: true }, 'انتهى الاشتراك.')));
    $$('[data-block]').forEach((b) => (b.onclick = () => update(b.dataset.block, { status: b.dataset.to }, b.dataset.to === 'blocked' ? 'انوقف الحساب.' : 'رجع الحساب.')));
    $$('[data-hist]').forEach((b) => (b.onclick = async () => {
      const d = await RB.api('admin_history', { user_id: b.dataset.hist });
      const box = $(`[data-histbox="${b.dataset.hist}"]`);
      box.innerHTML = `<h4 style="margin-top:10px">الدفعات</h4><table>${(d.payments || []).map((p) => `<tr><td>${day(p.at)}</td><td>${num(p.amount_iqd)} د.ع</td><td>${esc(p.method || '')}</td><td>${p.balance_added ? '+' + num(p.balance_added) + ' رصيد' : ''} ${p.days_added ? '+' + num(p.days_added) + ' يوم' : ''}</td></tr>`).join('') || '<tr><td class="muted">ماكو</td></tr>'}</table>
        <h4 style="margin-top:10px">التقارير</h4><table>${(d.reports || []).map((r) => `<tr><td>${day(r.at)}</td><td>${esc(r.title || '')}</td><td>${num(r.pages)} ص</td><td>${num(r.paid_iqd)} د.ع</td><td>${num(r.calls)} طلب</td></tr>`).join('') || '<tr><td class="muted">ماكو</td></tr>'}</table>`;
    }));
    $('#setf').onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target).entries());
      const tiers = [0, 1, 2].map((i) => ({ max_pages: parseInt(digits(f[`t${i}p`])) || (i === 2 ? 9999 : 0), iqd: parseInt(digits(f[`t${i}i`])) || 0 })).filter((t) => t.max_pages && t.iqd);
      if (tiers.length && tiers[tiers.length - 1].max_pages < 999) tiers[tiers.length - 1].max_pages = 9999;
      const set = {
        prices: Object.assign({}, SET.prices, {
          report_tiers: tiers,
          format_only_iqd: parseInt(digits(f.fmt)) || 0,
          deck_iqd: parseInt(digits(f.deck)) || null,
          office_month_iqd: parseInt(digits(f.office)) || null,
        }),
        payment: { methods: [0, 1, 2].map((i) => ({ name: f[`m${i}n`].trim(), detail: f[`m${i}d`].trim() })).filter((x) => x.name), contact_whatsapp: digits(f.wa), contact_telegram: f.tg.trim(), note: f.note.trim() },
        limits: Object.assign({}, SET.limits, { trial_iqd: parseInt(digits(f.trial)) || 0, office_month_calls: parseInt(digits(f.ocalls)) || 3000, report_calls: parseInt(digits(f.rcalls)) || 400, student_day_calls: parseInt(digits(f.dcalls)) || 600 }),
      };
      const d = await RB.api('admin_settings', { set });
      RB.toast(d.ok ? 'انحفظت الأسعار والدفع.' : (d.message || 'ما انحفظ.'));
      if (d.ok) { SET = d.settings; draw(); }
    };
  }

  window.RBAdmin = { async start() { if (await load()) draw(); } };
})();
