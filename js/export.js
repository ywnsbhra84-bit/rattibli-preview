/* رتّبلي — exports: PDF (from the laid-out pages), Word (docx), PowerPoint (pptx). */
(function () {
  'use strict';
  const loaded = {};
  function load(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error('تعذر تحميل ' + src)); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }

  const hex = (c) => c.replace('#', '');
  // OMML string → docx XmlComponent (Word's own equation, editable in Word)
  function xmlComp(D, xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) return null;
    const conv = (n) => {
      if (n.nodeType === 3) return { type: 'text', text: n.nodeValue };
      if (n.nodeType !== 1) return null;
      const attributes = {};
      for (const a of n.attributes) { if (!/^xmlns/.test(a.name)) attributes[a.name] = a.value; }
      return { type: 'element', name: n.nodeName, attributes, elements: [...n.childNodes].map(conv).filter(Boolean) };
    };
    try { return D.convertToXmlComponent(conv(doc.documentElement)); } catch (e) { return null; }
  }

  /* ---------- images ---------- */
  async function urlToImage(url) {
    return await new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => rej(new Error('img'));
      im.src = url;
    });
  }
  // any image url (blob:, data:, /_blob/) → {bytes:Uint8Array, w, h, type}
  async function rasterize(url, maxW, fmt) {
    const im = await urlToImage(url);
    const w0 = im.naturalWidth || 800, h0 = im.naturalHeight || 480;
    const s = Math.min(1, (maxW || 1600) / w0);
    const c = document.createElement('canvas');
    c.width = Math.round(w0 * s); c.height = Math.round(h0 * s);
    const g = c.getContext('2d');
    if (fmt !== 'png') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(im, 0, 0, c.width, c.height);
    const type = fmt === 'png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((r) => c.toBlob(r, type, 0.9));
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return { bytes, w: c.width, h: c.height, type: fmt === 'png' ? 'png' : 'jpg', dataURL: c.toDataURL(type, 0.9) };
  }

  /* ---------- PDF ---------- */
  async function pdf(pages, onProgress) {
    await Promise.all([load('lib/html2canvas.min.js'), load('lib/jspdf.umd.min.js')]);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: pages[0] && pages[0].offsetWidth < 700 ? 'a5' : 'a4', compress: true });
    const PW = doc.internal.pageSize.getWidth(), PH = doc.internal.pageSize.getHeight();
    for (let i = 0; i < pages.length; i++) {
      onProgress && onProgress(i + 1, pages.length);
      const canvas = await window.html2canvas(pages[i], { scale: 1.8, backgroundColor: '#ffffff', useCORS: true, logging: false });
      const img = canvas.toDataURL('image/jpeg', 0.84);
      if (i) doc.addPage();
      doc.addImage(img, 'JPEG', 0, 0, PW, PH, undefined, 'FAST');
      canvas.width = canvas.height = 0;
      await new Promise((r) => setTimeout(r, 0));
    }
    return doc.output('blob');
  }

  /* ---------- Word ---------- */
  async function word(rep, ctx) {
    ctx = ctx || {};
    await load('lib/docx.iife.js');
    const D = window.docx;
    const en = rep.lang === 'en';
    const th = ctx.theme || RT.themeOf(rep);
    const L = RT.labels(rep.lang);
    // print settings chosen by the student (Word gets the usual office fonts)
    const PR = RT.printOf(rep);
    const fontRow = (RT.PRINT_FONTS[en ? 'en' : 'ar'].find((f) => f[0] === (en ? PR.font : th.font)) || [])[2];
    const FONT = PR.wordFont || fontRow || (en ? 'Times New Roman' : 'Simplified Arabic');
    const HFONT = en ? 'Calibri' : FONT;
    const B = PR.pt ? Math.round(PR.pt * 2) : 28, BH1 = B + 6, BH2 = B + 2; // half-points
    const LINE = PR.lh ? Math.round(240 * PR.lh * (en ? 1 : 1.12)) : 340;
    const bidi = !en;
    const run = (text, o = {}) => new D.TextRun({ text, bold: o.bold, italics: o.it, subScript: o.sub, size: o.size || B, color: o.color, rightToLeft: o.ltr ? false : bidi, font: { ascii: o.font || FONT, hAnsi: o.font || FONT, cs: o.font || FONT, eastAsia: o.font || FONT }, highlight: o.hl ? 'yellow' : undefined, sizeComplexScript: o.size || B, boldComplexScript: o.bold });
    const MXr = window.MX && window.MX.ready();
    const mathRun = (tex) => {
      const x = MXr ? MX.omml(tex, false) : null;
      const c = x ? xmlComp(D, x) : null;
      return c || run(window.MX ? MX.texPlain(tex) : tex, { ltr: true, font: 'Cambria Math' });
    };
    const FOOT = RT.citeStyle(rep) === 'foot';
    const footnotes = {}; let fnN = 0, lastFoot = null;
    const runsFrom = (text, o = {}, sid) => {
      const out = [];
      const src = RT.eqRefs(rep, text, sid);
      RT.splitMath(RT.isTechR(rep) ? RT.symFix(src) : src).forEach((x) => { if (x.m != null) out.push(mathRun(x.m)); else out.push(...runsFrom0(x.t, o)); });
      return out;
    };
    const runsFrom0 = (text, o = {}) => {
      const out = [];
      const parts = String(text || '').split(/(\[\[[^\]]+\]\])/);
      parts.forEach((p) => {
        const m = p.match(/^\[\[(.+)\]\]$/);
        if (m) {
          const cs = RT.citeNums(rep, m[1].split(/\s*,\s*/));
          if (!cs.length) return;
          if (FOOT) {
            m[1].split(/\s*,\s*/).forEach((id) => {
              const src = (rep.sources || []).find((x) => x.id === id); if (!src) return;
              const fid = ++fnN;
              const ftxt = id === lastFoot ? (en ? 'Ibid.' : 'المصدر نفسه.') : RT.refText(src.foot || RT.refFull(src));
              lastFoot = id;
              const latin = RT.isLatin(ftxt);
              footnotes[fid] = { children: [new D.Paragraph({ bidirectional: !latin, alignment: latin ? D.AlignmentType.LEFT : D.AlignmentType.RIGHT, children: [new D.TextRun({ text: ftxt, size: Math.max(18, B - 6), rightToLeft: !latin, font: { ascii: latin ? 'Times New Roman' : FONT, hAnsi: latin ? 'Times New Roman' : FONT, cs: FONT }, sizeComplexScript: Math.max(18, B - 6), highlight: src.verified ? undefined : 'yellow' })] })] };
              out.push(new D.FootnoteReferenceRun(fid));
            });
            return;
          }
          out.push(run('\u00a0[', Object.assign({}, o, { bold: true, color: hex(th.pri) })));
          cs.forEach((c, k) => {
            if (k) out.push(run(en ? ', ' : '، ', o));
            out.push(run(RT.pn(rep, c.n), Object.assign({}, o, { bold: true, color: hex(th.pri), hl: c.unv })));
          });
          out.push(run(']', Object.assign({}, o, { bold: true, color: hex(th.pri) })));
          return;
        }
        RT.segments(p).forEach((g) => { if (g.t) out.push(run(g.f || g.sub ? g.t : RT.qtyIso(g.t), Object.assign({}, o, { bold: o.bold || g.b || (g.i && /[\u0600-\u06FF]/.test(g.t)), it: g.i && !/[\u0600-\u06FF]/.test(g.t), sub: g.sub, ltr: g.f }))); });
      });
      return out;
    };
    const P = (children, o = {}) => new D.Paragraph({ children, bidirectional: bidi, alignment: o.align || (en ? D.AlignmentType.JUSTIFIED : D.AlignmentType.JUSTIFIED), spacing: { after: o.after == null ? 120 : o.after, before: o.before || 0, line: o.line || LINE, lineRule: D.LineRuleType.AUTO }, heading: o.heading, keepNext: o.keepNext, pageBreakBefore: o.pageBreakBefore, indent: o.indent, numbering: o.numbering, border: o.border, shading: o.shading });
    const center = D.AlignmentType.CENTER;
    const start = en ? D.AlignmentType.LEFT : D.AlignmentType.RIGHT;

    // ---- cover (table-free, simple and robust in Word, WPS and Google Docs)
    const m = rep.meta || {};
    const BK0 = RT.isBk(rep), BKA5 = BK0 && rep.size === 'a5';
    const cover = [];
    const logos = ctx.logoImgs || {};
    const logoCells = [];
    if (logos.uni || logos.dept) {
      const mk = (im) => (im ? new D.ImageRun({ type: im.type, data: im.bytes, transformation: { width: Math.round(Math.min(170, 120 * im.w / im.h)), height: Math.round(Math.min(170, 120 * im.w / im.h) * im.h / im.w) } }) : run(''));
      cover.push(new D.Table({
        width: { size: 100, type: D.WidthType.PERCENTAGE }, visuallyRightToLeft: bidi,
        borders: { top: { style: D.BorderStyle.NONE }, bottom: { style: D.BorderStyle.NONE }, left: { style: D.BorderStyle.NONE }, right: { style: D.BorderStyle.NONE }, insideHorizontal: { style: D.BorderStyle.NONE }, insideVertical: { style: D.BorderStyle.NONE } },
        rows: [new D.TableRow({ children: [
          new D.TableCell({ children: [P([mk(logos.uni)], { align: start, after: 0 })], borders: noBorders(D) }),
          new D.TableCell({ children: [P([run('')], { after: 0 })], borders: noBorders(D) }),
          new D.TableCell({ children: [P([mk(logos.dept)], { align: en ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT, after: 0 })], borders: noBorders(D) }),
        ] })],
      }));
      logoCells.push(1);
    }
    const TPLC = (rep.tplCover || []).length > 2;
    if (TPLC) {
      // a professor's template: its cover lines, in its order
      const nm = RT.studentNames(rep);
      const stl = nm.length > 1 ? (en ? 'Prepared by' : 'إعداد الطلبة') : L.student;
      const val = { university: m.university, college: m.college, department: m.department, course: m.course ? `${L.course}: ${m.course}` : '', kind: rep.mode === 'thesis' ? (en ? 'Graduation Research' : 'بحث تخرج') : RT.kindOf(rep), title: rep.title, student: nm.length ? `${stl}: ${nm.join('، ')}` : '', stage: m.stage ? `${L.stage}: ${m.stage}` : '', year: m.year ? `${L.year}: ${m.year}` : '', instructor: m.instructor ? `${L.instructor}: ${m.instructor}` : '' };
      const used = new Set();
      cover.push(P([run('')], { after: 300 }));
      rep.tplCover.forEach((k) => {
        const key = String(k).trim();
        const isF = key in val; if (isF) used.add(key);
        const v = String(isF ? val[key] || '' : key).trim(); if (!v) return;
        const big = key === 'title';
        cover.push(P([run(v, { bold: true, size: big ? 44 : 30, color: big || /university|college|department/.test(key) ? hex(th.pri) : '1F2430', font: HFONT })], { align: center, after: big ? 360 : 200, before: big ? 300 : 0 }));
      });
      ['title', 'student', 'instructor'].filter((k) => !used.has(k) && String(val[k] || '').trim()).forEach((k) => cover.push(P([run(val[k], { bold: true, size: 30, font: HFONT })], { align: center, after: 200 })));
    }
    if (!TPLC) {
    const tight = (RT.studentNames(rep).length > 1 ? 1 : 0) + (rep.mode === 'thesis' ? 1 : 0); // a long cover keeps to one page
    const gap = (n) => Math.round(n * [1, 0.55, 0.3][tight]);
    const instLines = [m.university, m.college].filter((x) => String(x || '').trim());
    if (instLines.length) {
      cover.push(new D.Table({
        width: { size: 100, type: D.WidthType.PERCENTAGE }, visuallyRightToLeft: bidi,
        borders: {
          top: { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
          left: { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
          right: { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' },
          bottom: { style: D.BorderStyle.SINGLE, size: 24, color: hex(th.acc) },
        },
        rows: [new D.TableRow({
          children: [new D.TableCell({
            shading: { fill: hex(th.pri), type: D.ShadingType.CLEAR, color: 'auto' },
            margins: { top: 180, bottom: 180, left: 240, right: 240 },
            children: instLines.map((t) => P([run(t.trim(), { bold: true, size: 30, color: 'FFFFFF', font: HFONT })], { align: center, after: 40 })),
          })],
        })],
      }));
    }
    cover.push(P([run('')], { after: gap(logoCells.length ? 700 : 1100) }));
    // styled specialty title card
    const titleChildren = [
      P([run(rep.mode === 'thesis' ? (en ? 'Graduation Research' : 'بحث تخرج') : RT.kindOf(rep), { bold: true, size: 28, color: hex(th.acc), font: HFONT })], { align: center, after: 100 }),
      P([run(rep.title, { bold: true, size: 46, color: hex(th.pri), font: HFONT })], { align: center, after: 140, line: 420 }),
    ];
    if (String(m.course || '').trim()) titleChildren.push(P([run(`${L.course}: ${m.course.trim()}`, { bold: true, size: 26, color: '5B6475', font: HFONT })], { align: center, after: 80 }));
    if (rep.mode === 'thesis') {
      const field = rep.thesisField || String(m.department || '').replace(/^قسم\s*/, '');
      const to = [m.college, m.department].filter(Boolean).join(' / ');
      titleChildren.push(P([run(en ? `A research submitted to ${to || 'the college'} in partial fulfilment of the requirements for the degree of Bachelor in ${field}` : `بحث مقدم إلى ${to || 'الكلية'}، وهو جزء من متطلبات نيل شهادة البكالوريوس في ${field}`, { bold: true, size: 24, font: HFONT })], { align: center, after: 80 }));
    }
    cover.push(new D.Table({
      width: { size: 100, type: D.WidthType.PERCENTAGE }, visuallyRightToLeft: bidi,
      borders: {
        top: { style: D.BorderStyle.SINGLE, size: 18, color: hex(th.pri) },
        bottom: { style: D.BorderStyle.SINGLE, size: 18, color: hex(th.acc) },
        left: { style: D.BorderStyle.SINGLE, size: en ? 24 : 6, color: hex(en ? th.pri : th.acc) },
        right: { style: D.BorderStyle.SINGLE, size: en ? 6 : 24, color: hex(en ? th.acc : th.pri) },
      },
      rows: [new D.TableRow({
        children: [new D.TableCell({
          shading: { fill: hex(th.soft), type: D.ShadingType.CLEAR, color: 'auto' },
          margins: { top: 280, bottom: 260, left: 320, right: 320 },
          children: titleChildren,
        })],
      })],
    }));
    cover.push(P([run('')], { after: gap(800) }));
    const names = RT.studentNames(rep);
    const metaRows = [
      [names.length > 1 ? (en ? 'Prepared by' : 'إعداد الطلبة') : L.student, names.join('\n')],
      [L.dept, m.department],
      [L.stage, m.stage],
      [L.year, m.year],
    ].filter((r) => String(r[1] || '').trim());
    if (metaRows.length) {
      cover.push(new D.Table({
        width: { size: 86, type: D.WidthType.PERCENTAGE }, alignment: D.AlignmentType.CENTER, visuallyRightToLeft: bidi,
        borders: {
          top: { style: D.BorderStyle.SINGLE, size: 12, color: hex(th.pri) },
          bottom: { style: D.BorderStyle.SINGLE, size: 12, color: hex(th.pri) },
          left: { style: D.BorderStyle.SINGLE, size: 4, color: 'D9DCE3' },
          right: { style: D.BorderStyle.SINGLE, size: 4, color: 'D9DCE3' },
          insideHorizontal: { style: D.BorderStyle.SINGLE, size: 4, color: 'E1E4EA' },
          insideVertical: { style: D.BorderStyle.SINGLE, size: 4, color: 'E1E4EA' },
        },
        rows: metaRows.map((r) => new D.TableRow({
          children: [
            new D.TableCell({
              width: { size: 34, type: D.WidthType.PERCENTAGE },
              shading: { fill: hex(th.soft), type: D.ShadingType.CLEAR, color: 'auto' },
              margins: { top: 100, bottom: 100, left: 160, right: 160 },
              children: [P([run(r[0], { bold: true, color: hex(th.pri), size: 26, font: HFONT })], { align: start, after: 0 })],
            }),
            new D.TableCell({
              width: { size: 66, type: D.WidthType.PERCENTAGE },
              margins: { top: 100, bottom: 100, left: 160, right: 160 },
              children: String(r[1]).split('\n').map((ln) => P([run(ln.trim(), { bold: true, color: '1F2430', size: 26, font: HFONT })], { align: start, after: 20 })),
            }),
          ],
        })),
      }));
    }
    if (String(m.instructor || '').trim()) {
      cover.push(P([run(L.instructor, { bold: true, size: 28, color: '5B6475', font: HFONT })], { align: center, before: tight ? 140 : 280, after: 30 }));
      cover.push(P([run(m.instructor.trim(), { bold: true, size: 40, color: hex(th.pri), font: HFONT })], { align: center, after: 80 }));
    }
    }

    if (BK0) {
      cover.length = 0;
      const tl = RT.teacherLine(rep);
      cover.push(P([run(en ? `${m.subject || ''} booklet` : `ملزمة ${m.subject || ''}`, { bold: true, size: 36, color: hex(th.acc), font: HFONT })], { align: center, after: 60, before: 400 }));
      if (m.stage) cover.push(P([run(m.stage, { bold: true, size: 28, color: '5B6475', font: HFONT })], { align: center, after: 300 }));
      cover.push(P([run(rep.title || m.chapter || '', { bold: true, size: 52, color: hex(th.pri), font: HFONT })], { align: center, after: 120, line: 420 }));
      if (m.chapter && m.chapter !== rep.title) cover.push(P([run(m.chapter, { bold: true, size: 30, color: '5B6475', font: HFONT })], { align: center, after: 200 }));
      const ci = ctx.coverImg;
      if (ci) { const wmax = BKA5 ? 260 : 380, hmax = BKA5 ? 260 : 400; const s0 = Math.min(wmax / ci.w, hmax / ci.h); cover.push(P([new D.ImageRun({ type: ci.type, data: ci.bytes, transformation: { width: Math.round(ci.w * s0), height: Math.round(ci.h * s0) } })], { align: center, before: 200, after: 300 })); }
      else cover.push(P([run('')], { after: 1800 }));
      cover.push(P([run(en ? 'Prepared by' : 'إعداد', { bold: true, size: 28, color: '5B6475', font: HFONT })], { align: center, after: 20 }));
      cover.push(P([run(tl, { bold: true, size: 44, color: hex(th.pri), font: HFONT })], { align: center, after: 80 }));
      const contact = [m.phone, m.page].filter((x) => String(x || '').trim()).join('   ');
      if (contact) cover.push(P([run(contact, { bold: true, size: 26, font: HFONT, ltr: true })], { align: center, after: 40 }));
      if (m.year) cover.push(P([run((en ? 'School year ' : 'العام الدراسي ') + m.year, { size: 24, color: '5B6475', font: HFONT })], { align: center }));
    }
    // ---- table of contents (page numbers from the laid-out PDF)
    const toc = [P([run(L.toc, { bold: true, size: BH1, color: hex(th.pri), font: HFONT })], { align: start, after: 240, pageBreakBefore: true })];
    (ctx.tocEntries || []).forEach((e) => {
      toc.push(new D.Paragraph({
        bidirectional: bidi, spacing: { after: 100 },
        tabStops: [{ type: D.TabStopType.RIGHT, position: D.TabStopPosition.MAX, leader: 'dot' }],
        indent: e.lvl === 2 ? (en ? { left: 400 } : { right: 400 }) : undefined,
        children: [run(e.text, { bold: e.lvl === 1, size: e.lvl === 1 ? 28 : 26, color: e.lvl === 1 ? '1F2430' : '5B6475', font: HFONT }), new D.TextRun({ children: [new D.Tab(), RT.pn(rep, e.page)], rightToLeft: bidi, bold: true, size: 28, font: HFONT, color: hex(th.pri) })],
      }));
    });

    // ---- optional pages before the contents
    const ex = rep.extra || {};
    const FM = en ? { ded: 'Dedication', thx: 'Acknowledgements', abs: 'Abstract', kw: 'Keywords', lof: 'List of Figures', lot: 'List of Tables' } : { ded: 'الإهداء', thx: 'شكر وتقدير', abs: 'الخلاصة', kw: 'الكلمات المفتاحية', lof: 'قائمة الأشكال', lot: 'قائمة الجداول' };
    const front = [];
    const fmPage = (title, text, o = {}) => {
      front.push(P([run(title, { bold: true, size: BH1, color: hex(th.pri), font: HFONT })], { align: center, after: 360, before: o.ded ? 2400 : 0, pageBreakBefore: true }));
      String(text || '').split(/\n+/).map((x) => x.trim()).filter(Boolean).forEach((x) => front.push(P(runsFrom(x, o.ded ? { size: B + 4 } : {}), { align: o.ded ? center : undefined, after: 160 })));
      if (o.kw) front.push(P([run(FM.kw + ': ', { bold: true }), run(o.kw)], { align: start, before: 200 }));
    };
    if (rep.mode === 'thesis' && ex.supervisor !== false) {
      const names0 = RT.studentNames(rep).join('، ');
      const field = rep.thesisField || String(m.department || '').replace(/^قسم\s*/, '');
      const where = [m.department, m.college, m.university].filter(Boolean).join(en ? ', ' : ' / ');
      front.push(P([run(en ? "Supervisor's Certification" : 'إقرار المشرف', { bold: true, size: BH1, color: hex(th.pri), font: HFONT })], { align: center, after: 480, before: 1800, pageBreakBefore: true }));
      front.push(P([run(en ? `I certify that this research entitled (${rep.title}), submitted by ${names0}, was prepared under my supervision at ${where} in partial fulfilment of the requirements for the degree of Bachelor in ${field}.` : `أشهد أن إعداد هذا البحث الموسوم بـ (${rep.title}) والمقدم من ${RT.studentNames(rep).length > 1 ? 'الطلبة' : 'الطالب'} (${names0}) قد جرى تحت إشرافي في ${where}، وهو جزء من متطلبات نيل شهادة البكالوريوس في ${field}.`, { size: B + 2 })], { after: 600, line: 480 }));
      [[en ? 'Signature:' : 'التوقيع:', '..............................'], [en ? 'Name:' : 'الاسم:', m.instructor || ''], [en ? 'Date:' : 'التاريخ:', '....../....../........']].forEach(([a, b2]) => front.push(P([run(a + ' ', { bold: true, font: HFONT }), run(b2)], { align: en ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT, after: 160 })));
    }
    if (ex.dedication && ex.dedication.on && String(ex.dedication.text || '').trim()) fmPage(FM.ded, ex.dedication.text, { ded: true });
    if (ex.thanks && ex.thanks.on && String(ex.thanks.text || '').trim()) fmPage(FM.thx, ex.thanks.text);
    if (ex.abstract && ex.abstract.on && String(ex.abstract.text || '').trim()) fmPage(FM.abs, ex.abstract.text, { kw: ex.abstract.keywords });
    // ---- list of figures and tables (page numbers from the laid-out PDF)
    const lof = [];
    (ctx.lofRows || []).forEach((e, i) => {
      if (e.h) { lof.push(P([run(e.h, { bold: true, size: BH2, color: hex(th.pri), font: HFONT })], { align: start, after: 200, before: 200, pageBreakBefore: i === 0 })); return; }
      lof.push(new D.Paragraph({ bidirectional: bidi, spacing: { after: 80 }, tabStops: [{ type: D.TabStopType.RIGHT, position: D.TabStopPosition.MAX, leader: 'dot' }], children: [run(e.text, { size: B - 2, font: HFONT }), new D.TextRun({ children: [new D.Tab(), RT.pn(rep, e.page)], rightToLeft: bidi, bold: true, size: B - 2, font: HFONT, color: hex(th.pri) })] }));
    });

    // ---- equations and worked examples
    const ix = RT.eqIndex(rep);
    const chapterAt = [];
    const eqPics = ctx.eqPics || new Map();
    const dispEq = (tex) => {
      const x = MXr ? MX.omml(tex, true) : null;
      const c = x ? xmlComp(D, x) : null;
      if (c) return c;
      const im = eqPics.get(tex);
      if (im) return new D.ImageRun({ type: 'png', data: im.bytes, transformation: { width: Math.min(560, im.w), height: Math.round(im.h * Math.min(1, 560 / im.w)) } });
      return run(window.MX ? MX.texPlain(tex) : tex, { ltr: true, font: 'Cambria Math' });
    };
    const LTRP = (children, o = {}) => new D.Paragraph({ children, bidirectional: false, alignment: D.AlignmentType.CENTER, spacing: { before: o.before || 80, after: o.after == null ? 80 : o.after, line: 300, lineRule: D.LineRuleType.AUTO }, shading: o.shading, border: o.border, keepNext: o.keepNext });
    const eqParas = (b, n) => {
      const no = run(`(${RT.pn(rep, n)})`, { bold: true, color: hex(th.pri), ltr: true });
      const gap = run('\u2003\u2003', { ltr: true });
      const out = [LTRP(en ? [dispEq(b.tex), gap, no] : [no, gap, dispEq(b.tex)], { keepNext: !!(b.where || []).length })];
      if ((b.where || []).length) {
        const kids = [run(L.where + ': ', { bold: true, color: '5B6475', size: 24 })];
        b.where.forEach((w, k) => { if (k) kids.push(run('،  '.replace('،', en ? ',' : '،'), { size: 24 })); kids.push(mathRun(w.tex || '')); kids.push(run(': ' + (w.d || '') + (w.u ? ` (${w.u})` : ''), { size: 24 })); });
        out.push(P(kids, { after: 160, line: 300 }));
      }
      return out;
    };
    const probParas = (b, n, sid) => {
      const ok = RT.probOK(b);
      const box = { shading: { fill: hex(th.soft), type: D.ShadingType.CLEAR, color: 'auto' }, border: en ? { left: { style: D.BorderStyle.SINGLE, size: 24, color: hex(th.sec), space: 8 } } : { right: { style: D.BorderStyle.SINGLE, size: 24, color: hex(th.sec), space: 8 } } };
      const BP = (kids, o = {}) => P(kids, Object.assign({ after: 40, line: 320 }, box, o));
      const out = [];
      out.push(BP([run(`${L.ex} (${RT.pn(rep, n)})`, { bold: true, color: hex(th.pri), font: HFONT }), run(b.title ? '  ' + b.title : '', { bold: true, color: hex(th.pri), font: HFONT })], { before: 160, keepNext: true }));
      if (b.text) out.push(BP(runsFrom(b.text, {}, sid), { keepNext: true }));
      const list = (arr, label, isGiven) => {
        const items = (arr || []).filter((g) => g && g.n);
        if (!items.length) return;
        const kids = [run(label + ': ', { bold: true, color: hex(th.pri), font: HFONT })];
        items.forEach((g, k) => { if (k) kids.push(run('    ')); kids.push(mathRun(isGiven ? RT.givenTex(g) : (g.tex || g.n))); if (g.d) kids.push(run(` (${g.d})`, { size: 24, color: '5B6475' })); });
        out.push(BP(kids, { keepNext: true }));
      };
      list(b.given, L.given, true);
      list(b.find, L.find, false);
      out.push(BP([run(L.sol + ':', { bold: true, color: hex(th.pri), font: HFONT })], { keepNext: true }));
      const eqP = (tex) => new D.Paragraph(Object.assign({ children: [dispEq(tex)], bidirectional: false, alignment: D.AlignmentType.CENTER, spacing: { after: 60, line: 300, lineRule: D.LineRuleType.AUTO } }, box));
      (b.steps || []).forEach((st, k) => {
        if (st.text) {
          RT.liftMath(st.text).forEach((q, qi) => {
            if (q.eq) out.push(eqP(q.eq));
            else out.push(BP([...(qi ? [] : [run(RT.pn(rep, k + 1) + '. ', { bold: true, color: hex(th.sec === '#F6B93B' ? th.acc : th.sec) })]), ...runsFrom(q.t, {}, sid)], { keepNext: true }));
          });
        }
        if (st.tex) out.push(eqP(st.tex));
      });
      const ans = window.CK ? CK.answers(b) : [];
      out.push(BP([run(L.ans + ':', { bold: true, color: hex(th.pri), font: HFONT, hl: !ok }), ...(ok ? [] : [run('   (' + L.unchecked + ')', { size: 22, hl: true, color: '7A5B00' })])], { keepNext: true }));
      if (ans.length) {
        // one result a row: quantity | value
        const cell = (kids, o = {}) => new D.TableCell({ shading: { fill: ok ? 'FFFFFF' : 'FFF8C4', type: D.ShadingType.CLEAR, color: 'auto' }, width: o.w ? { size: o.w, type: D.WidthType.PERCENTAGE } : undefined, children: [new D.Paragraph({ children: kids, bidirectional: o.ltr ? false : bidi, alignment: o.ltr ? D.AlignmentType.LEFT : start, spacing: { after: 20, line: 280, lineRule: D.LineRuleType.AUTO } })] });
        out.push(new D.Table({
          width: { size: 70, type: D.WidthType.PERCENTAGE }, visuallyRightToLeft: bidi, alignment: D.AlignmentType.CENTER,
          rows: ans.map((a) => { const f = (b.find || []).find((q) => q.n === a.n) || {}; return new D.TableRow({ children: [cell([mathRun(MX.fixTex(a.tex)), ...(f.d ? [run('  ' + f.d, { size: 22, color: '5B6475' })] : [])], { w: 60 }), cell([mathRun(`${CK.texNum(a.v)}${a.u ? '\\,' + CK.texUnit(a.u) : ''}`)], { w: 40, ltr: true })] }); }),
        }));
      } else if (b.answer) out.push(BP(runsFrom(b.answer, { hl: !ok }, sid)));
      if (b.note) RT.liftMath(b.note).forEach((q) => out.push(q.eq ? eqP(q.eq) : BP(runsFrom(q.t, {}, sid), { after: 60 })));
      out.push(P([run('')], { after: 120 }));
      return out;
    };

    // ---- booklet blocks: boxes, glossary, concept map, chemical equations, questions
    const BK = RT.isBk(rep);
    const BOXT = { remember: ['تذكّر', 'Remember'], know: ['هل تعلم؟', 'Did you know?'], note: ['ملاحظة', 'Note'], warn: ['انتبه', 'Watch out'] };
    const side = (c, sz) => (en ? { left: { style: D.BorderStyle.SINGLE, size: sz || 24, color: c, space: 8 } } : { right: { style: D.BorderStyle.SINGLE, size: sz || 24, color: c, space: 8 } });
    const chemRuns = (t) => {
      const out = [];
      String(t || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).split(/(\s*\+\s+|\s+\+\s*)/).forEach((term) => {
        if (/^\s*\+\s*$/.test(term)) { out.push(new D.TextRun({ text: ' + ', size: B + 2, font: 'Times New Roman', rightToLeft: false })); return; }
        const m = term.trim().match(/^(\d+(?:\/\d+)?)\s*(.*)$/);
        if (m) out.push(new D.TextRun({ text: m[1], bold: true, size: B + 2, font: 'Times New Roman', color: hex(th.pri), rightToLeft: false }));
        (m ? m[2] : term.trim()).split(/(\((?:s|l|g|aq)\)|\d+)/i).filter(Boolean).forEach((g) => {
          const st = /^\((s|l|g|aq)\)$/i.test(g), dg = /^\d+$/.test(g);
          out.push(new D.TextRun({ text: g, subScript: dg, size: st ? B - 6 : B + 2, font: 'Times New Roman', rightToLeft: false, color: st ? '5B6475' : undefined }));
        });
      });
      return out;
    };
    function bkPara(b, sec) {
      const isTest = sec.kind === 'test';
      if (b.t === 'box') {
        const t = BOXT[b.k] || BOXT.note;
        body.push(P([run(t[en ? 1 : 0] + ': ', { bold: true, color: hex(b.k === 'warn' ? (th.bw ? '333333' : 'C0392B') : th.acc), font: HFONT }), ...runsFrom(b.text, {}, sec.id)], { shading: { fill: hex(th.soft), type: D.ShadingType.CLEAR, color: 'auto' }, border: side(hex(th.acc)), before: 80, after: 160 }));
        return true;
      }
      if (b.t === 'terms') {
        const hd = en ? ['Term', 'المصطلح'] : ['المصطلح', 'English'];
        const rowC = (cells, head) => new D.TableRow({ tableHeader: head, children: cells.map((c, k) => new D.TableCell({ shading: head ? { fill: hex(th.acc), type: D.ShadingType.CLEAR, color: 'auto' } : undefined, children: [new D.Paragraph({ bidirectional: k === 0 ? bidi : false, alignment: k === 0 ? start : D.AlignmentType.LEFT, spacing: { after: 30, line: 280 }, children: [new D.TextRun({ text: c, bold: head, color: head ? 'FFFFFF' : undefined, size: 24, rightToLeft: k === 0 ? bidi : false, font: { ascii: k ? 'Times New Roman' : FONT, hAnsi: k ? 'Times New Roman' : FONT, cs: FONT } })] })] })) });
        body.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, visuallyRightToLeft: bidi, rows: [rowC(hd, true), ...b.rows.map((r) => rowC(r, false))] }));
        body.push(P([run('')], { after: 120 }));
        return true;
      }
      if (b.t === 'def') {
        const ex = b.k === 'ex';
        body.push(P([run((ex ? (en ? 'Example: ' : 'مثال: ') : (en ? 'Q / ' : 'س / ')), { bold: true, color: hex(th.sec), font: HFONT }), ...runsFrom(b.q, { color: 'FFFFFF', bold: true }, sec.id)], { shading: { fill: hex(ex ? (th.bkd ? th.bkd.vi : th.acc) : th.pri), type: D.ShadingType.CLEAR, color: 'auto' }, before: 80, after: 0, keepNext: true }));
        body.push(P([run((ex ? (en ? 'Solution / ' : 'الحل / ') : (en ? 'A / ' : 'ج / ')), { bold: true, color: hex(th.pri), font: HFONT }), ...runsFrom(b.a, {}, sec.id)], { after: 120, indent: en ? { left: 240 } : { right: 240 } }));
        return true;
      }
      if (b.t === 'cards' || b.t === 'law') {
        const list = b.t === 'cards' ? b.items.map((x) => [x.h, x.text]) : b.items.map((x) => [x.h || '', [x.f, x.d].filter(Boolean).join('\n')]);
        if (b.t === 'cards' && b.title) body.push(P([run(b.title, { bold: true, color: 'FFFFFF', font: HFONT })], { align: center, shading: { fill: hex(th.pri), type: D.ShadingType.CLEAR, color: 'auto' }, before: 120, after: 60, keepNext: true }));
        const cell = (x) => new D.TableCell({ children: [
          ...(x[0] ? [new D.Paragraph({ bidirectional: bidi, alignment: D.AlignmentType.CENTER, shading: { fill: hex(th.soft), type: D.ShadingType.CLEAR, color: 'auto' }, children: runsFrom(x[0], { bold: true, color: hex(th.pri), font: HFONT }, sec.id) })] : []),
          ...String(x[1] || '').split(/<br\s*\/?>|\n/).filter((t) => t.trim()).map((t) => new D.Paragraph({ bidirectional: bidi, alignment: D.AlignmentType.CENTER, children: runsFrom(t.trim(), b.t === 'law' ? { bold: true } : {}, sec.id) })),
        ] });
        body.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, visuallyRightToLeft: bidi, rows: [new D.TableRow({ children: list.map(cell) })] }));
        body.push(P([run('')], { after: 100 }));
        return true;
      }
      if (b.t === 'dl') {
        const hd = en ? ['Term', 'Meaning'] : ['المصطلح', 'التعريف'];
        const rowC = (cells, head) => new D.TableRow({ tableHeader: head, children: cells.map((c, k) => new D.TableCell({ shading: head ? { fill: hex(th.pri), type: D.ShadingType.CLEAR, color: 'auto' } : undefined, children: [new D.Paragraph({ bidirectional: bidi, children: head ? [run(c, { bold: true, color: 'FFFFFF', font: HFONT })] : (k === 0 ? [run(c, { bold: true, color: hex(th.pri) })] : runsFrom(c, {}, sec.id)) })] })) });
        body.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, visuallyRightToLeft: bidi, rows: [rowC(hd, true), ...b.items.map((r) => rowC(r, false))] }));
        body.push(P([run('')], { after: 120 }));
        return true;
      }
      if (b.t === 'map') {
        body.push(P([run(b.root, { bold: true, color: 'FFFFFF', font: HFONT })], { align: center, shading: { fill: hex(th.pri), type: D.ShadingType.CLEAR, color: 'auto' }, before: 120, after: 80 }));
        b.branches.forEach((x) => body.push(P([run('◀ ' + x.t + ': ', { bold: true, color: hex(th.acc), font: HFONT }), run(x.items.join('، '))], { after: 60 })));
        body.push(P([run('')], { after: 80 }));
        return true;
      }
      if (b.t === 'chem') {
        const bad = b.check && !b.check.ok;
        body.push(new D.Paragraph({ bidirectional: false, alignment: D.AlignmentType.CENTER, spacing: { before: 100, after: 160 }, shading: { fill: bad ? 'FFF8C4' : hex(th.soft), type: D.ShadingType.CLEAR, color: 'auto' }, children: [...chemRuns(b.lhs), new D.TextRun({ text: b.cond ? `  —(${b.cond})→  ` : '  →  ', size: B, font: 'Times New Roman', rightToLeft: false }), ...chemRuns(b.rhs), ...(bad ? [new D.TextRun({ text: en ? '   [not balanced: check it]' : '   [غير موزونة: راجعها]', size: 20, highlight: 'yellow' })] : [])] }));
        return true;
      }
      if (b.t === 'qa' || b.t === 'qs') {
        const QKT = RT.QK;
        const title = b.t === 'qa' ? (en ? 'Book questions' : 'أسئلة الكتاب وأجوبتها') : (b.title || (QKT[b.k] || QKT.q)[en ? 1 : 0]);
        body.push(P([run(title, { bold: true, color: 'FFFFFF', font: HFONT })], { shading: { fill: hex(b.t === 'qa' ? th.pri : th.acc), type: D.ShadingType.CLEAR, color: 'auto' }, before: 200, after: 100, keepNext: true }));
        b.items.forEach((x, n) => {
          const lv = rep.bx && rep.bx.levels && x.lvl === 2 ? [run(en ? '  ★ Advanced' : '  ★ للمتميزين', { size: 20, bold: true, color: '8A5A00' })] : [];
          body.push(P([run(RT.pn(rep, n + 1) + '. ', { bold: true, color: hex(th.pri) }), ...runsFrom(x.q, {}, sec.id), ...(x.page && b.t === 'qa' ? [run(en ? ` (book p. ${x.page})` : ` (الكتاب ص ${RT.pn(rep, x.page)})`, { size: 20, color: '5B6475' })] : []), ...lv], { after: 40, keepNext: true }));
          if ((x.opts || []).length) body.push(P(x.opts.flatMap((op, k) => [run(`${en ? 'abcdef'[k] : 'أبجدهو'[k]}) `, { bold: true }), ...runsFrom(op, {}, sec.id), run('     ')]), { after: 40, indent: en ? { left: 360 } : { right: 360 } }));
          if (!isTest) body.push(P([run((en ? 'Answer: ' : 'الجواب: '), { bold: true, color: hex(th.acc), font: HFONT }), ...runsFrom(x.a || '', {}, sec.id)], { after: 120, indent: en ? { left: 360 } : { right: 360 } }));
          else if (!['mcq', 'tf', 'fill'].includes(b.k)) body.push(P([run('............................................................................................')], { after: 120, indent: en ? { left: 360 } : { right: 360 } }));
        });
        return true;
      }
      return false;
    }

    // ---- body
    const body = [];
    let figN = 0, tabN = 0, firstBody = true;
    for (let i = 0; i < rep.outline.length; i++) {
      const sec = rep.outline[i];
      if (sec.kind === 'refs') continue;
      if (BK && sec.kind === 'lesson' && RT.isActTitle(sec.title)) continue;
      let lab = RT.secLabel(rep, th, i);
      if (BK && sec.kind === 'lesson') { const li = rep.outline.filter((x) => x.kind === 'lesson' && !RT.isActTitle(x.title)).indexOf(sec); lab = en ? `Lesson ${li + 1}:` : `الدرس ${['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'][li] || RT.pn(rep, li + 1)}:`; }
      chapterAt.push(body.length);
      if (BK && sec.kind === 'lesson' && rep.bx && rep.bx.qr && /^https?:\/\//i.test((rep.videos || {})[sec.id] || '') && ctx.qrImgs && ctx.qrImgs[sec.id]) {
        const qi = ctx.qrImgs[sec.id];
        body.push(P([new D.ImageRun({ type: 'png', data: qi.bytes, transformation: { width: 70, height: 70 } }), run(en ? '  Scan to watch the lesson' : '  امسح وشوف شرح الدرس', { size: 20, color: '5B6475', font: HFONT })], { align: en ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT, after: 0, pageBreakBefore: firstBody || (!!sec.newPage && !PR.right), keepNext: true }));
        firstBody = false;
      }
      body.push(P([run((lab ? lab + ' ' : '') + sec.title, { bold: true, size: BH1, color: hex(th.pri), font: HFONT })], { align: start, heading: D.HeadingLevel.HEADING_1, keepNext: true, after: 160, before: firstBody ? 0 : 240, pageBreakBefore: firstBody || (!!sec.newPage && !PR.right), border: { bottom: { style: D.BorderStyle.SINGLE, size: 10, color: hex(th.acc), space: 4 } } }));
      firstBody = false;
      let blocks = RT.expandBlocks(((rep.sections || {})[sec.id] || {}).blocks || []);
      // a booklet leaves out the book's activities and examples the book does not have, like the PDF
      let orig = blocks;
      if (BK) { orig = RT.bkStrip(rep, blocks); blocks = RT.bkPrep(orig, false); }
      const origOf = new Map(blocks.map((b, j) => [b, orig[j]]));
      let sumH = 0;
      for (const b of blocks) {
        if (BK && b.t === 'h' && sec.kind !== 'lesson' && /^\s*(ملخص|خلاصة|summary)/i.test(b.text) && sumH++ === 0) continue;
        if (b.t === 'h') body.push(P([run(b.text, { bold: true, size: BH2, color: hex(th.acc === '#F6B93B' ? th.sec : th.acc), font: HFONT })], { align: start, heading: D.HeadingLevel.HEADING_2, keepNext: true, before: 160, after: 80 }));
        else if (b.t === 'p') {
          if (RT.isTechR(rep)) RT.liftMath(b.text, 30).forEach((q) => body.push(q.eq ? LTRP([dispEq(q.eq)]) : P(runsFrom(q.t, {}, sec.id))));
          else body.push(P(runsFrom(b.text, {}, sec.id)));
        }
        else if (BK && bkPara(b, sec)) { /* booklet block */ }
        else if (b.t === 'ph') body.push(P([run((en ? 'To be written by the student: ' : 'يكتبها الطالب: '), { bold: true, color: '7A5B00' }), ...runsFrom(b.text, {}, sec.id)], { shading: { fill: 'FFF8D6', type: D.ShadingType.CLEAR, color: 'auto' }, border: { top: { style: D.BorderStyle.DASHED, size: 8, color: 'E0B400', space: 4 }, bottom: { style: D.BorderStyle.DASHED, size: 8, color: 'E0B400', space: 4 }, left: { style: D.BorderStyle.DASHED, size: 8, color: 'E0B400', space: 4 }, right: { style: D.BorderStyle.DASHED, size: 8, color: 'E0B400', space: 4 } } }));
        else if (b.t === 'eq') body.push(...eqParas(b, (ix.eqb.get(origOf.get(b) || b) || 1)));
        else if (b.t === 'prob') body.push(...probParas(b, (ix.prob.get(origOf.get(b) || b) || 1), sec.id));
        else if (b.t === 'ul' || b.t === 'ol') {
          (b.items || []).forEach((it, k) => body.push(P([run(b.t === 'ol' ? RT.pn(rep, k + 1) + '. ' : '• ', { bold: true, color: hex(th.sec === '#F6B93B' ? th.acc : th.sec) }), ...runsFrom(it, {}, sec.id)], { after: 60, indent: en ? { left: 360 } : { right: 360 } })));
          body.push(P([run('')], { after: 40 }));
        } else if (b.t === 'table') {
          tabN++;
          const head = new D.TableRow({ tableHeader: true, children: (b.head || []).map((h) => new D.TableCell({ shading: { fill: hex(th.pri), type: D.ShadingType.CLEAR, color: 'auto' }, children: [P(runsFrom(h, { bold: true, color: 'FFFFFF', size: 24, font: HFONT }), { align: center, after: 40, line: 280 })] })) });
          const rows = (b.rows || []).map((r, ri) => new D.TableRow({ children: r.map((c) => new D.TableCell({ shading: ri % 2 ? { fill: hex(th.soft), type: D.ShadingType.CLEAR, color: 'auto' } : undefined, children: [P(runsFrom(c, { size: 24 }), { align: start, after: 40, line: 280 })] })) }));
          body.push(new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, visuallyRightToLeft: bidi, rows: [head, ...rows] }));
          body.push(P([run(`${L.tab} (${RT.pn(rep, tabN)}): ${b.caption || ''}`, { size: 22, color: '5B6475', font: HFONT })], { align: center, after: 200 }));
        } else if (b.t === 'fig') {
          const im = ctx.figImgs && ctx.figImgs.get(b);
          if (!im) continue;
          figN++;
          const maxW = 560, maxH = 360;
          const s = Math.min(maxW / im.w, maxH / im.h);
          body.push(P([new D.ImageRun({ type: im.type, data: im.bytes, transformation: { width: Math.round(im.w * s), height: Math.round(im.h * s) } })], { align: center, after: 40, keepNext: true }));
          body.push(P([run(`${L.fig} (${RT.pn(rep, figN)}): `, { size: 22, color: '5B6475', font: HFONT }), ...runsFrom(`${b.caption || ''}${b.credit ? ' — ' + b.credit : ''}`, { size: 22, color: '5B6475', font: HFONT }, sec.id)], { align: center, after: 200 }));
        }
      }
    }
    // references
    const refs = RT.referencesList(rep);
    if (refs.length) {
      const refTitle = (rep.outline.find((s) => s.kind === 'refs') || {}).title || L.refs;
      chapterAt.push(body.length);
      body.push(P([run(refTitle, { bold: true, size: BH1, color: hex(th.pri), font: HFONT })], { align: start, heading: D.HeadingLevel.HEADING_1, keepNext: true, before: 240, after: 160, pageBreakBefore: !(PR.right && chapterAt.length > 1), border: { bottom: { style: D.BorderStyle.SINGLE, size: 10, color: hex(th.acc), space: 4 } } }));
      refs.forEach((s) => {
        const latin = RT.isLatin(s.apa);
        const rtl = !latin;
        body.push(new D.Paragraph({
          bidirectional: rtl, alignment: rtl ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT, spacing: { after: 120, line: 300 },
          indent: rtl ? { right: 567, hanging: 567 } : { left: 567, hanging: 567 },
          children: [new D.TextRun({ text: `[${latin ? s.n : RT.pn(rep, s.n)}]  `, rightToLeft: rtl, bold: true, color: hex(th.pri), size: 26, font: { ascii: HFONT, hAnsi: HFONT, cs: HFONT }, sizeComplexScript: 26 }), ...RT.segments(RT.refText(RT.refFull(s))).filter((g) => g.t).map((g) => new D.TextRun({ text: g.t, italics: g.i && !/[\u0600-\u06FF]/.test(g.t), bold: g.b || (g.i && /[\u0600-\u06FF]/.test(g.t)), subScript: g.sub, rightToLeft: rtl && !/^https?:/.test(g.t), size: 26, font: { ascii: latin ? 'Times New Roman' : FONT, hAnsi: latin ? 'Times New Roman' : FONT, cs: FONT }, sizeComplexScript: 26, highlight: s.verified ? undefined : 'yellow' }))],
        }));
      });
    }

    // a chapter on a right-hand page: each chapter in its own section that opens on an odd page
    function secList() {
      const hp = { headers: { default: header, first: new D.Header({ children: [new D.Paragraph({ children: [] })] }) }, footers: { default: footer, first: new D.Footer({ children: [new D.Paragraph({ children: [] })] }) } };
      const lead = [...cover, ...front, ...toc, ...lof];
      if (!PR.right || chapterAt.length < 2) return [Object.assign({ properties: { page, titlePage: true }, children: [...lead, ...body] }, hp)];
      const out = [Object.assign({ properties: { page, titlePage: true }, children: [...lead, ...body.slice(0, chapterAt[1])] }, hp)];
      for (let k = 1; k < chapterAt.length; k++) {
        const part = body.slice(chapterAt[k], chapterAt[k + 1] || body.length);
        out.push({ properties: { page, type: D.SectionType.ODD_PAGE }, headers: { default: header }, footers: { default: footer }, children: part });
      }
      return out;
    }
    if (ex.abstractEn && ex.abstractEn.on && String(ex.abstractEn.text || '').trim()) {
      body.push(new D.Paragraph({ alignment: D.AlignmentType.CENTER, pageBreakBefore: true, spacing: { after: 300 }, children: [new D.TextRun({ text: 'Abstract', bold: true, size: BH1, color: hex(th.pri), font: 'Times New Roman' })] }));
      String(ex.abstractEn.text).split(/\n+/).filter((x) => x.trim()).forEach((x) => body.push(new D.Paragraph({ alignment: D.AlignmentType.JUSTIFIED, spacing: { after: 160, line: LINE }, children: [new D.TextRun({ text: x.trim(), size: B, font: 'Times New Roman' })] })));
      if (ex.abstractEn.keywords) body.push(new D.Paragraph({ children: [new D.TextRun({ text: 'Keywords: ', bold: true, size: B, font: 'Times New Roman' }), new D.TextRun({ text: ex.abstractEn.keywords, size: B, font: 'Times New Roman' })] }));
    }
    if (BK0 && rep.bx && rep.bx.advert) {
      const ad = rep.ad || {};
      body.push(P([run(RT.teacherLine(rep), { bold: true, size: 48, color: hex(th.pri), font: HFONT })], { align: center, pageBreakBefore: true, before: 1600, after: 80 }));
      body.push(P([run([m.subject, m.stage].filter(Boolean).join(' · '), { bold: true, size: 30, color: hex(th.acc), font: HFONT })], { align: center, after: 400 }));
      [[en ? 'Phone' : 'الهاتف', m.phone], [en ? 'Page' : 'الصفحة', m.page], [en ? 'Private lessons' : 'مواعيد الدروس الخصوصية', ad.times], [en ? 'Where' : 'المكان', ad.place]].filter((x) => String(x[1] || '').trim()).forEach(([k, v]) => body.push(P([run(k + ': ', { bold: true, color: '5B6475', font: HFONT }), run(v, { bold: true, ltr: /^[\d\s+()-]+$/.test(String(v)) })], { align: center, after: 160, shading: { fill: hex(th.soft), type: D.ShadingType.CLEAR, color: 'auto' } })));
      if (ad.note) body.push(P([run(ad.note, { bold: true, color: hex(th.pri) })], { align: center, before: 200 }));
    }
    const pnRun = () => new D.TextRun({ children: [D.PageNumber.CURRENT], bold: true, size: 24, color: hex(th.pri), font: HFONT });
    const endAlign = en ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT;
    const footer = new D.Footer({ children: [new D.Paragraph({ alignment: PR.pnum === 'bs' ? endAlign : center, bidirectional: bidi, children: PR.pnum === 'ts' ? [] : [pnRun()] })] });
    const sameT = (a, b) => a && b && String(a).replace(/[أإآ]/g, 'ا').replace(/\s+/g, '') === String(b).replace(/[أإآ]/g, 'ا').replace(/\s+/g, '');
    const hdCourse = m.course && !sameT(m.course, rep.title) ? m.course : (m.department && !sameT(m.department, rep.title) ? m.department : '');
    const header = new D.Header({ children: [new D.Paragraph({ bidirectional: bidi, alignment: start, tabStops: [{ type: D.TabStopType.RIGHT, position: D.TabStopPosition.MAX }], border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: hex(th.acc), space: 4 } }, children: [run(BK0 ? [RT.teacherLine(rep), [m.subject, m.stage].filter(Boolean).join(' · ')].filter(Boolean).join('  |  ') : (hdCourse ? hdCourse + '  |  ' : '') + rep.title, { size: 18, color: '5B6475', font: HFONT, bold: BK0 }), ...(PR.pnum === 'ts' ? [new D.TextRun({ children: [new D.Tab()], rightToLeft: bidi }), pnRun()] : [])] })] });
    const mgT = PR.margin ? Math.round(PR.margin * 567) : null;
    const framed = !BK0 && (th.frame === 'border' || th.frame === 'doubleborder' || th.frame === 'ornate');
    const pbStyle = th.frame === 'doubleborder' ? D.BorderStyle.DOUBLE : D.BorderStyle.SINGLE;
    const pageBorders = framed ? {
      pageBorders: {
        display: D.PageBorderDisplay.NOT_FIRST_PAGE,
        offsetFrom: D.PageBorderOffsetFrom.PAGE,
        top: { style: pbStyle, size: 8, color: hex(th.pri), space: 18 },
        bottom: { style: pbStyle, size: 8, color: hex(th.pri), space: 18 },
        left: { style: pbStyle, size: 8, color: hex(th.pri), space: 18 },
        right: { style: pbStyle, size: 8, color: hex(th.pri), space: 18 },
      },
    } : {};
    const page = Object.assign({ size: BKA5 ? { width: 8391, height: 11906 } : { width: 11906, height: 16838 }, margin: Object.assign(mgT ? { top: mgT, bottom: mgT, left: mgT, right: mgT, header: 567, footer: 567 } : BKA5 ? { top: 1000, bottom: 1000, left: 850, right: 850, header: 450, footer: 450 } : { top: 1418, bottom: 1418, left: 1300, right: 1300, header: 567, footer: 567 }, PR.bind ? { gutter: Math.round(PR.bind * 567) } : {}) }, pageBorders);
    const doc = new D.Document({
      creator: 'رتّبلي', title: rep.title, description: rep.title,
      styles: { default: { document: { run: { font: FONT, size: B }, paragraph: { spacing: { line: LINE } } } } },
      sections: secList(),
      footnotes,
    });
    let blob = await D.Packer.toBlob(doc);
    // both-sides printing: mirrored margins (and the binding edge on the right for Arabic)
    if ((PR.duplex || (PR.bind && !en)) && (await load('lib/pptxgen.bundle.js'), window.JSZip)) {
      try {
        const zip = await window.JSZip.loadAsync(blob);
        if (PR.duplex) { let st = await zip.file('word/settings.xml').async('string'); if (!/w:mirrorMargins/.test(st)) st = st.replace(/(<w:settings[^>]*>)/, '$1<w:mirrorMargins/>'); zip.file('word/settings.xml', st); }
        if (PR.bind && !en) { let dx = await zip.file('word/document.xml').async('string'); dx = dx.replace(/<w:sectPr([^>]*)>/g, '<w:sectPr$1><w:rtlGutter/>').replace(/(<w:rtlGutter\/>)([\s\S]*?)<\/w:sectPr>/g, (m0, g, rest) => rest + g + '</w:sectPr>'); zip.file('word/document.xml', dx); }
        blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      } catch (e) { /* keep the plain file */ }
    }
    return blob;
  }
  function noBorders(D) { const n = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' }; return { top: n, bottom: n, left: n, right: n }; }

  /* ---------- PowerPoint ---------- */
  async function slides(rep, ctx) {
    ctx = ctx || {};
    await load('lib/pptxgen.bundle.js');
    const pptx = new window.PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
    const SW = 13.333, SH = 7.5;
    const en = rep.lang === 'en';
    pptx.rtlMode = !en;
    const th = ctx.theme || RT.themeOf(rep);
    const L = RT.labels(rep.lang);
    const F = en ? 'Inter' : 'IBM Plex Sans Arabic';
    const FH = en ? 'Inter' : 'Cairo';
    const isDark = rep.slides && rep.slides.dark != null ? !!rep.slides.dark : !!th.darkSlide;
    const P = hex(th.pri), A = hex(th.acc), S2 = hex(th.sec), SOFT = hex(th.soft);
    const BG = isDark ? '0F172A' : 'FFFFFF';
    const CARD = isDark ? '1E293B' : SOFT;
    const INK = isDark ? 'F1F5F9' : '1F2430';
    const MUT = isDark ? '94A3B8' : '5B6475';
    const DIV = isDark ? '334155' : 'D9DCE3';
    const FIGBG = isDark ? 'FFFFFF' : SOFT;
    const align = en ? 'left' : 'right';
    const m = rep.meta || {};
    const sameHd = (a, b) => a && b && String(a).replace(/[أإآ]/g, 'ا').replace(/\s+/g, '') === String(b).replace(/[أإآ]/g, 'ا').replace(/\s+/g, '');
    const ftCourse = m.course && !sameHd(m.course, rep.title) ? m.course : (m.department && !sameHd(m.department, rep.title) ? m.department : '');
    const X = (x, w) => (en ? x : SW - x - w); // mirror for Arabic
    const t = (o) => Object.assign({ fontFace: (o && o.bold && (o.fontSize || 0) >= 18) ? FH : F, rtlMode: !en, align, valign: 'top', color: INK, margin: 0.05 }, o);
    const tech = RT.isTechR(rep);
    const SUBN = '₀₁₂₃₄₅₆₇₈₉';
    const strip = (s) => { let x = RT.plain(String(s || '').replace(/\s*\[\[[^\]]+\]\]/g, '')).replace(/\s+/g, ' ').trim(); if (tech) x = x.replace(/(?<![A-Za-z0-9_])([RIVPEZXLCQ])(\d{1,2})(?![A-Za-z0-9])/g, (m, l, d) => l + d.replace(/\d/g, (c) => SUBN[c])); return x; };
    const short = (s, n) => { s = strip(s); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; };
    const num = (n) => RT.pn(rep, n);
    let anim = 0; const AN = () => 'anim' + (++anim); // shapes that fade in one after the other
    const push = new Set(); // slides that open a new part
    // specialty decorative motif for cover & closing slides
    const drawMotif = (sl) => {
      const mt = th.motif || '';
      if (mt === 'chem') {
        [[0.4, 1.3, 1.1], [1.25, 1.85, 0.9], [SW - 1.6, 4.9, 1.2], [SW - 2.4, 5.6, 0.85]].forEach(([hx, hy, sz]) => {
          sl.addShape(pptx.ShapeType.hexagon, { x: hx, y: hy, w: sz, h: sz * 0.92, fill: { color: A, transparency: 82 }, line: { color: A, width: 1.5, transparency: 40 } });
        });
      } else if (mt === 'eng' || mt === 'phys') {
        for (let k = 0; k < 4; k++) {
          sl.addShape(pptx.ShapeType.rect, { x: 0.4 + k * 0.25, y: 0.3, w: 0.02, h: 6.6, fill: { color: A, transparency: 78 }, line: { color: A, width: 0, transparency: 100 } });
        }
        sl.addShape(pptx.ShapeType.rect, { x: SW - 2.6, y: 0.4, w: 2.2, h: 2.2, fill: { color: S2, transparency: 86 }, line: { color: A, width: 1.5, transparency: 45 } });
      } else if (mt === 'code') {
        sl.addShape(pptx.ShapeType.roundRect, { x: 0.45, y: 0.35, w: 1.5, h: 0.28, fill: { color: A, transparency: 75 }, line: { color: A, width: 0, transparency: 100 }, rectRadius: 0.14 });
        sl.addShape(pptx.ShapeType.roundRect, { x: 0.45, y: 0.78, w: 0.95, h: 0.16, fill: { color: S2, transparency: 65 }, line: { color: S2, width: 0, transparency: 100 }, rectRadius: 0.08 });
        sl.addShape(pptx.ShapeType.roundRect, { x: SW - 2.1, y: 6.1, w: 1.65, h: 0.24, fill: { color: A, transparency: 75 }, line: { color: A, width: 0, transparency: 100 }, rectRadius: 0.12 });
      } else if (mt === 'fem') {
        sl.addShape(pptx.ShapeType.ellipse, { x: X(-1.2, 4.2), y: -1.4, w: 4.2, h: 4.2, fill: { color: A, transparency: 65 }, line: { color: 'FFFFFF', width: 1.5, transparency: 55 } });
        sl.addShape(pptx.ShapeType.ellipse, { x: X(SW - 2.4, 3.6), y: 4.6, w: 3.6, h: 3.6, fill: { color: S2, transparency: 70 }, line: { color: 'FFFFFF', width: 1.5, transparency: 55 } });
        sl.addShape(pptx.ShapeType.ellipse, { x: X(1.6, 0.42), y: 2.1, w: 0.42, h: 0.42, fill: { color: 'FFFFFF', transparency: 70 }, line: { color: 'FFFFFF', width: 0, transparency: 100 } });
      } else if (mt === 'med' || mt === 'bio') {
        sl.addShape(pptx.ShapeType.roundRect, { x: 0.55, y: 1.85, w: 0.85, h: 0.25, fill: { color: A, transparency: 55 }, line: { color: A, width: 0, transparency: 100 }, rectRadius: 0.08 });
        sl.addShape(pptx.ShapeType.roundRect, { x: 0.85, y: 1.55, w: 0.25, h: 0.85, fill: { color: A, transparency: 55 }, line: { color: A, width: 0, transparency: 100 }, rectRadius: 0.08 });
        sl.addShape(pptx.ShapeType.ellipse, { x: SW - 2.2, y: 5.0, w: 3.0, h: 3.0, fill: { color: S2, transparency: 72 }, line: { color: A, width: 1.5, transparency: 55 } });
      } else if (mt === 'hum') {
        sl.addShape(pptx.ShapeType.rect, { x: 0.35, y: 0.3, w: SW - 0.7, h: SH - 0.8, fill: { color: P, transparency: 100 }, line: { color: A, width: 2, transparency: 35 } });
        sl.addShape(pptx.ShapeType.rect, { x: 0.47, y: 0.42, w: SW - 0.94, h: SH - 1.04, fill: { color: P, transparency: 100 }, line: { color: A, width: 0.8, transparency: 55 } });
      } else {
        sl.addShape(pptx.ShapeType.ellipse, { x: X(-1.6, 4.6), y: -1.9, w: 4.6, h: 4.6, fill: { color: A, transparency: 70 }, line: { color: A, width: 0, transparency: 100 } });
        sl.addShape(pptx.ShapeType.ellipse, { x: X(SW - 2.2, 3.2), y: 5.2, w: 3.2, h: 3.2, fill: { color: S2, transparency: 75 }, line: { color: S2, width: 0, transparency: 100 } });
      }
    };
    // font size so that the text fits the box
    const fit = (texts, w, h, max, min, gap) => {
      for (let fs = max; fs > min; fs--) {
        const cpl = Math.max(8, Math.floor((w * 72) / (fs * (en ? 0.52 : 0.5))));
        const lines = texts.reduce((n, x) => n + Math.max(1, Math.ceil(String(x).length / cpl)), 0);
        const hh = (lines * fs * 1.25 + texts.length * (gap || 0)) / 72;
        if (hh <= h) return fs;
      }
      return min;
    };
    let slideNo = 0;
    let made = null; // slides made for one planned slide, to give them its speaker notes
    const newSlide = (bg, isPush) => { const sl = pptx.addSlide(); sl.background = { color: bg || BG }; slideNo++; if (isPush) push.add(slideNo); if (made) made.push(sl); return sl; };
    const footer = (sl, panel) => {
      if (!panel) {
        sl.addShape(pptx.ShapeType.rect, { x: 0.5, y: 7.02, w: SW - 1, h: 0.015, fill: { color: DIV }, line: { color: DIV, width: 0 } });
        sl.addText(short((ftCourse ? ftCourse + '  |  ' : '') + rep.title, 80), t({ x: X(0.5, 9), y: 7.07, w: 9, h: 0.32, fontSize: 11, color: MUT }));
      }
      sl.addText(num(slideNo), t({ x: X(SW - 1.3, 0.8), y: 7.05, w: 0.8, h: 0.34, fontSize: 12, bold: true, color: isDark ? A : P, align: 'center' }));
    };
    const titleBar = (sl, text, no) => {
      const fs = text.length > 70 ? 22 : text.length > 45 ? 25 : 29;
      sl.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: SW, h: 1.15, fill: { color: P }, line: { color: P, width: 0 } });
      sl.addShape(pptx.ShapeType.rect, { x: 0, y: 1.15, w: SW, h: 0.07, fill: { color: A }, line: { color: A, width: 0 } });
      if (no) {
        sl.addShape(pptx.ShapeType.ellipse, { x: X(0.45, 0.78), y: 0.19, w: 0.78, h: 0.78, fill: { color: A }, line: { color: 'FFFFFF', width: 1.5 } });
        sl.addText(no, t({ x: X(0.45, 0.78), y: 0.19, w: 0.78, h: 0.78, fontSize: 22, bold: true, color: P, align: 'center', valign: 'middle', margin: 0 }));
      }
      sl.addText(text, t({ x: X(no ? 1.45 : 0.6, SW - (no ? 2.05 : 1.2)), y: 0.12, w: SW - (no ? 2.05 : 1.2), h: 0.92, fontSize: fs, bold: true, color: 'FFFFFF', valign: 'middle' }));
    };
    const bulletList = (sl, items, box, max, min) => {
      const fs = fit(items, box.w - 0.5, box.h, max, min, 10);
      sl.addText(items.map((b) => ({ text: b, options: { bullet: { code: '25A0', indent: fs * 0.9 }, breakLine: true, paraSpaceAfter: Math.round(fs * 0.55) } })), t({ x: box.x, y: box.y, w: box.w, h: box.h, fontSize: fs, color: INK, valign: 'middle', objectName: AN(), lineSpacingMultiple: 1.08 }));
    };
    const imgFit = (im, w, h) => { const s = Math.min(w / im.w, h / im.h); return { w: im.w * s, h: im.h * s }; };

    /* ----- 1. cover ----- */
    let s = newSlide(P);
    drawMotif(s);
    s.addShape(pptx.ShapeType.rect, { x: 0, y: 7.2, w: SW, h: 0.3, fill: { color: A }, line: { color: A, width: 0 } });
    const logos = ctx.logoImgs || {};
    const logo = (im, x) => { if (!im) return; const d = imgFit(im, 1.5, 1.15); s.addShape(pptx.ShapeType.roundRect, { x: x - 0.12, y: 0.28, w: d.w + 0.24, h: d.h + 0.24, fill: { color: 'FFFFFF' }, line: { color: 'FFFFFF', width: 0 }, rectRadius: 0.12 }); s.addImage({ data: im.dataURL, x, y: 0.4, w: d.w, h: d.h }); };
    if (logos.uni) logo(logos.uni, en ? 0.6 : SW - 0.6 - imgFit(logos.uni, 1.5, 1.15).w);
    if (logos.dept) logo(logos.dept, en ? SW - 0.6 - imgFit(logos.dept, 1.5, 1.15).w : 0.6);
    const inst = [m.university, m.college].filter((x) => String(x || '').trim()).map((x) => x.trim()).join('\n');
    if (inst) s.addText(inst, t({ x: 2.4, y: 0.35, w: SW - 4.8, h: 1.2, align: 'center', valign: 'middle', fontSize: 19, bold: true, color: 'FFFFFF' }));
    const info = [[L.student, m.student], [L.dept, m.department], [L.stage, m.stage], [L.year, m.year]].filter((r) => String(r[1] || '').trim());
    const sup = String(m.instructor || '').trim();
    const hasCard = info.length || sup;
    const ty = hasCard ? 1.75 : 2.2;
    s.addText(RT.kindOf(rep), t({ x: 1.5, y: ty, w: SW - 3, h: 0.5, align: 'center', fontSize: 18, bold: true, color: A }));
    const tfs = rep.title.length > 70 ? 30 : rep.title.length > 40 ? 36 : 42;
    s.addText(rep.title, t({ x: 1.2, y: ty + 0.5, w: SW - 2.4, h: 1.7, align: 'center', valign: 'middle', fontSize: tfs, bold: true, color: 'FFFFFF' }));
    if (String(m.course || '').trim()) s.addText(`${L.course}: ${m.course.trim()}`, t({ x: 1.5, y: ty + 2.2, w: SW - 3, h: 0.45, align: 'center', fontSize: 17, color: 'E8ECF4' }));
    if (hasCard) {
      const cy = 4.75, ch = 2.15;
      s.addShape(pptx.ShapeType.roundRect, { x: 1.9, y: cy, w: SW - 3.8, h: ch, fill: { color: isDark ? '1E293B' : 'FFFFFF' }, line: { color: isDark ? A : 'FFFFFF', width: isDark ? 1.2 : 0 }, rectRadius: 0.15, shadow: { type: 'outer', blur: 6, offset: 2, angle: 90, color: '000000', opacity: 0.25 } });
      const colW = (SW - 4.4) / 2;
      info.forEach((r, k) => {
        const col = k % 2, row = Math.floor(k / 2);
        s.addText([{ text: r[0] + ': ', options: { color: isDark ? '94A3B8' : '5B6475', bold: true } }, { text: r[1].trim(), options: { color: isDark ? 'F8FAFC' : '1F2430', bold: true } }], t({ x: X(2.2 + col * colW, colW), y: cy + 0.2 + row * 0.5, w: colW, h: 0.45, fontSize: 16, valign: 'middle' }));
      });
      if (sup) {
        const sy = cy + 0.25 + Math.ceil(info.length / 2) * 0.5;
        s.addText([{ text: L.instructor + '\n', options: { color: isDark ? '94A3B8' : '5B6475', bold: true, fontSize: 15 } }, { text: sup, options: { color: isDark ? A : P, bold: true, fontSize: 22 } }], t({ x: 2.2, y: sy, w: SW - 4.4, h: cy + ch - sy - 0.1, align: 'center', valign: 'middle' }));
      }
    }

    /* ----- 2. contents ----- */
    const secs = rep.outline.filter((x) => x.kind !== 'refs');
    s = newSlide(BG, true);
    titleBar(s, L.toc);
    {
      const two = secs.length > 5, cols = two ? 2 : 1, rows = Math.ceil(secs.length / cols);
      const top = 1.6, avail = 5.25, gap = 0.16, rh = Math.min(1.05, (avail - gap * (rows - 1)) / rows);
      const cw = two ? 5.8 : 9.5, x0 = two ? 0.6 : (SW - cw) / 2;
      secs.forEach((sec, k) => {
        const col = two ? Math.floor(k / rows) : 0, row = two ? k % rows : k;
        const x = X(x0 + col * (cw + 0.53), cw), y = top + row * (rh + gap);
        const nm = AN();
        s.addShape(pptx.ShapeType.roundRect, { x, y, w: cw, h: rh, fill: { color: CARD }, line: { color: isDark ? DIV : CARD, width: isDark ? 1 : 0 }, rectRadius: 0.1, objectName: nm });
        const d = Math.min(0.62, rh - 0.18);
        s.addShape(pptx.ShapeType.ellipse, { x: en ? x + 0.15 : x + cw - 0.15 - d, y: y + (rh - d) / 2, w: d, h: d, fill: { color: isDark ? A : P }, line: { color: isDark ? A : P, width: 0 }, objectName: AN() });
        s.addText(num(k + 1), t({ x: en ? x + 0.15 : x + cw - 0.15 - d, y: y + (rh - d) / 2, w: d, h: d, fontSize: 16, bold: true, color: isDark ? P : 'FFFFFF', align: 'center', valign: 'middle', margin: 0, objectName: AN() }));
        const fs = fit([sec.title], cw - d - 0.55, rh - 0.1, 20, 12, 0);
        s.addText(sec.title, t({ x: en ? x + d + 0.35 : x + 0.2, y, w: cw - d - 0.55, h: rh, fontSize: fs, bold: true, color: INK, valign: 'middle', objectName: AN() }));
      });
    }

    /* ----- 3. sections ----- */
    const ix = RT.eqIndex(rep);
    const layouts = ['panel', 'cards', 'steps'];
    let lay = 0;
    const eqPic = (tex) => ctx.eqPics && ctx.eqPics.get(tex);
    // one equation with its number and "where" line, inside a box
    const eqBox = (sl, b, box) => {
      const im = eqPic(b.tex); if (!im) return;
      sl.addShape(pptx.ShapeType.roundRect, { x: box.x, y: box.y, w: box.w, h: box.h, fill: { color: FIGBG }, line: { color: isDark ? A : FIGBG, width: isDark ? 1.2 : 0 }, rectRadius: 0.1, objectName: AN() });
      const hasW = (b.where || []).length;
      const wText = hasW ? L.where + ': ' + b.where.map((wv) => `${MX.texPlain(wv.tex)}: ${strip(wv.d)}${wv.u ? ' (' + CK.normUnit(wv.u) + ')' : ''}`).join(en ? ';  ' : '؛  ') : '';
      const wH = hasW ? Math.min(box.h * 0.42, 1.1) : 0;
      const iy = box.y + 0.12, ih = box.h - 0.24 - wH - (hasW ? 0.08 : 0), iw = box.w - 1.4;
      const nat = { w: im.w / 96 * 1.45, h: im.h / 96 * 1.45 };
      const sc = Math.min(1, iw / nat.w, ih / nat.h);
      const w = nat.w * sc, h = nat.h * sc;
      sl.addImage({ data: im.dataURL, x: box.x + (box.w - w) / 2, y: iy + (ih - h) / 2, w, h, objectName: AN() });
      sl.addText(`(${num(ix.eqb.get(b))})`, t({ x: en ? box.x + box.w - 0.95 : box.x + 0.15, y: box.y + 0.08, w: 0.8, h: 0.45, fontSize: 16, bold: true, color: P, align: 'center' }));
      if (hasW) sl.addText(wText, t({ x: box.x + 0.3, y: box.y + box.h - wH - 0.08, w: box.w - 0.6, h: wH, fontSize: fit([wText], box.w - 0.6, wH, 15, 9, 0), color: '5B6475', align: 'center', valign: 'middle', objectName: AN() }));
    };
    // worked examples: statement, data and answer on one side; the solution steps, all at one size, on the other
    const probSlides = async (b, no) => {
        const ok = RT.probOK(b);
        const exTitle = `${L.ex} (${num(ix.prob.get(b))})${b.title ? ': ' + strip(b.title) : ''}`;
        const lw = 5.2, rx = 0.55 + lw + 0.3, rw = SW - rx - 0.55;
        const ans = window.CK ? CK.answers(b) : [];
        const aims = [];
        for (const a of ans) { try { const im = await MX.png(`${MX.fixTex(a.tex)} = ${CK.texNum(a.v)}${a.u ? '\\,' + CK.texUnit(a.u) : ''}`, false, 26); if (im) aims.push(im); } catch (e) { /* skip */ } }
        const allSteps = (b.steps || []).map((x) => x.tex).filter((x) => x && eqPic(x));
        const per = 5;
        const pages = Math.max(1, Math.ceil(allSteps.length / per));
        for (let pg = 0; pg < pages; pg++) {
          const lastPg = pg === pages - 1;
          s = newSlide(BG); titleBar(s, exTitle + (pg ? (en ? ' (continued)' : ' (تكملة)') : ''), no);
          // left column
          s.addShape(pptx.ShapeType.roundRect, { x: X(0.55, lw), y: 1.5, w: lw, h: 5.35, fill: { color: CARD }, line: { color: isDark ? DIV : CARD, width: isDark ? 1 : 0 }, rectRadius: 0.1 });
          const cols = aims.length > 4 ? 2 : 1, nrow = Math.ceil(aims.length / cols), rowH = 0.42;
          const ah = lastPg ? Math.max(0.8, 0.55 + nrow * rowH + (ok ? 0.05 : 0.32)) : 0;
          const ay = 6.75 - ah;
          const stmt = short(b.text, pg ? 200 : 460);
          const giv = (b.given || []).filter((g) => g && g.n).map((g) => MX.texPlain(RT.givenTex(g)));
          const th0 = (lastPg ? ay - 0.15 : 6.75) - 1.65;
          const sfs = fit([stmt, giv.join('  ')], lw - 0.4, th0, 18, 10, 12);
          s.addText([{ text: stmt + '\n', options: { breakLine: true } }, { text: L.given + ': ', options: { bold: true, color: isDark ? A : P } }, { text: giv.join('   '), options: { rtlMode: false } }], t({ x: X(0.75, lw - 0.4), y: 1.62, w: lw - 0.4, h: th0, fontSize: sfs, color: INK, paraSpaceAfter: 8, objectName: AN() }));
          if (lastPg) {
            const bx = X(0.7, lw - 0.3), bw = lw - 0.3;
            s.addShape(pptx.ShapeType.roundRect, { x: bx, y: ay, w: bw, h: ah, fill: { color: ok ? 'FFFFFF' : 'FFF176' }, line: { color: ok ? P : 'E0B400', width: 2 }, rectRadius: 0.1, objectName: AN() });
            s.addText(L.ans + ':', t({ x: bx + 0.2, y: ay + 0.06, w: bw - 0.4, h: 0.42, fontSize: 16, bold: true, color: P, valign: 'middle' }));
            const colW = (bw - 0.4) / cols;
            const asc = Math.min(...aims.map((im) => Math.min(1, (colW - 0.15) / (im.w / 96 * 1.15), (rowH - 0.06) / (im.h / 96 * 1.15))), 1);
            aims.forEach((im, k) => {
              const c = Math.floor(k / nrow), r = k % nrow;
              const w = im.w / 96 * 1.15 * asc, h = im.h / 96 * 1.15 * asc;
              const cx = en ? bx + 0.2 + c * colW : bx + bw - 0.2 - (c + 1) * colW;
              s.addImage({ data: im.dataURL, x: en ? cx : cx + colW - w, y: ay + 0.5 + r * rowH + (rowH - h) / 2, w, h, objectName: AN() });
            });
            if (!aims.length) s.addText(strip(b.answer || ''), t({ x: bx + 0.2, y: ay + 0.5, w: bw - 0.4, h: ah - 0.55, fontSize: 16, color: '1F2430', valign: 'middle' }));
            if (!ok) s.addText(L.unchecked, t({ x: bx + 0.2, y: ay + ah - 0.34, w: bw - 0.4, h: 0.3, fontSize: 11, color: '5C4500', align: 'center' }));
          }
          // right column: this page's steps, on a crisp light plate in dark mode so black math PNGs read clearly
          if (isDark) s.addShape(pptx.ShapeType.roundRect, { x: X(rx, rw), y: 1.5, w: rw, h: 5.35, fill: { color: 'FFFFFF' }, line: { color: A, width: 1.2 }, rectRadius: 0.1 });
          const steps = allSteps.slice(pg * per, pg * per + per);
          const shh = 5.25 / Math.max(3, steps.length);
          const nat = steps.map((tex) => { const im = eqPic(tex); return { im, w: im.w / 96 * 1.3, h: im.h / 96 * 1.3 }; });
          const sc = Math.min(1, ...nat.map((q) => Math.min((rw - 0.2) / q.w, (shh - 0.1) / q.h)));
          const used = nat.reduce((h, q) => h + q.h * sc + 0.18, 0);
          let y = 1.5 + Math.max(0, (5.3 - used) / 2);
          nat.forEach((q) => {
            s.addImage({ data: q.im.dataURL, x: X(rx, rw) + (en ? 0.1 : rw - 0.1 - q.w * sc), y, w: q.w * sc, h: q.h * sc, objectName: AN() });
            y += q.h * sc + 0.18;
          });
          footer(s);
        }
    };
    // the presentation written as slides: one planned slide → one slide (an example may take two)
    const deckBy = new Map();
    (ctx.deck || []).forEach((d) => { if (!deckBy.has(d.sec)) deckBy.set(d.sec, []); deckBy.get(d.sec).push(d); });
    let dlay = 0;
    const deckSection = async (sec, i, blocks) => {
      const list = deckBy.get(sec.id) || [];
      const no = num(i + 1);
      const figB = blocks.filter((b) => b.t === 'fig'), tabB = blocks.filter((b) => b.t === 'table');
      const shownProb = new Set();
      // part opener
      if (list.length > 1) {
        s = newSlide(P, true);
        drawMotif(s);
        s.addShape(pptx.ShapeType.rect, { x: X(0.9, 0.12), y: 2.2, w: 0.12, h: 3.1, fill: { color: A }, line: { color: A, width: 0 } });
        s.addText(no, t({ x: X(1.35, 3), y: 1.9, w: 3, h: 1.6, fontSize: 88, bold: true, color: A, objectName: AN() }));
        s.addText(sec.title, t({ x: X(1.35, SW - 2.7), y: 3.5, w: SW - 2.7, h: 1.9, fontSize: fit([sec.title], SW - 2.7, 1.9, 40, 22, 0), bold: true, color: 'FFFFFF', objectName: AN() }));
        footer(s, true);
      }
      for (const d of list) {
        made = [];
        const pts = d.points.map((x) => short(x, 150)).filter(Boolean);
        const title = d.title || sec.title;
        const sh = d.show || '';
        let fig = null, tb = null, eq = null, pb = null;
        let mm;
        if ((mm = sh.match(/#f(\d+)$/))) fig = figB[+mm[1]];
        else if ((mm = sh.match(/#t(\d+)$/))) tb = tabB[+mm[1]];
        else if (sh.startsWith('eq:')) eq = blocks.find((b) => b.t === 'eq' && 'eq:' + b.id === sh);
        else if (sh.startsWith('prob:')) pb = blocks.find((b) => b.t === 'prob' && 'prob:' + b.id === sh);
        const im = fig && ctx.figImgs && ctx.figImgs.get(fig);
        if (im) {
          s = newSlide(BG); titleBar(s, title, no);
          const side = pts.length > 0, fw = side ? 7.3 : 11.8, fh = 4.75;
          const dd = imgFit(im, fw - 0.2, fh - 0.2), fx = side ? X(0.55, fw) : (SW - fw) / 2;
          s.addShape(pptx.ShapeType.roundRect, { x: fx, y: 1.45, w: fw, h: fh, fill: { color: FIGBG }, line: { color: isDark ? A : FIGBG, width: isDark ? 1.2 : 0 }, rectRadius: 0.1 });
          s.addImage({ data: im.dataURL, x: fx + (fw - dd.w) / 2, y: 1.45 + (fh - dd.h) / 2, w: dd.w, h: dd.h, objectName: AN() });
          const cap = strip(RT.isTechR(rep) ? RT.symFix(fig.caption) : fig.caption);
          s.addText(cap, t({ x: fx, y: 6.25, w: fw, h: 0.72, fontSize: fit([cap], fw, 0.7, 14, 10, 0), align: 'center', color: MUT, objectName: AN() }));
          if (side) bulletList(s, pts, { x: X(8.15, 4.65), y: 1.5, w: 4.65, h: 5.3 }, 22, 12);
          footer(s);
        } else if (eq && eqPic(eq.tex)) {
          s = newSlide(BG); titleBar(s, title, no);
          if (pts.length) bulletList(s, pts, { x: 0.7, y: 1.45, w: SW - 1.4, h: 2.85 }, 24, 14);
          eqBox(s, eq, pts.length ? { x: 1.2, y: 4.35, w: SW - 2.4, h: 2.5 } : { x: 1.2, y: 2, w: SW - 2.4, h: 3.6 });
          footer(s);
        } else if (tb) {
          s = newSlide(BG); titleBar(s, title, no);
          const head = (tb.head || []).map((h) => ({ text: strip(h), options: { bold: true, color: 'FFFFFF', fill: { color: P }, align: 'center', valign: 'middle', fontFace: F, rtlMode: !en } }));
          const rows = (tb.rows || []).slice(0, pts.length ? 5 : 7).map((r, ri) => r.map((c) => ({ text: short(c, 90), options: { fill: { color: ri % 2 ? CARD : BG }, align, valign: 'middle', fontFace: F, rtlMode: !en, color: INK } })));
          const cols = Math.max(1, head.length || (rows[0] || []).length);
          const longest = Math.max(10, ...rows.flat().map((c) => c.text.length));
          const tw = Math.min(SW - 1.2, cols * 3.4);
          const ty = pts.length ? 3.1 : 1.6;
          if (pts.length) bulletList(s, pts.slice(0, 3), { x: 0.7, y: 1.4, w: SW - 1.4, h: 1.55 }, 20, 13);
          s.addTable([head, ...rows].filter((r) => r.length), { x: (SW - tw) / 2, y: ty, w: tw, fontSize: longest > 60 ? 13 : longest > 35 ? 15 : 17, border: { type: 'solid', pt: 1, color: DIV }, rowH: 0.5, autoPage: false, objectName: AN() });
          footer(s);
        } else {
          if (pts.length && !(pb && pts.length <= 2)) {
            const titleSeed = String(rep.title || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
            const diverse = ['bento', 'dual_hero', 'cols3', 'kpi_roadmap', 'steps', 'panel'];
            const kind = pb ? 'steps' : diverse[(dlay++ + titleSeed) % diverse.length];
            s = newSlide(BG); titleBar(s, title, no);

            if (kind === 'bento' && pts.length >= 2) {
              // Bento Grid (2x2 or 2x3) with top accent bar & crisp badges
              const listP = pts.slice(0, 6);
              const n = listP.length, cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols);
              const gw = 0.28, cw = (SW - 1.2 - gw * (cols - 1)) / cols;
              const ah = 5.25, ch = (ah - gw * (rows - 1)) / rows, top = 1.55;
              const fs = Math.min(...listP.map((b) => fit([b], cw - 0.5, ch - 0.65, n <= 4 ? 21 : 17, 11, 0)));
              listP.forEach((b, k) => {
                const col = k % cols, row = Math.floor(k / cols);
                const x = X(0.6 + col * (cw + gw), cw), y = top + row * (ch + gw);
                const accC = k % 3 === 0 ? A : k % 3 === 1 ? S2 : P;
                s.addShape(pptx.ShapeType.roundRect, { x, y, w: cw, h: ch, fill: { color: CARD }, line: { color: DIV, width: 1 }, rectRadius: 0.12, objectName: AN() });
                s.addShape(pptx.ShapeType.rect, { x: x + 0.18, y: y + 0.14, w: 0.55, h: 0.08, fill: { color: accC }, line: { color: accC, width: 0 } });
                s.addText(num(k + 1), t({ x: en ? x + cw - 0.65 : x + 0.15, y: y + 0.1, w: 0.5, h: 0.4, fontSize: 15, bold: true, color: accC, align: 'center', margin: 0 }));
                s.addText(b, t({ x: x + 0.2, y: y + 0.45, w: cw - 0.4, h: ch - 0.58, fontSize: fs, color: INK, valign: 'middle', objectName: AN() }));
              });
            } else if (kind === 'dual_hero' && pts.length >= 2) {
              // Dual Hero Contrast Split: Dark focal panel vs structured light/card insight column
              const lw = 4.6, rw = SW - 1.5 - lw;
              const lx = X(0.6, lw), rx = X(0.9 + lw, rw);
              s.addShape(pptx.ShapeType.roundRect, { x: lx, y: 1.55, w: lw, h: 5.2, fill: { color: P }, line: { color: A, width: 1.8 }, rectRadius: 0.14, objectName: AN() });
              s.addShape(pptx.ShapeType.rect, { x: lx + 0.3, y: 1.9, w: 0.85, h: 0.08, fill: { color: A }, line: { color: A, width: 0 } });
              const hfs = fit([pts[0]], lw - 0.6, 3.8, 25, 14, 0);
              s.addText(pts[0], t({ x: lx + 0.3, y: 2.2, w: lw - 0.6, h: 4.1, fontSize: hfs, bold: true, color: 'FFFFFF', valign: 'middle', objectName: AN() }));
              const rest = pts.slice(1, 5);
              const rh = (5.2 - 0.18 * (rest.length - 1)) / Math.max(1, rest.length);
              const rfs = Math.min(...rest.map((b) => fit([b], rw - 0.7, rh - 0.16, 20, 12, 0)));
              rest.forEach((b, k) => {
                const y = 1.55 + k * (rh + 0.18);
                s.addShape(pptx.ShapeType.roundRect, { x: rx, y, w: rw, h: rh, fill: { color: CARD }, line: { color: DIV, width: 1 }, rectRadius: 0.1, objectName: AN() });
                s.addShape(pptx.ShapeType.rect, { x: en ? rx : rx + rw - 0.1, y: y + 0.14, w: 0.1, h: rh - 0.28, fill: { color: k % 2 ? S2 : A }, line: { color: A, width: 0 } });
                s.addText(b, t({ x: rx + 0.25, y: y + 0.06, w: rw - 0.5, h: rh - 0.12, fontSize: rfs, color: INK, valign: 'middle', objectName: AN() }));
              });
            } else if (kind === 'cols3' && pts.length >= 3) {
              // 3-Column Visual Pillars
              const listP = pts.slice(0, 3);
              const gw = 0.32, cw = (SW - 1.2 - gw * 2) / 3, top = 1.6, ch = 5.1;
              const fs = Math.min(...listP.map((b) => fit([b], cw - 0.45, ch - 1.35, 21, 13, 0)));
              listP.forEach((b, k) => {
                const x = X(0.6 + k * (cw + gw), cw);
                const cHdr = k === 0 ? P : k === 1 ? S2 : A;
                s.addShape(pptx.ShapeType.roundRect, { x, y: top, w: cw, h: ch, fill: { color: CARD }, line: { color: DIV, width: 1 }, rectRadius: 0.14, objectName: AN() });
                s.addShape(pptx.ShapeType.roundRect, { x, y: top, w: cw, h: 0.92, fill: { color: cHdr }, line: { color: cHdr, width: 0 }, rectRadius: 0.14 });
                s.addText('0' + (k + 1), t({ x, y: top + 0.08, w: cw, h: 0.76, fontSize: 28, bold: true, color: k === 2 ? P : 'FFFFFF', align: 'center', valign: 'middle', margin: 0 }));
                s.addText(b, t({ x: x + 0.22, y: top + 1.08, w: cw - 0.44, h: ch - 1.24, fontSize: fs, color: INK, valign: 'middle', align: 'center', objectName: AN() }));
              });
            } else if (kind === 'kpi_roadmap' && pts.length >= 2) {
              // Top KPI / Summary Ribbon + Horizontal Milestone Cards
              const listP = pts.slice(0, 4);
              const gw = 0.24, cw = (SW - 1.2 - gw * (listP.length - 1)) / listP.length;
              s.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 1.5, w: SW - 1.2, h: 0.85, fill: { color: isDark ? '1E293B' : SOFT }, line: { color: A, width: 1.2 }, rectRadius: 0.12 });
              s.addText(`${en ? 'Key Roadmap Highlights' : 'المحاور والنقاط الرئيسية'}  •  ${num(listP.length)} ${en ? 'Core Pillars' : 'محاور أساسية'}`, t({ x: 0.85, y: 1.56, w: SW - 1.7, h: 0.72, fontSize: 17, bold: true, color: isDark ? A : P, valign: 'middle', align: 'center' }));
              const ch = 4.15, top = 2.6;
              const fs = Math.min(...listP.map((b) => fit([b], cw - 0.36, ch - 1.0, 20, 11, 0)));
              listP.forEach((b, k) => {
                const x = X(0.6 + k * (cw + gw), cw);
                s.addShape(pptx.ShapeType.roundRect, { x, y: top, w: cw, h: ch, fill: { color: CARD }, line: { color: k % 2 ? S2 : A, width: 1.5 }, rectRadius: 0.12, objectName: AN() });
                s.addShape(pptx.ShapeType.ellipse, { x: x + (cw - 0.72) / 2, y: top + 0.22, w: 0.72, h: 0.72, fill: { color: k % 2 ? S2 : P }, line: { color: 'FFFFFF', width: 1.5 } });
                s.addText(num(k + 1), t({ x: x + (cw - 0.72) / 2, y: top + 0.22, w: 0.72, h: 0.72, fontSize: 20, bold: true, color: 'FFFFFF', align: 'center', valign: 'middle', margin: 0 }));
                s.addText(b, t({ x: x + 0.18, y: top + 1.08, w: cw - 0.36, h: ch - 1.24, fontSize: fs, color: INK, valign: 'middle', align: 'center', objectName: AN() }));
              });
            } else if (kind === 'steps') {
              const n = pts.length, top = 1.65, ah = 5.2, rh = ah / n;
              s.addShape(pptx.ShapeType.rect, { x: X(1.05, 0.06), y: top + rh / 2, w: 0.06, h: rh * (n - 1), fill: { color: DIV }, line: { color: DIV, width: 0 } });
              const fs = Math.min(...pts.map((b) => fit([b], SW - 2.5, rh - 0.1, 24, 14, 0)));
              pts.forEach((b, k) => {
                const y = top + k * rh, cx = X(0.75, 0.66);
                s.addShape(pptx.ShapeType.ellipse, { x: cx, y: y + rh / 2 - 0.33, w: 0.66, h: 0.66, fill: { color: k % 2 ? S2 : (isDark ? A : P) }, line: { color: 'FFFFFF', width: 2 }, objectName: AN() });
                s.addText(num(k + 1), t({ x: cx, y: y + rh / 2 - 0.33, w: 0.66, h: 0.66, fontSize: 18, bold: true, color: (k % 2 === 0 && isDark) ? P : 'FFFFFF', align: 'center', valign: 'middle', margin: 0, objectName: AN() }));
                s.addText(b, t({ x: X(1.75, SW - 2.4), y, w: SW - 2.4, h: rh, fontSize: fs, color: INK, valign: 'middle', objectName: AN() }));
              });
            } else {
              // Spotlight Split Panel (clean accented card — never a plain raw bullet wall)
              s.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 1.5, w: SW - 1.2, h: 5.25, fill: { color: CARD }, line: { color: DIV, width: 1 }, rectRadius: 0.14 });
              s.addShape(pptx.ShapeType.rect, { x: en ? 0.6 : SW - 0.74, y: 1.5, w: 0.14, h: 5.25, fill: { color: A }, line: { color: A, width: 0 } });
              bulletList(s, pts, { x: 0.95, y: 1.65, w: SW - 1.9, h: 4.95 }, pts.length <= 3 ? 28 : 24, 15);
            }
            footer(s);
          }
          if (pb) { await probSlides(pb, no); shownProb.add(pb); }
        }
        if (d.notes) made.forEach((sl) => { try { sl.addNotes(d.notes); } catch (e) { /* no notes */ } });
        made = null;
      }
      // every worked example is shown, even one the plan left out
      for (const b of blocks.filter((x) => x.t === 'prob' && !shownProb.has(x))) await probSlides(b, no);
    };
    for (let i = 0; i < secs.length; i++) {
      const sec = secs[i];
      const body = (rep.sections || {})[sec.id] || {};
      const blocks = RT.expandBlocks(body.blocks || []);
      if (deckBy.has(sec.id)) { await deckSection(sec, i, blocks); continue; }
      // no written presentation yet: the section's own words become the speaker notes
      made = [];
      const notesTxt = blocks.filter((b) => b.t === 'p').map((b) => strip(b.text)).join(' ').split(/\s+/).slice(0, 90).join(' ');
      let bullets = (body.slide || []).map(strip).filter(Boolean);
      if (!bullets.length) bullets = blocks.filter((b) => b.t === 'p').slice(0, 4).map((b) => strip(b.text).split(/(?<=[.!؟?])\s/)[0]);
      bullets = bullets.map((b) => short(b, 150)).slice(0, 8);
      const figs = blocks.filter((b) => b.t === 'fig' && ctx.figImgs && ctx.figImgs.get(b));
      let eqs = blocks.filter((b) => b.t === 'eq' && eqPic(b.tex));
      const no = num(i + 1);
      const title = sec.title;
      // main slide with the first figure (and a lone equation under the points)
      if (figs.length) {
        const fig = figs.shift();
        const im = ctx.figImgs.get(fig);
        s = newSlide(BG, true); titleBar(s, title, no);
        const side = bullets.length || eqs.length === 1;
        const fw = side ? 7.3 : 11.8, fh = 4.75;
        const d = imgFit(im, fw - 0.2, fh - 0.2);
        const fx = side ? X(0.55, fw) : (SW - fw) / 2;
        s.addShape(pptx.ShapeType.roundRect, { x: fx, y: 1.45, w: fw, h: fh, fill: { color: FIGBG }, line: { color: isDark ? A : FIGBG, width: isDark ? 1.2 : 0 }, rectRadius: 0.1 });
        s.addImage({ data: im.dataURL, x: fx + (fw - d.w) / 2, y: 1.45 + (fh - d.h) / 2, w: d.w, h: d.h, objectName: AN() });
        const cap = strip(RT.isTechR(rep) ? RT.symFix(fig.caption) : fig.caption);
        s.addText(cap, t({ x: fx, y: 6.25, w: fw, h: 0.72, fontSize: fit([cap], fw, 0.7, 14, 10, 0), align: 'center', valign: 'top', color: MUT, objectName: AN() }));
        if (side) {
          const sx = X(8.15, 4.65);
          let top = 1.5, hh = 5.3;
          if (eqs.length === 1) { eqBox(s, eqs[0], { x: sx, y: 4.35, w: 4.65, h: 2.4 }); eqs = []; hh = 2.7; }
          if (bullets.length) { const shown = bullets.splice(0, Math.min(bullets.length, 5)); bulletList(s, shown, { x: sx, y: top, w: 4.65, h: hh }, 22, 11); }
        }
        footer(s);
      }
      if (bullets.length) {
        // a lone equation goes on the points slide
        if (eqs.length === 1 && bullets.length <= 4) {
          s = newSlide(BG, true); titleBar(s, title, no);
          bulletList(s, bullets, { x: 0.7, y: 1.45, w: SW - 1.4, h: 2.85 }, 24, 14);
          eqBox(s, eqs[0], { x: 1.2, y: 4.35, w: SW - 2.4, h: 2.5 });
          eqs = []; bullets = [];
          footer(s);
        }
      }
      if (bullets.length) {
        const kind = layouts[lay++ % layouts.length];
        const chunk = (arr, n) => { const out = []; for (let k = 0; k < arr.length; k += n) out.push(arr.slice(k, k + n)); return out; };
        chunk(bullets, kind === 'cards' ? 4 : 5).forEach((part, pi) => {
          if (kind === 'panel' && pi === 0) {
            s = newSlide(BG, true);
            const pw = 4.4;
            s.addShape(pptx.ShapeType.rect, { x: X(0, pw), y: 0, w: pw, h: SH, fill: { color: P }, line: { color: P, width: 0 } });
            s.addShape(pptx.ShapeType.rect, { x: X(pw, 0.09), y: 0, w: 0.09, h: SH, fill: { color: A }, line: { color: A, width: 0 } });
            s.addText(no, t({ x: X(0.45, pw - 0.9), y: 0.9, w: pw - 0.9, h: 1.5, fontSize: 80, bold: true, color: A, align: en ? 'left' : 'right' }));
            const tf = fit([title], pw - 0.9, 3.2, 32, 18, 0);
            s.addText(title, t({ x: X(0.45, pw - 0.9), y: 2.5, w: pw - 0.9, h: 3.4, fontSize: tf, bold: true, color: 'FFFFFF' }));
            bulletList(s, part, { x: X(pw + 0.6, SW - pw - 1.1), y: 0.7, w: SW - pw - 1.1, h: 6.1 }, part.length <= 3 ? 30 : 26, 16);
            footer(s, true);
            return;
          }
          s = newSlide(BG, pi === 0); titleBar(s, title, no);
          if (kind === 'cards') {
            const n = part.length, cols = n === 4 ? 2 : Math.min(3, n), rows = Math.ceil(n / cols);
            const gw = 0.35, cw = (SW - 1.2 - gw * (cols - 1)) / cols, ah = 5.25, ch = Math.min(rows === 1 ? 3 : 9, (ah - gw * (rows - 1)) / rows), top = 1.6 + (ah - (ch * rows + gw * (rows - 1))) / 2;
            const fs = Math.min(...part.map((b) => fit([b], cw - 1.3, ch - 0.3, n <= 3 ? 24 : 22, 13, 0)));
            part.forEach((b, k) => {
              const col = k % cols, row = Math.floor(k / cols);
              const x = X(0.6 + col * (cw + gw), cw), y = top + row * (ch + gw);
              s.addShape(pptx.ShapeType.roundRect, { x, y, w: cw, h: ch, fill: { color: CARD }, line: { color: k % 2 ? S2 : A, width: 1.5 }, rectRadius: 0.12, objectName: AN() });
              s.addShape(pptx.ShapeType.ellipse, { x: en ? x + 0.22 : x + cw - 0.22 - 0.72, y: y + 0.22, w: 0.72, h: 0.72, fill: { color: k % 2 ? S2 : (isDark ? A : P) }, line: { color: 'FFFFFF', width: 1 }, objectName: AN() });
              s.addText(num(pi * 4 + k + 1), t({ x: en ? x + 0.22 : x + cw - 0.22 - 0.72, y: y + 0.22, w: 0.72, h: 0.72, fontSize: 20, bold: true, color: (k % 2 === 0 && isDark) ? P : 'FFFFFF', align: 'center', valign: 'middle', margin: 0, objectName: AN() }));
              s.addText(b, t({ x: en ? x + 1.1 : x + 0.2, y: y + 0.12, w: cw - 1.3, h: ch - 0.24, fontSize: fs, color: INK, valign: 'middle', objectName: AN() }));
            });
          } else if (kind === 'steps') {
            const n = part.length, top = 1.65, ah = 5.2, rh = ah / n;
            const lx = X(1.05, 0.06);
            s.addShape(pptx.ShapeType.rect, { x: lx, y: top + rh / 2, w: 0.06, h: rh * (n - 1), fill: { color: DIV }, line: { color: DIV, width: 0 } });
            const fs = Math.min(...part.map((b) => fit([b], SW - 2.5, rh - 0.1, 24, 14, 0)));
            part.forEach((b, k) => {
              const y = top + k * rh;
              const cx = X(0.75, 0.66);
              s.addShape(pptx.ShapeType.ellipse, { x: cx, y: y + rh / 2 - 0.33, w: 0.66, h: 0.66, fill: { color: k % 2 ? S2 : (isDark ? A : P) }, line: { color: 'FFFFFF', width: 2 }, objectName: AN() });
              s.addText(num(pi * 5 + k + 1), t({ x: cx, y: y + rh / 2 - 0.33, w: 0.66, h: 0.66, fontSize: 18, bold: true, color: (k % 2 === 0 && isDark) ? P : 'FFFFFF', align: 'center', valign: 'middle', margin: 0, objectName: AN() }));
              s.addText(b, t({ x: X(1.75, SW - 2.4), y, w: SW - 2.4, h: rh, fontSize: fs, color: INK, valign: 'middle', objectName: AN() }));
            });
          } else bulletList(s, part, { x: 0.7, y: 1.5, w: SW - 1.4, h: 5.3 }, part.length <= 3 ? 30 : 26, 16);
          footer(s);
        });
      }
      // more figures, each large
      figs.forEach((fig) => {
        const im = ctx.figImgs.get(fig);
        s = newSlide(BG); titleBar(s, title, no);
        const d = imgFit(im, 11.4, 4.6);
        if (isDark) s.addShape(pptx.ShapeType.roundRect, { x: (SW - d.w) / 2 - 0.15, y: 1.4 + (4.7 - d.h) / 2 - 0.1, w: d.w + 0.3, h: d.h + 0.2, fill: { color: 'FFFFFF' }, line: { color: A, width: 1.2 }, rectRadius: 0.1 });
        s.addImage({ data: im.dataURL, x: (SW - d.w) / 2, y: 1.45 + (4.7 - d.h) / 2, w: d.w, h: d.h, objectName: AN() });
        const cap = strip(RT.isTechR(rep) ? RT.symFix(fig.caption) : fig.caption);
        s.addText(cap, t({ x: 1, y: 6.25, w: SW - 2, h: 0.72, fontSize: fit([cap], SW - 2, 0.7, 15, 10, 0), align: 'center', color: MUT, objectName: AN() }));
        footer(s);
      });
      // tables
      blocks.filter((b) => b.t === 'table').slice(0, 2).forEach((tb) => {
        s = newSlide(BG); titleBar(s, title, no);
        const head = (tb.head || []).map((h) => ({ text: strip(h), options: { bold: true, color: 'FFFFFF', fill: { color: P }, align: 'center', valign: 'middle', fontFace: F, rtlMode: !en } }));
        const rows = (tb.rows || []).slice(0, 7).map((r, ri) => r.map((c) => ({ text: short(c, 90), options: { fill: { color: ri % 2 ? CARD : BG }, align, valign: 'middle', fontFace: F, rtlMode: !en, color: INK } })));
        const cols = Math.max(1, head.length || (rows[0] || []).length);
        const longest = Math.max(10, ...rows.flat().map((c) => c.text.length));
        const fs = longest > 60 ? 13 : longest > 35 ? 15 : 17;
        const tw = Math.min(SW - 1.2, cols * 3.4);
        s.addTable([head, ...rows].filter((r) => r.length), { x: (SW - tw) / 2, y: 1.6, w: tw, fontSize: fs, border: { type: 'solid', pt: 1, color: DIV }, rowH: 0.5, autoPage: false, objectName: AN() });
        if (tb.caption) s.addText(strip(tb.caption), t({ x: 1, y: 6.45, w: SW - 2, h: 0.5, fontSize: 14, align: 'center', color: MUT }));
        footer(s);
      });
      // key equations: two a slide when they have a "where" line, else three
      for (let k = 0; k < eqs.length;) {
        const per = eqs.slice(k, k + 3).some((b) => (b.where || []).length) ? 2 : 3;
        const part = eqs.slice(k, k + per); k += per;
        s = newSlide(BG); titleBar(s, title, no);
        const gap = 0.2, bh = (5.3 - gap * (part.length - 1)) / part.length;
        part.forEach((b, j) => eqBox(s, b, { x: 0.8, y: 1.5 + j * (bh + gap), w: SW - 1.6, h: bh }));
        footer(s);
      }
      for (const b of blocks.filter((x) => x.t === 'prob')) await probSlides(b, no);
      if (notesTxt) made.forEach((sl) => { try { sl.addNotes(notesTxt); } catch (e) { /* no notes */ } });
      made = null;
    }

    /* ----- 4. references ----- */
    const refs = RT.referencesList(rep);
    if (refs.length) {
      const refTitle = (rep.outline.find((x) => x.kind === 'refs') || {}).title || L.refs;
      let k = 0;
      while (k < refs.length) {
        let n = 0, chars = 0;
        while (k + n < refs.length && n < 6 && (chars + RT.refText(refs[k + n].apa).length < 900 || n === 0)) { chars += RT.refText(refs[k + n].apa).length; n++; }
        const part = refs.slice(k, k + n);
        s = newSlide(BG, k === 0); titleBar(s, refTitle);
        const fs = fit(part.map((r) => RT.refText(r.apa)), SW - 1.6, 5.2, 18, 14, 12);
        const paras = [];
        part.forEach((r) => {
          const latin = RT.isLatin(r.apa);
          const full = RT.plain(RT.refText(RT.refFull(r)));
          const hl = r.verified ? undefined : 'FFF176';
          const url = latin ? '' : ((full.match(/https?:\/\/\S+/) || [])[0] || '');
          const txt = url ? full.replace(url, '').replace(/\s+$/, '') : full;
          paras.push({ text: `[${latin ? r.n : num(r.n)}]  ${txt}`, options: { breakLine: true, rtlMode: !latin, align: latin ? 'left' : 'right', highlight: hl, paraSpaceAfter: url ? 2 : 12 } });
          if (url) paras.push({ text: url, options: { breakLine: true, rtlMode: false, align: 'right', highlight: hl, paraSpaceAfter: 12, fontSize: Math.max(12, fs - 3) } });
        });
        s.addText(paras, t({ x: 0.8, y: 1.55, w: SW - 1.6, h: 5.3, fontSize: fs, color: isDark ? 'CBD5E1' : '33405F' }));
        footer(s);
        k += n;
      }
    }

    /* ----- 5. closing ----- */
    s = newSlide(P, true);
    drawMotif(s);
    s.addText(en ? 'Thank you' : 'شكراً لحسن الاستماع', t({ x: 1, y: 2.3, w: SW - 2, h: 1.5, align: 'center', valign: 'middle', fontSize: 46, bold: true, color: 'FFFFFF', objectName: AN() }));
    s.addShape(pptx.ShapeType.rect, { x: SW / 2 - 1, y: 3.95, w: 2, h: 0.1, fill: { color: A }, line: { color: A, width: 0 } });
    const who = [m.student, m.instructor ? `${L.instructor}: ${m.instructor}` : ''].filter((x) => String(x || '').trim()).join('\n');
    if (who) s.addText(who, t({ x: 1.5, y: 4.3, w: SW - 3, h: 1.2, align: 'center', fontSize: 20, color: 'E8ECF4', objectName: AN() }));

    const blob = await pptx.write({ outputType: 'blob' });
    const style = (rep.slides && rep.slides.motion) || 'calm';
    if (style === 'none') return blob;
    try { return await motion(blob, push, style, en); } catch (e) { return blob; }
  }

  // transitions on every slide and a one-by-one fade-in of the content (PowerPoint XML)
  // ready motion styles: one kind of slide change and one kind of entrance for the whole deck
  const STYLES = {
    calm: { tr: () => '<p:transition spd="slow"><p:fade/></p:transition>', preset: 10, sub: 0, filter: 'fade', dur: 450, gap: 200 },
    pro: { tr: (open, en) => (open ? `<p:transition spd="med"><p:push dir="${en ? 'l' : 'r'}"/></p:transition>` : '<p:transition spd="med"><p:wipe dir="d"/></p:transition>'), preset: 22, sub: 4, filter: 'wipe(up)', dur: 350, gap: 160 },
    lively: { tr: (open) => (open ? '<p:transition spd="med"><p:zoom/></p:transition>' : '<p:transition spd="med"><p:cover dir="u"/></p:transition>'), preset: 21, sub: 1, filter: 'wheel(1)', dur: 500, gap: 170 },
  };
  async function motion(blob, push, style, en) {
    const ST = STYLES[style] || STYLES.calm;
    const JSZip = window.JSZip;
    if (!JSZip) return blob;
    const zip = await JSZip.loadAsync(blob);
    const names = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
    for (const name of names) {
      const no = +name.match(/(\d+)\.xml$/)[1];
      let xml = await zip.file(name).async('string');
      if (/<p:transition/.test(xml)) continue;
      const tr = ST.tr(push.has(no), en);
      // shapes named anim… appear one after the other after the slide opens
      const ids = [];
      const kinds = {};
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      doc.querySelectorAll('cNvPr').forEach((c) => {
        const nm = c.getAttribute('name') || '';
        if (!/^anim\d+$/.test(nm)) return;
        const id = c.getAttribute('id');
        let el = c; while (el && !['p:sp', 'p:pic', 'p:graphicFrame'].includes(el.nodeName)) el = el.parentNode;
        if (!el) return;
        ids.push(id); kinds[id] = el.nodeName;
      });
      let timing = '';
      if (ids.length) {
        let cid = 2;
        const nid = () => String(++cid);
        let delay = 0, items = '';
        ids.forEach((id, k) => {
          items += `<p:par><p:cTn id="${nid()}" fill="hold"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="${nid()}" presetID="${ST.preset}" presetClass="entr" presetSubtype="${ST.sub}" fill="hold" grpId="0" nodeType="afterEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr><p:cTn id="${nid()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${id}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set><p:animEffect transition="in" filter="${ST.filter}"><p:cBhvr><p:cTn id="${nid()}" dur="${ST.dur}"/><p:tgtEl><p:spTgt spid="${id}"/></p:tgtEl></p:cBhvr></p:animEffect></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
          delay += k < 12 ? ST.gap : 60;
        });
        const bld = ids.filter((id) => kinds[id] === 'p:sp').map((id) => `<p:bldP spid="${id}" grpId="0" animBg="1"/>`).join('');
        timing = `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst><p:par><p:cTn id="${nid()}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>${items}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst>${bld ? `<p:bldLst>${bld}</p:bldLst>` : ''}</p:timing>`;
      }
      xml = xml.replace(/<\/p:clrMapOvr>/, '</p:clrMapOvr>' + tr + timing);
      if (!/<\/p:clrMapOvr>/.test(xml)) xml = xml.replace(/<\/p:cSld>/, '</p:cSld>' + tr + timing);
      zip.file(name, xml);
    }
    return await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  }

  window.EXP = { load, rasterize, pdf, word, slides };
})();
