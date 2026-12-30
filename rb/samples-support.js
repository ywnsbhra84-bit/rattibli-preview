/* رتّبلي — Shared Interactive Real Work Samples Reader (RBSamples) + Customer Support & Revision Guarantee (RBSupport)
 * 100% real rendered portfolio showcases (55 real pages across 9 categories). */
(function () {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const arN = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
  const imgPages = (dir, count, labels) => Array.from({ length: count }, (_, i) => ({
    name: (labels && labels[i]) || `صفحة ${arN(i + 1)}`,
    html: `<article class="rbs-doc rbs-img-pg"><img src="samples/${dir}/p${i + 1}.webp" alt="صفحة ${i + 1}" ${i > 0 ? 'loading="lazy"' : ''} draggable="false"></article>`,
  }));
  const coverThumb = (src, alt) => `<img src="${src}" alt="${esc(alt)}" style="width:100%;height:100%;object-fit:cover;object-position:top;display:block">`;

  /* ==========================================================================
   * 1. REAL WORK SAMPLES PORTFOLIO (9 REAL SHOWCASES)
   * ========================================================================== */
  const FILES = [
    {
      id: 'rep_ar',
      cat: 'report',
      shortTitle: 'تقرير عربي جامعي',
      shortSub: '٥ صفحات · الذكاء الاصطناعي',
      typeLabel: 'تقرير عربي · ٥ صفحات',
      accent: '#16223F',
      title: 'تطبيقات الذكاء الاصطناعي في التعليم الجامعي',
      subtitle: 'جامعة الأنبار — كلية العلوم · نموذج تقرير أكاديمي عربي',
      highlights: 'غلاف أكاديمي رسمي + فهرس + محاور منظّمة + جداول ومقارنات + مصادر موثّقة',
      thumbBg: 'linear-gradient(145deg,#16223F,#0F3460)',
      thumbSub: 'تقرير عربي حقيقي · ثيم أزرق أكاديمي',
      coverImg: 'samples/rep_ar/p1.webp',
      artBg: '#F4F7FC',
      artSvg: coverThumb('samples/rep_ar/p1.webp', 'تقرير عربي جامعي'),
      ctaLabel: 'اصنع تقريراً عربياً مثل هذا الآن ‹',
      ctaAction: 'new_report',
      pages: imgPages('rep_ar', 5, ['١. الغلاف الرسمي', '٢. الفهرس والمقدمة', '٣. المحاور العلمية', '٤. التحليل والضوابط', '٥. الخاتمة والمصادر']),
    },
    {
      id: 'booklet',
      cat: 'booklet',
      shortTitle: 'ملزمة كيمياء حقيقية',
      shortSub: '١١ صفحة · الأول متوسط',
      typeLabel: 'ملزمة مدرّس · ١١ صفحة',
      accent: '#0F4C45',
      title: 'ملزمة الكيمياء — الأول متوسط (الفصل الأول)',
      subtitle: 'إعداد الأستاذ يونس بحر الدليمي · مطابقة لكتاب الوزارة',
      highlights: '١١ صفحة كاملة: غلاف بشخصية كارتونية + تشجيرات + رسوم + «الجواب: صفحة كذا»',
      thumbBg: 'linear-gradient(145deg,#0B474D,#072E33)',
      thumbSub: 'الطبعة الثامنة · نموذج حقيقي ١٠٠٪',
      coverImg: 'samples/booklet/p1.webp',
      artBg: '#F4FAF8',
      artSvg: coverThumb('samples/booklet/p1.webp', 'ملزمة الكيمياء'),
      ctaLabel: 'صمّم ملزمة باسمك الآن ‹',
      ctaAction: 'new_booklet',
      pages: imgPages('booklet', 11, [
        '١. الغلاف والفهرس', '٢. حركة الجزيئات', '٣. الدرس ١ (تكملة)', '٤. مراجعة الدرس ١',
        '٥. طرائق فصل المواد', '٦. الدرس ٢ (تكملة)', '٧. مراجعة الدرس ٢',
        '٨. الكيمياء بحياتنا', '٩. الدرس ٣ (تكملة)', '١٠. مراجعة الدرس ٣', '١١. مراجعة الفصل ١',
      ]),
    },
    {
      id: 'ppt_nano',
      cat: 'ppt',
      shortTitle: 'بوربوينت عالمي 16:9',
      shortSub: '٩ شرائح · مواد نانوية',
      typeLabel: 'PowerPoint 16:9 · ٩ شرائح',
      accent: '#0F172A',
      title: 'عرض مناقشة عالمي — Magnetic Nanomaterials',
      subtitle: 'الجامعة التكنولوجية · شرائح 16:9 بتخطيطات متنوعة',
      highlights: 'غلاف داكن بشعارين + KPIs + Bento Grid 2×3 + مقارنة وجداول + شريحة ختام',
      thumbBg: 'linear-gradient(145deg,#091224,#162D50)',
      thumbSub: 'عرض مناقشة حقيقي 16:9 · رتّبلي',
      coverImg: 'samples/ppt_nano/p1.webp',
      artBg: '#0B1325',
      artSvg: coverThumb('samples/ppt_nano/p1.webp', 'عرض بوربوينت عالمي'),
      ctaLabel: 'اصنع عرض بوربوينت عالمي الآن ‹',
      ctaAction: 'new_report',
      pages: imgPages('ppt_nano', 9, [
        '١. الغلاف الداكن', '٢. شريحة ٢', '٣. شريحة ٣', '٤. شريحة ٤', '٥. شريحة ٥',
        '٦. شريحة ٦', '٧. شريحة ٧', '٨. شريحة ٨', '٩. شريحة الختام',
      ]),
    },
    {
      id: 'rep_en1',
      cat: 'report',
      shortTitle: 'تقرير علمي (نانو)',
      shortSub: '٦ صفحات · Magnetic Nano',
      typeLabel: 'تقرير علمي · ٦ صفحات',
      accent: '#0D5C75',
      title: 'Magnetic Nanomaterials — تقرير علمي إنكليزي',
      subtitle: 'الجامعة التكنولوجية · قسم العلوم التطبيقية',
      highlights: 'غلاف ثنائي الشعار + مخططات علمية + جداول مقارنة + مصادر أكاديمية موثّقة',
      thumbBg: 'linear-gradient(145deg,#0D5C75,#073848)',
      thumbSub: 'تقرير علمي إنكليزي حقيقي',
      coverImg: 'samples/rep_en1/p1.webp',
      artBg: '#F2FAFC',
      artSvg: coverThumb('samples/rep_en1/p1.webp', 'Magnetic Nanomaterials'),
      ctaLabel: 'اصنع تقريراً علمياً مثل هذا ‹',
      ctaAction: 'new_report',
      pages: imgPages('rep_en1', 6),
    },
    {
      id: 'rep_en2',
      cat: 'report',
      shortTitle: 'تقرير هندسي (UAVs)',
      shortSub: '٨ صفحات · Newton Law',
      typeLabel: 'تقرير هندسي · ٨ صفحات',
      accent: '#334155',
      title: "Newton's Law & UAVs — تقرير هندسي متكامل",
      subtitle: 'معادلات هندسية بكسور حقيقية + رسوم متجهة ومقارنات',
      highlights: 'ثيم هندسي رصين + معادلات فيزيائية مضبوطة + رسوم ومخططات + مصادر IEEE',
      thumbBg: 'linear-gradient(145deg,#1E293B,#334155)',
      thumbSub: 'تقرير هندسي حقيقي · ٨ صفحات',
      coverImg: 'samples/rep_en2/p1.webp',
      artBg: '#F8FAFC',
      artSvg: coverThumb('samples/rep_en2/p1.webp', 'Newtons Law UAVs'),
      ctaLabel: 'اصنع تقريراً هندسياً مثل هذا ‹',
      ctaAction: 'new_report',
      pages: imgPages('rep_en2', 8),
    },
    {
      id: 'rep_en3',
      cat: 'report',
      shortTitle: 'تقرير كيميائي (SO₂)',
      shortSub: '٥ صفحات · بيئة وكيمياء',
      typeLabel: 'تقرير كيميائي · ٥ صفحات',
      accent: '#0E7060',
      title: 'Control of SO₂ Emissions — تقرير كيميائي وبيئي',
      subtitle: 'معادلات كيميائية متوازنة + جداول تحليلية',
      highlights: 'ثيم أخضر علمي + معادلات كيميائية دقيقة + تحليل بيئي ومراجع حقيقية',
      thumbBg: 'linear-gradient(145deg,#0E7060,#073D35)',
      thumbSub: 'تقرير كيميائي حقيقي · ٥ صفحات',
      coverImg: 'samples/rep_en3/p1.webp',
      artBg: '#F2FBF8',
      artSvg: coverThumb('samples/rep_en3/p1.webp', 'Control of SO2 Emissions'),
      ctaLabel: 'اصنع تقريراً علمياً مثل هذا ‹',
      ctaAction: 'new_report',
      pages: imgPages('rep_en3', 5),
    },
    {
      id: 'rep_en4',
      cat: 'report',
      shortTitle: 'تقرير فيزيائي (أطياف)',
      shortSub: '٥ صفحات · Hydrogen',
      typeLabel: 'تقرير فيزيائي · ٥ صفحات',
      accent: '#7C2D3E',
      title: 'Spectroscopic Hydrogen Series — تقرير فيزياء',
      subtitle: 'سلاسل طيف الهيدروجين · معادلات ومخططات طيفية',
      highlights: 'ثيم عنابي كلاسيكي + معادلات ريدبرغ بكسور دقيقة + رسوم طيفية منظّمة',
      thumbBg: 'linear-gradient(145deg,#7C2D3E,#4A1723)',
      thumbSub: 'تقرير فيزيائي حقيقي · ٥ صفحات',
      coverImg: 'samples/rep_en4/p1.webp',
      artBg: '#FDF6F7',
      artSvg: coverThumb('samples/rep_en4/p1.webp', 'Spectroscopic Hydrogen Series'),
      ctaLabel: 'اصنع تقريراً علمياً مثل هذا ‹',
      ctaAction: 'new_report',
      pages: imgPages('rep_en4', 5),
    },
    {
      id: 'grad_kit',
      cat: 'grad',
      shortTitle: 'كارتات تخرج + CV',
      shortSub: '٤ نماذج فاخرة حقيقية',
      typeLabel: 'التخرج والـ CV · ٤ نماذج',
      accent: '#B45309',
      title: 'كارتات حفلة التخرج + سير ذاتية (عربي / إنكليزي)',
      subtitle: 'كارت ملكي فاخر + كارت زمردي + CV عربي تنفيذي + CV إنكليزي ATS',
      highlights: 'تصاميم جاهزة للطباعة والنشر + سير ذاتية متوافقة مع أنظمة التوظيف ATS',
      thumbBg: 'linear-gradient(145deg,#171922,#423310)',
      thumbSub: 'استوديو التخرج والـ CV · نماذج حقيقية',
      coverImg: 'samples/studio/01_grad_card_royal.webp',
      artBg: '#171922',
      artSvg: coverThumb('samples/studio/01_grad_card_royal.webp', 'كارت تخرج ملكي'),
      ctaLabel: 'افتح استوديو التخرج الآن ‹',
      ctaAction: 'open_grad',
      pages: [
        { name: '١. كارت تخرج ملكي', html: '<article class="rbs-doc rbs-img-pg"><img src="samples/studio/01_grad_card_royal.webp" alt="كارت تخرج ملكي فاخر" draggable="false"></article>' },
        { name: '٢. كارت تخرج زمردي', html: '<article class="rbs-doc rbs-img-pg"><img src="samples/studio/02_grad_card_editorial.webp" alt="كارت تخرج عصري زمردي" loading="lazy" draggable="false"></article>' },
        { name: '٣. سيرة ذاتية عربي', html: '<article class="rbs-doc rbs-img-pg"><img src="samples/studio/04_cv_arabic_showcase.webp" alt="نموذج CV عربي تنفيذي" loading="lazy" draggable="false"></article>' },
        { name: '٤. سيرة ذاتية ATS', html: '<article class="rbs-doc rbs-img-pg"><img src="samples/studio/03_cv_english_showcase.webp" alt="نموذج CV إنكليزي ATS" loading="lazy" draggable="false"></article>' },
      ],
    },
    {
      id: 'logo_kit',
      cat: 'logo',
      shortTitle: 'تصميم لوكو وهوية',
      shortSub: 'نموذجين: سكون + آفاق',
      typeLabel: 'شعارات وهوية · نموذجين',
      accent: '#C99D52',
      title: 'نماذج تصميم اللوكوات والهوية البصرية',
      subtitle: 'هوية مقهى سُكون الفاخرة + هوية آفاق العصرية',
      highlights: 'شعار متجهي SVG + بطاقة عمل + لوحة ألوان + نسخة PNG شفافة 2048×2048',
      thumbBg: 'linear-gradient(145deg,#130F0C,#3B2A18)',
      thumbSub: 'استوديو تصميم اللوكوات · دقة عالمية',
      coverImg: 'samples/studio/05_logo_sukoon_identity.webp',
      artBg: '#130F0C',
      artSvg: coverThumb('samples/studio/05_logo_sukoon_identity.webp', 'نموذج لوكو سكون'),
      ctaLabel: 'صمّم لوكو لمشروعك الآن ‹',
      ctaAction: 'open_logo',
      pages: [
        { name: '١. هوية سُكون (مقهى)', html: '<article class="rbs-doc rbs-img-pg"><img src="samples/studio/05_logo_sukoon_identity.webp" alt="نموذج لوكو وهوية سكون" draggable="false"></article>' },
        { name: '٢. هوية آفاق (عصري)', html: '<article class="rbs-doc rbs-img-pg"><img src="samples/studio/06_logo_afaq_identity.webp" alt="نموذج لوكو وهوية آفاق" loading="lazy" draggable="false"></article>' },
      ],
    },
  ];

  /* ==========================================================================
   * 2. FULL-SCREEN INTERACTIVE READER ENGINE (Fixed non-shrinking horizontal tabs!)
   * ========================================================================== */
  let curFile = null, curPg = 0, viewMode = 'single', zoom = 1, touchX = 0, onCtaCb = null;

  function ensureStyles() {
    if (document.getElementById('rbs-styles')) return;
    const st = document.createElement('style');
    st.id = 'rbs-styles';
    st.textContent = `
      .rbs-ovl{position:fixed;inset:0;z-index:200;background:var(--paper,#EEF2F7);color:var(--ink,#0F172A);display:none;flex-direction:column;direction:rtl;font-family:'Tajawal',system-ui,sans-serif}
      .rbs-ovl.open{display:flex}
      .rbs-top{background:#131E3A;color:#fff;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid rgba(255,255,255,.12);flex-shrink:0}
      .rbs-back{border:0;background:rgba(255,255,255,.15);color:#fff;border-radius:10px;padding:7px 12px;font-family:'Cairo',sans-serif;font-weight:800;font-size:12.5px;cursor:pointer;white-space:nowrap;flex:none}
      .rbs-tb{background:var(--card,#fff);border-bottom:1px solid var(--line,#E2E8F0);padding:8px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;flex-shrink:0}
      .rbs-strip{background:var(--card,#fff);border-bottom:1px solid var(--line,#E2E8F0);padding:8px 14px;display:flex;align-items:center;gap:8px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;flex-shrink:0}
      .rbs-strip::-webkit-scrollbar{display:none}
      .rbs-strip .rbs-btn,.rbs-strip .rbs-chip{flex:0 0 auto;min-width:max-content}
      .rbs-canvas{flex:1;overflow:auto;padding:16px 14px 36px;-webkit-overflow-scrolling:touch}
      .rbs-zw{transform-origin:top center;transition:transform .15s ease;margin:0 auto}
      .rbs-bot{background:var(--card,#fff);border-top:1px solid var(--line,#E2E8F0);padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-shrink:0}
      .rbs-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;border-radius:10px;font-family:'Cairo',sans-serif;font-size:12px;font-weight:700;padding:6px 12px;border:1px solid var(--line,#CBD5E1);background:var(--card,#fff);color:var(--ink,#0F172A);cursor:pointer;white-space:nowrap;flex-shrink:0}
      .rbs-btn.on{background:#16223F;color:#fff;border-color:#16223F}
      .rbs-btn.acc{background:#F0B429;color:#0F172A;border-color:#F0B429;font-weight:800}
      .rbs-btn:disabled{opacity:.4;cursor:not-allowed}
      .rbs-chip{flex:0 0 auto;min-width:max-content;font-family:'Cairo',sans-serif;font-size:12px;font-weight:700;padding:5px 12px;border-radius:999px;border:1px solid var(--line,#CBD5E1);background:var(--paper,#F8FAFC);color:var(--ink,#0F172A);cursor:pointer;white-space:nowrap}
      .rbs-chip.on{background:#108A78;color:#fff;border-color:#108A78}
      .rbs-doc{background:#fff;color:#0F172A;border-radius:14px;box-shadow:0 14px 36px -12px rgba(2,6,23,.24),0 0 0 1px rgba(15,23,42,.08);overflow:hidden;width:100%;max-width:560px;margin:0 auto;user-select:text;-webkit-user-select:text}
      .rbs-img-pg{padding:0;max-width:640px;background:#fff}
      .rbs-img-pg img{display:block;width:100%;height:auto;border-radius:12px}

      /* Support Modal */
      .sup-ovl{position:fixed;inset:0;z-index:210;background:rgba(9,14,28,.64);backdrop-filter:blur(6px);display:none;align-items:flex-end;justify-content:center;padding:0;direction:rtl;font-family:'Tajawal',system-ui,sans-serif}
      .sup-ovl.open{display:flex}
      @media(min-width:640px){.sup-ovl{align-items:center;padding:16px}}
      .sup-box{width:100%;max-width:500px;max-height:90vh;overflow-y:auto;background:var(--card,#fff);color:var(--ink,#0F172A);border-radius:24px 24px 0 0;padding:16px 18px 22px;box-shadow:0 -12px 40px rgba(0,0,0,.35)}
      @media(min-width:640px){.sup-box{border-radius:24px}}
      .sup-bar{width:40px;height:4px;border-radius:999px;background:var(--line,#CBD5E1);margin:0 auto 12px}
      .sup-guar{background:linear-gradient(135deg,#E6F6F3,#F0FDF9);border:1.5px solid #99E2D4;color:#0A4D43;border-radius:14px;padding:12px 14px;font-size:13px;line-height:1.7;margin:10px 0 14px}
      html[data-theme="dark"] .sup-guar{background:rgba(16,138,120,.16);border-color:rgba(29,192,167,.4);color:#CCFBF1}
      .sup-card{border:1.5px solid var(--line,#E2E8F0);border-radius:14px;padding:12px 14px;margin-bottom:10px;background:var(--paper,#FAF6EE)}
      .sup-card h4{font-family:'Cairo',sans-serif;font-size:14.5px;margin:0 0 4px;color:var(--navy,#16223F)}
      html[data-theme="dark"] .sup-card h4{color:#F8FAFC}
      .sup-card p{margin:0 0 9px;font-size:12.5px;color:var(--mut,#5B6475);line-height:1.6}
      .sup-in{width:100%;border:1.5px solid var(--line,#CBD5E1);border-radius:10px;padding:9px 11px;font:inherit;font-size:14px;background:var(--card,#fff);color:var(--ink,#0F172A);margin-bottom:8px}
    `;
    document.head.appendChild(st);
  }

  function ensureReaderDOM() {
    ensureStyles();
    let el = document.getElementById('rbsReader');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rbsReader';
    el.className = 'rbs-ovl';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `
      <div class="rbs-top">
        <button class="rbs-back" id="rbSmpClose">→ رجوع</button>
        <div style="min-width:0;flex:1;text-align:center">
          <div id="rbsTitle" style="font-family:'Cairo',sans-serif;font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>
          <div id="rbsSub" style="font-size:11.5px;color:#F7CE68;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>
        </div>
        <div id="rbsCnt" style="font-size:12px;font-weight:800;padding:4px 9px;border-radius:8px;background:rgba(16,138,120,.35);color:#A7F3D0;white-space:nowrap;flex:none"></div>
      </div>
      <div class="rbs-tb">
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="rbs-btn on" id="rbsMSingle">صفحة بصفحة</button>
          <button class="rbs-btn" id="rbsMScroll">كل الصفحات (تمرير حر)</button>
        </div>
        <div style="display:flex;align-items:center;gap:5px">
          <button class="rbs-btn" id="rbsZOut" aria-label="تصغير">−</button>
          <span id="rbsZVal" style="font-size:12px;font-weight:800;min-width:38px;text-align:center">100%</span>
          <button class="rbs-btn" id="rbsZIn" aria-label="تكبير">+</button>
          <button class="rbs-btn" id="rbsZRst">ضبط</button>
        </div>
      </div>
      <div class="rbs-strip" id="rbsFileSwitch"></div>
      <div class="rbs-strip" id="rbsPgStrip" style="background:var(--paper,#F8FAFC)"></div>
      <div class="rbs-canvas" id="rbsCanvas"><div class="rbs-zw" id="rbsZW"></div></div>
      <div class="rbs-bot" id="rbsBot">
        <button class="rbs-btn" id="rbsPrev">→ السابق</button>
        <button class="rbs-btn acc" id="rbsCta" style="flex:1;max-width:240px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></button>
        <button class="rbs-btn on" id="rbsNext">التالي ←</button>
      </div>`;
    document.body.appendChild(el);

    el.querySelector('#rbSmpClose').onclick = closeReader;
    el.querySelector('#rbsMSingle').onclick = () => { viewMode = 'single'; renderReader(); };
    el.querySelector('#rbsMScroll').onclick = () => { viewMode = 'scroll'; renderReader(); };
    el.querySelector('#rbsZOut').onclick = () => { zoom = Math.max(0.75, +(zoom - 0.15).toFixed(2)); applyZoom(); };
    el.querySelector('#rbsZIn').onclick = () => { zoom = Math.min(2.0, +(zoom + 0.2).toFixed(2)); applyZoom(); };
    el.querySelector('#rbsZRst').onclick = () => { zoom = 1; applyZoom(); };
    el.querySelector('#rbsPrev').onclick = () => stepPg(-1);
    el.querySelector('#rbsNext').onclick = () => stepPg(1);
    el.querySelector('#rbsCta').onclick = () => {
      const f = curFile;
      closeReader();
      if (typeof onCtaCb === 'function') onCtaCb(f);
    };

    const cv = el.querySelector('#rbsCanvas');
    cv.addEventListener('touchstart', (e) => { if (e.touches.length === 1) touchX = e.touches[0].clientX; }, { passive: true });
    cv.addEventListener('touchend', (e) => {
      if (viewMode !== 'single' || !curFile || zoom > 1.05) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 55) stepPg(dx > 0 ? 1 : -1);
    }, { passive: true });

    document.addEventListener('keydown', (e) => {
      if (!el.classList.contains('open')) return;
      if (e.key === 'Escape') closeReader();
      if (viewMode === 'single') {
        if (e.key === 'ArrowLeft') stepPg(1);
        if (e.key === 'ArrowRight') stepPg(-1);
      }
    });
    return el;
  }

  function applyZoom() {
    const zw = document.getElementById('rbsZW');
    if (zw) zw.style.transform = `scale(${zoom})`;
    const zv = document.getElementById('rbsZVal');
    if (zv) zv.textContent = Math.round(zoom * 100) + '%';
  }

  function stepPg(dir) {
    if (!curFile) return;
    const n = curPg + dir;
    if (n >= 0 && n < curFile.pages.length) {
      curPg = n;
      renderReader();
      const cv = document.getElementById('rbsCanvas');
      if (cv) cv.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function renderReader() {
    if (!curFile) return;
    const el = ensureReaderDOM();
    el.querySelector('#rbsTitle').textContent = curFile.title;
    el.querySelector('#rbsSub').textContent = curFile.subtitle;
    el.querySelector('#rbsCnt').textContent = `${curPg + 1} / ${curFile.pages.length}`;
    el.querySelector('#rbsMSingle').classList.toggle('on', viewMode === 'single');
    el.querySelector('#rbsMScroll').classList.toggle('on', viewMode === 'scroll');

    const fs = el.querySelector('#rbsFileSwitch');
    fs.innerHTML = FILES.map((f) => `<button class="rbs-btn ${f.id === curFile.id ? 'on' : ''}" data-fid="${f.id}">${esc(f.shortTitle)}</button>`).join('');
    fs.querySelectorAll('button').forEach((b) => {
      b.onclick = () => { curFile = FILES.find((x) => x.id === b.dataset.fid) || FILES[0]; curPg = 0; zoom = 1; renderReader(); };
    });
    const af = fs.querySelector('.on');
    if (af) af.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });

    const ps = el.querySelector('#rbsPgStrip');
    ps.innerHTML = curFile.pages.map((p, i) => `<button class="rbs-chip ${i === curPg ? 'on' : ''}" data-pi="${i}">${esc(p.name)}</button>`).join('');
    ps.querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        curPg = +b.dataset.pi;
        if (viewMode === 'scroll') {
          const target = document.getElementById('rbs-spg-' + curPg);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          ps.querySelectorAll('button').forEach((x, xi) => x.classList.toggle('on', xi === curPg));
          el.querySelector('#rbsCnt').textContent = `${curPg + 1} / ${curFile.pages.length}`;
        } else {
          renderReader();
          el.querySelector('#rbsCanvas').scrollTo({ top: 0, behavior: 'smooth' });
        }
      };
    });
    const ap = ps.querySelector('.on');
    if (ap) ap.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });

    const zw = el.querySelector('#rbsZW');
    const prev = el.querySelector('#rbsPrev');
    const next = el.querySelector('#rbsNext');
    const cta = el.querySelector('#rbsCta');
    cta.textContent = curFile.ctaLabel || 'ابدأ الآن ‹';

    if (viewMode === 'scroll') {
      prev.style.display = 'none';
      next.style.display = 'none';
      zw.innerHTML = `<div style="display:grid;gap:22px">${curFile.pages.map((p, i) => `
        <div id="rbs-spg-${i}">
          <div style="font-size:12px;font-weight:800;text-align:center;color:var(--mut,#64748B);margin-bottom:7px">${esc(p.name)} (${i + 1} من ${curFile.pages.length})</div>
          ${p.html}
        </div>`).join('')}</div>`;
    } else {
      prev.style.display = '';
      next.style.display = '';
      prev.disabled = curPg === 0;
      next.disabled = curPg === curFile.pages.length - 1;
      zw.innerHTML = curFile.pages[curPg].html;
    }
    applyZoom();
  }

  function openReader(fileId, opts) {
    curFile = FILES.find((f) => f.id === fileId) || FILES[0];
    curPg = 0;
    zoom = 1;
    viewMode = (opts && opts.mode) || 'single';
    onCtaCb = (opts && opts.onCta) || null;
    const el = ensureReaderDOM();
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
    renderReader();
  }

  function closeReader() {
    const el = document.getElementById('rbsReader');
    if (el) el.classList.remove('open');
    document.body.style.overflow = '';
  }

  /* ==========================================================================
   * 3. CUSTOMER SUPPORT & REVISION GUARANTEE MODAL (RBSupport)
   * ========================================================================== */
  function openSupport(opts) {
    opts = opts || {};
    ensureStyles();
    let ov = document.getElementById('rbSupOvl');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'rbSupOvl';
      ov.className = 'sup-ovl';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      document.body.appendChild(ov);
    }

    const RB = window.RB || {};
    const me = RB.me || {};
    const acc = me.account || {};
    const pay = me.payment || {};
    const wa = (pay.contact_whatsapp ? String(pay.contact_whatsapp).replace(/\D/g, '') : '') || '9647890131000';
    const tg = (pay.contact_telegram ? String(pay.contact_telegram).replace(/^@/, '').replace(/[^\w]/g, '') : '') || 'ratti_bli';
    const tgCh = 'https://t.me/ratt_bli';
    const reportTitle = opts.title || '';
    const loggedIn = !!(acc && acc.username && RB.api);

    const buildMsg = (issue, note) => {
      const lines = ['السلام عليكم، أحتاج مساعدة بخصوص رتّبلي:'];
      if (acc.username) lines.push('• الحساب: ' + acc.username + (acc.name ? ' (' + acc.name + ')' : ''));
      if (reportTitle) lines.push('• الملف: ' + reportTitle);
      if (issue) lines.push('• نوع الطلب: ' + issue);
      if (note) lines.push('• التفاصيل: ' + note);
      return lines.join('\n');
    };

    ov.innerHTML = `<div class="sup-box">
      <div class="sup-bar"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
        <h3 style="font-family:'Cairo',sans-serif;font-size:17px;margin:0">ما عجبك شي؟ اطلب تعديل أو تواصل ويانا</h3>
        <button id="rbSupClose" class="rbs-btn" aria-label="إغلاق">✕</button>
      </div>
      <div class="sup-guar">
        <b>🛡️ ضمان رتّبلي:</b> تعديل مجاني إذا ما عجبك التنسيق أو الترتيب — وإذا صار خلل تقني من الأداة، رصيدك يرجعلك بالكامل.
      </div>

      ${opts.canSelfEdit ? `
      <div class="sup-card">
        <h4>١. عدّل بنفسك مجاناً داخل الأداة</h4>
        <p>تكدر تغيّر التصميم من بين 46 قالباً، أو تطوّل وتعدّل أي فصل، أو تبدّل الصور بدون أي خصم إضافي من رصيدك.</p>
        <button class="rbs-btn on" id="supSelfEdit" style="width:100%;padding:9px">عدّل التصميم أو الفقرات الآن ‹</button>
      </div>` : ''}

      <div class="sup-card">
        <h4>${opts.canSelfEdit ? '٢.' : '١.'} تواصل مباشر برسالة جاهزة (واتساب / تيليجرام)</h4>
        <p>اضغط القناة المناسبة وراح تنفتح المحادثة برسالة جاهزة بيها اسم حسابك وعنوان الملف تلقائياً — رقم التواصل: <b dir="ltr">07890131000</b></p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a id="supWaBtn" class="rbs-btn on" style="flex:1;min-width:130px;background:#128C7E;border-color:#128C7E;text-decoration:none" target="_blank" rel="noopener">💬 واتساب الدعم</a>
          <a id="supTgBtn" class="rbs-btn on" style="flex:1;min-width:130px;background:#229ED9;border-color:#229ED9;text-decoration:none" target="_blank" rel="noopener">✈️ تيليجرام @ratti_bli</a>
          <a href="https://chat.whatsapp.com/CIgicWRfJDU1MOkK2PzKMM?s=cl&p=a&iam=2" class="rbs-btn" style="flex:1;min-width:140px;text-decoration:none;justify-content:center" target="_blank" rel="noopener">💬 قناة الواتساب للتحديثات</a>
          <a href="${tgCh}" class="rbs-btn" style="flex:1;min-width:140px;text-decoration:none;justify-content:center" target="_blank" rel="noopener">📢 قناة تيليجرام للتحديثات</a>
        </div>
      </div>

      <div class="sup-card" style="margin-bottom:0">
        <h4>${opts.canSelfEdit ? '٣.' : '٢.'} ${loggedIn ? 'تبليغ أو طلب تعديل فوري للإدارة' : 'تواصل سريع مع الإدارة'}</h4>
        ${loggedIn ? `
        <p>اكتب ملاحظتك بسطرين وراح توصل فوراً إلى لوحة الإدارة مع تفاصيل ملفك.</p>
        <form id="supForm">
          <select name="issue" id="supIssue" class="sup-in">
            <option value="طلب تعديل تنسيق أو تصميم">طلب تعديل تنسيق أو تصميم</option>
            <option value="مشكلة في التقرير أو المصادر">مشكلة في التقرير أو المصادر</option>
            <option value="مشكلة بالتحميل أو PDF/Word">مشكلة بالتحميل أو PDF / Word</option>
            <option value="مشكلة بالرصيد أو الدفع">مشكلة بالرصيد أو الدفع</option>
            <option value="استفسار أو اقتراح">استفسار أو اقتراح</option>
          </select>
          <textarea name="note" id="supNote" class="sup-in" rows="3" maxlength="400" required placeholder="اشرح شنو الي ما عجبك أو المشكلة الي واجهتك…"></textarea>
          <button type="submit" class="rbs-btn acc" id="supSubmit" style="width:100%;padding:10px;font-size:14px">إرسال للإدارة الآن</button>
        </form>` : `
        <p>سجّل دخولك بحسابك حتى ترسل تذكرة دعم أو طلب تعديل مباشر يوصلك جوابه بأسرع وقت.</p>
        <a href="index.html?login=1" class="rbs-btn acc" style="width:100%;padding:10px;text-decoration:none">سجّل دخولك وأرسل طلبك ‹</a>`}
      </div>
    </div>`;

    const closeSup = () => ov.classList.remove('open');
    ov.classList.add('open');
    ov.onclick = (e) => { if (e.target === ov) closeSup(); };
    ov.querySelector('#rbSupClose').onclick = closeSup;

    const se = ov.querySelector('#supSelfEdit');
    if (se) se.onclick = () => { closeSup(); if (typeof opts.onSelfEdit === 'function') opts.onSelfEdit(); };

    const syncLinks = () => {
      const issue = (ov.querySelector('#supIssue') || {}).value || 'طلب تعديل أو مساعدة';
      const note = (ov.querySelector('#supNote') || {}).value || '';
      const txt = encodeURIComponent(buildMsg(issue, note));
      const wb = ov.querySelector('#supWaBtn');
      const tb = ov.querySelector('#supTgBtn');
      if (wb && wa) wb.href = `https://wa.me/${wa}?text=${txt}`;
      if (tb && tg) tb.href = `https://t.me/${tg}?text=${txt}`;
    };
    syncLinks();

    const issEl = ov.querySelector('#supIssue');
    const noteEl = ov.querySelector('#supNote');
    if (issEl) issEl.onchange = syncLinks;
    if (noteEl) noteEl.oninput = syncLinks;

    const fm = ov.querySelector('#supForm');
    if (fm) fm.onsubmit = async (ev) => {
      ev.preventDefault();
      const btn = ov.querySelector('#supSubmit');
      btn.disabled = true;
      btn.textContent = 'جاري الإرسال…';
      try {
        const issue = issEl.value;
        const note = noteEl.value.trim();
        const d = await RB.api('request', {
          kind: 'help',
          amount_iqd: 0,
          method: issue,
          ref: reportTitle ? reportTitle.slice(0, 60) : 'تطبيق رتّبلي',
          note: note.slice(0, 300),
        });
        if (!d || !d.ok) throw new Error((d && d.message) || 'ما انرسل التبليغ.');
        closeSup();
        if (RB.toast) RB.toast('وصلنا طلبك! راح نراجعه ونتواصل وياك بأقرب وقت.');
        else alert('وصلنا طلبك! راح نراجعه ونتواصل وياك بأقرب وقت.');
      } catch (e) {
        if (RB.toast) RB.toast((e && e.message) || 'ما انرسل الطلب، تأكد من النت وجرّب.');
        else alert((e && e.message) || 'ما انرسل الطلب، تأكد من النت وجرّب.');
      } finally {
        btn.disabled = false;
        btn.textContent = 'إرسال للإدارة الآن';
      }
    };
  }

  window.RBSamples = { FILES, open: openReader, close: closeReader };
  window.RBSupport = { open: openSupport };
})();
