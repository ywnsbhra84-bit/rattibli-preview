/* رتّبلي — World-Class Logo & Brand Identity Studio (🎨 استوديو تصميم اللوكوات)
 * Generates crisp Vector SVG logos (AI-bespoke + 3 instant luxury geometric/monogram/emblem concepts),
 * live Instagram & Business Card mockups, and 2048x2048 Ultra-HD transparent/branded/watermarked PNG + SVG exports. */
(function () {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const PALETTES = [
    { id: 'espresso', name: 'أسود وذهبي فاخر', bg: '#130F0C', pri: '#C99D52', sec: '#F6F1E7', acc: '#8C6239' },
    { id: 'royal',    name: 'ملكي كحلي وذهبي', bg: '#121D38', pri: '#F0B429', sec: '#FFFFFF', acc: '#108A78' },
    { id: 'emerald',  name: 'زمردي وعاجي',      bg: '#0A3631', pri: '#D4AF37', sec: '#F4FAF8', acc: '#1DC0A7' },
    { id: 'rose',     name: 'روز گولد بناتي',   bg: '#2A1420', pri: '#E8A5B8', sec: '#FFF8FA', acc: '#D4A373' },
    { id: 'tech',     name: 'أزرق تقني سيان',   bg: '#0B1325', pri: '#38BDF8', sec: '#F8FAFC', acc: '#6366F1' },
    { id: 'burgundy', name: 'عنابي كلاسيكي',    bg: '#3B121D', pri: '#EAB36B', sec: '#FDF6F7', acc: '#9F2B46' },
    { id: 'mono',     name: 'مينيمال أبيض وأسود', bg: '#111827', pri: '#FFFFFF', sec: '#F8FAFC', acc: '#94A3B8' },
    { id: 'amber',    name: 'برتقالي إبداعي',   bg: '#1A1310', pri: '#F59E0B', sec: '#FFFBEB', acc: '#EA580C' },
  ];

  const STYLES = [
    { id: 'luxury',   name: 'فاخر ذهبي',    hint: 'Luxury Crest' },
    { id: 'geo',      name: 'هندسي مودرن',  hint: 'Modern Geometric' },
    { id: 'monogram', name: 'مونوغرام حرف', hint: 'Monogram Mark' },
    { id: 'badge',    name: 'ختم دائري',    hint: 'Seal & Emblem' },
    { id: 'minimal',  name: 'مينيمال عصري', hint: 'Clean Minimal' },
    { id: 'tech',     name: 'تقني وهندسي',  hint: 'Futuristic Tech' },
  ];

  // Clean handcrafted geometric vector motifs matched automatically by idea keywords
  function pickMotif(idea, pri, acc) {
    const t = String(idea || '').toLowerCase();
    if (/قهوة|كافيه|مقهى|محمصة|coffee|cafe|roast/.test(t)) {
      return `<path d="M256 118c-30 22-40 58-24 90 12 24 38 36 62 24 24-12 36-42 24-72-10-26-34-42-62-42z" fill="url(#lg1)"/>
        <path d="M256 130c-10 28-8 56 6 84" stroke="${acc}" stroke-width="6" stroke-linecap="round" fill="none"/>
        <path d="M180 228c16 42 52 62 76 62s60-20 76-62c-22 18-50 28-76 28s-54-10-76-28z" fill="url(#lg1)"/>`;
    }
    if (/عطر|عطور|مسك|بخور|تجميل|جمال|بشرة|perfume|musk|beauty|cosmetic/.test(t)) {
      return `<path d="M256 108c20 38 48 68 48 104a48 48 0 0 1-96 0c0-36 28-66 48-104z" fill="url(#lg1)"/>
        <path d="M256 138c-12 24-22 44-22 68a22 22 0 0 0 44 0c0-24-10-44-22-68z" fill="${acc}" opacity=".35"/>
        <path d="M174 236c28 36 56 50 82 50s54-14 82-50" stroke="url(#lg1)" stroke-width="9" stroke-linecap="round" fill="none"/>`;
    }
    if (/طب|عيادة|أسنان|صيدلة|دواء|صحة|clinic|med|dental|pharma|health/.test(t)) {
      return `<rect x="234" y="122" width="44" height="148" rx="14" fill="url(#lg1)"/>
        <rect x="182" y="174" width="148" height="44" rx="14" fill="url(#lg1)"/>
        <circle cx="256" cy="196" r="18" fill="${acc}"/>`;
    }
    if (/تعليم|مكتبة|كتاب|تقرير|دراسة|أكاديم|جامعة|مدرس|كيمياء|study|book|edu|chem|academy/.test(t)) {
      return `<path d="M158 148c38 0 72 12 98 34 26-22 60-34 98-34v112c-38 0-72 12-98 32-26-20-60-32-98-32V148z" fill="none" stroke="url(#lg1)" stroke-width="11" stroke-linejoin="round"/>
        <line x1="256" y1="180" x2="256" y2="290" stroke="url(#lg1)" stroke-width="8" stroke-linecap="round"/>
        <circle cx="256" cy="126" r="14" fill="url(#lg1)"/>`;
    }
    if (/تقن|برمج|حاسوب|تطبيق|شركة|ذكي|هندس|tech|code|app|soft|ai|dev/.test(t)) {
      return `<polygon points="256,108 340,156 340,252 256,300 172,252 172,156" fill="none" stroke="url(#lg1)" stroke-width="11" stroke-linejoin="round"/>
        <polygon points="256,148 304,176 304,232 256,260 208,232 208,176" fill="url(#lg1)" opacity=".88"/>
        <circle cx="256" cy="204" r="18" fill="${acc}"/>`;
    }
    if (/ملابس|أزياء|موضة|خياطة|بوتيك|fashion|style|boutique|wear/.test(t)) {
      return `<path d="M256 112l64 92-64 92-64-92 64-92z" fill="none" stroke="url(#lg1)" stroke-width="10" stroke-linejoin="round"/>
        <path d="M256 146l38 58-38 58-38-58 38-58z" fill="url(#lg1)"/>
        <circle cx="256" cy="204" r="12" fill="${acc}"/>`;
    }
    return `<polygon points="256,108 338,204 256,300 174,204" fill="none" stroke="url(#lg1)" stroke-width="11" stroke-linejoin="round"/>
      <circle cx="256" cy="204" r="46" fill="url(#lg1)"/>
      <polygon points="256,174 282,204 256,234 230,204" fill="${acc}"/>`;
  }

  function firstChar(name) {
    const s = String(name || 'ر').trim().replace(/^ال/, '');
    return s.charAt(0) || 'ر';
  }

  function buildLocalConcepts(cfg) {
    const pal = PALETTES.find((p) => p.id === cfg.pal) || PALETTES[0];
    const name = (cfg.name || 'سُكون').trim();
    const tag = (cfg.tagline || '').trim();
    const ch = firstChar(name);
    const motif = pickMotif(cfg.idea, pal.pri, pal.acc);
    const isEn = /^[A-Za-z0-9\s&.-]+$/.test(name);
    const fFam = isEn ? "'Inter','Segoe UI',system-ui,sans-serif" : "'Cairo','Tajawal',system-ui,sans-serif";
    const mkDefs = (id) => `<defs>
      <linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${pal.pri}"/>
        <stop offset="100%" stop-color="${pal.sec}" stop-opacity=".92"/>
      </linearGradient>
    </defs>`;

    // Concept 1: Iconic Emblem + Brand Typography
    const c1 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" style="width:100%;height:100%;display:block">
      ${mkDefs('lg1a')}
      <circle cx="256" cy="204" r="124" fill="none" stroke="${pal.pri}" stroke-width="3" stroke-dasharray="7 7" opacity=".45"/>
      <circle cx="256" cy="204" r="110" fill="none" stroke="url(#lg1a)" stroke-width="5"/>
      ${motif}
      <text x="256" y="392" text-anchor="middle" font-family="${fFam}" font-size="60" font-weight="900" fill="${pal.pri}">${esc(name)}</text>
      ${tag ? `<text x="256" y="438" text-anchor="middle" font-family="${fFam}" font-size="22" font-weight="600" fill="${pal.sec}" opacity=".82">${esc(tag)}</text>` : ''}
    </svg>`;

    // Concept 2: Luxury Monogram Crest
    const c2 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" style="width:100%;height:100%;display:block">
      ${mkDefs('lg1b')}
      <rect x="136" y="76" width="240" height="240" rx="54" fill="none" stroke="url(#lg1b)" stroke-width="8"/>
      <rect x="154" y="94" width="204" height="204" rx="40" fill="none" stroke="${pal.pri}" stroke-width="2.5" opacity=".48"/>
      <text x="256" y="232" text-anchor="middle" font-family="${fFam}" font-size="132" font-weight="900" fill="url(#lg1b)">${esc(ch)}</text>
      <circle cx="256" cy="76" r="10" fill="${pal.pri}"/>
      <text x="256" y="396" text-anchor="middle" font-family="${fFam}" font-size="56" font-weight="900" fill="${pal.sec}">${esc(name)}</text>
      <rect x="196" y="414" width="120" height="4" rx="2" fill="${pal.pri}"/>
      ${tag ? `<text x="256" y="452" text-anchor="middle" font-family="${fFam}" font-size="21" font-weight="600" fill="${pal.pri}" opacity=".9">${esc(tag)}</text>` : ''}
    </svg>`;

    // Concept 3: Architectural Seal & Horizontal Split
    const c3 = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" style="width:100%;height:100%;display:block">
      ${mkDefs('lg1c')}
      <polygon points="256,64 388,140 388,284 256,360 124,284 124,140" fill="none" stroke="url(#lg1c)" stroke-width="7" stroke-linejoin="round"/>
      <polygon points="256,86 368,150 368,274 256,338 144,274 144,150" fill="${pal.pri}" opacity=".08"/>
      <g transform="translate(0,8) scale(0.92) translate(22,12)">${motif}</g>
      <text x="256" y="424" text-anchor="middle" font-family="${fFam}" font-size="54" font-weight="900" fill="${pal.pri}">${esc(name)}</text>
      ${tag ? `<text x="256" y="464" text-anchor="middle" font-family="${fFam}" font-size="21" font-weight="600" fill="${pal.sec}" opacity=".8">${esc(tag)}</text>` : ''}
    </svg>`;

    return [
      { title: '١. الشعار الأيقوني الدائري', svg: c1 },
      { title: '٢. شعار المونوغرام الفاخر', svg: c2 },
      { title: '٣. الشعار السداسي الهندسي', svg: c3 },
    ];
  }

  function sanitizeSvg(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const m = raw.match(/<svg[\s\S]*?<\/svg>/i);
    if (!m) return '';
    let s = m[0];
    if (window.DOMPurify) {
      s = window.DOMPurify.sanitize(s, { USE_PROFILES: { svg: true, svgFilters: true } });
    }
    if (!/viewBox=/i.test(s)) s = s.replace(/<svg/i, '<svg viewBox="0 0 512 512"');
    s = s.replace(/<svg([^>]*)>/i, (all, attrs) => `<svg${attrs.replace(/\s+(width|height)=["'][^"']*["']/gi, '')} style="width:100%;height:100%;display:block">`);
    return s;
  }

  function renderToCanvas(svgStr, bgFill, watermark) {
    return new Promise((resolve, reject) => {
      const size = 2048;
      let clean = svgStr.includes('xmlns=') ? svgStr : svgStr.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      clean = clean.replace(/<svg([^>]*)>/i, (all, a) => `<svg${a.replace(/\s+(width|height|style)=["'][^"']*["']/gi, '')} width="2048" height="2048">`);
      const blob = new Blob([clean], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = size; c.height = size;
        const ctx = c.getContext('2d');
        if (bgFill && bgFill !== 'transparent') {
          ctx.fillStyle = bgFill;
          ctx.fillRect(0, 0, size, size);
        }
        ctx.drawImage(img, 96, 96, size - 192, size - 192);
        if (watermark) {
          ctx.save();
          ctx.translate(size / 2, size / 2);
          ctx.rotate(-Math.PI / 6);
          ctx.font = '900 118px Cairo, Tajawal, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = bgFill === '#FFFFFF' ? 'rgba(22,34,63,0.16)' : 'rgba(240,180,41,0.22)';
          for (let y = -700; y <= 700; y += 360) {
            ctx.fillText('نموذج معاينة · رتّبلي', 0, y);
          }
          ctx.restore();
        }
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png');
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('SVG load failed')); };
      img.src = url;
    });
  }

  function open(ctx) {
    const app = document.getElementById('app');
    const st = {
      name: 'سُكون',
      tagline: 'مقهى ومحمصة مختصة',
      idea: 'مقهى قهوة مختصة بلمسة عربية فاخرة',
      style: 'luxury',
      pal: 'espresso',
      bgMode: 'brand', // 'brand' | 'dark' | 'light' | 'transparent'
      concepts: [],
      pick: 0,
      busy: false,
    };
    st.concepts = buildLocalConcepts(st);

    function bgColorOf() {
      const p = PALETTES.find((x) => x.id === st.pal) || PALETTES[0];
      if (st.bgMode === 'transparent') return 'transparent';
      if (st.bgMode === 'light') return '#FFFFFF';
      if (st.bgMode === 'dark') return '#0B0F1A';
      return p.bg;
    }

    function draw() {
      const pal = PALETTES.find((x) => x.id === st.pal) || PALETTES[0];
      const cur = st.concepts[st.pick] || st.concepts[0];
      const bg = bgColorOf();
      const stageStyle = bg === 'transparent'
        ? 'background-image:linear-gradient(45deg,#E2E8F0 25%,transparent 25%),linear-gradient(-45deg,#E2E8F0 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#E2E8F0 75%),linear-gradient(-45deg,transparent 75%,#E2E8F0 75%);background-size:20px 20px;background-position:0 0,0 10px,10px -10px,-10px 0;background-color:#fff'
        : `background:${bg}`;

      app.innerHTML = `
        <div class="ed-top">
          <button class="btn small" id="lBack">→ الرئيسية</button>
          <div class="ed-title">🎨 استوديو تصميم اللوكوات (الشعارات)</div>
        </div>
        <div class="wrap" style="padding-bottom:60px">
          <div class="card">
            <h3 class="card-t">١. فكرة المشروع والهوية</h3>
            <div class="grid2">
              <label class="fld"><span>اسم المشروع أو العلامة</span><input id="lName" value="${esc(st.name)}" placeholder="مثلاً: سُكون، آفاق، عيادة النور…"></label>
              <label class="fld"><span>جملة تعريفية قصيرة (اختياري)</span><input id="lTag" value="${esc(st.tagline)}" placeholder="مثلاً: عطور فاخرة · بغداد"></label>
            </div>
            <label class="fld"><span>فكرة اللوكو والمجال</span><input id="lIdea" value="${esc(st.idea)}" placeholder="اوصف الفكرة: مقهى، عطور، عيادة، برمجة، مكتبة، أزياء…"></label>

            <div style="margin:10px 0 6px;font-weight:700;font-size:13.5px;color:var(--mut)">أسلوب الشعار</div>
            <div class="chips">${STYLES.map((s) => `<button type="button" class="chipbtn small ${st.style === s.id ? 'on' : ''}" data-lstyle="${s.id}">${esc(s.name)}</button>`).join('')}</div>

            <div style="margin:10px 0 6px;font-weight:700;font-size:13.5px;color:var(--mut)">لوحة الألوان</div>
            <div class="pals" style="margin-bottom:12px">${PALETTES.map((p) => `<button type="button" class="pal ${st.pal === p.id ? 'on' : ''}" data-lpal="${p.id}" style="--p:${p.bg};--a:${p.pri};--s:${p.sec}"><i></i>${esc(p.name)}</button>`).join('')}</div>

            <div class="row wrap-row">
              <button class="btn acc" id="lGenAI" ${st.busy ? 'disabled' : ''}>${st.busy ? 'جاري تصميم ٣ شعارات…' : '✨ توليد ٣ شعارات مخصّصة بالذكاء الاصطناعي'}</button>
              <button class="btn" id="lGenFast">⚡ توليد فوري (مجاني بدون نت)</button>
            </div>
          </div>

          <!-- 3 Generated Concepts Picker -->
          <div class="card">
            <div class="row between wrap-row" style="margin-bottom:10px">
              <h3 class="card-t" style="margin:0">٢. اختار التصميم ومعاينته</h3>
              <div class="row wrap-row">
                <button class="chipbtn small ${st.bgMode === 'brand' ? 'on' : ''}" data-lbg="brand">لون الهوية</button>
                <button class="chipbtn small ${st.bgMode === 'dark' ? 'on' : ''}" data-lbg="dark">أسود</button>
                <button class="chipbtn small ${st.bgMode === 'light' ? 'on' : ''}" data-lbg="light">أبيض</button>
                <button class="chipbtn small ${st.bgMode === 'transparent' ? 'on' : ''}" data-lbg="transparent">شفاف PNG</button>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-bottom:14px">
              ${st.concepts.map((c, i) => `
                <button type="button" data-lpick="${i}" style="border:${st.pick === i ? '2.5px solid var(--yel)' : '1.5px solid var(--line)'};border-radius:14px;padding:7px;background:var(--card);cursor:pointer;text-align:center">
                  <div style="aspect-ratio:1/1;border-radius:10px;overflow:hidden;${stageStyle};display:grid;place-items:center;padding:6px">${c.svg}</div>
                  <div style="font-family:'Cairo',sans-serif;font-size:11.5px;font-weight:800;margin-top:5px;color:var(--ink)">${esc(c.title)}</div>
                </button>`).join('')}
            </div>

            <!-- Main High-Res Stage -->
            <div style="max-width:340px;margin:0 auto 14px;aspect-ratio:1/1;border-radius:20px;overflow:hidden;border:2px solid var(--line);${stageStyle};display:grid;place-items:center;padding:14px;box-shadow:0 12px 32px rgba(0,0,0,.16)">
              ${cur ? cur.svg : ''}
            </div>

            <!-- Real-world Mockups (Instagram Avatar + Business Card) -->
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:14px">
              <div style="border:1px solid var(--line);border-radius:14px;padding:12px;display:flex;align-items:center;gap:12px;background:var(--paper)">
                <div style="width:62px;height:62px;border-radius:50%;overflow:hidden;background:${pal.bg};border:2.5px solid ${pal.pri};display:grid;place-items:center;padding:5px;flex:none">${cur ? cur.svg : ''}</div>
                <div style="min-width:0">
                  <b style="display:block;font-family:'Cairo',sans-serif;font-size:13.5px">معاينة بروفايل إنستغرام</b>
                  <span class="muted small">صورة دائرية متوازنة وواضحة</span>
                </div>
              </div>
              <div style="border:1px solid ${pal.pri};border-radius:14px;padding:12px 14px;background:${pal.bg};color:${pal.sec};display:flex;align-items:center;justify-content:space-between;gap:10px">
                <div>
                  <div style="font-size:10.5px;color:${pal.pri};font-weight:800">بطاقة عمل فاخرة</div>
                  <b style="font-family:'Cairo',sans-serif;font-size:15px">${esc(st.name)}</b>
                  <div style="font-size:11px;opacity:.8">${esc(st.tagline || 'هوية بصرية احترافية')}</div>
                </div>
                <div style="width:52px;height:52px;flex:none">${cur ? cur.svg : ''}</div>
              </div>
            </div>

            <!-- 4 Ultra-HD Downloads -->
            <h4 style="font-family:'Cairo',sans-serif;margin:0 0 8px;color:var(--navy)">٣. تنزيل بدقة عالمية (2048×2048 Ultra-HD)</h4>
            <div class="row wrap-row">
              <button class="btn acc" id="lDlTrans">⬇️ PNG شفاف (2048×2048)</button>
              <button class="btn" id="lDlBrand">⬇️ PNG بخلفية الهوية</button>
              <button class="btn ghost" id="lDlSvg">📐 ملف SVG متجهي</button>
              <button class="btn ghost" id="lDlProof">🛡️ نسخة معاينة بعلامة مائية</button>
            </div>
          </div>
        </div>`;

      const $ = (s) => app.querySelector(s);
      $('#lBack').onclick = () => { if (ctx && ctx.onClose) ctx.onClose(); };
      $('#lName').oninput = (e) => { st.name = e.target.value; };
      $('#lTag').oninput = (e) => { st.tagline = e.target.value; };
      $('#lIdea').oninput = (e) => { st.idea = e.target.value; };
      app.querySelectorAll('[data-lstyle]').forEach((b) => (b.onclick = () => { st.style = b.dataset.lstyle; st.concepts = buildLocalConcepts(st); draw(); }));
      app.querySelectorAll('[data-lpal]').forEach((b) => (b.onclick = () => { st.pal = b.dataset.lpal; st.concepts = buildLocalConcepts(st); draw(); }));
      app.querySelectorAll('[data-lbg]').forEach((b) => (b.onclick = () => { st.bgMode = b.dataset.lbg; draw(); }));
      app.querySelectorAll('[data-lpick]').forEach((b) => (b.onclick = () => { st.pick = +b.dataset.lpick; draw(); }));

      $('#lGenFast').onclick = () => {
        st.concepts = buildLocalConcepts(st);
        st.pick = 0;
        draw();
        if (ctx.toast) ctx.toast('تم توليد ٣ شعارات متجهية بدقة عالية!');
      };

      $('#lGenAI').onclick = async () => {
        if (!window.AI || !window.AI.ask) {
          st.concepts = buildLocalConcepts(st); draw();
          if (ctx.toast) ctx.toast('تم التوليد المحلي الفوري (سجّل دخولك للتوليد بالذكاء الاصطناعي).');
          return;
        }
        st.busy = true; draw();
        try {
          const pal = PALETTES.find((x) => x.id === st.pal) || PALETTES[0];
          const prompt = `You are a world-class luxury brand identity & vector logo designer.
Create 3 DISTINCT, breathtaking minimalist geometric SVG logos (viewBox="0 0 512 512") for:
- Brand Name: "${st.name}"
- Tagline: "${st.tagline}"
- Concept/Industry: "${st.idea}"
- Style: "${st.style}"
- Colors: primary="${pal.pri}", secondary="${pal.sec}", accent="${pal.acc}" (leave background transparent, DO NOT draw a full-bleed background rect).
Rules:
- Use clean balanced vector paths/circles/polygons centered around (256, 200) and clear brand text at y=395 (font-family="Cairo, Tajawal, sans-serif", font-weight="900").
- No external images, no <script>, no foreignObject.
Reply ONLY with JSON: {"concepts":[{"title":"اسم الفكرة بالعربي","svg":"<svg viewBox=\\"0 0 512 512\\">...</svg>"}, ...]}`;
          const res = await window.AI.ask(prompt, { json: true });
          const val = (res && res.value) ? res.value : res;
          const arr = (val && Array.isArray(val.concepts)) ? val.concepts : [];
          const clean = arr.map((c, idx) => ({ title: c.title || `تصميم ${idx + 1}`, svg: sanitizeSvg(c.svg) })).filter((c) => c.svg.length > 60);
          if (clean.length) {
            st.concepts = clean.slice(0, 3);
            st.pick = 0;
            if (ctx.toast) ctx.toast(`تم تصميم ${clean.length} شعارات مخصّصة لفكرتك!`);
          } else {
            st.concepts = buildLocalConcepts(st);
            if (ctx.toast) ctx.toast('تم توليد ٣ شعارات هندسية عالية الدقة!');
          }
        } catch (e) {
          st.concepts = buildLocalConcepts(st);
          if (ctx.toast) ctx.toast('تم التوليد بالتصميم الهندسي المدمج بدقة عالية.');
        } finally {
          st.busy = false; draw();
        }
      };

      const saveName = (suffix) => `شعار_${(st.name || 'رتبلي').replace(/[^\u0600-\u06FF\w-]+/g, '_')}_${suffix}`;
      const doPng = async (bgFill, wm, suffix) => {
        try {
          if (ctx.setBusy) ctx.setBusy('جاري تصدير الشعار بدقة 2048×2048…');
          const blob = await renderToCanvas((st.concepts[st.pick] || st.concepts[0]).svg, bgFill, wm);
          if (ctx.dl && ctx.dl.save) await ctx.dl.save({ filename: saveName(suffix) + '.png', data: blob });
          if (ctx.toast) ctx.toast('تم تنزيل الشعار بدقة فائقة!');
        } catch (e) {
          if (ctx.toast) ctx.toast('صار خطأ بالتصدير، جرّب مرة ثانية.');
        } finally {
          if (ctx.setBusy) ctx.setBusy(null);
        }
      };

      $('#lDlTrans').onclick = () => doPng('transparent', false, 'شفاف_2K');
      $('#lDlBrand').onclick = () => doPng(pal.bg, false, 'خلفية_فاخرة');
      $('#lDlProof').onclick = () => doPng(pal.bg, true, 'نموذج_معاينة');
      $('#lDlSvg').onclick = async () => {
        const svg = (st.concepts[st.pick] || st.concepts[0]).svg;
        const clean = svg.includes('xmlns=') ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        const blob = new Blob([clean], { type: 'image/svg+xml;charset=utf-8' });
        if (ctx.dl && ctx.dl.save) await ctx.dl.save({ filename: saveName('متجهي') + '.svg', data: blob });
        if (ctx.toast) ctx.toast('تم تنزيل ملف SVG المتجهي!');
      };
    }

    draw();
  }

  window.LOGO = { open };
})();
