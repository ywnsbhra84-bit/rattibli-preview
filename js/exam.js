/* رتّبلي — صانع ورقة الامتحان العراقية ودفتر السعيات للمدرّسين (مجاني 100% — v2.4.0) */
(function () {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const arDigits = (s) => String(s == null ? '' : s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
  const numVal = (v) => {
    const n = Number(String(v || '0').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\d.]/g, ''));
    return isFinite(n) ? n : 0;
  };

  /* Render clean scientific notation (stacked fractions, roots with overbar, Δ reaction arrows, sup/sub) */
  function formatSciHTML(raw) {
    let s = esc(raw);
    // Reaction arrow with heat Δ above: —Δ→ or -Δ->
    s = s.replace(/—Δ→|-Δ-&gt;/g, '<span class="ex-rxn"><span class="ex-rxn-t">Δ</span><span class="ex-rxn-a">⟶</span></span>');
    // Stacked fraction: frac(num,den) or \frac{num}{den}
    s = s.replace(/frac\(([^,()]+),\s*([^()]+)\)/g, '<span class="ex-frac"><span class="ex-fnum">$1</span><span class="ex-fden">$2</span></span>');
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '<span class="ex-frac"><span class="ex-fnum">$1</span><span class="ex-fden">$2</span></span>');
    // Cube / Square roots with overbar: ∛(x) and √(x)
    s = s.replace(/∛\(([^()]+)\)/g, '<span class="ex-sqrt"><span class="ex-sqsym">∛</span><span class="ex-rad">$1</span></span>');
    s = s.replace(/√\(([^()]+)\)/g, '<span class="ex-sqrt"><span class="ex-sqsym">√</span><span class="ex-rad">$1</span></span>');
    // Superscript ^{...} and subscript _{...}
    s = s.replace(/\^\{([^{}]+)\}/g, '<sup class="ex-sup">$1</sup>');
    s = s.replace(/_\{([^{}]+)\}/g, '<sub class="ex-sub">$1</sub>');
    return s;
  }

  /* Plain-text readable conversion for Word (.docx) export */
  function formatSciPlain(raw) {
    let s = String(raw == null ? '' : raw);
    s = s.replace(/frac\(([^,()]+),\s*([^()]+)\)/g, '($1 / $2)');
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1 / $2)');
    s = s.replace(/\^\{([^{}]+)\}/g, '^$1');
    s = s.replace(/_\{([^{}]+)\}/g, '_$1');
    return s;
  }

  const STORAGE_KEY = 'rb_exam_header_v1';
  const DRAFT_KEY = 'rb_exam_draft_v1';
  const ARCHIVE_KEY = 'rb_exam_archive_v1';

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
  const loadDraft = () => {
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) { return null; }
  };
  const saveDraft = (st) => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        hdr: st.hdr,
        questions: st.questions,
        copiesPerPage: st.copiesPerPage,
        showFormLabel: st.showFormLabel,
        showBrand: st.showBrand,
      }));
    } catch (e) {}
  };
  const loadArchive = () => {
    try { const a = JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  };
  const saveArchive = (arr) => {
    try { localStorage.setItem(ARCHIVE_KEY, JSON.stringify(arr.slice(0, 30))); } catch (e) {}
  };

  const Q_TYPES = [
    { id: 'def', icon: '📖', label: 'عرّف ما يأتي', defaultTitle: 'عرّف ما يأتي:' },
    { id: 'why', icon: '💡', label: 'علّل ما يأتي', defaultTitle: 'علّل ما يأتي:' },
    { id: 'fill', icon: '✍️', label: 'املأ الفراغات', defaultTitle: 'املأ الفراغات الآتية بما يناسبها:' },
    { id: 'mcq', icon: '☑️', label: 'اختر الإجابة', defaultTitle: 'اختر الإجابة الصحيحة من بين الأقواس:' },
    { id: 'tf', icon: '✔️', label: 'صح أم خطأ', defaultTitle: 'ضع كلمة (صح) أو (خطأ) أمام كل عبارة مما يأتي:' },
    { id: 'essay', icon: '🧮', label: 'سؤال / مسألة / فرعين', defaultTitle: 'أجب عما يأتي:' },
  ];

  const CHEM_SYMBOLS = ['²', '³', '₂', '₃', '₄', '⁺', '⁻', '₊', '₋', '±', '√()', '∛()', '→', '⇌', '°C', 'Δ', '×', '÷'];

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
      [data-theme="dark"] .ex-qnum{color:#F8FAFC}
      .ex-qacts{display:flex;gap:5px;align-items:center}
      .ex-mini{border:1px solid var(--line);background:var(--card,#fff);color:var(--ink);border-radius:8px;min-width:32px;height:32px;cursor:pointer;font-size:13px;font-weight:800;display:inline-grid;place-items:center;padding:0 7px}
      .ex-mini.del{color:#B3261E;border-color:#F3C8C5}
      .ex-item-row{background:var(--card,#fff);border:1px solid var(--line);border-radius:11px;padding:9px;margin-bottom:7px}
      .ex-mcq-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}
      .ex-symbar{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0 10px;direction:ltr;justify-content:flex-end}
      .ex-sym{border:1px solid var(--line);background:var(--card,#fff);color:var(--ink);border-radius:8px;padding:3px 9px;font-size:13.5px;font-weight:800;cursor:pointer;direction:ltr;unicode-bidi:isolate}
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
      .ex-eq-box{width:100%;max-width:540px;background:var(--card,#fff);border-radius:24px 24px 0 0;padding:14px 14px 18px;box-shadow:0 -12px 36px rgba(0,0,0,.28);max-height:88vh;overflow:auto}
      .ex-eq-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px}
      .ex-eq-in{width:100%;min-height:54px;border:2px solid #0F5132;border-radius:14px;padding:10px 12px;font-size:19px;font-weight:800;text-align:center;direction:ltr;background:var(--paper,#fff);color:var(--ink);margin-bottom:6px;font-family:'Cambria Math','Segoe UI',system-ui,sans-serif}
      .ex-eq-live{min-height:30px;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800;color:#0F5132;background:rgba(15,81,50,.06);border-radius:10px;padding:4px 10px;margin-bottom:8px;direction:ltr}
      [data-theme="dark"] .ex-eq-live{color:#5EEAD4;background:rgba(20,184,166,.12)}
      .ex-eq-tpls{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-bottom:8px;direction:ltr}
      .ex-eq-tpl{min-height:42px;border:1.5px solid rgba(15,81,50,.28);background:#E9F5F0;color:#0F5132;border-radius:12px;font-weight:900;font-size:14.5px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:2px;direction:ltr;unicode-bidi:isolate}
      [data-theme="dark"] .ex-eq-tpl{background:rgba(16,138,120,.22);color:#A7F3D0;border-color:rgba(94,234,212,.3)}
      .ex-eq-tpl:active{transform:scale(.95)}
      .ex-eq-tabs{display:flex;gap:5px;overflow-x:auto;padding-bottom:6px;margin-bottom:6px;scrollbar-width:none}
      .ex-eq-tabs::-webkit-scrollbar{display:none}
      .ex-eq-tab{flex:0 0 auto;border:1px solid var(--line);background:var(--paper,#F1F5F9);color:var(--ink);border-radius:999px;padding:5px 11px;font-family:'Cairo',sans-serif;font-weight:800;font-size:12px;cursor:pointer}
      .ex-eq-tab.on{background:#0F5132;color:#fff;border-color:#0F5132}
      .ex-eq-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin-bottom:10px;direction:ltr}
      .ex-eq-key{min-height:40px;border:1px solid var(--line);background:var(--paper,#F4F8F6);color:var(--ink);border-radius:10px;font-weight:800;font-size:14px;cursor:pointer;display:grid;place-items:center;padding:2px;direction:ltr;unicode-bidi:isolate;font-family:'Cambria Math','Segoe UI',system-ui,sans-serif}
      .ex-eq-key:active{background:#DDF2EC}
      .ex-eq-acts{display:grid;grid-template-columns:44px 44px 54px 1fr 1.6fr;gap:6px;direction:ltr}
      .ex-eq-acts button{min-height:42px;border-radius:12px;font-family:'Cairo',sans-serif;font-weight:800;font-size:13.5px;cursor:pointer;border:1.5px solid var(--line);background:var(--paper,#F8FAFC);color:var(--ink)}
      .ex-eq-acts button.ins{background:#0F5132;color:#fff;border-color:#0F5132}
      /* Printed scientific typography inside exam papers */
      .ex-frac{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:1.1;margin:0 3px;direction:ltr;unicode-bidi:isolate;font-size:.9em}
      .ex-fnum{border-bottom:1.2px solid currentColor;padding:0 4px 1px;text-align:center}
      .ex-fden{padding:1px 4px 0;text-align:center}
      .ex-sqrt{display:inline-flex;align-items:baseline;direction:ltr;unicode-bidi:isolate;margin:0 2px}
      .ex-sqsym{font-weight:900;margin-right:1px}
      .ex-rad{border-top:1.3px solid currentColor;padding:0 3px;line-height:1.15}
      .ex-rxn{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:.85;margin:0 4px;direction:ltr;unicode-bidi:isolate}
      .ex-rxn-t{font-size:.72em;font-weight:900;margin-bottom:-2px}
      .ex-rxn-a{font-size:1.1em;font-weight:900}
      .ex-sup{font-size:.74em;vertical-align:super;line-height:0}
      .ex-sub{font-size:.74em;vertical-align:sub;line-height:0}
      .ex-copies-bar{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0 10px}
      .ex-copies-bar button{min-height:38px;border-radius:11px;border:1.5px solid var(--line);background:var(--card,#fff);color:var(--ink);font-family:'Cairo',sans-serif;font-weight:800;font-size:12.5px;cursor:pointer;padding:4px 6px}
      .ex-copies-bar button.on{background:#16223F;color:#F7CE68;border-color:#16223F}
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

  /* Proportional renderer: scale factor k cleanly shrinks EVERY font/padding/gap natively for PX.pdf & preview */
  function renderExamBodyHTML(st, qs, isKey, copies, k) {
    const h = st.hdr;
    const groups = groupQuestions(qs);
    const totalActual = qs.reduce((s, q) => s + numVal(q.marks), 0);
    const shownTotal = h.totalMarks ? h.totalMarks : totalActual;
    const formTag = st.mode === 'B' ? ' — نموذج (ب)' : (st.showFormLabel ? ' — نموذج (أ)' : '');
    const keyTag = isKey ? ' (الأجوبة النموذجية)' : '';

    const sc = k || (copies === 3 ? 0.62 : copies === 2 ? 0.78 : 1);
    const px = (v) => (v * sc).toFixed(2) + 'px';
    const fs = (14.4 * sc).toFixed(2);
    const lh = (copies === 3 ? 1.32 : copies === 2 ? 1.42 : 1.62).toFixed(2);
    const padV = Math.max(6, Math.round((copies === 3 ? 10 : copies === 2 ? 14 : 30) * sc));
    const padH = Math.max(16, Math.round((copies === 3 ? 22 : copies === 2 ? 26 : 40) * sc));

    const optLetters = ['أ', 'ب', 'ج', 'د'];
    const qHTML = groups.map((g) => {
      const multi = g.parts.length > 1;
      const partsHTML = g.parts.map((q, pi) => {
        const prefix = pi === 0
          ? `<span style="font-weight:900">س${g.num}/</span> ${q.branch ? `<span style="font-weight:800">${esc(q.branch)})</span> ` : ''}`
          : `<span style="font-weight:800;margin-right:${px(24)}">${esc(q.branch || 'ب')})</span> `;
        const marksTxt = numVal(q.marks) > 0 ? `(${q.marks} ${numVal(q.marks) <= 10 ? 'درجات' : 'درجة'})` : '';

        let itemsHTML = '';
        if (q.type === 'def' && !isKey) {
          /* Horizontal side-by-side layout for definitions (saves paper cleanly!) */
          const items = (q.items || []).filter((it) => String(it.text || '').trim());
          const maxLen = items.reduce((m, it) => Math.max(m, String(it.text || '').trim().length), 0);
          const cols = maxLen <= 22 ? 3 : maxLen <= 40 ? 2 : 1;
          itemsHTML = `<div style="display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:${px(3)} ${px(14)};margin:${px(3)} ${px(24)} 0">
            ${items.map((it, ii) => {
              const txt = String(it.text || '').trim();
              const spanAll = cols > 1 && txt.length > 42 ? `grid-column:1 / -1;` : '';
              return `<div style="${spanAll}">${ii + 1}. ${formatSciHTML(txt)}</div>`;
            }).join('')}
          </div>`;
        } else if (q.type === 'mcq') {
          itemsHTML = (q.items || []).map((it, ii) => {
            const optsRow = (it.opts || []).filter((o) => String(o || '').trim()).map((o, oi) => {
              const isCorr = isKey && oi === (it.correct || 0);
              return `<span style="${isCorr ? 'background:#DDF2EC;color:#0A5C4E;font-weight:900;padding:1px 5px;border-radius:4px;border:1px solid #108A78' : ''}">${optLetters[oi] || (oi + 1)}) ${formatSciHTML(o)}${isCorr ? ' ✓' : ''}</span>`;
            }).join('');
            return `<div style="margin:${px(3.5)} ${px(22)} 0">
              <div>${ii + 1}. ${formatSciHTML(it.text)}</div>
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:${px(5)};margin:${px(1.5)} ${px(12)} ${px(1.5)};font-size:${px(13.2)}">${optsRow}</div>
            </div>`;
          }).join('');
        } else if (q.type === 'tf') {
          /* Always 1 item per line for True/False */
          itemsHTML = (q.items || []).map((it, ii) => `
            <div style="margin:${px(3)} ${px(22)} 0;display:flex;justify-content:space-between;gap:10px">
              <span>${ii + 1}. ${formatSciHTML(it.text)}</span>
              ${isKey ? `<span style="color:#0E7060;font-weight:900;white-space:nowrap">[${formatSciHTML(it.ans || it.tf || 'صح')}]</span>` : `<span style="color:#475569;white-space:nowrap">( &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; )</span>`}
            </div>`).join('');
        } else if (q.type === 'essay') {
          itemsHTML = (q.items || []).map((it, ii) => {
            const hasTxt = String(it.text || '').trim();
            const hasAns = isKey && String(it.ans || '').trim();
            return `${hasTxt ? `<div style="margin:${px(3)} ${px(22)} 0">${q.items.length > 1 ? (ii + 1) + '. ' : ''}${formatSciHTML(it.text)}</div>` : ''}
              ${hasAns ? `<div style="margin:${px(2.5)} ${px(22)} 0;padding:${px(3)} ${px(8)};background:#EEF8F5;border-right:3px solid #108A78;color:#0B4F43;font-size:${px(13)};font-weight:700">الجواب النموذجي: ${formatSciHTML(it.ans)}</div>` : ''}`;
          }).join('');
        } else {
          /* fill, why, and def in Answer Key mode: 1 item per line */
          itemsHTML = (q.items || []).map((it, ii) => `
            <div style="margin:${px(3)} ${px(22)} 0">
              <div>${ii + 1}. ${formatSciHTML(it.text)}</div>
              ${isKey && String(it.ans || '').trim() ? `<div style="margin:${px(1.5)} ${px(12)} ${px(1.5)};color:#0E7060;font-weight:700;font-size:${px(12.8)}">← ${formatSciHTML(it.ans)}</div>` : ''}
            </div>`).join('');
        }

        const mb = multi && pi === 0 ? px(6) : px(9.5);
        return `<div style="margin-bottom:${mb}">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
            <div style="font-weight:800">${prefix}${formatSciHTML(q.title)}</div>
            ${marksTxt ? `<div style="font-weight:800;white-space:nowrap;font-size:${px(13.2)}">${esc(marksTxt)}</div>` : ''}
          </div>
          ${itemsHTML}
        </div>`;
      }).join('');
      return `<div>${partsHTML}</div>`;
    }).join('');

    const titleBox = `
      <div style="display:grid;grid-template-columns:1fr 1.25fr 1fr;gap:${px(6)};align-items:start;border-bottom:${Math.max(1.3, 2 * sc).toFixed(1)}px solid #0F172A;padding-bottom:${px(8)};margin-bottom:${px(7)};font-size:${px(13)};line-height:${(copies >= 2 ? 1.38 : 1.5).toFixed(2)}">
        <div style="font-weight:800;text-align:right">
          <div>${esc(h.country || 'جمهورية العراق')}</div>
          ${h.directorate ? `<div>${esc(h.directorate)}</div>` : ''}
          ${h.school ? `<div>${esc(h.school)}</div>` : ''}
          <div>المادة: ${esc(h.subject || 'الكيمياء')}</div>
          <div>الصف: ${esc(h.grade || 'الأول المتوسط')}</div>
        </div>
        <div style="text-align:center;font-weight:900">
          ${st.logoDataUrl ? `<img src="${st.logoDataUrl}" style="width:${px(42)};height:${px(42)};object-fit:contain;margin:0 auto 2px;display:block">` : ''}
          <div style="font-family:'Cairo',sans-serif;font-size:${px(16)};color:#0F172A">${esc(h.examTitle || 'أسئلة امتحان نصف السنة')}${esc(formTag)}${esc(keyTag)}</div>
          <div style="font-size:${px(13)};color:#334155">للعام الدراسي ${esc(h.year || '2025 - 2026')}</div>
        </div>
        <div style="font-weight:800;text-align:left;direction:rtl">
          <div>الوقت: ${esc(h.time || 'ساعتان')}</div>
          <div>الدرجة: ${esc(shownTotal)}</div>
          <div>التاريخ: ${esc(h.date || '/   /   2026')}</div>
        </div>
      </div>
      ${h.note ? `<div style="text-align:center;font-weight:800;font-size:${px(13.2)};margin-bottom:${px(7)};color:#0F172A">${formatSciHTML(h.note)}</div>` : ''}`;

    const footer = `
      <div style="margin-top:auto;padding-top:${px(7)};border-top:1px solid #CBD5E1;display:flex;justify-content:space-between;align-items:center;font-size:${px(12.6)};font-weight:800;color:#1E293B">
        <span>${h.wish ? esc(h.wish) : 'تمنياتي لكم بالنجاح والتوفيق'}</span>
        <span>مدرّس المادة: ${esc(h.teacher || '........................')}</span>
      </div>
      ${st.showBrand ? `<div style="text-align:center;font-size:${Math.max(7, 9.2 * sc).toFixed(1)}px;color:#64748B;margin-top:2px">صُمّمت ورقة الامتحان مجاناً عبر تطبيق رتّبلي · @ratti_bli</div>` : ''}`;

    return `<div class="ex-body-inner" style="display:flex;flex-direction:column;min-height:100%;padding:${padV}px ${padH}px;font-family:'Tajawal','Cairo',sans-serif;font-size:${fs}px;line-height:${lh};color:#0F172A;box-sizing:border-box;background:#fff" dir="rtl">
      ${titleBox}
      <div style="flex:1">${qHTML}</div>
      ${footer}
    </div>`;
  }

  /* Build A4 page HTML with 1, 2, or 3 copies + smart Auto-Fit scale k */
  function buildPrintablePagesHTML(st, isKey, forcedScale) {
    const qs = st.mode === 'B' ? makeFormB(st.questions) : st.questions;
    const copies = isKey ? 1 : (st.copiesPerPage || 1);
    const initK = forcedScale || (copies === 3 ? 0.56 : copies === 2 ? 0.76 : 1);
    const slotH = copies === 3 ? 366 : copies === 2 ? 555 : 1123;
    const body = renderExamBodyHTML(st, qs, isKey, copies, initK);

    if (copies > 1) {
      const cutLine = `<div style="height:11px;display:flex;align-items:center;position:relative;flex:none;background:#fff">
        <div style="width:100%;border-top:1.5px dashed #64748B"></div>
        <span style="position:absolute;top:-2px;right:18px;background:#fff;padding:0 6px;font-size:10px;color:#64748B;font-family:'Tajawal',sans-serif">✂ قص الورقة من هنا</span>
      </div>`;
      const slots = [];
      for (let c = 0; c < copies; c++) {
        if (c > 0) slots.push(cutLine);
        slots.push(`<div class="ex-slot" data-sloth="${slotH}" style="height:${slotH}px;overflow:hidden;box-sizing:border-box">${body}</div>`);
      }
      return [`<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column">${slots.join('')}</div>`];
    }
    return [`<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;box-sizing:border-box">
      <div class="ex-slot" data-sloth="1123" style="height:1123px;overflow:hidden;box-sizing:border-box">${body}</div>
    </div>`];
  }

  /* Measure actual DOM height and auto-shrink font/spacing cleanly until ZERO overflow remains */
  function computeBestScale(st, isKey) {
    const copies = isKey ? 1 : (st.copiesPerPage || 1);
    const slotH = copies === 3 ? 366 : copies === 2 ? 555 : 1123;
    let k = copies === 3 ? 0.62 : copies === 2 ? 0.84 : 1.0;

    const meas = document.createElement('div');
    meas.style.cssText = 'position:fixed;left:-9999px;top:0;width:794px;visibility:hidden;pointer-events:none;z-index:-1';
    document.body.appendChild(meas);
    try {
      const qs = st.mode === 'B' ? makeFormB(st.questions) : st.questions;
      for (let step = 0; step < 8; step++) {
        meas.innerHTML = `<div style="width:794px;box-sizing:border-box">${renderExamBodyHTML(st, qs, isKey, copies, k)}</div>`;
        const inner = meas.querySelector('.ex-body-inner');
        const h = inner ? inner.scrollHeight : slotH;
        if (h <= slotH - 2) break;
        const ratio = (slotH - 4) / h;
        const nextK = Math.max(0.32, k * Math.min(0.93, Math.pow(ratio, 0.72)));
        if (Math.abs(nextK - k) < 0.01) { k = nextK; break; }
        k = nextK;
      }
    } finally {
      meas.remove();
    }
    return k;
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
      text: formatSciPlain(text), bold: !!o.bold, size: o.size || 24, color: o.color || '0F172A',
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

        if (q.type === 'def' && !isKey) {
          /* Horizontal side-by-side definitions in Word (.docx) */
          const items = (q.items || []).filter((it) => String(it.text || '').trim());
          const perRow = items.every((it) => String(it.text || '').trim().length <= 24) ? 3 : 2;
          for (let i = 0; i < items.length; i += perRow) {
            const slice = items.slice(i, i + perRow).map((it, k) => `${i + k + 1}. ${it.text.trim()}`).join('        ');
            body.push(P([tr('   ' + slice, { size: 24 })], { after: 55 }));
          }
          return;
        }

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

  /* ===================== GRADEBOOK (دفتر السعيات والصفوف) ===================== */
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

  /* Multi-page A4 Gradebook PDF (handles 35-60+ students with repeating header & page numbers) */
  async function exportGradebookPDF(cls, hdr, ctx) {
    const allStu = cls.students || [];
    const PER_PAGE = 26;
    const totalPages = Math.max(1, Math.ceil(allStu.length / PER_PAGE));
    const pagesHTML = [];
    for (let p = 0; p < totalPages; p++) {
      const slice = allStu.slice(p * PER_PAGE, (p + 1) * PER_PAGE);
      const startIdx = p * PER_PAGE;
      const rows = slice.map((s, idx) => {
        const i = startIdx + idx;
        const { t1, sai } = calcSai(s);
        return `<tr style="background:${idx % 2 ? '#F8FAFC' : '#fff'}">
          <td style="border:1px solid #CBD5E1;padding:6px 4px;text-align:center">${i + 1}</td>
          <td style="border:1px solid #CBD5E1;padding:6px 8px;font-weight:700">${esc(s.name)}</td>
          <td style="border:1px solid #CBD5E1;padding:6px 4px;text-align:center">${esc(s.m1 || '—')}</td>
          <td style="border:1px solid #CBD5E1;padding:6px 4px;text-align:center">${esc(s.m2 || '—')}</td>
          <td style="border:1px solid #CBD5E1;padding:6px 4px;text-align:center;font-weight:700">${t1 !== null ? t1 : '—'}</td>
          <td style="border:1px solid #CBD5E1;padding:6px 4px;text-align:center">${esc(s.mid || '—')}</td>
          <td style="border:1px solid #CBD5E1;padding:6px 4px;text-align:center">${esc(s.t2 || '—')}</td>
          <td style="border:1px solid #CBD5E1;padding:6px 4px;text-align:center;font-weight:900;color:${sai !== null && sai < 50 ? '#B91C1C' : '#0F5132'}">${sai !== null ? sai : '—'}</td>
        </tr>`;
      }).join('');
      pagesHTML.push(`<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;padding:30px 34px;box-sizing:border-box;font-family:'Tajawal','Cairo',sans-serif;color:#0F172A;display:flex;flex-direction:column">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0F172A;padding-bottom:8px;margin-bottom:12px">
          <div style="font-weight:800;font-size:13px"><div>${esc(hdr.country || 'جمهورية العراق')}</div><div>${esc(hdr.school || '')}</div></div>
          <div style="text-align:center"><h2 style="margin:0;font-family:'Cairo',sans-serif;font-size:17.5px">سجل السعي السنوي — ${esc(cls.subject)}</h2><div style="font-size:12.5px;color:#475569">الصف: ${esc(cls.grade)} · الشعبة: (${esc(cls.section || 'أ')}) · ${esc(hdr.year || '2025 - 2026')}</div></div>
          <div style="font-weight:800;font-size:12.5px;text-align:left">مدرّس المادة:<br>${esc(hdr.teacher || '................')}</div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12.8px">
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
        <div style="margin-top:auto;display:flex;justify-content:space-between;font-size:10.5px;color:#64748B;padding-top:10px">
          <span>صُمّم مجاناً عبر تطبيق رتّبلي · @ratti_bli</span>
          <span>صفحة ${p + 1} من ${totalPages}</span>
        </div>
      </div>`);
    }
    const stage = document.getElementById('stage') || (() => { const d = document.createElement('div'); d.id = 'stage'; document.body.appendChild(d); return d; })();
    stage.innerHTML = pagesHTML.join('');
    ctx.setBusy('أجهّز كشف السعيات PDF…');
    try {
      const pgs = Array.from(stage.querySelectorAll('.pg'));
      let blob;
      try { blob = await window.PX.pdf(pgs, null, { title: `سعيات ${cls.grade} ${cls.section}`, lang: 'ar' }); }
      catch (e) { blob = await window.EXP.pdf(pgs); }
      await ctx.dl.save({ filename: `كشف_سعيات_${cls.grade.replace(/\s+/g, '_')}_${cls.section || 'أ'}.pdf`, data: blob });
      ctx.toast(`نزل كشف السعيات PDF (${totalPages} صفحة) جاهز للطباعة!`);
    } catch (e) { ctx.toast('صار خطأ بتصدير كشف السعيات.'); }
    finally { stage.innerHTML = ''; ctx.setBusy(null); }
  }

  /* Helper to read PDF / Word / TXT file inside AI Question Extractor */
  async function extractFileText(file) {
    if (!file) return '';
    const nm = String(file.name || '').toLowerCase();
    if (nm.endsWith('.pdf') || file.type === 'application/pdf') {
      await window.EXP.load('lib/pdf.min.js');
      const pdfjs = window.pdfjsLib;
      pdfjs.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      let out = '';
      const lim = Math.min(pdf.numPages, 25);
      for (let i = 1; i <= lim; i++) {
        const pg = await pdf.getPage(i);
        const tc = await pg.getTextContent();
        out += tc.items.map((x) => x.str).join(' ') + '\n';
      }
      return out.trim();
    }
    if (nm.endsWith('.docx')) {
      await window.EXP.load('lib/mammoth.browser.min.js');
      const r = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return (r && r.value || '').trim();
    }
    return (await file.text()).trim();
  }

  function open(ctx) {
    ensureStyles();
    const app = document.getElementById('app');
    const saved = loadSavedHeader();
    const draft = loadDraft();

    const defaultHdr = {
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
    };

    const st = {
      view: 'exam', // 'exam' | 'classes'
      classes: loadClasses(),
      activeCls: 0,
      newClsOpen: false,
      newCls: { grade: saved.grade || 'الأول المتوسط', section: 'أ', subject: saved.subject || 'علوم كيمياء', names: '' },
      hdr: draft && draft.hdr ? Object.assign({}, defaultHdr, draft.hdr) : defaultHdr,
      logoDataUrl: '',
      questions: draft && Array.isArray(draft.questions) && draft.questions.length ? draft.questions : defaultSampleQuestions(),
      archive: loadArchive(),
      mode: 'A', // 'A' | 'B'
      showKey: false,
      copiesPerPage: (draft && [1, 2, 3].includes(draft.copiesPerPage)) ? draft.copiesPerPage : 1,
      showFormLabel: !!(draft && draft.showFormLabel),
      showBrand: draft && draft.showBrand === false ? false : true,
      aiText: '',
      aiBusy: false,
      lastFocusEl: null,
    };

    let draftTimer = null;
    const scheduleDraftSave = () => {
      clearTimeout(draftTimer);
      draftTimer = setTimeout(() => saveDraft(st), 350);
    };

    function renderClassesView() {
      const cls = st.classes[st.activeCls] || null;
      const showNew = st.newClsOpen || !st.classes.length;
      const passCnt = cls ? (cls.students || []).filter((s) => { const { sai } = calcSai(s); return sai !== null && sai >= 50; }).length : 0;
      const failCnt = cls ? (cls.students || []).filter((s) => { const { sai } = calcSai(s); return sai !== null && sai < 50; }).length : 0;
      const gradedCnt = passCnt + failCnt;
      const passPct = gradedCnt ? Math.round((passCnt / gradedCnt) * 100) : 0;

      app.innerHTML = `
        <div class="ed-top">
          <button class="btn small" id="eBack">→ الرئيسية</button>
          <div class="ed-title">📊 السعيات والصفوف (مجاني)</div>
        </div>
        <div class="wrap" style="padding-bottom:64px">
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
                <div class="ex-top-badges" style="margin-top:6px;margin-bottom:0">
                  <span class="ex-badge">👥 الطلاب: ${cls.students.length}</span>
                  <span class="ex-badge">✅ ناجحون: ${passCnt}</span>
                  <span class="ex-badge ${failCnt ? 'warn' : ''}">⚠️ مكملون: ${failCnt}</span>
                  <span class="ex-badge">📈 نسبة النجاح: ${passPct}%</span>
                </div>
              </div>
              <div class="row wrap-row" style="margin-top:6px">
                <button type="button" class="btn small acc" id="cPdf">📄 كشف PDF (متعدد الصفحات)</button>
                <button type="button" class="btn small" id="cCsv">📊 تصدير Excel</button>
                <button type="button" class="btn small ghost danger" id="cDelCls">حذف الصف</button>
              </div>
            </div>
            <div style="overflow-x:auto">
              <table style="width:100%;border-collapse:collapse;font-size:12.8px;min-width:540px">
                <thead><tr style="background:#0F5132;color:#fff">
                  <th style="padding:7px 4px">#</th>
                  <th style="padding:7px 6px;text-align:right">اسم الطالب</th>
                  <th style="padding:7px 3px">شهر 1</th>
                  <th style="padding:7px 3px">شهر 2</th>
                  <th style="padding:7px 3px">فصل 1</th>
                  <th style="padding:7px 3px">نصف السنة</th>
                  <th style="padding:7px 3px">فصل 2</th>
                  <th style="padding:7px 4px">السعي</th>
                  <th style="padding:7px 3px">حذف</th>
                </tr></thead>
                <tbody>
                  ${cls.students.map((s, si) => {
                    const { t1, sai } = calcSai(s);
                    const clr = sai === null ? '#64748B' : (sai >= 50 ? '#0F5132' : '#B91C1C');
                    return `<tr style="border-bottom:1px solid var(--line)">
                      <td style="padding:4px 3px;text-align:center;color:var(--mut)">${si + 1}</td>
                      <td style="padding:4px 4px"><input data-sname="${si}" value="${esc(s.name)}" style="width:100%;min-width:110px;padding:4px 6px;border:1px solid transparent;border-radius:7px;font-weight:700;background:transparent"></td>
                      ${['m1', 'm2'].map((k) => `<td style="padding:4px 2px;text-align:center"><input data-mk="${si}:${k}" value="${esc(s[k] || '')}" inputmode="numeric" style="width:44px;padding:5px 2px;border:1px solid var(--line);border-radius:7px;text-align:center;font-weight:700"></td>`).join('')}
                      <td style="padding:4px 3px;text-align:center;font-weight:800;color:var(--teal)">${t1 !== null ? t1 : '—'}</td>
                      ${['mid', 't2'].map((k) => `<td style="padding:4px 2px;text-align:center"><input data-mk="${si}:${k}" value="${esc(s[k] || '')}" inputmode="numeric" style="width:44px;padding:5px 2px;border:1px solid var(--line);border-radius:7px;text-align:center;font-weight:700"></td>`).join('')}
                      <td style="padding:4px 4px;text-align:center;font-family:'Cairo',sans-serif;font-weight:900;color:${clr}">${sai !== null ? sai : '—'}</td>
                      <td style="padding:4px 2px;text-align:center"><button type="button" class="ex-mini del" data-sdel="${si}" title="حذف الطالب" style="min-width:26px;height:26px;font-size:11px">✕</button></td>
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

      app.querySelectorAll('[data-sname]').forEach((el) => {
        el.onchange = () => {
          cls.students[+el.dataset.sname].name = el.value.trim() || 'طالب';
          saveClasses(st.classes);
        };
      });
      app.querySelectorAll('[data-sdel]').forEach((b) => {
        b.onclick = () => {
          cls.students.splice(+b.dataset.sdel, 1);
          saveClasses(st.classes);
          render();
        };
      });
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

    function renderMarksBadgesHTML() {
      const totalMarks = st.questions.reduce((s, q) => s + numVal(q.marks), 0);
      const target = numVal(st.hdr.totalMarks);
      return `
        <span class="ex-badge">🆓 مجاني 100% للمدرّسين</span>
        <span class="ex-badge">💾 حفظ تلقائي</span>
        <span class="ex-badge">📊 مجموع الدرجات: ${arDigits(totalMarks)}</span>
        ${target > 0 && totalMarks !== target ? `<span class="ex-badge warn">⚠️ المجموع (${totalMarks}) يختلف عن الدرجة الكلية (${target}) — تذكّر إذا اكو ترك سؤال</span>` : ''}`;
    }

    function render() {
      if (st.view === 'classes') { renderClassesView(); return; }
      const bestK = computeBestScale(st, st.showKey);
      const pvHTML = buildPrintablePagesHTML(st, st.showKey, bestK)[0];

      app.innerHTML = `
        <div class="ed-top">
          <button class="btn small" id="eBack">→ الرئيسية</button>
          <div class="ed-title">📝 مركز المدرّس: الامتحانات والسعيات</div>
        </div>
        <div class="wrap" style="padding-bottom:130px">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">
            <button type="button" class="btn small" style="background:#0F5132;color:#fff" id="eTabExam">📝 ورقة الامتحان</button>
            <button type="button" class="btn small ghost" id="eTabCls">📊 السعيات والصفوف (${st.classes.length})</button>
          </div>
          <div class="ex-top-badges" id="eMarksBadges">${renderMarksBadgesHTML()}</div>

          <!-- Saved Exams Archive Bar -->
          <div class="card" style="padding:11px 14px">
            <div class="row between wrap-row">
              <div style="font-family:'Cairo',sans-serif;font-weight:800;font-size:13.5px;color:var(--ink)">📂 أرشيف امتحاناتك المحفوظة (${st.archive.length})</div>
              <button type="button" class="btn small acc" id="eSaveArc">💾 احفظ هذا الامتحان بالأرشيف</button>
            </div>
            ${st.archive.length ? `
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:9px">
                ${st.archive.map((a, ai) => `
                  <div style="display:inline-flex;align-items:center;gap:4px;background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:4px 8px;font-size:12px">
                    <button type="button" data-aload="${ai}" style="border:0;background:none;color:var(--ink);font-family:'Cairo',sans-serif;font-weight:800;cursor:pointer;padding:2px">${esc(a.label)}</button>
                    <button type="button" data-adel="${ai}" style="border:0;background:none;color:#B3261E;font-weight:900;cursor:pointer;padding:0 3px">✕</button>
                  </div>`).join('')}
              </div>` : ''}
          </div>

          <!-- 1. Official Iraqi Header -->
          <div class="card">
            <div class="row between wrap-row" style="margin-bottom:8px">
              <h3 class="card-t" style="margin:0">١. الترويسة الرسمية العراقية</h3>
              <button type="button" class="btn small ghost" id="eSaveHdr">💾 احفظ ترويستي للمرات الجاية</button>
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

          <!-- Optional Free AI Question Generator (Now supports PDF/Word/TXT file upload!) -->
          <details class="card" style="cursor:pointer">
            <summary style="font-family:'Cairo',sans-serif;font-weight:900;font-size:15px;color:var(--teal);list-style:none">✨ توليد الأسئلة تلقائياً من نص الدرس أو ملف PDF / Word (اختياري ومجاني)</summary>
            <div style="margin-top:10px;cursor:default">
              <p class="muted small" style="margin:0 0 8px">ارفع ملف الدرس (PDF أو Word) أو الصق النص، وراح نطلعلك أسئلة عراقية (تعاريف، تعاليل، فراغات، اختيارات، وصح وخطأ) ويا أجوبتها النموذجية!</p>
              <div class="row wrap-row" style="margin-bottom:8px">
                <label class="btn small ghost" style="border-color:var(--teal);color:var(--teal)">
                  <input type="file" id="eAiFile" accept=".pdf,.docx,.txt" hidden>📎 رفع ملف PDF / Word / نص
                </label>
              </div>
              <textarea id="eAiText" rows="4" placeholder="أو الصق نص الفصل أو الدرس هنا…">${esc(st.aiText)}</textarea>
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
            <div class="muted small" style="margin-bottom:4px">رموز كيميائية ورياضية سريعة (اضغط للإدراج بآخر حقل، أو افتح كيبورد المعادلات بالأسفل):</div>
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

          <!-- 3. Live Preview + Form B + Answer Key + 1/2/3-Up Auto-Fit + Downloads -->
          <div class="card" id="ePvCard">
            <h3 class="card-t">٣. معاينة ورقة الامتحان والتنزيل (جاهزة للطباعة)</h3>
            <div class="row wrap-row" style="margin-bottom:6px">
              <button type="button" class="chipbtn small ${st.mode === 'A' && !st.showKey ? 'on' : ''}" id="eModeA">📄 نموذج (أ)</button>
              <button type="button" class="chipbtn small ${st.mode === 'B' && !st.showKey ? 'on' : ''}" id="eModeB">🔀 + نموذج (ب) خلط تلقائي</button>
              <button type="button" class="chipbtn small ${st.showKey ? 'on' : ''}" id="eModeKey">✅ ورقة الأجوبة النموذجية</button>
            </div>
            <div class="muted small" style="margin:4px 0 4px">عدد النسخ بورقة A4 واحدة (تصغير تلقائي ذكي بدون أي قص):</div>
            <div class="ex-copies-bar">
              <button type="button" data-copies="1" class="${st.copiesPerPage === 1 && !st.showKey ? 'on' : ''}">📄 نسخة واحدة (A4)</button>
              <button type="button" data-copies="2" class="${st.copiesPerPage === 2 && !st.showKey ? 'on' : ''}">✂️ نسختين بـ A4</button>
              <button type="button" data-copies="3" class="${st.copiesPerPage === 3 && !st.showKey ? 'on' : ''}">✂️ 3 نسخ بـ A4</button>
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

        <!-- Full Scientific Equation Keyboard Modal (Templates + 6 Tabs + Cursor + Live Math Preview) -->
        <div class="ex-eq-ovl" id="eEqOvl">
          <div class="ex-eq-box">
            <div class="ex-eq-top">
              <b style="font-family:'Cairo',sans-serif;font-size:16px;color:var(--ink)">معادلة علمية</b>
              <label style="border:1px solid var(--teal);color:var(--teal);padding:4px 10px;border-radius:99px;font-family:'Cairo',sans-serif;font-size:12.5px;font-weight:800;cursor:pointer">
                <input type="file" id="eEqPhoto" accept="image/*" hidden>📷 صوّرها
              </label>
              <button type="button" id="eEqCancel" style="border:0;background:none;color:var(--mut);font-family:'Cairo',sans-serif;font-weight:800;font-size:14px;cursor:pointer">إلغاء</button>
            </div>
            <input id="eEqInput" class="ex-eq-in" placeholder="2H₂ + O₂ → 2H₂O  |  √(x² + 1)" dir="ltr">
            <div id="eEqLive" class="ex-eq-live">معاينة المعادلة تظهر هنا…</div>

            <!-- Structured Quick-Templates Row (Fraction, Root, Power, Subscript, Parens, Square) -->
            <div class="ex-eq-tpls" id="eEqTpls">
              <button type="button" class="ex-eq-tpl" data-tpl="frac" title="كسر بسط ومقام">□/□</button>
              <button type="button" class="ex-eq-tpl" data-tpl="sqrt" title="جذر تربيعي">√□</button>
              <button type="button" class="ex-eq-tpl" data-tpl="sup" title="أس / إشارة فوق">□<sup>□</sup></button>
              <button type="button" class="ex-eq-tpl" data-tpl="sub" title="سفلي / إشارة تحت">□<sub>□</sub></button>
              <button type="button" class="ex-eq-tpl" data-tpl="par" title="أقواس">(□)</button>
              <button type="button" class="ex-eq-tpl" data-tpl="sq" title="تربيع">□²</button>
            </div>

            <div class="ex-eq-tabs" id="eEqTabs">
              <button type="button" class="ex-eq-tab on" data-eqtab="chem">كيمياء</button>
              <button type="button" class="ex-eq-tab" data-eqtab="math">رياضيات ورموز</button>
              <button type="button" class="ex-eq-tab" data-eqtab="phys">فيزياء</button>
              <button type="button" class="ex-eq-tab" data-eqtab="func">دوال وكسور</button>
              <button type="button" class="ex-eq-tab" data-eqtab="alpha">أرقام وحروف</button>
              <button type="button" class="ex-eq-tab" data-eqtab="comp">مركّبات جاهزة</button>
            </div>
            <div class="ex-eq-grid" id="eEqGrid"></div>
            <div class="ex-eq-acts">
              <button type="button" id="eEqLeft" title="تحريك المؤشر يسار">‹</button>
              <button type="button" id="eEqRight" title="تحريك المؤشر يمين">›</button>
              <button type="button" id="eEqBack" title="مسح">⌫</button>
              <button type="button" id="eEqClear">تفريغ</button>
              <button type="button" class="ins" id="eEqInsert">إدراج بالسؤال ✓</button>
            </div>
          </div>
        </div>`;

      // Mount scaled A4 preview cleanly to mobile viewport width
      const pvWrap = app.querySelector('#ePvWrap');
      const pvBox = app.querySelector('#ePvBox');
      const mountPreview = (html) => {
        const availW = Math.min(540, Math.max(260, (pvWrap.clientWidth || 340) - 4));
        const sc = availW / 794;
        pvBox.style.width = Math.round(794 * sc) + 'px';
        pvBox.style.height = Math.round(1123 * sc) + 'px';
        pvBox.innerHTML = `<div style="transform:scale(${sc});transform-origin:top left;width:794px;height:1123px">${html}</div>`;
      };
      mountPreview(pvHTML);

      // Wire events
      const $ = (s) => app.querySelector(s);
      $('#eBack').onclick = () => { saveDraft(st); if (ctx && ctx.onClose) ctx.onClose(); };
      $('#eTabCls').onclick = () => { saveDraft(st); st.view = 'classes'; render(); };
      $('#eSaveHdr').onclick = () => { saveHeader(st.hdr); saveDraft(st); ctx.toast('تم حفظ ترويستك الرسمية للتعبئة التلقائية بالمرات الجاية!'); };
      $('#eClearAll').onclick = () => {
        st.questions = [{ id: 'q' + Date.now(), type: 'def', marks: 10, branch: '', title: 'عرّف ما يأتي:', items: [{ text: '', ans: '' }] }];
        saveDraft(st);
        render();
      };

      // Archive save / load / delete
      $('#eSaveArc').onclick = () => {
        const label = `${st.hdr.subject || 'امتحان'} · ${st.hdr.examTitle || 'نموذج'} (${st.hdr.grade || ''})`.slice(0, 52);
        st.archive.unshift({
          id: 'arc_' + Date.now(),
          label,
          hdr: JSON.parse(JSON.stringify(st.hdr)),
          questions: JSON.parse(JSON.stringify(st.questions)),
          copiesPerPage: st.copiesPerPage,
        });
        saveArchive(st.archive);
        ctx.toast('انحفظ الامتحان بالأرشيف وتكدر ترجعله بأي وقت!');
        render();
      };
      app.querySelectorAll('[data-aload]').forEach((b) => {
        b.onclick = () => {
          const item = st.archive[+b.dataset.aload];
          if (!item) return;
          st.hdr = Object.assign({}, st.hdr, JSON.parse(JSON.stringify(item.hdr)));
          st.questions = JSON.parse(JSON.stringify(item.questions));
          st.copiesPerPage = item.copiesPerPage || 1;
          saveDraft(st);
          ctx.toast('تم فتح الامتحان المحفوظ!');
          render();
        };
      });
      app.querySelectorAll('[data-adel]').forEach((b) => {
        b.onclick = () => {
          st.archive.splice(+b.dataset.adel, 1);
          saveArchive(st.archive);
          render();
        };
      });

      const insertIntoFocused = (val) => {
        const el = st.lastFocusEl;
        if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && document.body.contains(el)) {
          const pos = el.selectionStart != null ? el.selectionStart : el.value.length;
          const end = el.selectionEnd != null ? el.selectionEnd : pos;
          el.value = el.value.slice(0, pos) + val + el.value.slice(end);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          const nextPos = pos + val.length;
          try { el.setSelectionRange(nextPos, nextPos); } catch (e) {}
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
          saveDraft(st);
          render();
        };
      });

      // Sticky Bottom Dock + Full Scientific Equation Keyboard Modal
      $('#eDockAdd').onclick = () => { const a = $('#eAddAnchor'); if (a) a.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      $('#eDockPv').onclick = () => { const c = $('#ePvCard'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

      const EQ_BANKS = {
        chem: ['Fe', 'Cu', 'Zn', 'Ag', 'Na', 'Cl', 'H', 'O', 'C', 'N', 'Ca', 'Mg', '₂', '₃', '₄', '⁺', '⁻', '²⁺', '²⁻', '³⁺', '³⁻', '+', '→', '⇌', '—Δ→', '↑', '↓', '(g)', '(l)', '(s)', '(aq)', 'mol', '°C', 'g/cm³', 'pH', '='],
        math: ['√(', '∛(', '±', '∓', '⁺', '⁻', '₊', '₋', '×', '÷', '=', '≠', '≈', '<', '>', '≤', '≥', '²', '³', 'ⁿ', '⁻¹', '∞', 'π', '∑', '∫', '∂', '°', '∠', '⊥', '∥', '△', '∈', '∉', '∪', '∩', '%'],
        phys: ['Δ', 'Ω', 'μ', 'λ', 'θ', 'φ', 'ρ', 'α', 'β', 'γ', 'ω', 'σ', 'm/s', 'm/s²', 'kg', 'cm³', 'N', 'J', 'W', 'V', 'A', 'Hz', 'Pa', '°C', '×10⁻', '×10', 'F=ma', 'ρ=m/V', 'V=IR', 'P=IV', 'E=mc²', 'v=d/t', 'a=Δv/t', 'W=Fd', 'Q=mcΔT', 'p=F/A'],
        func: ['sin(', 'cos(', 'tan(', 'cot(', 'sec(', 'csc(', 'log(', 'ln(', 'lim', '|x|', 'f(x)', 'x²', 'x³', 'y²', '½', '⅓', '¼', '¾', '⅔', '⅕', '⅛', 'eˣ', '10ˣ', 'n!'],
        alpha: ['x', 'y', 'z', 'a', 'b', 'c', 'n', 'm', 'k', 't', 'v', 'r', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', ',', '⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', '₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'],
        comp: ['H₂O', 'CO₂', 'O₂', 'H₂', 'N₂', 'NaCl', 'HCl', 'H₂SO₄', 'NaOH', 'CaCO₃', 'NH₃', 'CH₄', 'Fe₂O₃', 'CuSO₄', 'ZnCl₂', 'AgNO₃', 'HNO₃', 'KMnO₄'],
      };
      const eqOvl = $('#eEqOvl');
      const eqIn = $('#eEqInput');
      const eqLive = $('#eEqLive');
      const eqGrid = $('#eEqGrid');

      const updateEqLive = () => {
        const v = eqIn.value.trim();
        eqLive.innerHTML = v ? formatSciHTML(v) : '<span style="opacity:.55;font-size:13px;font-family:\'Tajawal\',sans-serif">معاينة المعادلة تظهر هنا…</span>';
      };
      eqIn.oninput = updateEqLive;

      const insertEqAtCursor = (str, cursorOffsetFromEnd) => {
        const pos = eqIn.selectionStart != null ? eqIn.selectionStart : eqIn.value.length;
        const end = eqIn.selectionEnd != null ? eqIn.selectionEnd : pos;
        eqIn.value = eqIn.value.slice(0, pos) + str + eqIn.value.slice(end);
        const caret = pos + str.length - (cursorOffsetFromEnd || 0);
        try { eqIn.setSelectionRange(caret, caret); } catch (e) {}
        eqIn.focus();
        updateEqLive();
      };

      app.querySelectorAll('[data-tpl]').forEach((b) => {
        b.onclick = () => {
          const t = b.dataset.tpl;
          if (t === 'frac') insertEqAtCursor('frac(,)', 2);
          else if (t === 'sqrt') insertEqAtCursor('√()', 1);
          else if (t === 'sup') insertEqAtCursor('^{}', 1);
          else if (t === 'sub') insertEqAtCursor('_{}', 1);
          else if (t === 'par') insertEqAtCursor('()', 1);
          else if (t === 'sq') insertEqAtCursor('²', 0);
        };
      });

      const fillEqTab = (tab) => {
        app.querySelectorAll('[data-eqtab]').forEach((t) => t.classList.toggle('on', t.dataset.eqtab === tab));
        eqGrid.innerHTML = (EQ_BANKS[tab] || EQ_BANKS.chem).map((k) => `<button type="button" class="ex-eq-key" data-eqk="${esc(k)}">${esc(k)}</button>`).join('');
        eqGrid.querySelectorAll('[data-eqk]').forEach((kb) => {
          kb.onclick = () => {
            const k = kb.dataset.eqk;
            if (k.endsWith('(')) insertEqAtCursor(k + ')', 1);
            else insertEqAtCursor(k, 0);
          };
        });
      };
      fillEqTab('chem');
      app.querySelectorAll('[data-eqtab]').forEach((t) => { t.onclick = () => fillEqTab(t.dataset.eqtab); });
      $('#eDockEq').onclick = () => { eqOvl.classList.add('open'); updateEqLive(); setTimeout(() => eqIn.focus(), 60); };
      $('#eEqCancel').onclick = () => eqOvl.classList.remove('open');
      eqOvl.onclick = (e) => { if (e.target === eqOvl) eqOvl.classList.remove('open'); };

      $('#eEqLeft').onclick = () => {
        const p = Math.max(0, (eqIn.selectionStart || 0) - 1);
        try { eqIn.setSelectionRange(p, p); } catch (e) {}
        eqIn.focus();
      };
      $('#eEqRight').onclick = () => {
        const p = Math.min(eqIn.value.length, (eqIn.selectionStart || 0) + 1);
        try { eqIn.setSelectionRange(p, p); } catch (e) {}
        eqIn.focus();
      };
      $('#eEqBack').onclick = () => {
        const pos = eqIn.selectionStart != null ? eqIn.selectionStart : eqIn.value.length;
        const end = eqIn.selectionEnd != null ? eqIn.selectionEnd : pos;
        if (end > pos) {
          eqIn.value = eqIn.value.slice(0, pos) + eqIn.value.slice(end);
          try { eqIn.setSelectionRange(pos, pos); } catch (e) {}
        } else if (pos > 0) {
          eqIn.value = eqIn.value.slice(0, pos - 1) + eqIn.value.slice(pos);
          try { eqIn.setSelectionRange(pos - 1, pos - 1); } catch (e) {}
        }
        eqIn.focus();
        updateEqLive();
      };
      $('#eEqClear').onclick = () => { eqIn.value = ''; eqIn.focus(); updateEqLive(); };
      $('#eEqInsert').onclick = () => {
        const val = eqIn.value.trim();
        if (!val) { eqOvl.classList.remove('open'); return; }
        insertIntoFocused(' ' + val + ' ');
        eqIn.value = '';
        updateEqLive();
        eqOvl.classList.remove('open');
      };
      const eqPhoto = $('#eEqPhoto');
      if (eqPhoto) eqPhoto.onchange = async () => {
        const f = eqPhoto.files && eqPhoto.files[0]; if (!f) return;
        if (!window.AI || !window.AI.readImages) { ctx.toast('استخراج المعادلة من الصورة يحتاج تسجيل دخول.'); return; }
        ctx.setBusy('أقرأ المعادلة من الصورة…');
        try {
          const txt = await window.AI.readImages([f]);
          if (txt && txt.trim()) { eqIn.value = txt.trim().split('\n')[0].slice(0, 120); updateEqLive(); ctx.toast('انقرت المعادلة من الصورة!'); }
        } catch (e) { ctx.toast('ما كدرت أقرأ الصورة.'); }
        ctx.setBusy(null);
      };

      let pvTimer = null;
      const refreshPvOnly = () => {
        scheduleDraftSave();
        const mb = $('#eMarksBadges');
        if (mb) mb.innerHTML = renderMarksBadgesHTML();
        clearTimeout(pvTimer);
        pvTimer = setTimeout(() => {
          const k = computeBestScale(st, st.showKey);
          const html = buildPrintablePagesHTML(st, st.showKey, k)[0];
          mountPreview(html);
        }, 90);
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

      app.querySelectorAll('[data-qbr]').forEach((el) => { el.onchange = () => { st.questions[+el.dataset.qbr].branch = el.value; saveDraft(st); render(); }; });
      app.querySelectorAll('[data-qmk]').forEach((el) => { el.oninput = () => { st.questions[+el.dataset.qmk].marks = el.value; refreshPvOnly(); }; });
      app.querySelectorAll('[data-qt]').forEach((el) => { el.oninput = () => { st.questions[+el.dataset.qt].title = el.value; refreshPvOnly(); }; });
      app.querySelectorAll('[data-qup]').forEach((b) => { b.onclick = () => { const i = +b.dataset.qup; if (i > 0) { [st.questions[i - 1], st.questions[i]] = [st.questions[i], st.questions[i - 1]]; saveDraft(st); render(); } }; });
      app.querySelectorAll('[data-qdn]').forEach((b) => { b.onclick = () => { const i = +b.dataset.qdn; if (i < st.questions.length - 1) { [st.questions[i + 1], st.questions[i]] = [st.questions[i], st.questions[i + 1]]; saveDraft(st); render(); } }; });
      app.querySelectorAll('[data-qdel]').forEach((b) => { b.onclick = () => { st.questions.splice(+b.dataset.qdel, 1); saveDraft(st); render(); }; });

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
        b.onclick = () => { st.questions[qi].items.splice(ii, 1); saveDraft(st); render(); };
      });
      app.querySelectorAll('[data-iadd]').forEach((b) => {
        const qi = +b.dataset.iadd;
        b.onclick = () => {
          const q = st.questions[qi];
          if (q.type === 'mcq') q.items.push({ text: '', opts: ['', '', '', ''], correct: 0 });
          else if (q.type === 'tf') q.items.push({ text: '', tf: 'صح', ans: 'صح' });
          else q.items.push({ text: '', ans: '' });
          saveDraft(st);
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
          saveDraft(st);
          render();
        };
      });

      $('#eModeA').onclick = () => { st.mode = 'A'; st.showKey = false; render(); };
      $('#eModeB').onclick = () => { st.mode = 'B'; st.showKey = false; st.showFormLabel = true; saveDraft(st); render(); ctx.toast('تم خلط الأسئلة والخيارات لتوليد نموذج (ب) لمنع الغش!'); };
      $('#eModeKey').onclick = () => { st.showKey = !st.showKey; render(); };
      app.querySelectorAll('[data-copies]').forEach((b) => {
        b.onclick = () => {
          st.copiesPerPage = +b.dataset.copies || 1;
          st.showKey = false;
          saveDraft(st);
          render();
          if (st.copiesPerPage > 1) ctx.toast(`تم ضبط ${st.copiesPerPage === 2 ? 'نسختين' : '3 نسخ'} بـ A4 مع تصغير تلقائي بدون أي قص!`);
        };
      });

      const aiFile = $('#eAiFile');
      if (aiFile) aiFile.onchange = async () => {
        const f = aiFile.files && aiFile.files[0]; if (!f) return;
        ctx.setBusy('أقرأ الملف…');
        try {
          const txt = await extractFileText(f);
          if (txt) {
            st.aiText = txt.slice(0, 14000);
            const ta = $('#eAiText'); if (ta) ta.value = st.aiText;
            ctx.toast('انقرأ الملف بنجاح! اضغط «استخرج الأسئلة» الآن.');
          } else {
            ctx.toast('ما لكيت نص واضح بالملف.');
          }
        } catch (e) { ctx.toast('تعذرت قراءة الملف.'); }
        ctx.setBusy(null);
      };
      const aiInp = $('#eAiText');
      if (aiInp) aiInp.oninput = () => { st.aiText = aiInp.value; };
      const aiBtn = $('#eAiGo');
      if (aiBtn) aiBtn.onclick = async () => {
        if (!st.aiText.trim()) { ctx.toast('الصق نص الدرس أو ارفع ملف أولاً.'); return; }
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
            saveDraft(st);
            ctx.toast('تم استخراج أسئلة الامتحان والأجوبة النموذجية بنجاح!');
          } else {
            ctx.toast('ما طلع تنسيق الأسئلة صحيح، جرّب مرة ثانية.');
          }
        } catch (e) { ctx.toast('تعذر الاتصال بالذكاء الاصطناعي — تكدر تكتب أسئلتك يدوياً مجاناً.'); }
        finally { st.aiBusy = false; render(); }
      };

      const doPdf = async (isKey) => {
        const stage = document.getElementById('stage') || (() => { const d = document.createElement('div'); d.id = 'stage'; document.body.appendChild(d); return d; })();
        const k = computeBestScale(st, isKey);
        stage.innerHTML = buildPrintablePagesHTML(st, isKey, k).join('');
        const pgs = Array.from(stage.querySelectorAll('.pg'));
        ctx.setBusy(isKey ? 'أجهّز PDF الأجوبة النموذجية…' : 'أجهّز ورقة الامتحان PDF…');
        try {
          const fname = `أسئلة_${(st.hdr.subject || 'امتحان').replace(/\s+/g, '_')}${st.mode === 'B' ? '_نموذج_ب' : ''}${isKey ? '_الأجوبة' : st.copiesPerPage > 1 ? `_${st.copiesPerPage}نسخ` : ''}`;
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
