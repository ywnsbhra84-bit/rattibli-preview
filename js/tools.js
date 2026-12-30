/* رتّبلي — Student & Office Tools Studio (🧰 أدوات الطالب):
   1) Images → PDF (pdf-lib, 100% client-side, reorder, rotate, margins, A4/fit)
   2) Merge & Split PDF (pdf-lib, 100% client-side)
   3) Word (.docx) → PDF (JSZip + PX.pdf real selectable PDF, RTL/LTR)
   4) Lecture Summarizer + Interactive MCQ Quiz (AI + PDF/Word upload + real PDF/Word export)
   5) Bilingual University Lecture Translator (EN↔AR, bilingual / terms / pure + PDF/Word export)
   6) Image OCR Text Extractor (AI Vision → copy / Word / send to Summary or Translate)
   7) Iraqi GPA & Final Exam Target Calculator (100% offline, Iraqi + Bologna ECTS)
   8) Iraqi Official University Letters & Requests (7 templates, live A4 preview + PDF/Word)
   9) Quick Report Chart Maker (Bar / Pie / Donut / Line, HD PNG export)
  10) Branded Receipt & Delivery Message Maker (HD PNG + WhatsApp/Telegram copy) */
(function () {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const numIQ = (n) => Number(n || 0).toLocaleString('ar-IQ');
  const linesHTML = (txt) => esc(txt || '').replace(/\n/g, '<br>');

  const TOOLS_LIST = [
    { id: 'quickdoc', icon: '✨', name: 'نص ← PDF/Word/PPT', free: true },
    { id: 'study', icon: '🧠', name: 'ملزمة ← موقع تفاعلي', free: true },
    { id: 'exam', icon: '📝', name: 'ورقة امتحان', free: true },
    { id: 'img2pdf', icon: '🖼️', name: 'صور ← PDF', free: true },
    { id: 'pdfops', icon: '📑', name: 'دمج وتقسيم PDF', free: true },
    { id: 'docx2pdf', icon: '📄', name: 'Word ← PDF', free: true },
    { id: 'translate', icon: '🌐', name: 'ترجمة محاضرة', free: false },
    { id: 'ocr', icon: '📸', name: 'نص من صورة OCR', free: false },
    { id: 'gpa', icon: '🧮', name: 'السعي والمعدل', free: true },
    { id: 'letters', icon: '🏛️', name: 'كتب وطلبات رسمية', free: true },
    { id: 'charts', icon: '📊', name: 'رسوم بيانية', free: true },
    { id: 'receipt', icon: '🧾', name: 'وصل استلام', free: true },
  ];

  const LETTER_TEMPLATES = [
    {
      id: 'postpone', name: 'طلب تأجيل امتحان',
      to: 'السيد عميد الكلية المحترم\nالسيد رئيس القسم المحترم',
      subject: 'طلب تأجيل امتحان',
      body: 'تحية طيبة وبعد...\nأتقدم إلى سيادتكم بطلبي هذا راجياً التفضل بالموافقة على تأجيل امتحاني في مادة (اسم المادة) المقرر بتاريخ (التاريخ)، وذلك بسبب ظرف طارئ / عذر رسمي مرفق طيّاً.\nأرجو منكم التفضل بالنظر في طلبي بعين الرأفة والموافقة، ولكم مني فائق الشكر والتقدير.'
    },
    {
      id: 'hosting', name: 'طلب استضافة',
      to: 'السيد عميد الكلية المحترم',
      subject: 'طلب استضافة للدراسة',
      body: 'تحية طيبة...\nأرجو تفضلكم بالموافقة على استضافتي في كليتكم / قسمكم للعام الدراسي الحالي، وذلك لظروف سكنية وعائلية تحول دون انتظامي في كليتي الأصلية.\nمرفق طيّاً المستمسكات الثبوتية وكتاب تأييد الاستمرار بالدوام، مع فائق الاحترام والتقدير.'
    },
    {
      id: 'leave', name: 'طلب إجازة مرضية / اعتيادية',
      to: 'السيد رئيس القسم المحترم',
      subject: 'طلب منح إجازة',
      body: 'تحية طيبة...\nأتقدم إلى سيادتكم بطلبي هذا راجياً التفضل بمنحي إجازة لمدة (عدد الأيام) أيام اعتباراً من تاريخ (التاريخ)، وذلك لظرف صحي / عائلي طارئ (مرفق التقرير الطبي).\nأتعهد بمتابعة كافة المحاضرات والواجبات الدراسية، ولكم جزيل الشكر والاحترام.'
    },
    {
      id: 'confirm', name: 'طلب تأييد استمرار بالدوام',
      to: 'السيد معاون العميد لشؤون الطلبة المحترم',
      subject: 'طلب كتاب تأييد استمرار بالدوام',
      body: 'تحية طيبة...\nيرجى التفضل بتزويدي بكتاب تأييد استمرار بالدوام للعام الدراسي الحالي، كوني أحد طلبة المرحلة (المرحلة) في قسم (القسم)، وذلك لتقديمه إلى (الجهة المطلوبة).\nمع فائق الشكر والتقدير.'
    },
    {
      id: 'objection', name: 'طلب اعتراض / إعادة تصحيح',
      to: 'السيد رئيس اللجنة الامتحانية المحترم',
      subject: 'طلب اعتراض على نتيجة امتحان',
      body: 'تحية طيبة...\nأرجو تفضلكم بالموافقة على إعادة تدقيق درجة امتحاني في مادة (اسم المادة) للدور (الأول / الثاني)، حيث أعتقد بوجود خطأ في جمع الدرجات أو تصحيح أحد الأسئلة.\nشاكرين لكم حسن تعاونكم واهتمامكم بمصلحة الطلبة.'
    },
    {
      id: 'noobj', name: 'طلب عدم ممانعة',
      to: 'السيد عميد الكلية المحترم',
      subject: 'طلب كتاب عدم ممانعة',
      body: 'تحية طيبة...\nأتقدم إلى سيادتكم بطلبي هذا راجياً التفضل بمنحي كتاب عدم ممانعة لغرض (التدريب الصيفي / النقل / التقديم على منحة)، مع التزامي التام بكافة الضوابط والتعليمات الجامعية.\nوتقبلوا فائق الاحترام والتقدير.'
    },
    {
      id: 'general', name: 'كتاب رسمي عام',
      to: 'السيد ... المحترم',
      subject: 'موضوع الطلب',
      body: 'تحية طيبة وبعد...\nأتقدم إلى سيادتكم بطلبي هذا بخصوص ...\n\nأرجو منكم التفضل بالموافقة، مع وافر الشكر والتقدير.'
    },
  ];

  const CHART_PALS = [
    { id: 'rattibli', name: 'رتّبلي', colors: ['#1E2A4A', '#14937F', '#F6B93B', '#3B82F6', '#8B5CF6', '#EC4899', '#10B981'] },
    { id: 'sci', name: 'علمي', colors: ['#0D5C75', '#1790B0', '#2CA58D', '#84BC9C', '#F4A261', '#E76F51', '#264653'] },
    { id: 'pastel', name: 'ناعم', colors: ['#A84468', '#D9789B', '#8F6FBE', '#56A899', '#F0C274', '#E5989B', '#6D597A'] },
    { id: 'mono', name: 'أكاديمي', colors: ['#111827', '#374151', '#4B5563', '#6B7280', '#9CA3AF', '#D1D5DB', '#1F2937'] },
  ];

  function ensureStyles() {
    if (document.getElementById('rb-tools-css')) return;
    const s = document.createElement('style');
    s.id = 'rb-tools-css';
    s.textContent = `
      .tl-nav{display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:7px;margin-bottom:14px}
      .tl-btn{border:1.5px solid var(--line);background:#fff;border-radius:12px;padding:8px 6px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;font-family:'Cairo',sans-serif;font-weight:700;font-size:12px;color:var(--ink);position:relative;transition:border-color .15s,box-shadow .15s}
      .tl-btn .ti{font-size:20px;line-height:1.1}
      .tl-btn .tb{font-size:9.5px;padding:1px 6px;border-radius:99px;background:#DDF2EC;color:#0D6B5C;font-weight:800}
      .tl-btn .tb.ai{background:#FFF1B8;color:#7A5B00}
      .tl-btn.on{border-color:var(--navy);background:#FFFDF5;box-shadow:0 0 0 3px var(--yel)}
      .tl-list{display:flex;flex-direction:column;gap:8px;margin:10px 0}
      .tl-item{display:flex;align-items:center;gap:10px;background:#FFFEFB;border:1px solid var(--line);border-radius:11px;padding:8px 10px}
      .tl-item img{width:54px;height:54px;object-fit:cover;border-radius:8px;border:1px solid var(--line);flex:none}
      .tl-item .tm{flex:1;min-width:0;font-size:13.5px}
      .tl-item .tm b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--navy)}
      .tl-item .ta{display:flex;gap:4px;flex:none}
      .tl-mini{border:1px solid var(--line);background:#fff;border-radius:8px;min-width:34px;min-height:34px;cursor:pointer;font-size:14px;display:inline-grid;place-items:center}
      .tl-mini.del{color:#B3261E;border-color:#F3C8C5}
      .tl-q{background:#fff;border:1.5px solid var(--line);border-radius:14px;padding:14px;margin-bottom:12px}
      .tl-q h4{font-size:15.5px;color:var(--navy);margin:0 0 10px}
      .tl-opt{display:block;width:100%;text-align:right;border:1.5px solid var(--line);background:#FAF8F3;border-radius:10px;padding:9px 12px;margin-bottom:6px;cursor:pointer;font-size:14.5px;font-family:'Tajawal',sans-serif;font-weight:600}
      .tl-opt.ok{background:#DDF2EC;border-color:#14937F;color:#0B5347}
      .tl-opt.bad{background:#FBE4E2;border-color:#B3261E;color:#8E1C15}
      .tl-exp{font-size:13.5px;color:#334155;background:#F1F5F9;border-radius:8px;padding:8px 10px;margin-top:6px}
      .tl-stat{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:10px 0}
      .tl-stat>div{background:#FAF6EE;border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center}
      .tl-stat b{display:block;font-family:'Cairo',sans-serif;font-size:20px;color:var(--navy)}
      .tl-stat span{font-size:12px;color:var(--mut)}
      .tl-pv{display:flex;justify-content:center;overflow:hidden;padding:4px 0}
      .tl-pv-in{position:relative;overflow:hidden;border-radius:8px;box-shadow:0 6px 22px rgba(15,23,42,.15);background:#fff;direction:ltr}
      .tl-row{display:grid;grid-template-columns:1fr 90px 78px 36px;gap:6px;align-items:center;margin-bottom:7px}
      .tl-row input{border:1.5px solid var(--line);border-radius:9px;padding:8px;font-size:14.5px;background:#fff;width:100%}
      .tl-outbox{background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px;font-size:15px;line-height:1.85;max-height:460px;overflow:auto;white-space:pre-wrap}
      .ss-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
      .ss-tab{flex:1;min-width:110px;border:1.5px solid var(--line);background:var(--paper,#FAF8F3);color:var(--ink);border-radius:11px;padding:8px 8px;font-family:'Cairo',sans-serif;font-weight:800;font-size:12.5px;cursor:pointer;text-align:center}
      .ss-tab.on{background:var(--navy,#16223F);color:#fff;border-color:var(--navy,#16223F)}
      .ss-cgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin:10px 0}
      .ss-ccard{background:var(--paper,#FAF8F3);border:1.5px solid var(--line);border-right:4px solid var(--teal,#14937F);border-radius:13px;padding:12px}
      .ss-ccard b{display:block;font-family:'Cairo',sans-serif;color:var(--navy);font-size:14.5px;margin-bottom:4px}
      .ss-ccard p{margin:0;font-size:13.5px;line-height:1.7;color:var(--ink)}
      .ss-flip{background:linear-gradient(135deg,#16223F,#1E335E);color:#fff;border-radius:16px;padding:22px 18px;text-align:center;min-height:148px;display:flex;flex-direction:column;justify-content:center;align-items:center;cursor:pointer;box-shadow:0 8px 24px rgba(15,23,42,.18);border:2px solid rgba(246,185,59,.45);margin-bottom:10px}
      .ss-flip.ans{background:linear-gradient(135deg,#0D6B5C,#14937F);border-color:#F6B93B}
      .ss-flip small{opacity:.82;font-size:11.5px;margin-bottom:8px;font-family:'Cairo',sans-serif;font-weight:700}
      .ss-flip div{font-family:'Cairo',sans-serif;font-size:17px;font-weight:800;line-height:1.6}
      .ss-ex{background:var(--paper,#FAF8F3);border:1.5px solid var(--line);border-radius:13px;padding:12px;margin-bottom:10px}
      .ss-ex-sol{margin-top:8px;padding:9px 11px;background:#E6F6F3;border-right:3.5px solid #14937F;border-radius:9px;font-size:13.8px;line-height:1.75;color:#0B4F43;font-weight:600}
    `;
    document.head.appendChild(s);
  }

  /* ===================== SHARED FILE & EXPORT HELPERS ===================== */
  async function extractFileText(file) {
    const name = String(file.name || '').toLowerCase();
    if (name.endsWith('.txt') || name.endsWith('.md')) return await file.text();
    if (name.endsWith('.pdf')) {
      await window.EXP.load('lib/pdf.min.js');
      const pdfjs = window.pdfjsLib;
      pdfjs.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const parts = [];
      const lim = Math.min(pdf.numPages, 40);
      for (let i = 1; i <= lim; i++) {
        const pg = await pdf.getPage(i);
        const tc = await pg.getTextContent();
        parts.push(`[صفحة ${i}]\n` + tc.items.map((x) => x.str).join(' '));
      }
      return parts.join('\n\n');
    }
    if (name.endsWith('.docx')) {
      await window.EXP.load('lib/pptxgen.bundle.js');
      const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
      const xml = await zip.file('word/document.xml').async('string');
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const paras = Array.from(doc.getElementsByTagNameNS('*', 'p')).map((p) =>
        Array.from(p.getElementsByTagNameNS('*', 't')).map((t) => t.textContent).join('')
      ).filter((x) => x.trim());
      return paras.join('\n');
    }
    return '';
  }

  async function parseDocxToBlocks(file) {
    await window.EXP.load('lib/pptxgen.bundle.js');
    const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
    const xml = await zip.file('word/document.xml').async('string');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const body = doc.getElementsByTagNameNS('*', 'body')[0];
    if (!body) return [];
    const blocks = [];
    for (const node of Array.from(body.childNodes)) {
      const ln = node.localName;
      if (ln === 'p') {
        const pStyle = node.getElementsByTagNameNS('*', 'pStyle')[0];
        const sv = pStyle ? (pStyle.getAttribute('w:val') || pStyle.getAttribute('val') || '') : '';
        const runs = Array.from(node.getElementsByTagNameNS('*', 'r'));
        let html = '', plain = '';
        for (const r of runs) {
          const txt = Array.from(r.getElementsByTagNameNS('*', 't')).map((t) => t.textContent).join('');
          if (!txt) continue;
          plain += txt;
          const bold = r.getElementsByTagNameNS('*', 'b').length > 0;
          const ital = r.getElementsByTagNameNS('*', 'i').length > 0;
          let h = esc(txt);
          if (bold) h = `<b>${h}</b>`;
          if (ital) h = `<i>${h}</i>`;
          html += h;
        }
        if (!plain.trim()) continue;
        const isH1 = /Heading1|Title|عنوان\s*1/i.test(sv);
        const isH2 = /Heading2|Subtitle|عنوان\s*2/i.test(sv);
        const isH3 = /Heading[3-6]/i.test(sv);
        const isLi = node.getElementsByTagNameNS('*', 'numPr').length > 0;
        blocks.push({ t: isH1 ? 'h1' : isH2 ? 'h2' : isH3 ? 'h3' : isLi ? 'li' : 'p', html, plain });
      } else if (ln === 'tbl') {
        const rows = Array.from(node.getElementsByTagNameNS('*', 'tr')).map((tr) =>
          Array.from(tr.getElementsByTagNameNS('*', 'tc')).map((tc) =>
            Array.from(tc.getElementsByTagNameNS('*', 't')).map((t) => t.textContent).join(' ').trim()
          )
        ).filter((r) => r.some(Boolean));
        if (rows.length) blocks.push({ t: 'tbl', rows });
      }
    }
    return blocks;
  }

  function paginateBlocksToA4(title, blocks, dir) {
    const pages = [];
    let cur = [], budget = 0;
    const LIMIT = 1850;
    for (const b of blocks) {
      const cost = b.t === 'tbl' ? (b.rows.length * 140 + 120) : b.t === 'h1' ? 140 : Math.max(70, (b.plain || '').length * 1.15);
      if (cur.length && budget + cost > LIMIT) {
        pages.push(cur);
        cur = [];
        budget = 0;
      }
      cur.push(b);
      budget += cost;
    }
    if (cur.length) pages.push(cur);
    if (!pages.length) pages.push([{ t: 'p', html: esc('لا يوجد نص لعرضه.') }]);

    return pages.map((pgBlocks, i) => {
      const bodyHTML = pgBlocks.map((b) => {
        if (b.t === 'h1') return `<h1 style="font-family:'Cairo',sans-serif;font-size:21px;color:#1E2A4A;border-bottom:2px solid #14937F;padding-bottom:4px;margin:16px 0 8px">${b.html}</h1>`;
        if (b.t === 'h2') return `<h2 style="font-family:'Cairo',sans-serif;font-size:17.5px;color:#14937F;margin:14px 0 6px">${b.html}</h2>`;
        if (b.t === 'h3') return `<h3 style="font-family:'Cairo',sans-serif;font-size:15.5px;color:#1E2A4A;margin:10px 0 4px">${b.html}</h3>`;
        if (b.t === 'li') return `<div style="margin:4px 0;padding-${dir === 'rtl' ? 'right' : 'left'}:16px">• ${b.html}</div>`;
        if (b.t === 'bi') return `<div style="background:#FAF6EE;border-${dir === 'rtl' ? 'right' : 'left'}:4px solid #14937F;border-radius:8px;padding:10px 14px;margin:8px 0"><div dir="ltr" style="font-family:'Tajawal',sans-serif;font-size:13.5px;color:#334155;margin-bottom:5px;text-align:left">${esc(b.en)}</div><div dir="rtl" style="font-family:'Tajawal',sans-serif;font-size:15px;color:#1E2A4A;font-weight:600;text-align:right">${esc(b.ar)}</div></div>`;
        if (b.t === 'tbl') {
          return `<table style="width:100%;border-collapse:collapse;margin:10px 0;font-size:13.5px">${b.rows.map((r, ri) =>
            `<tr style="background:${ri === 0 ? '#1E2A4A' : (ri % 2 ? '#FAF6EE' : '#fff')};color:${ri === 0 ? '#fff' : '#1F2430'}">${r.map((cell) =>
              `<td style="border:1px solid #D8D2C5;padding:6px 8px;font-weight:${ri === 0 ? '700' : '400'}">${esc(cell)}</td>`).join('')}</tr>`
          ).join('')}</table>`;
        }
        return `<p style="margin:0 0 9px;line-height:1.85;text-align:justify">${b.html}</p>`;
      }).join('');

      return `<div class="pg" dir="${dir}" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;font-size:15px;color:#1F2430;padding:54px 56px 58px;box-sizing:border-box">
        <div style="position:absolute;top:18px;left:56px;right:56px;display:flex;justify-content:space-between;font-size:11.5px;color:#64748B;border-bottom:1px solid #E3DCCB;padding-bottom:5px">
          <span style="font-family:'Cairo',sans-serif;font-weight:700;color:#1E2A4A">${esc(title)}</span>
          <span>رتّبلي · أدوات الطالب</span>
        </div>
        <div>${bodyHTML}</div>
        <div style="position:absolute;bottom:18px;left:56px;right:56px;display:flex;justify-content:space-between;font-size:11.5px;color:#64748B;border-top:1px solid #E3DCCB;padding-top:5px">
          <span>صفحة ${i + 1} من ${pages.length}</span><span>rattibli</span>
        </div>
      </div>`;
    });
  }

  async function exportPagesPDF(pageHTMLs, filename, ctx) {
    const stage = document.getElementById('stage');
    stage.innerHTML = pageHTMLs.join('');
    const pgs = Array.from(stage.querySelectorAll('.pg'));
    ctx.setBusy(`أجهّز ملف PDF (${pgs.length} صفحة)…`);
    try {
      const blob = await window.PX.pdf(pgs, null, { title: filename, lang: 'ar' });
      await ctx.dl.save({ filename: filename + '.pdf', data: blob });
      ctx.toast('نزل ملف الـ PDF بنجاح!');
    } catch (e) {
      ctx.toast('صار خطأ بتصدير الـ PDF.');
    } finally {
      stage.innerHTML = '';
      ctx.setBusy(null);
    }
  }

  async function exportElementPNG(html, filename, ctx) {
    const stage = document.getElementById('stage');
    stage.innerHTML = html;
    const el = stage.firstElementChild;
    ctx.setBusy('أجهّز صورة عالية الدقة…');
    try {
      await window.EXP.load('lib/html2canvas.min.js');
      const cv = await window.html2canvas(el, { scale: 2, useCORS: true, logging: false, backgroundColor: null });
      const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
      await ctx.dl.save({ filename: filename + '.png', data: blob });
      ctx.toast('نزلت الصورة بدقة عالية!');
    } catch (e) {
      ctx.toast('صار خطأ بتصدير الصورة.');
    } finally {
      stage.innerHTML = '';
      ctx.setBusy(null);
    }
  }

  async function exportQuickWord(title, paragraphs, filename, dir, ctx) {
    ctx.setBusy('أجهّز ملف Word…');
    try {
      await window.EXP.load('lib/docx.iife.js');
      const D = window.docx, rtl = dir !== 'ltr';
      const children = [
        new D.Paragraph({
          bidirectional: rtl, alignment: D.AlignmentType.CENTER, spacing: { after: 220 },
          children: [new D.TextRun({ text: title, bold: true, size: 36, rightToLeft: rtl, font: rtl ? 'Cairo' : 'Calibri', color: '1E2A4A' })],
        }),
        ...paragraphs.map((p) => new D.Paragraph({
          bidirectional: p.dir ? p.dir === 'rtl' : rtl,
          alignment: (p.dir ? p.dir === 'rtl' : rtl) ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT,
          spacing: { before: p.h ? 200 : 0, after: 120, line: 340 },
          children: [new D.TextRun({ text: p.text, bold: !!(p.h || p.bold), size: p.h ? 30 : 25, rightToLeft: p.dir ? p.dir === 'rtl' : rtl, font: (p.dir ? p.dir === 'rtl' : rtl) ? (p.h ? 'Cairo' : 'Simplified Arabic') : 'Calibri', color: p.h ? '1E2A4A' : '1F2430' })],
        })),
      ];
      const doc = new D.Document({ sections: [{ properties: { page: { margin: { top: 1000, right: 1050, bottom: 1000, left: 1050 } } }, children }] });
      const blob = await D.Packer.toBlob(doc);
      await ctx.dl.save({ filename: filename + '.docx', data: blob });
      ctx.toast('نزل ملف Word بنجاح!');
    } catch (e) {
      ctx.toast('صار خطأ بتصدير Word.');
    } finally {
      ctx.setBusy(null);
    }
  }

  function parsePageRanges(str, maxPg) {
    const out = [];
    for (const part of String(str || '').split(/[,،]+/)) {
      const t = part.trim();
      if (!t) continue;
      const m = t.match(/^(\d+)\s*[-–]\s*(\d+)$/);
      if (m) {
        let a = Math.max(1, parseInt(m[1], 10)), b = Math.min(maxPg, parseInt(m[2], 10));
        if (a <= b) for (let i = a; i <= b; i++) out.push(i - 1);
      } else if (/^\d+$/.test(t)) {
        const n = parseInt(t, 10);
        if (n >= 1 && n <= maxPg) out.push(n - 1);
      }
    }
    return [...new Set(out)];
  }

  function rotateImageToJpegBytes(dataUrl, rotDeg) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => {
        const rad = ((rotDeg || 0) * Math.PI) / 180;
        const swap = (rotDeg % 180) !== 0;
        const w = swap ? im.naturalHeight : im.naturalWidth;
        const h = swap ? im.naturalWidth : im.naturalHeight;
        const scale = Math.min(1, 1800 / Math.max(w, h));
        const cw = Math.round(w * scale), ch = Math.round(h * scale);
        const c = document.createElement('canvas'); c.width = cw; c.height = ch;
        const g = c.getContext('2d');
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, cw, ch);
        g.translate(cw / 2, ch / 2); g.rotate(rad);
        g.drawImage(im, -(im.naturalWidth * scale) / 2, -(im.naturalHeight * scale) / 2, im.naturalWidth * scale, im.naturalHeight * scale);
        c.toBlob(async (b) => res({ bytes: new Uint8Array(await b.arrayBuffer()), w: cw, h: ch }), 'image/jpeg', 0.9);
      };
      im.onerror = rej;
      im.src = dataUrl;
    });
  }

  /* ===================== SVG CHART GENERATOR ===================== */
  function buildChartSVG(ch) {
    const pal = (CHART_PALS.find((x) => x.id === ch.pal) || CHART_PALS[0]).colors;
    const rows = (ch.rows || []).filter((r) => r.label.trim() && !isNaN(parseFloat(r.val)));
    const W = 760, H = 460;
    if (!rows.length) {
      return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" fill="#fff" rx="16"/><text x="380" y="235" text-anchor="middle" font-family="Cairo" font-size="20" fill="#64748B">أضف قيماً لعرض الرسم البياني</text></svg>`;
    }
    const vals = rows.map((r) => Math.max(0, parseFloat(r.val) || 0));
    const maxV = Math.max(...vals, 1);
    const total = vals.reduce((a, b) => a + b, 0) || 1;
    let body = '';

    if (ch.type === 'pie' || ch.type === 'donut') {
      const cx = 205, cy = 252, R = 136, rIn = ch.type === 'donut' ? 72 : 0;
      let ang = -Math.PI / 2;
      rows.forEach((row, i) => {
        const frac = vals[i] / total;
        const a2 = ang + frac * Math.PI * 2;
        const x1 = cx + R * Math.cos(ang), y1 = cy + R * Math.sin(ang);
        const x2 = cx + R * Math.cos(a2), y2 = cy + R * Math.sin(a2);
        const lg = frac > 0.5 ? 1 : 0;
        const col = pal[i % pal.length];
        if (frac >= 0.999) {
          body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${col}"/>`;
        } else {
          body += `<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 ${lg} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${col}" stroke="#fff" stroke-width="2.5"/>`;
        }
        ang = a2;
      });
      if (rIn) {
        body += `<circle cx="${cx}" cy="${cy}" r="${rIn}" fill="#fff"/>`;
        body += `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="Cairo" font-size="14" fill="#64748B" font-weight="700">المجموع</text>`;
        body += `<text x="${cx}" y="${cy + 24}" text-anchor="middle" font-family="Cairo" font-size="24" fill="#1E2A4A" font-weight="800">${total.toFixed(total % 1 ? 1 : 0)}</text>`;
      }
      // legend cleanly on the right side (RTL flows left from x=695 toward 430, zero overlap with cx=210/R=136)
      rows.forEach((row, i) => {
        const ly = 112 + i * 40;
        const pct = ((vals[i] / total) * 100).toFixed(1);
        const col = pal[i % pal.length];
        body += `<rect x="704" y="${ly}" width="18" height="18" rx="5" fill="${col}"/>`;
        body += `<text x="694" y="${ly + 14}" direction="rtl" text-anchor="start" font-family="Cairo" font-size="15" font-weight="700" fill="#1E2A4A">${esc(row.label)} — ${vals[i]} (${pct}%)</text>`;
      });
    } else if (ch.type === 'line') {
      const x0 = 76, y0 = 92, x1 = 716, y1 = 382, cw = x1 - x0, chH = y1 - y0;
      for (let g = 0; g <= 4; g++) {
        const gy = y1 - (chH * g) / 4;
        const gv = ((maxV * g) / 4).toFixed(maxV >= 10 ? 0 : 1);
        body += `<line x1="${x0}" y1="${gy}" x2="${x1}" y2="${gy}" stroke="#E2E8F0" stroke-width="1"/>`;
        body += `<text x="${x0 - 12}" y="${gy + 5}" text-anchor="end" font-family="Tajawal" font-size="13" fill="#64748B">${gv}</text>`;
      }
      const pts = rows.map((row, i) => {
        const px = rows.length === 1 ? x0 + cw / 2 : x0 + (cw * i) / (rows.length - 1);
        const py = y1 - (vals[i] / maxV) * (chH - 12);
        return { px, py, row, v: vals[i] };
      });
      const dLine = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.px.toFixed(1)} ${p.py.toFixed(1)}`).join(' ');
      const dArea = `${dLine} L ${pts[pts.length - 1].px.toFixed(1)} ${y1} L ${pts[0].px.toFixed(1)} ${y1} Z`;
      body += `<path d="${dArea}" fill="${pal[1]}" fill-opacity="0.14"/>`;
      body += `<path d="${dLine}" fill="none" stroke="${pal[0]}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
      pts.forEach((p) => {
        body += `<circle cx="${p.px.toFixed(1)}" cy="${p.py.toFixed(1)}" r="7" fill="${pal[2]}" stroke="${pal[0]}" stroke-width="3"/>`;
        body += `<text x="${p.px.toFixed(1)}" y="${(p.py - 14).toFixed(1)}" text-anchor="middle" font-family="Cairo" font-size="14" font-weight="800" fill="#1E2A4A">${p.v}</text>`;
        body += `<text x="${p.px.toFixed(1)}" y="${y1 + 26}" text-anchor="middle" font-family="Cairo" font-size="13.5" font-weight="700" fill="#334155">${esc(p.row.label.slice(0, 14))}</text>`;
      });
    } else {
      const x0 = 76, y0 = 92, x1 = 716, y1 = 382, cw = x1 - x0, chH = y1 - y0;
      for (let g = 0; g <= 4; g++) {
        const gy = y1 - (chH * g) / 4;
        const gv = ((maxV * g) / 4).toFixed(maxV >= 10 ? 0 : 1);
        body += `<line x1="${x0}" y1="${gy}" x2="${x1}" y2="${gy}" stroke="#E2E8F0" stroke-width="1"/>`;
        body += `<text x="${x0 - 12}" y="${gy + 5}" text-anchor="end" font-family="Tajawal" font-size="13" fill="#64748B">${gv}</text>`;
      }
      const slot = cw / rows.length;
      const bw = Math.min(72, slot * 0.58);
      rows.forEach((row, i) => {
        const bh = Math.max(4, (vals[i] / maxV) * (chH - 16));
        const bx = x0 + slot * i + (slot - bw) / 2;
        const by = y1 - bh;
        const col = pal[i % pal.length];
        body += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="8" fill="${col}"/>`;
        body += `<text x="${(bx + bw / 2).toFixed(1)}" y="${(by - 9).toFixed(1)}" text-anchor="middle" font-family="Cairo" font-size="15" font-weight="800" fill="#1E2A4A">${vals[i]}</text>`;
        body += `<text x="${(bx + bw / 2).toFixed(1)}" y="${y1 + 26}" text-anchor="middle" font-family="Cairo" font-size="13.5" font-weight="700" fill="#334155">${esc(row.label.slice(0, 14))}</text>`;
      });
    }

    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="display:block;max-width:100%;height:auto">
      <rect width="${W}" height="${H}" fill="#FFFFFF" rx="16" stroke="#E3DCCB" stroke-width="2"/>
      <rect x="0" y="0" width="${W}" height="10" fill="${pal[0]}"/>
      <text x="${W / 2}" y="52" text-anchor="middle" font-family="Cairo" font-size="22" font-weight="800" fill="#1E2A4A">${esc(ch.title || 'رسم بياني')}</text>
      ${ch.unit ? `<text x="${W / 2}" y="74" text-anchor="middle" font-family="Tajawal" font-size="13.5" fill="#64748B">${esc(ch.unit)}</text>` : ''}
      ${body}
      <text x="${W / 2}" y="${H - 12}" text-anchor="middle" font-family="Cairo" font-size="11.5" fill="#94A3B8">رتّبلي · رسوم بيانية للتقارير</text>
    </svg>`;
  }

  /* ===================== LETTER & RECEIPT HTML ===================== */
  function letterPageHTML(lt) {
    return `<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Naskh','Tajawal',serif;color:#111827;padding:58px 66px;box-sizing:border-box">
      <div style="position:absolute;inset:24px;border:2px solid #1E2A4A;pointer-events:none"></div>
      <div style="position:absolute;inset:30px;border:1px solid #D4A34A;pointer-events:none"></div>
      <div style="text-align:center;font-family:'Cairo',sans-serif;font-size:19px;font-weight:800;color:#1E2A4A;margin-bottom:26px">بسم الله الرحمن الرحيم</div>
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:22px;font-family:'Cairo',sans-serif;font-size:15.5px;font-weight:700;color:#1E2A4A;border-bottom:2px solid #1E2A4A;padding-bottom:14px">
        <div style="white-space:pre-line;line-height:1.7">${esc(lt.to)}</div>
        <div style="text-align:left;font-size:14px;color:#475569">التاريخ: ${esc(lt.date)}</div>
      </div>
      <div style="text-align:center;margin:18px 0 26px">
        <span style="display:inline-block;font-family:'Cairo',sans-serif;font-size:18.5px;font-weight:800;color:#1E2A4A;border-bottom:2.5px solid #14937F;padding:0 18px 5px">م / ${esc(lt.subject)}</span>
      </div>
      <div style="font-size:19px;line-height:2.1;text-align:justify;white-space:pre-line;min-height:430px">${esc(lt.body)}</div>
      <div style="margin-top:44px;display:flex;justify-content:flex-end">
        <div style="text-align:center;min-width:250px;font-family:'Cairo',sans-serif;font-size:15px;line-height:1.9;color:#1E2A4A">
          <div style="font-weight:800">مقدم الطلب</div>
          <div>${esc(lt.student || 'الاسم: ........................')}</div>
          ${lt.dept ? `<div style="font-size:14px;color:#475569">${esc(lt.dept)}</div>` : ''}
          ${lt.phone ? `<div dir="ltr" style="font-size:13.5px;color:#475569">${esc(lt.phone)}</div>` : ''}
          <div style="margin-top:16px;color:#64748B">التوقيع: ........................</div>
        </div>
      </div>
    </div>`;
  }

  function receiptCardHTML(rc) {
    const total = Math.max(0, parseInt(rc.total, 10) || 0);
    const paid = Math.max(0, parseInt(rc.paid, 10) || 0);
    const rem = Math.max(0, total - paid);
    const statusTxt = rem === 0 && total > 0 ? 'مدفوع بالكامل ✓' : paid > 0 ? 'مدفوع عربون · متبقي عند التسليم' : 'قيد الانتظار';
    const statusCol = rem === 0 && total > 0 ? '#0D6B5C' : '#8A5A00';
    const statusBg = rem === 0 && total > 0 ? '#DDF2EC' : '#FFF1B8';
    return `<div class="pg" dir="rtl" style="width:680px;background:#FAF6EE;padding:28px;box-sizing:border-box;font-family:'Cairo','Tajawal',sans-serif;color:#1F2430">
      <div style="background:#fff;border-radius:20px;overflow:hidden;border:2px solid #1E2A4A;box-shadow:0 12px 30px rgba(30,42,74,.14)">
        <div style="background:linear-gradient(135deg,#1E2A4A 0%,#101B36 100%);color:#fff;padding:24px 28px;border-bottom:6px solid #F6B93B;display:flex;justify-content:space-between;align-items:center">
          <div>
            <div style="font-size:24px;font-weight:800">${esc(rc.brand || 'رتّبلي')}</div>
            <div style="font-size:13.5px;color:#F6B93B;font-weight:700;margin-top:2px">${esc(rc.tagline || 'تقارير جامعية · بحوث · ملازم · عروض')}</div>
          </div>
          <div style="text-align:left">
            <div style="background:rgba(255,255,255,.12);padding:5px 14px;border-radius:20px;font-size:13px;font-weight:700">وصل استلام #${esc(rc.no)}</div>
            <div style="font-size:12.5px;color:#CBD5E1;margin-top:5px">${esc(rc.date)}</div>
          </div>
        </div>
        <div style="padding:24px 28px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;flex-wrap:wrap;gap:8px">
            <div><span style="font-size:13px;color:#64748B;display:block">اسم الطالب / الزبون</span><b style="font-size:19px;color:#1E2A4A">${esc(rc.customer || '—')}</b></div>
            <span style="background:${statusBg};color:${statusCol};font-size:13px;font-weight:800;padding:5px 14px;border-radius:20px">${statusTxt}</span>
          </div>
          <div style="background:#FAF6EE;border:1px solid #E3DCCB;border-radius:14px;padding:16px 18px;margin-bottom:18px">
            <div style="font-size:13px;color:#64748B;margin-bottom:4px">الخدمة المطلوبة</div>
            <div style="font-size:16.5px;font-weight:700;color:#1E2A4A;line-height:1.6">${esc(rc.service || '—')}</div>
            ${rc.method ? `<div style="font-size:13px;color:#14937F;font-weight:700;margin-top:6px">طريقة الدفع: ${esc(rc.method)}</div>` : ''}
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center">
            <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:12px"><span style="font-size:12px;color:#64748B;display:block">المبلغ الكلي</span><b style="font-size:19px;color:#1E2A4A">${numIQ(total)} د.ع</b></div>
            <div style="background:#F2FBF8;border:1px solid #BFE3D9;border-radius:12px;padding:12px"><span style="font-size:12px;color:#0D6B5C;display:block">المدفوع</span><b style="font-size:19px;color:#0D6B5C">${numIQ(paid)} د.ع</b></div>
            <div style="background:${rem > 0 ? '#FFFBEB' : '#F2FBF8'};border:1px solid ${rem > 0 ? '#F3D98B' : '#BFE3D9'};border-radius:12px;padding:12px"><span style="font-size:12px;color:${rem > 0 ? '#8A5A00' : '#0D6B5C'};display:block">المتبقي</span><b style="font-size:19px;color:${rem > 0 ? '#8A5A00' : '#0D6B5C'}">${numIQ(rem)} د.ع</b></div>
          </div>
          ${rc.note ? `<div style="margin-top:16px;font-family:'Tajawal',sans-serif;font-size:14px;color:#475569;text-align:center">${esc(rc.note)}</div>` : ''}
        </div>
        <div style="background:#1E2A4A;color:#D9E2EC;padding:11px 28px;display:flex;justify-content:space-between;font-size:12.5px">
          <span>شكراً لثقتكم بنا ✨</span><span style="color:#F6B93B;font-weight:700">${esc(rc.contact || 'تسليم على تيليكرام وواتساب')}</span>
        </div>
      </div>
    </div>`;
  }

  function loadSavedProfile() {
    try { return JSON.parse(localStorage.getItem('rb_profile') || '{}') || {}; } catch (e) { return {}; }
  }

  function buildQuickReport(qd) {
    const raw = String(qd.text || '').replace(/\r/g, '').trim();
    const lines = raw.split('\n').map((l) => l.trim());
    const en = qd.lang === 'en';
    const outline = [];
    const sections = {};
    const refs = [];
    let curSec = null;
    let inRefs = false;
    const ensureSec = (title) => {
      const id = 'qs' + (outline.length + 1);
      outline.push({ id, title: title || (en ? 'Introduction' : 'المقدمة'), kind: 'body' });
      sections[id] = { blocks: [] };
      curSec = id;
    };
    const isHeading = (line, next) => {
      if (!line || line.length > 88) return false;
      if (/^(#+|(\d+|[١-٩]+)[\.\-–\)]\s+|الفصل\s+|المبحث\s+|المحور\s+|المقدمة|الخاتمة|الاستنتاجات|التوصيات|المصادر|المراجع|Introduction|Abstract|Methodology|Results|Discussion|Conclusion|References)/i.test(line)) return true;
      if (line.endsWith(':') && line.length < 60 && next && next.length > 20) return true;
      return false;
    };
    let bullets = [];
    const flushBullets = () => {
      if (bullets.length && curSec) {
        sections[curSec].blocks.push({ t: 'ul', items: bullets.slice() });
        bullets = [];
      }
    };
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (!ln) { flushBullets(); continue; }
      if (/^(المصادر|المراجع|قائمة المصادر|References|Bibliography)\s*:?$/i.test(ln)) {
        flushBullets(); inRefs = true; continue;
      }
      if (inRefs) {
        refs.push({ id: 'r' + (refs.length + 1), title: ln.replace(/^[\[\(]?\d+[\]\)\.\-]?\s*/, ''), authors: '', year: '', verified: true });
        continue;
      }
      if (/^[-•*▪●]\s+/.test(ln)) {
        if (!curSec) ensureSec(en ? 'Overview' : 'المقدمة والمحاور');
        bullets.push(ln.replace(/^[-•*▪●]\s+/, '').trim());
        continue;
      }
      flushBullets();
      if (isHeading(ln, lines[i + 1])) {
        ensureSec(ln.replace(/^#+\s*/, '').replace(/:$/, '').trim());
      } else {
        if (!curSec) ensureSec(en ? 'Introduction' : 'المقدمة');
        sections[curSec].blocks.push({ t: 'p', text: ln });
      }
    }
    flushBullets();
    if (!outline.length) {
      ensureSec(en ? 'Content' : 'محتوى التقرير');
      sections[curSec].blocks.push({ t: 'p', text: raw || (en ? 'Report content.' : 'محتوى التقرير.') });
    }
    if (refs.length) outline.push({ id: 'refs', title: en ? 'References' : 'المصادر والمراجع', kind: 'refs' });

    const themeMap = {
      navy: { design: 'navy', style: { palette: 'navy', cover: 'modern', head: 'bar', frame: 'thin', font: 'cairo' } },
      emerald: { design: 'emerald', style: { palette: 'emerald', cover: 'band', head: 'pill', frame: 'thin', font: 'cairo' } },
      burgundy: { design: 'wine', style: { palette: 'wine', cover: 'diploma', head: 'line', frame: 'double', font: 'cairo' } },
      slate: { design: 'obsidian', style: { palette: 'obsidian', cover: 'side', head: 'bar', frame: 'thin', font: 'cairo' } },
      rose: { design: 'blush', style: { palette: 'blush', cover: 'arch', head: 'pill', frame: 'thin', font: 'tajawal' } },
    };
    const tm = themeMap[qd.theme] || themeMap.navy;

    // Build varied multi-layout presentation slides automatically from the pasted sections
    const deckList = [];
    outline.filter((s) => s.kind !== 'refs').forEach((sec) => {
      const blks = (sections[sec.id] && sections[sec.id].blocks) || [];
      const pts = [];
      blks.forEach((b) => {
        if (b.t === 'ul') (b.items || []).slice(0, 5).forEach((it) => pts.push(it.slice(0, 140)));
        else if (b.text) {
          const sents = b.text.split(/[\.،؛!\?]\s+/).filter((x) => x.trim().length > 10);
          if (sents.length) sents.slice(0, 3).forEach((st) => pts.push(st.trim().slice(0, 145)));
          else pts.push(b.text.trim().slice(0, 145));
        }
      });
      if (pts.length) {
        deckList.push({ sec: sec.id, title: sec.title, points: pts.slice(0, 5), notes: (blks[0] && blks[0].text) || '' });
      }
    });

    return {
      id: 'qd_' + Date.now(),
      title: qd.title || (en ? 'Academic Report' : 'تقرير جامعي مرتّب'),
      lang: en ? 'en' : 'ar',
      pages: Math.max(4, outline.length + 2),
      output: 'both',
      design: tm.design,
      style: tm.style,
      slides: { count: Math.max(6, deckList.length + 2), motion: 'calm', dark: qd.slideDark !== false },
      meta: {
        university: qd.university || '',
        college: qd.college || '',
        department: qd.department || '',
        student: qd.student || '',
        stage: qd.stage || '',
        supervisor: qd.supervisor || '',
        year: qd.year || '2025 - 2026',
        course: qd.course || '',
      },
      logos: {},
      outline,
      sections,
      sources: refs,
      deck: deckList.length ? { list: deckList, at: Date.now() } : null,
      toc: true,
    };
  }

  /* ===================== INTERACTIVE STUDY WEBSITE BUILDER ===================== */
  function buildLocalStudySite(title, rawText) {
    const clean = String(rawText || '').replace(/\r/g, '').trim();
    const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
    const concepts = [];
    const flashcards = [];
    const examples = [];
    const quiz = [];
    let curHead = title || 'الفكرة الرئيسية';
    const bullets = [];

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const defM = ln.match(/^[-•*▪]?\s*([^:：\-–]{2,48})\s*[:：\-–]\s*(.{12,})$/);
      if (defM && concepts.length < 10) {
        const term = defM[1].replace(/^#+\s*/, '').trim();
        const desc = defM[2].trim();
        concepts.push({ term, desc, tag: curHead.slice(0, 24) });
        flashcards.push({ front: `ما المقصود بـ «${term}»؟`, back: desc });
        continue;
      }
      if (/^(#+|\d+[\.\)]\s+|الفصل|المبحث|المحور|الدرس)/.test(ln) && ln.length < 80) {
        curHead = ln.replace(/^#+\s*/, '').replace(/:$/, '').trim();
        continue;
      }
      if (/^(مثال|سؤال|س:|مسألة|تطبيق)/i.test(ln) && examples.length < 6) {
        const nextAns = lines[i + 1] && /^(الحل|ج:|الجواب|الإجابة)/i.test(lines[i + 1]) ? lines[++i] : 'راجع القاعدة الأساسية المذكورة في الملزمة وطبّق الخطوات بالتسلسل.';
        examples.push({ q: ln, sol: nextAns });
        continue;
      }
      bullets.push(ln.replace(/^[-•*▪]\s*/, ''));
    }

    if (!concepts.length) {
      bullets.slice(0, 6).forEach((b, idx) => {
        concepts.push({ term: `نقطة أساسية ${idx + 1}`, desc: b.slice(0, 220), tag: title || 'ملخّص' });
        flashcards.push({ front: `اذكر مضمون النقطة (${idx + 1}) في ${title || 'المحاضرة'}`, back: b.slice(0, 240) });
      });
    }
    if (!examples.length && concepts.length) {
      concepts.slice(0, 3).forEach((c) => {
        examples.push({ q: `اشرح باختصار مفهوم «${c.term}» مع ذكر أهميته.`, sol: c.desc });
      });
    }
    // Build instant local MCQs from extracted concepts
    if (concepts.length >= 2) {
      concepts.slice(0, 6).forEach((c, idx) => {
        const pool = concepts.filter((_, j) => j !== idx).map((x) => x.term).slice(0, 3);
        while (pool.length < 3) pool.push(['جميع ما سبق', 'لا شيء مما ذكر', 'تفاعل حراري'][pool.length % 3]);
        const opts = [c.term, ...pool];
        const rot = idx % opts.length;
        const shuffled = opts.slice(rot).concat(opts.slice(0, rot));
        quiz.push({
          q: `أي مصطلح يطابق التعريف التالي: «${c.desc.slice(0, 130)}»؟`,
          opts: shuffled,
          ans: shuffled.indexOf(c.term),
          why: `${c.term}: ${c.desc.slice(0, 120)}`,
        });
      });
    }

    return {
      title: title || 'موقع المراجعة التفاعلي',
      overview: bullets.slice(0, 3).join(' ').slice(0, 380) || (concepts[0] ? concepts[0].desc : clean.slice(0, 320)),
      concepts: concepts.slice(0, 8),
      flashcards: flashcards.slice(0, 10),
      examples: examples.slice(0, 6),
      quiz: quiz.slice(0, 10),
    };
  }

  async function exportInteractiveStudyHTML(site, ctx) {
    const dataJSON = JSON.stringify(site).replace(/</g, '\\u003c');
    const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(site.title)} · موقع دراسة تفاعلي (رتّبلي)</title>
<style>
:root{--bg:#F5F7FB;--card:#fff;--ink:#0F172A;--mut:#64748B;--line:#E2E8F0;--navy:#16223F;--teal:#108A78;--gold:#F6B93B}
[data-dark="1"]{--bg:#0B1120;--card:#111827;--ink:#F1F5F9;--mut:#94A3B8;--line:#1E293B;--navy:#1E3A8A;--teal:#14B8A6}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;background:var(--bg);color:var(--ink);padding:14px 12px 48px;line-height:1.7}
.wrap{max-width:720px;margin:0 auto}
.hero{background:linear-gradient(135deg,#16223F,#1B345E);color:#fff;border-radius:22px;padding:20px 18px;margin-bottom:14px;border:1.5px solid rgba(246,185,59,.45);box-shadow:0 12px 30px rgba(15,23,42,.2)}
.hero-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}
.badge{background:rgba(246,185,59,.18);color:#FCD34D;border:1px solid rgba(246,185,59,.45);padding:3px 10px;border-radius:99px;font-size:12px;font-weight:800}
.dm{background:rgba(255,255,255,.14);color:#fff;border:0;border-radius:10px;padding:6px 10px;font-weight:700;cursor:pointer;font-size:12px}
h1{font-size:21px;font-weight:900;margin-bottom:6px}
.ov{font-size:14px;color:#CBD5E1;line-height:1.7}
.tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:14px}
.tab{border:1.5px solid var(--line);background:var(--card);color:var(--ink);border-radius:12px;padding:9px 4px;font-weight:800;font-size:12.5px;cursor:pointer}
.tab.on{background:var(--navy);color:#fff;border-color:var(--navy)}
.panel{display:none}.panel.on{display:block}
.cgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.ccard{background:var(--card);border:1px solid var(--line);border-right:4px solid var(--teal);border-radius:14px;padding:13px}
.ccard b{display:block;font-size:15px;margin-bottom:4px;color:var(--teal)}
.ccard p{font-size:14px}
.flip{background:linear-gradient(135deg,#16223F,#1E335E);color:#fff;border-radius:18px;padding:28px 18px;min-height:180px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;cursor:pointer;border:2px solid rgba(246,185,59,.5);margin-bottom:10px}
.flip.ans{background:linear-gradient(135deg,#0D6B5C,#14937F)}
.flip small{opacity:.8;margin-bottom:8px;font-weight:700}
.flip div{font-size:18px;font-weight:800}
.frow{display:flex;justify-content:space-between;align-items:center;gap:8px}
.btn{border:0;border-radius:11px;padding:10px 14px;font-weight:800;cursor:pointer;background:var(--navy);color:#fff;font-size:13.5px}
.btn.g{background:var(--gold);color:#16223F}
.ex{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:13px;margin-bottom:10px}
.ex-s{margin-top:8px;background:rgba(16,138,120,.12);border-right:3.5px solid var(--teal);padding:9px 11px;border-radius:9px;font-weight:700;display:none}
.ex-s.on{display:block}
.qbox{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:13px;margin-bottom:10px}
.qbox h4{font-size:15px;margin-bottom:8px}
.opt{display:block;width:100%;text-align:right;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:10px;padding:9px 11px;margin-bottom:6px;cursor:pointer;font-weight:700;font-size:14px}
.opt.ok{background:#DDF2EC;border-color:#108A78;color:#0B4F43}
.opt.bad{background:#FBE4E2;border-color:#DC2626;color:#991B1B}
.why{font-size:13px;color:var(--mut);margin-top:5px}
.promo{margin-top:22px;background:linear-gradient(135deg,#16223F,#0F172A);color:#fff;border-radius:18px;padding:16px;text-align:center;border:1.5px solid rgba(246,185,59,.45)}
.promo b{color:#F6B93B;font-size:16px;display:block;margin-bottom:4px}
.promo p{font-size:13px;color:#CBD5E1;margin-bottom:10px}
.promo a{display:inline-block;background:#F6B93B;color:#16223F;padding:8px 16px;border-radius:10px;font-weight:900;text-decoration:none;font-size:13.5px;margin:3px}
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <div class="hero-top">
      <span class="badge">🧠 موقع دراسة تفاعلي · رتّبلي</span>
      <button class="dm" onclick="document.documentElement.dataset.dark=document.documentElement.dataset.dark==='1'?'0':'1'">🌙 ليلي / نهاري</button>
    </div>
    <h1 id="sTitle"></h1>
    <p class="ov" id="sOver"></p>
  </header>
  <nav class="tabs">
    <button class="tab on" onclick="go('c',this)">🗺️ المفاهيم</button>
    <button class="tab" onclick="go('f',this)">🃏 بطاقات</button>
    <button class="tab" onclick="go('e',this)">💡 أمثلة</button>
    <button class="tab" onclick="go('q',this)">✅ كويز</button>
  </nav>
  <section id="p_c" class="panel on"></section>
  <section id="p_f" class="panel"></section>
  <section id="p_e" class="panel"></section>
  <section id="p_q" class="panel"></section>
  <footer class="promo">
    <b>✨ صُمّم هذا الموقع التفاعلي مجاناً عبر منصة «رتّبلي»</b>
    <p>حوّل ملزمتك لموقع دراسة تفاعلي أو اصنع تقاريرك وبوربوينت المناقشة بدقائق من موبايلك!</p>
    <a href="https://ywnsbhra84-bit.github.io/rattibli-preview/" target="_blank">🚀 افتح أداة رتّبلي مجاناً</a>
    <a href="https://t.me/ratt_bli" target="_blank" style="background:#229ED9;color:#fff">📢 قناة تيليجرام</a>
    <a href="https://chat.whatsapp.com/CIgicWRfJDU1MOkK2PzKMM?s=cl&p=a&iam=2" target="_blank" style="background:#128C7E;color:#fff">💬 قناة الواتساب</a>
  </footer>
</div>
<script>
const D=${dataJSON};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.getElementById('sTitle').textContent=D.title||'موقع المراجعة التفاعلي';
document.getElementById('sOver').textContent=D.overview||'';
function go(k,b){document.querySelectorAll('.tab').forEach(x=>x.classList.remove('on'));b.classList.add('on');document.querySelectorAll('.panel').forEach(x=>x.classList.remove('on'));document.getElementById('p_'+k).classList.add('on');}
document.getElementById('p_c').innerHTML='<div class="cgrid">'+(D.concepts||[]).map(c=>'<div class="ccard"><b>'+E(c.term)+'</b><p>'+E(c.desc)+'</p></div>').join('')+'</div>';
let fi=0,fo=false;
function drawF(){const arr=D.flashcards||[];if(!arr.length){document.getElementById('p_f').innerHTML='<p>لا توجد بطاقات.</p>';return;}const c=arr[fi];document.getElementById('p_f').innerHTML='<div class="flip '+(fo?'ans':'')+'" onclick="fo=!fo;drawF()"><small>'+(fo?'✅ الجواب (اضغط للعودة للسؤال)':'❓ السؤال '+(fi+1)+' من '+arr.length+' — اضغط لقلب البطاقة')+'</small><div>'+E(fo?c.back:c.front)+'</div></div><div class="frow"><button class="btn" onclick="fi=(fi-1+'+arr.length+')%'+arr.length+';fo=false;drawF()">← السابق</button><b>'+(fi+1)+' / '+arr.length+'</b><button class="btn g" onclick="fi=(fi+1)%'+arr.length+';fo=false;drawF()">التالي →</button></div>';}
drawF();
document.getElementById('p_e').innerHTML=(D.examples||[]).map((e,i)=>'<div class="ex"><b>💡 مثال '+(i+1)+': '+E(e.q)+'</b><div style="margin-top:8px"><button class="btn" onclick="document.getElementById(\\'es'+i+'\\').classList.toggle(\\'on\\')">أظهر / أخفِ الحل</button></div><div class="ex-s" id="es'+i+'">'+E(e.sol)+'</div></div>').join('');
const qa={};
function drawQ(){const qs=D.quiz||[];if(!qs.length){document.getElementById('p_q').innerHTML='<p>لا توجد أسئلة.</p>';return;}const ans=Object.keys(qa).length,cor=qs.reduce((a,q,i)=>a+(qa[i]===q.ans?1:0),0);document.getElementById('p_q').innerHTML='<div style="margin-bottom:10px;font-weight:900;color:var(--teal)">النتيجة: '+cor+' / '+qs.length+' (أجبت '+ans+')</div>'+qs.map((q,qi)=>{const pk=qa[qi];return '<div class="qbox"><h4>'+(qi+1)+'. '+E(q.q)+'</h4>'+(q.opts||[]).map((op,oi)=>{let cls='';if(pk!==undefined){if(oi===q.ans)cls='ok';else if(oi===pk)cls='bad';}return '<button class="opt '+cls+'" onclick="qa['+qi+']='+oi+';drawQ()">'+E(op)+'</button>';}).join('')+(pk!==undefined&&q.why?'<div class="why">💡 '+E(q.why)+'</div>':'')+'</div>';}).join('');}
drawQ();
</script>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const fname = `موقع_دراسة_${(site.title || 'محاضرة').replace(/[^\u0600-\u06FF\w-]+/g, '_').slice(0, 60)}.html`;
    await ctx.dl.save({ filename: fname, data: blob });
    ctx.toast('نزل موقع الدراسة التفاعلي! افتحه بموبايلك أو دزه لكروب الشعبة بدون نت.');
  }

  /* ===================== MAIN TOOLS STUDIO ===================== */
  function open(ctx, initialTab) {
    ensureStyles();
    if (initialTab === 'exam' && window.EXAM) { window.EXAM.open(ctx); return; }
    const app = document.getElementById('app');
    const today = new Date().toLocaleDateString('ar-IQ');
    const prof = loadSavedProfile();

    const st = {
      tab: initialTab || 'quickdoc',
      // 0. Quick Paste Written Report -> PDF / Word / PowerPoint
      qd: {
        title: '', text: '', lang: 'ar', theme: 'navy', slideDark: true,
        student: prof.student || '', university: prof.university || '',
        college: prof.college || '', department: prof.department || '',
        stage: prof.stage || '', supervisor: prof.supervisor || '',
        year: prof.year || '2025 - 2026', busyAI: false,
      },
      // 1. Images -> PDF
      imgs: [], // { name, url, rot }
      imgSize: 'a4', imgMargin: 'small', imgName: 'صور-محاضرة-رتبلي',
      // 2. Merge/Split PDF
      pdfMode: 'merge', mergeFiles: [], splitFile: null, splitRange: '1-3',
      // 3. Word -> PDF
      docxName: '', docxBlocks: [], docxDir: 'rtl',
      // 4. Interactive Study Website + Summary + MCQ Quiz
      studyTitle: '', studyText: '', studySummary: null, studySite: null,
      studySub: 'concepts', flipIdx: 0, flipOpen: false, exOpen: {}, quiz: [], quizAns: {},
      // 5. Translate
      trDir: 'en2ar', trMode: 'bilingual', trTitle: '', trText: '', trResult: null,
      // 6. OCR
      ocrFiles: [], ocrText: '',
      // 7. GPA & Final Target
      saei: 32, saeiMax: 40, passMark: 50,
      courses: [
        { name: 'المادة الأولى', mark: 82, units: 3 },
        { name: 'المادة الثانية', mark: 76, units: 3 },
        { name: 'المادة الثالثة', mark: 88, units: 2 },
      ],
      // 8. Official Letters
      ltId: 'postpone',
      lt: {
        to: LETTER_TEMPLATES[0].to, subject: LETTER_TEMPLATES[0].subject,
        body: LETTER_TEMPLATES[0].body, date: today, student: prof.student || '', dept: [prof.college, prof.stage].filter(Boolean).join(' · ') || 'كلية العلوم · المرحلة الثالثة', phone: '',
      },
      // 9. Charts
      ch: {
        type: 'bar', pal: 'rattibli', title: 'نتائج التجربة العملية', unit: 'النسبة المئوية (%)',
        rows: [
          { label: 'العينة الأولى', val: '72' },
          { label: 'العينة الثانية', val: '88' },
          { label: 'العينة الثالثة', val: '64' },
          { label: 'العينة الرابعة', val: '94' },
        ],
      },
      // 10. Receipt
      rc: {
        brand: 'رتّبلي · Rattibli', tagline: 'تقارير جامعية · بحوث · ملازم · عروض',
        no: String(Math.floor(1000 + Math.random() * 9000)), date: today,
        customer: '', service: 'إعداد وتنسيق تقرير جامعي (10 صفحات)',
        total: '5000', paid: '2500', method: 'زين كاش',
        note: 'يتم تسليم الملف بصيغة PDF و Word فور إكمال المراجعة.',
        contact: 'واتساب: 07890131000 · تيليجرام: @ratti_bli',
      },
    };

    function gpaGrade(avg) {
      if (avg >= 90) return 'امتياز';
      if (avg >= 80) return 'جيد جداً';
      if (avg >= 70) return 'جيد';
      if (avg >= 60) return 'متوسط';
      if (avg >= 50) return 'مقبول';
      return 'راسب';
    }

    function render() {
      let body = '';

      if (st.tab === 'quickdoc') {
        const q = st.qd;
        body = `<div class="card">
          <h3 class="card-t">✨ لصق نص جاهز ← PDF / Word / PowerPoint</h3>
          <p class="muted small" style="margin:0 0 12px">عندك تقرير مكتوب كتابة؟ انسخه والصقه هنا، وراح نرتّبه بغلاف رسمي وفهرس وفصول ونخرجه فوراً بصيغة <b>PDF نصي</b> أو <b>Word</b> أو <b>PowerPoint 16:9</b>!</p>
          <div class="grid2">
            <label class="fld"><span>عنوان التقرير أو العرض</span><input data-qd="title" value="${esc(q.title)}" placeholder="مثلاً: تطبيقات الذكاء الاصطناعي في التعليم"></label>
            <label class="fld"><span>اسم الطالب</span><input data-qd="student" value="${esc(q.student)}" placeholder="يتعبّى تلقائياً من بياناتك المحفوظة"></label>
            <label class="fld"><span>الجامعة</span><input data-qd="university" value="${esc(q.university)}" placeholder="مثلاً: جامعة بغداد"></label>
            <label class="fld"><span>الكلية / القسم</span><input data-qd="department" value="${esc(q.department)}" placeholder="مثلاً: كلية العلوم - قسم الكيمياء"></label>
            <label class="fld"><span>المرحلة</span><input data-qd="stage" value="${esc(q.stage)}" placeholder="مثلاً: الثالثة — صباحي"></label>
            <label class="fld"><span>اسم المشرف</span><input data-qd="supervisor" value="${esc(q.supervisor)}" placeholder="مثلاً: أ.د. ..."></label>
          </div>
          <div class="row wrap-row" style="margin-bottom:10px">
            <div class="chips" style="margin:0">
              <button type="button" class="chipbtn small ${q.lang === 'ar' ? 'on' : ''}" data-qdlang="ar">عربي RTL</button>
              <button type="button" class="chipbtn small ${q.lang === 'en' ? 'on' : ''}" data-qdlang="en">English LTR</button>
            </div>
            <div class="chips" style="margin:0">
              ${[['navy', 'أزرق أكاديمي'], ['emerald', 'أخضر علمي'], ['burgundy', 'عنابي كلاسيكي'], ['slate', 'رمادي هندسي'], ['rose', 'بناتي ناعم']].map(([k, n]) => `<button type="button" class="chipbtn small ${q.theme === k ? 'on' : ''}" data-qdth="${k}">${n}</button>`).join('')}
            </div>
          </div>
          <label class="fld">
            <span>الصق نص التقرير هنا (كل عنوان بسطر لحاله، والنقاط تبدأ بـ «-» أو «•»)</span>
            <textarea data-qd="text" rows="9" dir="${q.lang === 'en' ? 'ltr' : 'rtl'}" placeholder="المقدمة&#10;اكتب أو الصق فقرات تقريرك هنا...&#10;&#10;المحور الأول: ...&#10;- نقطة أولى&#10;- نقطة ثانية&#10;&#10;المصادر&#10;[1] ...">${esc(q.text)}</textarea>
          </label>
          <div class="row wrap-row" style="margin-bottom:12px">
            <label class="btn ghost small"><input type="file" id="tQdFile" accept=".txt,.md" hidden>📂 استيراد ملف نصي (.txt)</label>
            <button type="button" class="btn small" id="tQdAI" ${q.busyAI ? 'disabled' : ''}>${q.busyAI ? 'جاري الترتيب الذكي…' : '✨ رتّب وقسّم النص ذكياً بالذكاء الاصطناعي'}</button>
          </div>
          <div class="row wrap-row">
            <button type="button" class="btn acc" id="tQdPdf">📄 تنزيل PDF أكاديمي</button>
            <button type="button" class="btn" id="tQdDocx">📝 تنزيل Word (.docx)</button>
            <button type="button" class="btn" id="tQdPptx">📽️ تنزيل PowerPoint (16:9)</button>
            <button type="button" class="btn ghost" id="tQdPrev">🛡️ PDF معاينة بعلامة مائية</button>
          </div>
        </div>`;
      } else if (st.tab === 'img2pdf') {
        body = `<div class="card">
          <h3 class="card-t">🖼️ تحويل الصور إلى ملف PDF (مجاني وفوري)</h3>
          <p class="muted small" style="margin:0 0 10px">اختر صور الدفتر أو المحاضرات، رتّبها ودوّرها، وحوّلها لملف PDF جاهز للطباعة بدون نت.</p>
          <div class="row wrap-row" style="margin-bottom:10px">
            <label class="btn acc"><input type="file" id="tImgAdd" accept="image/*" multiple hidden>+ أضف صور</label>
            ${st.imgs.length ? `<button type="button" class="btn ghost danger" id="tImgClear">مسح الكل</button>` : ''}
          </div>
          ${st.imgs.length ? `<div class="tl-list">${st.imgs.map((im, i) => `
            <div class="tl-item">
              <img src="${im.url}" style="transform:rotate(${im.rot}deg)">
              <div class="tm"><b>${i + 1}. ${esc(im.name)}</b><span class="muted small">دوران: ${im.rot}°</span></div>
              <div class="ta">
                <button type="button" class="tl-mini" data-irot="${i}" title="تدوير 90°">↻</button>
                <button type="button" class="tl-mini" data-iup="${i}" ${i === 0 ? 'disabled' : ''}>↑</button>
                <button type="button" class="tl-mini" data-idn="${i}" ${i === st.imgs.length - 1 ? 'disabled' : ''}>↓</button>
                <button type="button" class="tl-mini del" data-idel="${i}">✕</button>
              </div>
            </div>`).join('')}</div>` : `<p class="empty">ماكو صور بعد. اضغط «+ أضف صور» واختار من الاستوديو.</p>`}
          <div class="grid2" style="margin-top:10px">
            <label class="fld"><span>اسم ملف الـ PDF</span><input id="tImgName" value="${esc(st.imgName)}"></label>
            <div class="fld"><span>حجم الصفحة</span><div class="chips" style="margin:0">
              ${[['a4', 'A4 للطباعة'], ['fit', 'مطابق للصورة']].map(([k, n]) => `<button type="button" class="chipbtn small ${st.imgSize === k ? 'on' : ''}" data-isize="${k}">${n}</button>`).join('')}
            </div></div>
          </div>
          <div class="fld"><span>الهوامش</span><div class="chips" style="margin:0">
            ${[['none', 'بدون هامش'], ['small', 'هامش خفيف'], ['wide', 'هامش عادي']].map(([k, n]) => `<button type="button" class="chipbtn small ${st.imgMargin === k ? 'on' : ''}" data-imarg="${k}">${n}</button>`).join('')}
          </div></div>
          <button type="button" class="btn big acc" id="tImgGo" ${st.imgs.length ? '' : 'disabled'}>⬇️ حوّل ونزّل PDF (${st.imgs.length} صور)</button>
        </div>`;
      } else if (st.tab === 'pdfops') {
        body = `<div class="card">
          <h3 class="card-t">📑 دمج وتقسيم ملفات PDF (مجاني وفوري)</h3>
          <div class="chips">
            <button type="button" class="chipbtn ${st.pdfMode === 'merge' ? 'on' : ''}" data-pmode="merge">دمج عدة ملفات PDF</button>
            <button type="button" class="chipbtn ${st.pdfMode === 'split' ? 'on' : ''}" data-pmode="split">تقسيم / استخراج صفحات</button>
          </div>
          ${st.pdfMode === 'merge' ? `
            <div class="row wrap-row" style="margin-bottom:10px">
              <label class="btn acc"><input type="file" id="tPdfAdd" accept=".pdf,application/pdf" multiple hidden>+ أضف ملفات PDF</label>
              ${st.mergeFiles.length ? `<button type="button" class="btn ghost danger" id="tPdfClear">مسح الكل</button>` : ''}
            </div>
            ${st.mergeFiles.length ? `<div class="tl-list">${st.mergeFiles.map((f, i) => `
              <div class="tl-item">
                <div class="tm"><b>${i + 1}. ${esc(f.name)}</b><span class="muted small">${f.pages} صفحة</span></div>
                <div class="ta">
                  <button type="button" class="tl-mini" data-pup="${i}" ${i === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="tl-mini" data-pdn="${i}" ${i === st.mergeFiles.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="tl-mini del" data-pdel="${i}">✕</button>
                </div>
              </div>`).join('')}</div>` : `<p class="empty">أضف ملفين PDF أو أكثر حتى ندمجهم بملف واحد مرتب.</p>`}
            <button type="button" class="btn big acc" id="tPdfMergeGo" ${st.mergeFiles.length >= 2 ? '' : 'disabled'}>⬇️ ادمج ونزّل PDF واحد</button>
          ` : `
            <div class="row wrap-row" style="margin-bottom:10px">
              <label class="btn acc"><input type="file" id="tSplitAdd" accept=".pdf,application/pdf" hidden>اختر ملف PDF</label>
            </div>
            ${st.splitFile ? `
              <p class="small"><b>الملف:</b> ${esc(st.splitFile.name)} (${st.splitFile.pages} صفحة)</p>
              <label class="fld"><span>الصفحات المطلوب استخراجها (مثلاً: 1-5, 8, 10-12)</span><input id="tSplitRange" dir="ltr" value="${esc(st.splitRange)}"></label>
              <button type="button" class="btn big acc" id="tSplitGo">⬇️ استخرج الصفحات ونزّل PDF</button>
            ` : `<p class="empty">اختر ملف PDF حتى تستخرج منه الصفحات الي تحتاجها فقط.</p>`}
          `}
        </div>`;
      } else if (st.tab === 'docx2pdf') {
        const pvPages = st.docxBlocks.length ? paginateBlocksToA4(st.docxName || 'مستند Word', st.docxBlocks, st.docxDir) : [];
        const sc = Math.min(0.45, Math.max(0.28, (Math.min(window.innerWidth - 56, 420)) / 794));
        body = `<div class="card">
          <h3 class="card-t">📝 تحويل ملف Word (.docx) إلى PDF نصي</h3>
          <p class="muted small" style="margin:0 0 10px">ارفع ملف Word ويطلعلك PDF نصي حقيقي ينحدد وينسخ، مرتب للعربي والإنكليزي.</p>
          <div class="row wrap-row" style="margin-bottom:10px">
            <label class="btn acc"><input type="file" id="tDocxFile" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>اختر ملف Word (.docx)</label>
            <div class="chips" style="margin:0">
              <button type="button" class="chipbtn small ${st.docxDir === 'rtl' ? 'on' : ''}" data-ddir="rtl">اتجاه عربي</button>
              <button type="button" class="chipbtn small ${st.docxDir === 'ltr' ? 'on' : ''}" data-ddir="ltr">English</button>
            </div>
          </div>
          ${st.docxBlocks.length ? `
            <p class="small ok-t">✓ تم قراءة <b>${esc(st.docxName)}</b> (${pvPages.length} صفحة تقريباً)</p>
            <button type="button" class="btn big acc" id="tDocxGo">⬇️ نزّل ملف PDF</button>
            <div class="tl-pv" style="margin-top:14px"><div class="tl-pv-in" style="width:${Math.round(794 * sc)}px;height:${Math.round(1123 * sc)}px"><div style="transform:scale(${sc});transform-origin:top left">${pvPages[0]}</div></div></div>
          ` : `<p class="empty">اختر ملف <code>.docx</code> من موبايلك حتى نعاينه ونحوّله لـ PDF.</p>`}
        </div>`;
      } else if (st.tab === 'study') {
        const site = st.studySite;
        const activeQuiz = (site && site.quiz && site.quiz.length) ? site.quiz : st.quiz;
        const answered = Object.keys(st.quizAns).length;
        const correct = activeQuiz.reduce((acc, q, i) => acc + (st.quizAns[i] === q.ans ? 1 : 0), 0);
        const fArr = (site && site.flashcards) || [];
        const fCur = fArr[st.flipIdx] || null;
        body = `<div class="card">
          <h3 class="card-t">🧠 حوّل ملزمتك لموقع دراسة تفاعلي (مجاني)</h3>
          <p class="muted small" style="margin:0 0 10px">ارفع ملزمتك أو محاضرتك (PDF أو Word) أو الصق النص — وحوّلها فوراً لموقع دراسة تفاعلي بيه <b>مفاهيم + بطاقات مراجعة تقلّبها + أمثلة محلولة + كويز فوري</b> تكدر تفتحه بموبايلك أو تدزه لكروب الشعبة بدون نت!</p>
          <div class="row wrap-row" style="margin-bottom:10px">
            <label class="btn"><input type="file" id="tStudyFile" accept=".pdf,.docx,.txt" hidden>📎 ارفع ملزمة PDF أو Word</label>
          </div>
          <label class="fld"><span>عنوان المادة / المحاضرة</span><input id="tStudyTitle" value="${esc(st.studyTitle)}" placeholder="مثلاً: الكيمياء الأول متوسط — الفصل الأول"></label>
          <label class="fld"><span>نص الملزمة أو المحاضرة</span><textarea id="tStudyText" rows="6" placeholder="الصق نص المحاضرة هنا أو ارفع ملفها فوك…">${esc(st.studyText)}</textarea></label>
          <div class="row wrap-row">
            <button type="button" class="btn acc" id="tGenSiteAI">✨ حوّلها لموقع دراسة تفاعلي ذكي (مجاني)</button>
            <button type="button" class="btn" id="tGenSiteLocal">⚡ بناء فوري بدون نت (مجاني)</button>
            <button type="button" class="btn ghost small" id="tGenSum">📝 ملخّص نصي فقط</button>
            <button type="button" class="btn ghost small" id="tGenQuiz">🎯 كويز MCQ فقط</button>
          </div>
        </div>
        ${site ? `<div class="card">
          <div class="row between wrap-row" style="margin-bottom:10px">
            <div>
              <h3 class="card-t" style="margin:0">🌐 ${esc(site.title)}</h3>
              <p class="muted small" style="margin:3px 0 0">${esc(site.overview || '')}</p>
            </div>
            <button type="button" class="btn acc small" id="tSiteDlHtml">🌐 تحميل ومشاركة الموقع (.html)</button>
          </div>
          <div class="ss-tabs">
            <button type="button" class="ss-tab ${st.studySub === 'concepts' ? 'on' : ''}" data-ssub="concepts">🗺️ المفاهيم (${(site.concepts || []).length})</button>
            <button type="button" class="ss-tab ${st.studySub === 'cards' ? 'on' : ''}" data-ssub="cards">🃏 بطاقات (${fArr.length})</button>
            <button type="button" class="ss-tab ${st.studySub === 'examples' ? 'on' : ''}" data-ssub="examples">💡 أمثلة (${(site.examples || []).length})</button>
            <button type="button" class="ss-tab ${st.studySub === 'quiz' ? 'on' : ''}" data-ssub="quiz">✅ كويز (${activeQuiz.length})</button>
          </div>
          ${st.studySub === 'concepts' ? `
            <div class="ss-cgrid">${(site.concepts || []).map((c) => `
              <div class="ss-ccard"><b>${esc(c.term)}</b><p>${esc(c.desc)}</p></div>`).join('')}
            </div>` : ''}
          ${st.studySub === 'cards' ? (fCur ? `
            <div class="ss-flip ${st.flipOpen ? 'ans' : ''}" id="tFlipCard">
              <small>${st.flipOpen ? '✅ الجواب — اضغط للعودة للسؤال' : `❓ بطاقة ${st.flipIdx + 1} من ${fArr.length} — اضغط لقلب البطاقة`}</small>
              <div>${esc(st.flipOpen ? fCur.back : fCur.front)}</div>
            </div>
            <div class="row between">
              <button type="button" class="btn small" id="tFlipPrev">← السابق</button>
              <b style="font-family:'Cairo',sans-serif">${st.flipIdx + 1} / ${fArr.length}</b>
              <button type="button" class="btn small acc" id="tFlipNext">التالي →</button>
            </div>` : '<p class="empty">ماكو بطاقات بعد.</p>') : ''}
          ${st.studySub === 'examples' ? `
            ${(site.examples || []).map((ex, ei) => `
              <div class="ss-ex">
                <b style="display:block;font-family:'Cairo',sans-serif;font-size:14.5px;color:var(--navy)">💡 مثال ${ei + 1}: ${esc(ex.q)}</b>
                <button type="button" class="btn small ghost" style="margin-top:8px" data-exbtn="${ei}">${st.exOpen[ei] ? 'أخفِ الحل' : 'أظهر الحل خطوة بخطوة'}</button>
                ${st.exOpen[ei] ? `<div class="ss-ex-sol">${esc(ex.sol)}</div>` : ''}
              </div>`).join('')}` : ''}
          ${st.studySub === 'quiz' ? `
            <div class="row between wrap-row" style="margin-bottom:10px">
              <b style="font-family:'Cairo',sans-serif;color:var(--teal)">النتيجة: ${correct} / ${activeQuiz.length} (أجبت ${answered})</b>
              <button type="button" class="btn small ghost" id="tQuizPdf">نزّل الكويز PDF</button>
            </div>
            ${activeQuiz.map((q, qi) => {
              const pick = st.quizAns[qi];
              return `<div class="tl-q">
                <h4>${qi + 1}. ${esc(q.q)}</h4>
                ${(q.opts || []).map((op, oi) => {
                  let cls = '';
                  if (pick !== undefined) {
                    if (oi === q.ans) cls = 'ok';
                    else if (oi === pick) cls = 'bad';
                  }
                  return `<button type="button" class="tl-opt ${cls}" data-qpick="${qi}:${oi}">${esc(op)}</button>`;
                }).join('')}
                ${pick !== undefined && q.why ? `<div class="tl-exp">💡 <b>التوضيح:</b> ${esc(q.why)}</div>` : ''}
              </div>`;
            }).join('')}` : ''}
        </div>` : ''}
        ${st.studySummary ? `<div class="card">
          <div class="row between wrap-row" style="margin-bottom:10px"><h3 class="card-t" style="margin:0">📝 الملخّص الجاهز</h3>
            <div class="row wrap-row"><button type="button" class="btn small acc" id="tSumPdf">نزّل PDF</button><button type="button" class="btn small" id="tSumDocx">نزّل Word</button></div>
          </div>
          <div class="tl-outbox">${esc(st.studySummary)}</div>
        </div>` : ''}
        ${!site && st.quiz.length ? `<div class="card">
          <div class="row between wrap-row" style="margin-bottom:10px">
            <h3 class="card-t" style="margin:0">🎯 اختبر نفسك (${answered}/${st.quiz.length} · صح: ${correct})</h3>
            <button type="button" class="btn small acc" id="tQuizPdf">نزّل الأسئلة والأجوبة PDF</button>
          </div>
          ${st.quiz.map((q, qi) => {
            const pick = st.quizAns[qi];
            return `<div class="tl-q">
              <h4>${qi + 1}. ${esc(q.q)}</h4>
              ${(q.opts || []).map((op, oi) => {
                let cls = '';
                if (pick !== undefined) {
                  if (oi === q.ans) cls = 'ok';
                  else if (oi === pick) cls = 'bad';
                }
                return `<button type="button" class="tl-opt ${cls}" data-qpick="${qi}:${oi}">${esc(op)}</button>`;
              }).join('')}
              ${pick !== undefined && q.why ? `<div class="tl-exp">💡 <b>التوضيح:</b> ${esc(q.why)}</div>` : ''}
            </div>`;
          }).join('')}
        </div>` : ''}`;
      } else if (st.tab === 'translate') {
        body = `<div class="card">
          <h3 class="card-t">🌐 ترجمة المحاضرات الجامعية (إنكليزي ↔ عربي)</h3>
          <div class="chips">
            <button type="button" class="chipbtn small ${st.trDir === 'en2ar' ? 'on' : ''}" data-tdir="en2ar">إنكليزي ← عربي</button>
            <button type="button" class="chipbtn small ${st.trDir === 'ar2en' ? 'on' : ''}" data-tdir="ar2en">عربي ← إنكليزي</button>
          </div>
          ${st.trDir === 'en2ar' ? `<div class="chips">
            <button type="button" class="chipbtn small ${st.trMode === 'bilingual' ? 'on' : ''}" data-tmode="bilingual">ثنائي اللغة (فقرة إنكليزي + عربي)</button>
            <button type="button" class="chipbtn small ${st.trMode === 'terms' ? 'on' : ''}" data-tmode="terms">عربي مع بقاء المصطلحات بالإنكليزي</button>
            <button type="button" class="chipbtn small ${st.trMode === 'pure' ? 'on' : ''}" data-tmode="pure">ترجمة عربية صافية</button>
          </div>` : ''}
          <div class="row wrap-row" style="margin-bottom:10px">
            <label class="btn"><input type="file" id="tTrFile" accept=".pdf,.docx,.txt" hidden>📎 ارفع محاضرة PDF أو Word</label>
          </div>
          <label class="fld"><span>عنوان المحاضرة</span><input id="tTrTitle" value="${esc(st.trTitle)}" placeholder="مثلاً: Pharmacology Lecture 4"></label>
          <label class="fld"><span>النص المطلوب ترجمته</span><textarea id="tTrText" rows="6" placeholder="الصق نص المحاضرة أو ارفع ملفها فوك…">${esc(st.trText)}</textarea></label>
          <button type="button" class="btn big acc" id="tTrGo">🌐 ترجم المحاضرة الآن</button>
        </div>
        ${st.trResult ? `<div class="card">
          <div class="row between wrap-row" style="margin-bottom:10px">
            <h3 class="card-t" style="margin:0">الترجمة الجاهزة</h3>
            <div class="row wrap-row"><button type="button" class="btn small acc" id="tTrPdf">نزّل PDF</button><button type="button" class="btn small" id="tTrDocx">نزّل Word</button></div>
          </div>
          <div class="tl-outbox">${st.trResult.pairs
            ? st.trResult.pairs.map((pr) => `<div style="border-right:4px solid #14937F;background:#FAF6EE;padding:10px;border-radius:8px;margin-bottom:8px"><div dir="ltr" style="text-align:left;color:#334155;font-size:14px;margin-bottom:4px">${esc(pr.en)}</div><div dir="rtl" style="font-weight:700;color:#1E2A4A">${esc(pr.ar)}</div></div>`).join('')
            : esc(st.trResult.text || '')}</div>
        </div>` : ''}`;
      } else if (st.tab === 'ocr') {
        body = `<div class="card">
          <h3 class="card-t">📸 استخراج النص من الصور والكتب المصوّرة (OCR)</h3>
          <p class="muted small" style="margin:0 0 10px">ارفع صورة صفحة كتاب أو سبورة أو ملزمة، ونستخرجلك النص العربي والإنكليزي قابل للنسخ والتعديل.</p>
          <div class="row wrap-row" style="margin-bottom:10px">
            <label class="btn acc"><input type="file" id="tOcrAdd" accept="image/*" multiple hidden>📷 اختر صور (حتى 4 صور)</label>
            ${st.ocrFiles.length ? `<button type="button" class="btn" id="tOcrGo">✨ استخرج النص الآن (${st.ocrFiles.length})</button>` : ''}
          </div>
          ${st.ocrFiles.length ? `<div class="row wrap-row" style="margin-bottom:10px">${st.ocrFiles.map((f) => `<img src="${f.url}" style="width:74px;height:74px;object-fit:cover;border-radius:8px;border:1px solid var(--line)">`).join('')}</div>` : ''}
          ${st.ocrText ? `
            <label class="fld"><span>النص المستخرج (تگدر تعدله)</span><textarea id="tOcrOut" rows="8">${esc(st.ocrText)}</textarea></label>
            <div class="row wrap-row">
              <button type="button" class="btn acc" id="tOcrCopy">📋 نسخ النص</button>
              <button type="button" class="btn" id="tOcrDocx">نزّل Word</button>
              <button type="button" class="btn ghost" id="tOcrToSum">📚 أرسله للتلخيص</button>
              <button type="button" class="btn ghost" id="tOcrToTr">🌐 أرسله للترجمة</button>
            </div>` : ''}
        </div>`;
      } else if (st.tab === 'gpa') {
        const saei = parseFloat(st.saei) || 0, smax = parseFloat(st.saeiMax) || 40, fmax = Math.max(10, 100 - smax);
        const need = (target) => {
          const n = Math.max(0, target - saei);
          if (n > fmax) return 'غير ممكن';
          return `${n.toFixed(0)} من ${fmax}`;
        };
        const totU = st.courses.reduce((s, c) => s + (parseFloat(c.units) || 0), 0);
        const totW = st.courses.reduce((s, c) => s + (parseFloat(c.mark) || 0) * (parseFloat(c.units) || 0), 0);
        const avg = totU ? (totW / totU) : 0;
        const gpa4 = Math.min(4, Math.max(0, ((avg - 50) / 50) * 3 + 1));
        body = `<div class="card">
          <h3 class="card-t">🎯 حاسبة السعي والفاينل (شگد تحتاج حتى تنجح؟)</h3>
          <div class="grid2">
            <label class="fld"><span>درجة السعي مالتك</span><input type="number" id="gSaei" value="${esc(st.saei)}" min="0" max="60"></label>
            <label class="fld"><span>السعي من شگد؟ (مثلاً 40 أو 50)</span><input type="number" id="gSmax" value="${esc(st.saeiMax)}" min="20" max="60"></label>
          </div>
          <div class="tl-stat">
            <div><b>${need(50)}</b><span>للنجاح (50)</span></div>
            <div><b>${need(60)}</b><span>متوسط (60)</span></div>
            <div><b>${need(70)}</b><span>جيد (70)</span></div>
            <div><b>${need(80)}</b><span>جيد جداً (80)</span></div>
            <div><b>${need(90)}</b><span>امتياز (90)</span></div>
          </div>
        </div>
        <div class="card">
          <h3 class="card-t">🧮 حاسبة المعدل الجامعي (النظام العراقي + بولونيا ECTS)</h3>
          <div class="tl-stat">
            <div><b>${avg.toFixed(2)}%</b><span>المعدل المئوي</span></div>
            <div><b>${gpaGrade(avg)}</b><span>التقدير العراقي</span></div>
            <div><b>${avg >= 50 ? gpa4.toFixed(2) : '0.00'} / 4</b><span>معدل GPA</span></div>
            <div><b>${totU}</b><span>مجموع الوحدات</span></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 90px 78px 36px;gap:6px;font-size:12px;font-weight:700;color:var(--mut);margin:10px 0 4px">
            <span>اسم المادة</span><span>الدرجة</span><span>الوحدات</span><span></span>
          </div>
          ${st.courses.map((c, i) => `<div class="tl-row">
            <input data-cn="${i}" value="${esc(c.name)}" placeholder="المادة">
            <input type="number" data-cm="${i}" value="${esc(c.mark)}" min="0" max="100">
            <input type="number" data-cu="${i}" value="${esc(c.units)}" min="1" max="12">
            <button type="button" class="tl-mini del" data-cdel="${i}">✕</button>
          </div>`).join('')}
          <button type="button" class="btn small acc" id="gAddCourse" style="margin-top:6px">+ أضف مادة</button>
        </div>`;
      } else if (st.tab === 'letters') {
        const sc = Math.min(0.44, Math.max(0.28, (Math.min(window.innerWidth - 56, 420)) / 794));
        body = `<div class="card">
          <h3 class="card-t">📄 صانع الكتب والطلبات الرسمية الجامعية</h3>
          <div class="chips">${LETTER_TEMPLATES.map((t) => `<button type="button" class="chipbtn small ${st.ltId === t.id ? 'on' : ''}" data-ltid="${t.id}">${esc(t.name)}</button>`).join('')}</div>
          <div class="grid2">
            <label class="fld"><span>موضوع الطلب (م/)</span><input data-lt="subject" value="${esc(st.lt.subject)}"></label>
            <label class="fld"><span>التاريخ</span><input data-lt="date" value="${esc(st.lt.date)}"></label>
            <label class="fld"><span>اسم الطالب / مقدم الطلب</span><input data-lt="student" value="${esc(st.lt.student)}"></label>
            <label class="fld"><span>الكلية / القسم / المرحلة</span><input data-lt="dept" value="${esc(st.lt.dept)}"></label>
          </div>
          <label class="fld"><span>الجهة الموجّه إليها</span><textarea data-lt="to" rows="2">${esc(st.lt.to)}</textarea></label>
          <label class="fld"><span>نص الطلب</span><textarea data-lt="body" rows="6">${esc(st.lt.body)}</textarea></label>
          <div class="row wrap-row">
            <button type="button" class="btn acc" id="tLtPdf">⬇️ نزّل PDF رسمي</button>
            <button type="button" class="btn" id="tLtDocx">نزّل Word</button>
          </div>
        </div>
        <div class="card">
          <h3 class="card-t">معاينة مباشرة</h3>
          <div class="tl-pv"><div class="tl-pv-in" id="tLtPv" style="width:${Math.round(794 * sc)}px;height:${Math.round(1123 * sc)}px"><div style="transform:scale(${sc});transform-origin:top left">${letterPageHTML(st.lt)}</div></div></div>
        </div>`;
      } else if (st.tab === 'charts') {
        body = `<div class="card">
          <h3 class="card-t">📊 صانع الرسوم البيانية السريعة للتقارير</h3>
          <div class="chips">
            ${[['bar', '📊 أعمدة'], ['pie', '🥧 دائري'], ['donut', '🍩 حلقي'], ['line', '📈 خطي']].map(([k, n]) => `<button type="button" class="chipbtn small ${st.ch.type === k ? 'on' : ''}" data-chtype="${k}">${n}</button>`).join('')}
          </div>
          <div class="chips">
            ${CHART_PALS.map((p) => `<button type="button" class="chipbtn small ${st.ch.pal === p.id ? 'on' : ''}" data-chpal="${p.id}">${esc(p.name)}</button>`).join('')}
          </div>
          <div id="tChSvg" style="margin:10px 0">${buildChartSVG(st.ch)}</div>
          <div class="row wrap-row" style="margin-bottom:12px">
            <button type="button" class="btn acc" id="tChPng">⬇️ نزّل الرسم صورة PNG عالية الدقة</button>
          </div>
          <div class="grid2">
            <label class="fld"><span>عنوان الرسم البياني</span><input data-ch="title" value="${esc(st.ch.title)}"></label>
            <label class="fld"><span>وحدة القياس (اختياري)</span><input data-ch="unit" value="${esc(st.ch.unit)}"></label>
          </div>
          ${st.ch.rows.map((r, i) => `<div style="display:grid;grid-template-columns:1fr 110px 36px;gap:6px;margin-bottom:6px">
            <input style="border:1.5px solid var(--line);border-radius:9px;padding:8px" data-crl="${i}" value="${esc(r.label)}" placeholder="التسمية">
            <input style="border:1.5px solid var(--line);border-radius:9px;padding:8px" type="number" step="any" data-crv="${i}" value="${esc(r.val)}" placeholder="القيمة">
            <button type="button" class="tl-mini del" data-crdel="${i}">✕</button>
          </div>`).join('')}
          <button type="button" class="btn small" id="tChAdd">+ أضف قيمة</button>
        </div>`;
      } else {
        const sc = Math.min(0.55, Math.max(0.36, (Math.min(window.innerWidth - 52, 420)) / 680));
        body = `<div class="card">
          <h3 class="card-t">🧾 وصل استلام / فاتورة «رتّبلي» (لك وللمكاتب)</h3>
          <div class="tl-pv" style="margin-bottom:12px"><div class="tl-pv-in" id="tRcPv" style="width:${Math.round(680 * sc)}px"><div style="transform:scale(${sc});transform-origin:top left;width:680px">${receiptCardHTML(st.rc)}</div></div></div>
          <div class="row wrap-row" style="margin-bottom:12px">
            <button type="button" class="btn acc" id="tRcPng">⬇️ نزّل الوصل صورة PNG</button>
            <button type="button" class="btn" id="tRcCopy">📲 انسخ رسالة التسليم لواتساب/تيليكرام</button>
          </div>
          <div class="grid2">
            <label class="fld"><span>اسم الخدمة / المكتب</span><input data-rc="brand" value="${esc(st.rc.brand)}"></label>
            <label class="fld"><span>رقم الوصل</span><input data-rc="no" dir="ltr" value="${esc(st.rc.no)}"></label>
            <label class="fld"><span>اسم الطالب / الزبون</span><input data-rc="customer" value="${esc(st.rc.customer)}" placeholder="مثلاً: علي حسن"></label>
            <label class="fld"><span>التاريخ</span><input data-rc="date" value="${esc(st.rc.date)}"></label>
            <label class="fld"><span>المبلغ الكلي (د.ع)</span><input type="number" data-rc="total" dir="ltr" value="${esc(st.rc.total)}"></label>
            <label class="fld"><span>المدفوع مقدماً (د.ع)</span><input type="number" data-rc="paid" dir="ltr" value="${esc(st.rc.paid)}"></label>
            <label class="fld"><span>طريقة الدفع</span><input data-rc="method" value="${esc(st.rc.method)}"></label>
            <label class="fld"><span>وسيلة التواصل أسفل الوصل</span><input data-rc="contact" value="${esc(st.rc.contact)}"></label>
          </div>
          <label class="fld"><span>تفاصيل الخدمة</span><input data-rc="service" value="${esc(st.rc.service)}"></label>
          <label class="fld"><span>ملاحظة</span><input data-rc="note" value="${esc(st.rc.note)}"></label>
        </div>`;
      }

      app.innerHTML = `
        <div class="ed-top">
          <button class="btn ghost" id="tBack">› الرئيسية</button>
          <div class="ed-title">🧰 أدوات الطالب · رتّبلي</div>
        </div>
        <div class="wrap">
          <div class="tl-nav">
            ${TOOLS_LIST.map((t) => `<button type="button" class="tl-btn ${st.tab === t.id ? 'on' : ''}" data-ttab="${t.id}"><span class="ti">${t.icon}</span><span>${esc(t.name)}</span><span class="tb ${t.free ? '' : 'ai'}">${t.free ? 'مجاني' : 'ذكي AI'}</span></button>`).join('')}
          </div>
          ${body}
        </div>`;

      // Adjust scaled receipt height cleanly
      if (st.tab === 'receipt') {
        const pv = document.getElementById('tRcPv');
        if (pv && pv.firstElementChild) {
          const sc = Math.min(0.55, Math.max(0.36, (Math.min(window.innerWidth - 52, 420)) / 680));
          pv.style.height = Math.round(pv.firstElementChild.scrollHeight * sc) + 'px';
        }
      }

      bindEvents();
    }

    function bindEvents() {
      document.getElementById('tBack').onclick = () => ctx.onClose();
      app.querySelectorAll('[data-ttab]').forEach((b) => {
        b.onclick = () => {
          if (b.dataset.ttab === 'exam' && window.EXAM) { window.EXAM.open(ctx); return; }
          st.tab = b.dataset.ttab; render();
        };
      });

      /* --- 0. Quick Paste Text -> PDF / Word / PowerPoint --- */
      app.querySelectorAll('[data-qd]').forEach((el) => { el.oninput = () => { st.qd[el.dataset.qd] = el.value; }; });
      app.querySelectorAll('[data-qdlang]').forEach((b) => { b.onclick = () => { st.qd.lang = b.dataset.qdlang; render(); }; });
      app.querySelectorAll('[data-qdth]').forEach((b) => { b.onclick = () => { st.qd.theme = b.dataset.qdth; render(); }; });
      const qdFile = document.getElementById('tQdFile');
      if (qdFile) qdFile.onchange = async () => {
        const f = qdFile.files && qdFile.files[0]; if (!f) return;
        st.qd.text = await f.text();
        if (!st.qd.title) st.qd.title = f.name.replace(/\.[^.]+$/, '');
        render();
        ctx.toast('تم استيراد النص بنجاح!');
      };
      const qdAI = document.getElementById('tQdAI');
      if (qdAI) qdAI.onclick = async () => {
        if (!st.qd.text.trim()) { ctx.toast('الصق نص التقرير أولاً.'); return; }
        if (!window.AI || !window.AI.ask) { ctx.toast('سجّل دخولك لاستخدام الترتيب الذكي، أو نزّل مباشرة بالتنسيق الفوري.'); return; }
        st.qd.busyAI = true; render();
        try {
          const prompt = `Organize and clean the following student text into clean academic sections with short clear headings, crisp paragraphs, and bullet lists (keep the student's original meaning and language, fix spelling/grammar, DO NOT invent fake citations). Format headings on their own line starting with "# " and bullet points starting with "- ". Put references at the end under "# ${st.qd.lang === 'en' ? 'References' : 'المصادر'}".\n\nTEXT:\n${st.qd.text.slice(0, 12000)}`;
          const res = await window.AI.ask(prompt, {});
          if (res && res.text) { st.qd.text = res.text.trim(); ctx.toast('تم ترتيب النص وتقسيمه إلى محاور منظّمة!'); }
        } catch (e) { ctx.toast('تعذر الاتصال بالذكاء الاصطناعي — تكدر تنزّل مباشرة بالتنسيق الفوري.'); }
        finally { st.qd.busyAI = false; render(); }
      };
      const exportQuick = async (kind) => {
        if (!st.qd.text.trim()) { ctx.toast('الصق نص التقرير أولاً حتى نرتّبه لك.'); return; }
        const rep = buildQuickReport(st.qd);
        const th = window.RT.themeOf(rep);
        const clean = (x) => String(x || '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
        const base = [clean(rep.meta.student), clean(rep.title) || 'تقرير'].filter(Boolean).join(' - ').slice(0, 110);
        try {
          ctx.setBusy(kind === 'docx' ? 'أجهّز ملف Word…' : kind === 'pptx' ? 'أجهّز عرض PowerPoint 16:9…' : 'أجهّز ملف PDF أكاديمي…');
          if (kind === 'docx') {
            const blob = await window.EXP.word(rep, { theme: th, assets: {} });
            await ctx.dl.save({ filename: base + '.docx', data: blob });
          } else if (kind === 'pptx') {
            const blob = await window.EXP.slides(rep, { theme: th, deck: (rep.deck && rep.deck.list) || [], assets: {} });
            await ctx.dl.save({ filename: base + '.pptx', data: blob });
          } else {
            const stage = document.getElementById('stage') || (() => { const d = document.createElement('div'); d.id = 'stage'; document.body.appendChild(d); return d; })();
            stage.innerHTML = '';
            const laid = window.RT.paginate(rep, { mount: stage, imgURL: () => '', logos: {}, poses: {} });
            const opts = kind === 'preview'
              ? { watermark: rep.lang === 'en' ? 'Rattibli · PREVIEW' : 'رتّبلي · نموذج' }
              : { title: rep.title, author: rep.meta.student, lang: rep.lang };
            let blob;
            try { blob = await window.PX.pdf(laid.pages.map((p) => p.el), (i, n) => ctx.setBusy('أجهّز ملف PDF…', `${i} / ${n}`), opts); }
            catch (e) { blob = await window.EXP.pdf(laid.pages.map((p) => p.el), (i, n) => ctx.setBusy('أجهّز ملف PDF…', `${i} / ${n}`)); }
            stage.innerHTML = '';
            await ctx.dl.save({ filename: base + (kind === 'preview' ? ' - نموذج.pdf' : '.pdf'), data: blob });
          }
          ctx.toast('تم تنزيل الملف المرتّب بنجاح!');
        } catch (e) {
          console.error(e);
          ctx.toast('صار خطأ أثناء التصدير، جرّب مرة ثانية.');
        } finally {
          ctx.setBusy(null);
        }
      };
      const bPdf = document.getElementById('tQdPdf'); if (bPdf) bPdf.onclick = () => exportQuick('pdf');
      const bDoc = document.getElementById('tQdDocx'); if (bDoc) bDoc.onclick = () => exportQuick('docx');
      const bPpt = document.getElementById('tQdPptx'); if (bPpt) bPpt.onclick = () => exportQuick('pptx');
      const bPrv = document.getElementById('tQdPrev'); if (bPrv) bPrv.onclick = () => exportQuick('preview');

      /* --- 1. Images -> PDF --- */
      const imgAdd = document.getElementById('tImgAdd');
      if (imgAdd) imgAdd.onchange = async () => {
        for (const f of Array.from(imgAdd.files || [])) {
          const url = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
          st.imgs.push({ name: f.name, url, rot: 0 });
        }
        render();
      };
      const imgClr = document.getElementById('tImgClear');
      if (imgClr) imgClr.onclick = () => { st.imgs = []; render(); };
      const imgNm = document.getElementById('tImgName');
      if (imgNm) imgNm.oninput = () => { st.imgName = imgNm.value; };
      app.querySelectorAll('[data-irot]').forEach((b) => { b.onclick = () => { const i = +b.dataset.irot; st.imgs[i].rot = (st.imgs[i].rot + 90) % 360; render(); }; });
      app.querySelectorAll('[data-iup]').forEach((b) => { b.onclick = () => { const i = +b.dataset.iup; if (i > 0) { [st.imgs[i - 1], st.imgs[i]] = [st.imgs[i], st.imgs[i - 1]]; render(); } }; });
      app.querySelectorAll('[data-idn]').forEach((b) => { b.onclick = () => { const i = +b.dataset.idn; if (i < st.imgs.length - 1) { [st.imgs[i + 1], st.imgs[i]] = [st.imgs[i], st.imgs[i + 1]]; render(); } }; });
      app.querySelectorAll('[data-idel]').forEach((b) => { b.onclick = () => { st.imgs.splice(+b.dataset.idel, 1); render(); }; });
      app.querySelectorAll('[data-isize]').forEach((b) => { b.onclick = () => { st.imgSize = b.dataset.isize; render(); }; });
      app.querySelectorAll('[data-imarg]').forEach((b) => { b.onclick = () => { st.imgMargin = b.dataset.imarg; render(); }; });
      const imgGo = document.getElementById('tImgGo');
      if (imgGo) imgGo.onclick = async () => {
        ctx.setBusy('أحوّل الصور إلى PDF…');
        try {
          await window.EXP.load('lib/pdf-lib.min.js');
          const doc = await window.PDFLib.PDFDocument.create();
          const mPad = st.imgMargin === 'none' ? 0 : st.imgMargin === 'wide' ? 36 : 16;
          for (const im of st.imgs) {
            const { bytes, w, h } = await rotateImageToJpegBytes(im.url, im.rot);
            const jpg = await doc.embedJpg(bytes);
            if (st.imgSize === 'fit') {
              const pg = doc.addPage([w + mPad * 2, h + mPad * 2]);
              pg.drawImage(jpg, { x: mPad, y: mPad, width: w, height: h });
            } else {
              const land = w > h;
              const pw = land ? 841.89 : 595.28, ph = land ? 595.28 : 841.89;
              const pg = doc.addPage([pw, ph]);
              const s = Math.min((pw - mPad * 2) / w, (ph - mPad * 2) / h);
              const dw = w * s, dh = h * s;
              pg.drawImage(jpg, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
            }
          }
          const pdfBytes = await doc.save();
          await ctx.dl.save({ filename: (st.imgName || 'images') + '.pdf', data: new Blob([pdfBytes], { type: 'application/pdf' }) });
          ctx.toast('نزل ملف الـ PDF بنجاح!');
        } catch (e) { ctx.toast('صار خطأ بتحويل الصور.'); }
        ctx.setBusy(null);
      };

      /* --- 2. Merge / Split PDF --- */
      app.querySelectorAll('[data-pmode]').forEach((b) => { b.onclick = () => { st.pdfMode = b.dataset.pmode; render(); }; });
      const pdfAdd = document.getElementById('tPdfAdd');
      if (pdfAdd) pdfAdd.onchange = async () => {
        ctx.setBusy('أقرأ ملفات PDF…');
        try {
          await window.EXP.load('lib/pdf-lib.min.js');
          for (const f of Array.from(pdfAdd.files || [])) {
            const bytes = new Uint8Array(await f.arrayBuffer());
            const d = await window.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
            st.mergeFiles.push({ name: f.name, bytes, pages: d.getPageCount() });
          }
        } catch (e) { ctx.toast('تعذّرت قراءة أحد الملفات.'); }
        ctx.setBusy(null); render();
      };
      const pdfClr = document.getElementById('tPdfClear');
      if (pdfClr) pdfClr.onclick = () => { st.mergeFiles = []; render(); };
      app.querySelectorAll('[data-pup]').forEach((b) => { b.onclick = () => { const i = +b.dataset.pup; if (i > 0) { [st.mergeFiles[i - 1], st.mergeFiles[i]] = [st.mergeFiles[i], st.mergeFiles[i - 1]]; render(); } }; });
      app.querySelectorAll('[data-pdn]').forEach((b) => { b.onclick = () => { const i = +b.dataset.pdn; if (i < st.mergeFiles.length - 1) { [st.mergeFiles[i + 1], st.mergeFiles[i]] = [st.mergeFiles[i], st.mergeFiles[i + 1]]; render(); } }; });
      app.querySelectorAll('[data-pdel]').forEach((b) => { b.onclick = () => { st.mergeFiles.splice(+b.dataset.pdel, 1); render(); }; });
      const mergeGo = document.getElementById('tPdfMergeGo');
      if (mergeGo) mergeGo.onclick = async () => {
        ctx.setBusy('أدمج ملفات الـ PDF…');
        try {
          await window.EXP.load('lib/pdf-lib.min.js');
          const out = await window.PDFLib.PDFDocument.create();
          for (const f of st.mergeFiles) {
            const src = await window.PDFLib.PDFDocument.load(f.bytes, { ignoreEncryption: true });
            const copied = await out.copyPages(src, src.getPageIndices());
            copied.forEach((p) => out.addPage(p));
          }
          const bytes = await out.save();
          await ctx.dl.save({ filename: 'ملف-مدمج-رتبلي.pdf', data: new Blob([bytes], { type: 'application/pdf' }) });
          ctx.toast('اندمجت الملفات ونزل الـ PDF!');
        } catch (e) { ctx.toast('صار خطأ بدمج الملفات.'); }
        ctx.setBusy(null);
      };
      const spAdd = document.getElementById('tSplitAdd');
      if (spAdd) spAdd.onchange = async () => {
        const f = spAdd.files && spAdd.files[0]; if (!f) return;
        ctx.setBusy('أقرأ الملف…');
        try {
          await window.EXP.load('lib/pdf-lib.min.js');
          const bytes = new Uint8Array(await f.arrayBuffer());
          const d = await window.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
          st.splitFile = { name: f.name, bytes, pages: d.getPageCount() };
          st.splitRange = `1-${Math.min(3, d.getPageCount())}`;
        } catch (e) { ctx.toast('تعذّرت قراءة الملف.'); }
        ctx.setBusy(null); render();
      };
      const spRng = document.getElementById('tSplitRange');
      if (spRng) spRng.oninput = () => { st.splitRange = spRng.value; };
      const spGo = document.getElementById('tSplitGo');
      if (spGo) spGo.onclick = async () => {
        const idxs = parsePageRanges(st.splitRange, st.splitFile.pages);
        if (!idxs.length) { ctx.toast('اكتب أرقام صفحات صحيحة (مثلاً 1-3).'); return; }
        ctx.setBusy('أستخرج الصفحات…');
        try {
          await window.EXP.load('lib/pdf-lib.min.js');
          const src = await window.PDFLib.PDFDocument.load(st.splitFile.bytes, { ignoreEncryption: true });
          const out = await window.PDFLib.PDFDocument.create();
          const copied = await out.copyPages(src, idxs);
          copied.forEach((p) => out.addPage(p));
          const bytes = await out.save();
          await ctx.dl.save({ filename: 'صفحات-مستخرجة-رتبلي.pdf', data: new Blob([bytes], { type: 'application/pdf' }) });
          ctx.toast(`نزلت ${idxs.length} صفحة بملف PDF جديد!`);
        } catch (e) { ctx.toast('صار خطأ باستخراج الصفحات.'); }
        ctx.setBusy(null);
      };

      /* --- 3. Word -> PDF --- */
      const df = document.getElementById('tDocxFile');
      if (df) df.onchange = async () => {
        const f = df.files && df.files[0]; if (!f) return;
        ctx.setBusy('أقرأ ملف Word…');
        try {
          st.docxName = f.name.replace(/\.docx$/i, '');
          st.docxBlocks = await parseDocxToBlocks(f);
          const sampleTxt = st.docxBlocks.slice(0, 5).map((b) => b.plain || '').join(' ');
          st.docxDir = /[\u0600-\u06FF]/.test(sampleTxt) ? 'rtl' : 'ltr';
        } catch (e) { ctx.toast('تعذّرت قراءة ملف Word.'); }
        ctx.setBusy(null); render();
      };
      app.querySelectorAll('[data-ddir]').forEach((b) => { b.onclick = () => { st.docxDir = b.dataset.ddir; render(); }; });
      const dGo = document.getElementById('tDocxGo');
      if (dGo) dGo.onclick = () => exportPagesPDF(paginateBlocksToA4(st.docxName || 'مستند', st.docxBlocks, st.docxDir), st.docxName || 'word-to-pdf', ctx);

      /* --- 4. Study Summary + MCQ Quiz --- */
      const sf = document.getElementById('tStudyFile');
      if (sf) sf.onchange = async () => {
        const f = sf.files && sf.files[0]; if (!f) return;
        ctx.setBusy('أستخرج نص المحاضرة…');
        try {
          st.studyTitle = st.studyTitle || f.name.replace(/\.(pdf|docx|txt)$/i, '');
          st.studyText = (await extractFileText(f)).slice(0, 18000);
          ctx.toast('انقرت المحاضرة!');
        } catch (e) { ctx.toast('ما كدرت أقرأ الملف.'); }
        ctx.setBusy(null); render();
      };
      const stT = document.getElementById('tStudyTitle');
      if (stT) stT.oninput = () => { st.studyTitle = stT.value; };
      const stX = document.getElementById('tStudyText');
      if (stX) stX.oninput = () => { st.studyText = stX.value; };
      const genSiteLocal = document.getElementById('tGenSiteLocal');
      if (genSiteLocal) genSiteLocal.onclick = () => {
        if (!st.studyText.trim()) { ctx.toast('الصق نص الملزمة أو ارفع ملفها أولاً.'); return; }
        st.studySite = buildLocalStudySite(st.studyTitle || 'مراجعة المحاضرة', st.studyText);
        st.studySub = 'concepts'; st.flipIdx = 0; st.flipOpen = false; st.exOpen = {}; st.quizAns = {};
        render();
        ctx.toast('جهز موقع الدراسة التفاعلي فوراً بدون نت!');
      };
      const genSiteAI = document.getElementById('tGenSiteAI');
      if (genSiteAI) genSiteAI.onclick = async () => {
        if (!st.studyText.trim()) { ctx.toast('الصق نص الملزمة أو ارفع ملفها أولاً.'); return; }
        if (!window.AI || !window.AI.ask) {
          st.studySite = buildLocalStudySite(st.studyTitle || 'مراجعة المحاضرة', st.studyText);
          st.studySub = 'concepts'; st.flipIdx = 0; st.flipOpen = false; st.exOpen = {}; st.quizAns = {};
          render();
          ctx.toast('جهز موقع الدراسة التفاعلي محلياً!');
          return;
        }
        ctx.setBusy('أحوّل ملزمتك لموقع دراسة تفاعلي (مفاهيم + بطاقات + أمثلة + كويز)…');
        try {
          const p = `You are a brilliant Iraqi university study coach. Turn the lecture below titled "${st.studyTitle || 'المحاضرة'}" into a complete interactive Arabic study site (keep important English scientific terms in brackets). Reply ONLY valid JSON with this exact schema:
{"title":"عنوان واضح للمادة","overview":"ملخص شامل بسطرين لفكرة المحاضرة","concepts":[{"term":"اسم المفهوم","desc":"شرح مبسط ودقيق"}],"flashcards":[{"front":"سؤال قصير للبطاقة","back":"جواب مباشر ومركز"}],"examples":[{"q":"مثال أو سؤال امتحاني مهم","sol":"الحل النموذجي خطوة بخطوة"}],"quiz":[{"q":"سؤال اختيار من متعدد","opts":["أ","ب","ج","د"],"ans":0,"why":"سبب الإجابة"}]}
Generate 5-6 concepts, 6-8 flashcards, 3-4 worked examples, and 6-8 MCQ quiz questions strictly from the provided text.

TEXT:
${st.studyText.slice(0, 13000)}`;
          const res = await window.AI.ask(p, { json: true });
          const val = (res && res.value) ? res.value : res;
          if (val && (Array.isArray(val.concepts) || Array.isArray(val.flashcards) || Array.isArray(val.quiz))) {
            st.studySite = {
              title: val.title || st.studyTitle || 'موقع المراجعة التفاعلي',
              overview: val.overview || '',
              concepts: Array.isArray(val.concepts) ? val.concepts : [],
              flashcards: Array.isArray(val.flashcards) ? val.flashcards : [],
              examples: Array.isArray(val.examples) ? val.examples : [],
              quiz: Array.isArray(val.quiz) ? val.quiz : [],
            };
            st.studySub = 'concepts'; st.flipIdx = 0; st.flipOpen = false; st.exOpen = {}; st.quizAns = {};
            ctx.toast('جهز موقعك الدراسي التفاعلي! تگدر تدرس منه وتشاركه لكروب الشعبة.');
          } else {
            st.studySite = buildLocalStudySite(st.studyTitle, st.studyText);
            ctx.toast('جهز موقع الدراسة التفاعلي!');
          }
        } catch (e) {
          st.studySite = buildLocalStudySite(st.studyTitle, st.studyText);
          ctx.toast('جهز موقع الدراسة التفاعلي بالوضع السريع!');
        }
        ctx.setBusy(null); render();
      };
      const dlHtml = document.getElementById('tSiteDlHtml');
      if (dlHtml && st.studySite) dlHtml.onclick = () => exportInteractiveStudyHTML(st.studySite, ctx);
      app.querySelectorAll('[data-ssub]').forEach((b) => { b.onclick = () => { st.studySub = b.dataset.ssub; render(); }; });
      const flipCard = document.getElementById('tFlipCard');
      if (flipCard) flipCard.onclick = () => { st.flipOpen = !st.flipOpen; render(); };
      const flipPrev = document.getElementById('tFlipPrev');
      if (flipPrev && st.studySite && st.studySite.flashcards.length) {
        flipPrev.onclick = () => { const n = st.studySite.flashcards.length; st.flipIdx = (st.flipIdx - 1 + n) % n; st.flipOpen = false; render(); };
      }
      const flipNext = document.getElementById('tFlipNext');
      if (flipNext && st.studySite && st.studySite.flashcards.length) {
        flipNext.onclick = () => { const n = st.studySite.flashcards.length; st.flipIdx = (st.flipIdx + 1) % n; st.flipOpen = false; render(); };
      }
      app.querySelectorAll('[data-exbtn]').forEach((b) => { b.onclick = () => { const i = +b.dataset.exbtn; st.exOpen[i] = !st.exOpen[i]; render(); }; });

      const genSum = document.getElementById('tGenSum');
      if (genSum) genSum.onclick = async () => {
        if (!st.studyText.trim()) { ctx.toast('الصق نص المحاضرة أو ارفع ملفها أولاً.'); return; }
        if (!window.AI || !ctx.S || !ctx.S.ai) { ctx.toast('هاي الميزة تحتاج تسجيل دخول بحسابك.'); return; }
        ctx.setBusy('ألخّص المحاضرة وأجهّز الأسئلة المتوقعة…');
        try {
          const p = `أنت أستاذ جامعي عراقي متمرس. لخّص هذه المحاضرة بعنوان "${st.studyTitle || 'المحاضرة'}" بالعربية الفصحى الواضحة مع إبقاء المصطلحات العلمية المهمة بالإنكليزي بين قوسين.\nرتّب الملخّص كالتالي:\n1. الفكرة العامة للمحاضرة\n2. أهم التعاريف والمفاهيم الأساسية (نقاط واضحة)\n3. النقاط الرئيسية والمقارنات المهمة للامتحان\n4. 6 أسئلة امتحانية متوقعة مع أجوبتها النموذجية المختصرة.\n\nالنص:\n${st.studyText.slice(0, 14000)}`;
          const r = await window.AI.ask(p, {});
          st.studySummary = (r && r.text || '').trim();
          ctx.toast('جهز الملخّص!');
        } catch (e) { ctx.toast(window.AI.errText(e)); }
        ctx.setBusy(null); render();
      };
      const genQuiz = document.getElementById('tGenQuiz');
      if (genQuiz) genQuiz.onclick = async () => {
        if (!st.studyText.trim()) { ctx.toast('الصق نص المحاضرة أو ارفع ملفها أولاً.'); return; }
        if (!window.AI || !ctx.S || !ctx.S.ai) { ctx.toast('هاي الميزة تحتاج تسجيل دخول بحسابك.'); return; }
        ctx.setBusy('أجهّز كويز اختيارات MCQ تفاعلي…');
        try {
          const p = `Create 10 clear university exam multiple-choice questions (MCQ) based strictly on the lecture text below. Write in the same language as the lecture (or Arabic with English scientific terms if bilingual). Reply ONLY valid JSON:\n{"questions":[{"q":"question text","opts":["option A","option B","option C","option D"],"ans":0,"why":"1 short sentence explaining why"}]}\n\nLecture:\n${st.studyText.slice(0, 13000)}`;
          const res = await window.AI.ask(p, { json: true });
          const val = (res && res.value) ? res.value : res;
          if (val && Array.isArray(val.questions) && val.questions.length) {
            st.quiz = val.questions; st.quizAns = {};
            ctx.toast(`جهز الكويز (${st.quiz.length} أسئلة)!`);
          } else ctx.toast('ما طلع الكويز بشكل صحيح، جرّب مرة ثانية.');
        } catch (e) { ctx.toast(window.AI.errText(e)); }
        ctx.setBusy(null); render();
      };
      app.querySelectorAll('[data-qpick]').forEach((b) => {
        b.onclick = () => {
          const [qi, oi] = b.dataset.qpick.split(':').map(Number);
          st.quizAns[qi] = oi;
          render();
        };
      });
      const sumPdf = document.getElementById('tSumPdf');
      if (sumPdf) sumPdf.onclick = () => {
        const blks = st.studySummary.split(/\n+/).map((ln) => ({ t: /^[1-4]\.|^#/.test(ln.trim()) ? 'h2' : 'p', html: esc(ln.replace(/^#+\s*/, '')), plain: ln }));
        exportPagesPDF(paginateBlocksToA4(`ملخّص: ${st.studyTitle || 'المحاضرة'}`, blks, 'rtl'), `ملخص - ${st.studyTitle || 'محاضرة'}`, ctx);
      };
      const sumDocx = document.getElementById('tSumDocx');
      if (sumDocx) sumDocx.onclick = () => {
        const ps = st.studySummary.split(/\n+/).filter(Boolean).map((ln) => ({ text: ln.replace(/^#+\s*/, ''), h: /^[1-4]\.|^#/.test(ln.trim()) }));
        exportQuickWord(`ملخّص: ${st.studyTitle || 'المحاضرة'}`, ps, `ملخص - ${st.studyTitle || 'محاضرة'}`, 'rtl', ctx);
      };
      const qPdf = document.getElementById('tQuizPdf');
      if (qPdf) qPdf.onclick = () => {
        const qList = (st.studySite && st.studySite.quiz && st.studySite.quiz.length) ? st.studySite.quiz : st.quiz;
        const blks = [];
        qList.forEach((q, i) => {
          blks.push({ t: 'h3', html: esc(`${i + 1}. ${q.q}`), plain: q.q });
          (q.opts || []).forEach((op, oi) => blks.push({ t: 'li', html: oi === q.ans ? `<b>${esc(op)} ✓</b>` : esc(op), plain: op }));
          if (q.why) blks.push({ t: 'p', html: `<i>التوضيح: ${esc(q.why)}</i>`, plain: q.why });
        });
        exportPagesPDF(paginateBlocksToA4(`كويز: ${st.studyTitle || 'المحاضرة'}`, blks, 'rtl'), `كويز - ${st.studyTitle || 'محاضرة'}`, ctx);
      };

      /* --- 5. Translate --- */
      app.querySelectorAll('[data-tdir]').forEach((b) => { b.onclick = () => { st.trDir = b.dataset.tdir; render(); }; });
      app.querySelectorAll('[data-tmode]').forEach((b) => { b.onclick = () => { st.trMode = b.dataset.tmode; render(); }; });
      const trf = document.getElementById('tTrFile');
      if (trf) trf.onchange = async () => {
        const f = trf.files && trf.files[0]; if (!f) return;
        ctx.setBusy('أقرأ نص المحاضرة…');
        try {
          st.trTitle = st.trTitle || f.name.replace(/\.(pdf|docx|txt)$/i, '');
          st.trText = (await extractFileText(f)).slice(0, 15000);
          ctx.toast('انقرت المحاضرة!');
        } catch (e) { ctx.toast('تعذّرت قراءة الملف.'); }
        ctx.setBusy(null); render();
      };
      const trT = document.getElementById('tTrTitle');
      if (trT) trT.oninput = () => { st.trTitle = trT.value; };
      const trX = document.getElementById('tTrText');
      if (trX) trX.oninput = () => { st.trText = trX.value; };
      const trGo = document.getElementById('tTrGo');
      if (trGo) trGo.onclick = async () => {
        if (!st.trText.trim()) { ctx.toast('الصق النص أو ارفع ملف المحاضرة أولاً.'); return; }
        if (!window.AI || !ctx.S || !ctx.S.ai) { ctx.toast('هاي الميزة تحتاج تسجيل دخول بحسابك.'); return; }
        ctx.setBusy('أترجم المحاضرة بأسلوب جامعي دقيق…');
        try {
          if (st.trDir === 'en2ar' && st.trMode === 'bilingual') {
            const p = `Translate this academic university lecture from English to clear Modern Standard Arabic paragraph by paragraph. Keep every scientific term accurate. Reply ONLY valid JSON:\n{"pairs":[{"en":"original English paragraph or heading","ar":"clear Arabic translation"}]}\n\nText:\n${st.trText.slice(0, 12000)}`;
            const res = await window.AI.ask(p, { json: true });
            const val = (res && res.value) ? res.value : res;
            if (val && Array.isArray(val.pairs)) st.trResult = { pairs: val.pairs };
            else ctx.toast('صار خطأ بتنسيق الترجمة، جرّب مرة ثانية.');
          } else {
            const instr = st.trDir === 'ar2en'
              ? 'Translate this academic text from Arabic to formal academic English. Reply with the translation only.'
              : st.trMode === 'terms'
                ? 'ترجم هذه المحاضرة الجامعية من الإنكليزية إلى عربية فصحى واضحة وسلسة، مع إبقاء المصطلحات العلمية والطبية والهندسية بالإنكليزية بين قوسين بجانب معناها العربي. أعد الترجمة المرتبة فقط.'
                : 'ترجم هذه المحاضرة الجامعية من الإنكليزية إلى عربية فصحى أكاديمية واضحة ومرتبة. أعد الترجمة فقط.';
            const r = await window.AI.ask(`${instr}\n\n${st.trText.slice(0, 13000)}`, {});
            st.trResult = { text: (r && r.text || '').trim() };
          }
          ctx.toast('جهزت الترجمة!');
        } catch (e) { ctx.toast(window.AI.errText(e)); }
        ctx.setBusy(null); render();
      };
      const trPdf = document.getElementById('tTrPdf');
      if (trPdf) trPdf.onclick = () => {
        const dir = st.trDir === 'ar2en' ? 'ltr' : 'rtl';
        const blks = st.trResult.pairs
          ? st.trResult.pairs.map((pr) => ({ t: 'bi', en: pr.en, ar: pr.ar, plain: pr.en + ' ' + pr.ar }))
          : st.trResult.text.split(/\n+/).filter(Boolean).map((ln) => ({ t: 'p', html: esc(ln), plain: ln }));
        exportPagesPDF(paginateBlocksToA4(`ترجمة: ${st.trTitle || 'المحاضرة'}`, blks, dir), `ترجمة - ${st.trTitle || 'محاضرة'}`, ctx);
      };
      const trDocx = document.getElementById('tTrDocx');
      if (trDocx) trDocx.onclick = () => {
        const dir = st.trDir === 'ar2en' ? 'ltr' : 'rtl';
        const ps = st.trResult.pairs
          ? st.trResult.pairs.flatMap((pr) => [{ text: pr.en, dir: 'ltr' }, { text: pr.ar, dir: 'rtl', bold: true }])
          : st.trResult.text.split(/\n+/).filter(Boolean).map((ln) => ({ text: ln }));
        exportQuickWord(`ترجمة: ${st.trTitle || 'المحاضرة'}`, ps, `ترجمة - ${st.trTitle || 'محاضرة'}`, dir, ctx);
      };

      /* --- 6. OCR --- */
      const ocrAdd = document.getElementById('tOcrAdd');
      if (ocrAdd) ocrAdd.onchange = async () => {
        st.ocrFiles = [];
        for (const f of Array.from(ocrAdd.files || []).slice(0, 4)) {
          const url = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
          st.ocrFiles.push({ file: f, url });
        }
        render();
      };
      const ocrGo = document.getElementById('tOcrGo');
      if (ocrGo) ocrGo.onclick = async () => {
        if (!window.AI || !ctx.S || !ctx.S.ai) { ctx.toast('هاي الميزة تحتاج تسجيل دخول بحسابك.'); return; }
        ctx.setBusy('أقرأ النص من الصور…');
        try {
          st.ocrText = (await window.AI.readImages(st.ocrFiles.map((x) => x.file))) || '';
          ctx.toast('تم استخراج النص بنجاح!');
        } catch (e) { ctx.toast(window.AI.errText(e)); }
        ctx.setBusy(null); render();
      };
      const ocrOut = document.getElementById('tOcrOut');
      if (ocrOut) ocrOut.oninput = () => { st.ocrText = ocrOut.value; };
      const ocrCp = document.getElementById('tOcrCopy');
      if (ocrCp) ocrCp.onclick = () => { navigator.clipboard.writeText(st.ocrText || '').then(() => ctx.toast('اننسخ النص!')); };
      const ocrDx = document.getElementById('tOcrDocx');
      if (ocrDx) ocrDx.onclick = () => exportQuickWord('نص مستخرج من الصور', st.ocrText.split(/\n+/).filter(Boolean).map((t) => ({ text: t })), 'نص-مستخرج-رتبلي', /[\u0600-\u06FF]/.test(st.ocrText) ? 'rtl' : 'ltr', ctx);
      const ocr2S = document.getElementById('tOcrToSum');
      if (ocr2S) ocr2S.onclick = () => { st.studyText = st.ocrText; st.tab = 'study'; render(); };
      const ocr2T = document.getElementById('tOcrToTr');
      if (ocr2T) ocr2T.onclick = () => { st.trText = st.ocrText; st.tab = 'translate'; render(); };

      /* --- 7. GPA & Final Target --- */
      const gS = document.getElementById('gSaei');
      if (gS) gS.oninput = () => { st.saei = gS.value; render(); };
      const gM = document.getElementById('gSmax');
      if (gM) gM.oninput = () => { st.saeiMax = gM.value; render(); };
      app.querySelectorAll('[data-cn]').forEach((el) => { el.oninput = () => { st.courses[+el.dataset.cn].name = el.value; }; });
      app.querySelectorAll('[data-cm]').forEach((el) => { el.oninput = () => { st.courses[+el.dataset.cm].mark = el.value; render(); }; });
      app.querySelectorAll('[data-cu]').forEach((el) => { el.oninput = () => { st.courses[+el.dataset.cu].units = el.value; render(); }; });
      app.querySelectorAll('[data-cdel]').forEach((b) => { b.onclick = () => { st.courses.splice(+b.dataset.cdel, 1); render(); }; });
      const addC = document.getElementById('gAddCourse');
      if (addC) addC.onclick = () => { st.courses.push({ name: `المادة ${st.courses.length + 1}`, mark: 75, units: 3 }); render(); };

      /* --- 8. Official Letters --- */
      app.querySelectorAll('[data-ltid]').forEach((b) => {
        b.onclick = () => {
          const tpl = LETTER_TEMPLATES.find((x) => x.id === b.dataset.ltid);
          if (tpl) { st.ltId = tpl.id; st.lt.to = tpl.to; st.lt.subject = tpl.subject; st.lt.body = tpl.body; render(); }
        };
      });
      app.querySelectorAll('[data-lt]').forEach((el) => {
        el.oninput = () => {
          st.lt[el.dataset.lt] = el.value;
          const pv = document.getElementById('tLtPv');
          if (pv && pv.firstElementChild) pv.firstElementChild.innerHTML = letterPageHTML(st.lt);
        };
      });
      const ltPdf = document.getElementById('tLtPdf');
      if (ltPdf) ltPdf.onclick = () => exportPagesPDF([letterPageHTML(st.lt)], st.lt.subject || 'طلب-رسمي', ctx);
      const ltDocx = document.getElementById('tLtDocx');
      if (ltDocx) ltDocx.onclick = () => {
        const ps = [
          { text: st.lt.to, bold: true },
          { text: `م / ${st.lt.subject}`, h: true },
          ...st.lt.body.split(/\n+/).filter(Boolean).map((t) => ({ text: t })),
          { text: `مقدم الطلب: ${st.lt.student} — ${st.lt.dept} — التاريخ: ${st.lt.date}`, bold: true },
        ];
        exportQuickWord('بسم الله الرحمن الرحيم', ps, st.lt.subject || 'طلب-رسمي', 'rtl', ctx);
      };

      /* --- 9. Charts --- */
      app.querySelectorAll('[data-chtype]').forEach((b) => { b.onclick = () => { st.ch.type = b.dataset.chtype; render(); }; });
      app.querySelectorAll('[data-chpal]').forEach((b) => { b.onclick = () => { st.ch.pal = b.dataset.chpal; render(); }; });
      const updCh = () => { const box = document.getElementById('tChSvg'); if (box) box.innerHTML = buildChartSVG(st.ch); };
      app.querySelectorAll('[data-ch]').forEach((el) => { el.oninput = () => { st.ch[el.dataset.ch] = el.value; updCh(); }; });
      app.querySelectorAll('[data-crl]').forEach((el) => { el.oninput = () => { st.ch.rows[+el.dataset.crl].label = el.value; updCh(); }; });
      app.querySelectorAll('[data-crv]').forEach((el) => { el.oninput = () => { st.ch.rows[+el.dataset.crv].val = el.value; updCh(); }; });
      app.querySelectorAll('[data-crdel]').forEach((b) => { b.onclick = () => { st.ch.rows.splice(+b.dataset.crdel, 1); render(); }; });
      const chAdd = document.getElementById('tChAdd');
      if (chAdd) chAdd.onclick = () => { st.ch.rows.push({ label: `عنصر ${st.ch.rows.length + 1}`, val: '50' }); render(); };
      const chPng = document.getElementById('tChPng');
      if (chPng) chPng.onclick = () => {
        ctx.setBusy('أجهّز صورة الرسم البياني…');
        const svgStr = buildChartSVG(st.ch);
        const im = new Image();
        const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
        im.onload = () => {
          const c = document.createElement('canvas'); c.width = 1520; c.height = 920;
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
          g.drawImage(im, 0, 0, c.width, c.height);
          c.toBlob(async (b) => { await ctx.dl.save({ filename: (st.ch.title || 'chart') + '.png', data: b }); ctx.setBusy(null); ctx.toast('نزلت صورة الرسم البياني!'); }, 'image/png');
        };
        im.onerror = () => { ctx.setBusy(null); ctx.toast('صار خطأ بتصدير الرسم.'); };
        im.src = url;
      };

      /* --- 10. Receipt --- */
      app.querySelectorAll('[data-rc]').forEach((el) => {
        el.oninput = () => {
          st.rc[el.dataset.rc] = el.value;
          const pv = document.getElementById('tRcPv');
          if (pv && pv.firstElementChild) {
            pv.firstElementChild.innerHTML = receiptCardHTML(st.rc);
            const sc = Math.min(0.55, Math.max(0.36, (Math.min(window.innerWidth - 52, 420)) / 680));
            pv.style.height = Math.round(pv.firstElementChild.scrollHeight * sc) + 'px';
          }
        };
      });
      const rcPng = document.getElementById('tRcPng');
      if (rcPng) rcPng.onclick = () => exportElementPNG(receiptCardHTML(st.rc), `وصل-${st.rc.no}-${st.rc.customer || 'رتبلي'}`, ctx);
      const rcCp = document.getElementById('tRcCopy');
      if (rcCp) rcCp.onclick = () => {
        const tot = parseInt(st.rc.total, 10) || 0, paid = parseInt(st.rc.paid, 10) || 0, rem = Math.max(0, tot - paid);
        const msg = `مرحباً ${st.rc.customer || 'عزيزي'} 🌿\nتم تجهيز طلبك من *${st.rc.brand}*:\n📄 الخدمة: ${st.rc.service}\n💰 المبلغ الكلي: ${numIQ(tot)} د.ع\n✅ المدفوع: ${numIQ(paid)} د.ع\n📌 المتبقي: ${numIQ(rem)} د.ع\nوصل رقم #${st.rc.no}\nتقدر تراجع الملف وأي تعديل بسيط حاضرين 🌟`;
        navigator.clipboard.writeText(msg).then(() => ctx.toast('اننسخت رسالة التسليم جاهزة للواتساب وتيليكرام!'));
      };
    }

    render();
    window.scrollTo(0, 0);
  }

  window.TOOLS = { open };
})();
