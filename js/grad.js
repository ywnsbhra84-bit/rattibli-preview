/* رتّبلي — Graduation Services Studio (خدمات الخريجين):
   1) Graduate CV: 10 handcrafted templates (Arabic/English, real selectable PDF + styled Word .docx)
   2) Scientific Poster A0: 4 academic layouts (auto-import from saved reports, high-res print PDF)
   3) Graduation Speech: 4 formal frames (AI generator + styled real PDF + Word .docx)
   4) Graduation Party Card / Photo Frame: 12 luxury & feminine designs + 3 sizes (4:5, 9:16 Story, 1:1 Square, HD PNG + PDF)
   16 curated palettes across Royal, Feminine/Pastel, and Modern categories. */
(function () {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hexNoHash = (h) => String(h || '#1E2A4A').replace('#', '').toUpperCase();
  const LS = 'rattibli-grad-v1';

  const PAL_CATS = [
    { id: 'all', name: 'الكل (16)' },
    { id: 'royal', name: '👑 رسمي وملكي' },
    { id: 'fem', name: '🌸 بناتي وناعم' },
    { id: 'modern', name: '✨ عصري وتخصصي' },
  ];

  const PALETTES = [
    // Royal & Formal
    { id: 'navy', cat: 'royal', name: 'كحلي رتّبلي', p: '#1E2A4A', p2: '#0E172E', a: '#14937F', s: '#F6B93B', bg: '#FAF6EE', soft: '#EEF3F9' },
    { id: 'obsidian', cat: 'royal', name: 'أسود وذهبي', p: '#171922', p2: '#090B10', a: '#B8892E', s: '#F2CA6B', bg: '#FAF7F0', soft: '#F3EFE6' },
    { id: 'burgundy', cat: 'royal', name: 'عنّابي ملكي', p: '#5C1A2A', p2: '#360C17', a: '#962E49', s: '#EBB94E', bg: '#FDF7F8', soft: '#F9ECEF' },
    { id: 'emerald', cat: 'royal', name: 'زمردي فاخر', p: '#0F4C45', p2: '#072C28', a: '#15937F', s: '#EBB949', bg: '#F3FAF8', soft: '#E6F4F1' },
    { id: 'royal', cat: 'royal', name: 'أزرق ملكي', p: '#1A3B6E', p2: '#0D2142', a: '#2D6EB5', s: '#F2C14E', bg: '#F4F8FD', soft: '#E8F0FA' },
    { id: 'slate', cat: 'royal', name: 'رمادي رسمي', p: '#24303F', p2: '#131B24', a: '#3D5A80', s: '#D4A34A', bg: '#F7F8FA', soft: '#ECEFF4' },
    // Feminine & Soft Pastel
    { id: 'blush', cat: 'fem', name: 'وردي باستيل', p: '#A84468', p2: '#6E2340', a: '#D9789B', s: '#F0C47F', bg: '#FFF7FA', soft: '#FCECF2' },
    { id: 'rosegold', cat: 'fem', name: 'روز گولد', p: '#8D4E52', p2: '#5B2D30', a: '#C48184', s: '#E8BE82', bg: '#FDF8F6', soft: '#F8ECE8' },
    { id: 'lavender', cat: 'fem', name: 'لافندر حالم', p: '#5D4485', p2: '#362354', a: '#8F6FBE', s: '#ECC67A', bg: '#F9F6FE', soft: '#EFE9FA' },
    { id: 'peach', cat: 'fem', name: 'خوخي كريمي', p: '#9B533D', p2: '#633020', a: '#D68466', s: '#F0C274', bg: '#FFF9F5', soft: '#FBEFE8' },
    { id: 'mint', cat: 'fem', name: 'نعناع ناعم', p: '#2B6E64', p2: '#17423B', a: '#56A899', s: '#E8BC6B', bg: '#F2FBF9', soft: '#E5F5F1' },
    { id: 'mauve', cat: 'fem', name: 'موف أنيق', p: '#6D3A5E', p2: '#421E37', a: '#A46090', s: '#ECC37F', bg: '#FCF6FA', soft: '#F5E9F1' },
    // Modern & Specialty
    { id: 'teal', cat: 'modern', name: 'طبي تركوازي', p: '#0D5C75', p2: '#073848', a: '#1992B3', s: '#EBB74F', bg: '#F2FAFC', soft: '#E4F3F7' },
    { id: 'olive', cat: 'modern', name: 'زيتوني دافئ', p: '#3E512F', p2: '#23301A', a: '#6B854E', s: '#E4B550', bg: '#F8FAF4', soft: '#EEF3E7' },
    { id: 'bronze', cat: 'modern', name: 'برونزي فخم', p: '#5C3C2D', p2: '#362016', a: '#9A6648', s: '#EAB95A', bg: '#FBF8F4', soft: '#F3ECE4' },
    { id: 'midnight', cat: 'modern', name: 'بنفسجي ليلي', p: '#2E2252', p2: '#17102E', a: '#6D4BB8', s: '#F4C554', bg: '#F7F5FD', soft: '#ECE7FA' },
  ];

  const CV_STYLES = [
    { id: 'classic', name: 'كلاسيكي عصري', sub: 'ترويسة + عمود جانبي' },
    { id: 'sidebar', name: 'شريط جانبي داكن', sub: 'تصميم أوروبي حديث' },
    { id: 'ats', name: 'ATS للشركات', sub: 'عمود واحد رسمي للـ HR' },
    { id: 'minimal', name: 'مينيمال أنيق', sub: 'أبيض نظيف وخطوط رفيعة' },
    { id: 'fem', name: 'ناعم للخريجات 🌸', sub: 'قوس ناعم وزخرفة أنيقة' },
    { id: 'exec', name: 'تنفيذي فاخر', sub: 'توسيط ملكي بإطار ذهبي' },
    { id: 'timeline', name: 'خط زمني حديث', sub: 'نقاط زمنية للخبرات' },
    { id: 'bento', name: 'بطاقات عصرية', sub: 'بطاقات منظمة ومريحة' },
    { id: 'tech', name: 'برمجي / هندسي', sub: 'واجهة تقنية داكنة' },
    { id: 'academic', name: 'أكاديمي (دراسات)', sub: 'للمنح والماجستير' },
  ];

  const CARD_STYLES = [
    { id: 'royal_dark', name: 'ملكي داكن وذهبي', sub: 'إطار مزدوج فاخر' },
    { id: 'pearl_floral', name: 'لؤلؤي للخريجات 🌸', sub: 'زهور ناعمة وإطار لؤلؤي' },
    { id: 'gold_arch', name: 'قوس التخرج الفاخر', sub: 'بوابة ذهبية معمارية' },
    { id: 'marble_gold', name: 'رخامي وذهبي', sub: 'فاتح راقي بخطوط ذهبية' },
    { id: 'photo_frame', name: 'فريم صورة كبير', sub: 'إبراز صورة الخريج' },
    { id: 'confetti', name: 'احتفالي بالنجوم ✨', sub: 'بطاقة عائمة ونجوم' },
    { id: 'split_royal', name: 'ثنائي ملكي', sub: 'تاج علوي + دعوة كريمية' },
    { id: 'andalus', name: 'أندلسي وزخرفي', sub: 'زخرفة هندسية فخمة' },
    { id: 'lavender_glow', name: 'حالم وناعم 💜', sub: 'تدرج باستيل وإطار رقيق' },
    { id: 'vip_ticket', name: 'تذكرة دعوة VIP', sub: 'دعوة خاصة بشكل تذكرة' },
    { id: 'polaroid', name: 'فريم تذكار التخرج', sub: 'إطار صورة تذكاري' },
    { id: 'spotlight', name: 'أضواء المسرح', sub: 'داكن عصري بهالة ذهبية' },
  ];

  const CARD_SIZES = [
    { id: 'envelope', name: '✉️ ظرف مستطيل (18×10 سم)', w: 960, h: 540, wide: true },
    { id: 'invite', name: '💌 دعوة أفقي A6 (15×10 سم)', w: 900, h: 600, wide: true },
    { id: 'mini_card', name: '🏷️ كارت صغير (12×7.5 سم)', w: 840, h: 525, wide: true },
    { id: 'post', name: 'عمودي 4:5 (انستا/واتساب)', w: 760, h: 950 },
    { id: 'story', name: 'ستوري 9:16', w: 720, h: 1200 },
    { id: 'square', name: 'مربع 1:1', w: 820, h: 820 },
  ];

  const POSTER_STYLES = [
    { id: 'grid', name: 'شبكة كلاسيكية', sub: '5 صناديق متوازنة' },
    { id: 'columns', name: 'عمودان عريضان', sub: 'تنظيم أكاديمي واضح' },
    { id: 'modern', name: 'بطاقات جانبية', sub: 'أشرطة ملونة عصرية' },
    { id: 'framed', name: 'إطار مؤتمرات', sub: 'رسمي بإطار مزدوج' },
  ];

  const SPEECH_STYLES = [
    { id: 'classic', name: 'إطار مزدوج ملكي', sub: 'رسمي متوازن' },
    { id: 'banner', name: 'ترويسة علوية', sub: 'شريط عنوان فخم' },
    { id: 'floral', name: 'زخرفة ناعمة 🌸', sub: 'إطار رقيق للخريجات' },
    { id: 'minimal', name: 'أنيق وبسيط', sub: 'خطوط هادئة للقراءة' },
  ];

  function ensureUIStyles() {
    if (document.getElementById('grad-ui-css')) return;
    const st = document.createElement('style');
    st.id = 'grad-ui-css';
    st.textContent = `
      .g-tpls{display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:8px;margin-top:8px}
      .g-tpl{border:2px solid var(--line);border-radius:12px;background:#fff;padding:7px 6px 8px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;transition:border-color .15s,box-shadow .15s,transform .12s;font-family:'Cairo',sans-serif}
      .g-tpl:active{transform:scale(.98)}
      .g-tpl.on{border-color:var(--navy);box-shadow:0 0 0 3px var(--yel);background:#FFFDF7}
      .g-tpl .gt-svg{width:100%;max-width:74px;aspect-ratio:3/4;border-radius:6px;overflow:hidden;border:1px solid #E5E0D5;background:#fff;display:block}
      .g-tpl .gt-n{font-size:12px;font-weight:800;color:var(--ink);line-height:1.25}
      .g-tpl .gt-s{font-size:10.5px;font-weight:500;color:#64748B;line-height:1.2}
      .g-pv-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}
      .g-pv-badge{font-size:12px;font-weight:700;color:#1E2A4A;background:#FAF6EE;border:1px solid #E3DCCB;padding:3px 10px;border-radius:20px}
      .g-rm-btn{border:1px solid #E5B4BC;background:#FFF5F7;color:#9B1C31;border-radius:8px;padding:4px 10px;font-size:12px;font-weight:700;cursor:pointer;margin-top:6px;font-family:'Cairo',sans-serif}
      .g-pv-box{display:flex;justify-content:center;align-items:flex-start;padding:4px 0}
      .g-pv-frame{position:relative;overflow:hidden;box-shadow:0 6px 24px rgba(15,23,42,.18);border-radius:8px;background:#fff;direction:ltr}
    `;
    document.head.appendChild(st);
  }

  function loadData() {
    try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; }
  }
  function saveData(d) {
    try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) { /* ignore */ }
  }

  function defaultState() {
    const d = loadData();
    return {
      tab: d.tab || 'cv',
      pal: d.pal || 'navy',
      palCat: d.palCat || 'all',
      cv: Object.assign({
        style: 'classic',
        lang: 'ar', name: '', role: 'خريج علوم الكيمياء', phone: '', email: '', city: 'العراق',
        summary: 'خريج جامعي طموح أمتلك أساساً أكاديمياً قوياً ومهارات عملية في البحث والتحليل والعمل الجماعي، أسعى للمساهمة في بيئة عمل احترافية.',
        education: 'بكالوريوس في التخصص — الجامعة (2022–2026)',
        experience: '• تدريب صيفي في المختبرات التخصصية\n• إعداد وتقديم بحث تخرج تطبيقي',
        skills: 'البحث العلمي، Microsoft Office، التحليل والكتابة الأكاديمية، العمل الجماعي، إدارة الوقت',
        langs: 'العربية (اللغة الأم) · الإنكليزية (جيد جداً)',
        certs: '• شهادة مشاركة في ندوة علمية تخصصية\n• دورة مهارات الحاسوب والتطبيقات المكتبية',
        photo: '',
      }, d.cv || {}),
      poster: Object.assign({
        style: 'grid',
        title: 'عنوان مشروع أو بحث التخرج',
        uni: 'الجامعة · الكلية · القسم',
        authors: 'إعداد الطلبة: ...',
        sup: 'بإشراف: ...',
        intro: 'تتناول هذه الدراسة موضوعاً علمياً مهماً وتهدف إلى إيجاد حلول عملية دقيقة.',
        method: 'اعتمد البحث على المنهج العلمي التحليلي وجمع البيانات الميدانية والمختبرية.',
        results: '• أظهرت النتائج تحسناً واضحاً بنسبة عالية.\n• توافقت النتائج العملية مع الإطار النظري.\n• تم التحقق من دقة القياسات.',
        conclusion: 'يوصي البحث بتوسيع نطاق التطبيق العملي وإجراء دراسات مستقبلية مكملة.',
        refs: '[1] المرجع الأول، السنة.\n[2] المرجع الثاني، السنة.',
        qr: '',
      }, d.poster || {}),
      speech: Object.assign({
        style: 'classic',
        kind: 'دفعة', uni: 'جامعة الأنبار', college: 'كلية العلوم', name: '', year: '2026',
        text: 'بسم الله الرحمن الرحيم\nالسادة الأساتذة الأكارم، أهلي وأحبتي، زملائي الخريجين...\n\nنقف اليوم في لحظة حلمنا بها طويلاً، لحظة نحصد فيها ثمرة سنوات من السهر والتعب والإصرار. شكراً لكل أستاذٍ أنار لنا الطريق بعلمه، وشكراً لعائلاتنا التي كانت السند الأول في كل خطوة.\n\nاليوم لا نغلق كتاب التعلم، بل نفتح فصلاً جديداً نخدم به بلدنا ومجتمعنا بكل فخر وإخلاص. مبارك لنا جميعاً هذا التخرج!',
      }, d.speech || {}),
      card: Object.assign({
        style: 'royal_dark',
        size: 'post',
        headline: 'دعوة لحضور حفلة التخرج',
        name: 'اسم الخريج',
        sub: 'كلية العلوم · دفعة 2026',
        date: 'الخميس · الساعة 4:00 عصراً',
        place: 'قاعة الاحتفالات الكبرى',
        note: 'بحضوركم تكتمل فرحتنا',
        photo: '',
      }, d.card || {}),
      defense: Object.assign({
        title: '',
        field: 'علوم / هندسة / طب',
        abstract: '',
        qa: [
          { cat: 'أهمية البحث', q: 'ما هي الفجوة العلمية التي عالجها بحثك، ولماذا اخترت هذا الموضوع تحديداً؟', a: 'يعالج البحث مشكلة تطبيقية واقعية محددة، وقد تم اختياره لتوفر البيانات وإمكانية تقديم نتائج عملية قابلة للتطبيق.' },
          { cat: 'المنهجية', q: 'ما أبرز الصعوبات التي واجهتك أثناء جمع البيانات أو الجانب العملي وكيف تغلبت عليها؟', a: 'تمثّلت الصعوبات في دقة القياسات ومحدودية بعض المصادر، وتم تجاوزها عبر توثيق المصادر المحكّمة ومراجعة النتائج مع الأستاذ المشرف.' },
        ],
      }, d.defense || {}),
    };
  }

  function fileToDataURL(file, maxW) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          const s = Math.min(1, (maxW || 900) / Math.max(im.naturalWidth, im.naturalHeight));
          const c = document.createElement('canvas');
          c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.88));
        };
        im.onerror = rej;
        im.src = fr.result;
      };
      fr.onerror = rej;
      fr.readAsDataURL(file);
    });
  }

  const linesHTML = (txt) => esc(txt || '').replace(/\n/g, '<br>');

  /* ===================== SVG ORNAMENTS & MINI THUMBNAILS ===================== */
  function capSVG(color, size) {
    const s = size || 58;
    return `<svg width="${s}" height="${s}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:inline-block;vertical-align:middle">
      <path d="M32 10L4 23L32 36L60 23L32 10Z" fill="${color}"/>
      <path d="M15 29.5V43.5C15 47.8 22.6 52 32 52C41.4 52 49 47.8 49 43.5V29.5L32 37.8L15 29.5Z" fill="${color}" fill-opacity="0.86"/>
      <path d="M54 26V42" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="54" cy="44" r="3.4" fill="${color}"/>
    </svg>`;
  }

  function floralCornerSVG(c1, c2, flipX, flipY) {
    const sx = flipX ? -1 : 1, sy = flipY ? -1 : 1;
    return `<svg width="110" height="110" viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg" style="transform:scale(${sx},${sy});display:block">
      <path d="M8 102C10 52 40 16 102 8" stroke="${c1}" stroke-width="1.8" stroke-opacity="0.55" fill="none"/>
      <path d="M16 96C26 58 50 28 96 16" stroke="${c2}" stroke-width="1.2" stroke-opacity="0.45" fill="none"/>
      <ellipse cx="26" cy="30" rx="13" ry="6" transform="rotate(-38 26 30)" fill="${c1}" fill-opacity="0.22" stroke="${c1}" stroke-width="1"/>
      <ellipse cx="48" cy="18" rx="12" ry="5" transform="rotate(-18 48 18)" fill="${c2}" fill-opacity="0.25" stroke="${c2}" stroke-width="1"/>
      <ellipse cx="18" cy="54" rx="12" ry="5" transform="rotate(-70 18 54)" fill="${c2}" fill-opacity="0.22" stroke="${c2}" stroke-width="1"/>
      <circle cx="28" cy="28" r="5" fill="${c2}" fill-opacity="0.65"/>
      <circle cx="28" cy="28" r="2.2" fill="#fff"/>
      <circle cx="64" cy="13" r="3" fill="${c1}" fill-opacity="0.4"/>
      <circle cx="13" cy="68" r="3" fill="${c1}" fill-opacity="0.4"/>
    </svg>`;
  }

  function starCornerSVG(color) {
    return `<svg width="54" height="54" viewBox="0 0 54 54" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block">
      <path d="M6 6H34M6 6V34" stroke="${color}" stroke-width="2.5"/>
      <path d="M13 13H28M13 13V28" stroke="${color}" stroke-width="1.3" stroke-opacity="0.7"/>
      <polygon points="18,8 20.5,14.5 27,17 20.5,19.5 18,26 15.5,19.5 9,17 15.5,14.5" fill="${color}" fill-opacity="0.85"/>
    </svg>`;
  }

  function cvThumb(id, pal) {
    const p = pal.p, a = pal.a, s = pal.s, bg = pal.bg;
    let inner = '';
    if (id === 'classic') {
      inner = `<rect width="60" height="19" fill="${p}"/><rect y="18" width="60" height="2.2" fill="${s}"/><circle cx="48" cy="9.5" r="5.5" fill="#fff" opacity=".85"/><rect x="8" y="6" width="28" height="3" rx="1.5" fill="#fff"/><rect x="14" y="11" width="22" height="2" rx="1" fill="${s}"/><rect x="4" y="24" width="18" height="52" rx="3" fill="${bg}"/><rect x="26" y="26" width="29" height="3" rx="1.5" fill="${p}"/><rect x="26" y="32" width="29" height="2" rx="1" fill="#CBD5E1"/><rect x="26" y="37" width="24" height="2" rx="1" fill="#CBD5E1"/><rect x="26" y="45" width="29" height="3" rx="1.5" fill="${a}"/><rect x="26" y="51" width="28" height="2" rx="1" fill="#CBD5E1"/>`;
    } else if (id === 'sidebar') {
      inner = `<rect x="38" width="22" height="80" fill="${p}"/><circle cx="49" cy="14" r="6" fill="#fff" stroke="${s}" stroke-width="1.5"/><rect x="42" y="25" width="14" height="2" rx="1" fill="${s}"/><rect x="42" y="31" width="14" height="2" rx="1" fill="#fff" opacity=".7"/><rect x="42" y="37" width="12" height="2" rx="1" fill="#fff" opacity=".7"/><rect x="5" y="10" width="27" height="4" rx="1.5" fill="${p}"/><rect x="5" y="17" width="18" height="2" rx="1" fill="${a}"/><rect x="5" y="26" width="28" height="2.5" rx="1" fill="${p}"/><rect x="5" y="32" width="26" height="2" rx="1" fill="#CBD5E1"/><rect x="5" y="37" width="24" height="2" rx="1" fill="#CBD5E1"/><rect x="5" y="46" width="28" height="2.5" rx="1" fill="${a}"/><rect x="5" y="52" width="25" height="2" rx="1" fill="#CBD5E1"/>`;
    } else if (id === 'ats') {
      inner = `<rect x="12" y="7" width="36" height="4" rx="1.5" fill="${p}"/><rect x="18" y="13" width="24" height="2" rx="1" fill="${a}"/><line x1="6" y1="20" x2="54" y2="20" stroke="${p}" stroke-width="1.4"/><rect x="6" y="25" width="20" height="2.5" rx="1" fill="${p}"/><rect x="6" y="30" width="48" height="2" rx="1" fill="#CBD5E1"/><rect x="6" y="35" width="44" height="2" rx="1" fill="#CBD5E1"/><line x1="6" y1="42" x2="54" y2="42" stroke="#E2E8F0" stroke-width="1"/><rect x="6" y="46" width="22" height="2.5" rx="1" fill="${p}"/><rect x="6" y="51" width="48" height="2" rx="1" fill="#CBD5E1"/><rect x="6" y="56" width="42" height="2" rx="1" fill="#CBD5E1"/><rect x="6" y="64" width="15" height="5" rx="2.5" fill="${bg}" stroke="${a}" stroke-width=".8"/><rect x="24" y="64" width="15" height="5" rx="2.5" fill="${bg}" stroke="${a}" stroke-width=".8"/>`;
    } else if (id === 'minimal') {
      inner = `<rect width="60" height="4.5" fill="${p}"/><rect x="6" y="11" width="30" height="4.5" rx="1.5" fill="${p}"/><rect x="6" y="18" width="20" height="2" rx="1" fill="${a}"/><circle cx="49" cy="14" r="5" fill="${bg}" stroke="${p}" stroke-width="1.2"/><line x1="6" y1="25" x2="54" y2="25" stroke="#E2E8F0" stroke-width="1"/><rect x="6" y="30" width="16" height="2.2" rx="1" fill="${a}"/><rect x="26" y="30" width="28" height="2" rx="1" fill="#CBD5E1"/><rect x="26" y="35" width="26" height="2" rx="1" fill="#CBD5E1"/><rect x="6" y="45" width="16" height="2.2" rx="1" fill="${a}"/><rect x="26" y="45" width="28" height="2" rx="1" fill="#CBD5E1"/><rect x="26" y="50" width="24" height="2" rx="1" fill="#CBD5E1"/><rect x="6" y="60" width="16" height="2.2" rx="1" fill="${a}"/><rect x="26" y="60" width="28" height="2" rx="1" fill="#CBD5E1"/>`;
    } else if (id === 'fem') {
      inner = `<rect width="60" height="80" fill="${bg}"/><path d="M0 0H60V21Q30 31 0 21Z" fill="${p}"/><circle cx="30" cy="21" r="7.5" fill="#fff" stroke="${s}" stroke-width="1.8"/><rect x="14" y="32" width="32" height="3.2" rx="1.6" fill="${p}"/><rect x="20" y="37" width="20" height="2" rx="1" fill="${a}"/><rect x="6" y="44" width="48" height="14" rx="5" fill="#fff" stroke="${a}" stroke-width=".8"/><rect x="6" y="61" width="48" height="13" rx="5" fill="#fff" stroke="${a}" stroke-width=".8"/>`;
    } else if (id === 'exec') {
      inner = `<rect x="4" y="4" width="52" height="72" fill="#fff" stroke="${p}" stroke-width="1.2"/><rect x="7" y="7" width="46" height="66" fill="none" stroke="${s}" stroke-width=".8"/><rect x="16" y="12" width="28" height="4" rx="1.5" fill="${p}"/><rect x="21" y="18" width="18" height="2" rx="1" fill="${a}"/><rect x="11" y="24" width="38" height="9" rx="2" fill="${bg}"/><rect x="11" y="38" width="17" height="30" rx="2" fill="#F8FAFC" stroke="#E2E8F0" stroke-width=".7"/><rect x="32" y="38" width="17" height="30" rx="2" fill="#F8FAFC" stroke="#E2E8F0" stroke-width=".7"/>`;
    } else if (id === 'timeline') {
      inner = `<rect width="60" height="16" fill="${p}"/><rect x="10" y="5" width="32" height="3.5" rx="1.5" fill="#fff"/><rect x="18" y="10.5" width="20" height="2" rx="1" fill="${s}"/><line x1="48" y1="24" x2="48" y2="72" stroke="${a}" stroke-width="1.6"/><circle cx="48" cy="28" r="2.8" fill="${p}"/><circle cx="48" cy="44" r="2.8" fill="${a}"/><circle cx="48" cy="60" r="2.8" fill="${s}"/><rect x="7" y="25" width="35" height="11" rx="2.5" fill="${bg}"/><rect x="7" y="41" width="35" height="11" rx="2.5" fill="${bg}"/><rect x="7" y="57" width="35" height="11" rx="2.5" fill="${bg}"/>`;
    } else if (id === 'bento') {
      inner = `<rect width="60" height="80" fill="${bg}"/><rect x="5" y="5" width="50" height="15" rx="4" fill="${p}"/><rect x="5" y="24" width="29" height="24" rx="4" fill="#fff" stroke="${a}" stroke-width=".9"/><rect x="37" y="24" width="18" height="24" rx="4" fill="#fff" stroke="${s}" stroke-width=".9"/><rect x="5" y="52" width="50" height="22" rx="4" fill="#fff" stroke="${p}" stroke-width=".9"/>`;
    } else if (id === 'tech') {
      inner = `<rect width="60" height="22" fill="#0F172A"/><rect x="6" y="6" width="14" height="3.5" rx="1" fill="${s}"/><rect x="6" y="12" width="34" height="3" rx="1" fill="#fff"/><rect x="6" y="17" width="22" height="2" rx="1" fill="${a}"/><rect x="6" y="28" width="48" height="8" rx="2" fill="#F1F5F9"/><rect x="8" y="30.5" width="11" height="3" rx="1.5" fill="${p}"/><rect x="22" y="30.5" width="11" height="3" rx="1.5" fill="${a}"/><rect x="36" y="30.5" width="11" height="3" rx="1.5" fill="${p}"/><rect x="6" y="41" width="48" height="3" rx="1" fill="${p}"/><rect x="6" y="47" width="44" height="2" rx="1" fill="#CBD5E1"/><rect x="6" y="52" width="40" height="2" rx="1" fill="#CBD5E1"/><rect x="6" y="60" width="48" height="3" rx="1" fill="${a}"/><rect x="6" y="66" width="44" height="2" rx="1" fill="#CBD5E1"/>`;
    } else {
      inner = `<rect x="8" y="8" width="44" height="4" rx="1" fill="${p}"/><rect x="16" y="14" width="28" height="2" rx="1" fill="${a}"/><line x1="6" y1="20" x2="54" y2="20" stroke="${p}" stroke-width="1.5"/><line x1="6" y1="22.5" x2="54" y2="22.5" stroke="${s}" stroke-width=".9"/><rect x="6" y="28" width="24" height="2.5" rx="1" fill="${p}"/><rect x="6" y="33" width="48" height="2" rx="1" fill="#CBD5E1"/><rect x="6" y="38" width="45" height="2" rx="1" fill="#CBD5E1"/><rect x="6" y="47" width="24" height="2.5" rx="1" fill="${p}"/><rect x="6" y="52" width="48" height="2" rx="1" fill="#CBD5E1"/><rect x="6" y="62" width="24" height="2.5" rx="1" fill="${p}"/><rect x="6" y="67" width="42" height="2" rx="1" fill="#CBD5E1"/>`;
    }
    return `<svg class="gt-svg" viewBox="0 0 60 80" xmlns="http://www.w3.org/2000/svg"><rect width="60" height="80" fill="#fff"/>${inner}</svg>`;
  }

  function cardThumb(id, pal) {
    const p = pal.p, p2 = pal.p2, a = pal.a, s = pal.s, bg = pal.bg;
    let inner = '';
    if (id === 'royal_dark') {
      inner = `<rect width="60" height="80" fill="${p}"/><rect x="4" y="4" width="52" height="72" rx="5" fill="none" stroke="${s}" stroke-width="1.6"/><rect x="7" y="7" width="46" height="66" rx="3" fill="none" stroke="${s}" stroke-opacity=".45" stroke-width=".8"/><circle cx="30" cy="24" r="8" fill="${s}" opacity=".9"/><rect x="14" y="37" width="32" height="4" rx="2" fill="#fff"/><rect x="12" y="48" width="36" height="14" rx="3" fill="#fff" opacity=".14"/>`;
    } else if (id === 'pearl_floral') {
      inner = `<rect width="60" height="80" fill="${bg}"/><rect x="5" y="5" width="50" height="70" rx="10" fill="#fff" stroke="${a}" stroke-width="1.2"/><circle cx="10" cy="10" r="6" fill="${a}" opacity=".3"/><circle cx="50" cy="70" r="6" fill="${s}" opacity=".35"/><circle cx="30" cy="25" r="8" fill="${bg}" stroke="${s}" stroke-width="1.8"/><rect x="15" y="38" width="30" height="4" rx="2" fill="${p}"/><rect x="14" y="48" width="32" height="14" rx="5" fill="${bg}" stroke="${a}" stroke-width=".8"/>`;
    } else if (id === 'gold_arch') {
      inner = `<rect width="60" height="80" fill="${p2}"/><path d="M9 73V30A21 21 0 0 1 51 30V73Z" fill="${p}" stroke="${s}" stroke-width="1.8"/><circle cx="30" cy="28" r="8" fill="#fff" opacity=".9" stroke="${s}" stroke-width="1.4"/><rect x="16" y="41" width="28" height="4" rx="2" fill="#fff"/><rect x="15" y="51" width="30" height="12" rx="3" fill="#fff" opacity=".15"/>`;
    } else if (id === 'marble_gold') {
      inner = `<rect width="60" height="80" fill="#FFFEFB"/><line x1="0" y1="24" x2="60" y2="8" stroke="${s}" stroke-opacity=".35" stroke-width="2"/><line x1="0" y1="68" x2="60" y2="52" stroke="${s}" stroke-opacity=".3" stroke-width="2"/><rect x="6" y="6" width="48" height="68" fill="none" stroke="${s}" stroke-width="1.4"/><rect x="9" y="9" width="42" height="62" fill="none" stroke="${p}" stroke-width=".7"/><circle cx="30" cy="24" r="7.5" fill="${p}"/><rect x="15" y="37" width="30" height="4" rx="2" fill="${p}"/><rect x="14" y="48" width="32" height="13" rx="3" fill="${bg}" stroke="${s}" stroke-width=".9"/>`;
    } else if (id === 'photo_frame') {
      inner = `<rect width="60" height="80" fill="${p}"/><rect width="60" height="42" fill="${bg}"/><circle cx="30" cy="22" r="13" fill="${a}" opacity=".35" stroke="${s}" stroke-width="1.8"/><path d="M0 37Q30 47 60 37V80H0Z" fill="${p}"/><rect x="14" y="47" width="32" height="4" rx="2" fill="#fff"/><rect x="12" y="56" width="36" height="12" rx="3" fill="#fff" opacity=".16"/>`;
    } else if (id === 'confetti') {
      inner = `<rect width="60" height="80" fill="${p}"/><circle cx="10" cy="10" r="2.2" fill="${s}"/><circle cx="50" cy="12" r="2.2" fill="${a}"/><circle cx="52" cy="68" r="2.2" fill="${s}"/><circle cx="9" cy="65" r="2" fill="${a}"/><rect x="8" y="14" width="44" height="54" rx="7" fill="#FFFDF9"/><rect x="16" y="10" width="28" height="7" rx="3.5" fill="${s}"/><rect x="15" y="30" width="30" height="4" rx="2" fill="${p}"/><rect x="14" y="41" width="32" height="14" rx="4" fill="${bg}"/>`;
    } else if (id === 'split_royal') {
      inner = `<rect width="60" height="80" fill="${bg}"/><rect width="60" height="36" fill="${p}"/><rect y="35" width="60" height="2.5" fill="${s}"/><circle cx="30" cy="20" r="8" fill="#fff" opacity=".9" stroke="${s}" stroke-width="1.5"/><rect x="13" y="44" width="34" height="4" rx="2" fill="${p}"/><rect x="11" y="54" width="38" height="14" rx="4" fill="#fff" stroke="${s}" stroke-width="1"/>`;
    } else if (id === 'andalus') {
      inner = `<rect width="60" height="80" fill="${p}"/><rect x="5" y="5" width="50" height="70" fill="none" stroke="${s}" stroke-width="1.5"/><polygon points="12,12 16,12 12,16" fill="${s}"/><polygon points="48,12 44,12 48,16" fill="${s}"/><polygon points="12,68 16,68 12,64" fill="${s}"/><polygon points="48,68 44,68 48,64" fill="${s}"/><path d="M12 66V28Q30 10 48 28V66Z" fill="${p2}" stroke="${s}" stroke-width="1"/><rect x="18" y="36" width="24" height="4" rx="2" fill="#fff"/><rect x="16" y="46" width="28" height="12" rx="3" fill="#fff" opacity=".15"/>`;
    } else if (id === 'lavender_glow') {
      inner = `<rect width="60" height="80" fill="${bg}"/><circle cx="30" cy="26" r="18" fill="${a}" opacity=".22"/><rect x="6" y="6" width="48" height="68" rx="14" fill="none" stroke="${a}" stroke-width="1.2"/><circle cx="30" cy="25" r="7.5" fill="#fff" stroke="${a}" stroke-width="1.5"/><rect x="15" y="38" width="30" height="4" rx="2" fill="${p}"/><rect x="13" y="48" width="34" height="14" rx="7" fill="#fff" stroke="${a}" stroke-width=".9"/>`;
    } else if (id === 'vip_ticket') {
      inner = `<rect width="60" height="80" fill="${p2}"/><rect x="7" y="7" width="46" height="66" rx="6" fill="#FFFDF8" stroke="${s}" stroke-width="1.4"/><circle cx="7" cy="48" r="4" fill="${p2}"/><circle cx="53" cy="48" r="4" fill="${p2}"/><line x1="12" y1="48" x2="48" y2="48" stroke="${s}" stroke-dasharray="2.5 2" stroke-width="1.2"/><rect x="17" y="13" width="26" height="5" rx="2.5" fill="${p}"/><rect x="15" y="25" width="30" height="4" rx="2" fill="${p}"/><rect x="14" y="54" width="32" height="11" rx="3" fill="${bg}"/>`;
    } else if (id === 'polaroid') {
      inner = `<rect width="60" height="80" fill="${bg}"/><rect x="7" y="8" width="46" height="64" rx="3" fill="#fff" stroke="#E2DDD2" stroke-width="1.2"/><rect x="11" y="12" width="38" height="33" rx="2" fill="${p}"/><circle cx="30" cy="28" r="8" fill="#fff" opacity=".85"/><rect x="16" y="51" width="28" height="3.5" rx="1.5" fill="${p}"/><rect x="18" y="58" width="24" height="2" rx="1" fill="${a}"/>`;
    } else {
      inner = `<rect width="60" height="80" fill="#0B0F1A"/><circle cx="30" cy="26" r="19" fill="${s}" opacity=".22"/><circle cx="30" cy="25" r="8" fill="${p}" stroke="${s}" stroke-width="1.6"/><rect x="14" y="38" width="32" height="4" rx="2" fill="#fff"/><rect x="20" y="45" width="20" height="2" rx="1" fill="${s}"/><rect x="12" y="52" width="36" height="14" rx="4" fill="#fff" opacity=".1" stroke="${s}" stroke-opacity=".5" stroke-width=".8"/>`;
    }
    return `<svg class="gt-svg" viewBox="0 0 60 80" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  function simpleThumb(kind, id, pal) {
    const p = pal.p, a = pal.a, s = pal.s, bg = pal.bg;
    let inner = '';
    if (kind === 'poster') {
      if (id === 'grid') inner = `<rect width="60" height="16" fill="${p}"/><rect x="5" y="20" width="24" height="16" rx="2" fill="#fff" stroke="${a}"/><rect x="31" y="20" width="24" height="16" rx="2" fill="#fff" stroke="${a}"/><rect x="5" y="39" width="50" height="14" rx="2" fill="#fff" stroke="${s}"/><rect x="5" y="56" width="24" height="16" rx="2" fill="#fff" stroke="${a}"/><rect x="31" y="56" width="24" height="16" rx="2" fill="#fff" stroke="${a}"/>`;
      else if (id === 'columns') inner = `<rect width="60" height="16" fill="${p}"/><rect x="5" y="20" width="24" height="52" rx="2" fill="#fff" stroke="${p}"/><rect x="31" y="20" width="24" height="52" rx="2" fill="#fff" stroke="${a}"/>`;
      else if (id === 'modern') inner = `<rect width="60" height="15" fill="${p}"/><rect x="5" y="19" width="50" height="11" rx="2" fill="#fff"/><rect x="51" y="19" width="4" height="11" fill="${a}"/><rect x="5" y="33" width="50" height="14" rx="2" fill="#fff"/><rect x="51" y="33" width="4" height="14" fill="${s}"/><rect x="5" y="50" width="50" height="12" rx="2" fill="#fff"/><rect x="51" y="50" width="4" height="12" fill="${p}"/>`;
      else inner = `<rect x="4" y="4" width="52" height="72" fill="#fff" stroke="${p}" stroke-width="1.5"/><rect x="7" y="7" width="46" height="13" fill="${p}"/><rect x="7" y="23" width="22" height="24" fill="${bg}"/><rect x="31" y="23" width="22" height="24" fill="${bg}"/><rect x="7" y="50" width="46" height="21" fill="${bg}"/>`;
    } else {
      if (id === 'classic') inner = `<rect x="5" y="5" width="50" height="70" rx="3" fill="#fff" stroke="${p}" stroke-width="1.4"/><rect x="8" y="8" width="44" height="64" rx="2" fill="none" stroke="${s}" stroke-width=".8"/><rect x="18" y="15" width="24" height="4" rx="1.5" fill="${p}"/><rect x="12" y="27" width="36" height="2" rx="1" fill="#CBD5E1"/><rect x="12" y="33" width="36" height="2" rx="1" fill="#CBD5E1"/><rect x="12" y="39" width="32" height="2" rx="1" fill="#CBD5E1"/>`;
      else if (id === 'banner') inner = `<rect width="60" height="22" fill="${p}"/><rect y="21" width="60" height="2.5" fill="${s}"/><rect x="16" y="8" width="28" height="4" rx="1.5" fill="#fff"/><rect x="10" y="32" width="40" height="2.2" rx="1" fill="#CBD5E1"/><rect x="10" y="38" width="40" height="2.2" rx="1" fill="#CBD5E1"/><rect x="10" y="44" width="36" height="2.2" rx="1" fill="#CBD5E1"/>`;
      else if (id === 'floral') inner = `<rect width="60" height="80" fill="${bg}"/><rect x="6" y="6" width="48" height="68" rx="10" fill="#fff" stroke="${a}" stroke-width="1"/><circle cx="11" cy="11" r="4" fill="${s}" opacity=".5"/><circle cx="49" cy="69" r="4" fill="${a}" opacity=".4"/><rect x="18" y="17" width="24" height="3.5" rx="1.5" fill="${p}"/><rect x="12" y="29" width="36" height="2" rx="1" fill="#CBD5E1"/><rect x="12" y="35" width="34" height="2" rx="1" fill="#CBD5E1"/>`;
      else inner = `<rect width="60" height="4" fill="${p}"/><rect x="10" y="14" width="26" height="4" rx="1.5" fill="${p}"/><rect x="10" y="21" width="16" height="2" rx="1" fill="${s}"/><rect x="10" y="30" width="40" height="2" rx="1" fill="#CBD5E1"/><rect x="10" y="36" width="40" height="2" rx="1" fill="#CBD5E1"/><rect x="10" y="42" width="34" height="2" rx="1" fill="#CBD5E1"/>`;
    }
    return `<svg class="gt-svg" viewBox="0 0 60 80" xmlns="http://www.w3.org/2000/svg"><rect width="60" height="80" fill="${kind === 'poster' ? bg : '#fff'}"/>${inner}</svg>`;
  }

  /* ===================== 10 PROFESSIONAL CV TEMPLATES ===================== */
  function cvPageHTML(st, pal) {
    const c = st.cv, en = c.lang === 'en', style = c.style || 'classic';
    const dir = en ? 'ltr' : 'rtl';
    const L = en
      ? { sum: 'Professional Summary', edu: 'Education', exp: 'Experience & Training', sk: 'Skills', lg: 'Languages', ct: 'Courses & Certificates', ctInfo: 'Contact', defName: 'Graduate Name' }
      : { sum: 'النبذة التعريفية', edu: 'التعليم والمؤهل', exp: 'الخبرات والتدريب', sk: 'المهارات', lg: 'اللغات', ct: 'الدورات والشهادات', ctInfo: 'بيانات التواصل', defName: 'اسم الخريج' };
    const skills = String(c.skills || '').split(/[،,\n]+/).map((x) => x.trim()).filter(Boolean);
    const nameTxt = esc(c.name || L.defName);
    const roleTxt = esc(c.role || '');
    const contactItems = [
      c.phone ? `<span dir="ltr">📞 ${esc(c.phone)}</span>` : '',
      c.email ? `<span dir="ltr">✉️ ${esc(c.email)}</span>` : '',
      c.city ? `<span>📍 ${esc(c.city)}</span>` : '',
    ].filter(Boolean);
    const avatar = (sz, bdr, extra) => c.photo
      ? `<img src="${c.photo}" style="width:${sz}px;height:${sz}px;border-radius:50%;object-fit:cover;border:${bdr};flex:none;${extra || ''}">`
      : '';
    const footer = `<div style="position:absolute;bottom:14px;left:42px;right:42px;display:flex;justify-content:space-between;font-size:11.5px;color:#7A8291;border-top:1px solid #E3DCCB;padding-top:6px"><span>${esc(c.name || '')}</span><span>CV · رتّبلي</span></div>`;

    if (style === 'sidebar') {
      const sideH = (t) => `<div style="font-family:'Cairo',sans-serif;font-size:15px;font-weight:800;color:${pal.s};border-bottom:1.5px solid rgba(255,255,255,.22);padding-bottom:5px;margin-bottom:10px">${t}</div>`;
      const mainH = (t) => `<h3 style="font-family:'Cairo',sans-serif;font-size:17.5px;font-weight:800;color:${pal.p};margin:0 0 7px;display:flex;align-items:center;gap:8px"><span style="width:10px;height:10px;border-radius:3px;background:${pal.a};display:inline-block"></span>${t}</h3>`;
      return `<div class="pg" dir="${dir}" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#1F2430;display:grid;grid-template-columns:258px 1fr">
        <div style="background:linear-gradient(170deg,${pal.p} 0%,${pal.p2} 100%);color:#fff;padding:34px 24px;display:flex;flex-direction:column;gap:22px;box-sizing:border-box">
          <div style="text-align:center">
            ${c.photo ? `<img src="${c.photo}" style="width:126px;height:126px;border-radius:50%;object-fit:cover;border:4px solid ${pal.s};margin-bottom:12px">` : `<div style="width:86px;height:86px;border-radius:50%;background:rgba(255,255,255,.12);border:2.5px solid ${pal.s};margin:0 auto 12px;display:flex;align-items:center;justify-content:center;font-family:'Cairo',sans-serif;font-size:34px;font-weight:800;color:${pal.s}">${esc((c.name || 'ر').trim().charAt(0))}</div>`}
            <div style="font-family:'Cairo',sans-serif;font-size:23px;font-weight:800;line-height:1.3">${nameTxt}</div>
            <div style="font-size:14.5px;color:${pal.s};font-weight:700;margin-top:5px">${roleTxt}</div>
          </div>
          ${contactItems.length ? `<div>${sideH(L.ctInfo)}<div style="display:flex;flex-direction:column;gap:8px;font-size:13px;color:#E2E8F0">${contactItems.join('')}</div></div>` : ''}
          ${skills.length ? `<div>${sideH(L.sk)}<div style="display:flex;flex-wrap:wrap;gap:6px">${skills.map((k) => `<span style="background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.22);color:#fff;font-size:12.5px;font-weight:600;padding:4px 10px;border-radius:8px">${esc(k)}</span>`).join('')}</div></div>` : ''}
          ${c.langs ? `<div>${sideH(L.lg)}<p style="margin:0;font-size:13.5px;line-height:1.8;color:#E2E8F0">${linesHTML(c.langs)}</p></div>` : ''}
        </div>
        <div style="padding:38px 36px;display:flex;flex-direction:column;gap:22px;box-sizing:border-box;position:relative">
          <div style="height:5px;width:90px;background:${pal.s};border-radius:4px"></div>
          ${c.summary ? `<div>${mainH(L.sum)}<p style="margin:0;font-size:14.8px;line-height:1.85;color:#334155">${linesHTML(c.summary)}</p></div>` : ''}
          ${c.education ? `<div>${mainH(L.edu)}<div style="background:${pal.bg};border-${en ? 'left' : 'right'}:4px solid ${pal.p};padding:12px 15px;border-radius:8px;font-size:14.8px;line-height:1.8">${linesHTML(c.education)}</div></div>` : ''}
          ${c.experience ? `<div>${mainH(L.exp)}<p style="margin:0;font-size:14.8px;line-height:1.9">${linesHTML(c.experience)}</p></div>` : ''}
          ${c.certs ? `<div>${mainH(L.ct)}<p style="margin:0;font-size:14.5px;line-height:1.85">${linesHTML(c.certs)}</p></div>` : ''}
          <div style="position:absolute;bottom:14px;left:36px;right:36px;display:flex;justify-content:space-between;font-size:11.5px;color:#94A3B8;border-top:1px solid #E2E8F0;padding-top:6px"><span>${esc(c.name || '')}</span><span>CV · رتّبلي</span></div>
        </div>
      </div>`;
    }

    if (style === 'ats') {
      const secH = (t) => `<h3 style="font-family:'Cairo',sans-serif;font-size:16.5px;font-weight:800;color:${pal.p};text-transform:uppercase;border-bottom:2px solid ${pal.p};padding-bottom:4px;margin:0 0 9px">${t}</h3>`;
      return `<div class="pg" dir="${dir}" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#111827;padding:42px 50px;box-sizing:border-box">
        <div style="text-align:center;border-bottom:3px solid ${pal.p};padding-bottom:16px;margin-bottom:22px">
          <div style="font-family:'Cairo',sans-serif;font-size:32px;font-weight:800;color:${pal.p};line-height:1.2">${nameTxt}</div>
          <div style="font-size:17px;font-weight:700;color:${pal.a};margin-top:4px">${roleTxt}</div>
          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:16px;margin-top:10px;font-size:13.5px;color:#374151">${contactItems.join('')}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:18px">
          ${c.summary ? `<div>${secH(L.sum)}<p style="margin:0;font-size:14.8px;line-height:1.8">${linesHTML(c.summary)}</p></div>` : ''}
          ${c.education ? `<div>${secH(L.edu)}<p style="margin:0;font-size:14.8px;line-height:1.8">${linesHTML(c.education)}</p></div>` : ''}
          ${c.experience ? `<div>${secH(L.exp)}<p style="margin:0;font-size:14.8px;line-height:1.85">${linesHTML(c.experience)}</p></div>` : ''}
          ${skills.length ? `<div>${secH(L.sk)}<div style="font-size:14.5px;line-height:1.85;color:#1F2937">${skills.map((k) => `<span style="display:inline-block;margin:0 0 6px 8px;padding:3px 10px;background:${pal.soft};border:1px solid #CBD5E1;border-radius:4px;font-weight:700;font-size:13.2px;color:${pal.p}">${esc(k)}</span>`).join('')}</div></div>` : ''}
          ${c.certs ? `<div>${secH(L.ct)}<p style="margin:0;font-size:14.5px;line-height:1.8">${linesHTML(c.certs)}</p></div>` : ''}
          ${c.langs ? `<div>${secH(L.lg)}<p style="margin:0;font-size:14.5px;line-height:1.8">${linesHTML(c.langs)}</p></div>` : ''}
        </div>
        ${footer}
      </div>`;
    }

    if (style === 'minimal') {
      const row = (label, body) => `<div style="display:grid;grid-template-columns:165px 1fr;gap:22px;padding:15px 0;border-bottom:1px solid #E5E7EB">
        <div style="font-family:'Cairo',sans-serif;font-size:15px;font-weight:800;color:${pal.p}">${label}</div>
        <div style="font-size:14.8px;line-height:1.85;color:#334155">${body}</div>
      </div>`;
      return `<div class="pg" dir="${dir}" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#1F2430;padding:44px 48px;box-sizing:border-box">
        <div style="position:absolute;top:0;left:0;right:0;height:9px;background:linear-gradient(90deg,${pal.p} 0%,${pal.a} 65%,${pal.s} 100%)"></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:20px;padding-bottom:22px;border-bottom:2px solid ${pal.p}">
          <div>
            <div style="font-family:'Cairo',sans-serif;font-size:34px;font-weight:800;color:${pal.p};line-height:1.2">${nameTxt}</div>
            <div style="font-size:17px;font-weight:700;color:${pal.a};margin-top:5px">${roleTxt}</div>
            <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:10px;font-size:13.5px;color:#475569">${contactItems.join('')}</div>
          </div>
          ${avatar(94, `3px solid ${pal.a}`)}
        </div>
        <div style="margin-top:8px">
          ${c.summary ? row(L.sum, linesHTML(c.summary)) : ''}
          ${c.education ? row(L.edu, linesHTML(c.education)) : ''}
          ${c.experience ? row(L.exp, linesHTML(c.experience)) : ''}
          ${skills.length ? row(L.sk, `<div style="display:flex;flex-wrap:wrap;gap:7px">${skills.map((k) => `<span style="background:${pal.bg};color:${pal.p};border:1px solid ${pal.a};padding:3px 11px;border-radius:16px;font-size:13px;font-weight:700">${esc(k)}</span>`).join('')}</div>`) : ''}
          ${c.certs ? row(L.ct, linesHTML(c.certs)) : ''}
          ${c.langs ? row(L.lg, linesHTML(c.langs)) : ''}
        </div>
        ${footer}
      </div>`;
    }

    if (style === 'fem') {
      const card = (title, body) => `<div style="background:#fff;border:1.5px solid ${pal.a}44;border-radius:16px;padding:15px 18px;box-shadow:0 3px 12px rgba(0,0,0,.03)">
        <div style="display:inline-block;background:${pal.soft};color:${pal.p};font-family:'Cairo',sans-serif;font-size:14.5px;font-weight:800;padding:3px 14px;border-radius:20px;margin-bottom:8px">${title}</div>
        <div style="font-size:14.5px;line-height:1.85;color:#374151">${body}</div>
      </div>`;
      return `<div class="pg" dir="${dir}" style="width:794px;height:1123px;background:${pal.bg};position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#2D2430">
        <div style="background:linear-gradient(135deg,${pal.p} 0%,${pal.a} 100%);color:#fff;padding:30px 44px 48px;border-radius:0 0 64px 64px;text-align:center;position:relative">
          <div style="position:absolute;top:0;right:0;opacity:.35">${floralCornerSVG('#ffffff', pal.s, false, false)}</div>
          <div style="position:absolute;top:0;left:0;opacity:.35">${floralCornerSVG('#ffffff', pal.s, true, false)}</div>
          ${c.photo ? `<img src="${c.photo}" style="width:108px;height:108px;border-radius:50%;object-fit:cover;border:4px solid #fff;box-shadow:0 6px 18px rgba(0,0,0,.18);margin-bottom:10px">` : ''}
          <div style="font-family:'Cairo',sans-serif;font-size:31px;font-weight:800;line-height:1.25">${nameTxt}</div>
          <div style="font-size:16.5px;color:#FFF5E4;font-weight:700;margin-top:4px">${roleTxt}</div>
          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:14px;margin-top:10px;font-size:13px;color:#FFF">${contactItems.join('')}</div>
        </div>
        <div style="padding:20px 36px;display:grid;grid-template-columns:1.55fr 1fr;gap:16px;align-content:start">
          <div style="display:flex;flex-direction:column;gap:14px">
            ${c.summary ? card(L.sum, linesHTML(c.summary)) : ''}
            ${c.education ? card(L.edu, linesHTML(c.education)) : ''}
            ${c.experience ? card(L.exp, linesHTML(c.experience)) : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:14px">
            ${skills.length ? card(L.sk, `<div style="display:flex;flex-wrap:wrap;gap:6px">${skills.map((k) => `<span style="background:${pal.bg};border:1px solid ${pal.a};color:${pal.p};font-size:12.5px;font-weight:700;padding:4px 10px;border-radius:20px">${esc(k)}</span>`).join('')}</div>`) : ''}
            ${c.certs ? card(L.ct, linesHTML(c.certs)) : ''}
            ${c.langs ? card(L.lg, linesHTML(c.langs)) : ''}
          </div>
        </div>
        ${footer}
      </div>`;
    }

    if (style === 'exec') {
      const boxH = (t) => `<h3 style="font-family:'Cairo',sans-serif;font-size:16.5px;font-weight:800;color:${pal.p};margin:0 0 8px;padding-bottom:4px;border-bottom:2px solid ${pal.s}">${t}</h3>`;
      return `<div class="pg" dir="${dir}" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#1F2430;padding:44px 48px;box-sizing:border-box">
        <div style="position:absolute;inset:18px;border:2.5px solid ${pal.p};pointer-events:none"></div>
        <div style="position:absolute;inset:24px;border:1px solid ${pal.s};pointer-events:none"></div>
        <div style="text-align:center;padding-bottom:18px;border-bottom:1.5px solid #E2E8F0;margin-bottom:20px">
          ${c.photo ? `<img src="${c.photo}" style="width:92px;height:92px;border-radius:50%;object-fit:cover;border:3.5px solid ${pal.s};margin-bottom:8px">` : ''}
          <div style="font-family:'Cairo',sans-serif;font-size:32px;font-weight:800;color:${pal.p}">${nameTxt}</div>
          <div style="font-size:16.5px;color:${pal.a};font-weight:700;margin-top:3px">${roleTxt}</div>
          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:14px;margin-top:9px;font-size:13px;color:#475569">${contactItems.join('')}</div>
        </div>
        ${c.summary ? `<div style="background:${pal.bg};border:1px solid ${pal.s};border-radius:10px;padding:14px 18px;margin-bottom:20px;font-size:14.5px;line-height:1.8"><b style="font-family:'Cairo',sans-serif;color:${pal.p}">${L.sum}: </b>${linesHTML(c.summary)}</div>` : ''}
        <div style="display:grid;grid-template-columns:1.4fr 1fr;gap:24px">
          <div style="display:flex;flex-direction:column;gap:18px">
            ${c.experience ? `<div>${boxH(L.exp)}<p style="margin:0;font-size:14.5px;line-height:1.85">${linesHTML(c.experience)}</p></div>` : ''}
            ${c.certs ? `<div>${boxH(L.ct)}<p style="margin:0;font-size:14.5px;line-height:1.85">${linesHTML(c.certs)}</p></div>` : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:18px">
            ${c.education ? `<div>${boxH(L.edu)}<p style="margin:0;font-size:14.5px;line-height:1.8">${linesHTML(c.education)}</p></div>` : ''}
            ${skills.length ? `<div>${boxH(L.sk)}<div style="display:flex;flex-wrap:wrap;gap:6px">${skills.map((k) => `<span style="background:${pal.soft};color:${pal.p};font-size:12.8px;font-weight:700;padding:4px 10px;border-radius:6px">${esc(k)}</span>`).join('')}</div></div>` : ''}
            ${c.langs ? `<div>${boxH(L.lg)}<p style="margin:0;font-size:14.2px;line-height:1.8">${linesHTML(c.langs)}</p></div>` : ''}
          </div>
        </div>
        <div style="position:absolute;bottom:32px;left:48px;right:48px;display:flex;justify-content:space-between;font-size:11px;color:#7A8291"><span>${esc(c.name || '')}</span><span>CV · رتّبلي</span></div>
      </div>`;
    }

    if (style === 'timeline') {
      const node = (title, body, col) => `<div style="position:relative;padding-${en ? 'left' : 'right'}:26px;padding-bottom:18px;border-${en ? 'left' : 'right'}:2.5px solid ${pal.a}44">
        <div style="position:absolute;top:3px;${en ? 'left' : 'right'}:-8px;width:13px;height:13px;border-radius:50%;background:${col};border:3px solid #fff;box-shadow:0 0 0 1.5px ${col}"></div>
        <div style="font-family:'Cairo',sans-serif;font-size:16.5px;font-weight:800;color:${pal.p};margin-bottom:6px">${title}</div>
        <div style="background:${pal.bg};border-radius:10px;padding:12px 15px;font-size:14.5px;line-height:1.82">${body}</div>
      </div>`;
      return `<div class="pg" dir="${dir}" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#1F2430">
        <div style="background:${pal.p};color:#fff;padding:28px 42px;display:flex;align-items:center;gap:20px">
          ${avatar(96, `3.5px solid ${pal.s}`)}
          <div style="flex:1">
            <div style="font-family:'Cairo',sans-serif;font-size:30px;font-weight:800">${nameTxt}</div>
            <div style="font-size:16.5px;color:${pal.s};font-weight:700;margin-top:3px">${roleTxt}</div>
            <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:8px;font-size:13px;color:#E2E8F0">${contactItems.join('')}</div>
          </div>
        </div>
        <div style="padding:26px 40px;display:grid;grid-template-columns:1.65fr 1fr;gap:24px">
          <div>
            ${c.summary ? node(L.sum, linesHTML(c.summary), pal.p) : ''}
            ${c.education ? node(L.edu, linesHTML(c.education), pal.a) : ''}
            ${c.experience ? node(L.exp, linesHTML(c.experience), pal.s) : ''}
            ${c.certs ? node(L.ct, linesHTML(c.certs), pal.p) : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:16px">
            ${skills.length ? `<div style="background:${pal.soft};border-radius:14px;padding:18px"><h3 style="font-family:'Cairo',sans-serif;font-size:16px;color:${pal.p};margin:0 0 10px">${L.sk}</h3><div style="display:flex;flex-direction:column;gap:7px">${skills.map((k) => `<div style="background:#fff;border-${en ? 'left' : 'right'}:4px solid ${pal.a};padding:6px 10px;border-radius:6px;font-size:13.2px;font-weight:700;color:${pal.p}">${esc(k)}</div>`).join('')}</div></div>` : ''}
            ${c.langs ? `<div style="background:${pal.bg};border:1px solid #E3DCCB;border-radius:14px;padding:16px"><h3 style="font-family:'Cairo',sans-serif;font-size:16px;color:${pal.p};margin:0 0 8px">${L.lg}</h3><p style="margin:0;font-size:14px;line-height:1.8">${linesHTML(c.langs)}</p></div>` : ''}
          </div>
        </div>
        ${footer}
      </div>`;
    }

    if (style === 'bento') {
      const tile = (title, body, accent) => `<div style="background:#fff;border-radius:16px;padding:16px 18px;border:1px solid #E5E7EB;border-top:4px solid ${accent};box-shadow:0 4px 14px rgba(15,23,42,.04)">
        <h3 style="font-family:'Cairo',sans-serif;font-size:16px;font-weight:800;color:${pal.p};margin:0 0 8px">${title}</h3>
        <div style="font-size:14.2px;line-height:1.8;color:#334155">${body}</div>
      </div>`;
      return `<div class="pg" dir="${dir}" style="width:794px;height:1123px;background:${pal.bg};position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#1F2430;padding:28px 32px;box-sizing:border-box">
        <div style="background:linear-gradient(135deg,${pal.p} 0%,${pal.p2} 100%);color:#fff;border-radius:20px;padding:26px 30px;display:flex;align-items:center;gap:20px;margin-bottom:16px">
          ${avatar(96, `3.5px solid ${pal.s}`)}
          <div style="flex:1">
            <div style="font-family:'Cairo',sans-serif;font-size:30px;font-weight:800">${nameTxt}</div>
            <div style="font-size:16px;color:${pal.s};font-weight:700;margin-top:3px">${roleTxt}</div>
            <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:10px;font-size:13px;color:#E2E8F0">${contactItems.join('')}</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1.45fr 1fr;gap:14px">
          <div style="display:flex;flex-direction:column;gap:14px">
            ${c.summary ? tile(L.sum, linesHTML(c.summary), pal.p) : ''}
            ${c.experience ? tile(L.exp, linesHTML(c.experience), pal.a) : ''}
            ${c.certs ? tile(L.ct, linesHTML(c.certs), pal.s) : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:14px">
            ${c.education ? tile(L.edu, linesHTML(c.education), pal.s) : ''}
            ${skills.length ? tile(L.sk, `<div style="display:flex;flex-wrap:wrap;gap:6px">${skills.map((k) => `<span style="background:${pal.soft};color:${pal.p};font-size:12.5px;font-weight:700;padding:4px 10px;border-radius:8px">${esc(k)}</span>`).join('')}</div>`, pal.a) : ''}
            ${c.langs ? tile(L.lg, linesHTML(c.langs), pal.p) : ''}
          </div>
        </div>
        ${footer}
      </div>`;
    }

    if (style === 'tech') {
      const thd = (t) => `<h3 style="font-family:'Cairo',sans-serif;font-size:16px;font-weight:800;color:#0F172A;margin:0 0 8px;display:flex;align-items:center;gap:8px"><span style="color:${pal.a};font-family:monospace">//</span>${t}</h3>`;
      return `<div class="pg" dir="${dir}" style="width:794px;height:1123px;background:#F8FAFC;position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#0F172A">
        <div style="background:#0F172A;color:#F8FAFC;padding:32px 42px;border-bottom:5px solid ${pal.a};display:flex;align-items:center;gap:22px">
          ${avatar(98, `3px solid ${pal.a}`, 'border-radius:14px')}
          <div style="flex:1">
            <div dir="ltr" style="display:inline-block;background:rgba(255,255,255,.1);color:${pal.s};font-family:monospace;font-size:12px;padding:3px 10px;border-radius:6px;margin-bottom:6px">&lt;PROFILE /&gt;</div>
            <div style="font-family:'Cairo',sans-serif;font-size:31px;font-weight:800">${nameTxt}</div>
            <div style="font-size:16.5px;color:${pal.s};font-weight:700;margin-top:3px">${roleTxt}</div>
            <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:10px;font-size:13px;color:#CBD5E1">${contactItems.join('')}</div>
          </div>
        </div>
        <div style="padding:26px 42px;display:flex;flex-direction:column;gap:18px">
          ${skills.length ? `<div style="background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:14px 18px">${thd(L.sk)}<div style="display:flex;flex-wrap:wrap;gap:7px">${skills.map((k) => `<span style="background:#0F172A;color:${pal.s};font-size:12.8px;font-weight:700;padding:4px 11px;border-radius:6px">${esc(k)}</span>`).join('')}</div></div>` : ''}
          ${c.summary ? `<div style="background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:15px 18px">${thd(L.sum)}<p style="margin:0;font-size:14.5px;line-height:1.8">${linesHTML(c.summary)}</p></div>` : ''}
          <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:16px">
            <div style="background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:15px 18px">${c.experience ? `${thd(L.exp)}<p style="margin:0;font-size:14.5px;line-height:1.85">${linesHTML(c.experience)}</p>` : ''}</div>
            <div style="display:flex;flex-direction:column;gap:14px">
              ${c.education ? `<div style="background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:15px 18px">${thd(L.edu)}<p style="margin:0;font-size:14.2px;line-height:1.8">${linesHTML(c.education)}</p></div>` : ''}
              ${c.certs ? `<div style="background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:15px 18px">${thd(L.ct)}<p style="margin:0;font-size:14px;line-height:1.8">${linesHTML(c.certs)}</p></div>` : ''}
              ${c.langs ? `<div style="background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:14px 18px">${thd(L.lg)}<p style="margin:0;font-size:14px;line-height:1.75">${linesHTML(c.langs)}</p></div>` : ''}
            </div>
          </div>
        </div>
        ${footer}
      </div>`;
    }

    if (style === 'academic') {
      const ah = (t) => `<h3 style="font-family:'Cairo',sans-serif;font-size:17px;font-weight:800;color:${pal.p};margin:0 0 8px;padding-bottom:4px;border-bottom:1.5px solid ${pal.p}">${t}</h3>`;
      return `<div class="pg" dir="${dir}" style="width:794px;height:1123px;background:#FFFEFB;position:relative;overflow:hidden;font-family:'Naskh','Tajawal',serif;color:#1C1F26;padding:44px 54px;box-sizing:border-box">
        <div style="text-align:center;margin-bottom:22px;padding-bottom:16px;border-bottom:3px double ${pal.p}">
          <div style="font-family:'Cairo',sans-serif;font-size:30px;font-weight:800;color:${pal.p}">${nameTxt}</div>
          <div style="font-family:'Cairo',sans-serif;font-size:16px;color:${pal.a};font-weight:700;margin-top:4px">${roleTxt}</div>
          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:14px;margin-top:9px;font-family:'Tajawal',sans-serif;font-size:13.5px;color:#475569">${contactItems.join('')}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:18px">
          ${c.education ? `<div>${ah(L.edu)}<p style="margin:0;font-size:15.5px;line-height:1.85">${linesHTML(c.education)}</p></div>` : ''}
          ${c.summary ? `<div>${ah(L.sum)}<p style="margin:0;font-size:15.5px;line-height:1.85">${linesHTML(c.summary)}</p></div>` : ''}
          ${c.experience ? `<div>${ah(L.exp)}<p style="margin:0;font-size:15.5px;line-height:1.9">${linesHTML(c.experience)}</p></div>` : ''}
          ${c.certs ? `<div>${ah(L.ct)}<p style="margin:0;font-size:15px;line-height:1.85">${linesHTML(c.certs)}</p></div>` : ''}
          ${skills.length ? `<div>${ah(L.sk)}<p style="margin:0;font-size:15px;line-height:1.85">${skills.map((k) => esc(k)).join(' · ')}</p></div>` : ''}
          ${c.langs ? `<div>${ah(L.lg)}<p style="margin:0;font-size:15px;line-height:1.85">${linesHTML(c.langs)}</p></div>` : ''}
        </div>
        ${footer}
      </div>`;
    }

    // Default: 'classic'
    return `<div class="pg" dir="${dir}" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#1F2430">
      <div style="background:linear-gradient(135deg,${pal.p} 0%,${pal.p2} 100%);color:#fff;padding:34px 42px;display:flex;align-items:center;gap:22px;border-bottom:6px solid ${pal.s}">
        ${avatar(110, `4px solid ${pal.s}`)}
        <div style="flex:1">
          <div style="font-family:'Cairo',sans-serif;font-size:32px;font-weight:800;line-height:1.25">${nameTxt}</div>
          <div style="font-size:18px;color:${pal.s};font-weight:700;margin-top:4px">${roleTxt}</div>
          <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:10px;font-size:13.5px;color:#E2E8F0">${contactItems.join('')}</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1.65fr 1fr;gap:26px;padding:30px 42px;height:900px;box-sizing:border-box">
        <div style="display:flex;flex-direction:column;gap:20px">
          ${c.summary ? `<div><h3 style="font-family:'Cairo',sans-serif;font-size:18px;color:${pal.p};border-bottom:2px solid ${pal.a};padding-bottom:4px;margin:0 0 8px">${L.sum}</h3><p style="margin:0;font-size:15px;line-height:1.8">${linesHTML(c.summary)}</p></div>` : ''}
          ${c.education ? `<div><h3 style="font-family:'Cairo',sans-serif;font-size:18px;color:${pal.p};border-bottom:2px solid ${pal.a};padding-bottom:4px;margin:0 0 8px">${L.edu}</h3><p style="margin:0;font-size:15px;line-height:1.8">${linesHTML(c.education)}</p></div>` : ''}
          ${c.experience ? `<div><h3 style="font-family:'Cairo',sans-serif;font-size:18px;color:${pal.p};border-bottom:2px solid ${pal.a};padding-bottom:4px;margin:0 0 8px">${L.exp}</h3><p style="margin:0;font-size:15px;line-height:1.85">${linesHTML(c.experience)}</p></div>` : ''}
          ${c.certs ? `<div><h3 style="font-family:'Cairo',sans-serif;font-size:18px;color:${pal.p};border-bottom:2px solid ${pal.a};padding-bottom:4px;margin:0 0 8px">${L.ct}</h3><p style="margin:0;font-size:14.5px;line-height:1.8">${linesHTML(c.certs)}</p></div>` : ''}
        </div>
        <div style="background:${pal.bg};border-radius:14px;padding:20px;border:1px solid #E3DCCB;display:flex;flex-direction:column;gap:20px">
          ${skills.length ? `<div><h3 style="font-family:'Cairo',sans-serif;font-size:17px;color:${pal.p};margin:0 0 10px">${L.sk}</h3><div style="display:flex;flex-wrap:wrap;gap:6px">${skills.map((k) => `<span style="background:#fff;border:1px solid ${pal.a};color:${pal.p};font-size:13px;font-weight:700;padding:4px 10px;border-radius:20px">${esc(k)}</span>`).join('')}</div></div>` : ''}
          ${c.langs ? `<div><h3 style="font-family:'Cairo',sans-serif;font-size:17px;color:${pal.p};margin:0 0 8px">${L.lg}</h3><p style="margin:0;font-size:14.5px;line-height:1.8">${linesHTML(c.langs)}</p></div>` : ''}
        </div>
      </div>
      ${footer}
    </div>`;
  }

  /* ===================== 4 SCIENTIFIC POSTER A0 LAYOUTS ===================== */
  function posterPageHTML(st, pal) {
    const p = st.poster, style = p.style || 'grid';
    let qrImg = '';
    if (p.qr && window.qrcode) {
      try {
        const q = window.qrcode(0, 'M'); q.addData(String(p.qr), 'Byte'); q.make();
        qrImg = `<img src="${q.createDataURL(4, 2)}" style="width:90px;height:90px;background:#fff;padding:4px;border-radius:8px;flex:none" alt="QR">`;
      } catch (e) { /* ignore */ }
    }
    const header = `<div style="background:linear-gradient(135deg,${pal.p} 0%,${pal.p2} 100%);color:#fff;padding:26px 32px;border-bottom:7px solid ${pal.s};display:flex;align-items:center;justify-content:space-between;gap:16px">
      <div style="flex:1;text-align:center">
        <div style="font-size:14px;color:${pal.s};font-weight:700;margin-bottom:5px">${esc(p.uni)}</div>
        <div style="font-family:'Cairo',sans-serif;font-size:26px;font-weight:800;line-height:1.35">${esc(p.title)}</div>
        <div style="font-size:14.5px;color:#E2E8F0;margin-top:9px">${esc(p.authors)}</div>
        <div style="font-family:'Cairo',sans-serif;font-size:16.5px;color:${pal.s};font-weight:800;margin-top:4px">${esc(p.sup)}</div>
      </div>
      ${qrImg}
    </div>`;
    const foot = `<div style="background:${pal.p};color:#fff;padding:10px 26px;display:flex;justify-content:space-between;font-size:12.5px"><span>بوستر علمي A0 (قابل للطباعة بأعلى دقة)</span><span style="color:${pal.s};font-weight:700">رتّبلي · للبحوث والمناقشات</span></div>`;
    const box = (title, txt, topCol, side) => `<div style="background:#fff;border:1.5px solid #D8D2C5;${side ? `border-right:6px solid ${topCol || pal.a}` : `border-top:5px solid ${topCol || pal.a}`};border-radius:12px;padding:15px 18px;display:flex;flex-direction:column;gap:7px">
      <div style="font-family:'Cairo',sans-serif;font-size:16.5px;font-weight:800;color:${pal.p}">${esc(title)}</div>
      <div style="font-family:'Naskh','Tajawal',serif;font-size:14.5px;line-height:1.75;color:#1F2430">${linesHTML(txt)}</div>
    </div>`;

    if (style === 'columns') {
      return `<div class="pg" dir="rtl" style="width:794px;height:1123px;background:${pal.bg};position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#1F2430;display:flex;flex-direction:column">
        ${header}
        <div style="flex:1;padding:22px 26px;display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:start">
          <div style="display:flex;flex-direction:column;gap:16px">
            ${box('1. المقدمة وأهداف البحث', p.intro, pal.p)}
            ${box('2. منهجية العمل', p.method, pal.a)}
            ${box('5. المصادر الرئيسية', p.refs, pal.s)}
          </div>
          <div style="display:flex;flex-direction:column;gap:16px">
            ${box('3. أبرز النتائج والمناقشة', p.results, pal.s)}
            ${box('4. الاستنتاجات والتوصيات', p.conclusion, pal.a)}
          </div>
        </div>
        ${foot}
      </div>`;
    }
    if (style === 'modern') {
      return `<div class="pg" dir="rtl" style="width:794px;height:1123px;background:${pal.soft};position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#1F2430;display:flex;flex-direction:column">
        ${header}
        <div style="flex:1;padding:20px 26px;display:flex;flex-direction:column;gap:13px">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:13px">${box('1. المقدمة والأهداف', p.intro, pal.p, true)}${box('2. المنهجية', p.method, pal.a, true)}</div>
          ${box('3. أبرز النتائج والمناقشة', p.results, pal.s, true)}
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:13px">${box('4. الاستنتاجات والتوصيات', p.conclusion, pal.a, true)}${box('5. المصادر الرئيسية', p.refs, pal.p, true)}</div>
        </div>
        ${foot}
      </div>`;
    }
    if (style === 'framed') {
      return `<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#1F2430;padding:22px;box-sizing:border-box;display:flex;flex-direction:column">
        <div style="flex:1;border:3px solid ${pal.p};border-radius:14px;overflow:hidden;display:flex;flex-direction:column;background:${pal.bg}">
          ${header}
          <div style="flex:1;padding:18px 22px;display:grid;grid-template-columns:1fr 1fr;gap:14px;align-content:start">
            ${box('1. المقدمة وأهداف البحث', p.intro, pal.p)}
            ${box('2. منهجية العمل', p.method, pal.a)}
            <div style="grid-column:1 / -1">${box('3. أبرز النتائج والمناقشة', p.results, pal.s)}</div>
            ${box('4. الاستنتاجات والتوصيات', p.conclusion, pal.a)}
            ${box('5. المصادر الرئيسية', p.refs, pal.p)}
          </div>
          ${foot}
        </div>
      </div>`;
    }
    return `<div class="pg" dir="rtl" style="width:794px;height:1123px;background:${pal.bg};position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#1F2430;display:flex;flex-direction:column">
      ${header}
      <div style="flex:1;padding:22px 26px;display:grid;grid-template-columns:1fr 1fr;gap:16px;align-content:start">
        ${box('1. المقدمة وأهداف البحث', p.intro, pal.a)}
        ${box('2. منهجية العمل', p.method, pal.a)}
        <div style="grid-column:1 / -1">${box('3. أبرز النتائج والمناقشة', p.results, pal.s)}</div>
        ${box('4. الاستنتاجات والتوصيات', p.conclusion, pal.a)}
        ${box('5. المصادر الرئيسية', p.refs, pal.p)}
      </div>
      ${foot}
    </div>`;
  }

  /* ===================== 4 GRADUATION SPEECH TEMPLATES ===================== */
  function speechPageHTML(st, pal) {
    const sp = st.speech, style = sp.style || 'classic';
    const meta = esc([sp.uni, sp.college, sp.year ? 'دفعة ' + sp.year : ''].filter(Boolean).join(' · '));
    const speaker = sp.name ? `<div style="font-family:'Cairo',sans-serif;font-size:15.5px;color:#5B6475;margin-top:8px">إلقاء: ${esc(sp.name)}</div>` : '';
    const body = `<div style="font-size:19px;line-height:2.05;text-align:justify;white-space:pre-line">${esc(sp.text)}</div>`;

    if (style === 'banner') {
      return `<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Naskh','Tajawal',serif;color:#1F2430">
        <div style="background:linear-gradient(135deg,${pal.p} 0%,${pal.p2} 100%);color:#fff;padding:40px 54px 34px;text-align:center;border-bottom:6px solid ${pal.s}">
          <div style="font-family:'Cairo',sans-serif;font-size:14px;color:${pal.s};font-weight:700">${meta}</div>
          <h1 style="font-family:'Cairo',sans-serif;font-size:32px;margin:8px 0 4px">كلمة التخرج</h1>
          ${sp.name ? `<div style="font-family:'Cairo',sans-serif;font-size:15.5px;color:#E2E8F0">إلقاء: ${esc(sp.name)}</div>` : ''}
        </div>
        <div style="padding:42px 62px">${body}</div>
      </div>`;
    }
    if (style === 'floral') {
      return `<div class="pg" dir="rtl" style="width:794px;height:1123px;background:${pal.bg};position:relative;overflow:hidden;font-family:'Naskh','Tajawal',serif;color:#1F2430;padding:34px;box-sizing:border-box">
        <div style="height:100%;background:#fff;border:2px solid ${pal.a}66;border-radius:26px;padding:46px 54px;box-sizing:border-box;position:relative">
          <div style="position:absolute;top:0;right:0">${floralCornerSVG(pal.a, pal.s, false, false)}</div>
          <div style="position:absolute;bottom:0;left:0">${floralCornerSVG(pal.a, pal.s, true, true)}</div>
          <div style="text-align:center;margin-bottom:26px">
            <div style="font-family:'Cairo',sans-serif;font-size:14px;color:${pal.a};font-weight:700">${meta}</div>
            <h1 style="font-family:'Cairo',sans-serif;font-size:30px;color:${pal.p};margin:8px 0 6px">كلمة التخرج</h1>
            <div style="width:84px;height:3px;background:${pal.a};margin:0 auto;border-radius:4px"></div>
            ${speaker}
          </div>
          ${body}
        </div>
      </div>`;
    }
    if (style === 'minimal') {
      return `<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Naskh','Tajawal',serif;color:#1F2430;padding:56px 68px;box-sizing:border-box">
        <div style="position:absolute;top:0;left:0;right:0;height:10px;background:${pal.p}"></div>
        <div style="border-right:5px solid ${pal.s};padding-right:18px;margin-bottom:32px">
          <div style="font-family:'Cairo',sans-serif;font-size:14px;color:${pal.a};font-weight:700">${meta}</div>
          <h1 style="font-family:'Cairo',sans-serif;font-size:31px;color:${pal.p};margin:6px 0 2px">كلمة التخرج</h1>
          ${speaker}
        </div>
        ${body}
      </div>`;
    }
    return `<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Naskh','Tajawal',serif;color:#1F2430;padding:56px 64px;box-sizing:border-box">
      <div style="position:absolute;inset:24px;border:2px solid ${pal.p};border-radius:14px;pointer-events:none"></div>
      <div style="position:absolute;inset:30px;border:1px solid ${pal.s};border-radius:10px;pointer-events:none"></div>
      <div style="text-align:center;margin-bottom:28px">
        <div style="font-family:'Cairo',sans-serif;font-size:14px;color:${pal.a};font-weight:700">${meta}</div>
        <h1 style="font-family:'Cairo',sans-serif;font-size:30px;color:${pal.p};margin:8px 0 6px">كلمة التخرج</h1>
        <div style="width:90px;height:4px;background:${pal.s};margin:0 auto;border-radius:4px"></div>
        ${speaker}
      </div>
      ${body}
    </div>`;
  }

  /* ===================== 12 LUXURY GRADUATION PARTY CARDS ===================== */
  function cardDims(st) {
    return CARD_SIZES.find((x) => x.id === (st.card && st.card.size)) || CARD_SIZES[0];
  }

  function cardPageHTML(st, pal) {
    const c = st.card, style = c.style || 'royal_dark';
    const dim = cardDims(st), W = dim.w, H = dim.h;
    const isSq = dim.id === 'square', isSt = dim.id === 'story', isW = !!dim.wide;
    const phSz = isW ? 142 : isSq ? 156 : isSt ? 215 : 184;
    const nameSz = isW ? 36 : isSq ? 38 : isSt ? 44 : 42;
    const padOuter = isW ? '26px 46px' : (isSq ? '42px' : '54px');
    const detailsRows = isW
      ? `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px 24px">${c.date ? `<span>📅 ${esc(c.date)}</span>` : ''}${c.place ? `<span>📍 ${esc(c.place)}</span>` : ''}</div>`
      : `${c.date ? `<div style="margin-bottom:4px">📅 ${esc(c.date)}</div>` : ''}${c.place ? `<div>📍 ${esc(c.place)}</div>` : ''}`;
    const wideWrap = (photoEl, textEl) => isW && c.photo
      ? `<div style="display:flex;align-items:center;justify-content:center;gap:34px;width:100%;max-width:860px;z-index:1">${photoEl}<div style="flex:1;display:flex;flex-direction:column;align-items:center;text-align:center">${textEl}</div></div>`
      : `${photoEl}${textEl}`;

    if (style === 'pearl_floral') {
      const ph = c.photo ? `<div style="padding:6px;border-radius:50%;border:2px solid ${pal.s};background:#fff;box-shadow:0 10px 26px rgba(0,0,0,.1);margin-bottom:${isW ? 0 : 16}px;flex:none"><img src="${c.photo}" style="width:${phSz}px;height:${phSz}px;border-radius:50%;object-fit:cover;display:block"></div>` : '';
      const txt = `
        <div style="margin-bottom:${isW ? 4 : 8}px">${capSVG(pal.a, isW ? 42 : 54)}</div>
        <div style="font-size:${isW ? 15.5 : 17}px;color:${pal.a};font-weight:800;letter-spacing:.5px;margin-bottom:${isW ? 8 : 14}px">${esc(c.headline)}</div>
        <div style="font-size:${nameSz}px;font-weight:800;color:${pal.p};line-height:1.22;margin-bottom:4px">${esc(c.name)}</div>
        <div style="width:110px;height:3px;background:linear-gradient(90deg,transparent,${pal.s},transparent);margin:6px auto 10px"></div>
        <div style="font-size:${isW ? 18 : 20}px;color:${pal.a};font-weight:700;margin-bottom:${isW ? 14 : 22}px">${esc(c.sub)}</div>
        <div style="background:#fff;border:1.5px solid ${pal.a}55;border-radius:18px;padding:${isW ? '12px 24px' : '18px 34px'};min-width:${isW ? '78%' : '70%'};font-family:'Tajawal',sans-serif;font-size:${isW ? 17 : 18.5}px;line-height:1.8;color:#2D2430;box-shadow:0 6px 20px rgba(0,0,0,.04)">${detailsRows}</div>
        <div style="margin-top:${isW ? 12 : 22}px;font-size:${isW ? 17 : 19}px;color:${pal.p};font-weight:800">${esc(c.note)}</div>`;
      return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:linear-gradient(160deg,#FFFDF9 0%,${pal.bg} 55%,${pal.soft} 100%);color:${pal.p};position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:${padOuter};text-align:center;box-sizing:border-box">
        <div style="position:absolute;inset:${isW ? 16 : 22}px;border:2px solid ${pal.a}77;border-radius:${isW ? 22 : 30}px;pointer-events:none"></div>
        <div style="position:absolute;inset:${isW ? 24 : 32}px;border:1px solid ${pal.s};border-radius:${isW ? 16 : 22}px;pointer-events:none"></div>
        <div style="position:absolute;top:12px;right:12px;pointer-events:none">${floralCornerSVG(pal.a, pal.s, true, false)}</div>
        <div style="position:absolute;top:12px;left:12px;pointer-events:none">${floralCornerSVG(pal.a, pal.s, false, false)}</div>
        <div style="position:absolute;bottom:12px;right:12px;pointer-events:none">${floralCornerSVG(pal.a, pal.s, true, true)}</div>
        <div style="position:absolute;bottom:12px;left:12px;pointer-events:none">${floralCornerSVG(pal.a, pal.s, false, true)}</div>
        ${wideWrap(ph, txt)}
      </div>`;
    }

    if (style === 'gold_arch') {
      const archRad = isW ? '120px 120px 22px 22px' : '360px 360px 26px 26px';
      const innerRad = isW ? '112px 112px 16px 16px' : '350px 350px 18px 18px';
      const ph = c.photo ? `<img src="${c.photo}" style="width:${phSz}px;height:${phSz}px;border-radius:50%;object-fit:cover;border:5px solid ${pal.s};box-shadow:0 12px 30px rgba(0,0,0,.35);margin-bottom:${isW ? 0 : 16}px;flex:none">` : '';
      const txt = `
        <div style="margin-bottom:${isW ? 4 : 8}px">${capSVG(pal.s, isW ? 44 : 58)}</div>
        <div style="font-size:${isW ? 15.5 : 17}px;color:${pal.s};font-weight:700;margin-bottom:${isW ? 8 : 14}px">${esc(c.headline)}</div>
        <div style="font-size:${nameSz}px;font-weight:800;line-height:1.22;margin-bottom:6px">${esc(c.name)}</div>
        <div style="font-size:${isW ? 17.5 : 19.5}px;color:#E2E8F0;font-weight:600;margin-bottom:${isW ? 14 : 22}px">${esc(c.sub)}</div>
        <div style="background:rgba(255,255,255,.11);border:1.5px solid ${pal.s}88;border-radius:14px;padding:${isW ? '12px 22px' : '16px 28px'};min-width:76%;font-family:'Tajawal',sans-serif;font-size:${isW ? 16.5 : 18}px;line-height:1.8">${detailsRows}</div>
        <div style="margin-top:${isW ? 12 : 22}px;font-size:${isW ? 17 : 19}px;color:${pal.s};font-weight:700">${esc(c.note)}</div>`;
      return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:linear-gradient(160deg,${pal.p2} 0%,${pal.p} 100%);color:#fff;position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;align-items:center;justify-content:center;padding:${isW ? 22 : 34}px;box-sizing:border-box">
        <div style="width:100%;height:100%;border:3px solid ${pal.s};border-radius:${archRad};background:linear-gradient(180deg,rgba(255,255,255,.07) 0%,rgba(0,0,0,.18) 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:${isW ? '22px 42px' : '42px 36px 34px'};text-align:center;box-sizing:border-box;position:relative">
          <div style="position:absolute;inset:10px;border:1px solid ${pal.s}66;border-radius:${innerRad};pointer-events:none"></div>
          ${wideWrap(ph, txt)}
        </div>
      </div>`;
    }

    if (style === 'marble_gold') {
      const ph = c.photo ? `<img src="${c.photo}" style="width:${phSz}px;height:${phSz}px;border-radius:50%;object-fit:cover;border:5px solid ${pal.s};box-shadow:0 10px 26px rgba(15,23,42,.15);margin-bottom:${isW ? 0 : 18}px;flex:none">` : '';
      const txt = `
        <div style="margin-bottom:${isW ? 4 : 10}px">${capSVG(pal.p, isW ? 44 : 56)}</div>
        <div style="display:inline-block;background:${pal.p};color:${pal.s};font-size:${isW ? 14.5 : 16}px;font-weight:800;padding:5px 20px;border-radius:30px;margin-bottom:${isW ? 10 : 18}px">${esc(c.headline)}</div>
        <div style="font-size:${nameSz}px;font-weight:800;color:${pal.p};line-height:1.22;margin-bottom:5px">${esc(c.name)}</div>
        <div style="font-size:${isW ? 18 : 20}px;color:${pal.a};font-weight:700;margin-bottom:${isW ? 14 : 24}px">${esc(c.sub)}</div>
        <div style="background:#fff;border:1.5px solid ${pal.s};border-radius:14px;padding:${isW ? '12px 24px' : '18px 32px'};min-width:74%;font-family:'Tajawal',sans-serif;font-size:${isW ? 17 : 18.5}px;line-height:1.8;color:#1F2430;box-shadow:0 6px 20px rgba(0,0,0,.05)">${detailsRows}</div>
        <div style="margin-top:${isW ? 12 : 24}px;font-size:${isW ? 17 : 19}px;color:${pal.p};font-weight:800">${esc(c.note)}</div>`;
      return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:linear-gradient(135deg,#FFFFFF 0%,${pal.bg} 48%,#FFFFFF 100%);color:${pal.p};position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:${padOuter};text-align:center;box-sizing:border-box">
        <div style="position:absolute;top:-40px;left:-60px;width:320px;height:320px;border-radius:50%;background:radial-gradient(circle,${pal.s}26 0%,transparent 70%)"></div>
        <div style="position:absolute;bottom:-50px;right:-60px;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle,${pal.a}1E 0%,transparent 70%)"></div>
        <div style="position:absolute;inset:${isW ? 16 : 24}px;border:3px solid ${pal.s};pointer-events:none"></div>
        <div style="position:absolute;inset:${isW ? 24 : 34}px;border:1.2px solid ${pal.p}55;pointer-events:none"></div>
        ${wideWrap(ph, txt)}
      </div>`;
    }

    if (style === 'photo_frame') {
      if (isW) {
        return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:${pal.p};color:#fff;position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;flex-direction:row;box-sizing:border-box">
          <div style="flex:0 0 38%;background:linear-gradient(150deg,${pal.bg} 0%,${pal.soft} 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;border-left:7px solid ${pal.s};padding:22px;box-sizing:border-box">
            ${c.photo
              ? `<div style="padding:7px;border-radius:50%;background:#fff;border:4px solid ${pal.s};box-shadow:0 12px 26px rgba(0,0,0,.18)"><img src="${c.photo}" style="width:210px;height:210px;border-radius:50%;object-fit:cover;display:block"></div>`
              : `<div style="width:180px;height:180px;border-radius:50%;background:#fff;border:4px dashed ${pal.a};display:flex;flex-direction:column;align-items:center;justify-content:center;color:${pal.p}">${capSVG(pal.p, 68)}<span style="font-size:13px;font-weight:700;color:${pal.a};margin-top:4px">أضف صورة الخريج</span></div>`}
          </div>
          <div style="flex:1;background:linear-gradient(170deg,${pal.p} 0%,${pal.p2} 100%);padding:28px 36px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
            <div style="background:${pal.s};color:${pal.p2};padding:5px 20px;border-radius:24px;font-size:14.5px;font-weight:800;margin-bottom:14px">${esc(c.headline)}</div>
            <div style="font-size:${nameSz}px;font-weight:800;line-height:1.22;margin-bottom:6px">${esc(c.name)}</div>
            <div style="font-size:18.5px;color:${pal.s};font-weight:700;margin-bottom:18px">${esc(c.sub)}</div>
            <div style="background:rgba(255,255,255,.1);border:1px solid ${pal.s}77;border-radius:14px;padding:12px 24px;min-width:84%;font-family:'Tajawal',sans-serif;font-size:17px;line-height:1.8">${detailsRows}</div>
            <div style="margin-top:16px;font-size:17.5px;color:${pal.s};font-weight:700">${esc(c.note)}</div>
          </div>
        </div>`;
      }
      const topH = Math.round(H * 0.48);
      return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:${pal.p};color:#fff;position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;flex-direction:column;box-sizing:border-box">
        <div style="height:${topH}px;background:linear-gradient(150deg,${pal.bg} 0%,${pal.soft} 100%);position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;border-bottom:7px solid ${pal.s}">
          <div style="position:absolute;top:18px;background:${pal.p};color:${pal.s};padding:6px 22px;border-radius:24px;font-size:15.5px;font-weight:800;box-shadow:0 4px 14px rgba(0,0,0,.18)">${esc(c.headline)}</div>
          ${c.photo
            ? `<div style="margin-top:34px;padding:8px;border-radius:50%;background:#fff;border:4px solid ${pal.s};box-shadow:0 14px 32px rgba(0,0,0,.18)"><img src="${c.photo}" style="width:${phSz + 52}px;height:${phSz + 52}px;border-radius:50%;object-fit:cover;display:block"></div>`
            : `<div style="margin-top:24px;width:190px;height:190px;border-radius:50%;background:#fff;border:4px dashed ${pal.a};display:flex;flex-direction:column;align-items:center;justify-content:center;color:${pal.p}">${capSVG(pal.p, 74)}<span style="font-size:13px;font-weight:700;color:${pal.a};margin-top:4px">أضف صورة الخريج</span></div>`}
        </div>
        <div style="flex:1;background:linear-gradient(170deg,${pal.p} 0%,${pal.p2} 100%);padding:28px 42px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
          <div style="font-size:${nameSz}px;font-weight:800;line-height:1.25;margin-bottom:6px">${esc(c.name)}</div>
          <div style="font-size:20px;color:${pal.s};font-weight:700;margin-bottom:20px">${esc(c.sub)}</div>
          <div style="background:rgba(255,255,255,.1);border:1px solid ${pal.s}77;border-radius:16px;padding:15px 30px;min-width:78%;font-family:'Tajawal',sans-serif;font-size:18px;line-height:1.85">${detailsRows}</div>
          <div style="margin-top:18px;font-size:18.5px;color:${pal.s};font-weight:700">${esc(c.note)}</div>
        </div>
      </div>`;
    }

    if (style === 'confetti') {
      const ph = c.photo ? `<img src="${c.photo}" style="width:${phSz}px;height:${phSz}px;border-radius:50%;object-fit:cover;border:5px solid ${pal.a};margin-bottom:${isW ? 0 : 16}px;flex:none">` : '';
      const txt = `
        <div style="background:${pal.s};color:${pal.p2};font-size:${isW ? 15 : 16.5}px;font-weight:800;padding:6px 24px;border-radius:30px;margin-bottom:${isW ? 10 : 16}px;box-shadow:0 4px 12px rgba(0,0,0,.12)">${esc(c.headline)}</div>
        ${!c.photo ? `<div style="margin-bottom:${isW ? 4 : 10}px">${capSVG(pal.p, isW ? 46 : 62)}</div>` : ''}
        <div style="font-size:${nameSz}px;font-weight:800;color:${pal.p};line-height:1.22;margin-bottom:5px">${esc(c.name)}</div>
        <div style="font-size:${isW ? 18 : 19.5}px;color:${pal.a};font-weight:700;margin-bottom:${isW ? 14 : 22}px">${esc(c.sub)}</div>
        <div style="background:${pal.bg};border:1.5px solid ${pal.a}55;border-radius:16px;padding:${isW ? '12px 24px' : '16px 28px'};min-width:80%;font-family:'Tajawal',sans-serif;font-size:${isW ? 16.5 : 18}px;line-height:1.8;color:#1F2430">${detailsRows}</div>
        <div style="margin-top:${isW ? 12 : 20}px;font-size:${isW ? 17 : 19}px;color:${pal.p};font-weight:800">✨ ${esc(c.note)} ✨</div>`;
      return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:linear-gradient(145deg,${pal.p} 0%,${pal.p2} 100%);position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;align-items:center;justify-content:center;padding:${isW ? 26 : 44}px;box-sizing:border-box">
        <div style="position:absolute;top:16px;right:24px;width:20px;height:20px;border-radius:50%;background:${pal.s};opacity:.85"></div>
        <div style="position:absolute;top:52px;left:32px;width:14px;height:14px;border-radius:50%;background:${pal.a};opacity:.9"></div>
        <div style="position:absolute;bottom:20px;left:28px;width:22px;height:22px;border-radius:50%;background:${pal.s};opacity:.75"></div>
        <div style="position:absolute;top:14px;left:130px;font-size:24px;color:${pal.s}">✦</div>
        <div style="position:absolute;bottom:14px;right:140px;font-size:26px;color:${pal.s}">✦</div>
        <div style="width:100%;height:100%;background:#FFFDF9;color:${pal.p};border-radius:24px;border:3px solid ${pal.s};box-shadow:0 20px 44px rgba(0,0,0,.3);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:${isW ? '22px 34px' : '38px 34px'};text-align:center;box-sizing:border-box;position:relative">
          ${wideWrap(ph, txt)}
        </div>
      </div>`;
    }

    if (style === 'split_royal') {
      if (isW) {
        return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:${pal.bg};color:${pal.p};position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;flex-direction:row;box-sizing:border-box">
          <div style="flex:0 0 36%;background:linear-gradient(155deg,${pal.p} 0%,${pal.p2} 100%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:26px;text-align:center;border-left:8px solid ${pal.s};box-sizing:border-box">
            <div style="margin-bottom:8px">${capSVG(pal.s, 54)}</div>
            <div style="font-size:17px;color:${pal.s};font-weight:800;line-height:1.45">${esc(c.headline)}</div>
            ${c.photo ? `<img src="${c.photo}" style="width:154px;height:154px;border-radius:50%;object-fit:cover;border:5px solid ${pal.s};margin-top:16px;box-shadow:0 12px 26px rgba(0,0,0,.3)">` : ''}
          </div>
          <div style="flex:1;padding:28px 38px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
            <div style="font-size:${nameSz}px;font-weight:800;color:${pal.p};line-height:1.22;margin-bottom:6px">${esc(c.name)}</div>
            <div style="font-size:18.5px;color:${pal.a};font-weight:700;margin-bottom:18px">${esc(c.sub)}</div>
            <div style="background:#fff;border:2px solid ${pal.s};border-radius:14px;padding:14px 26px;min-width:84%;font-family:'Tajawal',sans-serif;font-size:17.5px;line-height:1.8;color:#1F2430;box-shadow:0 6px 18px rgba(0,0,0,.05)">${detailsRows}</div>
            <div style="margin-top:16px;font-size:18px;color:${pal.p};font-weight:800">${esc(c.note)}</div>
          </div>
        </div>`;
      }
      return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:${pal.bg};color:${pal.p};position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;flex-direction:column;box-sizing:border-box">
        <div style="flex:0 0 43%;background:linear-gradient(155deg,${pal.p} 0%,${pal.p2} 100%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:30px;text-align:center;border-bottom:8px solid ${pal.s};position:relative">
          <div style="margin-bottom:8px">${capSVG(pal.s, 56)}</div>
          <div style="font-size:18px;color:${pal.s};font-weight:800">${esc(c.headline)}</div>
          ${c.photo ? `<img src="${c.photo}" style="width:${phSz}px;height:${phSz}px;border-radius:50%;object-fit:cover;border:5px solid ${pal.s};margin-top:16px;box-shadow:0 12px 26px rgba(0,0,0,.3)">` : ''}
        </div>
        <div style="flex:1;padding:32px 44px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
          <div style="font-size:${nameSz}px;font-weight:800;color:${pal.p};line-height:1.25;margin-bottom:8px">${esc(c.name)}</div>
          <div style="font-size:20px;color:${pal.a};font-weight:700;margin-bottom:22px">${esc(c.sub)}</div>
          <div style="background:#fff;border:2px solid ${pal.s};border-radius:16px;padding:18px 32px;min-width:78%;font-family:'Tajawal',sans-serif;font-size:18.5px;line-height:1.85;color:#1F2430;box-shadow:0 6px 18px rgba(0,0,0,.05)">${detailsRows}</div>
          <div style="margin-top:22px;font-size:19px;color:${pal.p};font-weight:800">${esc(c.note)}</div>
        </div>
      </div>`;
    }

    if (style === 'andalus') {
      const ph = c.photo ? `<img src="${c.photo}" style="width:${phSz}px;height:${phSz}px;border-radius:50%;object-fit:cover;border:5px solid ${pal.s};margin-bottom:${isW ? 0 : 16}px;box-shadow:0 10px 28px rgba(0,0,0,.35);flex:none">` : '';
      const txt = `
        <div style="margin-bottom:${isW ? 4 : 8}px">${capSVG(pal.s, isW ? 44 : 58)}</div>
        <div style="font-size:${isW ? 15.5 : 17.5}px;color:${pal.s};font-weight:800;margin-bottom:${isW ? 8 : 14}px">${esc(c.headline)}</div>
        <div style="font-size:${nameSz}px;font-weight:800;line-height:1.22;margin-bottom:5px">${esc(c.name)}</div>
        <div style="font-size:${isW ? 18 : 20}px;color:#E2E8F0;font-weight:600;margin-bottom:${isW ? 14 : 24}px">${esc(c.sub)}</div>
        <div style="background:rgba(0,0,0,.22);border:1.5px solid ${pal.s};border-radius:10px;padding:${isW ? '12px 24px' : '18px 32px'};min-width:74%;font-family:'Tajawal',sans-serif;font-size:${isW ? 17 : 18.5}px;line-height:1.8">${detailsRows}</div>
        <div style="margin-top:${isW ? 12 : 24}px;font-size:${isW ? 17.5 : 19.5}px;color:${pal.s};font-weight:700">${esc(c.note)}</div>`;
      return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:linear-gradient(160deg,${pal.p} 0%,${pal.p2} 100%);color:#fff;position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:${padOuter};text-align:center;box-sizing:border-box">
        <div style="position:absolute;inset:${isW ? 14 : 20}px;border:3px solid ${pal.s};pointer-events:none"></div>
        <div style="position:absolute;inset:${isW ? 22 : 30}px;border:1.2px solid ${pal.s}88;pointer-events:none"></div>
        <div style="position:absolute;top:${isW ? 18 : 24}px;left:${isW ? 18 : 24}px">${starCornerSVG(pal.s)}</div>
        <div style="position:absolute;top:${isW ? 18 : 24}px;right:${isW ? 18 : 24}px;transform:scaleX(-1)">${starCornerSVG(pal.s)}</div>
        <div style="position:absolute;bottom:${isW ? 18 : 24}px;left:${isW ? 18 : 24}px;transform:scaleY(-1)">${starCornerSVG(pal.s)}</div>
        <div style="position:absolute;bottom:${isW ? 18 : 24}px;right:${isW ? 18 : 24}px;transform:scale(-1,-1)">${starCornerSVG(pal.s)}</div>
        ${wideWrap(ph, txt)}
      </div>`;
    }

    if (style === 'lavender_glow') {
      const ph = c.photo
        ? `<img src="${c.photo}" style="width:${phSz}px;height:${phSz}px;border-radius:50%;object-fit:cover;border:6px solid #fff;box-shadow:0 0 0 3px ${pal.a}88,0 12px 28px rgba(0,0,0,.12);margin-bottom:${isW ? 0 : 18}px;flex:none">`
        : (!isW ? `<div style="width:94px;height:94px;border-radius:50%;background:#fff;border:2px solid ${pal.a}66;display:flex;align-items:center;justify-content:center;margin-bottom:16px;box-shadow:0 8px 22px rgba(0,0,0,.06)">${capSVG(pal.p, 52)}</div>` : '');
      const txt = `
        <div style="font-size:${isW ? 15.5 : 17}px;color:${pal.a};font-weight:800;margin-bottom:${isW ? 10 : 16}px">✦ ${esc(c.headline)} ✦</div>
        ${isW && !c.photo ? `<div style="margin-bottom:6px">${capSVG(pal.p, 44)}</div>` : ''}
        <div style="font-size:${nameSz}px;font-weight:800;color:${pal.p};line-height:1.22;margin-bottom:5px">${esc(c.name)}</div>
        <div style="font-size:${isW ? 18 : 20}px;color:${pal.a};font-weight:700;margin-bottom:${isW ? 14 : 24}px">${esc(c.sub)}</div>
        <div style="background:#fff;border:1.5px solid ${pal.a}44;border-radius:22px;padding:${isW ? '12px 24px' : '18px 34px'};min-width:74%;font-family:'Tajawal',sans-serif;font-size:${isW ? 17 : 18.5}px;line-height:1.8;color:#2D2430;box-shadow:0 8px 24px rgba(0,0,0,.04)">${detailsRows}</div>
        <div style="margin-top:${isW ? 12 : 24}px;font-size:${isW ? 17 : 19}px;color:${pal.p};font-weight:800">${esc(c.note)}</div>`;
      return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:linear-gradient(150deg,${pal.bg} 0%,${pal.soft} 50%,#FFFFFF 100%);color:${pal.p};position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:${padOuter};text-align:center;box-sizing:border-box">
        <div style="position:absolute;top:10%;left:50%;margin-left:-180px;width:360px;height:360px;border-radius:50%;background:radial-gradient(circle,${pal.a}2E 0%,transparent 70%)"></div>
        <div style="position:absolute;inset:${isW ? 18 : 26}px;border:2px solid ${pal.a}66;border-radius:${isW ? 28 : 42}px;pointer-events:none"></div>
        <div style="position:absolute;inset:${isW ? 26 : 36}px;border:1px solid ${pal.s}88;border-radius:${isW ? 22 : 34}px;pointer-events:none"></div>
        ${wideWrap(ph, txt)}
      </div>`;
    }

    if (style === 'vip_ticket') {
      if (isW) {
        return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:linear-gradient(155deg,${pal.p2} 0%,${pal.p} 100%);position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;align-items:center;justify-content:center;padding:28px;box-sizing:border-box">
          <div style="width:100%;height:100%;background:#FFFDF8;color:${pal.p};border-radius:20px;border:3px solid ${pal.s};position:relative;display:flex;flex-direction:row;box-sizing:border-box;overflow:hidden">
            <div style="flex:1;padding:26px 32px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
              <div style="display:inline-flex;align-items:center;gap:8px;background:${pal.p};color:${pal.s};font-size:14px;font-weight:800;padding:5px 18px;border-radius:30px;margin-bottom:12px">VIP · ${esc(c.headline)}</div>
              ${c.photo ? `<img src="${c.photo}" style="width:118px;height:118px;border-radius:50%;object-fit:cover;border:4px solid ${pal.s};margin-bottom:10px">` : `<div style="margin-bottom:6px">${capSVG(pal.p, 48)}</div>`}
              <div style="font-size:${nameSz}px;font-weight:800;color:${pal.p};line-height:1.22;margin-bottom:5px">${esc(c.name)}</div>
              <div style="font-size:18px;color:${pal.a};font-weight:700">${esc(c.sub)}</div>
            </div>
            <div style="position:relative;width:0;border-left:3px dashed ${pal.s};margin:24px 0">
              <div style="position:absolute;top:-44px;left:-22px;width:40px;height:40px;border-radius:50%;background:${pal.p2};border:3px solid ${pal.s}"></div>
              <div style="position:absolute;bottom:-44px;left:-22px;width:40px;height:40px;border-radius:50%;background:${pal.p2};border:3px solid ${pal.s}"></div>
            </div>
            <div style="flex:0 0 34%;padding:26px 24px;background:${pal.bg};text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;box-sizing:border-box">
              <div style="font-size:13px;font-weight:800;color:${pal.a};letter-spacing:1px">تفاصيل الحفل</div>
              <div style="font-family:'Tajawal',sans-serif;font-size:17px;font-weight:700;line-height:1.9;color:#1F2430">
                ${c.date ? `<div style="margin-bottom:6px">📅 ${esc(c.date)}</div>` : ''}
                ${c.place ? `<div>📍 ${esc(c.place)}</div>` : ''}
              </div>
              <div style="width:60px;height:2px;background:${pal.s}"></div>
              <div style="font-size:16px;color:${pal.p};font-weight:800">${esc(c.note)}</div>
            </div>
          </div>
        </div>`;
      }
      return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:linear-gradient(155deg,${pal.p2} 0%,${pal.p} 100%);position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;align-items:center;justify-content:center;padding:40px;box-sizing:border-box">
        <div style="width:100%;height:100%;background:#FFFDF8;color:${pal.p};border-radius:24px;border:3px solid ${pal.s};position:relative;display:flex;flex-direction:column;box-sizing:border-box;overflow:hidden">
          <div style="flex:1;padding:34px 36px 22px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">
            <div style="display:inline-flex;align-items:center;gap:8px;background:${pal.p};color:${pal.s};font-size:14.5px;font-weight:800;padding:6px 20px;border-radius:30px;margin-bottom:16px">VIP · ${esc(c.headline)}</div>
            ${c.photo ? `<img src="${c.photo}" style="width:${phSz - 10}px;height:${phSz - 10}px;border-radius:50%;object-fit:cover;border:4px solid ${pal.s};margin-bottom:14px">` : `<div style="margin-bottom:10px">${capSVG(pal.p, 58)}</div>`}
            <div style="font-size:${nameSz}px;font-weight:800;color:${pal.p};line-height:1.25;margin-bottom:6px">${esc(c.name)}</div>
            <div style="font-size:19.5px;color:${pal.a};font-weight:700">${esc(c.sub)}</div>
          </div>
          <div style="position:relative;height:0;border-top:3px dashed ${pal.s};margin:0 28px">
            <div style="position:absolute;top:-22px;left:-48px;width:40px;height:40px;border-radius:50%;background:${pal.p2};border:3px solid ${pal.s}"></div>
            <div style="position:absolute;top:-22px;right:-48px;width:40px;height:40px;border-radius:50%;background:${pal.p2};border:3px solid ${pal.s}"></div>
          </div>
          <div style="padding:26px 40px 30px;background:${pal.bg};text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px">
            <div style="font-family:'Tajawal',sans-serif;font-size:19px;font-weight:700;line-height:1.8;color:#1F2430">${detailsRows}</div>
            <div style="font-size:18px;color:${pal.p};font-weight:800">${esc(c.note)}</div>
          </div>
        </div>
      </div>`;
    }

    if (style === 'polaroid') {
      if (isW) {
        return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:linear-gradient(155deg,${pal.soft} 0%,${pal.bg} 100%);position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;align-items:center;justify-content:center;padding:28px;box-sizing:border-box">
          <div style="width:100%;height:100%;background:#fff;border-radius:14px;padding:20px;box-shadow:0 18px 42px rgba(15,23,42,.15);border:1.5px solid #E5DFD3;display:flex;flex-direction:row;gap:24px;box-sizing:border-box;text-align:center">
            <div style="flex:0 0 42%;border-radius:10px;background:linear-gradient(145deg,${pal.p} 0%,${pal.p2} 100%);overflow:hidden;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;border:2px solid ${pal.s}">
              ${c.photo
                ? `<img src="${c.photo}" style="width:100%;height:100%;object-fit:cover">`
                : `${capSVG(pal.s, 72)}<div style="color:${pal.s};font-size:15.5px;font-weight:800;margin-top:8px;padding:0 12px">${esc(c.headline)}</div>`}
              <div style="position:absolute;bottom:12px;right:12px;background:${pal.s};color:${pal.p2};font-size:13px;font-weight:800;padding:4px 14px;border-radius:20px">${esc(c.headline)}</div>
            </div>
            <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px">
              <div style="font-size:${nameSz}px;font-weight:800;color:${pal.p};line-height:1.22;margin-bottom:4px">${esc(c.name)}</div>
              <div style="font-size:18px;color:${pal.a};font-weight:700;margin-bottom:16px">${esc(c.sub)}</div>
              <div style="background:${pal.bg};border-radius:12px;padding:12px 20px;width:92%;font-family:'Tajawal',sans-serif;font-size:17px;line-height:1.8;color:#1F2430">${detailsRows}</div>
              <div style="margin-top:16px;font-size:17.5px;color:${pal.p};font-weight:800">${esc(c.note)}</div>
            </div>
          </div>
        </div>`;
      }
      const picH = Math.round(H * 0.44);
      return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:linear-gradient(155deg,${pal.soft} 0%,${pal.bg} 100%);position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;align-items:center;justify-content:center;padding:42px;box-sizing:border-box">
        <div style="width:100%;height:100%;background:#fff;border-radius:14px;padding:24px 24px 30px;box-shadow:0 18px 42px rgba(15,23,42,.15);border:1.5px solid #E5DFD3;display:flex;flex-direction:column;box-sizing:border-box;text-align:center">
          <div style="height:${picH}px;border-radius:10px;background:linear-gradient(145deg,${pal.p} 0%,${pal.p2} 100%);overflow:hidden;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;border:2px solid ${pal.s}">
            ${c.photo
              ? `<img src="${c.photo}" style="width:100%;height:100%;object-fit:cover">`
              : `${capSVG(pal.s, 84)}<div style="color:${pal.s};font-size:17px;font-weight:800;margin-top:8px">${esc(c.headline)}</div>`}
            <div style="position:absolute;bottom:14px;right:14px;background:${pal.s};color:${pal.p2};font-size:14px;font-weight:800;padding:5px 16px;border-radius:20px">${esc(c.headline)}</div>
          </div>
          <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px 16px 4px">
            <div style="font-size:${nameSz}px;font-weight:800;color:${pal.p};line-height:1.25;margin-bottom:4px">${esc(c.name)}</div>
            <div style="font-size:19.5px;color:${pal.a};font-weight:700;margin-bottom:16px">${esc(c.sub)}</div>
            <div style="background:${pal.bg};border-radius:12px;padding:12px 26px;width:88%;font-family:'Tajawal',sans-serif;font-size:18px;line-height:1.8;color:#1F2430">${detailsRows}</div>
            <div style="margin-top:16px;font-size:18.5px;color:${pal.p};font-weight:800">${esc(c.note)}</div>
          </div>
        </div>
      </div>`;
    }

    if (style === 'spotlight') {
      const ph = c.photo ? `<img src="${c.photo}" style="width:${phSz}px;height:${phSz}px;border-radius:50%;object-fit:cover;border:5px solid ${pal.s};box-shadow:0 0 36px ${pal.s}55;margin-bottom:${isW ? 0 : 20}px;flex:none">` : '';
      const txt = `
        <div style="margin-bottom:${isW ? 4 : 10}px">${capSVG(pal.s, isW ? 44 : 60)}</div>
        <div style="font-size:${isW ? 15.5 : 17}px;letter-spacing:1.2px;color:${pal.s};font-weight:800;margin-bottom:${isW ? 8 : 18}px">${esc(c.headline)}</div>
        <div style="font-size:${nameSz + 2}px;font-weight:800;line-height:1.2;margin-bottom:6px">${esc(c.name)}</div>
        <div style="width:120px;height:3px;background:linear-gradient(90deg,transparent,${pal.s},transparent);margin:6px auto 10px"></div>
        <div style="font-size:${isW ? 18 : 20}px;color:#CBD5E1;font-weight:600;margin-bottom:${isW ? 14 : 26}px">${esc(c.sub)}</div>
        <div style="background:rgba(255,255,255,.07);border:1.2px solid ${pal.s}77;border-radius:14px;padding:${isW ? '12px 24px' : '18px 32px'};min-width:74%;font-family:'Tajawal',sans-serif;font-size:${isW ? 17 : 18.5}px;line-height:1.8">${detailsRows}</div>
        <div style="margin-top:${isW ? 12 : 26}px;font-size:${isW ? 17 : 19}px;color:${pal.s};font-weight:700">${esc(c.note)}</div>`;
      return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:#090C14;color:#fff;position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:${padOuter};text-align:center;box-sizing:border-box">
        <div style="position:absolute;top:-60px;left:50%;margin-left:-270px;width:540px;height:540px;border-radius:50%;background:radial-gradient(circle,${pal.s}38 0%,${pal.p}28 45%,transparent 72%)"></div>
        <div style="position:absolute;inset:${isW ? 16 : 24}px;border:1.5px solid ${pal.s}88;border-radius:18px;pointer-events:none"></div>
        ${wideWrap(ph, txt)}
      </div>`;
    }

    // Default: 'royal_dark'
    const ph = c.photo ? `<img src="${c.photo}" style="width:${phSz}px;height:${phSz}px;border-radius:50%;object-fit:cover;border:6px solid ${pal.s};box-shadow:0 12px 32px rgba(0,0,0,.35);margin-bottom:${isW ? 0 : 18}px;flex:none">` : '';
    const txt = `
      <div style="margin-bottom:${isW ? 4 : 10}px">${capSVG(pal.s, isW ? 46 : 62)}</div>
      <div style="font-size:${isW ? 16 : 18}px;letter-spacing:1px;color:${pal.s};font-weight:800;margin-bottom:${isW ? 8 : 16}px">${esc(c.headline)}</div>
      <div style="font-size:${nameSz}px;font-weight:800;line-height:1.22;margin-bottom:6px">${esc(c.name)}</div>
      <div style="font-size:${isW ? 18 : 20}px;color:#D9E2EC;font-weight:600;margin-bottom:${isW ? 14 : 26}px">${esc(c.sub)}</div>
      <div style="background:rgba(255,255,255,.1);border:1.2px solid ${pal.s}80;border-radius:14px;padding:${isW ? '12px 24px' : '18px 30px'};min-width:74%;font-family:'Tajawal',sans-serif;font-size:${isW ? 17 : 18.5}px;line-height:1.85">${detailsRows}</div>
      <div style="margin-top:${isW ? 12 : 26}px;font-size:${isW ? 17 : 19}px;color:${pal.s};font-weight:700">${esc(c.note)}</div>`;
    return `<div class="pg" dir="rtl" style="width:${W}px;height:${H}px;background:linear-gradient(155deg,${pal.p} 0%,${pal.p2} 100%);color:#fff;position:relative;overflow:hidden;font-family:'Cairo','Tajawal',sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:${padOuter};text-align:center;box-sizing:border-box">
      <div style="position:absolute;inset:${isW ? 14 : 22}px;border:3px solid ${pal.s};border-radius:20px;pointer-events:none"></div>
      <div style="position:absolute;inset:${isW ? 22 : 32}px;border:1px solid ${pal.s}77;border-radius:14px;pointer-events:none"></div>
      ${wideWrap(ph, txt)}
    </div>`;
  }

  /* ===================== EXPORTS (PDF, PNG, STYLED WORD) ===================== */
  async function exportRealPDF(html, filename, ctx) {
    const stage = document.getElementById('stage');
    stage.innerHTML = html;
    const pg = stage.firstElementChild;
    ctx.setBusy('أجهّز ملف PDF نصي حقيقي…');
    try {
      const blob = await window.PX.pdf([pg], null, { title: filename, lang: 'ar' });
      await ctx.dl.save({ filename: filename + '.pdf', data: blob });
      ctx.toast('نزل ملف الـ PDF بنجاح!');
    } catch (e) {
      ctx.toast('صار خطأ بتصدير الـ PDF.');
    } finally {
      stage.innerHTML = '';
      ctx.setBusy(null);
    }
  }

  async function exportCardPNG(html, filename, ctx) {
    const stage = document.getElementById('stage');
    stage.innerHTML = html;
    const pg = stage.firstElementChild;
    ctx.setBusy('أجهّز صورة الكارت بدقة عالية…');
    try {
      await window.EXP.load('lib/html2canvas.min.js');
      const cv = await window.html2canvas(pg, { scale: 2, useCORS: true, logging: false, backgroundColor: null });
      const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
      await ctx.dl.save({ filename: filename + '.png', data: blob });
      ctx.toast('نزلت صورة الكارت بدقة عالية!');
    } catch (e) {
      ctx.toast('صار خطأ بتصدير الصورة.');
    } finally {
      stage.innerHTML = '';
      ctx.setBusy(null);
    }
  }

  async function exportStyledWord(title, subtitle, lines, filename, en, pal, ctx) {
    ctx.setBusy('أجهّز ملف Word مصمّم…');
    try {
      await window.EXP.load('lib/docx.iife.js');
      const D = window.docx;
      const pHex = hexNoHash(pal.p), aHex = hexNoHash(pal.a), sHex = hexNoHash(pal.s);
      const fontHead = en ? 'Calibri' : 'Cairo';
      const fontBody = en ? 'Calibri' : 'Simplified Arabic';

      const headerTable = new D.Table({
        width: { size: 100, type: D.WidthType.PERCENTAGE },
        visuallyRightToLeft: !en,
        rows: [
          new D.TableRow({
            children: [
              new D.TableCell({
                shading: { fill: pHex, type: D.ShadingType.CLEAR, color: 'auto' },
                margins: { top: 240, bottom: 240, left: 280, right: 280 },
                borders: {
                  top: { style: D.BorderStyle.NONE, size: 0, color: pHex },
                  left: { style: D.BorderStyle.NONE, size: 0, color: pHex },
                  right: { style: D.BorderStyle.NONE, size: 0, color: pHex },
                  bottom: { style: D.BorderStyle.SINGLE, size: 24, color: sHex },
                },
                children: [
                  new D.Paragraph({
                    bidirectional: !en,
                    alignment: D.AlignmentType.CENTER,
                    spacing: { after: 80 },
                    children: [new D.TextRun({ text: title, bold: true, size: 40, rightToLeft: !en, font: fontHead, color: 'FFFFFF' })],
                  }),
                  ...(subtitle ? [new D.Paragraph({
                    bidirectional: !en,
                    alignment: D.AlignmentType.CENTER,
                    spacing: { after: 0 },
                    children: [new D.TextRun({ text: subtitle, bold: true, size: 24, rightToLeft: !en, font: fontHead, color: sHex })],
                  })] : []),
                ],
              }),
            ],
          }),
        ],
      });

      const bodyParas = lines.map((ln) => new D.Paragraph({
        bidirectional: !en,
        alignment: en ? D.AlignmentType.LEFT : D.AlignmentType.RIGHT,
        spacing: { before: ln.heading ? 220 : 0, after: ln.heading ? 100 : 120, line: 340 },
        border: ln.heading ? { bottom: { style: D.BorderStyle.SINGLE, size: 12, color: aHex } } : undefined,
        children: [new D.TextRun({
          text: ln.text,
          bold: !!(ln.bold || ln.heading),
          size: ln.heading ? 30 : (ln.size || 25),
          rightToLeft: !en,
          font: ln.heading ? fontHead : fontBody,
          color: ln.heading ? pHex : (ln.color || '1F2430'),
        })],
      }));

      const doc = new D.Document({
        sections: [{
          properties: { page: { margin: { top: 900, right: 1000, bottom: 900, left: 1000 } } },
          children: [headerTable, new D.Paragraph({ text: '', spacing: { after: 120 } }), ...bodyParas],
        }],
      });
      const blob = await D.Packer.toBlob(doc);
      await ctx.dl.save({ filename: filename + '.docx', data: blob });
      ctx.toast('نزل ملف Word المصمّم بنجاح!');
    } catch (e) {
      ctx.toast('صار خطأ بتصدير Word.');
    } finally {
      ctx.setBusy(null);
    }
  }

  /* ===================== MAIN STUDIO UI ===================== */
  function open(ctx) {
    ensureUIStyles();
    const st = defaultState();
    const app = document.getElementById('app');

    function curPal() { return PALETTES.find((x) => x.id === st.pal) || PALETTES[0]; }
    function previewHTML() {
      const p = curPal();
      if (st.tab === 'cv') return cvPageHTML(st, p);
      if (st.tab === 'poster') return posterPageHTML(st, p);
      if (st.tab === 'speech') return speechPageHTML(st, p);
      return cardPageHTML(st, p);
    }
    function previewBoxDims() {
      const baseW = st.tab === 'card' ? cardDims(st).w : 794;
      const baseH = st.tab === 'card' ? cardDims(st).h : 1123;
      const maxW = Math.min(window.innerWidth - 56, 440);
      const scale = Math.min(0.46, Math.max(0.26, maxW / baseW));
      return { scale, pvW: Math.round(baseW * scale), pvH: Math.round(baseH * scale) };
    }
    function currentStyleLabel() {
      if (st.tab === 'cv') return (CV_STYLES.find((x) => x.id === st.cv.style) || CV_STYLES[0]).name;
      if (st.tab === 'poster') return (POSTER_STYLES.find((x) => x.id === st.poster.style) || POSTER_STYLES[0]).name;
      if (st.tab === 'speech') return (SPEECH_STYLES.find((x) => x.id === st.speech.style) || SPEECH_STYLES[0]).name;
      return (CARD_STYLES.find((x) => x.id === st.card.style) || CARD_STYLES[0]).name;
    }

    function updatePreviewOnly() {
      saveData(st);
      const pv = document.getElementById('gPv');
      const badge = document.getElementById('gPvBadge');
      if (badge) badge.textContent = `${currentStyleLabel()} · ${curPal().name}`;
      if (!pv) return;
      const { scale, pvW, pvH } = previewBoxDims();
      pv.style.width = pvW + 'px';
      pv.style.height = pvH + 'px';
      pv.innerHTML = `<div style="transform:scale(${scale});transform-origin:top left">${previewHTML()}</div>`;
    }

    function refreshTemplateThumbs() {
      const pal = curPal();
      const grid = document.getElementById('gTplGrid');
      if (!grid) return;
      grid.innerHTML = buildTemplateCardsHTML(pal);
      bindTemplateClicks();
    }

    function buildTemplateCardsHTML(pal) {
      if (st.tab === 'cv') {
        return CV_STYLES.map((t) => `<button type="button" class="g-tpl ${st.cv.style === t.id ? 'on' : ''}" data-gtpl="${t.id}">${cvThumb(t.id, pal)}<span class="gt-n">${esc(t.name)}</span><span class="gt-s">${esc(t.sub)}</span></button>`).join('');
      }
      if (st.tab === 'card') {
        return CARD_STYLES.map((t) => `<button type="button" class="g-tpl ${st.card.style === t.id ? 'on' : ''}" data-gtpl="${t.id}">${cardThumb(t.id, pal)}<span class="gt-n">${esc(t.name)}</span><span class="gt-s">${esc(t.sub)}</span></button>`).join('');
      }
      if (st.tab === 'poster') {
        return POSTER_STYLES.map((t) => `<button type="button" class="g-tpl ${st.poster.style === t.id ? 'on' : ''}" data-gtpl="${t.id}">${simpleThumb('poster', t.id, pal)}<span class="gt-n">${esc(t.name)}</span><span class="gt-s">${esc(t.sub)}</span></button>`).join('');
      }
      return SPEECH_STYLES.map((t) => `<button type="button" class="g-tpl ${st.speech.style === t.id ? 'on' : ''}" data-gtpl="${t.id}">${simpleThumb('speech', t.id, pal)}<span class="gt-n">${esc(t.name)}</span><span class="gt-s">${esc(t.sub)}</span></button>`).join('');
    }

    function bindTemplateClicks() {
      app.querySelectorAll('[data-gtpl]').forEach((b) => {
        b.onclick = () => {
          st[st.tab].style = b.dataset.gtpl;
          app.querySelectorAll('[data-gtpl]').forEach((x) => x.classList.toggle('on', x === b));
          updatePreviewOnly();
        };
      });
    }

    function buildPalettesHTML() {
      const list = st.palCat === 'all' ? PALETTES : PALETTES.filter((p) => p.cat === st.palCat);
      return list.map((p) => `<button type="button" class="pal ${st.pal === p.id ? 'on' : ''}" data-gpal="${p.id}" style="--p:${p.p};--a:${p.a};--s:${p.s}"><i></i>${esc(p.name)}</button>`).join('');
    }

    function bindPaletteClicks() {
      app.querySelectorAll('[data-gpal]').forEach((b) => {
        b.onclick = () => {
          st.pal = b.dataset.gpal;
          app.querySelectorAll('[data-gpal]').forEach((x) => x.classList.toggle('on', x === b));
          refreshTemplateThumbs();
          updatePreviewOnly();
        };
      });
    }

    function render() {
      saveData(st);
      const pal = curPal();
      const { scale, pvW, pvH } = previewBoxDims();
      const reports = (ctx.S && ctx.S.reports || []).filter((x) => x.doc !== 'booklet');
      const tplTitle = st.tab === 'cv' ? `اختر تصميم السيرة الذاتية (${CV_STYLES.length} قوالب)`
        : st.tab === 'card' ? `اختر تصميم كارت الحفلة (${CARD_STYLES.length} تصميماً)`
        : st.tab === 'poster' ? `اختر تخطيط البوستر (${POSTER_STYLES.length} قوالب)`
        : `اختر إطار كلمة التخرج (${SPEECH_STYLES.length} قوالب)`;

      let form = '';
      if (st.tab === 'cv') {
        const c = st.cv;
        form = `<div class="card"><h3 class="card-t">بيانات السيرة الذاتية (CV)</h3>
          <div class="chips">${[['ar', 'عربي'], ['en', 'English']].map(([k, t]) => `<button type="button" class="chipbtn ${c.lang === k ? 'on' : ''}" data-cvlang="${k}">${t}</button>`).join('')}</div>
          <div class="grid2">
            <label class="fld"><span>الاسم الكامل</span><input data-g="cv.name" value="${esc(c.name)}"></label>
            <label class="fld"><span>التخصص / المسمى</span><input data-g="cv.role" value="${esc(c.role)}"></label>
            <label class="fld"><span>الموبايل</span><input data-g="cv.phone" dir="ltr" value="${esc(c.phone)}"></label>
            <label class="fld"><span>البريد الإلكتروني</span><input data-g="cv.email" dir="ltr" value="${esc(c.email)}"></label>
            <label class="fld"><span>المدينة / المحافظة</span><input data-g="cv.city" value="${esc(c.city)}"></label>
            <label class="fld"><span>صورة شخصية (اختياري)</span><input type="file" id="cvPhoto" accept="image/*">${c.photo ? `<button type="button" class="g-rm-btn" id="rmCvPhoto">حذف الصورة</button>` : ''}</label>
          </div>
          <label class="fld"><span>النبذة التعريفية</span><textarea data-g="cv.summary" rows="3">${esc(c.summary)}</textarea></label>
          <label class="fld"><span>التعليم والمؤهل</span><textarea data-g="cv.education" rows="2">${esc(c.education)}</textarea></label>
          <label class="fld"><span>الخبرات والتدريب</span><textarea data-g="cv.experience" rows="3">${esc(c.experience)}</textarea></label>
          <label class="fld"><span>المهارات (افصل بينها بفاصلة)</span><textarea data-g="cv.skills" rows="2">${esc(c.skills)}</textarea></label>
          <label class="fld"><span>اللغات</span><input data-g="cv.langs" value="${esc(c.langs)}"></label>
          <label class="fld"><span>الدورات والشهادات</span><textarea data-g="cv.certs" rows="2">${esc(c.certs)}</textarea></label>
          <div class="row wrap-row">
            <button type="button" class="btn acc" id="gExpPdf">نزّل PDF نصي</button>
            <button type="button" class="btn" id="gExpDocx">نزّل Word مصمّم</button>
            <button type="button" class="btn ghost" id="gAiHelp">✨ حسّن الصياغة بالذكاء الاصطناعي</button>
          </div>
        </div>`;
      } else if (st.tab === 'poster') {
        const p = st.poster;
        form = `<div class="card"><h3 class="card-t">بيانات البوستر العلمي (A0 للمناقشات)</h3>
          ${reports.length ? `<div class="row wrap-row" style="margin-bottom:10px"><select id="gFromRep" style="flex:1;border:1.5px solid var(--line);border-radius:10px;padding:8px"><option value="">— اسحب البيانات من تقرير/بحث محفوظ —</option>${reports.map((x) => `<option value="${esc(x.id)}">${esc(x.title || 'تقرير')}</option>`).join('')}</select><button type="button" class="btn small acc" id="gPullRep">اسحب</button></div>` : ''}
          <label class="fld"><span>عنوان البحث</span><input data-g="poster.title" value="${esc(p.title)}"></label>
          <label class="fld"><span>الجامعة والكلية والقسم</span><input data-g="poster.uni" value="${esc(p.uni)}"></label>
          <div class="grid2">
            <label class="fld"><span>أسماء الطلبة</span><input data-g="poster.authors" value="${esc(p.authors)}"></label>
            <label class="fld"><span>إشراف الأستاذ</span><input data-g="poster.sup" value="${esc(p.sup)}"></label>
          </div>
          <label class="fld"><span>1. المقدمة والأهداف</span><textarea data-g="poster.intro" rows="3">${esc(p.intro)}</textarea></label>
          <label class="fld"><span>2. المنهجية</span><textarea data-g="poster.method" rows="3">${esc(p.method)}</textarea></label>
          <label class="fld"><span>3. أبرز النتائج</span><textarea data-g="poster.results" rows="4">${esc(p.results)}</textarea></label>
          <label class="fld"><span>4. الاستنتاجات والتوصيات</span><textarea data-g="poster.conclusion" rows="3">${esc(p.conclusion)}</textarea></label>
          <label class="fld"><span>5. المصادر الرئيسية</span><textarea data-g="poster.refs" rows="2">${esc(p.refs)}</textarea></label>
          <label class="fld"><span>رابط للـ QR Code (اختياري)</span><input data-g="poster.qr" dir="ltr" value="${esc(p.qr)}" placeholder="https://..."></label>
          <div class="row wrap-row">
            <button type="button" class="btn acc" id="gExpPdf">نزّل البوستر PDF (جاهز للطباعة A0)</button>
          </div>
        </div>`;
      } else if (st.tab === 'speech') {
        const sp = st.speech;
        form = `<div class="card"><h3 class="card-t">كلمة التخرج</h3>
          <div class="grid2">
            <label class="fld"><span>الجامعة</span><input data-g="speech.uni" value="${esc(sp.uni)}"></label>
            <label class="fld"><span>الكلية / القسم</span><input data-g="speech.college" value="${esc(sp.college)}"></label>
            <label class="fld"><span>اسم المتحدث (اختياري)</span><input data-g="speech.name" value="${esc(sp.name)}"></label>
            <label class="fld"><span>سنة التخرج</span><input data-g="speech.year" value="${esc(sp.year)}"></label>
          </div>
          <div class="row wrap-row" style="margin-bottom:10px">
            <button type="button" class="btn acc small" id="gAiHelp">✨ اكتب كلمة تخرج مؤثرة بالذكاء الاصطناعي</button>
          </div>
          <label class="fld"><span>نص كلمة التخرج</span><textarea data-g="speech.text" rows="8">${esc(sp.text)}</textarea></label>
          <div class="row wrap-row">
            <button type="button" class="btn acc" id="gExpPdf">نزّل PDF نصي</button>
            <button type="button" class="btn" id="gExpDocx">نزّل Word مصمّم</button>
          </div>
        </div>`;
      } else if (st.tab === 'defense') {
        const df = st.defense;
        form = `<div class="card"><h3 class="card-t">🎤 محضّر أسئلة لجنة المناقشة (لبحوث التخرج)</h3>
          <p class="muted small" style="margin:0 0 10px">اختر بحثك المحفوظ أو اكتب عنوانه وملخصه، وخلي الذكاء الاصطناعي يتوقع أقوى أسئلة اللجنة مع الأجوبة النموذجية!</p>
          ${reports.length ? `<div class="row wrap-row" style="margin-bottom:10px"><select id="gFromRep" style="flex:1;border:1.5px solid var(--line);border-radius:10px;padding:8px"><option value="">— اسحب البيانات من بحث/تقرير محفوظ —</option>${reports.map((x) => `<option value="${esc(x.id)}">${esc(x.title || 'بحث')}</option>`).join('')}</select><button type="button" class="btn small acc" id="gPullRep">اسحب</button></div>` : ''}
          <div class="grid2">
            <label class="fld"><span>عنوان بحث التخرج</span><input data-g="defense.title" value="${esc(df.title)}" placeholder="اكتب عنوان البحث…"></label>
            <label class="fld"><span>التخصص / الكلية</span><input data-g="defense.field" value="${esc(df.field)}"></label>
          </div>
          <label class="fld"><span>ملخص البحث أو أبرز النتائج (كلما كان أوضح كانت الأسئلة أدق)</span><textarea data-g="defense.abstract" rows="4" placeholder="اكتب نبذة عن منهجية بحثك وأبرز نتائجه…">${esc(df.abstract)}</textarea></label>
          <div class="row wrap-row" style="margin-bottom:12px">
            <button type="button" class="btn acc" id="gAiHelp">✨ ولّد 12 سؤال مناقشة + الأجوبة النموذجية</button>
            <button type="button" class="btn" id="gExpPdf">نزّل PDF للمراجعة</button>
            <button type="button" class="btn ghost" id="gExpDocx">نزّل Word</button>
          </div>
          ${(df.qa || []).length ? `<div style="display:flex;flex-direction:column;gap:10px">${df.qa.map((item, idx) => `
            <div style="background:#FAF6EE;border:1px solid var(--line);border-right:4px solid ${pal.a};border-radius:12px;padding:12px 14px">
              <div style="font-size:11.5px;font-weight:800;color:${pal.a};margin-bottom:3px">${esc(item.cat || 'سؤال مناقشة')} · #${idx + 1}</div>
              <div style="font-family:'Cairo',sans-serif;font-weight:800;font-size:15px;color:${pal.p};margin-bottom:6px">${esc(item.q)}</div>
              <div style="font-size:14px;line-height:1.8;color:#334155"><b>الجواب المقترح:</b> ${esc(item.a)}</div>
            </div>`).join('')}</div>` : ''}
        </div>`;
      } else {
        const c = st.card;
        form = `<div class="card"><h3 class="card-t">بيانات كارت وبوستر حفلة التخرج</h3>
          <div class="grid2">
            <label class="fld"><span>العنوان العلوي</span><input data-g="card.headline" value="${esc(c.headline)}"></label>
            <label class="fld"><span>اسم الخريج</span><input data-g="card.name" value="${esc(c.name)}"></label>
            <label class="fld"><span>الكلية والدفعة</span><input data-g="card.sub" value="${esc(c.sub)}"></label>
            <label class="fld"><span>التاريخ والوقت</span><input data-g="card.date" value="${esc(c.date)}"></label>
            <label class="fld"><span>المكان / القاعة</span><input data-g="card.place" value="${esc(c.place)}"></label>
            <label class="fld"><span>صورة الخريج (اختياري)</span><input type="file" id="cardPhoto" accept="image/*">${c.photo ? `<button type="button" class="g-rm-btn" id="rmCardPhoto">حذف الصورة</button>` : ''}</label>
          </div>
          <label class="fld"><span>عبارة ختامية</span><input data-g="card.note" value="${esc(c.note)}"></label>
          <div class="row wrap-row">
            <button type="button" class="btn acc" id="gExpPng">نزّل صورة PNG عالية الدقة</button>
            <button type="button" class="btn" id="gExpPdf">نزّل PDF للطباعة</button>
          </div>
        </div>`;
      }

      const isDef = st.tab === 'defense';
      app.innerHTML = `
        <div class="ed-top">
          <button class="btn ghost" id="gBack">› الرئيسية</button>
          <div class="ed-title">🎓 خدمات التخرج · رتّبلي</div>
        </div>
        <div class="tabs" style="grid-template-columns:repeat(5,minmax(0,1fr))">
          ${[['cv', 'السيرة CV'], ['poster', 'بوستر A0'], ['speech', 'كلمة تخرج'], ['card', 'كارت الحفلة'], ['defense', 'المناقشة']].map(([k, t], i) => `<button class="tab ${st.tab === k ? 'on' : ''}" data-gtab="${k}" style="font-size:13px"><span class="tn">${RT.arNum(i + 1)}</span>${t}</button>`).join('')}
        </div>
        <div class="wrap">
          ${isDef ? '' : `<div class="card">
            <div class="g-pv-bar">
              <h3 class="card-t" style="margin:0">معاينة مباشرة</h3>
              <span class="g-pv-badge" id="gPvBadge">${esc(currentStyleLabel())} · ${esc(pal.name)}</span>
            </div>
            <div class="g-pv-box">
              <div class="g-pv-frame" id="gPv" style="width:${pvW}px;height:${pvH}px">
                <div style="transform:scale(${scale});transform-origin:top left">${previewHTML()}</div>
              </div>
            </div>
            ${st.tab === 'card' ? `<div style="margin-top:12px"><div class="fld" style="margin-bottom:6px"><span>مقاس الكارت (ظرف مستطيل / أفقي / عمودي)</span></div><div class="chips" style="margin-bottom:0">${CARD_SIZES.map((sz) => `<button type="button" class="chipbtn small ${(st.card.size || 'post') === sz.id ? 'on' : ''}" data-csize="${sz.id}">${esc(sz.name)}</button>`).join('')}</div></div>` : ''}
          </div>

          <div class="card">
            <h3 class="card-t" style="margin-bottom:4px">${tplTitle}</h3>
            <div class="g-tpls" id="gTplGrid">${buildTemplateCardsHTML(pal)}</div>
          </div>

          <div class="card">
            <h3 class="card-t" style="margin-bottom:8px">ألوان التصميم (16 لوحة)</h3>
            <div class="chips" style="margin-bottom:10px">
              ${PAL_CATS.map((ct) => `<button type="button" class="chipbtn small ${st.palCat === ct.id ? 'on' : ''}" data-pcat="${ct.id}">${esc(ct.name)}</button>`).join('')}
            </div>
            <div class="pals" id="gPalGrid">${buildPalettesHTML()}</div>
          </div>`}

          ${form}
        </div>`;

      document.getElementById('gBack').onclick = () => ctx.onClose();
      app.querySelectorAll('[data-gtab]').forEach((b) => { b.onclick = () => { st.tab = b.dataset.gtab; render(); window.scrollTo(0, 0); }; });
      bindTemplateClicks();
      bindPaletteClicks();

      app.querySelectorAll('[data-pcat]').forEach((b) => {
        b.onclick = () => {
          st.palCat = b.dataset.pcat;
          app.querySelectorAll('[data-pcat]').forEach((x) => x.classList.toggle('on', x === b));
          const pg = document.getElementById('gPalGrid');
          if (pg) { pg.innerHTML = buildPalettesHTML(); bindPaletteClicks(); }
          saveData(st);
        };
      });

      app.querySelectorAll('[data-cvlang]').forEach((b) => {
        b.onclick = () => {
          st.cv.lang = b.dataset.cvlang;
          app.querySelectorAll('[data-cvlang]').forEach((x) => x.classList.toggle('on', x === b));
          updatePreviewOnly();
        };
      });

      app.querySelectorAll('[data-csize]').forEach((b) => {
        b.onclick = () => {
          st.card.size = b.dataset.csize;
          app.querySelectorAll('[data-csize]').forEach((x) => x.classList.toggle('on', x === b));
          updatePreviewOnly();
        };
      });

      app.querySelectorAll('[data-g]').forEach((el) => {
        el.addEventListener('input', () => {
          const [sec, key] = el.dataset.g.split('.');
          st[sec][key] = el.value;
          updatePreviewOnly();
        });
      });

      const cvPh = document.getElementById('cvPhoto');
      if (cvPh) cvPh.onchange = async () => { if (cvPh.files[0]) { st.cv.photo = await fileToDataURL(cvPh.files[0], 500); render(); } };
      const rmCv = document.getElementById('rmCvPhoto');
      if (rmCv) rmCv.onclick = () => { st.cv.photo = ''; render(); };
      const cPh = document.getElementById('cardPhoto');
      if (cPh) cPh.onchange = async () => { if (cPh.files[0]) { st.card.photo = await fileToDataURL(cPh.files[0], 800); render(); } };
      const rmCard = document.getElementById('rmCardPhoto');
      if (rmCard) rmCard.onclick = () => { st.card.photo = ''; render(); };

      const pullBtn = document.getElementById('gPullRep');
      if (pullBtn) pullBtn.onclick = () => {
        const id = document.getElementById('gFromRep').value;
        const r = (ctx.S && ctx.S.reports || []).find((x) => x.id === id);
        if (!r) { ctx.toast('اختار تقرير أولاً.'); return; }
        const m = r.meta || {};
        if (st.tab === 'defense') {
          st.defense.title = r.title || st.defense.title;
          st.defense.field = [m.college, m.department].filter(Boolean).join(' · ') || st.defense.field;
          const abs = (r.extra && r.extra.abstract) || (r.outline || []).map((o) => o.title).join('، ');
          if (abs) st.defense.abstract = abs;
          ctx.toast('انسحبت بيانات البحث لأسئلة المناقشة!');
        } else {
          st.poster.title = r.title || st.poster.title;
          st.poster.uni = [m.university, m.college, m.department].filter(Boolean).join(' · ') || st.poster.uni;
          st.poster.authors = m.student ? 'إعداد: ' + m.student : st.poster.authors;
          st.poster.sup = m.instructor ? 'بإشراف: ' + m.instructor : st.poster.sup;
          if (r.extra && r.extra.abstract) st.poster.intro = r.extra.abstract;
          if ((r.sources || []).length) st.poster.refs = r.sources.slice(0, 5).map((s, i) => `[${i + 1}] ${s.apa || s.ieee || ''}`).join('\n');
          ctx.toast('انسحبت بيانات البحث للبوستر!');
        }
        render();
      };

      const aiBtn = document.getElementById('gAiHelp');
      if (aiBtn) aiBtn.onclick = async () => {
        if (!window.AI || !ctx.S || !ctx.S.ai) { ctx.toast('الذكاء الاصطناعي يحتاج تسجيل دخول بحسابك.'); return; }
        ctx.setBusy('أكتب وأحسّن النص…');
        try {
          if (st.tab === 'cv') {
            const p = `Improve this graduate CV summary and skills in ${st.cv.lang === 'en' ? 'formal English' : 'formal Arabic'} for "${st.cv.role}". Current summary: "${st.cv.summary}". Skills: "${st.cv.skills}". Reply ONLY JSON: {"summary":"3 concise lines","skills":"comma separated 7 strong skills"}`;
            const raw = await window.AI.ask(p, { json: true });
            const v = (raw && raw.value) ? raw.value : raw;
            if (v && v.summary) st.cv.summary = v.summary;
            if (v && v.skills) st.cv.skills = v.skills;
            ctx.toast('تحسّنت صياغة الـ CV!');
          } else if (st.tab === 'speech') {
            const p = `اكتب كلمة تخرج جامعية مؤثرة وراقية بالعربية الفصحى (حوالي 180 كلمة) لخريجي ${st.speech.college} في ${st.speech.uni} دفعة ${st.speech.year}، تشكر فيها الأساتذة والأهل والزملاء، بدون مقدمات خارج النص. أعد النص فقط.`;
            const r = await window.AI.ask(p, {});
            if (r && r.text) st.speech.text = r.text.trim();
            ctx.toast('انكتبت كلمة التخرج!');
          } else if (st.tab === 'defense') {
            if (!st.defense.title.trim()) { ctx.toast('اكتب عنوان البحث أولاً.'); ctx.setBusy(null); return; }
            const p = `أنت عضو لجنة مناقشة جامعية في العراق. استناداً إلى عنوان بحث التخرج "${st.defense.title}" (التخصص: ${st.defense.field}) والملخص: "${st.defense.abstract || 'لا يوجد ملخص إضافي'}".\nولّد أقوى 12 سؤالاً محتملاً تسألها لجنة المناقشة (موزعة بين: أهمية البحث، المنهجية، النتائج، أسئلة نقدية صعبة، والتوصيات) مع إجابة نموذجية مقنعة ومختصرة لكل سؤال بالعربية الفصحى.\nأعد JSON فقط:\n{"qa":[{"cat":"التصنيف","q":"السؤال","a":"الإجابة النموذجية"}]}`;
            const raw = await window.AI.ask(p, { json: true });
            const v = (raw && raw.value) ? raw.value : raw;
            if (v && Array.isArray(v.qa) && v.qa.length) {
              st.defense.qa = v.qa;
              ctx.toast(`جهزت ${v.qa.length} سؤال للمناقشة!`);
            } else ctx.toast('ما طلعت الأسئلة، جرّب مرة ثانية.');
          }
          render();
        } catch (e) { ctx.toast(window.AI.errText(e)); }
        ctx.setBusy(null);
      };

      const pdfBtn = document.getElementById('gExpPdf');
      if (pdfBtn) pdfBtn.onclick = () => {
        if (st.tab === 'defense') {
          const palNow = curPal(), df = st.defense;
          const items = df.qa || [];
          const chunked = [];
          for (let i = 0; i < items.length; i += 6) chunked.push(items.slice(i, i + 6));
          if (!chunked.length) { ctx.toast('ماكو أسئلة للتصدير.'); return; }
          const stage = document.getElementById('stage');
          stage.innerHTML = chunked.map((grp, gi) => `<div class="pg" dir="rtl" style="width:794px;height:1123px;background:#fff;position:relative;overflow:hidden;font-family:'Tajawal',sans-serif;color:#1F2430;padding:46px 50px;box-sizing:border-box">
            <div style="background:${palNow.p};color:#fff;padding:18px 24px;border-radius:12px;border-bottom:5px solid ${palNow.s};margin-bottom:18px">
              <div style="font-family:'Cairo',sans-serif;font-size:20px;font-weight:800">🎤 أسئلة لجنة المناقشة والأجوبة النموذجية</div>
              <div style="font-size:13.5px;color:${palNow.s};margin-top:3px">${esc(df.title || 'بحث التخرج')} · صفحة ${gi + 1} من ${chunked.length}</div>
            </div>
            ${grp.map((it, k) => `<div style="background:${palNow.bg};border:1px solid #E3DCCB;border-right:4px solid ${palNow.a};border-radius:10px;padding:11px 14px;margin-bottom:10px">
              <div style="font-family:'Cairo',sans-serif;font-size:14px;font-weight:800;color:${palNow.p};margin-bottom:4px">${gi * 6 + k + 1}. ${esc(it.q)}</div>
              <div style="font-size:13.5px;line-height:1.7;color:#334155"><b>الإجابة:</b> ${esc(it.a)}</div>
            </div>`).join('')}
          </div>`).join('');
          const pgs = Array.from(stage.querySelectorAll('.pg'));
          ctx.setBusy('أجهّز ملف PDF لأسئلة المناقشة…');
          window.PX.pdf(pgs, null, { title: `أسئلة المناقشة - ${df.title || 'بحث'}`, lang: 'ar' })
            .then((blob) => ctx.dl.save({ filename: `أسئلة المناقشة - ${df.title || 'بحث'}.pdf`, data: blob }))
            .then(() => ctx.toast('نزل ملف PDF لأسئلة المناقشة!'))
            .catch(() => ctx.toast('صار خطأ بتصدير الـ PDF.'))
            .finally(() => { stage.innerHTML = ''; ctx.setBusy(null); });
          return;
        }
        const fn = st.tab === 'cv' ? `CV - ${st.cv.name || 'graduate'}`
          : st.tab === 'poster' ? `بوستر A0 - ${st.poster.title || 'بحث'}`
          : st.tab === 'speech' ? `كلمة التخرج - ${st.speech.name || st.speech.college || 'دفعة'}`
          : `كارت التخرج - ${st.card.name || 'خريج'}`;
        exportRealPDF(previewHTML(), fn, ctx);
      };

      const pngBtn = document.getElementById('gExpPng');
      if (pngBtn) pngBtn.onclick = () => exportCardPNG(previewHTML(), `كارت التخرج - ${st.card.name || 'خريج'}`, ctx);

      const docxBtn = document.getElementById('gExpDocx');
      if (docxBtn) docxBtn.onclick = () => {
        const palNow = curPal();
        if (st.tab === 'cv') {
          const c = st.cv, en = c.lang === 'en';
          const subtitle = [c.role, c.phone, c.email, c.city].filter(Boolean).join('  ·  ');
          const lines = [
            { text: en ? 'Professional Summary' : 'النبذة التعريفية', heading: true }, { text: c.summary },
            { text: en ? 'Education' : 'التعليم والمؤهل', heading: true }, { text: c.education },
            { text: en ? 'Experience & Training' : 'الخبرات والتدريب', heading: true }, { text: c.experience },
            { text: en ? 'Skills' : 'المهارات', heading: true }, { text: c.skills },
            { text: en ? 'Languages' : 'اللغات', heading: true }, { text: c.langs },
            { text: en ? 'Courses & Certificates' : 'الدورات والشهادات', heading: true }, { text: c.certs },
          ].filter((x) => x.text);
          exportStyledWord(c.name || (en ? 'Graduate CV' : 'السيرة الذاتية'), subtitle, lines, `CV - ${c.name || 'graduate'}`, en, palNow, ctx);
        } else if (st.tab === 'speech') {
          const sp = st.speech;
          const subtitle = [sp.uni, sp.college, sp.year ? 'دفعة ' + sp.year : '', sp.name ? 'إلقاء: ' + sp.name : ''].filter(Boolean).join('  ·  ');
          const lines = String(sp.text || '').split(/\n+/).map((t) => ({ text: t }));
          exportStyledWord('كلمة التخرج', subtitle, lines, `كلمة التخرج - ${sp.name || sp.college || 'دفعة'}`, false, palNow, ctx);
        } else if (st.tab === 'defense') {
          const df = st.defense;
          const lines = (df.qa || []).flatMap((it, i) => [
            { text: `${i + 1}. [${it.cat || 'مناقشة'}] ${it.q}`, heading: true },
            { text: `الإجابة: ${it.a}` },
          ]);
          exportStyledWord('أسئلة لجنة المناقشة والأجوبة النموذجية', df.title || df.field, lines, `أسئلة المناقشة - ${df.title || 'بحث'}`, false, palNow, ctx);
        }
      };
    }

    render();
    window.scrollTo(0, 0);
  }

  window.GRAD = { open };
})();
