/* رتّبلي — صانع ورقة الامتحان العراقية للمدرّسين (مجاني 100% — أوفلاين + PDF نصي + Word + نموذج ب + الأجوبة النموذجية + ورقتين بـ A4) */
(function () {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const arDigits = (s) => String(s == null ? '' : s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
  const numVal = (v) => { const n = Number(String(v || '0').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; };

  const STORAGE_KEY = 'rb_exam_header_v1';
  const loadSavedHeader = () => {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { return {}; }
  };
  const saveHeader = (h) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        country: h.country, directorate: h.directorate, school: h.school,
        subject: h.subject, grade: h.grade, year: h.year, teacher: h.teacher,
      }));
    } catch (e) {}
  };

  const Q_TYPES = [
    { id: 'def', icon: '📖', label: 'عرّف ما يأتي', defaultTitle: 'عرّف ما يأتي:' },
    { id: 'why', icon: '💡', label: 'علّل ما يأتي', defaultTitle: 'علّل ما يأتي:' },
    { id: 'fill', icon: '✍️', label: 'املأ الفراغات', defaultTitle: 'املأ الفراغات الآتية بما يناسبها:' },
    { id: 'mcq', icon: '☑️', label: 'اختر الإجابة', defaultTitle: 'اختر الإجابة الصحيحة من بين الأقواس:' },
    { id: 'tf', icon: '✔️', label: 'صح أم خطأ', defaultTitle: 'ضع كلمة (صح) أو (خطأ) أمام كل عبارة مما يأتي:' },
    { id: 'essay', icon: '🧮', label: 'سؤال / مسألة / فرعين', defaultTitle: 'أجب عما يأتي:' },
  ];

  const CHEM_SYMBOLS = ['²', '³', '₂', '₃', '₄', '→', '⇌', '°C', 'Δ', '√', '×', '÷', '±', '≥', '≤'];

  function defaultSampleQuestions() {
    return [
      {
        id: 'q1', type: 'def', marks: 10, branch: 'أ',
        title: 'عرّف ما يأتي:',
        items: [
          { text: 'الكثافة', ans: 'هي كمية المادة الموجودة في حجم معيّن (الكتلة ÷ الحجم).' },
          { text: 'الذرة', ans: 'أصغر جزء من المادة في الكون لا يُرى بالعين المجردة وتدخل في التفاعل الكيميائي.' },
          { text: 'الخاصية الفيزيائية', ans: 'خاصية للمادة يمكن ملاحظتها أو قياسها من دون تغيير في هوية المادة الأصلية.' },
        ],
      },
      {
        id: 'q2', type: 'why', marks: 10, branch: 'ب',
        title: 'علّل ما يأتي:',
        items: [
          { text: 'يطفو الخشب على سطح الماء.', ans: 'لأن كثافة الخشب أقل من كثافة الماء.' },
          { text: 'تصنع أسلاك الكهرباء من النحاس.', ans: 'لأن النحاس فلز جيد التوصيل للكهرباء وقابل للسحب.' },
        ],
      },
      {
        id: 'q3', type: 'fill', marks: 20, branch: '',
        title: 'املأ الفراغات الآتية بما يناسبها:',
        items: [
          { text: 'وحدة قياس الكتلة هي .......................', ans: 'الكيلوغرام (kg) أو الغرام (g)' },
          { text: 'يتحول الماء من سائل إلى غاز بعملية .......................', ans: 'التبخر' },
          { text: 'تتكون النواة من ....................... و .......................', ans: 'البروتونات والنيوترونات' },
        ],
      },
      {
        id: 'q4', type: 'mcq', marks: 20, branch: '',
        title: 'اختر الإجابة الصحيحة:',
        items: [
          { text: 'أي مما يأتي يُعدّ عنصراً؟', opts: ['الماء', 'الحديد', 'الملح', 'الهواء'], correct: 1 },
          { text: 'شحنة الإلكترون هي:', opts: ['موجبة', 'سالبة', 'متعادلة', 'متغيرة'], correct: 1 },
        ],
      },
      {
        id: 'q5', type: 'essay', marks: 10, branch: 'أ',
        title: 'قطعة معدنية كتلتها 54 غم وحجمها 20 سم³، احسب كثافتها.',
        items: [
          { text: '', ans: 'الكثافة = الكتلة ÷ الحجم = 54 ÷ 20 = 2.7 غم/سم³' },
        ],
      },
      {
        id: 'q6', type: 'tf', marks: 10, branch: 'ب',
        title: 'ضع كلمة (صح) أو (خطأ) أمام كل عبارة:',
        items: [
          { text: 'الصدأ تغيّر كيميائي.', tf: 'صح', ans: 'صح' },
          { text: 'انصهار الجليد تغيّر كيميائي.', tf: 'خطأ', ans: 'خطأ (تغيّر فيزيائي)' },
        ],
      },
    ];
  }

  function ensureStyles() {
    if (document.getElementById('rb-exam-css')) return;
    const s = document.createElement('style');
    s.id = 'rb-exam-css';
    s.textContent = `
      .ex-top-badges{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
      .ex-badge{font-family:'Cairo',sans-serif;font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px;background:var(--teal-s,#E6F6F3);color:var(--teal,#0E7060);border:1px solid rgba(16,138,120,.2)}
      .ex-badge.warn{background:#FFF4D6;color:#8A5A00;border-color:#F0B429}
      .ex-qcard{background:var(--paper,#FAF7F1);border:1.5px solid var(--line);border-radius:16px;padding:12px;margin-bottom:10px}
      .ex-qhdr{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap}
      .ex-qnum{font-family:'Cairo',sans-serif;font-weight:900;font-size:14.5px;color:var(--navy);display:flex;align-items:center;gap:6px}
      .ex-qacts{display:flex;gap:5px;align-items:center}
      .ex-mini{border:1px solid var(--line);background:var(--card,#fff);color:var(--ink);border-radius:8px;min-width:32px;height:32px;cursor:pointer;font-size:13px;font-weight:800;display:inline-grid;place-items:center;padding:0 7px}
      .ex-mini.del{color:#B3261E;border-color:#F3C8C5}
      .ex-item-row{background:var(--card,#fff);border:1px solid var(--line);border-radius:11px;padding:9px;margin-bottom:7px}
      .ex-mcq-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
      .ex-symbar{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0 10px}
      .ex-sym{border:1px solid var(--line);background:var(--card,#fff);color:var(--ink);border-radius:8px;padding:3px 9px;font-size:13.5px;font-weight:800;cursor:pointer}
      .ex-pv-wrap{display:flex;justify-content:center;padding:6px 0;overflow:hidden}
      .ex-pv-box{position:relative;overflow:hidden;border-radius:10px;box-shadow:0 10px 28px rgba(15,23,42,.16);background:#fff;border:1px solid #CBD5E1;direction:ltr}
      .ex-add-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(135px,1fr));gap:7px;margin-top:8px}
      .ex-add-btn{border:1.5px dashed var(--teal,#108A78);background:var(--card,#fff);color:var(--ink);border-radius:12px;padding:9px 8px;font-family:'Cairo',sans-serif;font-weight:800;font-size:12.5px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:5px}
      .ex-add-btn:active{transform:scale(.97)}
      .ex-qnotes{display:flex;gap:5px;flex-wrap:wrap;margin:0 0 8px}
      .ex-qnchip{border:1px solid var(--line);background:var(--card,#fff);color:var(--mut);border-radius:999px;padding:3px 9px;font-family:'Cairo',sans-serif;font-size:11.5px;font-weight:700;cursor:pointer}
      .ex-qnchip:active{background:var(--teal-s,#E6F6F3);color:var(--teal,#0E7060)}
      .ex-dock{position:fixed;bottom:10px;left:50%;transform:translateX(-50%);width:min(540px,calc(100% - 20px));background:var(--card,#fff);border:1.5px solid var(--line);border-radius:18px;padding:7px;display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:7px;box-shadow:0 12px 32px rgba(15,23,42,.22);z-index:120}
      .ex-dock button{min-height:42px;border-radius:12px;font-family:'Cairo',sans-serif;font-weight:800;font-size:13px;cursor:pointer;border:1.5px solid var(--line);background:var(--paper,#FAF8F3);color:var(--ink)}
      .ex-dock button.pri{background:#0F5132;color:#fff;border-color:#0F5132}
      .ex-eq-ovl{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:350;display:none;align-items:flex-end;justify-content:center}
      .ex-eq-ovl.open{display:flex}
      .ex-eq-box{width:100%;max-width:540px;background:var(--card,#fff);border-radius:24px 24px 0 0;padding:14px 14px 20px;box-shadow:0 -12px 36px rgba(0,0,0,.28);max-height:85vh;overflow:auto}
      .ex-eq-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px}
      .ex-eq-in{width:100%;min-height:56px;border:2px solid #0F5132;border-radius:14px;padding:10px 12px;font-size:20px;font-weight:800;text-align:center;direction:ltr;background:var(--paper,#fff);color:var(--ink);margin-bottom:10px}
      .ex-eq-tabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px}
      .ex-eq-tab{flex:0 0 auto;border:1px solid var(--line);background:var(--paper,#F1F5F9);color:var(--ink);border-radius:999px;padding:5px 12px;font-family:'Cairo',sans-serif;font-weight:800;font-size:12.5px;cursor:pointer}
      .ex-eq-tab.on{background:#0F5132;color:#fff;border-color:#0F5132}
      .ex-eq-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:12px}
      .ex-eq-key{min-height:42px;border:1px solid var(--line);background:var(--paper,#F4F8F6);color:var(--ink);border-radius:11px;font-weight:800;font-size:14px;cursor:pointer;display:grid;place-items:center;padding:2px}
      .ex-eq-key:active{background:#DDF2EC}
    `;
    document.head.appendChild(s);
  }

  /* Deterministic shuffle for Form B (نموذج ب) — preserves branch أ/ب pairing */
  function makeFormB(questions) {
    const cloned = JSON.parse(JSON.stringify(questions));
    const rev = (arr) => {
      if (arr.length <= 1) return arr;
      const out = arr.slice();
      for (let i = 0; i < out.length; i++) {
        const j = (i * 3 + 1) % out.length;
        const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
      }
      return out;
    };
    cloned.forEach((q) => {
      if (q.items && q.items.length > 1) q.items = rev(q.items);
      if (q.type === 'mcq') {
        q.items.forEach((it) => {
          const opts = (it.opts || []).slice();
          if (opts.length >= 2) {
            const corrText = opts[it.correct || 0];
            const rot = opts.slice(1).concat(opts.slice(0, 1));
            it.opts = rot;
            it.correct = Math.max(0, rot.indexOf(corrText));
          }
        });
      }
    });
    const groups = groupQuestions(cloned).map((g) => g.parts);
    const reordered = groups.length > 2 ? [groups[1], groups[0], ...groups.slice(2).reverse()] : groups.reverse();
    return reordered.reduce((acc, parts) => acc.concat(parts), []);
  }

  /* Group sequential branches (أ + ب) into unified numbered Iraqi questions: س1/ أ) ... ب) ... */
  function groupQuestions(qs) {
    const groups = [];
    let qNo = 0;
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i];
      if (q.branch === 'ب' && groups.length && groups[groups.length - 1].parts[0].branch === 'أ') {
        groups[groups.length - 1].parts.push(q);
      } else {
        qNo++;
        groups.push({ num: qNo, parts: [q] });
      }
    }
    return groups;
  }

  function renderExamBodyHTML(st, qs, isKey, compact) {
    const h = st.hdr;
    const groups = groupQuestions(qs);
    const totalActual = qs.reduce((s, q) => s + numVal(q.marks), 0);
    const shownTotal = h.totalMarks ? h.totalMarks : totalActual;
    const formTag = st.mode === 'B' ? ' — نموذج (ب)' : (st.showFormLabel ? ' — نموذج (أ)' : '');
    const keyTag = isKey ? ' (الأجوبة النموذجية)' : '';
    const fs = compact ? 12.2 : 14.5;
    const lh = compact ? 1.52 : 1.72;
    const pad = compact ? '16px 24px 14px' : '36px 42px 32px';

    const optLetters = ['أ', 'ب', 'ج', 'د'];
    const qHTML = groups.map((g) => {
      const multi = g.parts.length > 1;
      const partsHTML = g.parts.map((q, pi) => {
        const prefix = pi === 0
          ? `<span style="font-weight:900">س${g.num}/</span> ${q.branch ? `<span style="font-weight:800">${esc(q.branch)})</span> ` : ''}`
          : `<span style="font-weight:800;margin-right:26px">${esc(q.branch || 'ب')})</span> `;
        const marksTxt = numVal(q.marks) > 0 ? `(${q.marks} ${numVal(q.marks) <= 10 ? 'درجات' : 'درجة'})` : '';

        let itemsHTML = '';
        if (q.type === 'mcq') {
          itemsHTML = (q.items || []).map((it, ii) => {
            const optsRow = (it.opts || []).filter((o) => String(o || '').trim()).map((o, oi) => {
              const isCorr = isKey && oi === (it.correct || 0);
              return `<span style="${isCorr ? 'background:#DDF2EC;color:#0A5C4E;font-weight:900;padding:1px 6px;border-radius:4px;border:1px solid #108A78' : ''}">${optLetters[oi] || (oi + 1)}) ${esc(o)}${isCorr ? ' ✓' : ''}</span>`;
            }).join('');
            return `<div style="margin:${compact ? '3px' : '5px'} 24px 0">
              <div>${ii + 1}. ${esc(it.text)}</div>
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:2px 14px 2px;font-size:${compact ? '11.4px' : '13.5px'}">${optsRow}</div>
            </div>`;
          }).join('');
        } else if (q.type === 'tf') {
          itemsHTML = (q.items || []).map((it, ii) => `
            <div style="margin:${compact ? '2px' : '4px'} 24px 0;display:flex;justify-content:space-between;gap:10px">
              <span>${ii + 1}. ${esc(it.text)}</span>
              ${isKey ? `<span style="color:#0E7060;font-weight:900;white-space:nowrap">[${esc(it.ans || it.tf || 'صح')}]</span>` : `<span style="color:#475569;white-space:nowrap">( &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; )</span>`}
            </div>`).join('');
        } else if (q.type === 'essay') {
          itemsHTML = (q.items || []).map((it, ii) => {
            const hasTxt = String(it.text || '').trim();
            const hasAns = isKey && String(it.ans || '').trim();
            return `${hasTxt ? `<div style="margin:${compact ? '2px' : '4px'} 24px 0">${q.items.length > 1 ? (ii + 1) + '. ' : ''}${esc(it.text)}</div>` : ''}
              ${hasAns ? `<div style="margin:3px 24px 0;padding:4px 9px;background:#EEF8F5;border-right:3px solid #108A78;color:#0B4F43;font-size:${compact ? '11.5px' : '13.5px'};font-weight:700">الجواب النموذجي: ${esc(it.ans)}</div>` : ''}`;
          }).join('');
        } else {
          // def, why, fill
          itemsHTML = (q.items || []).map((it, ii) => `
            <div style="margin:${compact ? '2px' : '4px'} 24px 0">
              <div>${ii + 1}. ${esc(it.text)}</div>
              ${isKey && String(it.ans || '').trim() ? `<div style="margin:2px 14px 2px;color:#0E7060;font-weight:700;font-size:${compact ? '11.2px' : '13.2px'}">← ${esc(it.ans)}</div>` : ''}
            </div>`).join('');
        }

        return `<div style="margin-bottom:${multi && pi === 0 ? (compact ? '5px' : '8px') : (compact ? '7px' : '12px')}">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
            <div style="font-weight:800">${prefix}${esc(q.title)}</div>
            ${marksTxt ? `<div style="font-weight:800;white-space:nowrap;font-size:${compact ? '11.5px' : '13.5px'}">${esc(marksTxt)}</div>` : ''}
          </div>
          ${itemsHTML}
        </div>`;
      }).join('');
      return `<div>${partsHTML}</div>`;
    }).join('');

    const titleBox = `
      <div style="display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:8px;align-items:start;border-bottom:2.2px solid #0F172A;padding-bottom:${compact ? '7px' : '10px'};margin-bottom:${compact ? '7px' : '10px'};font-size:${compact ? '11.5px' : '13.5px'};line-height:1.55">
        <div style="font-weight:800;text-align:right">
          <div>${esc(h.country || 'جمهورية العراق')}</div>
          ${h.directorate ? `<div>${esc(h.directorate)}</div>` : ''}
          ${h.school ? `<div>${esc(h.school)}</div>` : ''}
          <div>المادة: ${esc(h.subject || 'الكيمياء')}</div>
          <div>الصف: ${esc(h.grade || 'الأول المتوسط')}</div>
        </div>
        <div style="text-align:center;font-weight:900">
          ${st.logoDataUrl ? `<img src="${st.logoDataUrl}" style="width:${compact ? '34px' : '46px'};height:${compact ? '34px' : '46px'};object-fit:contain;margin:0 auto 2px;display:block">` : ''}
          <div style="font-family:'Cairo',sans-serif;font-size:${compact ? '13.5px' : '16.5px'};color:#0F172A">${esc(h.examTitle || 'أسئلة امتحان نصف السنة')}${esc(formTag)}${esc(keyTag)}</div>
          <div style="font-size:${compact ? '11.5px' : '13.5px'};color:#334155">للعام الدراسي ${esc(h.year || '2025 - 2026')}</div>
        </div>
        <div style="font-weight:800;text-align:left;direction:rtl">
          <div>الوقت: ${esc(h.time || 'ساعتان')}</div>
          <div>الدرجة: ${esc(shownTotal)}</div>
          <div>التاريخ: ${esc(h.date || '/   /   2026')}</div>
        </div>
      </div>
      ${h.note ? `<div style="text-align:center;font-weight:800;font-size:${compact ? '11.8px' : '13.8px'};margin-bottom:${compact ? '7px' : '11px'};color:#0F172A">${esc(h.note)}</div>` : ''}`;

    const footer = `
      <div style="margin-top:auto;padding-top:${compact ? '6px' : '12px'};border-top:1px solid #CBD5E1;display:flex;justify-content:space-between;align-items:center;font-size:${compact ? '11.2px' : '13px'};font-weight:800;color:#1E293B">
        <span>${h.wish ? esc(h.wish) : 'تمنياتي لكم بالنجاح والتوفيق'}</span>
        <span>مدرّس المادة: ${esc(h.teacher || '........................')}</span>
      </div>
      ${st.showBrand ? `<div style="text-align:center;font-size:9.5px;color:#64748B;margin-top:3px">صُمّمت ورقة الامتحان مجاناً عبر تطبيق رتّبلي · @ratti_bli</div>` : ''}`;

    return `<div style="display:flex;flex-direction:column;height:100%;padding:${pad};font-family:'Tajawal','Cairo',sans-serif;font-size:${fs}px;line-height:${lh};color:#0F172A;box-sizing:border-box;background:#fff" dir="rtl">
      ${titleBox}
      <div style="flex:1">${qHTML}</div>
      ${footer}
    </div>`;
  }

  function buildPrintablePagesHTML(st, isKey) {
    const qs = st.mode === 'B' ? makeFormB(st.questions) : st.questions;
    if (st.twoUp && !isKey) {
      const half = renderExamBodyHTML(st, qs, false, true);
      return [`<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column">
        <div style="height:558px;overflow:hidden">${half}</div>
        <div style="height:7px;border-top:1.5px dashed #64748B;position:relative;flex:none">
          <span style="position:absolute;top:-10px;right:18px;background:#fff;padding:0 6px;font-size:11px;color:#64748B">✂ قص الورقة من هنا</span>
        </div>
        <div style="height:558px;overflow:hidden">${half}</div>
      </div>`];
    }
    const inner = renderExamBodyHTML(st, qs, isKey, false);
    return [`<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;box-sizing:border-box">
      ${inner}
    </div>`];
  }

  async function exportExamWord(st, isKey, ctx) {
    await window.EXP.load('lib/docx.iife.js');
    const D = window.docx;
    const h = st.hdr;
    const qs = st.mode === 'B' ? makeFormB(st.questions) : st.questions;
    const groups = groupQuestions(qs);
    const totalActual = qs.reduce((s, q) => s + numVal(q.marks), 0);
    const shownTotal = h.totalMarks ? h.totalMarks : totalActual;
    const formTag = st.mode === 'B' ? ' — نموذج (ب)' : (st.showFormLabel ? ' — نموذج (أ)' : '');
    const keyTag = isKey ? ' (الأجوبة النموذجية)' : '';
    const optLetters = ['أ', 'ب', 'ج', 'د'];

    const tr = (text, o = {}) => new D.TextRun({
      text: String(text || ''), bold: !!o.bold, size: o.size || 24, color: o.color || '0F172A',
      rightToLeft: true, font: { ascii: 'Arial', hAnsi: 'Arial', cs: 'Simplified Arabic', eastAsia: 'Arial' },
      sizeComplexScript: o.size || 24, boldComplexScript: !!o.bold,
    });
    const P = (children, o = {}) => new D.Paragraph({
      bidirectional: true,
      alignment: o.align || D.AlignmentType.RIGHT,
      spacing: { before: o.before || 0, after: o.after != null ? o.after : 80, line: 300 },
      border: o.border,
      children,
    });

    const noBorder = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
    const hdrTable = new D.Table({
      width: { size: 100, type: D.WidthType.PERCENTAGE },
      visuallyRightToLeft: true,
      borders: { top: noBorder, left: noBorder, right: noBorder, insideHorizontal: noBorder, insideVertical: noBorder, bottom: { style: D.BorderStyle.SINGLE, size: 14, color: '0F172A' } },
      rows: [new D.TableRow({
        children: [
          new D.TableCell({
            width: { size: 33, type: D.WidthType.PERCENTAGE },
            children: [
              P([tr(h.country || 'جمهورية العراق', { bold: true, size: 22 })], { after: 20 }),
              ...(h.directorate ? [P([tr(h.directorate, { bold: true, size: 21 })], { after: 20 })] : []),
              ...(h.school ? [P([tr(h.school, { bold: true, size: 21 })], { after: 20 })] : []),
              P([tr('المادة: ' + (h.subject || 'الكيمياء'), { bold: true, size: 22 })], { after: 20 }),
              P([tr('الصف: ' + (h.grade || 'الأول المتوسط'), { bold: true, size: 22 })], { after: 40 }),
            ],
          }),
          new D.TableCell({
            width: { size: 38, type: D.WidthType.PERCENTAGE },
            children: [
              P([tr((h.examTitle || 'أسئلة امتحان نصف السنة') + formTag + keyTag, { bold: true, size: 26 })], { align: D.AlignmentType.CENTER, after: 40 }),
              P([tr('للعام الدراسي ' + (h.year || '2025 - 2026'), { bold: true, size: 22, color: '334155' })], { align: D.AlignmentType.CENTER, after: 40 }),
            ],
          }),
          new D.TableCell({
            width: { size: 29, type: D.WidthType.PERCENTAGE },
            children: [
              P([tr('الوقت: ' + (h.time || 'ساعتان'), { bold: true, size: 22 })], { align: D.AlignmentType.LEFT, after: 20 }),
              P([tr('الدرجة: ' + shownTotal, { bold: true, size: 22 })], { align: D.AlignmentType.LEFT, after: 20 }),
              P([tr('التاريخ: ' + (h.date || '/  /  2026'), { bold: true, size: 22 })], { align: D.AlignmentType.LEFT, after: 40 }),
            ],
          }),
        ],
      })],
    });

    const body = [hdrTable];
    if (h.note) body.push(P([tr(h.note, { bold: true, size: 23 })], { align: D.AlignmentType.CENTER, before: 120, after: 140 }));

    groups.forEach((g) => {
      g.parts.forEach((q, pi) => {
        const pre = pi === 0 ? `س${g.num}/ ${q.branch ? q.branch + ') ' : ''}` : `     ${q.branch || 'ب'}) `;
        const mTxt = numVal(q.marks) > 0 ? `   (${q.marks} ${numVal(q.marks) <= 10 ? 'درجات' : 'درجة'})` : '';
        body.push(P([tr(pre + q.title, { bold: true, size: 25 }), tr(mTxt, { bold: true, size: 22, color: '334155' })], { before: 120, after: 60 }));

        (q.items || []).forEach((it, ii) => {
          if (q.type === 'mcq') {
            body.push(P([tr(`${ii + 1}. ${it.text}`, { size: 24 })], { after: 30 }));
            const line = (it.opts || []).filter((o) => String(o || '').trim()).map((o, oi) => `${optLetters[oi] || (oi + 1)}) ${o}${isKey && oi === (it.correct || 0) ? ' ✓' : ''}`).join('       ');
            body.push(P([tr('    ' + line, { size: 22, bold: isKey })], { after: 60 }));
          } else if (q.type === 'tf') {
            body.push(P([tr(`${ii + 1}. ${it.text}   ${isKey ? '[' + (it.ans || it.tf || 'صح') + ']' : '(       )'}`, { size: 24 })], { after: 45 }));
          } else if (q.type === 'essay') {
            if (String(it.text || '').trim()) body.push(P([tr((q.items.length > 1 ? (ii + 1) + '. ' : '') + it.text, { size: 24 })], { after: 40 }));
            if (isKey && String(it.ans || '').trim()) body.push(P([tr('الجواب النموذجي: ' + it.ans, { bold: true, size: 22, color: '0E7060' })], { after: 60 }));
          } else {
            body.push(P([tr(`${ii + 1}. ${it.text}`, { size: 24 })], { after: isKey && it.ans ? 20 : 50 }));
            if (isKey && String(it.ans || '').trim()) body.push(P([tr('    ← ' + it.ans, { bold: true, size: 22, color: '0E7060' })], { after: 55 }));
          }
        });
      });
    });

    body.push(P([
      tr((h.wish || 'تمنياتي لكم بالنجاح والتوفيق') + '                    مدرّس المادة: ' + (h.teacher || '................'), { bold: true, size: 23 }),
    ], { before: 260, border: { top: { style: D.BorderStyle.SINGLE, size: 6, color: 'CBD5E1' } } }));

    const doc = new D.Document({
      sections: [{ properties: { page: { margin: { top: 720, bottom: 720, left: 820, right: 820 } } }, children: body }],
    });
    const blob = await D.Packer.toBlob(doc);
    const fname = `أسئلة_${(h.subject || 'امتحان').replace(/\s+/g, '_')}${st.mode === 'B' ? '_نموذج_ب' : ''}${isKey ? '_الأجوبة' : ''}.docx`;
    await ctx.dl.save({ filename: fname, data: blob });
    ctx.toast('نزل ملف Word جاهز للتعديل والطباعة!');
  }

  const CLASSES_KEY = 'rb_classes_v1';
  const GRADES_LIST = [
    'الأول المتوسط', 'الثاني المتوسط', 'الثالث المتوسط',
    'الرابع العلمي', 'الخامس العلمي', 'السادس العلمي',
    'الرابع الأدبي', 'الخامس الأدبي', 'السادس الأدبي',
    'الخامس الابتدائي', 'السادس الابتدائي', 'مرحلة جامعية',
  ];
  const loadClasses = () => { try { const a = JSON.parse(localStorage.getItem(CLASSES_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const saveClasses = (arr) => { try { localStorage.setItem(CLASSES_KEY, JSON.stringify(arr)); } catch (e) {} };
  const calcSai = (s) => {
    const m1 = numVal(s.m1), m2 = numVal(s.m2), mid = numVal(s.mid), t2 = numVal(s.t2);
    const hasM1 = String(s.m1 || '').trim() !== '', hasM2 = String(s.m2 || '').trim() !== '';
    const hasMid = String(s.mid || '').trim() !== '', hasT2 = String(s.t2 || '').trim() !== '';
    const t1 = (hasM1 && hasM2) ? Math.round((m1 + m2) / 2) : (hasM1 ? m1 : (hasM2 ? m2 : null));
    const parts = [t1, hasMid ? mid : null, hasT2 ? t2 : null].filter((x) => x !== null);
    const sai = parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : null;
    return { t1, sai };
  };

  async function exportGradebookPDF(cls, hdr, ctx) {
    const rows = (cls.students || []).map((s, i) => {
      const { t1, sai } = calcSai(s);
      return `<tr style="background:${i % 2 ? '#F8FAFC' : '#fff'}">
        <td style="border:1px solid #CBD5E1;padding:6px 5px;text-align:center">${i + 1}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 8px;font-weight:700">${esc(s.name)}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 5px;text-align:center">${esc(s.m1 || '—')}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 5px;text-align:center">${esc(s.m2 || '—')}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 5px;text-align:center;font-weight:700">${t1 !== null ? t1 : '—'}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 5px;text-align:center">${esc(s.mid || '—')}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 5px;text-align:center">${esc(s.t2 || '—')}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 5px;text-align:center;font-weight:900;color:${sai !== null && sai < 50 ? '#B91C1C' : '#0F5132'}">${sai !== null ? sai : '—'}</td>
      </tr>`;
    }).join('');
    const pgHTML = `<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;padding:34px 36px;box-sizing:border-box;font-family:'Tajawal','Cairo',sans-serif;color:#0F172A">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0F172A;padding-bottom:8px;margin-bottom:12px">
        <div style="font-weight:800;font-size:13.5px"><div>${esc(hdr.country || 'جمهورية العراق')}</div><div>${esc(hdr.school || '')}</div></div>
        <div style="text-align:center"><h2 style="margin:0;font-family:'Cairo',sans-serif;font-size:18px">سجل السعي السنوي — ${esc(cls.subject)}</h2><div style="font-size:13px;color:#475569">الصف: ${esc(cls.grade)} · الشعبة: (${esc(cls.section || 'أ')}) · ${esc(hdr.year || '2025 - 2026')}</div></div>
        <div style="font-weight:800;font-size:13px;text-align:left">مدرّس المادة:<br>${esc(hdr.teacher || '................')}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr style="background:#0F5132;color:#fff">
          <th style="border:1px solid #0F5132;padding:7px 4px;width:36px">ت</th>
          <th style="border:1px solid #0F5132;padding:7px 8px;text-align:right">اسم الطالب</th>
          <th style="border:1px solid #0F5132;padding:7px 4px">شهر 1</th>
          <th style="border:1px solid #0F5132;padding:7px 4px">شهر 2</th>
          <th style="border:1px solid #0F5132;padding:7px 4px">فصل 1</th>
          <th style="border:1px solid #0F5132;padding:7px 4px">نصف السنة</th>
          <th style="border:1px solid #0F5132;padding:7px 4px">فصل 2</th>
          <th style="border:1px solid #0F5132;padding:7px 4px">السعي</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="text-align:center;font-size:10px;color:#64748B;margin-top:14px">صُمّم عبر تطبيق رتّبلي · @ratti_bli</div>
    </div>`;
    const stage = document.getElementById('stage') || (() => { const d = document.createElement('div'); d.id = 'stage'; document.body.appendChild(d); return d; })();
    stage.innerHTML = pgHTML;
    ctx.setBusy('أجهّز كشف السعيات PDF…');
    try {
      const pgs = Array.from(stage.querySelectorAll('.pg'));
      let blob;
      try { blob = await window.PX.pdf(pgs, null, { title: `سعيات ${cls.grade} ${cls.section}`, lang: 'ar' }); }
      catch (e) { blob = await window.EXP.pdf(pgs); }
      await ctx.dl.save({ filename: `كشف_سعيات_${cls.grade.replace(/\s+/g, '_')}_${cls.section || 'أ'}.pdf`, data: blob });
      ctx.toast('نزل كشف السعيات PDF جاهز للطباعة!');
    } catch (e) { ctx.toast('صار خطأ بتصدير كشف السعيات.'); }
    finally { stage.innerHTML = ''; ctx.setBusy(null); }
  }

  function open(ctx) {
    ensureStyles();
    const app = document.getElementById('app');
    const saved = loadSavedHeader();
    const st = {
      view: 'exam',       // 'exam' | 'classes'
      classes: loadClasses(),
      activeCls: 0,
      newClsOpen: false,
      newCls: { grade: saved.grade || 'الأول المتوسط', section: 'أ', subject: saved.subject || 'علوم كيمياء', names: '' },
      hdr: {
        country: saved.country || 'جمهورية العراق',
        directorate: saved.directorate || '',
        school: saved.school || '',
        subject: saved.subject || 'العلوم / الكيمياء',
        grade: saved.grade || 'الأول المتوسط',
        examTitle: 'أسئلة امتحان نصف السنة',
        year: saved.year || '2025 - 2026',
        time: 'ساعتان',
        totalMarks: '60',
        date: '/   /   2026',
        note: 'ملاحظة: أجب عن (3) أسئلة فقط، ولكل سؤال (20) درجة.',
        wish: 'تمنياتي لكم بالنجاح والتوفيق',
        teacher: saved.teacher || '',
      },
      logoDataUrl: '',
      questions: defaultSampleQuestions(),
      mode: 'A',          // 'A' | 'B'
      showKey: false,     // show model answers in preview
      twoUp: false,       // 2 copies on one A4 page
      showFormLabel: false,
      showBrand: true,
      aiText: '',
      aiBusy: false,
      lastFocusEl: null,
    };

    function renderClassesView() {
      const cls = st.classes[st.activeCls] || null;
      const showNew = st.newClsOpen || !st.classes.length;
      const passCnt = cls ? (cls.students || []).filter((s) => { const { sai } = calcSai(s); return sai !== null && sai >= 50; }).length : 0;
      const gradedCnt = cls ? (cls.students || []).filter((s) => calcSai(s).sai !== null).length : 0;
      const passPct = gradedCnt ? Math.round((passCnt / gradedCnt) * 100) : 0;

      app.innerHTML = `
        <div class="ed-top">
          <button class="btn small" id="eBack">→ الرئيسية</button>
          <div class="ed-title">📊 السعيات والصفوف (مجاني)</div>
        </div>
        <div class="wrap" style="padding-bottom:54px">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px">
            <button type="button" class="btn small ghost" id="eTabExam">📝 ورقة الامتحان</button>
            <button type="button" class="btn small" style="background:#0F5132;color:#fff" id="eTabCls">📊 السعيات والصفوف (${st.classes.length})</button>
          </div>

          ${st.classes.length ? `
          <div class="row wrap-row" style="margin-bottom:12px">
            ${st.classes.map((c, idx) => `<button type="button" class="chipbtn small ${!showNew && st.activeCls === idx ? 'on' : ''}" data-csw="${idx}">${esc(c.grade)} (${esc(c.section || 'أ')}) · ${esc(c.subject)}</button>`).join('')}
            <button type="button" class="btn small acc" id="eClsAddOpen">+ صف جديد</button>
          </div>` : ''}

          ${showNew ? `
          <div class="card">
            <h3 class="card-t">➕ صف جديد (دفتر السعيات)</h3>
            <label class="fld"><span>الصف</span>
              <select id="cGrade">${GRADES_LIST.map((g) => `<option value="${esc(g)}" ${st.newCls.grade === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>
            </label>
            <div class="grid2">
              <label class="fld"><span>الشعبة</span><input id="cSec" value="${esc(st.newCls.section)}" placeholder="أ"></label>
              <label class="fld"><span>المادة</span><input id="cSubj" value="${esc(st.newCls.subject)}" placeholder="علوم كيمياء"></label>
            </div>
            <label class="fld">
              <span>أسماء الطلاب (اكتب كل اسم في سطر، أو الصق القائمة كاملة)</span>
              <textarea id="cNames" rows="7" placeholder="أحمد علي حسن&#10;محمد كريم يوسف&#10;زينب عباس مهدي">${esc(st.newCls.names)}</textarea>
            </label>
            <div class="row wrap-row" style="margin-bottom:12px">
              <label class="btn ghost" style="flex:1;justify-content:center;border:1.5px solid #0F5132;color:#0F5132">
                <input type="file" id="cPhotoOCR" accept="image/*" hidden>📷 من صورة قائمة (استخراج تلقائي)
              </label>
            </div>
            <div class="row wrap-row">
              <button type="button" class="btn big" style="flex:1;background:#0F5132;color:#fff" id="cSaveCls">احفظ الصف ✓</button>
              ${st.classes.length ? `<button type="button" class="btn ghost" id="cCancelNew">إلغاء</button>` : ''}
            </div>
          </div>` : ''}

          ${!showNew && cls ? `
          <div class="card">
            <div class="row between wrap-row" style="margin-bottom:10px">
              <div>
                <h3 class="card-t" style="margin:0">${esc(cls.grade)} — شعبة (${esc(cls.section || 'أ')}) · ${esc(cls.subject)}</h3>
                <div class="muted small">عدد الطلاب: ${cls.students.length} · نسبة النجاح: <b style="color:#0F5132">${passPct}%</b> (${passCnt}/${gradedCnt})</div>
              </div>
              <div class="row wrap-row">
                <button type="button" class="btn small acc" id="cPdf">📄 كشف PDF للطباعة</button>
                <button type="button" class="btn small" id="cCsv">📊 تصدير Excel</button>
                <button type="button" class="btn small ghost danger" id="cDelCls">حذف الصف</button>
              </div>
            </div>
            <div style="overflow-x:auto">
              <table style="width:100%;border-collapse:collapse;font-size:13px;min-width:460px">
                <thead><tr style="background:#0F5132;color:#fff">
                  <th style="padding:7px 4px">#</th>
                  <th style="padding:7px 6px;text-align:right">اسم الطالب</th>
                  <th style="padding:7px 4px">شهر 1</th>
                  <th style="padding:7px 4px">شهر 2</th>
                  <th style="padding:7px 4px">نصف السنة</th>
                  <th style="padding:7px 4px">فصل 2</th>
                  <th style="padding:7px 4px">السعي</th>
                </tr></thead>
                <tbody>
                  ${cls.students.map((s, si) => {
                    const { sai } = calcSai(s);
                    const clr = sai === null ? '#64748B' : (sai >= 50 ? '#0F5132' : '#B91C1C');
                    return `<tr style="border-bottom:1px solid var(--line)">
                      <td style="padding:5px 4px;text-align:center;color:var(--mut)">${si + 1}</td>
                      <td style="padding:5px 6px;font-weight:700">${esc(s.name)}</td>
                      ${['m1', 'm2', 'mid', 't2'].map((k) => `<td style="padding:4px 3px;text-align:center"><input data-mk="${si}:${k}" value="${esc(s[k] || '')}" inputmode="numeric" style="width:46px;padding:5px 3px;border:1px solid var(--line);border-radius:7px;text-align:center;font-weight:700"></td>`).join('')}
                      <td style="padding:5px 4px;text-align:center;font-family:'Cairo',sans-serif;font-weight:900;color:${clr}">${sai !== null ? sai : '—'}</td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>
            <div class="row wrap-row" style="margin-top:10px">
              <input id="cAddStuInp" placeholder="أضف اسم طالب جديد…" style="flex:1;padding:8px 10px;border:1.5px solid var(--line);border-radius:10px">
              <button type="button" class="btn small acc" id="cAddStuBtn">+ إضافة طالب</button>
            </div>
          </div>` : ''}
        </div>`;

      const $ = (s) => app.querySelector(s);
      $('#eBack').onclick = () => { if (ctx && ctx.onClose) ctx.onClose(); };
      $('#eTabExam').onclick = () => { st.view = 'exam'; render(); };
      $('#eTabCls').onclick = () => { st.view = 'classes'; render(); };
      app.querySelectorAll('[data-csw]').forEach((b) => { b.onclick = () => { st.activeCls = +b.dataset.csw; st.newClsOpen = false; render(); }; });
      const addOpen = $('#eClsAddOpen'); if (addOpen) addOpen.onclick = () => { st.newClsOpen = true; render(); };
      const cancelN = $('#cCancelNew'); if (cancelN) cancelN.onclick = () => { st.newClsOpen = false; render(); };

      const cg = $('#cGrade'); if (cg) cg.onchange = () => { st.newCls.grade = cg.value; };
      const cs = $('#cSec'); if (cs) cs.oninput = () => { st.newCls.section = cs.value; };
      const csu = $('#cSubj'); if (csu) csu.oninput = () => { st.newCls.subject = csu.value; };
      const cn = $('#cNames'); if (cn) cn.oninput = () => { st.newCls.names = cn.value; };

      const ph = $('#cPhotoOCR');
      if (ph) ph.onchange = async () => {
        const f = ph.files && ph.files[0]; if (!f) return;
        if (!window.AI || !window.AI.readImages) { ctx.toast('استخراج الأسماء من الصورة يحتاج تسجيل دخول.'); return; }
        ctx.setBusy('أستخرج أسماء الطلاب من صورة القائمة…');
        try {
          const txt = await window.AI.readImages([f]);
          if (txt && txt.trim()) {
            const cleanLines = txt.split(/\n+/).map((l) => l.replace(/^[\d٠-٩\-\.\)\s]+/, '').trim()).filter((l) => l.length > 2);
            st.newCls.names = (st.newCls.names ? st.newCls.names + '\n' : '') + cleanLines.join('\n');
            ctx.toast(`تم استخراج ${cleanLines.length} اسم من الصورة!`);
          }
        } catch (e) { ctx.toast('ما كدرت أقرأ الصورة.'); }
        ctx.setBusy(null); render();
      };

      const saveB = $('#cSaveCls');
      if (saveB) saveB.onclick = () => {
        const list = st.newCls.names.split(/\n+/).map((x) => x.trim()).filter(Boolean);
        if (!list.length) { ctx.toast('اكتب اسم طالب واحد على الأقل.'); return; }
        st.classes.push({
          id: 'cls_' + Date.now(),
          grade: st.newCls.grade || 'الأول المتوسط',
          section: st.newCls.section || 'أ',
          subject: st.newCls.subject || 'علوم كيمياء',
          students: list.map((name) => ({ name, m1: '', m2: '', mid: '', t2: '' })),
        });
        saveClasses(st.classes);
        st.activeCls = st.classes.length - 1;
        st.newClsOpen = false;
        st.newCls.names = '';
        ctx.toast(`تم حفظ الصف (${list.length} طالب)!`);
        render();
      };

      app.querySelectorAll('[data-mk]').forEach((el) => {
        const [si, k] = el.dataset.mk.split(':');
        el.onchange = () => {
          cls.students[+si][k] = el.value.trim();
          saveClasses(st.classes);
          render();
        };
      });

      const addStu = $('#cAddStuBtn');
      if (addStu && cls) addStu.onclick = () => {
        const inp = $('#cAddStuInp');
        const nm = (inp && inp.value || '').trim();
        if (!nm) return;
        cls.students.push({ name: nm, m1: '', m2: '', mid: '', t2: '' });
        saveClasses(st.classes);
        render();
      };
      const pdfB = $('#cPdf'); if (pdfB && cls) pdfB.onclick = () => exportGradebookPDF(cls, st.hdr, ctx);
      const csvB = $('#cCsv'); if (csvB && cls) csvB.onclick = async () => {
        const lines = ['\uFEFFت,اسم الطالب,شهر 1,شهر 2,فصل 1,نصف السنة,فصل 2,السعي'];
        cls.students.forEach((s, i) => {
          const { t1, sai } = calcSai(s);
          lines.push([i + 1, `"${s.name.replace(/"/g, '""')}"`, s.m1 || '', s.m2 || '', t1 !== null ? t1 : '', s.mid || '', s.t2 || '', sai !== null ? sai : ''].join(','));
        });
        await ctx.dl.save({ filename: `سعيات_${cls.grade.replace(/\s+/g, '_')}_${cls.section || 'أ'}.csv`, data: new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }) });
        ctx.toast('نزل ملف Excel (.csv) بنجاح!');
      };
      const delB = $('#cDelCls'); if (delB && cls) delB.onclick = () => {
        st.classes.splice(st.activeCls, 1);
        st.activeCls = Math.max(0, st.activeCls - 1);
        saveClasses(st.classes);
        render();
      };
    }

    function render() {
      if (st.view === 'classes') { renderClassesView(); return; }
      const totalMarks = st.questions.reduce((s, q) => s + numVal(q.marks), 0);
      const target = numVal(st.hdr.totalMarks);
      const qsActive = st.mode === 'B' ? makeFormB(st.questions) : st.questions;
      const pvHTML = buildPrintablePagesHTML(st, st.showKey)[0];

      app.innerHTML = `
        <div class="ed-top">
          <button class="btn small" id="eBack">→ الرئيسية</button>
          <div class="ed-title">📝 مركز المدرّس: الامتحانات والسعيات</div>
        </div>
        <div class="wrap" style="padding-bottom:64px">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
            <button type="button" class="btn small" style="background:#0F5132;color:#fff" id="eTabExam">📝 ورقة الامتحان</button>
            <button type="button" class="btn small ghost" id="eTabCls">📊 السعيات والصفوف (${st.classes.length})</button>
          </div>
          <div class="ex-top-badges">
            <span class="ex-badge">🆓 مجاني 100% للمدرّسين</span>
            <span class="ex-badge">📊 مجموع الدرجات: ${arDigits(totalMarks)}</span>
            ${target > 0 && totalMarks !== target ? `<span class="ex-badge warn">⚠️ المجموع (${totalMarks}) يختلف عن الدرجة الكلية (${target}) — تذكّر إذا اكو ترك سؤال</span>` : ''}
          </div>

          <!-- 1. Official Iraqi Header -->
          <div class="card">
            <div class="row between wrap-row" style="margin-bottom:8px">
              <h3 class="card-t" style="margin:0">١. الترويسة الرسمية العراقية</h3>
              <button type="button" class="btn small ghost" id="eSaveHdr">💾 احفظ بياناتي للمرات الجاية</button>
            </div>
            <div class="grid2">
              <label class="fld"><span>الدولة / الوزارة</span><input data-eh="country" value="${esc(st.hdr.country)}"></label>
              <label class="fld"><span>المديرية / الجامعة (اختياري)</span><input data-eh="directorate" value="${esc(st.hdr.directorate)}" placeholder="مثلاً: مديرية تربية الأنبار"></label>
              <label class="fld"><span>المدرسة / الكلية (اختياري)</span><input data-eh="school" value="${esc(st.hdr.school)}" placeholder="مثلاً: متوسطة النور للبنين"></label>
              <label class="fld"><span>عنوان الامتحان</span><input data-eh="examTitle" value="${esc(st.hdr.examTitle)}" placeholder="أسئلة امتحان الشهر الأول / نصف السنة"></label>
              <label class="fld"><span>المادة</span><input data-eh="subject" value="${esc(st.hdr.subject)}"></label>
              <label class="fld"><span>الصف / المرحلة</span><input data-eh="grade" value="${esc(st.hdr.grade)}"></label>
              <label class="fld"><span>العام الدراسي</span><input data-eh="year" value="${esc(st.hdr.year)}"></label>
              <label class="fld"><span>اسم المدرّس</span><input data-eh="teacher" value="${esc(st.hdr.teacher)}" placeholder="الأستاذ يونس بحر الدليمي"></label>
              <label class="fld"><span>الوقت</span><input data-eh="time" value="${esc(st.hdr.time)}"></label>
              <label class="fld"><span>الدرجة الكلية</span><input data-eh="totalMarks" value="${esc(st.hdr.totalMarks)}" inputmode="numeric"></label>
              <label class="fld"><span>التاريخ</span><input data-eh="date" value="${esc(st.hdr.date)}" dir="ltr"></label>
              <label class="fld"><span>شعار المدرسة/الجامعة (اختياري)</span><input type="file" id="eLogoFile" accept="image/*"></label>
            </div>
            <label class="fld"><span>سطر الملاحظة أعلى الأسئلة</span><input data-eh="note" value="${esc(st.hdr.note)}"></label>
          </div>

          <!-- Optional Free AI Question Generator -->
          <details class="card" style="cursor:pointer">
            <summary style="font-family:'Cairo',sans-serif;font-weight:900;font-size:15px;color:var(--teal);list-style:none">✨ توليد الأسئلة تلقائياً من نص الدرس أو ملف PDF (اختياري ومجاني)</summary>
            <div style="margin-top:10px;cursor:default">
              <p class="muted small" style="margin:0 0 8px">الصق نص من الكتاب أو الملزمة، وراح نطلعلك أسئلة عراقية (تعاريف، تعاليل، فراغات، اختيارات، وصح وخطأ) ويا أجوبتها النموذجية!</p>
              <textarea id="eAiText" rows="4" placeholder="الصق نص الفصل أو الدرس هنا…">${esc(st.aiText)}</textarea>
              <div class="row wrap-row" style="margin-top:8px">
                <button type="button" class="btn acc small" id="eAiGo" ${st.aiBusy ? 'disabled' : ''}>${st.aiBusy ? 'جاري استخراج الأسئلة…' : '✨ استخرج الأسئلة والأجوبة تلقائياً'}</button>
              </div>
            </div>
          </details>

          <!-- 2. Questions Builder -->
          <div class="card">
            <div class="row between wrap-row" style="margin-bottom:8px">
              <h3 class="card-t" style="margin:0">٢. بناء الأسئلة والدرجات</h3>
              <button type="button" class="btn small ghost danger" id="eClearAll">مسح الكل والبدء من الصفر</button>
            </div>
            <div class="muted small" style="margin-bottom:4px">رموز كيميائية ورياضية سريعة (اضغط للإدراج بآخر حقل):</div>
            <div class="ex-symbar">${CHEM_SYMBOLS.map((sym) => `<button type="button" class="ex-sym" data-esym="${esc(sym)}">${esc(sym)}</button>`).join('')}</div>

            ${st.questions.map((q, qi) => `
              <div class="ex-qcard">
                <div class="ex-qhdr">
                  <div class="ex-qnum">
                    <span>${(Q_TYPES.find((t) => t.id === q.type) || {}).icon || '📝'}</span>
                    <span>بند ${qi + 1}</span>
                    <select data-qbr="${qi}" style="border:1px solid var(--line);border-radius:8px;padding:2px 6px;font-size:12px;background:var(--card)">
                      <option value="" ${!q.branch ? 'selected' : ''}>سؤال مستقل</option>
                      <option value="أ" ${q.branch === 'أ' ? 'selected' : ''}>فرع أ</option>
                      <option value="ب" ${q.branch === 'ب' ? 'selected' : ''}>فرع ب (يتبع أ)</option>
                    </select>
                  </div>
                  <div class="ex-qacts">
                    <label style="display:flex;align-items:center;gap:4px;font-size:12px;font-weight:700">الدرجة:<input data-qmk="${qi}" value="${esc(q.marks)}" inputmode="numeric" style="width:46px;padding:4px 6px;border:1px solid var(--line);border-radius:8px;text-align:center"></label>
                    <button type="button" class="ex-mini" data-qup="${qi}" ${qi === 0 ? 'disabled' : ''}>↑</button>
                    <button type="button" class="ex-mini" data-qdn="${qi}" ${qi === st.questions.length - 1 ? 'disabled' : ''}>↓</button>
                    <button type="button" class="ex-mini del" data-qdel="${qi}">✕</button>
                  </div>
                </div>
                <div class="ex-qnotes">
                  ${['أجب عن فرع واحد فقط:', 'أجب عن فرعين فقط:', 'أجب عن خمسة فقط:', 'مع التوضيح:'].map((chip) => `<button type="button" class="ex-qnchip" data-qchip="${qi}" data-val="${esc(chip)}">${esc(chip)}</button>`).join('')}
                </div>
                <label class="fld" style="margin-bottom:8px">
                  <span>منطوق السؤال</span>
                  <input data-qt="${qi}" value="${esc(q.title)}">
                </label>

                ${(q.items || []).map((it, ii) => {
                  if (q.type === 'mcq') {
                    return `<div class="ex-item-row">
                      <div style="display:flex;gap:6px;align-items:center">
                        <b style="font-size:13px">${ii + 1}.</b>
                        <input data-qi="${qi}:${ii}:text" value="${esc(it.text)}" placeholder="نص سؤال الاختيارات…" style="flex:1;padding:6px 8px;border:1px solid var(--line);border-radius:8px">
                        <button type="button" class="ex-mini del" data-idel="${qi}:${ii}">✕</button>
                      </div>
                      <div class="ex-mcq-grid">
                        ${[0, 1, 2, 3].map((oi) => `<div style="display:flex;align-items:center;gap:4px">
                          <input type="radio" name="mc_${qi}_${ii}" data-qcorr="${qi}:${ii}:${oi}" ${(it.correct || 0) === oi ? 'checked' : ''} title="الجواب الصحيح">
                          <input data-qopt="${qi}:${ii}:${oi}" value="${esc((it.opts || [])[oi] || '')}" placeholder="خيار ${['أ', 'ب', 'ج', 'د'][oi]}" style="flex:1;padding:5px 7px;border:1px solid var(--line);border-radius:7px;font-size:13px">
                        </div>`).join('')}
                      </div>
                    </div>`;
                  }
                  if (q.type === 'tf') {
                    return `<div class="ex-item-row">
                      <div style="display:flex;gap:6px;align-items:center;margin-bottom:5px">
                        <b style="font-size:13px">${ii + 1}.</b>
                        <input data-qi="${qi}:${ii}:text" value="${esc(it.text)}" placeholder="العبارة…" style="flex:1;padding:6px 8px;border:1px solid var(--line);border-radius:8px">
                        <select data-qi="${qi}:${ii}:tf" style="border:1px solid var(--line);border-radius:8px;padding:5px">
                          <option value="صح" ${(it.tf || 'صح') === 'صح' ? 'selected' : ''}>صح</option>
                          <option value="خطأ" ${it.tf === 'خطأ' ? 'selected' : ''}>خطأ</option>
                        </select>
                        <button type="button" class="ex-mini del" data-idel="${qi}:${ii}">✕</button>
                      </div>
                      <input data-qi="${qi}:${ii}:ans" value="${esc(it.ans || '')}" placeholder="التصحيح / الجواب النموذجي (اختياري)…" style="width:100%;padding:5px 8px;border:1px dashed var(--teal);border-radius:7px;font-size:12.5px">
                    </div>`;
                  }
                  return `<div class="ex-item-row">
                    <div style="display:flex;gap:6px;align-items:center;margin-bottom:5px">
                      <b style="font-size:13px">${ii + 1}.</b>
                      <input data-qi="${qi}:${ii}:text" value="${esc(it.text)}" placeholder="${q.type === 'essay' ? 'نص إضافي (اختياري إذا كتبت المسألة بمنطوق السؤال)…' : 'نص النقطة…'}" style="flex:1;padding:6px 8px;border:1px solid var(--line);border-radius:8px">
                      <button type="button" class="ex-mini del" data-idel="${qi}:${ii}">✕</button>
                    </div>
                    <input data-qi="${qi}:${ii}:ans" value="${esc(it.ans || '')}" placeholder="الجواب النموذجي (يظهر بورقة الأجوبة فقط)…" style="width:100%;padding:5px 8px;border:1px dashed var(--teal);border-radius:7px;font-size:12.5px">
                  </div>`;
                }).join('')}
                <button type="button" class="btn small ghost" data-iadd="${qi}">+ أضف نقطة جديدة</button>
              </div>
            `).join('')}

            <div id="eAddAnchor" style="margin-top:12px;font-family:'Cairo',sans-serif;font-weight:800;font-size:13.5px;color:var(--navy)">+ إضافة سؤال جديد:</div>
            <div class="ex-add-grid">
              ${Q_TYPES.map((t) => `<button type="button" class="ex-add-btn" data-addq="${t.id}">${t.icon} ${t.label}</button>`).join('')}
            </div>
          </div>

          <!-- 3. Live Preview + Form B + Answer Key + 2-Up + Downloads -->
          <div class="card" id="ePvCard" style="margin-bottom:84px">
            <h3 class="card-t">٣. معاينة ورقة الامتحان والتنزيل (جاهزة للطباعة)</h3>
            <div class="row wrap-row" style="margin-bottom:10px">
              <button type="button" class="chipbtn small ${st.mode === 'A' && !st.showKey ? 'on' : ''}" id="eModeA">📄 نموذج (أ)</button>
              <button type="button" class="chipbtn small ${st.mode === 'B' && !st.showKey ? 'on' : ''}" id="eModeB">🔀 + نموذج (ب) خلط تلقائي</button>
              <button type="button" class="chipbtn small ${st.showKey ? 'on' : ''}" id="eModeKey">✅ ورقة الأجوبة النموذجية</button>
              <button type="button" class="chipbtn small ${st.twoUp ? 'on' : ''}" id="eTwoUp">✂️ نسختين بـ A4 واحدة</button>
            </div>

            <div class="ex-pv-wrap" id="ePvWrap">
              <div class="ex-pv-box" id="ePvBox"></div>
            </div>

            <div class="row wrap-row" style="margin-top:14px">
              <button type="button" class="btn acc" id="eDlPdf">📄 تنزيل PDF جاهز للطباعة</button>
              <button type="button" class="btn" id="eDlWord">📝 تنزيل Word (.docx)</button>
              <button type="button" class="btn ghost" id="eDlKeyPdf">✅ تنزيل PDF الأجوبة النموذجية</button>
            </div>
          </div>
        </div>

        <!-- Sticky Bottom Bar (+ إضافة سؤال | √ معادلة | عرض الورقة) -->
        <div class="ex-dock">
          <button type="button" class="pri" id="eDockAdd">+ إضافة سؤال</button>
          <button type="button" id="eDockEq">√ معادلة</button>
          <button type="button" id="eDockPv">📄 عرض الورقة</button>
        </div>

        <!-- Scientific Chemistry / Physics / Math Equation Keyboard Modal -->
        <div class="ex-eq-ovl" id="eEqOvl">
          <div class="ex-eq-box">
            <div class="ex-eq-top">
              <b style="font-family:'Cairo',sans-serif;font-size:16px;color:var(--navy)">معادلة علمية</b>
              <label style="border:1px solid var(--teal);color:var(--teal);padding:4px 10px;border-radius:99px;font-family:'Cairo',sans-serif;font-size:12.5px;font-weight:800;cursor:pointer">
                <input type="file" id="eEqPhoto" accept="image/*" hidden>📷 صوّرها
              </label>
              <button type="button" id="eEqCancel" style="border:0;background:none;color:var(--mut);font-family:'Cairo',sans-serif;font-weight:800;font-size:14px;cursor:pointer">إلغاء</button>
            </div>
            <input id="eEqInput" class="ex-eq-in" placeholder="2H₂ + O₂ → 2H₂O" dir="ltr">
            <div class="ex-eq-tabs" id="eEqTabs">
              <button type="button" class="ex-eq-tab on" data-eqtab="chem">كيمياء</button>
              <button type="button" class="ex-eq-tab" data-eqtab="phys">فيزياء</button>
              <button type="button" class="ex-eq-tab" data-eqtab="math">رياضيات ورموز</button>
              <button type="button" class="ex-eq-tab" data-eqtab="comp">مركّبات جاهزة</button>
            </div>
            <div class="ex-eq-grid" id="eEqGrid"></div>
            <div style="display:grid;grid-template-columns:1fr 1fr 2fr;gap:8px">
              <button type="button" class="btn small ghost" id="eEqBack">⌫ مسح</button>
              <button type="button" class="btn small ghost" id="eEqClear">تفريغ</button>
              <button type="button" class="btn small" style="background:#0F5132;color:#fff" id="eEqInsert">إدراج بالسؤال ✓</button>
            </div>
          </div>
        </div>`;

      // Mount scaled A4 preview cleanly to mobile viewport width
      const pvWrap = app.querySelector('#ePvWrap');
      const pvBox = app.querySelector('#ePvBox');
      const availW = Math.min(540, Math.max(260, (pvWrap.clientWidth || 340) - 4));
      const sc = availW / 794;
      pvBox.style.width = Math.round(794 * sc) + 'px';
      pvBox.style.height = Math.round(1123 * sc) + 'px';
      pvBox.innerHTML = `<div style="transform:scale(${sc});transform-origin:top left;width:794px;height:1123px">${pvHTML}</div>`;

      // Wire events
      const $ = (s) => app.querySelector(s);
      $('#eBack').onclick = () => { if (ctx && ctx.onClose) ctx.onClose(); };
      $('#eTabCls').onclick = () => { st.view = 'classes'; render(); };
      $('#eSaveHdr').onclick = () => { saveHeader(st.hdr); ctx.toast('تم حفظ بياناتك الرسمية للتعبئة التلقائية بالمرات الجاية!'); };
      $('#eClearAll').onclick = () => { st.questions = [{ id: 'q' + Date.now(), type: 'def', marks: 10, branch: '', title: 'عرّف ما يأتي:', items: [{ text: '', ans: '' }] }]; render(); };

      const insertIntoFocused = (val) => {
        const el = st.lastFocusEl;
        if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && document.body.contains(el)) {
          const pos = el.selectionStart != null ? el.selectionStart : el.value.length;
          const end = el.selectionEnd != null ? el.selectionEnd : pos;
          el.value = el.value.slice(0, pos) + val + el.value.slice(end);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.focus();
          return true;
        }
        navigator.clipboard && navigator.clipboard.writeText(val).catch(() => {});
        ctx.toast('تم نسخ المعادلة: ' + val);
        return false;
      };

      app.querySelectorAll('input, textarea').forEach((el) => {
        if (el.id === 'eEqInput') return;
        el.addEventListener('focus', () => { st.lastFocusEl = el; });
      });
      app.querySelectorAll('[data-esym]').forEach((b) => { b.onclick = () => insertIntoFocused(b.dataset.esym); });
      app.querySelectorAll('[data-qchip]').forEach((b) => {
        b.onclick = () => {
          const q = st.questions[+b.dataset.qchip];
          if (!q) return;
          q.title = b.dataset.val + ' ' + q.title.replace(/^(أجب عن [^:]+:\s*|مع التوضيح:\s*)/, '');
          render();
        };
      });

      // Sticky Bottom Dock + Scientific Equation Keyboard Modal
      $('#eDockAdd').onclick = () => { const a = $('#eAddAnchor'); if (a) a.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      $('#eDockPv').onclick = () => { const c = $('#ePvCard'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

      const EQ_BANKS = {
        chem: ['Fe', 'Cu', 'Zn', 'Ag', 'Na', 'Cl', 'H', 'O', 'C', 'N', 'Ca', 'Mg', '₂', '₃', '₄', '⁺', '⁻', '²⁺', '+', '→', '⇌', '—Δ→', '↑', '↓', '2', '3', '4', '(g)', '(l)', '(s)', '(aq)', 'mol', '°C', 'g/cm³', 'pH', '='],
        phys: ['Δ', 'Ω', 'μ', 'λ', 'θ', 'ρ', 'π', '°C', 'm/s', 'm/s²', 'kg', 'cm³', 'N', 'J', 'W', 'V', 'A', 'Hz', 'F=ma', 'ρ=m/V', 'V=IR', 'E=mc²', '×10⁻', '×10'],
        math: ['÷', '×', '±', '√(', ')', '(', '²', '³', 'ⁿ', '=', '≠', '≤', '≥', '∞', '∑', '∫', 'sin', 'cos', 'tan', 'log', '½', '¼', '¾', '%'],
        comp: ['H₂O', 'CO₂', 'O₂', 'H₂', 'N₂', 'NaCl', 'HCl', 'H₂SO₄', 'NaOH', 'CaCO₃', 'NH₃', 'CH₄', 'Fe₂O₃', 'CuSO₄', 'ZnCl₂', 'AgNO₃', 'HNO₃', 'KMnO₄'],
      };
      const eqOvl = $('#eEqOvl');
      const eqIn = $('#eEqInput');
      const eqGrid = $('#eEqGrid');
      const fillEqTab = (tab) => {
        app.querySelectorAll('[data-eqtab]').forEach((t) => t.classList.toggle('on', t.dataset.eqtab === tab));
        eqGrid.innerHTML = (EQ_BANKS[tab] || EQ_BANKS.chem).map((k) => `<button type="button" class="ex-eq-key" data-eqk="${esc(k)}">${esc(k)}</button>`).join('');
        eqGrid.querySelectorAll('[data-eqk]').forEach((kb) => {
          kb.onclick = () => {
            const pos = eqIn.selectionStart != null ? eqIn.selectionStart : eqIn.value.length;
            const end = eqIn.selectionEnd != null ? eqIn.selectionEnd : pos;
            eqIn.value = eqIn.value.slice(0, pos) + kb.dataset.eqk + eqIn.value.slice(end);
            eqIn.focus();
          };
        });
      };
      fillEqTab('chem');
      app.querySelectorAll('[data-eqtab]').forEach((t) => { t.onclick = () => fillEqTab(t.dataset.eqtab); });
      $('#eDockEq').onclick = () => { eqOvl.classList.add('open'); setTimeout(() => eqIn.focus(), 60); };
      $('#eEqCancel').onclick = () => eqOvl.classList.remove('open');
      eqOvl.onclick = (e) => { if (e.target === eqOvl) eqOvl.classList.remove('open'); };
      $('#eEqBack').onclick = () => { eqIn.value = eqIn.value.slice(0, -1); eqIn.focus(); };
      $('#eEqClear').onclick = () => { eqIn.value = ''; eqIn.focus(); };
      $('#eEqInsert').onclick = () => {
        const val = eqIn.value.trim();
        if (!val) { eqOvl.classList.remove('open'); return; }
        insertIntoFocused(' ' + val + ' ');
        eqIn.value = '';
        eqOvl.classList.remove('open');
      };
      const eqPhoto = $('#eEqPhoto');
      if (eqPhoto) eqPhoto.onchange = async () => {
        const f = eqPhoto.files && eqPhoto.files[0]; if (!f) return;
        if (!window.AI || !window.AI.readImages) { ctx.toast('استخراج المعادلة من الصورة يحتاج تسجيل دخول.'); return; }
        ctx.setBusy('أقرأ المعادلة من الصورة…');
        try {
          const txt = await window.AI.readImages([f]);
          if (txt && txt.trim()) { eqIn.value = txt.trim().split('\n')[0].slice(0, 120); ctx.toast('انقرت المعادلة من الصورة!'); }
        } catch (e) { ctx.toast('ما كدرت أقرأ الصورة.'); }
        ctx.setBusy(null);
      };

      const refreshPvOnly = () => {
        const html = buildPrintablePagesHTML(st, st.showKey)[0];
        const w = Math.min(540, Math.max(260, (pvWrap.clientWidth || 340) - 4));
        const s0 = w / 794;
        pvBox.style.width = Math.round(794 * s0) + 'px';
        pvBox.style.height = Math.round(1123 * s0) + 'px';
        pvBox.innerHTML = `<div style="transform:scale(${s0});transform-origin:top left;width:794px;height:1123px">${html}</div>`;
      };

      app.querySelectorAll('[data-eh]').forEach((el) => {
        el.oninput = () => { st.hdr[el.dataset.eh] = el.value; refreshPvOnly(); };
      });
      const logoF = $('#eLogoFile');
      if (logoF) logoF.onchange = () => {
        const f = logoF.files && logoF.files[0];
        if (!f) return;
        const fr = new FileReader();
        fr.onload = () => { st.logoDataUrl = fr.result; render(); };
        fr.readAsDataURL(f);
      };

      app.querySelectorAll('[data-qbr]').forEach((el) => { el.onchange = () => { st.questions[+el.dataset.qbr].branch = el.value; render(); }; });
      app.querySelectorAll('[data-qmk]').forEach((el) => { el.oninput = () => { st.questions[+el.dataset.qmk].marks = el.value; refreshPvOnly(); }; });
      app.querySelectorAll('[data-qt]').forEach((el) => { el.oninput = () => { st.questions[+el.dataset.qt].title = el.value; refreshPvOnly(); }; });
      app.querySelectorAll('[data-qup]').forEach((b) => { b.onclick = () => { const i = +b.dataset.qup; if (i > 0) { [st.questions[i - 1], st.questions[i]] = [st.questions[i], st.questions[i - 1]]; render(); } }; });
      app.querySelectorAll('[data-qdn]').forEach((b) => { b.onclick = () => { const i = +b.dataset.qdn; if (i < st.questions.length - 1) { [st.questions[i + 1], st.questions[i]] = [st.questions[i], st.questions[i + 1]]; render(); } }; });
      app.querySelectorAll('[data-qdel]').forEach((b) => { b.onclick = () => { st.questions.splice(+b.dataset.qdel, 1); render(); }; });

      app.querySelectorAll('[data-qi]').forEach((el) => {
        const [qi, ii, field] = el.dataset.qi.split(':');
        const handler = () => { st.questions[+qi].items[+ii][field] = el.value; refreshPvOnly(); };
        el.oninput = handler;
        el.onchange = handler;
      });
      app.querySelectorAll('[data-qopt]').forEach((el) => {
        const [qi, ii, oi] = el.dataset.qopt.split(':').map(Number);
        el.oninput = () => {
          const it = st.questions[qi].items[ii];
          it.opts = it.opts || ['', '', '', ''];
          it.opts[oi] = el.value;
          refreshPvOnly();
        };
      });
      app.querySelectorAll('[data-qcorr]').forEach((el) => {
        const [qi, ii, oi] = el.dataset.qcorr.split(':').map(Number);
        el.onchange = () => { st.questions[qi].items[ii].correct = oi; refreshPvOnly(); };
      });
      app.querySelectorAll('[data-idel]').forEach((b) => {
        const [qi, ii] = b.dataset.idel.split(':').map(Number);
        b.onclick = () => { st.questions[qi].items.splice(ii, 1); render(); };
      });
      app.querySelectorAll('[data-iadd]').forEach((b) => {
        const qi = +b.dataset.iadd;
        b.onclick = () => {
          const q = st.questions[qi];
          if (q.type === 'mcq') q.items.push({ text: '', opts: ['', '', '', ''], correct: 0 });
          else if (q.type === 'tf') q.items.push({ text: '', tf: 'صح', ans: 'صح' });
          else q.items.push({ text: '', ans: '' });
          render();
        };
      });
      app.querySelectorAll('[data-addq]').forEach((b) => {
        b.onclick = () => {
          const t = Q_TYPES.find((x) => x.id === b.dataset.addq) || Q_TYPES[0];
          const newItem = t.id === 'mcq' ? { text: '', opts: ['', '', '', ''], correct: 0 }
            : t.id === 'tf' ? { text: '', tf: 'صح', ans: 'صح' }
            : { text: '', ans: '' };
          st.questions.push({ id: 'q' + Date.now(), type: t.id, marks: 10, branch: '', title: t.defaultTitle, items: [newItem] });
          render();
        };
      });

      $('#eModeA').onclick = () => { st.mode = 'A'; st.showKey = false; render(); };
      $('#eModeB').onclick = () => { st.mode = 'B'; st.showKey = false; st.showFormLabel = true; render(); ctx.toast('تم خلط الأسئلة والخيارات لتوليد نموذج (ب) لمنع الغش!'); };
      $('#eModeKey').onclick = () => { st.showKey = !st.showKey; render(); };
      $('#eTwoUp').onclick = () => { st.twoUp = !st.twoUp; if (st.twoUp) st.showKey = false; render(); };

      const aiInp = $('#eAiText');
      if (aiInp) aiInp.oninput = () => { st.aiText = aiInp.value; };
      const aiBtn = $('#eAiGo');
      if (aiBtn) aiBtn.onclick = async () => {
        if (!st.aiText.trim()) { ctx.toast('الصق نص الدرس أولاً.'); return; }
        if (!window.AI || !window.AI.ask) { ctx.toast('سجّل دخولك لاستخدام التوليد الذكي، أو اكتب الأسئلة يدوياً مجاناً.'); return; }
        st.aiBusy = true; render();
        try {
          const prompt = `أنت مدرّس عراقي خبير. من نص الدرس التالي فقط (بدون إضافات خارجية)، صمّم ورقة امتحان عراقية منظمة تشمل: سؤال تعاريف (def)، سؤال تعاليل (why)، سؤال فراغات (fill)، سؤال اختيارات 4 خيارات (mcq)، وسؤال صح وخطأ (tf) مع الجواب النموذجي لكل نقطة.
أعد JSON صالح فقط بهذا الشكل:
{"questions":[{"type":"def","marks":10,"branch":"أ","title":"عرّف ما يأتي:","items":[{"text":"...","ans":"..."}]},{"type":"why","marks":10,"branch":"ب","title":"علّل ما يأتي:","items":[{"text":"...","ans":"..."}]},{"type":"fill","marks":20,"branch":"","title":"املأ الفراغات الآتية:","items":[{"text":"... ...................","ans":"..."}]},{"type":"mcq","marks":20,"branch":"","title":"اختر الإجابة الصحيحة:","items":[{"text":"...","opts":["...","...","...","..."],"correct":0}]},{"type":"tf","marks":10,"branch":"","title":"ضع كلمة (صح) أو (خطأ):","items":[{"text":"...","tf":"صح","ans":"صح"}]}]}

نص الدرس:
${st.aiText.slice(0, 12000)}`;
          const res = await window.AI.ask(prompt, { json: true });
          const val = (res && res.value) ? res.value : res;
          if (val && Array.isArray(val.questions) && val.questions.length) {
            st.questions = val.questions.map((q, i) => Object.assign({ id: 'ai' + i, marks: 10, branch: '', items: [] }, q));
            ctx.toast('تم استخراج أسئلة الامتحان والأجوبة النموذجية بنجاح!');
          } else {
            ctx.toast('ما طلع تنسيق الأسئلة صحيح، جرّب مرة ثانية.');
          }
        } catch (e) { ctx.toast('تعذر الاتصال بالذكاء الاصطناعي — تكدر تكتب أسئلتك يدوياً مجاناً.'); }
        finally { st.aiBusy = false; render(); }
      };

      const doPdf = async (isKey) => {
        const stage = document.getElementById('stage') || (() => { const d = document.createElement('div'); d.id = 'stage'; document.body.appendChild(d); return d; })();
        stage.innerHTML = buildPrintablePagesHTML(st, isKey).join('');
        const pgs = Array.from(stage.querySelectorAll('.pg'));
        ctx.setBusy(isKey ? 'أجهّز PDF الأجوبة النموذجية…' : 'أجهّز ورقة الامتحان PDF…');
        try {
          const fname = `أسئلة_${(st.hdr.subject || 'امتحان').replace(/\s+/g, '_')}${st.mode === 'B' ? '_نموذج_ب' : ''}${isKey ? '_الأجوبة' : ''}`;
          let blob;
          try { blob = await window.PX.pdf(pgs, null, { title: fname, lang: 'ar' }); }
          catch (e) { blob = await window.EXP.pdf(pgs); }
          await ctx.dl.save({ filename: fname + '.pdf', data: blob });
          ctx.toast('نزلت ورقة الامتحان PDF جاهزة للطباعة!');
        } catch (e) {
          console.error(e);
          ctx.toast('صار خطأ بتصدير الـ PDF.');
        } finally {
          stage.innerHTML = '';
          ctx.setBusy(null);
        }
      };

      $('#eDlPdf').onclick = () => doPdf(false);
      $('#eDlKeyPdf').onclick = () => doPdf(true);
      $('#eDlWord').onclick = () => exportExamWord(st, st.showKey, ctx);
    }

    render();
  }

  window.EXAM = { open };
})();
