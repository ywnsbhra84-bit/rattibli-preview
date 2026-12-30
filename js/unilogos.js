/* رتّبلي — Iraqi Universities Directory & Saved Official Logo Vault.
   Pick any of 36 Iraqi universities: fills the university name, pulls from your saved vault
   if uploaded once before, searches Wikimedia Commons, or generates a crisp academic emblem. */
(function () {
  'use strict';

  const UNIS = [
    { id: 'uobaghdad', ar: 'جامعة بغداد', en: 'University of Baghdad', site: 'https://uobaghdad.edu.iq' },
    { id: 'uomustansiriyah', ar: 'الجامعة المستنصرية', en: 'Mustansiriyah University', site: 'https://uomustansiriyah.edu.iq' },
    { id: 'uotechnology', ar: 'الجامعة التكنولوجية', en: 'University of Technology - Iraq', site: 'https://uotechnology.edu.iq' },
    { id: 'uomosul', ar: 'جامعة الموصل', en: 'University of Mosul', site: 'https://uomosul.edu.iq' },
    { id: 'uobasrah', ar: 'جامعة البصرة', en: 'University of Basrah', site: 'https://uobasrah.edu.iq' },
    { id: 'uoanbar', ar: 'جامعة الأنبار', en: 'University of Anbar', site: 'https://uoanbar.edu.iq' },
    { id: 'uobabylon', ar: 'جامعة بابل', en: 'University of Babylon', site: 'https://uobabylon.edu.iq' },
    { id: 'uokufa', ar: 'جامعة الكوفة', en: 'University of Kufa', site: 'https://uokufa.edu.iq' },
    { id: 'tu', ar: 'جامعة تكريت', en: 'Tikrit University', site: 'https://tu.edu.iq' },
    { id: 'uokerbala', ar: 'جامعة كربلاء', en: 'University of Kerbala', site: 'https://uokerbala.edu.iq' },
    { id: 'qu', ar: 'جامعة القادسية', en: 'University of Al-Qadisiyah', site: 'https://qu.edu.iq' },
    { id: 'uodiyala', ar: 'جامعة ديالى', en: 'University of Diyala', site: 'https://uodiyala.edu.iq' },
    { id: 'uokirkuk', ar: 'جامعة كركوك', en: 'University of Kirkuk', site: 'https://uokirkuk.edu.iq' },
    { id: 'utq', ar: 'جامعة ذي قار', en: 'University of Thi-Qar', site: 'https://utq.edu.iq' },
    { id: 'uomisan', ar: 'جامعة ميسان', en: 'University of Misan', site: 'https://uomisan.edu.iq' },
    { id: 'mu', ar: 'جامعة المثنى', en: 'Al-Muthanna University', site: 'https://mu.edu.iq' },
    { id: 'uowasit', ar: 'جامعة واسط', en: 'Wasit University', site: 'https://uowasit.edu.iq' },
    { id: 'nahrainuniv', ar: 'جامعة النهرين', en: 'Al-Nahrain University', site: 'https://nahrainuniv.edu.iq' },
    { id: 'aliraqia', ar: 'الجامعة العراقية', en: 'Al-Iraqia University', site: 'https://aliraqia.edu.iq' },
    { id: 'uofallujah', ar: 'جامعة الفلوجة', en: 'University of Fallujah', site: 'https://uofallujah.edu.iq' },
    { id: 'uosamarra', ar: 'جامعة سامراء', en: 'University of Samarra', site: 'https://uosamarra.edu.iq' },
    { id: 'atu', ar: 'جامعة الفرات الأوسط التقنية', en: 'Al-Furat Al-Awsat Technical University', site: 'https://atu.edu.iq' },
    { id: 'mtu', ar: 'الجامعة التقنية الوسطى', en: 'Middle Technical University', site: 'https://mtu.edu.iq' },
    { id: 'ntu', ar: 'الجامعة التقنية الشمالية', en: 'Northern Technical University', site: 'https://ntu.edu.iq' },
    { id: 'stu', ar: 'الجامعة التقنية الجنوبية', en: 'Southern Technical University', site: 'https://stu.edu.iq' },
    { id: 'uoitc', ar: 'جامعة تكنولوجيا المعلومات والاتصالات', en: 'University of Information Technology and Communications', site: 'https://uoitc.edu.iq' },
    { id: 'kus', ar: 'جامعة الكرخ للعلوم', en: 'Al-Karkh University of Science', site: 'https://kus.edu.iq' },
    { id: 'su', ar: 'جامعة صلاح الدين - أربيل', en: 'Salahaddin University-Erbil', site: 'https://su.edu.krd' },
    { id: 'univsul', ar: 'جامعة السليمانية', en: 'University of Sulaimani', site: 'https://univsul.edu.iq' },
    { id: 'uod', ar: 'جامعة دهوك', en: 'University of Duhok', site: 'https://uod.ac' },
    { id: 'uomus', ar: 'جامعة المستقبل', en: 'Al-Mustaqbal University', site: 'https://uomus.edu.iq' },
    { id: 'alkafeel', ar: 'جامعة الكفيل', en: 'University of Alkafeel', site: 'https://alkafeel.edu.iq' },
    { id: 'alameed', ar: 'جامعة العميد', en: 'University of Al-Ameed', site: 'https://alameed.edu.iq' },
    { id: 'duc', ar: 'كلية دجلة الجامعة', en: 'Dijlah University College', site: 'https://duc.edu.iq' },
    { id: 'turath', ar: 'جامعة التراث', en: 'Al-Turath University', site: 'https://uoturath.edu.iq' },
    { id: 'esraa', ar: 'جامعة الإسراء', en: 'Al-Esraa University', site: 'https://esraa.edu.iq' },
  ];

  const LS_KEY = 'rattibli-uni-logos-v1';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function loadVault(S) {
    let local = {};
    try { local = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch (e) { local = {}; }
    if (S && S.db && S.uid && !S.local) {
      try {
        const snap = await S.db.doc(`data/users/${S.uid}/_uni_logos`).get();
        if (snap.exists && snap.data()) return Object.assign({}, local, snap.data());
      } catch (e) { /* offline fallback */ }
    }
    return local;
  }

  async function saveVault(S, map) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(map)); } catch (e) { /* ignore */ }
    if (S && S.db && S.uid && !S.local) {
      try { await S.db.doc(`data/users/${S.uid}/_uni_logos`).set(map); } catch (e) { /* ignore */ }
    }
  }

  // Generate a crisp academic emblem PNG blob with the university's name as a clean fallback
  async function generateCrestBlob(uni, lang) {
    const label = lang === 'en' ? uni.en : uni.ar;
    const sub = lang === 'en' ? 'IRAQ · MINISTRY OF HIGHER EDUCATION' : 'جمهورية العراق · التعليم العالي';
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    const cx = 256, cy = 256;
    // Outer ring
    g.beginPath(); g.arc(cx, cy, 236, 0, Math.PI * 2); g.fillStyle = '#1E2A4A'; g.fill();
    g.beginPath(); g.arc(cx, cy, 218, 0, Math.PI * 2); g.strokeStyle = '#F6B93B'; g.lineWidth = 8; g.stroke();
    g.beginPath(); g.arc(cx, cy, 200, 0, Math.PI * 2); g.fillStyle = '#FAF6EE'; g.fill();
    g.beginPath(); g.arc(cx, cy, 190, 0, Math.PI * 2); g.strokeStyle = '#14937F'; g.lineWidth = 4; g.stroke();
    // Open book icon
    g.fillStyle = '#14937F';
    g.beginPath();
    g.moveTo(cx, 130); g.quadraticCurveTo(cx - 55, 112, cx - 102, 138); g.lineTo(cx - 102, 208);
    g.quadraticCurveTo(cx - 55, 184, cx, 204); g.quadraticCurveTo(cx + 55, 184, cx + 102, 208);
    g.lineTo(cx + 102, 138); g.quadraticCurveTo(cx + 55, 112, cx, 130); g.closePath(); g.fill();
    g.strokeStyle = '#FAF6EE'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(cx, 130); g.lineTo(cx, 204); g.stroke();
    // Star/accent
    g.fillStyle = '#F6B93B';
    g.beginPath(); g.arc(cx, 102, 14, 0, Math.PI * 2); g.fill();
    // University name (auto wrap)
    g.fillStyle = '#1E2A4A';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const words = label.split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > (lang === 'en' ? 18 : 16) && cur) { lines.push(cur); cur = w; }
      else cur = (cur + ' ' + w).trim();
    }
    if (cur) lines.push(cur);
    const fs = lines.length > 2 ? 26 : 32;
    g.font = `800 ${fs}px Cairo, Tajawal, sans-serif`;
    lines.slice(0, 3).forEach((ln, idx) => {
      const y = 264 + (idx - (Math.min(lines.length, 3) - 1) / 2) * (fs + 8);
      g.fillText(ln, cx, y, 330);
    });
    g.fillStyle = '#14937F';
    g.font = '700 17px Tajawal, sans-serif';
    g.fillText(sub, cx, 368, 300);
    return await new Promise((res) => c.toBlob(res, 'image/png'));
  }

  async function searchCommonsLogo(uni) {
    try {
      const q = `${uni.en} logo`;
      const u = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(q)}&gsrlimit=6&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=600&format=json&origin=*`;
      const r = await fetch(u, { mode: 'cors' });
      if (!r.ok) return [];
      const d = await r.json();
      return Object.values((d && d.query && d.query.pages) || {})
        .map((p) => { const ii = p.imageinfo && p.imageinfo[0]; return ii ? { url: ii.thumburl || ii.url, title: String(p.title || '').replace(/^File:/i, '') } : null; })
        .filter((x) => x && x.url && !/instagram|facebook|twitter|commons-logo/i.test(x.title));
    } catch (e) { return []; }
  }

  async function openPicker(ctx) {
    // ctx: { S, rep, aUrl, putImage, onSelect(uni, assetId), toast, setBusy }
    const host = document.getElementById('fixer');
    if (!host) return;
    const vault = await loadVault(ctx.S);
    const close = () => { host.hidden = true; host.innerHTML = ''; };

    function renderList(filter) {
      const q = String(filter || '').trim().toLowerCase();
      const list = UNIS.filter((u) => !q || u.ar.includes(q) || u.en.toLowerCase().includes(q));
      const box = document.getElementById('ulGrid');
      if (!box) return;
      box.innerHTML = list.map((u) => {
        const saved = vault[u.id];
        const img = saved ? `<img src="${esc(ctx.aUrl(saved))}" alt="" style="width:44px;height:44px;object-fit:contain;border-radius:8px;background:#fff;border:1px solid var(--line);padding:2px">` : `<div style="width:44px;height:44px;border-radius:8px;background:#EEF2F7;color:var(--navy);display:grid;place-items:center;font-weight:800;font-size:18px">🏛️</div>`;
        return `<div class="card" style="margin:0;padding:10px;display:flex;flex-direction:column;gap:8px">
          <div class="row" style="gap:10px">
            ${img}
            <div style="flex:1;min-width:0">
              <div style="font-weight:700;font-size:14px;color:var(--navy)">${esc(u.ar)}</div>
              <div class="muted small" dir="ltr" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(u.en)}</div>
            </div>
          </div>
          <div class="row wrap-row">
            ${saved ? `<button type="button" class="btn acc small" data-ul-use="${u.id}">✓ استخدم الشعار المحفوظ</button>` : ''}
            <label class="btn small ${saved ? 'ghost' : 'acc'}"><input type="file" accept="image/*" data-ul-up="${u.id}" hidden>${saved ? 'بدّل الشعار' : 'ارفع الرسمي واحفظه للأبد'}</label>
            <button type="button" class="btn ghost small" data-ul-web="${u.id}">🔍 دوّر بويكيميديا</button>
            <button type="button" class="btn ghost small" data-ul-crest="${u.id}">شعار جاهز باسمها</button>
            <a class="linkbtn small" href="${esc(u.site)}" target="_blank" rel="noopener">الموقع الرسمي</a>
          </div>
        </div>`;
      }).join('') || '<p class="muted small">ماكو جامعة بهالاسم.</p>';

      box.querySelectorAll('[data-ul-use]').forEach((b) => {
        b.onclick = () => {
          const u = UNIS.find((x) => x.id === b.dataset.ulUse);
          if (!u) return;
          close();
          ctx.onSelect(u, vault[u.id]);
        };
      });

      box.querySelectorAll('[data-ul-up]').forEach((inp) => {
        inp.onchange = async () => {
          const u = UNIS.find((x) => x.id === inp.dataset.ulUp);
          const file = inp.files && inp.files[0];
          if (!u || !file) return;
          ctx.setBusy('أحفظ شعار ' + u.ar + ' بخزنتك للأبد…');
          try {
            const id = await ctx.putImage(file, 1200, true);
            vault[u.id] = id;
            await saveVault(ctx.S, vault);
            ctx.toast('انحفظ شعار ' + u.ar + ' بحسابك! بالمرة الجاية ينزل بنقرة وحدة.');
            close();
            ctx.onSelect(u, id);
          } catch (e) { ctx.toast('ما انرفع الشعار.'); }
          ctx.setBusy(null);
        };
      });

      box.querySelectorAll('[data-ul-crest]').forEach((b) => {
        b.onclick = async () => {
          const u = UNIS.find((x) => x.id === b.dataset.ulCrest);
          if (!u) return;
          ctx.setBusy('أجهّز شعار ' + u.ar + '…');
          try {
            const blob = await generateCrestBlob(u, ctx.rep && ctx.rep.lang);
            const id = await ctx.putImage(blob, 1000, true);
            close();
            ctx.onSelect(u, id);
          } catch (e) { ctx.toast('صار خطأ بتجهيز الشعار.'); }
          ctx.setBusy(null);
        };
      });

      box.querySelectorAll('[data-ul-web]').forEach((b) => {
        b.onclick = async () => {
          const u = UNIS.find((x) => x.id === b.dataset.ulWeb);
          if (!u) return;
          ctx.setBusy('أدوّر شعار ' + u.ar + ' بويكيميديا…');
          const hits = await searchCommonsLogo(u);
          ctx.setBusy(null);
          if (!hits.length) {
            ctx.toast('ما لكيت شعار رسمي على ويكيميديا. افتح الموقع الرسمي ونزّله وارفعله مرة وحدة ينحفظ للأبد.');
            return;
          }
          ctx.setBusy('أنزّل الشعار وأحفظه بخزنتك…');
          try {
            const r = await fetch(hits[0].url, { mode: 'cors' });
            const blob = await r.blob();
            const id = await ctx.putImage(blob, 1200, true);
            vault[u.id] = id;
            await saveVault(ctx.S, vault);
            ctx.toast('لكيت الشعار وانحفظ بخزنتك للأبد!');
            close();
            ctx.onSelect(u, id);
          } catch (e) {
            ctx.toast('ما كدرت أنزّل الصورة مباشرة. افتح الموقع الرسمي وارفعه مرة وحدة.');
          }
          ctx.setBusy(null);
        };
      });
    }

    host.innerHTML = `<div class="fx" style="max-width:640px">
      <div class="row between"><h3 class="card-t">🏛️ مكتبة شعارات الجامعات العراقية (36 جامعة)</h3><button class="btn ghost small" id="ulClose">سكّر</button></div>
      <p class="muted small" style="margin:0">اختار الجامعة حتى ينكتب اسمها وشعارها فوراً. أي شعار رسمي ترفعه مرة وحدة ينحفظ بخزنة حسابك للأبد لكل التقارير الجاية!</p>
      <input id="ulSearch" style="width:100%;border:1.5px solid var(--line);border-radius:10px;padding:9px 12px" value="${esc((ctx.rep && ctx.rep.meta && ctx.rep.meta.university) || '')}" placeholder="دوّر باسم الجامعة، مثلاً: بغداد، الأنبار، الموصل…">
      <div id="ulGrid" style="display:grid;gap:8px;max-height:60vh;overflow:auto"></div>
    </div>`;
    host.hidden = false;
    document.getElementById('ulClose').onclick = close;
    host.onclick = (e) => { if (e.target === host) close(); };
    const inp = document.getElementById('ulSearch');
    inp.oninput = () => renderList(inp.value);
    renderList(inp.value);
  }

  window.UNILOGOS = { UNIS, openPicker, generateCrestBlob };
})();
