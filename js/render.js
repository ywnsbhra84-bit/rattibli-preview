/* رتّبلي — report layout: designs, A4 pagination, table of contents.
   Everything here works on plain data (the report object) and builds DOM pages
   that the PDF export rasterises and the preview shows. */
(function () {
  'use strict';
  let W = 794, H = 1123; // A4 at 96 dpi (a booklet can be A5)
  function setSize(rep) { const a5 = !!(rep && rep.doc === 'booklet' && rep.size === 'a5'); W = a5 ? 559 : 794; H = a5 ? 794 : 1123; return { W, H }; }

  const AR_DIG = '٠١٢٣٤٥٦٧٨٩';
  const arNum = (n) => String(n).replace(/[0-9]/g, (d) => AR_DIG[+d]);
  const ORD_AR = ['أولاً', 'ثانياً', 'ثالثاً', 'رابعاً', 'خامساً', 'سادساً', 'سابعاً', 'ثامناً', 'تاسعاً', 'عاشراً',
    'حادي عشر', 'ثاني عشر', 'ثالث عشر', 'رابع عشر', 'خامس عشر', 'سادس عشر', 'سابع عشر', 'ثامن عشر', 'تاسع عشر', 'عشرون'];
  const ORD_EN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // **bold** → <b>, everything else escaped
  /* ---------- inline text: **bold**, *italic*, chemical formulas ---------- */
  const ELEM = new Set('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm R X'.split(' '));
  const FORMULA = /(?<![A-Za-z0-9])(?:[A-Z][a-z]?(?:\d+n?(?:[+\-]\d+)?|n(?:[+\-]\d+)?)?){1,12}(?![A-Za-z0-9])/g;
  // split a formula into [{t, sub}] or null when the token is not a formula
  function formulaParts(tok) {
    const parts = [];
    let i = 0, els = 0, counts = 0;
    while (i < tok.length) {
      const c = tok[i];
      if (!/[A-Z]/.test(c)) return null;
      let sym = c;
      const two = c + (tok[i + 1] || '');
      if (/[a-z]/.test(tok[i + 1] || '') && ELEM.has(two)) sym = two;
      else if (!ELEM.has(c)) return null;
      i += sym.length; els++;
      parts.push({ t: sym, sub: false });
      const m = tok.slice(i).match(/^(\d+n?(?:[+\-]\d+)?|n(?:[+\-]\d+)?)/);
      if (m) { counts++; parts.push({ t: m[1], sub: true }); i += m[1].length; }
    }
    if (!counts || (els < 2 && !/^[A-Z][a-z]?\d+$/.test(tok))) return null;
    if (els === 1 && !/^(H|O|N|Cl|F|Br|I|S|P|C)([2-9]|\d{2,})$/.test(tok)) return null; // S1, B6, A4 are not formulas
    return parts;
  }
  // text → segments [{t, b, i, sub, f}] ; f marks a formula piece (left-to-right)
  function segments(text) {
    const out = [];
    String(text || '').split(/(\*\*[^*]+?\*\*)/).forEach((chunk) => {
      const bold = /^\*\*[^*]+\*\*$/.test(chunk);
      const body = bold ? chunk.slice(2, -2) : chunk;
      body.split(/(\*[^*\s][^*]*?\*)/).forEach((c2) => {
        const it = /^\*[^*\s][^*]*\*$/.test(c2);
        const t2 = (it ? c2.slice(1, -1) : c2).replace(/\*/g, '');
        let last = 0;
        t2.replace(FORMULA, (tok, off) => {
          const fp = formulaParts(tok);
          if (!fp) return tok;
          if (off > last) out.push({ t: t2.slice(last, off), b: bold, i: it });
          fp.forEach((x) => out.push({ t: x.t, b: bold, i: it, sub: x.sub, f: true }));
          out.push({ t: '', fend: true });
          last = off + tok.length;
          return tok;
        });
        if (last < t2.length) out.push({ t: t2.slice(last), b: bold, i: it });
      });
    });
    return out;
  }
  // "$..$" inline math → [{t} | {m: tex}]
  function splitMath(s) {
    const out = [];
    String(s == null ? '' : s).split(/(\$[^$\n]+?\$)/).forEach((p) => {
      if (/^\$[^$\n]+\$$/.test(p)) out.push({ m: p.slice(1, -1) }); else if (p) out.push({ t: p });
    });
    return out;
  }
  const MXo = () => window.MX;
  // a number with a Latin unit (12 kN, 400 mm², 4 Ω) stays left-to-right inside Arabic text
  const QTY = /(?<![A-Za-z0-9.])[+\-−]?\d+(?:[.,٫]\d+)?(?:\s?[×x]\s?10\^?[\-−]?\d+)?\s?(?=[A-Za-zΩ°µμ])(?:[A-Za-zΩ°µμ]{1,6}(?:[²³⁻¹]+|\^[\-−]?\d)?)(?:[\/·.][A-Za-zΩ°µμ]{1,6}(?:[²³⁻¹]+|\^[\-−]?\d)?)*(?![A-Za-z0-9])/g;
  const qtyHTML = (t) => t.replace(QTY, (m) => `<bdi dir="ltr" class="qty">${m}</bdi>`);
  const qtyIso = (t) => String(t).replace(QTY, (m) => '\u202A' + m + '\u202C');
  function rich(s) {
    return splitMath(s).map((x) => (x.m != null ? (MXo() ? MXo().inlineHTML(x.m) : `<bdi dir="ltr">${esc(x.m)}</bdi>`) : rich0(x.t))).join('');
  }
  function rich0(s) {
    let html = '', inF = false;
    segments(s).forEach((g) => {
      if (g.fend) { if (inF) { html += '</bdi>'; inF = false; } return; }
      if (g.f && !inF) { html += '<bdi dir="ltr" class="chem">'; inF = true; }
      let t = esc(g.t);
      if (!g.f && !g.sub) t = qtyHTML(t);
      if (g.sub) t = `<sub>${t}</sub>`;
      if (g.i) t = /[\u0600-\u06FF]/.test(g.t) ? `<b>${t}</b>` : `<i>${t}</i>`; // Arabic titles go bold, not slanted
      if (g.b) t = `<b>${t}</b>`;
      html += t;
    });
    if (inF) html += '</bdi>';
    return html;
  }
  // plain text with Unicode subscripts (for slides)
  const SUBS = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', n: 'ₙ', '+': '₊', '-': '₋' };
  function plain(s) {
    return splitMath(s).map((x) => (x.m != null ? (MXo() ? MXo().texPlain(x.m) : x.m)
      : segments(x.t).map((g) => (g.sub ? g.t.replace(/./g, (c) => SUBS[c] || c) : g.f ? g.t : qtyIso(g.t))).join(''))).join('').replace(/\{\{\s*[A-Za-z][\w-]*\s*\}\}/g, '');
  }

  // Brand base: navy #1E2A4A, teal #14937F, yellow #F6B93B, paper #FAF6EE
  const PALETTES = [
    // Feminine & Aesthetic
    { id: 'blush', name: 'وردي باستيل', pri: '#B84A6E', acc: '#E598B2', sec: '#D9A760', soft: '#FDF2F6' },
    { id: 'lavender', name: 'لافندر ناعم', pri: '#6B4E9B', acc: '#C59AC9', sec: '#9B7EBD', soft: '#F5F0FA' },
    { id: 'cream', name: 'كريمي جمالي', pri: '#8E5A46', acc: '#D4A373', sec: '#B5836B', soft: '#FAF4EE' },
    { id: 'mint', name: 'نعناعي ناعم', pri: '#2D7D6F', acc: '#E8929C', sec: '#5AA999', soft: '#EEF8F5' },
    // Medical & Health
    { id: 'med', name: 'أزرق طبي', pri: '#0B4F6C', acc: '#19A7CE', sec: '#14937F', soft: '#EDF7FB' },
    { id: 'pharma', name: 'صيدلة وفيروزي', pri: '#0E6B5C', acc: '#2BB5A0', sec: '#E6A22E', soft: '#EBF7F5' },
    { id: 'dental', name: 'ثلجي وسماوي', pri: '#1C5D99', acc: '#56B4D3', sec: '#2F8F9D', soft: '#EEF5FC' },
    // Pure Sciences
    { id: 'chem', name: 'كيمياء مختبر', pri: '#1A3B6E', acc: '#14937F', sec: '#F6B93B', soft: '#ECF4F7' },
    { id: 'bio', name: 'أحياء عضوي', pri: '#1B5E3A', acc: '#48A972', sec: '#D4A24C', soft: '#EDF6F0' },
    { id: 'phys', name: 'فيزياء فلكي', pri: '#152950', acc: '#0096C7', sec: '#F4A261', soft: '#EDF2F9' },
    { id: 'agri', name: 'زراعة وقمح', pri: '#2E5E2E', acc: '#C89B3C', sec: '#588157', soft: '#F1F6EE' },
    // Engineering & Tech
    { id: 'civil', name: 'هندسة مدنية', pri: '#1B3B6F', acc: '#3A7CA5', sec: '#D9822B', soft: '#EEF3F8' },
    { id: 'elec', name: 'كهرباء وميكانيك', pri: '#1C2541', acc: '#F28C28', sec: '#3A506B', soft: '#F2F4F8' },
    { id: 'code', name: 'برمجة وتقنية', pri: '#0F172A', acc: '#06B6D4', sec: '#6366F1', soft: '#EFF6FF' },
    { id: 'ai', name: 'ذكاء اصطناعي', pri: '#2D1B69', acc: '#00B4D8', sec: '#A855F7', soft: '#F2EEFA' },
    // Humanities, Arts & Sport
    { id: 'arts', name: 'فنون وإعلام', pri: '#5E234E', acc: '#E06D53', sec: '#D4A24C', soft: '#FAF1F6' },
    { id: 'sport', name: 'رياضي حيوي', pri: '#1A2B4C', acc: '#D63447', sec: '#F6B93B', soft: '#F1F4F8' },
    { id: 'edu', name: 'تربية ولغات', pri: '#196B78', acc: '#E76F51', sec: '#E9C46A', soft: '#EEF7F8' },
    // Classic & Luxury (legacy preserved)
    { id: 'navy', name: 'كحلي وأصفر', pri: '#1E2A4A', acc: '#F6B93B', sec: '#14937F', soft: '#EEF1F7' },
    { id: 'oxford', name: 'أكسفورد فاخر', pri: '#10233F', acc: '#C89B3C', sec: '#2A5C82', soft: '#F1F4F8' },
    { id: 'teal', name: 'أخضر رتّبلي', pri: '#14937F', acc: '#1E2A4A', sec: '#F6B93B', soft: '#E7F4F1' },
    { id: 'emerald', name: 'زمردي وذهبي', pri: '#0B4F43', acc: '#D4A24C', sec: '#1D7A68', soft: '#ECF6F3' },
    { id: 'royal', name: 'أزرق ملكي', pri: '#1D4E89', acc: '#E9A23B', sec: '#2A9D8F', soft: '#EAF1FA' },
    { id: 'cobalt', name: 'كوبالتي هندسي', pri: '#173F7A', acc: '#2AB7CA', sec: '#0F274A', soft: '#ECF3FA' },
    { id: 'wine', name: 'عنابي وذهبي', pri: '#7A1F3D', acc: '#C9A227', sec: '#2F4858', soft: '#F8EEF1' },
    { id: 'plum', name: 'باذنجاني ملكي', pri: '#4A1942', acc: '#D6A249', sec: '#7A3B69', soft: '#F6EFF5' },
    { id: 'olive', name: 'زيتوني', pri: '#2D4A3E', acc: '#D4A373', sec: '#588157', soft: '#EEF3EE' },
    { id: 'forest', name: 'غابة وبيج', pri: '#1E3F2E', acc: '#C79A52', sec: '#3B6E53', soft: '#F1F5F2' },
    { id: 'terracotta', name: 'طوبي دافئ', pri: '#8C3B2B', acc: '#D99B43', sec: '#2F4858', soft: '#FAF1EC' },
    { id: 'brown', name: 'بني دافئ', pri: '#5C3D2E', acc: '#E0A458', sec: '#2F6690', soft: '#F6EFE9' },
    { id: 'bronze', name: 'برونزي أكاديمي', pri: '#4E342E', acc: '#B8863B', sec: '#795548', soft: '#F7F2EE' },
    { id: 'violet', name: 'بنفسجي', pri: '#4B2E83', acc: '#E0A526', sec: '#2C7DA0', soft: '#F1EDF8' },
    { id: 'sky', name: 'سماوي', pri: '#0E5E7E', acc: '#F28C28', sec: '#38A3A5', soft: '#E8F4F8' },
    { id: 'rose', name: 'وردي هادئ', pri: '#8E3B5A', acc: '#2E86AB', sec: '#E3A857', soft: '#FAEEF3' },
    { id: 'obsidian', name: 'فحمي وذهبي', pri: '#1C1F26', acc: '#C99D44', sec: '#4B5563', soft: '#F3F4F6' },
    { id: 'gray', name: 'رمادي رسمي', pri: '#2B2D42', acc: '#C0392B', sec: '#8D99AE', soft: '#F0F1F4' },
    { id: 'green', name: 'أخضر غامق', pri: '#1B5E20', acc: '#F9A825', sec: '#00897B', soft: '#EDF5EE' },
    { id: 'mono', name: 'أسود وأبيض', pri: '#151515', acc: '#555555', sec: '#9A9A9A', soft: '#F2F2F2' },
  ];
  const COVERS = [
    { id: 'arch', name: 'قوس أندلسي' }, { id: 'diploma', name: 'أطروحة رسمية' },
    { id: 'ribbon', name: 'شريط فاخر' }, { id: 'editorial', name: 'تحريري حديث' },
    { id: 'crest', name: 'شعار ودرع' }, { id: 'mosaic', name: 'زخرفة هندسية' },
    { id: 'panel', name: 'لوح جانبي عريض' }, { id: 'modern', name: 'بطاقة عائمة' },
    { id: 'band', name: 'شريط علوي' }, { id: 'side', name: 'شريط جانبي' },
    { id: 'frame', name: 'إطار رسمي' }, { id: 'split', name: 'غلاف ملوّن' },
    { id: 'minimal', name: 'بسيط أنيق' }, { id: 'geo', name: 'أشكال هندسية' },
    { id: 'center', name: 'كلاسيكي بالوسط' }, { id: 'diag', name: 'شريط مائل' },
  ];
  const HEADS = [
    { id: 'bar', name: 'خط تحت العنوان' }, { id: 'side', name: 'خط جانبي' }, { id: 'under', name: 'بالوسط' },
    { id: 'badge', name: 'رقم بمربع' }, { id: 'plain', name: 'بسيط' }, { id: 'band', name: 'خلفية فاتحة' },
    { id: 'box', name: 'شريط ملوّن' }, { id: 'circle', name: 'رقم بدائرة' },
    { id: 'ribbon', name: 'شريط فاخر' }, { id: 'double', name: 'خط مزدوج' },
    { id: 'pill', name: 'كبسولة أنيقة' }, { id: 'accent', name: 'تسطير متدرّج' },
  ];
  const FRAMES = [
    { id: 'topline', name: 'خط علوي' }, { id: 'sidebar', name: 'شريط جانبي' }, { id: 'border', name: 'إطار رسمي' },
    { id: 'corner', name: 'زاوية هندسية' }, { id: 'footline', name: 'خط سفلي' },
    { id: 'doubleborder', name: 'إطار مزدوج' }, { id: 'archtop', name: 'قمة ملوّنة' },
    { id: 'dualside', name: 'شريطان جانبيان' }, { id: 'ornate', name: 'زوايا فخمة' },
    { id: 'none', name: 'بدون' },
  ];
  const FONTS = [{ id: 'naskh', name: 'نسخ كلاسيكي' }, { id: 'tajawal', name: 'حديث' }, { id: 'amiri', name: 'أميري' }];
  // print settings: font, size in points, Word-style line spacing, margin in cm, page-number place
  const PRINT_FONTS = { ar: [['naskh', 'نسخ', 'Simplified Arabic'], ['amiri', 'أميري', 'Traditional Arabic'], ['tajawal', 'تجوال', 'Tajawal']], en: [['times', 'Times', 'Times New Roman'], ['srcserif', 'Source Serif', 'Source Serif 4']] };
  const PRINT_SIZES = [12, 13, 14, 16];
  const PRINT_LH = [1, 1.15, 1.5, 2];
  const PRINT_MARGINS = [2, 2.5, 3];
  const PRINT_PNUM = [['bc', 'أسفل بالوسط'], ['bs', 'أسفل بالجانب'], ['ts', 'أعلى بالجانب']];
  function printOf(rep) {
    const p = rep.print || {};
    const en = rep.lang === 'en';
    const font = en ? (p.fontEn || 'srcserif') : (p.font || (rep.style && rep.style.font) || (PRESETS.find((t) => t.id === rep.design) || {}).font || 'naskh');
    return { font, pt: p.pt || null, lh: p.lh || null, margin: p.margin || null, pnum: p.pnum || 'bc', set: !!(p.pt || p.lh || p.margin), duplex: !!p.duplex, bind: +p.bind || 0, right: !!p.chapterRight, wordFont: p.wordFont || '' };
  }
  const NUMS = [{ id: 'digit', name: '١. ٢. ٣.' }, { id: 'ord', name: 'أولاً، ثانياً' }];
  // ready-made specialty & persona themes (PDF + Word + PowerPoint unified; legacy IDs preserved)
  const PRESET_CATS = [
    { id: 'all', name: 'الكل' },
    { id: 'fem', name: '🌸 بناتي وناعم' },
    { id: 'med', name: '🩺 طبي وصحي' },
    { id: 'sci', name: '🔬 علوم صرفة' },
    { id: 'eng', name: '⚙️ هندسة' },
    { id: 'tech', name: '💻 برمجة وحاسوب' },
    { id: 'hum', name: '📚 أدبي وقانون وإدارة' },
    { id: 'cls', name: '✨ فنون ورياضة وكلاسيك' },
  ];
  const PRESETS = [
    // 🌸 Feminine & Aesthetic
    { id: 'blush', cat: 'fem', motif: 'fem', name: 'وردي باستيل', palette: 'blush', cover: 'modern', head: 'pill', frame: 'ornate', num: 'digit', font: 'tajawal' },
    { id: 'lavender', cat: 'fem', motif: 'fem', name: 'لافندر هادئ', palette: 'lavender', cover: 'arch', head: 'pill', frame: 'doubleborder', num: 'ord', font: 'tajawal' },
    { id: 'cream', cat: 'fem', motif: 'fem', name: 'كريمي جمالي', palette: 'cream', cover: 'editorial', head: 'accent', frame: 'footline', num: 'digit', font: 'tajawal' },
    { id: 'mint', cat: 'fem', motif: 'fem', name: 'نعناعي ناعم', palette: 'mint', cover: 'modern', head: 'band', frame: 'archtop', num: 'digit', font: 'tajawal' },
    { id: 'rose', cat: 'fem', motif: 'fem', name: 'وردي عصري', palette: 'rose', cover: 'ribbon', head: 'pill', frame: 'dualside', num: 'digit', font: 'tajawal' },

    // 🩺 Medical & Health
    { id: 'med', cat: 'med', motif: 'med', name: 'طب عام وجراحة', palette: 'med', cover: 'crest', head: 'ribbon', frame: 'archtop', num: 'digit', font: 'tajawal' },
    { id: 'pharma', cat: 'med', motif: 'med', name: 'صيدلة وتحليلات', palette: 'pharma', cover: 'modern', head: 'pill', frame: 'topline', num: 'digit', font: 'tajawal' },
    { id: 'dental', cat: 'med', motif: 'med', name: 'أسنان وتمريض', palette: 'dental', cover: 'band', head: 'accent', frame: 'dualside', num: 'digit', font: 'tajawal' },

    // 🔬 Pure Sciences & Agriculture
    { id: 'chem', cat: 'sci', motif: 'chem', name: 'كيمياء ومختبر', palette: 'chem', cover: 'geo', head: 'badge', frame: 'corner', num: 'digit', font: 'tajawal' },
    { id: 'bio', cat: 'sci', motif: 'bio', name: 'أحياء ومجهرية', palette: 'bio', cover: 'crest', head: 'double', frame: 'ornate', num: 'ord', font: 'naskh' },
    { id: 'phys', cat: 'sci', motif: 'phys', name: 'فيزياء ورياضيات', palette: 'phys', cover: 'panel', head: 'ribbon', frame: 'archtop', num: 'digit', font: 'tajawal' },
    { id: 'agri', cat: 'sci', motif: 'bio', name: 'زراعة وبيطرة', palette: 'agri', cover: 'band', head: 'side', frame: 'topline', num: 'ord', font: 'naskh' },

    // ⚙️ Engineering Branches
    { id: 'civil', cat: 'eng', motif: 'eng', name: 'مدني ومعماري', palette: 'civil', cover: 'panel', head: 'side', frame: 'dualside', num: 'digit', font: 'tajawal' },
    { id: 'elec', cat: 'eng', motif: 'eng', name: 'كهرباء وميكانيك', palette: 'elec', cover: 'ribbon', head: 'box', frame: 'sidebar', num: 'digit', font: 'tajawal' },
    { id: 'obsidian', cat: 'eng', motif: 'eng', name: 'نفط وكيمياوي', palette: 'obsidian', cover: 'crest', head: 'ribbon', frame: 'doubleborder', num: 'digit', font: 'naskh', darkSlide: true },
    { id: 'cobalt', cat: 'eng', motif: 'eng', name: 'هندسة تقنية وطبية', palette: 'cobalt', cover: 'split', head: 'badge', frame: 'corner', num: 'digit', font: 'tajawal' },

    // 💻 Computer Science, Programming & AI
    { id: 'code', cat: 'tech', motif: 'code', name: 'برمجة وحاسوب', palette: 'code', cover: 'editorial', head: 'box', frame: 'archtop', num: 'digit', font: 'tajawal', darkSlide: true },
    { id: 'ai', cat: 'tech', motif: 'code', name: 'ذكاء اصطناعي', palette: 'ai', cover: 'modern', head: 'ribbon', frame: 'corner', num: 'digit', font: 'tajawal', darkSlide: true },
    { id: 'sky', cat: 'tech', motif: 'code', name: 'شبكات وأمن سيبراني', palette: 'sky', cover: 'panel', head: 'box', frame: 'archtop', num: 'digit', font: 'tajawal' },

    // 📚 Law, Economics, Islamic, Literature & Education
    { id: 'wine', cat: 'hum', motif: 'hum', name: 'قانون وسياسة', palette: 'wine', cover: 'diploma', head: 'double', frame: 'doubleborder', num: 'ord', font: 'amiri' },
    { id: 'oxford', cat: 'hum', motif: 'hum', name: 'إدارة واقتصاد', palette: 'oxford', cover: 'diploma', head: 'accent', frame: 'border', num: 'ord', font: 'naskh' },
    { id: 'arch', cat: 'hum', motif: 'hum', name: 'علوم إسلامية وتراث', palette: 'emerald', cover: 'arch', head: 'under', frame: 'ornate', num: 'ord', font: 'amiri' },
    { id: 'bronze', cat: 'hum', motif: 'hum', name: 'آداب ولغات وتاريخ', palette: 'bronze', cover: 'mosaic', head: 'double', frame: 'ornate', num: 'ord', font: 'amiri' },
    { id: 'edu', cat: 'hum', motif: 'hum', name: 'تربية ورياض أطفال', palette: 'edu', cover: 'modern', head: 'pill', frame: 'topline', num: 'digit', font: 'tajawal' },

    // ✨ Arts, Sport & Classic/Legacy Presets
    { id: 'arts', cat: 'cls', motif: 'arts', name: 'فنون وإعلام', palette: 'arts', cover: 'editorial', head: 'accent', frame: 'dualside', num: 'digit', font: 'tajawal' },
    { id: 'sport', cat: 'cls', motif: 'sport', name: 'تربية رياضية', palette: 'sport', cover: 'diag', head: 'box', frame: 'sidebar', num: 'digit', font: 'tajawal' },
    { id: 'modern', cat: 'cls', name: 'بطاقة عائمة', palette: 'navy', cover: 'modern', head: 'pill', frame: 'archtop', num: 'digit', font: 'tajawal' },
    { id: 'editorial', cat: 'cls', name: 'تحريري مجلّي', palette: 'terracotta', cover: 'editorial', head: 'accent', frame: 'footline', num: 'digit', font: 'tajawal' },
    { id: 'ribbon', cat: 'cls', name: 'شريط فاخر', palette: 'teal', cover: 'ribbon', head: 'ribbon', frame: 'sidebar', num: 'digit', font: 'tajawal' },
    { id: 'panel', cat: 'cls', name: 'لوح معماري', palette: 'oxford', cover: 'panel', head: 'side', frame: 'dualside', num: 'digit', font: 'naskh' },
    { id: 'plum', cat: 'cls', name: 'باذنجاني ملكي', palette: 'plum', cover: 'mosaic', head: 'double', frame: 'ornate', num: 'ord', font: 'naskh' },
    { id: 'forest', cat: 'cls', name: 'أخضر ملكي', palette: 'forest', cover: 'crest', head: 'double', frame: 'ornate', num: 'ord', font: 'naskh' },
    { id: 'band', cat: 'cls', name: 'شريط علوي', palette: 'navy', cover: 'band', head: 'bar', frame: 'topline', num: 'ord', font: 'naskh' },
    { id: 'side', cat: 'cls', name: 'شريط جانبي', palette: 'teal', cover: 'side', head: 'side', frame: 'sidebar', num: 'digit', font: 'naskh' },
    { id: 'frame', cat: 'cls', name: 'إطار رسمي', palette: 'navy', cover: 'frame', head: 'under', frame: 'border', num: 'ord', font: 'naskh', acc: '#14937F', sec: '#F6B93B', soft: '#F4F1EA' },
    { id: 'split', cat: 'cls', name: 'غلاف ملوّن', palette: 'navy', cover: 'split', head: 'badge', frame: 'corner', num: 'digit', font: 'naskh', acc: '#14937F', sec: '#F6B93B', soft: '#EAF3F1' },
    { id: 'geo', cat: 'cls', name: 'أشكال هندسية', palette: 'teal', cover: 'geo', head: 'band', frame: 'topline', num: 'ord', font: 'naskh', acc: '#F6B93B', sec: '#1E2A4A', soft: '#FBF4E2' },
    { id: 'royal', cat: 'cls', name: 'أكاديمي أزرق', palette: 'royal', cover: 'center', head: 'circle', frame: 'border', num: 'digit', font: 'naskh' },
    { id: 'olive', cat: 'cls', name: 'زيتوني هادئ', palette: 'olive', cover: 'diag', head: 'side', frame: 'footline', num: 'digit', font: 'tajawal' },
    { id: 'minimal', cat: 'cls', name: 'بسيط أنيق', palette: 'navy', cover: 'minimal', head: 'plain', frame: 'footline', num: 'digit', font: 'naskh', pri: '#22304F', acc: '#14937F', sec: '#F6B93B', soft: '#F3F4F7' },
    { id: 'violet', cat: 'cls', name: 'بنفسجي علمي', palette: 'violet', cover: 'geo', head: 'badge', frame: 'corner', num: 'digit', font: 'tajawal' },
    { id: 'mono', cat: 'cls', name: 'رسمي أسود', palette: 'mono', cover: 'center', head: 'bar', frame: 'none', num: 'ord', font: 'naskh' },
  ];
  // fast crisp SVG cover thumbnail for report presets
  function rpThumb(p) {
    const t = themeOf({ design: p.id });
    const cv = t.cover, P = t.pri, A = t.acc, S = t.sec, SF = t.soft;
    const lines = (x, y, w, c) => `<rect x="${x}" y="${y}" width="${w}" height="3.2" rx="1.6" fill="${c}"/><rect x="${x + w * 0.14}" y="${y + 6}" width="${w * 0.72}" height="2.4" rx="1.2" fill="${c}" opacity=".65"/>`;
    const meta = (y) => `<rect x="18" y="${y}" width="42" height="2" rx="1" fill="#CBD5E1"/><rect x="22" y="${y + 5}" width="34" height="2" rx="1" fill="#CBD5E1"/><rect x="26" y="${y + 11}" width="26" height="2.6" rx="1.3" fill="${P}" opacity=".8"/>`;
    let body = '';
    if (cv === 'arch') body = `<rect width="78" height="104" fill="#fff"/><path d="M9 95 V34 Q39 6 69 34 V95 Z" fill="none" stroke="${P}" stroke-width="2"/><path d="M13 91 V36 Q39 12 65 36 V91 Z" fill="none" stroke="${A}" stroke-width="1"/>${lines(22, 46, 34, P)}${meta(70)}`;
    else if (cv === 'diploma') body = `<rect width="78" height="104" fill="${SF}"/><rect x="6" y="6" width="66" height="92" fill="#fff" stroke="${P}" stroke-width="2"/><rect x="10" y="10" width="58" height="84" fill="none" stroke="${A}" stroke-width="1"/><rect x="10" y="10" width="58" height="13" fill="${P}"/>${lines(18, 42, 42, P)}<rect x="29" y="55" width="20" height="2" fill="${A}"/>${meta(68)}`;
    else if (cv === 'ribbon') body = `<rect width="78" height="104" fill="#fff"/><rect x="62" y="0" width="16" height="104" fill="${P}"/><rect x="57" y="0" width="3.5" height="104" fill="${A}"/><rect x="8" y="34" width="44" height="20" rx="3" fill="${SF}"/>${lines(12, 40, 36, P)}${meta(70)}`;
    else if (cv === 'editorial') body = `<rect width="78" height="104" fill="#fff"/><rect x="0" y="0" width="78" height="8" fill="${P}"/><rect x="0" y="62" width="78" height="42" fill="${SF}"/><rect x="62" y="24" width="4" height="26" rx="2" fill="${A}"/>${lines(12, 30, 44, P)}${meta(73)}`;
    else if (cv === 'crest') body = `<rect width="78" height="104" fill="#fff"/><rect x="0" y="0" width="78" height="24" fill="${P}"/><circle cx="39" cy="24" r="7" fill="${A}" stroke="#fff" stroke-width="2"/><rect x="10" y="40" width="58" height="20" rx="3" fill="${SF}"/>${lines(18, 46, 42, P)}${meta(72)}`;
    else if (cv === 'mosaic') body = `<rect width="78" height="104" fill="#fff"/><rect x="0" y="0" width="78" height="12" fill="${P}"/><rect x="0" y="12" width="78" height="3" fill="${A}"/><rect x="0" y="92" width="78" height="12" fill="${P}"/><rect x="0" y="89" width="78" height="3" fill="${A}"/><rect x="12" y="34" width="54" height="24" rx="2" fill="${SF}" stroke="${A}" stroke-width="1"/>${lines(18, 42, 42, P)}${meta(68)}`;
    else if (cv === 'panel') body = `<rect width="78" height="104" fill="#fff"/><rect x="50" y="0" width="28" height="104" fill="${P}"/><rect x="47" y="0" width="3" height="104" fill="${A}"/>${lines(8, 36, 34, P)}<rect x="8" y="68" width="34" height="2" rx="1" fill="#CBD5E1"/><rect x="12" y="74" width="26" height="2" rx="1" fill="#CBD5E1"/><rect x="14" y="81" width="22" height="2.6" rx="1.3" fill="${P}"/>`;
    else if (cv === 'modern') body = `<rect width="78" height="104" fill="${SF}"/><rect x="0" y="0" width="78" height="36" fill="${P}"/><rect x="9" y="18" width="60" height="74" rx="6" fill="#fff" stroke="${A}" stroke-width="1"/>${lines(18, 38, 42, P)}<rect x="28" y="51" width="22" height="2.2" rx="1" fill="${A}"/>${meta(65)}`;
    else if (cv === 'split') body = `<rect width="78" height="104" fill="#fff"/><rect x="0" y="0" width="78" height="54" fill="${P}"/><rect x="0" y="54" width="78" height="3.5" fill="${A}"/>${lines(16, 28, 46, '#fff')}${meta(70)}`;
    else if (cv === 'band') body = `<rect width="78" height="104" fill="#fff"/><rect x="0" y="0" width="78" height="22" fill="${P}"/><rect x="0" y="22" width="78" height="2.5" fill="${A}"/>${lines(18, 42, 42, P)}<rect x="29" y="55" width="20" height="2.2" fill="${A}"/>${meta(70)}<rect x="0" y="99" width="78" height="5" fill="${P}"/>`;
    else if (cv === 'side') body = `<rect width="78" height="104" fill="#fff"/><rect x="64" y="0" width="14" height="104" fill="${P}"/><circle cx="71" cy="86" r="2.2" fill="${A}"/><circle cx="71" cy="79" r="2.2" fill="#fff"/>${lines(10, 40, 46, P)}${meta(70)}`;
    else if (cv === 'frame') body = `<rect width="78" height="104" fill="#fff"/><rect x="6" y="6" width="66" height="92" fill="none" stroke="${P}" stroke-width="1.8"/><rect x="9.5" y="9.5" width="59" height="85" fill="none" stroke="${A}" stroke-width=".9"/>${lines(18, 42, 42, P)}${meta(70)}`;
    else if (cv === 'diag') body = `<rect width="78" height="104" fill="#fff"/><polygon points="0,0 44,0 0,28" fill="${P}"/><polygon points="78,104 34,104 78,76" fill="${A}"/>${lines(16, 40, 46, P)}${meta(68)}`;
    else if (cv === 'geo') body = `<rect width="78" height="104" fill="#fff"/><circle cx="8" cy="8" r="18" fill="${P}"/><circle cx="24" cy="18" r="5" fill="${A}"/><rect x="60" y="84" width="22" height="22" transform="rotate(45 71 95)" fill="${S}"/>${lines(18, 42, 42, P)}${meta(68)}`;
    else if (cv === 'minimal') body = `<rect width="78" height="104" fill="#fff"/><rect x="48" y="34" width="16" height="3.2" fill="${A}"/>${lines(14, 42, 50, P)}${meta(72)}`;
    else body = `<rect width="78" height="104" fill="#fff"/><rect x="20" y="24" width="38" height="2" fill="${A}"/>${lines(18, 40, 42, P)}<rect x="20" y="56" width="38" height="2" fill="${A}"/>${meta(70)}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 78 104" width="78" height="104">${body}</svg>`;
  }
  // legacy name used by older code
  const THEMES = PRESETS;

  // rep.style {palette, cover, head, frame, num, font} wins; else the preset named by rep.design
  function themeOf(rep) {
    const pre = PRESETS.find((t) => t.id === rep.design) || PRESETS[0];
    const st = Object.assign({}, pre, rep.style || {});
    const pal = PALETTES.find((p) => p.id === st.palette) || PALETTES[0];
    const custom = !!(rep.style && rep.style.palette && rep.style.palette !== pre.palette);
    const col = (k) => (!custom && !(rep.style && rep.style.palette) && pre[k]) || pal[k];
    return {
      id: rep.design || pre.id, name: pre.name, palette: pal.id, cat: pre.cat || '', motif: pre.motif || '', darkSlide: !!pre.darkSlide,
      pri: col('pri'), acc: col('acc'), sec: col('sec'), soft: col('soft'),
      cover: st.cover, h: st.head, frame: st.frame, num: st.num, font: (rep.print && rep.print.font) || st.font || 'naskh', pr: printOf(rep),
      bk: rep.doc === 'booklet', bw: rep.doc === 'booklet' && !!rep.bw, a5: rep.doc === 'booklet' && rep.size === 'a5',
      ...(rep.doc === 'booklet' ? (() => { const d = bkDesign(rep); return { pri: d.pr, acc: d.co, sec: d.go, soft: d.bg1, bkd: d, h: 'bk', frame: 'bk', font: (rep.print && rep.print.font) || 'naskh' }; })() : {}),
    };
  }

  function labels(lang) {
    return lang === 'en'
      ? { uni: 'University', college: 'College', dept: 'Department', course: 'Course', student: 'Prepared by', stage: 'Stage', instructor: 'Supervised by', year: 'Academic year', toc: 'Table of Contents', refs: 'References', page: 'Page', fig: 'Figure', tab: 'Table', report: 'Report', ex: 'Example', given: 'Given', find: 'Required', sol: 'Solution', ans: 'Answer', where: 'where', unchecked: 'This solution has not been verified', eq: 'Equation' }
      : { uni: 'الجامعة', college: 'الكلية', dept: 'القسم', course: 'المادة', student: 'إعداد الطالب', stage: 'المرحلة', instructor: 'إشراف', year: 'العام الدراسي', toc: 'المحتويات', refs: 'المصادر', page: 'الصفحة', fig: 'شكل', tab: 'جدول', report: 'تقرير', ex: 'مثال', given: 'المعطيات', find: 'المطلوب', sol: 'الحل', ans: 'الجواب', where: 'حيث', unchecked: 'لم يتم التحقق من هذا الحل', eq: 'المعادلة' };
  }

  const pn = (rep, n) => (rep.lang === 'en' || (rep && rep.doc === 'booklet') ? String(n) : arNum(n));
  // the "Report / تقرير" label always in the report's language
  function kindOf(rep) {
    const k = String((rep.meta || {}).kind || '').trim();
    if (rep.lang === 'en') return !k || /[\u0600-\u06FF]/.test(k) ? 'Report' : k;
    return !k || /^report$/i.test(k) ? 'تقرير' : k;
  }
  const isTechR = (rep) => !!(window.AI && window.AI.isTech && window.AI.isTech(rep));
  // engineering text: plain "R1", "I₂" become proper symbols with subscripts ($R_{1}$)
  const SUBD = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
  function symFix(s) {
    return splitMath(s).map((x) => (x.m != null ? '$' + x.m + '$'
      : x.t.replace(/(?<![A-Za-z0-9_\u0600-\u06FF$])([RIVPEZXLCQ])([₀-₉]{1,2}|\d{1,2})(?![A-Za-z0-9])/g, (m, l, d) => `$${l}_{${d.replace(/[₀-₉]/g, (c) => SUBD[c])}}$`))).join('');
  }
  /* A paragraph that holds markdown (blank lines, "- item" lines) becomes paragraphs and real lists. */
  function expandBlocks(blocks) {
    const out = [];
    (blocks || []).forEach((b) => {
      if (!b || b.t !== 'p' || !/\n/.test(b.text || '')) { out.push(b); return; }
      String(b.text).split(/\n\s*\n/).forEach((chunk) => {
        let para = [], list = null;
        const flushP = () => { if (para.length) { out.push({ t: 'p', text: para.join(' ').trim() }); para = []; } };
        const flushL = () => { if (list && list.items.length) out.push(list); list = null; };
        chunk.split(/\n/).forEach((line) => {
          const ul = line.match(/^\s*[-•*]\s+(.*)$/), ol = line.match(/^\s*\d{1,2}[.)]\s+(.*)$/);
          if (ul || ol) {
            flushP();
            const t = ul ? 'ul' : 'ol';
            if (!list || list.t !== t) { flushL(); list = { t, items: [] }; }
            list.items.push((ul || ol)[1].trim());
          } else if (line.trim()) { flushL(); para.push(line.trim()); }
        });
        flushP(); flushL();
      });
    });
    return out;
  }

  function secLabel(rep, th, i) {
    const s = rep.outline[i];
    if (s.kind === 'refs') return '';
    if (isBk(rep)) return '';
    if (th.num === 'ord') return rep.lang === 'en' ? ORD_EN[i] + '.' : (ORD_AR[i] || arNum(i + 1)) + ':';
    return pn(rep, i + 1) + '.';
  }

  /* ---------- cover ---------- */
  function logoImg(url, cls) { return url ? `<img class="${cls}" src="${esc(url)}" alt="">` : ''; }

  // several students: one per line (or separated by commas); one of them can be put first for their own copy
  function studentNames(rep) {
    const all = String((rep.meta || {}).student || '').split(/\n|[،,]\s*/).map((x) => x.trim()).filter(Boolean);
    const f = rep._first;
    return f && all.includes(f) ? [f, ...all.filter((x) => x !== f)] : all;
  }
  function coverHTML(rep, th, urls) {
    if (isBk(rep)) return bookletCover(rep, th, urls);
    const L = labels(rep.lang), m = rep.meta;
    const inst = [m.university, m.college].filter((x) => String(x || '').trim()).map((t) => `<div>${esc(t)}</div>`).join('');
    const names = studentNames(rep);
    const many = names.length > 1;
    const stLabel = many ? (rep.lang === 'en' ? 'Prepared by' : 'إعداد الطلبة') : L.student;
    const rows = [[stLabel, names.join('\n')], [L.dept, m.department], [L.stage, m.stage], [L.year, m.year]].filter((r) => String(r[1] || '').trim());
    const table = rows.map((r) => `<div class="cv-row${r[0] === stLabel && many ? ' cv-many' : ''}"><span class="cv-k">${esc(r[0])}</span><span class="cv-v">${esc(r[1]).replace(/\n/g, '<br>')}</span></div>`).join('')
      + (String(m.instructor || '').trim() ? `<div class="cv-sup"><span>${esc(L.instructor)}</span><b>${esc(m.instructor)}</b></div>` : '');
    const logos = `<div class="cv-logos">${logoImg(urls.uni, 'cv-logo')}<span></span>${logoImg(urls.dept, 'cv-logo')}</div>`;
    const kind = esc(rep.mode === 'thesis' ? (rep.lang === 'en' ? 'Graduation Research' : 'بحث تخرج') : kindOf(rep));
    const reqLine = rep.mode === 'thesis' ? (rep.lang === 'en'
      ? `A research submitted to ${[m.college, m.department].filter(Boolean).map(esc).join(' / ') || 'the college'} in partial fulfilment of the requirements for the degree of Bachelor in ${esc(rep.thesisField || m.department || '')}`
      : `بحث مقدم إلى ${[m.college, m.department].filter(Boolean).map(esc).join(' / ') || 'الكلية'}، وهو جزء من متطلبات نيل شهادة البكالوريوس في ${esc(rep.thesisField || String(m.department || '').replace(/^قسم\s*/, ''))}`) : '';
    const course = String(m.course || '').trim() ? `<div class="cv-course">${esc(L.course)}: ${esc(m.course)}</div>` : '';
    const title = `<div class="cv-kind">${kind}</div><h1 class="cv-title">${esc(rep.title)}</h1>${course}${reqLine ? `<div class="cv-req">${reqLine}</div>` : ''}`;
    // a professor's template: its cover lines, in its order
    if ((rep.tplCover || []).length > 2) {
      const val = {
        university: m.university, college: m.college, department: m.department, course: String(m.course || '').trim() ? `${L.course}: ${m.course}` : '',
        kind: rep.mode === 'thesis' ? (rep.lang === 'en' ? 'Graduation Research' : 'بحث تخرج') : kindOf(rep), title: rep.title,
        student: names.length ? `${stLabel}: ${names.join('، ')}` : '', stage: m.stage ? `${L.stage}: ${m.stage}` : '', year: m.year ? `${L.year}: ${m.year}` : '', instructor: m.instructor ? `${L.instructor}: ${m.instructor}` : '',
      };
      const used = new Set();
      const lines = rep.tplCover.map((k) => {
        const key = String(k).trim();
        if (key in val) { used.add(key); const v = String(val[key] || '').trim(); return v ? `<div class="tl tl-${key}">${esc(v)}</div>` : ''; }
        return `<div class="tl tl-fixed">${esc(key)}</div>`;
      }).join('');
      // anything the template forgot still goes at the bottom
      const rest = ['title', 'student', 'instructor'].filter((k) => !used.has(k) && String(val[k] || '').trim()).map((k) => `<div class="tl tl-${k}">${esc(val[k])}</div>`).join('');
      return `<div class="cv cv-tpl">${logos}<div class="tls">${lines}${rest}</div>${reqLine ? `<div class="cv-req">${reqLine}</div>` : ''}</div>`;
    }
    switch (th.cover) {
      case 'arch':
        return `<div class="cv cv-arch"><div class="ar-out"><div class="ar-in"><div class="ar-crown"><b></b></div>${logos}<div class="cv-inst">${inst}</div>
          <div class="cv-mid">${title}<div class="cv-orn"><i></i><b></b><i></i></div></div><div class="cv-info">${table}</div></div></div></div>`;
      case 'diploma':
        return `<div class="cv cv-dip"><div class="dp-out"><span class="dc tl"></span><span class="dc tr"></span><span class="dc bl"></span><span class="dc br"></span>
          <div class="dp-in"><div class="dp-top">${logos}<div class="cv-inst">${inst}</div></div>
          <div class="cv-mid"><div class="cv-orn"><i></i><b></b><i></i></div>${title}<div class="cv-orn"><i></i><b></b><i></i></div></div>
          <div class="cv-info">${table}</div></div></div></div>`;
      case 'ribbon':
        return `<div class="cv cv-rib"><div class="rb-main"></div><div class="rb-acc"></div><div class="cv-in">${logos}<div class="cv-inst">${inst}</div>
          <div class="cv-mid">${title}</div><div class="cv-info">${table}</div></div></div>`;
      case 'editorial':
        return `<div class="cv cv-ed"><div class="ed-top"></div><div class="ed-bg"></div><div class="cv-in">${logos}<div class="cv-inst">${inst}</div>
          <div class="cv-mid"><div class="ed-bar"></div><div class="ed-t">${title}</div></div><div class="cv-info">${table}</div></div></div>`;
      case 'crest':
        return `<div class="cv cv-crest"><div class="cr-head">${logos}<div class="cv-inst">${inst}</div></div><div class="cr-med"><i></i></div>
          <div class="cv-mid">${title}</div><div class="cv-info">${table}</div><div class="cr-foot"></div></div>`;
      case 'mosaic':
        return `<div class="cv cv-mos"><div class="ms-top"></div><div class="ms-in">${logos}<div class="cv-inst">${inst}</div>
          <div class="cv-mid">${title}</div><div class="cv-info">${table}</div></div><div class="ms-bot"></div></div>`;
      case 'panel':
        return `<div class="cv cv-pan"><div class="pn-side">${logos}<div class="cv-inst">${inst}</div><div class="pn-deco"><i></i><i></i></div></div>
          <div class="pn-main"><div class="cv-mid">${title}<div class="pn-line"></div></div><div class="cv-info">${table}</div></div></div>`;
      case 'modern':
        return `<div class="cv cv-mod"><div class="md-hero"></div><div class="md-card">${logos}<div class="cv-inst">${inst}</div>
          <div class="cv-mid">${title}<div class="md-line"></div></div><div class="cv-info">${table}</div></div></div>`;
      case 'band':
        return `<div class="cv cv-band"><div class="cv-top">${logos}<div class="cv-inst">${inst}</div></div>
          <div class="cv-mid">${title}<div class="cv-line"></div></div><div class="cv-info">${table}</div><div class="cv-foot"></div></div>`;
      case 'side':
        return `<div class="cv cv-side"><div class="cv-bar"><i></i><i></i><i></i></div><div class="cv-body">${logos}<div class="cv-inst">${inst}</div>
          <div class="cv-mid">${title}</div><div class="cv-info">${table}</div></div></div>`;
      case 'frame':
        return `<div class="cv cv-frame"><div class="cv-box">${logos}<div class="cv-inst">${inst}</div><div class="cv-orn"><i></i><b></b><i></i></div>
          <div class="cv-mid">${title}</div><div class="cv-orn"><i></i><b></b><i></i></div><div class="cv-info">${table}</div></div></div>`;
      case 'split':
        return `<div class="cv cv-split"><div class="cv-color">${logos}<div class="cv-inst">${inst}</div><div class="cv-mid">${title}</div></div>
          <div class="cv-wave"></div><div class="cv-info">${table}</div></div>`;
      case 'minimal':
        return `<div class="cv cv-min">${logos}<div class="cv-inst">${inst}</div><div class="cv-mid"><div class="cv-line"></div>${title}</div><div class="cv-info">${table}</div></div>`;
      case 'center':
        return `<div class="cv cv-center"><div class="cv-in">${logos}<div class="cv-inst">${inst}</div><div class="cv-rule"></div>
          <div class="cv-mid">${title}</div><div class="cv-rule"></div><div class="cv-info">${table}</div></div></div>`;
      case 'diag':
        return `<div class="cv cv-diag"><span class="d1"></span><span class="d2"></span><div class="cv-in">${logos}<div class="cv-inst">${inst}</div>
          <div class="cv-mid">${title}</div><div class="cv-info">${table}</div></div></div>`;
      default:
        return `<div class="cv cv-geo"><span class="g1"></span><span class="g2"></span><span class="g3"></span><span class="g4"></span>
          <div class="cv-in">${logos}<div class="cv-inst">${inst}</div><div class="cv-mid">${title}</div><div class="cv-info">${table}</div></div></div>`;
    }
  }

  /* ---------- theme CSS (scoped to .rp) ---------- */
  function themeCSS(th, lang) {
    const pr = th.pr || { font: lang === 'en' ? 'srcserif' : th.font, pnum: 'bc' };
    const body = lang === 'en' ? (pr.font === 'times' ? "'LibSerif', serif" : "'SrcSerif', 'LibSerif', serif") : (th.font === 'tajawal' ? "'Tajawal', 'LibSerif', sans-serif" : th.font === 'amiri' ? "'Amiri', 'LibSerif', serif" : "'Naskh', 'LibSerif', serif");
    const head = lang === 'en' ? "'Cairo', 'SrcSerif', 'LibSerif', sans-serif" : "'Cairo', 'LibSerif', sans-serif";
    // size and spacing: the student's print settings, else the design's own
    const a5 = !!th.a5;
    const fs = pr.pt ? +(pr.pt * 96 / 72 * (a5 ? 0.82 : 1)).toFixed(2) : th.bk ? +(14 * 96 / 72 * (a5 ? 0.8 : 1)).toFixed(2) : (lang === 'en' ? 16 : (th.font === 'tajawal' ? 18 : 18.5)) * (a5 ? 0.8 : 1);
    const LHB = lang === 'en' ? { 1: 1.3, 1.15: 1.5, 1.5: 1.95, 2: 2.45 } : th.font === 'amiri' ? { 1: 1.45, 1.15: 1.7, 1.5: 2.15, 2: 2.7 } : { 1: 1.55, 1.15: 1.8, 1.5: 2.25, 2: 2.8 };
    const lh = pr.lh ? LHB[pr.lh] : lang === 'en' ? 1.62 : (th.font === 'tajawal' ? 1.85 : th.font === 'amiri' ? 1.7 : 1.78);
    const mg = pr.margin ? Math.round(pr.margin * 37.8) : null; // cm → px
    const side = mg ? (a5 ? Math.round(mg * 0.75) : mg) : a5 ? 46 : 78, topM = mg ? (a5 ? Math.round(mg * 0.75) : mg) + 14 : a5 ? 64 : 92, botM = topM;
    const B = Math.round((pr.bind || 0) * 37.8); // extra margin on the binding side
    const hdTop = Math.max(18, topM - 58), ftBot = Math.max(16, botM - 62);
    const mosTile = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><rect width="36" height="36" fill="${th.pri}"/><polygon points="18,3 33,18 18,33 3,18" fill="none" stroke="${th.acc}" stroke-width="1.4" opacity=".65"/><polygon points="18,10 26,18 18,26 10,18" fill="${th.acc}" opacity=".3"/><circle cx="18" cy="18" r="2.2" fill="#fff" opacity=".6"/></svg>`);
    return `
.rp{--pri:${th.pri};--acc:${th.acc};--sec:${th.sec};--soft:${th.soft};--ink:#1F2430;--muted:#5B6475;font-family:${body};font-size:${fs}px;line-height:${lh};color:var(--ink)}
.rp .pg{width:${W}px;height:${H}px;position:relative;background:#fff;overflow:hidden;box-sizing:border-box}
.rp .ct{position:absolute;top:${topM}px;bottom:${botM}px;left:${side}px;right:${side + B}px;overflow:hidden}
${B ? `.rp .pg.bL .ct,.rp .pg.bL .hd,.rp .pg.bL .ft{left:${side + B}px;right:${side}px}.rp .pg.bR .ct,.rp .pg.bR .hd,.rp .pg.bR .ft{right:${side + B}px;left:${side}px}` : ''}
.rp .pg.blank .hd,.rp .pg.blank .ft{display:none}.rp .pg.blank::before,.rp .pg.blank::after{display:none!important}.rp .pg.blank>*:not(.ct){display:none!important}
.rp .fnb{position:absolute;left:${side}px;right:${side + B}px;bottom:${botM}px;font-size:${Math.max(12, fs - 5)}px;line-height:1.5;color:#33405F}
.rp .fnb:not(:empty){border-top:1px solid #9AA3B5;padding-top:4px}.rp .fnb:not(:empty)::before{content:'';display:block}
.rp .fnb p{margin:0 0 2px;text-align:start;text-indent:0}.rp .fnb .fnn{font-weight:700;color:var(--pri)}
.rp sup.fn{font-size:.62em;line-height:0;vertical-align:.55em;font-weight:700;color:var(--pri);unicode-bidi:isolate;padding-inline-start:1px}
${B ? `.rp .pg.bL .fnb{left:${side + B}px;right:${side}px}.rp .pg.bR .fnb{right:${side + B}px;left:${side}px}` : ''}
${th.bk ? bookletCSS(th, lang, head) : ''}
.rp .qv{font-family:'Amiri','Naskh',serif;color:#1F3A5F}
.rp .phb{border:2px dashed #E0B400;background:#FFF8D6;border-radius:8px;padding:8px 12px;margin:6px 0 12px;font-size:.95em}
.rp .phb b{font-family:${head};color:#7A5B00}
.rp .cv-req{font-size:16px;line-height:1.7;color:var(--ink);margin-top:10px;font-weight:700}
.rp .cv-tpl{position:absolute;inset:70px 70px;display:flex;flex-direction:column;align-items:center;text-align:center;font-family:${head}}
.rp .cv-tpl .cv-logos{width:100%}.rp .cv-tpl .tls{flex:1;display:flex;flex-direction:column;justify-content:space-evenly;width:100%}
.rp .cv-tpl .tl{font-size:20px;font-weight:700;color:var(--ink);line-height:1.6}.rp .cv-tpl .tl-university,.rp .cv-tpl .tl-college,.rp .cv-tpl .tl-department{color:var(--pri);font-size:21px}
.rp .cv-tpl .tl-title{font-size:32px;color:var(--pri);line-height:1.45;padding:10px 0;border-block:3px solid var(--acc);margin-inline:40px}.rp .cv-tpl .tl-kind{color:var(--acc);font-size:22px}
.rp .cv-tpl .tl-instructor{font-size:23px}.rp .cv-tpl .tl-fixed{font-weight:600;font-size:18px}
.rp .fm-sup .ct{display:flex;flex-direction:column;justify-content:center}.rp .fm-sup p{text-align:justify;line-height:2.1;font-size:1.05em}
.rp .sgn{margin-top:40px;display:grid;gap:12px;width:60%;margin-inline-start:auto}.rp .sgn div{display:flex;gap:10px}.rp .sgn span{font-family:${head};font-weight:700;min-width:70px}
.rp .fm-absen{direction:ltr}.rp .fm-absen .ct{direction:ltr;text-align:left}.rp .fm-absen p{font-family:'SrcSerif','LibSerif',serif;text-align:justify}
.rp .ct>*:first-child{margin-top:0}
.rp .ct>.h1:not(:first-child){margin-top:28px}
.rp .ct>.h2:first-child{margin-top:0}
.rp p{margin:0 0 10px;text-align:justify;text-justify:inter-word}
.rp p.cont{text-indent:0}
.rp b{font-weight:700}
.rp sub{font-size:.68em;line-height:0;vertical-align:-.25em}
.rp .chem{unicode-bidi:isolate;font-family:'SrcSerif','LibSerif',serif;font-size:.96em}
.rp .h1{font-family:${head};font-weight:800;font-size:${lang === 'en' ? 24 : 25}px;line-height:1.35;color:var(--pri);margin:6px 0 14px}
.rp .h2{font-family:${head};font-weight:700;font-size:${lang === 'en' ? 18.5 : 20}px;line-height:1.4;color:var(--acc);margin:14px 0 8px}
.rp ul,.rp ol{margin:0 0 10px;padding:0;list-style:none}
.rp li{margin:0 0 4px;display:flex;gap:10px;align-items:baseline}
.rp li .mk{flex:none;min-width:16px;color:var(--sec);font-weight:700;font-family:${head}}
.rp li .lt{flex:1 1 auto;text-align:justify}
.rp table.tb{width:100%;border-collapse:separate;border-spacing:0;border-radius:8px;overflow:hidden;margin:6px 0 4px;font-size:${fs - 2.5}px;line-height:1.5}
.rp table.tb th{background:var(--pri);color:#fff;font-family:${head};font-weight:700;padding:6px 8px;border:1px solid var(--pri)}
.rp table.tb td{border:1px solid #D9DCE3;padding:5px 8px;vertical-align:top}
.rp table.tb tr:nth-child(even) td{background:var(--soft)}
.rp .cap{font-family:${head};font-size:14px;color:var(--muted);text-align:center;margin:4px 0 14px}
.rp .fig{text-align:center;margin:8px 0 2px}
.rp .fig{background:var(--soft);border-radius:10px;padding:10px;height:340px;box-sizing:border-box}
.rp .fig img{display:block;width:100%;height:100%;object-fit:contain;border-radius:6px}
.rp .refs p{text-align:start;padding-inline-start:40px;text-indent:-40px;margin-bottom:10px;font-size:${fs - 1.5}px;line-height:1.6;overflow-wrap:anywhere}
.rp .refs p[dir=ltr]{font-family:'SrcSerif','LibSerif',serif;text-align:left;padding-left:40px;padding-right:0;text-indent:-40px}
.rp mark.unv{background:#FFF176;color:inherit;padding:0 2px}
.rp mark.unv.blk{display:block;padding:4px 8px;border-radius:6px}
.rp img.mi{display:inline-block;margin:0 1px}
.rp .qty{unicode-bidi:isolate;white-space:nowrap}
.rp .texraw{font-family:'SrcSerif','LibSerif',serif;unicode-bidi:isolate}
.rp .texerr{background:#FFF176}
.rp .eqb{margin:6px 0 12px}
.rp .eqrow{display:flex;align-items:center;gap:12px}
.rp .eqm{flex:1 1 auto;text-align:center;min-width:0}
.rp .eqm img.md{display:inline-block;vertical-align:middle}
.rp .eqno{flex:none;font-family:${head};font-weight:700;color:var(--pri);font-size:.92em}
.rp .eqw{font-size:.88em;line-height:1.6;color:var(--ink);display:flex;flex-wrap:wrap;gap:2px 16px;padding:4px 10px;border-inline-start:3px solid var(--soft);margin-top:4px}
.rp .eqw .wk{font-weight:700;color:var(--muted)}
.rp .eqw .wi{white-space:normal;max-width:100%}
.rp .unvb .eqm{background:#FFF176;border-radius:6px}
.rp .pb{background:var(--soft);border-inline-start:5px solid var(--sec);padding:4px 16px 6px;margin:0}
.rp .pb.pb-first{margin-top:8px;border-radius:0 0 0 0;padding-top:10px}
.rp .pb.pb-last{margin-bottom:14px;padding-bottom:10px}
.rp .pb p{margin:0 0 4px}
.rp .pb-t{font-family:${head};font-weight:700;color:var(--pri);margin-bottom:4px}
.rp .pb-n{background:var(--pri);color:#fff;border-radius:6px;padding:0 8px;margin-inline-end:6px;font-size:.92em}
.rp .pb-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px;margin:2px 0}
.rp .pb-k{font-family:${head};font-weight:700;color:var(--pri)}
.rp .pb-sol{margin-top:2px}
.rp .pb-sn{font-family:${head};font-weight:700;color:var(--sec)}
.rp .gv{white-space:nowrap}.rp .gv small{font-size:.82em;color:var(--muted);white-space:normal}
.rp .pb-eq{text-align:center;margin:2px 0 6px}
.rp .pb-eq img.md{display:inline-block}
.rp .pb-ans .pb-k{margin-bottom:4px}
.rp table.anst{border-collapse:collapse;margin:0 0 6px;min-width:60%;background:#fff;border-radius:6px;overflow:hidden}
.rp table.anst td{border:1px solid #D9DCE3;padding:3px 12px;vertical-align:middle}
.rp table.anst td.aq small{font-size:.8em;color:var(--muted)}
.rp table.anst td.av{font-weight:700;white-space:nowrap;text-align:left}
.rp mark.unv table.anst{background:#FFFBD0}
.rp .pb-note{margin-top:4px!important;font-size:.92em}
.rp .pb-unv{display:block;font-family:${head};font-size:12.5px;color:#7A5B00}
.rp .cite{white-space:nowrap;font-family:${head};font-size:.82em;font-weight:700;color:var(--pri);unicode-bidi:isolate}
.rp .refs p:not([dir=ltr]) .url{display:block;text-align:right;text-indent:0}
.rp .refs p[dir=rtl]{text-align:right;padding-right:40px;padding-left:0;text-indent:-40px}
.rp .refs .url{unicode-bidi:isolate;font-family:'SrcSerif','LibSerif',serif;font-size:.9em;color:#33405F}
.rp .refs .rn{display:inline-block;text-indent:0;min-width:40px;font-family:${head};font-weight:700;color:var(--pri)}
.rp .toc-row{display:flex;align-items:baseline;gap:8px;margin:0 0 9px;font-family:${head};font-size:${lang === 'en' ? 16 : 17}px}
.rp .toc-row.sub{padding-inline-start:26px;font-weight:400;font-size:${lang === 'en' ? 14.5 : 15.5}px;color:var(--muted)}
.rp .toc-row .t{flex:0 1 auto}
.rp .fm-ded .ct{display:flex;flex-direction:column;justify-content:center;text-align:center}
.rp .fm-ded .h1{text-align:center;margin-bottom:26px}.rp .fm-ded .ded p{text-align:center;font-size:1.12em;line-height:2}
.rp .fm-thx .h1,.rp .fm-abs .h1{text-align:center}
.rp .kw{margin-top:14px;text-align:start}
.rp .lofh{font-size:1.15em;margin-top:6px}.rp .lofh:not(:first-child){margin-top:22px}
.rp .lofr{font-size:.92em}
.rp .toc-row .d{flex:1 1 auto;border-bottom:2px dotted #B9BFCB;transform:translateY(-6px);min-width:20px}
.rp .toc-row .n{flex:none;font-weight:700;color:var(--pri)}
.rp .hd{position:absolute;top:${hdTop}px;left:${side}px;right:${side}px;display:flex;justify-content:space-between;font-family:${head};font-size:12.5px;color:var(--muted)}
.rp .ft{position:absolute;bottom:${ftBot}px;left:${side}px;right:${side}px;display:flex;justify-content:${pr.pnum === 'bs' ? 'flex-end' : 'center'};align-items:center;font-family:${head};font-size:14px;color:var(--pri);font-weight:700}
/* page frames (10 styles) */
.rp .fr-topline .hd{border-bottom:2px solid var(--acc);padding-bottom:6px}
.rp .fr-sidebar::before{content:'';position:absolute;top:0;bottom:0;${lang === 'en' ? 'left' : 'right'}:0;width:14px;background:var(--pri)}
.rp .fr-sidebar::after{content:'';position:absolute;top:120px;height:160px;${lang === 'en' ? 'left' : 'right'}:0;width:14px;background:var(--sec)}
.rp .fr-border::before{content:'';position:absolute;inset:26px;border:1.5px solid var(--pri);outline:1px solid var(--acc);outline-offset:4px;border-radius:2px}
.rp .fr-border .hd,.rp .fr-doubleborder .hd,.rp .fr-ornate .hd{top:${Math.max(44, hdTop)}px;left:${side + 18}px;right:${side + 18}px}
.rp .fr-border .ft,.rp .fr-doubleborder .ft,.rp .fr-ornate .ft{bottom:${Math.max(44, ftBot)}px}
.rp .fr-doubleborder::before{content:'';position:absolute;inset:22px;border:2.5px solid var(--pri);border-radius:3px}
.rp .fr-doubleborder::after{content:'';position:absolute;inset:28px;border:1px solid var(--acc);border-radius:2px}
.rp .fr-doubleborder .hd{border-bottom:1.2px solid var(--acc);padding-bottom:5px}
.rp .fr-doubleborder .ft .pnum{background:var(--soft);border:1.5px solid var(--acc);color:var(--pri);padding:1px 14px;border-radius:3px}
.rp .fr-archtop::before{content:'';position:absolute;top:0;left:0;right:0;height:10px;background:var(--pri)}
.rp .fr-archtop::after{content:'';position:absolute;top:10px;left:0;right:0;height:3px;background:var(--acc)}
.rp .fr-archtop .hd{top:${Math.max(26, hdTop)}px;border-bottom:1px solid #E2E6EE;padding-bottom:5px}
.rp .fr-archtop .ft .pnum{background:var(--pri);color:#fff;border-radius:20px;padding:1px 16px}
.rp .fr-dualside::before{content:'';position:absolute;top:24px;bottom:24px;left:14px;width:4px;background:linear-gradient(180deg,var(--pri) 0 40%,var(--acc) 40% 60%,var(--pri) 60%)}
.rp .fr-dualside::after{content:'';position:absolute;top:24px;bottom:24px;right:14px;width:4px;background:linear-gradient(180deg,var(--pri) 0 40%,var(--acc) 40% 60%,var(--pri) 60%)}
.rp .fr-dualside .hd{border-bottom:1px solid #DDE2EC;padding-bottom:5px}
.rp .fr-dualside .ft{border-top:1px solid #DDE2EC;padding-top:6px}
.rp .fr-ornate::before{content:'';position:absolute;inset:24px;border:1.2px solid var(--acc);background:linear-gradient(var(--pri),var(--pri)) top left/28px 3px no-repeat,linear-gradient(var(--pri),var(--pri)) top left/3px 28px no-repeat,linear-gradient(var(--pri),var(--pri)) top right/28px 3px no-repeat,linear-gradient(var(--pri),var(--pri)) top right/3px 28px no-repeat,linear-gradient(var(--pri),var(--pri)) bottom left/28px 3px no-repeat,linear-gradient(var(--pri),var(--pri)) bottom left/3px 28px no-repeat,linear-gradient(var(--pri),var(--pri)) bottom right/28px 3px no-repeat,linear-gradient(var(--pri),var(--pri)) bottom right/3px 28px no-repeat}
.rp .fr-ornate .ft .pnum{background:#fff;border-block:1.5px solid var(--acc);padding:1px 16px;color:var(--pri)}
${pr.pnum === 'ts' ? `.rp .ft{display:none}.rp .hd .pnum{font-weight:700;color:var(--pri);min-width:30px;text-align:end}` : '.rp .hd .pnum{display:none}'}
.rp .fr-corner::before{content:'';position:absolute;top:0;${lang === 'en' ? 'right' : 'left'}:0;width:150px;height:150px;background:linear-gradient(${lang === 'en' ? '225deg' : '135deg'},var(--sec) 0 18%,var(--pri) 18% 34%,transparent 34%)}
.rp .fr-footline .ft{border-top:1.5px solid var(--acc);padding-top:8px}
.rp .ft .pnum{min-width:34px;text-align:center}
.rp .fr-topline .ft .pnum,.rp .fr-corner .ft .pnum{background:var(--pri);color:#fff;border-radius:16px;padding:1px 12px}
/* headings by design (12 styles) */
.rp.h-bar .h1{border-bottom:3px solid var(--acc);padding-bottom:6px}
.rp.h-side .h1{border-inline-start:7px solid var(--pri);padding-inline-start:12px}
.rp.h-under .h1{text-align:center}.rp.h-under .h1::after{content:'';display:block;width:96px;height:3px;background:var(--acc);margin:8px auto 0;border-radius:2px}
.rp.h-badge .h1 .no{display:inline-block;background:var(--sec);color:var(--pri);border-radius:8px;padding:0 10px;margin-inline-end:10px}
.rp.h-plain .h1 .no{color:var(--acc)}
.rp.h-band .h1{background:var(--soft);border-inline-start:6px solid var(--acc);padding:7px 14px;border-radius:5px}
.rp.h-box .h1{background:var(--pri);color:#fff;padding:8px 16px;border-radius:6px;border-inline-start:8px solid var(--acc)}
.rp.h-circle .h1 .no{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--pri);color:#fff;font-size:.8em;margin-inline-end:10px;vertical-align:middle}
.rp.h-circle .h1{border-bottom:2px dotted var(--acc);padding-bottom:8px}
.rp.h-ribbon .h1{background:linear-gradient(${lang === 'en' ? '90deg' : '270deg'},var(--pri) 0%,var(--pri) 74%,var(--soft) 74%);color:#fff;padding:8px 18px;border-radius:6px;border-inline-start:7px solid var(--acc)}
.rp.h-ribbon .h1 .no{color:var(--acc);margin-inline-end:8px}
.rp.h-ribbon .h2{color:var(--pri);border-inline-start:4px solid var(--acc);padding-inline-start:10px}
.rp.h-double .h1{border-top:2px solid var(--pri);border-bottom:1.5px solid var(--acc);padding:8px 4px;text-align:center}
.rp.h-double .h1 .no{color:var(--acc);margin-inline-end:6px}
.rp.h-double .h2{color:var(--pri);border-bottom:1.5px dashed var(--acc);padding-bottom:3px;display:inline-block}
.rp.h-pill .h1{background:var(--soft);border:1.5px solid var(--acc);border-radius:30px;padding:6px 18px;display:inline-flex;align-items:center;gap:10px}
.rp.h-pill .h1 .no{background:var(--pri);color:#fff;border-radius:20px;padding:1px 12px;font-size:.82em}
.rp.h-pill .h2{color:var(--pri)}
.rp.h-pill .h2::before{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--acc);margin-inline-end:8px;transform:translateY(-2px)}
.rp.h-accent .h1{border-bottom:1.5px solid #DCE1EC;padding-bottom:8px;position:relative}
.rp.h-accent .h1::after{content:'';position:absolute;bottom:-2px;${lang === 'en' ? 'left' : 'right'}:0;width:84px;height:4px;background:var(--acc);border-radius:2px}
.rp.h-accent .h1 .no{color:var(--acc);margin-inline-end:6px}
.rp.h-accent .h2{color:var(--sec)}
.rp.h-accent .h2::before{content:'';display:inline-block;width:8px;height:8px;background:var(--acc);transform:rotate(45deg) translateY(-2px);margin-inline-end:10px}
.rp.h-box .h2{color:var(--pri);border-bottom:2px solid var(--soft);padding-bottom:2px}
.rp.h-circle .h2::before{content:'';display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--acc);margin-inline-end:8px;transform:translateY(-2px)}
.rp.h-under .h2,.rp.h-bar .h2{color:var(--sec)}
.rp.h-band .h2::before,.rp.h-side .h2::before{content:'';display:inline-block;width:10px;height:10px;background:var(--acc);border-radius:2px;margin-inline-end:8px;transform:translateY(-2px)}
/* cover base */
.rp .cv{position:absolute;inset:0;font-family:${head};color:var(--ink)}
.rp .cv-logos{display:flex;justify-content:space-between;align-items:center;min-height:10px}
.rp .cv-logo{height:124px;max-width:185px;object-fit:contain}
.rp .cv-course{font-size:18px;font-weight:700;color:var(--muted);margin-top:14px}
.rp .cv-sup{display:flex;flex-direction:column;align-items:center;gap:2px;margin-top:20px;text-align:center}
.rp .cv-sup span{font-size:16.5px;font-weight:700;color:var(--muted)}
.rp .cv-sup b{font-size:25px;font-weight:800;color:var(--pri);line-height:1.4}
.rp .cv-inst{font-weight:700;font-size:19px;line-height:1.55;text-align:center}
.rp .cv-kind{font-size:17px;font-weight:800;color:var(--acc);margin-bottom:8px;letter-spacing:.3px}
.rp .cv-title{font-family:${head};font-weight:800;font-size:${lang === 'en' ? 36 : 38}px;line-height:1.35;margin:0;color:var(--pri)}
.rp .cv-row{display:flex;gap:12px;font-size:18px;line-height:1.5;padding:7px 0;border-bottom:1px solid #E1E4EA}
.rp .cv-row.cv-many .cv-v{font-size:16px;line-height:1.55}
.rp .cv-k{flex:0 0 150px;color:var(--muted);font-weight:700}.rp .cv-v{flex:1;font-weight:700;color:var(--ink)}
.rp .cv-orn{display:flex;align-items:center;gap:12px;justify-content:center;margin:18px 0}
.rp .cv-orn i{flex:0 0 110px;height:1.5px;background:var(--acc)}.rp .cv-orn b{width:11px;height:11px;background:var(--sec);transform:rotate(45deg)}
/* 1. arch (Andalusian academic arch) */
.rp .cv-arch{background:var(--soft);padding:34px}
.rp .cv-arch .ar-out{position:absolute;inset:32px;background:#fff;border:3px solid var(--pri);border-radius:350px 350px 14px 14px;padding:12px;box-sizing:border-box}
.rp .cv-arch .ar-in{height:100%;border:1.5px solid var(--acc);border-radius:338px 338px 10px 10px;padding:76px 54px 42px;box-sizing:border-box;display:flex;flex-direction:column;position:relative}
.rp .cv-arch .ar-crown{position:absolute;top:24px;left:50%;transform:translateX(-50%);width:36px;height:36px;border-radius:50%;background:var(--pri);display:grid;place-items:center;border:3px solid var(--acc)}
.rp .cv-arch .ar-crown b{width:10px;height:10px;background:var(--acc);transform:rotate(45deg)}
.rp .cv-arch .cv-logos{justify-content:center;gap:40px;margin-bottom:6px}.rp .cv-arch .cv-logo{height:98px}
.rp .cv-arch .cv-mid{text-align:center;margin:auto 0}.rp .cv-arch .cv-kind{display:inline-block;background:var(--soft);color:var(--pri);padding:3px 22px;border-radius:20px;border:1px solid var(--acc)}
.rp .cv-arch .cv-info{margin:0 24px 6px;background:var(--soft);padding:12px 24px;border-radius:12px;border-top:3px solid var(--pri)}
/* 2. diploma (Formal thesis/diploma with corner brackets) */
.rp .cv-dip{background:var(--soft)}
.rp .cv-dip .dp-out{position:absolute;inset:26px;background:#fff;border:3px solid var(--pri);padding:12px;box-sizing:border-box}
.rp .cv-dip .dc{position:absolute;width:28px;height:28px;border:4px solid var(--acc);z-index:2}
.rp .cv-dip .dc.tl{top:6px;left:6px;border-right:0;border-bottom:0}.rp .cv-dip .dc.tr{top:6px;right:6px;border-left:0;border-bottom:0}
.rp .cv-dip .dc.bl{bottom:6px;left:6px;border-right:0;border-top:0}.rp .cv-dip .dc.br{bottom:6px;right:6px;border-left:0;border-top:0}
.rp .cv-dip .dp-in{height:100%;border:1.2px solid var(--acc);display:flex;flex-direction:column;box-sizing:border-box;overflow:hidden}
.rp .cv-dip .dp-top{background:var(--pri);color:#fff;padding:28px 46px 22px;border-bottom:4px solid var(--acc)}.rp .cv-dip .cv-inst{color:#fff}.rp .cv-dip .cv-logo{height:104px;background:#fff;border-radius:10px;padding:5px}
.rp .cv-dip .cv-mid{text-align:center;margin:auto 0;padding:0 48px}.rp .cv-dip .cv-title{font-size:${lang === 'en' ? 34 : 36}px}
.rp .cv-dip .cv-info{margin:0 54px 30px;padding:12px 24px;border:1.2px solid var(--acc);border-radius:8px;background:var(--soft)}
/* 3. ribbon (Twin vertical luxury ribbon) */
.rp .cv-rib .rb-main{position:absolute;top:0;bottom:0;${lang === 'en' ? 'left' : 'right'}:0;width:118px;background:var(--pri)}
.rp .cv-rib .rb-acc{position:absolute;top:0;bottom:0;${lang === 'en' ? 'left' : 'right'}:126px;width:14px;background:var(--acc)}
.rp .cv-rib .cv-in{position:absolute;top:52px;bottom:60px;${lang === 'en' ? 'left:176px;right:62px' : 'right:176px;left:62px'};display:flex;flex-direction:column}
.rp .cv-rib .cv-inst{text-align:start;margin-top:14px;color:var(--pri)}.rp .cv-rib .cv-mid{margin:auto 0;background:var(--soft);padding:26px 28px;border-radius:10px;border-inline-start:6px solid var(--pri)}
.rp .cv-rib .cv-info{margin-top:16px}
/* 4. editorial (Modern journal/magazine cover) */
.rp .cv-ed .ed-top{position:absolute;top:0;left:0;right:0;height:18px;background:linear-gradient(90deg,var(--pri) 0 65%,var(--acc) 65%)}
.rp .cv-ed .ed-bg{position:absolute;bottom:0;left:0;right:0;height:390px;background:var(--soft);border-top:2px solid var(--acc)}
.rp .cv-ed .cv-in{position:absolute;inset:54px 72px 58px;display:flex;flex-direction:column}
.rp .cv-ed .cv-inst{text-align:start;color:var(--muted);margin-top:12px}
.rp .cv-ed .cv-mid{margin:auto 0;display:flex;gap:20px;align-items:stretch}
.rp .cv-ed .ed-bar{flex:none;width:10px;border-radius:5px;background:linear-gradient(180deg,var(--acc),var(--pri))}
.rp .cv-ed .ed-t{flex:1}.rp .cv-ed .cv-title{font-size:${lang === 'en' ? 40 : 42}px}
.rp .cv-ed .cv-info{margin-top:34px;padding-top:14px}
/* 5. crest (Royal header with centered medallion) */
.rp .cv-crest .cr-head{background:var(--pri);color:#fff;padding:38px 60px 58px;border-bottom:4px solid var(--acc)}.rp .cv-crest .cv-inst{color:#fff}.rp .cv-crest .cv-logo{height:108px;background:#fff;border-radius:12px;padding:6px}
.rp .cv-crest .cr-med{width:64px;height:64px;border-radius:50%;background:var(--acc);border:6px solid #fff;margin:-34px auto 0;display:grid;place-items:center;position:relative;z-index:2;box-shadow:0 4px 12px rgba(0,0,0,.15)}
.rp .cv-crest .cr-med i{width:22px;height:22px;background:var(--pri);transform:rotate(45deg);display:block}
.rp .cv-crest .cv-mid{margin:64px 66px 0;text-align:center;background:var(--soft);padding:28px 34px;border-radius:14px;border-block:2px solid var(--acc)}
.rp .cv-crest .cv-info{position:absolute;bottom:76px;left:96px;right:96px}
.rp .cv-crest .cr-foot{position:absolute;bottom:0;left:0;right:0;height:18px;background:var(--pri);border-top:3px solid var(--acc)}
/* 6. mosaic (Geometric pattern top & bottom bands) */
.rp .cv-mos .ms-top,.rp .cv-mos .ms-bot{position:absolute;left:0;right:0;height:74px;background-color:var(--pri);background-image:url("data:image/svg+xml,${mosTile}");background-size:36px 36px}
.rp .cv-mos .ms-top{top:0;border-bottom:5px solid var(--acc)}.rp .cv-mos .ms-bot{bottom:0;height:56px;border-top:5px solid var(--acc)}
.rp .cv-mos .ms-in{position:absolute;top:102px;bottom:84px;left:64px;right:64px;display:flex;flex-direction:column}
.rp .cv-mos .cv-mid{margin:auto 0;text-align:center;background:var(--soft);border:1.5px solid var(--acc);border-radius:10px;padding:28px 34px;box-shadow:inset 0 0 0 4px #fff}
.rp .cv-mos .cv-info{margin:16px 36px 0}
/* 7. panel (Wide architectural side panel) */
.rp .cv-pan{display:flex;flex-direction:row}
.rp .cv-pan .pn-side{flex:0 0 37%;background:var(--pri);color:#fff;padding:54px 30px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;border-${lang === 'en' ? 'right' : 'left'}:8px solid var(--acc)}
.rp .cv-pan .pn-side .cv-logos{flex-direction:column;gap:16px;margin-bottom:20px}.rp .cv-pan .pn-side .cv-logo{height:102px;background:#fff;border-radius:12px;padding:6px}
.rp .cv-pan .pn-side .cv-inst{color:#fff;font-size:17.5px;margin-top:8px}
.rp .cv-pan .pn-deco{margin-top:auto;display:flex;flex-direction:column;gap:8px;width:60%}.rp .cv-pan .pn-deco i{display:block;height:4px;background:var(--acc);border-radius:2px}.rp .cv-pan .pn-deco i:last-child{width:55%;background:var(--sec)}
.rp .cv-pan .pn-main{flex:1;padding:64px 44px 56px;display:flex;flex-direction:column;box-sizing:border-box;min-width:0}
.rp .cv-pan .cv-mid{margin:auto 0;text-align:start}.rp .cv-pan .cv-title{font-size:${lang === 'en' ? 34 : 36}px}
.rp .cv-pan .pn-line{width:88px;height:5px;background:var(--acc);margin-top:20px;border-radius:3px}
.rp .cv-pan .cv-info{margin-top:24px}.rp .cv-pan .cv-k{flex:0 0 118px;font-size:16px}.rp .cv-pan .cv-v{font-size:16.5px}
/* 8. modern (Floating white card over split backdrop) */
.rp .cv-mod{background:var(--soft)}
.rp .cv-mod .md-hero{position:absolute;top:0;left:0;right:0;height:410px;background:var(--pri);border-bottom:6px solid var(--acc)}
.rp .cv-mod .md-card{position:absolute;inset:64px 58px 54px;background:#fff;border-radius:22px;padding:42px 52px;box-sizing:border-box;display:flex;flex-direction:column;box-shadow:0 16px 40px rgba(15,23,42,.16);border:1px solid #E5E9F0}
.rp .cv-mod .cv-mid{margin:auto 0;text-align:center}.rp .cv-mod .cv-kind{display:inline-block;background:var(--pri);color:#fff;padding:3px 22px;border-radius:20px;font-size:15.5px}
.rp .cv-mod .md-line{width:100px;height:4px;background:var(--acc);margin:20px auto 0;border-radius:2px}
.rp .cv-mod .cv-info{margin:12px 26px 0;background:var(--soft);padding:12px 22px;border-radius:12px}
/* 9–16. upgraded classic covers (legacy IDs preserved) */
.rp .cv-band .cv-top{background:var(--pri);color:#fff;padding:36px 60px 30px;border-bottom:5px solid var(--acc)}.rp .cv-band .cv-inst{color:#fff}.rp .cv-band .cv-logo{background:#fff;border-radius:10px;padding:5px;height:110px}
.rp .cv-band .cv-mid{padding:110px 70px 0;text-align:center}.rp .cv-band .cv-line{width:120px;height:5px;background:var(--acc);margin:26px auto 0;border-radius:3px}
.rp .cv-band .cv-info{position:absolute;bottom:92px;left:96px;right:96px;background:var(--soft);padding:14px 24px;border-radius:12px;border-top:3px solid var(--pri)}
.rp .cv-band .cv-foot{position:absolute;bottom:0;left:0;right:0;height:22px;background:linear-gradient(90deg,var(--pri) 0 50%,var(--acc) 50% 75%,var(--sec) 75%)}
.rp .cv-side .cv-bar{position:absolute;top:0;bottom:0;${lang === 'en' ? 'left' : 'right'}:0;width:120px;background:var(--pri);border-${lang === 'en' ? 'right' : 'left'}:5px solid var(--acc);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:14px;padding-bottom:80px}
.rp .cv-side .cv-bar i{width:22px;height:22px;border-radius:50%;background:var(--sec)}.rp .cv-side .cv-bar i:nth-child(2){background:#fff}.rp .cv-side .cv-bar i:nth-child(3){background:var(--acc)}
.rp .cv-side .cv-body{position:absolute;top:60px;bottom:70px;${lang === 'en' ? 'left:170px;right:70px' : 'right:170px;left:70px'};display:flex;flex-direction:column}
.rp .cv-side .cv-inst{text-align:start;margin-top:18px}.rp .cv-side .cv-mid{margin:auto 0}.rp .cv-side .cv-title{font-size:${lang === 'en' ? 40 : 42}px}
.rp .cv-frame .cv-box{position:absolute;inset:32px;border:2.5px solid var(--pri);outline:1.5px solid var(--acc);outline-offset:6px;padding:44px 58px;display:flex;flex-direction:column;align-items:stretch}
.rp .cv-frame .cv-mid{text-align:center;margin:auto 0}
.rp .cv-frame .cv-info{margin:0 44px 16px;background:var(--soft);padding:12px 22px;border-radius:8px}
.rp .cv-split .cv-color{position:absolute;top:0;left:0;right:0;height:600px;background:var(--pri);color:#fff;padding:44px 64px;display:flex;flex-direction:column}
.rp .cv-split .cv-inst{color:#fff;opacity:.94}.rp .cv-split .cv-mid{margin:auto 0 36px;text-align:start}.rp .cv-split .cv-title{color:#fff;font-size:${lang === 'en' ? 40 : 42}px}.rp .cv-split .cv-kind{color:var(--sec)}
.rp .cv-split .cv-logo{background:#fff;border-radius:12px;padding:6px}
.rp .cv-split .cv-wave{position:absolute;top:600px;left:0;right:0;height:12px;background:linear-gradient(90deg,var(--sec) 0 33%,var(--acc) 33% 66%,var(--sec) 66%)}
.rp .cv-split .cv-info{position:absolute;top:668px;left:86px;right:86px}
.rp .cv-min{padding:70px 80px}.rp .cv-min .cv-inst{text-align:start;margin-top:22px;color:var(--muted)}
.rp .cv-min .cv-mid{position:absolute;top:390px;left:80px;right:80px}.rp .cv-min .cv-line{width:76px;height:6px;background:var(--acc);margin-bottom:24px;border-radius:3px}
.rp .cv-min .cv-title{font-size:${lang === 'en' ? 44 : 46}px}.rp .cv-min .cv-info{position:absolute;bottom:84px;left:80px;right:80px}
.rp .cv-center .cv-in{position:absolute;inset:58px 78px 66px;display:flex;flex-direction:column;text-align:center}
.rp .cv-center .cv-rule{height:4px;margin:24px 110px;background:linear-gradient(90deg,var(--acc) 0 28%,var(--pri) 28% 72%,var(--acc) 72%);border-radius:2px}
.rp .cv-center .cv-mid{margin:auto 0}.rp .cv-center .cv-info{margin:0 54px}
.rp .cv-diag .d1{position:absolute;top:-80px;${lang === 'en' ? 'right' : 'left'}:-200px;width:520px;height:350px;background:var(--pri);transform:rotate(${lang === 'en' ? '' : '-'}24deg)}
.rp .cv-diag .d2{position:absolute;bottom:-120px;${lang === 'en' ? 'left' : 'right'}:-160px;width:520px;height:240px;background:var(--acc);transform:rotate(${lang === 'en' ? '-' : ''}18deg);opacity:.9}
.rp .cv-diag .cv-in{position:absolute;inset:60px 80px 104px;display:flex;flex-direction:column}
.rp .cv-diag .cv-mid{margin:auto 0;text-align:start}.rp .cv-diag .cv-inst{text-align:start}.rp .cv-diag .cv-info{margin:0 0 14px;background:rgba(255,255,255,.95);border-radius:12px;padding:10px 20px;border:1px solid #E5E9F0}
.rp .cv-geo .g1{position:absolute;top:-120px;${lang === 'en' ? 'right' : 'left'}:-120px;width:320px;height:320px;border-radius:50%;background:var(--pri)}
.rp .cv-geo .g2{position:absolute;top:118px;${lang === 'en' ? 'right' : 'left'}:148px;width:76px;height:76px;border-radius:50%;background:var(--acc)}
.rp .cv-geo .g3{position:absolute;bottom:-60px;${lang === 'en' ? 'left' : 'right'}:-60px;width:250px;height:250px;background:var(--sec);transform:rotate(45deg)}
.rp .cv-geo .g4{position:absolute;bottom:146px;${lang === 'en' ? 'left' : 'right'}:138px;width:0;height:0;border-left:38px solid transparent;border-right:38px solid transparent;border-bottom:66px solid var(--acc)}
.rp .cv-geo .cv-in{position:absolute;inset:66px 86px;display:flex;flex-direction:column}.rp .cv-geo .cv-mid{margin:auto 0;text-align:center}
.rp .cv-geo .cv-info{margin:0 36px 52px;background:rgba(255,255,255,.95);padding:10px 22px;border-radius:12px;border:1px solid #E5E9F0}
`;
  }

  let scopeN = 0;
  // the same rules, limited to one host, so several designs can sit on one screen
  function scopedCSS(th, lang, scope) { return themeCSS(th, lang).replace(/\.rp(?![\w-])/g, '.rp.' + scope); }
  function newScope() { return 'rs' + (++scopeN); }

  /* ---------- blocks → DOM ---------- */
  /* Numbered citations: sources get numbers in order of first citation in the text
     (IEEE-style numbers, APA-style entries). Cached per report object + content. */
  const numCache = new WeakMap();
  function citeOrder(rep) {
    const key = JSON.stringify([rep.outline, rep.sections, (rep.sources || []).map((x) => [x.id, x.keep])]);
    const c = numCache.get(rep);
    if (c && c.key === key) return c;
    const order = [];
    const seen = new Set();
    (rep.outline || []).forEach((sec) => {
      const blocks = ((rep.sections || {})[sec.id] || {}).blocks || [];
      const txt = JSON.stringify(blocks);
      (txt.match(/\[\[[^\]]+\]\]/g) || []).forEach((t) => t.slice(2, -2).split(/\s*,\s*/).forEach((id) => {
        if (!seen.has(id) && (rep.sources || []).some((x) => x.id === id)) { seen.add(id); order.push(id); }
      }));
    });
    (rep.sources || []).forEach((x) => { if (x.keep && !seen.has(x.id)) { seen.add(x.id); order.push(x.id); } });
    const num = {};
    order.forEach((id, i) => { num[id] = i + 1; });
    const out = { key, order, num };
    numCache.set(rep, out);
    return out;
  }
  // [[S1,S3]] → list of {n, unv}
  function citeNums(rep, ids) {
    const { num } = citeOrder(rep);
    const list = ids.map((id) => {
      const s = (rep.sources || []).find((x) => x.id === id);
      return s && num[id] ? { n: num[id], unv: !s.verified } : null;
    }).filter(Boolean);
    const uniq = [];
    list.sort((a, b) => a.n - b.n).forEach((x) => { if (!uniq.some((u) => u.n === x.n)) uniq.push(x); });
    return uniq;
  }
  // text with [[S1]] tokens → HTML with [1] numbers; unknown tokens dropped
  function textHTML(rep, s, sid) {
    s = eqRefs(rep, s, sid);
    if (isTechR(rep)) s = symFix(s);
    const parts = String(s || '').split(/(\[\[[A-Za-z0-9_\-]+(?:\s*,\s*[A-Za-z0-9_\-]+)*\]\])/);
    return parts.map((p) => {
      const m = p.match(/^\[\[(.+)\]\]$/);
      if (!m) return rich(p);
      const cs = citeNums(rep, m[1].split(/\s*,\s*/));
      if (!cs.length) return '';
      // footnotes: a raised number here, the note at the bottom of the same page
      if (citeStyle(rep) === 'foot') return `<sup class="fn" data-src="${esc(m[1].replace(/\s+/g, ''))}"></sup>`;
      const sep = rep.lang === 'en' ? ', ' : '، ';
      const inner = cs.map((c) => (c.unv ? `<mark class="unv">${pn(rep, c.n)}</mark>` : pn(rep, c.n))).join(sep);
      return `<span class="cite">[${inner}]</span>`;
    }).join('').replace(/\s+(<span class="cite">|<sup class="fn")/g, '\u00a0$1').replace(/﴿[^﴾<]{1,1200}﴾/g, (q) => {
      // Quran verses in their own font; a verse the check could not confirm is marked yellow
      const bad = (((rep.sections || {})[sid] || {}).qcheck || {}).bad || [];
      const isBad = bad.some((b) => q.includes(String(b).slice(0, 40)));
      return isBad ? `<span class="qv">${markWords(q)}</span>` : `<span class="qv">${q}</span>`;
    }).replace(/«([^»<]{4,900})»(\s*\(روا[^)<]{2,80}\))/g, (all, q) => {
      // a hadith the check could not confirm is marked yellow
      const bad = (((rep.sections || {})[sid] || {}).qcheck || {}).bad || [];
      return bad.some((b) => q.includes(String(b).slice(0, 40)) || String(b).includes(q.slice(0, 40))) ? markWords(all) : all;
    });
  }

  // yellow marks word by word, so a mark that runs over two lines stays on its words in the PDF
  const markWords = (t) => String(t).split(/(\s+)/).map((w) => (w.trim() ? `<mark class="unv">${w}</mark>` : w)).join('');

  /* ---------- equations and worked problems ---------- */
  const eqCache = new WeakMap();
  // numbers of display equations (per report, in outline order) and of worked examples
  function eqIndex(rep) {
    const key = JSON.stringify([rep.outline.map((x) => x.id), rep.sections]);
    const c = eqCache.get(rep);
    if (c && c.key === key) return c;
    const eq = {}, prob = new Map(), eqb = new Map();
    let n = 0, pn0 = 0;
    (rep.outline || []).forEach((sec) => {
      (((rep.sections || {})[sec.id] || {}).blocks || []).forEach((b) => {
        if (b.t === 'eq') { n++; eqb.set(b, n); if (b.id) eq[sec.id + '|' + b.id] = eq[sec.id + '|' + b.id] || n; if (b.id && !eq['*|' + b.id]) eq['*|' + b.id] = n; }
        if (b.t === 'prob') { pn0++; prob.set(b, pn0); }
      });
    });
    const out = { key, eq, prob, eqb };
    eqCache.set(rep, out);
    return out;
  }
  function eqRefs(rep, s, sid) {
    if (!/\{\{/.test(String(s || ''))) return s;
    const ix = eqIndex(rep);
    return String(s).replace(/\{\{\s*([A-Za-z][\w-]*)\s*\}\}/g, (m, id) => {
      const n = ix.eq[(sid || '') + '|' + id] || ix.eq['*|' + id];
      return n ? '(' + pn(rep, n) + ')' : '';
    });
  }
  /* A long relation written inline ("... gives $V_1 = R_1 I_1 + R_3(I_1 - I_2)$, that is ...")
     comes out on its own line: [{t: text} | {eq: tex}] */
  function liftMath(s, minLen) {
    const out = [];
    let buf = '';
    splitMath(s).forEach((x) => {
      if (x.m != null && /=|\\Rightarrow|\\approx|<|>/.test(x.m) && x.m.replace(/\s+/g, '').length >= (minLen || 10)) {
        if (buf.trim()) out.push({ t: buf.trim() });
        buf = '';
        out.push({ eq: x.m });
      } else buf += x.m != null ? '$' + x.m + '$' : x.t;
    });
    if (buf.trim()) out.push({ t: buf.trim() });
    // a fragment of only punctuation (", that is") stays as text; empty ones go
    return out.map((p) => (p.t ? { t: p.t.replace(/^[,،;؛.:]\s*/, '') } : p)).filter((p) => p.eq || /[\p{L}\p{N}$]/u.test(p.t));
  }
  // the stored database may reorder keys, so the fingerprint uses sorted keys
  const canon = (v) => (Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v));
  const sigOf = (b) => canon([b.text || '', b.given || [], b.find || [], (b.steps || []).map((x) => [x.tex || '', x.calc || null])]);
  // fingerprint made by version 4 (keys in writing order)
  const sigOld = (b) => JSON.stringify([b.text || '', (b.given || []).map((g) => ({ n: g.n, tex: g.tex, v: g.v, u: g.u, d: g.d, const: g.const })), (b.find || []).map((f) => ({ n: f.n, tex: f.tex, u: f.u, d: f.d })), (b.steps || []).map((x) => [x.tex || '', x.calc ? { n: x.calc.n, expr: x.calc.expr, v: x.calc.v, u: x.calc.u } : null])]);
  const probOK = (b) => !!(b.check && b.check.state === 'ok' && (b.check.sig === sigOf(b) || b.check.sig === sigOld(b)));
  const checkFresh = (b) => !!(b.check && (b.check.sig === sigOf(b) || b.check.sig === sigOld(b)));
  const eqOK = (b) => !(b.check && b.check.state === 'bad');
  function givenTex(g) { const C = window.CK; return `${MXo() ? MXo().fixTex(g.tex || g.n) : (g.tex || g.n)} = ${C ? C.texNum(+g.v) : g.v}${g.u && C ? '\\,' + C.texUnit(g.u) : ''}`; }
  function eqHTML(rep, b, n) {
    const tex = MXo() ? MXo().displayHTML(b.tex) : `<span dir="ltr">${esc(b.tex)}</span>`;
    const no = `<span class="eqno">(${pn(rep, n)})</span>`;
    const bad = b.check && b.check.state === 'bad';
    const where = (b.where || []).filter((w) => w && (w.tex || w.n)).map((w) => `<span class="wi">${rich('$' + (w.tex || w.n) + '$')}<span>: ${rich(w.d || '')}${w.u ? ` (${rich('$' + (window.CK ? window.CK.texUnit(w.u) : w.u) + '$')})` : ''}</span></span>`).join('');
    const L = labels(rep.lang);
    return `<div class="eqb${bad ? ' unvb' : ''}"><div class="eqrow" dir="ltr">${rep.lang === 'en' ? '' : no}<div class="eqm">${tex}</div>${rep.lang === 'en' ? no : ''}</div>${where ? `<div class="eqw"><span class="wk">${L.where}:</span>${where}</div>` : ''}</div>`;
  }
  // a worked example as page pieces: [{html, keep}] (keep = must stay with the next piece)
  function probParts(rep, b, n, sid) {
    const L = labels(rep.lang);
    const C = window.CK;
    const T = (x) => textHTML(rep, x, sid);
    const parts = [];
    parts.push({ keep: true, html: `<div class="pb pb-first"><div class="pb-t"><span class="pb-n">${L.ex} (${pn(rep, n)})</span>${b.title ? ' ' + rich(b.title) : ''}</div></div>` });
    if (b.text) parts.push({ keep: false, split: true, html: `<div class="pb"><p>${T(b.text)}</p></div>` });
    const gv = (b.given || []).filter((g) => g && g.n).map((g) => `<span class="gv">${rich('$' + givenTex(g) + '$')}${g.d ? ` <small>(${T(g.d)})</small>` : ''}</span>`).join('');
    const fd = (b.find || []).filter((f) => f && f.n).map((f) => `<span class="gv">${rich('$' + (f.tex || f.n) + '$')}${f.d ? ` <small>(${T(f.d)})</small>` : ''}</span>`).join('');
    if (gv || fd) parts.push({ keep: true, html: `<div class="pb">${gv ? `<div class="pb-row"><span class="pb-k">${L.given}:</span>${gv}</div>` : ''}${fd ? `<div class="pb-row"><span class="pb-k">${L.find}:</span>${fd}</div>` : ''}</div>` });
    (b.steps || []).forEach((st, k) => {
      const last = k === (b.steps || []).length - 1;
      if (k === 0) parts.push({ keep: true, html: `<div class="pb"><div class="pb-k pb-sol">${L.sol}:</div></div>` });
      if (st.text) {
        const lp = liftMath(st.text);
        const inner = lp.map((q, qi) => (q.eq ? `<div class="pb-eq" dir="ltr">${MXo() ? MXo().displayHTML(q.eq, 1) : esc(q.eq)}</div>` : `<p${qi ? ' class="cont"' : ''}>${qi ? '' : `<span class="pb-sn">${pn(rep, k + 1)}.</span> `}${T(q.t)}</p>`)).join('');
        const first = lp[0] && lp[0].eq ? `<p><span class="pb-sn">${pn(rep, k + 1)}.</span></p>` : '';
        parts.push({ keep: !!st.tex || last, split: !st.tex && lp.length === 1, html: `<div class="pb">${first}${inner}</div>` });
      }
      if (st.tex) parts.push({ keep: last, html: `<div class="pb"><div class="pb-eq" dir="ltr">${MXo() ? MXo().displayHTML(st.tex, 1) : esc(st.tex)}</div></div>` });
    });
    const ok = probOK(b);
    const ans = C ? C.answers(b) : [];
    // one result a row: quantity | value
    const ansHTML = ans.length ? `<table class="anst">${ans.map((a) => { const f = (b.find || []).find((q) => q.n === a.n) || {}; return `<tr><td class="aq">${rich('$' + (MXo() ? MXo().fixTex(a.tex) : a.tex) + '$')}${f.d ? ` <small>${T(f.d)}</small>` : ''}</td><td class="av" dir="ltr">${rich('$' + C.texNum(a.v) + (a.u ? '\\,' + C.texUnit(a.u) : '') + '$')}</td></tr>`; }).join('')}</table>` : `<p>${rich(b.answer || '')}</p>`;
    const noteHTML = b.note ? liftMath(b.note).map((q) => (q.eq ? `<div class="pb-eq" dir="ltr">${MXo() ? MXo().displayHTML(q.eq, 1) : esc(q.eq)}</div>` : `<p class="pb-note">${T(q.t)}</p>`)).join('') : '';
    const body = `<div class="pb-k">${L.ans}:</div>${ansHTML}${noteHTML}`;
    parts.push({ keep: false, html: `<div class="pb pb-last pb-ans">${ok ? body : `<mark class="unv blk">${body}<span class="pb-unv">${L.unchecked}</span></mark>`}</div>` });
    return parts;
  }

  // APA or IEEE: engineering reports default to IEEE
  const citeStyle = (rep) => rep.cite || (isTechR(rep) ? 'ieee' : 'apa');
  const footOf = (s) => s.foot || '';
  function referencesList(rep) {
    const { order } = citeOrder(rep);
    const ieee = citeStyle(rep) === 'ieee';
    return order.map((id, i) => { const s = (rep.sources || []).find((x) => x.id === id) || {}; return Object.assign({ n: i + 1 }, s, { apa: ieee && s.ieee ? s.ieee : s.apa }); });
  }

  // readable reference text: decode %-encoded links and tidy Arabic punctuation
  function refText(s) {
    let t = String(s || '').replace(/https?:\/\/[^\s]+/g, (u) => { try { return decodeURI(u); } catch (e) { return u; } });
    t = t.replace(/(^|[\s،,(\[])الال([\u0621-\u064A]{2,})/g, '$1ال$2');
    if (/[\u0600-\u06FF]/.test(t) && !isLatin(t)) {
      // protect URLs and embedded Latin journal spans before normalizing Arabic punctuation
      const keep = [];
      t = t.replace(/https?:\/\/[^\s]+|[A-Za-z][A-Za-z0-9\-&':.,/() ]{4,}/g, (m) => (keep.push(m), `\u0000${keep.length - 1}\u0000`));
      t = t.replace(/\s*&\s*/g, ' و')
        .replace(/,\s*/g, '، ')
        .replace(/،\s*و/g, '، و')
        .replace(/\s{2,}/g, ' ')
        .replace(/\u0000(\d+)\u0000/g, (_, k) => keep[+k]);
    }
    return t;
  }

  function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }

  // a booklet part: its banner, then each block in the booklet's own shapes
  function bkSection(rep, th, imgURL, sec, i, items, bkFig) {
    const en = rep.lang === 'en';
    if (sec.kind === 'lesson' && isActTitle(sec.title)) return;
    const lessons = rep.outline.filter((x) => x.kind === 'lesson' && !isActTitle(x.title));
    const li = lessons.indexOf(sec);
    const orig = bkStrip(rep, expandBlocks(((rep.sections || {})[sec.id] || {}).blocks || []));
    const blocks = bkPrep(orig, true);
    btSid = sec.id;
    let qr = '';
    const url = sec.kind === 'lesson' && rep.bx && rep.bx.qr && (rep.videos || {})[sec.id];
    if (url && /^https?:\/\//i.test(url)) { const q = qrPNG(url); if (q) qr = `<span class="les-qr"><img src="${q}" alt="">${en ? 'Watch the<br>lesson' : 'امسح وشوف<br>شرح الدرس'}</span>`; }
    const ic = `<img class="ba" src="${bkIcon(rep, '#1F5F6B', '#F08A4B')}" alt="">`;
    const title = arFix(sec.title);
    if (sec.kind === 'lesson') {
      const lab = en ? 'Lesson ' + (li + 1) : 'الدرس ' + (ORD_LES[li] || li + 1);
      items.push({ k: 'h1', sec: i, html: `<div class="h1 bk-ban${qr ? ' hasqr' : ''}" data-sec="${i}" data-toc="${esc(lab + ': ' + plain(title))}" data-ls="${li}">${qr}<span class="bd">${esc(lab)}</span><span class="bt">${bt(rep, title)}</span>${qr ? '' : ic}</div>`, newPage: !!sec.newPage });
      if (blocks.some((b) => b.t === 'qa' && (b.items || []).some((x) => pageOK(rep, x.page)))) items.push({ k: 'blk', html: `<div class="bk-legend">${en ? '(p.) next to a question = page of the ministry book' : '(ص) بجانب السؤال = صفحة كتاب الوزارة'}</div>` });
    } else items.push({ k: 'h1', sec: i, html: `<div class="h1 bk-ban vi" data-sec="${i}" data-toc="${esc(plain(title))}"><span class="bt">${bt(rep, title)}</span>${ic}</div>`, newPage: !!sec.newPage });
    const st = { q: 0, sumH: 0, fig: bkFig, i };
    blocks.forEach((b, j) => {
      if (bookletItems(rep, sec, b, items, th, imgURL, st)) return;
      const o = orig[j];
      if (b.t === 'eq') items.push({ k: 'blk', html: eqHTML(rep, o, eqIndex(rep).eqb.get(o) || 1) });
      else if (b.t === 'prob') probParts(rep, o, eqIndex(rep).prob.get(o) || 1, sec.id).forEach((pp) => items.push({ k: 'blk', html: pp.html, keep: pp.keep }));
      else if (b.t === 'ph') items.push({ k: 'blk', html: `<div class="phb">${bt(rep, b.text)}</div>` });
    });
  }

  /* Build the flat list of flow items for the body. */
  function flowItems(rep, th, imgURL) {
    const L = labels(rep.lang);
    const items = [];
    let figN = 0, tabN = 0;
    const bkFig = { n: 0 };
    rep.outline.forEach((sec, i) => {
      if (sec.kind === 'refs') return;
      if (isBk(rep)) { bkSection(rep, th, imgURL, sec, i, items, bkFig); return; }
      const lab = secLabel(rep, th, i);
      let no = lab ? `<span class="no">${esc(lab)}</span> ` : '';
      let qr = '';
      if (isBk(rep) && sec.kind === 'lesson') {
        const li = rep.outline.filter((x) => x.kind === 'lesson').indexOf(sec);
        no = `<span class="les-badge">${rep.lang === 'en' ? 'Lesson ' + (li + 1) : 'الدرس ' + (ORD_LES[li] || arNum(li + 1))}</span>`;
        const url = rep.bx && rep.bx.qr && (rep.videos || {})[sec.id];
        if (url && /^https?:\/\//i.test(url)) { const q = qrPNG(url); if (q) qr = `<span class="les-qr"><img src="${q}" alt="">${rep.lang === 'en' ? 'Watch the lesson' : 'امسح وشوف<br>شرح الدرس'}</span>`; }
      }
      const tocT = isBk(rep) && sec.kind === 'lesson' ? `${plain(no.replace(/<[^>]+>/g, ''))}: ${plain(sec.title)}` : '';
      items.push({ k: 'h1', sec: i, html: `<div class="h1${qr ? ' hasqr' : ''}" data-sec="${i}"${tocT ? ` data-toc="${esc(tocT)}"` : ''}>${qr}${no}${rich(sec.title)}</div>`, newPage: !!sec.newPage });
      const body = (rep.sections && rep.sections[sec.id]) || {};
      expandBlocks(body.blocks).forEach((b) => {
        if (isBk(rep) && bookletItems(rep, sec, b, items, th)) return;
        if (b.t === 'h') items.push({ k: 'h2', sec: i, text: plain(b.text), html: `<div class="h2" data-h="${esc(plain(b.text))}">${rich(b.text)}</div>` });
        else if (b.t === 'p') {
          const lp = isTechR(rep) ? liftMath(b.text, 30) : [{ t: b.text }];
          lp.forEach((q, qi) => {
            if (q.eq) items.push({ k: 'blk', html: `<div class="eqb"><div class="eqrow" dir="ltr"><div class="eqm">${MXo() ? MXo().displayHTML(q.eq) : esc(q.eq)}</div></div></div>` });
            else items.push({ k: 'p', html: `<p${qi ? ' class="cont"' : ''}>${textHTML(rep, q.t, sec.id)}</p>`, raw: q.t });
          });
        }
        else if (b.t === 'ul' || b.t === 'ol') items.push({ k: 'list', tag: b.t, items: (b.items || []).map((x) => textHTML(rep, x, sec.id)) });
        else if (b.t === 'ph') items.push({ k: 'blk', html: `<div class="phb"><b>${rep.lang === 'en' ? 'To be written by the student' : 'يكتبها الطالب'}:</b> ${rich(b.text)}</div>` });
        else if (b.t === 'eq') items.push({ k: 'blk', html: eqHTML(rep, b, eqIndex(rep).eqb.get(b)) });
        else if (b.t === 'prob') probParts(rep, b, eqIndex(rep).prob.get(b), sec.id).forEach((pp) => items.push({ k: 'blk', html: pp.html, keep: pp.keep }));
        else if (b.t === 'table') {
          tabN++;
          const cap = `${L.tab} (${pn(rep, tabN)}): ${b.caption || ''}`;
          items.push({ k: 'table', head: b.head || [], rows: b.rows || [], cap, rep, lofText: cap });
        } else if (b.t === 'fig') {
          const url = imgURL(sec.id, b);
          if (!url) return;
          figN++;
          const cap = `${L.fig} (${pn(rep, figN)}): ${b.caption || ''}`;
          items.push({ k: 'fig', html: `<div class="figwrap"><div class="fig"><img src="${esc(url)}" alt=""></div><div class="cap" data-lof="fig" data-lt="${esc(plain(cap))}">${rich(isTechR(rep) ? symFix(cap) : cap)}${b.credit ? ' — ' + esc(b.credit) : ''}</div></div>` });
        }
      });
    });
    return items;
  }

  /* ---------- booklets (ملازم): dense, ordered pages in the teacher's own style ---------- */
  const isBk = (rep) => !!(rep && rep.doc === 'booklet');
  const ORD_LES = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'];
  function subjKind(rep) {
    const s = String(((rep.meta || {}).subject || '') + ' ' + (rep.title || ''));
    if (/كيمياء|chem/i.test(s)) return 'chem';
    if (/فيزياء|phys/i.test(s)) return 'phys';
    if (/أحياء|احياء|علوم|biolog|science/i.test(s)) return 'bio';
    if (/رياضيات|math/i.test(s)) return 'math';
    if (/إنكليزي|انكليزي|english/i.test(s)) return 'eng';
    if (/اجتماعيات|تاريخ|جغرافي|geograph|histor/i.test(s)) return 'geo';
    if (/إسلامية|اسلامية|قرآن|عربي|العربية|نحو|أدب/i.test(s)) return 'ar';
    return 'gen';
  }
  // original drawings for the subject, used where the teacher has no photos (no known characters)
  function artSVG(kind, th) {
    const a = th.pri, b = th.acc, c = th.sec, d = th.soft;
    const wrap = (x) => `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="400" viewBox="0 0 240 200">${x}</svg>`;
    const A = {
      chem: `<circle cx="178" cy="52" r="10" fill="${c}"/><circle cx="198" cy="30" r="6" fill="${b}"/><circle cx="160" cy="26" r="5" fill="${c}"/><path d="M86 30h48v44l40 82a14 14 0 0 1-13 20H59a14 14 0 0 1-13-20l40-82z" fill="#fff" stroke="${a}" stroke-width="6" stroke-linejoin="round"/><path d="M62 132h96l14 30a8 8 0 0 1-7 11H55a8 8 0 0 1-7-11z" fill="${b}" opacity=".85"/><circle cx="92" cy="150" r="6" fill="#fff"/><circle cx="118" cy="142" r="4" fill="#fff"/><circle cx="132" cy="158" r="5" fill="#fff"/><rect x="80" y="22" width="60" height="12" rx="6" fill="${a}"/><g transform="translate(36 70)" fill="none" stroke="${c}" stroke-width="3"><ellipse rx="26" ry="10"/><ellipse rx="26" ry="10" transform="rotate(60)"/><ellipse rx="26" ry="10" transform="rotate(-60)"/><circle r="5" fill="${a}" stroke="none"/></g>`,
      phys: `<rect x="40" y="110" width="44" height="60" rx="8" fill="${b}"/><rect x="96" y="110" width="44" height="60" rx="8" fill="${a}"/><path d="M40 120a50 50 0 0 1 100 0" fill="none" stroke="${c}" stroke-width="14"/><text x="62" y="160" font-size="26" font-family="Arial" fill="#fff" text-anchor="middle">N</text><text x="118" y="160" font-size="26" font-family="Arial" fill="#fff" text-anchor="middle">S</text><circle cx="186" cy="64" r="26" fill="#fff" stroke="${a}" stroke-width="5"/><path d="M176 92h20v16h-20z" fill="${a}"/><path d="M178 64l8 10 8-10" fill="none" stroke="${b}" stroke-width="4"/><path d="M150 180q15-20 30 0t30 0" fill="none" stroke="${c}" stroke-width="4"/>`,
      bio: `<path d="M60 170C40 110 80 50 170 36c10 80-30 130-110 134z" fill="${b}"/><path d="M62 168C90 130 120 96 160 52" stroke="#fff" stroke-width="5" fill="none"/><path d="M100 120l-20-6M120 96l-16-14M118 100l22 4" stroke="#fff" stroke-width="4"/><circle cx="186" cy="140" r="34" fill="${d}" stroke="${a}" stroke-width="5"/><circle cx="190" cy="136" r="12" fill="${a}"/><circle cx="172" cy="152" r="4" fill="${c}"/><circle cx="200" cy="158" r="3" fill="${c}"/>`,
      math: `<path d="M40 170L110 40l70 130z" fill="none" stroke="${a}" stroke-width="6" stroke-linejoin="round"/><path d="M110 40v130" stroke="${b}" stroke-width="3" stroke-dasharray="6 6"/><rect x="132" y="150" width="90" height="26" rx="4" fill="${c}"/><path d="M142 150v10M152 150v6M162 150v10M172 150v6M182 150v10M192 150v6M202 150v10" stroke="${a}" stroke-width="2"/><circle cx="190" cy="66" r="24" fill="none" stroke="${b}" stroke-width="5"/><text x="180" y="76" font-size="28" font-family="Arial" fill="${a}">π</text>`,
      eng: `<rect x="40" y="60" width="150" height="110" rx="8" fill="#fff" stroke="${a}" stroke-width="5"/><path d="M115 60v110" stroke="${a}" stroke-width="4"/><text x="76" y="124" font-size="38" font-family="Arial" font-weight="700" fill="${b}" text-anchor="middle">Aa</text><text x="152" y="124" font-size="34" font-family="Arial" font-weight="700" fill="${c}" text-anchor="middle">Bb</text><path d="M196 40l20 20-60 60-26 6 6-26z" fill="${c}"/>`,
      geo: `<circle cx="110" cy="100" r="64" fill="${d}" stroke="${a}" stroke-width="5"/><path d="M70 70c20 10 30-6 46 6s4 30 22 34 24 24 12 36M60 118c14-6 24 6 30 22" fill="none" stroke="${b}" stroke-width="10" stroke-linecap="round"/><path d="M110 164v20M80 188h60" stroke="${a}" stroke-width="6"/><path d="M190 40l12 30 30 4-24 20 8 30-26-16-26 16 8-30-24-20 30-4z" fill="${c}"/>`,
      ar: `<path d="M30 150c40-20 70-20 90 0 20-20 50-20 90 0V60c-40-20-70-20-90 0-20-20-50-20-90 0z" fill="#fff" stroke="${a}" stroke-width="5" stroke-linejoin="round"/><path d="M120 60v90" stroke="${a}" stroke-width="4"/><path d="M50 84h50M50 102h44M140 84h50M146 102h44" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M196 24c-30 30-46 70-50 110l8 2c8-40 26-76 50-104z" fill="${b}"/>`,
      gen: `<rect x="44" y="50" width="120" height="130" rx="10" fill="#fff" stroke="${a}" stroke-width="5"/><path d="M64 84h80M64 106h80M64 128h56" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="190" cy="66" r="26" fill="${b}"/><path d="M180 96h20v14h-20z" fill="${a}"/><path d="M190 30V18M222 66h12M158 66h-12M212 42l9-9M168 42l-9-9" stroke="${b}" stroke-width="4" stroke-linecap="round"/>`,
    };
    return wrap(A[kind] || A.gen);
  }
  const svgData = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  // a small mark of the subject for headers and banners (atom, flask, book…)
  function bkIcon(rep, col, core) {
    const k = subjKind(rep), c = col || '#1F5F6B', o = core || '#F08A4B';
    const s = {
      chem: `<g fill="none" stroke="${c}" stroke-width="2.2"><ellipse cx="20" cy="20" rx="16" ry="6"/><ellipse cx="20" cy="20" rx="16" ry="6" transform="rotate(60 20 20)"/><ellipse cx="20" cy="20" rx="16" ry="6" transform="rotate(-60 20 20)"/></g><circle cx="20" cy="20" r="4" fill="${o}"/>`,
      phys: `<path d="M8 22a12 12 0 0 1 24 0" fill="none" stroke="${c}" stroke-width="5"/><rect x="5" y="21" width="9" height="9" fill="${o}"/><rect x="26" y="21" width="9" height="9" fill="${c}"/>`,
      bio: `<path d="M8 32C4 18 14 8 32 6c2 16-8 26-24 26z" fill="${c}"/><path d="M9 31L28 10" stroke="${o}" stroke-width="2.5"/>`,
      math: `<path d="M6 32L20 6l14 26z" fill="none" stroke="${c}" stroke-width="3"/><circle cx="20" cy="22" r="4" fill="${o}"/>`,
    }[k] || `<circle cx="20" cy="20" r="13" fill="none" stroke="${c}" stroke-width="3"/><circle cx="20" cy="20" r="5" fill="${o}"/>`;
    return svgData(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">${s}</svg>`);
  }
  // a QR code for a link, drawn as a PNG, so the PDF and Word both get crisp modules (no network)
  const qrCache = {};
  function qrPNG(url) {
    if (!window.qrcode) return '';
    if (qrCache[url]) return qrCache[url];
    try {
      const q = window.qrcode(0, 'M'); q.addData(String(url), 'Byte'); q.make();
      const n = q.getModuleCount(), m = 8, sz = (n + 4) * m;
      const c = document.createElement('canvas'); c.width = c.height = sz;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, sz, sz); g.fillStyle = '#000';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + 2) * m, (y + 2) * m, m, m);
      return (qrCache[url] = c.toDataURL('image/png'));
    } catch (e) { return ''; }
  }
  const qrSVG = qrPNG;
  const teacherLine = (rep) => { const t = arFix(String((rep.meta || {}).teacher || '').trim()); return t ? (rep.lang === 'en' ? t : (/^(ال)?(أستاذ|استاذ|ست|مدرس|ست)/.test(t) ? t : 'الأستاذ ' + t)) : ''; };

  // Arabic spelling slips that come from reading book scans (broken hamza, stretched letters)
  const AR_FIX = [
    [/(?<=[\u0621-\u064A])\u0640+(?=[\u0621-\u064A])/g, ''], [/األ/g, 'الأ'], [/اإل/g, 'الإ'], [/اآل/g, 'الآ'],
    [/ال(?:ا|أ)لكترون/g, 'الإلكترون'], [/(?<![\u0621-\u064A])الكترون/g, 'إلكترون'],
    [/(?<![\u0621-\u064A])(و|ف|ب|ل|ك)?ال(اول|اولى|اولي|ساسي|ساسية|ساسيين|ساس|عداد|كثر|قل|كبر|صغر|همية)(?![\u0621-\u064A])/g, (m, p, w) => (p || '') + 'ال' + ({ اول: 'أول', اولى: 'أولى', اولي: 'أولي', ساسي: 'أساسي', ساسية: 'أساسية', ساسيين: 'أساسيين', ساس: 'أساس', عداد: 'أعداد', كثر: 'أكثر', قل: 'أقل', كبر: 'أكبر', صغر: 'أصغر', همية: 'أهمية' })[w]],
    [/(?<![\u0621-\u064A])اهمي(ة|ته|تها|تهم)(?![\u0621-\u064A])/g, 'أهمي$1'], [/(?<![\u0621-\u064A])(ا)(كبر|صغر|كثر|قل)(?![\u0621-\u064A])/g, 'أ$2'],
    [/(?<![\u0621-\u064A])ايضا(?![\u0621-\u064A])/g, 'أيضاً'], [/(?<![\u0621-\u064A])اذا(?![\u0621-\u064A])/g, 'إذا'],
  ];
  function arFix(s) { let t = String(s == null ? '' : s); AR_FIX.forEach(([rx, to]) => { t = t.replace(rx, to); }); return t; }
  // simple math ($p^+$, $e^-$, $A = Z + N$) becomes plain text with real raised and lowered marks, so it copies as text
  function bkMath(s) {
    return String(s == null ? '' : s).replace(/\$([^$]{1,80})\$/g, (m, t) => {
      if (/\\(frac|sqrt|sum|int|begin|left|right|over|lim|vec|hat|bar)/.test(t)) return m;
      let x = t.replace(/\\(?:text|mathrm|mathbf|textbf)\{([^}]*)\}/g, '$1').replace(/\\times/g, '×').replace(/\\cdot/g, '·').replace(/\\(?:rightarrow|to|longrightarrow)/g, '→').replace(/\\leftarrow/g, '←').replace(/\\pm/g, '±').replace(/\\(?:,|;|!|quad)/g, ' ').replace(/\\%/g, '%').replace(/\\approx/g, '≈');
      if (/\\/.test(x)) return m;
      const sg = (v) => String(v).replace(/-/g, '−');
      x = x.replace(/\^\{([^}]*)\}|\^(\S)/g, (z, a, b) => '\uE001' + sg(a != null ? a : b) + '\uE002').replace(/_\{([^}]*)\}|_(\S)/g, (z, a, b) => '\uE003' + (a != null ? a : b) + '\uE004');
      return x.replace(/\s-\s/g, ' − ').replace(/[{}]/g, '');
    });
  }
  const supSub = (h) => String(h).replace(/\uE001([^\uE002]*)\uE002/g, '<sup>$1</sup>').replace(/\uE003([^\uE004]*)\uE004/g, '<sub>$1</sub>');
  const bkTxt = (s) => bkMath(arFix(s));
  // every text in a booklet's blocks gets the spelling fixes (and simple math as text, for the page)
  const BK_SKIP = { svg: 1, asset: 1, ref: 1, lhs: 1, rhs: 1, k: 1, id: 1, idea: 1, check: 1, page: 1, lvl: 1, marks: 1 };
  function bkPrep(blocks, withMath) {
    const f = withMath ? bkTxt : arFix;
    const walk = (v, key) => {
      if (typeof v === 'string') return BK_SKIP[key] ? v : f(v);
      if (Array.isArray(v)) return v.map((x) => walk(x, key));
      if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach((k) => { o[k] = k === 't' && ['h', 'p', 'ul', 'ol', 'table', 'fig', 'eq', 'prob', 'ph', 'box', 'terms', 'map', 'chem', 'qa', 'qs', 'def', 'cards', 'law', 'dl'].includes(v[k]) ? v[k] : walk(v[k], k); }); return o; }
      return v;
    };
    return (blocks || []).map((b) => walk(b, ''));
  }
  // the teacher's rules: no book activities (نشاط) in a booklet, and no worked example the book itself does not have
  // (radioactivity, النشاط الإشعاعي, is a lesson, not an activity)
  const ACT_RX = /^\s*(ال)?(نشاط(?:ات)?|أنشطة|انشطة|تجربة|تجارب)(?!\s*(ال)?(إشعاع|اشعاع|حيوي|بركاني|زلزالي|اقتصادي))(\s|:|$)/;
  const ACT_IN = /(ال)?نشاط(?!\s*(ال)?(إشعاع|اشعاع|حيوي|بركاني|زلزالي|اقتصادي))(\s|[؟?:،.]|$)/;
  function bookHas(rep, rx) { return rx.test(String(rep.materialText || '')); }
  function bkStrip(rep, blocks) {
    const out = [];
    let skip = false;
    const exOK = !String(rep.materialText || '').trim() || bookHas(rep, /(^|\s)(مثال|مثـال)\s*[:(\d١-٩]|مثال محلول|(^|\s)(مسألة|مسالة)\s*[:(\d١-٩]/);
    (blocks || []).forEach((b) => {
      if (!b) return;
      if (b.t === 'h') { skip = ACT_RX.test(b.text || ''); if (skip) return; }
      if (skip) return;
      if (b.t === 'def' && (ACT_IN.test(b.q || '') || (b.k === 'ex' && !exOK))) return;
      if (b.t === 'prob' && !exOK) return;
      if (b.t === 'cards' && ACT_IN.test(b.title || '')) return;
      if ((b.t === 'qa' || b.t === 'qs') && Array.isArray(b.items)) { const items = b.items.filter((x) => !ACT_IN.test(x.q || '')); if (!items.length) return; b = Object.assign({}, b, { items }); }
      out.push(b);
    });
    return out;
  }
  const isActTitle = (t) => ACT_RX.test(String(t || '')) || /:\s*(ال)?نشاط/.test(String(t || '')) || /^\s*(ال)?نشاط\s+استهلالي/.test(String(t || ''));
  // before a file goes out: nothing half-made may reach the page
  function lintPages(rep, pages) {
    const rx = isBk(rep) ? /\bundefined\b|\bNaN\b|\{\{[^}]{0,20}\}\}|<\/?(br|b|i|p|div|span|sup|sub)\b[^>]*>|&lt;|&gt;|\bbranch\b/i : /\bundefined\b|\bNaN\b|\{\{[^}]{0,20}\}\}/;
    for (let i = 0; i < pages.length; i++) {
      const t = (pages[i].el || pages[i]).innerText || '';
      const m = t.match(rx);
      if (m) return { page: i + 1, text: m[0] };
    }
    return null;
  }
  // the book's page numbers that really appear in the teacher's uploaded pages
  function bookPages(rep) {
    const t = String(rep.materialText || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    const set = new Set();
    let m; const rx = /\[\s*صفحة\s*(\d{1,4})\s*\]/g;
    while ((m = rx.exec(t))) set.add(m[1]);
    return { set, any: set.size > 0, text: t };
  }
  function pageOK(rep, p) {
    p = String(p || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, '');
    if (!p) return '';
    const bp = rep._bp || (rep._bp = bookPages(rep));
    if (bp.any) return bp.set.has(p) ? p : '';
    return new RegExp('(^|[^\\d])' + p + '([^\\d]|$)').test(bp.text) ? p : '';
  }

  // designs: same order and density, 12 distinct teacher looks (legacy 4 preserved + 8 new)
  const BK_DESIGNS = [
    { id: 'tidy', name: 'مرتّب', note: 'شرائط مدوّرة وبطاقات ملوّنة', pr: '#1F5F6B', prd: '#163F4A', co: '#F08A4B', vi: '#6F55B8', gr: '#2F8A6A', go: '#F2C230', bg1: '#E6F4F3', bg2: '#EFEAF9', ln: '#CFE3E6' },
    { id: 'royal', name: 'ملكي أندلسي', note: 'قوس كحلي وذهبي بزوايا فخمة', pr: '#122645', prd: '#0B182E', co: '#C89B3C', vi: '#6D3566', gr: '#1F6B5C', go: '#E8C56E', bg1: '#F7F4EC', bg2: '#F2F4F8', ln: '#DDD1B4' },
    { id: 'indigo', name: 'نيلي كيميائي', note: 'بطاقة عائمة وتفاصيل علمية حديثة', pr: '#2B2A78', prd: '#1B1A52', co: '#0D9488', vi: '#7C3AED', gr: '#0F766E', go: '#FBBF24', bg1: '#EEF0FB', bg2: '#E9F8F6', ln: '#C9CEE8' },
    { id: 'emerald', name: 'زمردي علمي', note: 'أخضر زمردي وعنبري للعلوم', pr: '#0C5446', prd: '#073B31', co: '#D9822B', vi: '#5B4B9E', gr: '#15803D', go: '#F4C44E', bg1: '#E9F6F2', bg2: '#FDF6EC', ln: '#BFDFD6' },
    { id: 'crimson', name: 'عنّابي جامعي', note: 'إطار رسمي عنّابي وذهبي فاخر', pr: '#6E1D3B', prd: '#4A1127', co: '#C69738', vi: '#3B4D7A', gr: '#2E6B5B', go: '#E9C46A', bg1: '#FAF0F4', bg2: '#FAF6EE', ln: '#E4CBD4' },
    { id: 'classic', name: 'كلاسيك', note: 'كحلي وذهبي بزوايا حادة', pr: '#1E2A4A', prd: '#121A30', co: '#B8862B', vi: '#7A3E65', gr: '#2E6B5B', go: '#E9C46A', bg1: '#FBF8F1', bg2: '#FBF8F1', ln: '#E2D6BE' },
    { id: 'soft', name: 'ناعم', note: 'ألوان هادئة وحواف ناعمة', pr: '#2E7D5B', prd: '#1F5A41', co: '#D9577A', vi: '#5B6CC2', gr: '#3A9D7A', go: '#F4B942', bg1: '#EEF8F1', bg2: '#FDF1F4', ln: '#CFE8D8' },
    { id: 'bold', name: 'حيوي', note: 'أزرق وبرتقالي بشريط عريض', pr: '#1D4E89', prd: '#123563', co: '#EE6A14', vi: '#8E44AD', gr: '#16A085', go: '#FFC93C', bg1: '#EAF2FB', bg2: '#FFF4E8', ln: '#C9DBF0' },
    { id: 'sunset', name: 'دافئ وعصري', note: 'داكن وطوبي بإخراج تحريري', pr: '#1E293B', prd: '#0F172A', co: '#D95D39', vi: '#63458A', gr: '#1E7A68', go: '#F5B041', bg1: '#F4F5F8', bg2: '#FDF2EE', ln: '#D4D9E2' },
    { id: 'slate', name: 'مينيمال حديث', note: 'أبيض نقي وخطوط رمادية أنيقة', pr: '#242E3D', prd: '#141B24', co: '#0F766E', vi: '#4F46E5', gr: '#15803D', go: '#EAB308', bg1: '#F8FAFC', bg2: '#F4F7F9', ln: '#CBD5E1' },
    { id: 'violet', name: 'بنفسجي إبداعي', note: 'بنفسجي ووردي ببطاقات عصرية', pr: '#4A2574', prd: '#311552', co: '#D63F86', vi: '#6D28D9', gr: '#0D9488', go: '#F59E0B', bg1: '#F4EEFA', bg2: '#FDF0F6', ln: '#D9CBEB' },
    { id: 'olive', name: 'زيتوني تراثي', note: 'أخضر زيتوني وبرونزي مريح للعين', pr: '#2B4C3B', prd: '#1B3327', co: '#B6813A', vi: '#6B4258', gr: '#3B7A57', go: '#E2B866', bg1: '#F7F5EE', bg2: '#F3F6F1', ln: '#D5D8C8' },
  ];
  const BK_BW = { pr: '#2B2B2B', prd: '#111111', co: '#5A5A5A', vi: '#3D3D3D', gr: '#444444', go: '#9A9A9A', bg1: '#FFFFFF', bg2: '#FFFFFF', ln: '#BBBBBB' };
  function bkDesign(rep) { const d = BK_DESIGNS.find((x) => x.id === (rep && rep.bkd)) || BK_DESIGNS[0]; return rep && rep.bw ? Object.assign({}, d, BK_BW) : d; }
  // a crisp, distinct miniature preview of each booklet design for the picker
  function bkThumb(d) {
    const id = d.id;
    const r = (id === 'classic' || id === 'crimson' || id === 'slate') ? 1.5 : (id === 'soft' || id === 'violet') ? 7 : (id === 'bold' || id === 'sunset') ? 2.5 : 5;
    let hd = '', frame = '';
    if (id === 'bold' || id === 'sunset') {
      hd = `<rect x="0" y="0" width="90" height="12" fill="${d.pr}"/><rect x="0" y="12" width="90" height="2.2" fill="${d.co}"/>`;
    } else if (id === 'classic' || id === 'crimson') {
      frame = `<rect x="4" y="4" width="82" height="112" rx="1.5" fill="none" stroke="${d.pr}" stroke-width="1"/><rect x="6.5" y="6.5" width="77" height="107" rx="1" fill="none" stroke="${d.co}" stroke-width=".6"/>`;
      hd = id === 'crimson' ? `<rect x="6.5" y="6.5" width="77" height="9" fill="${d.pr}"/>` : `<rect x="10" y="10" width="70" height="1.5" fill="${d.co}"/><rect x="10" y="12.5" width="70" height=".7" fill="${d.co}"/>`;
    } else if (id === 'royal') {
      frame = `<path d="M5 115 V16 Q45 3 85 16 V115 Z" fill="none" stroke="${d.pr}" stroke-width="1.2"/><path d="M8 112 V18 Q45 7 82 18 V112 Z" fill="none" stroke="${d.co}" stroke-width=".7"/>`;
      hd = `<circle cx="45" cy="11" r="3.5" fill="${d.co}"/>`;
    } else if (id === 'indigo') {
      hd = `<rect x="0" y="0" width="90" height="14" fill="${d.pr}"/><rect x="20" y="7" width="50" height="9" rx="4.5" fill="${d.co}" stroke="#fff" stroke-width="1.2"/>`;
    } else if (id === 'emerald') {
      hd = `<polygon points="0,0 90,0 90,11 0,16" fill="${d.pr}"/><rect x="58" y="3.5" width="24" height="5" rx="2.5" fill="${d.co}"/>`;
    } else if (id === 'slate') {
      hd = `<rect x="0" y="0" width="4" height="120" fill="${d.pr}"/><rect x="4" y="0" width="1.8" height="120" fill="${d.co}"/><rect x="10" y="10" width="72" height="1" fill="${d.ln}"/>`;
    } else if (id === 'violet') {
      hd = `<path d="M0 0 H90 V12 Q45 19 0 12 Z" fill="${d.pr}"/><rect x="26" y="4" width="38" height="5.5" rx="2.8" fill="${d.co}"/>`;
    } else if (id === 'olive') {
      frame = `<rect x="4.5" y="4.5" width="81" height="111" rx="3" fill="none" stroke="${d.co}" stroke-width=".9"/>`;
      hd = `<rect x="12" y="10" width="66" height="1.2" fill="${d.pr}"/><rect x="33" y="7" width="24" height="6" rx="2" fill="${d.pr}"/>`;
    } else if (id === 'soft') {
      hd = `<rect x="52" y="0" width="30" height="10" rx="4" fill="${d.pr}"/>`;
    } else {
      hd = `<rect x="8" y="8" width="74" height="1" fill="${d.pr}"/><rect x="27" y="4" width="36" height="8" rx="4" fill="${d.pr}"/>`;
    }
    const q = (y, c) => (id === 'soft' || id === 'slate')
      ? `<rect x="9" y="${y}" width="72" height="15" rx="${r}" fill="#fff" stroke="${d.ln}" stroke-width=".8"/><rect x="77" y="${y}" width="4" height="15" rx="1.5" fill="${c}"/><rect x="14" y="${y + 3}" width="58" height="3.2" rx="1.5" fill="${c}" opacity=".25"/>`
      : `<rect x="9" y="${y}" width="72" height="7" rx="${r}" fill="${c}"/><rect x="11" y="${y + 6}" width="68" height="9" rx="${r}" fill="#fff" stroke="${d.ln}" stroke-width=".8"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 120" width="90" height="120"><rect width="90" height="120" fill="${d.bg1}"/>${frame}${hd}
      <rect x="9" y="20" width="72" height="10" rx="${Math.min(r + 1, 7)}" fill="${d.pr}"/><rect x="61" y="22" width="16" height="6" rx="2.5" fill="${d.co}"/>${q(34, d.pr)}
      <rect x="9" y="54" width="34" height="19" rx="${r}" fill="#fff" stroke="${d.co}" stroke-width=".8"/><rect x="9" y="54" width="34" height="5" rx="${r}" fill="${d.co}" opacity=".35"/>
      <rect x="47" y="54" width="34" height="19" rx="${r}" fill="#fff" stroke="${d.gr}" stroke-width=".8"/><rect x="47" y="54" width="34" height="5" rx="${r}" fill="${d.gr}" opacity=".35"/>
      ${q(78, d.vi)}<rect x="9" y="98" width="72" height="7" rx="${r}" fill="#FFFAF0" stroke="${d.go}" stroke-width=".8"/>
      <rect x="61" y="109" width="20" height="5" rx="2.5" fill="${d.pr}"/><rect x="9" y="109" width="8" height="5" rx="2.5" fill="${d.co}"/></svg>`;
  }

  const BOX = { remember: ['تذكّر', 'Remember'], know: ['معلومة إضافية', 'Did you know?'], note: ['ملاحظة', 'Note'], warn: ['انتبه', 'Watch out'] };
  const QK = { why: ['علّل ما يأتي', 'Give reasons'], def: ['عرّف ما يأتي', 'Define'], mcq: ['اختر الإجابة الصحيحة', 'Choose the correct answer'], fill: ['املأ الفراغات', 'Fill in the blanks'], tf: ['ضع كلمة (صح) أو (خطأ)', 'True or false'], q: ['أجب عن الأسئلة', 'Answer the questions'], calc: ['حل المسائل', 'Solve'] };
  // Latin formulas inside Arabic text keep their own left-to-right order (2H₂ + O₂ → 2H₂O, A = Z + N)
  const FRX = /(?:\d*[A-Z]|\d)[A-Za-z0-9₀-₉()+\s→←⟶=.\-−×÷*\uE001-\uE004]*[A-Za-z0-9₀-₉)*\uE002\uE004]/g;
  let btSid = '';
  function bt(rep, t) {
    const raw = eqRefs(rep, String(t == null ? '' : t), btSid);
    if (/<br\s*\/?>|\n/i.test(raw)) return raw.split(/\s*(?:<br\s*\/?>|\n)\s*/i).filter((x) => x.trim()).map((x) => bt(rep, x)).join('<br>');
    const s = raw.replace(/<\/?[a-z]{1,6}\b[^>]*>/gi, '');
    if (rep.lang === 'en') return supSub(rich(s));
    const keep = [];
    const bal = (m) => (m.match(/\(/g) || []).length === (m.match(/\)/g) || []).length && (m.match(/\*\*/g) || []).length % 2 === 0 && !/(^|[^*])\*([^*]|$)/.test(m);
    const s0 = s.replace(FRX, (m) => (m.length > 2 && bal(m) && /[0-9₀-₉+→←=−\uE001\uE003]/.test(m) && !/\$/.test(m) ? (keep.push(m), `\u0000${keep.length - 1}\u0000`) : m));
    return supSub(rich(s0).replace(/\u0000(\d+)\u0000/g, (z, k) => `<bdi dir="ltr">${rich(keep[+k])}</bdi>`));
  }
  const richLTR = (t) => {
    const keep = [];
    const s0 = String(t == null ? '' : t).replace(FRX, (m) => (m.length > 2 && /[0-9₀-₉+→←=]/.test(m) && !/\$/.test(m) ? (keep.push(m), `\u0000${keep.length - 1}\u0000`) : m));
    return rich0q(s0).replace(/\u0000(\d+)\u0000/g, (z, k) => `<bdi dir="ltr">${rich0q(keep[+k])}</bdi>`);
  };
  let rich0q = null;
  // one question for exam papers and worksheets: number, text, choices, then the answer (or lines to write on)
  function qHTML(rep, x, n, o) {
    if (rep.lang !== 'en') { const R = rich; rich0q = R; rich = richLTR; try { return qHTML0(rep, x, n, o); } finally { rich = R; } }
    return qHTML0(rep, x, n, o);
  }
  function qHTML0(rep, x, n, o) {
    const en = rep.lang === 'en';
    const lv = rep.bx && rep.bx.levels && x.lvl === 2 ? `<span class="lv2">${en ? '★ Advanced' : '★ للمتميزين'}</span>` : '';
    const opts = (x.opts || []).length ? `<div class="qopts">${x.opts.map((op, k) => `<span><b>${en ? 'abcdef'[k] : 'أبجدهو'[k]})</b> ${rich(op)}</span>`).join('')}</div>` : '';
    let ans = '';
    if (o.answers) ans = `<div class="qa-a"><b>${en ? 'Answer' : 'الجواب'}:</b> ${rich(x.a || '')}</div>`;
    else if (o.lines) ans = `<div class="qlines">${'<i></i>'.repeat(o.lines)}</div>`;
    return `<div class="qi"><div class="qq"><span class="qn">${pn(rep, n)}.</span><span class="qt">${rich(x.q)}${x.marks ? ` <small>(${pn(rep, x.marks)} ${en ? 'marks' : 'درجة'})</small>` : ''}</span>${lv}</div>${opts}${ans}</div>`;
  }

  /* booklet blocks, each one piece the page layout keeps whole */
  function bkCards(rep, title, list) {
    const n = list.length, cols = Math.min(n, n === 4 ? 4 : 3);
    const con = !!title && n <= 4;
    const lines = (t) => String(t || '').split(/<br\s*\/?>|\n/i).map((x) => bt(rep, x.trim())).filter(Boolean).join('<br>');
    const cards = list.map((x, i) => `<div class="kc"><div class="card c${(i % 6) + 1}">${x.h ? `<div class="ch">${bt(rep, x.h)}</div>` : ''}<div class="cb">${lines(x.text)}</div></div></div>`).join('');
    return `<div class="bk-tree">${title ? `<div class="tr-root"><span>${bt(rep, title)}</span></div>${con ? '<div class="tr-stem"></div>' : ''}` : ''}<div class="tr-kids${con ? ' con' : ''}" style="--n:${cols}">${cards}</div></div>`;
  }
  function bookletItems(rep, sec, b, items, th, imgURL, st) {
    const en = rep.lang === 'en';
    const isTest = sec.kind === 'test';
    const push = (html, o) => items.push(Object.assign({ k: 'blk', html }, o || {}));
    const band = (t, cls) => push(`<div class="bk-band ${cls || ''}"><span>${bt(rep, t)}</span></div>`, { keep: true });
    if (b.t === 'h') {
      // a summary that repeats its own name as a heading reads twice; one heading is enough
      if (sec.kind !== 'lesson' && /^\s*(ملخص|خلاصة|summary)/i.test(b.text) && st.sumH++ === 0) return true;
      items.push({ k: 'h2', sec: st.i, text: plain(b.text), html: `<div class="h2 bk-sec" data-h="${esc(plain(b.text))}"><span>${bt(rep, b.text)}</span></div>` });
      return true;
    }
    if (b.t === 'def') {
      const ex = b.k === 'ex';
      const cls = ex ? 'v' : (st.q++ % 3 === 2 ? 'g' : '');
      push(`<div class="bk-q ${cls}"><div class="qh"><span class="qn">${ex ? (en ? 'Example' : 'مثال') : (en ? 'Q /' : 'س /')}</span><span class="qt">${bt(rep, b.q)}</span></div><div class="qa"><b class="ja">${ex ? (en ? 'Solution /' : 'الحل /') : (en ? 'A /' : 'ج /')}</b> ${bt(rep, b.a)}</div></div>`, { side: true });
      return true;
    }
    if (b.t === 'cards' || b.t === 'map') {
      const list = b.t === 'cards' ? (b.items || []) : (b.branches || []).map((x) => {
        const ph = !x.t || /^(branch|فرع|item)\s*\d*$/i.test(String(x.t).trim());
        const its = (x.items || []).slice();
        return ph ? { h: its.shift() || '', text: its.join('<br>') } : { h: x.t, text: its.join('<br>') };
      });
      if (list.length) push(bkCards(rep, b.t === 'cards' ? b.title : b.root, list));
      return true;
    }
    if (b.t === 'law') {
      const L = (b.items || []).filter((x) => x && x.f);
      if (L.length === 1 && !L[0].h) push(`<div class="bk-law"><div class="lf">${bt(rep, L[0].f)}</div>${L[0].d ? `<div class="ld">${bt(rep, L[0].d)}</div>` : ''}</div>`);
      else if (L.length) push(`<div class="tr-kids laws" style="--n:${Math.min(L.length, 3)}">${L.map((x, i) => `<div class="kc"><div class="card c${[6, 4, 3][i % 3]}">${x.h ? `<div class="ch">${bt(rep, x.h)}</div>` : ''}<div class="cb"><div class="lf">${bt(rep, x.f)}</div>${x.d ? `<div class="ld">${bt(rep, x.d)}</div>` : ''}</div></div></div>`).join('')}</div>`);
      return true;
    }
    if (b.t === 'box') {
      const t = BOX[b.k] || BOX.note;
      push(`<div class="bk-note k-${esc(b.k)}"><span class="nt">${esc(b.title || t[en ? 1 : 0])}</span><span class="nb">${bt(rep, b.text)}</span></div>`);
      return true;
    }
    const tbl = (head, rows, cls) => items.push({ k: 'table', pre: true, head: head.map((h) => bt(rep, h)), rows: (rows || []).map((r) => (r || []).map((c) => bt(rep, c))), cap: '', rep, cls, nocap: true });
    if (b.t === 'terms') { tbl(en ? ['Term', 'المصطلح'] : ['المصطلح', 'English'], b.rows, 'terms'); return true; }
    if (b.t === 'dl') { tbl(en ? ['Term', 'Meaning'] : ['المصطلح', 'التعريف'], (b.items || []).map((x) => [x[0], x[1]]), 'dl'); return true; }
    if (b.t === 'table') { tbl(b.head || [], b.rows, ''); return true; }
    if (b.t === 'chem') {
      const bad = b.check && !b.check.ok;
      const eq = window.CHEM ? window.CHEM.html(b) : esc(b.lhs + ' → ' + b.rhs);
      push(`<div class="cheq">${bad ? `<mark class="unv blk">${eq}<span class="pb-unv">${en ? 'Not balanced: check it' : 'المعادلة غير موزونة: راجعها'}</span></mark>` : eq}</div>`);
      return true;
    }
    if (b.t === 'fig') {
      const url = imgURL(sec.id, b);
      if (!url) return true;
      st.fig.n++;
      const cap = b.caption ? `<div class="cap">${en ? 'Figure' : 'شكل'} (${st.fig.n}): ${bt(rep, b.caption)}</div>` : '';
      const fig = `<div class="bk-fig"><img src="${esc(url)}" alt="">${cap}</div>`;
      const prev = items[items.length - 1];
      const plainLen = prev ? String(prev.html || '').replace(/<[^>]+>/g, '').length : 0;
      if (prev && (prev.k === 'p' || prev.side) && plainLen < 650) { items[items.length - 1] = { k: 'blk', html: `<div class="bk-side"><div class="st">${prev.html}</div>${fig}</div>` }; }
      else push(`<div class="bk-figc">${fig}</div>`);
      return true;
    }
    if (b.t === 'qa' || b.t === 'qs') {
      const isQa = b.t === 'qa';
      let title = isQa ? (en ? 'Book questions' : `أسئلة ${sec.kind === 'lesson' ? 'الدرس' : 'الكتاب'} وأجوبتها`) : (b.title || (QK[b.k] || QK.q)[en ? 1 : 0]);
      // the book's own «مراجعة الدرس» heading right before its questions becomes their one heading
      const last = items[items.length - 1];
      if (isQa && last && last.k === 'h2' && /مراجعة|أسئلة|اسئلة|اختبر|review|questions/i.test(last.text || '')) { items.pop(); title = last.text; }
      band(title, isQa ? '' : 'alt');
      b.items.forEach((x, n) => {
        const lv = rep.bx && rep.bx.levels && x.lvl === 2 ? `<span class="lv2">${en ? '★ Advanced' : '★ للمتميزين'}</span>` : '';
        const pg = isQa ? pageOK(rep, x.page) : '';
        const opts = (x.opts || []).length ? `<div class="qopts">${x.opts.map((op, k) => `<span><b>${en ? 'abcdef'[k] : 'أبجدهو'[k]})</b> ${bt(rep, op)}</span>`).join('')}</div>` : '';
        if (isQa) {
          const see = x.see ? `<span class="see" data-see="${esc(x.see)}"></span>` : '';
          push(`<div class="bk-q qb2"><div class="qh"><span class="qn">${en ? 'Q' : 'س'} ${n + 1} /</span><span class="qt">${bt(rep, x.q)}${pg ? ` <small class="bp">(${en ? 'p.' : 'ص'}${pg})</small>` : ''}</span>${lv}</div>${opts ? `<div class="qa qo">${opts}</div>` : ''}<div class="qa"><b class="ja">${en ? 'A /' : 'ج /'}</b> ${bt(rep, x.a || '')}${see}</div></div>`);
        } else {
          const ans = isTest ? (['mcq', 'tf', 'fill'].includes(b.k) ? '' : `<div class="qlines"><i></i><i></i></div>`) : (x.a ? `<div class="ra"><b>${en ? 'A /' : 'ج /'}</b> ${bt(rep, x.a)}</div>` : '');
          push(`<div class="bk-r"><div class="rq"><span class="rn">${n + 1}</span><span class="rt">${bt(rep, x.q)}</span>${lv}</div>${opts}${ans}</div>`);
        }
      });
      return true;
    }
    if (b.t === 'p') { items.push({ k: 'p', html: `<p>${bt(rep, b.text)}</p>`, raw: b.text }); return true; }
    if (b.t === 'ul' || b.t === 'ol') { items.push({ k: 'list', tag: b.t, items: (b.items || []).map((x) => bt(rep, x)) }); return true; }
    return false;
  }
  // the teacher's pictures (or the subject drawing) go only where a page has room left over, so the booklet does not grow
  function fillSpaces(rep, th, pages, opts) {
    const poses = (opts.poses || []).filter(Boolean);
    const art = svgData(artSVG(subjKind(rep), th));
    let k = 0, side = 0;
    pages.forEach((p) => {
      if (p.kind !== 'body') return;
      const ct = p.el.querySelector('.ct'); if (!ct || !ct.childElementCount) return;
      let bottom = 0;
      [...ct.children].forEach((c) => { bottom = Math.max(bottom, c.offsetTop + c.offsetHeight); });
      const free = ct.clientHeight - bottom - 10;
      const photo = poses.length > 0;
      if (free < (photo ? 140 : 150)) return;
      const h = Math.min(free, photo ? 280 : 170);
      const d = document.createElement('div');
      d.className = 'pose ' + (photo ? 'photo' : 'art') + (side++ % 2 ? ' ps' : ' pe');
      d.style.top = (bottom + 6 + (free - h)) + 'px'; d.style.height = h + 'px';
      d.innerHTML = `<img src="${esc(photo ? poses[k++ % poses.length] : art)}" alt="">`;
      ct.appendChild(d);
    });
  }
  function advertHTML(rep, th, opts) {
    const m = rep.meta || {}, ad = rep.ad || {};
    const en = rep.lang === 'en';
    const pic = (opts.poses || [])[0] ? `<img class="ad-pic photo" src="${esc(opts.poses[0])}" alt="">` : `<img class="ad-pic art" src="${svgData(artSVG(subjKind(rep), th))}" alt="">`;
    const row = (k, v) => (String(v || '').trim() ? `<div class="ad-row"><span>${esc(k)}</span><b dir="auto">${esc(v)}</b></div>` : '');
    return `<div class="ad">${pic}<div class="ad-name">${esc(teacherLine(rep))}</div><div class="ad-sub">${esc([m.subject, m.stage].filter(Boolean).join(' • '))}</div>
      <div class="ad-rows">${row(en ? 'Phone' : 'الهاتف', m.phone)}${row(en ? 'Page' : 'الصفحة', m.page)}${row(en ? 'Private lessons' : 'مواعيد الدروس الخصوصية', ad.times)}${row(en ? 'Where' : 'المكان', ad.place)}</div>
      ${ad.note ? `<div class="ad-note">${rich(ad.note)}</div>` : ''}</div>`;
  }
  const SOCIAL = { fb: ['فيسبوك', 'Facebook'], ig: ['انستغرام', 'Instagram'], tt: ['تيك توك', 'TikTok'], yt: ['يوتيوب', 'YouTube'], tg: ['تلغرام', 'Telegram'] };
  function bookletCover(rep, th, urls) {
    const m = rep.meta || {}, en = rep.lang === 'en', d = bkDesign(rep);
    const pic = urls.pose ? `<img class="bk-pic photo" src="${esc(urls.pose)}" alt="">` : `<img class="bk-pic art" src="${svgData(artSVG(subjKind(rep), th))}" alt="">`;
    const subj = arFix(m.subject || ''), stage = arFix(m.stage || '');
    const t1 = en ? `${subj} booklet` : `ملزمة ${subj}`;
    const t2 = stage ? (en ? stage : (/^(لل|ال)?صف/.test(stage) ? stage : 'للصف ' + stage)) : '';
    let chap = arFix(m.chapter || '');
    const ttl = arFix(rep.title || '');
    if (!chap || (ttl && !/^ملزمة/.test(ttl) && ttl !== chap && !chap.includes(ttl))) chap = chap && ttl && !chap.includes(ttl) && !/^ملزمة/.test(ttl) ? `${chap}: ${ttl}` : (chap || (/^ملزمة/.test(ttl) ? '' : ttl));
    const cp = chap.split(/\s*[:：]\s*/);
    const chapH = cp.length > 1 ? `${esc(cp[0])} : <em>${esc(cp.slice(1).join(' : '))}</em>` : `<em>${esc(chap)}</em>`;
    const lessons = rep.outline.filter((s) => s.kind === 'lesson' && !isActTitle(s.title));
    const ls = lessons.slice(0, 8).map((s, i) => `<div class="cvl" data-ls="${i}"><span class="n">${i + 1}</span><span class="t">${esc((en ? 'Lesson ' + (i + 1) : 'الدرس ' + (ORD_LES[i] || i + 1)) + ' : ' + arFix(s.title))}</span><span class="lp"></span></div>`).join('');
    const tk = Object.assign({ figs: true, bookQ: true, summary: true }, rep.ticks || {});
    const tag = en ? '' : ['ملخصات مبسّطة', tk.figs && 'تشجيرات ورسوم', tk.bookQ && 'أجوبة أسئلة الكتاب', tk.past && 'أسئلة وزارية', tk.test && 'اختبار نهاية الفصل'].filter(Boolean).join(' • ');
    const social = (Array.isArray(m.social) ? m.social : []).filter((k) => SOCIAL[k]);
    const follow = (m.page || social.length || m.phone) ? `<div class="cv-follow">${m.page || social.length ? `<div class="fw">${en ? 'Follow me' : (social.length ? 'تابعوا صفحاتي على ' + social.map((k) => SOCIAL[k][0]).join(' و') + ' باسم' : 'تابعوا صفحتي')}</div><div class="nm">${esc(arFix(m.page || teacherLine(rep)))}</div>` : ''}${social.length ? `<div class="pls">${social.map((k) => `<span class="pl s-${k}">${SOCIAL[k][en ? 1 : 0]}</span>`).join('')}</div>` : ''}${m.phone ? `<div class="tel">${esc(m.phone)}</div>` : ''}</div>` : '';
    const by = `<div class="cv-by">${en ? 'Prepared by : ' : 'إعداد : '}${esc(teacherLine(rep))}</div>`;
    const year = m.year ? `<div class="cv-yr">${esc((en ? 'School year ' : 'العام الدراسي ') + m.year)}</div>` : '';
    const head = `<div class="cv-t1">${esc(t1)}</div>${t2 ? `<div class="cv-t2"><span>${esc(t2)}</span></div>` : ''}${chap ? `<div class="cv-ch"><span>${chapH}</span></div>` : ''}`;
    const list = ls ? `<div class="cv-ls">${ls}</div>` : '';
    const tg = tag ? `<div class="cv-tag">${esc(tag)}</div>` : '';
    if (d.id === 'classic') return `<div class="cv bk-cv cvd-classic"><div class="cv-box"><div class="cv-orn"><i></i><b></b><i></i></div>${head}<div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div></div>`;
    if (d.id === 'royal') return `<div class="cv bk-cv cvd-royal"><div class="ry-out"><div class="ry-in"><div class="ry-cr"><b></b></div>${head}<div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div></div></div>`;
    if (d.id === 'indigo') return `<div class="cv bk-cv cvd-indigo"><div class="in-top"></div><div class="in-card">${head}<div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div></div>`;
    if (d.id === 'emerald') return `<div class="cv bk-cv cvd-emerald"><div class="em-hero">${head}</div><div class="em-body"><div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div></div>`;
    if (d.id === 'crimson') return `<div class="cv bk-cv cvd-crimson"><div class="cm-frame"><div class="cm-top">${head}</div><div class="cm-orn"><i></i><b></b><i></i></div><div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div></div>`;
    if (d.id === 'sunset') return `<div class="cv bk-cv cvd-sunset"><div class="sn-bar"></div><div class="sn-top">${head}</div><div class="sn-body"><div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div></div>`;
    if (d.id === 'slate') return `<div class="cv bk-cv cvd-slate"><div class="sl-rail"></div><div class="sl-in">${head}<div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div></div>`;
    if (d.id === 'violet') return `<div class="cv bk-cv cvd-violet"><div class="vl-hero">${head}</div><div class="vl-body"><div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div></div>`;
    if (d.id === 'olive') return `<div class="cv bk-cv cvd-olive"><div class="ol-box"><div class="cv-orn"><i></i><b></b><i></i></div>${head}<div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div></div>`;
    if (d.id === 'soft') return `<div class="cv bk-cv cvd-soft"><div class="cv-band">${head}</div><div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div>`;
    if (d.id === 'bold') return `<div class="cv bk-cv cvd-bold"><div class="cv-col">${head}</div><div class="cv-rest"><div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div></div>`;
    return `<div class="cv bk-cv cvd-tidy">${head}<div class="bk-art">${pic}</div>${list}${tg}${by}${follow}${year}</div>`;
  }
  // header and footer of a booklet page
  function bkHeadFoot(rep, d) {
    const en = rep.lang === 'en';
    const ic = bkIcon(rep, d.pr, d.co);
    const deco = `<img class="dc" src="${ic}" alt="">`;
    const who = `${en ? 'Prepared by : ' : 'إعداد : '}${esc(teacherLine(rep))}`;
    const sj = esc([arFix((rep.meta || {}).subject || ''), (rep.meta || {}).stage ? (en ? arFix(rep.meta.stage) : 'الصف ' + arFix(rep.meta.stage).replace(/^(لل|ال)?صف\s*/, '')) : ''].filter(Boolean).join(' • '));
    return {
      hd: `<div class="hd bkh"><i class="ln"></i>${deco}${deco}<span class="pl">${who}</span>${deco}${deco}<span class="sj">${sj}</span></div>`,
      ft: `<div class="ft bkf"><i class="ln"></i><span class="sj">${sj}</span><span class="pnum"></span></div>`,
    };
  }
  function bookletCSS(th, lang, head) {
    const d = th.bkd || BK_DESIGNS[0], bw = th.bw;
    const id = d.id, en = lang === 'en';
    const R = (id === 'classic' || id === 'crimson' || id === 'slate') ? 3 : (id === 'soft' || id === 'violet') ? 16 : (id === 'bold' || id === 'sunset') ? 6 : (id === 'royal' || id === 'olive') ? 8 : 12;
    const s = en ? 'left' : 'right';
    const fullBleed = id === 'bold' || id === 'sunset' || id === 'emerald';
    const sharpFrame = id === 'classic' || id === 'crimson' || id === 'olive';
    const cardC = bw ? [['#F2F2F2', '#333', '#999'], ['#F2F2F2', '#333', '#999'], ['#F2F2F2', '#333', '#999'], ['#F2F2F2', '#333', '#999'], ['#F2F2F2', '#333', '#999'], ['#F2F2F2', '#333', '#999']]
      : [['#FDE0DA', '#A8322A', '#F0B3A8'], ['#DDE9F9', '#1F4F8A', '#A9C7EA'], ['#DCF3E7', '#1E6B43', '#A7D8C0'], ['#FCF0CF', '#8A5A00', '#EFCF7F'], ['#ECE3FA', '#5B2F8A', '#C8B4EA'], ['#D9F0F2', '#135A62', '#A5D8DD']];
    return `
.rp{--b-pr:${d.pr};--b-prd:${d.prd};--b-co:${d.co};--b-vi:${d.vi};--b-gr:${d.gr};--b-go:${d.go};--b-ln:${d.ln};--b-r:${R}px}
.rp .pg.bkp{background:${bw || id === 'slate' ? '#fff' : `linear-gradient(180deg,${d.bg1} 0%,#FBFDFD 42%,#FCFBFE 72%,${d.bg2} 100%)`}}
.rp .pg.bkp::after{content:'';position:absolute;inset:22px;border:1.5px solid var(--b-ln);border-radius:${sharpFrame ? 2 : 16}px;pointer-events:none;${sharpFrame ? 'outline:1px solid var(--b-ln);outline-offset:4px;' : ''}${fullBleed || id === 'slate' ? 'display:none;' : ''}}
.rp .pg.bkp .ct{top:${th.a5 ? 70 : 96}px;bottom:${th.a5 ? 56 : 74}px;left:${th.a5 ? 34 : 48}px;right:${th.a5 ? 34 : 48}px}
.rp .pg.bkp p{margin:0 0 .45em;line-height:1.75}
.rp .pg.bkp .bkh{position:absolute;top:${th.a5 ? 26 : 36}px;left:${th.a5 ? 30 : 46}px;right:${th.a5 ? 30 : 46}px;height:34px;display:flex;align-items:center;justify-content:center;gap:4px;font-family:${head};color:var(--b-pr)}
.rp .pg.bkp .bkh .ln{position:absolute;left:0;right:0;top:50%;border-top:1.6px solid var(--b-pr)}
.rp .pg.bkp .bkh .dc{position:relative;width:20px;height:20px;background:#fff;border-radius:50%;padding:2px}
.rp .pg.bkp .bkh .pl{position:relative;background:var(--b-pr);color:#fff;font-weight:700;font-size:${th.a5 ? 12 : 15}px;padding:3px 26px 5px;border-radius:30px;border:3px solid #fff;margin:0 4px}
.rp .pg.bkp .bkh .sj{display:none}
.rp .pg.bkp .bkf{position:absolute;bottom:${th.a5 ? 22 : 32}px;left:${th.a5 ? 30 : 46}px;right:${th.a5 ? 30 : 46}px;height:30px;display:flex;align-items:center;justify-content:space-between;font-family:${head}}
.rp .pg.bkp .bkf .ln{position:absolute;left:0;right:0;top:50%;border-top:1.4px solid var(--b-ln)}
.rp .pg.bkp .bkf .sj{position:relative;background:var(--b-pr);color:#fff;font-size:${th.a5 ? 10 : 12.5}px;font-weight:700;padding:2px 20px 4px;border-radius:20px;border:3px solid #fff}
.rp .pg.bkp .bkf .pnum{position:relative;background:var(--b-co);color:#fff;font-weight:800;font-size:${th.a5 ? 12 : 15}px;min-width:38px;height:30px;line-height:28px;text-align:center;border-radius:20px;border:3px solid #fff}
${id === 'classic' || id === 'crimson' ? `.rp .pg.bkp .bkh{justify-content:space-between}.rp .pg.bkp .bkh .dc{display:none}.rp .pg.bkp .bkh .ln{top:auto;bottom:-2px;border-top:1.5px solid var(--b-co);box-shadow:0 3px 0 -1px #fff,0 4.5px 0 0 var(--b-co)}
.rp .pg.bkp .bkh .pl{background:none;color:var(--b-pr);border:0;padding:0;font-size:${th.a5 ? 13 : 16}px;margin:0}.rp .pg.bkp .bkh .sj{display:block;font-size:${th.a5 ? 11 : 13}px;font-weight:700;color:var(--b-co)}
.rp .pg.bkp .bkf{justify-content:center}.rp .pg.bkp .bkf .ln{border-top:1px solid var(--b-co)}.rp .pg.bkp .bkf .sj{display:none}.rp .pg.bkp .bkf .pnum{background:#fff;color:var(--b-pr);border:1.5px solid var(--b-co);border-radius:2px}` : ''}
${id === 'royal' ? `.rp .pg.bkp::after{inset:20px;border:2px solid var(--b-pr);border-radius:10px;outline:1.2px solid var(--b-co);outline-offset:4px}
.rp .pg.bkp .bkh{justify-content:space-between}.rp .pg.bkp .bkh .dc{display:none}.rp .pg.bkp .bkh .ln{top:auto;bottom:-2px;border-top:2px solid var(--b-co)}
.rp .pg.bkp .bkh .pl{background:var(--b-pr);color:var(--b-go);border:2px solid var(--b-co);border-radius:8px;padding:2px 20px 4px;margin:0}.rp .pg.bkp .bkh .sj{display:block;color:var(--b-pr);font-weight:800;font-size:${th.a5 ? 11 : 13.5}px;background:#fff;padding:0 10px}
.rp .pg.bkp .bkf .sj{background:#fff;color:var(--b-pr);border:1.5px solid var(--b-co);border-radius:6px}.rp .pg.bkp .bkf .pnum{background:var(--b-pr);color:var(--b-go);border:2px solid var(--b-co);border-radius:8px}` : ''}
${id === 'indigo' ? `.rp .pg.bkp::before{content:'';position:absolute;top:0;left:0;right:0;height:8px;background:linear-gradient(90deg,var(--b-pr),var(--b-co))}
.rp .pg.bkp .bkh{justify-content:space-between;top:${th.a5 ? 20 : 28}px}.rp .pg.bkp .bkh .dc{display:none}.rp .pg.bkp .bkh .ln{border-top:1.5px solid var(--b-ln)}
.rp .pg.bkp .bkh .pl{background:var(--b-pr);border-radius:12px;padding:3px 20px 5px;margin:0}.rp .pg.bkp .bkh .sj{display:block;position:relative;background:var(--b-co);color:#fff;font-size:${th.a5 ? 10.5 : 12.5}px;font-weight:700;padding:2px 14px 4px;border-radius:12px;border:3px solid #fff}
.rp .pg.bkp .bkf .pnum{background:var(--b-pr);border-radius:10px}` : ''}
${id === 'emerald' ? `.rp .pg.bkp .bkh{top:0;left:0;right:0;height:${th.a5 ? 42 : 56}px;background:var(--b-pr);justify-content:space-between;padding:0 ${th.a5 ? 30 : 46}px}.rp .pg.bkp .bkh .ln,.rp .pg.bkp .bkh .dc{display:none}
.rp .pg.bkp .bkh .pl{background:none;border:0;padding:0;margin:0;color:#fff;font-size:${th.a5 ? 13 : 16.5}px}.rp .pg.bkp .bkh .sj{display:block;background:var(--b-co);color:#fff;padding:2px 14px 4px;border-radius:20px;font-weight:800;font-size:${th.a5 ? 10.5 : 13}px}
.rp .pg.bkp::before{content:'';position:absolute;top:${th.a5 ? 42 : 56}px;left:0;right:0;height:4px;background:var(--b-go)}
.rp .pg.bkp .bkf{bottom:${th.a5 ? 18 : 26}px}.rp .pg.bkp .bkf .sj{background:${bw ? '#EEE' : d.bg1};color:var(--b-pr);border:1.5px solid var(--b-pr)}.rp .pg.bkp .bkf .pnum{background:var(--b-pr);border-radius:10px}` : ''}
${id === 'sunset' ? `.rp .pg.bkp .bkh{top:0;left:0;right:0;height:${th.a5 ? 44 : 58}px;background:var(--b-pr);justify-content:space-between;padding:0 ${th.a5 ? 30 : 46}px;border-bottom:5px solid var(--b-co)}.rp .pg.bkp .bkh .ln,.rp .pg.bkp .bkh .dc{display:none}
.rp .pg.bkp .bkh .pl{background:none;border:0;padding:0;margin:0;font-size:${th.a5 ? 13 : 16.5}px}.rp .pg.bkp .bkh .sj{display:block;color:var(--b-go);font-weight:700;font-size:${th.a5 ? 11 : 13.5}px}
.rp .pg.bkp .bkf{bottom:0;left:0;right:0;height:${th.a5 ? 28 : 38}px;background:var(--b-prd);padding:0 ${th.a5 ? 30 : 46}px}.rp .pg.bkp .bkf .ln{display:none}.rp .pg.bkp .bkf .sj{background:none;border:0;padding:0;color:#CBD5E1}.rp .pg.bkp .bkf .pnum{border:0;border-radius:4px}` : ''}
${id === 'slate' ? `.rp .pg.bkp::before{content:'';position:absolute;top:0;bottom:0;${s}:0;width:10px;background:var(--b-pr)}
.rp .pg.bkp .bkh{justify-content:space-between;top:${th.a5 ? 22 : 30}px}.rp .pg.bkp .bkh .dc{display:none}.rp .pg.bkp .bkh .ln{top:auto;bottom:-2px;border-top:1.5px solid var(--b-ln)}
.rp .pg.bkp .bkh .pl{background:none;color:var(--b-pr);border:0;padding:0;margin:0;font-size:${th.a5 ? 13 : 16}px}.rp .pg.bkp .bkh .sj{display:block;color:var(--b-co);font-weight:800;font-size:${th.a5 ? 11 : 13}px}
.rp .pg.bkp .bkf .ln{border-top:1.5px solid var(--b-ln)}.rp .pg.bkp .bkf .sj{background:#fff;color:var(--b-prd);border:1.2px solid var(--b-ln);border-radius:4px}.rp .pg.bkp .bkf .pnum{background:var(--b-pr);color:#fff;border-radius:4px}` : ''}
${id === 'violet' ? `.rp .pg.bkp .bkh{justify-content:space-between;top:${th.a5 ? 22 : 30}px}.rp .pg.bkp .bkh .dc{display:none}.rp .pg.bkp .bkh .ln{border-top:2px dotted var(--b-co);opacity:.7}
.rp .pg.bkp .bkh .pl{background:var(--b-pr);border-radius:20px;padding:3px 22px 5px;margin:0}.rp .pg.bkp .bkh .sj{display:block;position:relative;background:#fff;color:var(--b-co);border:1.5px solid var(--b-co);border-radius:20px;padding:1px 14px 3px;font-size:${th.a5 ? 10.5 : 12.5}px;font-weight:700}
.rp .pg.bkp .bkf .pnum{border-radius:50%;width:34px;min-width:34px;height:34px;line-height:30px;padding:0}` : ''}
${id === 'olive' ? `.rp .pg.bkp .bkh{justify-content:center}.rp .pg.bkp .bkh .dc{display:none}.rp .pg.bkp .bkh .ln{border-top:1.5px solid var(--b-co)}
.rp .pg.bkp .bkh .pl{background:var(--b-pr);border-radius:6px;padding:3px 24px 5px;border:2px solid var(--b-co)}.rp .pg.bkp .bkf .sj{background:var(--b-pr);border-radius:6px}.rp .pg.bkp .bkf .pnum{background:var(--b-co);border-radius:6px}` : ''}
${id === 'soft' ? `.rp .pg.bkp .bkh{justify-content:flex-start;top:${th.a5 ? 22 : 30}px}.rp .pg.bkp .bkh .dc{display:none}.rp .pg.bkp .bkh .ln{border-top:1px dashed var(--b-pr);opacity:.6}
.rp .pg.bkp .bkh .pl{border-radius:16px;padding:4px 22px 6px;margin:0}.rp .pg.bkp .bkh .sj{display:block;position:relative;margin-${en ? 'left' : 'right'}:auto;background:#fff;color:var(--b-co);font-size:${th.a5 ? 11 : 13}px;font-weight:700;padding:0 8px}
.rp .pg.bkp .bkf .sj{background:#fff;color:var(--b-pr);border:1.5px solid var(--b-pr)}.rp .pg.bkp .bkf .pnum{border-radius:50%;width:34px;min-width:34px;height:34px;line-height:31px;padding:0}` : ''}
${id === 'bold' ? `.rp .pg.bkp .bkh{top:0;left:0;right:0;height:${th.a5 ? 44 : 60}px;background:var(--b-pr);justify-content:space-between;padding:0 ${th.a5 ? 30 : 46}px}.rp .pg.bkp .bkh .ln,.rp .pg.bkp .bkh .dc{display:none}
.rp .pg.bkp .bkh .pl{background:none;border:0;padding:0;margin:0;font-size:${th.a5 ? 13 : 17}px}.rp .pg.bkp .bkh .sj{display:block;color:var(--b-go);font-weight:700;font-size:${th.a5 ? 11 : 13.5}px}
.rp .pg.bkp::before{content:'';position:absolute;top:${th.a5 ? 44 : 60}px;left:0;right:0;height:5px;background:var(--b-co)}
.rp .pg.bkp .bkf{bottom:0;left:0;right:0;height:${th.a5 ? 30 : 40}px;background:var(--b-prd);padding:0 ${th.a5 ? 30 : 46}px}.rp .pg.bkp .bkf .ln{display:none}.rp .pg.bkp .bkf .sj{background:none;border:0;padding:0}.rp .pg.bkp .bkf .pnum{border:0;border-radius:4px}` : ''}
.rp .h1.bk-ban{position:relative;background:var(--b-pr);color:#fff;border-radius:var(--b-r);padding:9px 22px 11px;margin:0 0 6px;font-family:${head};font-weight:800;font-size:1.32em;line-height:1.45;border:0;display:flex;align-items:center;gap:14px;text-align:start}
.rp .h1.bk-ban::after{display:none}
.rp .h1.bk-ban .bd{flex:none;background:var(--b-co);border-radius:calc(var(--b-r) - 2px);padding:1px 16px 4px;font-size:.72em}
.rp .h1.bk-ban .bt{flex:1;color:var(--b-go)}
.rp .h1.bk-ban .ba{flex:none;width:34px;height:34px;background:#fff;border-radius:50%;padding:3px}
.rp .h1.bk-ban.vi{background:var(--b-vi)}.rp .h1.bk-ban.vi .bt{color:#fff}
${id === 'classic' || id === 'crimson' || id === 'royal' ? `.rp .h1.bk-ban{border-${s}:8px solid var(--b-co);border-bottom:2px solid var(--b-co)}.rp .h1.bk-ban .bd{background:none;border:1.5px solid var(--b-go);color:var(--b-go)}` : ''}
${id === 'soft' || id === 'slate' ? `.rp .h1.bk-ban{background:${bw ? '#EEE' : d.bg1};color:var(--b-pr);border:2px solid var(--b-pr);border-${s}:8px solid var(--b-co)}.rp .h1.bk-ban .bt{color:var(--b-pr)}.rp .h1.bk-ban .bd{color:#fff}.rp .h1.bk-ban.vi{background:${bw ? '#EEE' : '#F1F0FB'};border-color:var(--b-vi)}.rp .h1.bk-ban.vi .bt{color:var(--b-vi)}` : ''}
${id === 'bold' || id === 'sunset' ? `.rp .h1.bk-ban{box-shadow:5px 5px 0 var(--b-co)}.rp .h1.bk-ban .bd{border-radius:3px}` : ''}
${id === 'indigo' || id === 'violet' ? `.rp .h1.bk-ban{background:linear-gradient(${en ? '90deg' : '270deg'},var(--b-pr),var(--b-prd));border-bottom:4px solid var(--b-co)}.rp .h1.bk-ban .bt{color:#fff}` : ''}
${id === 'emerald' || id === 'olive' ? `.rp .h1.bk-ban{border-${s}:7px solid var(--b-go)}.rp .h1.bk-ban .bt{color:#fff}` : ''}
.rp .h1.bk-ban.hasqr{padding-${en ? 'right' : 'left'}:120px;min-height:0}
.rp .h1.bk-ban .les-qr{position:absolute;top:50%;transform:translateY(-50%);${en ? 'right' : 'left'}:10px;display:flex;align-items:center;gap:6px;font-size:10px;font-weight:700;color:#fff;line-height:1.3}
.rp .h1.bk-ban .les-qr img{width:54px;height:54px;border-radius:4px}
.rp .bk-legend{text-align:center;font-size:.66em;color:#5D6D75;margin:0 0 8px}
.rp .h2.bk-sec{display:flex;align-items:center;gap:10px;margin:10px 0 8px;font-family:${head};font-weight:800;font-size:1.02em;color:#fff;border:0;padding:0;background:none}
.rp .h2.bk-sec::before,.rp .h2.bk-sec::after{content:'';flex:1;height:0;border-top:1.6px solid var(--b-ln);display:block;width:auto;background:none;margin:0;transform:none;border-radius:0}
.rp .h2.bk-sec span{flex:none;max-width:80%;background:var(--b-co);border-radius:30px;padding:2px 22px 5px;line-height:1.5;text-align:center}
${id === 'classic' || id === 'crimson' || id === 'olive' ? `.rp .h2.bk-sec span{background:none;color:var(--b-pr);border-bottom:2.5px solid var(--b-co);border-radius:0;padding:0 8px 2px}` : ''}
${id === 'royal' ? `.rp .h2.bk-sec span{background:var(--b-pr);color:var(--b-go);border:1.5px solid var(--b-co);border-radius:8px;padding:2px 20px 4px}` : ''}
${id === 'soft' || id === 'violet' ? `.rp .h2.bk-sec span{background:#fff;color:var(--b-co);border:2px solid var(--b-co)}` : ''}
${id === 'bold' || id === 'sunset' || id === 'slate' ? `.rp .h2.bk-sec::before{flex:0 0 18px;border-top:6px solid var(--b-co)}.rp .h2.bk-sec span{background:none;color:var(--b-pr);padding:0;border-radius:0;font-size:1.06em}.rp .h2.bk-sec::after{border-top:2px dotted var(--b-pr)}` : ''}
${id === 'indigo' || id === 'emerald' ? `.rp .h2.bk-sec span{border-radius:10px;background:var(--b-pr);color:#fff;border-${s}:5px solid var(--b-co)}` : ''}
.rp .bk-q{margin:0 0 10px}
.rp .bk-q .qh{display:flex;gap:6px;align-items:baseline;background:var(--b-pr);color:#fff;border-radius:var(--b-r);padding:5px 14px 7px;font-family:${head};font-weight:700;font-size:.86em;line-height:1.6}
.rp .bk-q .qn{flex:none;color:var(--b-go);font-weight:800}.rp .bk-q .qt{flex:1}.rp .bk-q .qh .bp{color:#D8E6E8;font-weight:400;font-size:.85em}
.rp .bk-q .qa{background:#fff;border:1px solid var(--b-ln);border-bottom-width:3px;border-radius:var(--b-r);padding:6px 14px 7px;margin:-5px 10px 0;line-height:1.75}
.rp .bk-q .qa.qo{margin-bottom:5px}.rp .bk-q .ja{font-family:${head};color:var(--b-pr)}
.rp .bk-q.g .qh{background:var(--b-gr)}.rp .bk-q.v .qh{background:var(--b-vi)}.rp .bk-q.v .ja{color:var(--b-vi)}
.rp .bk-q b{color:${bw ? '#000' : 'var(--b-prd)'}}.rp .bk-q .qh b{color:#fff}
${id === 'soft' || id === 'slate' ? `.rp .bk-q .qh{background:${bw ? '#EEE' : d.bg1};color:var(--b-pr);border-${s}:5px solid var(--b-pr)}.rp .bk-q .qn{color:var(--b-co)}.rp .bk-q .qh b{color:var(--b-pr)}.rp .bk-q.g .qh{background:${bw ? '#EEE' : '#E6F5EE'};color:var(--b-gr);border-color:var(--b-gr)}.rp .bk-q.v .qh{background:${bw ? '#EEE' : '#EEF0FB'};color:var(--b-vi);border-color:var(--b-vi)}.rp .bk-q .qh .bp{color:#7B8A92}` : ''}
${id === 'classic' || id === 'crimson' || id === 'royal' || id === 'olive' ? `.rp .bk-q .qh{border-${s}:6px solid var(--b-co)}.rp .bk-q .qa{border-bottom-width:1px;border-${s}:3px solid var(--b-go)}` : ''}
${id === 'bold' || id === 'sunset' ? `.rp .bk-q .qa{border-bottom-width:1px;box-shadow:3px 3px 0 var(--b-ln)}` : ''}
${id === 'indigo' || id === 'emerald' || id === 'violet' ? `.rp .bk-q .qh{border-bottom:2.5px solid var(--b-co)}.rp .bk-q .qa{margin:-3px 6px 0;border-bottom-width:2px}` : ''}
.rp .bk-side{display:flex;gap:14px;align-items:center;margin:0 0 10px}.rp .bk-side .st{flex:1;min-width:0}.rp .bk-side .st>.bk-q{margin:0}.rp .bk-side .st>p{margin:0}
.rp .bk-side .bk-fig{flex:0 0 38%}
.rp .bk-fig{text-align:center}.rp .bk-fig img{width:100%;max-height:${th.a5 ? 170 : 240}px;object-fit:contain;display:block;margin:0 auto}
.rp .bk-figc{margin:2px auto 10px;width:${th.a5 ? 70 : 60}%}.rp .bk-figc img{max-height:${th.a5 ? 200 : 290}px}
.rp .bk-fig .cap{display:inline-block;margin-top:4px;font-family:${head};font-size:.66em;font-weight:700;color:#fff;background:var(--b-gr);border-radius:12px;padding:1px 12px 3px;line-height:1.5}
.rp .bk-tree{margin:4px 0 12px;text-align:center}
.rp .tr-root span{display:inline-block;background:var(--b-pr);color:#fff;font-family:${head};font-weight:800;font-size:.86em;padding:3px 24px 5px;border-radius:30px}
.rp .tr-stem{width:2px;height:12px;background:var(--b-pr);margin:0 auto}
.rp .tr-kids{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:8px;position:relative;margin-bottom:10px}
.rp .tr-kids.con{padding-top:12px}.rp .tr-kids.con::before{content:'';position:absolute;top:0;left:calc(50% / var(--n));right:calc(50% / var(--n));border-top:2px solid var(--b-pr)}
.rp .tr-kids .kc{position:relative}.rp .tr-kids.con .kc::before{content:'';position:absolute;top:-12px;left:50%;height:12px;border-left:2px solid var(--b-pr)}
.rp .card{height:100%;box-sizing:border-box;background:#fff;border:1.2px solid #ccc;border-radius:var(--b-r);overflow:hidden;text-align:center;font-size:.8em;line-height:1.6}
.rp .card .ch{font-family:${head};font-weight:800;padding:2px 6px 4px;font-size:.98em}.rp .card .cb{padding:4px 8px 6px}
${cardC.map((c, i) => `.rp .card.c${i + 1}{border-color:${c[2]}}.rp .card.c${i + 1} .ch{background:${c[0]};color:${c[1]}}`).join('')}
.rp .tr-kids.laws{margin:4px 0 12px}.rp .lf{font-family:'LibSerif',${head};font-weight:700;font-size:1.18em;color:var(--b-prd);direction:rtl}.rp .ld{font-size:.84em;color:#4B5A62}
.rp .bk-law{border:1.8px solid var(--b-pr);border-radius:var(--b-r);background:#fff;text-align:center;padding:6px 14px 8px;margin:4px 0 12px}.rp .bk-law .lf{font-size:1.05em}
.rp .bk-note{position:relative;display:block;background:#FFFDF6;border:1px solid #F1D9A0;border-bottom-width:3px;border-radius:var(--b-r);padding:6px 14px 6px;margin:12px 0 10px;font-size:.92em;line-height:1.7}
.rp .bk-note .nt{display:inline-block;background:var(--b-co);color:#fff;font-family:${head};font-weight:800;font-size:.82em;padding:0 12px 2px;border-radius:12px;margin-${en ? 'right' : 'left'}:8px}
.rp .bk-note.k-know{background:#F6FBFF;border-color:#C4DCF2}.rp .bk-note.k-know .nt{background:#2B6CB0}
.rp .bk-note.k-warn{background:#FFF6F4;border-color:#F1BFB4}.rp .bk-note.k-warn .nt{background:#C0392B}
.rp .bk-note.k-remember{background:#F4FBF7;border-color:#B9E0CB}.rp .bk-note.k-remember .nt{background:var(--b-gr)}
${bw ? '.rp .bk-note,.rp .bk-note.k-know,.rp .bk-note.k-warn,.rp .bk-note.k-remember{background:#F7F7F7;border-color:#BBB}.rp .bk-note .nt{background:#333!important}' : ''}
.rp .bk-band{background:${bw ? '#EEE' : d.bg1};border-radius:${sharpFrame ? 0 : 6}px;text-align:center;padding:5px 0;margin:12px 0 10px}
.rp .bk-band span{display:inline-block;background:var(--b-co);color:#fff;font-family:${head};font-weight:800;font-size:.92em;padding:2px 26px 5px;border-radius:30px;border:3px solid #fff}
.rp .bk-band.alt span{background:var(--b-gr)}
${sharpFrame ? '.rp .bk-band{border-block:1.5px solid var(--b-co)}.rp .bk-band span{border-radius:2px}' : ''}
.rp .bk-r{background:#fff;border:1px solid var(--b-ln);border-bottom-width:3px;border-radius:var(--b-r);padding:5px 10px 6px;margin:0 0 7px;font-size:.92em;line-height:1.65}
.rp .bk-r .rq{display:flex;gap:8px;align-items:baseline}.rp .bk-r .rt{flex:1}
.rp .bk-r .rn{flex:none;display:inline-block;background:var(--b-pr);color:#fff;font-family:${head};font-weight:800;font-size:.8em;width:24px;height:24px;line-height:23px;text-align:center;border-radius:50%}
.rp .bk-r .ra{margin:2px 32px 0 0;color:#22303F}.rp .bk-r .ra b{font-family:${head};color:var(--b-gr)}
.rp .qopts{display:grid;grid-template-columns:repeat(2,1fr);gap:1px 14px;margin:3px 32px 0;font-size:.95em}
.rp .see{display:inline-block;margin-${en ? 'left' : 'right'}:8px;font-family:${head};font-size:.74em;font-weight:700;color:#1F5AA6;background:#EAF3FD;border:1px solid #B9D2EF;border-radius:10px;padding:0 9px 1px}.rp .see:empty{display:none}
.rp .lv2{font-family:${head};font-size:.72em;font-weight:700;color:${bw ? '#333' : '#8A5A00'};background:${bw ? '#EEE' : '#FFF1B8'};border-radius:10px;padding:1px 8px;white-space:nowrap}
.rp .bk-q .lv2{align-self:center}
.rp .qlines{margin:4px 32px 0}.rp .qlines i{display:block;height:26px;border-bottom:1px dotted #9AA3B5}
.rp .pg.bkp ul,.rp .pg.bkp ol{margin:2px 0 10px}.rp .pg.bkp li .mk{color:var(--b-co);font-weight:800}
.rp .pg.bkp .tb{border-collapse:separate;border-spacing:0;border:1.2px solid var(--b-pr);border-radius:var(--b-r);overflow:hidden;font-size:.86em;margin:4px 0 12px;background:#fff}
.rp .pg.bkp .tb th{background:var(--b-pr);color:#fff;font-family:${head};padding:5px 8px}.rp .pg.bkp .tb td{border-top:1px solid #CFE0E3;padding:4px 8px;text-align:center}
.rp .pg.bkp .tb td+td{border-${en ? 'left' : 'right'}:1px solid #CFE0E3}.rp .pg.bkp .tb tr td:first-child{background:${bw ? '#F3F3F3' : d.bg1};font-weight:700;color:var(--b-prd)}
.rp .pg.bkp .tb.dl td:last-child{text-align:start}.rp .pg.bkp .tb.terms td:last-child{direction:ltr;font-family:'LibSerif',serif}
.rp .cap{font-family:${head}}
.rp .cheq{text-align:center;margin:6px 0 12px;font-family:'LibSerif',serif;font-size:1.08em}.rp .chq{display:inline-block;padding:5px 14px;background:#fff;border:1.2px solid var(--b-ln);border-radius:var(--b-r);unicode-bidi:isolate}
.rp .chq sub{font-size:.7em}.rp .chq small{font-size:.7em;color:var(--muted)}.rp .chq .co{font-weight:700;color:var(--b-pr)}.rp .chq .arr{display:inline-flex;flex-direction:column;align-items:center;margin:0 6px;line-height:1}.rp .chq .arr i{font-style:normal;font-size:.6em;font-family:${head}}.rp .chq .arr .ar{font-family:'LibSerif',serif;font-size:1.3em;transform:scaleX(1.8);display:inline-block}
.rp .pose{position:absolute;left:0;right:0;display:flex;align-items:flex-end;pointer-events:none}.rp .pose.pe{justify-content:flex-end}.rp .pose.ps{justify-content:flex-start}.rp[dir=rtl] .pose.pe{justify-content:flex-start}.rp[dir=rtl] .pose.ps{justify-content:flex-end}
.rp .pose img{height:100%;max-width:42%;object-fit:contain}.rp .pose.art img{opacity:.9}
/* old question style, kept for exam papers and worksheets */
.rp .qg-h{font-family:${head};font-weight:800;color:#fff;background:var(--b-co);display:inline-block;border-radius:8px;padding:3px 14px;margin:12px 0 6px;font-size:.98em}
.rp .qi{margin:0 0 8px;padding-bottom:6px;border-bottom:1px dashed #D5D9E2}
.rp .qq{display:flex;gap:6px;align-items:baseline}.rp .qq .qn{font-family:${head};font-weight:800;color:var(--b-pr);min-width:1.4em}.rp .qq .qt{flex:1}
.rp .qa-a{margin:3px 1.6em 0;color:#22303F}.rp .qa-a b{font-family:${head};color:var(--b-co)}
/* cover base + 12 distinct booklet covers */
.rp .bk-cv{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;text-align:center;padding:7% 9% 5%;font-family:${head};background:${bw ? '#fff' : `linear-gradient(180deg,${d.bg1} 0%,#FBFDFD 45%,${d.bg2} 100%)`}}
.rp .bk-cv .cv-t1{font-weight:800;color:var(--b-pr);font-size:${th.a5 ? 40 : 56}px;line-height:1.3}
.rp .bk-cv .cv-t2 span{display:inline-block;background:var(--b-co);color:#fff;font-weight:800;font-size:${th.a5 ? 17 : 22}px;border-radius:30px;padding:1px 30px 5px}
.rp .bk-cv .cv-ch{margin-top:12px}.rp .bk-cv .cv-ch span{display:inline-block;background:var(--b-pr);color:#fff;font-weight:800;font-size:${th.a5 ? 16 : 21}px;padding:5px 30px 8px;border-radius:30px;max-width:100%}
.rp .bk-cv .cv-ch em{font-style:normal;color:var(--b-go)}
.rp .bk-cv .bk-art{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;width:100%;padding:10px 0}
.rp .bk-cv .bk-pic{max-height:100%;max-width:70%;object-fit:contain}.rp .bk-cv .bk-pic.art{width:46%}
.rp .bk-cv .cv-ls{width:82%;display:flex;flex-direction:column;gap:7px}
.rp .bk-cv .cvl{display:flex;align-items:center;gap:10px;background:#fff;border:1.2px solid var(--b-ln);border-bottom-width:3px;border-radius:30px;padding:4px 14px 6px;text-align:start;font-weight:700;font-size:${th.a5 ? 12 : 15.5}px;color:var(--b-prd)}
.rp .bk-cv .cvl .n{flex:none;width:26px;height:26px;line-height:25px;border-radius:50%;background:var(--b-co);color:#fff;text-align:center;font-weight:800;font-size:.9em}
.rp .bk-cv .cvl .t{flex:1}.rp .bk-cv .cvl .lp{flex:none;color:var(--b-co);font-weight:800}
.rp .bk-cv .cv-tag{margin-top:10px;font-size:${th.a5 ? 10 : 12.5}px;color:#5D6D75;font-weight:700}
.rp .bk-cv .cv-by{margin-top:10px;font-weight:800;font-size:${th.a5 ? 18 : 24}px;color:${bw ? '#111' : '#C0392B'}}
.rp .bk-cv .cv-follow{margin-top:10px;background:#FFFAF0;border:1.8px solid var(--b-go);border-radius:16px;padding:6px 24px 8px;min-width:58%}
.rp .bk-cv .cv-follow .fw{font-size:${th.a5 ? 11 : 13.5}px;color:var(--b-prd);font-weight:700}.rp .bk-cv .cv-follow .nm{font-size:${th.a5 ? 14 : 18}px;font-weight:800;color:${bw ? '#111' : '#C0392B'}}
.rp .bk-cv .cv-follow .pls{display:flex;gap:6px;justify-content:center;margin-top:3px}.rp .bk-cv .cv-follow .pl{color:#fff;border-radius:14px;padding:0 14px 2px;font-size:${th.a5 ? 10 : 12.5}px;font-weight:700;background:#333}
${bw ? '' : '.rp .bk-cv .s-fb{background:#1F5AA6!important}.rp .bk-cv .s-ig{background:#B8327A!important}.rp .bk-cv .s-tt{background:#222!important}.rp .bk-cv .s-yt{background:#C4302B!important}.rp .bk-cv .s-tg{background:#2A9BD6!important}'}
.rp .bk-cv .cv-follow .tel{direction:ltr;font-weight:800;color:var(--b-prd);font-size:${th.a5 ? 12 : 15}px}
.rp .bk-cv .cv-yr{margin-top:6px;font-size:${th.a5 ? 10 : 12.5}px;color:#5D6D75;font-weight:700}
/* classic */
.rp .cvd-classic{padding:0}.rp .cvd-classic .cv-box{position:absolute;inset:28px;border:2.5px solid var(--b-pr);outline:1.2px solid var(--b-co);outline-offset:6px;display:flex;flex-direction:column;align-items:center;padding:32px 42px 24px}
.rp .cvd-classic .cv-orn,.rp .cvd-olive .cv-orn,.rp .cvd-crimson .cm-orn{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.rp .cvd-classic .cv-orn i,.rp .cvd-olive .cv-orn i,.rp .cvd-crimson .cm-orn i{width:100px;height:1.5px;background:var(--b-co)}
.rp .cvd-classic .cv-orn b,.rp .cvd-olive .cv-orn b,.rp .cvd-crimson .cm-orn b{width:11px;height:11px;background:var(--b-go);transform:rotate(45deg)}
.rp .cvd-classic .cv-t2 span{background:none;color:var(--b-co);border-block:1.5px solid var(--b-co);border-radius:0}.rp .cvd-classic .cv-ch span{border-radius:2px}.rp .cvd-classic .cvl{border-radius:2px}
/* royal (Andalusian arch) */
.rp .cvd-royal{padding:0;background:${bw ? '#fff' : d.bg1}}
.rp .cvd-royal .ry-out{position:absolute;inset:26px;background:#fff;border:3px solid var(--b-pr);border-radius:${th.a5 ? 240 : 340}px ${th.a5 ? 240 : 340}px 14px 14px;padding:10px;box-sizing:border-box}
.rp .cvd-royal .ry-in{height:100%;border:1.5px solid var(--b-co);border-radius:${th.a5 ? 230 : 330}px ${th.a5 ? 230 : 330}px 10px 10px;padding:${th.a5 ? '44px 24px 18px' : '64px 40px 26px'};box-sizing:border-box;display:flex;flex-direction:column;align-items:center;position:relative}
.rp .cvd-royal .ry-cr{position:absolute;top:${th.a5 ? 12 : 18}px;left:50%;transform:translateX(-50%);width:32px;height:32px;border-radius:50%;background:var(--b-pr);border:3px solid var(--b-co);display:grid;place-items:center}
.rp .cvd-royal .ry-cr b{width:9px;height:9px;background:var(--b-go);transform:rotate(45deg)}
.rp .cvd-royal .cv-t1{font-size:${th.a5 ? 34 : 48}px}.rp .cvd-royal .cv-ch span{border:1.5px solid var(--b-co);border-radius:10px}.rp .cvd-royal .cvl{border-radius:10px}.rp .cvd-royal .cv-by{color:var(--b-pr)}
/* indigo (Floating card over rich header) */
.rp .cvd-indigo{padding:0;background:${bw ? '#fff' : d.bg1}}
.rp .cvd-indigo .in-top{position:absolute;top:0;left:0;right:0;height:36%;background:var(--b-pr);border-bottom:6px solid var(--b-co)}
.rp .cvd-indigo .in-card{position:absolute;inset:${th.a5 ? '26px 24px 22px' : '44px 46px 34px'};background:#fff;border-radius:24px;padding:${th.a5 ? '22px 20px 16px' : '34px 36px 24px'};box-sizing:border-box;display:flex;flex-direction:column;align-items:center;box-shadow:0 14px 36px rgba(15,23,42,.15);border:1.5px solid var(--b-ln)}
.rp .cvd-indigo .cv-t1{font-size:${th.a5 ? 36 : 50}px}.rp .cvd-indigo .cv-ch span{border-radius:12px}.rp .cvd-indigo .cvl{border-radius:12px}.rp .cvd-indigo .cv-by{color:var(--b-pr)}
/* emerald (Clean science hero banner) */
.rp .cvd-emerald{padding:0}
.rp .cvd-emerald .em-hero{width:100%;box-sizing:border-box;background:var(--b-pr);padding:${th.a5 ? '26px 22px 24px' : '44px 44px 36px'};border-bottom:7px solid var(--b-co)}
.rp .cvd-emerald .em-hero .cv-t1{color:#fff;font-size:${th.a5 ? 36 : 50}px}.rp .cvd-emerald .em-hero .cv-ch span{background:#fff;color:var(--b-pr);border-radius:10px}.rp .cvd-emerald .em-hero .cv-ch em{color:var(--b-co)}
.rp .cvd-emerald .em-body{flex:1;width:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;padding:${th.a5 ? '10px 24px 18px' : '16px 46px 28px'}}
.rp .cvd-emerald .cvl{border-radius:10px;border-${s}:5px solid var(--b-pr)}.rp .cvd-emerald .cv-by{color:var(--b-pr)}
/* crimson (Formal university double frame + dark header) */
.rp .cvd-crimson{padding:0;background:${bw ? '#fff' : d.bg1}}
.rp .cvd-crimson .cm-frame{position:absolute;inset:26px;background:#fff;border:2.5px solid var(--b-pr);outline:1.2px solid var(--b-co);outline-offset:5px;display:flex;flex-direction:column;align-items:center;padding-bottom:22px;overflow:hidden}
.rp .cvd-crimson .cm-top{width:100%;box-sizing:border-box;background:var(--b-pr);padding:${th.a5 ? '22px 20px 18px' : '34px 36px 28px'};border-bottom:4px solid var(--b-co);margin-bottom:12px}
.rp .cvd-crimson .cm-top .cv-t1{color:#fff;font-size:${th.a5 ? 34 : 48}px}.rp .cvd-crimson .cm-top .cv-ch span{background:rgba(255,255,255,.12);border:1.5px solid var(--b-go);border-radius:4px}.rp .cvd-crimson .cvl{border-radius:4px}.rp .cvd-crimson .cv-by{color:var(--b-pr)}
/* sunset (Editorial dark top + terracotta bar) */
.rp .cvd-sunset{padding:0;background:#fff}
.rp .cvd-sunset .sn-bar{position:absolute;top:0;bottom:0;${s}:0;width:${th.a5 ? 14 : 20}px;background:var(--b-co)}
.rp .cvd-sunset .sn-top{width:100%;box-sizing:border-box;background:var(--b-pr);padding:${th.a5 ? '26px 28px 22px' : '44px 52px 34px'};border-bottom:5px solid var(--b-go)}
.rp .cvd-sunset .sn-top .cv-t1{color:#fff;font-size:${th.a5 ? 36 : 50}px}.rp .cvd-sunset .sn-top .cv-ch span{background:var(--b-co);border-radius:6px}.rp .cvd-sunset .sn-top .cv-ch em{color:#fff}
.rp .cvd-sunset .sn-body{flex:1;width:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;padding:${th.a5 ? '10px 28px 18px' : '16px 52px 28px'}}
.rp .cvd-sunset .cvl{border-radius:6px;border-${s}:5px solid var(--b-co)}.rp .cvd-sunset .cv-by{color:var(--b-pr)}
/* slate (Crisp Swiss minimal) */
.rp .cvd-slate{padding:0;background:#fff}
.rp .cvd-slate .sl-rail{position:absolute;top:0;bottom:0;${s}:0;width:${th.a5 ? 24 : 34}px;background:var(--b-pr);border-${en ? 'right' : 'left'}:6px solid var(--b-co)}
.rp .cvd-slate .sl-in{position:absolute;inset:${th.a5 ? '26px 26px 22px 44px' : '46px 46px 34px 66px'};${en ? `left:${th.a5 ? 44 : 66}px;right:${th.a5 ? 26 : 46}px` : `right:${th.a5 ? 44 : 66}px;left:${th.a5 ? 26 : 46}px`};display:flex;flex-direction:column;align-items:center}
.rp .cvd-slate .cv-t1{font-size:${th.a5 ? 36 : 50}px}.rp .cvd-slate .cv-t2 span{border-radius:4px}.rp .cvd-slate .cv-ch span{border-radius:4px}.rp .cvd-slate .cvl{border-radius:4px;border-bottom-width:1.5px}.rp .cvd-slate .cv-by{color:var(--b-pr)}
/* violet (Creative curved modern) */
.rp .cvd-violet{padding:0}
.rp .cvd-violet .vl-hero{width:100%;box-sizing:border-box;background:linear-gradient(135deg,var(--b-pr),var(--b-prd));padding:${th.a5 ? '26px 22px 26px' : '44px 44px 38px'};border-radius:0 0 56px 56px;border-bottom:5px solid var(--b-co)}
.rp .cvd-violet .vl-hero .cv-t1{color:#fff;font-size:${th.a5 ? 36 : 50}px}.rp .cvd-violet .vl-hero .cv-ch span{background:#fff;color:var(--b-pr)}.rp .cvd-violet .vl-hero .cv-ch em{color:var(--b-co)}
.rp .cvd-violet .vl-body{flex:1;width:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;padding:${th.a5 ? '10px 24px 18px' : '16px 46px 28px'}}
.rp .cvd-violet .cv-by{color:var(--b-pr)}
/* olive (Warm heritage bookish) */
.rp .cvd-olive{padding:0;background:${bw ? '#fff' : d.bg1}}
.rp .cvd-olive .ol-box{position:absolute;inset:26px;background:${bw ? '#fff' : '#FFFDF8'};border:2px solid var(--b-pr);outline:1.5px solid var(--b-co);outline-offset:6px;border-radius:8px;display:flex;flex-direction:column;align-items:center;padding:${th.a5 ? '22px 24px 16px' : '36px 44px 26px'}}
.rp .cvd-olive .cv-t1{font-size:${th.a5 ? 36 : 50}px}.rp .cvd-olive .cv-t2 span{background:var(--b-co);border-radius:6px}.rp .cvd-olive .cv-ch span{border-radius:6px;border:1px solid var(--b-co)}.rp .cvd-olive .cvl{border-radius:6px}.rp .cvd-olive .cv-by{color:var(--b-pr)}
/* soft */
.rp .cvd-soft{padding:0 0 4%}.rp .cvd-soft .cv-band{width:100%;box-sizing:border-box;background:var(--b-pr);padding:7% 8% 34px;border-radius:0 0 46px 46px}
.rp .cvd-soft .cv-t1{color:#fff}.rp .cvd-soft .cv-ch span{background:#fff;color:var(--b-pr)}.rp .cvd-soft .cv-ch em{color:var(--b-co)}.rp .cvd-soft .cv-ls{width:80%}
/* bold */
.rp .cvd-bold{flex-direction:row;padding:0;align-items:stretch}.rp .cvd-bold .cv-col{flex:0 0 46%;background:var(--b-pr);display:flex;flex-direction:column;align-items:center;padding:60px 26px 30px;box-sizing:border-box;border-${en ? 'right' : 'left'}:12px solid var(--b-co)}
.rp .cvd-bold .cv-t1{color:#fff;font-size:${th.a5 ? 32 : 46}px}.rp .cvd-bold .cv-ch span{background:#fff;color:var(--b-pr);border-radius:6px}.rp .cvd-bold .cv-ch em{color:var(--b-co)}.rp .cvd-bold .cv-t2 span{border-radius:6px}
.rp .cvd-bold .bk-pic.art{width:70%}.rp .cvd-bold .cv-col{justify-content:center;gap:14px}.rp .cvd-bold .cv-rest{flex:1;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:40px 26px;gap:4px;min-width:0}.rp .cvd-bold .cv-ls{width:100%}.rp .cvd-bold .cvl{border-radius:6px}
.rp .ad{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;font-family:${head}}
.rp .ad-pic{max-height:38%;max-width:70%;object-fit:contain}.rp .ad-name{font-size:2em;font-weight:800;color:var(--b-pr)}.rp .ad-sub{color:var(--b-co);font-weight:700;font-size:1.1em}
.rp .ad-rows{display:grid;gap:8px;width:78%;margin-top:8px}.rp .ad-row{display:flex;justify-content:space-between;gap:10px;background:#fff;border:1px solid var(--b-ln);border-radius:var(--b-r);padding:8px 14px}.rp .ad-row span{color:var(--muted);font-weight:700}.rp .ad-row b{color:var(--ink)}
.rp .ad-note{width:78%;font-weight:700;color:var(--b-pr)}`;
  }


  /* ---------- pagination ---------- */
  function newPage(host, rep, th, cls, hdText) {
    const p = document.createElement('div');
    if (isBk(rep)) {
      const hf = bkHeadFoot(rep, th.bkd || bkDesign(rep));
      p.className = `pg bkp ${cls || ''}`;
      p.innerHTML = `${hf.hd}<div class="ct"></div><div class="fnb"></div>${hf.ft}`;
      host.appendChild(p);
      return p;
    }
    p.className = `pg fr-${th.frame} ${cls || ''}`;
    p.innerHTML = `<div class="hd"><span>${esc(hdText[0] || '')}</span><span>${esc(hdText[1] || '')}</span><span class="pnum"></span></div><div class="ct"></div><div class="fnb"></div><div class="ft"><span class="pnum"></span></div>`;
    host.appendChild(p);
    return p;
  }

  let footRep = null;
  // footnotes of everything on this page, numbered from 1 on each page, above the footer
  function syncFoot(ct) {
    const pg = ct.parentElement; if (!pg) return;
    const fnb = pg.querySelector('.fnb'); if (!fnb) return;
    if (ct.dataset.b0 == null) ct.dataset.b0 = parseFloat(getComputedStyle(ct).bottom) || 0;
    const sups = [...ct.querySelectorAll('sup.fn')];
    if (!sups.length) { if (fnb.childElementCount) { fnb.innerHTML = ''; ct.style.bottom = ct.dataset.b0 + 'px'; } return; }
    const rows = [];
    let n = 0, prev = null;
    const same = footRep.lang === 'en' ? 'Ibid.' : 'المصدر نفسه.';
    sups.forEach((sp) => {
      const ids = String(sp.dataset.src || '').split(',').filter(Boolean);
      const nums = [];
      ids.forEach((id) => {
        const src = (footRep.sources || []).find((x) => x.id === id); if (!src) return;
        n++; nums.push(n);
        // the same source again right after itself: "the same source", as Arabic research writes it
        const prev0 = prev;
        const t = id === prev ? same : refText(src.foot || refFull(src));
        prev = id;
        const body = src.verified || id === prev0 ? rich(t) : t.split(/(\s+)/).map((w) => (w.trim() ? `<mark class="unv">${rich(w)}</mark>` : w)).join('');
        rows.push(`<p><span class="fnn">(${pn(footRep, n)})</span> ${body}</p>`);
      });
      sp.textContent = nums.length ? '(' + nums.map((x) => pn(footRep, x)).join('، ') + ')' : '';
    });
    const html = rows.join('');
    if (fnb.innerHTML !== html) fnb.innerHTML = html;
    ct.style.bottom = (+ct.dataset.b0 + fnb.offsetHeight + 6) + 'px';
  }
  function fits(ct) { if (footRep && ct.classList.contains('ct')) syncFoot(ct); return ct.scrollHeight <= ct.clientHeight + 0.5; }

  // Split a paragraph's HTML at a word boundary so the first part fits without leaving a 1-line widow.
  function splitParagraph(ct, node) {
    const html = node.innerHTML;
    // tokens: keep tags intact
    const toks = html.match(/<[^>]+>|[^<\s]+|\s+/g) || [];
    let lo = 1, hi = toks.length - 1, best = 0;
    const open = (arr) => { // close any unclosed tags in a prefix
      const stack = [];
      arr.forEach((t) => {
        const m = t.match(/^<(\/)?([a-z]+)/i);
        if (!m || /\/>$/.test(t)) return;
        if (m[1]) stack.pop(); else stack.push(m[2]);
      });
      return stack;
    };
    const isWord = (t) => t && !/^<[^>]+>$/.test(t) && !/^\s+$/.test(t);
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const pre = toks.slice(0, mid);
      node.innerHTML = pre.join('') + open(pre).reverse().map((t) => `</${t}>`).join('');
      if (fits(ct)) { best = mid; lo = mid + 1; } else hi = mid - 1;
    }
    if (best < 6) { node.innerHTML = html; return null; } // too little: move whole
    // back off to a whitespace boundary
    while (best > 0 && !/^\s+$/.test(toks[best - 1]) && !/^\s+$/.test(toks[best] || ' ')) best--;
    // widow guard: never leave just 1-7 dangling words on the next page
    const restWords = toks.slice(best).filter(isWord).length;
    const restPlain = toks.slice(best).filter((t) => !/^<[^>]+>$/.test(t)).join('').trim();
    if (restWords > 0 && (restWords < 8 || restPlain.length < 44)) {
      let pull = 8 - restWords + 2, b2 = best;
      while (b2 > 0 && pull > 0) { b2--; if (isWord(toks[b2])) pull--; }
      while (b2 > 0 && !/^\s+$/.test(toks[b2 - 1]) && !/^\s+$/.test(toks[b2] || ' ')) b2--;
      if (toks.slice(0, b2).filter(isWord).length >= 10) best = b2;
      else { node.innerHTML = html; return null; } // move whole paragraph cleanly
    }
    const pre = toks.slice(0, best), rest = toks.slice(best);
    const st = open(pre);
    node.innerHTML = pre.join('') + st.slice().reverse().map((t) => `</${t}>`).join('');
    node.style.textAlignLast = 'justify';
    const restHTML = st.map((t) => `<${t}>`).join('') + rest.join('').replace(/^\s+/, '');
    return restHTML;
  }

  function normCmp(s) {
    return String(s || '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\s\u0640\u064B-\u065F.,:؛\-–—()\[\]]+/g, '').toLowerCase();
  }
  function paginate(rep, opts) {
    setSize(rep);
    const th = themeOf(rep);
    const L = labels(rep.lang);
    const host = document.createElement('div');
    const scope = 'rs' + (++scopeN);
    footRep = citeStyle(rep) === 'foot' ? rep : null;
    host.className = `rp ${scope} h-${th.h}`;
    host.dir = rep.lang === 'en' ? 'ltr' : 'rtl';
    host.lang = rep.lang === 'en' ? 'en' : 'ar';
    const style = document.createElement('style');
    style.textContent = scopedCSS(th, rep.lang, scope);
    host.appendChild(style);
    opts.mount.appendChild(host);
    const sameHd = (a, b) => a && b && normCmp(a) === normCmp(b);
    let hdLeft = rep.meta.course || '';
    if (!hdLeft.trim() || sameHd(hdLeft, rep.title)) {
      hdLeft = [rep.meta.department, rep.meta.college, rep.meta.university].find((x) => String(x || '').trim() && !sameHd(x, rep.title)) || '';
    }
    const hdText = isBk(rep) ? [teacherLine(rep), [rep.meta.subject, rep.meta.stage].filter(Boolean).join(' · ')] : [hdLeft, rep.title];
    const pages = [];
    const tocEntries = [];

    // cover
    const cover = document.createElement('div');
    cover.className = 'pg cover';
    cover.innerHTML = coverHTML(rep, th, opts.logos || {});
    host.appendChild(cover);
    pages.push({ el: cover, kind: 'cover' });

    // optional pages before the contents: dedication, thanks, abstract
    const ex = rep.extra || {};
    const FM = rep.lang === 'en' ? { ded: 'Dedication', thx: 'Acknowledgements', abs: 'Abstract', kw: 'Keywords', lof: 'List of Figures', lot: 'List of Tables' } : { ded: 'الإهداء', thx: 'شكر وتقدير', abs: 'الخلاصة', kw: 'الكلمات المفتاحية', lof: 'قائمة الأشكال', lot: 'قائمة الجداول' };
    const fmEntries = [];
    const front = (key, cls, html) => {
      const p = newPage(host, rep, th, 'fm ' + cls, hdText);
      p.querySelector('.ct').innerHTML = html;
      pages.push({ el: p, kind: 'front' });
      if (key === 'abs') fmEntries.push({ lvl: 1, text: FM.abs, page: pages.length, pel: p });
    };
    const paras = (t) => String(t || '').split(/\n+/).map((x) => x.trim()).filter(Boolean).map((x) => `<p>${rich(x)}</p>`).join('');
    if (rep.mode === 'thesis' && ex.supervisor !== false) {
      const m0 = rep.meta || {};
      const names0 = studentNames(rep).join('، ');
      front('sup', 'fm-sup', rep.lang === 'en'
        ? `<div class="h1">Supervisor's Certification</div><p>I certify that this research entitled (${esc(rep.title)}), submitted by ${esc(names0)}, was prepared under my supervision at ${esc([m0.department, m0.college, m0.university].filter(Boolean).join(', '))} in partial fulfilment of the requirements for the degree of Bachelor in ${esc(rep.thesisField || m0.department || '')}.</p><div class="sgn"><div><span>Signature:</span>..............................</div><div><span>Name:</span>${esc(m0.instructor || '')}</div><div><span>Date:</span>....../....../........</div></div>`
        : `<div class="h1">إقرار المشرف</div><p>أشهد أن إعداد هذا البحث الموسوم بـ (${esc(rep.title)}) والمقدم من ${studentNames(rep).length > 1 ? 'الطلبة' : 'الطالب'} (${esc(names0)}) قد جرى تحت إشرافي في ${esc([m0.department, m0.college, m0.university].filter(Boolean).join(' / '))}، وهو جزء من متطلبات نيل شهادة البكالوريوس في ${esc(rep.thesisField || String(m0.department || '').replace(/^قسم\s*/, ''))}.</p><div class="sgn"><div><span>التوقيع:</span>..............................</div><div><span>الاسم:</span>${esc(m0.instructor || '')}</div><div><span>التاريخ:</span>....../....../........</div></div>`);
    }
    if (ex.dedication && ex.dedication.on && String(ex.dedication.text || '').trim()) front('ded', 'fm-ded', `<div class="h1">${esc(FM.ded)}</div><div class="ded">${paras(ex.dedication.text)}</div>`);
    if (ex.thanks && ex.thanks.on && String(ex.thanks.text || '').trim()) front('thx', 'fm-thx', `<div class="h1">${esc(FM.thx)}</div>${paras(ex.thanks.text)}`);
    if (ex.abstract && ex.abstract.on && String(ex.abstract.text || '').trim()) front('abs', 'fm-abs', `<div class="h1">${esc(FM.abs)}</div>${paras(ex.abstract.text)}${ex.abstract.keywords ? `<p class="kw"><b>${esc(FM.kw)}:</b> ${esc(ex.abstract.keywords)}</p>` : ''}`);

    // toc placeholder pages (count estimated, fixed after)
    const subCount = rep.outline.reduce((n, s) => n + (((rep.sections || {})[s.id] || {}).blocks || []).filter((b) => b.t === 'h').length, 0);
    const tocRows = rep.outline.length + (opts.tocSubs ? subCount : 0);
    const tocPages = isBk(rep) ? 0 : Math.max(1, Math.ceil(tocRows / 26)); // a booklet lists its lessons on the cover
    const tocEls = [];
    for (let i = 0; i < tocPages; i++) {
      const p = newPage(host, rep, th, 'toc', hdText);
      tocEls.push(p);
      pages.push({ el: p, kind: 'toc' });
    }

    // list of figures and tables (placeholders, filled after the body is laid out)
    const items0 = flowItems(rep, th, opts.imgURL);
    const nFig = items0.filter((x) => x.k === 'fig').length, nTab = items0.filter((x) => x.k === 'table').length;
    const wantLists = !isBk(rep) && (rep.lists === true || (rep.lists !== false && isTechR(rep)));
    const lofEls = [];
    if (wantLists && nFig + nTab >= 2) {
      const n = Math.max(1, Math.ceil((nFig + nTab + (nFig && nTab ? 3 : 1)) / 24));
      for (let i = 0; i < n; i++) { const p = newPage(host, rep, th, 'lof', hdText); lofEls.push(p); pages.push({ el: p, kind: 'lof' }); }
    }

    // body
    let page = newPage(host, rep, th, 'body', hdText);
    pages.push({ el: page, kind: 'body' });
    let ct = page.querySelector('.ct');
    const deferred = [];
    const next = () => {
      page = newPage(host, rep, th, 'body', hdText);
      pages.push({ el: page, kind: 'body' });
      ct = page.querySelector('.ct');
      while (deferred.length) { ct.appendChild(deferred.shift()); }
    };
    const pageNo = () => pages.length; // 1-based physical number

    const items = items0;
    for (let idx = 0; idx < items.length; idx++) {
      const it = items[idx];
      if (it.k === 'h1' || it.k === 'h2') {
        if (it.k === 'h1' && it.newPage && ct.childElementCount) next();
        const node = el(it.html);
        ct.appendChild(node);
        // keep with next: need ~3 lines after heading
        const probe = document.createElement('div'); probe.style.height = (isBk(rep) && it.k === 'h1' ? 200 : 90) + 'px';
        ct.appendChild(probe);
        const ok = fits(ct);
        probe.remove();
        if (!ok) { node.remove(); next(); ct.appendChild(node); }
        if (it.k === 'h1') tocEntries.push({ lvl: 1, text: node.dataset.toc || node.textContent.trim(), page: pageNo(), pel: page });
        else if (opts.tocSubs) tocEntries.push({ lvl: 2, text: it.text, page: pageNo(), pel: page });
        continue;
      }
      if (it.k === 'p') {
        let node = el(it.html);
        ct.appendChild(node);
        let guard = 0;
        while (!fits(ct) && guard++ < 40) {
          const rest = splitParagraph(ct, node);
          if (rest == null) { node.remove(); next(); ct.appendChild(node); if (fits(ct)) break; continue; }
          next();
          node = document.createElement('p'); node.className = 'cont'; node.innerHTML = rest;
          ct.appendChild(node);
        }
        continue;
      }
      if (it.k === 'list') {
        let list = document.createElement(it.tag); ct.appendChild(list);
        let start = 1;
        it.items.forEach((h, n) => {
          const li = document.createElement('li');
          li.innerHTML = `<span class="mk">${it.tag === 'ol' ? pn(rep, n + 1) + '.' : '●'}</span><span class="lt">${h}</span>`;
          list.appendChild(li);
          if (!fits(ct)) {
            li.remove();
            if (!list.childElementCount) list.remove();
            next();
            list = document.createElement(it.tag);
            if (it.tag === 'ol') list.start = start;
            ct.appendChild(list); list.appendChild(li);
          }
          start++;
        });
        continue;
      }
      if (it.k === 'table') {
        const mk = () => {
          const t = document.createElement('table'); t.className = 'tb' + (it.cls ? ' ' + it.cls : '');
          t.innerHTML = `<thead><tr>${it.head.map((h) => `<th>${it.pre ? h : textHTML(rep, h)}</th>`).join('')}</tr></thead><tbody></tbody>`;
          return t;
        };
        let t = mk(); ct.appendChild(t);
        let tb = t.tBodies[0];
        it.rows.forEach((r) => {
          const tr = document.createElement('tr'); tr.innerHTML = r.map((c) => `<td>${it.pre ? c : textHTML(rep, c)}</td>`).join('');
          tb.appendChild(tr);
          if (!fits(ct)) {
            tr.remove();
            if (!tb.childElementCount) t.remove();
            next(); t = mk(); ct.appendChild(t); tb = t.tBodies[0]; tb.appendChild(tr);
          }
        });
        if (it.nocap) continue;
        const cap = document.createElement('div'); cap.className = 'cap'; cap.textContent = it.cap; cap.dataset.lof = 'tab'; cap.dataset.lt = it.lofText;
        ct.appendChild(cap);
        if (!fits(ct)) { cap.remove(); next(); ct.appendChild(cap); }
        continue;
      }
      if (it.k === 'blk') {
        let node = el(it.html);
        ct.appendChild(node);
        let probe = null;
        if (it.keep) { probe = document.createElement('div'); probe.style.height = '70px'; ct.appendChild(probe); }
        const ok = fits(ct);
        if (probe) probe.remove();
        if (!ok && it.split && node.querySelector('p')) {
          // long text in a worked example: fill this page, carry the rest over
          let guard = 0;
          while (!fits(ct) && guard++ < 20) {
            const p = node.querySelector('p');
            const rest = splitParagraph(ct, p);
            if (rest == null) { node.remove(); next(); ct.appendChild(node); break; }
            next();
            const nn = node.cloneNode(false); nn.innerHTML = `<p class="cont">${rest}</p>`;
            ct.appendChild(nn); node = nn;
          }
          continue;
        }
        if (!ok && ct.childElementCount > 1) { node.remove(); next(); ct.appendChild(node); }
        continue;
      }
      if (it.k === 'fig') {
        const node = el(it.html);
        ct.appendChild(node);
        if (!fits(ct)) {
          node.remove();
          const used = ct.scrollHeight / ct.clientHeight;
          if (used < 0.7) deferred.push(node); // fill the rest of this page with text first
          else { next(); ct.appendChild(node); }
        }
        continue;
      }
    }
    if (deferred.length) { next(); }

    // booklet: the teacher's pictures in the room left on pages, "the answer is on page N", then the advert page
    if (isBk(rep)) {
      fillSpaces(rep, th, pages, opts);
      const hs = [];
      pages.forEach((p, i) => p.el.querySelectorAll('.h2[data-h]').forEach((h) => hs.push({ t: h.dataset.h, page: i + 1 })));
      pages.forEach((p) => p.el.querySelectorAll('.see[data-see]').forEach((sp) => {
        const want = sp.dataset.see.trim();
        // the heading itself first, then the longest heading the name holds, then one that holds the name
        const f = want && (hs.find((h) => h.t === want) || hs.filter((h) => want.includes(h.t)).sort((a, b) => b.t.length - a.t.length)[0] || hs.find((h) => h.t.includes(want)));
        sp.textContent = f ? (rep.lang === 'en' ? `see p. ${f.page}` : `انظر صفحة ${f.page}`) : '';
      }));
    }
    // references
    let bodyEnd = null;
    const refs = isBk(rep) ? [] : referencesList(rep);
    if (refs.length) {
      const refTitle = (rep.outline.find((s) => s.kind === 'refs') || {}).title || L.refs;
      if (ct.childElementCount && (opts.refsNewPage || ct.scrollHeight > ct.clientHeight * 0.55)) next();
      bodyEnd = ct.childElementCount ? pages.length : pages.length - 1;
      const h = el(`<div class="h1">${esc(refTitle)}</div>`);
      ct.appendChild(h);
      tocEntries.push({ lvl: 1, text: refTitle, page: pageNo(), pel: page });
      let box = document.createElement('div'); box.className = 'refs'; ct.appendChild(box);
      refs.forEach((s) => {
        const p = document.createElement('p');
        const ltr = isLatin(s.apa);
        p.dir = ltr ? 'ltr' : 'rtl';
        let txt = rich(refText(refFull(s))).replace(/(https?:\/\/[^\s<]+)/g, '<span class="url" dir="ltr">$1</span>');
        if (!ltr) {
          const urlsKeep = [];
          txt = txt.replace(/<span class="url"[^>]*>.*?<\/span>/g, (m) => (urlsKeep.push(m), `\u0000${urlsKeep.length - 1}\u0000`));
          txt = txt.replace(/(?<!<[^>]*)\b([A-Za-z][A-Za-z0-9\-&':.,\/() ]{4,}[A-Za-z0-9.)])/g, '<bdi dir="ltr">$1</bdi>');
          txt = txt.replace(/\u0000(\d+)\u0000/g, (_, k) => urlsKeep[+k]);
        }
        const no = `<span class="rn">[${ltr ? s.n : pn(rep, s.n)}]</span>`;
        p.innerHTML = no + (s.verified ? txt : `<mark class="unv">${txt}</mark>`);
        box.appendChild(p);
        if (!fits(ct)) { p.remove(); next(); box = document.createElement('div'); box.className = 'refs'; ct.appendChild(box); box.appendChild(p); }
      });
    }
    // drop an empty trailing page
    if (!ct.childElementCount && pages.length > 2) { page.remove(); pages.pop(); }
    if (isBk(rep) && rep.bx && rep.bx.advert) {
      const pa = newPage(host, rep, th, 'adpage', hdText);
      pa.querySelector('.ct').innerHTML = advertHTML(rep, th, opts);
      pages.push({ el: pa, kind: 'front' });
    }
    // graduation research in Arabic: the English abstract closes the book
    if (ex.abstractEn && ex.abstractEn.on && String(ex.abstractEn.text || '').trim()) {
      const pe = newPage(host, rep, th, 'fm fm-absen', hdText);
      pe.querySelector('.ct').innerHTML = `<div class="h1" style="text-align:center">Abstract</div>${String(ex.abstractEn.text).split(/\n+/).filter((x) => x.trim()).map((x) => `<p dir="ltr">${esc(x.trim())}</p>`).join('')}${ex.abstractEn.keywords ? `<p dir="ltr"><b>Keywords:</b> ${esc(ex.abstractEn.keywords)}</p>` : ''}`;
      pages.push({ el: pe, kind: 'front' });
      tocEntries.push({ lvl: 1, text: 'Abstract', page: pages.length, pel: pe });
    }

    // lists of figures and tables, with the page each caption landed on (filled again once blank pages are in)
    const lofRows = [];
    const fillLof = (drop) => {
      if (!lofEls.length) return;
      lofRows.length = 0;
      const figs = [], tabs = [];
      pages.forEach((p, i) => p.el.querySelectorAll('[data-lof]').forEach((c) => (c.dataset.lof === 'fig' ? figs : tabs).push({ text: c.dataset.lt, page: i + 1 })));
      if (figs.length) { lofRows.push({ h: FM.lof }); figs.forEach((x) => lofRows.push(x)); }
      if (tabs.length) { lofRows.push({ h: FM.lot }); tabs.forEach((x) => lofRows.push(x)); }
      let ri = 0;
      lofEls.forEach((p) => {
        const c = p.querySelector('.ct'); c.innerHTML = '';
        while (ri < lofRows.length) {
          const e = lofRows[ri];
          const row = e.h ? el(`<div class="h1 lofh">${esc(e.h)}</div>`) : el(`<div class="toc-row sub lofr"><span class="t">${esc(e.text)}</span><span class="d"></span><span class="n">${pn(rep, e.page)}</span></div>`);
          c.appendChild(row);
          if (!fits(c)) { row.remove(); break; }
          ri++;
        }
      });
      if (drop) for (let k = lofEls.length - 1; k >= 0; k--) { const p = lofEls[k]; if (!p.querySelector('.ct').childElementCount) { const j = pages.findIndex((x) => x.el === p); if (j >= 0) { pages.splice(j, 1); p.remove(); } lofEls.splice(k, 1); } }
    };
    fillLof(true);
    // final footnotes for what really stayed on each page
    if (footRep) pages.forEach((p) => { const c = p.el.querySelector('.ct'); if (c) syncFoot(c); });
    tocEntries.unshift(...fmEntries);
    const PR = th.pr || {};
    if (PR.right) {
      // a chapter opens on a right-hand (odd) page: a blank page goes before it when needed
      for (let i = 1; i < pages.length; i++) {
        const c = pages[i].el.querySelector('.ct');
        const first = c && c.firstElementChild;
        const opens = pages[i].kind === 'body' && first && first.classList.contains('h1') && (first.hasAttribute('data-sec') || first.textContent.trim() === ((rep.outline.find((s) => s.kind === 'refs') || {}).title || L.refs));
        const starts = opens || (pages[i].kind === 'toc' && pages[i - 1].kind !== 'toc') || (pages[i].kind === 'front');
        if (starts && (i + 1) % 2 === 0) {
          const bl = newPage(host, rep, th, 'blank', hdText);
          host.insertBefore(bl, pages[i].el);
          pages.splice(i, 0, { el: bl, kind: 'blank' });
          i++;
        }
      }
    }
    const pgOf = (el) => pages.findIndex((p) => p.el === el) + 1;
    tocEntries.forEach((e) => { if (e.pel) e.page = pgOf(e.pel); });
    if (isBk(rep)) pages.forEach((p, i) => p.el.querySelectorAll('.h1[data-ls]').forEach((h) => { const c = cover.querySelector(`.cvl[data-ls="${h.dataset.ls}"] .lp`); if (c && !c.textContent) c.textContent = String(i + 1); }));
    // toc fill
    const tocTitle = `<div class="h1">${esc(L.toc)}</div>`;
    let ti = 0;
    tocEls.forEach((p, k) => {
      const c = p.querySelector('.ct');
      if (k === 0) c.appendChild(el(tocTitle));
      while (ti < tocEntries.length) {
        const e = tocEntries[ti];
        const row = el(`<div class="toc-row ${e.lvl === 2 ? 'sub' : ''}"><span class="t">${esc(e.text)}</span><span class="d"></span><span class="n">${pn(rep, e.page)}</span></div>`);
        c.appendChild(row);
        if (!fits(c)) { row.remove(); break; }
        ti++;
      }
    });
    const tocOverflow = ti < tocEntries.length;
    fillLof(false);

    // page numbers (cover unnumbered, numbering counts the cover)
    pages.forEach((p, i) => {
      p.el.querySelectorAll('.pnum').forEach((n) => { n.textContent = pn(rep, i + 1); });
      if (PR.bind) {
        // Arabic books bind on the right; printed both sides, even pages are mirrored
        const odd = (i + 1) % 2 === 1;
        const bindRight = rep.lang !== 'en' ? (PR.duplex ? odd : true) : (PR.duplex ? !odd : false);
        p.el.classList.remove('bL', 'bR'); p.el.classList.add(bindRight ? 'bR' : 'bL');
      }
    });
    const endB = bodyEnd == null ? pages.length : bodyEnd;
    const bodyPages = endB - (1 + tocPages + pages.slice(0, endB).filter((p) => p.kind === 'front' || p.kind === 'lof' || p.kind === 'blank').length);
    footRep = null;
    return { host, pages, tocEntries, tocOverflow, theme: th, bodyPages, lofRows };
  }

  // web pages, lectures and reports keep their link in the reference
  function refFull(s) {
    const apa = String(s.apa || s.title || '');
    if (s.url && !/https?:\/\//.test(apa) && !/doi/i.test(apa) && (!/^(book|article)$/.test(s.type || '') || /\[[^\]]+\]/.test(apa))) return apa.replace(/\s*$/, '') + ' ' + s.url;
    return apa;
  }
  function isLatin(t) { return /^[\u0000-\u024F\s"“”'‘’(),.:;&\-–—0-9\[\]\/]+/.test(String(t || '').slice(0, 12)); }

  window.RT = { setSize, isBk, bkHeadFoot, bkStrip, isActTitle, lintPages, arFix, bkPrep, bkDesign, BK_DESIGNS, bkThumb, bkIcon, pageOK, artSVG, svgData, qrSVG, qHTML, QK, subjKind, teacherLine, bookletCSS, checkFresh, liftMath, kindOf, symFix, expandBlocks, refFull, isTechR, qtyIso, splitMath, eqIndex, eqRefs, sigOf, probOK, eqOK, eqHTML, probParts, givenTex, segments, plain, scopedCSS, newScope, refText, isLatin, citeNums, THEMES, PRESETS, PRESET_CATS, rpThumb, PALETTES, COVERS, HEADS, FRAMES, FONTS, NUMS, PRINT_FONTS, PRINT_SIZES, PRINT_LH, PRINT_MARGINS, PRINT_PNUM, printOf, themeOf, coverHTML, paginate, labels, arNum, pn, textHTML, referencesList, citeStyle, studentNames, esc, rich, secLabel, themeCSS };
  Object.defineProperty(window.RT, 'W', { get: () => W }); Object.defineProperty(window.RT, 'H', { get: () => H });
})();
